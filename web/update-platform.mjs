const delay = () => new Promise(resolve => setTimeout(resolve, 350));

// Older Windows launchers wrap upstream failures in a local 502 response.
// Only expose recognized reasons, never the raw exception or local paths.
async function desktopFailure(response) {
  let detail;
  try { detail = (await response.json())?.error; } catch { return ''; }
  if (typeof detail !== 'string') return '';
  if (detail.includes('标签与发布清单不一致')) return '版本标签与 Windows 发布清单尚未同步，请稍后重试。';
  if (/timed? ?out|超时/i.test(detail)) return '读取 Windows 发布清单超时，请检查网络后重试。';
  if (/HTTP Error (403|429)\b/.test(detail)) return 'GitHub 暂时限制了版本查询，请稍后重试。';
  if (/HTTP Error 404\b/.test(detail)) return '暂未找到 Windows 发布清单（HTTP 404），请稍后重试。';
  if (/证书|CERTIFICATE_VERIFY_FAILED/i.test(detail)) return '无法验证更新服务的证书，请检查系统时间和网络。';
  return '';
}

export async function checkUpdate({ isAndroid, isDesktop, owner, repo, protocol = globalThis.location?.protocol }) {
  if (isAndroid) {
    const bridge = window.BabylonUpdater;
    if (!bridge) throw new Error('Android 更新服务不可用，请从 GitHub 下载新版。');
    bridge.checkUpdate();
    for (let attempt = 0; attempt < 100; attempt++) {
      await delay();
      const result = JSON.parse(bridge.snapshot());
      if (result.status === 'error') throw new Error(result.message);
      if (result.status === 'available' || result.status === 'current') return result;
    }
    throw new Error('检查更新超时，请稍后重试。');
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), isDesktop ? 35000 : 12000);
  // A PWA can install only what is deployed at its own origin. GitHub Releases
  // may be rate-limited, and the latest native release may differ from the site.
  const hosted = !isDesktop && (protocol === 'https:' || protocol === 'http:');
  const useGitHub = !isDesktop && !hosted;
  const url = isDesktop ? '/api/check-update' : hosted ? './data/web-release.json'
    : `https://api.github.com/repos/${owner}/${repo}/releases/latest`;
  try {
    const response = await fetch(url, {
      signal: controller.signal, cache: 'no-store',
      headers: { Accept: useGitHub ? 'application/vnd.github+json' : 'application/json' },
    });
    if (useGitHub && [403, 429].includes(response.status)) {
      throw new Error('GitHub 暂时限制了版本查询，请稍后重试。');
    }
    if (!response.ok) {
      const reason = isDesktop && await desktopFailure(response);
      const label = isDesktop ? 'Windows 发布清单' : hosted ? '网页版本清单' : 'GitHub 版本信息';
      throw new Error(reason || `暂时无法读取${label}（HTTP ${response.status}），请检查网络后重试。`);
    }
    const data = await response.json();
    if (hosted && (!Array.isArray(data?.files) || !['index.html', 'app.js', 'sw.js'].every(file => data.files.includes(file)))) {
      throw new Error('网页版本清单不完整，请稍后重试。');
    }
    const version = isDesktop ? data?.latestVersion : hosted ? data.version : data?.tag_name;
    if (typeof version !== 'string' || !/^v?\d{1,6}\.\d{1,6}\.\d{1,6}$/i.test(version)) {
      throw new Error('发布信息缺少有效版本号，请稍后重试。');
    }
    return {
      latestVersion: version.replace(/^v/i, ''), currentVersion: isDesktop ? data.currentVersion : undefined,
      notes: isDesktop ? data.notes || '' : hosted ? '' : data.body || '',
    };
  } catch (error) {
    if (controller.signal.aborted) throw new Error('检查更新超时，请稍后重试。');
    if (error instanceof SyntaxError) throw new Error('无法解析发布信息，请稍后重试。');
    if (error instanceof TypeError) throw new Error('未能连接更新服务，请检查网络后重试。');
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export async function applyUpdate({ isAndroid, isDesktop }, onStatus) {
  if (isAndroid) {
    const bridge = window.BabylonUpdater;
    if (!bridge) throw new Error('Android 更新服务不可用。');
    bridge.applyUpdate();
    while (true) {
      await delay();
      const result = JSON.parse(bridge.snapshot());
      if (result.message) onStatus(result.message);
      if (result.status === 'error') throw new Error(result.message);
      if (result.status === 'available' || result.status === 'current') return result.message;
      if (result.status === 'idle') throw new Error('更新状态已重置，请重新检查版本。');
    }
  }
  if (isDesktop) {
    onStatus('正在下载并校验 Windows 更新包…');
    const response = await fetch('/api/do-update', {
      method: 'POST', headers: { 'X-Babylon-Update': '1' },
    });
    const result = await response.json();
    if (!result.ok) throw new Error(result.error || 'Windows 更新失败。');
    setTimeout(() => location.reload(), 500);
    return result.message || '更新完成，即将刷新。';
  }
  onStatus('正在检查网页版本…');
  const registration = await navigator.serviceWorker?.getRegistration();
  if (!registration) {
    location.reload();
    return '';
  }
  if (!registration.waiting) await registration.update();
  const worker = registration.waiting || registration.installing;
  if (!worker) return '暂未发现新的网页缓存。若站点刚刚更新，请稍后重试。';
  return new Promise((resolve, reject) => {
    const controllerChanged = () => location.reload();
    const activate = () => {
      if (worker.state === 'installed') worker.postMessage('activate-babylon-update');
      if (worker.state === 'activated') {
        worker.removeEventListener('statechange', activate);
        resolve('网页资源已更新。');
      }
      if (worker.state === 'redundant') {
        navigator.serviceWorker.removeEventListener('controllerchange', controllerChanged);
        worker.removeEventListener('statechange', activate);
        reject(new Error('网页更新失败，请稍后重试。'));
      }
    };
    navigator.serviceWorker.addEventListener('controllerchange', controllerChanged, { once: true });
    worker.addEventListener('statechange', activate);
    activate();
  });
}
