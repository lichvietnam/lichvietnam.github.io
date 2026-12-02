// Service worker — tạo bởi build.mjs. VERSION đổi mỗi lần build → máy người dùng nhận "Có bản mới".
const VERSION = "03439616d9";
const CACHE = "lichvietnam-" + VERSION;
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./fonts/eb-garamond-vietnamese-400-normal.woff2",
  "./fonts/eb-garamond-latin-400-normal.woff2",
  "./fonts/eb-garamond-vietnamese-600-normal.woff2",
  "./fonts/eb-garamond-latin-600-normal.woff2",
  "./fonts/eb-garamond-vietnamese-700-normal.woff2",
  "./fonts/eb-garamond-latin-700-normal.woff2",
  "./fonts/eb-garamond-vietnamese-400-italic.woff2",
  "./fonts/eb-garamond-latin-400-italic.woff2",
  "./fonts/playfair-display-vietnamese-400-normal.woff2",
  "./fonts/playfair-display-latin-400-normal.woff2",
  "./fonts/playfair-display-vietnamese-700-normal.woff2",
  "./fonts/playfair-display-latin-700-normal.woff2",
  "./fonts/playfair-display-vietnamese-900-normal.woff2",
  "./fonts/playfair-display-latin-900-normal.woff2"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(a => new Request(a, { cache: "reload" })))));
});
self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith("lichvietnam-") && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("message", e => {
  if (e.data === "SKIP_WAITING") self.skipWaiting();
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const scope = new URL(self.registration.scope);
  const rel = url.pathname.slice(scope.pathname.length);
  // Chỉ phục vụ trang lịch (gốc). Các trang khác cùng tên miền (vd /hmpp/) đi thẳng ra mạng.
  if (req.mode === "navigate") {
    if (rel === "" || rel === "index.html") e.respondWith(caches.match("./index.html").then(r => r || fetch(req)));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(r => r || fetch(req)));
});
