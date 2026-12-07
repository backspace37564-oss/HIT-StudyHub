// Generated from web/main.mjs by tools/build_web.py
(() => {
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
  async function checkUpdate({ isAndroid, isDesktop, owner, repo }) {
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
    if (isDesktop) {
      const response2 = await fetch("/api/check-update", { cache: "no-store" });
      if (!response2.ok) throw new Error("无法读取 Windows 发布清单。");
      return response2.json();
    }
    const url = `https://api.github.com/repos/${owner}/${repo}/releases/latest`;
    const response = await fetch(url, { headers: { Accept: "application/vnd.github+json" } });
    if (!response.ok) throw new Error("无法读取 GitHub 版本信息。");
    const release = await response.json();
    return { latestVersion: (release.tag_name || "").replace(/^v/i, ""), notes: release.body || "" };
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
    if (!worker) return "网页已是当前版本。";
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
  function getEligiblePoolForType(questions, prefs, state, typeName) {
    const selChSet = new Set(prefs.selChapters);
    return questions.filter((q) => {
      if (q.type !== typeName) return false;
      if (!selChSet.has(q.chapterId)) return false;
      const sourceCategories = selectedSourceCategories(prefs);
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
      const unseen = shuffle(pool.filter((q) => !state.mastered[q.id] && !state.wrong[q.id]));
      const seen = shuffle(pool.filter((q) => state.mastered[q.id] || state.wrong[q.id]));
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
    return questions.filter((q) => {
      if (q.chapterId !== ui.activeChapterId) return false;
      if (ui.activeKp && !matchesKnowledgePoint(q, ui.activeKp, guide)) return false;
      if (ui.chType !== "all" && q.type !== ui.chType) return false;
      if (ui.chSourceCat !== "all" && (q.sourceCategory || "本科真题") !== ui.chSourceCat) return false;
      if (ui.chAnsSrc !== "all" && (q.answerSourceType || "original") !== ui.chAnsSrc) return false;
      if (ui.chCalcLoad !== "all" && q.calcLoad !== ui.chCalcLoad) return false;
      if (ui.chDiff !== "all" && String(q.difficulty) !== ui.chDiff) return false;
      if (ui.chStatus === "unseen" && (state.mastered[q.id] || state.wrong[q.id])) return false;
      if (ui.chStatus === "mastered" && !state.mastered[q.id]) return false;
      if (ui.chStatus === "wrong" && !state.wrong[q.id]) return false;
      if (kw) {
        const hay = `${q.stem} ${(q.knowledgePoints || []).join(" ")} ${q.source} ${q.type} ${q.answerSourceLabel || ""}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }

  // web/mock-exams.mjs
  var section = (type, scores, chapters = [], types = [type]) => ({
    type,
    types,
    scores,
    chapters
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
  function loadAllState(storage) {
    try {
      const raw = storage.getItem(STORAGE_KEY) || storage.getItem("hit_control_bank_state_v1");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.mastered && !parsed.bySubject) {
          return {
            activeSubjectId: "auto_control",
            bySubject: {
              auto_control: {
                mastered: parsed.mastered || {},
                wrong: parsed.wrong || {},
                drafts: parsed.drafts || {},
                builderPrefs: null
              }
            }
          };
        }
        return {
          activeSubjectId: parsed.activeSubjectId || "auto_control",
          bySubject: parsed.bySubject || {}
        };
      }
    } catch (e) {
    }
    return { activeSubjectId: "auto_control", bySubject: {} };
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
  function validateSubjectStateShape(value) {
    if (!isPlainRecord(value)) throw new Error("Invalid subject state");
    for (const key of ["mastered", "wrong", "drafts", "scoringReviews"]) {
      if (value[key] !== void 0 && !isPlainRecord(value[key])) throw new Error(`Invalid ${key} state`);
    }
    if (value.builderPrefs !== void 0 && !isPlainRecord(value.builderPrefs)) {
      throw new Error("Invalid builder preferences");
    }
  }
  function importBackup(text, rootState, subject, bank) {
    const parsed = JSON.parse(text);
    if (!isPlainRecord(parsed)) throw new Error("Invalid backup root");
    if (parsed.bySubject !== void 0) {
      if (!isPlainRecord(parsed.bySubject)) throw new Error("Invalid subject state");
      Object.values(parsed.bySubject).forEach(validateSubjectStateShape);
      const candidate2 = { activeSubjectId: subject.id, bySubject: parsed.bySubject };
      ensureSubjectState(candidate2, subject.id, subject, bank);
      return candidate2;
    }
    validateSubjectStateShape(parsed);
    const candidate = {
      ...rootState,
      bySubject: {
        ...rootState.bySubject,
        [subject.id]: {
          mastered: parsed.mastered || {},
          wrong: parsed.wrong || {},
          drafts: parsed.drafts || {},
          scoringReviews: parsed.scoringReviews || {},
          builderPrefs: parsed.builderPrefs || getDefaultBuilderPrefs(subject, bank)
        }
      }
    };
    ensureSubjectState(candidate, subject.id, subject, bank);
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
      Math.max(0, parseInt(rawCounts[t] ?? defaults.typeCounts[t], 10) || 0)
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
    if (!isPlainRecord(s.wrong)) s.wrong = {};
    if (!isPlainRecord(s.drafts)) s.drafts = {};
    if (!isPlainRecord(s.scoringReviews)) s.scoringReviews = {};
    s.builderPrefs = normalizeBuilderPrefs(s.builderPrefs, activeSubject, BANK);
    return s;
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
      version: "1.8.7",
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
    let rootState;
    try {
      rootState = loadAllState(window.localStorage);
    } catch {
      rootState = loadAllState(null);
    }
    let { subject: activeSubject, bank: BANK, chapterMap: CHAPTER_MAP, questionMap: QUESTION_MAP } = openSubject(SUBJECTS, SUBJECT_BANKS, rootState.activeSubjectId, window.HIT_BANK);
    const currentTypes = () => questionTypesFor(activeSubject.id);
    const currentMock = () => mockProfile(activeSubject.id);
    const normalizeSubjectState = (id) => ensureSubjectState(rootState, id, activeSubject, BANK);
    let state = normalizeSubjectState(activeSubject.id);
    function saveState() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(rootState));
      } catch (e) {
      }
      updateWrongBadge();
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
        if (modal.id !== activeId) modal.inert = true;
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
        const focusTarget = modal.querySelector('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]');
        requestAnimationFrame(() => {
          if (modalStack[modalStack.length - 1] === id) focusTarget?.focus({ preventScroll: true });
        });
        return;
      }
      if (modal.classList.contains("hidden")) return;
      const stackIndex = modalStack.indexOf(id);
      if (stackIndex >= 0) modalStack.splice(stackIndex, 1);
      const previousFocus = modalFocus.get(id);
      modalFocus.delete(id);
      modal.inert = true;
      modal.setAttribute("aria-hidden", "true");
      modal.classList.add("modal-closing");
      syncModalIsolation();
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
      if (d === 1) return "基础";
      if (d === 3) return "拔高";
      return "中等";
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
        const guide = getChapterGuide(ch.id);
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
    function renderChapterView() {
      renderChapterSidebar();
      const ch = CHAPTER_MAP[ui.activeChapterId];
      if (!ch) return;
      const chQs = BANK.questions.filter((q) => q.chapterId === ch.id);
      const masteredCnt = chQs.filter((q) => state.mastered[q.id]).length;
      const wrongCnt = chQs.filter((q) => state.wrong[q.id]).length;
      const origAnsCnt = chQs.filter((q) => (q.answerSourceType || "original") !== "ai").length;
      const numStr = String(ch.num).padStart(2, "0");
      const guide = getChapterGuide(ch.id);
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
      document.getElementById("chSourceCatFilter").value = ui.chSourceCat;
      document.getElementById("chAnsSrcFilter").value = ui.chAnsSrc;
      document.getElementById("chCalcLoadFilter").value = ui.chCalcLoad;
      document.getElementById("chDiffFilter").value = ui.chDiff;
      document.getElementById("chStatusFilter").value = ui.chStatus;
      document.getElementById("chSearchInput").value = ui.chSearch;
    }
    function renderChapterQuestions() {
      syncChapterFilterControls();
      const list = getFilteredChapterQuestions();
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
    function reviewLabel(q) {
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
      if (added) state.wrong[q.id] = { addedAt: Date.now(), tag: "", note: "" };
      saveState();
      form.querySelector(".scoring-review-status").textContent = reviewLabel(q);
      const card = form.closest(".q-card, .runner-card");
      const summary = card?.querySelector(".weak-point-summary");
      if (summary) {
        summary.outerHTML = renderWeakPoints(q);
        renderMath(card.querySelector(".weak-point-summary"));
      }
      if (added) {
        const button = card?.querySelector(".btn-mark-wrong, #btnRunWrong");
        if (button) {
          button.classList.remove("btn-outline");
          button.classList.add("btn-crimson");
          button.textContent = "移出错题库";
        }
        card?.classList.add("is-wrong");
      }
      if (ui.view === "wrong") {
        const visibleIds = new Set(getFilteredWrongQuestions().map((item) => item.id));
        if (!visibleIds.has(q.id)) card?.remove();
        renderScoringAnalysis();
        if (!visibleIds.size) renderWrongView();
      }
      showToast(added ? "已保存自评，未通过的题已加入错题库" : "已保存本题自评");
    }
    function renderAnswer(q) {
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
              <input type="checkbox" name="passed" value="${index}" ${point.passed ? "checked" : ""}>
              <span><b class="scoring-category">${escHtml(point.category)}</b> ${escHtml(point.text)}</span>
            </label></li>`).join("")}
            </ol>
            <div class="scoring-review-actions">
              <button type="submit" class="btn btn-sm btn-outline">保存自评</button>
              <span class="scoring-review-status" role="status">${reviewLabel(q)}</span>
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
            <strong style="font-size:0.8rem;color:var(--oe-gold-text);">错因归类：</strong>
            ${ERROR_TAGS.map((t) => `<button class="chip ${wrongData.tag === t ? "active" : ""} btn-set-wtag" data-qid="${q.id}" data-tag="${t}">${t}</button>`).join("")}
          </div>
          <textarea class="wrong-note-input" data-qid="${q.id}" placeholder="记录错因、边界条件或易错公式...">${escHtml(wrongData.note || "")}</textarea>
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
                ${isWrong ? `<span class="pill pill-crimson">错题</span>` : ""}
                ${isMastered ? `<span class="pill pill-slate">已掌握</span>` : ""}
              </div>
              <div class="q-source"><span class="q-source-label">SOURCE</span><span>题源：${escHtml(q.source)}</span></div>
            </div>
          </div>
        </div>
        <div class="q-stem">${escHtml(q.stem)}</div>
        ${figHtml}
        ${optsHtml}
        ${wrongEditorHtml}
        <div class="q-answer-panel hidden" id="ans-${q.id}">
          ${renderAnswer(q)}
        </div>
        <div class="q-actions">
          <div class="q-actions-left">
            <button class="btn btn-sm btn-primary btn-toggle-ans" data-qid="${q.id}">显示答案与解析</button>
            <button class="btn btn-sm btn-outline btn-single-practice" data-qid="${q.id}">单独刷此题</button>
          </div>
          <div class="q-actions-right">
            <button class="btn btn-sm ${isMastered ? "btn-slate" : "btn-outline"} btn-mark-master" data-qid="${q.id}">
              ${isMastered ? "已掌握" : "标为已掌握"}
            </button>
            <button class="btn btn-sm ${isWrong ? "btn-crimson" : "btn-outline"} btn-mark-wrong" data-qid="${q.id}">
              ${isWrong ? "移出错题库" : "加入错题库"}
            </button>
          </div>
        </div>
      </article>
    `;
    }
    function bindBrowseCardEvents(container) {
      container.querySelectorAll(".btn-toggle-ans").forEach((btn) => {
        btn.addEventListener("click", () => {
          const panel = container.querySelector(`#ans-${CSS.escape(btn.dataset.qid)}`);
          const hidden = panel.classList.toggle("hidden");
          btn.textContent = hidden ? "显示答案与解析" : "隐藏答案与解析";
          if (!hidden) renderMath(panel);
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
          if (ui.view === "chapters") renderChapterView();
          if (ui.view === "wrong") renderWrongView();
        });
      });
      container.querySelectorAll(".btn-mark-wrong").forEach((btn) => {
        btn.addEventListener("click", () => {
          const qid = btn.dataset.qid;
          if (state.wrong[qid]) {
            delete state.wrong[qid];
            showToast("已从错题库移除");
          } else {
            state.wrong[qid] = { addedAt: Date.now(), tag: "", note: "" };
            showToast("已收入错题库");
          }
          saveState();
          if (ui.view === "chapters") renderChapterView();
          if (ui.view === "wrong") renderWrongView();
        });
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
          renderWrongView();
        });
      });
      container.querySelectorAll(".wrong-note-input").forEach((ta) => {
        ta.addEventListener("change", () => {
          const qid = ta.dataset.qid;
          if (!state.wrong[qid]) return;
          const field = ta.dataset.reviewNote ? "strengthening" : "note";
          state.wrong[qid][field] = ta.value;
          saveState();
          showToast("复盘笔记已保存");
        });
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
      extra.textContent = activeSubject.id === "electric_machines" ? "实验与特种电机" : "7–9章";
      const selChSet = new Set(prefs.selChapters);
      const chBox = document.getElementById("builderChapterChecks");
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
      let totalAvail = 0;
      let totalPlanned = 0;
      const planParts = [];
      qtyBox.innerHTML = currentTypes().map((t) => {
        const avail = getEligiblePoolForType(BANK.questions, getPrefs(), state, t).length;
        totalAvail += avail;
        const want = Math.max(0, parseInt(prefs.typeCounts[t], 10) || 0);
        const actual = Math.min(want, avail);
        totalPlanned += actual;
        if (actual > 0) planParts.push(`${t} ${actual} 题`);
        const isBig = BIG_TYPES.has(t);
        return `
        <div class="type-qty-row ${want > 0 ? "active-qty" : ""}">
          <div class="type-qty-info">
            <span class="type-qty-name">${t}${isBig ? ' <small style="color:var(--oe-muted);font-weight:500;">· 主观大题</small>' : ""}</span>
            <span class="type-qty-avail">可选上限 <b class="num">${avail}</b> 题${want > avail ? `（将取满 ${avail} 题）` : ""}</span>
          </div>
          <div class="qty-stepper">
            <button class="qty-btn" data-qdec="${t}">−</button>
            <input type="number" class="qty-input" data-qinp="${t}" min="0" max="${avail}" value="${want}" />
            <button class="qty-btn" data-qinc="${t}">+</button>
          </div>
        </div>
      `;
      }).join("");
      qtyBox.querySelectorAll("[data-qdec]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const t = btn.dataset.qdec;
          prefs.typeCounts[t] = Math.max(0, (parseInt(prefs.typeCounts[t], 10) || 0) - 1);
          saveState();
          renderBuilderPanel();
        });
      });
      qtyBox.querySelectorAll("[data-qinc]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const t = btn.dataset.qinc;
          const avail = getEligiblePoolForType(BANK.questions, getPrefs(), state, t).length;
          prefs.typeCounts[t] = Math.min(avail, (parseInt(prefs.typeCounts[t], 10) || 0) + 1);
          saveState();
          renderBuilderPanel();
        });
      });
      qtyBox.querySelectorAll("[data-qinp]").forEach((inp) => {
        inp.addEventListener("change", () => {
          const t = inp.dataset.qinp;
          prefs.typeCounts[t] = Math.max(0, parseInt(inp.value, 10) || 0);
          saveState();
          renderBuilderPanel();
        });
      });
      document.querySelectorAll("#builderOrderChips .chip").forEach((c) => c.classList.toggle("active", c.dataset.order === prefs.orderMode));
      document.querySelectorAll("#builderCalcChips .chip").forEach((c) => c.classList.toggle("active", c.dataset.calc === prefs.bigCalcLoad));
      document.querySelectorAll("#builderAnsSrcChips .chip").forEach((c) => c.classList.toggle("active", c.dataset.anssrc === prefs.ansSrc));
      const selectedSources = new Set(selectedSourceCategories(prefs));
      document.querySelectorAll("#builderSrcCatChips .chip").forEach((c) => {
        const active = c.dataset.srccat === "all" ? !selectedSources.size : selectedSources.has(c.dataset.srccat);
        c.classList.toggle("active", active);
        c.setAttribute("aria-pressed", String(active));
      });
      document.querySelectorAll("#builderDiffChips .chip").forEach((c) => c.classList.toggle("active", c.dataset.diff === prefs.diff));
      document.querySelectorAll("#builderPoolChips .chip").forEach((c) => c.classList.toggle("active", c.dataset.pool === prefs.pool));
      document.getElementById("builderPlannedCount").textContent = totalPlanned;
      document.getElementById("builderMatchSub").textContent = `当前池内共 ${totalAvail} 题可用`;
      document.getElementById("builderPlanSummary").textContent = totalPlanned ? `组卷预览（${prefs.orderMode === "by_type" ? "按题型顺序" : "完全随机"}）：${planParts.join(" + ")}` : "请至少为一种题型设定大于 0 的题量。";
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
      stopSessionTimer();
      ui.session = null;
      document.getElementById("builderPanel").classList.remove("hidden");
      document.getElementById("runnerPanel").classList.add("hidden");
      updateRunnerLayout();
      document.getElementById("summaryPanel").classList.add("hidden");
      renderBuilderPanel();
    }
    function stopSessionTimer() {
      if (ui.session && ui.session.timerId) {
        clearInterval(ui.session.timerId);
        ui.session.timerId = null;
      }
    }
    function formatTime(sec) {
      const m = String(Math.floor(sec / 60)).padStart(2, "0");
      const s = String(sec % 60).padStart(2, "0");
      return `${m}:${s}`;
    }
    function startPracticeSession(qids, title, paper = null) {
      if (!qids.length) {
        showToast("题库为空");
        return;
      }
      stopSessionTimer();
      ui.session = {
        title,
        paper,
        ids: qids,
        idx: 0,
        revealed: {},
        selectedOpt: {},
        seconds: 0,
        paused: false,
        timerId: null
      };
      switchView("builder");
      document.getElementById("builderPanel").classList.add("hidden");
      document.getElementById("summaryPanel").classList.add("hidden");
      document.getElementById("runnerPanel").classList.remove("hidden");
      updateRunnerLayout();
      document.getElementById("runnerSessionTitle").textContent = paper?.minutes ? `${title} · ${paper.minutes} 分钟 / 100 分` : title;
      document.getElementById("btnToggleTimer").textContent = "暂停";
      ui.session.timerId = setInterval(() => {
        if (ui.session && !ui.session.paused) {
          ui.session.seconds += 1;
          document.getElementById("runnerTimer").textContent = formatTime(ui.session.seconds);
        }
      }, 1e3);
      document.getElementById("runnerTimer").textContent = "00:00";
      renderRunnerQuestion();
    }
    function renderRunnerQuestion(returnToQuestion = false) {
      const sess = ui.session;
      if (!sess) return;
      const qid = sess.ids[sess.idx];
      const q = QUESTION_MAP[qid];
      if (!q) return;
      const total = sess.ids.length;
      document.getElementById("runnerProgressText").textContent = `${sess.idx + 1} / ${total}` + (sess.paper?.points[qid] != null ? ` · ${sess.paper.points[qid]} 分` : "");
      document.getElementById("runnerProgressBar").style.width = `${(sess.idx + 1) / total * 100}%`;
      const dots = document.getElementById("runnerDots");
      dots.innerHTML = sess.ids.map((id, i) => {
        const cls = [
          "dot-btn",
          i === sess.idx ? "current" : "",
          state.wrong[id] ? "wrong" : state.mastered[id] ? "mastered" : ""
        ].filter(Boolean).join(" ");
        return `<button class="${cls}" data-dot="${i}">${i + 1}</button>`;
      }).join("");
      dots.querySelectorAll(".dot-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          sess.idx = parseInt(btn.dataset.dot, 10);
          renderRunnerQuestion(true);
        });
      });
      const activeDot = dots.querySelector(".current");
      if (activeDot && dots.scrollWidth > dots.clientWidth) {
        dots.scrollLeft += activeDot.getBoundingClientRect().left - dots.getBoundingClientRect().left - (dots.clientWidth - activeDot.offsetWidth) / 2;
      }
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
      const correctLetter = (q.answer || "").trim().charAt(0).toUpperCase();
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
          return `<button class="${cls}" data-opt="${letter}" ${selOpt ? "disabled" : ""}>${buildOptionContent(opt, idx)}</button>`;
        }).join("")}</div>`;
      } else {
        optsHtml = `<textarea class="scratchpad" id="runnerScratch" placeholder="草稿区：${escHtml(currentMock().scratch)}">${escHtml(state.drafts[qid] || "")}</textarea>`;
      }
      const wrongData = state.wrong[qid];
      const wrongTagBar = isWrong ? `<div class="wrong-note-box">
          <div class="wrong-note-row">
            <strong style="font-size:0.8rem;color:var(--oe-gold-text);">已收入错题库 · 错因标签：</strong>
            ${ERROR_TAGS.map((t) => `<button class="chip ${wrongData.tag === t ? "active" : ""} btn-run-wtag" data-tag="${t}">${t}</button>`).join("")}
          </div>
          <textarea class="wrong-note-input" id="runnerWrongNote" placeholder="记录错因或下次警示...">${escHtml(wrongData.note || "")}</textarea>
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

      <div class="reveal-bar">
        <button class="btn ${isRevealed ? "btn-outline" : "btn-primary"} btn-lg" id="btnRunReveal">
          ${isRevealed ? "隐藏答案与解析 (Space)" : "显示答案与解析 (Space)"}
        </button>
      </div>

      <div class="q-answer-panel ${isRevealed ? "" : "hidden"}" id="runAnsPanel">
        ${renderAnswer(q)}
      </div>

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
      if (returnToQuestion) window.scrollTo({ top: 0, behavior: "instant" });
      card.querySelectorAll(".q-option-btn[data-opt]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (sess.selectedOpt[qid]) return;
          sess.selectedOpt[qid] = btn.dataset.opt;
          sess.revealed[qid] = true;
          const isCorrect = sess.selectedOpt[qid] === correctLetter;
          if (!isCorrect && !state.wrong[qid]) {
            state.wrong[qid] = { addedAt: Date.now(), tag: "", note: "" };
            saveState();
          }
          showToast(isCorrect ? "回答正确" : "回答错误，已收入错题库");
          renderRunnerQuestion();
        });
      });
      const scratch = document.getElementById("runnerScratch");
      if (scratch) scratch.addEventListener("change", () => {
        state.drafts[qid] = scratch.value;
        saveState();
      });
      card.querySelectorAll(".q-figure-img").forEach((img) => {
        img.addEventListener("click", () => openLightbox(img.dataset.zoomSrc, img.dataset.zoomCap));
      });
      document.getElementById("btnRunReveal").addEventListener("click", () => {
        sess.revealed[qid] = !sess.revealed[qid];
        renderRunnerQuestion();
      });
      document.getElementById("btnRunWrong").addEventListener("click", () => toggleRunnerWrong(qid));
      document.getElementById("btnRunMaster").addEventListener("click", () => toggleRunnerMaster(qid));
      const prevBtn = document.getElementById("btnRunPrev");
      if (prevBtn) prevBtn.addEventListener("click", () => {
        if (sess.idx > 0) {
          sess.idx--;
          renderRunnerQuestion(true);
        }
      });
      const nextBtn = document.getElementById("btnRunNext");
      if (nextBtn) nextBtn.addEventListener("click", () => {
        if (sess.idx < total - 1) {
          sess.idx++;
          renderRunnerQuestion(true);
        }
      });
      const finBtn = document.getElementById("btnRunFinish");
      if (finBtn) finBtn.addEventListener("click", finishPracticeSession);
      card.querySelectorAll(".btn-run-wtag").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.wrong[qid].tag = state.wrong[qid].tag === btn.dataset.tag ? "" : btn.dataset.tag;
          saveState();
          renderRunnerQuestion();
        });
      });
      const wNote = document.getElementById("runnerWrongNote");
      if (wNote) wNote.addEventListener("change", () => {
        if (state.wrong[qid]) {
          state.wrong[qid].note = wNote.value;
          saveState();
          showToast("错题笔记已保存");
        }
      });
    }
    function toggleRunnerWrong(qid) {
      if (state.wrong[qid]) {
        delete state.wrong[qid];
        showToast("已移出错题库");
      } else {
        state.wrong[qid] = { addedAt: Date.now(), tag: "", note: "" };
        showToast("已自动收入错题库");
      }
      saveState();
      renderRunnerQuestion();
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
      const sess = ui.session;
      if (!sess) return;
      stopSessionTimer();
      document.getElementById("runnerPanel").classList.add("hidden");
      updateRunnerLayout();
      const panel = document.getElementById("summaryPanel");
      panel.classList.remove("hidden");
      const total = sess.ids.length;
      const masteredCnt = sess.ids.filter((id) => state.mastered[id]).length;
      const wrongIds = sess.ids.filter((id) => state.wrong[id]);
      const rate = total ? Math.round(masteredCnt / total * 100) : 0;
      panel.innerHTML = `
      <span class="oe-eyebrow">SESSION COMPLETE · 本轮结算</span>
      <h2 style="font-size:1.5rem;margin-bottom:6px;">${escHtml(sess.title)}</h2>
      <div class="summary-stats">
        <div class="stat-box"><div class="stat-val">${total}</div><div class="stat-lbl">本轮题数</div></div>
        <div class="stat-box"><div class="stat-val">${masteredCnt}</div><div class="stat-lbl">已掌握 (${rate}%)</div></div>
        <div class="stat-box"><div class="stat-val" style="color:var(--oe-crimson-on-dark)">${wrongIds.length}</div><div class="stat-lbl">本轮错题</div></div>
        <div class="stat-box"><div class="stat-val">${formatTime(sess.seconds)}</div><div class="stat-lbl">累计用时</div></div>
      </div>
      <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
        ${wrongIds.length ? `<button class="btn btn-crimson" id="btnRetrySessionWrong">立即重练本轮 ${wrongIds.length} 道错题</button>` : ""}
        <button class="btn btn-outline-dark" id="btnBackToBuilder">返回自定义组卷</button>
        <button class="btn btn-outline-dark" id="btnGoWrongBook">前往错题库复盘</button>
      </div>
    `;
      const retryBtn = document.getElementById("btnRetrySessionWrong");
      if (retryBtn) retryBtn.addEventListener("click", () => startPracticeSession(wrongIds, "本轮错题复刷"));
      document.getElementById("btnBackToBuilder").addEventListener("click", showBuilderPanel);
      document.getElementById("btnGoWrongBook").addEventListener("click", () => {
        ui.session = null;
        switchView("wrong");
      });
    }
    function initWrongFilters() {
      document.getElementById("wrongChapterFilter").innerHTML = `<option value="all">全部章节</option>` + BANK.chapters.map((c) => `<option value="${c.id}">第${c.num}章 ${escHtml(c.shortTitle)}</option>`).join("");
      document.getElementById("wrongTypeFilter").innerHTML = `<option value="all">全部题型</option>` + currentTypes().map((t) => `<option value="${t}">${t}</option>`).join("");
      const options = (window.SCORING_CATEGORIES || []).map((category) => `<option value="${escHtml(category)}">${escHtml(category)}</option>`).join("");
      document.getElementById("wrongScoringFilter").innerHTML = '<option value="all">全部踩分点</option>' + options;
      document.getElementById("practiceScoringCategory").innerHTML = '<option value="all">全部类别</option>' + options;
      const categories = new Set(BANK.questions.map((q) => q.sourceCategory || "本科真题"));
      const source = document.getElementById("chSourceCatFilter");
      if (!categories.has(ui.chSourceCat)) ui.chSourceCat = "all";
      source.value = ui.chSourceCat;
      for (const option of source.options) option.hidden = option.value !== "all" && !categories.has(option.value);
      document.querySelectorAll("#builderSrcCatChips [data-srccat]").forEach((button) => {
        button.hidden = button.dataset.srccat !== "all" && !categories.has(button.dataset.srccat);
      });
      const validSources = selectedSourceCategories(state.builderPrefs).filter((category) => categories.has(category));
      state.builderPrefs.srcCat = validSources.length ? validSources : "all";
    }
    function getFilteredWrongQuestions() {
      const chVal = document.getElementById("wrongChapterFilter").value;
      const tVal = document.getElementById("wrongTypeFilter").value;
      const tagVal = document.getElementById("wrongTagFilter").value;
      const category = document.getElementById("wrongScoringFilter").value;
      const kw = document.getElementById("wrongSearchInput").value.trim().toLowerCase();
      const wrongIds = Object.keys(state.wrong).filter((id) => QUESTION_MAP[id]);
      return wrongIds.map((id) => QUESTION_MAP[id]).filter((q) => {
        if (chVal !== "all" && q.chapterId !== chVal) return false;
        if (tVal !== "all" && q.type !== tVal) return false;
        if (tagVal !== "all" && (state.wrong[q.id]?.tag || "") !== tagVal) return false;
        if (category !== "all" && !scoringPoints(q).some((point) => point.category === category && point.assessed && !point.passed)) return false;
        if (kw) {
          const hay = `${q.stem} ${q.source} ${state.wrong[q.id]?.note || ""} ${state.wrong[q.id]?.strengthening || ""} ${(q.knowledgePoints || []).join(" ")}`.toLowerCase();
          if (!hay.includes(kw)) return false;
        }
        return true;
      });
    }
    function renderScoringAnalysis() {
      const chapters = document.getElementById("wrongChapterFilter").value;
      const type = document.getElementById("wrongTypeFilter").value;
      const counts = Object.fromEntries((window.SCORING_CATEGORIES || []).map((category) => [category, { total: 0, missed: 0 }]));
      for (const q of BANK.questions) {
        if (!state.scoringReviews[q.id] || chapters !== "all" && q.chapterId !== chapters || type !== "all" && q.type !== type) continue;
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
    function renderWrongView() {
      renderScoringAnalysis();
      const totalWrong = Object.keys(state.wrong).filter((id) => QUESTION_MAP[id]).length;
      renderWrongList(
        document.getElementById("wrongListContainer"),
        getFilteredWrongQuestions(),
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
                ${isReady ? `<button class="btn btn-sm ${isCur ? "btn-outline" : "btn-primary"} btn-pick-subj" data-sid="${s.id}" ${isCur ? "disabled" : ""}>${isCur ? "正在学习" : "切换至此科目"}</button>` : ""}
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
          rootState.activeSubjectId = sid;
          ({ subject: activeSubject, bank: BANK, chapterMap: CHAPTER_MAP, questionMap: QUESTION_MAP } = openSubject(SUBJECTS, SUBJECT_BANKS, sid));
          state = normalizeSubjectState(sid);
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
      if (location.protocol === "file:" || isAndroidApp) return;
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
      if (updateInProgress) return;
      check.disabled = true;
      if (!silent) status.textContent = "正在检查最新版本…";
      try {
        const data = await checkUpdate(platform());
        const current = data.currentVersion || APP_CONFIG.version;
        const available = isAndroidApp ? data.status === "available" : data.latestVersion && compareSemver(data.latestVersion, current) > 0;
        if (available) {
          status.textContent = "发现新版本 v" + data.latestVersion + "（当前 v" + current + "）";
          apply.textContent = isAndroidApp ? "下载并安装" : "一键更新到最新版";
        } else if (!silent) {
          status.textContent = "当前已是最新版本（v" + current + "）。";
          apply.textContent = "检查网页更新";
        }
        apply.classList.toggle("hidden", !available && (silent || isAndroidApp || runtime.isDesktopHost));
        dot.classList.toggle("hidden", !available);
        notes.textContent = data.notes || "";
        notes.classList.toggle("hidden", !available || !data.notes);
      } catch (error) {
        if (!silent) status.textContent = error.message || "暂时无法检查更新。";
      } finally {
        check.disabled = false;
      }
    }
    async function performOneClickUpdate() {
      const status = document.getElementById("updateStatusMsg");
      const check = document.getElementById("btnCheckUpdate");
      const apply = document.getElementById("btnDoUpdate");
      if (updateInProgress || check.disabled) return;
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
      <h4 style="margin:14px 0 10px;color:var(--oe-ink);font-size:0.9rem;">各章节掌握进度</h4>
      ${chRows}
    `;
      setModalVisibility("statsModal", true);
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
      for (const key of ["chSourceCat", "chAnsSrc", "chCalcLoad", "chDiff", "chStatus"]) {
        ui[key] = "all";
        document.getElementById(`${key}Filter`).value = "all";
      }
      ui.chSearch = "";
      document.getElementById("chSearchInput").value = "";
      renderChapterView();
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
      document.getElementById("chSourceCatFilter").addEventListener("change", (e) => {
        ui.chSourceCat = e.target.value;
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
      document.querySelectorAll("#builderSrcCatChips .chip").forEach((btn) => {
        btn.addEventListener("click", () => {
          const prefs = getPrefs();
          const category = btn.dataset.srccat;
          if (category === "all") {
            prefs.srcCat = "all";
          } else {
            const selected = new Set(selectedSourceCategories(prefs));
            if (selected.has(category)) selected.delete(category);
            else selected.add(category);
            prefs.srcCat = selected.size ? [...selected] : "all";
          }
          saveState();
          renderBuilderPanel();
        });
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
      document.getElementById("btnExitRunner").addEventListener("click", showBuilderPanel);
      document.getElementById("btnToggleTimer").addEventListener("click", () => {
        if (!ui.session) return;
        ui.session.paused = !ui.session.paused;
        document.getElementById("btnToggleTimer").textContent = ui.session.paused ? "继续" : "暂停";
      });
      document.addEventListener("submit", saveScoringReview);
      ["practiceScoringCategory", "practiceScoringScope"].forEach((id) => {
        document.getElementById(id).addEventListener("change", updateScoringPracticeButton);
      });
      document.getElementById("btnPracticeScoring").addEventListener("click", () => {
        const questions = getScoringPracticeQuestions();
        const category = document.getElementById("practiceScoringCategory").selectedOptions[0].textContent;
        if (questions.length) startPracticeSession(questions.map((q) => q.id), "踩分点专项 · " + category);
      });
      ["wrongChapterFilter", "wrongTypeFilter", "wrongTagFilter", "wrongScoringFilter"].forEach((id) => {
        document.getElementById(id).addEventListener("change", renderWrongView);
      });
      document.getElementById("wrongSearchInput").addEventListener("input", renderWrongView);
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
        if (confirm("确定清空当前科目的错题库吗？建议先导出 JSON 备份。")) {
          state.wrong = {};
          saveState();
          renderWrongView();
          showToast("错题库已清空");
        }
      });
      document.getElementById("btnStatsModal").addEventListener("click", openStatsModal);
      document.getElementById("btnBackupModal").addEventListener("click", () => {
        document.getElementById("backupMsg").textContent = "";
        setModalVisibility("backupModal", true);
      });
      document.querySelectorAll("[data-close-modal]").forEach((el) => {
        el.addEventListener("click", () => setModalVisibility(el.dataset.closeModal, false));
      });
      document.getElementById("btnExportData").addEventListener("click", () => {
        const blob = new Blob([JSON.stringify(rootState, null, 2)], { type: "application/json" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `巴比伦_进度备份_${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.json`;
        a.click();
        document.getElementById("backupMsg").textContent = "已导出全科目进度与组卷记忆 JSON。";
      });
      document.getElementById("inputImportData").addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            rootState = importBackup(reader.result, rootState, activeSubject, BANK);
            state = normalizeSubjectState(activeSubject.id);
            saveState();
            initWrongFilters();
            resetPracticeAndRefreshCurrentView();
            document.getElementById("backupMsg").textContent = "导入成功，已恢复进度、错题、自评与组卷设置。";
          } catch (err) {
            document.getElementById("backupMsg").textContent = "文件格式无效，请选择合法的备份 JSON。";
          } finally {
            e.target.value = "";
          }
        };
        reader.readAsText(file);
      });
      document.addEventListener("keydown", (e) => {
        if (modalStack.length || ui.view !== "builder" || !ui.session) return;
        const tag = (e.target.tagName || "").toLowerCase();
        if (["textarea", "input", "button", "select"].includes(tag) || e.target.closest(".scoring-review")) return;
        const qid = ui.session.ids[ui.session.idx];
        if (e.code === "Space") {
          e.preventDefault();
          ui.session.revealed[qid] = !ui.session.revealed[qid];
          renderRunnerQuestion();
        } else if (e.key === "ArrowRight" && ui.session.idx < ui.session.ids.length - 1) {
          ui.session.idx++;
          renderRunnerQuestion();
        } else if (e.key === "ArrowLeft" && ui.session.idx > 0) {
          ui.session.idx--;
          renderRunnerQuestion();
        } else if (e.key.toLowerCase() === "w") toggleRunnerWrong(qid);
        else if (e.key.toLowerCase() === "m") toggleRunnerMaster(qid);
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
      refreshHeaderMeta();
      updateWrongBadge();
      initWrongFilters();
      initEvents();
      renderChapterView();
      renderBuilderPanel();
      if (location.hash === "#papers") switchView("papers");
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
