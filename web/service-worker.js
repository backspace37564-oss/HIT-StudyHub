// Generated from web/service-worker.js by tools/build_web.py
const CACHE_PREFIX = 'babylon-archive-';
const CACHE_NAME = CACHE_PREFIX + 'v__CACHE_VERSION__';
const CORE_ASSETS = __CORE_ASSETS__;
const appIndex = new URL('./index.html', self.registration.scope).href;
const versionManifest = new URL('./data/web-release.json', self.registration.scope).href;
const studyPdf = new URL('./assets/course-library/em-161.pdf', self.registration.scope).href;
const cachedUrls = new Set(CORE_ASSETS.map(path => new URL(path, self.registration.scope).href));

self.addEventListener('install', event => {
  // Bypass legacy HTTP cache while keeping canonical, query-independent cache keys.
  const resources = CORE_ASSETS.map(path => new Request(path, { cache: 'reload' }));
  event.waitUntil(caches.open(CACHE_NAME).then(async cache => {
    await cache.addAll(resources);
    // A failed optional download must not strand a working offline question bank.
    try { await cache.add(new Request(studyPdf, { cache: 'reload' })); } catch { /* Retry on first use. */ }
  }));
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

// Cache a complete copy of the study PDF when possible. Browsers may request
// page ranges when opening the file, even when the device is offline.
async function studyPdfResponse(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(studyPdf);
  if (!cached) {
    const response = await fetch(request);
    if (response.status === 200 && !response.headers.has('Content-Range')) {
      try { await cache.put(studyPdf, response.clone()); } catch { /* Storage is optional. */ }
    }
    return response;
  }
  const range = request.headers?.get('Range');
  const part = range && /^bytes=(\d*)-(\d*)$/i.exec(range.trim());
  if (!part || !(part[1] || part[2])) return cached;
  const blob = await cached.blob();
  const start = part[1] ? Number(part[1]) : Math.max(0, blob.size - Number(part[2]));
  const end = part[1] && part[2] ? Math.min(Number(part[2]), blob.size - 1) : blob.size - 1;
  if (start >= blob.size || start > end) {
    return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + blob.size } });
  }
  const headers = new Headers(cached.headers);
  headers.delete('Content-Encoding');
  headers.set('Accept-Ranges', 'bytes');
  headers.set('Content-Range', 'bytes ' + start + '-' + end + '/' + blob.size);
  headers.set('Content-Length', String(end + 1 - start));
  return new Response(blob.slice(start, end + 1), { status: 206, headers });
}

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  const isAppNavigation = event.request.mode === 'navigate' &&
    (url.origin + url.pathname === self.registration.scope || url.origin + url.pathname === appIndex);
  const key = isAppNavigation ? appIndex : url.origin + url.pathname;
  // A live version check must never succeed using an old offline manifest.
  if (key === versionManifest && event.request.cache === 'no-store') return;
  if (key === studyPdf) {
    event.respondWith(studyPdfResponse(event.request));
    return;
  }
  if (!cachedUrls.has(key)) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(cache => cache.match(key))
      .then(response => response || fetch(event.request))
  );
});
