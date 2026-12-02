// Service worker — tạo bởi build.mjs. VERSION đổi mỗi lần build → máy người dùng nhận "Có bản mới".
const VERSION = "{{BUILD}}";
const CACHE = "lichvietnam-" + VERSION;
const ASSETS = {{ASSETS}};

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
