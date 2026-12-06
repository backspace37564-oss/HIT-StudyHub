(() => {
  'use strict';

  const STORAGE_KEY = 'hit_studyhub_state_v2';
  const QUESTION_TYPES = ['选择题', '填空题', '简答题', '计算分析题', '作图与设计题'];
  const BIG_TYPES = new Set(['计算分析题', '作图与设计题', '简答题']);
  const ERROR_TAGS = ['概念混淆', '公式遗忘', '计算粗心', '判据/法则用错', '作图不规范'];
  const CALC_LABELS = { light: '轻计算', medium: '中等计算', heavy: '重计算' };
  const ANS_SRC_SHORT = { original: '原题答案', student: '学生解答', ai: 'AI 推导' };

  const CHAPTER_GUIDES = window.CHAPTER_GUIDES || {};
  const SUBJECT_GUIDES = window.SUBJECT_GUIDES || {};
  const FREQUENCY_FIGURES = [
    { src: 'assets/knowledge/nyquist-path.png', title: 'Nyquist 轮廓与映射',
      credit: '《初学者分题型精讲与分步作图》PDF 第 43 页 · 图 5–1' },
    { src: 'assets/knowledge/frequency-margins.png', title: '稳定裕度与 Bode 图三频段',
      credit: '《精简视觉重构版》PDF 第 5 页 · 图 4' },
  ];

  const APP_CONFIG = window.APP_CONFIG || {
    appName: '巴比伦',
    appSubtitle: 'BABYLON // ARCHIVE',
    version: '1.7.0',
    githubOwner: 'backspace37564-oss',
    githubRepo: 'HIT-StudyHub',
    author: 'backspace37564-oss',
  };
  const SUBJECTS = window.SUBJECT_REGISTRY || [];
  const SUBJECT_BANKS = window.SUBJECT_BANKS || {};

  const isAndroidApp = navigator.userAgent.includes('BabylonAndroid/');
  let runtime = { isDesktopHost: false, latestRelease: null };

  function loadAllState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('hit_control_bank_state_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.mastered && !parsed.bySubject) {
          return {
            activeSubjectId: 'auto_control',
            bySubject: {
              auto_control: {
                mastered: parsed.mastered || {},
                wrong: parsed.wrong || {},
                drafts: parsed.drafts || {},
                builderPrefs: null,
              },
            },
          };
        }
        return {
          activeSubjectId: parsed.activeSubjectId || 'auto_control',
          bySubject: parsed.bySubject || {},
        };
      }
    } catch (e) {}
    return { activeSubjectId: 'auto_control', bySubject: {} };
  }

  let rootState = loadAllState();
  let activeSubject = SUBJECTS.find(s => s.id === rootState.activeSubjectId && s.status === 'ready') || SUBJECTS[0];
  let BANK = SUBJECT_BANKS[activeSubject?.id] || window.HIT_BANK || { chapters: [], questions: [], meta: {} };
  let CHAPTER_MAP = Object.fromEntries(BANK.chapters.map(c => [c.id, c]));
  let QUESTION_MAP = Object.fromEntries(BANK.questions.map(q => [q.id, q]));

  function getDefaultBuilderPrefs() {
    const excluded = new Set(activeSubject?.defaultExcludedChapters || ['ch7', 'ch9']);
    return {
      selChapters: BANK.chapters.map(c => c.id).filter(id => !excluded.has(id)),
      typeCounts: {
        '选择题': 10,
        '填空题': 0,
        '简答题': 0,
        '计算分析题': 4,
        '作图与设计题': 2,
      },
      orderMode: 'by_type',
      bigCalcLoad: 'all',
      ansSrc: 'all',
      srcCat: 'all',
      diff: 'all',
      pool: 'all',
    };
  }

  function isPlainRecord(value) {
    return !!value && typeof value === 'object' && !Array.isArray(value);
  }

  function normalizeBuilderPrefs(rawPrefs) {
    const defaults = getDefaultBuilderPrefs();
    const raw = isPlainRecord(rawPrefs) ? rawPrefs : {};
    const prefs = { ...defaults, ...raw };
    const validChapterIds = new Set(BANK.chapters.map(c => c.id));
    prefs.selChapters = Array.isArray(raw.selChapters)
      ? [...new Set(raw.selChapters.filter(id => validChapterIds.has(id)))]
      : defaults.selChapters;

    const rawCounts = isPlainRecord(raw.typeCounts) ? raw.typeCounts : {};
    prefs.typeCounts = Object.fromEntries(QUESTION_TYPES.map(t => [
      t,
      Math.max(0, parseInt(rawCounts[t] ?? defaults.typeCounts[t], 10) || 0),
    ]));

    const allowedValues = {
      orderMode: ['by_type', 'random'],
      bigCalcLoad: ['all', 'light', 'medium', 'heavy'],
      ansSrc: ['all', 'original', 'student', 'ai'],
      diff: ['all', '1', '2', '3', '4', '5'],
      pool: ['all', 'unseen_first', 'wrong_only'],
    };
    Object.entries(allowedValues).forEach(([key, values]) => {
      if (!values.includes(prefs[key])) prefs[key] = defaults[key];
    });
    if (typeof prefs.srcCat !== 'string' || !prefs.srcCat) prefs.srcCat = 'all';
    return prefs;
  }

  function ensureSubjectState(sid) {
    if (!isPlainRecord(rootState.bySubject)) rootState.bySubject = {};
    const existing = rootState.bySubject[sid];
    const s = isPlainRecord(existing) ? existing : {};
    rootState.bySubject[sid] = s;
    if (!isPlainRecord(s.mastered)) s.mastered = {};
    if (!isPlainRecord(s.wrong)) s.wrong = {};
    if (!isPlainRecord(s.drafts)) s.drafts = {};
    if (!isPlainRecord(s.scoringReviews)) s.scoringReviews = {};
    s.builderPrefs = normalizeBuilderPrefs(s.builderPrefs);
    return s;
  }

  let state = ensureSubjectState(activeSubject.id);

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(rootState)); } catch (e) {}
    updateWrongBadge();
  }

  let ui = {
    view: 'chapters',
    activeChapterId: BANK.chapters[0]?.id || 'ch1',
    activeKp: null,
    chType: 'all',
    chSourceCat: 'all',
    chAnsSrc: 'all',
    chCalcLoad: 'all',
    chDiff: 'all',
    chStatus: 'all',
    chSearch: '',
    kbCollapsed: false,
    chapterSidebarCollapsed: false,
    chapterSidebarMobileOpen: false,
    session: null,
  };

  const chapterSidebarMedia = window.matchMedia('(max-width: 960px)');

  function syncChapterSidebar() {
    const layout = document.querySelector('.chapters-layout');
    const sidebar = document.getElementById('chapterSidebar');
    const scrim = document.getElementById('chapterSidebarScrim');
    const toggle = document.getElementById('btnToggleChapterSidebar');
    if (!layout || !sidebar || !scrim || !toggle) return;

    const mobile = chapterSidebarMedia.matches;
    const expanded = mobile ? ui.chapterSidebarMobileOpen : !ui.chapterSidebarCollapsed;
    layout.classList.toggle('sidebar-collapsed', !mobile && ui.chapterSidebarCollapsed);
    layout.classList.toggle('mobile-sidebar-open', mobile && ui.chapterSidebarMobileOpen);
    document.body.classList.toggle('chapter-sidebar-open', mobile && ui.chapterSidebarMobileOpen);
    sidebar.inert = mobile && !ui.chapterSidebarMobileOpen;
    sidebar.setAttribute('aria-hidden', String(mobile && !ui.chapterSidebarMobileOpen));
    scrim.classList.toggle('hidden', !(mobile && ui.chapterSidebarMobileOpen));
    toggle.setAttribute('aria-expanded', String(expanded));
    document.getElementById('chapterSidebarToggleText').textContent = mobile
      ? '考纲目录'
      : (ui.chapterSidebarCollapsed ? '展开考纲' : '收起考纲');
    const activeChapter = CHAPTER_MAP[ui.activeChapterId];
    document.getElementById('currentChapterNavLabel').textContent = activeChapter
      ? `${String(activeChapter.num).padStart(2, '0')} · ${activeChapter.shortTitle}`
      : '';
  }

  function setMobileChapterSidebar(open, restoreFocus = false) {
    ui.chapterSidebarMobileOpen = !!open;
    syncChapterSidebar();
    if (open) {
      requestAnimationFrame(() => document.getElementById('btnCloseChapterSidebar')?.focus({ preventScroll: true }));
    } else if (restoreFocus && chapterSidebarMedia.matches) {
      document.getElementById('btnToggleChapterSidebar')?.focus({ preventScroll: true });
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
    if (!el || typeof window.renderMathInElement !== 'function') return;
    try {
      window.renderMathInElement(el, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false },
          { left: '\\[', right: '\\]', display: true },
          { left: '\\(', right: '\\)', display: false },
        ],
        throwOnError: false,
        strict: false,
      });
    } catch (e) {}
  }

  function escHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2300);
  }

  function diffLabel(d) {
    if (d === 1) return '基础';
    if (d === 3) return '拔高';
    return '中等';
  }

  function ansSrcPillClass(t) {
    if (t === 'ai') return 'pill-crimson';
    if (t === 'student') return 'pill-gold';
    return 'pill-slate';
  }

  function ansSrcShort(q) {
    const t = q.answerSourceType || (q.hasOfficialAnswer ? 'original' : 'ai');
    return ANS_SRC_SHORT[t] || '原题答案';
  }

  function ansSrcFull(q) {
    if (q.answerSourceLabel) return q.answerSourceLabel;
    return q.hasOfficialAnswer ? '原题附带答案' : 'AI 推导解析（原卷未附答案）';
  }

  function updateWrongBadge() {
    const cnt = Object.keys(state.wrong).filter(id => QUESTION_MAP[id]).length;
    document.getElementById('navWrongCount').textContent = cnt;
    const mob = document.getElementById('mobWrongCount');
    if (mob) mob.textContent = cnt;
  }

  function switchView(viewName) {
    if (viewName !== 'chapters') setMobileChapterSidebar(false);
    ui.view = viewName;
    document.querySelectorAll('.nav-tab, .m-nav-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === viewName);
    });
    document.querySelectorAll('.view-section').forEach(sec => {
      sec.classList.toggle('active', sec.id === `view-${viewName}`);
    });
    if (viewName === 'chapters') renderChapterView();
    if (viewName === 'builder' && !ui.session) showBuilderPanel();
    if (viewName === 'wrong') renderWrongView();
    if (viewName === 'papers') renderPapersView();
    updateRunnerLayout();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ==================== 1. 章节与知识点视图 ====================
  function getChapterGuide(chapterId) {
    if (activeSubject.id === 'auto_control') return CHAPTER_GUIDES[chapterId] || null;
    return SUBJECT_GUIDES[activeSubject.id]?.[chapterId] || null;
  }

  function renderChapterSidebar() {
    const container = document.getElementById('chapterNavList');
    document.getElementById('totalQCount').textContent = `${BANK.questions.length} 题`;
    container.innerHTML = BANK.chapters.map(ch => {
      const qs = BANK.questions.filter(q => q.chapterId === ch.id);
      const masteredCnt = qs.filter(q => state.mastered[q.id]).length;
      const wrongCnt = qs.filter(q => state.wrong[q.id]).length;
      const pct = qs.length ? Math.round((masteredCnt / qs.length) * 100) : 0;
      const numStr = String(ch.num).padStart(2, '0');
    const guide = getChapterGuide(ch.id);
      return `
        <button class="chapter-nav-item ${ch.id === ui.activeChapterId ? 'active' : ''}" data-chid="${ch.id}">
          <div class="ch-nav-top">
            <span class="ch-nav-title"><span class="ch-nav-num">${numStr}</span>${escHtml(ch.shortTitle)}</span>
            <span class="ch-nav-cnt">${qs.length}${wrongCnt ? ` · <span style="color:var(--oe-crimson)">${wrongCnt}错</span>` : ''}</span>
          </div>
          <div class="ch-nav-bar"><div class="ch-nav-bar-fill" style="width:${pct}%"></div></div>
        </button>
      `;
    }).join('');

    container.querySelectorAll('.chapter-nav-item').forEach(btn => {
      btn.addEventListener('click', () => {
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

    const chQs = BANK.questions.filter(q => q.chapterId === ch.id);
    const masteredCnt = chQs.filter(q => state.mastered[q.id]).length;
    const wrongCnt = chQs.filter(q => state.wrong[q.id]).length;
    const origAnsCnt = chQs.filter(q => (q.answerSourceType || 'original') !== 'ai').length;
    const numStr = String(ch.num).padStart(2, '0');
    const guide = getChapterGuide(ch.id);

    document.getElementById('chapterHero').innerHTML = `
      <span class="hero-watermark" aria-hidden="true">${numStr}</span>
      <span class="hero-reticle" aria-hidden="true"></span>
      <div class="chapter-hero-copy">
        <span class="oe-eyebrow archive-eyebrow"><span class="archive-weight">${escHtml(ch.examWeight || '课程考点')}</span></span>
        <h2>${escHtml(ch.title)}</h2>
        <p>${escHtml(ch.summary)}</p>
      </div>
      <div class="hero-kpi-row">
        <div class="hero-kpi"><span class="hero-kpi-val">${chQs.length}</span><span class="hero-kpi-lbl">本章总题数</span></div>
        <div class="hero-kpi"><span class="hero-kpi-val">${origAnsCnt}</span><span class="hero-kpi-lbl">原题 / 学生解答</span></div>
        <div class="hero-kpi"><span class="hero-kpi-val">${masteredCnt}</span><span class="hero-kpi-lbl">已掌握</span></div>
        <div class="hero-kpi"><span class="hero-kpi-val" style="color:${wrongCnt ? 'var(--oe-crimson-on-dark)' : 'inherit'}">${wrongCnt}</span><span class="hero-kpi-lbl">错题待清</span></div>
      </div>
    `;

    renderChapterGuide(ch, guide);
    document.getElementById('kpCountBadge').textContent = `${(ch.points || []).length} 项`;
    const quickNav = document.getElementById('kpQuickNav');
    quickNav.innerHTML = (ch.points || []).map((point, index) => `
      <button type="button" class="kp-quick-link" data-kp-target="kp-card-${ch.id}-${index}">
        <span class="num">${String(index + 1).padStart(2, '0')}</span>${escHtml(point.name)}
      </button>
    `).join('');
    quickNav.querySelectorAll('.kp-quick-link').forEach(btn => {
      btn.addEventListener('click', () => {
        if (ui.kbCollapsed) {
          ui.kbCollapsed = false;
          document.getElementById('kpCardsGrid').classList.remove('hidden');
          const collapseButton = document.getElementById('btnToggleKbCollapse');
          collapseButton.setAttribute('aria-expanded', 'true');
          collapseButton.textContent = '收起知识点';
        }
        const target = document.getElementById(btn.dataset.kpTarget);
        target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        target?.focus({ preventScroll: true });
      });
    });
    const kpGrid = document.getElementById('kpCardsGrid');
    kpGrid.classList.toggle('hidden', ui.kbCollapsed);
    kpGrid.innerHTML = (ch.points || []).map((point, pointIndex) => {
      const pt = { ...point, ...guide?.points?.[point.name] };
      const relatedCnt = chQs.filter(q => matchesKnowledgePoint(q, point.name)).length;
      const formulas = (pt.keyFormulas || []).map(formula =>
        `<div class="kp-formula-item" tabindex="0">$$${escHtml(formula)}$$</div>`
      ).join('');
      return `
        <article id="kp-card-${ch.id}-${pointIndex}" class="kp-card tag-${escHtml(pt.tag || '高频')}" tabindex="-1">
          <div class="kp-card-head">
            <h4 class="kp-name">${escHtml(pt.name)}</h4>
            <span class="pill ${pt.tag === '必考' ? 'pill-crimson' : pt.tag === '难点' ? 'pill-gold' : 'pill-slate'}">${escHtml(pt.tag || '考点')}</span>
          </div>
          <div class="kp-notes">${escHtml(pt.coreNotes)}</div>
          ${formulas ? `<div class="kp-formulas">${formulas}</div>` : ''}
          ${pt.steps?.length ? `<details class="kp-method"><summary>答题步骤</summary>${renderSteps(pt.steps)}</details>` : ''}
          ${pt.commonPitfalls ? `<div class="kp-pitfall"><strong>易错点</strong> ${escHtml(pt.commonPitfalls)}</div>` : ''}
          ${relatedCnt ? `<div class="kp-footer"><button class="btn btn-sm btn-outline btn-filter-kp" data-kp="${escHtml(pt.name)}">
            练关联题 <span class="num">${relatedCnt}</span>
          </button></div>` : ''}
        </article>
      `;
    }).join('');
    renderMath(kpGrid);

    kpGrid.querySelectorAll('.btn-filter-kp').forEach(btn => {
      btn.addEventListener('click', () => {
        ui.activeKp = btn.dataset.kp;
        renderChapterQuestions();
        document.getElementById('chapterQuestionList').scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    const typeRow = document.getElementById('chTypeFilters');
    const countsByType = {};
    chQs.forEach(q => { countsByType[q.type] = (countsByType[q.type] || 0) + 1; });
    typeRow.innerHTML = ['all', ...QUESTION_TYPES].map(t => {
      const label = t === 'all' ? `全部 (${chQs.length})` : `${t} (${countsByType[t] || 0})`;
      return `<button class="chip ${ui.chType === t ? 'active' : ''}" data-chtype="${t}">${label}</button>`;
    }).join('');
    typeRow.querySelectorAll('.chip').forEach(btn => {
      btn.addEventListener('click', () => {
        ui.chType = btn.dataset.chtype;
        renderChapterQuestions();
        typeRow.querySelectorAll('.chip').forEach(c => c.classList.toggle('active', c.dataset.chtype === ui.chType));
      });
    });

    renderChapterQuestions();
    syncChapterSidebar();
  }

  function renderSteps(steps) {
    return `<ol class="study-steps">${steps.map(step => `<li>${escHtml(step)}</li>`).join('')}</ol>`;
  }

  function renderChapterGuide(ch, guide) {
    const panel = document.getElementById('chapterGuide');
    panel.hidden = !guide;
    if (!guide) {
      panel.replaceChildren();
      return;
    }

    const figures = activeSubject.id === 'auto_control' && ch.id === 'ch5' ? FREQUENCY_FIGURES : [];
    panel.innerHTML = `
      <div class="guide-header">
        <h3 class="oe-subhead">题型与解题路线</h3>
        <p>${escHtml(guide.focus)}</p>
      </div>
      <div class="guide-workflows">
        ${(guide.workflows || []).map(workflow => `
          <details class="guide-workflow">
            <summary>${escHtml(workflow.title)}</summary>
            ${renderSteps(workflow.steps)}
            ${workflow.pitfall ? `<p class="kp-pitfall"><strong>易错点</strong> ${escHtml(workflow.pitfall)}</p>` : ''}
          </details>
        `).join('')}
      </div>
      ${figures.length ? `
        <details class="guide-figures">
          <summary>原图对照</summary>
          <div class="guide-figure-grid">
            ${figures.map(figure => `
              <figure>
                <button type="button" class="guide-figure-button" aria-label="放大${escHtml(figure.title)}"
                        data-zoom-src="${figure.src}" data-zoom-cap="${escHtml(figure.title)}">
                  <img src="${figure.src}" alt="${escHtml(figure.title)}" loading="lazy">
                </button>
                <figcaption>${escHtml(figure.credit)}</figcaption>
              </figure>
            `).join('')}
          </div>
        </details>
      ` : ''}
      ${guide.sources?.length ? `<p class="guide-source">${guide.sources.map(escHtml).join('　·　')}</p>` : ''}
    `;
    panel.querySelectorAll('.guide-figure-button').forEach(btn => {
      btn.addEventListener('click', () => openLightbox(btn.dataset.zoomSrc, btn.dataset.zoomCap));
    });
    renderMath(panel);
  }

  function matchesKnowledgePoint(q, name) {
    const guide = getChapterGuide(q.chapterId);
    const names = [name, ...(guide?.points?.[name]?.aliases || [])];
    const normalize = value => value.toLowerCase().replace(/\s+/g, '').replace(/梅森/g, '梅逊');
    const terms = names.map(normalize);
    const stem = normalize(q.stem);
    return terms.some(term => stem.includes(term) || (q.knowledgePoints || []).some(label => {
      const tag = normalize(label);
      return tag && (tag.includes(term) || term.includes(tag));
    }));
  }

  function getFilteredChapterQuestions() {
    const kw = ui.chSearch.trim().toLowerCase();
    return BANK.questions.filter(q => {
      if (q.chapterId !== ui.activeChapterId) return false;
      if (ui.activeKp && !matchesKnowledgePoint(q, ui.activeKp)) return false;
      if (ui.chType !== 'all' && q.type !== ui.chType) return false;
      if (ui.chSourceCat !== 'all' && (q.sourceCategory || '本科真题') !== ui.chSourceCat) return false;
      if (ui.chAnsSrc !== 'all' && (q.answerSourceType || 'original') !== ui.chAnsSrc) return false;
      if (ui.chCalcLoad !== 'all' && q.calcLoad !== ui.chCalcLoad) return false;
      if (ui.chDiff !== 'all' && String(q.difficulty) !== ui.chDiff) return false;
      if (ui.chStatus === 'unseen' && (state.mastered[q.id] || state.wrong[q.id])) return false;
      if (ui.chStatus === 'mastered' && !state.mastered[q.id]) return false;
      if (ui.chStatus === 'wrong' && !state.wrong[q.id]) return false;
      if (kw) {
        const hay = `${q.stem} ${(q.knowledgePoints || []).join(' ')} ${q.source} ${q.type} ${q.answerSourceLabel || ''}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }

  function renderChapterQuestions() {
    const list = getFilteredChapterQuestions();
    document.getElementById('filteredListCount').textContent = `${list.length} 题`;

    const kpChip = document.getElementById('activeKpChip');
    if (ui.activeKp) {
      kpChip.classList.remove('hidden');
      kpChip.innerHTML = `知识点：${escHtml(ui.activeKp)} <button id="btnClearKp" title="取消">×</button>`;
      document.getElementById('btnClearKp').addEventListener('click', () => {
        ui.activeKp = null;
        renderChapterQuestions();
      });
    } else {
      kpChip.classList.add('hidden');
    }

    const container = document.getElementById('chapterQuestionList');
    if (!list.length) {
      container.innerHTML = `<div class="empty-state">当前筛选条件下无匹配题目，请调整题型、答案来源或计算量条件。</div>`;
      return;
    }
    container.innerHTML = list.map((q, i) => buildBrowseCardHtml(q, i + 1, false)).join('');
    bindBrowseCardEvents(container);
    renderMath(container);
  }

  function buildOptionContent(opt, idx) {
    const letter = String.fromCharCode(65 + idx);
    const prefix = new RegExp(String.raw`^\s*${letter}\s*[.、．:：)]\s*`, 'i');
    const text = String(opt ?? '').replace(prefix, '');
    return `<span class="q-option-letter">${letter}</span><span class="q-option-text">${escHtml(text)}</span>`;
  }

  const scoringPointCache = new WeakMap();

  function scoringPoints(q) {
    const review = state.scoringReviews[q.id];
    const assessed = new Set(Array.isArray(review?.assessed) ? review.assessed : []);
    const passed = new Set(Array.isArray(review?.passed) ? review.passed : []);
    if (!scoringPointCache.has(q)) {
      scoringPointCache.set(q, (window.getQuestionScoringPoints?.(q) || []).map(text => ({
        text,
        category: window.getScoringCategory?.(q, text) || '综合应用',
      })));
    }
    return scoringPointCache.get(q).map(point => ({
      ...point,
      assessed: assessed.has(point.text),
      passed: assessed.has(point.text) && passed.has(point.text),
    }));
  }

  function getReviewStats(q) {
    const assessed = scoringPoints(q).filter(point => point.assessed);
    return { total: assessed.length, passed: assessed.filter(point => point.passed).length };
  }

  function reviewLabel(q) {
    const { total, passed } = getReviewStats(q);
    return total ? '最近自评 ' + passed + '/' + total + ' 项通过' : '尚未保存自评';
  }

  function renderWeakPoints(q) {
    const missed = scoringPoints(q).filter(point => point.assessed && !point.passed);
    const topics = (q.knowledgePoints || []).join('、');
    return `<div class="weak-point-summary">
      <strong>补强方向</strong>
      ${missed.length ? `<p>${escHtml(topics || CHAPTER_MAP[q.chapterId]?.shortTitle || '')}</p>
        <ul>${missed.map(point => `<li><b>${escHtml(point.category)}</b> ${escHtml(point.text)}</li>`).join('')}</ul>`
        : `<p>${getReviewStats(q).total ? '最近自评已通过全部已评踩分点。' : '展开答案并保存自评后，这里会列出未通过的踩分点。'}</p>`}
    </div>`;
  }

  function saveScoringReview(event) {
    const form = event.target;
    if (!form.matches('.scoring-review')) return;
    event.preventDefault();
    const q = QUESTION_MAP[form.dataset.qid];
    if (!q) return;
    const points = scoringPoints(q);
    const checked = new Set(new FormData(form).getAll('passed'));
    const passed = points.filter((_, index) => checked.has(String(index))).map(point => point.text);
    state.scoringReviews[q.id] = { assessed: points.map(point => point.text), passed };
    const missed = points.length - passed.length;
    const added = missed > 0 && !state.wrong[q.id];
    if (added) state.wrong[q.id] = { addedAt: Date.now(), tag: '', note: '' };
    saveState();
    form.querySelector('.scoring-review-status').textContent = reviewLabel(q);
    const card = form.closest('.q-card, .runner-card');
    const summary = card?.querySelector('.weak-point-summary');
    if (summary) {
      summary.outerHTML = renderWeakPoints(q);
      renderMath(card.querySelector('.weak-point-summary'));
    }
    if (added) {
      const button = card?.querySelector('.btn-mark-wrong, #btnRunWrong');
      if (button) {
        button.classList.remove('btn-outline');
        button.classList.add('btn-crimson');
        button.textContent = '移出错题库';
      }
      card?.classList.add('is-wrong');
    }
    if (ui.view === 'wrong') {
      const visibleIds = new Set(getFilteredWrongQuestions().map(item => item.id));
      if (!visibleIds.has(q.id)) card?.remove();
      renderScoringAnalysis();
      if (!visibleIds.size) renderWrongView();
    }
    showToast(added ? '已保存自评，未通过的题已加入错题库' : '已保存本题自评');
  }

  function renderAnswer(q) {
    const type = q.answerSourceType || 'original';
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
              <input type="checkbox" name="passed" value="${index}" ${point.passed ? 'checked' : ''}>
              <span><b class="scoring-category">${escHtml(point.category)}</b> ${escHtml(point.text)}</span>
            </label></li>`).join('')}
            </ol>
            <div class="scoring-review-actions">
              <button type="submit" class="btn btn-sm btn-outline">保存自评</button>
              <span class="scoring-review-status" role="status">${reviewLabel(q)}</span>
            </div>
          </form>
        </section>
      ` : ''}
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
    const aType = q.answerSourceType || (q.hasOfficialAnswer ? 'original' : 'ai');
    const optsHtml = (q.options && q.options.length)
      ? `<div class="q-options">${q.options.map((opt, idx) => `<div class="q-option-btn" style="cursor:default;">${buildOptionContent(opt, idx)}</div>`).join('')}</div>`
      : '';
    const figHtml = q.figureImg
      ? `<div class="q-figure-box">
          <div class="q-figure-head">
            <span><span class="fig-tag">FIG · P${q.sourcePage || '?'}</span>${escHtml(q.figureNote || '原卷附图参考')}</span>
            <span class="muted-text">点击放大</span>
          </div>
          <img class="q-figure-img" src="${escHtml(q.figureImg)}" alt="原卷图示" data-zoom-src="${escHtml(q.figureImg)}" data-zoom-cap="${escHtml(q.source)}" />
        </div>`
      : '';
    const calcBadge = q.calcLoad && CALC_LABELS[q.calcLoad]
      ? `<span class="pill ${q.calcLoad === 'heavy' ? 'pill-crimson' : q.calcLoad === 'medium' ? 'pill-gold' : 'pill-paper'}">${CALC_LABELS[q.calcLoad]}</span>`
      : '';
    const wrongData = state.wrong[q.id] || {};
    const wrongEditorHtml = showWrongEditor
      ? `<div class="wrong-note-box">
          <div class="wrong-note-row">
            <strong style="font-size:0.8rem;color:var(--oe-gold-text);">错因归类：</strong>
            ${ERROR_TAGS.map(t => `<button class="chip ${wrongData.tag === t ? 'active' : ''} btn-set-wtag" data-qid="${q.id}" data-tag="${t}">${t}</button>`).join('')}
          </div>
          <textarea class="wrong-note-input" data-qid="${q.id}" placeholder="记录错因、边界条件或易错公式...">${escHtml(wrongData.note || '')}</textarea>
          ${renderWeakPoints(q)}
          <label class="strengthening-label">补强笔记
            <textarea class="wrong-note-input" data-qid="${q.id}" data-review-note="true"
              placeholder="记下要复习的知识点、公式条件或具体步骤">${escHtml(wrongData.strengthening || '')}</textarea>
          </label>
        </div>`
      : '';

    return `
      <article class="q-card ${isWrong ? 'is-wrong' : isMastered ? 'is-mastered' : ''}" data-qid="${q.id}">
        <div class="q-head">
          <div class="q-heading-main">
            <div class="q-index-block" aria-label="第 ${indexNum} 题，${escHtml(q.type)}">
              <span class="q-index-num">${String(indexNum).padStart(2, '0')}</span>
              <span class="q-index-type">${escHtml(q.type)}</span>
            </div>
            <div class="q-meta">
              <div class="q-tags">
                <span class="pill pill-paper">${escHtml(q.sourceCategory || '本科真题')}</span>
                <span class="pill ${ansSrcPillClass(aType)}" title="${escHtml(ansSrcFull(q))}">答案：${escHtml(ansSrcShort(q))}</span>
                ${ch ? `<span class="pill pill-paper">第${ch.num}章 ${escHtml(ch.shortTitle)}</span>` : ''}
                ${calcBadge}
                <span class="pill pill-paper">${diffLabel(q.difficulty)}</span>
                ${(q.knowledgePoints || []).map(k => `<span class="pill pill-slate">${escHtml(k)}</span>`).join('')}
                ${isWrong ? `<span class="pill pill-crimson">错题</span>` : ''}
                ${isMastered ? `<span class="pill pill-slate">已掌握</span>` : ''}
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
            <button class="btn btn-sm ${isMastered ? 'btn-slate' : 'btn-outline'} btn-mark-master" data-qid="${q.id}">
              ${isMastered ? '已掌握' : '标为已掌握'}
            </button>
            <button class="btn btn-sm ${isWrong ? 'btn-crimson' : 'btn-outline'} btn-mark-wrong" data-qid="${q.id}">
              ${isWrong ? '移出错题库' : '加入错题库'}
            </button>
          </div>
        </div>
      </article>
    `;
  }

  function bindBrowseCardEvents(container) {
    container.querySelectorAll('.btn-toggle-ans').forEach(btn => {
      btn.addEventListener('click', () => {
        const panel = container.querySelector(`#ans-${CSS.escape(btn.dataset.qid)}`);
        const hidden = panel.classList.toggle('hidden');
        btn.textContent = hidden ? '显示答案与解析' : '隐藏答案与解析';
        if (!hidden) renderMath(panel);
      });
    });

    container.querySelectorAll('.btn-mark-master').forEach(btn => {
      btn.addEventListener('click', () => {
        const qid = btn.dataset.qid;
        if (state.mastered[qid]) { delete state.mastered[qid]; showToast('已取消掌握标记'); }
        else { state.mastered[qid] = Date.now(); showToast('已标记为掌握'); }
        saveState();
        if (ui.view === 'chapters') renderChapterView();
        if (ui.view === 'wrong') renderWrongView();
      });
    });

    container.querySelectorAll('.btn-mark-wrong').forEach(btn => {
      btn.addEventListener('click', () => {
        const qid = btn.dataset.qid;
        if (state.wrong[qid]) { delete state.wrong[qid]; showToast('已从错题库移除'); }
        else { state.wrong[qid] = { addedAt: Date.now(), tag: '', note: '' }; showToast('已收入错题库'); }
        saveState();
        if (ui.view === 'chapters') renderChapterView();
        if (ui.view === 'wrong') renderWrongView();
      });
    });

    container.querySelectorAll('.btn-single-practice').forEach(btn => {
      btn.addEventListener('click', () => startPracticeSession([btn.dataset.qid], '单题精练'));
    });

    container.querySelectorAll('.q-figure-img').forEach(img => {
      img.addEventListener('click', () => openLightbox(img.dataset.zoomSrc, img.dataset.zoomCap));
    });

    container.querySelectorAll('.btn-set-wtag').forEach(btn => {
      btn.addEventListener('click', () => {
        const qid = btn.dataset.qid;
        if (!state.wrong[qid]) return;
        state.wrong[qid].tag = state.wrong[qid].tag === btn.dataset.tag ? '' : btn.dataset.tag;
        saveState();
        renderWrongView();
      });
    });

    container.querySelectorAll('.wrong-note-input').forEach(ta => {
      ta.addEventListener('change', () => {
        const qid = ta.dataset.qid;
        if (!state.wrong[qid]) return;
        const field = ta.dataset.reviewNote ? 'strengthening' : 'note';
        state.wrong[qid][field] = ta.value;
        saveState();
        showToast('复盘笔记已保存');
      });
    });
  }

  // ==================== 2. 自定义组卷刷题 ====================
  function getPrefs() { return state.builderPrefs; }

  function getEligiblePoolForType(typeName) {
    const prefs = getPrefs();
    const selChSet = new Set(prefs.selChapters);
    return BANK.questions.filter(q => {
      if (q.type !== typeName) return false;
      if (!selChSet.has(q.chapterId)) return false;
      if (prefs.srcCat !== 'all' && (q.sourceCategory || '本科真题') !== prefs.srcCat) return false;
      if (prefs.ansSrc !== 'all' && (q.answerSourceType || 'original') !== prefs.ansSrc) return false;
      if (prefs.diff !== 'all' && String(q.difficulty) !== prefs.diff) return false;
      if (prefs.pool === 'wrong_only' && !state.wrong[q.id]) return false;
      if (prefs.bigCalcLoad !== 'all' && BIG_TYPES.has(q.type)) {
        if (q.calcLoad !== prefs.bigCalcLoad) return false;
      }
      return true;
    });
  }

  function renderBuilderPanel() {
    const prefs = getPrefs();
    const selChSet = new Set(prefs.selChapters);

    const chBox = document.getElementById('builderChapterChecks');
    chBox.innerHTML = BANK.chapters.map(ch => {
      const cnt = BANK.questions.filter(q => q.chapterId === ch.id).length;
      const checked = selChSet.has(ch.id);
      return `
        <label class="check-item ${checked ? 'checked' : ''}">
          <span><input type="checkbox" data-bch="${ch.id}" ${checked ? 'checked' : ''} /> 第${ch.num}章 ${escHtml(ch.shortTitle)}</span>
          <span class="muted-text num">${cnt}</span>
        </label>
      `;
    }).join('');
    chBox.querySelectorAll('input[data-bch]').forEach(inp => {
      inp.addEventListener('change', () => {
        const s = new Set(prefs.selChapters);
        if (inp.checked) s.add(inp.dataset.bch);
        else s.delete(inp.dataset.bch);
        prefs.selChapters = [...s];
        saveState();
        renderBuilderPanel();
      });
    });

    const qtyBox = document.getElementById('builderTypeQuantities');
    let totalAvail = 0;
    let totalPlanned = 0;
    const planParts = [];

    qtyBox.innerHTML = QUESTION_TYPES.map(t => {
      const avail = getEligiblePoolForType(t).length;
      totalAvail += avail;
      const want = Math.max(0, parseInt(prefs.typeCounts[t], 10) || 0);
      const actual = Math.min(want, avail);
      totalPlanned += actual;
      if (actual > 0) planParts.push(`${t} ${actual} 题`);
      const isBig = BIG_TYPES.has(t);
      return `
        <div class="type-qty-row ${want > 0 ? 'active-qty' : ''}">
          <div class="type-qty-info">
            <span class="type-qty-name">${t}${isBig ? ' <small style="color:var(--oe-muted);font-weight:500;">· 主观大题</small>' : ''}</span>
            <span class="type-qty-avail">可选上限 <b class="num">${avail}</b> 题${want > avail ? `（将取满 ${avail} 题）` : ''}</span>
          </div>
          <div class="qty-stepper">
            <button class="qty-btn" data-qdec="${t}">−</button>
            <input type="number" class="qty-input" data-qinp="${t}" min="0" max="${avail}" value="${want}" />
            <button class="qty-btn" data-qinc="${t}">+</button>
          </div>
        </div>
      `;
    }).join('');

    qtyBox.querySelectorAll('[data-qdec]').forEach(btn => {
      btn.addEventListener('click', () => {
        const t = btn.dataset.qdec;
        prefs.typeCounts[t] = Math.max(0, (parseInt(prefs.typeCounts[t], 10) || 0) - 1);
        saveState(); renderBuilderPanel();
      });
    });
    qtyBox.querySelectorAll('[data-qinc]').forEach(btn => {
      btn.addEventListener('click', () => {
        const t = btn.dataset.qinc;
        const avail = getEligiblePoolForType(t).length;
        prefs.typeCounts[t] = Math.min(avail, (parseInt(prefs.typeCounts[t], 10) || 0) + 1);
        saveState(); renderBuilderPanel();
      });
    });
    qtyBox.querySelectorAll('[data-qinp]').forEach(inp => {
      inp.addEventListener('change', () => {
        const t = inp.dataset.qinp;
        prefs.typeCounts[t] = Math.max(0, parseInt(inp.value, 10) || 0);
        saveState(); renderBuilderPanel();
      });
    });

    document.querySelectorAll('#builderOrderChips .chip').forEach(c => c.classList.toggle('active', c.dataset.order === prefs.orderMode));
    document.querySelectorAll('#builderCalcChips .chip').forEach(c => c.classList.toggle('active', c.dataset.calc === prefs.bigCalcLoad));
    document.querySelectorAll('#builderAnsSrcChips .chip').forEach(c => c.classList.toggle('active', c.dataset.anssrc === prefs.ansSrc));
    document.querySelectorAll('#builderSrcCatChips .chip').forEach(c => c.classList.toggle('active', c.dataset.srccat === prefs.srcCat));
    document.querySelectorAll('#builderDiffChips .chip').forEach(c => c.classList.toggle('active', c.dataset.diff === prefs.diff));
    document.querySelectorAll('#builderPoolChips .chip').forEach(c => c.classList.toggle('active', c.dataset.pool === prefs.pool));

    document.getElementById('builderPlannedCount').textContent = totalPlanned;
    document.getElementById('builderMatchSub').textContent = `当前池内共 ${totalAvail} 题可用`;
    document.getElementById('builderPlanSummary').textContent = totalPlanned
      ? `组卷预览（${prefs.orderMode === 'by_type' ? '按题型顺序' : '完全随机'}）：${planParts.join(' + ')}`
      : '请至少为一种题型设定大于 0 的题量。';
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function pickFromPool(pool, count, poolMode) {
    if (!count || !pool.length) return [];
    let ordered;
    if (poolMode === 'unseen_first') {
      const unseen = shuffle(pool.filter(q => !state.mastered[q.id] && !state.wrong[q.id]));
      const seen = shuffle(pool.filter(q => state.mastered[q.id] || state.wrong[q.id]));
      ordered = [...unseen, ...seen];
    } else {
      ordered = shuffle(pool);
    }
    return ordered.slice(0, Math.min(count, ordered.length));
  }

  function generateCustomQuiz(customTitle) {
    const prefs = getPrefs();
    let picked = [];
    for (const t of QUESTION_TYPES) {
      const want = Math.max(0, parseInt(prefs.typeCounts[t], 10) || 0);
      if (want > 0) {
        const pool = getEligiblePoolForType(t);
        picked.push(...pickFromPool(pool, want, prefs.pool));
      }
    }
    if (!picked.length) {
      showToast('当前条件未抽到题目，请放宽筛选或调整数量');
      return;
    }
    if (prefs.orderMode === 'random') picked = shuffle(picked);
    const label = customTitle || `自定义组卷 · ${picked.length} 题（${prefs.orderMode === 'by_type' ? '按题型顺序' : '随机顺序'}）`;
    startPracticeSession(picked.map(q => q.id), label);
  }

  function applyPresetMock106(autoStart) {
    const prefs = getPrefs();
    prefs.typeCounts = { '选择题': 10, '填空题': 0, '简答题': 0, '计算分析题': 4, '作图与设计题': 2 };
    prefs.orderMode = 'by_type';
    saveState();
    renderBuilderPanel();
    if (autoStart) generateCustomQuiz('标准模考 · 10 选择 + 6 大题');
    else showToast('已应用标准模考配比：10 选择 + 4 计算 + 2 作图');
  }

  function updateRunnerLayout() {
    const showing = ui.view === 'builder' && !document.getElementById('runnerPanel').classList.contains('hidden');
    document.body.classList.toggle('runner-active', showing);
  }

  function showBuilderPanel() {
    stopSessionTimer();
    ui.session = null;
    document.getElementById('builderPanel').classList.remove('hidden');
    document.getElementById('runnerPanel').classList.add('hidden');
    updateRunnerLayout();
    document.getElementById('summaryPanel').classList.add('hidden');
    renderBuilderPanel();
  }

  function stopSessionTimer() {
    if (ui.session && ui.session.timerId) {
      clearInterval(ui.session.timerId);
      ui.session.timerId = null;
    }
  }

  function formatTime(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function startPracticeSession(qids, title) {
    if (!qids.length) { showToast('题库为空'); return; }
    stopSessionTimer();
    ui.session = {
      title, ids: qids, idx: 0, revealed: {}, selectedOpt: {}, seconds: 0, paused: false, timerId: null,
    };
    switchView('builder');
    document.getElementById('builderPanel').classList.add('hidden');
    document.getElementById('summaryPanel').classList.add('hidden');
    document.getElementById('runnerPanel').classList.remove('hidden');
    updateRunnerLayout();
    document.getElementById('runnerSessionTitle').textContent = title;
    document.getElementById('btnToggleTimer').textContent = '暂停';

    ui.session.timerId = setInterval(() => {
      if (ui.session && !ui.session.paused) {
        ui.session.seconds += 1;
        document.getElementById('runnerTimer').textContent = formatTime(ui.session.seconds);
      }
    }, 1000);
    document.getElementById('runnerTimer').textContent = '00:00';
    renderRunnerQuestion();
  }

  function renderRunnerQuestion(returnToQuestion = false) {
    const sess = ui.session;
    if (!sess) return;
    const qid = sess.ids[sess.idx];
    const q = QUESTION_MAP[qid];
    if (!q) return;

    const total = sess.ids.length;
    document.getElementById('runnerProgressText').textContent = `${sess.idx + 1} / ${total}`;
    document.getElementById('runnerProgressBar').style.width = `${((sess.idx + 1) / total) * 100}%`;

    const dots = document.getElementById('runnerDots');
    dots.innerHTML = sess.ids.map((id, i) => {
      const cls = [
        'dot-btn',
        i === sess.idx ? 'current' : '',
        state.wrong[id] ? 'wrong' : state.mastered[id] ? 'mastered' : '',
      ].filter(Boolean).join(' ');
      return `<button class="${cls}" data-dot="${i}">${i + 1}</button>`;
    }).join('');
    dots.querySelectorAll('.dot-btn').forEach(btn => {
      btn.addEventListener('click', () => { sess.idx = parseInt(btn.dataset.dot, 10); renderRunnerQuestion(true); });
    });

    const activeDot = dots.querySelector('.current');
    if (activeDot && dots.scrollWidth > dots.clientWidth) {
      dots.scrollLeft += activeDot.getBoundingClientRect().left - dots.getBoundingClientRect().left
        - (dots.clientWidth - activeDot.offsetWidth) / 2;
    }

    const isRevealed = !!sess.revealed[qid];
    const isWrong = !!state.wrong[qid];
    const isMastered = !!state.mastered[qid];
    const ch = CHAPTER_MAP[q.chapterId];
    const selOpt = sess.selectedOpt[qid];
    const aType = q.answerSourceType || (q.hasOfficialAnswer ? 'original' : 'ai');
    const calcBadge = q.calcLoad && CALC_LABELS[q.calcLoad]
      ? `<span class="pill ${q.calcLoad === 'heavy' ? 'pill-crimson' : q.calcLoad === 'medium' ? 'pill-gold' : 'pill-paper'}">${CALC_LABELS[q.calcLoad]}</span>`
      : '';

    const figHtml = q.figureImg
      ? `<div class="q-figure-box">
          <div class="q-figure-head">
            <span><span class="fig-tag">FIG · P${q.sourcePage || '?'}</span>${escHtml(q.figureNote || '原卷附图参考')}</span>
            <span class="muted-text">点击放大</span>
          </div>
          <img class="q-figure-img" src="${escHtml(q.figureImg)}" alt="原卷图示" data-zoom-src="${escHtml(q.figureImg)}" data-zoom-cap="${escHtml(q.source)}" />
        </div>`
      : '';

    const correctLetter = (q.answer || '').trim().charAt(0).toUpperCase();
    let optsHtml = '';
    if (q.options && q.options.length) {
      optsHtml = `<div class="q-options">${q.options.map((opt, idx) => {
        const letter = String.fromCharCode(65 + idx);
        let cls = 'q-option-btn';
        if (isRevealed) {
          if (letter === correctLetter) cls += ' correct';
          else if (selOpt === letter) cls += ' incorrect';
        } else if (selOpt === letter) {
          cls += ' selected';
        }
        return `<button class="${cls}" data-opt="${letter}" ${selOpt ? 'disabled' : ''}>${buildOptionContent(opt, idx)}</button>`;
      }).join('')}</div>`;
    } else {
      optsHtml = `<textarea class="scratchpad" id="runnerScratch" placeholder="草稿区：记录传递函数、关键步骤或自测结论...">${escHtml(state.drafts[qid] || '')}</textarea>`;
    }

    const wrongData = state.wrong[qid];
    const wrongTagBar = isWrong
      ? `<div class="wrong-note-box">
          <div class="wrong-note-row">
            <strong style="font-size:0.8rem;color:var(--oe-gold-text);">已收入错题库 · 错因标签：</strong>
            ${ERROR_TAGS.map(t => `<button class="chip ${wrongData.tag === t ? 'active' : ''} btn-run-wtag" data-tag="${t}">${t}</button>`).join('')}
          </div>
          <textarea class="wrong-note-input" id="runnerWrongNote" placeholder="记录错因或下次警示...">${escHtml(wrongData.note || '')}</textarea>
        </div>`
      : '';

    const card = document.getElementById('runnerCard');
    card.innerHTML = `
      <div class="q-head">
        <div class="q-heading-main">
          <div class="q-index-block" aria-label="第 ${sess.idx + 1} 题，${escHtml(q.type)}">
            <span class="q-index-num">${String(sess.idx + 1).padStart(2, '0')}</span>
            <span class="q-index-type">${escHtml(q.type)}</span>
          </div>
          <div class="q-meta">
            <div class="q-tags">
              <span class="pill pill-paper">${escHtml(q.sourceCategory || '本科真题')}</span>
              <span class="pill ${ansSrcPillClass(aType)}" title="${escHtml(ansSrcFull(q))}">答案：${escHtml(ansSrcShort(q))}</span>
              ${ch ? `<span class="pill pill-paper">第${ch.num}章 ${escHtml(ch.shortTitle)}</span>` : ''}
              ${calcBadge}
              <span class="pill pill-paper">${diffLabel(q.difficulty)}</span>
              ${(q.knowledgePoints || []).map(k => `<span class="pill pill-slate">${escHtml(k)}</span>`).join('')}
            </div>
            <div class="q-source"><span class="q-source-label">SOURCE</span><span>题源：${escHtml(q.source)}</span></div>
          </div>
        </div>
      </div>

      <div class="q-stem">${escHtml(q.stem)}</div>
      ${figHtml}
      ${optsHtml}

      <div class="reveal-bar">
        <button class="btn ${isRevealed ? 'btn-outline' : 'btn-primary'} btn-lg" id="btnRunReveal">
          ${isRevealed ? '隐藏答案与解析 (Space)' : '显示答案与解析 (Space)'}
        </button>
      </div>

      <div class="q-answer-panel ${isRevealed ? '' : 'hidden'}" id="runAnsPanel">
        ${renderAnswer(q)}
      </div>

      ${wrongTagBar}

      <div class="q-actions">
        <div class="q-actions-left">
          <button class="btn ${isWrong ? 'btn-crimson' : 'btn-outline'}" id="btnRunWrong">
            ${isWrong ? '移出错题库 (W)' : '标为错题 (W)'}
          </button>
          <button class="btn ${isMastered ? 'btn-slate' : 'btn-outline'}" id="btnRunMaster">
            ${isMastered ? '已掌握 (M)' : '标为已掌握 (M)'}
          </button>
        </div>
        <div class="q-actions-right">
          <button class="btn btn-outline" id="btnRunPrev" ${sess.idx === 0 ? 'disabled' : ''}>← 上一题</button>
          ${sess.idx < total - 1
            ? `<button class="btn btn-primary" id="btnRunNext">下一题 →</button>`
            : `<button class="btn btn-crimson" id="btnRunFinish">完成本轮并结算</button>`}
        </div>
      </div>
    `;
    renderMath(card);
    if (returnToQuestion) window.scrollTo({ top: 0, behavior: 'instant' });

    card.querySelectorAll('.q-option-btn[data-opt]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (sess.selectedOpt[qid]) return;
        sess.selectedOpt[qid] = btn.dataset.opt;
        sess.revealed[qid] = true;
        const isCorrect = sess.selectedOpt[qid] === correctLetter;
        if (!isCorrect && !state.wrong[qid]) {
          state.wrong[qid] = { addedAt: Date.now(), tag: '', note: '' };
          saveState();
        }
        showToast(isCorrect ? '回答正确' : '回答错误，已收入错题库');
        renderRunnerQuestion();
      });
    });
    const scratch = document.getElementById('runnerScratch');
    if (scratch) scratch.addEventListener('change', () => { state.drafts[qid] = scratch.value; saveState(); });
    card.querySelectorAll('.q-figure-img').forEach(img => {
      img.addEventListener('click', () => openLightbox(img.dataset.zoomSrc, img.dataset.zoomCap));
    });
    document.getElementById('btnRunReveal').addEventListener('click', () => { sess.revealed[qid] = !sess.revealed[qid]; renderRunnerQuestion(); });
    document.getElementById('btnRunWrong').addEventListener('click', () => toggleRunnerWrong(qid));
    document.getElementById('btnRunMaster').addEventListener('click', () => toggleRunnerMaster(qid));
    const prevBtn = document.getElementById('btnRunPrev');
    if (prevBtn) prevBtn.addEventListener('click', () => { if (sess.idx > 0) { sess.idx--; renderRunnerQuestion(true); } });
    const nextBtn = document.getElementById('btnRunNext');
    if (nextBtn) nextBtn.addEventListener('click', () => { if (sess.idx < total - 1) { sess.idx++; renderRunnerQuestion(true); } });
    const finBtn = document.getElementById('btnRunFinish');
    if (finBtn) finBtn.addEventListener('click', finishPracticeSession);

    card.querySelectorAll('.btn-run-wtag').forEach(btn => {
      btn.addEventListener('click', () => {
        state.wrong[qid].tag = state.wrong[qid].tag === btn.dataset.tag ? '' : btn.dataset.tag;
        saveState(); renderRunnerQuestion();
      });
    });
    const wNote = document.getElementById('runnerWrongNote');
    if (wNote) wNote.addEventListener('change', () => { if (state.wrong[qid]) { state.wrong[qid].note = wNote.value; saveState(); showToast('错题笔记已保存'); } });
  }

  function toggleRunnerWrong(qid) {
    if (state.wrong[qid]) { delete state.wrong[qid]; showToast('已移出错题库'); }
    else { state.wrong[qid] = { addedAt: Date.now(), tag: '', note: '' }; showToast('已自动收入错题库'); }
    saveState(); renderRunnerQuestion();
  }

  function toggleRunnerMaster(qid) {
    if (state.mastered[qid]) { delete state.mastered[qid]; }
    else { state.mastered[qid] = Date.now(); showToast('已标为掌握'); }
    saveState(); renderRunnerQuestion();
  }

  function finishPracticeSession() {
    const sess = ui.session;
    if (!sess) return;
    stopSessionTimer();
    document.getElementById('runnerPanel').classList.add('hidden');
    updateRunnerLayout();
    const panel = document.getElementById('summaryPanel');
    panel.classList.remove('hidden');

    const total = sess.ids.length;
    const masteredCnt = sess.ids.filter(id => state.mastered[id]).length;
    const wrongIds = sess.ids.filter(id => state.wrong[id]);
    const rate = total ? Math.round((masteredCnt / total) * 100) : 0;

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
        ${wrongIds.length ? `<button class="btn btn-crimson" id="btnRetrySessionWrong">立即重练本轮 ${wrongIds.length} 道错题</button>` : ''}
        <button class="btn btn-outline-dark" id="btnBackToBuilder">返回自定义组卷</button>
        <button class="btn btn-outline-dark" id="btnGoWrongBook">前往错题库复盘</button>
      </div>
    `;
    const retryBtn = document.getElementById('btnRetrySessionWrong');
    if (retryBtn) retryBtn.addEventListener('click', () => startPracticeSession(wrongIds, '本轮错题复刷'));
    document.getElementById('btnBackToBuilder').addEventListener('click', showBuilderPanel);
    document.getElementById('btnGoWrongBook').addEventListener('click', () => { ui.session = null; switchView('wrong'); });
  }

  // ==================== 3. 错题库 & 4. 原卷 ====================
  function initWrongFilters() {
    document.getElementById('wrongChapterFilter').innerHTML =
      `<option value="all">全部章节</option>` + BANK.chapters.map(c => `<option value="${c.id}">第${c.num}章 ${escHtml(c.shortTitle)}</option>`).join('');
    document.getElementById('wrongTypeFilter').innerHTML =
      `<option value="all">全部题型</option>` + QUESTION_TYPES.map(t => `<option value="${t}">${t}</option>`).join('');
    const options = (window.SCORING_CATEGORIES || []).map(category =>
      `<option value="${escHtml(category)}">${escHtml(category)}</option>`).join('');
    document.getElementById('wrongScoringFilter').innerHTML = '<option value="all">全部踩分点</option>' + options;
    document.getElementById('practiceScoringCategory').innerHTML = '<option value="all">全部类别</option>' + options;

  }

  function getFilteredWrongQuestions() {
    const chVal = document.getElementById('wrongChapterFilter').value;
    const tVal = document.getElementById('wrongTypeFilter').value;
    const tagVal = document.getElementById('wrongTagFilter').value;
    const category = document.getElementById('wrongScoringFilter').value;
    const kw = document.getElementById('wrongSearchInput').value.trim().toLowerCase();

    const wrongIds = Object.keys(state.wrong).filter(id => QUESTION_MAP[id]);
    return wrongIds.map(id => QUESTION_MAP[id]).filter(q => {
      if (chVal !== 'all' && q.chapterId !== chVal) return false;
      if (tVal !== 'all' && q.type !== tVal) return false;
      if (tagVal !== 'all' && (state.wrong[q.id]?.tag || '') !== tagVal) return false;
      if (category !== 'all' && !scoringPoints(q).some(point =>
        point.category === category && point.assessed && !point.passed)) return false;
      if (kw) {
        const hay = `${q.stem} ${q.source} ${state.wrong[q.id]?.note || ''} ${state.wrong[q.id]?.strengthening || ''} ${(q.knowledgePoints || []).join(' ')}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }

  function renderScoringAnalysis() {
    const chapters = document.getElementById('wrongChapterFilter').value;
    const type = document.getElementById('wrongTypeFilter').value;
    const counts = Object.fromEntries((window.SCORING_CATEGORIES || []).map(category => [category, { total: 0, missed: 0 }]));
    for (const q of BANK.questions) {
      if (!state.scoringReviews[q.id] || (chapters !== 'all' && q.chapterId !== chapters)
        || (type !== 'all' && q.type !== type)) continue;
      for (const point of scoringPoints(q)) {
        if (!point.assessed || !counts[point.category]) continue;
        const count = counts[point.category];
        count.total++;
        if (!point.passed) count.missed++;
      }
    }
    const categories = Object.entries(counts).filter(([, count]) => count.total);
    document.getElementById('wrongScoringAnalysis').innerHTML = categories.length
      ? categories.sort((a, b) => b[1].missed - a[1].missed).map(([category, count]) => `
          <div class="scoring-analysis-row">
            <span>${escHtml(category)}</span>
            <span>待补强 <b>${count.missed}</b> / 已评 ${count.total}</span>
            <meter min="0" max="${count.total}" value="${count.missed}" aria-label="${escHtml(category)}待补强占比"></meter>
          </div>`).join('')
      : '<p class="muted-text">当前章节和题型暂无自评。做题后展开答案并保存自评即可查看分析。</p>';
    updateScoringPracticeButton();
  }

  function updateScoringPracticeButton() {
    const count = getScoringPracticeQuestions().length;
    const button = document.getElementById('btnPracticeScoring');
    button.disabled = !count;
    button.textContent = count ? '开始专项（' + count + ' 题）' : '暂无匹配题目';
  }

  function getScoringPracticeQuestions() {
    const chapter = document.getElementById('wrongChapterFilter').value;
    const type = document.getElementById('wrongTypeFilter').value;
    const category = document.getElementById('practiceScoringCategory').value;
    const onlyMissed = document.getElementById('practiceScoringScope').value === 'missed';
    return BANK.questions.filter(q => (chapter === 'all' || q.chapterId === chapter)
      && (type === 'all' || q.type === type)
      && (!onlyMissed || state.scoringReviews[q.id])
      && scoringPoints(q).some(point => (category === 'all' || point.category === category)
        && (!onlyMissed || (point.assessed && !point.passed))));
  }

  function renderWrongView() {
    const list = getFilteredWrongQuestions();
    const wrongIds = Object.keys(state.wrong).filter(id => QUESTION_MAP[id]);
    renderScoringAnalysis();
    const container = document.getElementById('wrongListContainer');
    if (!list.length) {
      container.innerHTML = `<div class="empty-state">${wrongIds.length ? '当前筛选条件下无匹配错题。' : '错题库为空。在刷题或浏览题库时点击「加入错题库 / 标为错题」即可自动收录。'}</div>`;
      return;
    }
    container.innerHTML = list.map((q, i) => buildBrowseCardHtml(q, i + 1, true)).join('');
    bindBrowseCardEvents(container);
    renderMath(container);
  }

  function renderPapersView() {
    const groups = {};
    BANK.questions.forEach(q => {
      const key = q.paperGroup || q.source.split(' ')[0] || '其他真题';
      if (!groups[key]) groups[key] = [];
      groups[key].push(q);
    });
    const grid = document.getElementById('papersGrid');
    grid.innerHTML = Object.entries(groups).map(([paperName, qs]) => {
      const types = {};
      qs.forEach(q => { types[q.type] = (types[q.type] || 0) + 1; });
      const typeSummary = Object.entries(types).map(([t, c]) => `${t} ${c}`).join(' · ');
      const mastered = qs.filter(q => state.mastered[q.id]).length;
      const aiCnt = qs.filter(q => q.answerSourceType === 'ai').length;
      return `
        <div class="paper-card">
          <h3>${escHtml(paperName)}</h3>
          <div class="muted-text num">共 <strong>${qs.length}</strong> 题 · 已掌握 ${mastered} 题 · ${aiCnt === qs.length ? '全套 AI 推导解析' : aiCnt === 0 ? '原题/学生配套答案' : `含 ${aiCnt} 题 AI 补解`}</div>
          <div style="font-family:var(--oe-font-sans);font-size:0.8rem;color:var(--oe-slate);">${escHtml(typeSummary)}</div>
          <div style="margin-top:auto;padding-top:8px;">
            <button class="btn btn-sm btn-primary btn-run-paper" data-paper="${escHtml(paperName)}">整卷顺序刷题</button>
          </div>
        </div>
      `;
    }).join('');
    grid.querySelectorAll('.btn-run-paper').forEach(btn => {
      btn.addEventListener('click', () => {
        const qs = groups[btn.dataset.paper] || [];
        startPracticeSession(qs.map(q => q.id), `原卷模式 · ${btn.dataset.paper}`);
      });
    });
  }

  // ==================== 5. 多科目切换与预留中心 ====================
  function openSubjectModal() {
    const body = document.getElementById('subjectModalBody');
    body.innerHTML = `
      <div class="subject-grid">
        ${SUBJECTS.map(s => {
          const isCur = s.id === activeSubject.id;
          const isReady = s.status === 'ready' && SUBJECT_BANKS[s.id];
          return `
            <div class="subject-card ${isCur ? 'active-subj' : ''} ${!isReady ? 'planned-subj' : ''}">
              <div class="subject-card-head">
                <strong class="subject-card-name">${escHtml(s.name)}</strong>
                <span class="pill ${isCur ? 'pill-ink' : isReady ? 'pill-slate' : 'pill-gold'}">${isCur ? '当前科目' : isReady ? '已上线' : '已预留'}</span>
              </div>
              <div style="font-family:var(--oe-font-serif);font-size:0.88rem;">${escHtml(s.desc)}</div>
              <div style="margin-top:auto;padding-top:6px;">
                ${isReady
                  ? `<button class="btn btn-sm ${isCur ? 'btn-outline' : 'btn-primary'} btn-pick-subj" data-sid="${s.id}" ${isCur ? 'disabled' : ''}>${isCur ? '正在学习' : '切换至此科目'}</button>`
                  : ''}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
    body.querySelectorAll('.btn-pick-subj').forEach(btn => {
      btn.addEventListener('click', () => {
        const sid = btn.dataset.sid;
        if (!SUBJECT_BANKS[sid]) return;
        rootState.activeSubjectId = sid;
        activeSubject = SUBJECTS.find(s => s.id === sid);
        BANK = SUBJECT_BANKS[sid];
        CHAPTER_MAP = Object.fromEntries(BANK.chapters.map(c => [c.id, c]));
        QUESTION_MAP = Object.fromEntries(BANK.questions.map(q => [q.id, q]));
        state = ensureSubjectState(sid);
        ui.activeChapterId = BANK.chapters[0]?.id || 'ch1';
        ui.activeKp = null;
        saveState();
        refreshHeaderMeta();
        initWrongFilters();
        renderChapterView();
        renderBuilderPanel();
        document.getElementById('subjectModal').classList.add('hidden');
        showToast(`已切换科目：${activeSubject.name}`);
      });
    });
    document.getElementById('subjectModal').classList.remove('hidden');
  }

  // ==================== 6. 检查更新与一键热更新 ====================
  function compareSemver(a, b) {
    const pa = String(a || '0').replace(/^v/i, '').split('.').map(Number);
    const pb = String(b || '0').replace(/^v/i, '').split('.').map(Number);
    for (let i = 0; i < 3; i++) {
      const da = pa[i] || 0, db = pb[i] || 0;
      if (da > db) return 1;
      if (da < db) return -1;
    }
    return 0;
  }

  async function detectDesktopHost() {
    if (location.protocol === 'file:' || isAndroidApp) return;
    try {
      const resp = await fetch('/api/info', { cache: 'no-store' });
      if (resp.ok) {
        const info = await resp.json();
        if (info && info.mode === 'desktop') {
          runtime.isDesktopHost = true;
          document.getElementById('aboutRuntimeMode').textContent = 'Windows 桌面客户端（支持一键热更新）';
          setInterval(() => { fetch('/api/ping', { cache: 'no-store' }).catch(() => {}); }, 5000);
          window.addEventListener('beforeunload', () => {
            try { navigator.sendBeacon('/api/bye'); } catch (e) {}
          });
        }
      }
    } catch (e) {}
  }

  async function checkUpdates(silent = false) {
    const msgEl = document.getElementById('updateStatusMsg');
    const btnDo = document.getElementById('btnDoUpdate');
    const notesEl = document.getElementById('updateReleaseNotes');
    if (!silent) {
      msgEl.textContent = '正在连接 GitHub 检查最新版本...';
      btnDo.classList.add('hidden');
      notesEl.classList.add('hidden');
    }
    try {
      let data = null;
      if (runtime.isDesktopHost) {
        const r = await fetch('/api/check-update', { cache: 'no-store' });
        if (r.ok) data = await r.json();
      }
      if (!data) {
        const apiUrl = `https://api.github.com/repos/${APP_CONFIG.githubOwner}/${APP_CONFIG.githubRepo}/releases/latest`;
        const r = await fetch(apiUrl, { headers: { Accept: 'application/vnd.github+json' } });
        if (r.ok) {
          const rel = await r.json();
          data = {
            latestVersion: (rel.tag_name || '').replace(/^v/i, ''),
            tagName: rel.tag_name || '',
            releaseUrl: rel.html_url || `https://github.com/${APP_CONFIG.githubOwner}/${APP_CONFIG.githubRepo}/releases`,
            notes: rel.body || '',
          };
        }
      }
      if (!data || !data.latestVersion) {
        if (!silent) msgEl.textContent = '未能获取更新信息，请检查网络后重试。';
        return;
      }
      runtime.latestRelease = data;
      const cmp = compareSemver(data.latestVersion, APP_CONFIG.version);
      if (cmp > 0) {
        document.getElementById('navUpdateDot').classList.remove('hidden');
        msgEl.innerHTML = `发现新版本 <strong class="num" style="color:var(--oe-crimson)">v${escHtml(data.latestVersion)}</strong>（当前 v${escHtml(APP_CONFIG.version)}）`;
        btnDo.classList.remove('hidden');
        btnDo.textContent = '一键更新到最新版';
        if (data.notes) { notesEl.textContent = data.notes; notesEl.classList.remove('hidden'); }
      } else if (!silent) {
        msgEl.textContent = `当前已是最新版本（v${APP_CONFIG.version}）。`;
        if (!runtime.isDesktopHost) {
          btnDo.classList.remove('hidden');
          btnDo.textContent = '检查网页更新';
        }
      }
    } catch (e) {
      if (!silent) msgEl.textContent = '检查更新失败，请确认网络连接后重试。';
    }
  }

  async function performOneClickUpdate() {
    const msgEl = document.getElementById('updateStatusMsg');
    const btnDo = document.getElementById('btnDoUpdate');
    btnDo.disabled = true;

    if (runtime.isDesktopHost) {
      msgEl.textContent = '正在从 GitHub 拉取最新版界面与题库...';
      try {
        const r = await fetch('/api/do-update', { method: 'POST' });
        const res = await r.json();
        if (res.ok) {
          msgEl.textContent = `更新完成（${res.message || '已同步'}），即将自动刷新。`;
          setTimeout(() => location.reload(), 1100);
        } else {
          msgEl.textContent = `更新失败：${res.error || '未知错误'}`;
          btnDo.disabled = false;
        }
      } catch (e) {
        msgEl.textContent = '无法连接本地更新服务，请前往 GitHub Releases 下载。';
        btnDo.disabled = false;
      }
    } else {
      msgEl.textContent = '正在检查网页版本…';
      try {
        const registration = await navigator.serviceWorker?.getRegistration();
        if (!registration) {
          location.reload();
          return;
        }
        await (registration.waiting ? Promise.resolve() : registration.update());
        const worker = registration.waiting || registration.installing;
        if (!worker) {
          msgEl.textContent = '网页已是当前版本。';
          btnDo.disabled = false;
          return;
        }
        navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
        const activate = () => {
          if (worker.state === 'installed') worker.postMessage('activate-babylon-update');
          if (worker.state === 'redundant') {
            msgEl.textContent = '安装更新失败，请检查网络后重试。';
            btnDo.disabled = false;
          }
        };
        worker.addEventListener('statechange', activate);
        activate();
      } catch {
        msgEl.textContent = '检查网页更新失败，请检查网络后重试。';
        btnDo.disabled = false;
      }
    }
  }

  function openLightbox(src, caption) {
    document.getElementById('lightboxImg').src = src;
    document.getElementById('lightboxCaption').textContent = caption || '原卷高清图示';
    document.getElementById('lightboxModal').classList.remove('hidden');
  }

  function openStatsModal() {
    const total = BANK.questions.length;
    const mastered = Object.keys(state.mastered).filter(id => QUESTION_MAP[id]).length;
    const wrong = Object.keys(state.wrong).filter(id => QUESTION_MAP[id]).length;
    const pct = total ? Math.round((mastered / total) * 100) : 0;

    const chRows = BANK.chapters.map(ch => {
      const qs = BANK.questions.filter(q => q.chapterId === ch.id);
      const m = qs.filter(q => state.mastered[q.id]).length;
      const w = qs.filter(q => state.wrong[q.id]).length;
      const p = qs.length ? Math.round((m / qs.length) * 100) : 0;
      return `
        <div class="stats-ch-row">
          <span>第${ch.num}章 ${escHtml(ch.shortTitle)}</span>
          <div class="stats-bar"><div class="stats-bar-fill" style="width:${p}%"></div></div>
          <span class="num" style="text-align:right;">${m}/${qs.length}${w ? ` (<span style="color:var(--oe-crimson)">${w}错</span>)` : ''}</span>
        </div>
      `;
    }).join('');

    document.getElementById('statsModalBody').innerHTML = `
      <div class="stats-grid">
        <div class="stat-box-light"><div class="stat-val">${total}</div><div class="stat-lbl">题库总题数</div></div>
        <div class="stat-box-light"><div class="stat-val">${mastered}</div><div class="stat-lbl">已掌握</div></div>
        <div class="stat-box-light"><div class="stat-val" style="color:var(--oe-crimson)">${wrong}</div><div class="stat-lbl">错题库</div></div>
        <div class="stat-box-light"><div class="stat-val">${pct}%</div><div class="stat-lbl">总掌握率</div></div>
      </div>
      <h4 style="margin:14px 0 10px;color:var(--oe-ink);font-size:0.9rem;">各章节掌握进度</h4>
      ${chRows}
    `;
    document.getElementById('statsModal').classList.remove('hidden');
  }

  function refreshHeaderMeta() {
    document.title = `${APP_CONFIG.appName} · ${APP_CONFIG.appSubtitle}`;
    document.getElementById('activeSubjectName').textContent = activeSubject.name;
    document.getElementById('navVersionText').textContent = `v${APP_CONFIG.version}`;
    document.getElementById('aboutAppName').textContent = APP_CONFIG.appName;
    document.getElementById('aboutCurVer').textContent = `v${APP_CONFIG.version}`;
    const repoUrl = `https://github.com/${APP_CONFIG.githubOwner}/${APP_CONFIG.githubRepo}`;
    const pagesUrl = `https://${APP_CONFIG.githubOwner}.github.io/${APP_CONFIG.githubRepo}/`;
    document.getElementById('aboutAuthorLink').textContent = APP_CONFIG.author;
    document.getElementById('aboutAuthorLink').href = `https://github.com/${APP_CONFIG.githubOwner}`;
    document.getElementById('aboutRepoLink').textContent = `${APP_CONFIG.githubOwner}/${APP_CONFIG.githubRepo}`;
    document.getElementById('aboutRepoLink').href = repoUrl;
    document.getElementById('aboutPagesLink').href = pagesUrl;
  }

  function initEvents() {
    document.querySelectorAll('.nav-tab, .m-nav-btn').forEach(btn => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    document.getElementById('btnSubjectModal').addEventListener('click', openSubjectModal);
    document.getElementById('btnAboutModal').addEventListener('click', () => document.getElementById('aboutModal').classList.remove('hidden'));
    document.getElementById('btnCheckUpdate').addEventListener('click', () => checkUpdates(false));
    document.getElementById('btnDoUpdate').addEventListener('click', performOneClickUpdate);

    // 章节页
    document.getElementById('btnToggleChapterSidebar').addEventListener('click', toggleChapterSidebar);
    document.getElementById('btnCloseChapterSidebar').addEventListener('click', () => setMobileChapterSidebar(false, true));
    document.getElementById('chapterSidebarScrim').addEventListener('click', () => setMobileChapterSidebar(false, true));
    const handleSidebarMediaChange = () => {
      const sidebar = document.getElementById('chapterSidebar');
      const focusWasInSidebar = sidebar.contains(document.activeElement);
      setMobileChapterSidebar(false);
      if (focusWasInSidebar) {
        document.getElementById('btnToggleChapterSidebar')?.focus({ preventScroll: true });
      }
    };
    if (chapterSidebarMedia.addEventListener) chapterSidebarMedia.addEventListener('change', handleSidebarMediaChange);
    else chapterSidebarMedia.addListener(handleSidebarMediaChange);
    document.addEventListener('keydown', event => {
      if (event.key === 'Tab' && chapterSidebarMedia.matches && ui.chapterSidebarMobileOpen) {
        const sidebar = document.getElementById('chapterSidebar');
        const focusable = [...sidebar.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
          .filter(el => el.getClientRects().length > 0);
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
      if (event.key === 'Escape' && chapterSidebarMedia.matches && ui.chapterSidebarMobileOpen) {
        event.preventDefault();
        setMobileChapterSidebar(false, true);
      }
    });
    document.getElementById('btnToggleKbCollapse').addEventListener('click', () => {
      ui.kbCollapsed = !ui.kbCollapsed;
      document.getElementById('kpCardsGrid').classList.toggle('hidden', ui.kbCollapsed);
      const button = document.getElementById('btnToggleKbCollapse');
      button.setAttribute('aria-expanded', String(!ui.kbCollapsed));
      button.textContent = ui.kbCollapsed ? '展开知识点' : '收起知识点';
    });
    document.getElementById('btnPracticeThisChapter').addEventListener('click', () => {
      const qs = BANK.questions.filter(q => q.chapterId === ui.activeChapterId);
      const ch = CHAPTER_MAP[ui.activeChapterId];
      startPracticeSession(qs.map(q => q.id), `${ch.title} · 整章刷题`);
    });
    document.getElementById('btnStartFilteredPractice').addEventListener('click', () => {
      const qs = getFilteredChapterQuestions();
      startPracticeSession(qs.map(q => q.id), `筛选专项 · ${qs.length} 题`);
    });
    document.getElementById('chSourceCatFilter').addEventListener('change', e => { ui.chSourceCat = e.target.value; renderChapterQuestions(); });
    document.getElementById('chAnsSrcFilter').addEventListener('change', e => { ui.chAnsSrc = e.target.value; renderChapterQuestions(); });
    document.getElementById('chCalcLoadFilter').addEventListener('change', e => { ui.chCalcLoad = e.target.value; renderChapterQuestions(); });
    document.getElementById('chDiffFilter').addEventListener('change', e => { ui.chDiff = e.target.value; renderChapterQuestions(); });
    document.getElementById('chStatusFilter').addEventListener('change', e => { ui.chStatus = e.target.value; renderChapterQuestions(); });
    document.getElementById('chSearchInput').addEventListener('input', e => { ui.chSearch = e.target.value; renderChapterQuestions(); });
    document.getElementById('btnResetChFilters').addEventListener('click', () => {
      ui.activeKp = null; ui.chType = 'all'; ui.chSourceCat = 'all'; ui.chAnsSrc = 'all'; ui.chCalcLoad = 'all'; ui.chDiff = 'all'; ui.chStatus = 'all'; ui.chSearch = '';
      document.getElementById('chSourceCatFilter').value = 'all';
      document.getElementById('chAnsSrcFilter').value = 'all';
      document.getElementById('chCalcLoadFilter').value = 'all';
      document.getElementById('chDiffFilter').value = 'all';
      document.getElementById('chStatusFilter').value = 'all';
      document.getElementById('chSearchInput').value = '';
      renderChapterView();
    });

    // 组卷器
    document.getElementById('btnPresetMock106').addEventListener('click', () => applyPresetMock106(false));
    document.getElementById('btnInstantMock106').addEventListener('click', () => applyPresetMock106(true));
    document.getElementById('btnPresetObj').addEventListener('click', () => {
      const prefs = getPrefs();
      prefs.typeCounts = { '选择题': 15, '填空题': 10, '简答题': 0, '计算分析题': 0, '作图与设计题': 0 };
      saveState(); renderBuilderPanel(); showToast('已应用客观速刷：15 选择 + 10 填空');
    });
    document.getElementById('btnPresetBig').addEventListener('click', () => {
      const prefs = getPrefs();
      prefs.typeCounts = { '选择题': 0, '填空题': 0, '简答题': 0, '计算分析题': 4, '作图与设计题': 2 };
      saveState(); renderBuilderPanel(); showToast('已应用大题攻坚：4 计算 + 2 作图');
    });
    document.getElementById('btnZeroAllCounts').addEventListener('click', () => {
      const prefs = getPrefs();
      QUESTION_TYPES.forEach(t => { prefs.typeCounts[t] = 0; });
      saveState(); renderBuilderPanel();
    });
    document.getElementById('btnResetBuilderDefaults').addEventListener('click', () => {
      state.builderPrefs = getDefaultBuilderPrefs();
      saveState(); renderBuilderPanel(); showToast('已恢复默认配置（不含第 7、9 章 · 10 选择 + 6 大题）');
    });

    document.querySelectorAll('[data-ch-preset]').forEach(btn => {
      btn.addEventListener('click', () => {
        const prefs = getPrefs();
        const p = btn.dataset.chPreset;
        if (p === 'default') {
          const ex = new Set(activeSubject?.defaultExcludedChapters || ['ch7', 'ch9']);
          prefs.selChapters = BANK.chapters.map(c => c.id).filter(id => !ex.has(id));
        }
        if (p === 'all') prefs.selChapters = BANK.chapters.map(c => c.id);
        if (p === 'classic') prefs.selChapters = ['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6'];
        if (p === 'modern') prefs.selChapters = ['ch7', 'ch8', 'ch9'];
        if (p === 'none') prefs.selChapters = [];
        saveState(); renderBuilderPanel();
      });
    });

    document.querySelectorAll('#builderOrderChips .chip').forEach(btn => {
      btn.addEventListener('click', () => { getPrefs().orderMode = btn.dataset.order; saveState(); renderBuilderPanel(); });
    });
    document.querySelectorAll('#builderCalcChips .chip').forEach(btn => {
      btn.addEventListener('click', () => { getPrefs().bigCalcLoad = btn.dataset.calc; saveState(); renderBuilderPanel(); });
    });
    document.querySelectorAll('#builderAnsSrcChips .chip').forEach(btn => {
      btn.addEventListener('click', () => { getPrefs().ansSrc = btn.dataset.anssrc; saveState(); renderBuilderPanel(); });
    });
    document.querySelectorAll('#builderSrcCatChips .chip').forEach(btn => {
      btn.addEventListener('click', () => { getPrefs().srcCat = btn.dataset.srccat; saveState(); renderBuilderPanel(); });
    });
    document.querySelectorAll('#builderDiffChips .chip').forEach(btn => {
      btn.addEventListener('click', () => { getPrefs().diff = btn.dataset.diff; saveState(); renderBuilderPanel(); });
    });
    document.querySelectorAll('#builderPoolChips .chip').forEach(btn => {
      btn.addEventListener('click', () => { getPrefs().pool = btn.dataset.pool; saveState(); renderBuilderPanel(); });
    });
    document.getElementById('btnGenerateQuiz').addEventListener('click', () => generateCustomQuiz());

    // 刷题器
    document.getElementById('btnExitRunner').addEventListener('click', showBuilderPanel);
    document.getElementById('btnToggleTimer').addEventListener('click', () => {
      if (!ui.session) return;
      ui.session.paused = !ui.session.paused;
      document.getElementById('btnToggleTimer').textContent = ui.session.paused ? '继续' : '暂停';
    });

    // 错题库
    document.addEventListener('submit', saveScoringReview);
    ['practiceScoringCategory', 'practiceScoringScope'].forEach(id => {
      document.getElementById(id).addEventListener('change', updateScoringPracticeButton);
    });
    document.getElementById('btnPracticeScoring').addEventListener('click', () => {
      const questions = getScoringPracticeQuestions();
      const category = document.getElementById('practiceScoringCategory').selectedOptions[0].textContent;
      if (questions.length) startPracticeSession(questions.map(q => q.id), '踩分点专项 · ' + category);
    });
    ['wrongChapterFilter', 'wrongTypeFilter', 'wrongTagFilter', 'wrongScoringFilter'].forEach(id => {
      document.getElementById(id).addEventListener('change', renderWrongView);
    });
    document.getElementById('wrongSearchInput').addEventListener('input', renderWrongView);
    document.getElementById('btnPracticeAllWrong').addEventListener('click', () => {
      const ids = Object.keys(state.wrong).filter(id => QUESTION_MAP[id]);
      if (!ids.length) { showToast('错题库为空'); return; }
      startPracticeSession(shuffle(ids), `错题库全量重练 · ${ids.length} 题`);
    });
    document.getElementById('btnClearWrongConfirm').addEventListener('click', () => {
      if (!Object.keys(state.wrong).length) return;
      if (confirm('确定清空当前科目的错题库吗？建议先导出 JSON 备份。')) {
        state.wrong = {}; saveState(); renderWrongView(); showToast('错题库已清空');
      }
    });

    // 弹窗
    document.getElementById('btnStatsModal').addEventListener('click', openStatsModal);
    document.getElementById('btnBackupModal').addEventListener('click', () => {
      document.getElementById('backupMsg').textContent = '';
      document.getElementById('backupModal').classList.remove('hidden');
    });
    document.querySelectorAll('[data-close-modal]').forEach(el => {
      el.addEventListener('click', () => document.getElementById(el.dataset.closeModal).classList.add('hidden'));
    });

    // 备份导入导出
    document.getElementById('btnExportData').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(rootState, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `巴比伦_进度备份_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      document.getElementById('backupMsg').textContent = '已导出全科目进度与组卷记忆 JSON。';
    });
    document.getElementById('inputImportData').addEventListener('change', e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (!isPlainRecord(parsed)) throw new Error('Invalid backup root');
          if (parsed.bySubject !== undefined) {
            if (!isPlainRecord(parsed.bySubject)) throw new Error('Invalid subject state');
            rootState = { activeSubjectId: activeSubject.id, bySubject: parsed.bySubject };
          } else {
            rootState.bySubject[activeSubject.id] = {
              mastered: parsed.mastered || {},
              wrong: parsed.wrong || {},
              drafts: parsed.drafts || {},
              builderPrefs: parsed.builderPrefs || getDefaultBuilderPrefs(),
            };
          }
          state = ensureSubjectState(activeSubject.id);
          saveState(); renderChapterView(); renderBuilderPanel();
          if (ui.view === 'wrong') renderWrongView();
          document.getElementById('backupMsg').textContent = '导入成功，已恢复进度、错题、自评与组卷设置。';
        } catch (err) {
          document.getElementById('backupMsg').textContent = '文件格式无效，请选择合法的备份 JSON。';
        } finally {
          e.target.value = '';
        }
      };
      reader.readAsText(file);
    });

    // 快捷键
    document.addEventListener('keydown', e => {
      if (ui.view !== 'builder' || !ui.session) return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (['textarea', 'input', 'button', 'select'].includes(tag) || e.target.closest('.scoring-review')) return;
      const qid = ui.session.ids[ui.session.idx];
      if (e.code === 'Space') { e.preventDefault(); ui.session.revealed[qid] = !ui.session.revealed[qid]; renderRunnerQuestion(); }
      else if (e.key === 'ArrowRight' && ui.session.idx < ui.session.ids.length - 1) { ui.session.idx++; renderRunnerQuestion(); }
      else if (e.key === 'ArrowLeft' && ui.session.idx > 0) { ui.session.idx--; renderRunnerQuestion(); }
      else if (e.key.toLowerCase() === 'w') toggleRunnerWrong(qid);
      else if (e.key.toLowerCase() === 'm') toggleRunnerMaster(qid);
    });
  }

  function initWindowControls() {
    const api = window.pywebview?.api;
    if (!api?.window_action) return;
    const controls = document.getElementById('windowControls');
    if (!controls.hidden) return;

    controls.hidden = false;
    document.querySelector('.window-drag-space').hidden = false;
    document.body.classList.add('native-window');
    controls.addEventListener('click', event => {
      const button = event.target.closest('[data-window-action]');
      if (button) api.window_action(button.dataset.windowAction).catch(() => showToast('窗口操作暂不可用'));
    });
    document.querySelectorAll('.pywebview-drag-region').forEach(region => {
      region.addEventListener('dblclick', () => api.window_action('maximize').catch(() => {}));
    });
  }

  function registerPwa() {
    if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !runtime.isDesktopHost && !isAndroidApp) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  async function boot() {
    refreshHeaderMeta();
    updateWrongBadge();
    initWrongFilters();
    initEvents();
    window.addEventListener('pywebviewready', initWindowControls);
    initWindowControls();
    renderChapterView();
    renderBuilderPanel();
    await detectDesktopHost();
    registerPwa();
    if (isAndroidApp) {
      document.getElementById('aboutRuntimeMode').textContent = 'Android 离线应用';
      document.getElementById('btnCheckUpdate').classList.add('hidden');
      document.getElementById('updateStatusMsg').textContent = '安装新版 APK 即可更新题库与界面。';
    } else {
      checkUpdates(true);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
