// Run against the generated bundle, with an isolated, in-memory DOM and localStorage.
// Install the test-only dependency with npm install --no-save --no-package-lock jsdom@26.1.0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { STORAGE_KEY } from '../web/state.mjs';
import { answerKey } from '../web/practice.mjs';

const { JSDOM, VirtualConsole } = createRequire(import.meta.url)('jsdom');
const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
const html = read('index.html');
const sources = [...html.matchAll(/<script[^>]+src="([^"?]+)/g)].map(([, path]) => [path, read(path)]);

async function app(t, { saved, math = false, narrow = false, refuseWrite = false, hosted = false } = {}) {
  const errors = [];
  const events = new VirtualConsole();
  for (const name of ['error', 'jsdomError']) events.on(name, e => errors.push(e.message || String(e)));
  const dom = new JSDOM(html, {
    runScripts: 'outside-only', url: hosted ? 'https://example.org/HIT-StudyHub/' : 'http://127.0.0.1:18651/index.html',
    pretendToBeVisual: true, virtualConsole: events,
  });
  const w = dom.window, d = w.document;
  t.after(() => {
    w.close();
    assert.deepEqual(errors, [], 'unhandled DOM or console errors');
  });
  w.matchMedia = query => ({ matches: narrow && query.includes('960px'), addEventListener() {} });
  w.CSS = { escape: id => id.replace(/[^a-zA-Z0-9_-]/g, ch => '\\' + ch) };
  w.scrollTo = () => {};
  w.HTMLElement.prototype.scrollIntoView = () => {};
  w.fetch = async path => ({
    ok: true, json: async () => hosted ? JSON.parse(read('data/web-release.json'))
      : path === '/api/info' ? { mode: 'desktop' }
      : { currentVersion: w.APP_CONFIG.version, latestVersion: w.APP_CONFIG.version },
  });
  if (saved != null) w.localStorage.setItem(STORAGE_KEY, typeof saved === 'string' ? saved : JSON.stringify(saved));
  if (refuseWrite) w.Storage.prototype.setItem = () => { throw new Error('QuotaExceededError'); };
  if (d.readyState === 'loading') await new Promise(resolve => d.addEventListener('DOMContentLoaded', resolve, { once: true }));
  for (const [file, source] of sources) {
    if (!math && file.startsWith('vendor/')) continue;
    w.eval(source + '\n//# sourceURL=' + file);
  }
  await new Promise(resolve => setImmediate(resolve));
  const $ = selector => {
    const item = d.querySelector(selector);
    assert.ok(item, 'Missing ' + selector);
    return item;
  };
  const all = selector => [...d.querySelectorAll(selector)];
  const click = selector => {
    const item = $(selector);
    assert.ok(!item.disabled, 'Disabled ' + selector);
    item.focus();
    item.click();
  };
  const input = (selector, value, type = 'input') => {
    const item = $(selector);
    item.value = value;
    item.dispatchEvent(new w.Event(type, { bubbles: true }));
  };
  const key = (key, options = {}, target = d.body) =>
    target.dispatchEvent(new w.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options }));
  const stored = () => JSON.parse(w.localStorage.getItem(STORAGE_KEY));
  const current = () => {
    const root = stored();
    return root.bySubject[root.activeSubjectId];
  };
  const question = () => {
    const p = current().practice;
    return w.SUBJECT_BANKS[stored().activeSubjectId].questions.find(q => q.id === p.ids[p.idx]);
  };
  const switchTo = id => {
    click('#btnSubjectModal');
    click(`.btn-pick-subj[data-sid="${id}"]`);
  };
  const view = name => click(`.nav-tab[data-view="${name}"]`);
  const visible = selector => !$(selector).closest('[hidden], .hidden');
  return { w, d, $, all, click, input, key, stored, current, question, switchTo, view, visible };
}

test('boot, lazy answers, subject switches and actual math rendering', async t => {
  const { $, all, view, switchTo, click, w } = await app(t, { math: true });
  assert.ok(all('.katex').length > 0);
  assert.equal(all('#chapterQuestionList .scoring-review').length, 0);
  click('#chapterQuestionList .btn-toggle-ans');
  assert.ok($('#chapterQuestionList .scoring-review'));
  for (const id of ['electric_machines', 'power_system_analysis', 'auto_control']) {
    switchTo(id);
    assert.equal($('#totalQCount').textContent, w.SUBJECT_BANKS[id].questions.length + ' 题');
    assert.ok(all('#chapterQuestionList .q-card').length);
    view('papers');
    assert.ok(all('.btn-run-paper').length);
    view('wrong');
    assert.equal($('#wrongMatchCount').textContent, '匹配 0 / 0 题');
    view('builder');
    assert.ok(all('[data-qinp]').length);
    view('chapters');
  }
});

test('quiz resumes after switching, saving and reloading without double-counting or bleeding across subjects', async t => {
  const { w, d, $, click, view, key, switchTo, current, question, stored, visible } = await app(t);
  let now = 0;
  Object.defineProperty(w.performance, 'now', { value: () => now });
  view('builder');
  click('#btnInstantMock106');
  const q = question();
  const answer = answerKey(q);
  assert.ok(answer);
  now += 2500;
  click('#btnRunFlag');
  click(`[data-opt="${answer}"]`);
  assert.equal($('#runnerTally').textContent, '已答 1 · 未答 15 · 标记 1');
  assert.ok(current().attempted[q.id]);
  assert.equal(Object.keys(current().mastered).length, 0);
  key('ArrowRight');
  assert.equal(current().practice.idx, 1);
  click('#btnToggleTimer');
  assert.equal(current().practice.seconds, 2);
  now += 40000;
  click('#btnToggleTimer');
  now += 2600;
  click('#btnStatsModal');
  key('w');
  key('ArrowRight');
  assert.equal(current().practice.idx, 1);
  assert.equal(Object.keys(current().wrong).length, 0);
  now += 10000;
  key('Escape');
  key('w', { ctrlKey: true });
  assert.equal(Object.keys(current().wrong).length, 0);
  click('#btnExitRunner');
  assert.equal(current().practice.seconds, 5);
  assert.ok(visible('#btnResumePractice'));
  click('#btnInstantMock106');
  assert.ok(visible('#confirmModal'));
  key('Escape');
  assert.equal(current().practice.idx, 1);
  click('#btnResumePractice');
  click('#btnNextFlagged');
  assert.equal(current().practice.idx, 0);
  assert.equal($('#runnerCard [data-opt]').disabled, true);
  click('#btnNextPending');
  assert.equal(current().practice.idx, 1);
  switchTo('electric_machines');
  assert.equal(current().practice, undefined);
  assert.ok(!visible('#runnerPanel'));
  click('#btnInstantMock106');
  assert.equal(current().practice.paper.minutes, 120);
  assert.ok($('#runnerProgressText').textContent.includes('分'));
  switchTo('auto_control');
  assert.equal(current().practice.idx, 1);
  const data = stored();
  const reopened = await app(t, { saved: data });
  reopened.click('#btnResumePractice');
  assert.deepEqual(reopened.current().practice, data.bySubject.auto_control.practice);
  assert.equal(reopened.$('#runnerTimer').textContent, '00:05');
  reopened.click('[data-dot="0"]');
  assert.equal(reopened.d.activeElement.dataset.dot, '0');
  assert.ok(reopened.visible('#runAnsPanel'));
  assert.equal(reopened.current().practice.selectedOpt[q.id], answer);
  assert.equal(reopened.$('#btnRunFlag').getAttribute('aria-pressed'), 'true');
  assert.ok(d.getElementById('builderPanel'));
});

test('independent objective grading, reveal exclusion, flags, pending prompt and focused retries', async t => {
  const { $, all, click, key, current, question, view, visible, input } = await app(t);
  view('builder');
  click('#btnInstantMock106');
  const first = question();
  const wrongLetter = answerKey(first) === 'A' ? 'B' : 'A';
  key(String(wrongLetter.charCodeAt(0) - 64));
  assert.ok(current().wrong[first.id]);
  assert.equal($('#runnerCard'), $('#runnerCard').ownerDocument.activeElement);
  assert.equal($('#toast').textContent, '回答错误，已收入错题库');
  input('#runnerWrongNote', '复盘前先看图');
  click('#btnRunNext');
  const second = question();
  click('#btnRunWrong'); // An intentional bookmark is not a failed answer.
  click(`[data-opt="${answerKey(second)}"]`);
  assert.ok(current().wrong[second.id].dueAt > Date.now());
  click('#btnRunNext');
  key('f');
  click('#btnRunReveal');
  click('#btnRunReveal');
  assert.ok($('#runnerCard [data-opt]').disabled);
  assert.match($('.answer-outcome').textContent, /不计|未答/);
  click('#btnEndSession');
  key('Escape');
  assert.ok(current().practice);
  click('#btnEndSession');
  click('#confirmAction');
  assert.ok(visible('#summaryPanel'));
  assert.equal(current().practice, undefined);
  assert.deepEqual(all('#summaryPanel .stat-val').map(x => x.textContent), ['1', '1', '14', '50%']);
  assert.match($('#btnRetryPending').textContent, /14/);
  assert.match($('#btnRetryFlags').textContent, /1/);
  key('w');
  assert.equal(current().wrong[first.id].note, '复盘前先看图');
  click('#btnRetrySessionWrong');
  assert.deepEqual(current().practice.ids, [first.id]);
  click(`[data-opt="${answerKey(first)}"]`);
  click('#btnRunFinish');
  assert.equal(all('#btnRetrySessionWrong').length, 0);
  assert.equal(current().wrong[first.id].note, '复盘前先看图');
  assert.deepEqual(all('#summaryPanel .stat-val').map(x => x.textContent), ['1', '0', '0', '100%']);
});

test('draft input is saved even on pagehide, manual checks and rubric evaluation update the answer card', async t => {
  const { $, w, click, input, current, question, key, view, visible } = await app(t);
  const chapter = w.SUBJECT_BANKS.auto_control.questions.find(q => q.type === '计算分析题').chapterId;
  click('[data-chid="' + chapter + '"]');
  click('[data-chtype="计算分析题"]');
  click('#btnStartFilteredPractice');
  const q = question();
  input('#runnerScratch', 'K = 3，先代入');
  key('w', {}, $('#runnerScratch'));
  w.dispatchEvent(new w.Event('pagehide'));
  assert.equal(current().drafts[q.id], 'K = 3，先代入');
  assert.equal(current().wrong[q.id], undefined);
  w.dispatchEvent(new w.Event('pageshow'));
  click('#btnRunReveal');
  click('[data-self="correct"]');
  assert.match($('#runnerTally').textContent, /已答 1/);
  click('#runnerCard .scoring-review button');
  assert.ok(current().wrong[q.id]);
  assert.equal(current().practice.selfCheck[q.id], 'wrong');
  assert.ok($('.dot-btn.current').classList.contains('wrong'));
  assert.ok(visible('#runnerWrongNote'));
  view('chapters');
  assert.ok(visible('#btnResumePractice'));
  click('#btnResumePractice');
  assert.equal($('#runnerScratch').value, 'K = 3，先代入');
  click('#btnExitRunner');
  click('#btnDiscardPractice');
  click('#confirmAction');
  assert.equal(current().practice, undefined);
  assert.ok(current().wrong[q.id]);
  assert.equal(current().drafts[q.id], 'K = 3，先代入');
});

test('chapter and builder filters refresh on input, support multi-source and surface real difficulty levels', async t => {
  const { $, all, click, view, current, switchTo, input, w } = await app(t, { narrow: true });
  const sources = all('#chSourceCatFilter [data-srccat]').slice(1, 3).map(x => x.dataset.srccat);
  for (const source of sources) click(`#chSourceCatFilter [data-srccat="${source}"]`);
  assert.equal(all('#chSourceCatFilter [aria-pressed="true"]').length, 2);
  const expected = w.SUBJECT_BANKS.auto_control.questions.filter(q => q.chapterId === 'ch1' && sources.includes(q.sourceCategory));
  assert.equal(all('#chapterQuestionList .q-card').length, expected.length);
  input('#chSearchInput', '不存在的测试检索');
  assert.ok($('#btnStartFilteredPractice').disabled);
  click('#btnClearEmptyFilters');
  assert.ok(!$('#btnStartFilteredPractice').disabled);
  assert.equal($('#chSourceCatFilter [aria-pressed="true"]').dataset.srccat, 'all');
  view('builder');
  click('#btnZeroAllCounts');
  assert.ok($('#btnGenerateQuiz').disabled);
  const sel = '[data-qinp="选择题"]';
  $(sel).focus();
  input(sel, '9');
  assert.equal($('#builderPlannedCount').textContent, '9');
  input(sel, '999');
  assert.match($('#builderPlanSummary').textContent, /比计划少/);
  for (const name of sources) click(`#builderSrcCatChips [data-srccat="${name}"]`);
  assert.deepEqual(current().builderPrefs.srcCat, sources);
  switchTo('electric_machines');
  assert.equal($('#builderDiffChips [data-diff="5"]').hidden, false);
  assert.ok($('#builderSrcCatChips [data-srccat="深圳卷型原创练习"]'));
  click('[data-diff="5"]');
  assert.equal(current().builderPrefs.diff, '5');
  switchTo('auto_control');
  assert.equal($('#builderDiffChips [data-diff="5"]').hidden, true);
  assert.deepEqual(current().builderPrefs.srcCat, sources);
  assert.equal($(sel).value, '999');
});

test('wrong filters drive practice, notes persist, switching clears stale fields, and clear requires confirmation', async t => {
  const saved = { activeSubjectId: 'auto_control', bySubject: { auto_control: { wrong: {
    Q001: { note: '反馈', addedAt: 2 }, Q002: { tag: '计算粗心', addedAt: 3, dueAt: Date.now() + 86400000 },
  } } } };
  const { $, all, input, view, current, click, key, switchTo, visible } = await app(t, { saved });
  assert.ok(visible('#btnShelfReview'));
  view('wrong');
  assert.match($('#btnPracticeDue').textContent, /1/);
  assert.equal(all('#wrongListContainer .q-card').length, 2);
  input('#wrongSearchInput', '反馈');
  click('#wrongDueOnly');
  input('#wrongTagFilter', 'untagged', 'change');
  assert.equal($('#wrongMatchCount').textContent, '匹配 1 / 2 题');
  input('#wrongListContainer [data-review-note]', '复习闭环特性');
  click('#btnPracticeFilteredWrong');
  assert.deepEqual(current().practice.ids, ['Q001']);
  assert.equal(current().wrong.Q001.strengthening, '复习闭环特性');
  view('wrong');
  click('#btnClearWrongConfirm');
  key('Escape');
  assert.equal(Object.keys(current().wrong).length, 2);
  switchTo('electric_machines');
  assert.equal($('#wrongTagFilter').value, 'all');
  assert.equal($('#wrongSearchInput').value, '');
  assert.ok(!$('#wrongDueOnly').checked);
  switchTo('auto_control');
  click('#btnResetWrong');
  assert.equal($('#wrongMatchCount').textContent, '匹配 2 / 2 题');
  click('#btnClearWrongConfirm');
  click('#confirmAction');
  assert.deepEqual(current().wrong, {});
  assert.ok($('#btnPracticeFilteredWrong').disabled);
});

async function chooseBackup(ui, data) {
  const el = ui.$('#inputImportData');
  Object.defineProperty(el, 'files', { configurable: true, value: [{ text: async () => data }] });
  el.dispatchEvent(new ui.w.Event('change'));
  await new Promise(resolve => setImmediate(resolve));
}

test('import preview, cancel, invalid file and late file reads leave current progress untouched', async t => {
  const ui = await app(t);
  const { click, current, $, visible, view, stored, key, w } = ui;
  view('builder');
  click('#btnInstantMock106');
  click('#btnRunWrong');
  click('#btnBackupModal');
  const before = stored();
  for (const sample of ['{}', '{"wrong":{"Q001":true}}', '{"bySubject":{"invalid":{"drafts":{}}}}']) {
    await chooseBackup(ui, sample);
    assert.match($('#backupMsg').textContent, /无效/);
    assert.deepEqual(stored(), before);
    assert.ok(!visible('#backupPreview'));
  }
  const incoming = '{"bySubject":{"auto_control":{"drafts":{"Q001":"新草稿"}}}}';
  await chooseBackup(ui, incoming);
  assert.match($('#backupDetail').textContent, /自动控制原理.*草稿 1/);
  assert.deepEqual(stored(), before);
  click('#btnCancelImport');
  assert.deepEqual(stored(), before);
  const el = $('#inputImportData');
  let resolve;
  Object.defineProperty(el, 'files', { configurable: true, value: [{ text: () => new Promise(done => { resolve = done; }) }] });
  el.dispatchEvent(new w.Event('change'));
  key('Escape');
  click('#btnBackupModal');
  resolve(incoming);
  await new Promise(done => setImmediate(done));
  assert.ok(!visible('#backupPreview'));
  await chooseBackup(ui, incoming);
  click('#btnConfirmImport');
  assert.match($('#backupMsg').textContent, /导入成功/);
  assert.equal(current().drafts.Q001, '新草稿');
  assert.equal(current().practice, undefined);
  assert.equal($('#navWrongCount').textContent, '0');
  assert.ok(!visible('#runnerPanel'));
  key('Escape');
  assert.ok(visible('#builderPanel'));
});

test('storage failure is visible, no false success on exit or import, corrupt originals stay available', async t => {
  const ui = await app(t, { saved: '{', refuseWrite: true });
  const { click, visible, w, $, view } = ui;
  assert.ok(visible('#storageWarning'));
  view('builder');
  click('#btnInstantMock106');
  click('#btnExitRunner');
  assert.doesNotMatch($('#toast').textContent, /已保存/);
  assert.equal(w.localStorage.getItem(STORAGE_KEY), '{');
  click('#btnBackupWarning');
  assert.ok(visible('#btnExportRecovery'));
  await chooseBackup(ui, '{"wrong":{"Q001":{"note":"合法备份"}}}');
  click('#btnConfirmImport');
  assert.match($('#backupMsg').textContent, /未能写入/);
  assert.equal(w.localStorage.getItem(STORAGE_KEY), '{');
  assert.ok(visible('#btnExportRecovery'));
});

test('modal close and toast clear correctly on fast switches without cancelling the new notification', async t => {
  const { $, click, visible, switchTo, key, w } = await app(t);
  const callbacks = [];
  const original = w.setTimeout;
  w.setTimeout = (fn, delay, ...params) => {
    if (![180, 220, 2300].includes(delay)) return original(fn, delay, ...params);
    callbacks.push([fn, delay]);
    return 15000 + callbacks.length;
  };
  switchTo('electric_machines');
  callbacks.find(([, delay]) => delay === 2300)[0]();
  assert.ok($('#toast').classList.contains('toast-leaving'));
  switchTo('power_system_analysis');
  callbacks.find(([, delay]) => delay === 220)[0]();
  assert.ok(visible('#toast'));
  assert.match($('#toast').textContent, /电力系统/);
  callbacks.filter(([, delay]) => delay === 2300).at(-1)[0]();
  callbacks.filter(([, delay]) => delay === 220).at(-1)[0]();
  assert.ok(!visible('#toast'));
  w.setTimeout = original;
  click('#btnStatsModal');
  key('Escape');
  click('#btnStatsModal');
  await new Promise(done => original(done, 230));
  assert.ok(visible('#statsModal'));
  assert.ok(!$('#statsModal').inert);
  assert.ok($('.main-container').inert);
  key('Escape');
  assert.ok(!$('.main-container').inert);
});

test('a different-subject import preserves the live timer, selected answers, and later edits across restart', async t => {
  const ui = await app(t);
  const { w, click, view, current, question, stored, key, $ } = ui;
  let now = 150;
  Object.defineProperty(w.performance, 'now', { value: () => now });
  view('builder');
  click('#btnInstantMock106');
  const id = question().id;
  key('1');
  now += 4500;
  click('#btnBackupModal');
  await chooseBackup(ui, '{"bySubject":{"electric_machines":{"drafts":{"EM001":"Imported"}}}}');
  now += 100000;
  click('#btnConfirmImport');
  key('Escape');
  assert.equal($('#runnerTimer').textContent, '00:04');
  now += 5000;
  key('ArrowRight');
  click('#btnRunFlag');
  click('#btnExitRunner');
  assert.equal(current().practice.seconds, 9);
  const reopened = await app(t, { saved: stored() });
  reopened.click('#btnResumePractice');
  assert.equal(reopened.current().practice.idx, 1);
  assert.equal(reopened.current().practice.selectedOpt[id], 'A');
  assert.equal(reopened.$('#btnRunFlag').getAttribute('aria-pressed'), 'true');
  assert.equal(reopened.stored().bySubject.electric_machines.drafts.EM001, 'Imported');
});

test('replacing a damaged save archives its exact contents before restoring study state', async t => {
  const ui = await app(t, { saved: '{broken' });
  const { click, w, $, visible, current } = ui;
  click('#btnBackupWarning');
  await chooseBackup(ui, '{"wrong":{"Q001":{"note":"恢复测试"}}}');
  assert.match($('#backupMsg').textContent, /另存/);
  click('#btnConfirmImport');
  assert.equal(current().wrong.Q001.note, '恢复测试');
  assert.equal(w.localStorage.getItem(STORAGE_KEY + '_recovery'), '{broken');
  assert.ok(visible('#btnExportRecovery'));
  assert.ok(!visible('#storageWarning'));
});

test('about view reports initial, failed and retried checks without a stale release action', async t => {
  const { $, click, visible, w } = await app(t);
  const next = () => new Promise(resolve => setImmediate(resolve));
  click('#btnAboutModal');
  assert.match($('#updateStatusMsg').textContent, /最新版本/);
  w.fetch = async () => ({ ok: true, json: async () => ({ latestVersion: '2.0.0' }) });
  click('#btnCheckUpdate');
  await next();
  assert.ok(visible('#btnDoUpdate'));
  w.fetch = async () => ({ ok: false, status: 502 });
  click('#btnCheckUpdate');
  await next();
  assert.ok(!visible('#btnDoUpdate'));
  assert.match($('#updateStatusMsg').textContent, /502/);
  w.fetch = async () => ({ ok: true, json: async () => ({ latestVersion: w.APP_CONFIG.version }) });
  click('#btnCheckUpdate');
  await next();
  assert.match($('#updateStatusMsg').textContent, /最新版本/);
});

test('open explanations and unsaved rubric selections survive marking and unmarking a card', async t => {
  const { $, click, visible, view } = await app(t);
  const id = $('#chapterQuestionList .q-card').dataset.qid;
  const card = '#chapterQuestionList [data-qid="' + id + '"].q-card';
  click(card + ' .btn-toggle-ans');
  click(card + ' [name="passed"]');
  click(card + ' .btn-mark-master');
  assert.ok(visible(card + ' .q-answer-panel'));
  assert.equal($(card + ' [name="passed"]').checked, true);
  assert.equal($(card + ' .btn-mark-master').getAttribute('aria-pressed'), 'true');
  click(card + ' .btn-mark-wrong');
  assert.equal($(card + ' [name="passed"]').checked, true);
  assert.equal($('#navWrongCount').textContent, '1');
  view('wrong');
  click('#wrongListContainer .btn-toggle-ans');
  click('#wrongListContainer .btn-set-wtag');
  assert.ok(visible('#wrongListContainer .q-answer-panel'));
  assert.equal($('#wrongListContainer .btn-set-wtag').getAttribute('aria-pressed'), 'true');
});

test('removing a wrong item with a written note can be cancelled from the card and from a quiz', async t => {
  const saved = { activeSubjectId: 'auto_control', bySubject: { auto_control: {
    wrong: { Q001: { note: '请保留笔记', addedAt: 1 } },
  } } };
  const { view, click, visible, current, key } = await app(t, { saved });
  view('wrong');
  click('#wrongListContainer .btn-mark-wrong');
  assert.ok(visible('#confirmModal'));
  key('Escape');
  assert.equal(current().wrong.Q001.note, '请保留笔记');
  click('#btnPracticeFilteredWrong');
  key('w');
  assert.ok(visible('#confirmModal'));
  assert.ok(current().wrong.Q001);
  click('#confirmAction');
  assert.equal(current().wrong.Q001, undefined);
});

test('keyboard shortcuts from filtered wrong practice respect typing, focused buttons and WebView key-only spaces', async t => {
  const saved = { activeSubjectId: 'auto_control', bySubject: { auto_control: { wrong: { Q001: {} } } } };
  const { view, click, visible, $, d, key } = await app(t, { saved });
  view('wrong');
  click('#btnPracticeFilteredWrong');
  assert.equal(d.activeElement, $('#runnerCard'));
  key(' ', {}, d.activeElement);
  assert.ok(visible('#runAnsPanel'));
  key(' ', { code: 'Space' }, $('#runnerWrongNote'));
  key(' ', { code: 'Space' }, $('#btnToggleTimer'));
  key(' ', { code: 'Space', repeat: true });
  assert.ok(visible('#runAnsPanel'));
  key(' ', { code: 'Space' });
  assert.ok(!visible('#runAnsPanel'));
});

test('progress shortcuts honor unseen, subject isolation and the current due list without changing the builder', async t => {
  const saved = { activeSubjectId: 'auto_control', bySubject: {
    auto_control: { mastered: { Q001: true }, attempted: { Q002: 1 }, wrong: { Q003: { note: '复盘' } } },
  } };
  const { current, click, $, switchTo, visible, key } = await app(t, { saved });
  click('#btnStatsModal');
  assert.match($('.stats-practice').textContent, /369.*1/);
  click('#btnStatsNew');
  const ids = current().practice.ids;
  assert.equal(new Set(ids).size, 10);
  assert.ok(ids.every(id => !['Q001', 'Q002', 'Q003'].includes(id)));
  const prefs = current().builderPrefs;
  click('#btnStatsModal');
  click('#btnStatsDue');
  assert.ok(visible('#confirmModal'));
  key('Escape');
  assert.deepEqual(current().practice.ids, ids);
  click('#btnStatsModal');
  click('#btnStatsDue');
  click('#confirmAction');
  assert.deepEqual(current().practice.ids, ['Q003']);
  assert.deepEqual(current().builderPrefs, prefs);
  switchTo('power_system_analysis');
  click('#btnStatsModal');
  assert.match($('.stats-practice').textContent, /133.*0/);
  click('#btnStatsNew');
  assert.ok(current().practice.ids.every(id => id.startsWith('PS')));
});

test('unsubmitted rubric draft survives navigation and reload, and is never silently graded or discarded', async t => {
  const ui = await app(t);
  const q = ui.w.SUBJECT_BANKS.auto_control.questions.find(q => !q.options?.length);
  ui.click(`[data-chid="${q.chapterId}"]`);
  ui.click(`#chapterQuestionList .btn-single-practice[data-qid="${q.id}"]`);
  ui.click('#btnRunReveal');
  ui.click('#runnerCard [name="passed"]');
  ui.click('#btnRunMaster');
  assert.equal(ui.$('#runnerCard [name="passed"]').checked, true);
  ui.click('#btnExitRunner');
  const resumed = await app(t, { saved: ui.stored() });
  resumed.click('#btnResumePractice');
  assert.equal(resumed.$('#runnerCard [name="passed"]').checked, true);
  assert.deepEqual(resumed.current().scoringReviews, {});
  resumed.click('#btnEndSession');
  assert.match(resumed.$('#confirmTitle').textContent, /自评未保存/);
  resumed.key('Escape');
  resumed.click('#runnerCard .scoring-review button');
  assert.equal(resumed.current().practice.checklistDrafts[q.id], undefined);
  assert.equal(resumed.current().scoringReviews[q.id].passed.length, 1);
  resumed.click('#btnEndSession');
  assert.ok(resumed.visible('#summaryPanel'));
});

test('legacy backup picks its actual subject from question ids and rejects mixed or mislabeled subjects', async t => {
  const ui = await app(t);
  ui.switchTo('electric_machines');
  ui.view('builder');
  ui.click('#btnInstantMock2024');
  const before = ui.current().practice.ids;
  ui.click('#btnBackupModal');
  await chooseBackup(ui, '{"drafts":{"Q002":"自动控制原理草稿"}}');
  assert.match(ui.$('#backupDetail').textContent, /自动控制原理/);
  ui.click('#btnConfirmImport');
  assert.deepEqual(ui.current().practice.ids, before);
  assert.equal(ui.stored().bySubject.auto_control.drafts.Q002, '自动控制原理草稿');
  for (const text of ['{"drafts":{"Q002":"a","EM001":"b"}}',
    '{"bySubject":{"electric_machines":{"wrong":{"Q002":{}}}}}']) {
    await chooseBackup(ui, text);
    assert.ok(!ui.visible('#backupPreview'));
    assert.match(ui.$('#backupMsg').textContent, /无效/);
    assert.deepEqual(ui.current().practice.ids, before);
  }
});

test('wrong card all-passed evaluation schedules a review, due-only counts and visibility return are consistent', async t => {
  const ui = await app(t);
  const id = ui.w.SUBJECT_BANKS.auto_control.questions.find(q => answerKey(q)).id;
  const { click, view, all, $, w, d, current, visible } = await app(t, { saved: {
    activeSubjectId: 'auto_control', bySubject: { auto_control: { wrong: { [id]: { note: '先算再对照' } } } },
  } });
  view('wrong');
  click('#wrongListContainer .btn-toggle-ans');
  for (const check of all('#wrongListContainer [name="passed"]')) check.click();
  d.dispatchEvent(new w.Event('visibilitychange'));
  assert.ok(visible('#wrongListContainer .q-answer-panel'));
  assert.ok(all('#wrongListContainer [name="passed"]').every(x => x.checked));
  click('#wrongListContainer .scoring-review button');
  assert.ok(current().wrong[id].dueAt > Date.now());
  assert.match($('#wrongListContainer .review-time').textContent, /日复习/);
  assert.equal($('#btnPracticeDue').disabled, true);
  click('#wrongDueOnly');
  assert.equal($('#btnPracticeFilteredWrong').disabled, true);
  const realDate = w.Date;
  const tomorrow = current().wrong[id].dueAt + 5000;
  w.Date = class extends realDate {
    constructor(...args) { super(...(args.length ? args : [tomorrow])); }
    static now() { return tomorrow; }
  };
  d.dispatchEvent(new w.Event('visibilitychange'));
  assert.equal($('#btnPracticeDue').disabled, false);
  assert.equal($('#btnPracticeFilteredWrong').disabled, false);
  assert.equal($('#wrongMatchCount').textContent, '匹配 1 / 1 题');
});

test('chapter drawer, empty results, inactive quiz shortcuts and all six subject / mock entry combinations', async t => {
  const { click, visible, key, $, current, view, switchTo, all } = await app(t, { narrow: true });
  click('#btnToggleChapterSidebar');
  assert.equal($('#chapterSidebar').getAttribute('aria-hidden'), 'false');
  key('Escape');
  assert.equal($('#chapterSidebar').getAttribute('aria-hidden'), 'true');
  click('[data-chid="ch1"]');
  click('[data-chtype="计算分析题"]');
  if ($('#btnStartFilteredPractice').disabled) click('#btnClearEmptyFilters');
  view('builder');
  for (const sid of ['auto_control', 'electric_machines', 'power_system_analysis']) {
    if (sid !== 'auto_control') switchTo(sid);
    const entries = ['#btnInstantMock106', sid === 'auto_control' ? '#btnGenerateQuiz' : '#btnInstantMock2024'];
    for (const entry of entries) {
      click(entry);
      assert.ok(visible('#runnerPanel'));
      assert.equal(all('#runnerDots button').length, current().practice.ids.length);
      key('ArrowRight');
      assert.equal(current().practice.idx, 1);
      click('#btnExitRunner');
      key('ArrowRight');
      assert.equal(current().practice.idx, 1);
      click('#btnDiscardPractice');
      click('#confirmAction');
      assert.equal(current().practice, undefined);
    }
  }
});

test('PWA checks its own deployment, reports failures and clears stale availability after retry', async t => {
  const { $, w, click, visible } = await app(t, { hosted: true });
  const step = () => new Promise(resolve => setImmediate(resolve));
  click('#btnAboutModal');
  const status = () => $('#updateStatusMsg').textContent;
  assert.match(status(), /最新版本/);
  const inventory = JSON.parse(read('data/web-release.json'));
  const calls = [];
  w.fetch = async (path, options) => {
    calls.push([new URL(path, w.location.href).href, options.cache]);
    return { ok: true, json: async () => ({ ...inventory, version: '3.0.0' }) };
  };
  click('#btnCheckUpdate');
  await step();
  assert.deepEqual(calls, [['https://example.org/HIT-StudyHub/data/web-release.json', 'no-store']]);
  assert.ok(visible('#btnDoUpdate'));
  assert.match(status(), /3\.0\.0/);
  w.fetch = async () => { throw new w.TypeError('offline'); };
  click('#btnCheckUpdate');
  await step();
  assert.match(status(), /网络/);
  assert.ok(!visible('#btnDoUpdate'));
  assert.ok(!visible('#navUpdateDot'));
  w.fetch = async () => ({ ok: true, json: async () => ({ ...inventory, version: '1.0.0' }) });
  click('#btnCheckUpdate');
  await step();
  assert.match(status(), /同步/);
  assert.ok(!visible('#btnDoUpdate'));
  w.fetch = async () => ({ ok: true, json: async () => inventory });
  click('#btnCheckUpdate');
  await step();
  assert.match(status(), /最新版本/);
  assert.equal($('#btnCheckUpdate').disabled, false);
});

test('electric study links follow the selected chapter without affecting the question bank', async t => {
  const { $, d, all, click, view, switchTo, visible } = await app(t, { narrow: true, hosted: true });
  const host = 'https://example.org/HIT-StudyHub/';
  assert.ok(visible('#emOpen'));
  assert.equal($('#emOpen').href, host + 'assets/emstudy/index.html');
  assert.equal(d.querySelector('#emVideo'), null);
  switchTo('electric_machines');
  const jumps = [['T-1','t06'],['T-2','t10'],['D-1','d03'],['W-1','a01'],['I-1','i01'],['S-1','s05'],['K-1','x02']];
  for (const [i, [segment, exercise]] of jumps.entries()) {
    click('.chapter-nav-item[data-chid="ch' + (i + 1) + '"]');
    assert.ok(visible('#emVideo'));
    assert.equal($('#emVideo').hash, '#' + segment);
    assert.equal($('#emQuestion').hash, '#quiz-' + exercise);
    assert.equal($('#emExport').pathname, '/HIT-StudyHub/assets/course-library/em-161.pdf');
    assert.ok($('#emExport').download.endsWith('.pdf'));
    if (i <= 1) assert.match($('#emStudyEntry').textContent, /两章合计约 25%/);
    if (i === 6) assert.match($('#emStudyEntry').textContent, /暂不单列/);
    view('papers');
    view('chapters');
    assert.equal($('#emVideo').hash, '#' + segment);
  }
  const existing = $('#chapterQuestionList');
  click('#emQuestion');
  assert.equal($('.em-reader iframe').src, host + 'assets/emstudy/index.html#quiz-x02');
  assert.ok($('.main-container').hasAttribute('inert'));
  click('.em-reader .em-load button');
  assert.equal(all('.em-reader').length, 0);
  assert.equal($('#chapterQuestionList'), existing);
  assert.ok(!$('.main-container').hasAttribute('inert'));
  switchTo('power_system_analysis');
  assert.ok(visible('#emOpen'));
  assert.equal(d.querySelector('#emVideo'), null);
  assert.equal($('#emOpen').href, host + 'assets/psstudy/index.html');
  assert.equal(all('#emStudyEntry a[href*="tmstudy"], #emStudyEntry a[href*="phstudy"]').length, 0);
  assert.match($('#psVideo').href, /#v-[0-5]-0$/);
  click('#psQuestion');
  assert.match($('.em-reader iframe').src, /psstudy\/index.html#q-[0-5]-0$/);
  click('.em-reader .em-load button');
  switchTo('auto_control');
  assert.equal(d.querySelector('#emQuestion'), null);
});

test('finals entry keeps the bank, selected chapter and progress mounted on return', async t => {
  const { d, $, all, click, switchTo, stored } = await app(t, { narrow: true, hosted: true });
  for (const id of ['electric_machines', 'power_system_analysis', 'auto_control']) {
    switchTo(id);
    const before = stored();
    const questions = $('#chapterQuestionList');
    click('#finalsEntry');
    assert.equal($('.em-reader iframe').src, 'https://example.org/HIT-StudyHub/assets/finals2026/index.html');
    assert.equal($('.em-reader iframe').title, '期末双科冲刺舱');
    assert.ok($('.main-container').hasAttribute('inert'));
    click('.em-reader .em-load button');
    assert.equal(all('.em-reader').length, 0);
    assert.equal(d.activeElement, $('#finalsEntry'));
    assert.equal($('#chapterQuestionList'), questions);
    assert.deepEqual(stored(), before);
  }
});

test('each independent course is selectable from every bank without borrowing a bank id', async t => {
  const { w, d, $, all, click, switchTo, stored } = await app(t, { narrow: true, hosted: true });
  for (const bank of ['power_system_analysis', 'electric_machines', 'auto_control']) {
    switchTo(bank);
    assert.equal(all('#emStudyEntry a[href*="tmstudy"],#emStudyEntry a[href*="phstudy"]').length, 0);
    const keep = JSON.stringify(stored());
    click('#btnSubjectModal');
    assert.equal(all('#subjectModal .course-choice').length, 2);
    for (const course of ['tm','ph']) {
      const sel = '[data-course-choice="' + course + '"] ';
      const home = 'https://example.org/HIT-StudyHub/assets/' + course + 'study/index.html';
      assert.deepEqual(all(sel + 'a').map(a => a.href), ['', '#learn', '#plan', '#mock'].map(hash => home + hash));
      for (const a of all(sel + 'a')) {
        a.focus();a.click();
        assert.equal($('.em-reader iframe').src, a.href);
        assert.ok($('#subjectModal').hasAttribute('inert'));
        click('.em-reader .em-load button');
        assert.ok(!$('#subjectModal').hasAttribute('inert'));
        assert.equal(d.activeElement, a);
        assert.equal(JSON.stringify(stored()), keep);
      }
    }
    click('button[data-close-modal="subjectModal"]');
    assert.equal($('#subjectModal').getAttribute('aria-hidden'),'true');
  }
});

test('desktop reader lets the title bar work without activating the bank behind it', async t => {
  const { w, $, click, key, view, switchTo, stored } = await app(t);
  const actions = [];
  w.pywebview = { api: { window_action: async name => { actions.push(name); return true; } } };
  click('#btnSubjectModal');
  click('[data-course-choice="tm"] .enter-course');
  assert.ok($('.topbar').inert);
  w.dispatchEvent(new w.Event('pywebviewready'));
  assert.ok(!$('.topbar').inert);
  assert.ok($('#subjectModal').inert);
  assert.ok($('.main-container').inert);
  const reader = $('.em-reader iframe');
  const saved = stored();
  click('[data-window-action="maximize"]');
  assert.deepEqual(actions, ['maximize']);
  for (const name of ['About', 'Backup', 'Stats']) {
    click('#btn' + name + 'Modal');
    assert.ok($('.em-reader').inert);
    assert.ok(!$('#' + name.toLowerCase() + 'Modal').inert);
    key('Escape');
    assert.ok(!$('.em-reader').inert);
    assert.equal($('.em-reader iframe'), reader);
    assert.ok(!$('.topbar').inert);
    assert.ok($('#subjectModal').inert);
  }
  click('#btnSubjectModal');
  assert.ok(!$('#subjectModal').inert);
  click('[data-course-choice="ph"] .enter-course');
  view('wrong');
  assert.equal(w.document.querySelector('.em-reader'), null);
  assert.ok(!$('.main-container').inert);
  assert.equal($('#subjectModal').getAttribute('aria-hidden'), 'true');
  assert.ok($('#view-wrong').classList.contains('active'));
  assert.deepEqual(stored(), saved);
  view('chapters');
  switchTo('electric_machines');
  click('#emOpen');
  assert.ok(!$('.topbar').inert);
  assert.ok($('.main-container').inert);
  click('#btnAboutModal');
  click('button[data-close-modal="aboutModal"]');
  assert.ok(!$('.em-reader').inert);
  key('Escape');
  assert.ok(!$('.main-container').inert);
});
