// Lets DuitFlow open quickly and without a connection once installed.
// API responses are never cached: financial data always comes from the server.
const PAGES = 'duitflow-pages-v1';
const ASSETS = 'duitflow-assets-v1';
const MAX_ASSETS = 40;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(PAGES).then((cache) => cache.add('/index.html')).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n.startsWith('duitflow-') && ![PAGES, ASSETS].includes(n)).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

// Latest version when online, saved copy when offline.
const openPage = async (request) => {
  const cache = await caches.open(PAGES);
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put('/index.html', response.clone());
    return response;
  } catch {
    return (await cache.match('/index.html')) || Response.error();
  }
};

// For files that never change under the same URL.
const cacheFirst = async (request) => {
  const cache = await caches.open(ASSETS);
  const saved = await cache.match(request);
  if (saved) return saved;
  const response = await fetch(request);
  if (response.ok || response.type === 'opaque') {
    await cache.put(request, response.clone());
    const keys = await cache.keys();
    await Promise.all(keys.slice(0, Math.max(keys.length - MAX_ASSETS, 0)).map((key) => cache.delete(key)));
  }
  return response;
};

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;

  if (sameOrigin && url.pathname.startsWith('/api')) return;
  if (request.mode === 'navigate') event.respondWith(openPage(request));
  else if (
    (sameOrigin && url.pathname.startsWith('/assets/'))
    || ['fonts.googleapis.com', 'fonts.gstatic.com'].includes(url.hostname)
  ) event.respondWith(cacheFirst(request));
});
