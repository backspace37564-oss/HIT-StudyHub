"""One command for offline build, real WebBundles, jsdom and Python regressions."""
import argparse
import hashlib
import io
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

from build_web import INVENTORY, ROOT, VERSION, WEB_ROOTS

sys.path.insert(0, str(ROOT))
from desktop_update import RELEASES, WebBundles  # noqa: E402


def run(*args):
    subprocess.run(list(map(str, args)), cwd=ROOT, check=True)


def verify_upgrade(archive, work):
    """Exercise the existing updater against a real local ZIP, with no profile or network."""
    prefix = f"{RELEASES}/download/v{VERSION}/"
    with archive.open("rb") as stream:
        digest = hashlib.file_digest(stream, "sha256").hexdigest()
    metadata = {"version": VERSION, "assets": {"windowsWeb": {
        "name": archive.name, "size": archive.stat().st_size, "sha256": digest,
    }}}
    def local(req, timeout):
        if req.full_url == f"{RELEASES}/latest":
            response = io.BytesIO()
            response.geturl = lambda: f"{RELEASES}/tag/v{VERSION}"
        elif req.full_url in {prefix + "babylon-release.json", prefix + archive.name}:
            response = archive.open("rb") if req.full_url.endswith(".zip") else io.BytesIO(json.dumps(metadata).encode())
            response.geturl = lambda: req.full_url
        else:
            raise ValueError("Unexpected URL")
        return response

    base = work / "v1916"
    (base / "data").mkdir(parents=True)
    (base / INVENTORY).write_text(json.dumps({"version": "1.9.16", "roots": WEB_ROOTS}), encoding="utf-8")
    bundles = WebBundles(work, base)
    files = json.loads((ROOT / INVENTORY).read_text(encoding="utf-8"))["files"]
    if bundles.update(local) != (VERSION, len(files)) or bundles.update(local) != (VERSION, 0):
        raise ValueError("Unexpected install or same-version response")
    active = bundles.active()
    for name in files:
        if (active / name).read_bytes() != (ROOT / name).read_bytes():
            raise ValueError(f"Mismatch after update: {name}")
    print(f"Verified offline upgrade 1.9.16 -> {VERSION}, {len(files)} files, repeat is a no-op")


def suites():
    run("node", "-e", "require('node:assert/strict').equal(require('jsdom/package.json').version,'26.1.0')")
    for suite in sorted((ROOT / "tools").glob("*.test.*js")):
        print(f"Running {suite.name}", flush=True)
        run("node", suite)
    run(sys.executable, "-m", "unittest", "discover", "-v", "-s", "tools", "-p", "test_*.py")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--esbuild", default=os.environ.get("ESBUILD_BINARY_PATH", "esbuild"))
    args = parser.parse_args()
    os.environ["ESBUILD_BINARY_PATH"] = args.esbuild
    build = (sys.executable, "tools/build_web.py", "--esbuild", args.esbuild, "--mode", "core")
    with tempfile.TemporaryDirectory(prefix="babylon-verify-") as tmp:
        work = Path(tmp)
        # Feed the builder's actual deterministic ZIP to the legacy client.
        output = work / "release"
        run(*build, "--output", output)
        run(*build, "--check", "--output", output)
        verify_upgrade(output / f"Babylon_v{VERSION}_Web.zip", work)
    suites()


if __name__ == "__main__":
    main()
