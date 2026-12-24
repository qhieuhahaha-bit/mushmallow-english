/* Mushmallow Chinese service worker, used only where the app is served under /chinese.
 * - Pages: network first; the last copy of a page you opened is used when offline.
 * - Build files and stroke data: cache first.
 * Pages are the same for everyone (progress lives in localStorage and Supabase, which are not
 * touched here), so nothing personal is ever cached.
 */
const BASE = "/chinese";
const PAGES = "mc-pages-v1";
const FILES = "mc-files-v1";
const OFFLINE_URL = `${BASE}/offline.html`;
/** Every release adds build files. The oldest go first, and are fetched again if still needed. */
const MAX_FILES = 2500;

const isFile = (path) => /^\/chinese\/(_next\/static|strokes)\//.test(path);

async function getFile(request) {
  const cache = await caches.open(FILES);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone()).catch(() => {});
  return response;
}

/** Saves a page together with the scripts and styles it needs. */
async function savePage(path) {
  const response = await fetch(path);
  if (!response.ok || response.redirected) return;
  const html = await response.clone().text();
  await (await caches.open(PAGES)).put(path, response);
  const files = new Set(html.match(/\/chinese\/_next\/static\/[^"'\\\s<>)]+/g));
  await Promise.allSettled([...files].map((file) => getFile(file)));
  const cache = await caches.open(FILES);
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - MAX_FILES)).map((key) => cache.delete(key)));
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(PAGES)
      .then((cache) => cache.add(OFFLINE_URL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith("mc-") && ![PAGES, FILES].includes(k)).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

// Moving between pages inside the app does not load their HTML, so the app says which page was opened.
self.addEventListener("message", (event) => {
  const path = event.data?.visited;
  if (typeof path === "string" && (path === BASE || path.startsWith(`${BASE}/`))) {
    event.waitUntil(savePage(path).catch(() => {}));
  }
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (isFile(url.pathname)) event.respondWith(getFile(request));
  else if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(PAGES);
        return (await cache.match(url.pathname)) ?? (await cache.match(OFFLINE_URL)) ?? Response.error();
      }),
    );
  }
});
