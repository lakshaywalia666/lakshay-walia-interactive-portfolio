const CACHE_NAME = "lw-portfolio-v36";
const CORE_ASSETS = [
  "/",
  "/index.html",
  "/projects.html",
  "/demo.html",
  "/data/projects.json?v=20261011-1",
  "/js/demo.js?v=20261011-1",
  "/resume.html",
  "/css/portfolio.css?v=20261011-1",
  "/js/portfolio.js?v=20261011-1",
  "/css/future.css?v=20261011-1",
  "/js/future.js?v=20261011-1",
  "/js/site-preferences.js?v=20261011-1",
  "/logo.svg",
  "/favicon.svg",
  "/manifest.json",
  "/404.html"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => (await caches.match(request)) || (await caches.match("/index.html")) || (await caches.match("/404.html")))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok && response.type === "basic") {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});
