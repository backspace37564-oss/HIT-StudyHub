import { escHtml } from './chapter-view.mjs';
import { resultFor, summarizePractice, dueQuestionIds, dueForReview } from './practice.mjs';
import { selectedSourceCategories } from './quiz.mjs';

const labels = { correct: '答对', wrong: '答错', unanswered: '未答', viewed: '已看答案' };
const icons = { correct: '✓', wrong: '×', unanswered: '', viewed: '阅' };

export function formatTime(seconds) {
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

export function reviewLabel(entry) {
  if (dueForReview(entry)) return '待复习';
  const date = new Date(entry.dueAt);
  return `${date.getMonth() + 1} 月 ${date.getDate()} 日复习`;
}

const sourceNames = {
  '课程大纲与课件整理': '大纲与课件整理', '考研真题公开节选': '801 考研',
  '平时作业精选': 'HITSZ 作业', '深圳卷型原创练习': '深圳原创练习',
};

export function renderSources(row, questions, value) {
  const sources = ['all', ...new Set(questions.map(q => q.sourceCategory || '本科真题'))];
  const selected = new Set(selectedSourceCategories({ srcCat: value }));
  if (row.dataset.options !== JSON.stringify(sources)) {
    row.dataset.options = JSON.stringify(sources);
    row.innerHTML = sources.map(name => `<button type="button" class="chip" data-srccat="${escHtml(name)}"
      title="${escHtml(name === 'all' ? '不限制题源' : name)}">${escHtml(name === 'all' ? '全部' : sourceNames[name] || name)}</button>`).join('');
  }
  for (const button of row.children) {
    const name = button.dataset.srccat;
    const active = name === 'all' ? !selected.size : selected.has(name);
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  }
}

export function renderShelf(panel, state, bank, map, view, inSession, actions) {
  const resume = state.practice;
  const due = dueQuestionIds(bank.questions, state.wrong);
  const showDue = due.length && view === 'chapters';
  const visible = !inSession && (resume || showDue);
  panel.classList.toggle('hidden', !visible);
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
    </div>` : ''}
    ${showDue ? `<div class="shelf-review">
      <span class="shelf-kicker">错题复习</span>
      <strong>${due.length} 道已到期</strong>
      <button class="link-btn" id="btnShelfReview">开始复习 →</button>
    </div>` : ''}`;
  panel.querySelector('#btnResumePractice')?.addEventListener('click', actions.resume);
  panel.querySelector('#btnDiscardPractice')?.addEventListener('click', actions.discard);
  panel.querySelector('#btnShelfReview')?.addEventListener('click', actions.review);
}

export function renderNavigator(session, questions) {
  const { idx, ids } = session;
  const stats = summarizePractice(session, questions);
  const points = session.paper?.points[ids[idx]];
  document.getElementById('runnerProgressText').textContent = `${idx + 1} / ${ids.length}`
    + (points != null ? ` · ${points} 分` : '');
  document.getElementById('runnerProgressBar').style.width = `${stats.answered / ids.length * 100}%`;
  document.getElementById('runnerTally').textContent =
    `已答 ${stats.answered} · 未答 ${stats.pending.length} · 标记 ${stats.flagged.length}`;
  for (const [buttonId, list] of [['btnNextPending', stats.pending], ['btnNextFlagged', stats.flagged]]) {
    document.getElementById(buttonId).disabled = !list.some(id => id !== ids[idx]);
  }
  const dots = document.getElementById('runnerDots');
  const focused = dots.contains(document.activeElement);
  // Keep the buttons and scroll position between answers. Only current-round results color the dots.
  if (dots.children.length !== ids.length) {
    dots.innerHTML = ids.map((_, i) => `<button type="button" data-dot="${i}">${i + 1}</button>`).join('');
  }
  ids.forEach((id, i) => {
    const result = resultFor(session, questions[id]);
    const label = `第 ${i + 1} 题，${labels[result]}${session.flagged[id] ? '，已标记' : ''}`;
    const button = dots.children[i];
    button.className = `dot-btn ${result}${idx === i ? ' current' : ''}${session.flagged[id] ? ' flagged' : ''}`;
    button.title = label;
    button.setAttribute('aria-label', label);
    button.dataset.symbol = icons[result];
    button.setAttribute('aria-current', String(i === idx));
    button.tabIndex = i === idx ? 0 : -1;
  });
  const activeDot = dots.children[idx];
  if (focused) activeDot.focus({ preventScroll: true });
  if (dots.scrollWidth > dots.clientWidth) {
    dots.scrollLeft += activeDot.getBoundingClientRect().left - dots.getBoundingClientRect().left
      - (dots.clientWidth - activeDot.offsetWidth) / 2;
  }
}

export function renderSummary(panel, session, stats, actions) {
  const { correct, wrong, pending, objective, objectiveCorrect, viewed, answered, flagged } = stats;
  const retry = [
    ['btnRetrySessionWrong', '重练错题', wrong, '本轮错题复刷'],
    ['btnRetryPending', '补做未答', pending, '本轮未答补练'],
    ['btnRetryFlags', '重练标记', flagged, '本轮标记复练'],
  ].filter(([, , list]) => list.length);
  const percent = objective ? Math.round(100 * objectiveCorrect / objective) + '%' : '—';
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
    <p class="summary-note">${objective ? `客观题独立答对 ${objectiveCorrect} / ${objective} 题。` : '暂无独立作答的客观题。'}
      ${answered > objective ? `主观题按自评统计，答对 ${correct.length - objectiveCorrect} / ${answered - objective} 题。` : ''}
      ${viewed ? `先看答案的 ${viewed} 题计入未答。` : ''}历史标记不影响本轮统计。</p>
    <div class="summary-actions">
      ${retry.map(([id, label, list]) => `<button class="btn btn-crimson" id="${id}">${label} · ${list.length} 题</button>`).join('')}
      <button class="btn btn-outline-dark" id="btnBackToBuilder">返回自定义组卷</button>
      <button class="btn btn-outline-dark" id="btnGoWrongBook">前往错题库</button>
    </div>`;
  for (const [id, , list, title] of retry) {
    panel.querySelector('#' + id).addEventListener('click', () => actions.retry(list, title));
  }
  panel.querySelector('#btnBackToBuilder').addEventListener('click', actions.back);
  panel.querySelector('#btnGoWrongBook').addEventListener('click', actions.wrong);
  panel.focus({ preventScroll: true });
}
