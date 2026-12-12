"""Generate the portable web bundle and verify release artifacts."""

import argparse
import hashlib
import json
import re
import subprocess
import tempfile
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONFIG = json.loads((ROOT / "release-config.json").read_text(encoding="utf-8"))
VERSION = CONFIG["version"]
WEB_ROOTS = CONFIG["webRoots"]
INVENTORY = "data/web-release.json"
ESBUILD_VERSION = "0.25.12"
# Compatibility limit in previously shipped desktop and Android updaters.
UPDATE_LIMIT = 128 * 1024 * 1024


def check_update_size(label, size):
    if not 0 < size <= UPDATE_LIMIT:
        raise SystemExit(f"{label} is {size} bytes, outside the existing updater limit ({UPDATE_LIMIT})")


def web_files():
    files = {INVENTORY}
    for name in WEB_ROOTS:
        path = ROOT / name
        if path.is_dir():
            files.update(p.relative_to(ROOT).as_posix() for p in path.rglob("*") if p.is_file())
        else:
            files.add(name)
    return sorted(files)


def generate(esbuild, check):
    if subprocess.check_output([esbuild, "--version"], text=True).strip() != ESBUILD_VERSION:
        raise SystemExit(f"Expected esbuild {ESBUILD_VERSION}")
    with tempfile.TemporaryDirectory() as tmp:
        bundle = Path(tmp, "app.js")
        subprocess.run([esbuild, "web/main.mjs", "--bundle", "--format=iife", "--target=es2020",
                        "--charset=utf8", "--legal-comments=inline",
                        f"--define:__APP_VERSION__={json.dumps(VERSION)}",
                        "--banner:js=// Generated from web/main.mjs by tools/build_web.py",
                        f"--outfile={bundle}"], cwd=ROOT, check=True)
        expected = {"app.js": bundle.read_bytes()}
    files = web_files()
    inventory = {"version": VERSION, "roots": WEB_ROOTS, "files": files}
    expected[INVENTORY] = (json.dumps(inventory, indent=2) + "\n").encode()
    expected["android/version.properties"] = (
        f"versionCode={CONFIG['androidVersionCode']}\nversionName={VERSION}\n"
    ).encode()
    versions = {
        "index.html": (r"(?<=\?v=)\d+\.\d+\.\d+|(?<=>v)\d+\.\d+\.\d+(?=<)", VERSION),
        "data/subjects.js": (r'(?<=version: ")\d+\.\d+\.\d+', VERSION),
    }
    for name, (pattern, replacement) in versions.items():
        expected[name] = re.sub(pattern, replacement, (ROOT / name).read_text(encoding="utf-8")).encode()
    worker = (ROOT / "web/service-worker.js").read_text(encoding="utf-8")
    expected["sw.js"] = worker.replace("__CACHE_VERSION__", VERSION).replace(
        "__CORE_ASSETS__", json.dumps(["./" + f for f in files if not f.startswith("assets/course-library/") or not f.endswith(".pdf")], indent=2)
    ).encode()
    stale = []
    for name, content in expected.items():
        path = ROOT / name
        if path.exists() and path.read_bytes().replace(b"\r\n", b"\n") == content:
            continue
        if check:
            stale.append(name)
        else:
            path.write_bytes(content)
    if stale:
        raise SystemExit("Generated files out of date: " + ", ".join(stale))
    check_update_size("Expanded web files", sum((ROOT / f).stat().st_size for f in files))


def verify_apk(path):
    check_update_size("Android APK", path.stat().st_size)
    with zipfile.ZipFile(path) as apk:
        names = apk.namelist()
        if any("\\" in name for name in names) or len(names) != len(set(names)):
            raise SystemExit("APK contains malformed or duplicate paths")
        for relative in web_files():
            if apk.read("assets/public/" + relative) != (ROOT / relative).read_bytes():
                raise SystemExit("APK content mismatch: " + relative)
    print(f"Verified {len(web_files())} APK web files")


def release(directory):
    prefix = f"Babylon_v{VERSION}"
    apk = directory / f"{prefix}_Android.apk"
    verify_apk(apk)
    web_zip = directory / f"{prefix}_Web.zip"
    files = web_files()
    expanded = sum((ROOT / f).stat().st_size for f in files)
    check_update_size("Expanded web files", expanded)
    with zipfile.ZipFile(web_zip, "w", zipfile.ZIP_DEFLATED) as package:
        for name in files:
            package.write(ROOT / name, name)
    check_update_size("Web ZIP", web_zip.stat().st_size)
    print(f"Expanded web files: {expanded} bytes; updater headroom: {UPDATE_LIMIT - expanded} bytes")
    assets = {}
    for key, path in {
        "android": apk,
        "windowsWeb": web_zip,
        "windowsPortable": directory / f"{prefix}_Windows.exe",
        "windowsSetup": directory / f"{prefix}_Windows_Setup.exe",
    }.items():
        with path.open("rb") as stream:
            digest = hashlib.file_digest(stream, "sha256").hexdigest()
        assets[key] = {"name": path.name, "size": path.stat().st_size, "sha256": digest}
    metadata = {
        "version": VERSION, "androidVersionCode": CONFIG["androidVersionCode"], "assets": assets,
    }
    (directory / "babylon-release.json").write_text(json.dumps(metadata, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--esbuild", default="esbuild")
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--check", action="store_true")
    group.add_argument("--verify-apk", type=Path)
    group.add_argument("--release", type=Path)
    args = parser.parse_args()
    if args.verify_apk:
        verify_apk(args.verify_apk)
    elif args.release:
        release(args.release)
    else:
        generate(args.esbuild, args.check)
