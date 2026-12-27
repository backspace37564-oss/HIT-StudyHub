import json
import os
from pathlib import Path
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

from course_pack import MANIFEST, PDF_PATH, READER
from desktop_course_packs import CoursePacks, byte_range
from desktop_native_update import NativeUpdates
from desktop_update import ReleaseRedirects, WebBundles, inventory, latest_release

APP_NAME = "巴比伦"
GITHUB_OWNER = "backspace37564-oss"
GITHUB_REPO = "HIT-StudyHub"
PREFERRED_PORT = 18651
LEGACY_PORT = 18650

_SSL_CONTEXT = None


class DesktopHTTPServer(ThreadingHTTPServer):
    # Loading the bank and reader in parallel can overflow Python 3.11's
    # five pending connections on Windows before the first handler starts.
    request_queue_size = 64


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
    handler = urllib.request.HTTPSHandler(context=get_ssl_context())
    return urllib.request.build_opener(handler, ReleaseRedirects()).open(req, timeout=timeout)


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


def make_handler(bundles, lifecycle, native=None):
    update_lock = threading.Lock()
    courses = CoursePacks(bundles)
    native = native or NativeUpdates(bundles.base_version)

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
            listed = inventory(self.directory)["files"]
            if PDF_PATH.fullmatch(path) and MANIFEST in listed:
                try:
                    file = (Path(self.directory) / path if path == READER and path in listed
                            else courses.resolve(self.directory, path))
                    if file and file.is_file():
                        return self._serve_pdf(file)
                except (OSError, TypeError, ValueError, KeyError):
                    pass
                body = ('<!doctype html><meta charset="utf-8"><title>课程资料</title>'
                        '<h1>本机还没有这份课程资料</h1><a href="/index.html#papers">返回资料页下载扩展包或在线查看</a>').encode()
                self.send_response(409)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                if self.command != "HEAD":
                    self.wfile.write(body)
                return None
            if path not in listed:
                self.send_error(404)
                return None
            return super().send_head()

        def _serve_pdf(self, path):
            size = path.stat().st_size
            value = self.headers.get("Range")
            try:
                start, end = byte_range(value, size) if value is not None else (0, size - 1)
            except ValueError:
                self.send_response(416)
                self.send_header("Content-Range", f"bytes */{size}")
                self.send_header("Content-Length", "0")
                self.end_headers()
                return None
            stream = path.open("rb")
            stream.seek(start)
            self._remaining = end - start + 1
            self.send_response(206 if value else 200)
            self.send_header("Content-Type", "application/pdf")
            self.send_header("Accept-Ranges", "bytes")
            self.send_header("Content-Length", str(self._remaining))
            if value:
                self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
            self.end_headers()
            return stream

        def copyfile(self, source, outputfile):
            if not hasattr(self, "_remaining"):
                return super().copyfile(source, outputfile)
            while self._remaining:
                chunk = source.read(min(self._remaining, 65536))
                if not chunk:
                    break
                outputfile.write(chunk)
                self._remaining -= len(chunk)

        def _local_request(self):
            host = f"127.0.0.1:{self.server.server_port}"
            return (self.headers.get("Host") == host and self.headers.get("X-Babylon-Update") == "1"
                    and self.headers.get("Origin") in (None, f"http://{host}"))

        def _reject_post(self):
            # A Windows TCP close with an unread small HTTP request body can
            # reset the connection before the client sees its 403. Discard
            # only a single validated bounded body; never parse denied input.
            self.close_connection = True
            lengths = self.headers.get_all("Content-Length", [])
            if (len(lengths) == 1 and not self.headers.get_all("Transfer-Encoding")
                    and 1 <= len(lengths[0]) <= 4 and lengths[0].isascii()
                    and lengths[0].isdigit()):
                remaining = int(lengths[0])
                if 0 < remaining <= 2048:
                    original_timeout = self.connection.gettimeout()
                    deadline = time.monotonic() + 0.5
                    try:
                        while remaining:
                            budget = deadline - time.monotonic()
                            if budget <= 0:
                                break
                            self.connection.settimeout(budget)
                            chunk = self.rfile.read1(remaining)
                            if not chunk:
                                break
                            remaining -= len(chunk)
                    except OSError:
                        pass
                    finally:
                        self.connection.settimeout(original_timeout)
            self._send_json({"ok": False, "error": "请求无效"}, status=403)

        def _install_request(self):
            if not self._local_request():
                self._reject_post()
                return
            try:
                size = int(self.headers.get("Content-Length", "0"))
                if not 0 < size <= 2048 or self.headers.get_content_type() != "application/json":
                    raise ValueError("请求格式错误")
                body = json.loads(self.rfile.read(size))
                if not isinstance(body, dict):
                    raise ValueError("请求格式错误")
                if self.path == "/api/course-packs/install":
                    with update_lock:
                        result = courses.install(self.directory, body, open_https)
                elif self.path == "/api/course-packs/verify":
                    result = courses.status(self.directory, force=True)
                elif self.path == "/api/native-update/download":
                    if set(body) != {"version"}:
                        raise ValueError("安装包请求无效")
                    result = native.download(open_https, body["version"])
                else:
                    if set(body) != {"token", "confirmed"} or type(body["confirmed"]) is not bool:
                        raise ValueError("需要明确确认")
                    selected = native.confirm(body["token"], confirmed=body["confirmed"])
                    result = {"path": str(selected)} if selected else {"cancelled": True}
                self._send_json({"ok": True, **result})
            except Exception as exc:
                reason = "签名校验未通过，未提供安装包。" if "Authenticode" in str(exc) else "请求失败，请检查版本、网络、磁盘空间和文件完整性。"
                self._send_json({"ok": False, "error": reason}, status=400)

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
                    "nativeVersion": bundles.base_version,
                    "nativeUpdateProtocol": 1,
                    "coursePackProtocol": 1,
                    "owner": GITHUB_OWNER,
                    "repo": GITHUB_REPO,
                })
                return
            if self.path in ("/api/course-packs", "/api/native-update"):
                if not self._local_request():
                    self._send_json({"ok": False, "error": "请求无效"}, status=403)
                    return
                try:
                    result = (native.check(open_https) if self.path == "/api/native-update"
                              else courses.status(self.directory))
                    self._send_json({"ok": True, **result})
                except Exception:
                    self._send_json({"ok": False, "error": "无法读取发布清单，请稍后重试。"}, status=502)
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
            if self.path in ("/api/course-packs/install", "/api/course-packs/verify",
                             "/api/native-update/download", "/api/native-update/confirm"):
                self._install_request()
                return
            if self.path == "/api/do-update":
                try:
                    if not self._local_request():
                        self._reject_post()
                        return
                    with update_lock:
                        version, count = bundles.update(open_https)
                    self._send_json({"ok": True, "version": version, "message": f"已同步 {count} 个文件（v{version}）"})
                except Exception:
                    self._send_json({"ok": False, "error": "Windows 更新失败，请稍后重试。"}, status=500)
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

    native = NativeUpdates(APP_VERSION)
    try:
        server = DesktopHTTPServer(("127.0.0.1", port), make_handler(WebBundles(web_dir, get_bundle_dir()), lifecycle, native))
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
        native.close()


if __name__ == "__main__":
    main()
