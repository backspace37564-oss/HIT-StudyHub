"""Download and switch complete, versioned Babylon web bundles."""

import hashlib
import json
import os
import re
import shutil
import tempfile
import zipfile
from pathlib import Path
from urllib.parse import unquote, urlsplit
from urllib.request import Request

RELEASES = "https://github.com/backspace37564-oss/HIT-StudyHub/releases"
INVENTORY = "data/web-release.json"
MAX_WEB_BYTES = 128 * 1024 * 1024


def version_key(version):
    if not isinstance(version, str) or not re.fullmatch(r"\d{1,6}\.\d{1,6}\.\d{1,6}", version):
        raise ValueError("发布版本无效")
    return tuple(map(int, version.split(".")))


def inventory(directory):
    return json.loads((Path(directory) / INVENTORY).read_text(encoding="utf-8"))


def open_release_asset(open_https, path, timeout):
    target = path if path.startswith("https://") else f"{RELEASES}/{path}"
    response = open_https(Request(target, headers={"User-Agent": "Babylon"}), timeout)
    url = urlsplit(response.geturl())
    if url.scheme != "https" or url.hostname not in {"github.com", "api.github.com", "release-assets.githubusercontent.com", "objects.githubusercontent.com"}:
        response.close()
        raise ValueError("发布资产来源无效")
    return response


def latest_release(open_https):
    with open_release_asset(open_https, "latest", 15) as response:
        tag = unquote(urlsplit(response.geturl()).path.rstrip("/").rsplit("/", 1)[-1])
    if not re.fullmatch(r"v\d{1,6}\.\d{1,6}\.\d{1,6}", tag):
        raise ValueError("最新发布标签无效")
    with open_release_asset(open_https, f"download/{tag}/babylon-release.json", 15) as response:
        payload = response.read(65537)
    if len(payload) > 65536:
        raise ValueError("发布清单超过大小限制")
    release = json.loads(payload)
    version = release["version"]
    version_key(version)
    if tag != f"v{version}":
        raise ValueError("最新版本标签与发布清单不一致，请稍后重试")
    asset = release["assets"]["windowsWeb"]
    if (asset["name"] != f"Babylon_v{version}_Web.zip"
            or type(asset["size"]) is not int or not 0 < asset["size"] <= MAX_WEB_BYTES
            or not re.fullmatch(r"[0-9a-f]{64}", asset["sha256"])):
        raise ValueError("Windows 更新包信息无效")
    return release


class WebBundles:
    def __init__(self, directory, bundled):
        self.root = Path(directory)
        self.bundled = Path(bundled)
        self.base_version = inventory(self.bundled)["version"]

    def active(self):
        try:
            name = (self.root / ".active-web").read_text(encoding="utf-8").strip()
            if not re.fullmatch(r"web-[a-z0-9_-]+", name):
                return self.bundled
            candidate = self.root / name
            if (candidate / "index.html").is_file() and version_key(inventory(candidate)["version"]) >= version_key(self.base_version):
                return candidate
        except (OSError, ValueError, KeyError):
            pass
        return self.bundled

    def version(self):
        return inventory(self.active())["version"]

    def update(self, open_https):
        release = latest_release(open_https)
        version = release["version"]
        if version_key(version) <= version_key(self.version()):
            return self.version(), 0
        asset = release["assets"]["windowsWeb"]
        with tempfile.TemporaryFile(dir=self.root) as download:
            digest = hashlib.sha256()
            received = 0
            with open_release_asset(open_https, f"download/v{version}/{asset['name']}", 30) as response:
                for chunk in iter(lambda: response.read(65536), b""):
                    received += len(chunk)
                    if received > asset["size"]:
                        raise ValueError("更新包超过清单大小")
                    digest.update(chunk)
                    download.write(chunk)
            if received != asset["size"] or digest.hexdigest() != asset["sha256"]:
                raise ValueError("更新包完整性校验失败")
            with zipfile.ZipFile(download) as archive:
                stage = Path(tempfile.mkdtemp(prefix="web-", dir=self.root))
                try:
                    copied = extract_web(archive, stage, version, inventory(self.bundled)["roots"])
                    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=self.root, delete=False) as output:
                        marker = Path(output.name)
                        output.write(stage.name)
                    try:
                        os.replace(marker, self.root / ".active-web")
                    finally:
                        marker.unlink(missing_ok=True)
                except Exception:
                    shutil.rmtree(stage)
                    raise
        return version, copied


def extract_web(archive, directory, version, roots):
    entries = archive.infolist()
    names = [entry.filename for entry in entries]
    if len(names) != len({name.casefold() for name in names}) or sum(e.file_size for e in entries) > MAX_WEB_BYTES:
        raise ValueError("Web 更新包包含重复文件或超过大小限制")
    for name in names:
        parts = name.split("/")
        if parts[0] not in roots or any(
            not re.fullmatch(r"[a-zA-Z0-9_.-]+", part) or part.startswith(".") or part.endswith(".")
            for part in parts
        ):
            raise ValueError("Web 更新包路径无效")
    if archive.getinfo(INVENTORY).file_size > 65536:
        raise ValueError("Web 资源清单过大")
    manifest = json.loads(archive.read(INVENTORY))
    if (manifest["version"] != version or set(manifest["files"]) != set(names)
            or not {"index.html", "app.js", "bootstrap.html", "styles.css", "data/subjects.js"} <= set(names)):
        raise ValueError("Web 更新包与资源清单不一致")
    for entry in entries:
        target = Path(directory, *entry.filename.split("/"))
        target.parent.mkdir(parents=True, exist_ok=True)
        with archive.open(entry) as source, target.open("xb") as out:
            shutil.copyfileobj(source, out)
    return len(entries)
