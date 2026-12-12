import hashlib
import io
import json
import tempfile
import threading
import unittest
import zipfile
from http.server import ThreadingHTTPServer
from pathlib import Path
from unittest.mock import Mock, patch
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from desktop_launcher import WindowControls, make_handler
from desktop_update import INVENTORY, MAX_WEB_BYTES, WebBundles
from tools.build_web import UPDATE_LIMIT, check_update_size


ROOTS = ["index.html", "bootstrap.html", "app.js", "styles.css", "data"]
FILES = [*ROOTS[:-1], "data/subjects.js", INVENTORY]


class ReleaseSizeTest(unittest.TestCase):
    def test_release_guard_enforces_legacy_update_limit(self):
        self.assertLessEqual(UPDATE_LIMIT, MAX_WEB_BYTES)
        check_update_size("web", UPDATE_LIMIT)
        for bad in [0, UPDATE_LIMIT + 1]:
            with self.assertRaises(SystemExit):
                check_update_size("web", bad)


class WindowControlsTest(unittest.TestCase):
    def test_close_after_bootstrap_navigation(self):
        controls = WindowControls("http://127.0.0.1:18651/bootstrap.html?v=1.8.1")
        window = Mock()
        controls._window = window
        window.get_current_url.return_value = "http://127.0.0.1:18651/index.html?v=1.8.1#chapters"
        self.assertTrue(controls.window_action("minimize"))
        self.assertTrue(controls.window_action("maximize"))
        controls._maximized = True
        self.assertTrue(controls.window_action("maximize"))
        self.assertTrue(controls.window_action("close"))
        for handler in (window.minimize, window.maximize, window.restore, window.destroy):
            handler.assert_called_once()

    def test_window_control_rejects_unrelated_pages_and_actions(self):
        controls = WindowControls("http://127.0.0.1:18651/bootstrap.html")
        window = Mock()
        controls._window = window
        for url in (None, "https://127.0.0.1:18651/index.html",
                    "http://127.0.0.1:18650/index.html", "http://example.org/index.html",
                    "http://127.0.0.1:18651/data/index.html"):
            with self.subTest(url=url):
                window.get_current_url.return_value = url
                self.assertFalse(controls.window_action("close"))
        window.get_current_url.return_value = "http://127.0.0.1:18651/index.html"
        self.assertFalse(controls.window_action("unrecognized"))
        window.destroy.assert_not_called()


class Asset(io.BytesIO):
    def __init__(self, value, url="https://release-assets.githubusercontent.com/download"):
        super().__init__(value)
        self.url = url

    def geturl(self):
        return self.url


class DesktopUpdateTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.bundled = self.root / "bundled"
        (self.bundled / "data").mkdir(parents=True)
        (self.bundled / INVENTORY).write_text(self.manifest("1.8.0"), encoding="utf-8")
        for name in FILES:
            if name != INVENTORY:
                (self.bundled / name).write_text("1.8.0", encoding="utf-8")
        self.bundles = WebBundles(self.root, self.bundled)

    @staticmethod
    def manifest(version, files=FILES):
        return json.dumps({"version": version, "roots": ROOTS, "files": files})

    def remote(self, version="1.8.1", corrupt=False, traversal=False, interrupted=False):
        output = io.BytesIO()
        with zipfile.ZipFile(output, "w") as archive:
            for path in FILES:
                archive.writestr(path, self.manifest(version) if path == INVENTORY else version)
            if traversal:
                archive.writestr("data/../outside.js", "bad")
        data = output.getvalue()
        digest = "0" * 64 if corrupt else hashlib.sha256(data).hexdigest()
        release = {"version": version, "assets": {"windowsWeb": {
            "name": f"Babylon_v{version}_Web.zip", "size": len(data), "sha256": digest,
        }}}

        def open_asset(request, _timeout):
            if request.full_url.endswith("/releases/latest"):
                return Asset(b"", f"https://github.com/backspace37564-oss/HIT-StudyHub/releases/tag/v{version}")
            if request.full_url.endswith("/babylon-release.json"):
                return Asset(json.dumps(release).encode())
            if interrupted:
                raise OSError("download interrupted")
            return Asset(data)

        return open_asset

    def test_stale_manifest_does_not_install_or_report_current(self):
        old_release = self.remote("1.8.1")

        def mismatched(request, timeout):
            if request.full_url.endswith("/releases/latest"):
                return Asset(b"", "https://github.com/backspace37564-oss/HIT-StudyHub/releases/tag/v1.9.0")
            self.assertTrue(request.full_url.endswith("/download/v1.9.0/babylon-release.json"))
            return old_release(request, timeout)

        before = self.bundles.version()
        with self.assertRaisesRegex(ValueError, "不一致"):
            self.bundles.update(mismatched)
        self.assertEqual(self.bundles.version(), before)

    def test_update_is_atomic_and_previous_bundle_survives(self):
        version, count = self.bundles.update(self.remote())
        self.assertEqual((version, count), ("1.8.1", len(FILES)))
        previous = self.bundles.active()
        self.assertEqual((previous / "app.js").read_text(), "1.8.1")
        self.bundles.update(self.remote("1.8.2"))
        self.assertEqual(self.bundles.version(), "1.8.2")
        self.assertEqual((previous / "app.js").read_text(), "1.8.1")
        self.assertEqual(self.bundles.update(self.remote("1.8.1")), ("1.8.2", 0))

    def test_bad_payload_leaves_previous_version_usable(self):
        self.bundles.update(self.remote())
        for failure in ("corrupt", "traversal", "interrupted"):
            with self.subTest(failure=failure), self.assertRaises((ValueError, OSError)):
                self.bundles.update(self.remote("1.8.2", **{failure: True}))
            self.assertEqual(self.bundles.version(), "1.8.1")
            self.assertEqual((self.bundles.active() / "app.js").read_text(), "1.8.1")

    def test_real_loopback_routes_activate_new_files_at_same_address(self):
        with ThreadingHTTPServer(("127.0.0.1", 0), make_handler(self.bundles, {})) as server:
            thread = threading.Thread(target=server.serve_forever, daemon=True)
            thread.start()
            base = f"http://127.0.0.1:{server.server_port}"
            try:
                with patch("desktop_launcher.open_https", self.remote()):
                    with urlopen(base + "/index.html", timeout=3) as page:
                        self.assertEqual(page.read(), b"1.8.0")
                    with urlopen(base + "/api/check-update", timeout=3) as response:
                        self.assertEqual(json.load(response)["latestVersion"], "1.8.1")
                    with self.assertRaises(HTTPError) as failure:
                        urlopen(Request(base + "/api/do-update", method="POST"), timeout=3)
                    self.assertEqual(failure.exception.code, 403)
                    failure.exception.close()
                    headers = {"X-Babylon-Update": "1", "Origin": base}
                    with urlopen(Request(base + "/api/do-update", method="POST", headers=headers), timeout=3) as response:
                        self.assertTrue(json.load(response)["ok"])
                    with urlopen(base + "/index.html", timeout=3) as page:
                        self.assertEqual(page.read(), b"1.8.1")
            finally:
                server.shutdown()
                thread.join()
