import os
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LINK_SOURCE = ROOT / "android/app/src/main/java/com/hit/babylon/BilibiliVideoLink.java"


def javac_path():
    found = shutil.which("javac")
    if found:
        return found
    java_home = os.environ.get("JAVA_HOME")
    if java_home:
        candidate = Path(java_home) / "bin" / ("javac.exe" if os.name == "nt" else "javac")
        if candidate.is_file():
            return str(candidate)
    return None


class BilibiliVideoLinkTest(unittest.TestCase):
    @unittest.skipUnless(javac_path(), "javac is not available")
    def test_native_route_preserves_episode_and_start(self):
        harness = """\
package com.hit.babylon;

public final class BilibiliVideoLinkHarness {
    private static void check(String input, String expected) {
        String actual = BilibiliVideoLink.toNativeUri(input);
        if (expected == null ? actual != null : !expected.equals(actual)) {
            throw new AssertionError(input + " -> " + actual + ", expected " + expected);
        }
    }

    public static void main(String[] args) {
        check("https://www.bilibili.com/video/BV1Pb421p7Ro/?p=5&t=2183",
                "bilibili://video/BV1Pb421p7Ro?page=4&start_progress=2183000");
        check("https://www.bilibili.com/video/BV1ge41147iW/?p=1&t=0",
                "bilibili://video/BV1ge41147iW?page=0&start_progress=0");
        check("https://www.bilibili.com/video/BV1Pb421p7Ro/?p=12&t=1350",
                "bilibili://video/BV1Pb421p7Ro?page=11&start_progress=1350000");
        check("https://www.bilibili.com/video/BV1of4y1c7J1",
                "bilibili://video/BV1of4y1c7J1?page=0&start_progress=0");
        check("http://www.bilibili.com/video/BV1Pb421p7Ro/?p=1&t=1", null);
        check("https://www.bilibili.com/video/BV1Pb421p7Ro/?p=0&t=0", null);
        check("https://www.bilibili.com/video/BV1Pb421p7Ro/?p=1&t=-1", null);
    }
}
"""
        with tempfile.TemporaryDirectory(prefix="babylon-link-test-") as name:
            folder = Path(name)
            source = folder / "BilibiliVideoLinkHarness.java"
            source.write_text(harness, encoding="utf-8")
            classes = folder / "classes"
            classes.mkdir()
            subprocess.run(
                [javac_path(), "-encoding", "UTF-8", "-d", str(classes), str(LINK_SOURCE), str(source)],
                check=True,
            )
            java = str(Path(javac_path()).with_name("java.exe" if os.name == "nt" else "java"))
            subprocess.run(
                [java, "-cp", str(classes), "com.hit.babylon.BilibiliVideoLinkHarness"],
                check=True,
            )


if __name__ == "__main__":
    unittest.main()
