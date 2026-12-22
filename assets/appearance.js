// Apply before the first body paint, including in a standalone reader or srcdoc.
(() => {
  'use strict';
  const key = 'babylon.appearance';
  const names = { system: '跟随系统', dark: '深色', light: '浅色' };
  const valid = mode => Object.prototype.hasOwnProperty.call(names, mode);
  const root = document.documentElement;
  const media = window.matchMedia?.('(prefers-color-scheme: dark)');
  const nightSheet = document.getElementById('bbNight');
  const pickers = [];
  let nativeNight, mode = 'system', dark = false;

  function readMode() {
    try {
      const stored = localStorage.getItem(key);
      return valid(stored) ? stored : 'system';
    } catch (_) { return mode; }
  }
  function owner() {
    try { return parent !== window && parent.BabylonAppearance; }
    catch (_) { return null; }
  }
  function refresh() {
    // An embedded page must follow its owner even if the WebView reports light.
    const host = owner();
    if (host) {
      ({ mode, dark } = host.current());
    } else {
      dark = mode === 'system' ? (nativeNight ?? !!media?.matches) : mode === 'dark';
    }
    const scheme = dark ? 'dark' : 'light';
    if (root.dataset.bbTheme !== scheme) root.dataset.bbTheme = scheme;
    if (nightSheet) {
      const query = dark ? 'screen' : 'not all';
      if (nightSheet.media !== query) nightSheet.media = query;
    }
    for (const { label, select, text } of pickers) {
      select.value = mode;
      text.textContent = names[mode];
      label.title = '外观 · ' + names[mode] + (mode === 'system' ? (dark ? '（深色）' : '（浅色）') : '');
    }
    for (const frame of document.querySelectorAll('iframe')) {
      try { frame.contentWindow?.BabylonAppearance?.refresh(); }
      catch (_) { /* Only local documents share the preference. */ }
    }
  }
  function choose(next) {
    if (!valid(next)) return;
    const host = owner();
    if (host) return host.choose(next);
    mode = next;
    try { localStorage.setItem(key, next); } catch (_) { /* usable for this page */ }
    refresh();
  }
  function sync() {
    mode = readMode();
    refresh();
  }
  window.BabylonAppearance = Object.freeze({
    current: () => ({ mode, dark }), choose, refresh,
    // Both Android WebViews receive the real uiMode, including on resume.
    systemNight(value) {
      if (typeof value !== 'boolean') return;
      nativeNight = value;
      sync();
    }
  });
  sync();
  if (media?.addEventListener) media.addEventListener('change', refresh);
  else media?.addListener?.(refresh);
  window.addEventListener('storage', e => { if (!e.key || e.key === key) sync(); });
  window.addEventListener('pageshow', sync);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  document.addEventListener('DOMContentLoaded', () => {
    for (const label of document.querySelectorAll('[data-bb-appearance]')) {
      const text = document.createElement('span');
      text.setAttribute('aria-hidden', 'true');
      const select = document.createElement('select');
      select.setAttribute('aria-label', '外观');
      for (const [id, name] of Object.entries(names)) select.add(new Option(name, id));
      select.addEventListener('change', () => choose(select.value));
      label.append(text, select);
      pickers.push({ label, select, text });
    }
    refresh();
  }, { once: true });
})();
