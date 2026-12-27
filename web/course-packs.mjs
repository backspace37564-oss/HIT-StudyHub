// Bundled once for the catalog, the electric reader and its plain-text view.
// The build embeds the same immutable index as data/course-pack-manifest.json.
const pack = __COURSE_PACK__;
const root = new URL(/\/assets\/emstudy\/(?:index|plain)\.html$/.test(location.pathname) ? '../../' : './', location.href);
const pdfUrl = path => new URL(path, root).href;
const files = new Map(pack.files.map(entry => [pdfUrl(entry.path), entry]));
const reader = pdfUrl('assets/course-library/em-161.pdf');
const cachePrefix = 'babylon-course-pack-' + pack.archive.sha256 + '-';
const pointer = pdfUrl('data/course-pack-manifest.json') + '?active=' + pack.archive.sha256;
const setting = 'babylon.course-library.online';
const bypass = new WeakSet();
const android = navigator.userAgent.includes('BabylonAndroid/');
const androidReader = android && pack.mode === 'slim' && location.pathname.includes('/assets/emstudy/');
if (android && pack.mode === 'full' && window.BabylonCourseStore) {
  document.documentElement.dataset.courseCopy = (pack.expandedBytes / 1048576).toFixed(1);
}
let onlineFirst = pack.onlineFirst;
let dialog, current, requestNumber = 0, installation = null;
try {
  const saved = localStorage.getItem(setting);
  if (saved === '1' || saved === '0') onlineFirst = saved === '1';
} catch { /* The choice still works in memory. */ }

function reflectMode() {
  document.documentElement.dataset.courseOnlineFirst = onlineFirst ? '1' : '0';
  document.querySelectorAll('[data-course-online]').forEach(el => { el.checked = onlineFirst; });
}
reflectMode();
window.addEventListener('storage', event => {
  if (event.key !== setting && event.key !== null) return;
  try { if (event.storageArea && event.storageArea !== localStorage) return; } catch { return; }
  if (event.newValue !== '1' && event.newValue !== '0' && event.newValue !== null) return;
  onlineFirst = event.newValue === null ? pack.onlineFirst : event.newValue === '1';
  reflectMode();
});
document.addEventListener('change', event => {
  if (!event.target.matches?.('[data-course-online]')) return;
  onlineFirst = event.target.checked;
  reflectMode();
  try { localStorage.setItem(setting, onlineFirst ? '1' : '0'); } catch {}
});

async function timedFetch(url, options = {}, timeout = 10000, consume = response => response) {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), timeout);
  try {
    const response = await fetch(url, { ...options, signal: abort.signal });
    return await consume(response);
  } finally { clearTimeout(timer); }
}

async function activeCache() {
  if (!window.caches) return null;
  const index = await caches.open('babylon-course-index-v1');
  const name = await (await index.match(pointer))?.text();
  return name?.startsWith(cachePrefix) ? caches.open(name) : null;
}

function readPdfHeaders(response, entry) {
  const type = response.headers.get('Content-Type') || '';
  const size = response.headers.get('Content-Length');
  return response.status === 200 && !response.headers.has('Content-Range') &&
    /^application\/pdf(?:;|$)/i.test(type) &&
    (!size || (Number(size) > 0 && (!entry || Number(size) === entry.size)));
}

async function probe(url, entry) {
  // A cache hit is sufficient even when navigator.onLine is false. HEAD must still
  // be allowed for the localhost host and Android's appassets origin while offline.
  try {
    const cache = entry && await activeCache();
    const response = await cache?.match(url);
    if (response && readPdfHeaders(response, entry)) {
      if (navigator.serviceWorker?.controller) return url;
      return URL.createObjectURL(await response.blob());
    }
  } catch { /* Continue to local storage. */ }
  try {
    const options = { cache: 'no-store', redirect: 'error' };
    const head = await timedFetch(url, { ...options, method: 'HEAD' }, 4500);
    if (readPdfHeaders(head, entry)) return url;
    if (head.status !== 405 && head.status !== 501) return null;
    const range = await timedFetch(url, { ...options, headers: { Range: 'bytes=0-4' } }, 4500);
    const partial = range.status === 206 && /^bytes 0-4\/\d+$/.test(range.headers.get('Content-Range') || '');
    const ok = partial ? (await range.text()) === '%PDF-' : readPdfHeaders(range, entry);
    if (!partial) await range.body?.cancel();
    return ok ? url : null;
  } catch { return null; }
}

function follow(anchor, target, external = false) {
  const link = document.createElement('a');
  link.href = target;
  if (external) {
    link.rel = 'noopener noreferrer';
    if (!android) link.target = '_blank';
  } else {
    if (anchor.hasAttribute('download')) link.download = anchor.download;
    if (anchor.target) link.target = anchor.target;
  }
  bypass.add(link);
  document.body.append(link);
  link.click();
  link.remove();
  if (target.startsWith('blob:')) setTimeout(() => URL.revokeObjectURL(target), 60000);
}

function note(text) {
  if (dialog) dialog.querySelector('[role=status]').textContent = text;
}

async function storeWeb() {
  if (!window.caches || !window.crypto?.subtle || !window.isSecureContext) {
    throw new Error('请在安全的浏览器页面中安装，或下载 ZIP 后将 assets 文件夹合并到离线站点。');
  }
  const { quota, usage } = await navigator.storage?.estimate?.() || {};
  if (quota - usage < pack.expandedBytes) throw new Error('离线存储空间不足，请清理空间后重试。');
  const index = await caches.open('babylon-course-index-v1');
  const name = cachePrefix + crypto.randomUUID();
  const stage = await caches.open(name);
  let discardStage = true;
  try {
    for (const [i, item] of pack.files.entries()) {
      note('正在下载并核对第 ' + (i + 1) + ' / ' + pack.files.length + ' 份资料…');
      const bytes = await timedFetch(item.url, { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' },
        90000, async response => {
          const size = response.headers.get('Content-Length');
          if (response.status !== 200 || response.headers.has('Content-Range') || (size && Number(size) !== item.size)) {
            throw new Error('服务器没有返回完整的 PDF。');
          }
          const stream = response.body.getReader();
          const data = new Uint8Array(item.size);
          let offset = 0;
          try {
            while (true) {
              const { done, value } = await stream.read();
              if (done) break;
              if (offset + value.length > data.length) throw new Error('文件超出清单大小。');
              data.set(value, offset);
              offset += value.length;
            }
          } finally { await stream.cancel().catch(() => {}); }
          if (offset !== data.length) throw new Error('下载中断，请重试。');
          return data;
        });
      const digest = await crypto.subtle.digest('SHA-256', bytes);
      const hex = Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('');
      if (hex !== item.sha256) throw new Error('PDF 完整性校验失败，已保留原有离线资料。');
      await stage.put(pdfUrl(item.path), new Response(bytes, { headers: {
        'Content-Type': 'application/pdf', 'Content-Length': String(item.size), 'Accept-Ranges': 'bytes',
      } }));
    }
    const previous = await (await index.match(pointer))?.text();
    try {
      await index.put(pointer, new Response(name));
    } catch {
      // Cache.put is atomic. If the backend made the write visible before
      // failing, restore our own change only. Never undo another tab's commit.
      discardStage = false;
      const current = await (await index.match(pointer))?.text();
      if (current === name || (!current && previous?.startsWith(cachePrefix))) {
        if (previous?.startsWith(cachePrefix)) await index.put(pointer, new Response(previous));
        else await index.delete(pointer);
      }
      discardStage = true;
      throw new Error('无法启用新资料包，原有离线资料已保留。');
    }
    if (previous?.startsWith(cachePrefix) && previous !== name) {
      await caches.delete(previous).catch(() => {});
    }
  } catch (error) {
    if (discardStage) await caches.delete(name).catch(() => {});
    throw error;
  }
}

function androidFailure(state) {
  if (state === 'invalid') return new Error('课程资料清单无效，请更新或重新安装应用。');
  if (state === 'loading') return new Error('资料正在下载中，请稍后重试。');
  return new Error('安装失败，请检查网络、空间或下载文件的完整性。');
}

async function installPack() {
  const bridge = window.BabylonCourseStore;
  if (android && (bridge || androidReader)) {
    if (bridge) {
      if (!bridge.install(pack.id)) throw androidFailure(bridge.status());
    } else {
      // The separate reader has no JavaScript interface. This local route has one fixed action.
      location.href = pdfUrl('index.html?course-pack');
    }
    for (let i = 0; i < 720; i++) {
      await new Promise(resolve => setTimeout(resolve, 500));
      const state = bridge ? bridge.status() : await timedFetch(pdfUrl('data/course-pack-manifest.json?status'),
        {cache:'no-store'}, 5000, response => response.text());
      if (state === 'ready') return;
      if (state === 'error' || state === 'invalid') throw androidFailure(state);
    }
    throw new Error('等待下载超时，请稍后重新检查。');
  }
  if (android) throw new Error('当前阅读器不支持直接安装，请返回主应用更新客户端。');
  if (['127.0.0.1', 'localhost'].includes(location.hostname)) {
    const host = await timedFetch('/api/info', { cache: 'no-store' }, 4000, r => r.json()).catch(() => null);
    if (host?.mode === 'desktop') {
      if (host.coursePackProtocol !== 1) throw new Error('请先更新 Windows 客户端。已有存档会保留。');
      const result = await timedFetch('/api/course-packs/install', {
        method: 'POST', headers: { 'X-Babylon-Update': '1', 'Content-Type': 'application/json' },
        body: JSON.stringify({ packId: pack.id, revision: pack.revision }),
      }, 360000, r => r.json());
      if (!result.ok) throw new Error('资料安装失败，请检查网络、磁盘空间和资料版本。');
      return;
    }
  }
  await storeWeb();
}

document.addEventListener('click', async event => {
  const button = event.target.closest?.('[data-retain-pdfs]');
  if (!button || !android || pack.mode !== 'full' || installation) return;
  button.disabled = true;
  const status = button.nextElementSibling;
  status.textContent = '正在将内置资料复制到本机并逐份校验…';
  installation = installPack();
  try {
    await installation;
    status.textContent = '已保留，切换到同一资料版本的核心包后仍可离线使用。';
  } catch (error) {
    button.disabled = false;
    status.textContent = (error.name === 'Error' ? error.message : '复制未完成，请检查可用空间。') +
      '当前内置资料仍可使用。';
  } finally { installation = null; }
});

function closeCard() {
  if (dialog.open && dialog.close) dialog.close();
  else dialog.removeAttribute('open');
  current?.anchor?.focus({ preventScroll: true });
}

function connectivity() {
  const offline = navigator.onLine === false;
  dialog.querySelector('[data-install]').disabled = !!installation || offline;
  for (const link of dialog.querySelectorAll('a[data-url]')) {
    if (offline) link.removeAttribute('href');
    else link.href = link.dataset.url;
    link.setAttribute('aria-disabled', String(offline));
  }
  if (!installation) note(offline ? '当前离线。联网后可下载资料，题库和已安装的讲义仍可使用。'
    : '安装后可离线打开。也可以只在线查看本份资料。');
}

function showCard(anchor, entry, url) {
  current = { anchor, entry, url };
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.id = 'coursePackCard';
    dialog.setAttribute('aria-labelledby', 'coursePackTitle');
    dialog.setAttribute('aria-describedby', 'coursePackStatus');
    dialog.innerHTML = '<button type="button" data-close aria-label="关闭资料提示">×</button>' +
      '<small>课程资料 · PDF</small><h2 id="coursePackTitle">本机还没有这份资料</h2>' +
      '<p data-title></p><p role="status" id="coursePackStatus"></p>' +
      '<div class="pack-actions"><button type="button" data-install>一键下载扩展包</button>' +
      '<a data-online rel="noopener noreferrer">在浏览器在线打开</a>' +
      '<button type="button" data-retry>重新检测</button></div>' +
      '<div class="pack-detail"><span></span> <a data-archive rel="noopener noreferrer">另存 ZIP</a></div>';
    document.body.append(dialog);
    dialog.querySelector('[data-close]').onclick = closeCard;
    dialog.querySelector('[data-retry]').onclick = () => check(current.anchor);
    dialog.querySelector('[data-install]').onclick = async () => {
      if (installation) return;
      note('正在下载并校验课程扩展包…');
      installation = installPack();
      connectivity();
      try {
        await installation;
        note('资料完整性校验通过，已安装。');
        await check(current.anchor, true);
      } catch (error) {
        note(error.name === 'Error' ? error.message : '下载未完成，请检查网络或浏览器存储权限后重试。');
      } finally {
        installation = null;
        dialog.querySelector('[data-install]').disabled = navigator.onLine === false;
      }
    };
    window.addEventListener('online', connectivity);
    window.addEventListener('offline', connectivity);
  }
  dialog.querySelector('[data-title]').textContent = anchor.textContent.trim() + ' · ' + url.split('/').pop();
  const link = dialog.querySelector('[data-online]');
  link.hidden = !entry?.url;
  if (entry?.url) link.dataset.url = entry.url;
  else { delete link.dataset.url; link.removeAttribute('href'); }
  const zip = dialog.querySelector('[data-archive]');
  // The hosted PWA supports verified per-file offline caching via the existing public PDFs.
  // Native and manually downloaded archive assets are released separately.
  const hostedWebOnly = location.hostname === 'backspace37564-oss.github.io';
  zip.hidden = hostedWebOnly;
  if (hostedWebOnly) { delete zip.dataset.url; zip.removeAttribute('href'); }
  else zip.dataset.url = pack.archive.url;
  if (!android) link.target = zip.target = '_blank';
  dialog.querySelector('[data-install]').hidden = !entry;
  dialog.querySelector('.pack-detail').hidden = !entry;
  dialog.querySelector('.pack-detail span').textContent = pack.files.length + ' 份 PDF · ' +
    ((android || location.hostname === '127.0.0.1' ? pack.archive.size : pack.expandedBytes) / 1048576).toFixed(1) + ' MiB';
  connectivity();
  if (!entry) note('内置讲义暂时不可用，请重新加载或修复完整安装包。');
  if (!dialog.open) {
    if (dialog.showModal) dialog.showModal();
    else dialog.setAttribute('open', '');
  }
}

async function check(anchor, afterInstall = false) {
  const number = ++requestNumber;
  const url = anchor.href.split(/[?#]/)[0];
  const entry = files.get(url);
  const target = await probe(url, entry);
  if (number !== requestNumber) return;
  if (!target) {
    if (!afterInstall) showCard(anchor, entry, url);
    else note('下载完成，本页暂未读到文件，请刷新后重试。');
    return;
  }
  if (dialog?.open) closeCard();
  follow(anchor, target === url ? anchor.href : target);
}

function intercept(event) {
  const anchor = event.target.closest?.('a[href]');
  if (!anchor || event.defaultPrevented || bypass.has(anchor)) return;
  const key = anchor.href.split(/[?#]/)[0];
  if (!files.has(key) && key !== reader) return;
  event.preventDefault();
  const entry = files.get(key);
  if (onlineFirst && navigator.onLine !== false && entry?.url) {
    follow(anchor, entry.url, true);
  } else {
    check(anchor);
  }
}
document.addEventListener('click', intercept, true);
document.addEventListener('auxclick', event => { if (event.button === 1) intercept(event); }, true);
