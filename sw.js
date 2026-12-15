const enabled = true;
const prefix = "givegigs-pwa-";
const version = prefix + "v1-";
const shell = version + "shell";
const pages = version + "pages";
const art = version + "art";
const runtime = version + "runtime";
const precache = [
  "/index.html", "/play.html", "/offline-game.html", "/site.css", "/play.css",
  "/game-route.js", "/index.js", "/play.js", "/pwa.js", "/games/catalog-data.js",
  "/games/_shared/gamepad-adapter.js", "/games/_shared/arcade-events.js", "/games/_shared/daily-game.js",
  "/games/_shared/arcade-progress.js", "/games/_shared/result-share.js", "/collection.js",
  "/ggg/shell/shell.v1.js", "/ggg/shell/shell.v1.css", "/games/_shared/shell-adapter.v1.js",
  "/games/_shared/leaderboards.js",
  "/manifest.webmanifest"
];
let cacheWrites = Promise.resolve();

self.addEventListener("install", (event) => {
  event.waitUntil(enabled ? caches.open(shell).then((cache) => cache.addAll(precache)) : self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith(prefix) &&
      (!enabled || !key.startsWith(version))).map((key) => caches.delete(key)));
    if (enabled) await self.clients.claim();
    else await self.registration.unregister();
  })());
});

self.addEventListener("message", (event) => {
  if (enabled && event.data?.type === "update-arcade") event.waitUntil(self.skipWaiting());
});

function enqueueCacheWrite(cache, request, response, maxBytes, maxEntries) {
  const write = cacheWrites.then(async () => {
    if ((await response.clone().blob()).size > maxBytes) return;
    await cache.delete(request);
    await cache.put(request, response);
    const keys = await cache.keys();
    const overflow = keys.length - maxEntries;
    if (overflow > 0) await Promise.all(keys.slice(0, overflow).map((key) => cache.delete(key)));
  });
  cacheWrites = write.catch(() => {});
  return cacheWrites;
}

function cacheResource(event, cacheName, { cacheFirst = false, refresh = false, maxBytes, maxEntries, fallback, cacheKey } = {}) {
  const request = event.request;
  const key = cacheKey || request;
  const cache = caches.open(cacheName);
  const cached = cache.then((store) => store.match(key)).catch(() => undefined);
  const update = (async () => {
    if (cacheFirst && !refresh) {
      const previous = await cached;
      if (previous) return { response: previous };
    }
    const response = await fetch(request);
    if (response.status !== 200 || response.redirected ||
        response.headers.get("Cache-Control")?.includes("private")) return { response };
    const copy = response.clone();
    return {
      response,
      save: cache.then((store) => enqueueCacheWrite(store, key, copy, maxBytes, maxEntries))
    };
  })();
  event.waitUntil(update.then(({ save }) => save).catch(() => {}));
  event.respondWith((async () => {
    const previous = cacheFirst && await cached;
    if (previous) return previous;
    try {
      return (await update).response;
    } catch {
      return await cached || (fallback && await caches.match(fallback)) || Response.error();
    }
  })());
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (!enabled || request.method !== "GET" || url.origin !== self.location.origin ||
      request.headers.has("Range") || request.cache === "only-if-cached" && request.mode !== "same-origin") return;
  const path = url.pathname;

  if (path === "/" || path === "/ggg/" || path === "/index.html") {
    cacheResource(event, shell, {
      cacheKey: "/index.html", cacheFirst: true, refresh: true, maxBytes: 1_000_000, maxEntries: 25
    });
  } else if (path === "/play.html") {
    cacheResource(event, shell, { cacheKey: "/play.html", maxBytes: 1_000_000, maxEntries: 25 });
  } else if (path.startsWith("/ggg/play/")) {
    cacheResource(event, pages, { cacheKey: path, maxBytes: 150_000, maxEntries: 70, fallback: "/play.html" });
  } else if (precache.includes(path)) {
    cacheResource(event, shell, { cacheKey: path, maxBytes: 1_000_000, maxEntries: 25 });
  } else if (path.startsWith("/ggg/info/") || path.startsWith("/ggg/guide/") || path.startsWith("/collections/")) {
    cacheResource(event, pages, { maxBytes: 150_000, maxEntries: 70, fallback: "/offline-game.html" });
  } else if (path.startsWith("/games/images/")) {
    cacheResource(event, art, { cacheFirst: true, maxBytes: 500_000, maxEntries: 60 });
  } else if (path.startsWith("/games/") && path !== "/games/catalog.json" && !url.search &&
      !path.toLowerCase().startsWith("/games/gravegain3dd/")) {
    const connection = self.navigator.connection;
    const constrained = connection?.saveData || /2g/.test(connection?.effectiveType || "") ||
      request.headers.get("Save-Data") === "on";
    if (!constrained) {
      cacheResource(event, runtime, {
        maxBytes: 1_500_000,
        maxEntries: 64,
        fallback: request.mode === "navigate" ? "/offline-game.html" : undefined
      });
    }
  } else if (path.startsWith("/games/") && request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match("/offline-game.html")));
  }
});
