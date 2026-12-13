/* TEAM KULKOG service worker: fast shells, offline photos already seen. */
const VERSION = "tk-v1";
const SHELL = `${VERSION}-shell`;
const IMAGES = `${VERSION}-images`;

const SHELL_FILES = ["/", "/manifest.webmanifest"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL)
      .then((cache) =>
        Promise.all(
          SHELL_FILES.map((file) =>
            cache.add(new Request(file, { cache: "reload" })).catch(() => undefined),
          ),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !key.startsWith(VERSION))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function isPhoto(request) {
  const url = new URL(request.url);
  return (
    request.destination === "image" ||
    /\/storage\/v1\/object\/public\//.test(url.pathname) ||
    /\.(webp|png|jpg|jpeg|svg|ico)$/i.test(url.pathname)
  );
}

function isStatic(request) {
  const url = new URL(request.url);
  return (
    url.origin === self.location.origin &&
    (url.pathname.startsWith("/_next/static/") ||
      url.pathname.startsWith("/icons/") ||
      url.pathname.endsWith(".woff2") ||
      url.pathname.endsWith(".css"))
  );
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/admin")) return;

  // Photos and static files: cache first, so a second look is instant.
  if (isPhoto(request) || isStatic(request)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request)
          .then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(IMAGES).then((cache) => cache.put(request, copy));
            }
            return response;
          })
          .catch(() => cached || Response.error());
      }),
    );
    return;
  }

  // Pages: network first, cached copy when offline.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(SHELL).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          const shell = await caches.match("/");
          return shell || new Response("Offline", { status: 503 });
        }),
    );
  }
});
