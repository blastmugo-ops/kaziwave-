const CACHE = "kaziwave-v11";
const ASSETS = [
  "./",
  "index.html",
  "privacy.html",
  "terms.html",
  "cv.html",
  "admin.html",
  "guides.html",
  "faq.html",
  "deals.html",
  "css/styles.css",
  "js/counties.js",
  "js/deals.js",
  "js/deals-page.js",
  "js/jobs.js",
  "js/app.js",
  "manifest.json",
  "assets/icon-192.png",
  "assets/icon-512.png",
  "assets/logo-mark.png",
  "assets/favicon.png",
  "assets/icon-512.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* Pages and assets: network-first (fall back to cache offline) so updates land
   immediately; only when the network fails do we serve the cached copy. */
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request).then((cached) => cached || caches.match("./")))
  );
});
