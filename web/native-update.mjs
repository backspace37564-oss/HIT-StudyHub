// Only attached to hosts that advertise the native protocol. A Web hot update
// cannot add this capability to an older EXE, even when app.js is current.
export function bindNativeUpdate(info) {
  const box = document.getElementById('nativeUpdate');
  if (!box || !info?.nativeVersion || info.nativeUpdateProtocol !== 1) return;
  box.hidden = false;
  const status = box.querySelector('[role=status]');
  const action = box.querySelector('[data-native-action]');
  const cancel = box.querySelector('[data-native-cancel]');
  const checkText = '检查安装包更新';
  let offer = null, pending = null;
  status.textContent = '当前 Windows 程序 v' + info.nativeVersion + '。此处仅校验安装包并提供路径，不会自动运行。';

  async function request(suffix, payload) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), suffix === '/download' ? 360000 : 45000);
    try {
      const response = await fetch('/api/native-update' + suffix, {
        cache: 'no-store', signal: controller.signal, method: payload ? 'POST' : 'GET',
        headers: { 'X-Babylon-Update': '1', 'Content-Type': 'application/json' },
        body: payload ? JSON.stringify(payload) : undefined,
      });
      const result = await response.json();
      if (!response.ok || result.ok !== true) {
        if (result.error?.includes('签名')) throw new Error('签名校验未通过，已拦截安装包。');
        throw new Error('无法完成操作，请重新检查版本、网络与文件完整性。');
      }
      return result;
    } finally { clearTimeout(timeout); }
  }

  function reset() {
    offer = pending = null;
    cancel.hidden = true;
    action.textContent = checkText;
  }

  async function advance(approve) {
    if (action.disabled) return;
    action.disabled = cancel.disabled = true;
    try {
      if (pending) {
        const result = await request('/confirm', { token: pending.token, confirmed: approve });
        status.textContent = result.path
          ? '已复验。请在关闭客户端前手动打开此临时路径。\n' + result.path
          : '已取消或确认已过期，临时文件已移除。';
        reset();
      } else if (offer) {
        status.textContent = '正在下载并核对 SHA-256 和 Windows 数字签名…';
        const result = await request('/download', { version: offer.version });
        if (result.verified !== true || !result.token || result.version !== offer.version) throw new Error();
        pending = result;
        status.textContent = 'v' + result.version + ' 已通过完整性和签名检查。确认后显示路径，有效期 15 分钟。';
        action.textContent = '确认并显示安装包路径';
        cancel.hidden = false;
      } else {
        status.textContent = '正在检查 Windows 原生程序版本…';
        const result = await request('');
        if (result.available) {
          offer = result;
          action.textContent = '下载并校验安装包';
          status.textContent = '发现 Windows 程序 v' + result.version + '，' + (result.size / 1048576).toFixed(1) + ' MiB。';
        } else status.textContent = 'Windows 程序 v' + result.currentVersion + ' 已是最新版本。';
      }
    } catch (error) {
      reset();
      status.textContent = error.message?.startsWith('签名') ? error.message : '操作未完成，请检查网络和磁盘空间后重试。';
    } finally { action.disabled = cancel.disabled = false; }
  }
  action.onclick = () => advance(true);
  cancel.onclick = () => advance(false);
}
