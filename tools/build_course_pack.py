"""Create a reproducible, independently verifiable PDF archive from the real catalog."""

import argparse
import json
import os
from pathlib import Path
import shutil
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from course_pack import (MANIFEST, MODES, PACK_ID, READER, SUBJECTS, archive_name,  # noqa: E402
                         is_pdf, sha256, validate_manifest, verify_archive)
from desktop_update import RELEASES  # noqa: E402


def catalog(root=ROOT):
    text = (root / "data/course_library.js").read_text(encoding="utf-8").strip()
    data = json.loads(text.removeprefix("window.COURSE_LIBRARY = ").removesuffix(";"))
    paths = {}
    for subject, rows in data.items():
        for row in rows:
            path = row["path"]
            if row.get("external") or not is_pdf(path):
                continue
            if path in paths or subject not in SUBJECTS.values() or not row.get("pages"):
                raise ValueError(f"Duplicate or malformed catalog row: {path}")
            paths[path] = subject
    if READER in paths or len(paths) != 23:
        raise ValueError("Expected exactly 23 catalog PDFs, excluding em-161")
    paths[READER] = SUBJECTS["em"]
    actual = {p.relative_to(root).as_posix() for p in (root / "assets/course-library").iterdir()
              if p.is_file() and p.suffix.lower() == ".pdf"}
    if actual != set(paths):
        raise ValueError(f"Catalog/PDF mismatch: {sorted(actual ^ set(paths))}")
    return paths


def build_archive(directory, config, mode="core", root=ROOT):
    directory.mkdir(parents=True, exist_ok=True)
    options, version = config["coursePack"], config["version"]
    revision = options["revision"]
    if type(revision) is not int or mode not in MODES:
        raise ValueError("Invalid course pack configuration")
    name = archive_name(mode, revision)
    url = f"{RELEASES}/download/v{version}/"
    cdn = (options.get("pdfBaseUrl") or url).replace("{version}", version).rstrip("/") + "/"
    paths = catalog(root)
    files = []
    output = directory / name
    # Stored entries make the archive hash independent of zlib version, platform and timestamps.
    # PDFs are internally compressed. Use fixed permissions and sorted paths.
    with tempfile.TemporaryDirectory(dir=directory) as tmp:
        stage = Path(tmp) / name
        with zipfile.ZipFile(stage, "w", compression=zipfile.ZIP_STORED) as archive:
            for relative, subject in sorted(paths.items()):
                if relative == READER and mode != "slim":
                    continue
                path = root / relative
                if path.is_symlink() or not path.resolve().is_relative_to(root.resolve()):
                    raise ValueError("PDF source must be a local file")
                files.append({"path": relative, "subject": subject, "size": path.stat().st_size,
                              "sha256": sha256(path), "url": cdn + path.name})
                entry = zipfile.ZipInfo(relative)
                entry.create_system = 3
                entry.external_attr = 0o100644 << 16
                with path.open("rb") as source, archive.open(entry, "w") as out:
                    shutil.copyfileobj(source, out, 65536)
        manifest = {
            "schema": 1, "minProtocol": 1, "id": PACK_ID, "revision": revision, "version": version,
            "mode": mode, "onlineFirst": options.get("onlineFirst", False),
            "archive": {"name": name, "size": stage.stat().st_size, "sha256": sha256(stage), "url": url + name},
            "expandedBytes": sum(row["size"] for row in files), "files": files,
        }
        validate_manifest(manifest, version)
        verify_archive(stage, manifest)
        os.replace(stage, output)
    (directory / Path(MANIFEST).name).write_bytes(manifest_bytes(manifest))
    return manifest


def manifest_bytes(manifest):
    return (json.dumps(manifest, indent=2, ensure_ascii=False) + "\n").encode("utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--mode", choices=MODES, default="core")
    parser.add_argument("--output", type=Path)
    parser.add_argument("--verify", type=Path, help="Verify an existing archive against its sidecar and local PDFs")
    args = parser.parse_args()
    config = json.loads((ROOT / "release-config.json").read_bytes())
    if args.verify:
        manifest = json.loads(args.verify.with_name(Path(MANIFEST).name).read_bytes())
        validate_manifest(manifest, config["version"])
        verify_archive(args.verify, manifest)
        with tempfile.TemporaryDirectory() as tmp:
            if manifest != build_archive(Path(tmp), config, manifest["mode"]):
                raise ValueError("Archive differs from source inventory")
    else:
        output = args.output or (ROOT / "build/web" / args.mode)
        manifest = build_archive(output, config, args.mode)
    print(f"{manifest['archive']['name']}: {len(manifest['files'])} PDFs, "
          f"{manifest['expandedBytes']} expanded bytes, SHA-256 {manifest['archive']['sha256']}")


if __name__ == "__main__":
    main()
