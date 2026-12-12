// Generated from web/service-worker.js by tools/build_web.py
const CACHE_PREFIX = 'babylon-archive-';
const CACHE_NAME = CACHE_PREFIX + 'v1.9.1';
const CORE_ASSETS = [
  "./app.js",
  "./assets/app.ico",
  "./assets/course-library/CC-BY-NC-SA-4.0.txt",
  "./assets/course-library/em-035.html",
  "./assets/course-library/ps-007.html",
  "./assets/exam/ps2024-p05.png",
  "./assets/exam/ps2024-p06.png",
  "./assets/exam/ps2025-p05.png",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/knowledge/frequency-margins.png",
  "./assets/knowledge/nyquist-path.png",
  "./assets/pages/a4278d8d_p001.png",
  "./assets/pages/a4278d8d_p006.png",
  "./assets/pages/a4278d8d_p008.png",
  "./assets/pages/a604d5e8_p001.png",
  "./assets/pages/a604d5e8_p003.png",
  "./assets/pages/a604d5e8_p005.png",
  "./assets/pages/a604d5e8_p006.png",
  "./assets/pages/a604d5e8_p008.png",
  "./assets/pages/b79eedf9_p002.png",
  "./assets/pages/b79eedf9_p004.png",
  "./assets/pages/b79eedf9_p009.png",
  "./assets/pages/bd815054_p002.png",
  "./assets/pages/bd815054_p011.png",
  "./assets/pages/ce065c3c_p002.png",
  "./assets/pages/ce065c3c_p003.png",
  "./assets/pages/ce065c3c_p005.png",
  "./assets/pages/ce065c3c_p008.png",
  "./assets/pages/d18faa82_p063.png",
  "./assets/pages/d18faa82_p064.png",
  "./assets/pages/d18faa82_p065.png",
  "./assets/pages/d18faa82_p067.png",
  "./assets/pages/d18faa82_p069.png",
  "./assets/pages/d18faa82_p070.png",
  "./assets/pages/d18faa82_p071.png",
  "./assets/pages/d18faa82_p077.png",
  "./assets/pages/d18faa82_p078.png",
  "./assets/pages/d18faa82_p099.png",
  "./assets/pages/d18faa82_p147.png",
  "./assets/pages/d18faa82_p150.png",
  "./assets/pages/d18faa82_p164.png",
  "./assets/pages/d18faa82_p165.png",
  "./assets/pages/d4afe26c_p008.png",
  "./assets/pages/d4afe26c_p013.png",
  "./assets/pages/d4afe26c_p014.png",
  "./assets/pages/d4afe26c_p017.png",
  "./assets/pages/d4afe26c_p018.png",
  "./assets/pages/d4afe26c_p021.png",
  "./assets/pages/d4afe26c_p023.png",
  "./assets/pages/d4afe26c_p024.png",
  "./assets/pages/d4afe26c_p026.png",
  "./assets/pages/d4afe26c_p027.png",
  "./assets/pages/d4afe26c_p038.png",
  "./assets/pages/d4afe26c_p041.png",
  "./assets/pages/d4afe26c_p043.png",
  "./assets/pages/d4afe26c_p045.png",
  "./assets/pages/e0573e28_p446.png",
  "./assets/pages/e0573e28_p451.png",
  "./assets/pages/hit2020_p01.png",
  "./assets/pages/ky801_p01.png",
  "./assets/pages/ky801_p02.png",
  "./assets/pages/ky801_p03.png",
  "./assets/pages/ky801_p04.png",
  "./assets/pages/ky801_p05.png",
  "./assets/pages/ky801_p06.png",
  "./assets/pages/ky801_p07.png",
  "./assets/pages/ky801_p08.png",
  "./bootstrap.html",
  "./data/auto_control.js",
  "./data/bank.js",
  "./data/chapter_guides.js",
  "./data/course_library.js",
  "./data/electric_machines.js",
  "./data/electric_machines_guides.js",
  "./data/exam_supplements.js",
  "./data/power_system_analysis.js",
  "./data/power_system_analysis_guides.js",
  "./data/scoring.js",
  "./data/shenzhen_practice.js",
  "./data/subjects.js",
  "./data/web-release.json",
  "./index.html",
  "./manifest.json",
  "./styles.css",
  "./sw.js",
  "./vendor/auto-render.min.js",
  "./vendor/fonts/KaTeX_AMS-Regular.woff2",
  "./vendor/fonts/KaTeX_Main-Italic.woff2",
  "./vendor/fonts/KaTeX_Main-Regular.woff2",
  "./vendor/fonts/KaTeX_Math-BoldItalic.woff2",
  "./vendor/fonts/KaTeX_Math-Italic.woff2",
  "./vendor/fonts/KaTeX_Size1-Regular.woff2",
  "./vendor/fonts/KaTeX_Size2-Regular.woff2",
  "./vendor/fonts/KaTeX_Size3-Regular.woff2",
  "./vendor/fonts/KaTeX_Size4-Regular.woff2",
  "./vendor/katex.min.css",
  "./vendor/katex.min.js"
];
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
