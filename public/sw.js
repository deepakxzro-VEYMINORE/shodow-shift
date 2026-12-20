/* INVICTUS — SHADOW SHIFT service worker: offline app shell + runtime caching. */
const CACHE_VERSION = "v3.0.0";
const CACHE_NAME = `invictus-shadow-shift-${CACHE_VERSION}`;

const PRECACHE_PATHS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./favicon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png"
];

function scopedUrl(path) {
  return new URL(path, self.registration.scope).href;
}

async function precacheEntry(cache, url) {
  try {
    const response = await fetch(url, { cache: "reload" });
    if (response && (response.ok || response.type === "opaque")) {
      await cache.put(url, response);
    }
  } catch {
    /* Optional precache entry unavailable — runtime caching will fill it in. */
  }
}

/**
 * First-load offline safety: the initial page load fetches hashed JS/CSS before
 * this worker takes control, so those files are missing from runtime caches.
 * Parse the precached index.html and explicitly warm every build asset it uses.
 */
async function precacheBuildAssets(cache) {
  try {
    const indexUrl = scopedUrl("./index.html");
    const response = await cache.match(indexUrl);
    if (!response) return;
    const html = await response.text();
    const urls = new Set();
    const re = /(?:src|href)\s*=\s*["']([^"']+)["']/gi;
    let match;
    while ((match = re.exec(html)) !== null) {
      const raw = match[1];
      if (!raw || raw.startsWith("data:") || raw.startsWith("#")) continue;
      // Only same-scope build assets and icons (skip external origins).
      if (/^(?:https?:)?\/\//i.test(raw)) continue;
      if (!/(?:^|\/)(?:assets|icons)\//.test(raw)) continue;
      try {
        const resolved = new URL(raw, indexUrl);
        if (resolved.origin === self.location.origin) urls.add(resolved.href);
      } catch {
        /* Ignore malformed URLs. */
      }
    }
    await Promise.all(Array.from(urls).map((url) => precacheEntry(cache, url)));
  } catch {
    /* Precache warming is best-effort. */
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      // addAll fails atomically if any single asset is missing, so add individually.
      // index.html must be cached before build assets can be discovered from it.
      await Promise.all(
        PRECACHE_PATHS.filter((p) => p !== "./index.html" && p !== "./").map((path) =>
          precacheEntry(cache, scopedUrl(path))
        )
      );
      await precacheEntry(cache, scopedUrl("./index.html"));
      await precacheEntry(cache, scopedUrl("./"));
      await precacheBuildAssets(cache);
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith("invictus-shadow-shift-") && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

async function networkFirstNavigation(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const fresh = await fetch(request);
    if (fresh && fresh.ok) {
      cache.put(scopedUrl("./index.html"), fresh.clone()).catch(() => {});
    }
    return fresh;
  } catch {
    const cached =
      (await cache.match(request, { ignoreSearch: true })) ||
      (await cache.match(scopedUrl("./index.html"))) ||
      (await cache.match(scopedUrl("./")));
    if (cached) return cached;
    return new Response(
      "<!doctype html><meta charset='utf-8'><title>Offline</title><body style='background:#070b14;color:#e2e8f0;font-family:system-ui;display:grid;place-items:center;height:100vh;margin:0'><p>INVICTUS — SHADOW SHIFT is offline. Reconnect once to finish caching.</p></body>",
      { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const fresh = await fetch(request);
    if (fresh && fresh.ok && (fresh.type === "basic" || fresh.type === "default")) {
      cache.put(request, fresh.clone()).catch(() => {});
    }
    return fresh;
  } catch (err) {
    const fallback = await cache.match(request, { ignoreSearch: true });
    if (fallback) return fallback;
    throw err;
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then((fresh) => {
      if (fresh && fresh.ok && (fresh.type === "basic" || fresh.type === "default")) {
        cache.put(request, fresh.clone()).catch(() => {});
      }
      return fresh;
    })
    .catch(() => null);
  return cached || (await network) || new Response("", { status: 504 });
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirstNavigation(request));
    return;
  }

  // Hashed build assets are immutable; icons/manifest revalidate in background.
  if (url.pathname.includes("/assets/")) {
    event.respondWith(cacheFirst(request));
  } else {
    event.respondWith(staleWhileRevalidate(request));
  }
});
