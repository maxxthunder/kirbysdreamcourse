// Offline copy of the page: the page itself and its scripts are fetched fresh when online (cached for offline), everything else
// (screenshots, icons, patches) comes from the cache once it has been seen, and is refreshed when online.
const CACHE = "kdc-v10";
const CORE = ["./", "index.html", "holes.html", "print.html", "make.html", "manifest.webmanifest", "docs/img/icon-192.png", "docs/img/favicon.png",
  ...["films", "ballsim", "hole3d", "holeview", "aces", "routes", "routekinds", "goldroutes", "editor", "holewrite", "newcourses", "randomizer"].map(f => `docs/js/${f}.js`), "docs/js/holes.bin", "docs/js/tiles.json", "tools/make_hole.mjs", ...["fonts.css", "icons.css", "fa-solid-900.woff2", "flag-us.svg", "flag-eu.svg", "flag-jp.svg", ...["m400", "m600", "z500", "z700", "z900"].map(f => `text-${f}-latin.woff2`)].map(f => `docs/fonts/${f}`)];   // the pages need these offline too

self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: "no-cache" }))))); self.skipWaiting(); });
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
  if (/\/docs\/js\/|\.mjs$/.test(r.url)) return e.respondWith(fetch(r, { cache: "no-cache" }).then(put).catch(() => caches.match(r).then(m => m || Response.error())));   // a new page with last month's scripts would not run
  // everything else: the cached copy at once, refreshed in the background for next time
  e.respondWith(caches.match(r).then(m => { const net = fetch(r, { cache: "no-cache" }).then(put).catch(() => m); return m || net; }));
});
