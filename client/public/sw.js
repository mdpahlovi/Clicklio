/* Clicklio service worker — offline app shell + asset caching.
 *
 * Navigations: network-first, cached shell fallback.
 * /assets/*: cache-first (immutable). Other same-origin statics: stale-while-revalidate.
 * Cross-origin (backend, auth, socket.io): network only.
 */
const VERSION = "v1";
const SHELL_CACHE = `clicklio-shell-${VERSION}`;
const ASSET_CACHE = `clicklio-assets-${VERSION}`;
const SHELL_URL = "/";

const PRECACHE = [SHELL_URL, "/manifest.json", "/favicon.ico", "/logo192.png"];

self.addEventListener("install", (event) => {
    event.waitUntil(
        (async () => {
            const cache = await caches.open(SHELL_CACHE);
            await Promise.all(
                PRECACHE.map(async (url) => {
                    try {
                        await cache.add(url);
                    } catch {
                        /* cached on first successful visit */
                    }
                }),
            );
            await self.skipWaiting();
        })(),
    );
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        (async () => {
            const keys = await caches.keys();
            await Promise.all(
                keys
                    .filter((key) => key.startsWith("clicklio-") && key !== SHELL_CACHE && key !== ASSET_CACHE)
                    .map((key) => caches.delete(key)),
            );
            await self.clients.claim();
        })(),
    );
});

async function cacheFirst(request, cacheName) {
    const cached = await caches.match(request);
    if (cached) return cached;

    const response = await fetch(request);
    if (response.ok) {
        const cache = await caches.open(cacheName);
        cache.put(request, response.clone());
    }
    return response;
}

function staleWhileRevalidate(request, cacheName) {
    const network = fetch(request)
        .then((response) => {
            if (response.ok) {
                const copy = response.clone();
                caches
                    .open(cacheName)
                    .then((cache) => cache.put(request, copy))
                    .catch(() => {});
            }
            return response;
        })
        .catch(() => undefined);

    return caches.match(request).then((cached) => cached || network);
}

self.addEventListener("fetch", (event) => {
    const { request } = event;
    if (request.method !== "GET") return;

    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;

    if (request.mode === "navigate") {
        event.respondWith(
            (async () => {
                try {
                    const response = await fetch(request);
                    const cache = await caches.open(SHELL_CACHE);
                    cache.put(SHELL_URL, response.clone());
                    return response;
                } catch (error) {
                    const cached = await caches.match(SHELL_URL);
                    if (cached) return cached;
                    throw error;
                }
            })(),
        );
        return;
    }

    // Hashed build assets are immutable.
    if (url.pathname.startsWith("/assets/")) {
        event.respondWith(cacheFirst(request, ASSET_CACHE));
        return;
    }

    event.respondWith(staleWhileRevalidate(request, ASSET_CACHE));
});
