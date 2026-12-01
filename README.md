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
| Affiliate links | `AFFILIATE_LINKS` array in `js/app.js` (uses `rel="sponsored"`) |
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

## WhatsApp Channel & Facebook
- WhatsApp: the float button and all "Ask on WhatsApp" links use **wa.me/254799891192**.
  To create the *Channel*: WhatsApp → Updates tab → ➕ New Channel (owner must do this from the
  phone with the number +254 799 891 192). Then replace the placeholder links with the channel
  invite URL (`https://whatsapp.com/channel/...`) in `index.html` (social section) and `js/app.js`.
- Facebook: links point to `https://www.facebook.com/kaziwave` — create the Page and Group with
  that username (or update the two hrefs in `index.html`).

## Employer / monetisation
- "Employers" tab shows Standard (KSh 1,000) / Featured (KSh 3,500) / Bulk packages with
  `mailto:employers@kaziwave.co.ke` and WhatsApp CTAs. Payments can later be wired to M-Pesa
  (Daraja API) — not included in this static version.

## Notes & next steps
- Uploads are stored in `localStorage` (on-device only, nothing uploaded to a server) — honest
  privacy, but swap for a real backend when you have hosting.
- For live auto-sourced jobs, add a small backend/worker that scrapes the sources above and
  regenerates `js/jobs.js`, plus email-based applications and push/WhatsApp notifications.
