const CACHE_NAME = "lw-portfolio-v51";
const CORE_ASSETS = [
  "/services/", "/about/", "/contact/", "/process/", "/case-studies/",
  "/css/pages.css?v=20261011-16", "/js/page-navigation.js?v=20261011-16", "/js/cursor.js?v=20261011-16",
  "/images/cursor-arrow.svg?v=20261011-16", "/images/cursor-arrow-large.svg?v=20261011-16",
  "/",
  "/index.html",
  "/projects.html",
  "/gallery/",
  "/css/gallery.css?v=20261011-16",
  "/js/gallery.js?v=20261011-16",
  "/demo.html",
  "/data/projects.json?v=20261011-16",
  "/js/demo.js?v=20261011-16",
  "/js/project-demo-links.js?v=20261011-16",
  "/resume.html",
  "/css/portfolio.css?v=20261011-16",
  "/js/portfolio.js?v=20261011-16",
  "/js/inquiries.js?v=20261011-16",
  "/css/future.css?v=20261011-16",
  "/js/future.js?v=20261011-16",
  "/js/site-preferences.js?v=20261011-16",
  "/logo.svg?v=20261011-16",
  "/favicon.svg?v=20261011-16",
  "/css/immersive.css?v=20261011-16",
  "/css/delivery.css?v=20261011-16",
  "/css/premium.css?v=20261011-16",
  "/js/premium.js?v=20261011-16",
  "/js/immersive.js?v=20261011-16",
  "/demos/aimforge-3d-trainer/vendor/three/three.module.js",
  "/demos/browser/",
  "/demos/browser/demo.css?v=20261011-16",
  "/demos/browser/demo.js?v=20261011-16",
  "/demos/browser/logic.js?v=20261011-16",
  "/demos/browser/config.json?v=20261011-16",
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
