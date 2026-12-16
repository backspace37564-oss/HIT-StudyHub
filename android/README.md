# Babylon Android

巴比伦支持 Android 8.0 及以上。APK 根据共享资源清单 `data/web-release.json` 打包，版本由项目根目录的 `release-config.json` 派生。

## 行为约定

- 内置页面地址为 `https://appassets.androidplatform.net/assets/public/index.html`。
- WebView 从 APK assets 读取本地页面。UA 末尾包含 `BabylonAndroid/<版本>`。
- 更新服务联网读取 GitHub Release 并下载 APK。系统确认安装前校验大小、哈希、应用包名、签名和版本。普通外链通过系统打开；电机学视频使用 `bilibili://video/<BV>` 唤起已安装的哔哩哔哩客户端，并把网页分集号与起播秒数转换为 App 的 `page` 和 `start_progress` 参数，找不到客户端时才回退网页。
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

使用 JDK 17、Gradle 8.9、Android SDK Platform 35 与 Build Tools 35.0.0。在项目根目录执行：

```powershell
$env:JAVA_HOME = 'C:\Program Files\Microsoft\jdk-17.0.7.7-hotspot'
$env:ANDROID_HOME = Join-Path $env:LOCALAPPDATA 'BabylonAndroid\sdk'
python tools/build_web.py
Push-Location android
gradle :app:assembleRelease
Pop-Location
python tools/build_web.py --verify-apk android/app/build/outputs/apk/release/app-release.apk
```

Gradle 无法启动时，可在项目根目录调用 `python tools/build_android.py JDK路径 SDK路径 签名属性文件路径 输出APK路径`。脚本使用相同源码和版本，生成后校验签名、ZIP 对齐及 Web 文件内容。
