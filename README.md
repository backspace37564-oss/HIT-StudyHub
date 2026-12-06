# 巴比伦 · BABYLON

**BABYLON // ARCHIVE**

面向哈尔滨工业大学（HIT / HITSZ）本科学习与 801 考研备考的离线刷题档案。《自动控制原理》372 题、《电机学》133 题、《电力系统分析》82 题，共 587 题。支持 Windows 安装版、Android 离线 App、手机 PWA、离线公式、错题复盘和组卷。

- 仓库：https://github.com/backspace37564-oss/HIT-StudyHub
- 网页和 PWA 使用同一套静态文件。既有 [GitHub Pages 站点](https://backspace37564-oss.github.io/HIT-StudyHub/) 的版本以实际部署为准。
- 本地安装包及便携版输出至 `dist/`，文件名包含当前构建版本。

## 题库范围与答案来源

自控题库共 **9 章、372 题**，每题均有答案、解析与来源标注。覆盖选择题 61 题、填空题 56 题、简答题 20 题、计算分析题 166 题、作图与设计题 69 题。

电机学和电分新增的 118 题来自可读的本科试卷公开预览与期末回忆版。题面记录来源、页码、原题位置和校勘说明。收录范围、排除项和组卷依据见 [本科期末题入库记录](docs/exam-intake.md)。

题目来自已整理的 2022–2024 年 HIT 801 考研真题公开节选、2020 春本科《自动控制理论(2)》期末、2019–2025 年本部 / 深圳本科期中期末试题、历年试题汇编、课件例题、教材习题与作业资料。具体出处以每题的 `sourceFile`、来源标签和题面记录为准，不用汇编名称替代原始出处。

答案并非全部来自官方标准答案，系统按来源逐题区分：

| 答案类型 | 数量 | 说明 |
| --- | ---: | --- |
| 原题答案 | 177 | 原卷附带答案、原课件例题解答或原教材习题解答 |
| 学生解答 | 59 | 原卷配套学生解答，明确标注为非官方 |
| AI 推导 | 136 | 原资料未附答案时提供的推导解析，需结合教材复核 |

刷题页会显示对应答案来源，便于判断依据并安排复核。

## 核心功能

- **章节考纲**：按 9 章查看 54 个知识点、30 条题型路线、关键公式、易错点与关联题目。左侧考纲在桌面端可收起，手机端使用默认关闭的抽屉目录；知识点支持快速跳转。频域章节可放大查看两份参考讲义的原图。
- **自定义组卷与一键开卷**：自控沿用原配比，电机学和电分参考各自 2025 秋回忆卷，按题型、章节及分值抽题。自定义筛选与一键开卷各用自己的范围。
- **逐题训练**：答案默认折叠，选择题即时判分，答错自动收入错题库；主观题提供草稿与计时。各入口揭晓答案后同时显示参考踩分点，供练习自查。
- **错题与进度**：错因标签、复盘笔记、掌握进度、JSON 导入 / 导出备份。
- **历年原卷**：集中查看带原始出处的试卷题目与附图。
- **多科目架构**：新增《电机学》7 章与《电力系统分析》6 章，按各自课程大纲、课件和考试要求组织题库与考纲；学习记录按科目隔离。
- **克制的档案界面**：曜石黑、暖纸与绯红为主色，辅以坐标网格与分层阅读卡片。

## 踩分点自评与专项

展开答案，勾选做对的踩分点，再保存自评。保存后未勾选项计为待补强，并将题目加入错题库。统计使用每题最近一次保存的自评，未保存的题目不纳入统计。错题卡可填写补强笔记，并按待补强类别筛选。专项练习可选个人待补强题或全题库，并沿用章节和题型范围。备份包含自评及补强笔记。

## 纯离线公式与本地数据

KaTeX 及其字体、自动渲染脚本均随项目保存在 `vendor/`，题目公式不依赖 CDN 或在线公式服务。题库、样式、图标和应用逻辑均随客户端或 PWA 一同分发。

Windows 安装版与免安装版共用 WebView2 学习数据。Android App、PWA 和 v1.3.2 及更早的 Edge 窗口各自保存进度。迁移时在源客户端的「备份」导出 JSON，再在目标客户端导入，可转移错题、草稿、掌握进度和组卷偏好。

## Windows 安装版

1. 运行对应发行版的 `Babylon_v<版本>_Windows_Setup.exe`。默认按当前用户安装，创建开始菜单入口，可选创建桌面快捷方式。
2. 程序使用 Microsoft Edge WebView2。安装版与免安装版均可拖动导航品牌区或空白区，双击可在最大化和还原间切换。
3. 后续版本覆盖安装即可。通过 Windows「已安装的应用」卸载时，学习记录仍保存在当前用户的 `%LOCALAPPDATA%\HIT-StudyHub` 下。
4. 如需读取 v1.3.2 以前的进度，可运行旧版客户端，或用 `--legacy-window` 打开旧版 Edge 应用窗口，在「备份」中导出 JSON。

## Android 离线 App

Android 8.0 及以上可安装发行版的 APK。首次从旧版升级需手动覆盖安装。支持更新功能的版本可在「关于与更新」中检查新版、下载 APK，并在 Android 系统界面确认安装。题库和公式随 APK 离线使用。参见 [Android 构建说明](android/README.md)。

## 手机网页与 PWA

1. 将项目静态资源部署到 HTTPS，首次联网打开页面，等待题库、公式字体和附图缓存完成。
2. iPhone 在 Safari 中使用「分享 → 添加到主屏幕」，并打开「作为网页 App 打开」。Android 也可从支持安装 PWA 的浏览器菜单添加。
3. 选项靠页面竖向滚动浏览，超长公式可在卡片内单独横滑。题号栏支持左右滑动。
4. 新版本完成缓存后，关闭所有旧版页面再打开。也可在「关于与更新」中手动检查网页更新。

## 多科目扩展

1. 在 `data/` 中新增科目题库，并按现有结构挂到 `window.SUBJECT_BANKS`：

   ```js
   window.SUBJECT_BANKS = window.SUBJECT_BANKS || {};
   window.SUBJECT_BANKS["signals_systems"] = {
     meta: { subjectId: "signals_systems", totalQuestions: 0 },
     chapters: [],
     questions: []
   };
   ```

2. 在 `data/subjects.js` 的 `window.SUBJECT_REGISTRY` 中登记科目 `id`、`name`、`dataFile` 与默认排除章节，并将 `status` 设为 `ready`。
3. 在 `index.html` 登记新增脚本，然后运行共享构建。PWA 缓存和安装包资源清单随构建一并更新。

每题沿用现有的章节、题型、知识点、题面、答案、解析、来源与附图字段即可复用刷题、组卷和错题功能。

## 本地构建

共享构建需要 Python 3.11+ 和 esbuild 0.25.12。更新 `release-config.json` 后，在项目根目录生成 Web 产物。Windows 打包另需 PyInstaller、pywebview、Pillow 与 Inno Setup 6。

```powershell
npm install --global esbuild@0.25.12
python tools/build_web.py
python -m pip install "PyInstaller==6.22.3" "pywebview==6.1" Pillow
.\installer\build_windows.ps1
```

Windows 安装包与免安装版写入 `dist/`。脚本可用 `-Iscc` 指定 Inno Setup 编译器。

修改共享业务代码时编辑 `web/`，重新生成根目录的 `app.js` 和 `sw.js`。用 `python tools/build_web.py --check`、`node --test tools/web.test.mjs` 和 `python -m unittest discover -s tools` 验证。两端安装包生成并通过验收后，运行 `python tools/build_web.py --release dist` 生成 Web 更新包与发布清单。GitHub Release 使用与清单一致的版本标签，上传全部产物后再公开。

## 项目结构

```text
index.html             页面结构与弹窗
styles.css             Obsidian Editorial 与档案视觉样式
web/                   共享科目、进度、组卷、页面组件和更新接口
app.js                 共享 Web 入口的生成产物，供旧版 Windows 等客户端加载
desktop_launcher.py    Windows 本地服务与独立窗口启动器
installer/             Windows 安装脚本与构建入口
android/               Android 应用工程与构建说明
manifest.json          PWA 品牌与安装信息
sw.js                  从共享资源清单生成的离线缓存入口
assets/                应用图标与原卷图示
vendor/                本地 KaTeX 运行资源
data/subjects.js       应用配置与科目注册表
data/auto_control.js   自动控制原理 372 题主数据
data/chapter_guides.js 九章题型路线与知识点补充
data/scoring.js        参考踩分点整理逻辑
data/bank.js           兼容题库数据
```

巴比伦只在检查更新、执行在线更新或打开外部仓库链接时主动联网；日常刷题与公式渲染不需要网络。

## 知识页图示来源

以下原图由讲义 PDF 直接裁切。裁切框坐标单位为 PDF 点，原点在纸张左上角，顺序为左、上、右、下。导出倍率均为 2.5。

| 图示 | PDF 原件与页码 | 裁切框 |
| --- | --- | --- |
| Nyquist 轮廓与映射 | 《自动控制理论_初学者分题型精讲与分步作图_校订定稿.pdf》第 43 页，图 5–1 | `(47, 257, 548, 439)` |
| 稳定裕度与 Bode 图三频段 | 《自动控制原理_精简视觉重构版.pdf》第 5 页，图 4 | `(87, 138, 499, 288)` |
