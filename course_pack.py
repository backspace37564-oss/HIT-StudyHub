"""Verified, independent PDF inventory shared by the builder and desktop host."""

import hashlib
import json
from pathlib import Path, PurePosixPath
import re
import stat
from urllib.parse import urlsplit
import zipfile

from desktop_update import RELEASES, version_key

MANIFEST = "data/course-pack-manifest.json"
PACK_ID = "course-library-pack"
READER = "assets/course-library/em-161.pdf"
MODES = ("core", "full", "slim")
MAX_PACK = 128 * 1024 * 1024
PDF_PATH = re.compile(r"assets/course-library/(em|ps)-[0-9]{3}\.pdf")
SUBJECTS = {"em": "electric_machines", "ps": "power_system_analysis"}


def is_pdf(name):
    path = PurePosixPath(name)
    return path.parent == PurePosixPath("assets/course-library") and path.suffix.lower() == ".pdf"


def separate(name, mode):
    if mode not in MODES:
        raise ValueError("Unknown web build mode")
    return is_pdf(name) and mode != "full" and (mode == "slim" or name != READER)


def sha256(path):
    with Path(path).open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def validate_file_info(item):
    if (type(item.get("size")) is not int or not 0 < item["size"] <= MAX_PACK
            or not isinstance(item.get("sha256"), str) or not re.fullmatch(r"[0-9a-f]{64}", item["sha256"])):
        raise ValueError("资料大小或 SHA-256 无效")


def archive_name(mode, revision):
    suffix = "-all" if mode == "slim" else ""
    return f"{PACK_ID}{suffix}-r{revision}.zip"


def validate_manifest(manifest, version=None):
    """Return the only paths allowed in this revision. The Web inventory is authoritative."""
    if not isinstance(manifest, dict):
        raise ValueError("资料清单格式错误")
    version_key(manifest.get("version"))
    mode, revision = manifest.get("mode"), manifest.get("revision")
    if (manifest.get("id") != PACK_ID or manifest.get("schema") != 1 or manifest.get("minProtocol") != 1
            or mode not in MODES or type(revision) is not int or not 0 < revision < 1_000_000
            or type(manifest.get("onlineFirst")) is not bool
            or (version is not None and manifest["version"] != version)):
        raise ValueError("资料清单版本或协议不匹配")
    archive = manifest.get("archive")
    name = archive_name(mode, revision)
    if (not isinstance(archive, dict) or archive.get("name") != name
            or archive.get("url") != f"{RELEASES}/download/v{manifest['version']}/{name}"):
        raise ValueError("资料包下载信息无效")
    validate_file_info(archive)
    files = manifest.get("files")
    if not isinstance(files, list) or len(files) != (24 if mode == "slim" else 23):
        raise ValueError("资料数量不正确")
    index = {}
    for item in files:
        if not isinstance(item, dict) or not isinstance(item.get("path"), str):
            raise ValueError("资料清单条目无效")
        path = item["path"]
        match = PDF_PATH.fullmatch(path)
        if not match or path in index or item.get("subject") != SUBJECTS[match[1]]:
            raise ValueError("资料路径、科目或重复项无效")
        validate_file_info(item)
        if item.get("url") is not None:
            if not isinstance(item["url"], str):
                raise ValueError("在线地址格式无效")
            link = urlsplit(item["url"])
            if (link.scheme != "https" or not link.hostname or link.username is not None
                    or link.port not in (None, 443) or not link.path.endswith("/" + PurePosixPath(path).name)
                    or link.query or link.fragment or "\\" in item["url"]):
                raise ValueError("在线地址须为对应 PDF 的 HTTPS 地址")
        index[path] = item
    total = sum(i["size"] for i in files)
    if ((READER in index) != (mode == "slim") or total > MAX_PACK or total != manifest.get("expandedBytes")
            or type(manifest.get("expandedBytes")) is not int):
        raise ValueError("资料清单展开体积或讲义分类错误")
    return index


def read_manifest(directory, version=None):
    path = Path(directory) / MANIFEST
    if path.stat().st_size > 65536:
        raise ValueError("资料清单过大")
    manifest = json.loads(path.read_bytes())
    validate_manifest(manifest, version)
    return manifest


def checked_copy(source, destination, item):
    """Bound the stream before committing a file; also usable as a verify-only pass."""
    digest = hashlib.sha256()
    size = 0
    while chunk := source.read(65536):
        size += len(chunk)
        if size > item["size"] or (size == len(chunk) and not chunk.startswith(b"%PDF-")):
            raise ValueError("PDF 大小或文件头不正确")
        digest.update(chunk)
        if destination is not None:
            destination.write(chunk)
    if size != item["size"] or digest.hexdigest() != item["sha256"]:
        raise ValueError("PDF 完整性校验失败")


def verify_archive(archive, manifest, stage=None):
    """Never trust ZIP filenames for extraction. Only write into a fresh private stage."""
    index = validate_manifest(manifest)
    expected = manifest["archive"]
    if archive.stat().st_size != expected["size"] or sha256(archive) != expected["sha256"]:
        raise ValueError("课程资料包完整性校验失败")
    with zipfile.ZipFile(archive) as z:
        if len(z.namelist()) != len(index) or set(z.namelist()) != set(index):
            raise ValueError("资料包库存不一致")
        for path, item in index.items():
            info = z.getinfo(path)
            if (info.file_size != item["size"] or info.flag_bits & 1
                    or stat.S_ISLNK(info.external_attr >> 16) or info.is_dir()):
                raise ValueError("资料包内容无效")
            with z.open(info) as source:
                if stage is None:
                    checked_copy(source, None, item)
                else:
                    file = stage / path
                    file.parent.mkdir(parents=True, exist_ok=True)
                    with file.open("xb") as out:
                        checked_copy(source, out, item)
