const $ = (sel) => document.querySelector(sel);

$("#dealsGrid").innerHTML = (typeof DEALS !== "undefined" ? DEALS : [])
  .map(
    (d) => `
  <a class="affiliate-card" href="${d.url}" target="_blank" rel="sponsored noopener">
    <span class="emoji">${d.emoji}</span>
    <span><strong>${d.title}</strong><span class="muted">${d.desc}</span></span>
    <span class="affiliate-cta">Get it on Jumia →</span>
  </a>`
  )
  .join("");
