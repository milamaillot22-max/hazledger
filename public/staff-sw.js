/*
 * HazLedger staff page (team QR) offline copy.
 *
 * Scope: /c/ only. The staff page is fetched from the network first, so a
 * paused or rotated poster takes effect as soon as the phone is online; the
 * last copy is kept for when there is no signal (basement, storage room,
 * power or Wi-Fi outage). Next.js build files are immutable and cached on use.
 */
const VERSION = "v1";
const PAGES = `hazledger-staff-pages-${VERSION}`;
const ASSETS = `hazledger-staff-assets-${VERSION}`;
const NETWORK_TIMEOUT_MS = 6000;

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([PAGES, ASSETS]);
      for (const key of await caches.keys()) {
        if (key.startsWith("hazledger-staff-") && !keep.has(key)) await caches.delete(key);
      }
      await self.clients.claim();
    })()
  );
});

function isStaffPage(url) {
  return /^\/c\/[A-Za-z0-9_-]{16,128}\/?$/.test(url.pathname);
}

async function networkFirst(request) {
  const cache = await caches.open(PAGES);
  try {
    const response = await Promise.race([
      fetch(request),
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), NETWORK_TIMEOUT_MS)),
    ]);
    const type = response.headers.get("content-type") || "";
    if (response.ok && type.includes("text/html")) await cache.put(request, response.clone());
    return response;
  } catch (error) {
    const saved = (await cache.match(request)) || (await cache.match(request, { ignoreSearch: true }));
    if (saved) return saved;
    throw error;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(ASSETS);
  const saved = await cache.match(request);
  if (saved) return saved;
  const response = await fetch(request);
  if (response.ok) await cache.put(request, response.clone());
  return response;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === "navigate" && isStaffPage(url)) {
    event.respondWith(networkFirst(request));
  } else if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(request));
  }
});
