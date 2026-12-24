/* Mushmallow English service worker.
 * - Static build files and icons: cache first.
 * - Pages of learning content (lessons, vocabulary, tests, games): network first, the last
 *   copy you opened is used when offline.
 * - Personal pages, API calls, sign-in and anything that is not a GET are never cached,
 *   so one learner's data cannot show up for another on a shared device.
 */
const VERSION = "v3";
const STATIC = `mm-static-${VERSION}`;
const PAGES = `mm-pages-${VERSION}`;
const OFFLINE_URL = "/offline";

const PRIVATE = [
  "/dashboard", "/review", "/notebook", "/mistakes", "/onboarding", "/settings",
  "/attempts", "/tests/history", "/login", "/signup", "/forgot-password", "/auth", "/api",
  "/chinese", // a separate app with its own service worker
];
const isPrivate = (path) => PRIVATE.some((p) => path === p || path.startsWith(p + "/"));

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(PAGES).then((c) => c.add(OFFLINE_URL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("mm-") && ![STATIC, PAGES].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || isPrivate(url.pathname)) return;

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.open(STATIC).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      }),
    );
    return;
  }

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && !res.redirected) {
            const copy = res.clone();
            caches.open(PAGES).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(async () => (await caches.match(req)) || (await caches.match(OFFLINE_URL)) || Response.error()),
    );
  }
});
