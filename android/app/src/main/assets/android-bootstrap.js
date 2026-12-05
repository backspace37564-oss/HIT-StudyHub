(function () {
  "use strict";

  if (window.__babylonAndroidDownloadHook) {
    return;
  }
  window.__babylonAndroidDownloadHook = true;

  const originalClick = HTMLAnchorElement.prototype.click;
  if (navigator.serviceWorker) {
    navigator.serviceWorker.getRegistrations()
      .then(registrations => Promise.all(
        registrations.map(registration => registration.unregister())
      ))
      .catch(() => {});
  }

  HTMLAnchorElement.prototype.click = function () {
    const href = String(this.href || "");
    const filename = String(this.download || "巴比伦_进度备份.json");
    const bridge = window.BabylonAndroid;

    if (
      href.startsWith("blob:") &&
      bridge &&
      typeof bridge.saveBackup === "function"
    ) {
      const anchor = this;
      fetch(href)
        .then(response => response.text())
        .then(json => {
          if (new Blob([json]).size > 20 * 1024 * 1024) {
            throw new Error("Backup exceeds bridge limit");
          }
          const started = bridge.saveBackup(filename, json);
          if (!started) {
            originalClick.call(anchor);
          }
        })
        .catch(() => originalClick.call(anchor))
        .finally(() => {
          window.setTimeout(() => URL.revokeObjectURL(href), 1000);
        });
      return;
    }

    return originalClick.apply(this, arguments);
  };
})();
