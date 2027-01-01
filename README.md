# KaziWave 🌊 — Jobs for every Kenyan

A mobile-first, installable jobs website for Kenya: search by **job title or company**, filter by
**county** (all 47), tap a card for details, **apply free** by email or on the employer's official
portal, and **save jobs** to your device — with a prominent **"Never pay to get a job"** scam
warning. Includes light/dark mode, CV + passport photo upload (stored on-device), deadline badges,
shareable job links, paid featured listings for employers, and an affiliate links section.

Built as a dependency-free static site — plain HTML/CSS/JS, plus a service worker so it works
offline and installs as an app ("Add to Home Screen"). Hosted on GitHub Pages.

## Features
| Feature | Where |
|---|---|
| Search title/company | `js/app.js` → `filteredJobs()` |
| County filter (47 counties) | `js/counties.js` + header dropdown |
| Categories | Casual · Corporate · Government · NGO · Internship |
| Tap for details | Modal with full description, salary, source |
| Apply by email | `mailto:` pre-filled with applicant name/phone |
| Save jobs | `localStorage` → "Saved" tab |
| Never-pay warning | Red banner site-wide + inside every job modal |
| Light/Dark mode | Toggle in header, remembers choice, follows system default |
| Small screens | Mobile-first CSS; cards grid grows on tablet/desktop |
| Featured listings | `featured: true` jobs + ⭐ strip + employer pricing + request form |
| Affiliate links | `AFFILIATE_LINKS` array in `js/app.js` (uses `rel="sponsored"`) — Jumia KOL setup below |

### On-device features & new pages

- **Sort & highlight** — "Sort: Featured / Newest / Closing soon" dropdown; search terms highlighted in results.
- **Application tracking** — mark any job ✅ Applied / 🎯 Interview from the detail modal; status shows on cards and in the Saved tab (`kaziwave_app_status`).
- **Job alerts (on-device)** — "🔔 Alert me" stores your county/category; on your next visit a banner lists new matches since your last visit (`kaziwave_alerts`, `kaziwave_last_visit`).
- **Company filter** — tap a company name on any card to see all its open roles.
- **Similar jobs** — up to 3 same-category jobs shown inside the detail modal.
- **Stats bar** — live jobs / counties / updated-daily line in the hero.
- **[cv.html](cv.html)** — free CV builder: live preview, saves draft on-device, Print → Save as PDF.
- **[guides.html](guides.html)** — scam-spotting, applying well, government-application checklist, interview basics, employee rights.

### Affiliate links (Jumia KOL)

The "Boost your chances" section is powered by `AFFILIATE_LINKS` in `js/app.js`.
It is live today with untracked links; to start earning commission:

1. Register as an affiliate on Jumia KOL: https://kol.jumia.com/register (free; commissions paid via M-Pesa).
2. In the KOL dashboard go to Advertising → Custom Links and generate a tracking link, e.g. for laptops: `https://www.jumia.co.ke/laptops/?…your-tracking-id…`.
3. Paste that tracked URL into the matching entry of `AFFILIATE_LINKS` in `js/app.js` and redeploy — nothing else changes.
4. You can add more cards the same way (Udemy, Coursera, etc. when you join those programs). Keep `rel="sponsored noopener"` on all of them; the affiliate disclosure is in `terms.html`.
| CV & passport upload | "My CV" tab — files stay on the device (localStorage) |
| Job permalinks | `#/job/<id>` — shareable, WhatsApp-friendly; Share + Copy link buttons |
| Deadlines | `deadline` field → badge on cards/modal; expired jobs show "Applications closed" |
| PWA / offline | `manifest.json` + `sw.js` — installable, cached for offline use |
| SEO / social | Open Graph + Twitter meta, sitemap.xml, robots.txt |
| Legal | `privacy.html` + `terms.html` (linked in footer) |

## Sourcing real jobs
Listings live in `js/jobs.js` (documented format at the top of the file). Each job needs an
`email` (apply by email) **or** a `url` (official application portal) — CI enforces this.

Current live sources verified in the November–December 2026 batch:
- **Government:** KETRACO (10 posts, closes 4 Dec 2026), PPRA (35 posts, closes 10 Dec 2026),
  National Treasury & state agencies (41 posts), KNCPD (3 posts), NTSA (16 posts),
  KDF December recruitment (432 centres nationwide, 14–28 Dec 2026)
- **NGOs:** CFK Africa, Matibabu Foundation, YWCA Kenya, ILRI, CRS, DRC, Plan International,
  Women's Empowerment Link / USP
- **Aggregators monitored:** Career Point Kenya, Corporate Staffing Services, MyJobMag,
  BrighterMonday, Fuzu, opportunitiesforyoungkenyans.co.ke, jobinkenya.co.ke (govt tracker)
- **Newspapers:** Daily Nation, The Standard, MyGov classifieds

Weekly refresh routine: check the sources above, add new roles to `js/jobs.js`, delete closed ones,
run `node scripts/validate.mjs` (or rely on CI), then push. Rule for every listing: verify before
posting, record the `source`, and **never** list an employer that charges candidates.

## SEO landing pages
- `scripts/generate-pages.mjs` turns `js/jobs.js` into static, crawlable HTML that Google can
  index (the main jobs grid is JS-rendered, so these pages carry the SEO weight):
  - `jobs/<county>/` — one page per county with open jobs, with the full listings, evergreen
    copy, the never-pay warning and `JobPosting` JSON-LD
  - `jobs/<county>/<job-id>/` — one crawlable detail page per open job (full description,
    apply buttons, scam warning, similar-jobs links, full `JobPosting` JSON-LD)
  - `companies/<company>/` — one page per hiring employer ("<Company> recruitment <year>")
  - `jobs/` and `companies/` hub pages listing everything that exists
  - `sitemap.xml` — regenerated with all landing-page URLs
- **Re-run after every jobs.js change**: `node scripts/generate-pages.mjs`. Pages for
  counties/companies that no longer have open jobs are removed automatically. CI fails if the
  generated pages are out of sync with the data.
- Landing pages link back to the main site for search/save features; deep links use
  `index.html#/job/<id>`.

## WhatsApp Channel & Facebook
- WhatsApp: the float button and all "Ask on WhatsApp" links use **wa.me/254799891192**.
  To create the *Channel*: WhatsApp → Updates tab → ➕ New Channel (owner must do this from the
  phone with the number +254 799 891 192). Then replace the placeholder links with the channel
  invite URL (`https://whatsapp.com/channel/...`) in `index.html` (social section) and `js/app.js`.
- Facebook: links point to `https://www.facebook.com/kaziwave` — create the Page and Group with
  that username (or update the two hrefs in `index.html`).

## Employer / monetisation
- Posting a listing is **FREE**: "Employers" tab shows Standard / Featured (both free) / Bulk
  packages. Standard & Featured submissions are saved straight into the review queue and the
  admin gets a WhatsApp alert; Bulk / Agency goes out by email/WhatsApp for a custom quote.
  SasaPay payment endpoints remain deployed (unused) for optional future paid packages — see
  "SasaPay payments" below.

## Also on the site
- **Closing-soon strip** on the homepage (jobs with deadlines within 7 days, tap to open details).
- **🚩 Scam-report button** on every job card and in the job modal — opens WhatsApp to
  +254 799 891 192 with the listing ref pre-filled.
- **faq.html** — FAQ page with `FAQPage` structured data (rich results in Google).

## Posting to the WhatsApp Channel
- WhatsApp has **no public API for posting to Channels** — auto-posting tools violate WhatsApp
  ToS and risk banning the number. The safe, supported flow is built into `admin.html`:
  1. Open `admin.html` and tap **📋 Copy channel post**.
  2. It compiles the freshest verified jobs (new or closing within 7 days) plus up to 4 newly
     published paid listings into a formatted daily post with links, the never-pay warning
     and the channel invite.
  3. **Open channel ↗**, paste, post. Takes ~10 seconds a day.

## Security
- **No secrets in the repo.** All payment/admin credentials live as Cloudflare Worker secrets
  (`wrangler secret put …`). If a secret was ever pasted into a chat, rotate it.
- **Worker hardening:** constant-time admin-token comparison, KV-based rate limits
  (STK push: 10/hour per IP, 3/hour per phone; listing creation: 5/day per IP), server-side
  email validation, `nosniff`/`no-referrer`/`no-store` headers on every API response.
- **CSP + referrer policy** on every page (strict `script-src 'self'` on the job site and
  landing pages; `unsafe-inline` only where inline JS is required: cv.html, admin.html).
- **Payment trust chain:** SasaPay callbacks mark listings `paid`, but only an admin token can
  publish. Admins should confirm the payment actually arrived (M-Pesa statement/CODE) before
  publishing — a forged callback can only flip a listing to `paid`, never live.
- **Admin page:** `noindex` + robots.txt disallow; token kept in sessionStorage only.

## TikTok + Jumia affiliate funnel

Turn TikTok viewers into Jumia commission — and job seekers into users:

1. **`deals.html`** — the link-in-bio page: 8 job-seeker product picks (laptops, phones,
   interview wear…) all pointing at your Jumia affiliate links. Put
   `https://kaziwave.site/deals.html` in your TikTok bio.
2. **TikTok post builder** (in `admin.html`) — one tap produces a ready-to-film
   15-second script + caption with hashtags:
   - **💼 Job video** — features a live listing from the board (rotates daily)
   - **🛍 Product video** — features a deal, CTA sends viewers to `kaziwave.site/deals`
   - **Copy** copies just the caption; the script stays in the preview
3. Edit products/prices in `js/deals.js`.

**Per-product affiliate links:** for better tracking, replace the shared link in
`js/deals.js` with individual product links from your JForce dashboard
(jforce.jumia.co.ke → Promote → pick product → copy link). Affiliate links use
`rel="sponsored noopener"` and every surface carries an affiliate disclosure —
keep it that way to stay compliant with Jumia terms and TikTok ad rules.

**Posting rhythm that works:** 1 job video + 1 product video daily (both builders
rotate automatically, so no two days feel the same). Reply to comments with
"link in bio". Full TikTok auto-posting would require TikTok developer API
approval — the builder is the fast, safe route.

## Automated job fetching (daily)

A GitHub Action (`.github/workflows/autofetch.yml`) runs **every morning ~07:45 EAT**:

1. `scripts/autofetch.mjs` pulls fresh Kenyan job adverts from public WordPress APIs
   (Career Point Kenya, Opportunities for Young Kenyans)
2. Filters: skips fee-charging/scam posts, digest/roundup posts, non-Kenya jobs
   (Tanzania/Uganda/Rwanda etc.), dedupes against existing listings, max 6 new per run
3. Prunes listings whose deadline has passed
4. Appends new entries to `js/jobs.js` with id, county, category, source URL and a
   description built from the advert excerpt (marked "auto-fetched")
5. Regenerates landing pages + sitemap, validates the job schema, commits and pushes
   — which redeploys the site and refreshes SEO pages automatically

Run it manually any time: GitHub repo → Actions → "Daily job fetch" → **Run workflow**,
or locally: `node scripts/autofetch.mjs --dry-run` (preview) / `node scripts/autofetch.mjs`.

**Review weekly**: auto-fetched jobs carry their source link — open them, confirm the
advert is real, and fix the county/type/salary fields where you can. Delete anything
that looks off. Manual listings you add keep working alongside auto ones; auto ids
start at `kw-101` so they never clash with your own.

## Custom domain (kaziwave.site)

The site is wired to **https://kaziwave.site** — `CNAME` at the repo root plus canonical,
OG, sitemap and robots URLs all point there. To activate it:

1. Buy `kaziwave.site` at any registrar (Truehost / Sasahost / HostPoa take M-Pesa;
   Namecheap / Cloudflare work with card).
2. Add DNS records at the registrar:
   - A records for the apex `@` → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - CNAME record for `www` → `blastmugo-ops.github.io`
3. GitHub repo **Settings → Pages → Custom domain** → enter `kaziwave.site` → Save.
   Wait for the DNS check to pass, then tick **Enforce HTTPS**.
4. GitHub Pages then 301-redirects `blastmugo-ops.github.io/kaziwave-/` to `kaziwave.site`.
5. Update the worker secret so M-Pesa/API calls from the new domain are accepted:
   `wrangler secret put ALLOWED_ORIGIN` → `https://kaziwave.site`, then redeploy.
6. Search Console: add a new property `https://kaziwave.site` (the existing
   `google66307e30e2c73b34.html` file and meta tag verify it automatically), then submit
   `https://kaziwave.site/sitemap.xml`. Keep the old property for crawl history.

Nothing was indexed under the github.io URL, so switching carries zero SEO cost.

## Notes & next steps
- Uploads are stored in `localStorage` (on-device only, nothing uploaded to a server) — honest
  privacy, but swap for a real backend when you have hosting.
- For live auto-sourced jobs, add a small backend/worker that scrapes the sources above and
  regenerates `js/jobs.js`, plus email-based applications and push/WhatsApp notifications.

## Employer dashboard & self-publishing

Listings (free) are stored in the worker's KV store and flow automatically:

1. Employer fills the Hire form → worker saves it FREE and returns a reference (e.g. `KW-AB12CD`) — no payment step
2. The worker sends a WhatsApp alert to `ADMIN_WHATSAPP` with the submission details
3. You open **[admin.html](admin.html)**, enter your `ADMIN_TOKEN`, review and tap **Publish**
4. The published listing is served by `GET /api/listings/published` and appears on the site instantly (merged into the job grid at runtime) — no code change or redeploy needed

Employers can check status any time via **"Track your listing"** with their reference.

Worker requirements (beyond the SasaPay secrets):
- **KV binding named `KV`** — wrangler: `npx wrangler kv namespace create PAYMENTS`, then set the id in `worker/wrangler.toml` (uncomment the block). Dashboard: Workers → kaziwave → Settings → Bindings → KV namespace, variable name `KV`.
- **`ADMIN_TOKEN` secret** — any long random string; you paste it into admin.html to approve listings. Keep it private.
- `admin.html` is `noindex` and blocked in robots.txt; all admin endpoints require the `X-Admin-Token` header.
- Payment amounts are enforced server-side from the stored listing package — the client cannot pay a different amount.

## SasaPay payments (C2B payment request) — kept for optional paid packages

Posting is free, so this flow is dormant. The SasaPay integration (developer portal:
<https://developer.sasapay.app>). One endpoint collects from **M-PESA, Airtel Money,
T-Kash and SasaPay wallet** — the worker picks the channel automatically from the
payer's phone prefix. The backend is a Cloudflare Worker in `worker/` — credentials
never touch the static site.

Architecture:
- Site (GitHub Pages) → `POST https://<worker>/api/stkpush` → SasaPay `request-payment` → payer's phone gets a prompt
- SasaPay → `POST https://<worker>/api/callback` (payment result)
- KV store backs `GET /api/status` polling so the page shows "Payment received"

Deploy steps:
1. Install Wrangler: `npm install -g wrangler`, then `wrangler login`.
2. From `worker/`: `npx wrangler deploy` (uses `wrangler.toml`).
3. Create an app at <https://developer.sasapay.app> (sandbox first) and add secrets:
   - `wrangler secret put SASAPAY_CLIENT_ID`
   - `wrangler secret put SASAPAY_CLIENT_SECRET`
   - `wrangler secret put SASAPAY_MERCHANT_CODE` (your Paybill/Till — SasaPay gives you a sandbox merchant code)
   - `wrangler secret put CALLBACK_URL` (e.g. `https://kaziwave.blastmugo.workers.dev/api/callback`)
   - `wrangler secret put SASAPAY_ENV` (`sandbox` now; `production` when going live)
   - `wrangler secret put ALLOWED_ORIGIN` (`https://kaziwave.site`)
4. Create a KV namespace for payment status polling — see `worker/wrangler.toml`.
5. In `js/app.js`, set `PAY_API_BASE` to your worker URL and redeploy the site.

Old Daraja secrets (`DARAJA_*`) can be deleted from the worker after this deploy.

### Admin WhatsApp alerts on paid listings

Whenever SasaPay reports a successful payment, the worker sends your WhatsApp a message with the
reference, package, amount, employer and a link to admin.html — so you know instantly what to publish.

Setup (one-time):

1. `wrangler secret put ADMIN_WHATSAPP` — your number in international format without `+`, e.g. `254799891192`.
2. Pick one delivery provider:
   - **CallMeBot (fastest, free for personal use):** add the CallMeBot number shown at
     <https://www.callmebot.com/blog/free-api-whatsapp-messages/> to your contacts, send it
     "I allow callmebot to send me messages", then `wrangler secret put CALLMEBOT_APIKEY`
     with the API key it replies with.
   - **Meta WhatsApp Cloud API (official):** create an app at <https://developers.facebook.com>,
     add the WhatsApp product, then `wrangler secret put WA_TOKEN` (permanent access token)
     and `wrangler secret put WA_PHONE_NUMBER_ID`. Note: text messages are only deliverable
     inside a 24-hour customer-service window unless you register an approved message template —
     for a single admin who messages the business number once, the window stays open.
3. Redeploy the worker (`cd worker && npx wrangler deploy`). Alerts are optional — with no
   `ADMIN_WHATSAPP` set the worker behaves exactly as before.

Going live: see "Going live with real payments" below.

## Going live with real payments — step by step

The worker code is production-ready (sandbox/production switch is built in). To take
real payments from employers:

1. **Check what mode you are in** — the "Online payments are not configured yet."
   message appears only when SasaPay secrets are missing on the worker. With sandbox
   values set, prompts only reach SasaPay's *test* environment — real employers see
   nothing. Real money requires production mode.
2. **Get a real SasaPay merchant account** — register at <https://sasapay.co.ke>
   (or via the SasaPay app); you get a merchant code (Paybill/Till) your Working
   Account settles to. KYC requires ID + business documents for an organisation.
3. **Create a production app** on <https://developer.sasapay.app> — you receive
   production Client ID / Client Secret, and link your real merchant code.
4. **Update the worker secrets** (Cloudflare dashboard → Workers → kaziwave →
   Settings → Variables & Secrets, then Deploy):
   - `SASAPAY_ENV` = `production`
   - `SASAPAY_MERCHANT_CODE` = your real Paybill/Till number
   - `SASAPAY_CLIENT_ID` / `SASAPAY_CLIENT_SECRET` = production values
   - `CALLBACK_URL` = `https://kaziwave.blastmugo.workers.dev/api/callback` (unchanged)
   - `ALLOWED_ORIGIN` = `https://kaziwave.site`
5. **Test with KSh 1** — post a listing on the site, pay with a real phone, confirm
   the prompt arrives, the WhatsApp alert lands and the admin console shows "Paid".
6. Every worker change must end with **Deploy** — saving alone is not live.

No secrets are ever committed to this repository.

