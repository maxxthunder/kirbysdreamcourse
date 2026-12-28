// Offline copy of the page: the page itself and its scripts are fetched fresh when online (cached for offline), everything else
// (screenshots, icons, patches) comes from the cache once it has been seen, and is refreshed when online.
const CACHE = "kdc-v9";
const CORE = ["./", "index.html", "holes.html", "print.html", "make.html", "manifest.webmanifest", "docs/img/icon-192.png", "docs/img/favicon.png"];

self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE))); self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET" || r.url.endsWith(".pdf")) return;   // the book as one file is too big to keep a copy of
  const put = res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); } return res; };
  if (r.mode === "navigate") {   // the page: network first, so updates show up; the cached copy when offline
    const home = new URL(r.url).pathname.replace(/index\.html$/, "") === new URL(self.registration.scope).pathname;
    e.respondWith(fetch(r).then(put).catch(() => caches.match(r).then(m => m || (home ? caches.match("index.html") : Response.error()))));   // a story or cart page not seen yet has no offline copy
    return;
  }
  if (r.url.includes("/docs/js/")) return e.respondWith(fetch(r, { cache: "no-cache" }).then(put).catch(() => caches.match(r).then(m => m || Response.error())));   // a new page with last month's scripts would not run
  // everything else: the cached copy at once, refreshed in the background for next time
  e.respondWith(caches.match(r).then(m => { const net = fetch(r, { cache: "no-cache" }).then(put).catch(() => m); return m || net; }));
});
