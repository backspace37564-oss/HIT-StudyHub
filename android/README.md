# Babylon Android

巴比伦 v1.7.2 安装包为 `dist/Babylon_v1.7.2_Android.apk`，支持 Android 8.0 及以上。构建时会把项目根目录中的
`index.html`、`manifest.json`、`sw.js`、`styles.css`、`app.js`、`data/`、
`assets/` 和 `vendor/` 同步进 APK，源 Web 文件不会被改写。

## 行为约定

- 内置页面地址为 `https://appassets.androidplatform.net/assets/public/index.html`。
- `WebViewAssetLoader` 从 APK assets 提供本地页面，不依赖 HTTP 服务器。
- WebView UA 末尾固定追加 `BabylonAndroid/1.7.2`。
- 不声明 `INTERNET` 或存储权限。外链通过系统默认浏览器打开。
- Web 存储属于 Android 应用自己的 HTTPS origin，与 GitHub Pages PWA 分离。
- Android 返回键优先执行 WebView 历史返回，再退出 Activity。Android 15 以上在原生容器内处理系统栏和键盘留白。
- `<input type="file">` 使用系统文档选择器，可用于导入现有 JSON 备份。
- DOM blob 下载会被截获并转交 `window.BabylonAndroid.saveBackup(filename, json)`。
  前端也可直接调用该接口；JSON 最大 20 MiB。

## 构建

构建工具默认放在：

```text
%LOCALAPPDATA%\BabylonAndroid\sdk
```

签名属性文件位于：

```text
%LOCALAPPDATA%\BabylonAndroid\keystore.properties
```

该文件和长期 release keystore 均在 APK 工程之外，不能提交或公开。

使用 JDK 17、Gradle 8.9、Android SDK Platform 35 与 Build Tools 35.0.0。进入 android/ 后执行：

```powershell
$env:JAVA_HOME = 'C:\Program Files\Microsoft\jdk-17.0.7.7-hotspot'
$env:ANDROID_HOME = Join-Path $env:LOCALAPPDATA 'BabylonAndroid\sdk'
gradle :app:assembleRelease
```

本地 APK 已验证签名、ZIP 对齐、应用清单和内置资源。Android 真机与模拟器运行待测。
