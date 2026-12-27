import hashlib
import json
import os
from pathlib import Path
import shutil
import tempfile
import unittest
from unittest.mock import patch
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from desktop_launcher import make_handler
from desktop_native_update import MAX_SETUP_BYTES, NativeUpdates, verify_authenticode
from desktop_update import INVENTORY, WebBundles, trusted_release_url
from tools.loopback_release import LocalRelease, serving


class NativeUpdateTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.version = "1.9.19"
        self.name = f"Babylon_v{self.version}_Windows_Setup.exe"
        # A non-executable stream large enough to cross multiple 64 KiB boundaries.
        self.data = bytes(range(256)) * 1031
        self.asset = {"name": self.name, "size": len(self.data), "sha256": hashlib.sha256(self.data).hexdigest()}
        self.release = LocalRelease(self.version, {"windowsSetup": self.asset}, {self.name: self.data}).start()
        self.addCleanup(self.release.close)
        self.signature_calls = []
        self.updater = NativeUpdates("1.9.18", self.root, self.signature)
        self.addCleanup(self.updater.close)

    def signature(self, path):
        self.signature_calls.append(path)
        return path.read_bytes() == self.data

    def stage(self):
        result = self.updater.download(self.release, self.version)
        self.assertTrue(result["verified"])
        self.assertNotIn("path", result)
        self.assertNotIn(str(self.root), str(result))
        return result["token"]

    def test_no_update_or_downgrade_and_strict_manifest(self):
        for version in (self.version, "2.0.0"):
            self.assertFalse(NativeUpdates(version).check(self.release)["available"])
        self.assertTrue(self.updater.check(self.release)["available"])
        with self.assertRaises(ValueError):
            self.updater.download(self.release, "1.9.17")
        for key, bad in [("name", "../setup.exe"), ("size", True), ("size", MAX_SETUP_BYTES + 1),
                         ("size", 0), ("sha256", None), ("sha256", "not-a-digest")]:
            with self.subTest(key=key), patch.dict(self.asset, {key: bad}), self.assertRaises(ValueError):
                self.updater.check(self.release)
        with patch.dict(self.release.manifest, {"version": "1.9.20"}), self.assertRaises(ValueError):
            self.updater.check(self.release)
        self.assertFalse(any(path.endswith(".exe") for path, _ in self.release.requests))
        for url in ("http://github.com/asset", "https://github.com:111/asset",
                    "https://github.com.invalid/asset", "https://user@github.com/asset"):
            self.assertFalse(trusted_release_url(url))

    def test_confirm_is_explicit_single_use_and_revalidates(self):
        token = self.stage()
        with self.assertRaises(ValueError):
            self.updater.confirm("wrong", confirmed=True)
        self.assertIsNone(self.updater.confirm(token, confirmed=1))
        self.assertEqual(list(self.root.iterdir()), [])
        token = self.stage()
        self.assertIsNone(self.updater.confirm(token))
        token = self.stage()
        with patch("desktop_native_update.time.monotonic", return_value=float("inf")):
            self.assertIsNone(self.updater.confirm(token, confirmed=True))
        token = self.stage()
        with patch("subprocess.Popen", side_effect=AssertionError("No process launch")):
            path = self.updater.confirm(token, confirmed=True)
        self.assertEqual(path.name, self.name)
        self.assertEqual(path.read_bytes(), self.data)
        self.assertEqual(self.signature_calls[-2:], [path, path])
        with self.assertRaises(ValueError):
            self.updater.confirm(token, confirmed=True)
        self.updater.close()
        self.assertFalse(path.exists())

    def test_digest_size_and_unsigned_tamper_leave_no_partial_files(self):
        for data, fault in [(b'X' + self.data[1:], ""), (self.data + b"X", "no-length"),
                            (self.data[:-20], ""), (self.data, "interrupt"), (self.data, "wrong-range")]:
            self.release.payloads[self.name] = data
            self.release.fault = fault
            with self.subTest(fault=fault), self.assertRaises((ValueError, OSError)):
                self.stage()
            self.assertEqual(list(self.root.iterdir()), [])
        self.assertEqual(self.signature_calls, [])
        self.release.fault = ""
        with patch.dict(self.asset, {"sha256": "0" * 64}), self.assertRaises(ValueError):
            self.stage()
        other = NativeUpdates("1.9.18", self.root)
        with self.assertRaisesRegex(ValueError, "Authenticode"):
            other.download(self.release, self.version)
        self.assertEqual(list(self.root.iterdir()), [])

    def test_interrupt_resume_and_range_ignored_restart(self):
        for fault in ("resume", "restart"):
            with self.subTest(fault=fault):
                self.release.fault = fault
                token = self.stage()
                self.assertEqual(self.release.requests[-1][1], "bytes=65536-")
                path = self.updater.confirm(token, confirmed=True)
                self.assertEqual(path.read_bytes(), self.data)

    def test_second_download_failure_preserves_pending_and_detects_post_download_change(self):
        token = self.stage()
        self.release.fault = "interrupt"
        with self.assertRaises(ValueError):
            self.stage()
        path = self.signature_calls[-1]
        self.assertTrue(path.is_file())
        path.write_bytes(b"X" + self.data[1:])
        with self.assertRaisesRegex(ValueError, "SHA-256"):
            self.updater.confirm(token, confirmed=True)
        self.assertEqual(list(self.root.iterdir()), [])

    def test_windows_authenticode_with_local_signed_binary_when_available(self):
        # No installer is launched. Non-Windows platforms must unconditionally reject.
        sample = self.root / "unsigned.exe"
        sample.write_bytes(self.data)
        self.assertFalse(verify_authenticode(sample))
        if os.name == "nt":
            candidates = [Path(os.environ.get("JAVA_HOME", ".")) / "bin/java.exe", Path(shutil.which("node") or ".")]
            signed = next((p for p in candidates if p.is_file() and verify_authenticode(p)), None)
            if signed:
                self.release.payloads[self.name] = signed
                with signed.open("rb") as source:
                    self.asset.update(size=signed.stat().st_size, sha256=hashlib.file_digest(source, "sha256").hexdigest())
                updater = NativeUpdates("1.9.18", self.root)
                self.addCleanup(updater.close)
                offer = updater.download(self.release, self.version)
                verified = updater.confirm(offer["token"], confirmed=True)
                self.assertTrue(verify_authenticode(verified))
                print("Real Windows Authenticode check passed with an installed signed fixture:", signed.name)

    def test_denied_post_never_waits_for_unbounded_or_malformed_body(self):
        import socket
        import time
        from urllib.parse import urlsplit
        bundle = self.root / "bundle"
        (bundle / "data").mkdir(parents=True)
        (bundle / INVENTORY).write_text(json.dumps({"version": "1.9.18", "files": []}), encoding="utf-8")
        bundles = WebBundles(self.root, bundle)
        bad_headers = (
            "Content-Length: 999999999", "Content-Length: invalid",
            "Content-Length: 12\r\nContent-Length: 12",
            "Content-Length: 12\r\nTransfer-Encoding: chunked",
            "Content-Length: 12",  # stalled bounded body must hit deadline
        )
        with serving(make_handler(bundles, {}, self.updater)) as url:
            address = urlsplit(url)
            for header in bad_headers:
                with self.subTest(header=header), socket.create_connection((address.hostname, address.port), timeout=2) as client:
                    client.settimeout(2)
                    start = time.monotonic()
                    client.sendall(("POST /api/native-update/download HTTP/1.1\r\n"
                                    f"Host: {address.netloc}\r\nOrigin: https://unrelated.invalid\r\n"
                                    "Content-Type: application/json\r\n" + header + "\r\n\r\n").encode("ascii"))
                    with client.makefile("rb") as response:
                        self.assertIn(b" 403 ", response.readline())
                    self.assertLess(time.monotonic() - start, 2)
        self.assertEqual(self.signature_calls, [])

    def test_loopback_routes_use_native_version_reject_arbitrary_urls_and_return_only_after_consent(self):
        bundle = self.root / "bundle"
        (bundle / "data").mkdir(parents=True)
        (bundle / INVENTORY).write_text(json.dumps({"version": "1.9.18", "files": []}), encoding="utf-8")
        bundles = WebBundles(self.root, bundle)
        headers = {"X-Babylon-Update": "1", "Content-Type": "application/json"}
        with patch("desktop_launcher.open_https", self.release), serving(make_handler(bundles, {}, self.updater)) as url:
            def api(suffix="", obj=None, custom=None):
                data = json.dumps(obj).encode() if obj is not None else None
                req = Request(url + "/api/native-update" + suffix, data, custom or headers)
                with urlopen(req, timeout=5) as response:
                    return json.load(response)

            self.assertEqual(api()["version"], self.version)
            for bad in ({"Origin": "https://unrelated.invalid", **headers}, {"Content-Type": "application/json"}):
                with self.assertRaises(HTTPError) as err:
                    api("/download", {"version": self.version}, bad)
                self.assertEqual(err.exception.code, 403)
                err.exception.close()
            with self.assertRaises(HTTPError) as err:
                api("/download", {"version": self.version, "url": "https://example.org"})
            self.assertEqual(err.exception.code, 400)
            err.exception.close()
            result = api("/download", {"version": self.version})
            self.assertNotIn("path", result)
            token = result["token"]
            self.assertTrue(api("/confirm", {"confirmed": False, "token": token})["cancelled"])
            token = api("/download", {"version": self.version})["token"]
            path = api("/confirm", {"confirmed": True, "token": token})["path"]
            self.assertEqual(Path(path).read_bytes(), self.data)
