"""Check a local Babylon release, including a complete offline Windows update."""
import argparse
import hashlib
import io
import json
import sys
import tempfile
import zipfile
from pathlib import Path

from build_web import (CONFIG, INVENTORY, ROOT, VERSION, active_mode, file_info,
                       verify_apk, verify_inventory, verify_web_zip)

sys.path.insert(0, str(ROOT))
from desktop_update import RELEASES, WebBundles  # noqa: E402
from course_pack import MANIFEST, read_manifest, verify_archive  # noqa: E402
from desktop_native_update import verify_authenticode  # noqa: E402


class Reply(io.BytesIO):
    def __init__(self, url, data=b""):
        super().__init__(data)
        self.url = url

    def geturl(self):
        return self.url


def verify(directory, require_signed_setup=False):
    from PyInstaller.archive.readers import CArchiveReader

    manifest = (directory / "babylon-release.json").read_bytes()
    release = json.loads(manifest)
    prefix = f"Babylon_v{VERSION}"
    if (release["version"] != VERSION or release["androidVersionCode"] != CONFIG["androidVersionCode"]
            or release["webMode"] != active_mode()):
        raise ValueError("Release version mismatch")
    paths = {}
    for platform, suffix in {
        "windowsWeb": "Web.zip", "windowsPortable": "Windows.exe",
        "windowsSetup": "Windows_Setup.exe", "android": "Android.apk",
    }.items():
        path = directory / f"{prefix}_{suffix}"
        with path.open("rb") as stream:
            digest = hashlib.file_digest(stream, "sha256").hexdigest()
        expected = {"name": path.name, "size": path.stat().st_size, "sha256": digest}
        if release["assets"][platform] != expected:
            raise ValueError(f"Manifest mismatch: {path.name}")
        paths[platform] = path
        print(f"{path.name}: {path.stat().st_size} B {digest}")
    verify_apk(paths["android"])
    files = verify_inventory()
    verify_web_zip(paths["windowsWeb"])
    course = read_manifest(ROOT, VERSION)
    archive = directory / course["archive"]["name"]
    if (release["assets"]["courseLibrary"] != file_info(archive)
            or (directory / Path(MANIFEST).name).read_bytes() != (ROOT / MANIFEST).read_bytes()):
        raise ValueError("Release PDF manifest mismatch")
    verify_archive(archive, course)
    print(f"Verified {len(course['files'])} extension PDFs, {course['expandedBytes']} bytes")
    portable = CArchiveReader(str(paths["windowsPortable"]))
    modules = portable.open_embedded_archive("PYZ.pyz").toc
    if not {"desktop_native_update", "desktop_update", "desktop_course_packs", "course_pack"} <= modules.keys():
        raise ValueError("Missing Windows update or course store module")
    signed = verify_authenticode(paths["windowsSetup"])
    if not signed and require_signed_setup:
        raise ValueError("Production Setup must pass Windows Authenticode")
    print("Authenticode: trusted" if signed else "Authenticode unverified: offline prototype only, native update blocked")
    entries = {key.replace("\\", "/"): key for key in portable.toc}
    if {name for name in entries if name.startswith("assets/course-library/")} != {
            name for name in files if name.startswith("assets/course-library/")}:
        raise ValueError("Windows course library inventory mismatch")
    with zipfile.ZipFile(paths["windowsWeb"]) as package:
        if sorted(package.namelist()) != files:
            raise ValueError("Web ZIP inventory mismatch")
        for name in files:
            expected = (ROOT / name).read_bytes()
            if portable.extract(entries[name]) != expected or package.read(name) != expected:
                raise ValueError(f"Windows or ZIP content mismatch: {name}")
    print(f"Verified {len(files)} matching Web ZIP, Windows and Android assets")

    # Present the exact local package to the actual updater without touching a user's profile.
    url = f"{RELEASES}/download/v{VERSION}/"

    def open_local(request, timeout):
        if request.full_url == f"{RELEASES}/latest":
            return Reply(f"{RELEASES}/tag/v{VERSION}")
        if request.full_url == url + "babylon-release.json":
            return Reply(request.full_url, manifest)
        if request.full_url == url + paths["windowsWeb"].name:
            return Reply(request.full_url, paths["windowsWeb"].read_bytes())
        raise ValueError(f"Unexpected URL: {request.full_url}")

    with tempfile.TemporaryDirectory(prefix="babylon-release-test-") as tmp:
        root = Path(tmp)
        base = root / "installed"
        (base / "data").mkdir(parents=True)
        (base / INVENTORY).write_text(json.dumps({"version": "0.0.0", "roots": CONFIG["webRoots"]}), encoding="utf-8")
        bundles = WebBundles(root, base)
        if bundles.update(open_local) != (VERSION, len(files)):
            raise ValueError("Update did not activate the expected bundle")
        active = bundles.active()
        for name in files:
            if (active / name).read_bytes() != (ROOT / name).read_bytes():
                raise ValueError(f"Updated file mismatch: {name}")
        if bundles.update(open_local) != (VERSION, 0):
            raise ValueError("A repeated update should not install again")
        print(f"Offline update to {VERSION} and same-version recheck passed")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    parser.add_argument("--require-signed-setup", action="store_true")
    args = parser.parse_args()
    verify(args.directory, args.require_signed_setup)
