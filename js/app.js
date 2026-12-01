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
function employerRequestText() {
  return [
    `Company: ${$("#efCompany").value.trim()}`,
    `Contact: ${$("#efContact").value.trim()}`,
    `Email: ${$("#efEmail").value.trim()}`,
    `Phone: ${$("#efPhone").value.trim()}`,
    `Package: ${$("#efPackage").value}`,
    "",
    "Job details:",
    $("#efDetails").value.trim()
  ].join("\n");
}

$("#employerForm").addEventListener("submit", (e) => {
  e.preventDefault();
  location.href = `mailto:employers@kaziwave.co.ke?subject=${
    encodeURIComponent(`Listing request — ${$("#efCompany").value.trim()} (${$("#efPackage").value.split(" (")[0]})`)
  }&body=${encodeURIComponent(employerRequestText())}`;
});

$("#efWhatsapp").addEventListener("click", () => {
  window.open(`${WHATSAPP_CHAT_URL}?text=${encodeURIComponent(employerRequestText())}`, "_blank", "noopener");
});

/* ---------- M-Pesa STK push (employer payments) ---------- */
function mpesaAmount() {
  const pkg = $("#efPackage").value.split(" (")[0];
  return MPESA_PRICES[pkg] || null;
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
  const deadline = Date.now() + 90000;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 4000));
    try {
      const res = await fetch(`${MPESA_API_BASE}/api/status?checkoutRequestId=${encodeURIComponent(checkoutRequestId)}`);
      if (res.ok) {
        const data = await res.json();
        if (data.ok && data.status === "paid") return "paid";
        if (data.ok && data.status === "failed") return "failed";
      }
    } catch {}
  }
  return "unknown";
}

$("#efPay").addEventListener("click", async () => {
  if (!$("#employerForm").reportValidity()) return;
  const amount = mpesaAmount();
  if (!amount) return showPayStatus("For Bulk / Agency packages we will invoice you on WhatsApp or email.");
  const phone = normalizeMpesaPhone($("#efPhone").value);
  if (!phone) return showPayStatus("Enter a valid Safaricom number in the phone field (e.g. 0712 345 678).", "error");
  const btn = $("#efPay");
  btn.disabled = true;
  showPayStatus("Sending M-Pesa prompt\u2026");
  try {
    const res = await fetch(`${MPESA_API_BASE}/api/stkpush`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, amount, reference: $("#efCompany").value.trim() })
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.message || "Could not send the M-Pesa prompt.");
    showPayStatus(`📱 Check your phone \u2014 enter your M-Pesa PIN to pay KSh ${amount.toLocaleString("en-KE")}.`, "pending");
    const outcome = await pollPayment(data.checkoutRequestId);
    if (outcome === "paid") {
      showPayStatus("\u2705 Payment received! Send your listing details on WhatsApp and we will publish within 24 hours.", "success");
    } else if (outcome === "failed") {
      showPayStatus("\u274C The payment did not go through. You can try again or confirm on WhatsApp.", "error");
    } else {
      showPayStatus("\u23F3 If you completed the payment, send the M-Pesa confirmation SMS to +254 799 891 192 on WhatsApp so we can confirm and publish your listing.");
    }
  } catch (err) {
    showPayStatus(`\u26A0\uFE0F ${err.message}`, "error");
  } finally {
    btn.disabled = false;
  }
});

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

/* ---------- init ---------- */
if (MPESA_API_BASE) $("#payRow").hidden = false;

renderStatsBar();
renderAlertBanner();
saveJSON(STORAGE_KEYS.lastVisit, Date.now());
loadProfile();
updateSavedBadge();
renderJobs();
renderAlertUI();
renderCompanyPill();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

const hashJob = location.hash.match(/^#\/job\/(.+)$/);
if (hashJob) openJobModal(decodeURIComponent(hashJob[1]), true);
