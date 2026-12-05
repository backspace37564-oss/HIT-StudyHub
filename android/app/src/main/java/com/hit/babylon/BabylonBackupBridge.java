package com.hit.babylon;

import android.webkit.JavascriptInterface;

import java.nio.charset.StandardCharsets;

public final class BabylonBackupBridge {
    private static final int MAX_BACKUP_BYTES = 20 * 1024 * 1024;

    private final MainActivity activity;

    public BabylonBackupBridge(MainActivity activity) {
        this.activity = activity;
    }

    @JavascriptInterface
    public boolean saveBackup(String filename, String json) {
        if (json == null || json.isEmpty()) {
            return false;
        }

        byte[] jsonBytes = json.getBytes(StandardCharsets.UTF_8);
        if (jsonBytes.length > MAX_BACKUP_BYTES) {
            return false;
        }

        return activity.enqueueBackupExport(filename, jsonBytes);
    }
}
