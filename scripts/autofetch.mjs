/*
 * KaziWave daily job fetcher — zero-dependency, runs in GitHub Actions.
 *
 * Pulls fresh Kenyan job adverts from public WordPress APIs (Career Point Kenya,
 * Opportunities for Young Kenyans), filters out scams/digests, dedupes against
 * the existing listings, prunes expired deadlines, and appends new jobs to
 * js/jobs.js. Landing pages + sitemap are regenerated afterwards by
 * scripts/generate-pages.mjs (CI runs it right after this script).
 *
 * AUTO-SOURCED JOB LIFETIME: an auto-fetched job never stays live longer than
 * MAX_AGE_DAYS (15) calendar days — each import gets a deadline of posted+14
 * (posted day counts as day 1), and entries older than that are pruned on the
 * next run even if they carried no deadline.
 *
 * Safety rails:
 * - NEVER adds a job whose title/excerpt mentions application, registration or
 *   processing fees (KaziWave rule: job seekers never pay).
 * - Skips digest/roundup posts and career-advice posts.
 * - Max 6 new jobs per run (--limit to change), deduped by title + URL.
 * - Everything keeps its source URL so humans can verify.
 *
 * Usage: node scripts/autofetch.mjs [--limit=6] [--dry-run]
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const JOBS_FILE = path.join(ROOT, "js", "jobs.js");
const COUNTIES_FILE = path.join(ROOT, "js", "counties.js");

const args = process.argv.slice(2);
const DRY_RUN = args.includes("--dry-run");
const limitArg = args.find((a) => a.startsWith("--limit="));
const LIMIT = limitArg ? Math.max(1, parseInt(limitArg.split("=")[1], 10) || 6) : 6;

/* Auto-fetched jobs disappear at most 15 calendar days after they were posted. */
const MAX_AGE_DAYS = 15;

function addDays(dateStr, n) {
  const d = new Date(dateStr + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function isAutoFetched(j) {
  return /auto-fetched/i.test(String(j.source || ""));
}

const SOURCES = [
  {
    name: "Career Point Kenya",
    url: "https://www.careerpointkenya.co.ke/wp-json/wp/v2/posts?per_page=20&orderby=date&order=desc",
    home: "https://www.careerpointkenya.co.ke",
  },
  {
    name: "Opportunities for Young Kenyans",
    url: "https://opportunitiesforyoungkenyans.co.ke/wp-json/wp/v2/posts?per_page=20&orderby=date&order=desc",
    home: "https://opportunitiesforyoungkenyans.co.ke",
  },
];

// Content that disqualifies a post outright.
const SCAM_RE =
  /(registration\s+fee|processing\s+fee|application\s+fee|booking\s+fee|slot\s+fee|pay\s+ksh|paying\s+ksh|ksh\s?[\d,]+\s*(?:fee|via\s+mpesa)|earn\s+(?:ksh|money)\s+(?:daily|weekly)|sms\s+.{0,10}to\s+\d{4,})/i;
const DIGEST_RE =
  /(today'?s\s+(?:latest\s+)?jobs|jobs\s+in\s+kenya\s+today|this\s+week'?s|weekly\s+digest|round\s?-?\s?up|job\s+alerts?\s+today|vacancies?\s+today|career\s+advice|how\s+to\s+(?:write|pass|apply))/i;
const NON_KENYA_RE =
  /\b(tanzania|tanzanian|dar es salaam|zanzibar|uganda|kampala|rwanda|kigali|burundi|ethiopia|addis ababa|somalia|mogadishu|dodoma|arusha)\b/i;
const KENYA_RE =
  /\b(kenya|kenyan|nairobi|mombasa|kisumu|nakuru|eldoret|thika|malaba|namanga|kisii|machakos|kakamega|kericho|nyeri|nationwide)\b/i;

function decodeEntities(s) {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&#8217;|&rsquo;/g, "'")
    .replace(/&#8216;|&lsquo;/g, "'")
    .replace(/&#8220;|&ldquo;|&#8221;|&rdquo;/g, '"')
    .replace(/&#8211;|&ndash;/g, "\u2013")
    .replace(/&#8212;|&mdash;/g, "\u2014")
    .replace(/&quot;/g, '"')
    .replace(/&#038;|&#38;/g, "&")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => {
      try { return String.fromCodePoint(parseInt(n, 10)); } catch { return ""; }
    })
    .replace(/&[a-z]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stripHtml(s) {
  return decodeEntities(String(s || "").replace(/<[^>]*>/g, " "));
}

function loadCounties() {
  const src = fs.readFileSync(COUNTIES_FILE, "utf8") + "\nreturn KENYA_COUNTIES;";
  const counties = new Function(src)();
  if (!Array.isArray(counties) || counties.length < 40) throw new Error("Could not parse js/counties.js");
  return counties;
}

function loadJobs() {
  const src = fs.readFileSync(JOBS_FILE, "utf8") + "\nreturn JOBS;";
  const jobs = new Function(src)();
  if (!Array.isArray(jobs)) throw new Error("Could not parse js/jobs.js");
  return jobs;
}

function nextId(existing) {
  let max = 100;
  for (const j of existing) {
    const n = parseInt(String(j.id).replace(/\D/g, ""), 10);
    if (Number.isFinite(n) && n > max) max = n;
  }
  return () => "kw-" + String(++max).padStart(3, "0");
}

function detectCounty(text, counties) {
  for (const c of counties) {
    const esc = c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp("\\b" + esc + "\\b", "i").test(text)) return c;
  }
  return "Nationwide";
}

function detectCategory(text) {
  const t = text.toLowerCase();
  if (/\b(internship|intern|attachment|graduate trainee|industrial attach)\b/.test(t)) return "Internship";
  if (/\b(cpsb|public service board|county government|ministry|tsc|teachers service|kdf|defence forces|psc\b|prisons|police|national youth|nys\b|authority|regulatory|commission\b|parastatal|authority of kenya)\b/.test(t) || /\bgovernment\b/.test(t)) return "Government";
  if (/\b(ngo|non-?governmental|foundation|trust\b|community based|programme officer|project officer|mev|monitoring|humanitarian|unhcr|unicef|world vision|red cross| CRS\b)\b/.test(t) || /\bungo\b/.test(t)) return "NGO";
  if (/\b(casual|waiter|waitress|cleaner|loader|house ?girl|house ?help|driver (?:job|needed)|askari|guard|labourer)\b/.test(t)) return "Casual";
  return "Corporate";
}

function extractCompany(title, sourceName) {
  const clean = (s) =>
    decodeEntities(
      s
        .replace(/\s*\((?:internal\/\s*external|external\/\s*internal)[^)]*\)\s*$/i, "")
        .replace(/\s*\u2013\s*$/, "")
        .trim()
    );
  let m = title.match(/\b(?:at|with)\s+(.+)$/i);
  if (m) return clean(m[1]);
  m = title.match(/^(.*?)\s+Job\s+(.+)$/i);
  if (m && m[2].length <= 60) return clean(m[2].replace(/^[^A-Za-z0-9]+/, ""));
  m = title.match(/^(.+?)\s+Hiring$/i);
  if (m) return clean(m[1]);
  return "Kenya employer (see " + sourceName + ")";
}

function normalizeKey(title) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 70);
}

function buildDescription(excerpt, sourceName, url) {
  let body = stripHtml(excerpt).slice(0, 900).trim();
  if (body.length >= 890) body = body.slice(0, body.lastIndexOf(" ", 880)) + "\u2026";
  return (
    body +
    "\n\nDuties, requirements and application steps are in the full advert \u2014 open the link above and apply directly via the employer's official portal or address before the stated deadline." +
    "\n\nImported automatically from " + sourceName + " on " + new Date().toISOString().slice(0, 10) + " \u2014 always open the advert to verify details before applying." +
    "\n\nApplication is FREE \u2014 never pay any fee to apply for a job."
  );
}

async function fetchSource(source) {
  const res = await fetch(source.url, {
    headers: { "User-Agent": "KaziWaveJobBot/1.0 (+https://kaziwave.site)" },
  });
  if (!res.ok) throw new Error("HTTP " + res.status);
  const posts = await res.json();
  if (!Array.isArray(posts)) throw new Error("Unexpected response shape");
  return posts;
}

function postToJob(post, source, counties, idGen, today) {
  const title = decodeEntities(post.title?.rendered || "").replace(/\s+/g, " ").trim();
  if (!title || title.length < 12 || title.length > 160) return null;
  if (DIGEST_RE.test(title)) return null;
  const excerpt = post.excerpt?.rendered || "";
  if (SCAM_RE.test(title + " " + excerpt)) return null;
  const url = (post.link || "").trim();
  if (!/^https:\/\//.test(url)) return null;
  const text = title + " " + stripHtml(excerpt).slice(0, 400) + " " + url;
  if (NON_KENYA_RE.test(text) && !KENYA_RE.test(text)) return null;
  const posted = (post.date_gmt || post.date || today).slice(0, 10);

  return {
    id: idGen(),
    title,
    company: extractCompany(title, source.name),
    county: detectCounty(text, counties),
    category: detectCategory(text),
    type: "See advert",
    salary: "As per advert",
    posted,
    /* hard lifetime cap: posted day counts as day 1, so posted+14 = 15 days max */
    deadline: addDays(posted, MAX_AGE_DAYS - 1),
    url,
    source: source.name + " (auto-fetched)",
    featured: false,
    description: buildDescription(excerpt, source.name, url),
  };
}

function jobToSource(j) {
  return (
    "  {\n" +
    `    id: ${JSON.stringify(j.id)},\n` +
    `    title: ${JSON.stringify(j.title)},\n` +
    `    company: ${JSON.stringify(j.company)},\n` +
    `    county: ${JSON.stringify(j.county)},\n` +
    `    category: ${JSON.stringify(j.category)},\n` +
    `    type: ${JSON.stringify(j.type)},\n` +
    `    salary: ${JSON.stringify(j.salary)},\n` +
    `    posted: ${JSON.stringify(j.posted)},\n` +
    (j.deadline ? `    deadline: ${JSON.stringify(j.deadline)},\n` : "") +
    `    url: ${JSON.stringify(j.url)},\n` +
    `    source: ${JSON.stringify(j.source)},\n` +
    `    featured: ${j.featured ? "true" : "false"},\n` +
    `    description: ${JSON.stringify(j.description)}\n` +
    "  }"
  );
}

function appendJobs(rawText, newJobs) {
  const idx = rawText.lastIndexOf("];");
  if (idx === -1) throw new Error("Could not find end of JOBS array in js/jobs.js");
  const prefix = rawText.slice(0, idx).replace(/\s*$/, "");
  return prefix + ",\n" + newJobs.map(jobToSource).join(",\n") + "\n];\n";
}

async function main() {
  const today = new Date().toISOString().slice(0, 10);
  const counties = loadCounties();
  const existing = loadJobs();

  const seenTitles = new Set(existing.map((j) => normalizeKey(j.title)));
  const seenUrls = new Set(existing.map((j) => j.url).filter(Boolean));
  const idGen = nextId(existing);

  const newJobs = [];
  for (const source of SOURCES) {
    try {
      const posts = await fetchSource(source);
      let added = 0;
      for (const post of posts) {
        if (newJobs.length >= LIMIT) break;
        const job = postToJob(post, source, counties, idGen, today);
        if (!job) continue;
        const tKey = normalizeKey(job.title);
        if (seenTitles.has(tKey) || seenUrls.has(job.url)) continue;
        seenTitles.add(tKey);
        seenUrls.add(job.url);
        newJobs.push(job);
        added++;
      }
      console.log(`OK ${source.name}: ${added} new job(s) from ${posts.length} posts`);
    } catch (err) {
      console.log(`SKIP ${source.name}: ${err.message}`);
    }
  }

  const expired = existing.filter(
    (j) =>
      (j.deadline && j.deadline < today) ||
      (isAutoFetched(j) && addDays(j.posted, MAX_AGE_DAYS) <= today)
  );
  if (expired.length) {
    console.log(`Pruning ${expired.length} expired job(s) (past deadline or older than ${MAX_AGE_DAYS} days): ${expired.map((j) => j.id).join(", ")}`);
  }

  if (!newJobs.length && !expired.length) {
    console.log("Nothing to update \u2014 js/jobs.js untouched.");
    return;
  }

  if (DRY_RUN) {
    console.log(`DRY RUN \u2014 would add ${newJobs.length} job(s):`);
    for (const j of newJobs) console.log(`  ${j.id} [${j.category}] ${j.title} \u2014 ${j.company} (${j.county})`);
    return;
  }

  const kept = existing.filter(
    (j) =>
      !((j.deadline && j.deadline < today) ||
        (isAutoFetched(j) && addDays(j.posted, MAX_AGE_DAYS) <= today))
  );
  let raw = fs.readFileSync(JOBS_FILE, "utf8");
  if (newJobs.length) raw = appendJobs(raw, newJobs);
  if (expired.length) {
    // Remove expired entries by rebuilding each entry block.
    for (const j of expired) {
      const entryRe = new RegExp("\\n  \\{[^{}]*?id: \"" + j.id.replace(/[-]/g, "\\-") + "\"[\\s\\S]*?\\n  \\},?", "");
      if (!entryRe.test(raw)) {
        console.log(`WARN: could not remove expired entry ${j.id} automatically \u2014 remove it by hand`);
        continue;
      }
      raw = raw.replace(entryRe, "\n");
    }
    raw = raw.replace(/,\s*(\n\];)/, "$1");
  }
  fs.writeFileSync(JOBS_FILE, raw);

  const finalJobs = loadJobs();
  const ids = new Set(finalJobs.map((j) => j.id));
  if (ids.size !== finalJobs.length) throw new Error("Duplicate ids after write \u2014 aborting");
  console.log(`WROTE js/jobs.js: +${newJobs.length} new, -${expired.length} expired, total ${finalJobs.length} jobs`);
}

main().catch((err) => {
  console.error("AUTOFETCH FAILED:", err.message);
  process.exit(1);
});
