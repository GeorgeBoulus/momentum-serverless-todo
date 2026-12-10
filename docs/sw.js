/* Momentum demo service worker.
   The page is network-first, so a new version shows up the next time you open the app with a connection,
   and the saved copy is used when you are offline. Icons and the manifest rarely change, so they are
   served from the cache and refreshed in the background. */
const CACHE = "momentum-pwa-v2";
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./icon-180.png", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function isPage(request, url) {
  return request.mode === "navigate" || url.pathname.endsWith("/") || url.pathname.endsWith("/index.html");
}

function save(request, resp) {
  if (!resp || !resp.ok) return resp;
  const copy = resp.clone();
  caches.open(CACHE).then((c) => c.put(request, copy)).catch(() => {});
  return resp;
}

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;

  if (isPage(e.request, url)) {
    e.respondWith(
      fetch(e.request)
        .then((resp) => save("./index.html", resp))
        .catch(() => caches.match("./index.html").then((c) => c || caches.match("./")))
    );
    return;
  }

  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((cached) => {
      const fresh = fetch(e.request).then((resp) => save(e.request, resp)).catch(() => cached);
      return cached || fresh;
    })
  );
});
