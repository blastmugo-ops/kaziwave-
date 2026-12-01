# KaziWave 🌊 — Jobs for every Kenyan

A mobile-first jobs website for Kenya: search by **job title or company**, filter by **county**
(all 47), tap a card to see full details, **apply by email**, **save jobs** to your device, and a
prominent **"Never pay to get a job"** scam warning. Includes light/dark mode, CV + passport photo
upload (stored on-device), paid featured listings for employers, and an affiliate links section.

Built as a dependency-free static site — plain HTML/CSS/JS. Open `index.html` in any browser or
host it on GitHub Pages / Netlify / any static host.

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
| Featured listings | `featured: true` jobs + ⭐ strip + employer pricing page |
| Affiliate links | `AFFILIATE_LINKS` array in `js/app.js` (uses `rel="sponsored"`) |
| CV & passport upload | "My CV" tab — files stay on the device (localStorage) |

## Sourcing real jobs
Seed data is in `js/jobs.js` with a documented format. To keep listings real and fresh, monitor:

- **Newspapers:** Daily Nation and The Standard classifieds / recruitment adverts (Tuesday & Friday issues)
- **Government:** [Public Service Commission](https://www.publicservice.go.ke), TSC, KRA, KNBS career pages, County Public Service Board adverts
- **NGOs:** ReliefWeb, UN Jobs, DevelopmentAid, Amref/World Vision/Red Cross career pages
- **Corporate:** employer career pages (Safaricom, Equity, KCB, Bidco, KBL, etc.)
- **Aggregators:** BrighterMonday, Fuzu, MyJobMag (repost with a link back / permission)

Rule for every listing: verify before posting, record the `source`, and **never** list an
employer that charges candidates.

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
