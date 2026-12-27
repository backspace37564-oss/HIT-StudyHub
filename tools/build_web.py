"""Build the exact core/full/slim inventory shared by Web, Windows and Android."""

import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from course_pack import (MANIFEST, MODES, READER, is_pdf, read_manifest, separate,  # noqa: E402
                         sha256, validate_manifest, verify_archive)
from tools.build_course_pack import build_archive, manifest_bytes  # noqa: E402

CONFIG = json.loads((ROOT / "release-config.json").read_text(encoding="utf-8"))
VERSION = CONFIG["version"]
WEB_ROOTS = CONFIG["webRoots"]
INVENTORY = "data/web-release.json"
PACK_SCRIPT = "assets/emstudy/course-packs.js"
FINALS_DIR = "assets/finals2026/"
FINALS_LIMIT = 2_000_000
ESBUILD_VERSION = "0.25.12"
UPDATE_LIMIT = 128 * 1024 * 1024
V1916_BYTES = 134_139_085
HOTFIX_ALLOWANCE = 70_000


def check_update_size(label, size, *, strict=False):
    if not 0 < size <= UPDATE_LIMIT or (strict and size == UPDATE_LIMIT):
        raise SystemExit(f"{label} is {size} bytes, outside the existing updater limit ({UPDATE_LIMIT})")


def check_expanded_size(size, mode="core"):
    check_update_size("Expanded web files", size)
    if mode != "full" and size >= UPDATE_LIMIT:
        raise SystemExit("Core must be strictly smaller than 128 MiB")
    if VERSION == "1.9.17" and size - V1916_BYTES > HOTFIX_ALLOWANCE:
        raise SystemExit(f"1.9.17 expansion exceeds {HOTFIX_ALLOWANCE} bytes")


def active_mode():
    if not (ROOT / INVENTORY).is_file():
        return "core"
    return json.loads((ROOT / INVENTORY).read_bytes()).get("mode", "core")


def web_files(mode=None):
    mode = mode or active_mode()
    files = {INVENTORY, MANIFEST, PACK_SCRIPT}
    for name in WEB_ROOTS:
        path = ROOT / name
        if path.is_dir():
            files.update(p.relative_to(ROOT).as_posix() for p in path.rglob("*") if p.is_file())
        else:
            files.add(name)
    # The legacy all-in-one bundle already uses all but 28 KiB of its budget.
    # Keep its complete v1.9.18 library. The new reader ships in core and slim.
    return sorted(f for f in files if not separate(f, mode)
                  and not (mode == "full" and f.startswith(FINALS_DIR)))


def core_cache_key(files, mode, generated=None):
    """Hash the bytes that will ship, even on the first build after a change."""
    generated = generated or {}
    digest = hashlib.sha256()
    # Worker code changes must use a fresh cache too, without hashing the
    # generated worker itself (which embeds this digest).
    digest.update(b"web/service-worker.js\0")
    digest.update(bytes.fromhex(sha256(ROOT / "web/service-worker.js")))
    for name in sorted(files):
        if name in ("sw.js", INVENTORY):
            continue  # Both contain this key.
        # Frame each path and fixed-width digest separately, including renames.
        digest.update(name.encode("utf-8") + b"\0")
        digest.update(hashlib.sha256(generated[name]).digest() if name in generated
                      else bytes.fromhex(sha256(ROOT / name)))
    return f"{VERSION}-{mode}-{digest.hexdigest()}"


def verify_inventory(mode=None):
    mode = mode or active_mode()
    inventory = json.loads((ROOT / INVENTORY).read_bytes())
    files = web_files(mode)
    if (inventory.get("mode") != mode or inventory.get("version") != VERSION
            or inventory.get("roots") != WEB_ROOTS or inventory.get("files") != files
            or inventory.get("cacheKey") != core_cache_key(files, mode)):
        raise ValueError("Stale web inventory. Run tools/build_web.py --mode " + mode)
    manifest = read_manifest(ROOT, VERSION)
    index = validate_manifest(manifest)
    if (manifest["mode"] != mode or inventory["coursePackSha256"] != sha256(ROOT / MANIFEST)
            or set(index).intersection(files) != (set(index) if mode == "full" else set())
            or (READER in files) != (mode != "slim")):
        raise ValueError("Web and extension inventories disagree")
    for path, item in index.items():
        if (ROOT / path).stat().st_size != item["size"] or sha256(ROOT / path) != item["sha256"]:
            raise ValueError("Source PDF mismatch: " + path)
    if any(f.startswith(("tools/", "work/", "build/")) or ".test." in f for f in files):
        raise ValueError("Test or build artifacts must stay outside webRoots")
    if mode != "full":
        finals = [f for f in files if f.startswith(FINALS_DIR)]
        if (FINALS_DIR + "index.html" not in finals
                or any(Path(f).suffix not in {".js", ".json", ".css", ".html"} for f in finals)
                or sum((ROOT / f).stat().st_size for f in finals) >= FINALS_LIMIT):
            raise ValueError("Finals reader must contain only offline text assets under 2 MB")
    check_expanded_size(sum((ROOT / f).stat().st_size for f in files), mode)
    return files


def bundle_scripts(esbuild, manifest, directory):
    if subprocess.check_output([esbuild, "--version"], text=True).strip() != ESBUILD_VERSION:
        raise SystemExit(f"Expected esbuild {ESBUILD_VERSION}")
    common = ["--bundle", "--format=iife", "--target=es2020", "--minify", "--charset=utf8",
              "--legal-comments=inline", "--log-level=warning"]
    app = directory / "app.js"
    subprocess.run([esbuild, "web/main.mjs", *common, f"--define:__APP_VERSION__={json.dumps(VERSION)}",
                    "--banner:js=// Generated from web/main.mjs by tools/build_web.py",
                    f"--outfile={app}"], cwd=ROOT, check=True)
    # The read-only projection also works when the page is opened using file://.
    # Individual file hashes and URLs are derived from the exact manifest shipped in data/.
    source = (ROOT / "web/course-packs.mjs").read_text(encoding="utf-8")
    if source.count("__COURSE_PACK__") != 1:
        raise ValueError("Missing course pack placeholder")
    source = source.replace("__COURSE_PACK__", json.dumps(manifest, separators=(",", ":")))
    output = directory / "course-packs.js"
    subprocess.run([esbuild, *common, "--sourcefile=web/course-packs.mjs",
                    "--banner:js=// Generated from web/course-packs.mjs by tools/build_web.py",
                    f"--outfile={output}"], cwd=ROOT, input=source.encode(), check=True)
    return {"app.js": app.read_bytes(), PACK_SCRIPT: output.read_bytes()}


def generate_sources(esbuild, check, mode, manifest):
    files = web_files(mode)
    with tempfile.TemporaryDirectory() as tmp:
        expected = bundle_scripts(esbuild, manifest, Path(tmp))
    expected[MANIFEST] = manifest_bytes(manifest)
    manifest_hash = hashlib.sha256(expected[MANIFEST]).hexdigest()
    expected["android/version.properties"] = (
        f"versionCode={CONFIG['androidVersionCode']}\nversionName={VERSION}\n"
    ).encode()
    page = (ROOT / "web/index.html").read_text(encoding="utf-8").replace("__APP_VERSION__", VERSION)
    if mode == "full":
        page = re.sub(r'      <a id="finalsEntry".*?</a>\n', '', page, count=1, flags=re.S)
    expected["index.html"] = page.encode()
    subjects = (ROOT / "data/subjects.js").read_text(encoding="utf-8")
    expected["data/subjects.js"] = re.sub(r'(?<=version: ")\d+\.\d+\.\d+', VERSION, subjects).encode()
    for name in files:
        if name not in expected and (name.startswith("assets/") and name.endswith((".js", ".html", ".css"))
                                     or name == "styles.css"):
            expected[name] = (ROOT / name).read_bytes().replace(b"\r\n", b"\n")
    cache_key = core_cache_key(files, mode, expected)
    inventory = {"version": VERSION, "mode": mode, "roots": WEB_ROOTS, "files": files,
                 "cacheKey": cache_key, "coursePackSha256": manifest_hash}
    expected[INVENTORY] = (json.dumps(inventory, indent=2) + "\n").encode()
    worker = (ROOT / "web/service-worker.js").read_text(encoding="utf-8")
    replacements = {
        "__CACHE_VERSION__": cache_key,
        "__CORE_ASSETS__": json.dumps(["./" + f for f in files if not is_pdf(f)], indent=2),
        "__PACK_DIGEST__": manifest["archive"]["sha256"],
        "__PACK_PATHS__": json.dumps([item["path"] for item in manifest["files"]]),
        "__KEEP_READER__": json.dumps(READER in files),
        "__READER_SIZE__": str((ROOT / READER).stat().st_size),
        "__READER_SHA256__": json.dumps(sha256(ROOT / READER)),
    }
    for token, value in replacements.items():
        if token not in worker:
            raise ValueError(f"Missing worker token: {token}")
        worker = worker.replace(token, value)
    expected["sw.js"] = worker.encode()
    stale = []
    for name, content in expected.items():
        path = ROOT / name
        if path.exists() and path.read_bytes() == content:
            continue
        if check:
            stale.append(name)
        else:
            path.write_bytes(content)
    if stale:
        raise SystemExit("Generated files out of date: " + ", ".join(stale))
    return verify_inventory(mode)


def verify_web_zip(archive, mode=None):
    mode = mode or active_mode()
    files = verify_inventory(mode)
    check_update_size("Web ZIP", archive.stat().st_size, strict=True)
    with zipfile.ZipFile(archive) as z:
        if sorted(z.namelist()) != files:
            raise ValueError("ZIP inventory mismatch")
        total = sum(item.file_size for item in z.infolist())
        check_expanded_size(total, mode)
        for path in files:
            if z.read(path) != (ROOT / path).read_bytes():
                raise ValueError(f"ZIP content mismatch: {path}")
    return total


def web_zip(directory, mode):
    destination = directory / f"Babylon_v{VERSION}_Web.zip"
    files = verify_inventory(mode)
    with tempfile.TemporaryDirectory(dir=directory) as tmp:
        path = Path(tmp) / destination.name
        with zipfile.ZipFile(path, "w") as archive:
            for name in files:
                info = zipfile.ZipInfo(name)
                info.compress_type = zipfile.ZIP_DEFLATED
                info.external_attr = 0o100644 << 16
                info.create_system = 3
                with (ROOT / name).open("rb") as src, archive.open(info, "w") as out:
                    shutil.copyfileobj(src, out, 65536)
        verify_web_zip(path, mode)
        os.replace(path, destination)
    return destination


def file_info(path):
    return {"name": path.name, "size": path.stat().st_size, "sha256": sha256(path)}


def generate(esbuild, check=False, mode="core", output=None):
    dest = output or ROOT / "build/web" / mode
    with tempfile.TemporaryDirectory() as tmp:
        directory = Path(tmp) if check else dest
        manifest = build_archive(directory, CONFIG, mode)
        files = generate_sources(esbuild, check, mode, manifest)
        total = sum((ROOT / f).stat().st_size for f in files)
        report = {
            "version": VERSION, "mode": mode, "files": len(files), "expandedBytes": total,
            "pdfs": sum(map(is_pdf, files)), "deltaV1916": total - V1916_BYTES,
            "limitBytes": UPDATE_LIMIT, "headroomBytes": UPDATE_LIMIT - total,
            "coursePack": {**manifest["archive"], "files": len(manifest["files"]),
                           "expandedBytes": manifest["expandedBytes"]},
        }
        if not check:
            archive = web_zip(directory, mode)
            report["webZip"] = file_info(archive)
            report["zipBytes"] = archive.stat().st_size
            (directory / "build-size.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
        elif output:
            archive = output / f"Babylon_v{VERSION}_Web.zip"
            verify_web_zip(archive, mode)
            verify_archive(output / manifest["archive"]["name"], manifest)
            if (output / Path(MANIFEST).name).read_bytes() != manifest_bytes(manifest):
                raise ValueError("Course archive sidecar differs from the Web manifest")
    print(f"Web {VERSION} {mode}: {len(files)} files, {total} bytes, "
          f"headroom {UPDATE_LIMIT - total} bytes, {report['pdfs']} PDFs, "
          f"extension {len(manifest['files'])} PDFs / {manifest['expandedBytes']} bytes")
    return report


def verify_apk(path, mode=None):
    files = verify_inventory(mode)
    check_update_size("Android APK", path.stat().st_size)
    with zipfile.ZipFile(path) as apk:
        names = apk.namelist()
        if any("\\" in name for name in names) or len(names) != len(set(names)):
            raise ValueError("APK contains malformed or duplicate paths")
        actual = sorted(n.removeprefix("assets/public/") for n in names if n.startswith("assets/public/"))
        if actual != files:
            raise ValueError("APK web inventory mismatch")
        for relative in files:
            if apk.read("assets/public/" + relative) != (ROOT / relative).read_bytes():
                raise ValueError("APK content mismatch: " + relative)
    print(f"Verified {len(files)} APK web files")


def release(directory, mode=None):
    mode = mode or active_mode()
    prefix = f"Babylon_v{VERSION}"
    apk = directory / f"{prefix}_Android.apk"
    verify_apk(apk, mode)
    manifest = read_manifest(ROOT, VERSION)
    # Verify before replacing any release outputs.
    with tempfile.TemporaryDirectory(dir=directory) as tmp:
        stage = Path(tmp)
        if build_archive(stage, CONFIG, mode) != manifest:
            raise ValueError("Rebuild the Web inventory before publishing")
        assets = {
            "android": file_info(apk),
            "windowsPortable": file_info(directory / f"{prefix}_Windows.exe"),
            "windowsSetup": file_info(directory / f"{prefix}_Windows_Setup.exe"),
            "windowsWeb": file_info(web_zip(stage, mode)),
            "courseLibrary": file_info(stage / manifest["archive"]["name"]),
        }
        metadata = {"version": VERSION, "androidVersionCode": CONFIG["androidVersionCode"],
                    "webMode": mode, "assets": assets}
        for path in stage.iterdir():
            os.replace(path, directory / path.name)
        index = stage / "babylon-release.json"
        index.write_text(json.dumps(metadata, indent=2) + "\n", encoding="utf-8")
        os.replace(index, directory / index.name)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--esbuild", default=os.environ.get("ESBUILD_BINARY_PATH", "esbuild"))
    parser.add_argument("--mode", choices=MODES)
    parser.add_argument("--output", type=Path, help="Archive and sidecar directory (default: build/web/MODE)")
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--check", action="store_true")
    group.add_argument("--verify-apk", type=Path)
    group.add_argument("--release", type=Path)
    args = parser.parse_args()
    if args.verify_apk:
        verify_apk(args.verify_apk, args.mode)
    elif args.release:
        release(args.release, args.mode)
    else:
        generate(args.esbuild, args.check, args.mode or "core", args.output)
