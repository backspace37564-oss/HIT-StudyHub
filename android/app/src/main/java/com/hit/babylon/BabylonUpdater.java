package com.hit.babylon;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.net.Uri;
import android.os.Build;
import android.os.SystemClock;
import android.provider.Settings;
import android.webkit.JavascriptInterface;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import javax.net.ssl.HttpsURLConnection;

final class BabylonUpdater {
    private static final String RELEASES = "https://github.com/backspace37564-oss/HIT-StudyHub/releases/";
    private static final long MAX_APK_BYTES = 128L * 1024 * 1024;
    private static final int REQUEST_SOURCES = 2101;
    private static final int REQUEST_INSTALL = 2102;

    private final Activity activity;
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private final String resultAction;
    private volatile boolean closed;
    private volatile String status = "idle";
    private volatile String message = "";
    private volatile Release release;
    private File pendingApk;
    private volatile int sessionId = -1;

    BabylonUpdater(Activity activity) {
        this.activity = activity;
        resultAction = activity.getPackageName() + ".UPDATE." + UUID.randomUUID();
        IntentFilter filter = new IntentFilter(resultAction);
        if (Build.VERSION.SDK_INT >= 33) {
            activity.registerReceiver(resultReceiver, filter, Context.RECEIVER_NOT_EXPORTED);
        } else {
            activity.registerReceiver(resultReceiver, filter);
        }
    }

    @JavascriptInterface public String snapshot() {
        try {
            JSONObject result = new JSONObject().put("status", status).put("message", message);
            Release available = release;
            if (available != null) result.put("latestVersion", available.version);
            return result.toString();
        } catch (JSONException error) {
            throw new IllegalStateException(error);
        }
    }

    @JavascriptInterface public synchronized void checkUpdate() {
        if (closed || busy()) return;
        release = null;
        setStatus("checking", "");
        worker.execute(() -> {
            try {
                Release latest = readRelease();
                PackageInfo installed = activity.getPackageManager().getPackageInfo(activity.getPackageName(), 0);
                boolean newer = latest.code > versionCode(installed);
                if (newer) release = latest;
                setStatus(newer ? "available" : "current", "");
            } catch (Exception error) {
                setStatus("error", "暂时无法检查更新，请确认 GitHub 可访问后重试。");
            }
        });
    }

    @JavascriptInterface public synchronized void applyUpdate() {
        Release selected = release;
        if (closed || busy() || selected == null) return;
        setStatus("downloading", "正在下载并校验 Android 安装包…");
        worker.execute(() -> downloadAndVerify(selected));
    }

    private boolean busy() {
        return "checking".equals(status) || "downloading".equals(status)
                || "permission".equals(status) || "installing".equals(status);
    }

    private void setStatus(String next, String detail) {
        message = detail;
        status = next;
    }

    private Release readRelease() throws Exception {
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        transfer(RELEASES + "latest/download/babylon-release.json", bytes, 65536, null);
        JSONObject metadata = new JSONObject(new String(bytes.toByteArray(), StandardCharsets.UTF_8));
        String version = metadata.getString("version");
        int code = metadata.getInt("androidVersionCode");
        JSONObject apk = metadata.getJSONObject("assets").getJSONObject("android");
        String name = apk.getString("name");
        String hash = apk.getString("sha256");
        long size = apk.getLong("size");
        if (!version.matches("[0-9]{1,6}\\.[0-9]{1,6}\\.[0-9]{1,6}") || code <= 0
                || !name.equals("Babylon_v" + version + "_Android.apk")
                || !hash.matches("[0-9a-f]{64}") || size <= 0 || size > MAX_APK_BYTES) {
            throw new IOException("Invalid Android release metadata");
        }
        return new Release(version, code, name, hash, size);
    }

    private void downloadAndVerify(Release selected) {
        File file = null;
        try {
            file = File.createTempFile("babylon-update-", ".apk", activity.getCacheDir());
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            try (OutputStream out = new FileOutputStream(file)) {
                transfer(RELEASES + "download/v" + selected.version + "/" + selected.name, out, selected.size, digest);
            }
            StringBuilder hex = new StringBuilder();
            for (byte value : digest.digest()) hex.append(String.format(Locale.ROOT, "%02x", value & 0xff));
            if (file.length() != selected.size || !selected.hash.equals(hex.toString())) {
                throw new IOException("APK checksum mismatch");
            }
            verifyPackage(file, selected);
            File validated = file;
            activity.runOnUiThread(() -> {
                if (closed) {
                    validated.delete();
                    return;
                }
                pendingApk = validated;
                requestInstall();
            });
        } catch (Exception error) {
            if (file != null) file.delete();
            setStatus("error", "下载或校验失败，请重试。");
        }
    }

    private void verifyPackage(File file, Release selected) throws Exception {
        PackageManager packages = activity.getPackageManager();
        int flags = Build.VERSION.SDK_INT >= 28 ? PackageManager.GET_SIGNING_CERTIFICATES : PackageManager.GET_SIGNATURES;
        PackageInfo installed = packages.getPackageInfo(activity.getPackageName(), flags);
        PackageInfo candidate = packages.getPackageArchiveInfo(file.getAbsolutePath(), flags);
        if (candidate == null || !installed.packageName.equals(candidate.packageName)
                || versionCode(candidate) != selected.code || versionCode(candidate) <= versionCode(installed)
                || !selected.version.equals(candidate.versionName)
                || !signers(installed).equals(signers(candidate))) {
            throw new IOException("APK identity mismatch");
        }
    }

    private static long versionCode(PackageInfo info) {
        return Build.VERSION.SDK_INT >= 28 ? info.getLongVersionCode() : info.versionCode;
    }

    private static Set<Signature> signers(PackageInfo info) throws IOException {
        Signature[] signatures = Build.VERSION.SDK_INT >= 28 && info.signingInfo != null
                ? info.signingInfo.getApkContentsSigners() : info.signatures;
        if (signatures == null || signatures.length == 0) throw new IOException("Missing signatures");
        return new HashSet<>(Arrays.asList(signatures));
    }

    private void requestInstall() {
        try {
            if (!activity.getPackageManager().canRequestPackageInstalls()) {
                setStatus("permission", "请允许巴比伦安装应用，返回后继续。");
                Intent settings = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + activity.getPackageName()));
                activity.startActivityForResult(settings, REQUEST_SOURCES);
                return;
            }
            File file = pendingApk;
            pendingApk = null;
            setStatus("installing", "请在系统界面确认安装新版。");
            worker.execute(() -> commit(file));
        } catch (RuntimeException error) {
            clearPending();
            setStatus("error", "无法打开系统安装设置，请重试。");
        }
    }

    boolean onActivityResult(int requestCode) {
        if (requestCode == REQUEST_SOURCES) {
            if (pendingApk != null && activity.getPackageManager().canRequestPackageInstalls()) requestInstall();
            else {
                clearPending();
                setStatus("error", "未获得安装权限，可重试。");
            }
            return true;
        }
        if (requestCode == REQUEST_INSTALL) {
            if ("installing".equals(status)) setStatus("available", "安装已关闭，可重试。");
            return true;
        }
        return false;
    }

    private void commit(File file) {
        PackageInstaller installer = activity.getPackageManager().getPackageInstaller();
        int id = -1;
        try {
            PackageInstaller.SessionParams params = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
            params.setAppPackageName(activity.getPackageName());
            params.setSize(file.length());
            if (Build.VERSION.SDK_INT >= 31) params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_REQUIRED);
            id = installer.createSession(params);
            try (PackageInstaller.Session session = installer.openSession(id)) {
                try (InputStream in = new FileInputStream(file); OutputStream out = session.openWrite("base.apk", 0, file.length())) {
                    byte[] buffer = new byte[65536];
                    int count;
                    while ((count = in.read(buffer)) != -1) out.write(buffer, 0, count);
                    session.fsync(out);
                }
                if (closed) throw new IOException("Activity closed");
                sessionId = id;
                Intent callback = new Intent(resultAction).setPackage(activity.getPackageName());
                int flags = PendingIntent.FLAG_UPDATE_CURRENT;
                if (Build.VERSION.SDK_INT >= 31) flags |= PendingIntent.FLAG_MUTABLE;
                session.commit(PendingIntent.getBroadcast(activity, id, callback, flags).getIntentSender());
            }
        } catch (Exception error) {
            if (id != -1) {
                try { installer.abandonSession(id); } catch (RuntimeException ignored) { }
            }
            setStatus("error", "无法启动系统安装，请重试。");
        } finally {
            file.delete();
        }
    }

    private final BroadcastReceiver resultReceiver = new BroadcastReceiver() {
        @Override public void onReceive(Context context, Intent intent) {
            if (intent.getIntExtra(PackageInstaller.EXTRA_SESSION_ID, -1) != sessionId) return;
            int result = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
            if (result == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                Intent confirmation = Build.VERSION.SDK_INT >= 33
                        ? intent.getParcelableExtra(Intent.EXTRA_INTENT, Intent.class)
                        : intent.getParcelableExtra(Intent.EXTRA_INTENT);
                try {
                    if (confirmation == null) throw new IllegalStateException();
                    activity.startActivityForResult(confirmation, REQUEST_INSTALL);
                } catch (RuntimeException error) {
                    setStatus("error", "无法打开系统安装确认，请重试。");
                }
            } else if (result == PackageInstaller.STATUS_SUCCESS) {
                setStatus("current", "安装完成。");
            } else {
                setStatus("error", "安装未完成，可重试。");
            }
        }
    };

    private static void transfer(String source, OutputStream out, long limit, MessageDigest digest) throws IOException {
        URL url = new URL(source);
        long deadline = SystemClock.elapsedRealtime() + 180000;
        for (int redirects = 0; redirects < 6; redirects++) {
            String host = url.getHost();
            if (!"https".equals(url.getProtocol()) || url.getUserInfo() != null
                    || (url.getPort() != -1 && url.getPort() != 443)
                    || !("github.com".equals(host) || "release-assets.githubusercontent.com".equals(host)
                    || "objects.githubusercontent.com".equals(host))) throw new IOException("Invalid release host");
            HttpsURLConnection connection = (HttpsURLConnection) url.openConnection();
            connection.setInstanceFollowRedirects(false);
            connection.setConnectTimeout(12000);
            connection.setReadTimeout(15000);
            connection.setRequestProperty("User-Agent", "Babylon-Android");
            try {
                int response = connection.getResponseCode();
                if (response == 301 || response == 302 || response == 303 || response == 307 || response == 308) {
                    String location = connection.getHeaderField("Location");
                    if (location == null) throw new IOException("Missing redirect location");
                    url = new URL(url, location);
                    continue;
                }
                if (response != 200) throw new IOException("Release download failed");
                try (InputStream in = connection.getInputStream()) {
                    byte[] buffer = new byte[65536];
                    long bytes = 0;
                    int count;
                    while ((count = in.read(buffer)) != -1) {
                        bytes += count;
                        if (bytes > limit || SystemClock.elapsedRealtime() > deadline || Thread.currentThread().isInterrupted()) {
                            throw new IOException("Release download limit exceeded");
                        }
                        if (digest != null) digest.update(buffer, 0, count);
                        out.write(buffer, 0, count);
                    }
                }
                return;
            } finally {
                connection.disconnect();
            }
        }
        throw new IOException("Too many release redirects");
    }

    private void clearPending() {
        if (pendingApk != null) pendingApk.delete();
        pendingApk = null;
    }

    synchronized void close() {
        closed = true;
        activity.unregisterReceiver(resultReceiver);
        clearPending();
        worker.shutdownNow();
    }

    private static final class Release {
        final String version, name, hash;
        final int code;
        final long size;

        Release(String version, int code, String name, String hash, long size) {
            this.version = version;
            this.code = code;
            this.name = name;
            this.hash = hash;
            this.size = size;
        }
    }
}
