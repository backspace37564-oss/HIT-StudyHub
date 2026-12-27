package com.hit.babylon;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Bundle;
import android.os.Build;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.util.Log;
import android.webkit.CookieManager;
import android.webkit.DownloadListener;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.io.BufferedReader;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.concurrent.atomic.AtomicBoolean;

public final class MainActivity extends Activity {
    private static final String APP_HOST = "appassets.androidplatform.net";
    private static final String APP_URL =
            "https://" + APP_HOST + "/assets/public/index.html";
    private static final String USER_AGENT_TAG =
            "BabylonAndroid/" + BuildConfig.APP_VERSION;
    private static final String BRIDGE_NAME = "BabylonAndroid";
    private static final String DEFAULT_BACKUP_NAME = "巴比伦_进度备份.json";
    private static final int REQUEST_FILE_CHOOSER = 2001;
    private static final int REQUEST_CREATE_BACKUP = 2002;
    private static final int REQUEST_SAVE_COURSE_PDF = 2003;
    private static final String[] BILIBILI_PACKAGES = {
            "tv.danmaku.bili",
            "tv.danmaku.bilibilihd",
            "com.bilibili.app.in",
            "com.bilibili.app.blue",
            "tv.danmaku.bilixl"
    };

    private WebView webView;
    private BabylonUpdater updater;
    private CoursePackStore coursePacks;
    private ValueCallback<Uri[]> fileChooserCallback;
    private final AtomicBoolean exportInProgress = new AtomicBoolean(false);
    private File pendingExportFile;
    private String pendingCoursePdf;

    // The reader has its own local-only WebView and no JavascriptInterface.
    // The question bank remains mounted, including unfinished answers and filters.
    private static final String TM_PATH = "/assets/public/assets/tmstudy/index.html";
    private static final String PH_PATH = "/assets/public/assets/phstudy/index.html";
    private static final String FINALS_PATH = "/assets/public/assets/finals2026/index.html";
    private static final String PS_PATH = "/assets/public/assets/psstudy/index.html";
    private static final String PS_READER = "https://" + APP_HOST + PS_PATH;
    private static final String EM_READER = "https://" + APP_HOST + "/assets/public/assets/emstudy/index.html";
    private static final String EM_PLAIN = "https://" + APP_HOST + "/assets/public/assets/emstudy/plain.html";
    private static final String EM_CLOSE = "/assets/public/index.html";
    private WebView studyView;

    private static boolean isReaderRoute(Uri uri) {
        if (!isTrustedAppUri(uri)) return false;
        return TM_PATH.equals(uri.getPath()) || PH_PATH.equals(uri.getPath())
                || PS_PATH.equals(uri.getPath()) || FINALS_PATH.equals(uri.getPath())
                || "/assets/public/assets/emstudy/index.html".equals(uri.getPath())
                || "/assets/public/assets/emstudy/plain.html".equals(uri.getPath());
    }

    private void openStudy(Uri uri) {
        if (studyView != null || !isReaderRoute(uri) || webView == null) return;
        FrameLayout root = (FrameLayout) webView.getParent();
        WebView reader = new WebView(this);
        reader.setLayoutParams(new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT
        ));
        WebSettings settings = reader.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setLoadsImagesAutomatically(true);
        settings.setSupportMultipleWindows(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSafeBrowsingEnabled(true);
        settings.setBuiltInZoomControls(true);
        settings.setDisplayZoomControls(false);
        settings.setUserAgentString(webView.getSettings().getUserAgentString());
        reader.setBackgroundColor(0xFF101A21);
        reader.setWebViewClient(createWebViewClient());
        if (PS_PATH.equals(uri.getPath()) || FINALS_PATH.equals(uri.getPath())) {
            reader.setWebChromeClient(createWebChromeClient());
            reader.setDownloadListener((url, agent, disposition, type, length) -> {
                if (url.startsWith("blob:") && reader == studyView) exportReaderProgress(reader);
            });
        } else {
            reader.setWebChromeClient(new WebChromeClient());
        }
        studyView = reader;
        root.addView(reader);
        webView.setVisibility(View.INVISIBLE);
        reader.requestFocus();
        String anchor = uri.getFragment();
        String base = TM_PATH.equals(uri.getPath()) ? "https://" + APP_HOST + TM_PATH
                : PH_PATH.equals(uri.getPath()) ? "https://" + APP_HOST + PH_PATH
                : FINALS_PATH.equals(uri.getPath()) ? "https://" + APP_HOST + FINALS_PATH
                : PS_PATH.equals(uri.getPath()) ? PS_READER
                : "/assets/public/assets/emstudy/plain.html".equals(uri.getPath()) ? EM_PLAIN : EM_READER;
        reader.loadUrl(base + (anchor != null && anchor.matches("[a-zA-Z0-9_-]{1,48}") ? "#" + anchor : ""));
    }

    private void closeStudy() {
        WebView reader = studyView;
        if (reader == null) return;
        studyView = null;
        if (webView != null) webView.setVisibility(View.VISIBLE);
        reader.stopLoading();
        ViewGroup parent = (ViewGroup) reader.getParent();
        if (parent != null) parent.removeView(reader);
        reader.setDownloadListener(null);
        reader.setWebChromeClient(null);
        reader.setWebViewClient(null);
        reader.destroy();
        if (webView != null) {
            syncAppearance(webView);
            webView.requestFocus();
        }
    }

    // WebView's CSS preference can lag uiMode when the activity stays mounted.
    private boolean isSystemNight() {
        int mode = getResources().getConfiguration().uiMode;
        return (mode & android.content.res.Configuration.UI_MODE_NIGHT_MASK)
                == android.content.res.Configuration.UI_MODE_NIGHT_YES;
    }

    private void syncAppearance(WebView view) {
        if (view == null || (view != webView && view != studyView)) return;
        final boolean dark = isSystemNight();
        // One-way signal only. The page owns the user's system/light/dark choice
        // and updates its local child frames without reloading unfinished work.
        view.evaluateJavascript("window.BabylonAppearance && window.BabylonAppearance.systemNight("
                + dark + ")", null);
    }

    @Override
    public void onConfigurationChanged(android.content.res.Configuration configuration) {
        super.onConfigurationChanged(configuration);
        syncAppearance(webView);
        syncAppearance(studyView);
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (savedInstanceState != null) pendingCoursePdf = savedInstanceState.getString("coursePdf");

        FrameLayout root = new FrameLayout(this);
        // Android 15 draws transparent system bars over the inset padding.
        root.setBackgroundColor(0xFF0E0F12);
        root.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
        ));

        webView = new WebView(this);
        webView.setLayoutParams(new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
        ));
        root.addView(webView);
        setContentView(root);
        applyEdgeToEdgeInsets(root);

        configureWebView();
        webView.setWebViewClient(createWebViewClient());
        webView.setWebChromeClient(createWebChromeClient());
        webView.setDownloadListener(createDownloadListener());
        webView.addJavascriptInterface(
                new BabylonBackupBridge(this),
                BRIDGE_NAME
        );
        updater = new BabylonUpdater(this);
        webView.addJavascriptInterface(updater, "BabylonUpdater");
        coursePacks = new CoursePackStore(this);
        webView.addJavascriptInterface(coursePacks, "BabylonCourseStore");

        if (savedInstanceState == null || webView.restoreState(savedInstanceState) == null) {
            webView.loadUrl(APP_URL);
        }
        if (savedInstanceState != null) {
            String savedReader = savedInstanceState.getString("emReaderUrl");
            if (savedReader != null) openStudy(Uri.parse(savedReader));
        }
    }

    private void configureWebView() {
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setLoadsImagesAutomatically(true);
        settings.setSupportMultipleWindows(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSafeBrowsingEnabled(true);

        String currentUserAgent = settings.getUserAgentString();
        if (currentUserAgent == null) {
            currentUserAgent = "";
        }
        if (!currentUserAgent.endsWith(USER_AGENT_TAG)) {
            settings.setUserAgentString(
                    currentUserAgent.isEmpty()
                            ? USER_AGENT_TAG
                            : currentUserAgent + " " + USER_AGENT_TAG
            );
        }

        CookieManager cookieManager = CookieManager.getInstance();
        cookieManager.setAcceptCookie(false);

        // A dark loading surface also covers a saved dark override on a light OS.
        webView.setBackgroundColor(0xFF10151B);
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
    }

    private void applyEdgeToEdgeInsets(FrameLayout root) {
        if (Build.VERSION.SDK_INT < 35) {
            return;
        }

        getWindow().setDecorFitsSystemWindows(false);
        root.setOnApplyWindowInsetsListener((view, windowInsets) -> {
            Insets insets = windowInsets.getInsets(
                    WindowInsets.Type.systemBars()
                            | WindowInsets.Type.displayCutout()
                            | WindowInsets.Type.ime()
            );
            view.setPadding(
                    insets.left,
                    insets.top,
                    insets.right,
                    insets.bottom
            );
            return WindowInsets.CONSUMED;
        });
        root.requestApplyInsets();
    }

    private WebViewClient createWebViewClient() {
        return new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(
                    WebView view,
                    WebResourceRequest request
            ) {
                Uri uri = request.getUrl();
                if (isTrustedAppUri(uri)) {
                    if ("/assets/public/data/course-pack-manifest.json".equals(uri.getPath())
                            && "status".equals(uri.getQuery())) {
                        return localResponse(200, "OK", coursePacks.status());
                    }
                    return openLocalAsset(uri);
                }

                String scheme = uri.getScheme();
                if ("http".equalsIgnoreCase(scheme)
                        || "https".equalsIgnoreCase(scheme)) {
                    return localResponse(
                            403,
                            "Forbidden",
                            "This offline build does not load remote resources"
                    );
                }
                return null;
            }

            @Override
            public boolean shouldOverrideUrlLoading(
                    WebView view,
                    WebResourceRequest request
            ) {
                Uri uri = request.getUrl();
                if (isTrustedAppUri(uri)) {
                    String path = uri.getPath();
                    if (view == studyView && request.isForMainFrame()
                            && ((PS_PATH.equals(path) && "progress-export".equals(uri.getQuery()))
                            || (FINALS_PATH.equals(path) && "finals-export".equals(uri.getQuery())))) {
                        exportReaderProgress(view);
                        return true;
                    }
                    if (request.isForMainFrame() && view == webView && isReaderRoute(uri)) {
                        openStudy(uri);
                        return true;
                    }
                    if (view == studyView && EM_CLOSE.equals(path)) {
                        if (request.isForMainFrame() && "course-pack".equals(uri.getQuery())) {
                            coursePacks.install("course-library-pack");
                            return true;
                        }
                        if (request.isForMainFrame()) view.post(() -> {
                            if (studyView == view) closeStudy();
                        });
                        return true;
                    }
                    if (request.isForMainFrame() && path != null
                            && path.matches("/assets/public/assets/course-library/(em|ps)-[0-9]{3}\\.pdf")) {
                        prepareCoursePdf(uri, path.substring("/assets/".length()));
                        return true;
                    }
                    if (view == studyView && request.isForMainFrame() && !isReaderRoute(uri)) return true;
                    return false;
                }
                if (view == studyView) {
                    if (request.isForMainFrame() && coursePacks.allows(uri.toString())) {
                        openExternally(uri);
                        return true;
                    }
                    if (request.isForMainFrame() && "https".equalsIgnoreCase(uri.getScheme())
                            && "www.bilibili.com".equalsIgnoreCase(uri.getHost())
                            && uri.getUserInfo() == null && (uri.getPort() == -1 || uri.getPort() == 443)
                            && uri.getEncodedPath() != null && uri.getEncodedPath().matches("/video/BV[A-Za-z0-9]{10}/?")) {
                        openStudyVideo(uri);
                    }
                    return true;
                }
                if (APP_HOST.equalsIgnoreCase(uri.getHost())) {
                    showMessage("已阻止非法的内置域跳转");
                    return true;
                }

                openExternally(uri);
                return true;
            }

            @Override
            public void onPageCommitVisible(WebView view, String url) {
                super.onPageCommitVisible(view, url);
                syncAppearance(view);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                if (view == webView) injectBootstrapScript(view);
                if (view == studyView && PS_PATH.equals(Uri.parse(url).getPath())) {
                    // Keep the separate reader free of JavascriptInterface privileges.
                    view.evaluateJavascript("(()=>{const b=document.querySelector('#psTransferExport');"
                            + "if(!b||b.dataset.nativeExport)return;b.dataset.nativeExport='1';"
                            + "b.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();"
                            + "location.href=location.pathname+'?progress-export'},true)})()", null);
                }
                syncAppearance(view);
            }
        };
    }

    private WebChromeClient createWebChromeClient() {
        return new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(
                    WebView webView,
                    ValueCallback<Uri[]> callback,
                    FileChooserParams params
            ) {
                if (fileChooserCallback != null) {
                    return false;
                }

                fileChooserCallback = callback;
                boolean allowMultiple =
                        params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE;

                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, allowMultiple);
                intent.addFlags(
                        Intent.FLAG_GRANT_READ_URI_PERMISSION
                                | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION
                );
                intent.putExtra(
                        Intent.EXTRA_MIME_TYPES,
                        new String[]{
                                "application/json",
                                "text/json",
                                "text/plain",
                                "*/*"
                        }
                );

                try {
                    startActivityForResult(
                            Intent.createChooser(intent, "选择备份 JSON"),
                            REQUEST_FILE_CHOOSER
                    );
                    return true;
                } catch (ActivityNotFoundException error) {
                    fileChooserCallback = null;
                    showMessage("系统没有可用的文件选择器");
                    return false;
                }
            }
        };
    }

    private DownloadListener createDownloadListener() {
        return (url, userAgent, contentDisposition, mimeType, contentLength) -> {
            if (url.startsWith("blob:")) {
                String script = "(async()=>{try{"
                        + "const r=await fetch(" + javascriptString(url) + ");"
                        + "const t=await r.text();"
                        + "window." + BRIDGE_NAME + ".saveBackup("
                        + javascriptString(DEFAULT_BACKUP_NAME) + ",t);"
                        + "}catch(e){}})()";
                webView.evaluateJavascript(script, null);
                return;
            }

            Uri uri = Uri.parse(url);
            String scheme = uri.getScheme();
            if ("http".equalsIgnoreCase(scheme)
                    || "https".equalsIgnoreCase(scheme)) {
                openExternally(uri);
            }
        };
    }

    private void injectBootstrapScript(WebView view) {
        Uri currentUri = Uri.parse(view.getUrl() == null ? "" : view.getUrl());
        if (!isTrustedAppUri(currentUri)) {
            return;
        }

        try (InputStream input = getAssets().open("android-bootstrap.js");
             BufferedReader reader = new BufferedReader(
                     new InputStreamReader(input, StandardCharsets.UTF_8)
             )) {
            StringBuilder script = new StringBuilder();
            String line;
            while ((line = reader.readLine()) != null) {
                script.append(line).append('\n');
            }
            view.evaluateJavascript(script.toString(), null);
        } catch (IOException error) {
            showMessage("Android 下载桥接脚本加载失败");
        }
    }

    private void openStudyVideo(Uri uri) {
        // A bilibili:// route belongs to the app, not the tablet's default
        // browser. It also preserves the episode and start position.
        String nativeUri = BilibiliVideoLink.toNativeUri(uri.toString());
        if (nativeUri != null) {
            Uri appUri = Uri.parse(nativeUri);
            for (String app : BILIBILI_PACKAGES) {
                if (startBilibiliApp(new Intent(Intent.ACTION_VIEW, appUri).setPackage(app))) {
                    return;
                }
            }
            // Also support installed Bilibili-compatible clients whose package
            // name is not in the common list. Browsers do not claim this scheme.
            if (startBilibiliApp(new Intent(Intent.ACTION_VIEW, appUri))) {
                return;
            }
        }
        openExternally(uri);
    }

    private boolean startBilibiliApp(Intent intent) {
        try {
            startActivity(intent);
            return true;
        } catch (ActivityNotFoundException | SecurityException unavailable) {
            return false;
        }
    }

    private void openExternally(Uri uri) {
        String scheme = uri.getScheme();
        if (!"http".equalsIgnoreCase(scheme)
                && !"https".equalsIgnoreCase(scheme)
                && !"mailto".equalsIgnoreCase(scheme)) {
            showMessage("不支持的外部链接类型");
            return;
        }

        Intent intent = new Intent(Intent.ACTION_VIEW, uri);
        intent.addCategory(Intent.CATEGORY_BROWSABLE);
        try {
            startActivity(intent);
        } catch (ActivityNotFoundException | SecurityException error) {
            showMessage("没有可打开此链接的应用");
        }
    }

    boolean enqueueBackupExport(String filename, byte[] jsonBytes) {
        if (!exportInProgress.compareAndSet(false, true)) {
            return false;
        }

        File backupFile = null;
        try {
            backupFile = File.createTempFile(
                    "babylon-backup-",
                    ".json",
                    getCacheDir()
            );
            try (OutputStream output = new FileOutputStream(backupFile)) {
                output.write(jsonBytes);
                output.flush();
            }
        } catch (IOException error) {
            deleteQuietly(backupFile);
            exportInProgress.set(false);
            return false;
        }

        final File queuedBackup = backupFile;
        final String safeName = sanitizeBackupName(filename);
        runOnUiThread(() -> {
            if (isFinishing() || isDestroyed()) {
                deleteQuietly(queuedBackup);
                exportInProgress.set(false);
                return;
            }

            pendingExportFile = queuedBackup;
            Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            intent.setType("application/json");
            intent.putExtra(Intent.EXTRA_TITLE, safeName);

            try {
                startActivityForResult(intent, REQUEST_CREATE_BACKUP);
            } catch (ActivityNotFoundException error) {
                cleanupPendingExport();
                showMessage("系统没有可用的文件保存位置");
            }
        });
        return true;
    }

    private void exportReaderProgress(WebView view) {
        Uri source = Uri.parse(view.getUrl() == null ? "" : view.getUrl());
        boolean finals = FINALS_PATH.equals(source.getPath());
        if (view != studyView || !isTrustedAppUri(source) || !(finals || PS_PATH.equals(source.getPath()))) return;
        String script = finals
                ? "typeof finalsTransferText==='function' ? finalsTransferText() : null"
                : "typeof readerTransferText==='function' && document.querySelector('#psTransfer[open]')"
                  + " ? readerTransferText() : null";
        String title = finals ? "期末双科冲刺舱" : "电分阅读";
        view.evaluateJavascript(script, result -> {
            try {
                if (view != studyView || result == null || result.length() > 524288) throw new IOException();
                Object value = new org.json.JSONTokener(result).nextValue();
                if (!(value instanceof String)) throw new IOException();
                org.json.JSONObject progress = new org.json.JSONObject((String) value);
                String expected = finals ? "babylon.finals2026" : "babylon.ps-reader-progress";
                if (!expected.equals(progress.getString(finals ? "schema" : "format"))
                        || progress.getInt("version") != 1) throw new IOException();
                byte[] bytes = ((String) value).getBytes(StandardCharsets.UTF_8);
                if (bytes.length > 262144 || !enqueueBackupExport("巴比伦_" + title + "进度.json", bytes)) {
                    throw new IOException();
                }
            } catch (Exception invalid) {
                showMessage(title + "进度导出失败，请重试");
            }
        });
    }

    private void prepareCoursePdf(Uri uri, String asset) {
        if (pendingCoursePdf != null) return;
        new Thread(() -> {
            try (InputStream input = coursePacks.open(asset)) {
                if (input.read() == -1) throw new IOException();
                runOnUiThread(() -> {
                    if (!isFinishing() && !isDestroyed()) saveCoursePdf(uri, asset);
                });
            } catch (IOException error) {
                showMessage("资料尚未安装或校验失败，请先下载课程扩展包。");
            }
        }, "course-pdf-check").start();
    }

    private void saveCoursePdf(Uri uri, String asset) {
        if (pendingCoursePdf != null) return;
        String title = uri.getQueryParameter("title");
        if (title == null || title.length() > 140 || title.contains("/") || title.contains("\\")
                || !title.endsWith(".pdf")) {
            title = uri.getLastPathSegment();
        }
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType("application/pdf");
        intent.putExtra(Intent.EXTRA_TITLE, title);
        pendingCoursePdf = asset;
        try {
            startActivityForResult(intent, REQUEST_SAVE_COURSE_PDF);
        } catch (android.content.ActivityNotFoundException error) {
            pendingCoursePdf = null;
            showMessage("无法打开系统文件保存界面");
        }
    }

    private void exportCoursePdf(String asset, Uri target) {
        new Thread(() -> {
            try (InputStream input = coursePacks.open(asset);
                 OutputStream output = getContentResolver().openOutputStream(target, "wt")) {
                if (output == null) throw new IOException("Unable to open PDF destination");
                byte[] buffer = new byte[64 * 1024];
                int size;
                while ((size = input.read(buffer)) != -1) output.write(buffer, 0, size);
                runOnUiThread(() -> showMessage("课程 PDF 已保存"));
            } catch (IOException | SecurityException error) {
                runOnUiThread(() -> showMessage("课程 PDF 保存失败"));
            }
        }, "course-pdf-export").start();
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (updater != null && updater.onActivityResult(requestCode)) return;

        if (requestCode == REQUEST_SAVE_COURSE_PDF) {
            String asset = pendingCoursePdf;
            pendingCoursePdf = null;
            if (asset != null && resultCode == RESULT_OK && data != null && data.getData() != null) {
                exportCoursePdf(asset, data.getData());
            }
            return;
        }

        if (requestCode == REQUEST_FILE_CHOOSER) {
            ValueCallback<Uri[]> callback = fileChooserCallback;
            fileChooserCallback = null;
            if (callback == null) {
                return;
            }

            Uri[] result = resultCode == RESULT_OK
                    ? WebChromeClient.FileChooserParams.parseResult(resultCode, data)
                    : null;

            callback.onReceiveValue(result);
            return;
        }

        if (requestCode == REQUEST_CREATE_BACKUP) {
            if (resultCode != RESULT_OK || data == null || data.getData() == null) {
                cleanupPendingExport();
                return;
            }

            Uri target = data.getData();
            File source = pendingExportFile;
            try {
                if (source == null || !source.isFile()) {
                    throw new IOException("Pending backup file is missing");
                }

                try (InputStream input = new FileInputStream(source);
                     OutputStream output = getContentResolver().openOutputStream(
                             target,
                             "wt"
                     )) {
                    if (output == null) {
                        throw new IOException("Unable to open output stream");
                    }
                    byte[] buffer = new byte[64 * 1024];
                    int read;
                    while ((read = input.read(buffer)) != -1) {
                        output.write(buffer, 0, read);
                    }
                    output.flush();
                }
                showMessage("备份已保存");
            } catch (IOException | SecurityException error) {
                showMessage("备份保存失败");
            } finally {
                cleanupPendingExport();
            }
        }
    }

    private void cleanupPendingExport() {
        deleteQuietly(pendingExportFile);
        pendingExportFile = null;
        exportInProgress.set(false);
    }

    private WebResourceResponse openLocalAsset(Uri uri) {
        String path = uri.getPath() == null ? "" : uri.getPath();
        if (!path.startsWith("/assets/")) {
            return localResponse(404, "Not Found", "Invalid local asset path: " + path);
        }

        String relative = Uri.decode(path.substring("/assets/".length()));
        if (relative.isEmpty()
                || relative.startsWith("/")
                || relative.contains("..")
                || relative.contains("\\")
                || relative.contains("\0")) {
            Log.w("Babylon", "Blocked local asset path: " + relative);
            return localResponse(403, "Forbidden", "Invalid local asset path");
        }

        try {
            // The stream must stay open for WebView to consume it.
            InputStream input = coursePacks.open(relative);
            String mime = guessMimeType(relative);
            String encoding = mime.startsWith("text/") || mime.equals("application/javascript")
                    || mime.equals("application/json") ? StandardCharsets.UTF_8.name() : null;
            return new WebResourceResponse(
                    mime,
                    encoding,
                    200,
                    "OK",
                    java.util.Collections.emptyMap(),
                    input
            );
        } catch (IOException error) {
            if (relative.matches("public/assets/course-library/(em|ps)-[0-9]{3}\\.pdf")) {
                return localResponse(409, "Not Installed", "资料尚未安装或校验失败，请先下载课程扩展包。");
            }
            Log.w("Babylon", "Local asset not found: " + relative, error);
            return localResponse(404, "Not Found", "Local asset not found: " + relative);
        }
    }

    private static String guessMimeType(String path) {
        String lower = path.toLowerCase(Locale.ROOT);
        if (lower.endsWith(".html") || lower.endsWith(".htm")) return "text/html";
        if (lower.endsWith(".css")) return "text/css";
        if (lower.endsWith(".js") || lower.endsWith(".mjs")) return "application/javascript";
        if (lower.endsWith(".json")) return "application/json";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".webp")) return "image/webp";
        if (lower.endsWith(".svgz")) return "application/octet-stream";
        if (lower.endsWith(".pdf")) return "application/pdf";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".gif")) return "image/gif";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".woff")) return "font/woff";
        if (lower.endsWith(".woff2")) return "font/woff2";
        if (lower.endsWith(".ttf")) return "font/ttf";
        if (lower.endsWith(".ico")) return "image/x-icon";
        return "application/octet-stream";
    }

    private static boolean isTrustedAppUri(Uri uri) {
        if (!"https".equalsIgnoreCase(uri.getScheme())
                || !APP_HOST.equalsIgnoreCase(uri.getHost())
                || uri.getUserInfo() != null) {
            return false;
        }
        return uri.getPort() == -1 || uri.getPort() == 443;
    }

    private static WebResourceResponse localResponse(
            int statusCode,
            String reasonPhrase,
            String message
    ) {
        return new WebResourceResponse(
                "text/plain",
                StandardCharsets.UTF_8.name(),
                statusCode,
                reasonPhrase,
                java.util.Collections.emptyMap(),
                new ByteArrayInputStream(
                        message.getBytes(StandardCharsets.UTF_8)
                )
        );
    }

    private static String sanitizeBackupName(String filename) {
        String name = filename == null ? "" : filename.trim();
        name = name.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_");
        name = name.replaceAll("\\.{2,}", ".");
        if (name.isEmpty() || ".".equals(name)) {
            name = "巴比伦_进度备份";
        }
        if (name.length() > 120) {
            name = name.substring(0, 120);
        }
        if (!name.toLowerCase(Locale.ROOT).endsWith(".json")) {
            name += ".json";
        }
        return name;
    }

    private static String javascriptString(String value) {
        if (value == null) {
            return "null";
        }
        return "\"" + value
                .replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\r", "\\r")
                .replace("\n", "\\n")
                .replace("\u2028", "\\u2028")
                .replace("\u2029", "\\u2029")
                + "\"";
    }

    private static void deleteQuietly(File file) {
        if (file != null && file.exists()) {
            file.delete();
        }
    }

    private void showMessage(String message) {
        runOnUiThread(() -> Toast.makeText(
                MainActivity.this,
                message,
                Toast.LENGTH_SHORT
        ).show());
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (studyView != null) { studyView.onResume(); syncAppearance(studyView); }
        if (webView != null) {
            webView.onResume();
            syncAppearance(webView);
        }
    }

    @Override
    protected void onPause() {
        if (studyView != null) studyView.onPause();
        if (webView != null) {
            webView.onPause();
        }
        super.onPause();
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        outState.putString("coursePdf", pendingCoursePdf);
        if (studyView != null) outState.putString("emReaderUrl", studyView.getUrl());
        if (webView != null) {
            webView.saveState(outState);
        }
        super.onSaveInstanceState(outState);
    }

    @Override
    public void onBackPressed() {
        if (studyView != null) {
            final WebView reader = studyView;
            reader.evaluateJavascript("typeof window.babylonReaderBack === 'function' && window.babylonReaderBack()",
                answer -> {
                    if (reader == studyView && !"true".equals(answer)) closeStudy();
                });
            return;
        }
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
            return;
        }
        super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        closeStudy();
        if (updater != null) updater.close();
        if (coursePacks != null) coursePacks.close();
        cleanupPendingExport();
        if (fileChooserCallback != null) {
            fileChooserCallback.onReceiveValue(null);
            fileChooserCallback = null;
        }
        if (webView != null) {
            webView.removeJavascriptInterface(BRIDGE_NAME);
            webView.removeJavascriptInterface("BabylonUpdater");
            webView.removeJavascriptInterface("BabylonCourseStore");
            webView.stopLoading();
            ViewGroup parent = (ViewGroup) webView.getParent();
            if (parent != null) parent.removeView(webView);
            webView.setDownloadListener(null);
            webView.setWebChromeClient(null);
            webView.setWebViewClient(null);
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
