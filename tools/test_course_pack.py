"""Integration regressions use all the repository's real PDFs and an in-process HTTP server."""
from copy import deepcopy
import json
import re
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest
from unittest.mock import patch
from urllib.error import HTTPError
from urllib.request import Request, urlopen
import zipfile

from course_pack import MANIFEST, PACK_ID, READER, sha256, validate_manifest, verify_archive
from desktop_course_packs import CoursePacks, byte_range
from desktop_launcher import make_handler
from desktop_update import INVENTORY, WebBundles
from tools.build_course_pack import build_archive, catalog, manifest_bytes
from tools.build_web import (CONFIG, ROOT, UPDATE_LIMIT, VERSION, WEB_ROOTS, check_expanded_size,
                             verify_apk, verify_inventory, web_files)
from tools.loopback_release import LocalRelease, serving


class CoursePackTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.folder = tempfile.TemporaryDirectory()
        cls.addClassCleanup(cls.folder.cleanup)
        cls.work = Path(cls.folder.name)
        cls.manifest = build_archive(cls.work, CONFIG)
        cls.archive = cls.work / cls.manifest["archive"]["name"]
        cls.first = cls.manifest["files"][0]
        cls.install_body = {"packId": PACK_ID, "revision": cls.manifest["revision"]}

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(dir=self.work)
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.base = self.root / "bundle"
        (self.base / "data").mkdir(parents=True)
        (self.base / MANIFEST).write_bytes(manifest_bytes(self.manifest))
        self.inventory = {
            "version": VERSION, "roots": WEB_ROOTS, "mode": "core", "files": web_files("core"),
            "coursePackSha256": sha256(self.base / MANIFEST),
        }
        (self.base / INVENTORY).write_text(json.dumps(self.inventory), encoding="utf-8")
        self.bundles = WebBundles(self.root, self.base)
        self.packs = CoursePacks(self.bundles)

    def remote(self):
        server = LocalRelease(VERSION, {}, {self.archive.name: self.archive}).start()
        self.addCleanup(server.close)
        return server

    def test_actual_catalog_file_hashes_split_and_stable_archive(self):
        index = validate_manifest(self.manifest, VERSION)
        self.assertEqual(len(index), 23)
        self.assertNotIn(READER, index)
        self.assertEqual({p: i["subject"] for p, i in index.items()}, {k: v for k, v in catalog().items() if k != READER})
        for path, item in index.items():
            self.assertEqual(sha256(ROOT / path), item["sha256"])
            self.assertEqual((ROOT / path).stat().st_size, item["size"])
            self.assertTrue(item["url"].startswith("https://"))
        self.assertEqual(self.manifest, build_archive(self.root / "repeated", CONFIG))
        self.assertEqual(self.manifest["expandedBytes"], sum((ROOT / f).stat().st_size for f in index))
        self.assertEqual(set(web_files("full")) - set(web_files("core")), set(index))
        self.assertEqual(set(web_files("core")) - set(web_files("slim")), {READER})
        verify_inventory()
        for mode in ["core", "slim"]:
            with self.assertRaises(SystemExit):
                check_expanded_size(UPDATE_LIMIT, mode)
            check_expanded_size(UPDATE_LIMIT - 1, mode)
        self.assertLess(sum((ROOT / p).stat().st_size for p in web_files("core")), UPDATE_LIMIT - 91 * 1024**2)

    def test_manifest_rejects_wrong_subject_protocol_path_url_size_and_sha(self):
        for key, value in [
            ("path", "assets/course-library/../x.pdf"), ("sha256", "!"), ("size", True), ("size", -1),
            ("subject", "unknown"), ("url", "http://example.org/em-014.pdf"),
            ("url", "https://user@example.org/em-014.pdf"),
        ]:
            bad = deepcopy(self.manifest)
            bad["files"][0][key] = value
            with self.subTest(key=key), self.assertRaises(ValueError):
                validate_manifest(bad)
        bad = deepcopy(self.manifest)
        bad["files"][0] = bad["files"][1]
        with self.assertRaises(ValueError):
            validate_manifest(bad)
        for key, value in [("expandedBytes", 123), ("schema", 2), ("revision", True), ("minProtocol", 2)]:
            with self.subTest(key=key), self.assertRaises(ValueError):
                validate_manifest({**self.manifest, key: value})
        bad = deepcopy(self.manifest)
        bad["files"][0]["sha256"] = "f" * 64
        with self.assertRaisesRegex(ValueError, "PDF"):
            verify_archive(self.archive, bad)
        bad["archive"]["sha256"] = "0" * 64
        with self.assertRaisesRegex(ValueError, "资料包"):
            verify_archive(self.archive, bad)
        (self.base / MANIFEST).write_bytes(manifest_bytes(bad))
        with self.assertRaisesRegex(ValueError, "清单"):
            self.packs.status(self.base)

    def test_v1918_installed_revision_survives_upgrade_without_a_second_transfer(self):
        old = build_archive(self.root / "v1918", {**CONFIG, "version": "1.9.18"})
        archive = old["archive"]
        self.assertEqual(archive["sha256"], "bce94e3a7eadc8a16e6225608cadda3673be927cb53a9de91bfde0ff25155bd1")
        self.assertEqual(self.manifest["archive"]["sha256"], archive["sha256"])
        remote = LocalRelease(old["version"], {}, {archive["name"]: self.root / "v1918" / archive["name"]}).start()
        self.addCleanup(remote.close)
        (self.base / MANIFEST).write_bytes(manifest_bytes(old))
        previous = {**self.inventory, "version": old["version"], "coursePackSha256": sha256(self.base / MANIFEST)}
        (self.base / INVENTORY).write_text(json.dumps(previous))
        store = CoursePacks(WebBundles(self.root, self.base))
        self.assertTrue(store.install(self.base, self.install_body, remote)["installed"])
        self.assertEqual(len(remote.requests), 1)
        (self.base / MANIFEST).write_bytes(manifest_bytes(self.manifest))
        (self.base / INVENTORY).write_text(json.dumps(self.inventory))
        restored = CoursePacks(WebBundles(self.root, self.base))
        self.assertTrue(restored.install(self.base, self.install_body, self.fail)["installed"])
        for item in self.manifest["files"]:
            self.assertEqual(sha256(restored.resolve(self.base, item["path"])), item["sha256"])

    def test_unlisted_archive_members_are_never_extracted_and_apk_cannot_leak_pdfs(self):
        bad = self.root / "extra.zip"
        with zipfile.ZipFile(bad, "w") as z:
            z.writestr("../outside.pdf", b"%PDF-")
        manifest = deepcopy(self.manifest)
        manifest["archive"].update(sha256=sha256(bad), size=bad.stat().st_size)
        with self.assertRaisesRegex(ValueError, "库存"):
            verify_archive(bad, manifest, self.root / "stage")
        self.assertFalse((self.root / "outside.pdf").exists())
        with self.assertRaisesRegex(ValueError, "APK web inventory"):
            verify_apk(bad)

    def test_real_http_missing_install_verify_ranges_and_direct_url_after_restart(self):
        remote = self.remote()
        first = self.first["path"]
        data = (ROOT / first).read_bytes()
        headers = {"Content-Type": "application/json", "X-Babylon-Update": "1"}
        with serving(make_handler(self.bundles, {})) as url, patch("desktop_launcher.open_https", remote):
            def api(suffix="", body=None):
                encoded = json.dumps(body).encode() if body is not None else None
                with urlopen(Request(url + "/api/course-packs" + suffix, encoded, headers), timeout=40) as response:
                    return json.load(response)

            self.assertEqual(len(api()["missing"]), 23)
            target = url + "/" + first + "?title=test.pdf"
            with self.assertRaises(HTTPError) as missing:
                urlopen(target, timeout=3)
            self.assertEqual(missing.exception.code, 409)
            self.assertIn("下载扩展包", missing.exception.read().decode())
            missing.exception.close()
            with self.assertRaises(HTTPError) as bad:
                api("/install", {**self.install_body, "url": "https://example.org/other.zip"})
            self.assertEqual(bad.exception.code, 400)
            bad.exception.close()
            self.assertEqual(remote.requests, [])
            self.assertTrue(api("/install", self.install_body)["installed"])
            self.assertTrue(api("/verify", {})["installed"])
            self.assertTrue(api("/install", self.install_body)["installed"])
            self.assertEqual(len(remote.requests), 1)
            with urlopen(Request(target, method="HEAD"), timeout=3) as response:
                self.assertEqual(response.getheader("Content-Type"), "application/pdf")
                self.assertEqual(int(response.getheader("Content-Length")), len(data))
                self.assertEqual(response.read(), b"")
            with urlopen(target, timeout=3) as response:
                self.assertEqual(response.read(), data)
            for value, expected in [("0-4", data[:5]), ("-30", data[-30:]), ("20-", data[20:])]:
                with urlopen(Request(target, headers={"Range": "bytes=" + value}), timeout=3) as response:
                    self.assertEqual(response.status, 206)
                    self.assertTrue(response.getheader("Content-Range").endswith("/" + str(len(data))))
                    self.assertEqual(response.read(), expected)
            with self.assertRaises(HTTPError) as invalid:
                urlopen(Request(target, headers={"Range": "bytes=9-4"}), timeout=3)
            self.assertEqual(invalid.exception.code, 416)
            self.assertEqual(invalid.exception.getheader("Content-Range"), "bytes */" + str(len(data)))
            invalid.exception.close()
        self.assertEqual(CoursePacks(self.bundles).resolve(self.base, first).read_bytes(), data)
        for pattern in ["bytes=1-2,5-6", "bytes=-", "bytes=-0", "bytes=500-400", "pages=1"]:
            with self.assertRaises(ValueError):
                byte_range(pattern, len(data))

    def test_corrupt_or_interrupted_pack_and_pointer_failure_do_not_switch(self):
        remote = self.remote()
        remote.fault = "interrupt"
        with self.assertRaises(ValueError):
            self.packs.install(self.base, self.install_body, remote)
        self.assertEqual(list(self.packs.root.iterdir()), [])
        remote.fault = ""
        with patch("desktop_course_packs.os.replace", side_effect=OSError("commit failure")):
            with self.assertRaises(OSError):
                self.packs.install(self.base, self.install_body, remote)
        self.assertEqual(list(self.packs.root.iterdir()), [])
        with patch("desktop_course_packs.shutil.disk_usage", return_value=shutil._ntuple_diskusage(20, 19, 1)):
            with self.assertRaisesRegex(OSError, "空间"):
                self.packs.install(self.base, self.install_body, remote)
        self.assertFalse(self.packs.status(self.base)["installed"])

    def test_generated_app_clicks_through_real_loopback_install(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        for name in ["index.html", *re.findall(r'<script[^>]+src="([^"?]+)', html)]:
            dest = self.base / name
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(ROOT / name, dest)
        remote = self.remote()
        with serving(make_handler(self.bundles, {})) as url, patch("desktop_launcher.open_https", remote):
            result = subprocess.run(["node", "tools/course-pack-host.cjs", url], cwd=ROOT,
                                    capture_output=True, text=True, encoding="utf-8", timeout=60)
            self.assertEqual(result.returncode, 0, result.stderr[-1200:])
            self.assertIn("verified PDF", result.stdout)
            print(result.stdout.strip())

    def test_reuse_verified_legacy_pdf_ignore_unlisted_and_detect_later_changes(self):
        path = self.first["path"]
        original = self.base / path
        original.parent.mkdir(parents=True)
        shutil.copyfile(ROOT / path, original)
        self.assertIsNone(self.packs.resolve(self.base, path))
        previous = self.root / "web-historical"
        (previous / "data").mkdir(parents=True)
        (previous / INVENTORY).write_text(json.dumps({"version": "1.9.16", "files": [path]}))
        prior = previous / path
        prior.parent.mkdir(parents=True)
        shutil.copyfile(original, prior)
        self.assertEqual(self.packs.resolve(self.base, path), prior)
        with prior.open("r+b") as out:
            out.write(b"X")
        self.assertIn(path, self.packs.status(self.base, force=True)["missing"])
        self.assertIsNone(self.packs.resolve(self.base, path))
        self.assertTrue(original.exists())
