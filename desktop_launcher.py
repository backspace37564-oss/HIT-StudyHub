import json
import os
import socket
import ssl
import subprocess
import sys
import threading
import time
import urllib.request
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlsplit

from desktop_update import WebBundles, inventory, latest_release

APP_NAME = "巴比伦"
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


def get_bundle_dir():
    if getattr(sys, "frozen", False) and hasattr(sys, "_MEIPASS"):
        return sys._MEIPASS
    return os.path.dirname(os.path.abspath(__file__))


APP_VERSION = inventory(get_bundle_dir())["version"]


def get_runtime_web_dir(legacy=False):
    base = os.environ.get("LOCALAPPDATA") or os.path.expanduser("~")
    web_dir = os.path.join(base, "HIT-StudyHub", "web-legacy" if legacy else "web-native")
    os.makedirs(web_dir, exist_ok=True)
    return web_dir


def make_handler(bundles, lifecycle):
    update_lock = threading.Lock()
    class StudyHubHandler(SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(bundles.active()), **kwargs)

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

        def send_head(self):
            path = unquote(urlsplit(self.path).path).lstrip("/") or "index.html"
            if path not in inventory(self.directory)["files"]:
                self.send_error(404)
                return None
            return super().send_head()

        def do_GET(self):
            self._touch()
            if self.path.startswith("/api/ping"):
                self._send_json({"ok": True})
                return
            if self.path.startswith("/api/info"):
                self._send_json({
                    "mode": "desktop",
                    "appName": APP_NAME,
                    "version": bundles.version(),
                    "owner": GITHUB_OWNER,
                    "repo": GITHUB_REPO,
                })
                return
            if self.path.startswith("/api/check-update"):
                try:
                    release = latest_release(open_https)
                    info = {"latestVersion": release["version"], "currentVersion": bundles.version()}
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
            if self.path == "/api/do-update":
                try:
                    host = f"127.0.0.1:{self.server.server_port}"
                    if (self.headers.get("Host") != host or self.headers.get("X-Babylon-Update") != "1"
                            or self.headers.get("Origin") not in (None, f"http://{host}")):
                        self._send_json({"ok": False, "error": "请求无效"}, status=403)
                        return
                    with update_lock:
                        version, count = bundles.update(open_https)
                    self._send_json({"ok": True, "version": version, "message": f"已同步 {count} 个文件（v{version}）"})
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
        start = urlsplit(url)
        self._origin = start.scheme, start.netloc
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
        if not window:
            return False
        current = urlsplit(window.get_current_url() or "")
        if (current.scheme, current.netloc) != self._origin or current.path not in ("/", "/bootstrap.html", "/index.html"):
            return False
        if action == "minimize":
            window.minimize()
        elif action == "maximize":
            if self._maximized:
                window.restore()
            else:
                window.maximize()
        elif action == "close":
            window.destroy()
        else:
            return False
        return True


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
        server = ThreadingHTTPServer(("127.0.0.1", port), make_handler(WebBundles(web_dir, get_bundle_dir()), lifecycle))
    except OSError:
        return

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
