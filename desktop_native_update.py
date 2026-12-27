"""Stage a Windows Setup package. No part of this module starts a process."""

from dataclasses import dataclass
import hashlib
import os
from pathlib import Path
import re
import secrets
import tempfile
import threading
import time
from uuid import UUID

from desktop_update import release_manifest, stream_asset, version_key

MAX_SETUP_BYTES = 512 * 1024 * 1024
CONSENT_LIFETIME = 15 * 60


def verify_authenticode(path):
    """Windows Software Publisher Trust Provider, no UI or network. Fail closed elsewhere."""
    if os.name != "nt":
        return False
    import ctypes as ct
    from ctypes.wintypes import DWORD, HANDLE, HWND, LPCWSTR, LPVOID

    class FileInfo(ct.Structure):
        _fields_ = [("size", DWORD), ("path", LPCWSTR), ("file", HANDLE), ("subject", LPVOID)]

    class TrustData(ct.Structure):
        _fields_ = [
            ("size", DWORD), ("callback", LPVOID), ("client", LPVOID), ("ui", DWORD),
            ("revocation", DWORD), ("choice", DWORD), ("file", ct.POINTER(FileInfo)),
            ("action", DWORD), ("state", HANDLE), ("url", LPCWSTR), ("flags", DWORD),
            ("context", DWORD), ("signature", LPVOID),
        ]

    verify = ct.WinDLL("wintrust.dll").WinVerifyTrust
    verify.argtypes = [HWND, LPVOID, ct.POINTER(TrustData)]
    verify.restype = ct.c_long
    policy = ct.create_string_buffer(UUID("00aac56b-cd44-11d0-8cc2-00c04fc295ee").bytes_le)
    info = FileInfo(ct.sizeof(FileInfo), str(Path(path).resolve()), None, None)
    data = TrustData()
    data.size = ct.sizeof(data)
    data.ui = 2  # WTD_UI_NONE
    data.choice = 1  # WTD_CHOICE_FILE
    data.file = ct.pointer(info)
    data.action = 1  # WTD_STATEACTION_VERIFY
    data.flags = 0x1000 | 0x2000  # cache-only retrieval, disable MD2/MD4
    try:
        return verify(HWND(-1), policy, ct.byref(data)) == 0
    finally:
        data.action = 2  # WTD_STATEACTION_CLOSE
        verify(HWND(-1), policy, ct.byref(data))


@dataclass(frozen=True)
class Setup:
    version: str
    name: str
    size: int
    sha256: str


def latest_setup(open_https, native_version):
    """The host and active Web bundle may be on different versions."""
    release = release_manifest(open_https)
    version = release["version"]
    if version_key(version) <= version_key(native_version):
        return None
    asset = release.get("assets", {}).get("windowsSetup")
    if (not isinstance(asset, dict) or asset.get("name") != f"Babylon_v{version}_Windows_Setup.exe"
            or type(asset.get("size")) is not int or not 0 < asset["size"] <= MAX_SETUP_BYTES
            or not isinstance(asset.get("sha256"), str) or not re.fullmatch("[0-9a-f]{64}", asset["sha256"])):
        raise ValueError("Windows 安装包清单无效")
    return Setup(version, asset["name"], asset["size"], asset["sha256"])


class NativeUpdates:
    """One verified, short-lived offer per host. Only confirm() discloses a path."""

    def __init__(self, native_version, temp_root=None, signature_check=verify_authenticode):
        version_key(native_version)
        self.version = native_version
        self.temp_root = temp_root
        self.signature_check = signature_check
        self.lock = threading.Lock()
        self.pending = None
        self.ready = None

    def check(self, open_https):
        setup = latest_setup(open_https, self.version)
        return {"currentVersion": self.version, "available": bool(setup),
                "version": setup.version if setup else self.version, "size": setup.size if setup else 0}

    def _verify(self, path, setup):
        if path.is_symlink() or not path.is_file() or path.stat().st_size != setup.size:
            raise ValueError("安装包大小不匹配")
        with path.open("rb") as source:
            if hashlib.file_digest(source, "sha256").hexdigest() != setup.sha256:
                raise ValueError("安装包 SHA-256 校验失败")
        if self.signature_check(path) is not True:
            raise ValueError("安装包未通过 Windows Authenticode 签名校验")

    def download(self, open_https, version):
        """Re-check the advertised version. The caller cannot supply a URL, hash or filename."""
        with self.lock:
            setup = latest_setup(open_https, self.version)
            if not setup or setup.version != version:
                raise ValueError("发布已变更，请重新检查 Windows 更新")
            stage = tempfile.TemporaryDirectory(prefix="babylon-setup-", dir=self.temp_root)
            try:
                part = Path(stage.name) / "download.part"
                stream_asset(open_https, f"download/v{version}/{setup.name}", part, setup.size, setup.sha256)
                path = part.with_name(setup.name)
                os.replace(part, path)
                self._verify(path, setup)
                token = secrets.token_hex(24)
                if self.pending:
                    self.pending[0].cleanup()
                self.pending = (stage, setup, token, time.monotonic() + CONSENT_LIFETIME)
                return {"version": version, "size": setup.size, "token": token, "verified": True}
            except BaseException:
                stage.cleanup()
                raise

    def confirm(self, token, *, confirmed=False):
        """A single-use, explicit approval; never execute or shell-open the returned file."""
        with self.lock:
            if not self.pending or not isinstance(token, str) or not token.isascii():
                raise ValueError("没有可确认的安装包")
            stage, setup, expected, expires = self.pending
            if not secrets.compare_digest(token, expected):
                raise ValueError("确认请求已过期")
            self.pending = None
            if confirmed is not True or time.monotonic() > expires:
                stage.cleanup()
                return None
            try:
                path = Path(stage.name) / setup.name
                self._verify(path, setup)
                if self.ready:
                    self.ready.cleanup()
                self.ready = stage
                return path
            except BaseException:
                stage.cleanup()
                raise

    def close(self):
        with self.lock:
            if self.pending:
                self.pending[0].cleanup()
                self.pending = None
            if self.ready:
                self.ready.cleanup()
                self.ready = None
