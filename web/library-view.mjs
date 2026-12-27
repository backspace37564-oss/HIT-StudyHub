import { escHtml } from './chapter-view.mjs';

export function renderPapers(grid, questions, masteredIds, startPracticeSession) {
  const groups = Object.create(null);
  questions.forEach(q => {
    const key = q.paperGroup || q.source.split(' ')[0] || '其他真题';
    if (!groups[key]) groups[key] = [];
    groups[key].push(q);
  });
  grid.innerHTML = Object.entries(groups).map(([paperName, qs]) => {
    const types = {};
    qs.forEach(q => { types[q.type] = (types[q.type] || 0) + 1; });
    const typeSummary = Object.entries(types).map(([t, c]) => `${t} ${c}`).join(' · ');
    const mastered = qs.filter(q => masteredIds[q.id]).length;
    const aiCnt = qs.filter(q => q.answerSourceType === 'ai').length;
    const examSelection = qs.some(q => q.examRef);
    const originalPractice = qs.every(q => q.sourceCategory === '深圳卷型原创练习');
    const sourceLabel = originalPractice ? '深圳卷型 · 原创练习'
      : examSelection ? '回忆资料或公开预览 · 校勘解析'
      : aiCnt === qs.length ? '全套 AI 推导解析' : aiCnt === 0 ? '原题/学生配套答案' : `含 ${aiCnt} 题 AI 补解`;
    return `
      <div class="paper-card">
        <h3>${escHtml(paperName)}</h3>
        <div class="muted-text num">${examSelection ? '已收录' : '共'} <strong>${qs.length}</strong> 题 · 已掌握 ${mastered} 题 · ${sourceLabel}</div>
        <div style="font-family:var(--oe-font-sans);font-size:0.8rem;color:var(--oe-slate);">${escHtml(typeSummary)}</div>
        <div style="margin-top:auto;padding-top:8px;">
          <button class="btn btn-sm btn-primary btn-run-paper" data-paper="${escHtml(paperName)}">${examSelection ? '按收录顺序练习' : '整卷顺序刷题'}</button>
        </div>
      </div>
    `;
  }).join('');
  grid.querySelectorAll('.btn-run-paper').forEach(btn => {
    btn.addEventListener('click', () => {
      const qs = groups[btn.dataset.paper] || [];
      const mode = qs.every(q => q.sourceCategory === '深圳卷型原创练习') ? '原创练习'
      : qs.some(q => q.examRef) ? '试题选编' : '原卷模式';
      startPracticeSession(qs.map(q => q.id), `${mode} · ${btn.dataset.paper}`);
    });
  });
}

export function renderCourseLibrary(container, resources = [], isAndroid = false) {
  container.classList.toggle('hidden', resources.length === 0);
  const groups = new Map();
  for (const resource of resources) {
    if (!groups.has(resource.category)) groups.set(resource.category, []);
    groups.get(resource.category).push(resource);
  }
  const copyMiB = container.ownerDocument.documentElement.dataset.courseCopy;
  container.innerHTML = resources.length ? `<h2>课程资料</h2>
    ${copyMiB && isAndroid ? `<p><button class="btn btn-sm" type="button" data-retain-pdfs>切换核心版前保留资料（另占 ${escHtml(copyMiB)} MiB）</button><span role="status"></span></p>` : ''}
    ${resources.some(item => item.pages && !item.external)
      ? `<label class="pack-option"><input type="checkbox" data-course-online ${container.ownerDocument.documentElement.dataset.courseOnlineFirst === '1' ? 'checked' : ''}> 联网时优先在浏览器打开 PDF</label>` : ''}
    <div class="papers-grid">${Array.from(groups, ([category, items]) => `
      <div class="paper-card"><h3>${escHtml(category)}</h3><ul>
        ${items.map(({ title, path, pages, external, source, license }) => {
          const href = pages && isAndroid ? `${path}?title=${encodeURIComponent(title + '.pdf')}` : path;
          return `<li><a href="${escHtml(href)}">${escHtml(title)}</a>${pages ? ` · PDF ${pages} 页` : external ? ' · 原站' : ''}${source
            ? ` · <a href="${escHtml(source)}">来源</a> · <a href="assets/course-library/CC-BY-NC-SA-4.0.txt">${escHtml(license)}</a>` : ''}</li>`;
        }).join('')}
      </ul></div>`).join('')}</div>` : '';
}

export function renderWrongList(container, list, totalWrong, { buildBrowseCardHtml, bindBrowseCardEvents, renderMath }) {
  if (!list.length) {
    container.innerHTML = `<div class="empty-state">${totalWrong ? '当前筛选条件下无匹配错题。' : '错题库为空。在刷题或浏览题库时点击「加入错题库 / 标为错题」即可自动收录。'}</div>`;
    return;
  }
  container.innerHTML = list.map((q, i) => buildBrowseCardHtml(q, i + 1, true)).join('');
  bindBrowseCardEvents(container);
  renderMath(container);
}

