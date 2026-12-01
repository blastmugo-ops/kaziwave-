/* KaziWave M-Pesa backend — Daraja STK Push on Cloudflare Workers.
   All credentials come from Worker environment variables (wrangler secret put …):
   DARAJA_CONSUMER_KEY, DARAJA_CONSUMER_SECRET, DARAJA_SHORTCODE, DARAJA_PASSKEY,
   CALLBACK_URL (public URL of /api/callback), DARAJA_ENV ("sandbox"|"production"),
   ALLOWED_ORIGIN (e.g. https://blastmugo-ops.github.io). Optional KV binding "KV"
   enables payment-status polling. */

const SANDBOX_BASE = "https://sandbox.safaricom.co.ke";
const PRODUCTION_BASE = "https://api.safaricom.co.ke";

let cachedToken = null;

function cors(env) {
  return {
    "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS"
  };
}

function json(data, status, env) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: { "Content-Type": "application/json", ...cors(env) }
  });
}

function baseUrl(env) {
  return env.DARAJA_ENV === "production" ? PRODUCTION_BASE : SANDBOX_BASE;
}

function timestamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return (
    `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}` +
    `${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`
  );
}

async function accessToken(env) {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 30000) return cachedToken.token;
  const creds = btoa(`${env.DARAJA_CONSUMER_KEY}:${env.DARAJA_CONSUMER_SECRET}`);
  const res = await fetch(`${baseUrl(env)}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${creds}` }
  });
  if (!res.ok) throw new Error("Could not authenticate with Daraja");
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

async function handleStkPush(request, env) {
  for (const key of [
    "DARAJA_CONSUMER_KEY",
    "DARAJA_CONSUMER_SECRET",
    "DARAJA_SHORTCODE",
    "DARAJA_PASSKEY",
    "CALLBACK_URL"
  ]) {
    if (!env[key]) return json({ ok: false, message: "Online payments are not configured yet." }, 503, env);
  }

  const body = await request.json().catch(() => null);
  const phone = normalizePhone(body && body.phone);
  const amount = Math.round(Number(body && body.amount));
  if (!phone) {
    return json({ ok: false, message: "Enter a valid Safaricom number, e.g. 0712 345 678." }, 400, env);
  }
  if (!Number.isFinite(amount) || amount < 1 || amount > 1000000) {
    return json({ ok: false, message: "Amount must be between KSh 1 and KSh 1,000,000." }, 400, env);
  }

  const ts = timestamp();
  const token = await accessToken(env);
  const res = await fetch(`${baseUrl(env)}/mpesa/stkpush/v1/processrequest`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      BusinessShortCode: env.DARAJA_SHORTCODE,
      Password: btoa(`${env.DARAJA_SHORTCODE}${env.DARAJA_PASSKEY}${ts}`),
      Timestamp: ts,
      TransactionType: "CustomerPayBillOnline",
      Amount: amount,
      PartyA: phone,
      PartyB: env.DARAJA_SHORTCODE,
      PhoneNumber: phone,
      CallBackURL: env.CALLBACK_URL,
      AccountReference: sanitizeReference(body.reference),
      TransactionDesc: "KaziWave listing"
    })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.errorCode || data.errorMessage) {
    return json({
      ok: false,
      message: data.errorMessage || "Safaricom rejected the request. Please try again shortly."
    }, 502, env);
  }
  return json({
    ok: true,
    checkoutRequestId: data.CheckoutRequestID,
    merchantRequestId: data.MerchantRequestID
  }, 200, env);
}

async function handleCallback(request, env) {
  const cb = await request.json().catch(() => null);
  const stk = cb && cb.Body && cb.Body.stkCallback;
  if (stk && env.KV && stk.CheckoutRequestID) {
    await env.KV.put(`stk:${stk.CheckoutRequestID}`, JSON.stringify(cb), { expirationTtl: 86400 });
  }
  return json({ ResultCode: 0, ResultDesc: "Accepted" }, 200, env);
}

async function handleStatus(url, env) {
  if (!env.KV) return json({ ok: false, error: "status_unavailable" }, 404, env);
  const id = url.searchParams.get("checkoutRequestId");
  if (!id) return json({ ok: false, error: "bad_request" }, 400, env);
  const raw = await env.KV.get(`stk:${id}`);
  if (!raw) return json({ ok: false, error: "pending" }, 200, env);
  const result = (JSON.parse(raw).Body || {}).stkCallback || {};
  const paid = result.ResultCode === 0;
  const items = (result.CallbackMetadata || {}).Item || [];
  return json({
    ok: true,
    status: paid ? "paid" : "failed",
    receipt: (items.find((i) => i.Name === "MpesaReceiptNumber") || {}).Value || null
  }, 200, env);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(env) });
    if (url.pathname === "/api/stkpush" && request.method === "POST") {
      return handleStkPush(request, env).catch((e) =>
        json({ ok: false, message: e.message || "Server error" }, 500, env));
    }
    if (url.pathname === "/api/callback" && request.method === "POST") return handleCallback(request, env);
    if (url.pathname === "/api/status" && request.method === "GET") return handleStatus(url, env);
    return json({ ok: false, error: "not_found" }, 404, env);
  }
};
