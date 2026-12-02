/* ================= KaziWave app ================= */

const WHATSAPP_CHANNEL_URL = "https://whatsapp.com/channel/0029VbDp5Z1HwXbJkeZTAa0C";
const WHATSAPP_CHAT_URL = "https://wa.me/254799891192";

/* Set after deploying worker/ (see README "M-Pesa payments"): e.g. "https://kaziwave-pay.your-subdomain.workers.dev" */
const MPESA_API_BASE = "https://kaziwave.blastmugo.workers.dev";
const MPESA_PRICES = { "Standard Listing": 1000, "Featured Listing": 3500 };

const STORAGE_KEYS = {
  saved: "kaziwave_saved_jobs",
  theme: "kaziwave_theme",
  profile: "kaziwave_profile",
  status: "kaziwave_app_status",
  alerts: "kaziwave_alerts",
  lastVisit: "kaziwave_last_visit"
};

const AFFILIATE_LINKS = [
  { emoji: "📝", title: "Professional CV Templates", desc: "Kenyan-style CVs that pass ATS screening", url: "https://www.canva.com/cv-templates/" },
  { emoji: "🎓", title: "Free Online Courses", desc: "Upskill with certificates employers recognise", url: "https://www.classcentral.com/" },
  { emoji: "💻", title: "Affordable Laptops", desc: "Refurbished laptops from KSh 9,500 — Jumia deals", url: "https://jforce.jumia.co.ke/s/PZSczde" }
];

/* ---------- helpers ---------- */
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

function loadJSON(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}
function saveJSON(key, value) { localStorage.setItem(key, JSON.stringify(value)); }

function getSavedJobs() { return loadJSON(STORAGE_KEYS.saved, []); }
function isSaved(id) { return getSavedJobs().includes(id); }
function toggleSaved(id) {
  const saved = getSavedJobs();
  const idx = saved.indexOf(id);
  if (idx === -1) saved.push(id); else saved.splice(idx, 1);
  saveJSON(STORAGE_KEYS.saved, saved);
  updateSavedBadge();
}
function updateSavedBadge() {
  const n = getSavedJobs().length;
  const badge = $("#savedCount");
  badge.textContent = n;
  badge.hidden = n === 0;
}

const STATUS_META = {
  applied: { emoji: "\u2705", label: "Applied" },
  interviewing: { emoji: "🎯", label: "Interview" }
};

function jobStatus(id) { return loadJSON(STORAGE_KEYS.status, {})[id] || ""; }
function setJobStatus(id, status) {
  const all = loadJSON(STORAGE_KEYS.status, {});
  if (all[id] === status) delete all[id]; else all[id] = status;
  saveJSON(STORAGE_KEYS.status, all);
}

function daysAgo(dateStr) {
  const days = Math.floor((Date.now() - new Date(dateStr).getTime()) / 86400000);
  if (isNaN(days)) return "";
  if (days <= 0) return "Posted today";
  if (days === 1) return "Posted yesterday";
  return `Posted ${days} days ago`;
}

function formatDate(dateStr) {
  return new Date(dateStr + "T12:00:00").toLocaleDateString("en-KE",
    { day: "numeric", month: "short", year: "numeric" });
}

function isClosed(job) {
  return job.deadline ? new Date(job.deadline + "T23:59:59") < new Date() : false;
}

function daysUntil(dateStr) {
  return Math.ceil((new Date(dateStr + "T23:59:59") - Date.now()) / 86400000);
}

function deadlineBadgeHTML(job) {
  if (!job.deadline) return "";
  if (isClosed(job)) return '<span class="tag closed-tag">Applications closed</span>';
  const d = daysUntil(job.deadline);
  const cls = d <= 5 ? "tag urgent-tag" : "tag";
  return `<span class="${cls}">⏰ Closes ${formatDate(job.deadline)}</span>`;
}

function escapeHTML(str) {
  return String(str).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function highlight(text, q) {
  const safe = escapeHTML(text);
  if (!q) return safe;
  const esc = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return safe.replace(new RegExp(`(${esc})`, "gi"), "<mark>$1</mark>");
}

/* ---------- theme ---------- */
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem(STORAGE_KEYS.theme, theme);
}
applyTheme(localStorage.getItem(STORAGE_KEYS.theme) ||
  (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
$("#themeToggle").addEventListener("click", () => {
  const current = document.documentElement.getAttribute("data-theme");
  applyTheme(current === "dark" ? "light" : "dark");
});

/* ---------- views ---------- */
function showView(name) {
  $$(".view").forEach((v) => (v.hidden = v.id !== `view-${name}`));
  $$(".nav-link").forEach((b) => b.classList.toggle("active", b.dataset.view === name));
  window.scrollTo({ top: 0 });
  if (name === "saved") renderSavedJobs();
}
$$(".nav-link").forEach((b) => b.addEventListener("click", () => showView(b.dataset.view)));
$$('[data-view="home"]').forEach((b) =>
  b.addEventListener("click", (e) => { e.preventDefault(); showView("home"); }));

/* ---------- filters ---------- */
let activeCategory = "";
let activeCompany = "";

const countySelect = $("#countyFilter");
KENYA_COUNTIES.forEach((c) => {
  const opt = document.createElement("option");
  opt.value = c; opt.textContent = c;
  countySelect.appendChild(opt);
});

$("#searchInput").addEventListener("input", renderJobs);
countySelect.addEventListener("change", renderJobs);
$("#sortSelect").addEventListener("change", renderJobs);
$$("#categoryChips .chip").forEach((chip) =>
  chip.addEventListener("click", () => {
    activeCategory = chip.dataset.cat;
    $$("#categoryChips .chip").forEach((c) => c.classList.toggle("active", c === chip));
    renderJobs();
  }));

function filteredJobs() {
  const q = $("#searchInput").value.trim().toLowerCase();
  const county = countySelect.value;
  const sortMode = $("#sortSelect").value;
  return JOBS.filter((j) => {
    const matchQ = !q ||
      j.title.toLowerCase().includes(q) ||
      j.company.toLowerCase().includes(q) ||
      (j.description || "").toLowerCase().includes(q);
    const matchCounty = !county || j.county === county || (j.county || "").includes(county) || j.county === "Nationwide";
    const matchCat = !activeCategory || j.category === activeCategory;
    const matchCompany = !activeCompany || j.company === activeCompany;
    return matchQ && matchCounty && matchCat && matchCompany;
  }).sort((a, b) => {
    const closedDiff = (isClosed(a) ? 1 : 0) - (isClosed(b) ? 1 : 0);
    if (sortMode === "newest") return closedDiff || new Date(b.posted) - new Date(a.posted);
    if (sortMode === "closing") {
      const da = a.deadline ? daysUntil(a.deadline) : 9999;
      const db = b.deadline ? daysUntil(b.deadline) : 9999;
      return closedDiff || da - db;
    }
    return closedDiff || (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || new Date(b.posted) - new Date(a.posted);
  });
}

/* ---------- rendering ---------- */
function jobCardHTML(job) {
  const saved = isSaved(job.id);
  const q = $("#searchInput").value.trim();
  const st = jobStatus(job.id);
  const isNew = (Date.now() - new Date(job.posted + "T12:00:00").getTime()) < 2 * 86400000 && !isClosed(job);
  return `
  <article class="job-card ${job.featured ? "featured" : ""} ${isClosed(job) ? "closed" : ""}" data-id="${job.id}" tabindex="0" role="button"
           aria-label="View details for ${escapeHTML(job.title)}">
    ${job.featured && !isClosed(job) ? '<span class="featured-badge">⭐ FEATURED</span>' : ""}
    ${isNew ? '<span class="new-badge">NEW</span>' : ""}
    <div class="job-top">
      <h3 class="job-title">${highlight(job.title, q)}</h3>
      <span class="card-actions">
        <button class="save-btn" data-share="${job.id}" aria-label="Share this job on WhatsApp">↗</button>
        <button class="save-btn" data-report="${job.id}" aria-label="Report this job as a scam">🚩</button>
        <button class="save-btn" data-save="${job.id}" aria-label="${saved ? "Unsave" : "Save"} job">${saved ? "❤️" : "🤍"}</button>
      </span>
    </div>
    <button class="company company-link" data-company="${escapeHTML(job.company)}">${highlight(job.company, q)}</button>
    <div class="job-meta">
      <span class="tag cat-${job.category}">${escapeHTML(job.category)}</span>
      <span class="tag">📍 ${escapeHTML(job.county)}</span>
      ${deadlineBadgeHTML(job)}
      ${st ? `<span class="tag status-tag status-${st}">${STATUS_META[st].emoji} ${STATUS_META[st].label}</span>` : ""}
    </div>
    ${job.salary ? `<div class="salary">${escapeHTML(job.salary)}</div>` : ""}
    <div class="posted">${escapeHTML(daysAgo(job.posted))} · Source: ${escapeHTML(job.source || "KaziWave")}</div>
  </article>`;
}

function renderJobs() {
  const jobs = filteredJobs();
  $("#resultCount").textContent = jobs.length;
  $("#jobGrid").innerHTML = jobs.map(jobCardHTML).join("");
  $("#emptyState").hidden = jobs.length > 0;

  const featured = jobs.filter((j) => j.featured);
  $("#featuredStrip").hidden = featured.length === 0;
  $("#featuredCards").innerHTML = featured.map(jobCardHTML).join("");
}

function renderClosingSoon() {
  const el = $("#closingSoon");
  if (!el) return;
  const soon = JOBS.filter((j) => !isClosed(j) && j.deadline && daysUntil(j.deadline) <= 7)
    .sort((a, b) => daysUntil(a.deadline) - daysUntil(b.deadline))
    .slice(0, 6);
  el.hidden = soon.length === 0;
  if (!soon.length) {
    el.innerHTML = "";
    return;
  }
  const left = (j) => {
    const d = daysUntil(j.deadline);
    if (d <= 0) return "closes TODAY";
    if (d === 1) return "closes tomorrow";
    return `closes in ${d} days`;
  };
  el.innerHTML = `<h2 class="closing-title">⏰ Closing soon — don't miss out</h2>
    <div class="closing-strip">${soon.map((j) => `
      <button class="closing-chip" data-open-job="${j.id}">
        <strong>${escapeHTML(j.title)}</strong>
        <span>${escapeHTML(j.company)} · 📍 ${escapeHTML(j.county)}</span>
        <em>⏰ ${left(j)} — ${new Date(j.deadline + "T00:00:00").toLocaleDateString("en-KE", { day: "numeric", month: "short" })}</em>
      </button>`).join("")}</div>`;
}

function renderSavedJobs() {
  const saved = getSavedJobs().map((id) => JOBS.find((j) => j.id === id)).filter(Boolean);
  $("#savedGrid").innerHTML = saved.map(jobCardHTML).join("");
  $("#savedEmpty").hidden = saved.length > 0;
}

/* card clicks (delegated) */
document.addEventListener("click", (e) => {
  const saveBtn = e.target.closest("[data-save]");
  if (saveBtn) {
    e.stopPropagation();
    toggleSaved(saveBtn.dataset.save);
    renderJobs();
    if (!$("#view-saved").hidden) renderSavedJobs();
    return;
  }
  const statusBtn = e.target.closest("[data-status]");
  if (statusBtn) {
    setJobStatus(statusBtn.dataset.job, statusBtn.dataset.status);
    const now = jobStatus(statusBtn.dataset.job);
    statusBtn.parentElement.querySelectorAll("[data-status]").forEach((b) =>
      b.classList.toggle("track-on", b.dataset.status === now));
    renderJobs();
    if (!$("#view-saved").hidden) renderSavedJobs();
    return;
  }
  const shareBtn = e.target.closest("[data-share]");
  if (shareBtn) {
    e.stopPropagation();
    const job = JOBS.find((j) => j.id === shareBtn.dataset.share);
    if (job) window.open(`https://wa.me/?text=${encodeURIComponent(`${job.title} — ${job.company} via KaziWave`)}%20${encodeURIComponent(jobURL(job))}`, "_blank", "noopener");
    return;
  }
  const reportBtn = e.target.closest("[data-report]");
  if (reportBtn) {
    e.stopPropagation();
    const job = JOBS.find((j) => j.id === reportBtn.dataset.report);
    if (job) window.open(`${WHATSAPP_CHAT_URL}?text=${encodeURIComponent(`🚩 SCAM REPORT\n\nJob: ${job.title}\nListing: ${job.id} (${job.company}, ${job.county})\n\nWhat happened? Describe the scam attempt:`)}`, "_blank", "noopener");
    return;
  }
  const openChip = e.target.closest("[data-open-job]");
  if (openChip) {
    openJobModal(openChip.dataset.openJob);
    return;
  }
  const companyBtn = e.target.closest("[data-company]");
  if (companyBtn) {
    e.stopPropagation();
    activeCompany = companyBtn.dataset.company;
    showView("home");
    renderCompanyPill();
    renderJobs();
    return;
  }
  const clearBtn = e.target.closest("#clearCompany");
  if (clearBtn) {
    activeCompany = "";
    renderCompanyPill();
    renderJobs();
    return;
  }
  const card = e.target.closest(".job-card");
  if (card) openJobModal(card.dataset.id);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && document.activeElement?.classList.contains("job-card")) {
    openJobModal(document.activeElement.dataset.id);
  }
  if (e.key === "Escape") closeModal();
});

/* ---------- modal ---------- */
function applyMailto(job) {
  const profile = loadJSON(STORAGE_KEYS.profile, {});
  const name = profile.fullName ? profile.fullName : "[Your Name]";
  const phone = profile.phone ? `\nPhone: ${profile.phone}` : "";
  const city = profile.city ? `\nLocation: ${profile.city}` : "";
  const subject = encodeURIComponent(`Application for ${job.title} — ${name}`);
  const body = encodeURIComponent(
    `Dear Hiring Manager,\n\nI would like to apply for the position of ${job.title} at ${job.company}, as advertised on KaziWave.\n\nMy name is ${name}.${phone}${city}\nI have attached my CV${profile.resumeName ? ` (${profile.resumeName})` : ""} and passport photo for your consideration.\n\nThank you for your time.\n\nKind regards,\n${name}${phone}${city}`
  );
  return `mailto:${job.email}?subject=${subject}&body=${body}`;
}

function jobURL(job) {
  return `${location.origin}${location.pathname}#/job/${job.id}`;
}

function openJobModal(id, fromHash = false) {
  const job = JOBS.find((j) => j.id === id);
  if (!job) return;
  if (!fromHash) history.replaceState(null, "", `#/job/${job.id}`);
  const saved = isSaved(job.id);
  const closed = isClosed(job);
  const st = jobStatus(job.id);
  const similar = JOBS.filter((j) => j.id !== job.id && j.category === job.category && !isClosed(j)).slice(0, 3);
  const shareText = encodeURIComponent(`${job.title} — ${job.company} (${job.county}) via KaziWave`);
  $("#modalBody").innerHTML = `
    <h2 id="modalTitle">${escapeHTML(job.title)}</h2>
    <div class="company">${escapeHTML(job.company)}</div>
    <div class="job-meta">
      <span class="tag cat-${job.category}">${escapeHTML(job.category)}</span>
      <span class="tag">📍 ${escapeHTML(job.county)}</span>
      ${job.type ? `<span class="tag">${escapeHTML(job.type)}</span>` : ""}
      ${job.featured && !closed ? '<span class="tag">⭐ Featured</span>' : ""}
      ${deadlineBadgeHTML(job)}
    </div>
    ${job.salary ? `<div class="salary">💰 ${escapeHTML(job.salary)}</div>` : ""}
    <p class="posted">${escapeHTML(daysAgo(job.posted))} · Source: ${escapeHTML(job.source || "KaziWave")}</p>
    <div class="modal-desc">${escapeHTML(job.description)}</div>
    <div class="modal-actions">
      ${job.url ? `<a class="btn primary" href="${escapeHTML(job.url)}" target="_blank" rel="noopener">🌐 Apply on Website</a>` : ""}
      ${job.email ? `<a class="btn ${job.url ? "secondary" : "primary"}" href="${applyMailto(job)}">✉️ Apply by Email</a>` : ""}
      <button class="btn secondary" data-save="${job.id}" id="modalSaveBtn">${saved ? "❤️ Saved" : "🤍 Save Job"}</button>
      <a class="btn ghost" href="${WHATSAPP_CHAT_URL}?text=${encodeURIComponent(`Hi KaziWave, I have a question about the job: ${job.title} (${job.company})`)}" target="_blank" rel="noopener">💬 Ask on WhatsApp</a>
    </div>
    <div class="share-row">
      <a class="btn ghost" href="https://wa.me/?text=${shareText}%20${encodeURIComponent(jobURL(job))}" target="_blank" rel="noopener">↗ Share on WhatsApp</a>
      <button class="btn ghost" id="copyLinkBtn" data-link="${escapeHTML(jobURL(job))}">🔗 Copy link</button>
      <a class="btn ghost" href="${WHATSAPP_CHAT_URL}?text=${encodeURIComponent(`🚩 SCAM REPORT\n\nJob: ${job.title}\nListing: ${job.id} (${job.company}, ${job.county})\n\nWhat happened? Describe the scam attempt:`)}" target="_blank" rel="noopener">🚩 Report scam</a>
    </div>
    <div class="track-row">
      <span class="hint">My status:</span>
      ${Object.keys(STATUS_META).map((k) => `<button class="btn ghost track-btn ${st === k ? "track-on" : ""}" data-status="${k}" data-job="${job.id}">${STATUS_META[k].emoji} ${STATUS_META[k].label}</button>`).join("")}
    </div>
    ${similar.length ? `<h3 class="similar-title">Similar jobs</h3><div class="job-grid similar-grid">${similar.map(jobCardHTML).join("")}</div>` : ""}
    <div class="pay-warning">⚠️ NEVER PAY any fee to get this job. KaziWave and legitimate employers do not charge job seekers. Report demands for money immediately.</div>
    <p class="source-note">${job.email ? "Applications go directly to the employer&#39;s email above. " : "You will be redirected to the employer&#39;s official website. "}Attach your CV and passport photo from the "My CV" tab where required.${job.url ? `<br>Official listing: <a href="${escapeHTML(job.url)}" target="_blank" rel="noopener">${escapeHTML(job.url)}</a>` : ""}</p>`;
  $("#jobModal").hidden = false;
  document.body.style.overflow = "hidden";
}

function closeModal() {
  $("#jobModal").hidden = true;
  document.body.style.overflow = "";
  if (location.hash.startsWith("#/job/")) history.replaceState(null, "", location.pathname + location.search);
}

window.addEventListener("hashchange", () => {
  const m = location.hash.match(/^#\/job\/(.+)$/);
  if (m) openJobModal(m[1], true);
  else if (!$("#jobModal").hidden) $("#jobModal").hidden = true, document.body.style.overflow = "";
});

document.addEventListener("click", (e) => {
  const copyBtn = e.target.closest("#copyLinkBtn");
  if (copyBtn && navigator.clipboard) {
    navigator.clipboard.writeText(copyBtn.dataset.link);
    copyBtn.textContent = "✅ Copied!";
    setTimeout(() => (copyBtn.textContent = "🔗 Copy link"), 2000);
  }
});
$("#closeModal").addEventListener("click", closeModal);
$("#jobModal").addEventListener("click", (e) => { if (e.target.id === "jobModal") closeModal(); });

/* re-sync save button inside modal after toggle */
document.addEventListener("click", (e) => {
  if (e.target.closest("#modalSaveBtn")) {
    const btn = e.target.closest("#modalSaveBtn");
    btn.textContent = isSaved(btn.dataset.save) ? "❤️ Saved" : "🤍 Save Job";
  }
});

/* ---------- affiliate ---------- */
$("#affiliateCards").innerHTML = AFFILIATE_LINKS.map((a) => `
  <a class="affiliate-card" href="${a.url}" target="_blank" rel="sponsored noopener">
    <span class="emoji">${a.emoji}</span>
    <span><strong>${escapeHTML(a.title)}</strong><span class="muted">${escapeHTML(a.desc)}</span></span>
  </a>`).join("");

/* ---------- profile & uploads ---------- */
function loadProfile() {
  const p = loadJSON(STORAGE_KEYS.profile, {});
  $("#fullName").value = p.fullName || "";
  $("#phone").value = p.phone || "";
  $("#city").value = p.city || "";
  if (p.photo) {
    $("#photoPreview").src = p.photo;
    $("#photoPreview").hidden = false;
    $("#removePhoto").hidden = false;
  }
  if (p.resumeName) {
    $("#resumeInfo").textContent = `📎 ${p.resumeName}`;
    $("#resumeInfo").hidden = false;
    $("#removeResume").hidden = false;
  }
}

function updateProfile(patch) {
  const p = { ...loadJSON(STORAGE_KEYS.profile, {}), ...patch };
  saveJSON(STORAGE_KEYS.profile, p);
}

["fullName", "phone", "city"].forEach((id) =>
  $("#" + id).addEventListener("input", (e) => updateProfile({ [id]: e.target.value.trim() })));

function readImageFile(file, cb) {
  const reader = new FileReader();
  reader.onload = () => cb(reader.result);
  reader.readAsDataURL(file);
}

$("#photoInput").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  if (file.size > 2 * 1024 * 1024) return alert("Photo is too large. Please choose one under 2 MB.");
  readImageFile(file, (data) => {
    updateProfile({ photo: data });
    $("#photoPreview").src = data;
    $("#photoPreview").hidden = false;
    $("#removePhoto").hidden = false;
  });
});

$("#removePhoto").addEventListener("click", () => {
  updateProfile({ photo: null });
  $("#photoPreview").hidden = true;
  $("#removePhoto").hidden = true;
  $("#photoInput").value = "";
});

$("#resumeInput").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  if (file.size > 4 * 1024 * 1024) return alert("File is too large. Please keep it under 4 MB.");
  readImageFile(file, (data) => {
    updateProfile({ resumeName: file.name, resumeData: data });
    $("#resumeInfo").textContent = `📎 ${file.name}`;
    $("#resumeInfo").hidden = false;
    $("#removeResume").hidden = false;
  });
});

$("#removeResume").addEventListener("click", () => {
  updateProfile({ resumeName: null, resumeData: null });
  $("#resumeInfo").hidden = true;
  $("#removeResume").hidden = true;
  $("#resumeInput").value = "";
});

/* ---------- employer listing request ---------- */
let currentListingRef = null;

function currentPackage() {
  return $("#efPackage").value.split(" (")[0];
}

function listingPayload() {
  return {
    company: $("#efCompany").value.trim(),
    contact: $("#efContact").value.trim(),
    email: $("#efEmail").value.trim(),
    phone: $("#efPhone").value.trim(),
    title: $("#efJobTitle").value.trim(),
    county: $("#efCounty").value,
    category: $("#efCategory").value,
    package: currentPackage(),
    details: $("#efDetails").value.trim()
  };
}

function employerRequestText() {
  const p = listingPayload();
  const lines = [
    `Company: ${p.company}`,
    `Contact: ${p.contact}`,
    `Email: ${p.email}`,
    `Phone: ${p.phone}`,
    `Job title: ${p.title}`,
    `County: ${p.county || "—"}`,
    `Category: ${p.category || "—"}`,
    `Package: ${$("#efPackage").value}`
  ];
  if (currentListingRef) lines.push(`Reference: ${currentListingRef}`);
  lines.push("", "Job details:", p.details);
  return lines.join("\n");
}

async function createListing() {
  const res = await fetch(`${MPESA_API_BASE}/api/listings`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(listingPayload())
  });
  const data = await res.json();
  if (!res.ok || !data.ok) throw new Error(data.message || "Could not save your request.");
  currentListingRef = data.ref;
  return data;
}

$("#employerForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = $("#employerForm button[type=submit]");
  btn.disabled = true;
  if (MPESA_API_BASE && !currentListingRef && currentPackage() !== "Bulk / Agency") {
    try {
      const data = await createListing();
      $("#payRow").hidden = false;
      showPayStatus(`📋 Request saved — your reference is ${data.ref}. Tap Pay with M-Pesa, or continue by email/WhatsApp.`, "success");
    } catch (err) {
      if (!String(err.message).includes("not configured")) {
        showPayStatus(`⚠️ ${err.message}`, "error");
      }
    }
  }
  btn.disabled = false;
  location.href = `mailto:employers@kaziwave.co.ke?subject=${
    encodeURIComponent(`Listing request — ${$("#efCompany").value.trim()} (${currentPackage()})`)
  }&body=${encodeURIComponent(employerRequestText())}`;
});

$("#efWhatsapp").addEventListener("click", () => {
  window.open(`${WHATSAPP_CHAT_URL}?text=${encodeURIComponent(employerRequestText())}`, "_blank", "noopener");
});

/* ---------- M-Pesa STK push (employer payments) ---------- */
function mpesaAmount() {
  return MPESA_PRICES[currentPackage()] || null;
}

function normalizeMpesaPhone(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (/^0[17]\d{8}$/.test(digits)) return `254${digits.slice(1)}`;
  if (/^254[17]\d{8}$/.test(digits)) return digits;
  if (/^[17]\d{8}$/.test(digits)) return `254${digits}`;
  return null;
}

function showPayStatus(text, tone) {
  const el = $("#payStatus");
  el.textContent = text;
  el.className = `pay-status${tone ? ` ${tone}` : ""}`;
  el.hidden = false;
}

async function pollPayment(checkoutRequestId) {
  const deadline = Date.now() + 100000;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 4000));
    try {
      const res = await fetch(`${MPESA_API_BASE}/api/status?checkoutRequestId=${encodeURIComponent(checkoutRequestId)}`);
      if (res.ok) {
        const data = await res.json();
        if (data.ok && ["paid", "failed"].includes(data.status)) return data.status;
      }
    } catch {}
  }
  return "unknown";
}

async function listingStatus(ref) {
  try {
    const res = await fetch(`${MPESA_API_BASE}/api/listings/${encodeURIComponent(ref)}`);
    const data = await res.json();
    if (res.ok && data.ok) return data.listing.status;
  } catch {}
  return null;
}

$("#efPay").addEventListener("click", async () => {
  if (!$("#employerForm").reportValidity()) return;
  const amount = mpesaAmount();
  if (!amount) return showPayStatus("For Bulk / Agency packages we will invoice you on WhatsApp or email.");
  const phone = normalizeMpesaPhone($("#efPhone").value);
  if (!phone) return showPayStatus("Enter a valid Safaricom number in the phone field (e.g. 0712 345 678).", "error");
  const btn = $("#efPay");
  btn.disabled = true;
  showPayStatus("Saving your request…");
  try {
    if (!currentListingRef) await createListing();
    showPayStatus(`📋 Reference ${currentListingRef} — sending M-Pesa prompt…`);
    const res = await fetch(`${MPESA_API_BASE}/api/stkpush`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, amount, ref: currentListingRef })
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.message || "Could not send the M-Pesa prompt.");
    showPayStatus(`📱 Check your phone — enter your M-Pesa PIN to pay KSh ${amount.toLocaleString("en-KE")}. Reference ${currentListingRef}.`, "pending");
    const outcome = await pollPayment(data.checkoutRequestId);
    if (outcome === "paid") {
      const status = await listingStatus(currentListingRef);
      if (status === "published") {
        showPayStatus(`🟢 Payment received and your listing is LIVE on KaziWave! Reference ${currentListingRef}.`, "success");
      } else {
        showPayStatus(`✅ Payment received! Your listing is under quick review and goes live shortly. Keep reference ${currentListingRef}.`, "success");
      }
    } else if (outcome === "failed") {
      showPayStatus("❌ The payment did not go through. You can try again or confirm on WhatsApp.", "error");
    } else {
      showPayStatus(`⏳ If you completed the payment, keep reference ${currentListingRef} — track it any time in "Track your listing" below. We publish paid listings after a quick review.`);
    }
  } catch (err) {
    showPayStatus(`⚠️ ${err.message}`, "error");
  } finally {
    btn.disabled = false;
  }
});

/* ---------- track listing ---------- */
$("#trackBtn").addEventListener("click", async () => {
  const ref = $("#trackRef").value.trim().toUpperCase();
  const out = $("#trackResult");
  out.hidden = false;
  if (!/^KW-[A-Z0-9]{6}$/.test(ref)) {
    out.textContent = "Enter your reference in the format KW-AB12CD (shown when you submitted the request).";
    return;
  }
  out.textContent = "Checking…";
  try {
    const res = await fetch(`${MPESA_API_BASE}/api/listings/${encodeURIComponent(ref)}`);
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error("Reference not found — check it and try again.");
    const l = data.listing;
    out.textContent = {
      awaiting_payment: `⏳ Awaiting payment (KSh ${(l.amount || 0).toLocaleString("en-KE")}). Submit the form again and tap Pay with M-Pesa.`,
      paying: "📱 Payment prompt sent — enter your M-Pesa PIN on your phone.",
      paid: "✅ Payment received — your listing is being reviewed and goes live shortly.",
      published: "🟢 Your listing is LIVE on KaziWave!",
      rejected: "❌ This listing was not approved. Contact us on WhatsApp for details."
    }[l.status] || `Status: ${l.status}`;
  } catch (err) {
    out.textContent = `⚠️ ${err.message}`;
  }
});

/* ---------- live employer-published listings ---------- */
function listingToJob(l) {
  return {
    id: "emp-" + String(l.ref || "").replace("KW-", "").toLowerCase(),
    title: l.title,
    company: l.company,
    county: l.county || "Nairobi",
    category: ["Casual", "Corporate", "Government", "NGO", "Internship"].includes(l.category) ? l.category : "Corporate",
    type: "",
    salary: "",
    posted: String(l.postedAt || "").slice(0, 10) || "2026-12-01",
    url: "",
    email: l.email,
    source: "Employer listing via KaziWave",
    featured: l.package === "Featured Listing",
    description: `${l.details}\n\nApply with your CV to: ${l.email}\nListing reference: ${l.ref}. KaziWave never charges job seekers.`
  };
}

async function loadEmployerListings() {
  if (!MPESA_API_BASE) return;
  try {
    const res = await fetch(`${MPESA_API_BASE}/api/listings/published`);
    if (!res.ok) return;
    const data = await res.json();
    const jobs = (data.listings || []).map(listingToJob).filter((j) => !JOBS.some((x) => x.id === j.id));
    if (jobs.length) {
      JOBS.push(...jobs);
      renderJobs();
      renderClosingSoon();
      const live = JOBS.filter((j) => !isClosed(j)).length;
      $("#statsBar").innerHTML = `📋 <strong>${live}</strong> live jobs · 🗺 <strong>${new Set(JOBS.map((x) => x.county)).size}</strong> counties · 🆕 updated daily`;
    }
  } catch {}
}

$("#clearAll").addEventListener("click", () => {
  if (!confirm("Delete saved jobs, CV, photo and profile from this device?")) return;
  Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
  location.reload();
});

/* ---------- stats bar ---------- */
function renderStatsBar() {
  const live = JOBS.filter((j) => !isClosed(j)).length;
  const counties = new Set(JOBS.map((j) => j.county)).size;
  $("#statsBar").innerHTML = `📋 <strong>${live}</strong> live jobs \u00b7 🗺 <strong>${counties}</strong> counties \u00b7 🆕 updated daily`;
}

/* ---------- company filter pill ---------- */
function renderCompanyPill() {
  const pill = $("#companyPill");
  if (!activeCompany) { pill.hidden = true; return; }
  pill.innerHTML = `🏢 Jobs at <strong>${escapeHTML(activeCompany)}</strong> <button id="clearCompany" class="pill-x" aria-label="Clear company filter">\u2715</button>`;
  pill.hidden = false;
}

/* ---------- job alerts (on-device) ---------- */
function getAlertPrefs() { return loadJSON(STORAGE_KEYS.alerts, null); }

function renderAlertUI() {
  const prefs = getAlertPrefs();
  $("#alertToggle").textContent = prefs ? "🔔 Alerts on \u2014 tap to turn off" : "🔔 Alert me about these jobs";
  $("#alertToggle").classList.toggle("alert-on", !!prefs);
  $("#alertHint").textContent = prefs
    ? `Watching: ${prefs.cat || "All categories"} \u00b7 ${prefs.county || "All counties"} \u2014 new matches show here next visit`
    : "Set once \u2014 we show new matches each time you return (on this device).";
}

$("#alertToggle").addEventListener("click", () => {
  if (getAlertPrefs()) localStorage.removeItem(STORAGE_KEYS.alerts);
  else saveJSON(STORAGE_KEYS.alerts, { county: countySelect.value, cat: activeCategory });
  renderAlertUI();
});

function renderAlertBanner() {
  const prefs = getAlertPrefs();
  const last = loadJSON(STORAGE_KEYS.lastVisit, 0);
  if (!prefs || !last) return;
  const newMatches = JOBS.filter((j) => {
    if (new Date(j.posted + "T12:00:00").getTime() <= last || isClosed(j)) return false;
    const matchCounty = !prefs.county || j.county === prefs.county || j.county === "Nationwide";
    const matchCat = !prefs.cat || j.category === prefs.cat;
    return matchCounty && matchCat;
  });
  if (!newMatches.length) return;
  const banner = $("#alertBanner");
  banner.innerHTML = `🔔 <strong>${newMatches.length} new job${newMatches.length === 1 ? "" : "s"}</strong> match your alert \u2014 ${escapeHTML(newMatches.slice(0, 3).map((j) => j.title).join(" \u00b7 "))} <button id="showMatches" class="btn primary">Show them</button>`;
  banner.hidden = false;
  $("#showMatches").addEventListener("click", () => {
    countySelect.value = prefs.county || "";
    activeCategory = prefs.cat || "";
    $$("#categoryChips .chip").forEach((c) => c.classList.toggle("active", c.dataset.cat === activeCategory));
    renderJobs();
    banner.hidden = true;
    window.scrollTo({ top: 0 });
  });
}

/* ---------- install app (PWA) ---------- */
let deferredInstall = null;
const IS_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const STANDALONE = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredInstall = e;
  const btn = $("#installBtn");
  if (btn && !STANDALONE) {
    btn.textContent = "📲 Install KaziWave as an app";
    btn.hidden = false;
  }
});

window.addEventListener("appinstalled", () => {
  deferredInstall = null;
  const btn = $("#installBtn");
  if (btn) btn.hidden = true;
});

document.addEventListener("click", async (e) => {
  if (!e.target.closest("#installBtn")) return;
  if (deferredInstall) {
    deferredInstall.prompt();
    await deferredInstall.userChoice;
    deferredInstall = null;
    $("#installBtn").hidden = true;
    return;
  }
  if (IS_IOS && !STANDALONE) {
    alert("On iPhone/iPad: tap the Share button ⬆️ at the bottom of Safari, then choose \u201cAdd to Home Screen\u201d.");
  }
});

if (IS_IOS && !STANDALONE) {
  /* iOS Safari never fires beforeinstallprompt — show the button with the manual flow */
  const btn = $("#installBtn");
  if (btn) {
    btn.textContent = "📲 Add KaziWave to Home Screen";
    btn.hidden = false;
  }
}

/* ---------- init ---------- */
KENYA_COUNTIES.forEach((c) => {
  const opt = document.createElement("option");
  opt.value = c; opt.textContent = c;
  $("#efCounty").appendChild(opt);
});
if (MPESA_API_BASE) $("#payRow").hidden = false;

renderStatsBar();
renderAlertBanner();
saveJSON(STORAGE_KEYS.lastVisit, Date.now());
loadProfile();
updateSavedBadge();
renderJobs();
renderClosingSoon();
renderAlertUI();
renderCompanyPill();
loadEmployerListings();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

const hashJob = location.hash.match(/^#\/job\/(.+)$/);
if (hashJob) openJobModal(decodeURIComponent(hashJob[1]), true);
