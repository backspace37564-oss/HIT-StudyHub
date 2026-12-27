"""Regression tests on the shipped inventory and same-version rebuilds."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest
from unittest.mock import patch
import zipfile

from course_pack import MANIFEST
from desktop_launcher import DesktopHTTPServer, make_handler
from desktop_update import WebBundles
from tools import build_web as web
from tools.loopback_release import serving


class WebCacheTest(unittest.TestCase):
    def test_parallel_desktop_boot_and_finals_return_from_actual_zip(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            with zipfile.ZipFile(web.web_zip(root, "core")) as archive:
                archive.extractall(root / "bundle")
            handler = make_handler(WebBundles(root, root / "bundle"), {})
            with serving(handler, DesktopHTTPServer) as url:
                result = subprocess.run(["node", "tools/finals-host.cjs", url], cwd=web.ROOT,
                                        capture_output=True, text=True, encoding="utf-8", timeout=60)
            self.assertEqual(result.returncode, 0, result.stderr[-1600:])
            self.assertIn("Loopback ZIP", result.stdout)
            print(result.stdout.strip())

    def test_shipped_key_is_order_independent_and_excludes_only_its_own_outputs(self):
        inventory = json.loads((web.ROOT / web.INVENTORY).read_bytes())
        files, mode, key = inventory["files"], inventory["mode"], inventory["cacheKey"]
        self.assertEqual(key, web.core_cache_key(reversed(files), mode,
                                                {"sw.js": b"changed", web.INVENTORY: b"changed"}))
        self.assertIn("'v" + key + "'", (web.ROOT / "sw.js").read_text(encoding="utf-8"))
        for name in ("app.js", "index.html", "data/auto_control.js", "styles.css",
                     "assets/finals2026/data.js", MANIFEST):
            with self.subTest(name=name):
                value = (web.ROOT / name).read_bytes()
                self.assertNotEqual(key, web.core_cache_key(files, mode, {name: value[:-1] + b"!"}))
        renamed = [f if f != "styles.css" else "other.css" for f in files]
        self.assertNotEqual(key, web.core_cache_key(renamed, mode, {"other.css": (web.ROOT / "styles.css").read_bytes()}))

    def test_same_version_rebuild_rotates_worker_not_installed_pack(self):
        # Make real edits in a private copy, without changing the user's checkout.
        esbuild = os.environ.get("ESBUILD_BINARY_PATH", "esbuild")
        source = web.ROOT
        manifest = json.loads((source / MANIFEST).read_bytes())
        with tempfile.TemporaryDirectory() as tmp, patch.object(web, "ROOT", Path(tmp)):
            root = Path(tmp)
            for name in [*web.WEB_ROOTS, "web"]:
                src = source / name
                if src.is_dir():
                    shutil.copytree(src, root / name)
                else:
                    shutil.copyfile(src, root / name)
            (root / "android").mkdir()
            previous = json.loads((root / web.INVENTORY).read_bytes())
            for name, edit in (("web/main.mjs", b"\nwindow.sameVersionTest = 1;\n"),
                               ("data/auto_control.js", b"\n// corrected question\n"),
                               ("web/service-worker.js", b"\n// cache algorithm revision\n")):
                with (root / name).open("ab") as stream:
                    stream.write(edit)
                with self.assertRaisesRegex(SystemExit, "sw.js"):
                    web.generate_sources(esbuild, True, "core", manifest)
                web.generate_sources(esbuild, False, "core", manifest)
                web.generate_sources(esbuild, True, "core", manifest)
                inventory = json.loads((root / web.INVENTORY).read_bytes())
                self.assertNotEqual(previous["cacheKey"], inventory["cacheKey"])
                for field in ("coursePackSha256", "files", "version", "mode"):
                    self.assertEqual(previous[field], inventory[field])
                worker = (root / "sw.js").read_text(encoding="utf-8")
                self.assertIn(inventory["cacheKey"], worker)
                self.assertIn(manifest["archive"]["sha256"], worker)
                self.assertNotIn(previous["cacheKey"], worker)
                previous = inventory

    def test_web_zip_limit_is_exclusive(self):
        web.check_update_size("Web ZIP", web.UPDATE_LIMIT - 1, strict=True)
        with self.assertRaises(SystemExit):
            web.check_update_size("Web ZIP", web.UPDATE_LIMIT, strict=True)
