import io
import json
import os
import re
import shutil
import socket
import ssl
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
import webbrowser
import zipfile
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

APP_NAME = "巴比伦"
APP_VERSION = "1.7.0"
GITHUB_OWNER = "backspace37564-oss"
GITHUB_REPO = "HIT-StudyHub"
PREFERRED_PORT = 18651
LEGACY_PORT = 18650

_SSL_CONTEXT = None


def get_ssl_context():
    global _SSL_CONTEXT
    if _SSL_CONTEXT is not None:
        return _SSL_CONTEXT
    try:
        import certifi
        context = ssl.create_default_context(cafile=certifi.where())
    except Exception:
        context = ssl.create_default_context()
    if os.name == "nt":
        # Python does not use Windows enterprise / proxy roots by default.
        # Load only certificates already trusted by the current Windows user.
        for store_name in ("ROOT", "CA"):
            try:
                certificates = ssl.enum_certificates(store_name)
            except Exception:
                continue
            for cert_bytes, encoding_type, _trust in certificates:
                if encoding_type != "x509_asn":
                    continue
                try:
                    context.load_verify_locations(cadata=cert_bytes)
                except Exception:
                    continue
    _SSL_CONTEXT = context
    return _SSL_CONTEXT


def open_https(req, timeout):
    return urllib.request.urlopen(req, timeout=timeout, context=get_ssl_context())


WEB_ITEMS = [
    "index.html",
    "bootstrap.html",
    "styles.css",
    "app.js",
    "manifest.json",
    "sw.js",
    "data",
    "assets",
    "vendor",
]


def get_bundle_dir():
    if getattr(sys, "frozen", False) and hasattr(sys, "_MEIPASS"):
        return sys._MEIPASS
    return os.path.dirname(os.path.abspath(__file__))


def get_runtime_web_dir(legacy=False):
    base = os.environ.get("LOCALAPPDATA") or os.path.expanduser("~")
    web_dir = os.path.join(base, "HIT-StudyHub", "web-legacy" if legacy else "web-native")
    os.makedirs(web_dir, exist_ok=True)
    return web_dir


def sync_bundled_web(web_dir):
    bundle_dir = get_bundle_dir()
    marker = os.path.join(web_dir, ".bundled_version")
    existing = ""
    if os.path.exists(marker):
        try:
            existing = open(marker, encoding="utf-8").read().strip()
        except Exception:
            existing = ""
    index_exists = os.path.exists(os.path.join(web_dir, "index.html"))
    if index_exists and existing == APP_VERSION:
        return
    for item in WEB_ITEMS:
        src = os.path.join(bundle_dir, item)
        dst = os.path.join(web_dir, item)
        if not os.path.exists(src):
            continue
        if os.path.isdir(src):
            shutil.copytree(src, dst, dirs_exist_ok=True)
        else:
            shutil.copy2(src, dst)
    with open(marker, "w", encoding="utf-8") as f:
        f.write(APP_VERSION)


def read_local_version(web_dir):
    subj_js = os.path.join(web_dir, "data", "subjects.js")
    if os.path.exists(subj_js):
        try:
            txt = open(subj_js, encoding="utf-8").read()
            m = re.search(r'version\s*:\s*"([^"]+)"', txt)
            if m:
                return m.group(1)
        except Exception:
            pass
    return APP_VERSION


def fetch_release_via_redirect():
    release_url = f"https://github.com/{GITHUB_OWNER}/{GITHUB_REPO}/releases/latest"
    req = urllib.request.Request(release_url, headers={"User-Agent": f"HIT-StudyHub/{APP_VERSION}"})
    with open_https(req, timeout=12) as resp:
        final_url = resp.geturl()
    tag = final_url.rstrip("/").rsplit("/", 1)[-1]
    if not tag or tag.lower() == "latest":
        raise RuntimeError("无法从 Release 页面解析最新版本")
    return {
        "latestVersion": tag.lstrip("vV"),
        "tagName": tag,
        "releaseUrl": final_url,
        "notes": "",
    }


def fetch_latest_release():
    url = f"https://api.github.com/repos/{GITHUB_OWNER}/{GITHUB_REPO}/releases/latest"
    req = urllib.request.Request(
        url,
        headers={
            "Accept": "application/vnd.github+json",
            "User-Agent": f"HIT-StudyHub/{APP_VERSION}",
        },
    )
    try:
        with open_https(req, timeout=12) as resp:
            rel = json.loads(resp.read().decode("utf-8"))
            tag = rel.get("tag_name", "")
            return {
                "latestVersion": tag.lstrip("vV"),
                "tagName": tag,
                "releaseUrl": rel.get("html_url", f"https://github.com/{GITHUB_OWNER}/{GITHUB_REPO}/releases"),
                "notes": rel.get("body", ""),
            }
    except urllib.error.HTTPError as exc:
        if exc.code not in (403, 429):
            raise
    return fetch_release_via_redirect()


def do_hot_update(web_dir):
    zip_url = f"https://github.com/{GITHUB_OWNER}/{GITHUB_REPO}/archive/refs/heads/main.zip"
    req = urllib.request.Request(zip_url, headers={"User-Agent": f"HIT-StudyHub/{APP_VERSION}"})
    with open_https(req, timeout=30) as resp:
        data = resp.read()
    with zipfile.ZipFile(io.BytesIO(data)) as zf:
        names = zf.namelist()
        if not names:
            raise RuntimeError("下载的更新包为空")
        prefix = names[0].split("/")[0] + "/"
        updated = 0
        for member in names:
            if not member.startswith(prefix) or member.endswith("/"):
                continue
            rel = member[len(prefix):]
            parts = re.split(r"[/\\]", rel)
            if not rel or any(part in ("", ".", "..") for part in parts):
                continue
            top = parts[0]
            if top not in WEB_ITEMS:
                continue
            target = os.path.abspath(os.path.join(web_dir, rel.replace("/", os.sep)))
            if os.path.commonpath([os.path.abspath(web_dir), target]) != os.path.abspath(web_dir):
                continue
            os.makedirs(os.path.dirname(target), exist_ok=True)
            with zf.open(member) as src, open(target, "wb") as dst:
                shutil.copyfileobj(src, dst)
            updated += 1
    new_ver = read_local_version(web_dir)
    return {"ok": True, "updatedFiles": updated, "version": new_ver, "message": f"已同步 {updated} 个文件（当前版本 v{new_ver}）"}


def make_handler(web_dir, lifecycle):
    class StudyHubHandler(SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=web_dir, **kwargs)

        def log_message(self, format, *args):
            pass

        def _touch(self):
            lifecycle["last_seen"] = time.time()
            lifecycle["connected"] = True
            lifecycle["bye_at"] = None

        def _send_json(self, obj, status=200):
            body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def end_headers(self):
            self.send_header("Cache-Control", "no-store, max-age=0")
            self.send_header("Pragma", "no-cache")
            super().end_headers()

        def do_GET(self):
            self._touch()
            if self.path.startswith("/api/ping"):
                self._send_json({"ok": True})
                return
            if self.path.startswith("/api/info"):
                self._send_json({
                    "mode": "desktop",
                    "appName": APP_NAME,
                    "version": read_local_version(web_dir),
                    "owner": GITHUB_OWNER,
                    "repo": GITHUB_REPO,
                })
                return
            if self.path.startswith("/api/check-update"):
                try:
                    info = fetch_latest_release()
                    self._send_json(info)
                except Exception as e:
                    self._send_json({"error": str(e)}, status=502)
                return
            super().do_GET()

        def do_POST(self):
            if self.path.startswith("/api/bye"):
                lifecycle["bye_at"] = time.time()
                self._send_json({"ok": True})
                return
            self._touch()
            if self.path.startswith("/api/do-update"):
                try:
                    res = do_hot_update(web_dir)
                    self._send_json(res)
                except Exception as e:
                    self._send_json({"ok": False, "error": str(e)}, status=500)
                return
            self._send_json({"error": "Not found"}, status=404)

    return StudyHubHandler


def is_port_in_use(port):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        return s.connect_ex(("127.0.0.1", port)) == 0


def find_app_browser():
    candidates = [
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    ]
    for p in candidates:
        if os.path.exists(p):
            return p
    return None


def launch_browser_window(url):
    if os.environ.get("BABYLON_NO_BROWSER") == "1":
        return
    browser = find_app_browser()
    if browser:
        profile_dir = os.path.join(
            os.environ.get("LOCALAPPDATA") or os.path.expanduser("~"),
            "HIT-StudyHub",
            "browser_profile",
        )
        os.makedirs(profile_dir, exist_ok=True)
        cmd = [
            browser,
            f"--app={url}",
            f"--user-data-dir={profile_dir}",
            "--new-window",
            "--window-size=1320,860",
            "--disable-extensions",
            "--no-first-run",
            "--no-default-browser-check",
            "--disable-sync",
        ]
        subprocess.Popen(cmd)
        return
    webbrowser.open(url)


class WindowControls:
    def __init__(self, url):
        self._url = url
        self._window = None
        self._maximized = False

    def _bind(self, window):
        self._window = window
        window.events.maximized += self._on_maximized
        window.events.restored += self._on_restored

    def _on_maximized(self):
        self._set_maximized(True)

    def _on_restored(self):
        self._set_maximized(False)

    def _set_maximized(self, value):
        self._maximized = value
        self._window.run_js(
            "document.body?.classList.toggle('window-maximized', "
            + ("true" if value else "false") + ")"
        )

    def window_action(self, action):
        window = self._window
        if not window or window.get_current_url() != self._url:
            return
        if action == "minimize":
            window.minimize()
        elif action == "maximize":
            if self._maximized:
                window.restore()
            else:
                window.maximize()
        elif action == "close":
            window.destroy()


def run_native_window(url):
    import webview
    from webview.platforms import winforms

    if winforms.renderer != "edgechromium":
        return False
    webview.settings["ALLOW_DOWNLOADS"] = True
    profile_dir = os.path.join(os.path.dirname(get_runtime_web_dir()), "webview_profile")
    controls = WindowControls(url)
    window = webview.create_window(
        APP_NAME, url, js_api=controls, width=1320, height=860, min_size=(640, 480),
        frameless=True, easy_drag=False, shadow=True, background_color="#0E0F12",
        text_select=True,
    )
    controls._bind(window)
    webview.start(gui="edgechromium", private_mode=False, storage_path=profile_dir)
    return True


def main():
    legacy = "--legacy-window" in sys.argv
    web_dir = get_runtime_web_dir(legacy)
    port = LEGACY_PORT if legacy else PREFERRED_PORT

    if is_port_in_use(port):
        if legacy:
            launch_browser_window(f"http://127.0.0.1:{port}/index.html")
        return

    lifecycle = {
        "started_at": time.time(),
        "last_seen": time.time(),
        "connected": False,
        "bye_at": None,
    }

    try:
        server = ThreadingHTTPServer(("127.0.0.1", port), make_handler(web_dir, lifecycle))
    except OSError:
        return

    try:
        sync_bundled_web(web_dir)
    except Exception:
        server.server_close()
        raise

    t = threading.Thread(target=server.serve_forever, daemon=True)
    t.start()
    url = f"http://127.0.0.1:{port}/bootstrap.html?v={APP_VERSION}"

    try:
        if os.environ.get("BABYLON_NO_BROWSER") != "1":
            if not legacy:
                try:
                    if run_native_window(url):
                        return
                except (ImportError, RuntimeError, OSError, ValueError):
                    pass
            launch_browser_window(url)

        while True:
            time.sleep(1.0)
            now = time.time()
            # 页面主动触发关闭且 4 秒内无刷新重连 -> 自动退出
            if lifecycle["bye_at"] is not None and (now - lifecycle["bye_at"]) > 4.0:
                break
            # 页面已连接但超过 25 秒无心跳（窗口被强制关闭）-> 自动退出
            if lifecycle["connected"] and (now - lifecycle["last_seen"]) > 25.0:
                break
            # 启动超过 90 秒仍无任何访问 -> 自动退出
            if not lifecycle["connected"] and (now - lifecycle["started_at"]) > 90.0:
                break
    except KeyboardInterrupt:
        pass
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()
