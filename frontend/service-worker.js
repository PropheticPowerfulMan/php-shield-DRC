/* Build tokens are replaced by Vite for each release. */
const RELEASE = '__PHP_SHIELD_RELEASE__';
const PRECACHE = __PHP_SHIELD_PRECACHE__;
const SCOPE = new URL('./', self.registration.scope);
const PREFIX = 'php-shield-rdc-';
const CACHE_NAME = PREFIX + RELEASE;
const assetUrls = new Set(PRECACHE.map(path => new URL(path, SCOPE).href));
assetUrls.add(SCOPE.href);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      for (const url of assetUrls) {
        const response = await fetch(new Request(url, { cache: 'reload' }));
        if (!response.ok) throw new Error('Incomplete release');
        if (url === SCOPE.href) {
          const html = await response.clone().text();
          if (!html.includes('content="' + RELEASE + '"')) throw new Error('Release changed while downloading');
        }
        await cache.put(url, response);
      }
    } catch (error) {
      await caches.delete(CACHE_NAME);
      throw error;
    }
    // First install activates normally. Updates remain waiting for the dialog.
  })());
});

self.addEventListener('message', event => {
  if (event.data?.type === 'ACTIVATE_UPDATE') event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter(name => name.startsWith(PREFIX) && name !== CACHE_NAME)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== SCOPE.origin || !url.href.startsWith(SCOPE.href)) return;
  if (url.pathname.includes('/api/') || url.pathname.endsWith('/sw.js')) return;

  if (request.mode === 'navigate' && !url.pathname.startsWith(new URL('documents/', SCOPE).pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      return (await cache.match(SCOPE.href)) || fetch(request);
    })());
    return;
  }

  // Only release assets are cached. PDFs and API data keep their normal requests.
  if (assetUrls.has(url.href)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      return (await cache.match(url.href)) || fetch(request);
    })());
  }
});
