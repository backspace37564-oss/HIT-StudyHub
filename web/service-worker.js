// Generated from web/service-worker.js by tools/build_web.py
const CACHE_PREFIX = 'babylon-archive-';
const CACHE_NAME = CACHE_PREFIX + 'v__CACHE_VERSION__';
const CORE_ASSETS = __CORE_ASSETS__;
const appIndex = new URL('./index.html', self.registration.scope).href;
const versionManifest = new URL('./data/web-release.json', self.registration.scope).href;
const cachedUrls = new Set(CORE_ASSETS.map(path => new URL(path, self.registration.scope).href));

self.addEventListener('install', event => {
  // Bypass legacy HTTP cache while keeping canonical, query-independent cache keys.
  const resources = CORE_ASSETS.map(path => new Request(path, { cache: 'reload' }));
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(resources)));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
        .map(key => caches.delete(key))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('message', event => {
  if (event.data === 'activate-babylon-update') event.waitUntil(self.skipWaiting());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  const isAppNavigation = event.request.mode === 'navigate' &&
    (url.origin + url.pathname === self.registration.scope || url.origin + url.pathname === appIndex);
  const key = isAppNavigation ? appIndex : url.origin + url.pathname;
  // A live version check must never succeed using an old offline manifest.
  if (key === versionManifest && event.request.cache === 'no-store') return;
  if (!cachedUrls.has(key)) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(cache => cache.match(key))
      .then(response => response || fetch(event.request))
  );
});
