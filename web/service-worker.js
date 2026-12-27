// Generated from web/service-worker.js by tools/build_web.py
const CACHE_PREFIX = 'babylon-archive-';
const CACHE_NAME = CACHE_PREFIX + 'v__CACHE_VERSION__';
const CORE_ASSETS = __CORE_ASSETS__;
const scope = self.registration.scope;
const absolute = path => new URL(path, scope).href;
const appIndex = absolute('./index.html');
const versionManifest = absolute('./data/web-release.json');
const cachedUrls = new Set(CORE_ASSETS.map(absolute));
const studyPdf = __KEEP_READER__ && absolute('./assets/course-library/em-161.pdf');
const packDigest = '__PACK_DIGEST__';
const packUrls = new Set(__PACK_PATHS__.map(absolute));
const pointer = absolute('data/course-pack-manifest.json') + '?active=' + packDigest;

const readerSize = __READER_SIZE__;
const readerSha256 = __READER_SHA256__;
const readerWaitMs = 8000;

// Verify the unchanged lecture before copying it between independent cache generations.
async function verifiedReader(response) {
  if (!complete(response)) return null;
  const length = response.headers.get('Content-Length');
  if (length !== null && Number(length) !== readerSize) return null;
  const stream = response.body?.getReader();
  if (!stream) return null;
  const bytes = new Uint8Array(readerSize);
  let offset = 0;
  try {
    for (;;) {
      const {done, value} = await stream.read();
      if (done) break;
      if (offset + value.length > readerSize) return null;
      bytes.set(value, offset); offset += value.length;
    }
  } finally { await stream.cancel().catch(() => {}); }
  if (offset !== readerSize || String.fromCharCode(...bytes.subarray(0,5)) !== '%PDF-') return null;
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  const hex = Array.from(new Uint8Array(hash), n => n.toString(16).padStart(2,'0')).join('');
  return hex === readerSha256 ? new Response(bytes, {headers:{
    'Content-Type':'application/pdf','Content-Length':String(readerSize),'Accept-Ranges':'bytes'
  }}) : null;
}

async function previousReader(keys) {
  let uncertain = false;
  for (const key of keys) {
    try {
      const response = await verifiedReader(await (await caches.open(key)).match(studyPdf));
      if (response) return {response, key, uncertain};
    } catch { uncertain = true; }
  }
  return {uncertain};
}

async function optionalReaderDownload() {
  const controller = new AbortController();
  let timer;
  try {
    // The timeout bounds fetch AND response validation; no delayed cache writes.
    return await Promise.race([
      fetch(new Request(studyPdf, { cache:'reload', signal:controller.signal })).then(verifiedReader).catch(()=>null),
      new Promise(resolve => { timer=setTimeout(()=>{controller.abort();resolve(null);},readerWaitMs); })
    ]);
  } finally { clearTimeout(timer); }
}

self.addEventListener('install', event => {
  const resources = CORE_ASSETS.map(path => new Request(path, { cache: 'reload' }));
  event.waitUntil(caches.open(CACHE_NAME).then(async cache => {
    await cache.addAll(resources);
    // Lecture is optional; failure cannot strand a working question bank.
    if (!studyPdf) return;
    try {
      const old = (await caches.keys()).filter(k=>k.startsWith(CACHE_PREFIX)&&k!==CACHE_NAME);
      const recovered = await previousReader(old);
      const reader = recovered.response || await optionalReaderDownload();
      if (reader) await cache.put(studyPdf, reader);
    } catch { /* Retry on use; old compatible caches are protected during activate. */ }
  }));
});

self.addEventListener('activate', event => {
  event.waitUntil((async()=>{
    const old = (await caches.keys()).filter(k=>k.startsWith(CACHE_PREFIX)&&k!==CACHE_NAME);
    let keep = new Set();
    if (studyPdf) {
      try {
        const cache = await caches.open(CACHE_NAME);
        const stored=await cache.match(studyPdf);
        let current=await verifiedReader(stored);
        if (!current) {
          if(stored) await cache.delete(studyPdf);
          const recovered=await previousReader(old);
          if (recovered.uncertain) keep=new Set(old);
          if(recovered.response) {
            try { await cache.put(studyPdf,recovered.response); current=await verifiedReader(await cache.match(studyPdf)); }
            catch { /* Keep the verified old generation if commit failed. */ }
            if(!current) keep.add(recovered.key);
          }
        }
      } catch { keep=new Set(old); }
    }
    await Promise.all(old.filter(k=>!keep.has(k)).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data === 'activate-babylon-update') event.waitUntil(self.skipWaiting());
});

function complete(response) {
  return response?.status === 200 && !response.headers.has('Content-Range') &&
    /^application\/pdf(?:;|$)/i.test(response.headers.get('Content-Type') || '');
}

async function cachedPdf(key) {
  if (key === studyPdf) {
    const current = await (await caches.open(CACHE_NAME)).match(key);
    if (complete(current)) return current;
    const old = (await caches.keys()).filter(k=>k.startsWith(CACHE_PREFIX)&&k!==CACHE_NAME);
    return (await previousReader(old)).response;
  }
  const index = await caches.open('babylon-course-index-v1');
  const name = await (await index.match(pointer))?.text();
  if (name?.startsWith('babylon-course-pack-' + packDigest + '-')) return (await caches.open(name)).match(key);
}

function unavailable(head) {
  // Also cover direct bookmarks outside the application's click handler.
  const html = '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>课程资料</title>' +
    '<main><h1>这份课程资料尚未安装</h1><p>联网后可下载课程扩展包或在线打开 PDF。</p>' +
    '<a href="' + appIndex + '#papers">返回课程资料</a></main></html>';
  return new Response(head ? null : html, { status: 503, headers: {
    'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store',
  } });
}

async function pdfResponse(request, key) {
  const head = request.method === 'HEAD';
  let cached;
  try { cached = await cachedPdf(key); } catch { /* Network fallback if storage is disabled. */ }
  if (!complete(cached)) {
    try {
      const response = await fetch(request);
      if (response.status === 206 || response.status === 416 || (head && [405, 501].includes(response.status))) {
        return response;
      }
      if (!complete(response)) return unavailable(head);
      if (!head && key === studyPdf) {
        try { await (await caches.open(CACHE_NAME)).put(key, response.clone()); } catch {}
      }
      return response;
    } catch { return unavailable(head); }
  }
  if (head) return new Response(null, { headers: cached.headers });
  const range = request.headers?.get('Range');
  if (!range) return cached;
  const part = /^bytes=(\d*)-(\d*)$/i.exec(range.trim());
  const blob = await cached.blob();
  const invalid = () => new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + blob.size } });
  if (!part || (!part[1] && !part[2]) || !part.slice(1).every(n => Number.isSafeInteger(Number(n)))) return invalid();
  const start = part[1] ? Number(part[1]) : Math.max(0, blob.size - Number(part[2]));
  const end = part[1] && part[2] ? Math.min(Number(part[2]), blob.size - 1) : blob.size - 1;
  if (start >= blob.size || start > end) return invalid();
  const headers = new Headers(cached.headers);
  headers.delete('Content-Encoding');
  headers.set('Accept-Ranges', 'bytes');
  headers.set('Content-Range', 'bytes ' + start + '-' + end + '/' + blob.size);
  headers.set('Content-Length', String(end + 1 - start));
  return new Response(blob.slice(start, end + 1), { status: 206, headers });
}

self.addEventListener('fetch', event => {
  if (!['GET', 'HEAD'].includes(event.request.method)) return;
  const url = new URL(event.request.url);
  const path = url.origin + url.pathname;
  const key = event.request.mode === 'navigate' && path === scope ? appIndex : path;
  if (key === studyPdf || packUrls.has(key)) {
    event.respondWith(pdfResponse(event.request, key));
    return;
  }
  if (event.request.method !== 'GET' || !cachedUrls.has(key)) return;
  if (key === versionManifest && event.request.cache === 'no-store') return;
  event.respondWith(caches.open(CACHE_NAME).then(cache => cache.match(key))
    .then(response => response || fetch(event.request)));
});
