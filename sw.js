// Offline support: the page, the shop list and the icons are cached on install, so the page opens without a network.
// Calling and the order pages still need one. Network first, so a changed stores.js shows up right away.
const CACHE = "quick-order-v11";
const SHELL = ["./", "index.html", "hours.js", "stores.js", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/apple-touch-icon.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      // Only this app's own old caches: the other apps on kelvinlifu.github.io share the origin's caches
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k.startsWith("quick-order-")).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  // Network first, skipping the browser's HTTP cache; the cache when offline or when the network hasn't answered in 3 seconds.
  const net = fetch(e.request, { cache: "no-store" })
    .then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return res; });
  const cached = () => caches.match(e.request).then((r) => r || caches.match("index.html"));
  e.waitUntil(net.catch(() => {}));
  e.respondWith(
    Promise.race([net, new Promise((r) => setTimeout(r, 3000))])
      .then((res) => (res && res.ok ? res : cached().then((r) => r || res || net)))
      .catch(cached)
  );
});
