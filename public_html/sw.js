const CACHE_NAME = "lw-portfolio-release-20261203-crew1";
const CORE_ASSETS = [
  "/js/maintenance-robots.js?v=20261203-crew1", "/js/cooling-fans.js?v=20261127-cooling1", "/images/journey/cooling-fan.webp",
  "/css/portfolio-glass.css?v=20261127-1",
  "/js/entrance-switch.js?v=20261126-switch1",
  "/js/rack-hardware.js?v=20261126-metal1", "/js/project-rack-scene.js?v=20261203-crew1", "/images/journey/chassis.webp",
  "/css/portfolio-actions.css?v=20261126-buttons2",
  "/css/project-rack.css?v=20261127-cooling1", "/js/project-rack.js?v=20261203-crew1",
  "/", "/index.html", "/services/", "/projects/", "/process/", "/about/", "/resume.html", "/contact/", "/404.html",
  "/css/journey.css?v=20261203-flow1", "/js/journey.js?v=20261203-crew1", "/js/journey-world.js?v=20261203-crew1",
  "/js/drawer-internals.js?v=20261127-chassis1", "/js/server-room.js?v=20261127-chassis1",
  "/css/portfolio-shell.css?v=20261122-silent1", "/js/portfolio-shell.js?v=20261122-silent1", "/images/journey/server-room.webp?v=4",
  "/css/minimal.css?v=20261118-9", "/js/page-atmosphere.js?v=20261118-9", "/images/journey/cloud-horizon.webp?v=1",
  "/images/projects/calmspace-focus-room.jpg", "/js/portfolio.js?v=20261126-contact", "/js/inquiries.js?v=20261118-1",
  "/css/page-transition.css?v=20261118-15", "/js/site-interactions.js?v=20261118-11", "/logo.svg?v=20261118-5", "/manifest.json"
];

function bypassCache(pathname) {
  if (pathname.startsWith("/projects/library/") || pathname.startsWith("/projects/run/")) return true;
  return /^\/(?:api|admin|writing|case-studies|gallery|demos|work|sample-code|tools|evidence|solutions|brief|resume)(?:\/|$)/i.test(pathname)
    || /^\/projects\/calmspace(?:\/|$)/i.test(pathname)
    || /^\/images\/original-ui(?:\/|$)/i.test(pathname)
    || /^\/(?:projects|project-simulator|demo|lab|status)\.html(?:\/|$)/i.test(pathname)
    || pathname === "/data/projects.json";
}

function canCacheResponse(response) {
  if (!response.ok || !response.url) return false;
  const finalUrl = new URL(response.url);
  return finalUrl.origin === self.location.origin
    && !bypassCache(finalUrl.pathname)
    && !/(?:^|,)\s*(?:no-store|private)\s*(?:=|,|$)/i.test(response.headers.get("Cache-Control") || "");
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const assets = await Promise.all(CORE_ASSETS.map(async (url) => {
      const response = await fetch(url, { cache: "reload" });
      if (!response.ok) throw new Error(`Could not precache ${url}`);
      return { url, response };
    }));
    const cache = await caches.open(CACHE_NAME);
    await Promise.all(assets
      .filter(({ response }) => canCacheResponse(response))
      .map(({ url, response }) => cache.put(url, response)));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys
        .filter((key) => key.startsWith("lw-portfolio-") && key !== CACHE_NAME)
        .map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (bypassCache(url.pathname)) return;
  const cacheOptions = { cacheName: CACHE_NAME };

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request, { cache: "no-cache" })
        .then((response) => {
          if (canCacheResponse(response)) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => (await caches.match(request, cacheOptions))
          || (await caches.match("/index.html", cacheOptions))
          || (await caches.match("/404.html", cacheOptions)))
    );
    return;
  }

  event.respondWith(
    caches.match(request, cacheOptions).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.type === "basic" && canCacheResponse(response)) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});
