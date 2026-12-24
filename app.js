// Generated from web/main.mjs by tools/build_web.py
(() => {
  // web/subject-courses.mjs
  var courses = [
    { id: "tm", name: "理论力学 F", units: "5 章", lines: "从画受力图到虚位移", examples: 22, papers: 8 },
    { id: "ph", name: "大学物理 B2", units: "4 篇", lines: "振动波动、光学、热学与量子", examples: 31, papers: 19 }
  ];
  var courseHomes = courses.map(({ id, name }) => ["assets/" + id + "study/index.html", name]);
  function courseChoices() {
    const rows = courses.map(({ id, name, units, lines, examples, papers }, n) => {
      const [url] = courseHomes[n];
      return `<article class="course-choice" data-course-choice="${id}">
      <div class="subject-card-head"><h4>${name}</h4><span>${units} · ${examples} 组例题</span></div>
      <p>${lines}</p>
      <div class="course-links">
        <a class="enter-course" href="${url}" aria-label="进入${name}">进入课程 <span aria-hidden="true">→</span></a>
        <a href="${url}#learn" aria-label="${name} 从零学或续看">从零学</a>
        <a href="${url}#plan" aria-label="${name} 每日安排">每日安排</a>
        <a href="${url}#mock" aria-label="${name} ${papers} 题整卷训练">整卷</a>
      </div>
    </article>`;
    });
    return `<div class="course-choices" role="group" aria-label="独立课程">${rows.join("")}</div>`;
  }

  // web/electric-study.mjs
  var powerHome = "assets/psstudy/index.html";
  var readerHome = "assets/emstudy/index.html";
  var filename = "电机学_平板版_分值与视频详解.pdf";
  var pdfUrl = "assets/course-library/em-161.pdf?title=" + encodeURIComponent(filename);
  var chapters = {
    ch1: ["T-1", "t06", "变压器原理", "两章合计约 25%", "中等"],
    ch2: ["T-2", "t10", "变压器运行", "两章合计约 25%", "中等"],
    ch3: ["D-1", "d03", "直流电机", "约 25%", "中等"],
    ch4: ["W-1", "a01", "交流绕组", "约 10%", "较易"],
    ch5: ["I-1", "i01", "感应电机", "约 25%", "偏难"],
    ch6: ["S-1", "s05", "同步电机", "约 15%", "偏难"],
    ch7: ["K-1", "x02", "特种电机", "暂不单列", "较易"]
  };
  function renderElectricStudy(panel, android, subject, chapterId) {
    if (!panel) return;
    panel.setAttribute("aria-label", "期末速通课程");
    if (subject === "power_system_analysis") {
      const i = /^ch[1-6]$/.test(chapterId) ? Number(chapterId.slice(2)) - 1 : 0;
      const name = ["元件与标幺制", "潮流与导纳矩阵", "调频与调压", "三相短路与暂态", "序网与不对称短路", "稳定性"][i];
      panel.hidden = false;
      panel.classList.add("em-active");
      panel.innerHTML = `<div class="em-intro"><b>电分速通</b><span>${name} · 初学从第 1 段开始，复习用群卷视频</span></div>
      <div class="em-entry-actions">
        <a class="em-start" id="psLearn" href="${powerHome}#learn">从零学</a>
        <a id="psPlan" href="${powerHome}#plan">两天安排</a>
        <a id="psRush" href="${powerHome}#rush">群卷视频</a>
        <a id="emOpen" href="${powerHome}">六章总览</a>
        <a id="psVideo" href="${powerHome}#v-${i}-0">原章视频</a>
        <a id="psQuestion" href="${powerHome}#q-${i}-0">例题带学</a>
        <a id="psFormula" href="${powerHome}#f-${i}">公式自测</a>
        <a id="psExam" href="${powerHome}#exam">闭卷小测</a>
      </div>`;
      return;
    }
    const electric = subject === "electric_machines";
    const [part, exercise, title, share, level] = chapters[chapterId] || chapters.ch1;
    panel.hidden = false;
    panel.classList.toggle("em-active", electric);
    const hint = electric ? title + " · 卷面预估" + share + " · 得分" + level : "七章视频、例题详解与闭卷练习";
    panel.innerHTML = `<div class="em-intro"><b>电机学速通</b><span>${hint}</span></div>
    <div class="em-entry-actions">
      <a class="em-start" id="emOpen" href="${readerHome}">七章总览</a>
      ${electric ? `<a id="emVideo" href="${readerHome}#${part}">本章视频</a>
        <a id="emQuestion" href="${readerHome}#quiz-${exercise}">先练 ${exercise.toUpperCase()}</a>
        <a id="emExport" href="${pdfUrl}" ${android ? "" : 'download="' + filename + '"'}>保存 PDF</a>` : ""}
    </div>`;
  }
  function bindElectricStudy(panel, android) {
    if (!panel || android) return;
    let frame, layer, previousFocus, historyEntry = false;
    const readerPath = new URL(readerHome, location.href);
    const plainPath = new URL("plain.html", readerPath);
    const psPath = new URL(powerHome, location.href);
    const finalPaths = new Map(courseHomes.map(([u, title]) => [new URL(u, location.href).pathname, title]));
    const allowed = (url) => url.origin === readerPath.origin && [readerPath.pathname, plainPath.pathname, psPath.pathname, ...finalPaths.keys()].includes(url.pathname);
    const body = document.body;
    const host = document.querySelector(".main-container");
    const topbar = document.querySelector(".topbar");
    const locked = [];
    function updateInset() {
      if (!layer) return;
      const height = body.classList.contains("native-window") ? topbar?.getBoundingClientRect().bottom : 0;
      layer.style.top = Math.max(0, height || 0) + "px";
    }
    function dismiss(back = true) {
      if (!layer) return;
      window.removeEventListener("resize", updateInset);
      window.removeEventListener("pywebviewready", updateInset);
      layer.remove();
      layer = frame = null;
      body.classList.remove("em-reading");
      while (locked.length) locked.pop().removeAttribute("inert");
      previousFocus?.focus({ preventScroll: true });
      previousFocus = null;
      if (back && historyEntry && history.state?.babylonStudy) history.back();
      historyEntry = false;
    }
    function onKey(event) {
      if (!frame || event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      event.stopPropagation();
      if (!frame.contentWindow?.babylonReaderBack?.()) dismiss();
    }
    function frameReady() {
      const child = frame?.contentDocument;
      const exit = child?.getElementById("bbReturn");
      if (!exit || !allowed(new URL(child.URL))) return;
      if (finalPaths.has(new URL(child.URL).pathname)) exit.textContent = "返回选科";
      layer.querySelector(".em-load").hidden = true;
      const save = child.getElementById("bbExport");
      if (save) save.download = filename;
      child.addEventListener("keydown", onKey);
      child.addEventListener("click", (event) => {
        const anchor = event.target.closest?.("a[href]");
        if (!anchor || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if (anchor === exit) {
          event.preventDefault();
          dismiss();
          return;
        }
        const link = new URL(anchor.href);
        if (allowed(link)) {
          event.preventDefault();
          frame.contentWindow.location.replace(link.href);
        }
      });
      frame.focus({ preventScroll: true });
    }
    function open(anchor) {
      if (layer) return;
      previousFocus = anchor;
      layer = document.createElement("div");
      layer.className = "em-reader";
      layer.setAttribute("role", "dialog");
      layer.setAttribute("aria-modal", "true");
      const sourcePicker = anchor.closest("#subjectModal");
      const path = new URL(anchor.href).pathname;
      const power = path === psPath.pathname;
      const finalTitle = finalPaths.get(path);
      layer.setAttribute("aria-label", finalTitle || (power ? "电分速通" : "电机学速通"));
      layer.innerHTML = `<div class="em-load"><button type="button">返回题库</button>
      <a target="_blank" rel="noopener" href="${anchor.href}">单独打开讲义</a>
      ${power || finalTitle ? "" : `<a href="${pdfUrl}" download="${filename}">保存 PDF</a>`}</div>`;
      layer.querySelector("button").addEventListener("click", () => dismiss());
      frame = document.createElement("iframe");
      frame.title = finalTitle || (power ? "电分速通 · 六章视频与练习" : "电机学速通 · 七章视频与练习");
      frame.referrerPolicy = "no-referrer";
      frame.addEventListener("load", frameReady);
      frame.src = anchor.href;
      layer.append(frame);
      body.classList.add("em-reading");
      for (const el of sourcePicker ? [sourcePicker] : [host, ...topbar.querySelectorAll(".subject-switcher-btn, nav, .topbar-actions")]) {
        if (el && !el.hasAttribute("inert")) {
          el.setAttribute("inert", "");
          locked.push(el);
        }
      }
      try {
        history.pushState({ babylonStudy: true }, "", location.href);
        historyEntry = true;
      } catch {
        historyEntry = false;
      }
      updateInset();
      body.append(layer);
      window.addEventListener("resize", updateInset);
      window.addEventListener("pywebviewready", updateInset);
      layer.querySelector("button").focus({ preventScroll: true });
    }
    const handleOpen = (event) => {
      const anchor = event.target.closest?.("a[href]");
      if (!anchor || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !allowed(new URL(anchor.href))) return;
      event.preventDefault();
      open(anchor);
    };
    panel.addEventListener("click", handleOpen);
    document.getElementById("subjectModalBody")?.addEventListener("click", handleOpen);
    document.addEventListener("keydown", onKey, true);
    window.addEventListener("popstate", () => dismiss(false));
  }

  // web/chapter-view.mjs
  function escHtml(str) {
    return String(str ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function renderSteps(steps) {
    return `<ol class="study-steps">${steps.map((step) => `<li>${escHtml(step)}</li>`).join("")}</ol>`;
  }
  function renderChapterGuide(panel, guide, figures, { openLightbox, renderMath, examFocus }) {
    panel.hidden = !guide;
    if (!guide) {
      panel.replaceChildren();
      return;
    }
    panel.innerHTML = `
    <div class="guide-header">
      <h3 class="oe-subhead">题型与解题路线</h3>
      <p>${escHtml(guide.focus)}</p>
      ${examFocus ? `<p><strong>期末题提示</strong> ${escHtml(examFocus)}</p>` : ""}
    </div>
    <div class="guide-workflows">
      ${(guide.workflows || []).map((workflow) => `
        <details class="guide-workflow">
          <summary>${escHtml(workflow.title)}</summary>
          ${renderSteps(workflow.steps)}
          ${workflow.pitfall ? `<p class="kp-pitfall"><strong>易错点</strong> ${escHtml(workflow.pitfall)}</p>` : ""}
        </details>
      `).join("")}
    </div>
    ${figures.length ? `
      <details class="guide-figures">
        <summary>原图对照</summary>
        <div class="guide-figure-grid">
          ${figures.map((figure) => `
            <figure>
              <button type="button" class="guide-figure-button" aria-label="放大${escHtml(figure.title)}"
                      data-zoom-src="${figure.src}" data-zoom-cap="${escHtml(figure.title)}">
                <img src="${figure.src}" alt="${escHtml(figure.title)}" loading="lazy">
              </button>
              <figcaption>${escHtml(figure.credit)}</figcaption>
            </figure>
          `).join("")}
        </div>
      </details>
    ` : ""}
    ${guide.sources?.length ? `<p class="guide-source">${guide.sources.map(escHtml).join("　·　")}</p>` : ""}
  `;
    panel.querySelectorAll(".guide-figure-button").forEach((btn) => {
      btn.addEventListener("click", () => openLightbox(btn.dataset.zoomSrc, btn.dataset.zoomCap));
    });
    renderMath(panel);
  }

  // web/library-view.mjs
  function renderPapers(grid, questions, masteredIds, startPracticeSession) {
    const groups = /* @__PURE__ */ Object.create(null);
    questions.forEach((q) => {
      const key = q.paperGroup || q.source.split(" ")[0] || "其他真题";
      if (!groups[key]) groups[key] = [];
      groups[key].push(q);
    });
    grid.innerHTML = Object.entries(groups).map(([paperName, qs]) => {
      const types = {};
      qs.forEach((q) => {
        types[q.type] = (types[q.type] || 0) + 1;
      });
      const typeSummary = Object.entries(types).map(([t, c]) => `${t} ${c}`).join(" · ");
      const mastered = qs.filter((q) => masteredIds[q.id]).length;
      const aiCnt = qs.filter((q) => q.answerSourceType === "ai").length;
      const examSelection = qs.some((q) => q.examRef);
      const originalPractice = qs.every((q) => q.sourceCategory === "深圳卷型原创练习");
      const sourceLabel = originalPractice ? "深圳卷型 · 原创练习" : examSelection ? "回忆资料或公开预览 · 校勘解析" : aiCnt === qs.length ? "全套 AI 推导解析" : aiCnt === 0 ? "原题/学生配套答案" : `含 ${aiCnt} 题 AI 补解`;
      return `
      <div class="paper-card">
        <h3>${escHtml(paperName)}</h3>
        <div class="muted-text num">${examSelection ? "已收录" : "共"} <strong>${qs.length}</strong> 题 · 已掌握 ${mastered} 题 · ${sourceLabel}</div>
        <div style="font-family:var(--oe-font-sans);font-size:0.8rem;color:var(--oe-slate);">${escHtml(typeSummary)}</div>
        <div style="margin-top:auto;padding-top:8px;">
          <button class="btn btn-sm btn-primary btn-run-paper" data-paper="${escHtml(paperName)}">${examSelection ? "按收录顺序练习" : "整卷顺序刷题"}</button>
        </div>
      </div>
    `;
    }).join("");
    grid.querySelectorAll(".btn-run-paper").forEach((btn) => {
      btn.addEventListener("click", () => {
        const qs = groups[btn.dataset.paper] || [];
        const mode = qs.every((q) => q.sourceCategory === "深圳卷型原创练习") ? "原创练习" : qs.some((q) => q.examRef) ? "试题选编" : "原卷模式";
        startPracticeSession(qs.map((q) => q.id), `${mode} · ${btn.dataset.paper}`);
      });
    });
  }
  function renderCourseLibrary(container, resources = [], isAndroid = false) {
    container.classList.toggle("hidden", resources.length === 0);
    const groups = /* @__PURE__ */ new Map();
    for (const resource of resources) {
      if (!groups.has(resource.category)) groups.set(resource.category, []);
      groups.get(resource.category).push(resource);
    }
    container.innerHTML = resources.length ? `<h2>课程资料</h2>
    <div class="papers-grid">${Array.from(groups, ([category, items]) => `
      <div class="paper-card"><h3>${escHtml(category)}</h3><ul>
        ${items.map(({ title, path, pages, external, source, license }) => {
      const href = pages && isAndroid ? `${path}?title=${encodeURIComponent(title + ".pdf")}` : path;
      return `<li><a href="${escHtml(href)}">${escHtml(title)}</a>${pages ? ` · PDF ${pages} 页` : external ? " · 原站" : ""}${source ? ` · <a href="${escHtml(source)}">来源</a> · <a href="assets/course-library/CC-BY-NC-SA-4.0.txt">${escHtml(license)}</a>` : ""}</li>`;
    }).join("")}
      </ul></div>`).join("")}</div>` : "";
  }
  function renderWrongList(container, list, totalWrong, { buildBrowseCardHtml, bindBrowseCardEvents, renderMath }) {
    if (!list.length) {
      container.innerHTML = `<div class="empty-state">${totalWrong ? "当前筛选条件下无匹配错题。" : "错题库为空。在刷题或浏览题库时点击「加入错题库 / 标为错题」即可自动收录。"}</div>`;
      return;
    }
    container.innerHTML = list.map((q, i) => buildBrowseCardHtml(q, i + 1, true)).join("");
    bindBrowseCardEvents(container);
    renderMath(container);
  }

  // web/update-platform.mjs
  var delay = () => new Promise((resolve) => setTimeout(resolve, 350));
  async function desktopFailure(response) {
    let detail;
    try {
      detail = (await response.json())?.error;
    } catch {
      return "";
    }
    if (typeof detail !== "string") return "";
    if (detail.includes("标签与发布清单不一致")) return "版本标签与 Windows 发布清单尚未同步，请稍后重试。";
    if (/timed? ?out|超时/i.test(detail)) return "读取 Windows 发布清单超时，请检查网络后重试。";
    if (/HTTP Error (403|429)\b/.test(detail)) return "GitHub 暂时限制了版本查询，请稍后重试。";
    if (/HTTP Error 404\b/.test(detail)) return "暂未找到 Windows 发布清单（HTTP 404），请稍后重试。";
    if (/证书|CERTIFICATE_VERIFY_FAILED/i.test(detail)) return "无法验证更新服务的证书，请检查系统时间和网络。";
    return "";
  }
  async function checkUpdate({ isAndroid, isDesktop, owner, repo, protocol = globalThis.location?.protocol }) {
    if (isAndroid) {
      const bridge = window.BabylonUpdater;
      if (!bridge) throw new Error("Android 更新服务不可用，请从 GitHub 下载新版。");
      bridge.checkUpdate();
      for (let attempt = 0; attempt < 100; attempt++) {
        await delay();
        const result = JSON.parse(bridge.snapshot());
        if (result.status === "error") throw new Error(result.message);
        if (result.status === "available" || result.status === "current") return result;
      }
      throw new Error("检查更新超时，请稍后重试。");
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), isDesktop ? 35e3 : 12e3);
    const hosted = !isDesktop && (protocol === "https:" || protocol === "http:");
    const useGitHub = !isDesktop && !hosted;
    const url = isDesktop ? "/api/check-update" : hosted ? "./data/web-release.json" : `https://api.github.com/repos/${owner}/${repo}/releases/latest`;
    try {
      const response = await fetch(url, {
        signal: controller.signal,
        cache: "no-store",
        headers: { Accept: useGitHub ? "application/vnd.github+json" : "application/json" }
      });
      if (useGitHub && [403, 429].includes(response.status)) {
        throw new Error("GitHub 暂时限制了版本查询，请稍后重试。");
      }
      if (!response.ok) {
        const reason = isDesktop && await desktopFailure(response);
        const label = isDesktop ? "Windows 发布清单" : hosted ? "网页版本清单" : "GitHub 版本信息";
        throw new Error(reason || `暂时无法读取${label}（HTTP ${response.status}），请检查网络后重试。`);
      }
      const data = await response.json();
      if (hosted && (!Array.isArray(data?.files) || !["index.html", "app.js", "sw.js"].every((file) => data.files.includes(file)))) {
        throw new Error("网页版本清单不完整，请稍后重试。");
      }
      const version = isDesktop ? data?.latestVersion : hosted ? data.version : data?.tag_name;
      if (typeof version !== "string" || !/^v?\d{1,6}\.\d{1,6}\.\d{1,6}$/i.test(version)) {
        throw new Error("发布信息缺少有效版本号，请稍后重试。");
      }
      return {
        latestVersion: version.replace(/^v/i, ""),
        currentVersion: isDesktop ? data.currentVersion : void 0,
        notes: isDesktop ? data.notes || "" : hosted ? "" : data.body || ""
      };
    } catch (error) {
      if (controller.signal.aborted) throw new Error("检查更新超时，请稍后重试。");
      if (error instanceof SyntaxError) throw new Error("无法解析发布信息，请稍后重试。");
      if (error instanceof TypeError) throw new Error("未能连接更新服务，请检查网络后重试。");
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }
  async function applyUpdate({ isAndroid, isDesktop }, onStatus) {
    if (isAndroid) {
      const bridge = window.BabylonUpdater;
      if (!bridge) throw new Error("Android 更新服务不可用。");
      bridge.applyUpdate();
      while (true) {
        await delay();
        const result = JSON.parse(bridge.snapshot());
        if (result.message) onStatus(result.message);
        if (result.status === "error") throw new Error(result.message);
        if (result.status === "available" || result.status === "current") return result.message;
        if (result.status === "idle") throw new Error("更新状态已重置，请重新检查版本。");
      }
    }
    if (isDesktop) {
      onStatus("正在下载并校验 Windows 更新包…");
      const response = await fetch("/api/do-update", {
        method: "POST",
        headers: { "X-Babylon-Update": "1" }
      });
      const result = await response.json();
      if (!result.ok) throw new Error(result.error || "Windows 更新失败。");
      setTimeout(() => location.reload(), 500);
      return result.message || "更新完成，即将刷新。";
    }
    onStatus("正在检查网页版本…");
    const registration = await navigator.serviceWorker?.getRegistration();
    if (!registration) {
      location.reload();
      return "";
    }
    if (!registration.waiting) await registration.update();
    const worker = registration.waiting || registration.installing;
    if (!worker) return "暂未发现新的网页缓存。若站点刚刚更新，请稍后重试。";
    return new Promise((resolve, reject) => {
      const controllerChanged = () => location.reload();
      const activate = () => {
        if (worker.state === "installed") worker.postMessage("activate-babylon-update");
        if (worker.state === "activated") {
          worker.removeEventListener("statechange", activate);
          resolve("网页资源已更新。");
        }
        if (worker.state === "redundant") {
          navigator.serviceWorker.removeEventListener("controllerchange", controllerChanged);
          worker.removeEventListener("statechange", activate);
          reject(new Error("网页更新失败，请稍后重试。"));
        }
      };
      navigator.serviceWorker.addEventListener("controllerchange", controllerChanged, { once: true });
      worker.addEventListener("statechange", activate);
      activate();
    });
  }

  // web/subjects.mjs
  function openSubject(registry, banks, id, fallback) {
    const subject = registry.find((item) => item.id === id && item.status === "ready") || registry[0];
    const bank = banks[subject?.id] || fallback || { chapters: [], questions: [], meta: {} };
    return {
      subject,
      bank,
      chapterMap: Object.fromEntries(bank.chapters.map((chapter) => [chapter.id, chapter])),
      questionMap: Object.fromEntries(bank.questions.map((question) => [question.id, question]))
    };
  }

  // web/quiz.mjs
  var QUESTION_TYPES = ["选择题", "填空题", "简答题", "计算分析题", "作图与设计题"];
  function questionTypesFor(subjectId) {
    return subjectId === "electric_machines" ? ["判断题", ...QUESTION_TYPES] : QUESTION_TYPES;
  }
  var BIG_TYPES = /* @__PURE__ */ new Set(["计算分析题", "作图与设计题", "简答题"]);
  function selectedSourceCategories(prefs) {
    const value = prefs?.srcCat;
    if (Array.isArray(value)) return [...new Set(value.filter((item) => typeof item === "string" && item && item !== "all"))];
    return typeof value === "string" && value && value !== "all" ? [value] : [];
  }
  function toggleSource(value, category) {
    if (category === "all") return "all";
    const selected = new Set(selectedSourceCategories({ srcCat: value }));
    if (selected.has(category)) selected.delete(category);
    else selected.add(category);
    return selected.size ? [...selected] : "all";
  }
  function hasPracticed(state, id) {
    return Boolean(state.attempted?.[id] || state.scoringReviews?.[id] || state.mastered[id] || state.wrong[id]);
  }
  function getEligiblePoolForType(questions, prefs, state, typeName) {
    const selChSet = new Set(prefs.selChapters);
    const sourceCategories = selectedSourceCategories(prefs);
    return questions.filter((q) => {
      if (q.type !== typeName) return false;
      if (!selChSet.has(q.chapterId)) return false;
      if (sourceCategories.length && !sourceCategories.includes(q.sourceCategory || "本科真题")) return false;
      if (prefs.ansSrc !== "all" && (q.answerSourceType || "original") !== prefs.ansSrc) return false;
      if (prefs.diff !== "all" && String(q.difficulty) !== prefs.diff) return false;
      if (prefs.pool === "wrong_only" && !state.wrong[q.id]) return false;
      if (prefs.bigCalcLoad !== "all" && BIG_TYPES.has(q.type)) {
        if (q.calcLoad !== prefs.bigCalcLoad) return false;
      }
      return true;
    });
  }
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function pickFromPool(pool, count, poolMode, state) {
    if (!count || !pool.length) return [];
    let ordered;
    if (poolMode === "unseen_first") {
      const unseen = shuffle(pool.filter((q) => !hasPracticed(state, q.id)));
      const seen = shuffle(pool.filter((q) => hasPracticed(state, q.id)));
      ordered = [...unseen, ...seen];
    } else {
      ordered = shuffle(pool);
    }
    return ordered.slice(0, Math.min(count, ordered.length));
  }
  function matchesKnowledgePoint(q, name, guide) {
    const names = [name, ...guide?.points?.[name]?.aliases || []];
    const normalize = (value) => value.toLowerCase().replace(/\s+/g, "").replace(/梅森/g, "梅逊");
    const terms = names.map(normalize);
    const stem = normalize(q.stem);
    return terms.some((term) => stem.includes(term) || (q.knowledgePoints || []).some((label) => {
      const tag = normalize(label);
      return tag && (tag.includes(term) || term.includes(tag));
    }));
  }
  function filterChapterQuestions(questions, ui, state, guide) {
    const kw = ui.chSearch.trim().toLowerCase();
    const sources = selectedSourceCategories({ srcCat: ui.chSourceCat });
    return questions.filter((q) => {
      if (q.chapterId !== ui.activeChapterId) return false;
      if (ui.activeKp && !matchesKnowledgePoint(q, ui.activeKp, guide)) return false;
      if (ui.chType !== "all" && q.type !== ui.chType) return false;
      if (sources.length && !sources.includes(q.sourceCategory || "本科真题")) return false;
      if (ui.chAnsSrc !== "all" && (q.answerSourceType || "original") !== ui.chAnsSrc) return false;
      if (ui.chCalcLoad !== "all" && q.calcLoad !== ui.chCalcLoad) return false;
      if (ui.chDiff !== "all" && String(q.difficulty) !== ui.chDiff) return false;
      if (ui.chStatus === "unseen" && hasPracticed(state, q.id)) return false;
      if (ui.chStatus === "mastered" && !state.mastered[q.id]) return false;
      if (ui.chStatus === "wrong" && !state.wrong[q.id]) return false;
      if (kw) {
        const hay = `${q.id} ${q.stem} ${(q.knowledgePoints || []).join(" ")} ${q.source} ${q.type} ${q.answerSourceLabel || ""}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }

  // web/practice.mjs
  function newPractice(ids, title, paper = null) {
    return {
      ids: [...ids],
      title,
      paper,
      idx: 0,
      seconds: 0,
      paused: false,
      selectedOpt: {},
      revealed: {},
      peeked: {},
      selfCheck: {},
      flagged: {},
      checklistDrafts: {}
    };
  }
  function answerKey(question) {
    if (!question?.options?.length) return null;
    const letter = /^([A-Z])(?:$|[、.．\s])/i.exec(question.answer?.trim())?.[1].toUpperCase();
    return letter && letter.charCodeAt(0) - 65 < question.options.length ? letter : null;
  }
  var isRecord = (value) => value && typeof value === "object" && !Array.isArray(value);
  var validSeconds = (n) => Number.isSafeInteger(n) && n >= 0;
  function restorePractice(raw, bank) {
    if (!isRecord(raw) || !Array.isArray(raw.ids) || !raw.ids.length) return null;
    const questions = new Map(bank.questions.map((q) => [q.id, q]));
    const ids = [...new Set(raw.ids.filter((id) => questions.has(id)))];
    if (!ids.length) return null;
    const s = newPractice(ids, typeof raw.title === "string" && raw.title.trim() ? raw.title.slice(0, 200) : "上次练习");
    const cursor = validSeconds(raw.idx) ? Math.min(raw.idx, raw.ids.length - 1) : 0;
    const nextId = raw.ids.slice(cursor).find((id) => questions.has(id));
    s.idx = nextId ? ids.indexOf(nextId) : ids.length - 1;
    s.seconds = validSeconds(raw.seconds) ? raw.seconds : 0;
    s.paused = raw.paused === true;
    for (const id of ids) {
      const q = questions.get(id);
      const choice = raw.selectedOpt?.[id];
      if (answerKey(q)) {
        if (raw.peeked?.[id] === true) s.peeked[id] = true;
        else if (typeof choice === "string" && /^[A-Z]$/.test(choice) && choice.charCodeAt(0) - 65 < q.options.length) {
          s.selectedOpt[id] = choice;
        }
      } else if (["correct", "wrong"].includes(raw.selfCheck?.[id])) {
        s.selfCheck[id] = raw.selfCheck[id];
      }
      if (raw.revealed?.[id] === true) {
        s.revealed[id] = true;
        if (answerKey(q) && !s.selectedOpt[id]) s.peeked[id] = true;
      }
      if (raw.flagged?.[id] === true) s.flagged[id] = true;
      if (Array.isArray(raw.checklistDrafts?.[id])) s.checklistDrafts[id] = raw.checklistDrafts[id].slice();
    }
    const paper = raw.paper;
    if (ids.length === raw.ids.length && isRecord(paper?.points) && Number.isFinite(paper.minutes) && paper.minutes > 0 && ids.every((id) => Number.isFinite(paper.points[id]) && paper.points[id] > 0)) {
      s.paper = { minutes: paper.minutes, points: Object.fromEntries(ids.map((id) => [id, paper.points[id]])) };
    }
    return s;
  }
  function resultFor(session, question) {
    const id = question.id;
    const key = answerKey(question);
    if (!key) return session.selfCheck[id] || "unanswered";
    if (session.peeked[id]) return "viewed";
    if (!session.selectedOpt[id]) return "unanswered";
    return session.selectedOpt[id] === key ? "correct" : "wrong";
  }
  function summarizePractice(session, questions) {
    const correct = [], wrong = [], pending = [], flagged = [];
    let objective = 0, objectiveCorrect = 0, viewed = 0;
    for (const id of session.ids) {
      const q = questions[id];
      const result = resultFor(session, q);
      if (session.flagged[id]) flagged.push(id);
      if (result === "unanswered" || result === "viewed") {
        pending.push(id);
        if (result === "viewed") viewed++;
        continue;
      }
      (result === "correct" ? correct : wrong).push(id);
      if (answerKey(q)) {
        objective++;
        if (result === "correct") objectiveCorrect++;
      }
    }
    return {
      correct,
      wrong,
      pending,
      flagged,
      objective,
      objectiveCorrect,
      viewed,
      answered: correct.length + wrong.length
    };
  }
  function recordAttempt(state, id, correct, now = Date.now()) {
    state.attempted[id] = now;
    if (!correct && !state.wrong[id]) state.wrong[id] = { addedAt: now, tag: "", note: "" };
    const entry = state.wrong[id];
    if (!entry) return;
    if (!correct) {
      entry.streak = 0;
      entry.dueAt = now;
      return;
    }
    if (entry.dueAt > now) return;
    const days = [1, 3, 7, 14];
    const stage = Math.min(entry.streak || 0, days.length - 1);
    entry.streak = stage + 1;
    const due = new Date(now);
    due.setDate(due.getDate() + days[stage]);
    due.setHours(0, 0, 0, 0);
    entry.dueAt = due.getTime();
  }
  function dueForReview(entry, now = Date.now()) {
    return Boolean(entry) && (!entry.dueAt || entry.dueAt <= now);
  }
  function dueQuestionIds(questions, wrong, now = Date.now()) {
    const order = (id) => wrong[id].dueAt || wrong[id].addedAt || 0;
    return questions.map((q) => q.id).filter((id) => dueForReview(wrong[id], now)).sort((a, b) => order(a) - order(b));
  }
  function filterWrongQuestions(questions, wrong, filters, hasMissedCategory, now = Date.now()) {
    const { chapter, type, tag, category, dueOnly, keyword } = filters;
    const term = keyword.trim().toLowerCase();
    return questions.filter((q) => {
      const entry = wrong[q.id];
      if (!entry || chapter !== "all" && chapter !== q.chapterId || type !== "all" && type !== q.type) return false;
      if (dueOnly && !dueForReview(entry, now)) return false;
      if (tag !== "all" && (entry.tag || "untagged") !== tag) return false;
      if (category !== "all" && !hasMissedCategory(q, category)) return false;
      if (!term) return true;
      return [q.id, q.stem, q.source, entry.note, entry.strengthening, ...q.knowledgePoints || []].join(" ").toLowerCase().includes(term);
    }).sort((a, b) => (wrong[b.id].addedAt || 0) - (wrong[a.id].addedAt || 0));
  }

  // web/mock-exams.mjs
  var section = (type, scores, chapters2 = [], types = [type]) => ({
    type,
    types,
    scores,
    chapters: chapters2
  });
  var emLong = ["计算分析题", "作图与设计题"];
  var psAnalysis = ["简答题", "作图与设计题"];
  var shortcuts = (objective, big, scratch) => ({ objective, big, scratch });
  var profiles = {
    auto_control: {
      label: "自控标准模考",
      summary: "10 选择 + 6 大题",
      sections: [
        section("选择题", Array(10).fill(null)),
        section("计算分析题", Array(4).fill(null)),
        section("作图与设计题", Array(2).fill(null))
      ],
      ...shortcuts({ 选择题: 15, 填空题: 10 }, { 计算分析题: 4, 作图与设计题: 2 }, "传递函数、关键步骤或自测结论")
    },
    electric_machines: {
      label: "电机学期末模考",
      summary: "15 判断 + 10 选择 + 6 大题",
      evidence: "参考哈工大（深圳）2025 秋回忆卷。120 分钟，100 分。大题覆盖变压器、直流、绕组、感应和同步电机。第 7 章留作专项。",
      chapterFocus: [
        "空载与短路试验常连成大题。先判试验侧，再区分串联励磁模型和并联导纳模型。",
        "先把铭牌线量换成相量，再判同名端和联结组。并列运行还要核对电压比、短路阻抗和相位。",
        "先判发电或电动，再写电枢电流和电势方程。额定轴端转矩与电磁转矩分开计算。",
        "按槽数、极数和相数确定槽电角度与每极每相槽数。单线圈电势与相绕组电势分开求。",
        "先列气隙功率、转子铜耗和轴功率，再计算转矩、转差率和效率。串阻起动需判断是否超过最优电阻。",
        "凸极机计算先用交轴电抗确定电势方向，再把直交轴电抗差的影响沿电势方向补回。",
        "实验和特种电机单独练习。深圳 2025 秋回忆卷的大题结构未单列本章。"
      ],
      minutes: 120,
      sections: [
        section("判断题", Array(15).fill(1)),
        section("选择题", Array(10).fill(1.5)),
        section("计算分析题", [12, 12, 14, 6, 12, 14], [["ch1", "ch2"], ["ch3"], ["ch4"], ["ch4"], ["ch5"], ["ch6"]], emLong)
      ],
      ...shortcuts({ 判断题: 15, 选择题: 10 }, { 计算分析题: 5, 作图与设计题: 1 }, "每相等效参数、功率流向或相量关系")
    },
    power_system_analysis: {
      label: "电分期末模考",
      summary: "6 选择 + 6 填空 + 6 分析 + 3 计算",
      evidence: "参考哈工大（深圳）2025 秋回忆卷。120 分钟，100 分。多空原题按独立作答单元改编，模考分值为选 12、填 14、分析 44、计算 30。",
      chapterFocus: [
        "三绕组变压器先核对每对短路试验的容量口径，再从三对等值量拆分各绕组参数。",
        "潮流题常把算法选择与节点导纳矩阵分开考。开断支路后减去原贡献，低压高电阻网络优先考虑完整牛顿法。",
        "区分一次调频有差、二次调频改给定。计算时满载机组在增负荷方向无上调余量，调节系数须折到同一系统基准。",
        "三相短路先完成容量和电压基准换算；同步机分析题要说明 Park 变换后哪些耦合成为常系数。",
        "先按变压器接线及接地方式画零序网，再按故障类型接序网。故障点电流与线路首端电流分开算。",
        "静态稳定看小扰动回复，暂态稳定看大扰动后的同步。进入减速区与转速回到同步值是两个时刻。"
      ],
      minutes: 120,
      sections: [
        section("选择题", Array(6).fill(2)),
        section("填空题", [2, 1, 1, 3, 3, 4]),
        section("简答题", [6, 8, 8, 8, 8, 6], [["ch3"], ["ch6"], ["ch4"], ["ch3"], ["ch3"], ["ch5"]], psAnalysis),
        section("计算分析题", [6, 8, 16], [["ch3"], ["ch2"], ["ch5"]])
      ],
      ...shortcuts({ 选择题: 6, 填空题: 6 }, { 简答题: 4, 计算分析题: 3, 作图与设计题: 1 }, "标幺基准、潮流方程、序网连接或关键步骤")
    }
  };
  var shenzhen2024 = {
    electric_machines: {
      ...profiles.electric_machines,
      label: "电机学 · 深圳 2024 秋卷型",
      summary: "10 判断 + 10 选择 + 6 大题",
      evidence: "参考深圳 2024 秋回忆卷，判断 10 分、选择 20 分、大题 70 分。大题分题赋分采用本应用练习配比。",
      sections: [
        section("判断题", Array(10).fill(1)),
        section("选择题", Array(10).fill(2)),
        profiles.electric_machines.sections[2]
      ]
    },
    power_system_analysis: {
      ...profiles.power_system_analysis,
      label: "电分 · 深圳 2024 秋卷型",
      summary: "5 选择 + 3 填空组 + 5 分析 + 4 计算",
      evidence: "参考深圳 2024 秋回忆卷及补充解析，选择 10 分、填空 10 分、分析 36 分、计算 44 分。填空按练习配分组卷。",
      sections: [
        section("选择题", Array(5).fill(2)),
        section("填空题", [3, 1, 6]),
        section("简答题", [9, 6, 8, 6, 7], [["ch6"], ["ch3"], ["ch3"], ["ch5"], ["ch2"]], psAnalysis),
        section("计算分析题", [7, 8, 13, 16], [["ch1"], ["ch4"], ["ch5"], ["ch5"]])
      ]
    }
  };
  function mockProfile(subjectId, year = 2025) {
    return year === 2024 && shenzhen2024[subjectId] || profiles[subjectId] || profiles.auto_control;
  }
  function mockTypeCounts(profile) {
    return Object.fromEntries(profile.sections.map(({ type, scores }) => [type, scores.length]));
  }
  function assembleMock(profile, questions, chapterIds) {
    const selected = new Set(chapterIds);
    const available = shuffle(questions.filter((q) => selected.has(q.chapterId) && !q.mockExcluded && (!q.needsFigure || q.figureImg)));
    const slots = profile.sections.flatMap((part) => part.scores.map((points, index) => ({
      type: part.type,
      points,
      chapters: part.chapters[index],
      pool: available.filter((q) => part.types.includes(q.type) && (!part.chapters[index] || part.chapters[index].includes(q.chapterId)))
    })));
    const used = /* @__PURE__ */ new Map();
    const assigned = [];
    function assign(index, visited) {
      for (const question of slots[index].pool) {
        const group = question.mockGroup || question.id;
        if (visited.has(group)) continue;
        visited.add(group);
        if (!used.has(group) || assign(used.get(group), visited)) {
          used.set(group, index);
          assigned[index] = question.id;
          return true;
        }
      }
      return false;
    }
    for (const { index } of slots.map((slot, index2) => ({ index: index2, size: slot.pool.length })).sort((a, b) => a.size - b.size)) {
      if (!assign(index, /* @__PURE__ */ new Set())) {
        const slot = slots[index];
        return { error: `题库暂不足以组满：${slot.type}${slot.chapters ? `（${slot.chapters.join(" / ")}）` : ""}。` };
      }
    }
    return { ids: assigned, points: Object.fromEntries(assigned.map((id, i) => [id, slots[i].points])) };
  }

  // web/state.mjs
  var STORAGE_KEY = "hit_studyhub_state_v2";
  var RECOVERY_KEY = STORAGE_KEY + "_recovery";
  var legacyKey = "hit_control_bank_state_v1";
  var emptyState = () => ({ activeSubjectId: "auto_control", bySubject: {} });
  function readState(raw) {
    if (raw == null) return emptyState();
    const data = parseBackup(raw);
    if (!data.bySubject) return { activeSubjectId: "auto_control", bySubject: { auto_control: data } };
    return { activeSubjectId: data.activeSubjectId || "auto_control", bySubject: data.bySubject };
  }
  function openProgress(getStorage) {
    let storage, previous, raw;
    const progress = {
      state: emptyState(),
      error: "",
      recovery: null,
      archive: null,
      commit(next, restoring = false) {
        if (progress.recovery !== null && !restoring) return false;
        try {
          if (!storage || previous === void 0) throw new Error("Storage unavailable");
          if (storage.getItem(STORAGE_KEY) !== previous) {
            progress.error = "conflict";
            return false;
          }
          const serialized = JSON.stringify(next);
          if (progress.recovery !== null && restoring) {
            storage.setItem(RECOVERY_KEY, progress.recovery);
            progress.archive = progress.recovery;
          }
          if (previous !== serialized) storage.setItem(STORAGE_KEY, serialized);
          previous = serialized;
          progress.state = next;
          progress.error = "";
          progress.recovery = null;
          return true;
        } catch {
          progress.error = "write";
          return false;
        }
      }
    };
    try {
      storage = getStorage();
      previous = storage.getItem(STORAGE_KEY);
      raw = previous ?? storage.getItem(legacyKey);
      progress.archive = storage.getItem(RECOVERY_KEY) ?? null;
    } catch {
      previous = void 0;
      progress.error = "read";
      return progress;
    }
    try {
      progress.state = readState(raw);
    } catch {
      progress.error = "invalid";
      progress.recovery = raw;
    }
    return progress;
  }
  function getDefaultBuilderPrefs(activeSubject, BANK) {
    const excluded = new Set(activeSubject?.defaultExcludedChapters || ["ch7", "ch9"]);
    return {
      selChapters: BANK.chapters.map((c) => c.id).filter((id) => !excluded.has(id)),
      typeCounts: Object.fromEntries(questionTypesFor(activeSubject?.id).map((type) => [
        type,
        mockTypeCounts(mockProfile(activeSubject?.id))[type] || 0
      ])),
      orderMode: "by_type",
      bigCalcLoad: "all",
      ansSrc: "all",
      srcCat: "all",
      diff: "all",
      pool: "all"
    };
  }
  function isPlainRecord(value) {
    return !!value && typeof value === "object" && !Array.isArray(value);
  }
  var validKey = (key) => key && !["__proto__", "prototype", "constructor"].includes(key);
  var timestamp = (n) => Number.isSafeInteger(n) && n >= 0 && n <= 864e13;
  var strings = (items) => Array.isArray(items) && items.every((item) => typeof item === "string");
  var optional = (value, validate) => value === void 0 || validate(value);
  function validMap(value, check) {
    return isPlainRecord(value) && Object.entries(value).every(([key, item]) => validKey(key) && check(item));
  }
  function validPractice(value) {
    return isPlainRecord(value) && strings(value.ids) && value.ids.length > 0 && value.ids.every(validKey) && new Set(value.ids).size === value.ids.length && typeof value.title === "string" && timestamp(value.idx) && value.idx < value.ids.length && timestamp(value.seconds) && typeof value.paused === "boolean" && optional(value.checklistDrafts, (drafts) => validMap(drafts, strings)) && validMap(value.selectedOpt, (item) => typeof item === "string" && /^[A-Z]$/.test(item)) && validMap(value.selfCheck, (item) => ["correct", "wrong"].includes(item)) && ["revealed", "peeked", "flagged"].every((key) => validMap(value[key], (item) => typeof item === "boolean")) && (value.paper == null || isPlainRecord(value.paper) && optional(value.paper.minutes, Number.isFinite) && validMap(value.paper.points, (item) => item === null || Number.isFinite(item)));
  }
  function validSubject(value) {
    if (!isPlainRecord(value)) return false;
    const validators = {
      mastered: (n) => n === true || timestamp(n),
      attempted: timestamp,
      drafts: (item) => typeof item === "string",
      wrong: (item) => isPlainRecord(item) && optional(item.addedAt, timestamp) && optional(item.dueAt, timestamp) && optional(item.streak, (n) => Number.isInteger(n) && n >= 0 && n <= 4) && ["tag", "note", "strengthening"].every((key) => optional(item[key], (field) => typeof field === "string")),
      scoringReviews: (item) => isPlainRecord(item) && (strings(item.assessed) && strings(item.passed) && item.passed.every((text) => item.assessed.includes(text)) || Number.isFinite(item.earned) && !("assessed" in item) && !("passed" in item))
    };
    if (!Object.keys(validators).some((key) => key in value) && !isPlainRecord(value.builderPrefs) && !value.practice) return false;
    if (Object.entries(validators).some(([name, check]) => !optional(value[name], (map) => validMap(map, check)))) return false;
    const prefs = value.builderPrefs;
    if (prefs != null && (!isPlainRecord(prefs) || !optional(prefs.selChapters, strings) || !optional(prefs.srcCat, (src) => typeof src === "string" || strings(src)) || !optional(prefs.typeCounts, (counts) => validMap(counts, (n) => timestamp(n) || typeof n === "string" && /^\d+$/.test(n))))) return false;
    return value.practice == null || validPractice(value.practice);
  }
  function parseBackup(text) {
    const data = JSON.parse(text);
    if (!isPlainRecord(data)) throw new Error("Invalid backup root");
    if (data.bySubject !== void 0) {
      if (!validMap(data.bySubject, validSubject) || !Object.keys(data.bySubject).length) throw new Error("Invalid subject state");
    } else if (!validSubject(data)) {
      throw new Error("Invalid progress data");
    }
    return data;
  }
  function backupSections(parsed, currentId, banks) {
    if (!banks) return parsed.bySubject || { [currentId]: parsed };
    const idsBySubject = Object.entries(banks).map(([sid, bank]) => [sid, new Set(bank.questions.map((q) => q.id))]);
    const sections = {};
    for (const [sid, data] of Object.entries(parsed.bySubject || { [currentId]: parsed })) {
      const keys = ["wrong", "mastered", "drafts", "attempted", "scoringReviews"].flatMap((key) => Object.keys(data[key] || {})).concat(data.practice?.ids || []);
      let choices = idsBySubject;
      for (const id of keys) {
        const owners = idsBySubject.filter(([, ids]) => ids.has(id));
        if (owners.length) choices = choices.filter((item) => owners.includes(item));
      }
      const target = !parsed.bySubject && choices.length === 1 ? choices[0][0] : sid;
      if (!choices.some(([id]) => id === target)) throw new Error("Inconsistent backup subject");
      sections[target] = data;
    }
    return sections;
  }
  function importBackup(text, rootState, subject, bank, banks) {
    const imported = backupSections(parseBackup(text), subject.id, banks);
    const candidate = {
      activeSubjectId: subject.id,
      bySubject: { ...rootState.bySubject, ...imported }
    };
    if (imported[subject.id]) ensureSubjectState(candidate, subject.id, subject, bank);
    return candidate;
  }
  function normalizeBuilderPrefs(rawPrefs, activeSubject, BANK) {
    const defaults = getDefaultBuilderPrefs(activeSubject, BANK);
    const raw = isPlainRecord(rawPrefs) ? rawPrefs : {};
    const prefs = { ...defaults, ...raw };
    const validChapterIds = new Set(BANK.chapters.map((c) => c.id));
    prefs.selChapters = Array.isArray(raw.selChapters) ? [...new Set(raw.selChapters.filter((id) => validChapterIds.has(id)))] : defaults.selChapters;
    const rawCounts = isPlainRecord(raw.typeCounts) ? raw.typeCounts : {};
    prefs.typeCounts = Object.fromEntries(questionTypesFor(activeSubject?.id).map((t) => [
      t,
      Math.min(9999, Math.max(0, parseInt(rawCounts[t] ?? defaults.typeCounts[t], 10) || 0))
    ]));
    const allowedValues = {
      orderMode: ["by_type", "random"],
      bigCalcLoad: ["all", "light", "medium", "heavy"],
      ansSrc: ["all", "original", "student", "ai"],
      diff: ["all", "1", "2", "3", "4", "5"],
      pool: ["all", "unseen_first", "wrong_only"]
    };
    Object.entries(allowedValues).forEach(([key, values]) => {
      if (!values.includes(prefs[key])) prefs[key] = defaults[key];
    });
    if (prefs.diff !== "all" && !BANK.questions.some((q) => String(q.difficulty) === prefs.diff)) prefs.diff = "all";
    const validSourceCategories = new Set(BANK.questions.map((q) => q.sourceCategory || "本科真题"));
    if (Array.isArray(prefs.srcCat)) {
      prefs.srcCat = [...new Set(prefs.srcCat.filter((value) => validSourceCategories.has(value)))];
      if (!prefs.srcCat.length) prefs.srcCat = "all";
    } else if (prefs.srcCat !== "all" && !validSourceCategories.has(prefs.srcCat)) {
      prefs.srcCat = "all";
    }
    return prefs;
  }
  function ensureSubjectState(rootState, sid, activeSubject, BANK) {
    if (!isPlainRecord(rootState.bySubject)) rootState.bySubject = {};
    const existing = rootState.bySubject[sid];
    const s = isPlainRecord(existing) ? existing : {};
    rootState.bySubject[sid] = s;
    if (!isPlainRecord(s.mastered)) s.mastered = {};
    if (!isPlainRecord(s.attempted)) s.attempted = {};
    if (s.practice) s.practice = restorePractice(s.practice, BANK);
    if (!isPlainRecord(s.wrong)) s.wrong = {};
    if (!isPlainRecord(s.drafts)) s.drafts = {};
    if (!isPlainRecord(s.scoringReviews)) s.scoringReviews = {};
    s.builderPrefs = normalizeBuilderPrefs(s.builderPrefs, activeSubject, BANK);
    return s;
  }

  // web/study-view.mjs
  var labels = { correct: "答对", wrong: "答错", unanswered: "未答", viewed: "已看答案" };
  var icons = { correct: "✓", wrong: "×", unanswered: "", viewed: "阅" };
  function formatTime(seconds) {
    return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  }
  function reviewLabel(entry) {
    if (dueForReview(entry)) return "待复习";
    const date = new Date(entry.dueAt);
    return `${date.getMonth() + 1} 月 ${date.getDate()} 日复习`;
  }
  var sourceNames = {
    "课程大纲与课件整理": "大纲与课件整理",
    "考研真题公开节选": "801 考研",
    "平时作业精选": "HITSZ 作业",
    "深圳卷型原创练习": "深圳原创练习"
  };
  function renderSources(row, questions, value) {
    const sources = ["all", ...new Set(questions.map((q) => q.sourceCategory || "本科真题"))];
    const selected = new Set(selectedSourceCategories({ srcCat: value }));
    if (row.dataset.options !== JSON.stringify(sources)) {
      row.dataset.options = JSON.stringify(sources);
      row.innerHTML = sources.map((name) => `<button type="button" class="chip" data-srccat="${escHtml(name)}"
      title="${escHtml(name === "all" ? "不限制题源" : name)}">${escHtml(name === "all" ? "全部" : sourceNames[name] || name)}</button>`).join("");
    }
    for (const button of row.children) {
      const name = button.dataset.srccat;
      const active = name === "all" ? !selected.size : selected.has(name);
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    }
  }
  function renderShelf(panel, state, bank, map, view, inSession, actions) {
    const resume = state.practice;
    const due = dueQuestionIds(bank.questions, state.wrong);
    const showDue = due.length && view === "chapters";
    const visible = !inSession && (resume || showDue);
    panel.classList.toggle("hidden", !visible);
    if (!visible) {
      panel.replaceChildren();
      return;
    }
    const stats = resume && summarizePractice(resume, map);
    panel.innerHTML = `
    ${resume ? `<div class="shelf-progress">
      <div class="shelf-copy">
        <span class="shelf-kicker">上次练习 · 第 ${resume.idx + 1} / ${resume.ids.length} 题</span>
        <strong>${escHtml(resume.title)}</strong>
        <span>已答 ${stats.answered} 题 · 标记 ${stats.flagged.length} 题 · 用时 ${formatTime(resume.seconds)}</span>
      </div>
      <div class="shelf-actions">
        <button class="btn btn-sm btn-primary" id="btnResumePractice">继续练习 →</button>
        <button class="link-btn" id="btnDiscardPractice">放弃本轮</button>
      </div>
    </div>` : ""}
    ${showDue ? `<div class="shelf-review">
      <span class="shelf-kicker">错题复习</span>
      <strong>${due.length} 道已到期</strong>
      <button class="link-btn" id="btnShelfReview">开始复习 →</button>
    </div>` : ""}`;
    panel.querySelector("#btnResumePractice")?.addEventListener("click", actions.resume);
    panel.querySelector("#btnDiscardPractice")?.addEventListener("click", actions.discard);
    panel.querySelector("#btnShelfReview")?.addEventListener("click", actions.review);
  }
  function renderNavigator(session, questions) {
    const { idx, ids } = session;
    const stats = summarizePractice(session, questions);
    const points = session.paper?.points[ids[idx]];
    document.getElementById("runnerProgressText").textContent = `${idx + 1} / ${ids.length}` + (points != null ? ` · ${points} 分` : "");
    document.getElementById("runnerProgressBar").style.width = `${stats.answered / ids.length * 100}%`;
    document.getElementById("runnerTally").textContent = `已答 ${stats.answered} · 未答 ${stats.pending.length} · 标记 ${stats.flagged.length}`;
    for (const [buttonId, list] of [["btnNextPending", stats.pending], ["btnNextFlagged", stats.flagged]]) {
      document.getElementById(buttonId).disabled = !list.some((id) => id !== ids[idx]);
    }
    const dots = document.getElementById("runnerDots");
    const focused = dots.contains(document.activeElement);
    if (dots.children.length !== ids.length) {
      dots.innerHTML = ids.map((_, i) => `<button type="button" data-dot="${i}">${i + 1}</button>`).join("");
    }
    ids.forEach((id, i) => {
      const result = resultFor(session, questions[id]);
      const label = `第 ${i + 1} 题，${labels[result]}${session.flagged[id] ? "，已标记" : ""}`;
      const button = dots.children[i];
      button.className = `dot-btn ${result}${idx === i ? " current" : ""}${session.flagged[id] ? " flagged" : ""}`;
      button.title = label;
      button.setAttribute("aria-label", label);
      button.dataset.symbol = icons[result];
      button.setAttribute("aria-current", String(i === idx));
      button.tabIndex = i === idx ? 0 : -1;
    });
    const activeDot = dots.children[idx];
    if (focused) activeDot.focus({ preventScroll: true });
    if (dots.scrollWidth > dots.clientWidth) {
      dots.scrollLeft += activeDot.getBoundingClientRect().left - dots.getBoundingClientRect().left - (dots.clientWidth - activeDot.offsetWidth) / 2;
    }
  }
  function renderSummary(panel, session, stats, actions) {
    const { correct, wrong, pending, objective, objectiveCorrect, viewed, answered, flagged } = stats;
    const retry = [
      ["btnRetrySessionWrong", "重练错题", wrong, "本轮错题复刷"],
      ["btnRetryPending", "补做未答", pending, "本轮未答补练"],
      ["btnRetryFlags", "重练标记", flagged, "本轮标记复练"]
    ].filter(([, , list]) => list.length);
    const percent = objective ? Math.round(100 * objectiveCorrect / objective) + "%" : "—";
    panel.innerHTML = `
    <span class="oe-eyebrow">SESSION COMPLETE · 本轮结算</span>
    <h2>${escHtml(session.title)}</h2>
    <p>共 ${session.ids.length} 题 · 已答 ${answered} 题 · 用时 ${formatTime(session.seconds)}</p>
    <div class="summary-stats">
      <div class="stat-box"><div class="stat-val">${correct.length}</div><div class="stat-lbl">本轮答对</div></div>
      <div class="stat-box"><div class="stat-val">${wrong.length}</div><div class="stat-lbl">本轮答错</div></div>
      <div class="stat-box"><div class="stat-val">${pending.length}</div><div class="stat-lbl">未答或未自评</div></div>
      <div class="stat-box"><div class="stat-val">${percent}</div><div class="stat-lbl">客观题正确率</div></div>
    </div>
    <p class="summary-note">${objective ? `客观题独立答对 ${objectiveCorrect} / ${objective} 题。` : "暂无独立作答的客观题。"}
      ${answered > objective ? `主观题按自评统计，答对 ${correct.length - objectiveCorrect} / ${answered - objective} 题。` : ""}
      ${viewed ? `先看答案的 ${viewed} 题计入未答。` : ""}历史标记不影响本轮统计。</p>
    <div class="summary-actions">
      ${retry.map(([id, label, list]) => `<button class="btn btn-crimson" id="${id}">${label} · ${list.length} 题</button>`).join("")}
      <button class="btn btn-outline-dark" id="btnBackToBuilder">返回自定义组卷</button>
      <button class="btn btn-outline-dark" id="btnGoWrongBook">前往错题库</button>
    </div>`;
    for (const [id, , list, title] of retry) {
      panel.querySelector("#" + id).addEventListener("click", () => actions.retry(list, title));
    }
    panel.querySelector("#btnBackToBuilder").addEventListener("click", actions.back);
    panel.querySelector("#btnGoWrongBook").addEventListener("click", actions.wrong);
    panel.focus({ preventScroll: true });
  }

  // web/main.mjs
  (() => {
    "use strict";
    const ERROR_TAGS = ["概念混淆", "公式遗忘", "计算粗心", "判据/法则用错", "作图不规范"];
    const CALC_LABELS = { light: "轻计算", medium: "中等计算", heavy: "重计算" };
    const ANS_SRC_SHORT = { original: "原题答案", student: "学生解答", ai: "AI 推导" };
    const CHAPTER_GUIDES = window.CHAPTER_GUIDES || {};
    const SUBJECT_GUIDES = window.SUBJECT_GUIDES || {};
    const FREQUENCY_FIGURES = [
      {
        src: "assets/knowledge/nyquist-path.png",
        title: "Nyquist 轮廓与映射",
        credit: "《初学者分题型精讲与分步作图》PDF 第 43 页 · 图 5–1"
      },
      {
        src: "assets/knowledge/frequency-margins.png",
        title: "稳定裕度与 Bode 图三频段",
        credit: "《精简视觉重构版》PDF 第 5 页 · 图 4"
      }
    ];
    const APP_CONFIG = window.APP_CONFIG || {
      appName: "巴比伦",
      appSubtitle: "BABYLON // ARCHIVE",
      version: "1.9.16",
      githubOwner: "backspace37564-oss",
      githubRepo: "HIT-StudyHub",
      author: "backspace37564-oss"
    };
    const SUBJECTS = window.SUBJECT_REGISTRY || [];
    const SUBJECT_BANKS = window.SUBJECT_BANKS || {};
    let toastTimer = null;
    let toastHideTimer = null;
    let toastRevision = 0;
    const modalTimers = /* @__PURE__ */ new Map();
    const modalFocus = /* @__PURE__ */ new Map();
    const modalStack = [];
    const isAndroidApp = navigator.userAgent.includes("BabylonAndroid/");
    let runtime = { isDesktopHost: false, latestRelease: null };
    const progress = openProgress(() => window.localStorage);
    let rootState = progress.state;
    let saveTimer = null;
    let pendingImport = null;
    let importRevision = 0;
    let pendingAction = null;
    let calendarTimer = null;
    let reviewDay = (/* @__PURE__ */ new Date()).toDateString();
    let timerId = null;
    let lastTick = null;
    let elapsedRemainder = 0;
    let { subject: activeSubject, bank: BANK, chapterMap: CHAPTER_MAP, questionMap: QUESTION_MAP } = openSubject(SUBJECTS, SUBJECT_BANKS, rootState.activeSubjectId, window.HIT_BANK);
    const currentTypes = () => questionTypesFor(activeSubject.id);
    const currentMock = () => mockProfile(activeSubject.id);
    const normalizeSubjectState = () => ensureSubjectState(rootState, activeSubject.id, activeSubject, BANK);
    rootState.activeSubjectId = activeSubject.id;
    let state = normalizeSubjectState();
    function showStorageStatus() {
      const reasons = {
        invalid: "原学习记录无法读取，已保护原文件。当前改动仅在本次打开期间有效，请先导出原始记录。",
        read: "无法读取本机存储，本次练习暂时无法保存。请在退出前导出备份。",
        write: "写入本机存储失败，改动仅保留在当前页面。请导出备份并检查可用空间。",
        conflict: "其他窗口已修改进度。为避免覆盖，当前窗口已暂停写入，请先导出备份再刷新。"
      };
      document.getElementById("storageWarning").classList.toggle("hidden", !progress.error);
      document.getElementById("storageWarningText").textContent = reasons[progress.error] || "";
      document.getElementById("btnExportRecovery").classList.toggle("hidden", progress.recovery === null && progress.archive === null);
    }
    function saveState() {
      clearTimeout(saveTimer);
      saveTimer = null;
      const saved = progress.commit(rootState);
      updateWrongBadge();
      showStorageStatus();
      return saved;
    }
    function queueSave() {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(saveState, 250);
    }
    function confirmAction(title, message, label, action) {
      document.getElementById("confirmTitle").textContent = title;
      document.getElementById("confirmText").textContent = message;
      document.getElementById("confirmAction").textContent = label;
      pendingAction = action;
      setModalVisibility("confirmModal", true);
    }
    function refreshShelf() {
      renderShelf(document.getElementById("studyShelf"), state, BANK, QUESTION_MAP, ui.view, !!ui.session, {
        resume: () => enterPractice(state.practice),
        review: startDueReview,
        discard: () => confirmAction("放弃本轮练习？", "将清除本轮题序、作答和标记。草稿、笔记与错题记录会保留。", "放弃本轮", () => {
          delete state.practice;
          saveState();
          refreshShelf();
          showToast("已放弃本轮练习");
        })
      });
    }
    function startDueReview() {
      const due = dueQuestionIds(BANK.questions, state.wrong);
      if (due.length) startPracticeSession(due, "到期错题复习");
      else {
        refreshShelf();
        renderWrongView();
        showToast("目前没有到期的错题");
      }
    }
    let ui = {
      view: "chapters",
      activeChapterId: BANK.chapters[0]?.id || "ch1",
      activeKp: null,
      chType: "all",
      chSourceCat: "all",
      chAnsSrc: "all",
      chCalcLoad: "all",
      chDiff: "all",
      chStatus: "all",
      chSearch: "",
      kbCollapsed: false,
      chapterSidebarCollapsed: false,
      chapterSidebarMobileOpen: false,
      session: null
    };
    const chapterSidebarMedia = window.matchMedia("(max-width: 960px)");
    function syncChapterSidebar() {
      const layout = document.querySelector(".chapters-layout");
      const sidebar = document.getElementById("chapterSidebar");
      const scrim = document.getElementById("chapterSidebarScrim");
      const toggle = document.getElementById("btnToggleChapterSidebar");
      if (!layout || !sidebar || !scrim || !toggle) return;
      const mobile = chapterSidebarMedia.matches;
      const expanded = mobile ? ui.chapterSidebarMobileOpen : !ui.chapterSidebarCollapsed;
      layout.classList.toggle("sidebar-collapsed", !mobile && ui.chapterSidebarCollapsed);
      layout.classList.toggle("mobile-sidebar-open", mobile && ui.chapterSidebarMobileOpen);
      document.body.classList.toggle("chapter-sidebar-open", mobile && ui.chapterSidebarMobileOpen);
      sidebar.inert = mobile && !ui.chapterSidebarMobileOpen;
      sidebar.setAttribute("aria-hidden", String(mobile && !ui.chapterSidebarMobileOpen));
      scrim.classList.toggle("hidden", !(mobile && ui.chapterSidebarMobileOpen));
      toggle.setAttribute("aria-expanded", String(expanded));
      document.getElementById("chapterSidebarToggleText").textContent = mobile ? "考纲目录" : ui.chapterSidebarCollapsed ? "展开考纲" : "收起考纲";
      const activeChapter = CHAPTER_MAP[ui.activeChapterId];
      document.getElementById("currentChapterNavLabel").textContent = activeChapter ? `${String(activeChapter.num).padStart(2, "0")} · ${activeChapter.shortTitle}` : "";
    }
    function setMobileChapterSidebar(open, restoreFocus = false) {
      ui.chapterSidebarMobileOpen = !!open;
      syncChapterSidebar();
      if (open) {
        requestAnimationFrame(() => document.getElementById("btnCloseChapterSidebar")?.focus({ preventScroll: true }));
      } else if (restoreFocus && chapterSidebarMedia.matches) {
        document.getElementById("btnToggleChapterSidebar")?.focus({ preventScroll: true });
      }
    }
    function toggleChapterSidebar() {
      if (chapterSidebarMedia.matches) {
        setMobileChapterSidebar(!ui.chapterSidebarMobileOpen, true);
        return;
      }
      ui.chapterSidebarCollapsed = !ui.chapterSidebarCollapsed;
      syncChapterSidebar();
    }
    function renderMath(el) {
      if (!el || typeof window.renderMathInElement !== "function") return;
      try {
        window.renderMathInElement(el, {
          delimiters: [
            { left: "$$", right: "$$", display: true },
            { left: "$", right: "$", display: false },
            { left: "\\[", right: "\\]", display: true },
            { left: "\\(", right: "\\)", display: false }
          ],
          throwOnError: false,
          strict: false
        });
      } catch (e) {
      }
    }
    function showToast(msg) {
      const el = document.getElementById("toast");
      const revision = ++toastRevision;
      clearTimeout(toastTimer);
      clearTimeout(toastHideTimer);
      el.textContent = msg;
      el.classList.remove("hidden", "toast-leaving");
      void el.offsetWidth;
      el.classList.add("toast-visible");
      toastTimer = setTimeout(() => {
        if (revision !== toastRevision) return;
        el.classList.remove("toast-visible");
        el.classList.add("toast-leaving");
        toastHideTimer = setTimeout(() => {
          if (revision !== toastRevision) return;
          el.classList.add("hidden");
          el.classList.remove("toast-leaving");
        }, 220);
      }, 2300);
    }
    function syncModalIsolation() {
      const activeId = modalStack[modalStack.length - 1] || null;
      document.querySelectorAll(".modal").forEach((modal) => {
        modal.inert = modal.id !== activeId;
      });
      [...document.body.children].forEach((element) => {
        if (element.classList.contains("modal") || element.tagName === "SCRIPT") return;
        element.inert = Boolean(activeId);
      });
    }
    function setModalVisibility(id, visible) {
      const modal = document.getElementById(id);
      if (!modal) return;
      clearTimeout(modalTimers.get(id));
      if (visible) {
        if (!modalStack.includes(id)) modalFocus.set(id, document.activeElement);
        const stackIndex2 = modalStack.indexOf(id);
        if (stackIndex2 >= 0) modalStack.splice(stackIndex2, 1);
        modalStack.push(id);
        modal.inert = false;
        modal.setAttribute("aria-hidden", "false");
        modal.classList.remove("hidden", "modal-closing");
        syncModalIsolation();
        syncPracticeTimer();
        const focusTarget = modal.querySelector('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]');
        requestAnimationFrame(() => {
          if (modalStack[modalStack.length - 1] === id) focusTarget?.focus({ preventScroll: true });
        });
        return;
      }
      if (modal.classList.contains("hidden")) return;
      if (id === "confirmModal") pendingAction = null;
      if (id === "backupModal") resetImport();
      const stackIndex = modalStack.indexOf(id);
      if (stackIndex >= 0) modalStack.splice(stackIndex, 1);
      const previousFocus = modalFocus.get(id);
      modalFocus.delete(id);
      modal.inert = true;
      modal.setAttribute("aria-hidden", "true");
      modal.classList.add("modal-closing");
      syncModalIsolation();
      syncPracticeTimer();
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
      const delay2 = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 180;
      modalTimers.set(id, setTimeout(() => {
        modal.classList.add("hidden");
        modal.classList.remove("modal-closing");
        modalTimers.delete(id);
      }, delay2));
    }
    function resetPracticeAndRefreshCurrentView() {
      stopSessionTimer();
      ui.session = null;
      document.getElementById("runnerPanel").classList.add("hidden");
      document.getElementById("summaryPanel").classList.add("hidden");
      document.getElementById("builderPanel").classList.remove("hidden");
      switchView(ui.view);
    }
    function diffLabel(d) {
      return ["未分级", "基础", "中等", "拔高", "进阶", "挑战"][d] || "未分级";
    }
    function ansSrcPillClass(t) {
      if (t === "ai") return "pill-crimson";
      if (t === "student") return "pill-gold";
      return "pill-slate";
    }
    function ansSrcShort(q) {
      const t = q.answerSourceType || (q.hasOfficialAnswer ? "original" : "ai");
      return ANS_SRC_SHORT[t] || "原题答案";
    }
    function ansSrcFull(q) {
      if (q.answerSourceLabel) return q.answerSourceLabel;
      return q.hasOfficialAnswer ? "原题附带答案" : "AI 推导解析（原卷未附答案）";
    }
    function updateWrongBadge() {
      const cnt = Object.keys(state.wrong).filter((id) => QUESTION_MAP[id]).length;
      document.getElementById("navWrongCount").textContent = cnt;
      const mob = document.getElementById("mobWrongCount");
      if (mob) mob.textContent = cnt;
    }
    function switchView(viewName) {
      if (viewName !== "builder" && ui.session) suspendPractice();
      if (viewName !== "chapters") setMobileChapterSidebar(false);
      ui.view = viewName;
      document.querySelectorAll(".nav-tab, .m-nav-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.view === viewName);
      });
      document.querySelectorAll(".view-section").forEach((sec) => {
        sec.classList.toggle("active", sec.id === `view-${viewName}`);
      });
      if (viewName === "chapters") renderChapterView();
      if (viewName === "builder" && !ui.session) showBuilderPanel();
      if (viewName === "wrong") renderWrongView();
      if (viewName === "papers") renderPapersView();
      refreshShelf();
      updateRunnerLayout();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    function getChapterGuide(chapterId) {
      if (activeSubject.id === "auto_control") return CHAPTER_GUIDES[chapterId] || null;
      return SUBJECT_GUIDES[activeSubject.id]?.[chapterId] || null;
    }
    function renderChapterSidebar() {
      const container = document.getElementById("chapterNavList");
      document.getElementById("totalQCount").textContent = `${BANK.questions.length} 题`;
      container.innerHTML = BANK.chapters.map((ch) => {
        const qs = BANK.questions.filter((q) => q.chapterId === ch.id);
        const masteredCnt = qs.filter((q) => state.mastered[q.id]).length;
        const wrongCnt = qs.filter((q) => state.wrong[q.id]).length;
        const pct = qs.length ? Math.round(masteredCnt / qs.length * 100) : 0;
        const numStr = String(ch.num).padStart(2, "0");
        return `
        <button class="chapter-nav-item ${ch.id === ui.activeChapterId ? "active" : ""}" data-chid="${ch.id}">
          <div class="ch-nav-top">
            <span class="ch-nav-title"><span class="ch-nav-num">${numStr}</span>${escHtml(ch.shortTitle)}</span>
            <span class="ch-nav-cnt">${qs.length}${wrongCnt ? ` · <span style="color:var(--oe-crimson)">${wrongCnt}错</span>` : ""}</span>
          </div>
          <div class="ch-nav-bar"><div class="ch-nav-bar-fill" style="width:${pct}%"></div></div>
        </button>
      `;
      }).join("");
      container.querySelectorAll(".chapter-nav-item").forEach((btn) => {
        btn.addEventListener("click", () => {
          ui.activeChapterId = btn.dataset.chid;
          ui.activeKp = null;
          renderChapterView();
          if (chapterSidebarMedia.matches) setMobileChapterSidebar(false, true);
        });
      });
    }
    function renderChapterHeader() {
      renderChapterSidebar();
      const ch = CHAPTER_MAP[ui.activeChapterId];
      if (!ch) return;
      const chQs = BANK.questions.filter((q) => q.chapterId === ch.id);
      const masteredCnt = chQs.filter((q) => state.mastered[q.id]).length;
      const wrongCnt = chQs.filter((q) => state.wrong[q.id]).length;
      const origAnsCnt = chQs.filter((q) => (q.answerSourceType || "original") !== "ai").length;
      const numStr = String(ch.num).padStart(2, "0");
      document.getElementById("chapterHero").innerHTML = `
      <span class="hero-watermark" aria-hidden="true">${numStr}</span>
      <span class="hero-reticle" aria-hidden="true"></span>
      <div class="chapter-hero-copy">
        <span class="oe-eyebrow archive-eyebrow"><span class="archive-weight">${escHtml(ch.examWeight || "课程考点")}</span></span>
        <h2>${escHtml(ch.title)}</h2>
        <p>${escHtml(ch.summary)}</p>
      </div>
      <div class="hero-kpi-row">
        <div class="hero-kpi"><span class="hero-kpi-val">${chQs.length}</span><span class="hero-kpi-lbl">本章总题数</span></div>
        <div class="hero-kpi"><span class="hero-kpi-val">${origAnsCnt}</span><span class="hero-kpi-lbl">原题 / 学生解答</span></div>
        <div class="hero-kpi"><span class="hero-kpi-val">${masteredCnt}</span><span class="hero-kpi-lbl">已掌握</span></div>
        <div class="hero-kpi"><span class="hero-kpi-val" style="color:${wrongCnt ? "var(--oe-crimson-on-dark)" : "inherit"}">${wrongCnt}</span><span class="hero-kpi-lbl">错题待清</span></div>
      </div>
    `;
    }
    function renderChapterView() {
      renderElectricStudy(document.getElementById("emStudyEntry"), isAndroidApp, activeSubject.id, ui.activeChapterId);
      renderChapterHeader();
      const ch = CHAPTER_MAP[ui.activeChapterId];
      if (!ch) return;
      const chQs = BANK.questions.filter((q) => q.chapterId === ch.id);
      const guide = getChapterGuide(ch.id);
      const figures = activeSubject.id === "auto_control" && ch.id === "ch5" ? FREQUENCY_FIGURES : [];
      const chapterIndex = BANK.chapters.indexOf(ch);
      renderChapterGuide(document.getElementById("chapterGuide"), guide, figures, {
        openLightbox,
        renderMath,
        examFocus: currentMock().chapterFocus?.[chapterIndex]
      });
      document.getElementById("kpCountBadge").textContent = `${(ch.points || []).length} 项`;
      const quickNav = document.getElementById("kpQuickNav");
      quickNav.innerHTML = (ch.points || []).map((point, index) => `
      <button type="button" class="kp-quick-link" data-kp="${escHtml(point.name)}"
              aria-pressed="false" title="筛选“${escHtml(point.name)}”相关题目；再次点击取消">
        <span class="num">${String(index + 1).padStart(2, "0")}</span>${escHtml(point.name)}
      </button>
    `).join("");
      quickNav.querySelectorAll(".kp-quick-link").forEach((btn) => {
        btn.addEventListener("click", () => setChapterKnowledgePoint(btn.dataset.kp, true));
      });
      const kpGrid = document.getElementById("kpCardsGrid");
      kpGrid.classList.toggle("hidden", ui.kbCollapsed);
      kpGrid.innerHTML = (ch.points || []).map((point, pointIndex) => {
        const pt = { ...point, ...guide?.points?.[point.name] };
        const relatedCnt = chQs.filter((q) => matchesKnowledgePoint(q, point.name, guide)).length;
        const formulas = (pt.keyFormulas || []).map(
          (formula) => `<div class="kp-formula-item" tabindex="0">$$${escHtml(formula)}$$</div>`
        ).join("");
        return `
        <article id="kp-card-${ch.id}-${pointIndex}" class="kp-card tag-${escHtml(pt.tag || "高频")}" tabindex="-1">
          <div class="kp-card-head">
            <h4 class="kp-name">${escHtml(pt.name)}</h4>
            <span class="pill ${pt.tag === "必考" ? "pill-crimson" : pt.tag === "难点" ? "pill-gold" : "pill-slate"}">${escHtml(pt.tag || "考点")}</span>
          </div>
          <div class="kp-notes">${escHtml(pt.coreNotes)}</div>
          ${formulas ? `<div class="kp-formulas">${formulas}</div>` : ""}
          ${pt.steps?.length ? `<details class="kp-method"><summary>答题步骤</summary>${renderSteps(pt.steps)}</details>` : ""}
          ${pt.commonPitfalls ? `<div class="kp-pitfall"><strong>易错点</strong> ${escHtml(pt.commonPitfalls)}</div>` : ""}
          ${relatedCnt ? `<div class="kp-footer"><button class="btn btn-sm btn-outline btn-filter-kp" data-kp="${escHtml(pt.name)}">
            练关联题 <span class="num">${relatedCnt}</span>
          </button></div>` : ""}
        </article>
      `;
      }).join("");
      renderMath(kpGrid);
      kpGrid.querySelectorAll(".btn-filter-kp").forEach((btn) => {
        btn.addEventListener("click", () => setChapterKnowledgePoint(btn.dataset.kp));
      });
      const typeRow = document.getElementById("chTypeFilters");
      const countsByType = {};
      chQs.forEach((q) => {
        countsByType[q.type] = (countsByType[q.type] || 0) + 1;
      });
      typeRow.innerHTML = ["all", ...currentTypes()].map((t) => {
        const label = t === "all" ? `全部 (${chQs.length})` : `${t} (${countsByType[t] || 0})`;
        return `<button class="chip ${ui.chType === t ? "active" : ""}" data-chtype="${t}">${label}</button>`;
      }).join("");
      typeRow.querySelectorAll(".chip").forEach((btn) => {
        btn.addEventListener("click", () => {
          ui.chType = btn.dataset.chtype;
          renderChapterQuestions();
          typeRow.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c.dataset.chtype === ui.chType));
        });
      });
      renderChapterQuestions();
      syncChapterSidebar();
    }
    function getFilteredChapterQuestions() {
      return filterChapterQuestions(BANK.questions, ui, state, getChapterGuide(ui.activeChapterId));
    }
    function setChapterKnowledgePoint(name, toggle = false) {
      ui.activeKp = toggle && ui.activeKp === name ? null : name;
      renderChapterQuestions();
      document.getElementById("chapterQuestionsSection").scrollIntoView({ behavior: "smooth", block: "start" });
    }
    function syncChapterFilterControls() {
      renderSources(document.getElementById("chSourceCatFilter"), BANK.questions, ui.chSourceCat);
      document.querySelectorAll("#chTypeFilters .chip").forEach((btn) => {
        btn.setAttribute("aria-pressed", String(btn.dataset.chtype === ui.chType));
      });
      document.getElementById("chAnsSrcFilter").value = ui.chAnsSrc;
      document.getElementById("chCalcLoadFilter").value = ui.chCalcLoad;
      document.getElementById("chDiffFilter").value = ui.chDiff;
      document.getElementById("chStatusFilter").value = ui.chStatus;
      document.getElementById("chSearchInput").value = ui.chSearch;
    }
    function renderChapterQuestions() {
      syncChapterFilterControls();
      const list = getFilteredChapterQuestions();
      document.getElementById("btnStartFilteredPractice").disabled = !list.length;
      document.getElementById("filteredListCount").textContent = `${list.length} 题`;
      document.querySelectorAll("#kpQuickNav .kp-quick-link").forEach((btn) => {
        const selected = btn.dataset.kp === ui.activeKp;
        btn.classList.toggle("active", selected);
        btn.setAttribute("aria-pressed", String(selected));
      });
      const kpChip = document.getElementById("activeKpChip");
      if (ui.activeKp) {
        kpChip.classList.remove("hidden");
        kpChip.innerHTML = `知识点：${escHtml(ui.activeKp)} <button id="btnClearKp" title="取消知识点筛选" aria-label="取消知识点筛选">×</button>`;
        document.getElementById("btnClearKp").addEventListener("click", () => {
          setChapterKnowledgePoint(null);
          document.getElementById("btnStartFilteredPractice").focus({ preventScroll: true });
        });
      } else {
        kpChip.classList.add("hidden");
      }
      const container = document.getElementById("chapterQuestionList");
      if (!list.length) {
        const hasOtherFilters = ui.chType !== "all" || ui.chSourceCat !== "all" || ui.chAnsSrc !== "all" || ui.chCalcLoad !== "all" || ui.chDiff !== "all" || ui.chStatus !== "all" || ui.chSearch.trim();
        const clearLabel = ui.activeKp && hasOtherFilters ? "清除其他筛选" : "清除筛选";
        container.innerHTML = `<div class="empty-state">当前筛选条件下无匹配题目。
        <button type="button" class="btn btn-sm btn-outline" id="btnClearEmptyFilters">${clearLabel}</button>
      </div>`;
        document.getElementById("btnClearEmptyFilters").addEventListener("click", () => {
          if (ui.activeKp && !hasOtherFilters) {
            setChapterKnowledgePoint(null);
            document.getElementById("btnStartFilteredPractice").focus({ preventScroll: true });
          } else {
            resetChapterFilters(Boolean(ui.activeKp));
          }
        });
        return;
      }
      container.innerHTML = list.map((q, i) => buildBrowseCardHtml(q, i + 1, false)).join("");
      bindBrowseCardEvents(container);
      renderMath(container);
    }
    function buildOptionContent(opt, idx) {
      const letter = String.fromCharCode(65 + idx);
      const prefix = new RegExp(String.raw`^\s*${letter}\s*[.、．:：)]\s*`, "i");
      const text = String(opt ?? "").replace(prefix, "");
      return `<span class="q-option-letter">${letter}</span><span class="q-option-text">${escHtml(text)}</span>`;
    }
    const scoringPointCache = /* @__PURE__ */ new WeakMap();
    function scoringPoints(q) {
      const review = state.scoringReviews[q.id];
      const assessed = new Set(Array.isArray(review?.assessed) ? review.assessed : []);
      const passed = new Set(Array.isArray(review?.passed) ? review.passed : []);
      if (!scoringPointCache.has(q)) {
        scoringPointCache.set(q, (window.getQuestionScoringPoints?.(q) || []).map((text) => ({
          text,
          category: window.getScoringCategory?.(q, text) || "综合应用"
        })));
      }
      return scoringPointCache.get(q).map((point) => ({
        ...point,
        assessed: assessed.has(point.text),
        passed: assessed.has(point.text) && passed.has(point.text)
      }));
    }
    function getReviewStats(q) {
      const assessed = scoringPoints(q).filter((point) => point.assessed);
      return { total: assessed.length, passed: assessed.filter((point) => point.passed).length };
    }
    function reviewLabel2(q) {
      const { total, passed } = getReviewStats(q);
      return total ? "最近自评 " + passed + "/" + total + " 项通过" : "尚未保存自评";
    }
    function renderWeakPoints(q) {
      const missed = scoringPoints(q).filter((point) => point.assessed && !point.passed);
      const topics = (q.knowledgePoints || []).join("、");
      return `<div class="weak-point-summary">
      <strong>补强方向</strong>
      ${missed.length ? `<p>${escHtml(topics || CHAPTER_MAP[q.chapterId]?.shortTitle || "")}</p>
        <ul>${missed.map((point) => `<li><b>${escHtml(point.category)}</b> ${escHtml(point.text)}</li>`).join("")}</ul>` : `<p>${getReviewStats(q).total ? "最近自评已通过全部已评踩分点。" : "展开答案并保存自评后，这里会列出未通过的踩分点。"}</p>`}
    </div>`;
    }
    function saveScoringReview(event) {
      const form = event.target;
      if (!form.matches(".scoring-review")) return;
      event.preventDefault();
      const q = QUESTION_MAP[form.dataset.qid];
      if (!q) return;
      const points = scoringPoints(q);
      const checked = new Set(new FormData(form).getAll("passed"));
      const passed = points.filter((_, index) => checked.has(String(index))).map((point) => point.text);
      state.scoringReviews[q.id] = { assessed: points.map((point) => point.text), passed };
      const missed = points.length - passed.length;
      const added = missed > 0 && !state.wrong[q.id];
      const card = form.closest(".q-card, .runner-card");
      const inRunner = card?.id === "runnerCard" && ui.session?.ids[ui.session.idx] === q.id;
      if (inRunner) delete ui.session.checklistDrafts[q.id];
      if (!answerKey(q)) {
        if (inRunner) ui.session.selfCheck[q.id] = missed ? "wrong" : "correct";
        recordAttempt(state, q.id, !missed);
      } else if (!inRunner || missed) {
        recordAttempt(state, q.id, !missed);
      }
      const saved = saveState();
      if (inRunner) {
        renderRunnerQuestion();
        document.querySelector("#runnerCard .scoring-review button")?.focus({ preventScroll: true });
      } else {
        form.querySelector(".scoring-review-status").textContent = reviewLabel2(q);
        if (ui.view === "wrong") {
          renderScoringAnalysis();
          card.querySelector(".weak-point-summary").outerHTML = renderWeakPoints(q);
          renderMath(card.querySelector(".weak-point-summary"));
        }
        refreshBrowseCard(card);
      }
      if (saved) showToast(added ? "已保存自评，未通过的题已加入错题库" : "已保存本题自评");
    }
    function renderAnswer(q) {
      const draft = ui.session?.checklistDrafts[q.id];
      const type = q.answerSourceType || "original";
      const points = scoringPoints(q);
      return `
      <div class="oe-verdict-box">
        <div class="verdict-top">
          <span class="verdict-eyebrow">参考答案</span>
          <span class="verdict-src-badge src-${type}">${escHtml(ansSrcFull(q))}</span>
        </div>
        <div class="verdict-body">${escHtml(q.answer)}</div>
      </div>
      ${points.length ? `
        <section class="scoring-points">
          <h4>参考踩分点</h4>
          <form class="scoring-review" data-qid="${escHtml(q.id)}">
            <p>勾选做对的项，再保存自评。保存时，未勾选项计为待补强。</p>
            <ol class="scoring-checklist">
            ${points.map((point, index) => `<li><label>
              <input type="checkbox" name="passed" value="${index}" ${(draft ? draft.includes(point.text) : point.passed) ? "checked" : ""}>
              <span><b class="scoring-category">${escHtml(point.category)}</b> ${escHtml(point.text)}</span>
            </label></li>`).join("")}
            </ol>
            <div class="scoring-review-actions">
              <button type="submit" class="btn btn-sm btn-outline">保存自评</button>
              <span class="scoring-review-status" role="status">${draft ? "勾选已暂存，点击保存自评后计入统计" : reviewLabel2(q)}</span>
            </div>
          </form>
        </section>
      ` : ""}
      <div class="sol-box">
        <span class="sol-label">详细解答</span>
        <div>${escHtml(q.solution)}</div>
      </div>
    `;
    }
    function buildBrowseCardHtml(q, indexNum, showWrongEditor) {
      const isWrong = !!state.wrong[q.id];
      const isMastered = !!state.mastered[q.id];
      const ch = CHAPTER_MAP[q.chapterId];
      const aType = q.answerSourceType || (q.hasOfficialAnswer ? "original" : "ai");
      const optsHtml = q.options && q.options.length ? `<div class="q-options">${q.options.map((opt, idx) => `<div class="q-option-btn" style="cursor:default;">${buildOptionContent(opt, idx)}</div>`).join("")}</div>` : "";
      const figHtml = q.figureImg ? `<div class="q-figure-box">
          <div class="q-figure-head">
            <span><span class="fig-tag">FIG · P${q.sourcePage || "?"}</span>${escHtml(q.figureNote || "原卷附图参考")}</span>
            <span class="muted-text">点击放大</span>
          </div>
          <img class="q-figure-img" src="${escHtml(q.figureImg)}" alt="原卷图示" data-zoom-src="${escHtml(q.figureImg)}" data-zoom-cap="${escHtml(q.source)}" />
        </div>` : "";
      const calcBadge = q.calcLoad && CALC_LABELS[q.calcLoad] ? `<span class="pill ${q.calcLoad === "heavy" ? "pill-crimson" : q.calcLoad === "medium" ? "pill-gold" : "pill-paper"}">${CALC_LABELS[q.calcLoad]}</span>` : "";
      const wrongData = state.wrong[q.id] || {};
      const wrongEditorHtml = showWrongEditor ? `<div class="wrong-note-box">
          <div class="wrong-note-row">
            <span class="review-time">${reviewLabel(wrongData)}</span>
            <strong style="font-size:0.8rem;color:var(--oe-gold-text);">错因归类：</strong>
            ${ERROR_TAGS.map((t) => `<button class="chip ${wrongData.tag === t ? "active" : ""} btn-set-wtag" aria-pressed="${wrongData.tag === t}" data-qid="${q.id}" data-tag="${t}">${t}</button>`).join("")}
          </div>
          <textarea class="wrong-note-input" aria-label="复盘笔记" data-qid="${q.id}" placeholder="记录错因、边界条件或易错公式...">${escHtml(wrongData.note || "")}</textarea>
          ${renderWeakPoints(q)}
          <label class="strengthening-label">补强笔记
            <textarea class="wrong-note-input" data-qid="${q.id}" data-review-note="true"
              placeholder="记下要复习的知识点、公式条件或具体步骤">${escHtml(wrongData.strengthening || "")}</textarea>
          </label>
        </div>` : "";
      return `
      <article class="q-card ${isWrong ? "is-wrong" : isMastered ? "is-mastered" : ""}" data-qid="${q.id}">
        <div class="q-head">
          <div class="q-heading-main">
            <div class="q-index-block" aria-label="第 ${indexNum} 题，${escHtml(q.type)}">
              <span class="q-index-num">${String(indexNum).padStart(2, "0")}</span>
              <span class="q-index-type">${escHtml(q.type)}</span>
            </div>
            <div class="q-meta">
              <div class="q-tags">
                <span class="pill pill-paper">${escHtml(q.sourceCategory || "本科真题")}</span>
                <span class="pill ${ansSrcPillClass(aType)}" title="${escHtml(ansSrcFull(q))}">答案：${escHtml(ansSrcShort(q))}</span>
                ${ch ? `<span class="pill pill-paper">第${ch.num}章 ${escHtml(ch.shortTitle)}</span>` : ""}
                ${calcBadge}
                <span class="pill pill-paper">${diffLabel(q.difficulty)}</span>
                ${(q.knowledgePoints || []).map((k) => `<span class="pill pill-slate">${escHtml(k)}</span>`).join("")}
                <span class="card-status">${statusPills(isWrong, isMastered)}</span>
              </div>
              <div class="q-source"><span class="q-source-label">SOURCE</span><span>题源：${escHtml(q.source)}</span></div>
            </div>
          </div>
        </div>
        <div class="q-stem">${escHtml(q.stem)}</div>
        ${figHtml}
        ${optsHtml}
        ${wrongEditorHtml}
        <div class="q-answer-panel hidden" id="ans-${q.id}"></div>
        <div class="q-actions">
          <div class="q-actions-left">
            <button class="btn btn-sm btn-primary btn-toggle-ans" aria-expanded="false" aria-controls="ans-${q.id}" data-qid="${q.id}">显示答案与解析</button>
            <button class="btn btn-sm btn-outline btn-single-practice" data-qid="${q.id}">单独刷此题</button>
          </div>
          <div class="q-actions-right">
            <button class="btn btn-sm ${isMastered ? "btn-slate" : "btn-outline"} btn-mark-master" aria-pressed="${isMastered}" data-qid="${q.id}">
              ${isMastered ? "已掌握" : "标为已掌握"}
            </button>
            <button class="btn btn-sm ${isWrong ? "btn-crimson" : "btn-outline"} btn-mark-wrong" aria-pressed="${isWrong}" data-qid="${q.id}">
              ${isWrong ? "移出错题库" : "加入错题库"}
            </button>
          </div>
        </div>
      </article>
    `;
    }
    function toggleWrong(qid, refresh) {
      const previous = state.wrong[qid];
      const apply = () => {
        if (previous) delete state.wrong[qid];
        else state.wrong[qid] = { addedAt: Date.now(), tag: "", note: "" };
        const saved = saveState();
        refresh();
        if (saved) showToast(previous ? "已移出错题库" : "已收入错题库");
      };
      if (previous?.note?.trim() || previous?.strengthening?.trim()) {
        confirmAction("移出这道错题？", "这道题的复盘笔记、补强笔记和复习安排也会删除。草稿和自评记录会保留。", "移出并删除笔记", apply);
      } else apply();
    }
    function refreshBrowseCard(card) {
      const qid = card.dataset.qid;
      const wrong = Boolean(state.wrong[qid]);
      const mastered = Boolean(state.mastered[qid]);
      if (ui.view === "chapters") {
        renderChapterHeader();
        refreshShelf();
        if (ui.chStatus !== "all" && !getFilteredChapterQuestions().some((q) => q.id === qid)) {
          renderChapterQuestions();
          return;
        }
      } else if (ui.view === "wrong") {
        const list = getFilteredWrongQuestions();
        if (!list.some((q) => q.id === qid)) {
          renderWrongView();
          return;
        }
        updateWrongCounts(list);
        card.querySelector(".review-time").textContent = reviewLabel(state.wrong[qid]);
      }
      card.classList.toggle("is-wrong", wrong);
      card.classList.toggle("is-mastered", !wrong && mastered);
      const masterButton = card.querySelector(".btn-mark-master");
      masterButton.classList.toggle("btn-slate", mastered);
      masterButton.classList.toggle("btn-outline", !mastered);
      masterButton.setAttribute("aria-pressed", String(mastered));
      masterButton.textContent = mastered ? "已掌握" : "标为已掌握";
      const wrongButton = card.querySelector(".btn-mark-wrong");
      wrongButton.classList.toggle("btn-crimson", wrong);
      wrongButton.classList.toggle("btn-outline", !wrong);
      wrongButton.setAttribute("aria-pressed", String(wrong));
      wrongButton.textContent = wrong ? "移出错题库" : "加入错题库";
      card.querySelector(".card-status").innerHTML = statusPills(wrong, mastered);
      card.querySelectorAll(".btn-set-wtag").forEach((button) => {
        const isActive = button.dataset.tag === state.wrong[qid]?.tag;
        button.classList.toggle("active", isActive);
        button.setAttribute("aria-pressed", String(isActive));
      });
    }
    function statusPills(wrong, mastered) {
      return (wrong ? '<span class="pill pill-crimson">错题</span>' : "") + (mastered ? '<span class="pill pill-slate">已掌握</span>' : "");
    }
    function bindBrowseCardEvents(container) {
      container.querySelectorAll(".btn-toggle-ans").forEach((btn) => {
        btn.addEventListener("click", () => {
          const panel = container.querySelector(`#ans-${CSS.escape(btn.dataset.qid)}`);
          const hidden = panel.classList.toggle("hidden");
          btn.textContent = hidden ? "显示答案与解析" : "隐藏答案与解析";
          btn.setAttribute("aria-expanded", String(!hidden));
          if (!hidden && !panel.hasChildNodes()) {
            panel.innerHTML = renderAnswer(QUESTION_MAP[btn.dataset.qid]);
            renderMath(panel);
          }
        });
      });
      container.querySelectorAll(".btn-mark-master").forEach((btn) => {
        btn.addEventListener("click", () => {
          const qid = btn.dataset.qid;
          if (state.mastered[qid]) {
            delete state.mastered[qid];
            showToast("已取消掌握标记");
          } else {
            state.mastered[qid] = Date.now();
            showToast("已标记为掌握");
          }
          saveState();
          refreshBrowseCard(btn.closest(".q-card"));
        });
      });
      container.querySelectorAll(".btn-mark-wrong").forEach((btn) => {
        btn.addEventListener("click", () => toggleWrong(btn.dataset.qid, () => refreshBrowseCard(btn.closest(".q-card"))));
      });
      container.querySelectorAll(".btn-single-practice").forEach((btn) => {
        btn.addEventListener("click", () => startPracticeSession([btn.dataset.qid], "单题精练"));
      });
      container.querySelectorAll(".q-figure-img").forEach((img) => {
        img.addEventListener("click", () => openLightbox(img.dataset.zoomSrc, img.dataset.zoomCap));
      });
      container.querySelectorAll(".btn-set-wtag").forEach((btn) => {
        btn.addEventListener("click", () => {
          const qid = btn.dataset.qid;
          if (!state.wrong[qid]) return;
          state.wrong[qid].tag = state.wrong[qid].tag === btn.dataset.tag ? "" : btn.dataset.tag;
          saveState();
          refreshBrowseCard(btn.closest(".q-card"));
        });
      });
      container.querySelectorAll(".wrong-note-input").forEach((ta) => {
        bindNote(ta, ta.dataset.qid, ta.dataset.reviewNote ? "strengthening" : "note");
      });
    }
    function bindNote(field, id, key) {
      field.addEventListener("input", () => {
        if (!state.wrong[id]) return;
        state.wrong[id][key] = field.value;
        queueSave();
      });
      field.addEventListener("change", () => {
        if (!state.wrong[id]) return;
        state.wrong[id][key] = field.value;
        if (saveState()) showToast("复盘笔记已保存");
      });
    }
    function getPrefs() {
      return state.builderPrefs;
    }
    function renderBuilderPanel() {
      const prefs = getPrefs();
      const profile = currentMock();
      document.getElementById("builderSubjectNote").textContent = profile.evidence || "自定义条件自动记忆。默认排除第 7、9 章，可按题型、来源和难度筛选。";
      document.getElementById("btnPresetMock106").textContent = "载入科目模考配比";
      const hasYearVariants = activeSubject.id !== "auto_control";
      document.getElementById("btnInstantMock106").textContent = (hasYearVariants ? "2025 秋卷型 · " : "一键开卷 · ") + profile.summary;
      document.getElementById("btnInstantMock2024").classList.toggle("hidden", !hasYearVariants);
      document.getElementById("btnPresetObj").textContent = "客观速刷 · " + describeCounts(profile.objective);
      document.getElementById("btnPresetBig").textContent = "大题攻坚 · " + describeCounts(profile.big);
      const extra = document.querySelector('[data-ch-preset="modern"]');
      const enabled = BANK.chapters.some((chapter) => !defaultChapters().includes(chapter.id)) && activeSubject.id !== "power_system_analysis";
      extra.hidden = !enabled;
      extra.textContent = activeSubject.id === "electric_machines" ? "实验与特种电机" : "第 7、9 章";
      const selChSet = new Set(prefs.selChapters);
      const chBox = document.getElementById("builderChapterChecks");
      const focusChapter = document.activeElement?.dataset.bch;
      chBox.innerHTML = BANK.chapters.map((ch) => {
        const cnt = BANK.questions.filter((q) => q.chapterId === ch.id).length;
        const checked = selChSet.has(ch.id);
        return `
        <label class="check-item ${checked ? "checked" : ""}">
          <span><input type="checkbox" data-bch="${ch.id}" ${checked ? "checked" : ""} /> 第${ch.num}章 ${escHtml(ch.shortTitle)}</span>
          <span class="muted-text num">${cnt}</span>
        </label>
      `;
      }).join("");
      if (focusChapter) chBox.querySelector('[data-bch="' + CSS.escape(focusChapter) + '"]')?.focus({ preventScroll: true });
      chBox.querySelectorAll("input[data-bch]").forEach((inp) => {
        inp.addEventListener("change", () => {
          const s = new Set(prefs.selChapters);
          if (inp.checked) s.add(inp.dataset.bch);
          else s.delete(inp.dataset.bch);
          prefs.selChapters = [...s];
          saveState();
          renderBuilderPanel();
        });
      });
      const qtyBox = document.getElementById("builderTypeQuantities");
      const types = currentTypes();
      const available = Object.fromEntries(types.map((type) => [
        type,
        getEligiblePoolForType(BANK.questions, prefs, state, type).length
      ]));
      if (qtyBox.dataset.subject !== activeSubject.id) {
        qtyBox.dataset.subject = activeSubject.id;
        qtyBox.innerHTML = types.map((t) => `
        <div class="type-qty-row">
          <div class="type-qty-info">
            <span class="type-qty-name">${t}${BIG_TYPES.has(t) ? " <small>· 主观大题</small>" : ""}</span>
            <span class="type-qty-avail"></span>
          </div>
          <div class="qty-stepper">
            <button class="qty-btn" data-qdec="${t}" aria-label="减少${t}">−</button>
            <input type="number" class="qty-input" data-qinp="${t}" min="0" max="9999" aria-label="${t}数量">
            <button class="qty-btn" data-qinc="${t}" aria-label="增加${t}">+</button>
          </div>
        </div>`).join("");
      }
      function refreshCounts() {
        let planned = 0, requested = 0;
        const parts = [];
        types.forEach((t, index) => {
          const row = qtyBox.children[index];
          const input = row.querySelector("input");
          const want = prefs.typeCounts[t], avail = available[t];
          const actual = Math.min(want, avail);
          planned += actual;
          requested += want;
          if (actual > 0) parts.push(`${t} ${actual} 题`);
          row.classList.toggle("active-qty", want > 0);
          row.classList.toggle("short-qty", want > avail);
          row.querySelector(".type-qty-avail").textContent = want > avail ? `可选 ${avail} 题 · 少 ${want - avail} 题` : `可选 ${avail} 题`;
          if (document.activeElement !== input) input.value = want;
          row.querySelector("[data-qdec]").disabled = want === 0;
          row.querySelector("[data-qinc]").disabled = want >= avail;
        });
        const total = Object.values(available).reduce((sum, n) => sum + n, 0);
        const missing = requested - planned;
        document.getElementById("builderPlannedCount").textContent = planned;
        document.getElementById("builderMatchSub").textContent = `题池共 ${total} 题 · 计划 ${requested} 题`;
        const summary = document.getElementById("builderPlanSummary");
        summary.classList.toggle("short-plan", missing > 0);
        summary.textContent = !prefs.selChapters.length ? "请选择至少一个章节。" : !requested ? "请为至少一种题型设置题量。" : !planned ? "所选题型没有匹配题目，请放宽筛选或调整题量。" : (missing ? `比计划少 ${missing} 题，将生成 ${planned} 题。` : "") + `${prefs.orderMode === "by_type" ? "按题型" : "随机顺序"} · ${parts.join(" + ")}`;
        document.getElementById("btnGenerateQuiz").disabled = !planned;
      }
      qtyBox.oninput = (event) => {
        const input = event.target;
        if (!input.dataset.qinp) return;
        prefs.typeCounts[input.dataset.qinp] = Math.max(0, Math.min(9999, Math.floor(input.valueAsNumber || 0)));
        queueSave();
        refreshCounts();
      };
      qtyBox.onchange = (event) => {
        const t = event.target.dataset.qinp;
        if (t) {
          event.target.value = prefs.typeCounts[t];
          saveState();
        }
      };
      qtyBox.onclick = (event) => {
        const { qinc, qdec } = event.target.dataset;
        const type = qinc || qdec;
        if (!type) return;
        prefs.typeCounts[type] = Math.max(0, prefs.typeCounts[type] + (qinc ? 1 : -1));
        saveState();
        refreshCounts();
      };
      refreshCounts();
      renderSources(document.getElementById("builderSrcCatChips"), BANK.questions, prefs.srcCat);
      for (const [group, key, value] of [
        ["Order", "order", prefs.orderMode],
        ["Calc", "calc", prefs.bigCalcLoad],
        ["AnsSrc", "anssrc", prefs.ansSrc],
        ["Diff", "diff", prefs.diff],
        ["Pool", "pool", prefs.pool]
      ]) {
        document.querySelectorAll(`#builder${group}Chips .chip`).forEach((button) => {
          const active = button.dataset[key] === value;
          button.classList.toggle("active", active);
          button.setAttribute("aria-pressed", String(active));
        });
      }
    }
    function generateCustomQuiz(customTitle) {
      const prefs = getPrefs();
      let picked = [];
      for (const t of currentTypes()) {
        const want = Math.max(0, parseInt(prefs.typeCounts[t], 10) || 0);
        if (want > 0) {
          const pool = getEligiblePoolForType(BANK.questions, getPrefs(), state, t);
          picked.push(...pickFromPool(pool, want, prefs.pool, state));
        }
      }
      if (!picked.length) {
        showToast("当前条件未抽到题目，请放宽筛选或调整数量");
        return;
      }
      if (prefs.orderMode === "random") picked = shuffle(picked);
      const label = customTitle || `自定义组卷 · ${picked.length} 题（${prefs.orderMode === "by_type" ? "按题型顺序" : "随机顺序"}）`;
      startPracticeSession(picked.map((q) => q.id), label);
    }
    function defaultChapters() {
      return getDefaultBuilderPrefs(activeSubject, BANK).selChapters;
    }
    function describeCounts(counts) {
      return Object.entries(counts).filter(([, count]) => count).map(([type, count]) => `${count}${type.replace(/题$/, "")}`).join(" + ");
    }
    function applyQuickCounts(counts) {
      const prefs = getPrefs();
      prefs.typeCounts = Object.fromEntries(currentTypes().map((type) => [type, counts[type] || 0]));
      prefs.orderMode = "by_type";
      saveState();
      renderBuilderPanel();
      showToast("已载入配比：" + describeCounts(counts));
    }
    function startSubjectMock(year) {
      const profile = mockProfile(activeSubject.id, year);
      const paper = assembleMock(profile, BANK.questions, defaultChapters());
      if (paper.error) {
        showToast(paper.error);
        return;
      }
      startPracticeSession(paper.ids, profile.label + " · " + profile.summary, {
        points: paper.points,
        minutes: profile.minutes
      });
    }
    function updateRunnerLayout() {
      const showing = ui.view === "builder" && !document.getElementById("runnerPanel").classList.contains("hidden");
      document.body.classList.toggle("runner-active", showing);
    }
    function showBuilderPanel() {
      if (ui.session) suspendPractice();
      document.getElementById("builderPanel").classList.remove("hidden");
      document.getElementById("runnerPanel").classList.add("hidden");
      document.getElementById("summaryPanel").classList.add("hidden");
      updateRunnerLayout();
      renderBuilderPanel();
      refreshShelf();
    }
    function tickPractice() {
      if (!ui.session || lastTick == null) return;
      const now = performance.now();
      const elapsed = now - lastTick + elapsedRemainder;
      const seconds = Math.floor(elapsed / 1e3);
      elapsedRemainder = elapsed - seconds * 1e3;
      lastTick = now;
      if (seconds > 0) {
        const before = ui.session.seconds;
        ui.session.seconds += seconds;
        document.getElementById("runnerTimer").textContent = formatTime(ui.session.seconds);
        if (Math.floor(ui.session.seconds / 10) > Math.floor(before / 10)) saveState();
      }
    }
    function stopSessionTimer() {
      tickPractice();
      clearInterval(timerId);
      timerId = lastTick = null;
    }
    function syncPracticeTimer() {
      const session = ui.session;
      if (!session) return;
      const timerButton = document.getElementById("btnToggleTimer");
      timerButton.textContent = session.paused ? "继续" : "暂停";
      timerButton.setAttribute("aria-pressed", String(session.paused));
      if (session.paused || document.hidden || modalStack.length) {
        stopSessionTimer();
      } else if (timerId == null) {
        lastTick = performance.now();
        timerId = setInterval(tickPractice, 1e3);
      }
      document.getElementById("runnerTimer").textContent = formatTime(session.seconds);
    }
    function suspendPractice() {
      stopSessionTimer();
      ui.session = null;
      document.getElementById("runnerPanel").classList.add("hidden");
      updateRunnerLayout();
      saveState();
    }
    function enterPractice(session) {
      if (!session) return;
      stopSessionTimer();
      elapsedRemainder = 0;
      state.practice = ui.session = session;
      switchView("builder");
      document.getElementById("builderPanel").classList.add("hidden");
      document.getElementById("summaryPanel").classList.add("hidden");
      document.getElementById("runnerPanel").classList.remove("hidden");
      updateRunnerLayout();
      document.getElementById("runnerSessionTitle").textContent = session.paper?.minutes ? `${session.title} · ${session.paper.minutes} 分钟 / 100 分` : session.title;
      syncPracticeTimer();
      saveState();
      renderRunnerQuestion(true);
    }
    function startPracticeSession(qids, title, paper = null) {
      if (!qids.length) {
        showToast("题库为空");
        return;
      }
      const start = () => enterPractice(newPractice(qids, title, paper));
      if (!state.practice) {
        start();
        return;
      }
      const old = state.practice;
      confirmAction(
        "开始新练习？",
        `「${old.title}」练到第 ${old.idx + 1} / ${old.ids.length} 题。开始新练习将替换这份续练进度，草稿和错题记录会保留。`,
        "替换并开始",
        start
      );
    }
    function goToQuestion(index) {
      const s = ui.session;
      if (!s || !Number.isInteger(index) || index < 0 || index >= s.ids.length) return;
      s.idx = index;
      saveState();
      renderRunnerQuestion(true);
    }
    function jumpInPractice(group) {
      const s = ui.session;
      if (!s) return;
      const ids = new Set(summarizePractice(s, QUESTION_MAP)[group]);
      for (let n = 1; n < s.ids.length; n++) {
        const index = (s.idx + n) % s.ids.length;
        if (ids.has(s.ids[index])) return goToQuestion(index);
      }
    }
    function toggleReveal() {
      const s = ui.session;
      if (!s) return;
      const id = s.ids[s.idx];
      s.revealed[id] = !s.revealed[id];
      if (s.revealed[id] && answerKey(QUESTION_MAP[id]) && !s.selectedOpt[id]) s.peeked[id] = true;
      saveState();
      renderRunnerQuestion();
    }
    function toggleFlag() {
      const s = ui.session;
      if (!s) return;
      const id = s.ids[s.idx];
      s.flagged[id] = !s.flagged[id];
      saveState();
      renderNavigator(s, QUESTION_MAP);
      const button = document.getElementById("btnRunFlag");
      button.setAttribute("aria-pressed", String(s.flagged[id]));
      button.textContent = s.flagged[id] ? "★ 已标记" : "☆ 标记";
    }
    function renderRunnerQuestion(returnToQuestion = false) {
      const sess = ui.session;
      if (!sess) return;
      const qid = sess.ids[sess.idx];
      const q = QUESTION_MAP[qid];
      if (!q) return;
      const total = sess.ids.length;
      const keepDotFocus = document.getElementById("runnerDots").contains(document.activeElement);
      const lastFocusId = document.activeElement?.id;
      renderNavigator(sess, QUESTION_MAP);
      const isRevealed = !!sess.revealed[qid];
      const isWrong = !!state.wrong[qid];
      const isMastered = !!state.mastered[qid];
      const ch = CHAPTER_MAP[q.chapterId];
      const selOpt = sess.selectedOpt[qid];
      const aType = q.answerSourceType || (q.hasOfficialAnswer ? "original" : "ai");
      const calcBadge = q.calcLoad && CALC_LABELS[q.calcLoad] ? `<span class="pill ${q.calcLoad === "heavy" ? "pill-crimson" : q.calcLoad === "medium" ? "pill-gold" : "pill-paper"}">${CALC_LABELS[q.calcLoad]}</span>` : "";
      const figHtml = q.figureImg ? `<div class="q-figure-box">
          <div class="q-figure-head">
            <span><span class="fig-tag">FIG · P${q.sourcePage || "?"}</span>${escHtml(q.figureNote || "原卷附图参考")}</span>
            <span class="muted-text">点击放大</span>
          </div>
          <img class="q-figure-img" src="${escHtml(q.figureImg)}" alt="原卷图示" data-zoom-src="${escHtml(q.figureImg)}" data-zoom-cap="${escHtml(q.source)}" />
        </div>` : "";
      const correctLetter = answerKey(q);
      const outcome = resultFor(sess, q);
      const selfCheck = isRevealed && !correctLetter ? `<div class="self-check">
          <span>对照解析，给本次作答自评</span>
          <button class="btn btn-sm btn-outline" data-self="correct" aria-pressed="${outcome === "correct"}">做对了</button>
          <button class="btn btn-sm btn-outline" data-self="wrong" aria-pressed="${outcome === "wrong"}">需要重练</button>
        </div>` : "";
      const resultLabel = {
        viewed: "已先看答案，计入未答，可在结算后补做",
        correct: correctLetter ? "回答正确" : "自评正确",
        wrong: correctLetter ? "回答错误" : "自评需重练",
        unanswered: ""
      }[outcome];
      let optsHtml = "";
      if (q.options && q.options.length) {
        optsHtml = `<div class="q-options">${q.options.map((opt, idx) => {
          const letter = String.fromCharCode(65 + idx);
          let cls = "q-option-btn";
          if (isRevealed) {
            if (letter === correctLetter) cls += " correct";
            else if (selOpt === letter) cls += " incorrect";
          } else if (selOpt === letter) {
            cls += " selected";
          }
          return `<button class="${cls}" data-opt="${letter}" ${selOpt || sess.peeked[qid] || !correctLetter ? "disabled" : ""}>${buildOptionContent(opt, idx)}</button>`;
        }).join("")}</div>`;
      } else {
        optsHtml = `<textarea class="scratchpad" id="runnerScratch" aria-label="本题草稿" placeholder="草稿区：${escHtml(currentMock().scratch)}">${escHtml(state.drafts[qid] || "")}</textarea>`;
      }
      const wrongData = state.wrong[qid];
      const wrongTagBar = isWrong ? `<div class="wrong-note-box">
          <div class="wrong-note-row">
            <strong style="font-size:0.8rem;color:var(--oe-gold-text);">已收入错题库 · 错因标签：</strong>
            ${ERROR_TAGS.map((t) => `<button class="chip ${wrongData.tag === t ? "active" : ""} btn-run-wtag" aria-pressed="${wrongData.tag === t}" data-tag="${t}">${t}</button>`).join("")}
          </div>
          <textarea class="wrong-note-input" id="runnerWrongNote" aria-label="错题笔记" placeholder="记录错因或下次警示...">${escHtml(wrongData.note || "")}</textarea>
        </div>` : "";
      const card = document.getElementById("runnerCard");
      card.innerHTML = `
      <div class="q-head">
        <div class="q-heading-main">
          <div class="q-index-block" aria-label="第 ${sess.idx + 1} 题，${escHtml(q.type)}">
            <span class="q-index-num">${String(sess.idx + 1).padStart(2, "0")}</span>
            <span class="q-index-type">${escHtml(q.type)}</span>
          </div>
          <div class="q-meta">
            <div class="q-tags">
              <span class="pill pill-paper">${escHtml(q.sourceCategory || "本科真题")}</span>
              <span class="pill ${ansSrcPillClass(aType)}" title="${escHtml(ansSrcFull(q))}">答案：${escHtml(ansSrcShort(q))}</span>
              ${ch ? `<span class="pill pill-paper">第${ch.num}章 ${escHtml(ch.shortTitle)}</span>` : ""}
              ${calcBadge}
              <span class="pill pill-paper">${diffLabel(q.difficulty)}</span>
              ${(q.knowledgePoints || []).map((k) => `<span class="pill pill-slate">${escHtml(k)}</span>`).join("")}
            </div>
            <div class="q-source"><span class="q-source-label">SOURCE</span><span>题源：${escHtml(q.source)}</span></div>
          </div>
        </div>
      </div>

      <div class="q-stem">${escHtml(q.stem)}</div>
      ${figHtml}
      ${optsHtml}

      ${resultLabel ? `<p class="answer-outcome ${outcome}" role="status">${resultLabel}</p>` : ""}
      <div class="reveal-bar">
        <button class="btn btn-outline" id="btnRunFlag" aria-pressed="${!!sess.flagged[qid]}">${sess.flagged[qid] ? "★ 已标记" : "☆ 标记"}</button>
        <button class="btn ${isRevealed ? "btn-outline" : "btn-primary"} btn-lg" id="btnRunReveal" aria-controls="runAnsPanel" aria-expanded="${isRevealed}">
          ${isRevealed ? "隐藏答案与解析 (Space)" : "显示答案与解析 (Space)"}
        </button>
      </div>

      <div class="q-answer-panel ${isRevealed ? "" : "hidden"}" id="runAnsPanel">
        ${isRevealed ? renderAnswer(q) : ""}
      </div>
      ${selfCheck}

      ${wrongTagBar}

      <div class="q-actions">
        <div class="q-actions-left">
          <button class="btn ${isWrong ? "btn-crimson" : "btn-outline"}" id="btnRunWrong">
            ${isWrong ? "移出错题库 (W)" : "标为错题 (W)"}
          </button>
          <button class="btn ${isMastered ? "btn-slate" : "btn-outline"}" id="btnRunMaster">
            ${isMastered ? "已掌握 (M)" : "标为已掌握 (M)"}
          </button>
        </div>
        <div class="q-actions-right">
          <button class="btn btn-outline" id="btnRunPrev" ${sess.idx === 0 ? "disabled" : ""}>← 上一题</button>
          ${sess.idx < total - 1 ? `<button class="btn btn-primary" id="btnRunNext">下一题 →</button>` : `<button class="btn btn-crimson" id="btnRunFinish">完成本轮并结算</button>`}
        </div>
      </div>
    `;
      renderMath(card);
      if (returnToQuestion) {
        if (!keepDotFocus) card.focus({ preventScroll: true });
        window.scrollTo({ top: 0, behavior: "instant" });
      } else if (lastFocusId && card.contains(document.getElementById(lastFocusId))) {
        document.getElementById(lastFocusId).focus({ preventScroll: true });
      }
      card.querySelectorAll(".q-option-btn[data-opt]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (sess.selectedOpt[qid] || sess.peeked[qid] || !correctLetter) return;
          sess.selectedOpt[qid] = btn.dataset.opt;
          sess.revealed[qid] = true;
          const isCorrect = sess.selectedOpt[qid] === correctLetter;
          recordAttempt(state, qid, isCorrect);
          saveState();
          showToast(isCorrect ? "回答正确" : "回答错误，已收入错题库");
          renderRunnerQuestion();
          card.focus({ preventScroll: true });
        });
      });
      card.querySelectorAll("[data-self]").forEach((btn) => {
        btn.addEventListener("click", () => {
          sess.selfCheck[qid] = btn.dataset.self;
          recordAttempt(state, qid, btn.dataset.self === "correct");
          saveState();
          renderRunnerQuestion();
          card.querySelector('[data-self="' + btn.dataset.self + '"]').focus({ preventScroll: true });
        });
      });
      const scratch = document.getElementById("runnerScratch");
      if (scratch) {
        scratch.addEventListener("input", () => {
          state.drafts[qid] = scratch.value;
          queueSave();
        });
        scratch.addEventListener("change", saveState);
      }
      card.querySelectorAll(".q-figure-img").forEach((img) => {
        img.addEventListener("click", () => openLightbox(img.dataset.zoomSrc, img.dataset.zoomCap));
      });
      document.getElementById("btnRunReveal").addEventListener("click", toggleReveal);
      document.getElementById("btnRunFlag").addEventListener("click", toggleFlag);
      document.getElementById("btnRunWrong").addEventListener("click", () => toggleRunnerWrong(qid));
      document.getElementById("btnRunMaster").addEventListener("click", () => toggleRunnerMaster(qid));
      const prevBtn = document.getElementById("btnRunPrev");
      if (prevBtn) prevBtn.addEventListener("click", () => goToQuestion(sess.idx - 1));
      const nextBtn = document.getElementById("btnRunNext");
      if (nextBtn) nextBtn.addEventListener("click", () => goToQuestion(sess.idx + 1));
      const finBtn = document.getElementById("btnRunFinish");
      if (finBtn) finBtn.addEventListener("click", finishPracticeSession);
      card.querySelectorAll(".btn-run-wtag").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.wrong[qid].tag = state.wrong[qid].tag === btn.dataset.tag ? "" : btn.dataset.tag;
          saveState();
          card.querySelectorAll(".btn-run-wtag").forEach((item) => {
            const active = state.wrong[qid].tag === item.dataset.tag;
            item.classList.toggle("active", active);
            item.setAttribute("aria-pressed", String(active));
          });
        });
      });
      const wNote = document.getElementById("runnerWrongNote");
      if (wNote) bindNote(wNote, qid, "note");
    }
    function toggleRunnerWrong(qid) {
      toggleWrong(qid, () => renderRunnerQuestion());
    }
    function toggleRunnerMaster(qid) {
      if (state.mastered[qid]) {
        delete state.mastered[qid];
      } else {
        state.mastered[qid] = Date.now();
        showToast("已标为掌握");
      }
      saveState();
      renderRunnerQuestion();
    }
    function finishPracticeSession() {
      const session = ui.session;
      if (!session) return;
      const stats = summarizePractice(session, QUESTION_MAP);
      const finish = () => {
        stopSessionTimer();
        ui.session = null;
        delete state.practice;
        saveState();
        document.getElementById("runnerPanel").classList.add("hidden");
        updateRunnerLayout();
        const panel = document.getElementById("summaryPanel");
        panel.classList.remove("hidden");
        renderSummary(panel, session, stats, {
          retry: startPracticeSession,
          back: showBuilderPanel,
          wrong: () => switchView("wrong")
        });
        window.scrollTo({ top: 0, behavior: "instant" });
      };
      const unsubmitted = Object.keys(session.checklistDrafts).length;
      if (unsubmitted) {
        confirmAction("还有自评未保存", "有 " + unsubmitted + " 题勾选了踩分点，尚未保存自评。直接结算将丢弃这些勾选，未答题可在结算后补做。", "仍然结算", finish);
        return;
      }
      if (!stats.pending.length) return finish();
      confirmAction("还有题目未完成", `本轮有 ${stats.pending.length} 题未答或未自评。结算会结束这轮练习，可在结算页单独补做。`, "结束并结算", finish);
    }
    function initWrongFilters() {
      document.getElementById("wrongChapterFilter").innerHTML = `<option value="all">全部章节</option>` + BANK.chapters.map((c) => `<option value="${c.id}">第${c.num}章 ${escHtml(c.shortTitle)}</option>`).join("");
      document.getElementById("wrongTypeFilter").innerHTML = `<option value="all">全部题型</option>` + currentTypes().map((t) => `<option value="${t}">${t}</option>`).join("");
      const options = (window.SCORING_CATEGORIES || []).map((category) => `<option value="${escHtml(category)}">${escHtml(category)}</option>`).join("");
      document.getElementById("wrongScoringFilter").innerHTML = '<option value="all">全部踩分点</option>' + options;
      document.getElementById("practiceScoringCategory").innerHTML = '<option value="all">全部类别</option>' + options;
      resetWrongFilters();
      document.getElementById("practiceScoringScope").value = "missed";
      const levels = new Set(BANK.questions.map((q) => String(q.difficulty)));
      document.querySelectorAll("#builderDiffChips [data-diff], #chDiffFilter option").forEach((item) => {
        const level = item.dataset.diff || item.value;
        item.hidden = level !== "all" && !levels.has(level);
      });
    }
    function resetWrongFilters() {
      for (const id of ["wrongChapterFilter", "wrongTypeFilter", "wrongTagFilter", "wrongScoringFilter"]) {
        document.getElementById(id).value = "all";
      }
      document.getElementById("wrongDueOnly").checked = false;
      document.getElementById("wrongSearchInput").value = "";
    }
    function getFilteredWrongQuestions() {
      return filterWrongQuestions(BANK.questions, state.wrong, {
        chapter: document.getElementById("wrongChapterFilter").value,
        type: document.getElementById("wrongTypeFilter").value,
        tag: document.getElementById("wrongTagFilter").value,
        category: document.getElementById("wrongScoringFilter").value,
        keyword: document.getElementById("wrongSearchInput").value,
        dueOnly: document.getElementById("wrongDueOnly").checked
      }, (q, category) => scoringPoints(q).some((point) => point.category === category && point.assessed && !point.passed));
    }
    function updateWrongCounts(list) {
      const due = dueQuestionIds(BANK.questions, state.wrong).length;
      const total = BANK.questions.filter((q) => state.wrong[q.id]).length;
      document.getElementById("wrongReviewHint").textContent = `共 ${total} 道错题，${due} 道已到期。到期后答对，依次间隔 1、3、7、14 天复习。答错立即回到待复习。`;
      const button = document.getElementById("btnPracticeDue");
      button.disabled = !due;
      button.textContent = `复习到期题 · ${due}`;
      document.getElementById("btnPracticeAllWrong").disabled = !total;
      document.getElementById("btnClearWrongConfirm").disabled = !total;
      document.getElementById("wrongMatchCount").textContent = `匹配 ${list.length} / ${total} 题`;
      document.getElementById("btnPracticeFilteredWrong").disabled = !list.length;
      return total;
    }
    function renderScoringAnalysis() {
      const chapters2 = document.getElementById("wrongChapterFilter").value;
      const type = document.getElementById("wrongTypeFilter").value;
      const counts = Object.fromEntries((window.SCORING_CATEGORIES || []).map((category) => [category, { total: 0, missed: 0 }]));
      for (const q of BANK.questions) {
        if (!state.scoringReviews[q.id] || chapters2 !== "all" && q.chapterId !== chapters2 || type !== "all" && q.type !== type) continue;
        for (const point of scoringPoints(q)) {
          if (!point.assessed || !counts[point.category]) continue;
          const count = counts[point.category];
          count.total++;
          if (!point.passed) count.missed++;
        }
      }
      const categories = Object.entries(counts).filter(([, count]) => count.total);
      document.getElementById("wrongScoringAnalysis").innerHTML = categories.length ? categories.sort((a, b) => b[1].missed - a[1].missed).map(([category, count]) => `
          <div class="scoring-analysis-row">
            <span>${escHtml(category)}</span>
            <span>待补强 <b>${count.missed}</b> / 已评 ${count.total}</span>
            <meter min="0" max="${count.total}" value="${count.missed}" aria-label="${escHtml(category)}待补强占比"></meter>
          </div>`).join("") : '<p class="muted-text">当前章节和题型暂无自评。做题后展开答案并保存自评即可查看分析。</p>';
      updateScoringPracticeButton();
    }
    function updateScoringPracticeButton() {
      const count = getScoringPracticeQuestions().length;
      const button = document.getElementById("btnPracticeScoring");
      button.disabled = !count;
      button.textContent = count ? "开始专项（" + count + " 题）" : "暂无匹配题目";
    }
    function getScoringPracticeQuestions() {
      const chapter = document.getElementById("wrongChapterFilter").value;
      const type = document.getElementById("wrongTypeFilter").value;
      const category = document.getElementById("practiceScoringCategory").value;
      const onlyMissed = document.getElementById("practiceScoringScope").value === "missed";
      return BANK.questions.filter((q) => (chapter === "all" || q.chapterId === chapter) && (type === "all" || q.type === type) && (!onlyMissed || state.scoringReviews[q.id]) && scoringPoints(q).some((point) => (category === "all" || point.category === category) && (!onlyMissed || point.assessed && !point.passed)));
    }
    function scheduleReviewRefresh() {
      clearTimeout(calendarTimer);
      const now = /* @__PURE__ */ new Date();
      const day = now.toDateString();
      if (day !== reviewDay) {
        reviewDay = day;
        refreshShelf();
        if (ui.view === "wrong") {
          if (document.getElementById("wrongDueOnly").checked) renderWrongView();
          else {
            updateWrongCounts(getFilteredWrongQuestions());
            document.querySelectorAll("#wrongListContainer .q-card").forEach((card) => {
              card.querySelector(".review-time").textContent = reviewLabel(state.wrong[card.dataset.qid]);
            });
          }
        }
        if (modalStack[modalStack.length - 1] === "statsModal") openStatsModal();
      }
      const next = new Date(now);
      next.setHours(24, 0, 0, 0);
      calendarTimer = setTimeout(scheduleReviewRefresh, next - now + 100);
    }
    function renderWrongView() {
      renderScoringAnalysis();
      const list = getFilteredWrongQuestions();
      const totalWrong = updateWrongCounts(list);
      renderWrongList(
        document.getElementById("wrongListContainer"),
        list,
        totalWrong,
        { buildBrowseCardHtml, bindBrowseCardEvents, renderMath }
      );
    }
    function renderPapersView() {
      renderPapers(document.getElementById("papersGrid"), BANK.questions, state.mastered, startPracticeSession);
      renderCourseLibrary(document.getElementById("courseLibrary"), window.COURSE_LIBRARY?.[activeSubject.id], isAndroidApp);
    }
    function openSubjectModal() {
      const body = document.getElementById("subjectModalBody");
      body.innerHTML = `
      <h4 class="picker-heading">速通课程</h4>
      ${courseChoices()}
      <h4 class="picker-heading">刷题科目</h4>
      <div class="subject-grid">
        ${SUBJECTS.map((s) => {
        const isCur = s.id === activeSubject.id;
        const isReady = s.status === "ready" && SUBJECT_BANKS[s.id];
        return `
            <div class="subject-card ${isCur ? "active-subj" : ""} ${!isReady ? "planned-subj" : ""}">
              <div class="subject-card-head">
                <strong class="subject-card-name">${escHtml(s.name)}</strong>
                <span class="pill ${isCur ? "pill-ink" : isReady ? "pill-slate" : "pill-gold"}">${isCur ? "当前科目" : isReady ? "已上线" : "已预留"}</span>
              </div>
              <div style="font-family:var(--oe-font-serif);font-size:0.88rem;">${escHtml(s.desc)}</div>
              <div style="margin-top:auto;padding-top:6px;">
                ${isReady ? `<button class="btn btn-sm ${isCur ? "btn-outline" : "btn-primary"} btn-pick-subj" aria-label="${isCur ? "正在学习" : "切换至"}${escHtml(s.name)}" data-sid="${s.id}" ${isCur ? "disabled" : ""}>${isCur ? "正在学习" : "切换至此科目"}</button>` : ""}
              </div>
            </div>
          `;
      }).join("")}
      </div>
    `;
      body.querySelectorAll(".btn-pick-subj").forEach((btn) => {
        btn.addEventListener("click", () => {
          const sid = btn.dataset.sid;
          if (!SUBJECT_BANKS[sid]) return;
          if (ui.session) suspendPractice();
          rootState.activeSubjectId = sid;
          ({ subject: activeSubject, bank: BANK, chapterMap: CHAPTER_MAP, questionMap: QUESTION_MAP } = openSubject(SUBJECTS, SUBJECT_BANKS, sid));
          state = normalizeSubjectState();
          ui.activeChapterId = BANK.chapters[0]?.id || "ch1";
          Object.assign(ui, {
            activeKp: null,
            chType: "all",
            chSourceCat: "all",
            chAnsSrc: "all",
            chCalcLoad: "all",
            chDiff: "all",
            chStatus: "all",
            chSearch: ""
          });
          saveState();
          refreshHeaderMeta();
          initWrongFilters();
          resetPracticeAndRefreshCurrentView();
          setModalVisibility("subjectModal", false);
          showToast(`已切换科目：${activeSubject.name}`);
        });
      });
      setModalVisibility("subjectModal", true);
    }
    function compareSemver(a, b) {
      const pa = String(a || "0").replace(/^v/i, "").split(".").map(Number);
      const pb = String(b || "0").replace(/^v/i, "").split(".").map(Number);
      for (let i = 0; i < 3; i++) {
        const da = pa[i] || 0, db = pb[i] || 0;
        if (da > db) return 1;
        if (da < db) return -1;
      }
      return 0;
    }
    async function detectDesktopHost() {
      if (isAndroidApp || !["127.0.0.1", "localhost"].includes(location.hostname)) return;
      try {
        const resp = await fetch("/api/info", { cache: "no-store" });
        if (resp.ok) {
          const info = await resp.json();
          if (info && info.mode === "desktop") {
            runtime.isDesktopHost = true;
            document.getElementById("aboutRuntimeMode").textContent = "Windows 桌面客户端（支持一键热更新）";
            setInterval(() => {
              fetch("/api/ping", { cache: "no-store" }).catch(() => {
              });
            }, 5e3);
            window.addEventListener("beforeunload", () => {
              try {
                navigator.sendBeacon("/api/bye");
              } catch (e) {
              }
            });
          }
        }
      } catch (e) {
      }
    }
    const platform = () => ({
      isAndroid: isAndroidApp,
      isDesktop: runtime.isDesktopHost,
      owner: APP_CONFIG.githubOwner,
      repo: APP_CONFIG.githubRepo
    });
    let updateInProgress = false;
    async function checkUpdates(silent = false) {
      const status = document.getElementById("updateStatusMsg");
      const check = document.getElementById("btnCheckUpdate");
      const apply = document.getElementById("btnDoUpdate");
      const notes = document.getElementById("updateReleaseNotes");
      const dot = document.getElementById("navUpdateDot");
      if (updateInProgress || check.disabled) return;
      check.disabled = true;
      status.textContent = "正在检查最新版本…";
      apply.classList.add("hidden");
      notes.classList.add("hidden");
      try {
        const data = await checkUpdate(platform());
        const current = data.currentVersion || APP_CONFIG.version;
        const comparison = compareSemver(data.latestVersion, current);
        const available = isAndroidApp ? data.status === "available" : comparison > 0;
        if (!isAndroidApp && comparison < 0) {
          status.textContent = "查询到的版本低于本机 v" + current + "，版本信息可能仍在同步，请稍后重试。";
          dot.classList.add("hidden");
          return;
        }
        if (available) {
          status.textContent = "发现新版本 v" + data.latestVersion + "（当前 v" + current + "）";
          apply.textContent = isAndroidApp ? "下载并安装" : "一键更新到最新版";
        } else {
          status.textContent = "当前已是最新版本（v" + current + "）。";
          apply.textContent = "检查网页更新";
        }
        apply.classList.toggle("hidden", !available && (silent || isAndroidApp || runtime.isDesktopHost));
        dot.classList.toggle("hidden", !available);
        notes.textContent = data.notes || "";
        notes.classList.toggle("hidden", !available || !data.notes);
      } catch (error) {
        status.textContent = error.message || "暂时无法检查更新，请稍后重试。";
        dot.classList.add("hidden");
      } finally {
        check.disabled = false;
      }
    }
    async function performOneClickUpdate() {
      const status = document.getElementById("updateStatusMsg");
      const check = document.getElementById("btnCheckUpdate");
      const apply = document.getElementById("btnDoUpdate");
      if (updateInProgress || check.disabled) return;
      if ((saveTimer != null || ui.session || progress.error) && !saveState()) {
        status.textContent = "学习进度暂时无法写入，请先导出备份并处理存储问题，再更新。";
        return;
      }
      updateInProgress = check.disabled = apply.disabled = true;
      try {
        const message = await applyUpdate(platform(), (text) => {
          status.textContent = text;
        });
        if (message) status.textContent = message;
      } catch (error) {
        status.textContent = error.message || "更新失败，请重试。";
      } finally {
        updateInProgress = check.disabled = apply.disabled = false;
      }
    }
    function openLightbox(src, caption) {
      document.getElementById("lightboxImg").src = src;
      document.getElementById("lightboxCaption").textContent = caption || "原卷高清图示";
      setModalVisibility("lightboxModal", true);
    }
    function openStatsModal() {
      const total = BANK.questions.length;
      const mastered = Object.keys(state.mastered).filter((id) => QUESTION_MAP[id]).length;
      const wrong = Object.keys(state.wrong).filter((id) => QUESTION_MAP[id]).length;
      const pct = total ? Math.round(mastered / total * 100) : 0;
      const unseen = BANK.questions.filter((q) => !hasPracticed(state, q.id));
      const due = dueQuestionIds(BANK.questions, state.wrong);
      const batchSize = Math.min(unseen.length, 10);
      const chRows = BANK.chapters.map((ch) => {
        const qs = BANK.questions.filter((q) => q.chapterId === ch.id);
        const m = qs.filter((q) => state.mastered[q.id]).length;
        const w = qs.filter((q) => state.wrong[q.id]).length;
        const p = qs.length ? Math.round(m / qs.length * 100) : 0;
        return `
        <div class="stats-ch-row">
          <span>第${ch.num}章 ${escHtml(ch.shortTitle)}</span>
          <div class="stats-bar"><div class="stats-bar-fill" style="width:${p}%"></div></div>
          <span class="num" style="text-align:right;">${m}/${qs.length}${w ? ` (<span style="color:var(--oe-crimson)">${w}错</span>)` : ""}</span>
        </div>
      `;
      }).join("");
      document.getElementById("statsModalBody").innerHTML = `
      <div class="stats-grid">
        <div class="stat-box-light"><div class="stat-val">${total}</div><div class="stat-lbl">题库总题数</div></div>
        <div class="stat-box-light"><div class="stat-val">${mastered}</div><div class="stat-lbl">已掌握</div></div>
        <div class="stat-box-light"><div class="stat-val" style="color:var(--oe-crimson)">${wrong}</div><div class="stat-lbl">错题库</div></div>
        <div class="stat-box-light"><div class="stat-val">${pct}%</div><div class="stat-lbl">总掌握率</div></div>
      </div>
      <div class="stats-practice">
        <span>还有 <b>${unseen.length}</b> 道未做 · <b>${due.length}</b> 道错题到期</span>
        ${batchSize ? `<button class="btn btn-sm btn-primary" id="btnStatsNew">练 ${batchSize} 道未做题</button>` : ""}
        ${due.length ? '<button class="btn btn-sm btn-outline" id="btnStatsDue">复习到期题</button>' : ""}
      </div>
      <h4 style="margin:14px 0 10px;color:var(--oe-ink);font-size:0.9rem;">各章节掌握进度</h4>
      ${chRows}
    `;
      document.getElementById("btnStatsNew")?.addEventListener("click", () => {
        setModalVisibility("statsModal", false);
        startPracticeSession(shuffle(unseen).slice(0, batchSize).map((q) => q.id), "未做题速练");
      });
      document.getElementById("btnStatsDue")?.addEventListener("click", () => {
        setModalVisibility("statsModal", false);
        startDueReview();
      });
      if (!modalStack.includes("statsModal")) setModalVisibility("statsModal", true);
    }
    function refreshHeaderMeta() {
      document.title = `${APP_CONFIG.appName} · ${APP_CONFIG.appSubtitle}`;
      document.getElementById("activeSubjectName").textContent = activeSubject.name;
      document.getElementById("navVersionText").textContent = `v${APP_CONFIG.version}`;
      document.getElementById("aboutAppName").textContent = APP_CONFIG.appName;
      document.getElementById("aboutCurVer").textContent = `v${APP_CONFIG.version}`;
      const repoUrl = `https://github.com/${APP_CONFIG.githubOwner}/${APP_CONFIG.githubRepo}`;
      const pagesUrl = `https://${APP_CONFIG.githubOwner}.github.io/${APP_CONFIG.githubRepo}/`;
      document.getElementById("aboutAuthorLink").textContent = APP_CONFIG.author;
      document.getElementById("aboutAuthorLink").href = `https://github.com/${APP_CONFIG.githubOwner}`;
      document.getElementById("aboutRepoLink").textContent = `${APP_CONFIG.githubOwner}/${APP_CONFIG.githubRepo}`;
      document.getElementById("aboutRepoLink").href = repoUrl;
      document.getElementById("aboutPagesLink").href = pagesUrl;
    }
    function resetChapterFilters(keepKnowledgePoint = false) {
      if (!keepKnowledgePoint) ui.activeKp = null;
      ui.chType = "all";
      ui.chSourceCat = "all";
      for (const key of ["chAnsSrc", "chCalcLoad", "chDiff", "chStatus"]) {
        ui[key] = "all";
        document.getElementById(`${key}Filter`).value = "all";
      }
      ui.chSearch = "";
      document.getElementById("chSearchInput").value = "";
      renderChapterView();
    }
    function resetImport() {
      pendingImport = null;
      importRevision++;
      document.getElementById("inputImportData").value = "";
      document.getElementById("backupPreview").classList.add("hidden");
      document.getElementById("backupMsg").textContent = "";
    }
    function downloadBackup(text, prefix) {
      const a = document.createElement("a");
      const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
      a.href = url;
      a.download = `巴比伦_${prefix}_${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 6e4);
      document.getElementById("backupMsg").textContent = "已请求导出，请确认文件已保存。";
    }
    async function previewImport(file) {
      resetImport();
      if (!file) return;
      const revision = importRevision;
      const message = document.getElementById("backupMsg");
      message.textContent = "正在检查备份…";
      try {
        const text = await file.text();
        if (revision !== importRevision) return;
        const candidate = importBackup(text, rootState, activeSubject, BANK, SUBJECT_BANKS);
        const summary = [];
        for (const [sid, value] of Object.entries(candidate.bySubject)) {
          if (value === rootState.bySubject[sid]) continue;
          const subject = SUBJECTS.find((s) => s.id === sid);
          if (!subject || !SUBJECT_BANKS[sid]) throw new Error("Unknown subject");
          const entry = ensureSubjectState(candidate, sid, subject, SUBJECT_BANKS[sid]);
          const count = (data) => Object.keys(data).length;
          summary.push(`${subject.name} · 已掌握 ${count(entry.mastered)} · 错题 ${count(entry.wrong)} · 草稿 ${count(entry.drafts)}${entry.practice ? " · 有未完成练习" : ""}`);
        }
        if (!summary.length) throw new Error("Empty backup");
        pendingImport = candidate;
        message.textContent = progress.recovery !== null ? "确认后将先在本机另存无法读取的原始记录，随后用下列数据恢复。你也可以先将原始记录导出。" : "确认后仅替换下列科目的进度、续练和组卷设置，其他科目保留。建议先导出当前进度。";
        document.getElementById("backupDetail").textContent = summary.join("\n");
        document.getElementById("backupPreview").classList.remove("hidden");
        document.getElementById("btnCancelImport").focus();
      } catch {
        if (revision === importRevision) message.textContent = "无法读取或备份格式无效。原学习记录未更改。";
      }
    }
    function commitImport() {
      if (!pendingImport) return;
      const message = document.getElementById("backupMsg");
      if (!progress.commit(pendingImport, true)) {
        showStorageStatus();
        message.textContent = "未能写入备份，当前学习记录未替换。请检查可用空间或其他打开的窗口。";
        return;
      }
      clearTimeout(saveTimer);
      saveTimer = null;
      const changed = pendingImport.bySubject[activeSubject.id] !== state;
      rootState = pendingImport;
      resetImport();
      showStorageStatus();
      if (changed) {
        state = normalizeSubjectState();
        initWrongFilters();
        updateWrongBadge();
        resetPracticeAndRefreshCurrentView();
      }
      message.textContent = "导入成功，所选科目的学习进度已恢复。";
    }
    function initEvents() {
      document.querySelectorAll(".modal").forEach((modal) => {
        modal.setAttribute("role", "dialog");
        modal.setAttribute("aria-modal", "true");
        if (modal.classList.contains("hidden")) {
          modal.inert = true;
          modal.setAttribute("aria-hidden", "true");
        }
      });
      document.querySelectorAll(".nav-tab, .m-nav-btn").forEach((btn) => {
        btn.addEventListener("click", () => switchView(btn.dataset.view));
      });
      document.getElementById("confirmAction").addEventListener("click", () => {
        const action = pendingAction;
        setModalVisibility("confirmModal", false);
        action?.();
      });
      document.getElementById("btnSubjectModal").addEventListener("click", openSubjectModal);
      document.getElementById("btnAboutModal").addEventListener("click", () => setModalVisibility("aboutModal", true));
      document.getElementById("btnCheckUpdate").addEventListener("click", () => checkUpdates(false));
      document.getElementById("btnDoUpdate").addEventListener("click", performOneClickUpdate);
      document.getElementById("btnToggleChapterSidebar").addEventListener("click", toggleChapterSidebar);
      document.getElementById("btnCloseChapterSidebar").addEventListener("click", () => setMobileChapterSidebar(false, true));
      document.getElementById("chapterSidebarScrim").addEventListener("click", () => setMobileChapterSidebar(false, true));
      const handleSidebarMediaChange = () => {
        const sidebar = document.getElementById("chapterSidebar");
        const focusWasInSidebar = sidebar.contains(document.activeElement);
        setMobileChapterSidebar(false);
        if (focusWasInSidebar) {
          document.getElementById("btnToggleChapterSidebar")?.focus({ preventScroll: true });
        }
      };
      if (chapterSidebarMedia.addEventListener) chapterSidebarMedia.addEventListener("change", handleSidebarMediaChange);
      else chapterSidebarMedia.addListener(handleSidebarMediaChange);
      document.addEventListener("keydown", (event) => {
        const activeModal = modalStack.length ? document.getElementById(modalStack[modalStack.length - 1]) : null;
        if (document.body.classList.contains("em-reading")) return;
        if (event.key === "Escape" && activeModal) {
          event.preventDefault();
          setModalVisibility(activeModal.id, false);
          return;
        }
        if (event.key === "Tab" && activeModal) {
          const focusable = [...activeModal.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex="0"]')].filter((element) => element.getClientRects().length > 0);
          if (!focusable.length) {
            event.preventDefault();
            return;
          }
          const first = focusable[0];
          const last = focusable[focusable.length - 1];
          const active = document.activeElement;
          if (event.shiftKey && (active === first || !activeModal.contains(active))) {
            event.preventDefault();
            last.focus({ preventScroll: true });
          } else if (!event.shiftKey && (active === last || !activeModal.contains(active))) {
            event.preventDefault();
            first.focus({ preventScroll: true });
          }
          return;
        }
        if (event.key === "Tab" && chapterSidebarMedia.matches && ui.chapterSidebarMobileOpen) {
          const sidebar = document.getElementById("chapterSidebar");
          const focusable = [...sidebar.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter((el) => el.getClientRects().length > 0);
          if (!focusable.length) {
            event.preventDefault();
            return;
          }
          const first = focusable[0];
          const last = focusable[focusable.length - 1];
          const active = document.activeElement;
          if (event.shiftKey && (active === first || !sidebar.contains(active))) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && (active === last || !sidebar.contains(active))) {
            event.preventDefault();
            first.focus();
          }
          return;
        }
        if (event.key === "Escape" && chapterSidebarMedia.matches && ui.chapterSidebarMobileOpen) {
          event.preventDefault();
          setMobileChapterSidebar(false, true);
        }
      });
      document.getElementById("btnToggleKbCollapse").addEventListener("click", () => {
        ui.kbCollapsed = !ui.kbCollapsed;
        document.getElementById("kpCardsGrid").classList.toggle("hidden", ui.kbCollapsed);
        const button = document.getElementById("btnToggleKbCollapse");
        button.setAttribute("aria-expanded", String(!ui.kbCollapsed));
        button.textContent = ui.kbCollapsed ? "展开知识点" : "收起知识点";
      });
      document.getElementById("btnPracticeThisChapter").addEventListener("click", () => {
        const qs = BANK.questions.filter((q) => q.chapterId === ui.activeChapterId);
        const ch = CHAPTER_MAP[ui.activeChapterId];
        startPracticeSession(qs.map((q) => q.id), `${ch.title} · 整章刷题`);
      });
      document.getElementById("btnStartFilteredPractice").addEventListener("click", () => {
        const qs = getFilteredChapterQuestions();
        startPracticeSession(qs.map((q) => q.id), `筛选专项 · ${qs.length} 题`);
      });
      document.getElementById("chSourceCatFilter").addEventListener("click", (e) => {
        const button = e.target.closest("[data-srccat]");
        if (!button) return;
        ui.chSourceCat = toggleSource(ui.chSourceCat, button.dataset.srccat);
        renderChapterQuestions();
      });
      document.getElementById("chAnsSrcFilter").addEventListener("change", (e) => {
        ui.chAnsSrc = e.target.value;
        renderChapterQuestions();
      });
      document.getElementById("chCalcLoadFilter").addEventListener("change", (e) => {
        ui.chCalcLoad = e.target.value;
        renderChapterQuestions();
      });
      document.getElementById("chDiffFilter").addEventListener("change", (e) => {
        ui.chDiff = e.target.value;
        renderChapterQuestions();
      });
      document.getElementById("chStatusFilter").addEventListener("change", (e) => {
        ui.chStatus = e.target.value;
        renderChapterQuestions();
      });
      document.getElementById("chSearchInput").addEventListener("input", (e) => {
        ui.chSearch = e.target.value;
        renderChapterQuestions();
      });
      document.getElementById("btnResetChFilters").addEventListener("click", () => resetChapterFilters());
      document.getElementById("btnPresetMock106").addEventListener("click", () => applyQuickCounts(mockTypeCounts(currentMock())));
      document.getElementById("btnInstantMock106").addEventListener("click", () => startSubjectMock(2025));
      document.getElementById("btnInstantMock2024").addEventListener("click", () => startSubjectMock(2024));
      document.getElementById("btnPresetObj").addEventListener("click", () => applyQuickCounts(currentMock().objective));
      document.getElementById("btnPresetBig").addEventListener("click", () => applyQuickCounts(currentMock().big));
      document.getElementById("btnZeroAllCounts").addEventListener("click", () => {
        const prefs = getPrefs();
        currentTypes().forEach((t) => {
          prefs.typeCounts[t] = 0;
        });
        saveState();
        renderBuilderPanel();
      });
      document.getElementById("btnResetBuilderDefaults").addEventListener("click", () => {
        state.builderPrefs = getDefaultBuilderPrefs(activeSubject, BANK);
        saveState();
        renderBuilderPanel();
        showToast("已恢复当前科目的默认配置");
      });
      document.querySelectorAll("[data-ch-preset]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const prefs = getPrefs();
          const p = btn.dataset.chPreset;
          if (p === "default") prefs.selChapters = defaultChapters();
          if (p === "all") prefs.selChapters = BANK.chapters.map((c) => c.id);
          if (p === "classic") prefs.selChapters = BANK.chapters.slice(0, 6).map((chapter) => chapter.id);
          if (p === "modern") prefs.selChapters = BANK.chapters.map((chapter) => chapter.id).filter((id) => !defaultChapters().includes(id));
          if (p === "none") prefs.selChapters = [];
          saveState();
          renderBuilderPanel();
        });
      });
      document.querySelectorAll("#builderOrderChips .chip").forEach((btn) => {
        btn.addEventListener("click", () => {
          getPrefs().orderMode = btn.dataset.order;
          saveState();
          renderBuilderPanel();
        });
      });
      document.querySelectorAll("#builderCalcChips .chip").forEach((btn) => {
        btn.addEventListener("click", () => {
          getPrefs().bigCalcLoad = btn.dataset.calc;
          saveState();
          renderBuilderPanel();
        });
      });
      document.querySelectorAll("#builderAnsSrcChips .chip").forEach((btn) => {
        btn.addEventListener("click", () => {
          getPrefs().ansSrc = btn.dataset.anssrc;
          saveState();
          renderBuilderPanel();
        });
      });
      document.getElementById("builderSrcCatChips").addEventListener("click", (e) => {
        const button = e.target.closest("[data-srccat]");
        if (!button) return;
        const prefs = getPrefs();
        prefs.srcCat = toggleSource(prefs.srcCat, button.dataset.srccat);
        saveState();
        renderBuilderPanel();
      });
      document.querySelectorAll("#builderDiffChips .chip").forEach((btn) => {
        btn.addEventListener("click", () => {
          getPrefs().diff = btn.dataset.diff;
          saveState();
          renderBuilderPanel();
        });
      });
      document.querySelectorAll("#builderPoolChips .chip").forEach((btn) => {
        btn.addEventListener("click", () => {
          getPrefs().pool = btn.dataset.pool;
          saveState();
          renderBuilderPanel();
        });
      });
      document.getElementById("btnGenerateQuiz").addEventListener("click", () => generateCustomQuiz());
      document.getElementById("btnExitRunner").addEventListener("click", () => {
        showBuilderPanel();
        window.scrollTo({ top: 0, behavior: "instant" });
        document.getElementById("btnResumePractice")?.focus({ preventScroll: true });
        if (!progress.error) showToast("已保存，可随时继续练习");
      });
      document.getElementById("btnEndSession").addEventListener("click", finishPracticeSession);
      document.getElementById("btnNextPending").addEventListener("click", () => jumpInPractice("pending"));
      document.getElementById("btnNextFlagged").addEventListener("click", () => jumpInPractice("flagged"));
      document.getElementById("runnerDots").addEventListener("click", (e) => {
        const button = e.target.closest("[data-dot]");
        if (button) goToQuestion(Number(button.dataset.dot));
      });
      document.getElementById("btnToggleTimer").addEventListener("click", () => {
        if (!ui.session) return;
        ui.session.paused = !ui.session.paused;
        syncPracticeTimer();
        saveState();
      });
      const flushProgress = () => {
        stopSessionTimer();
        if (ui.session || saveTimer != null) saveState();
      };
      window.addEventListener("pagehide", flushProgress);
      window.addEventListener("pageshow", () => {
        syncPracticeTimer();
        scheduleReviewRefresh();
      });
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) flushProgress();
        else {
          syncPracticeTimer();
          scheduleReviewRefresh();
        }
      });
      document.addEventListener("submit", saveScoringReview);
      document.getElementById("runnerCard").addEventListener("change", (event) => {
        const form = event.target.closest(".scoring-review");
        if (!form || !ui.session) return;
        const id = form.dataset.qid;
        const selected = new Set(new FormData(form).getAll("passed"));
        ui.session.checklistDrafts[id] = scoringPoints(QUESTION_MAP[id]).filter((_, i) => selected.has(String(i))).map((point) => point.text);
        form.querySelector(".scoring-review-status").textContent = "勾选已暂存，点击保存自评后计入统计";
        queueSave();
      });
      ["practiceScoringCategory", "practiceScoringScope"].forEach((id) => {
        document.getElementById(id).addEventListener("change", updateScoringPracticeButton);
      });
      document.getElementById("btnPracticeScoring").addEventListener("click", () => {
        const questions = getScoringPracticeQuestions();
        const category = document.getElementById("practiceScoringCategory").selectedOptions[0].textContent;
        if (questions.length) startPracticeSession(questions.map((q) => q.id), "踩分点专项 · " + category);
      });
      ["wrongChapterFilter", "wrongTypeFilter", "wrongTagFilter", "wrongScoringFilter", "wrongDueOnly"].forEach((id) => {
        document.getElementById(id).addEventListener("change", renderWrongView);
      });
      document.getElementById("wrongSearchInput").addEventListener("input", renderWrongView);
      document.getElementById("btnResetWrong").addEventListener("click", () => {
        resetWrongFilters();
        renderWrongView();
      });
      document.getElementById("btnPracticeDue").addEventListener("click", startDueReview);
      document.getElementById("btnPracticeFilteredWrong").addEventListener("click", () => {
        const list = getFilteredWrongQuestions();
        if (list.length) startPracticeSession(list.map((q) => q.id), `错题筛选重练 · ${list.length} 题`);
        else renderWrongView();
      });
      document.getElementById("btnPracticeAllWrong").addEventListener("click", () => {
        const ids = Object.keys(state.wrong).filter((id) => QUESTION_MAP[id]);
        if (!ids.length) {
          showToast("错题库为空");
          return;
        }
        startPracticeSession(shuffle(ids), `错题库全量重练 · ${ids.length} 题`);
      });
      document.getElementById("btnClearWrongConfirm").addEventListener("click", () => {
        if (!Object.keys(state.wrong).length) return;
        confirmAction("清空当前科目的错题库？", `将删除「${activeSubject.name}」的全部错题、复盘笔记和复习安排。建议先导出备份。`, "清空错题库", () => {
          state.wrong = {};
          saveState();
          renderWrongView();
          showToast("错题库已清空");
        });
      });
      document.getElementById("btnStatsModal").addEventListener("click", openStatsModal);
      const openBackup = () => {
        resetImport();
        setModalVisibility("backupModal", true);
      };
      document.getElementById("btnBackupModal").addEventListener("click", openBackup);
      document.getElementById("btnBackupWarning").addEventListener("click", openBackup);
      document.querySelectorAll("[data-close-modal]").forEach((el) => {
        el.addEventListener("click", () => setModalVisibility(el.dataset.closeModal, false));
      });
      document.getElementById("btnExportData").addEventListener("click", () => {
        downloadBackup(JSON.stringify(rootState, null, 2), "进度备份");
      });
      document.getElementById("btnExportRecovery").addEventListener("click", () => {
        const raw = progress.recovery ?? progress.archive;
        if (raw !== null) downloadBackup(raw, "原始记录");
      });
      const fileInput = document.getElementById("inputImportData");
      document.getElementById("btnImportData").addEventListener("click", () => fileInput.click());
      fileInput.addEventListener("change", () => previewImport(fileInput.files[0]));
      document.getElementById("btnConfirmImport").addEventListener("click", commitImport);
      document.getElementById("btnCancelImport").addEventListener("click", () => {
        resetImport();
        document.getElementById("btnImportData").focus();
      });
      document.addEventListener("keydown", (e) => {
        const s = ui.session;
        if (!s || modalStack.length || ui.view !== "builder" || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.isComposing || e.repeat) return;
        if (e.target.closest?.("input, textarea, select, [contenteditable], .scoring-review, a[href]")) return;
        const id = s.ids[s.idx];
        const key = e.key.toLowerCase();
        if ((e.code === "Space" || key === " " || key === "spacebar") && !e.target.closest?.("button")) toggleReveal();
        else if (key === "arrowright") goToQuestion(s.idx + 1);
        else if (key === "arrowleft") goToQuestion(s.idx - 1);
        else if (key === "w") toggleRunnerWrong(id);
        else if (key === "m") toggleRunnerMaster(id);
        else if (key === "f") toggleFlag();
        else if (/^[1-4]$/.test(key)) {
          document.querySelectorAll("#runnerCard [data-opt]")[Number(key) - 1]?.click();
        } else return;
        e.preventDefault();
      });
    }
    function initWindowControls() {
      const api = window.pywebview?.api;
      if (!api?.window_action) return;
      const controls = document.getElementById("windowControls");
      if (!controls.hidden) return;
      controls.hidden = false;
      document.querySelector(".window-drag-space").hidden = false;
      document.body.classList.add("native-window");
      controls.addEventListener("click", (event) => {
        const button = event.target.closest("[data-window-action]");
        if (button) api.window_action(button.dataset.windowAction).then((accepted) => {
          if (accepted === false) showToast("窗口操作暂不可用");
        }).catch(() => showToast("窗口操作暂不可用"));
      });
      document.querySelectorAll(".pywebview-drag-region").forEach((region) => {
        region.addEventListener("dblclick", () => api.window_action("maximize").catch(() => {
        }));
      });
    }
    function registerPwa() {
      if ("serviceWorker" in navigator && location.protocol.startsWith("http") && !runtime.isDesktopHost && !isAndroidApp) {
        navigator.serviceWorker.register("./sw.js").catch(() => {
        });
      }
    }
    async function boot() {
      window.addEventListener("pywebviewready", initWindowControls);
      initWindowControls();
      showStorageStatus();
      refreshHeaderMeta();
      updateWrongBadge();
      initWrongFilters();
      initEvents();
      bindElectricStudy(document.getElementById("emStudyEntry"), isAndroidApp);
      renderChapterView();
      renderBuilderPanel();
      refreshShelf();
      scheduleReviewRefresh();
      if (location.hash === "#papers") switchView("papers");
      if (location.hash === "#subjects") openSubjectModal();
      await detectDesktopHost();
      registerPwa();
      if (isAndroidApp) {
        document.getElementById("aboutRuntimeMode").textContent = "Android 离线应用";
        document.getElementById("updateStatusMsg").textContent = "可在这里检查新版 APK 并在系统界面确认安装。";
      } else {
        checkUpdates(true);
      }
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
    else boot();
  })();
})();
