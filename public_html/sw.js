const CACHE_NAME = "lw-portfolio-v48";
const CORE_ASSETS = [
  "/",
  "/index.html",
  "/projects.html",
  "/gallery/",
  "/css/gallery.css?v=20261011-13",
  "/js/gallery.js?v=20261011-13",
  "/demo.html",
  "/data/projects.json?v=20261011-13",
  "/js/demo.js?v=20261011-13",
  "/js/project-demo-links.js?v=20261011-13",
  "/resume.html",
  "/css/portfolio.css?v=20261011-13",
  "/js/portfolio.js?v=20261011-13",
  "/js/inquiries.js?v=20261011-13",
  "/css/future.css?v=20261011-13",
  "/js/future.js?v=20261011-13",
  "/js/site-preferences.js?v=20261011-13",
  "/logo.svg?v=20261011-13",
  "/favicon.svg?v=20261011-13",
  "/css/immersive.css?v=20261011-13",
  "/css/delivery.css?v=20261011-13",
  "/css/premium.css?v=20261011-13",
  "/js/premium.js?v=20261011-13",
  "/js/immersive.js?v=20261011-13",
  "/demos/aimforge-3d-trainer/vendor/three/three.module.js",
  "/demos/browser/",
  "/demos/browser/demo.css?v=20261011-13",
  "/demos/browser/demo.js?v=20261011-13",
  "/demos/browser/logic.js?v=20261011-13",
  "/demos/browser/config.json?v=20261011-13",
  "/manifest.json",
  "/404.html"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS.map(url => new Request(url, { cache: "reload" })))));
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
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/admin/') || (url.pathname.startsWith('/writing/') && url.pathname.endsWith('.php'))) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request, { cache: "no-cache" })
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
