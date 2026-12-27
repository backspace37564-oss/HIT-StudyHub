"""Compile and run the Android archive and Store against real PDFs, offline."""
import json
from pathlib import Path
import subprocess
import tempfile
import unittest

from tools.build_course_pack import READER, build_archive, sha256
from tools.build_web import CONFIG, ROOT
from tools.test_android_links import javac_path

JAVA = ROOT / "android/app/src/main/java/com/hit/babylon/CoursePackArchive.java"
HARNESS = r"""
package com.hit.babylon;

import java.io.*;
import java.nio.file.*;
import java.util.*;

public final class PackHarness {
    static void check(boolean ok) {
        if (!ok) throw new AssertionError();
    }
    interface Attempt { void run() throws Exception; }
    static void reject(Attempt fn) throws Exception {
        try { fn.run(); throw new AssertionError("Expected rejection"); }
        catch (IOException expected) {}
    }
    public static void main(String[] args) throws Exception {
        File archive = new File(args[0]), root = new File(args[1]);
        Path checkout = Paths.get(args[2]);
        List<CoursePackArchive.Item> entries = new ArrayList<>();
        for (String line : Files.readAllLines(Paths.get(args[3]))) {
            String[] fields = line.split("\t");
            entries.add(new CoursePackArchive.Item(fields[0], Long.parseLong(fields[1]), fields[2]));
        }
        long expanded = Long.parseLong(args[5]);
        CoursePackArchive pack = new CoursePackArchive(root, "core", archive.length(), args[4], expanded, entries);
        String first = entries.get(0).path;
        reject(() -> pack.open(first));
        reject(() -> new CoursePackArchive.Item("../wrong.pdf", 3, entries.get(0).sha256));
        reject(() -> CoursePackArchive.owned(root, "../outside.pdf"));
        reject(() -> CoursePackArchive.owned(root, "pack-A/../pack-B/" + first));
        check(CoursePackArchive.owned(root, "pack-A/" + first).equals(new File(root, "pack-A/" + first)));
        new CoursePackArchive(root, "full", archive.length(), args[4], expanded, entries);
        reject(() -> new CoursePackArchive(root, "other", archive.length(), args[4], expanded, entries));
        reject(() -> new CoursePackArchive(root, "slim", archive.length(), args[4], expanded, entries));
        String reader = "assets/course-library/em-161.pdf";
        List<CoursePackArchive.Item> slim = new ArrayList<>(entries);
        slim.add(new CoursePackArchive.Item(reader, Files.size(checkout.resolve(reader)), args[6]));
        long all = expanded + Files.size(checkout.resolve(reader));
        new CoursePackArchive(root, "slim", archive.length(), args[4], all, slim);
        reject(() -> new CoursePackArchive(root, "core", archive.length(), args[4], all, slim));
        reject(() -> new CoursePackArchive(root, "core", archive.length(), args[4],
                all - entries.get(0).size, slim.subList(1, 24)));
        slim.set(23, new CoursePackArchive.Item("assets/course-library/em-999.pdf",
                Files.size(checkout.resolve(reader)), args[6]));
        reject(() -> new CoursePackArchive(root, "slim", archive.length(), args[4], all, slim));
        slim.set(23, entries.get(0));
        reject(() -> new CoursePackArchive(root, "slim", archive.length(), args[4],
                expanded + entries.get(0).size, slim));
        pack.ensureRoom(false);
        pack.install(archive);
        for (CoursePackArchive.Item item : entries) {
            check(pack.registered(item.path));
            try (InputStream pdf = pack.open(item.path)) {
                check(Arrays.equals(pdf.readAllBytes(), Files.readAllBytes(checkout.resolve(item.path))));
            }
        }
        check(!pack.registered("public/" + first));
        reject(() -> pack.open("../outside"));
        File marker = new File(root, "active-" + args[4]);
        byte[] active = Files.readAllBytes(marker.toPath());
        Files.writeString(marker.toPath(), "pack-x/../" + new String(active));
        reject(() -> pack.open(first));
        Files.write(marker.toPath(), active);
        int count = root.list().length;
        reject(() -> pack.importFiles(path -> new ByteArrayInputStream(new byte[]{1,2,3})));
        check(root.list().length == count && Arrays.equals(active, Files.readAllBytes(marker.toPath())));
        CoursePackArchive wrong = new CoursePackArchive(root, "core", archive.length(),
                String.join("", Collections.nCopies(64, "0")), expanded, entries);
        reject(() -> wrong.install(archive));
        check(Arrays.equals(active, Files.readAllBytes(marker.toPath())));
        pack.importFiles(path -> Files.newInputStream(checkout.resolve(path)));
        CoursePackArchive afterRestart = new CoursePackArchive(root, "core", archive.length(), args[4], expanded, entries);
        try (InputStream pdf = afterRestart.open(first)) { check(pdf.read() == '%'); }
        Path installed = root.toPath().resolve(Files.readString(marker.toPath())).resolve(first);
        Files.write(installed, new byte[]{1,2,3});
        reject(() -> afterRestart.open(first));
        System.out.println("Verified " + entries.size() + " real files, modes, paths, migration, restart and rollback");
    }
}
"""

STORE_HARNESS = r"""
package com.hit.babylon;

import android.content.Context;
import java.io.*;
import java.nio.file.*;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

// Replace only the HTTP transport. Deliver the builder's real ZIP or truncate
// it mid-transfer, with a barrier to make the Activity overlap deterministic.
final class BabylonUpdater {
    static Path archive;
    static CountDownLatch entered = new CountDownLatch(1), release = new CountDownLatch(1);
    static AtomicInteger transfers = new AtomicInteger();
    static void transfer(String url, OutputStream out, long size, MessageDigest digest) throws IOException {
        if (!url.endsWith("/" + archive.getFileName()) || Files.size(archive) != size) throw new IOException();
        int attempt = transfers.incrementAndGet();
        try (InputStream input = Files.newInputStream(archive)) {
            out.write(input.readNBytes(1024));
            entered.countDown();
            try {
                if (!release.await(15, TimeUnit.SECONDS)) throw new IOException("Transfer barrier timed out");
            } catch (InterruptedException e) { throw new IOException(e); }
            if (attempt != 2) input.transferTo(out);
        }
    }
}

public final class StoreHarness {
    static final String ID = "course-library-pack";
    static void check(boolean ok) {
        if (!ok) throw new AssertionError();
    }
    static int parts(File root) {
        return root.list((dir, name) -> name.endsWith(".part")).length;
    }
    static void completed(CoursePackStore store, File root, String expected) throws Exception {
        long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(45);
        while (store.status().equals("loading") && System.nanoTime() < deadline) Thread.sleep(1);
        check(store.status().equals(expected));
        check(parts(root) == 1); // Only the unrelated sentinel remains.
    }
    public static void main(String[] args) throws Exception {
        BabylonUpdater.archive = Paths.get(args[0]);
        File folder = new File(args[1]), root = new File(folder, "course-packs");
        Files.createDirectories(root.toPath());
        Path sentinel = root.toPath().resolve("course-unrelated.part");
        Files.writeString(sentinel, "keep");
        Context valid = new Context(folder, Files.readAllBytes(Paths.get(args[2])));
        CoursePackStore a = new CoursePackStore(valid), b = new CoursePackStore(valid);
        CoursePackStore c = null;
        ExecutorService callers = Executors.newFixedThreadPool(2);
        try {
            check(a.status().equals("idle") && !b.install("another-id"));
            CyclicBarrier start = new CyclicBarrier(2);
            Future<Boolean> first = callers.submit(() -> { start.await(); return a.install(ID); });
            Future<Boolean> second = callers.submit(() -> { start.await(); return b.install(ID); });
            boolean aWon = first.get(5, TimeUnit.SECONDS);
            check(aWon != second.get(5, TimeUnit.SECONDS));
            check(BabylonUpdater.entered.await(5, TimeUnit.SECONDS));
            CoursePackStore winner = aWon ? a : b, loser = aWon ? b : a;
            winner.close();
            c = new CoursePackStore(valid);
            check("loading".equals(c.status()) && "loading".equals(loser.status()));
            check(!c.install(ID) && !loser.install(ID) && parts(root) == 2);
            CoursePackStore invalid = new CoursePackStore(new Context(folder, new byte[0]));
            check("invalid".equals(invalid.status()) && !invalid.install(ID));
            invalid.close();
            check("loading".equals(c.status()) && BabylonUpdater.transfers.get() == 1);
            BabylonUpdater.release.countDown();
            completed(c, root, "ready");
            check(!winner.install(ID));
            check(loser.install(ID)); // The second transfer is truncated.
            completed(c, root, "error");
            check(Files.readString(sentinel).equals("keep"));
            try (InputStream input = c.open("public/" + args[3])) {
                check(Arrays.equals(input.readAllBytes(), Files.readAllBytes(Paths.get(args[4]))));
            }
            check(c.install(ID));
            completed(loser, root, "ready");
            check(BabylonUpdater.transfers.get() == 3 && Files.readString(sentinel).equals("keep"));
            System.out.println("Verified Store mutex, recreation, invalid manifest, cleanup, rollback and retry");
        } finally {
            BabylonUpdater.release.countDown();
            callers.shutdownNow();
            a.close();
            b.close();
            if (c != null) c.close();
        }
    }
}
"""


def java_json(value):
    """Supply the JDK with the Android JSON accessors for this exact sidecar."""
    if isinstance(value, dict):
        fields = ",".join(f"Map.entry({json.dumps(k)},{java_json(v)})" for k, v in value.items())
        return f"new JSONObject(Map.ofEntries({fields}))"
    if isinstance(value, list):
        return "new JSONArray(List.of(" + ",".join(map(java_json, value)) + "))"
    return json.dumps(value)


def android_adapters(manifest, sidecar):
    # No Android SDK or third-party JAR dependency. Python parses the real
    # sidecar; malformed input still takes Store's invalid-manifest path.
    return {
        "JavascriptInterface.java": "package android.webkit; public @interface JavascriptInterface {}",
        "BuildConfig.java": "package com.hit.babylon; final class BuildConfig { static final String APP_VERSION = "
                            + json.dumps(manifest["version"]) + "; }",
        "Context.java": """package android.content;
            import android.content.res.AssetManager;
            public record Context(java.io.File getFilesDir, byte[] manifest) {
                public AssetManager getAssets() { return new AssetManager(manifest); }
            }""",
        "AssetManager.java": """package android.content.res;
            import java.io.*;
            public record AssetManager(byte[] manifest) {
                public InputStream open(String path) throws IOException {
                    if (!path.equals("public/data/course-pack-manifest.json")) throw new IOException(path);
                    return new ByteArrayInputStream(manifest);
                }
            }""",
        "JSONObject.java": """package org.json;
            import java.util.*;
            public record JSONObject(Map<String,Object> data) {
                public JSONObject(String text) {
                    this(FIXTURE.data());
                    if (!EXPECTED.equals(text)) throw new IllegalArgumentException();
                }
                public String getString(String key) { return (String)data.get(key); }
                public String optString(String key, String fallback) { return (String)data.getOrDefault(key,fallback); }
                public int getInt(String key) { return (int)data.get(key); }
                public long getLong(String key) { return ((Number)data.get(key)).longValue(); }
                public JSONObject getJSONObject(String key) { return (JSONObject)data.get(key); }
                public JSONArray getJSONArray(String key) { return (JSONArray)data.get(key); }
                static final String EXPECTED = """ + json.dumps(sidecar.decode()) + ";\n" +
                "static final JSONObject FIXTURE = " + java_json(manifest) + "; }",
        "JSONArray.java": """package org.json;
            public record JSONArray(java.util.List<JSONObject> data) {
                public int length() { return data.size(); }
                public JSONObject getJSONObject(int i) { return data.get(i); }
            }""",
    }


class AndroidCoursePackTest(unittest.TestCase):
    def test_webview_removes_all_registered_interfaces_before_destroy(self):
        activity = JAVA.with_name("MainActivity.java").read_text(encoding="utf-8")
        teardown = activity.split("protected void onDestroy()", 1)[1].split("webView.destroy()", 1)[0]
        for name in ['BRIDGE_NAME', '"BabylonUpdater"', '"BabylonCourseStore"']:
            self.assertIn(f"webView.removeJavascriptInterface({name});", teardown)

    def test_actual_android_store_across_activity_recreation(self):
        javac = javac_path()
        self.assertIsNotNone(javac, "JDK 17 required for Android Store acceptance")
        java = Path(javac).with_name("java.exe" if javac.lower().endswith(".exe") else "java")
        with tempfile.TemporaryDirectory(prefix="android-store-") as tmp:
            folder = Path(tmp)
            manifest = build_archive(folder, CONFIG)
            sidecar = folder / "course-pack-manifest.json"
            sources = android_adapters(manifest, sidecar.read_bytes())
            sources["StoreHarness.java"] = STORE_HARNESS
            for name, content in sources.items():
                (folder / name).write_text(content, encoding="utf-8")
            subprocess.run([javac, "--release", "17", "-encoding", "UTF-8", "-d", folder,
                            JAVA, JAVA.with_name("CoursePackStore.java"), *(folder / name for name in sources)],
                           check=True)
            first = manifest["files"][0]["path"]
            result = subprocess.run([java, "-cp", folder, "com.hit.babylon.StoreHarness",
                                     folder / manifest["archive"]["name"], folder, sidecar, first, ROOT / first],
                                    text=True, capture_output=True, timeout=120)
            self.assertEqual(result.returncode, 0, result.stderr[-900:])
            self.assertIn("Verified Store mutex", result.stdout)
            print(result.stdout.strip())

    def test_actual_android_archive_and_migration(self):
        javac = javac_path()
        self.assertIsNotNone(javac, "JDK 17 required for Android archive acceptance")
        java = Path(javac).with_name("java.exe" if javac.lower().endswith(".exe") else "java")
        with tempfile.TemporaryDirectory(prefix="android-pack-") as tmp:
            folder = Path(tmp)
            source = folder / "PackHarness.java"
            source.write_text(HARNESS, encoding="utf-8")
            subprocess.run([javac, "--release", "17", "-encoding", "UTF-8", "-d", folder, JAVA, source], check=True)
            manifest = build_archive(folder, CONFIG)
            table = folder / "entries.tsv"
            table.write_text("".join(f"{r['path']}\t{r['size']}\t{r['sha256']}\n" for r in manifest["files"]),
                             encoding="utf-8")
            archive = manifest["archive"]
            result = subprocess.run([java, "-cp", folder, "com.hit.babylon.PackHarness",
                                     folder / archive["name"], folder / "store", ROOT, table,
                                     archive["sha256"], str(manifest["expandedBytes"]), sha256(ROOT / READER)],
                                    text=True, capture_output=True, timeout=120)
            self.assertEqual(result.returncode, 0, result.stderr[-900:])
            self.assertIn("Verified 23 real files", result.stdout)
            print(result.stdout.strip())
