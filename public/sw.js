/* Generated with a content version by scripts/generate-pwa.mjs. */
const CACHE_PREFIX = "money-tracking-offline-";
const CACHE_NAME = `${CACHE_PREFIX}67600e4199fe`;
const OFFLINE_URL = "/pwa/offline.html";
const OFFLINE_ASSETS = [OFFLINE_URL, "/pwa/offline.css", "/pwa/icon-192.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) =>
    cache.addAll(OFFLINE_ASSETS.map((url) => new Request(url, { cache: "reload", credentials: "omit" }))),
  ));
  // Let existing tabs finish using their worker. Never force an update/reload.
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME).map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(async () => {
      const fallback = await (await caches.open(CACHE_NAME)).match(OFFLINE_URL);
      return fallback || Response.error();
    }));
    return;
  }
  if (!url.search && OFFLINE_ASSETS.includes(url.pathname)) {
    event.respondWith((async () => {
      const cached = await (await caches.open(CACHE_NAME)).match(url.pathname);
      return cached || fetch(request);
    })());
  }
});
