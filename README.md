# 巴比伦 · BABYLON

**BABYLON // ARCHIVE · v1.3.1**

面向哈尔滨工业大学（HIT / HITSZ）本科学习与 801 考研备考的离线刷题档案。当前完整收录《自动控制原理》372 题，支持 Windows 绿色客户端、手机 PWA、离线 KaTeX 公式、错题复盘、组卷模考和多科目扩展。

- 仓库：https://github.com/backspace37564-oss/HIT-StudyHub
- 网页版 / 手机 PWA：https://backspace37564-oss.github.io/HIT-StudyHub/
- Windows 下载：在 [Releases](https://github.com/backspace37564-oss/HIT-StudyHub/releases) 获取 `Babylon_v1.3.1_Windows.exe`

## 题库范围与答案来源

当前题库共 **9 章、372 题**，每题均有答案、解析与来源标注。覆盖选择题 61 题、填空题 56 题、简答题 20 题、计算分析题 166 题、作图与设计题 69 题。

题目来自已整理的 2022–2024 年 HIT 801 考研真题公开节选、2020 春本科《自动控制理论(2)》期末、2019–2025 年本部 / 深圳本科期中期末试题、历年试题汇编、课件例题、教材习题与作业资料。具体出处以每题的 `sourceFile`、来源标签和题面记录为准，不用汇编名称替代原始出处。

答案并非全部来自官方标准答案，系统按来源逐题区分：

| 答案类型 | 数量 | 说明 |
| --- | ---: | --- |
| 原题答案 | 177 | 原卷附带答案、原课件例题解答或原教材习题解答 |
| 学生解答 | 59 | 原卷配套学生解答，明确标注为非官方 |
| AI 推导 | 136 | 原资料未附答案时提供的推导解析，需结合教材复核 |

刷题页会显示对应答案来源，便于判断依据并安排复核。

## 核心功能

- **章节考纲**：按 9 章查看考纲、核心公式、知识点与对应题目。
- **自定义组卷**：按章节、题型、题量与计算量筛选；支持顺序刷题、随机组卷和标准模考预设。
- **逐题训练**：答案默认折叠，选择题即时判分，答错自动收入错题库；主观题提供草稿与计时。
- **错题与进度**：错因标签、复盘笔记、掌握进度、JSON 导入 / 导出备份。
- **历年原卷**：集中查看带原始出处的试卷题目与附图。
- **多科目架构**：预留《信号与系统》《电路与电子技术》《工程数学》等科目槽位。
- **克制的档案界面**：曜石黑、暖纸与绯红为主色，辅以极细节点编号、坐标网格与少量冰蓝状态标识。

## 纯离线公式与本地数据

KaTeX 及其字体、自动渲染脚本均随项目保存在 `vendor/`，题目公式不依赖 CDN 或在线公式服务。题库、样式、图标和应用逻辑均随客户端或 PWA 一同分发。

用户进度保存在浏览器本地存储中，`STORAGE_KEY` 固定为 `hit_studyhub_state_v2`，本次更名与升级不会迁移或清空既有错题本、草稿和组卷偏好。跨设备转移或重大更新前，仍建议在「备份」中导出 JSON。

## Windows 一键客户端

1. 下载并双击 `Babylon_v1.3.1_Windows.exe`；本地打包文件名为 `巴比伦.exe`。
2. 无需安装 Python、Node.js 或其他运行环境，程序会启动本地服务并打开独立应用窗口。
3. 点击右上角版本号，在「关于与更新」中检查新版本；确认后可一键同步最新题库和界面。
4. 在线更新只同步网页资源，不主动清空本地学习记录。更新前建议先导出备份。

## 手机 PWA

1. 使用手机浏览器打开 https://backspace37564-oss.github.io/HIT-StudyHub/ 。
2. iOS 在 Safari 中选择「分享 → 添加到主屏幕」；Android 在浏览器菜单中选择「安装应用」或「添加到主屏幕」。
3. 首次需联网完整打开页面，让 Service Worker 缓存应用资源；之后可从主屏幕启动并离线刷题，公式仍由本地 KaTeX 渲染。
4. 联网打开新版页面后，缓存会按版本更新。PWA 与 Windows 客户端的进度各自保存在本机，可通过 JSON 备份转移。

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
3. 在 `index.html` 和 `sw.js` 中登记新增数据文件，重新构建客户端或发布 Pages。

每题沿用现有的章节、题型、知识点、题面、答案、解析、来源与附图字段即可复用刷题、组卷和错题功能。

## 本地构建

安装 Python 3.11+、PyInstaller 和 Pillow 后，在项目根目录执行：

```powershell
python -m PyInstaller --noconfirm --onefile --windowed --name "巴比伦" --icon "assets/app.ico" --add-data "index.html;." --add-data "styles.css;." --add-data "app.js;." --add-data "manifest.json;." --add-data "sw.js;." --add-data "data;data" --add-data "assets;assets" --add-data "vendor;vendor" desktop_launcher.py
```

构建产物位于 `dist/巴比伦.exe`。用于 GitHub Release 的英文副本命名为 `dist/Babylon_v1.3.1_Windows.exe`。

## 项目结构

```text
index.html             页面结构与弹窗
styles.css             Obsidian Editorial 与档案视觉样式
app.js                 刷题、组卷、错题、备份和更新逻辑
desktop_launcher.py    Windows 本地服务与独立窗口启动器
manifest.json          PWA 品牌与安装信息
sw.js                  离线缓存
assets/                应用图标与原卷图示
vendor/                本地 KaTeX 运行资源
data/subjects.js       应用配置与科目注册表
data/auto_control.js   自动控制原理 372 题主数据
data/bank.js           兼容题库数据
```

巴比伦只在检查更新、执行在线更新或打开外部仓库链接时主动联网；日常刷题与公式渲染不需要网络。
