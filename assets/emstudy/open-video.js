// Decorate real links only. No navigation until the reader taps a video.
(() => {
  const ua = navigator.userAgent;
  const platform = navigator.userAgentData?.platform || navigator.platform || '';
  const native = ua.includes('BabylonAndroid/');
  const android = /Android/i.test(ua + ' ' + platform) ||
    (/^Linux (arm|aarch)/i.test(navigator.platform) && navigator.maxTouchPoints > 1 && !/CrOS/.test(ua));
  const appleMobile = /iPhone|iPad|iPod/i.test(ua) ||
    (/^Mac/.test(platform) && navigator.maxTouchPoints > 1);
  // Accept BV links with optional trailing slash and optional p/t query params (aligned with MainActivity.java).
  const video = /^https:\/\/www\.bilibili\.com\/video\/BV[a-zA-Z0-9]{10}\/?(?:\?(?:(?:p=\d+|t=\d+)(?:&(?:p=\d+|t=\d+))*)?)?$/;

  function nativeVideoLink(web) {
    const url = new URL(web);
    const match = url.pathname.match(/^\/video\/(BV[a-zA-Z0-9]{10})\/?$/);
    if (!match) return '';
    const page = Math.max(1, Number.parseInt(url.searchParams.get('p') || '1', 10) || 1);
    const start = Math.max(0, Number.parseInt(url.searchParams.get('t') || '0', 10) || 0);
    // Bilibili's app deep link uses a zero-based page and millisecond start.
    return 'bilibili://video/' + match[1] +
      '?page=' + (page - 1) +
      '&start_progress=' + (start * 1000);
  }

  function prepare(anchor) {
    if (!anchor || !video.test(anchor.href)) return;
    const web = anchor.href;
    anchor.rel = 'noopener noreferrer';
    if (native) {
      // The Android host verifies the HTTPS URI and selects an installed Bilibili client.
      anchor.removeAttribute('target');
    } else if (android) {
      // A dedicated app scheme cannot be claimed by the default browser, so
      // Standard, HD tablet and other Bilibili clients are all valid handlers.
      const deep = nativeVideoLink(web);
      anchor.href = 'intent:' + deep.slice('bilibili:'.length) +
        '#Intent;scheme=bilibili;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;S.browser_fallback_url=' +
        encodeURIComponent(web) + ';end';
      anchor.target = '_top';
    } else if (appleMobile) {
      // iOS and iPadOS use Bilibili's registered Universal Link, even in the reader frame.
      anchor.target = '_top';
    } else {
      anchor.target = '_blank';
    }
    if (anchor.id !== 'padBili') return;
    anchor.textContent = native || android || appleMobile ? '打开 B 站 App' : '打开 B 站网页版';
    if (android && !native) {
      const fallback = document.getElementById('padWeb');
      if (fallback) {
        fallback.href = web;
        fallback.hidden = false;
      }
    }
  }

  window.prepareStudyVideo = prepare;
  document.querySelectorAll('a[href^="https://www.bilibili.com/video/"]').forEach(prepare);
})();
