import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createRequire } from 'node:module';
import { openSubject, validateBank } from '../web/subjects.mjs';
import { STORAGE_KEY, openProgress, loadAllState, ensureSubjectState, importBackup } from '../web/state.mjs';
import {
  getEligiblePoolForType, pickFromPool, matchesKnowledgePoint, filterChapterQuestions, hasPracticed, toggleSource,
} from '../web/quiz.mjs';
import {
  newPractice, restorePractice, answerKey, summarizePractice, resultFor,
  recordAttempt, dueForReview, dueQuestionIds, filterWrongQuestions,
} from '../web/practice.mjs';
import { assembleMock, mockProfile } from '../web/mock-exams.mjs';
import { checkUpdate, applyUpdate } from '../web/update-platform.mjs';

const read = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const browser = { window: {} };
const html = read('index.html');
for (const [, path] of html.matchAll(/src="(data\/[^"?]+)\?v=[^"]+"/g)) {
  runInNewContext(read(path), browser, { filename: path });
}
const { SUBJECT_REGISTRY: registry, SUBJECT_BANKS: banks } = browser.window;

test('each bundled subject has its original questions and valid chapter references', () => {
  assert.equal(registry.length, 3);
  for (const [id, count] of Object.entries({ auto_control: 372, electric_machines: 204, power_system_analysis: 133 })) {
    const { bank, questionMap } = openSubject(registry, banks, id);
    validateBank(bank);
    assert.equal(bank.questions.length, count);
    assert.equal(Object.keys(questionMap).length, count);
  }
});

test('bundled question sources never expose absolute local filesystem paths', () => {
  for (const bank of Object.values(banks)) {
    for (const question of bank.questions) {
      const source = question.sourceFile ?? '';
      assert.equal(/^(?:[a-z]:[\\/]|[\\/]|file:)/i.test(source.trim()), false,
        'Local filesystem path in question ' + question.id);
    }
  }
});

test('exam intake has traceable references, offline figures and valid objective keys', () => {
  const assetList = new Set(JSON.parse(read('data/web-release.json')).files);
  let imported = 0;
  for (const bank of Object.values(banks)) {
    for (const question of bank.questions.filter(q => q.examRef)) {
      imported++;
      const { page, question: originalId, url } = question.examRef;
      assert.equal(page, question.sourcePage);
      assert.ok(originalId && url.startsWith('https://'));
      assert.equal(question.hasOfficialAnswer, false);
      assert.ok(question.stem.trim() && question.answer.trim() && question.solution.trim(), question.id);
      assert.ok([1, 2, 3, 4, 5].includes(question.difficulty), question.id);
      if (question.needsFigure) assert.ok(assetList.has(question.figureImg), question.id);
      if (question.options.length) assert.ok(/^[A-D]$/.test(question.answer)
        && question.answer.charCodeAt(0) - 65 < question.options.length, question.id);
      if (question.type === '判断题') assert.deepEqual(Array.from(question.options), ['正确', '错误']);
    }
  }
  assert.equal(imported, 145);
});

test('each one-click mock fills its own blueprint without repeated questions or source groups', () => {
  for (const [id, expected] of Object.entries({ auto_control: 16, electric_machines: 31, power_system_analysis: 21 })) {
    const { subject, bank, questionMap } = openSubject(registry, banks, id);
    const chapterIds = Array.from(bank.chapters, chapter => chapter.id)
      .filter(chapter => !subject.defaultExcludedChapters.includes(chapter));
    const profile = mockProfile(id);
    for (let round = 0; round < 60; round++) {
      const paper = assembleMock(profile, bank.questions, chapterIds);
      assert.equal(paper.error, undefined);
      assert.equal(paper.ids.length, expected);
      assert.equal(new Set(paper.ids).size, expected);
      assert.equal(new Set(paper.ids.map(qid => questionMap[qid].mockGroup || qid)).size, expected);
      assert.ok(paper.ids.every(qid => chapterIds.includes(questionMap[qid].chapterId)));
      let cursor = 0;
      for (const section of profile.sections) {
        section.scores.forEach((points, i) => {
          const question = questionMap[paper.ids[cursor++]];
          assert.ok(section.types.includes(question.type));
          assert.equal(paper.points[question.id], points);
          if (section.chapters[i]) assert.ok(section.chapters[i].includes(question.chapterId));
        });
      }
      if (profile.minutes) {
        assert.equal(profile.minutes, 120);
        assert.equal(Object.values(paper.points).reduce((a, b) => a + b, 0), 100);
      }
    }
    assert.ok(assembleMock(profile, [], chapterIds).error);
  }
});
test('both Shenzhen years make complete papers with the right weights and new practice', () => {
  const years = {
    electric_machines: { 2024: [10, 20, 70], 2025: [15, 15, 70] },
    power_system_analysis: { 2024: [10, 10, 36, 44], 2025: [12, 14, 44, 30] },
  };
  for (const [id, expectedByYear] of Object.entries(years)) {
    const { subject, bank, questionMap } = openSubject(registry, banks, id);
    const chapterIds = Array.from(bank.chapters, chapter => chapter.id)
      .filter(chapter => !subject.defaultExcludedChapters.includes(chapter));
    const practice = bank.questions.filter(q => q.sourceCategory === '深圳卷型原创练习');
    assert.equal(practice.length, id === 'electric_machines' ? 44 : 51);
    for (const q of practice) {
      assert.ok(q.source && q.stem && q.solution && q.answer && q.knowledgePoints.length, q.id);
      assert.equal(q.hasOfficialAnswer, false, q.id);
      if (q.options.length) {
        assert.ok(/^[A-D]$/.test(q.answer) && q.answer.charCodeAt(0) - 65 < q.options.length, q.id);
      } else {
        assert.ok(q.scoringPoints.length && q.scoringPoints.every(point => point.trim()), q.id);
      }
    }
    for (const year of [2024, 2025]) {
      const profile = mockProfile(id, year);
      assert.deepEqual(profile.sections.map(part => part.scores.reduce((a, b) => a + b, 0)), expectedByYear[year]);
      assert.equal(profile.minutes, 120);
      const allNew = assembleMock(profile, practice, chapterIds);
      assert.equal(allNew.error, undefined);
      assert.equal(Object.values(allNew.points).reduce((a, b) => a + b, 0), 100);
      const signatures = new Set();
      for (let i = 0; i < 50; i++) {
        const paper = assembleMock(profile, bank.questions, chapterIds);
        assert.equal(paper.error, undefined);
        assert.equal(new Set(paper.ids).size, paper.ids.length);
        assert.equal(Object.values(paper.points).reduce((a, b) => a + b, 0), 100);
        let offset = 0;
        for (const part of profile.sections) {
          part.scores.forEach((score, index) => {
            const question = questionMap[paper.ids[offset++]];
            assert.ok(part.types.includes(question.type));
            assert.ok(!part.chapters[index] || part.chapters[index].includes(question.chapterId));
            assert.equal(paper.points[question.id], score);
          });
        }
        signatures.add([...paper.ids].sort().join());
      }
      assert.ok(signatures.size > 40);
    }
  }
});

test('legacy progress migrates and multi-subject backup round-trips without altering progress', () => {
  const { subject, bank } = openSubject(registry, banks, 'auto_control');
  const question = bank.questions[0];
  const legacy = { mastered: { [question.id]: true }, wrong: {}, drafts: { [question.id]: '演算' } };
  const state = loadAllState({ getItem: key => key === STORAGE_KEY ? null : JSON.stringify(legacy) });
  const progress = ensureSubjectState(state, subject.id, subject, bank);
  progress.scoringReviews[question.id] = { earned: 1 };
  progress.builderPrefs.pool = 'wrong_only';
  state.bySubject.electric_machines = { wrong: { sample: { note: '复盘' } } };
  const exported = JSON.stringify(state);
  assert.deepEqual(importBackup(exported, {}, subject, bank), JSON.parse(exported));
  assert.throws(() => importBackup('{"bySubject":[]}', state, subject, bank));
  for (const malformed of [
    '{"bySubject":{"auto_control":{"mastered":[]}}}',
    '{"bySubject":{"auto_control":{"builderPrefs":[]}}}',
  ]) {
    const previous = { activeSubjectId: 'auto_control', bySubject: { auto_control: { mastered: { Q001: true }, wrong: {} } } };
    const before = JSON.stringify(previous);
    assert.throws(() => importBackup(malformed, previous, subject, bank));
    assert.equal(JSON.stringify(previous), before);
  }
  assert.equal(progress.drafts[question.id], '演算');
});

test('quiz and chapter filters honor wrong-only and chapter selections', () => {
  const { subject, bank } = openSubject(registry, banks, 'auto_control');
  const q = bank.questions[0];
  const state = ensureSubjectState({ bySubject: {} }, subject.id, subject, bank);
  state.wrong[q.id] = { note: '复习' };
  const prefs = { ...state.builderPrefs, pool: 'wrong_only', selChapters: [q.chapterId] };
  const pool = getEligiblePoolForType(bank.questions, prefs, state, q.type);
  assert.deepEqual(Array.from(pickFromPool(pool, 2, prefs.pool, state), item => item.id), [q.id]);
  const ui = { activeChapterId: q.chapterId, chSearch: '', chType: 'all', chSourceCat: 'all',
    chAnsSrc: 'all', chCalcLoad: 'all', chDiff: 'all', chStatus: 'wrong' };
  assert.deepEqual(Array.from(filterChapterQuestions(bank.questions, ui, state), item => item.id), [q.id]);
});

test('builder source filters support multi-select, unrestricted empty selections and legacy strings', () => {
  const questions = [
    { id: 'a', chapterId: 'ch1', type: '选择题', sourceCategory: '课件例题' },
    { id: 'b', chapterId: 'ch1', type: '选择题', sourceCategory: '本科真题' },
    { id: 'c', chapterId: 'ch1', type: '选择题', sourceCategory: '教材经典习题' },
  ];
  const prefs = { selChapters: ['ch1'], srcCat: ['课件例题', '教材经典习题'],
    ansSrc: 'all', diff: 'all', pool: 'all', bigCalcLoad: 'all' };
  const state = { wrong: {}, mastered: {} };
  assert.deepEqual(Array.from(getEligiblePoolForType(questions, prefs, state, '选择题'), q => q.id), ['a', 'c']);
  for (const unrestricted of ['all', []]) {
    assert.equal(getEligiblePoolForType(questions, { ...prefs, srcCat: unrestricted }, state, '选择题').length, 3);
  }
  assert.deepEqual(Array.from(getEligiblePoolForType(questions, { ...prefs, srcCat: '本科真题' }, state, '选择题'), q => q.id), ['b']);

  const { subject, bank } = openSubject(registry, banks, 'auto_control');
  const valid = bank.questions[0].sourceCategory || '本科真题';
  const root = { bySubject: { auto_control: { builderPrefs: { srcCat: [valid, valid, '不存在的来源'] } } } };
  const normalized = ensureSubjectState(root, subject.id, subject, bank);
  assert.deepEqual(normalized.builderPrefs.srcCat, [valid]);
});

test('multi-source builder preferences survive backup import and normalization', () => {
  const { subject, bank } = openSubject(registry, banks, 'auto_control');
  const categories = [...new Set(bank.questions.map(q => q.sourceCategory || '本科真题'))].slice(0, 2);
  const root = { bySubject: { auto_control: { builderPrefs: {
    srcCat: categories, selChapters: bank.chapters.map(chapter => chapter.id),
  } } } };
  const restored = importBackup(JSON.stringify(root), {}, subject, bank);
  const normalized = ensureSubjectState(restored, subject.id, subject, bank);
  assert.deepEqual(normalized.builderPrefs.srcCat, categories);
  const pool = [...new Set(bank.questions.map(q => q.type))].flatMap(type =>
    getEligiblePoolForType(bank.questions, normalized.builderPrefs, normalized, type));
  assert.ok(pool.length);
  assert.ok(pool.every(q => categories.includes(q.sourceCategory || '本科真题')));
});

test('every question figure and course document belongs to the correct inventory', () => {
  const inventory = JSON.parse(read('data/web-release.json'));
  const packaged = new Set(inventory.files);
  const pack = JSON.parse(read('data/course-pack-manifest.json'));
  assert.equal(inventory.mode, pack.mode);
  assert.equal(pack.files.length, inventory.mode === 'slim' ? 24 : 23);
  const optional = new Map(pack.files.map(item => [item.path, item]));
  assert.equal(packaged.has('assets/course-library/em-161.pdf'), inventory.mode !== 'slim');
  let figureCount = 0;
  for (const bank of Object.values(banks)) {
    for (const question of bank.questions.filter(q => q.figureImg)) {
      assert.ok(packaged.has(question.figureImg), `${question.id}: ${question.figureImg}`);
      figureCount++;
    }
  }
  let documentCount = 0;
  for (const [subject, entries] of Object.entries(browser.window.COURSE_LIBRARY || {})) {
    for (const entry of entries.filter(item => !item.external)) {
      if (entry.path.endsWith('.pdf')) {
        assert.equal(optional.get(entry.path)?.subject, subject, entry.path);
        assert.equal(packaged.has(entry.path), inventory.mode === 'full', entry.path);
      } else assert.ok(packaged.has(entry.path), entry.path);
      documentCount++;
    }
  }
  assert.ok(figureCount > 0 && documentCount > 0);
});

test('all chapters show their questions by default and use the same counts as knowledge cards', () => {
  const state = { wrong: {}, mastered: {} };
  let count = 0;
  for (const [id, bank] of Object.entries(banks)) {
    const guides = id === 'auto_control'
      ? browser.window.CHAPTER_GUIDES : browser.window.SUBJECT_GUIDES[id];
    for (const chapter of bank.chapters) {
      const ui = {
        activeChapterId: chapter.id, chSearch: '', chType: 'all', chSourceCat: 'all',
        chAnsSrc: 'all', chCalcLoad: 'all', chDiff: 'all', chStatus: 'all',
      };
      const guide = guides[chapter.id];
      const expected = bank.questions.filter(question => question.chapterId === chapter.id);
      assert.ok(expected.length, `${id} ${chapter.id}`);
      assert.deepEqual(filterChapterQuestions(bank.questions, ui, state, guide), expected);
      count += expected.length;
      for (const point of chapter.points) {
        const cardMatches = expected.filter(question => matchesKnowledgePoint(question, point.name, guide));
        const filtered = filterChapterQuestions(bank.questions, { ...ui, activeKp: point.name }, state, guide);
        assert.deepEqual(filtered, cardMatches, point.name);
      }
    }
  }
  assert.equal(count, 709);
});

test('guide aliases can link a question without the literal point name', () => {
  const question = { stem: '计算梅森公式', knowledgePoints: [] };
  const guide = { points: { 信号流图: { aliases: ['梅逊公式'] } } };
  assert.equal(matchesKnowledgePoint(question, '信号流图', guide), true);
  assert.equal(matchesKnowledgePoint(question, '信号流图'), false);
});
test('PWA caches core resources without preloading the course PDFs', async () => {
  const inventory = JSON.parse(read('data/web-release.json'));
  const handlers = {};
  let requests;
  const location = 'https://example.org/HIT-StudyHub/';
  class TestRequest { constructor(path) { this.url = new URL(path, location).href; } }
  runInNewContext(read('sw.js'), {
    URL, Request: TestRequest,
    self: { registration: { scope: location }, addEventListener: (name, fn) => { handlers[name] = fn; } },
    caches: { open: async () => ({ addAll: async items => { requests = items; } }) },
  });
  let completion;
  handlers.install({ waitUntil: promise => { completion = promise; } });
  await completion;
  assert.deepEqual(Array.from(requests, item => item.url), inventory.files.filter(name => !name.startsWith("assets/course-library/") || !name.endsWith(".pdf")).map(name => location + name));
});

test('Android adapter routes updates to native installer and permits retry after failure', async () => {
  let snapshot;
  const platform = { isAndroid: true, isDesktop: false };
  globalThis.window = { BabylonUpdater: {
    checkUpdate() { snapshot = { status: 'available', latestVersion: '1.8.1' }; },
    applyUpdate() { snapshot = { status: 'error', message: '安装未完成，可重试。' }; },
    snapshot() { return JSON.stringify(snapshot); },
  } };
  try {
    assert.equal((await checkUpdate(platform)).latestVersion, '1.8.1');
    await assert.rejects(() => applyUpdate(platform, () => {}), /可重试/);
    window.BabylonUpdater.applyUpdate = () => { snapshot = { status: 'current', message: '安装完成。' }; };
    assert.equal(await applyUpdate(platform, () => {}), '安装完成。');
  } finally {
    delete globalThis.window;
  }
});

test('all bundled objective answers identify one available choice, including old annotated keys', () => {
  const questions = Object.values(banks).flatMap(b => [...b.questions]).filter(q => q.options?.length);
  assert.equal(questions.length, 167);
  for (const q of questions) {
    assert.ok(answerKey(q), q.id);
    assert.equal(answerKey(q), q.answer.trim()[0], q.id);
  }
  const options = ['1', '2'];
  assert.equal(answerKey({ options, answer: 'B. 错误。' }), 'B');
  for (const answer of ['AC', '选B', 'C', '正确', '']) assert.equal(answerKey({ options, answer }), null);
});

test('fresh rounds, early reveals and a second attempt are independent of long-term flags', () => {
  const map = { a: { id: 'a', answer: 'A', options: ['yes', 'no'] },
    b: { id: 'b', answer: 'B', options: ['yes', 'no'] }, c: { id: 'c' }, d: { id: 'd' } };
  const s = newPractice(Object.keys(map), 'test');
  s.selectedOpt.a = 'A';
  s.peeked.b = true;
  s.revealed.b = false;
  s.selfCheck.c = 'wrong';
  s.flagged.c = true;
  assert.deepEqual(summarizePractice(s, map), {
    correct: ['a'], wrong: ['c'], pending: ['b', 'd'], flagged: ['c'], viewed: 1,
    answered: 2, objective: 1, objectiveCorrect: 1,
  });
  assert.equal(resultFor(newPractice(['a'], '重做'), map.a), 'unanswered');
});

test('resume keeps original order, cursor, answer state and weighted paper across all subjects', () => {
  for (const subject of registry) {
    const bank = banks[subject.id];
    const ids = Array.from(bank.questions.slice(0, 6), q => q.id).reverse();
    const session = newPractice(ids, '续练', { minutes: 120, points: Object.fromEntries(ids.map(id => [id, 2])) });
    Object.assign(session, { idx: 2, paused: true, seconds: 4010 });
    session.flagged[ids[0]] = true;
    for (const id of ids) {
      const q = bank.questions.find(q => q.id === id);
      const key = answerKey(q);
      if (key) session.selectedOpt[id] = key;
      else session.selfCheck[id] = 'correct';
      session.revealed[id] = true;
    }
    const exported = JSON.stringify({ bySubject: { [subject.id]: { practice: session } } });
    const imported = importBackup(exported, {}, subject, bank);
    assert.deepEqual(imported.bySubject[subject.id].practice, session);
    const shorter = restorePractice(session, { questions: bank.questions.filter(q => q.id !== ids[2]) });
    assert.equal(shorter.ids[shorter.idx], ids[3]);
    assert.equal(shorter.paper, null);
    assert.ok(!Object.hasOwn(shorter.revealed, ids[2]));
    assert.equal(restorePractice(session, { questions: [] }), null);
  }
});

test('review calendar advances only when due, preserves notes, and resets after a miss', () => {
  const state = { attempted: {}, wrong: { q: { note: '先画图', tag: '计算粗心' } } };
  const entry = state.wrong.q;
  let now = new Date(2026, 11, 30, 23, 54).getTime();
  assert.equal(dueForReview(entry, now), true);
  for (const days of [1, 3, 7, 14, 14]) {
    recordAttempt(state, 'q', true, now);
    const expected = new Date(now);
    expected.setDate(expected.getDate() + days);
    expected.setHours(0, 0, 0, 0);
    assert.equal(entry.dueAt, expected.getTime());
    assert.equal(dueForReview(entry, entry.dueAt - 1), false);
    recordAttempt(state, 'q', true, now + 1000);
    assert.equal(entry.dueAt, expected.getTime());
    now = entry.dueAt;
    assert.equal(dueForReview(entry, now), true);
  }
  recordAttempt(state, 'q', false, now);
  assert.equal(entry.streak, 0);
  assert.equal(entry.note, '先画图');
  assert.equal(entry.tag, '计算粗心');
  assert.deepEqual(dueQuestionIds([{ id: 'q' }, { id: 'new' }], state.wrong, now), ['q']);
  recordAttempt(state, 'new', true, now);
  assert.ok(!state.wrong.new);
  assert.ok(hasPracticed(state, 'new'));
  assert.equal(pickFromPool([{ id: 'new' }, { id: 'fresh' }], 1, 'unseen_first',
    { ...state, mastered: {} })[0].id, 'fresh');
});

test('chapter and builder source unions support deselect, all, and old preferences', () => {
  for (const bank of Object.values(banks)) {
    const types = [...new Set(bank.questions.map(q => q.sourceCategory))];
    const source = toggleSource(types[0], types[1]);
    assert.deepEqual(source, types.slice(0, 2));
    assert.equal(toggleSource(source, 'all'), 'all');
    assert.equal(toggleSource(toggleSource(source, types[1]), types[0]), 'all');
    for (const chapter of bank.chapters) {
      const ui = { activeChapterId: chapter.id, chSearch: '', chType: 'all', chSourceCat: source,
        chAnsSrc: 'all', chCalcLoad: 'all', chDiff: 'all', chStatus: 'all' };
      const filtered = filterChapterQuestions(bank.questions, ui, { mastered: {}, wrong: {} });
      const expected = bank.questions.filter(q => q.chapterId === chapter.id && source.includes(q.sourceCategory));
      assert.deepEqual(filtered, expected);
    }
  }
});

test('wrong practice applies the entire filter, including notes, due time, tag and scoring category', () => {
  const bank = [{ id: 'a', chapterId: 'one', type: '题', stem: '' }, { id: 'b', chapterId: 'one', type: '题' }];
  const wrong = { a: { strengthening: 'ABC' }, b: { note: 'abc', dueAt: 200 } };
  const filters = { chapter: 'one', type: '题', tag: 'untagged', keyword: 'abc', category: '判据', dueOnly: true };
  const filter = (changes, now = 100) => filterWrongQuestions(bank, wrong, { ...filters, ...changes }, (q, c) => c === '判据', now);
  assert.deepEqual(filter({}), [bank[0]]);
  assert.equal(filter({ dueOnly: false }).length, 2);
  assert.equal(filter({}, 200).length, 2);
  for (const name of ['chapter', 'type', 'tag', 'keyword', 'category']) assert.deepEqual(filter({ [name]: 'other' }), []);
});

test('broken localStorage, stale tabs and rejected writes never overwrite earlier progress', () => {
  let raw = '{', rejected = false;
  const storage = { getItem: () => raw, setItem(key, value) {
    if (rejected) throw new Error('no space');
    raw = value;
  } };
  const progress = openProgress(() => storage);
  assert.equal(progress.error, 'invalid');
  assert.equal(progress.commit(progress.state), false);
  assert.equal(raw, '{');
  const good = { bySubject: { auto_control: { drafts: { Q001: 'draft' } } } };
  rejected = true;
  assert.equal(progress.commit(good, true), false);
  rejected = false;
  assert.equal(progress.commit(progress.state), false);
  assert.equal(raw, '{');
  assert.ok(progress.commit(good, true));
  const second = openProgress(() => storage);
  progress.commit({ bySubject: { auto_control: { wrong: {} } } });
  const latest = raw;
  assert.equal(second.commit(good), false);
  assert.equal(second.error, 'conflict');
  assert.equal(raw, latest);
  const inaccessible = openProgress(() => { throw new Error('blocked'); });
  assert.equal(inaccessible.error, 'read');
  assert.equal(inaccessible.commit(good), false);
});

test('partial backups keep other subjects; malformed records and lookalike JSON are rejected before replacement', () => {
  const subject = registry[0], bank = banks[subject.id];
  const old = { activeSubjectId: subject.id, bySubject: {
    auto_control: { wrong: { Q001: { note: '旧笔记' } } }, electric_machines: { mastered: { EM001: true } },
  } };
  const original = JSON.stringify(old);
  const result = importBackup('{"bySubject":{"auto_control":{"drafts":{"Q002":"new"}}}}', old, subject, bank);
  assert.deepEqual(result.bySubject.electric_machines, old.bySubject.electric_machines);
  assert.equal(result.bySubject.auto_control.drafts.Q002, 'new');
  for (const bad of [{}, { version: 2 }, { bySubject: {} }, { bySubject: { auto_control: {} } },
    { wrong: { a: 1 } }, { wrong: { a: { note: [] } } }, { wrong: { a: { streak: -1 } } },
    { drafts: { x: 42 } }, { mastered: { x: {} } }, { scoringReviews: { q: { passed: false } } },
    { bySubject: { electric_machines: { wrong: { a: null } } } }, { practice: { ids: [] } },
    { builderPrefs: { typeCounts: 'all' } }, { builderPrefs: { srcCat: [0] } }]) {
    assert.throws(() => importBackup(JSON.stringify(bad), old, subject, bank), JSON.stringify(bad));
  }
  const legacy = loadAllState({ getItem: key => key === STORAGE_KEY ? null : '{"drafts":{"Q002":"旧草稿"}}' });
  assert.equal(legacy.bySubject.auto_control.drafts.Q002, '旧草稿');
  assert.equal(JSON.stringify(old), original);
});

test('offline KaTeX parses the bank, answer explanations, scoring points and chapter formulas', () => {
  const katex = createRequire(import.meta.url)('../vendor/katex.min.js');
  let count = 0;
  function checkText(id, text) {
    if (Array.isArray(text)) return text.forEach(item => checkText(id, item));
    if (typeof text !== 'string') return;
    for (const match of text.matchAll(/\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$|\\\(([\s\S]+?)\\\)|\\\[([\s\S]+?)\\\]/g)) {
      const formula = match.slice(1).find(Boolean);
      assert.doesNotThrow(() => katex.renderToString(formula, { strict: false, throwOnError: true }), id);
      count++;
    }
  }
  for (const bank of Object.values(banks)) {
    for (const q of bank.questions) {
      checkText(q.id, [q.stem, q.answer, q.options, q.solution, browser.window.getQuestionScoringPoints(q)]);
    }
    for (const ch of bank.chapters) {
      for (const point of ch.points || []) {
        checkText(ch.id, [point.coreNotes, point.commonPitfalls, (point.keyFormulas || []).map(x => '$$' + x + '$$')]);
      }
    }
  }
  assert.ok(count >= 9900, 'unexpected drop in parsed formula count: ' + count);
});

test('web release checks reject missing tags, invalid JSON and transient failures, then accept a retry', async () => {
  const original = globalThis.fetch;
  const query = () => checkUpdate({ isAndroid: false, isDesktop: false, owner: 'test', repo: 'test' });
  try {
    globalThis.fetch = async () => ({ ok: true, json: async () => ({ tag_name: 'not-a-version' }) });
    await assert.rejects(query, /版本号/);
    globalThis.fetch = async () => ({ ok: true, json: async () => JSON.parse('{') });
    await assert.rejects(query, /解析/);
    for (const status of [403, 429, 502]) {
      globalThis.fetch = async () => ({ ok: false, status });
      await assert.rejects(query, status === 502 ? /502/ : /限制/);
    }
    globalThis.fetch = async () => { throw new TypeError('Failed to fetch'); };
    await assert.rejects(query, /网络/);
    globalThis.fetch = async (url, options) => {
      assert.equal(options.cache, 'no-store');
      assert.ok(url.endsWith('/test/test/releases/latest'));
      return { ok: true, json: async () => ({ tag_name: 'v1.9.0', body: '更新说明' }) };
    };
    const release = await query();
    assert.equal(release.latestVersion, '1.9.0');
    assert.equal(release.notes, '更新说明');
  } finally {
    globalThis.fetch = original;
  }
});

test('hosted PWA looks up the deployable site inventory even when the public GitHub API is rate-limited', async () => {
  const saved = globalThis.fetch;
  const query = () => checkUpdate({ protocol: 'https:', isDesktop: false, owner: 'test', repo: 'demo' });
  const inventory = JSON.parse(read('data/web-release.json'));
  try {
    let calls = [];
    globalThis.fetch = async (url, { cache }) => {
      calls.push(url);
      assert.equal(cache, 'no-store');
      if (url.includes('api.github.com')) return { ok: false, status: 403 };
      return { ok: true, json: async () => inventory };
    };
    assert.equal((await query()).latestVersion, inventory.version);
    assert.deepEqual(calls, ['./data/web-release.json']);
    for (const invalid of [null, { version: '1.0.0' }, { ...inventory, version: 'X' }, { ...inventory, files: [] }]) {
      globalThis.fetch = async () => ({ ok: true, json: async () => invalid });
      await assert.rejects(query(), /清单|版本号/);
    }
    globalThis.fetch = async () => ({ ok: false, status: 403 });
    await assert.rejects(query(), /网页版本清单.*403/);
  } finally { globalThis.fetch = saved; }
});

test('service worker bypasses the offline copy only for explicit online version lookups', async () => {
  const handlers = {};
  const scope = 'https://example.org/a/subpath/';
  const cacheKeys = [];
  runInNewContext(read('sw.js'), {
    URL,
    self: { registration: { scope }, addEventListener: (name, fn) => { handlers[name] = fn; } },
    caches: { open: async () => ({ match: async key => { cacheKeys.push(key); return 'cached'; } }) },
  });
  const get = async (path, cache) => {
    let response;
    handlers.fetch({ request: { url: scope + path, method: 'GET', cache }, respondWith: value => { response = value; } });
    return response;
  };
  assert.equal(await get('data/web-release.json', 'no-store'), undefined);
  assert.equal(await get('data/web-release.json?fresh=1', 'no-store'), undefined);
  assert.deepEqual(cacheKeys, []);
  assert.equal(await get('data/web-release.json', 'default'), 'cached');
  assert.equal(await get('app.js?v=123', 'no-store'), 'cached');
  assert.deepEqual(cacheKeys, [scope + 'data/web-release.json', scope + 'app.js']);
});

test('Windows classifies known manifest and network failures without displaying raw local exception text', async () => {
  const saved = globalThis.fetch;
  try {
    const query = () => checkUpdate({ isDesktop: true, protocol: 'http:' });
    for (const [error, expected] of [
      ['最新版本标签与发布清单不一致，请稍后重试', /同步/],
      ['<urlopen error timed out>', /超时/],
      ['HTTP Error 404: Not Found', /清单.*404/],
      ['HTTP Error 429: Too Many Requests', /限制/],
      ['<urlopen error unknown sensitive detail>', /Windows 发布清单.*502/],
    ]) {
      globalThis.fetch = async path => {
        assert.equal(path, '/api/check-update');
        return { ok: false, status: 502, json: async () => ({ error }) };
      };
      await assert.rejects(query, err => expected.test(err.message) && !err.message.includes('sensitive'));
    }
  } finally { globalThis.fetch = saved; }
});

test('offline study navigation, optional PDF, byte ranges and a failed first PDF fetch', async () => {
  const scope = 'https://example.org/HIT-StudyHub/';
  const inventory = JSON.parse(read('data/web-release.json'));
  const pdf = scope + 'assets/course-library/em-161.pdf';
  const responses = new Map();
  const requested = [];
  const handlers = {};
  const cache = {
    addAll: async requests => {
      for (const req of requests) responses.set(req.url, new Response('cached:' + req.url));
    },
    add: async req => {
      assert.equal(req.url, pdf);
      throw new Error('optional PDF temporarily unavailable');
    },
    put: async (key, response) => { responses.set(key, response); },
    match: async key => responses.get(key)?.clone()
  };
  const removed = [];
  const caches = {
    open: async key => {
      if (key === 'babylon-archive-v1.9.1') return {match:async()=>undefined};
      assert.equal(key, 'babylon-archive-v' + inventory.cacheKey);
      return cache;
    },
    keys: async () => ['babylon-archive-v1.9.1', 'babylon-archive-v' + inventory.cacheKey,
      'babylon-course-index-v1', 'babylon-course-pack-downloaded', 'other-app'],
    delete: async key => removed.push(key)
  };
  class OfflineRequest extends Request {
    constructor(input, init) { super(new URL(input, scope), init); }
  }
  runInNewContext(read('sw.js'), {
    URL, caches, Request: OfflineRequest, Response, Headers, AbortController, setTimeout, clearTimeout,
    self: { registration: { scope }, clients: { claim() {} }, addEventListener: (key, fn) => { handlers[key] = fn; } },
    fetch: async req => {
      if(req.cache==='reload') throw Error('optional PDF temporarily unavailable');
      requested.push(req.url);
      return new Response('0123456789', { headers: { 'Content-Type': 'application/pdf' } });
    }
  });
  for (const name of ['install', 'activate']) {
    let complete;
    handlers[name]({ waitUntil: promise => { complete = promise; } });
    await complete;
  }
  assert.deepEqual(removed, ['babylon-archive-v1.9.1']);
  assert.ok(!responses.has(pdf));
  const get = async (url, range) => {
    let response;
    const headers = range ? { Range: 'bytes=' + range } : {};
    handlers.fetch({request: new Request(url, {headers}), respondWith: res => { response = res; }});
    return response;
  };
  const study = inventory.files.filter(name => name.startsWith('assets/emstudy/'));
  assert.ok(study.includes('assets/emstudy/plain.html') && study.includes('assets/emstudy/index.html'));
  for (const file of study) {
    assert.equal(await (await get(scope + file + '?v=' + inventory.version)).text(), 'cached:' + scope + file);
  }
  assert.deepEqual(requested, []);
  if (inventory.mode === 'slim') {
    assert.ok(!inventory.files.includes('assets/course-library/em-161.pdf'));
    assert.ok(JSON.parse(read('data/course-pack-manifest.json')).files.some(f => f.path.endsWith('/em-161.pdf')));
    return;
  }
  assert.equal(await (await get(pdf + '?title=reader.pdf')).text(), '0123456789');
  const r = await get(pdf, '3-6');
  assert.equal(r.status, 206);
  assert.equal(r.headers.get('Content-Range'), 'bytes 3-6/10');
  assert.equal(r.headers.get('Content-Length'), '4');
  assert.equal(await r.text(), '3456');
  assert.equal(await (await get(pdf, '7-')).text(), '789');
  assert.equal(await (await get(pdf, '-3')).text(), '789');
  assert.equal((await get(pdf, '20-25')).status, 416);
  assert.equal((await get(pdf, '3-2')).status, 416);
  assert.equal(requested.length, 1);
});


test('unchanged real optional lecture migrates before cleanup; corrupt, timeout and interrupted cache commits remain safe', async () => {
  const scope='https://example.org/HIT-StudyHub/';
  const key=scope+'assets/course-library/em-161.pdf';
  const buffer=readFileSync(new URL('../assets/course-library/em-161.pdf',import.meta.url));
  const current='babylon-archive-v'+JSON.parse(read('data/web-release.json')).cacheKey;
  const old='babylon-archive-v1.9.16';
  class LocalRequest extends Request { constructor(input,init){super(new URL(input,scope),init)} }
  for(const mode of ['migrate','tampered','timeout','write-failure']){
    const data=Buffer.from(buffer);if(mode==='tampered')data[100]^=1;
    const previous=new Map(), now=new Map(), removed=[],handlers={};let fetchCount=0,timeoutSignal;
    if(mode!=='timeout')previous.set(key,new Response(data,{headers:{'Content-Type':'application/pdf','Content-Length':String(data.length)}}));
    function api(store,name){return {
      addAll:async rs=>{for(const req of rs)store.set(req.url,new Response('core'))},
      match:async k=>store.get(k)?.clone(),
      put:async(k,r)=>{if(mode==='write-failure'&&name===current&&k===key)throw Error('quota');store.set(k,r)},
      delete:async k=>store.delete(k)
    }}
    const caches={
      keys:async()=>[old,current,'other-app'].filter(k=>!removed.includes(k)),
      open:async n=>api(n===old?previous:now,n),
      delete:async n=>removed.push(n)
    };
    runInNewContext(read('sw.js'),{
      URL,Response,Request:LocalRequest,Headers,caches,AbortController,crypto:globalThis.crypto,
      setTimeout:fn=>setTimeout(fn,5),clearTimeout,
      self:{registration:{scope},clients:{claim(){}},addEventListener:(n,f)=>{handlers[n]=f}},
      fetch:async req=>{fetchCount++; if(mode==='timeout'){timeoutSignal=req.signal;return new Promise(()=>{})}throw Error('offline')}
    });
    for(const name of ['install','activate']){let promise;handlers[name]({waitUntil:p=>promise=p});await promise}
    assert.ok(now.size>0,'required core was not installed');
    if(mode==='migrate'){assert.equal(fetchCount,0);assert.ok(removed.includes(old));assert.deepEqual(Buffer.from(await now.get(key).arrayBuffer()),buffer)}
    if(mode==='write-failure'){assert.ok(!removed.includes(old));let res;handlers.fetch({request:new LocalRequest(key,{headers:{Range:'bytes=0-4'}}),respondWith:p=>res=p});assert.equal((await res).status,206);assert.equal(await (await res).text(),'%PDF-')}
    if(mode==='tampered'||mode==='timeout'){assert.equal(fetchCount,1);assert.ok(!now.has(key));assert.ok(removed.includes(old))}
    if(mode==='timeout')assert.equal(timeoutSignal?.aborted,true,'fetch request signal not aborted');
    assert.ok(!removed.includes('other-app'))
  }
});
