// Generated from web/service-worker.js by tools/build_web.py
const CACHE_PREFIX = 'babylon-archive-';
const CACHE_NAME = CACHE_PREFIX + 'v1.9.16';
const CORE_ASSETS = [
  "./app.js",
  "./assets/app.ico",
  "./assets/appearance.css",
  "./assets/appearance.js",
  "./assets/course-library/CC-BY-NC-SA-4.0.txt",
  "./assets/course-library/em-035.html",
  "./assets/course-library/ps-007.html",
  "./assets/emstudy/img/024daec49a7c9f66b10b2df3.webp",
  "./assets/emstudy/img/070c66442892f12a72986db5.webp",
  "./assets/emstudy/img/0c6a2353c2f87a9d89d7c620.webp",
  "./assets/emstudy/img/0e156bc4473581c6afde3397.webp",
  "./assets/emstudy/img/0e6247a425a14805c6f9ded3.webp",
  "./assets/emstudy/img/14b121664f1f3625276444d4.webp",
  "./assets/emstudy/img/1bc65b7eb402741045e98032.webp",
  "./assets/emstudy/img/1e56de2f6a23a90653508098.webp",
  "./assets/emstudy/img/208a797c97561561863b9438.webp",
  "./assets/emstudy/img/2430a2ed51521f13687c79ce.webp",
  "./assets/emstudy/img/27220ce8fac690385c9ce3cf.webp",
  "./assets/emstudy/img/28ea8d801edfa9da5c400d5f.webp",
  "./assets/emstudy/img/29d78c4fdb6e0b503c435012.webp",
  "./assets/emstudy/img/33c7eaef17014e12d031e191.webp",
  "./assets/emstudy/img/4effb827e8185fe29e46ff7b.webp",
  "./assets/emstudy/img/50445a3a8875d7d98431d14a.webp",
  "./assets/emstudy/img/51686adfe31a416e99bd2c44.webp",
  "./assets/emstudy/img/52a81feed93b122f27dc111c.webp",
  "./assets/emstudy/img/53bb56321672675c276e8df4.webp",
  "./assets/emstudy/img/5a3a571cbe6504f35aa9893c.webp",
  "./assets/emstudy/img/5d9ee81ef8d8af1b2dde7d83.webp",
  "./assets/emstudy/img/6242a10589027c28eb8fda64.webp",
  "./assets/emstudy/img/7459297d40a987453d3fbf6d.webp",
  "./assets/emstudy/img/79635647e864d6ba4ff9e69c.webp",
  "./assets/emstudy/img/7b2d2d67e267f31e04e5543e.webp",
  "./assets/emstudy/img/821d6acf6b1c1a91fe4b4f15.webp",
  "./assets/emstudy/img/8b5493752f3200e346584cb5.webp",
  "./assets/emstudy/img/8cd8cf5a0020475c13d7d884.webp",
  "./assets/emstudy/img/8fde5c22e99c8502bbda81f2.webp",
  "./assets/emstudy/img/944a3cb3b3e21fcd7725ea10.webp",
  "./assets/emstudy/img/979dae43a1aa26fdd2f74116.webp",
  "./assets/emstudy/img/98792692288b0ba59e07c0a5.webp",
  "./assets/emstudy/img/a273053ed950b9caf939ed4a.webp",
  "./assets/emstudy/img/a589c8808abe8c73e3d57bc9.webp",
  "./assets/emstudy/img/aeadc740d889fb08fec63538.webp",
  "./assets/emstudy/img/bb301c8125ab86036fe3574e.webp",
  "./assets/emstudy/img/c418d0d06e739c58dbe601fa.webp",
  "./assets/emstudy/img/c81e66473f5bab23bc6a66e3.webp",
  "./assets/emstudy/img/d698690f0304141f2b149352.webp",
  "./assets/emstudy/img/d81b3ad9062184c26f77ac61.webp",
  "./assets/emstudy/img/dc45fe8fad8174b4964d357a.webp",
  "./assets/emstudy/img/df300fd90a9902d7e8de6903.webp",
  "./assets/emstudy/img/eb1e6adbaee23a098858ff53.webp",
  "./assets/emstudy/img/eea6abe04d08cc9dd0c8c685.webp",
  "./assets/emstudy/img/ef8e927da4131917e3a2d757.webp",
  "./assets/emstudy/img/fb6b69b1ce98fdd86a5a14a6.webp",
  "./assets/emstudy/img/orig-acwind.svgz",
  "./assets/emstudy/img/orig-angles.svgz",
  "./assets/emstudy/img/orig-dcpower.svgz",
  "./assets/emstudy/img/orig-deep.svgz",
  "./assets/emstudy/img/orig-dist.svgz",
  "./assets/emstudy/img/orig-dq.svgz",
  "./assets/emstudy/img/orig-flow.svgz",
  "./assets/emstudy/img/orig-flux.svgz",
  "./assets/emstudy/img/orig-group.svgz",
  "./assets/emstudy/img/orig-imir.svgz",
  "./assets/emstudy/img/orig-phasor.svgz",
  "./assets/emstudy/img/orig-regen.svgz",
  "./assets/emstudy/img/orig-resist.svgz",
  "./assets/emstudy/img/orig-saddle.svgz",
  "./assets/emstudy/img/orig-tcore.svgz",
  "./assets/emstudy/img/orig-testim.svgz",
  "./assets/emstudy/img/orig-triangle.svgz",
  "./assets/emstudy/img/orig-volt.svgz",
  "./assets/emstudy/index.html",
  "./assets/emstudy/lab.js",
  "./assets/emstudy/open-video.js",
  "./assets/emstudy/plain.css",
  "./assets/emstudy/plain.html",
  "./assets/emstudy/reader.css",
  "./assets/emstudy/reader.js",
  "./assets/emstudy/zoom.js",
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
  "./assets/phstudy/figures.js",
  "./assets/phstudy/index.html",
  "./assets/phstudy/p05.webp",
  "./assets/phstudy/p10.webp",
  "./assets/psstudy/index.html",
  "./assets/solo/guide.css",
  "./assets/solo/labs.css",
  "./assets/solo/labs.js",
  "./assets/solo/reader.js",
  "./assets/tmstudy/figures.js",
  "./assets/tmstudy/index.html",
  "./assets/tmstudy/l08.webp",
  "./assets/tmstudy/l09.webp",
  "./assets/tmstudy/l11.webp",
  "./assets/tmstudy/l17.webp",
  "./assets/tmstudy/lx2.webp",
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
  "./vendor/KaTeX-LICENSE.txt",
  "./vendor/auto-render.min.js",
  "./vendor/fonts/KaTeX_AMS-Regular.woff2",
  "./vendor/fonts/KaTeX_Caligraphic-Regular.woff2",
  "./vendor/fonts/KaTeX_Main-Bold.woff2",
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
