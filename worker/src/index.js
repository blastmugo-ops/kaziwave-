/* KaziWave backend — employer listings (FREE to post) + SasaPay C2B payments on Cloudflare Workers.

   Employer listings are FREE: the form creates a listing straight into the review
   queue (status "paid" = approved for review) and the admin gets a WhatsApp alert.
   The SasaPay C2B endpoints below are kept for optional future paid packages —
   they collect from M-PESA, Airtel Money, T-Kash and SasaPay wallet, picking the
   channel automatically from the payer's phone prefix (NetworkCode).

   Secrets (wrangler secret put … or dashboard Variables and Secrets):
   SASAPAY_CLIENT_ID, SASAPAY_CLIENT_SECRET, SASAPAY_MERCHANT_CODE (Paybill/Till),
   CALLBACK_URL (public URL of /api/callback), SASAPAY_ENV ("sandbox"|"production"),
   ALLOWED_ORIGIN (e.g. https://kaziwave.site), ADMIN_TOKEN (any long random string).
   Optional admin WhatsApp alerts on paid listings: ADMIN_WHATSAPP (e.g. 254799891192)
   plus CALLMEBOT_APIKEY (free self-notification bot) or WA_TOKEN + WA_PHONE_NUMBER_ID
   (official Meta WhatsApp Cloud API).

   KV binding "KV" is REQUIRED for listings/payment status (wrangler.toml or dashboard). */

const SANDBOX_BASE = "https://sandbox.sasapay.app";
const PRODUCTION_BASE = "https://api.sasapay.app";
const PACKAGE_AMOUNTS = { "Standard Listing": 1000, "Featured Listing": 3500 };

let cachedToken = null;

function cors(env) {
  return {
    "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "*",
    "Access-Control-Allow-Headers": "Content-Type, X-Admin-Token",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS"
  };
}

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Cache-Control": "no-store"
};

function json(data, status, env) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: { "Content-Type": "application/json", ...SECURITY_HEADERS, ...cors(env) }
  });
}

/* constant-time comparison so token checks don't leak timing info */
function tokenMatches(provided, secret) {
  const a = new TextEncoder().encode(String(provided || ""));
  const b = new TextEncoder().encode(String(secret || ""));
  const len = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < len; i++) diff |= (a[i] || 0) ^ (b[i] || 0);
  return diff === 0;
}

/* coarse KV-based rate limiter: returns false when the caller exceeds max per window */
async function rateLimit(env, key, max, ttlSeconds) {
  if (!env.KV) return true;
  const storageKey = `rl:${key}`;
  const current = Number(await env.KV.get(storageKey)) || 0;
  if (current >= max) return false;
  await env.KV.put(storageKey, String(current + 1), { expirationTtl: ttlSeconds });
  return true;
}

function clientIp(request) {
  return (request.headers.get("CF-Connecting-IP") || "unknown").replace(/[^0-9a-fA-F:.]/g, "").slice(0, 45);
}

function baseUrl(env) {
  return env.SASAPAY_ENV === "production" ? PRODUCTION_BASE : SANDBOX_BASE;
}

function networkCodeFor(phone) {
  const n = Number(String(phone).slice(3, 5));
  if ((n >= 30 && n <= 39) || (n >= 50 && n <= 56) || (n >= 80 && n <= 89)) return "63903";
  if (n >= 70 && n <= 79) return "63907";
  return "63902";
}

function generateRef() {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return "KW-" + [...bytes].map((b) => chars[b % chars.length]).join("");
}

async function getListing(env, ref) {
  const raw = await env.KV.get(`listing:${ref}`);
  return raw ? JSON.parse(raw) : null;
}

async function putListing(env, listing) {
  await env.KV.put(`listing:${listing.ref}`, JSON.stringify(listing), { expirationTtl: 60 * 60 * 24 * 90 });
}

function publicListing(l) {
  const { ref, company, title, county, category, status, amount,
    createdAt, paidAt, publishedAt, details } = l;
  return { ref, company, title, county, category, package: l.package, status, amount,
    createdAt, paidAt, publishedAt, details };
}

async function accessToken(env) {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 30000) return cachedToken.token;
  const creds = btoa(`${env.SASAPAY_CLIENT_ID}:${env.SASAPAY_CLIENT_SECRET}`);
  const res = await fetch(`${baseUrl(env)}/api/v1/auth/token/?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${creds}` }
  });
  if (!res.ok) throw new Error("Could not authenticate with SasaPay");
  const data = await res.json();
  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + (Number(data.expires_in) || 3599) * 1000
  };
  return cachedToken.token;
}

function normalizePhone(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (/^254[17]\d{8}$/.test(digits)) return digits;
  if (/^0[17]\d{8}$/.test(digits)) return `254${digits.slice(1)}`;
  if (/^[17]\d{8}$/.test(digits)) return `254${digits}`;
  return null;
}

function sanitizeReference(raw) {
  const ref = String(raw || "").replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 12);
  return ref || "KAZIWAVE";
}

/* ---------- employer listings ---------- */

async function handleCreateListing(request, env, ctx) {
  if (!env.KV) return json({ ok: false, message: "Listings storage is not configured yet." }, 503, env);
  if (!await rateLimit(env, `create:${clientIp(request)}`, 5, 86400)) {
    return json({ ok: false, message: "Too many listings from this network today. Contact us on WhatsApp if you need more." }, 429, env);
  }
  const b = await request.json().catch(() => null);
  const required = ["company", "contact", "email", "phone", "title", "details"];
  if (!b || required.some((k) => !String(b[k] || "").trim())) {
    return json({ ok: false, message: "Please fill in all required fields." }, 400, env);
  }
  const email = String(b.email).trim().slice(0, 160);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return json({ ok: false, message: "Enter a valid email address." }, 400, env);
  }
  const pkg = String(b.package || "");
  if (!PACKAGE_AMOUNTS[pkg]) {
    return json({ ok: false, message: "Choose Standard or Featured — Bulk is quoted separately on WhatsApp." }, 400, env);
  }
  const amount = 0; // posting is FREE — SasaPay kept for optional future paid packages
  const listing = {
    ref: generateRef(),
    company: String(b.company).trim().slice(0, 120),
    contact: String(b.contact).trim().slice(0, 120),
    email,
    phone: normalizePhone(b.phone) || String(b.phone).trim().slice(0, 20),
    title: String(b.title).trim().slice(0, 160),
    county: String(b.county || "").trim().slice(0, 40) || "Nairobi",
    category: ["Casual", "Corporate", "Government", "NGO", "Internship"].includes(b.category) ? b.category : "Corporate",
    details: String(b.details).trim().slice(0, 4000),
    package: pkg,
    amount,
    status: "paid", /* review queue — admin publishes from admin.html */
    paidAt: new Date().toISOString(),
    createdAt: new Date().toISOString()
  };
  await putListing(env, listing);
  if (ctx) ctx.waitUntil(notifyAdmin(env, listingAlertText(listing)));
  return json({ ok: true, ref: listing.ref, amount }, 201, env);
}

async function handleListingGet(env, ref) {
  if (!env.KV || !/^KW-[A-Z0-9]{6}$/.test(ref || "")) return json({ ok: false, error: "not_found" }, 404, env);
  const listing = await getListing(env, ref);
  if (!listing) return json({ ok: false, error: "not_found" }, 404, env);
  return json({ ok: true, listing: publicListing(listing) }, 200, env);
}

async function handlePublished(env) {
  if (!env.KV) return json({ ok: true, listings: [] }, 200, env);
  const out = [];
  let cursor;
  do {
    const page = await env.KV.list({ prefix: "listing:", cursor });
    for (const key of page.keys) {
      const raw = await env.KV.get(key.name);
      if (!raw) continue;
      const l = JSON.parse(raw);
      if (l.status === "published") {
        out.push({
          ref: l.ref, company: l.company, title: l.title, county: l.county,
          category: l.category, email: l.email, details: l.details,
          package: l.package, postedAt: l.publishedAt || l.paidAt || l.createdAt
        });
      }
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor && out.length < 200);
  return json({ ok: true, listings: out }, 200, env);
}

/* ---------- admin ---------- */

function isAdmin(request, env) {
  return Boolean(env.ADMIN_TOKEN) && tokenMatches(request.headers.get("X-Admin-Token"), env.ADMIN_TOKEN);
}

async function handleAdminList(request, env) {
  if (!isAdmin(request, env)) return json({ ok: false, message: "Unauthorized" }, 401, env);
  if (!env.KV) return json({ ok: false, message: "KV not configured" }, 503, env);
  const out = [];
  let cursor;
  do {
    const page = await env.KV.list({ prefix: "listing:", cursor });
    for (const key of page.keys) {
      const raw = await env.KV.get(key.name);
      if (raw) out.push(JSON.parse(raw));
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  out.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  return json({ ok: true, listings: out }, 200, env);
}

async function handleAdminStatus(request, env, ref) {
  if (!isAdmin(request, env)) return json({ ok: false, message: "Unauthorized" }, 401, env);
  const b = await request.json().catch(() => null);
  const status = b && b.status;
  if (!["published", "rejected", "awaiting_payment", "paid"].includes(status)) {
    return json({ ok: false, message: "Invalid status" }, 400, env);
  }
  const listing = await getListing(env, ref);
  if (!listing) return json({ ok: false, message: "Listing not found" }, 404, env);
  listing.status = status;
  if (status === "published") listing.publishedAt = new Date().toISOString();
  if (status === "paid") listing.paidAt = listing.paidAt || new Date().toISOString();
  await putListing(env, listing);
  return json({ ok: true, listing: publicListing(listing) }, 200, env);
}

/* ---------- payment request (SasaPay C2B / STK push) ---------- */

async function handleStkPush(request, env) {
  for (const key of [
    "SASAPAY_CLIENT_ID",
    "SASAPAY_CLIENT_SECRET",
    "SASAPAY_MERCHANT_CODE",
    "CALLBACK_URL"
  ]) {
    if (!env[key]) return json({ ok: false, message: "Online payments are not configured yet." }, 503, env);
  }

  const ip = clientIp(request);
  if (!await rateLimit(env, `stk:ip:${ip}`, 10, 3600)) {
    return json({ ok: false, message: "Too many payment attempts. Please try again in an hour." }, 429, env);
  }

  const body = await request.json().catch(() => null);
  const phone = normalizePhone(body && body.phone);
  let amount = Math.round(Number(body && body.amount));
  const ref = body && body.ref;

  if (phone && !await rateLimit(env, `stk:phone:${phone}`, 3, 3600)) {
    return json({ ok: false, message: "This number has been sent too many prompts. Please wait an hour." }, 429, env);
  }

  if (ref) {
    if (!env.KV) return json({ ok: false, message: "Listings storage is not configured yet." }, 503, env);
    const listing = await getListing(env, ref);
    if (!listing) return json({ ok: false, message: "Listing reference not found." }, 404, env);
    amount = listing.amount;
  }
  if (!phone) {
    return json({ ok: false, message: "Enter a valid Kenyan mobile number, e.g. 0712 345 678." }, 400, env);
  }
  if (!Number.isFinite(amount) || amount < 1 || amount > 1000000) {
    return json({ ok: false, message: "Amount must be between KSh 1 and KSh 1,000,000." }, 400, env);
  }

  const token = await accessToken(env);
  const res = await fetch(`${baseUrl(env)}/api/v1/payments/request-payment/`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      MerchantCode: env.SASAPAY_MERCHANT_CODE,
      NetworkCode: networkCodeFor(phone),
      PhoneNumber: phone,
      Amount: String(amount),
      Currency: "KES",
      CallBackURL: env.CALLBACK_URL,
      AccountReference: sanitizeReference(ref || (body && body.reference)),
      TransactionDesc: "KaziWave listing"
    })
  });
  const data = await res.json().catch(() => ({}));
  const accepted = res.ok && (data.ResponseCode === "0" || data.ResponseCode === 0);
  if (!accepted) {
    return json({
      ok: false,
      message: data.detail || data.ResponseDescription || "SasaPay rejected the request. Please try again shortly."
    }, 502, env);
  }

  if (ref && env.KV && data.CheckoutRequestID) {
    const listing = await getListing(env, ref);
    if (listing) {
      listing.status = "paying";
      listing.checkoutRequestId = data.CheckoutRequestID;
      listing.paymentReference = data.TransactionReference || null;
      await putListing(env, listing);
    }
    await env.KV.put(`pay:${data.CheckoutRequestID}`, ref, { expirationTtl: 60 * 60 * 24 });
  }

  return json({
    ok: true,
    checkoutRequestId: data.CheckoutRequestID,
    merchantRequestId: data.MerchantRequestID
  }, 200, env);
}

function paymentAlertText(listing) {
  return [
    `💰 KaziWave payment received — ${listing.ref}`,
    `${listing.package} · KSh ${(listing.amount || 0).toLocaleString("en-KE")}`,
    `${listing.company} — "${listing.title}" (${listing.county})`,
    `Contact: ${listing.contact || "—"} · ${listing.phone || "no phone"}`,
    "Open admin.html to review & publish: https://kaziwave.site/admin.html"
  ].join("\n");
}

function listingAlertText(listing) {
  return [
    `🆓 New FREE listing submitted — ${listing.ref}`,
    `${listing.package} · ${listing.company} — "${listing.title}" (${listing.county})`,
    `Contact: ${listing.contact || "—"} · ${listing.phone || "no phone"} · ${listing.email || ""}`,
    "Open admin.html to review & publish: https://kaziwave.site/admin.html"
  ].join("\n");
}

async function notifyAdmin(env, text) {
  const to = String(env.ADMIN_WHATSAPP || "").replace(/\D/g, "");
  if (!to) return;
  try {
    if (env.WA_TOKEN && env.WA_PHONE_NUMBER_ID) {
      await fetch(`https://graph.facebook.com/v21.0/${env.WA_PHONE_NUMBER_ID}/messages`, {
        method: "POST",
        headers: { Authorization: `Bearer ${env.WA_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { body: text } })
      });
    } else if (env.CALLMEBOT_APIKEY) {
      await fetch(
        `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent("+" + to)}` +
        `&text=${encodeURIComponent(text)}&apikey=${encodeURIComponent(env.CALLMEBOT_APIKEY)}`
      );
    }
  } catch {}
}

async function handleCallback(request, env, ctx) {
  const cb = await request.json().catch(() => null);
  const id = cb && cb.CheckoutRequestID;
  if (cb && env.KV && id) {
    await env.KV.put(`stk:${id}`, JSON.stringify(cb), { expirationTtl: 86400 });
    const ref = await env.KV.get(`pay:${id}`);
    const paid = (cb.ResultCode === 0 || cb.ResultCode === "0") && cb.Paid !== false;
    if (ref && paid) {
      const listing = await getListing(env, ref);
      if (listing && listing.status !== "published") {
        listing.status = "paid";
        listing.paidAt = new Date().toISOString();
        listing.receipt = cb.TransactionCode || cb.TransID || null;
        await putListing(env, listing);
        if (ctx) ctx.waitUntil(notifyAdmin(env, paymentAlertText(listing)));
      }
    }
  }
  return json({ ResultCode: 0, ResultDesc: "Accepted" }, 200, env);
}

async function handleStatus(url, env) {
  if (!env.KV) return json({ ok: false, error: "status_unavailable" }, 404, env);
  const id = url.searchParams.get("checkoutRequestId");
  if (!id) return json({ ok: false, error: "bad_request" }, 400, env);
  const raw = await env.KV.get(`stk:${id}`);
  if (!raw) return json({ ok: false, error: "pending" }, 200, env);
  const result = JSON.parse(raw);
  const paid = (result.ResultCode === 0 || result.ResultCode === "0") && result.Paid !== false;
  return json({
    ok: true,
    status: paid ? "paid" : "failed",
    receipt: result.TransactionCode || result.TransID || null
  }, 200, env);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(env) });

    if (path === "/api/listings" && request.method === "POST") {
      return handleCreateListing(request, env, ctx).catch((e) =>
        json({ ok: false, message: e.message || "Server error" }, 500, env));
    }
    if (path === "/api/listings/published" && request.method === "GET") return handlePublished(env);
    if (path.startsWith("/api/listings/") && request.method === "GET") {
      return handleListingGet(env, decodeURIComponent(path.split("/")[3]));
    }
    if (path === "/api/admin/listings" && request.method === "GET") return handleAdminList(request, env);
    if (path.startsWith("/api/admin/listings/") && path.endsWith("/status") && request.method === "POST") {
      const ref = decodeURIComponent(path.split("/")[4]);
      return handleAdminStatus(request, env, ref);
    }
    if (path === "/api/stkpush" && request.method === "POST") {
      return handleStkPush(request, env).catch((e) =>
        json({ ok: false, message: e.message || "Server error" }, 500, env));
    }
    if (path === "/api/callback" && request.method === "POST") return handleCallback(request, env, ctx);
    if (path === "/api/status" && request.method === "GET") return handleStatus(url, env);
    return json({ ok: false, error: "not_found" }, 404, env);
  }
};
