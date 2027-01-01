/*
 * Generates static, crawlable SEO landing pages from js/jobs.js:
 *   jobs/<county-slug>/index.html   — one page per county that currently has open jobs
 *   jobs/<county-slug>/<job-id>/index.html — one crawlable detail page per open job
 *   jobs/index.html                 — "Browse jobs by county" hub
 *   companies/<company-slug>/index.html — one page per hiring company
 *   companies/index.html            — "Companies hiring now" hub
 *   sitemap.xml                     — regenerated with every landing page
 *
 * Re-run after every jobs.js update:  node scripts/generate-pages.mjs
 * Stale pages (county/company with no open jobs) are removed automatically.
 */

import fs from "node:fs";
import path from "node:path";

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const SITE = "https://kaziwave.site";
const BASE = path.join(ROOT, "..");
const TODAY = new Date();

function loadConst(file, name) {
  const src = fs.readFileSync(path.join(BASE, file), "utf8");
  const value = new Function(`${src}\n;return ${name};`)();
  if (!Array.isArray(value)) throw new Error(`${file}: ${name} is not an array`);
  return value;
}

const JOBS = loadConst("js/jobs.js", "JOBS");
const KENYA_COUNTIES = loadConst("js/counties.js", "KENYA_COUNTIES");

const esc = (t) =>
  String(t ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const slugify = (t) =>
  String(t).toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60)
    .replace(/-+$/g, "");
const snippet = (t, n = 180) => {
  const s = String(t ?? "").replace(/\s+/g, " ").trim();
  return s.length > n ? s.slice(0, s.lastIndexOf(" ", n)) + "…" : s;
};
const fmtDate = (d) => new Date(d + "T00:00:00").toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" });
const monthYear = TODAY.toLocaleDateString("en-KE", { month: "long", year: "numeric" });

const openJobs = JOBS.filter((j) => !j.deadline || new Date(j.deadline + "T23:59:59") > TODAY)
  .sort((a, b) => (a.deadline || "9999-99-99").localeCompare(b.deadline || "9999-99-99") || a.title.localeCompare(b.title));

const byCounty = new Map();
const byCompany = new Map();
for (const j of openJobs) {
  if (!byCounty.has(j.county)) byCounty.set(j.county, []);
  byCounty.get(j.county).push(j);
  if (!byCompany.has(j.company)) byCompany.set(j.company, []);
  byCompany.get(j.company).push(j);
}
const countiesWithJobs = [...byCounty.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
const companiesWithJobs = [...byCompany.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
const countiesEmpty = KENYA_COUNTIES.filter((c) => c !== "Nationwide" && !byCounty.has(c));

function jobPostingLD(j, pageUrl, fullDescription) {
  return {
    "@type": "JobPosting",
    title: j.title,
    description: fullDescription || snippet(j.description, 400),
    datePosted: j.posted,
    ...(j.deadline ? { validThrough: j.deadline + "T23:59:59+03:00" } : {}),
    employmentType: j.type || "FULL_TIME",
    hiringOrganization: { "@type": "Organization", name: j.company },
    jobLocation: {
      "@type": "Place",
      address: { "@type": "PostalAddress", addressRegion: j.county, addressCountry: "KE" }
    },
    url: pageUrl
  };
}

function jobCardHTML(j, prefix) {
  const apply = j.url
    ? `<a class="btn primary" href="${esc(j.url)}" target="_blank" rel="noopener">Apply on official portal ↗</a>`
    : `<a class="btn primary" href="mailto:${esc(j.email)}?subject=${encodeURIComponent("Application: " + j.title)}">Apply by email ✉</a>`;
  return `
    <div class="card">
      <h3>${esc(j.title)}</h3>
      <p class="muted">${esc(j.company)}</p>
      <div class="listing-meta">
        <span class="tag">${esc(j.category)}</span>
        <span class="tag">📍 ${esc(j.county)}</span>
        ${j.deadline ? `<span class="tag">⏰ Apply by ${fmtDate(j.deadline)}</span>` : ""}
        ${j.featured ? `<span class="tag">⭐ Featured</span>` : ""}
      </div>
      <p>${esc(snippet(j.description, 200))}</p>
      <div class="listing-actions">${apply}
        <a class="btn secondary" href="${prefix}jobs/${slugify(j.county)}/${j.id}/">Full details & how to apply</a>
      </div>
    </div>`;
}

function pageShell({ title, description, canonical, prefix, h1, intro, body, ld }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' https://pagead2.googlesyndication.com https://*.googlesyndication.com https://*.googleadservices.com https://googleads.g.doubleclick.net; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://*.googlesyndication.com https://*.doubleclick.net https://www.google.com https://www.gstatic.com; frame-src https://*.googlesyndication.com https://*.doubleclick.net https://www.google.com; connect-src 'self' https://kaziwave.blastmugo.workers.dev https://pagead2.googlesyndication.com https://*.googlesyndication.com https://googleads.g.doubleclick.net; base-uri 'self'; form-action 'self'; object-src 'none'" />
  <meta name="referrer" content="strict-origin-when-cross-origin" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <link rel="canonical" href="${esc(canonical)}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:type" content="website" />
  <link rel="icon" type="image/png" sizes="64x64" href="${prefix}assets/favicon.png" />
  <link rel="stylesheet" href="${prefix}css/styles.css" />
  <meta name="google-site-verification" content="Z6ZKiK97tPHVA-_iEz5wlJaJYpu-hNOgfo4UPhfdVUk" />
  ${ld ? `<script type="application/ld+json">\n${JSON.stringify({ "@context": "https://schema.org", "@graph": ld }, null, 2)}\n</script>` : ""}
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6354083626599162" crossorigin="anonymous"></script>
</head>
<body>
  <div class="warning-banner">⚠️ <strong>Never pay to get a job.</strong> Every listing here is free to apply for. Report anything else.</div>
  <header class="site-header">
    <div class="container">
      <div class="header-inner">
        <a class="brand" href="${prefix}index.html"><img class="brand-mark" src="${prefix}assets/logo-mark.png" alt="" width="36" height="36"><span class="brand-text">Kazi<span>Wave</span></span></a>
        <a class="btn ghost" href="${prefix}index.html">🔍 All jobs</a>
      </div>
    </div>
  </header>
  <main class="container" style="max-width:860px;margin:0 auto;padding:1.5rem 1rem 3rem;">
    <h1>${esc(h1)}</h1>
    <p class="muted">${esc(intro)}</p>
    ${body}
    <p class="muted" style="margin-top:1.5rem;">✅ KaziWave lists <strong>verified openings only</strong> — never an employer or agent who charges job seekers. Sources are recorded for every listing.</p>
  </main>
  <footer class="site-footer">
    <div class="container">
      <p><strong>KaziWave</strong> — Jobs for every Kenyan, mtaa to mtaa. 🇰🇪</p>
      <p class="muted"><a href="${prefix}index.html">Browse all jobs</a> · <a href="${prefix}jobs/">Jobs by county</a> · <a href="${prefix}companies/">Companies hiring</a> · <a href="${prefix}cv.html">Free CV Builder</a> · <a href="${prefix}guides.html">Job Guides</a> · <a href="${prefix}deals.html">🔥 Deals</a> · <a href="${prefix}faq.html">FAQ</a></p>
    </div>
  </footer>
</body>
</html>
`;
}

function crossLinks(current, entries, kind, prefix) {
  const others = entries.filter(([k]) => k !== current).slice(0, 6);
  if (!others.length) return "";
  return `
    <div class="card">
      <h2 style="font-size:1.05rem;margin:0 0 .4rem;">More ${kind}</h2>
      <p>${others.map(([k, v]) => `<a href="${prefix}${kind === "counties" ? "jobs" : "companies"}/${slugify(k)}/">${esc(k)} (${v.length})</a>`).join(" · ")}</p>
    </div>`;
}

const written = new Map();

function writePage(relPath, html) {
  const abs = path.join(BASE, relPath);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, html);
  written.set(relPath.replace(/index\.html$/, ""), true);
}

for (const [county, jobs] of countiesWithJobs) {
  const slug = slugify(county);
  const url = `${SITE}/jobs/${slug}/`;
  const prefix = "../../";
  const companyNames = [...new Set(jobs.map((j) => j.company))];
  const evergreen = county === "Nationwide"
    ? `These openings accept applicants from all 47 Kenyan counties. Roles marked Nationwide are typically national government recruitment drives, NGO programme positions and remote-friendly corporate jobs — apply from anywhere in Kenya using the official email or portal listed.`
    : `Job seekers in ${county} can apply directly to every opening below for free — KaziWave never charges job seekers and never lists employers who do. Openings mix government vacancies, NGO programmes and private-sector roles connected to ${county}. Applications go straight to the official email or portal, so you keep full control of your CV and data.`;
  writePage(`jobs/${slug}/index.html`, pageShell({
    title: `Jobs in ${county} ${monthYear} — ${jobs.length} Verified Openings | KaziWave`,
    description: `${jobs.length} verified jobs in ${county} today: ${snippet(companyNames.join(", "), 90)} and more. Apply free by email or official portal. Never pay to get a job.`,
    canonical: url,
    prefix,
    h1: `Jobs in ${county}`,
    intro: `${jobs.length} verified opening${jobs.length > 1 ? "s" : ""} for ${county} · updated ${fmtDate(TODAY.toISOString().slice(0, 10))}`,
    body: `
    ${jobs.map((j) => jobCardHTML(j, prefix)).join("\n")}
    <div class="card">
      <h2 style="font-size:1.05rem;margin:0 0 .4rem;">About finding work in ${county}</h2>
      <p>${evergreen}</p>
      <p>New verified openings are posted daily on our <a href="https://whatsapp.com/channel/0029VbDp5Z1HwXbJkeZTAa0C" target="_blank" rel="noopener">WhatsApp Channel</a>. Employers in ${county}: <a href="${prefix}index.html#employers">publish a listing from KSh 1,000</a>.</p>
    </div>
    ${crossLinks(county, countiesWithJobs, "counties", prefix)}
    <p><a href="${prefix}jobs/">← All counties with openings</a></p>`,
    ld: jobs.map((j) => jobPostingLD(j, url))
  }));
}

for (const j of openJobs) {
  const cs = slugify(j.county);
  const url = `${SITE}/jobs/${cs}/${j.id}/`;
  const prefix = "../../../";
  const similar = openJobs.filter((x) => x.id !== j.id && x.category === j.category).slice(0, 4);
  const apply = j.url
    ? `<a class="btn primary" href="${esc(j.url)}" target="_blank" rel="noopener">Apply on official portal ↗</a>`
    : `<a class="btn primary" href="mailto:${esc(j.email)}?subject=${encodeURIComponent("Application: " + j.title)}">Apply by email ✉</a>`;
  writePage(`jobs/${cs}/${j.id}/index.html`, pageShell({
    title: `${j.title} — ${snippet(j.company, 40)} | KaziWave`,
    description: `${j.title} at ${j.company}, ${j.county}. ${snippet(j.description, 130)} Apply free via the official channel.${j.deadline ? ` Deadline: ${fmtDate(j.deadline)}.` : ""}`,
    canonical: url,
    prefix,
    h1: j.title,
    intro: `${j.company} · 📍 ${j.county} · ${j.category}${j.deadline ? ` · ⏰ apply by ${fmtDate(j.deadline)}` : ""}`,
    body: `
    <div class="card">
      <div class="listing-meta">
        <span class="tag">${esc(j.category)}</span>
        ${j.type ? `<span class="tag">${esc(j.type)}</span>` : ""}
        ${j.salary ? `<span class="tag">💰 ${esc(j.salary)}</span>` : ""}
        ${j.featured ? `<span class="tag">⭐ Featured</span>` : ""}
        <span class="tag">📅 Posted ${fmtDate(j.posted)}</span>
      </div>
      <div class="listing-details">${esc(j.description)}</div>
      <div class="listing-actions">${apply}
        <a class="btn secondary" href="${prefix}index.html#/job/${esc(j.id)}">Open in KaziWave app</a>
      </div>
      <p class="posted">Source: ${esc(j.source || "KaziWave")} · Listing ${esc(j.id)}</p>
    </div>
    <div class="card">
      <h2 style="font-size:1.05rem;margin:0 0 .4rem;">Before you apply</h2>
      <p>Apply only via the official channel above — never through an agent. <strong>KaziWave and ${esc(snippet(j.company, 40))} will never ask you for money</strong> to apply, interview or be shortlisted. Anyone demanding a "registration", "slot booking" or "processing" fee is a scammer — report them on <a href="https://wa.me/254799891192" target="_blank" rel="noopener">WhatsApp</a>.</p>
      <p>Need a CV? Build one free in minutes: <a href="${prefix}cv.html">KaziWave CV Builder</a>. More tips: <a href="${prefix}guides.html">Job Guides</a> · <a href="${prefix}faq.html">FAQ</a></p>
    </div>
    ${similar.length ? `<div class="card"><h2 style="font-size:1.05rem;margin:0 0 .4rem;">Similar verified jobs</h2><p>${similar.map((x) => `<a href="../../${slugify(x.county)}/${x.id}/">${esc(snippet(x.title, 60))} — ${esc(snippet(x.company, 30))}</a>`).join(" · ")}</p></div>` : ""}
    <p><a href="../../">← More jobs in ${esc(j.county)}</a> · <a href="${prefix}jobs/">All counties</a> · <a href="${prefix}companies/">Companies hiring</a></p>`,
    ld: [jobPostingLD(j, url, j.description)]
  }));
}

for (const [company, jobs] of companiesWithJobs) {
  const slug = slugify(company);
  const url = `${SITE}/companies/${slug}/`;
  const prefix = "../../";
  const catList = [...new Set(jobs.map((j) => j.category))].join(", ");
  writePage(`companies/${slug}/index.html`, pageShell({
    title: `${company} Recruitment ${TODAY.getFullYear()} — ${jobs.length} Open Job${jobs.length > 1 ? "s" : ""} | KaziWave`,
    description: `${company} is hiring: ${jobs.length} verified opening${jobs.length > 1 ? "s" : ""} (${catList}). See requirements, deadlines and how to apply free via the official channel.`,
    canonical: url,
    prefix,
    h1: `${company} recruitment`,
    intro: `${jobs.length} verified opening${jobs.length > 1 ? "s" : ""} · ${catList} · updated ${fmtDate(TODAY.toISOString().slice(0, 10))}`,
    body: `
    ${jobs.map((j) => jobCardHTML(j, prefix)).join("\n")}
    <div class="card">
      <h2 style="font-size:1.05rem;margin:0 0 .4rem;">How to apply to ${esc(snippet(company, 40))}</h2>
      <p>Apply only through the official channel shown on each opening above — a government portal, the employer's careers page, or the official application email. ${/(KDF|Defence)/.test(company) ? "Recruitment drives are announced publicly and are free; nobody can secure you a slot for payment." : "KaziWave records the source of every listing and never publishes agents or brokers who charge fees."} Beware of anyone asking for money to "process" your application — that is a scam.</p>
      <p>Get new ${esc(snippet(company, 30))} alerts on our <a href="https://whatsapp.com/channel/0029VbDp5Z1HwXbJkeZTAa0C" target="_blank" rel="noopener">WhatsApp Channel</a>.</p>
    </div>
    ${crossLinks(company, companiesWithJobs, "companies", prefix)}
    <p><a href="${prefix}companies/">← All companies hiring now</a></p>`,
    ld: jobs.map((j) => jobPostingLD(j, url))
  }));
}

const countyLinks = countiesWithJobs.map(([c, v]) => `<li><a href="${slugify(c)}/">${esc(c)}</a> — ${v.length} opening${v.length > 1 ? "s" : ""}</li>`).join("\n        ");
const countyEmptyText = countiesEmpty.length
  ? `<h2 style="font-size:1.05rem;">Counties without verified openings right now</h2>
    <p class="muted">${countiesEmpty.map(esc).join(" · ")}</p>
    <p class="muted">Openings appear here the moment a verified job in that county is added — join the <a href="https://whatsapp.com/channel/0029VbDp5Z1HwXbJkeZTAa0C" target="_blank" rel="noopener">WhatsApp Channel</a> so you don't miss yours.</p>`
  : "";
writePage("jobs/index.html", pageShell({
  title: `Jobs in Kenya by County ${monthYear} — Browse ${countiesWithJobs.length} Counties | KaziWave`,
  description: `Verified job openings across Kenyan counties — Nairobi, Siaya and Nationwide today, more counties added daily. Apply free. Never pay to get a job.`,
  canonical: `${SITE}/jobs/`,
  prefix: "../",
  h1: `Jobs in Kenya by county`,
  intro: `Every county page lists only verified, free-to-apply openings, updated daily.`,
  body: `
    <div class="card">
      <ul style="line-height:2;">
        ${countyLinks}
      </ul>
    </div>
    ${countyEmptyText}`,
  ld: null
}));

const companyLinks = companiesWithJobs.map(([c, v]) => `<li><a href="${slugify(c)}/">${esc(c)}</a> — ${v.length} opening${v.length > 1 ? "s" : ""}</li>`).join("\n        ");
writePage("companies/index.html", pageShell({
  title: `Companies Hiring in Kenya ${monthYear} — ${companiesWithJobs.length} Employers | KaziWave`,
  description: `${companiesWithJobs.length} verified employers hiring in Kenya right now: government ministries, NGOs and corporates. See openings and apply free via official channels.`,
  canonical: `${SITE}/companies/`,
  prefix: "../",
  h1: `Companies hiring now`,
  intro: `Verified openings only — every employer is checked against official sources before it appears.`,
  body: `
    <div class="card">
      <ul style="line-height:2;">
        ${companyLinks}
      </ul>
    </div>`,
  ld: null
}));

const allUrls = [
  { loc: `${SITE}/`, priority: "1.0" },
  { loc: `${SITE}/cv.html`, priority: "0.8" },
  { loc: `${SITE}/guides.html`, priority: "0.8" },
  { loc: `${SITE}/deals.html`, priority: "0.7" },
  { loc: `${SITE}/faq.html`, priority: "0.6" },
  { loc: `${SITE}/privacy.html`, priority: "0.3" },
  { loc: `${SITE}/terms.html`, priority: "0.3" },
  { loc: `${SITE}/jobs/`, priority: "0.9" },
  { loc: `${SITE}/companies/`, priority: "0.9" }
];
for (const [county] of countiesWithJobs) allUrls.push({ loc: `${SITE}/jobs/${slugify(county)}/`, priority: "0.8" });
for (const [company] of companiesWithJobs) allUrls.push({ loc: `${SITE}/companies/${slugify(company)}/`, priority: "0.8" });
for (const j of openJobs) allUrls.push({ loc: `${SITE}/jobs/${slugify(j.county)}/${j.id}/`, priority: "0.7" });
const lastmod = TODAY.toISOString().slice(0, 10);
fs.writeFileSync(path.join(BASE, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allUrls.map((u) => `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <priority>${u.priority}</priority>\n  </url>`).join("\n")}
</urlset>
`);

for (const dir of ["jobs", "companies"]) {
  const absDir = path.join(BASE, dir);
  if (!fs.existsSync(absDir)) continue;
  for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const rel = `${dir}/${entry.name}/`;
    if (!written.has(rel)) {
      fs.rmSync(path.join(absDir, entry.name), { recursive: true, force: true });
      console.log(`removed stale ${rel}`);
      continue;
    }
    if (dir !== "jobs") continue;
    for (const nested of fs.readdirSync(path.join(absDir, entry.name), { withFileTypes: true })) {
      if (!nested.isDirectory()) continue;
      const nestedRel = `${rel}${nested.name}/`;
      if (!written.has(nestedRel)) {
        fs.rmSync(path.join(absDir, entry.name, nested.name), { recursive: true, force: true });
        console.log(`removed stale ${nestedRel}`);
      }
    }
  }
}

console.log(`OK: wrote ${countiesWithJobs.length} county pages, ${openJobs.length} job detail pages, ${companiesWithJobs.length} company pages, 2 hubs, sitemap (${allUrls.length} URLs)`);
