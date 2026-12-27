package com.hit.babylon;

import android.content.Context;
import android.content.res.AssetManager;
import android.webkit.JavascriptInterface;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** The APK defines all names, network endpoints and hashes. JS can request only this pack ID. */
final class CoursePackStore {
    private static final String ID = "course-library-pack";
    // One installation per process, including while an Activity is being recreated.
    private static final Object INSTALL_LOCK = new Object();
    private static volatile String state = "idle";
    private final AssetManager assets;
    private final File root;
    private final Set<String> external = new HashSet<>();
    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private CoursePackArchive archive;
    private boolean full;
    private String url;

    CoursePackStore(Context context) {
        assets = context.getAssets();
        root = new File(context.getFilesDir(), "course-packs");
        try (InputStream in = assets.open("public/data/course-pack-manifest.json")) {
            ByteArrayOutputStream data = new ByteArrayOutputStream();
            byte[] buffer = new byte[4096];
            int n;
            while ((n = in.read(buffer)) != -1) {
                if (data.size() + n > 65536) throw new IOException("Manifest too large");
                data.write(buffer, 0, n);
            }
            JSONObject index = new JSONObject(new String(data.toByteArray(), StandardCharsets.UTF_8));
            String mode = index.getString("mode");
            int revision = index.getInt("revision");
            if (!ID.equals(index.getString("id")) || index.getInt("schema") != 1
                    || index.getInt("minProtocol") != 1 || !mode.matches("core|slim|full")
                    || revision < 1 || !BuildConfig.APP_VERSION.equals(index.getString("version"))) {
                throw new IOException("Invalid pack protocol");
            }
            full = mode.equals("full");
            JSONObject zip = index.getJSONObject("archive");
            String name = ID + (mode.equals("slim") ? "-all" : "") + "-r" + revision + ".zip";
            url = "https://github.com/backspace37564-oss/HIT-StudyHub/releases/download/v"
                    + BuildConfig.APP_VERSION + "/" + name;
            if (!name.equals(zip.getString("name")) || !url.equals(zip.getString("url"))) {
                throw new IOException("Invalid archive URL");
            }
            external.add(url);
            ArrayList<CoursePackArchive.Item> list = new ArrayList<>();
            JSONArray rows = index.getJSONArray("files");
            for (int i = 0; i < rows.length(); i++) {
                JSONObject item = rows.getJSONObject(i);
                list.add(new CoursePackArchive.Item(item.getString("path"), item.getLong("size"),
                        item.getString("sha256")));
                String online = item.optString("url", "");
                if (online.startsWith("https://")) external.add(online);
            }
            archive = new CoursePackArchive(root, mode, zip.getLong("size"), zip.getString("sha256"),
                    index.getLong("expandedBytes"), list);
        } catch (Exception invalid) {
            external.clear();
            archive = null;
        }
    }

    boolean allows(String target) { return external.contains(target); }

    InputStream open(String asset) throws IOException {
        String path = asset.startsWith("public/") ? asset.substring(7) : asset;
        if (!full && archive != null && archive.registered(path)) return archive.open(path);
        return assets.open(asset);
    }

    @JavascriptInterface public String status() { return archive == null ? "invalid" : state; }

    @JavascriptInterface public boolean install(String id) {
        synchronized (INSTALL_LOCK) {
            if (!ID.equals(id) || archive == null || executor.isShutdown() || "loading".equals(state)) return false;
            state = "loading";
            try {
                executor.execute(this::installFiles);
                return true;
            } catch (RuntimeException rejected) {
                state = "error";
                return false;
            }
        }
    }

    private void installFiles() {
        File part = null;
        boolean ready = false;
        try {
            archive.ensureRoom(full);
            if (full) {
                // Explicit opt-in migration while the old full APK's assets are still accessible.
                archive.importFiles(path -> assets.open("public/" + path));
            } else {
                part = File.createTempFile("course-", ".part", root);
                try (FileOutputStream output = new FileOutputStream(part)) {
                    BabylonUpdater.transfer(url, output, archive.size, null);
                }
                archive.install(part);
            }
            ready = true;
        } catch (Exception failure) {
            // Preserve the active pack. Only this task owns its temporary file.
        } finally {
            try {
                if (part != null) Files.deleteIfExists(part.toPath());
            } catch (IOException | SecurityException failure) {
                ready = false;
            }
            state = ready ? "ready" : "error";
        }
    }

    void close() {
        // The worker holds assets, not an Activity. Drain even queued work so its
        // finally block always releases the process lock and publishes the result.
        synchronized (INSTALL_LOCK) { executor.shutdown(); }
    }
}
