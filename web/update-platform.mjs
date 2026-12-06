const delay = () => new Promise(resolve => setTimeout(resolve, 350));

export async function checkUpdate({ isAndroid, isDesktop, owner, repo }) {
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
  if (isDesktop) {
    const response = await fetch('/api/check-update', { cache: 'no-store' });
    if (!response.ok) throw new Error('无法读取 Windows 发布清单。');
    return response.json();
  }
  const url = `https://api.github.com/repos/${owner}/${repo}/releases/latest`;
  const response = await fetch(url, { headers: { Accept: 'application/vnd.github+json' } });
  if (!response.ok) throw new Error('无法读取 GitHub 版本信息。');
  const release = await response.json();
  return { latestVersion: (release.tag_name || '').replace(/^v/i, ''), notes: release.body || '' };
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
  if (!worker) return '网页已是当前版本。';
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
