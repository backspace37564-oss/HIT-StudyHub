"""Build the signed Android release with the installed SDK and JDK when Gradle is unavailable."""

import os
import shutil
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

from build_web import CONFIG, ROOT, VERSION, verify_apk, verify_inventory


def build(jdk, sdk, signing, output):
    files = verify_inventory()
    windows = os.name == "nt"
    tools = sdk / "build-tools" / "35.0.0"
    platform = sdk / "platforms" / "android-35" / "android.jar"
    source = ROOT / "android" / "app" / "src" / "main"
    props = dict(line.split("=", 1) for line in signing.read_text(encoding="utf-8").splitlines()
                 if line and not line.startswith("#") and "=" in line)
    store_file = Path(props["storeFile"])
    adjacent_store = signing.parent / store_file.name
    if not store_file.is_file() and adjacent_store.is_file():
        store_file = adjacent_store
    env = {**os.environ, "JAVA_HOME": str(jdk),
           "BABYLON_STORE_PASSWORD": props["storePassword"], "BABYLON_KEY_PASSWORD": props["keyPassword"]}
    native = ".exe" if windows else ""
    batch = ".bat" if windows else ""

    def run(*args, private=False):
        subprocess.run(list(map(str, args)), env=env if private else {**os.environ, "JAVA_HOME": str(jdk)}, check=True)

    with tempfile.TemporaryDirectory(prefix="babylon-android-") as name:
        work = Path(name)
        staged_source = work / "source"
        shutil.copytree(source, staged_source)
        res, base, packed, aligned = (work / filename for filename in ("res.zip", "base.apk", "packed.apk", "aligned.apk"))
        run(tools / ("aapt2" + native), "compile", "--dir", staged_source / "res", "-o", res)
        run(tools / ("aapt2" + native), "link", "-I", platform, "--manifest", staged_source / "AndroidManifest.xml",
            "--min-sdk-version", "26", "--target-sdk-version", "35", "--version-code", CONFIG["androidVersionCode"],
            "--version-name", VERSION, "-o", base, res)
        config = work / "BuildConfig.java"
        config.write_text(
            'package com.hit.babylon; public final class BuildConfig { '
            f'public static final String APP_VERSION = "{VERSION}"; public static final boolean DEBUG = false; }}',
            encoding="utf-8",
        )
        classes = work / "classes"
        dex = work / "dex"
        dex.mkdir()
        run(jdk / "bin" / ("javac" + native), "-encoding", "UTF-8", "--release", "17",
            "-cp", platform, "-d", classes, config, *sorted((staged_source / "java").rglob("*.java")))
        run(tools / ("d8" + batch), "--min-api", "26", "--lib", platform, "--output", dex,
            *sorted(classes.rglob("*.class")))
        shutil.copyfile(base, packed)
        with zipfile.ZipFile(packed, "a", zipfile.ZIP_DEFLATED) as package:
            package.write(dex / "classes.dex", "classes.dex")
            for name in files:
                package.write(ROOT / name, "assets/public/" + name)
            for path in sorted((source / "assets").rglob("*")):
                if path.is_file():
                    package.write(path, "assets/" + path.relative_to(source / "assets").as_posix())
        run(tools / ("zipalign" + native), "-f", "4", packed, aligned)
        signed = work / "signed.apk"
        signer = tools / ("apksigner" + batch)
        run(signer, "sign", "--ks", store_file, "--ks-key-alias", props["keyAlias"],
            "--ks-pass", "env:BABYLON_STORE_PASSWORD", "--key-pass", "env:BABYLON_KEY_PASSWORD",
            "--out", signed, aligned, private=True)
        run(signer, "verify", "--verbose", "--print-certs", signed)
        run(tools / ("zipalign" + native), "-c", "4", signed)
        verify_apk(signed)
        output.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(signed, output)


if __name__ == "__main__":
    if len(sys.argv) != 5:
        raise SystemExit("Usage: python tools/build_android.py JDK SDK SIGNING_PROPERTIES OUTPUT_APK")
    build(*(Path(arg).resolve() for arg in sys.argv[1:]))
