"""Course storage is independent of the active Web version, with a per-revision pointer."""

import functools
import json
import os
from pathlib import Path
import re
import shutil
import tempfile
import threading

from course_pack import MANIFEST, PACK_ID, PDF_PATH, read_manifest, sha256, verify_archive
from desktop_update import inventory, stream_asset


@functools.lru_cache(maxsize=128)
def _matches(path, identity, expected):
    # Re-read after a replacement, size change, or write. The verify API bypasses this cache.
    return sha256(path) == expected


def valid_local(root, item, force=False):
    path = root / item["path"]
    try:
        if path.is_symlink() or not path.is_file() or not path.resolve().is_relative_to(root.resolve()):
            return None
        st = path.stat()
        if st.st_size != item["size"]:
            return None
        identity = (st.st_dev, st.st_ino, st.st_size, st.st_mtime_ns, st.st_ctime_ns)
        valid = sha256(path) == item["sha256"] if force else _matches(path, identity, item["sha256"])
        return path if valid else None
    except OSError:
        return None


class CoursePacks:
    def __init__(self, bundles):
        self.bundles = bundles
        base = bundles.root.parent if bundles.root.name in ("web-native", "web-legacy") else bundles.root
        self.root = base / "course-packs"
        self.lock = threading.Lock()

    def manifest(self, directory):
        directory = Path(directory)
        inv = inventory(directory)
        if MANIFEST not in inv.get("files", []):
            return None
        if sha256(directory / MANIFEST) != inv.get("coursePackSha256"):
            raise ValueError("课程资料清单已损坏")
        return read_manifest(directory, inv["version"])

    def _pointer(self, manifest):
        return self.root / ("active-" + manifest["archive"]["sha256"] + ".json")

    def _active(self, manifest):
        try:
            marker = json.loads(self._pointer(manifest).read_bytes())
            name = marker["directory"]
            if not isinstance(name, str) or not re.fullmatch("pack-[a-z0-9_-]+", name):
                return None
            directory = self.root / name
            if directory.is_dir() and directory.resolve().parent == self.root.resolve():
                return directory
        except (OSError, ValueError, TypeError, KeyError):
            pass
        return None

    def _sources(self, directory, manifest):
        # A core checkout may still have 24 source PDFs on disk. Never treat those
        # files as installed. Only inventoried full or older bundles are eligible.
        active = self._active(manifest)
        if active:
            yield active, None
        seen = set()
        for base in [Path(directory), self.bundles.bundled, *self.bundles.root.glob("web-*")]:
            if base in seen or not base.is_dir() or base.is_symlink():
                continue
            seen.add(base)
            try:
                yield base, set(inventory(base)["files"])
            except (OSError, KeyError, ValueError, TypeError):
                continue

    def resolve(self, directory, path):
        if not PDF_PATH.fullmatch(path):
            return None
        manifest = self.manifest(directory)
        if manifest is None:
            return None
        item = next((row for row in manifest["files"] if row["path"] == path), None)
        if item is None:
            return None
        for base, files in self._sources(directory, manifest):
            if files is not None and path not in files:
                continue
            verified = valid_local(base, item)
            if verified:
                return verified
        return None

    def status(self, directory, force=False):
        manifest = self.manifest(directory)
        if manifest is None:
            return {"supported": False, "installed": False}
        remaining = {item["path"]: item for item in manifest["files"]}
        for base, files in self._sources(directory, manifest):
            for path, item in list(remaining.items()):
                if (files is None or path in files) and valid_local(base, item, force):
                    del remaining[path]
            if not remaining:
                break
        return {"supported": True, "packId": PACK_ID, "revision": manifest["revision"],
                "total": len(manifest["files"]), "installed": not remaining, "missing": sorted(remaining)}

    def install(self, directory, request, open_https):
        with self.lock:
            manifest = self.manifest(directory)
            if (not manifest or request != {"packId": PACK_ID, "revision": manifest["revision"]}
                    or type(request["revision"]) is not int):
                raise ValueError("只允许安装当前清单中的课程包")
            status = self.status(directory, force=True)
            if status["installed"]:
                return status
            archive = manifest["archive"]
            self.root.mkdir(parents=True, exist_ok=True)
            if shutil.disk_usage(self.root).free < archive["size"] + manifest["expandedBytes"] + 1048576:
                raise OSError("资料安装空间不足")
            with tempfile.TemporaryDirectory(prefix="download-", dir=self.root) as tmp:
                path = Path(tmp) / "archive.part"
                stream_asset(open_https, archive["url"], path, archive["size"], archive["sha256"])
                stage = Path(tempfile.mkdtemp(prefix="pack-", dir=self.root))
                try:
                    verify_archive(path, manifest, stage)
                    if Path(self.bundles.active()) != Path(directory):
                        raise ValueError("安装期间主程序已更新")
                    pointer = Path(tmp) / "new.json"
                    pointer.write_text(json.dumps({"directory": stage.name}), encoding="utf-8")
                    os.replace(pointer, self._pointer(manifest))
                except BaseException:
                    shutil.rmtree(stage)
                    raise
            return self.status(directory)


def byte_range(value, size):
    """Resolve one HTTP range, including suffix and open-ended ranges."""
    part = re.fullmatch(r"bytes=(\d{0,16})-(\d{0,16})", value.strip(), re.I)
    if not part or not (part[1] or part[2]):
        raise ValueError("Invalid Range")
    start = int(part[1]) if part[1] else max(0, size - int(part[2]))
    end = min(size - 1, int(part[2])) if part[1] and part[2] else size - 1
    if start > end or start >= size:
        raise ValueError("Invalid Range")
    return start, end
