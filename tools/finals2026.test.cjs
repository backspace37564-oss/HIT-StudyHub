// Run the shipped reader, with local scripts only. No browser profile or network.
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const {runInNewContext} = require('node:vm');
const {JSDOM, VirtualConsole} = require('jsdom');

const root = resolve(__dirname, '..');
const read = path => readFileSync(resolve(root, path), 'utf8');
const entry = 'assets/finals2026/index.html';
const html = read(entry);
const key = 'babylon.finals2026.v1';
const scope = 'https://offline.invalid/HIT-StudyHub/';
const legacy = [
  'hit_studyhub_state_v2', 'hit_studyhub_state_v2_recovery', 'hit_control_bank_state_v1',
  'em-tablet.reader.22EE31002.v1', 'em-tablet.video.22EE31002.v1', 'em-study.retry.v1',
  'ps.2026.v1', 'tmstudy.2026.v1', 'phstudy.2026.v1', 'babylon.course-library.online'
];
const codes = {
  M: ['二力杆与约束反力', '摩擦、自锁与翻倒', '点的合成与科氏加速度', '平面运动选法',
      '三大定理与纯滚动', '达朗贝尔惯性力系', '虚位移与解除约束'],
  P: ['振波', '光学', '热学', '量子']
};

function open(t, stored, instant = '2026-12-27T00:00:00+08:00') {
  const errors = [];
  const dom = new JSDOM(html, {
    url: scope + entry, runScripts: 'outside-only', pretendToBeVisual: true,
    virtualConsole: new VirtualConsole().on('jsdomError', e => errors.push(e.message))
  });
  const w = dom.window, d = w.document;
  const clock = iso => { w.Date.now = () => Date.parse(iso); };
  clock(instant);
  const storage = w.localStorage;
  for (const name of legacy) storage.setItem(name, 'keep:' + name);
  if (stored !== undefined) storage.setItem(key, stored);
  w.fetch = () => { throw Error('Unexpected fetch'); };
  const scripts = Array.from(d.scripts, el => el.src);
  assert.ok(scripts.length && scripts.every(src => src.startsWith(scope)));
  for (const src of scripts) w.eval(read(src.slice(scope.length)));
  t.after(() => {
    try {
      assert.deepEqual(errors, []);
      for (const name of legacy) assert.equal(storage.getItem(name), 'keep:' + name);
      assert.deepEqual(Object.keys(storage).filter(name => !legacy.includes(name) && name !== key), []);
    } finally { w.close(); }
  });
  const all = sel => Array.from(d.querySelectorAll(sel));
  function get(sel) {
    const el = d.querySelector(sel);
    assert.ok(el, 'Missing ' + sel);
    return el;
  }
  function click(sel) {
    const el = get(sel);
    assert.ok(!el.disabled && !el.closest('[hidden]'), 'Not actionable: ' + sel);
    el.click();
  }
  function set(sel, value) {
    const el = get(sel);
    el.value = value;
    assert.equal(el.value, value);
    el.dispatchEvent(new w.Event(sel === '#query' ? 'input' : 'change', {bubbles: true}));
  }
  const tab = name => click('[data-tab="' + name + '"]');
  const state = () => JSON.parse(w.finalsTransferText());
  const raw = () => storage.getItem(key);
  const card = () => w.FINALS_DATA.cards.find(c => c.id === get('#card').dataset.id);
  const answer = (correct = true) => click('[data-option="' + (card().answer + !correct) % 4 + '"]');
  const grade = value => click('[data-grade="' + value + '"]');
  return {w, d, data: w.FINALS_DATA, get, all, click, set, tab, state, raw, card, answer, grade, clock};
}

test('worker precaches and serves every finals file and appearance asset without a network fallback', async () => {
  const names = JSON.parse(read('data/web-release.json')).files;
  const files = [...names.filter(f => f.startsWith('assets/finals2026/')), 'assets/appearance.js', 'assets/appearance.css'];
  assert.ok(files.includes(entry));
  const handlers = {}, saved = new Map();
  class LocalRequest extends Request {
    constructor(input, init) { super(new URL(input, scope), init); }
  }
  const cache = {
    async addAll(requests) {
      for (const req of requests) {
        assert.equal(req.cache, 'reload');
        if (files.includes(req.url.slice(scope.length))) saved.set(req.url, read(req.url.slice(scope.length)));
      }
    },
    async add() {},
    async match(url) { if (saved.has(url)) return new Response(saved.get(url)); }
  };
  runInNewContext(read('sw.js'), {
    URL, Response, Request: LocalRequest, caches: {open: async () => cache},
    self: {registration: {scope}, addEventListener: (key, handler) => { handlers[key] = handler; }},
    fetch() { throw Error('Network fallback'); }
  });
  let installation;
  handlers.install({waitUntil: task => { installation = task; }});
  await installation;
  for (const name of files) {
    let response;
    handlers.fetch({request: new LocalRequest(name + '?v=offline'), respondWith: task => { response = task; }});
    assert.equal(await (await response).text(), read(name));
  }
  const doc = new JSDOM(html, {url: scope + entry});
  for (const el of doc.window.document.querySelectorAll('script[src],link[href]')) {
    assert.ok(saved.has(el.src || el.href), el.outerHTML);
  }
  assert.equal(doc.window.document.querySelector('#bbReturn').href, scope + 'index.html');
  doc.window.close();
});

test('12 days, 36 tasks, both exams and all 11 topic links work across Beijing midnight', t => {
  const x = open(t);
  assert.equal(x.all('[data-day]').length, 12);
  assert.match(x.get('#countM').textContent, /8 天/);
  assert.match(x.get('#countP').textContent, /11 天/);
  const topics = new Set(), papers = new Set();
  for (let i = 0; i < 12; ++i) {
    const date = new Date(Date.UTC(2026, 11, 27 + i)).toISOString().slice(0, 10);
    x.click('[data-day="' + i + '"]');
    assert.ok(x.get('#date').textContent.startsWith(date));
    assert.equal(x.all('[data-task]').length, 3);
    for (let j = 0; j < 3; ++j) x.click('[data-task="' + date + '-' + j + '"]');
    for (const link of x.all('#tasks [data-paper]')) papers.add(link.dataset.paper);
    const drills = x.all('#tasks [data-topic]').map(el => el.dataset.topic).filter(Boolean);
    for (const topic of drills) {
      x.click('#tasks [data-topic="' + topic + '"]');
      assert.equal(x.card().module, topic);
      topics.add(topic);
      x.tab('plan');
    }
  }
  assert.deepEqual(papers, new Set(['MD', 'ME', 'PD', 'PE']));
  assert.deepEqual(topics, new Set([...codes.M, ...codes.P]));
  assert.equal(x.state().tasks.length, 36);
  const y = open(t, x.raw(), '2027-01-03T15:59:59Z');
  assert.equal(y.all('[data-task]:checked').length, 3);
  for (const [iso, id, day] of [['2027-01-03T16:00:00Z', 'M', '04'], ['2027-01-06T16:00:00Z', 'P', '07']]) {
    y.clock(iso);
    y.w.dispatchEvent(new y.w.Event('pageshow'));
    assert.match(y.get('#count' + id).textContent, /今天考试/);
    assert.ok(y.get('#date').textContent.startsWith('2027-01-' + day));
  }
});

test('100 original cards and 107 formulas retain 1033 MathML expressions within the exam scope', t => {
  const {data, d} = open(t);
  const {cards, formulas} = data;
  assert.doesNotMatch(JSON.stringify(data),
    /拉格朗日|lagrang|电磁|安培环路|磁感应|高斯定理|法拉第感应|洛伦兹力|电场强度|麦克斯韦方程|<merror|<script|<iframe|file:|[A-Z]:\\\\|base64,/i);
  const records = [...cards, ...formulas];
  assert.equal(new Set(records.map(item => item.id)).size, 207);
  for (const subject of ['M', 'P']) {
    const bank = cards.filter(c => c.subject === subject);
    const book = formulas.filter(c => c.subject === subject);
    assert.equal(bank.length, 50);
    assert.equal(book.length, subject === 'M' ? 51 : 56);
    for (const list of [bank, book]) assert.deepEqual(new Set(list.map(c => c.module)), new Set(codes[subject]));
  }
  const fields = records.flatMap(c => [c.formula, c.detail, c.trap, ...(c.options ? [c.question, c.quick, ...c.options] : [])]);
  const fragment = d.createElement('div');
  fragment.innerHTML = fields.join(' ');
  const maths = fragment.querySelectorAll('math');
  assert.equal(maths.length, 1033);
  assert.doesNotMatch(fragment.textContent, /\\[a-zA-Z]|\uFFFD|\$/);
  const arity = {mfrac:2, msub:2, msup:2, munder:2, mover:2, mroot:2, msubsup:3, munderover:3};
  for (const math of maths) {
    assert.equal(math.namespaceURI, 'http://www.w3.org/1998/Math/MathML');
    assert.ok(math.textContent.trim());
    for (const el of math.querySelectorAll('*')) {
      if (arity[el.localName]) assert.equal(el.children.length, arity[el.localName]);
    }
  }
});

test('every card is answerable in order, with four distinct choices, grading and a persisted next review', t => {
  const x = open(t);
  x.tab('deck');
  for (const expected of x.data.cards) {
    assert.equal(x.card().id, expected.id);
    assert.equal(x.all('[data-option]').length, 4);
    assert.equal(new Set(expected.options).size, 4);
    assert.ok(Number.isInteger(expected.answer) && expected.answer >= 0 && expected.answer < 4);
    x.answer();
    assert.match(x.get('#answer h3').textContent, /答对/);
    assert.ok(x.get('#answer math'));
    assert.equal(x.all('[data-grade]').length, 4);
    x.grade(4);
    assert.equal(x.state().reviews[expected.id].due, '2026-12-28');
  }
  assert.equal(Object.keys(JSON.parse(x.raw()).reviews).length, 100);
  const y = open(t, x.raw());
  y.click('#dueNow');
  assert.equal(y.card(), undefined);
  y.clock('2026-12-28T00:00:00+08:00');
  y.tab('plan');
  y.click('#dueNow');
  assert.ok(y.card());
});

test('SM-2 four grades, lapse, ease floor and 1/6/15 day intervals cross the year boundary', t => {
  const sm2 = open(t).w.finalsSM2;
  for (const [grade, ease] of [[1, 1.96], [3, 2.36], [4, 2.5], [5, 2.6]]) {
    const row = sm2(null, grade, '2026-12-31');
    assert.equal(row.ef, ease);
    assert.equal(row.wrong, grade === 1);
    assert.equal(row.due, '2027-01-01');
  }
  let row = sm2(null, 4, '2026-12-31');
  row = sm2(row, 4, row.due);
  assert.equal(row.due, '2027-01-07');
  row = sm2(row, 5, row.due);
  assert.equal(row.due, '2027-01-22');
  for (let n = 0; n < 10; n++) row = sm2(row, 1, row.due);
  assert.equal(row.ef, 1.3);
  assert.equal(row.reps, 0);
  assert.equal(row.interval, 1);
  assert.throws(() => sm2(null, 2, '2026-12-27'));
});

test('wrong-only recovery and early correct answers preserve the scheduled interval', t => {
  const x = open(t);
  x.tab('deck');
  const id = x.card().id;
  x.answer(false);
  assert.ok(x.state().reviews[id].wrong);
  x.click('#next');
  x.tab('plan');
  x.click('#wrongNow');
  assert.equal(x.card().id, id);
  x.answer();
  x.grade(3);
  const fixed = x.state().reviews[id];
  assert.equal(fixed.wrong, false);
  x.set('#mode', 'all');
  x.answer();
  x.grade(5);
  assert.deepEqual(x.state().reviews[id], fixed);
  x.set('#mode', 'wrong');
  assert.equal(x.card(), undefined);
  const y = open(t, x.raw(), '2026-12-29T01:00:00Z');
  y.click('#dueNow');
  assert.equal(y.card().id, id);
});

test('60 second sprint grades immediately, blocks late answers and records mistakes for review', t => {
  const x = open(t);
  x.click('#quickSprint');
  assert.match(x.get('#clock').textContent, /60 秒/);
  x.answer();
  const missed = x.card().id;
  x.answer(false);
  x.clock('2026-12-26T16:00:59.999Z');
  x.d.dispatchEvent(new x.w.Event('visibilitychange'));
  assert.match(x.get('#clock').textContent, /^1 秒/);
  const late = x.card().id;
  x.clock('2026-12-26T16:01:00.000Z');
  x.answer();
  assert.equal(x.state().reviews[late], undefined);
  assert.equal(x.state().best, 1);
  assert.match(x.get('#sprintResult').textContent, /答对 1 \/ 2/);
  assert.ok(x.get('#sprintResult').textContent.includes(missed));
  x.click('#retry');
  assert.equal(x.card().id, missed);
  assert.equal(JSON.parse(x.raw()).best, 1);
});

test('all 107 titles filter immediately, including subject, module, decision, constant and pitfall navigation', t => {
  const x = open(t);
  x.tab('lookup');
  const rows = () => x.all('#results article');
  assert.equal(rows().length, 107);
  for (const entry of x.data.formulas) {
    x.set('#query', entry.title);
    assert.ok(x.get('#results [data-id="' + entry.id + '"] math'));
  }
  x.set('#query', '不存在的速查条目');
  assert.equal(rows().length, 0);
  x.set('#query', '');
  for (const s of ['M', 'P']) {
    x.set('#formulaSubject', s);
    assert.equal(rows().length, s === 'M' ? 51 : 56);
    for (const name of codes[s]) {
      x.set('#formulaModule', name);
      const expected = x.data.formulas.filter(f => f.subject === s && f.module === name);
      assert.equal(rows().length, expected.length);
      x.click('#results [data-drill]');
      assert.equal(x.card().module, name);
      x.tab('lookup');
    }
  }
  for (const [kind, count] of [['decisions', 8], ['constants', 6], ['traps', 25]]) {
    x.set('#kind', kind);
    assert.equal(rows().length, count);
    for (const row of x.data[kind]) {
      x.set('#query', row.id);
      assert.ok(x.get('#results [data-id="' + row.id + '"]'));
    }
  }
  x.set('#query', 'D01');
  x.click('#results [data-question="D01"]');
  assert.equal(x.get('#paper').value, 'PD');
  assert.match(x.get('#problem').textContent, /D01/);
  x.click('#related');
  assert.equal(x.get('#kind').value, 'traps');
  assert.equal(x.get('#query').value, 'D01');
});

test('four local D/E papers expose all 54 explanations and 100 points per paper', t => {
  const x = open(t);
  x.tab('papers');
  assert.equal(x.data.papers.length, 4);
  for (const p of x.data.papers) {
    x.set('#paper', p.id);
    assert.equal(p.questions.length, p.subject === 'M' ? 8 : 19);
    assert.equal(p.questions.reduce((n, q) => n + q.points, 0), 100);
    assert.equal(x.all('#questions [data-question]').length, p.questions.length);
    for (const q of p.questions) {
      x.click('#questions [data-question="' + q.id + '"]');
      assert.equal(x.get('#problem h2').textContent, q.title);
      assert.equal(x.get('#questions [aria-pressed="true"]').dataset.question, q.id);
      assert.ok(q.detail.length > 20);
      assert.doesNotMatch(x.get('#problem').textContent, /undefined|NaN|\uFFFD/);
    }
  }
  const keys = new Set(x.data.papers.filter(p => p.subject === 'P').flatMap(p => p.questions.map(q => q.id)));
  for (const row of x.data.traps) for (const id of row.questions) assert.ok(keys.has(id));
});

async function selectFile(x, text) {
  const input = x.get('#finalsImport');
  const file = new x.w.File([text], 'finals.json', {type: 'application/json'});
  Object.defineProperty(input, 'files', {configurable: true, value: [file]});
  input.dispatchEvent(new x.w.Event('change', {bubbles: true}));
  for (let i = 0; i < 100 && x.get('#importStatus').textContent.includes('正在'); ++i) {
    await new Promise(resolve => setTimeout(resolve, 5));
  }
  assert.doesNotMatch(x.get('#importStatus').textContent, /正在/);
}

test('exported JSON blob restores only after preview and explicit confirmation and survives a restart', async t => {
  const x = open(t);
  x.click('[data-task]');
  x.tab('deck');
  x.answer(false);
  x.tab('backup');
  let blob, name;
  x.w.URL.createObjectURL = value => { blob = value; return 'blob:offline'; };
  x.w.URL.revokeObjectURL = () => {};
  x.d.addEventListener('click', event => {
    if (event.target.download) { event.preventDefault(); name = event.target.download; }
  });
  x.click('#finalsExport');
  assert.match(name, /\.json$/);
  assert.equal(blob.type, 'application/json');
  const reader = new x.w.FileReader();
  const text = await new Promise((resolve, reject) => {
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsText(blob);
  });
  assert.equal(text, x.raw());
  assert.equal(JSON.parse(text).schema, 'babylon.finals2026');
  const y = open(t);
  y.tab('backup');
  await selectFile(y, text);
  assert.equal(y.raw(), null);
  y.click('#cancelImport');
  assert.equal(y.raw(), null);
  await selectFile(y, '\uFEFF' + text);
  y.click('#applyImport');
  assert.deepEqual(y.state(), x.state());
  const restored = open(t, y.raw());
  assert.equal(restored.get('[data-task]').checked, true);
  restored.click('#wrongNow');
  assert.equal(restored.card().id, x.card().id);
});

test('bad, stale or oversized backups and storage failures leave both disk and live state intact', async t => {
  const x = open(t);
  x.click('[data-task]');
  x.tab('deck');
  x.answer(false);
  x.tab('backup');
  const original = x.raw(), item = x.state(), id = x.card().id;
  const badReviews = [{reps: 2}, {interval: -1}, {wrong: false}, {ef: 42}, {reviews: 1.5},
    {due: '2027-02-29'}, {unknown: 1}, {due: '<b>bad</b>'}];
  const bad = [
    '{', 'null', '[]', '{}', 'x'.repeat(262145),
    ...[{schema: 'hit_studyhub_state_v2'}, {version: 2}, {unknown: 1}, {tasks: ['bad']},
      {tasks: [...item.tasks, ...item.tasks]}, {best: 101}, {best: '0'}, {reviews: []},
      {reviews: {M99: item.reviews[id]}}, {reviews: {['__proto__']: item.reviews[id]}},
      ...badReviews.map(change => ({reviews: {[id]: {...item.reviews[id], ...change}}}))
    ].map(change => JSON.stringify({...item, ...change}))
  ];
  const valid = JSON.stringify({...item, tasks: []});
  await selectFile(x, valid);
  for (const text of bad) {
    await selectFile(x, text);
    assert.ok(x.get('#applyImport').disabled);
    assert.equal(x.raw(), original);
    assert.deepEqual(x.state(), item);
  }
  const delayed = selectFile(x, valid);
  await selectFile(x, '{');
  await delayed;
  assert.ok(x.get('#applyImport').disabled);
  await selectFile(x, valid);
  x.w.Storage.prototype.setItem = () => { throw Error('No space'); };
  x.click('#applyImport');
  assert.match(x.get('#importStatus').textContent, /失败/);
  assert.equal(x.raw(), original);
  assert.deepEqual(x.state(), item);
  const damaged = open(t, '{');
  damaged.click('[data-task]');
  assert.equal(damaged.raw(), '{');
  assert.ok(!damaged.get('#warning').hidden);
});

test('Android opens the reader without injected bridges and restricts native JSON export to a local route', t => {
  const x = open(t);
  const activity = read('android/app/src/main/java/com/hit/babylon/MainActivity.java');
  assert.ok(activity.includes('FINALS_PATH = "/assets/public/' + entry + '"'));
  assert.match(activity, /FINALS_PATH\.equals\(uri\.getPath\(\)\) \? "https:\/\/" \+ APP_HOST \+ FINALS_PATH/);
  assert.match(activity, /FINALS_PATH\.equals\(path\) && "finals-export"\.equals\(uri\.getQuery\(\)\)/);
  assert.doesNotMatch(activity, /(?:reader|studyView)\.addJavascriptInterface/);
  assert.ok(activity.includes(x.state().schema));
  assert.ok(activity.includes('finalsTransferText()'));
  assert.match(read('assets/finals2026/app.js'), /\?finals-export/);
});
