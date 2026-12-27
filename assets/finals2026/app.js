(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const data = window.FINALS_DATA;
  const {days, cards, formulas, papers} = data;
  const subjects = {M: '理论力学 F', P: '大学物理 B2', B: '双科'};
  const key = 'babylon.finals2026.v1';
  const dayMs = 86400000;
  const today = () => new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
  const shift = (date, n) => new Date(Date.parse(date + 'T00:00:00Z') + n * dayMs).toISOString().slice(0, 10);
  const tasks = new Set(days.flatMap(day => day.tasks.map((_, i) => day.date + '-' + i)));
  const ids = new Set(cards.map(c => c.id));
  const fresh = () => ({schema: 'babylon.finals2026', version: 1, tasks: [], reviews: {}, best: 0});
  const integer = (value, max = 1000000) => Number.isSafeInteger(value) && value >= 0 && value <= max;
  const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const exact = (value, keys) => object(value) && Object.keys(value).length === keys.length &&
    keys.every(k => Object.prototype.hasOwnProperty.call(value, k));

  function parseBackup(text) {
    const item = JSON.parse(text.replace(/^\uFEFF/, ''));
    const fail = () => { throw new Error('备份格式或记录无效'); };
    if (!exact(item, Object.keys(fresh())) || item.schema !== 'babylon.finals2026' || item.version !== 1 ||
        !integer(item.best, cards.length) || !object(item.reviews) || !Array.isArray(item.tasks) ||
        item.tasks.length !== new Set(item.tasks).size || item.tasks.some(id => !tasks.has(id))) fail();
    for (const [id, r] of Object.entries(item.reviews)) {
      if (!ids.has(id) || !exact(r, ['reps', 'interval', 'ef', 'due', 'wrong', 'reviews']) ||
          !integer(r.reviews) || !r.reviews || !integer(r.reps, r.reviews) ||
          !integer(r.interval, 36500) || !r.interval || (r.reps <= 1 && r.interval !== 1) ||
          (r.reps === 2 && r.interval !== 6) || (r.reps > 2 && r.interval < 8) ||
          !Number.isFinite(r.ef) || r.ef < 1.3 || r.ef > 2.5 + r.reviews * 0.1 + 0.001 ||
          r.wrong !== (r.reps === 0) || typeof r.due !== 'string' ||
          !/^\d{4}-\d\d-\d\d$/.test(r.due) || shift(r.due, 0) !== r.due) fail();
    }
    return item;
  }

  function warn(message) {
    $('warning').textContent = message;
    $('warning').hidden = !message;
  }

  let state = fresh(), protectedRecord = false;
  try {
    const existing = localStorage.getItem(key);
    if (existing !== null) state = parseBackup(existing);
  } catch {
    protectedRecord = true;
    warn('无法读取原记录。本次练习只在当前页面保留，请导出备份。');
  }

  function save() {
    if (protectedRecord) return;
    try {
      localStorage.setItem(key, JSON.stringify(state));
      warn('');
    } catch {
      warn('本机存储不可用，请在离开前导出进度。');
    }
  }

  function sm2(old, grade, date = today()) {
    if (![1, 3, 4, 5].includes(grade)) throw new Error('评分错误');
    const prev = old || {ef: 2.5, reps: 0, reviews: 0, interval: 0};
    const wrong = grade < 3, reps = wrong ? 0 : prev.reps + 1;
    const interval = reps <= 1 ? 1 : reps === 2 ? 6 : Math.min(36500, Math.round(prev.interval * prev.ef));
    const d = 5 - grade;
    const ef = Math.max(1.3, Math.round((prev.ef + 0.1 - d * (0.08 + d * 0.02)) * 100) / 100);
    return {reps, interval, ef, due: shift(date, interval), wrong, reviews: prev.reviews + 1};
  }
  window.finalsSM2 = sm2;
  window.finalsTransferText = () => JSON.stringify(state);

  const isWrong = c => !!state.reviews[c.id]?.wrong;
  const isDue = c => !state.reviews[c.id] || state.reviews[c.id].due <= today();
  const subjectName = s => s === 'M' ? '理力' : s === 'P' ? '大物' : '双科';
  const dayOf = date => Math.max(0, days.filter(d => d.date <= date).length - 1);
  let currentDate = today(), dayIndex = dayOf(currentDate);

  function calendar() {
    for (const [subject, date] of [['M', '2027-01-04'], ['P', '2027-01-07']]) {
      const n = (Date.parse(date) - Date.parse(currentDate)) / dayMs;
      $('count' + subject).textContent = n > 0 ? '还有 ' + n + ' 天' : n === 0 ? '今天考试' : '已考完';
    }
    $('days').innerHTML = days.map(({date, tasks}, i) => {
      const exam = date === '2027-01-04' ? '理力' : date === '2027-01-07' ? '大物' : '';
      const dow = '日一二三四五六'[new Date(date).getUTCDay()];
      const done = tasks.every((_, j) => state.tasks.includes(date + '-' + j));
      return '<button data-day="' + i + '" aria-label="' + date + ' ' + exam + (done ? ' 已完成' : '') +
        '" aria-pressed="' + (i === dayIndex) + '"' + (exam ? ' class="exam"' : '') + '>' +
        (exam || (date === currentDate ? '今天' : '周' + dow)) + '<b>' + date.slice(8) + '</b>' +
        (done ? '<i>✓</i>' : '') + '</button>';
    }).join('');
    const day = days[dayIndex];
    $('date').textContent = day.date + '　' + (dayIndex + 1) + ' / 12';
    $('workload').textContent = day.tasks.reduce((sum, t) => sum + t.minutes, 0) + ' 分钟';
    $('dayTitle').textContent = day.title;
    $('focus').textContent = day.focus;
    $('tasks').innerHTML = day.tasks.map((t, i) => {
      const id = day.date + '-' + i;
      const drill = (t.topics || ['']).map(topic => '<button data-drill="' + (t.drill || t.subject) +
        '" data-topic="' + topic + '">' + (topic || subjectName(t.subject)) + '闪卡</button>').join('');
      const exam = (t.papers || []).map(code => '<button data-paper="' + code + '">' +
        subjectName(code[0]) + ' ' + code[1] + ' 卷精讲</button>').join('');
      return '<article><label><input type="checkbox" data-task="' + id + '" ' +
        (state.tasks.includes(id) ? 'checked' : '') + '><span>' + t.period + ' · ' + subjectName(t.subject) +
        '　' + t.minutes + ' 分钟<b>' + t.title + '</b></span></label><p>' + t.detail +
        '</p><div class="links">' + drill + exam + '</div></article>';
    }).join('');
    $('progress').innerHTML = [['日程', state.tasks.length, tasks.size], ['闪卡', Object.keys(state.reviews).length, cards.length]]
      .map(([name, count, total]) => '<label>' + name + '　' + count + ' / ' + total +
        '<progress value="' + count + '" max="' + total + '"></progress></label>').join('');
    $('dueNow').textContent = '到期与新卡　' + cards.filter(isDue).length;
    $('wrongNow').textContent = '错题专攻　' + cards.filter(isWrong).length;
  }
  $('days').onclick = e => {
    const button = e.target.closest('[data-day]');
    if (button) {
      dayIndex = Number(button.dataset.day);
      calendar();
      $('days').children[dayIndex].focus({preventScroll: true});
    }
  };
  $('tasks').onchange = e => {
    const id = e.target.dataset.task;
    if (!tasks.has(id)) return;
    state.tasks = state.tasks.filter(k => k !== id);
    if (e.target.checked) state.tasks.push(id);
    save();
    calendar();
    $('tasks').querySelector('[data-task="' + id + '"]').focus({preventScroll: true});
  };
  function refreshDate() {
    if (today() === currentDate) return;
    if (dayIndex === dayOf(currentDate)) dayIndex = dayOf(today());
    currentDate = today();
    calendar();
    deckStats();
  }
  setInterval(refreshDate, 30000);
  window.addEventListener('pageshow', refreshDate);

  function modules(list, subject, target) {
    const names = new Set(list.filter(x => subject === 'B' || x.subject === subject).map(x => x.module));
    target.replaceChildren(new Option('全部专题', ''), ...Array.from(names, n => new Option(n, n)));
  }
  function filter(list, subject, topic) {
    return list.filter(c => (subject === 'B' || c.subject === subject) && (!topic || c.module === topic));
  }
  let queue = [], position = 0, answered = false, sprint = null;
  function deckStats() {
    const selected = filter(cards, $('subject').value, $('module').value);
    $('deckStats').textContent = selected.length + ' 张 · 到期与新卡 ' + selected.filter(isDue).length +
      ' · 错题 ' + selected.filter(isWrong).length;
  }
  function resetQueue(random = false) {
    const selected = filter(cards, $('subject').value, $('module').value);
    const mode = $('mode').value;
    queue = mode === 'wrong' ? selected.filter(isWrong) : mode === 'due' ? selected.filter(isDue) : selected;
    if (mode === 'due') queue.sort((a, b) =>
      (state.reviews[a.id]?.due || '9999-12-31').localeCompare(state.reviews[b.id]?.due || '9999-12-31'));
    if (random) {
      for (let i = queue.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [queue[i], queue[j]] = [queue[j], queue[i]];
      }
    }
    position = 0;
    $('sprintResult').hidden = true;
    deckStats();
    drawCard();
  }
  function drawCard() {
    const card = $('card'), c = queue[position];
    answered = false;
    if (!c) {
      delete card.dataset.id;
      card.innerHTML = '<h3>' + (queue.length ? '本轮练习完成' : '当前筛选下没有待练闪卡') +
        '</h3><button id="again">重新开始</button> <button data-drill="B">练习全部闪卡</button>';
      return;
    }
    card.dataset.id = c.id;
    const review = state.reviews[c.id];
    card.innerHTML = '<div class="row"><b>' + c.id + '　' + c.module + '</b><span>' + (position + 1) +
      ' / ' + queue.length + '</span></div><h3>' + c.question + '</h3><div class="choices">' +
      c.options.map((option, i) => '<button data-option="' + i + '"><b>' + 'ABCD'[i] +
        '</b><span>' + option + '</span></button>').join('') + '</div><div id="answer"></div>' +
      (review && !sprint ? '<small>' + (review.wrong ? '错题 · ' : '') + '复习 ' + review.reviews +
        ' 次　计划复习日 ' + review.due + '</small>' : '');
  }
  function early(r, grade) {
    return r && !r.wrong && r.due > today() && grade >= 3;
  }
  function rate(c, grade) {
    if (early(state.reviews[c.id], grade)) return;
    state.reviews[c.id] = sm2(state.reviews[c.id], grade);
    save();
    deckStats();
  }
  function answer(index) {
    const c = queue[position];
    if (!c || answered) return;
    if (sprint && Date.now() >= sprint.end) return finishSprint();
    answered = true;
    const correct = index === c.answer;
    if (sprint) {
      rate(c, correct ? 4 : 1);
      if (correct) sprint.correct++;
      else sprint.missed.push(c.id);
      position++;
      if (position === queue.length) return finishSprint();
      tick();
      drawCard();
      return;
    }
    if (!correct) rate(c, 1);
    $('card').querySelectorAll('[data-option]').forEach((button, i) => {
      button.disabled = true;
      if (i === c.answer) button.classList.add('right');
      else if (i === index) button.classList.add('miss');
    });
    const grades = [[1, '忘了'], [3, '吃力'], [4, '记得'], [5, '轻松']];
    const previous = state.reviews[c.id];
    const controls = correct ? grades.map(([grade, title]) => '<button data-grade="' + grade + '">' +
      title + '<small>' + (early(previous, grade) ? '排期不变' : sm2(previous, grade).interval + ' 天后') +
      '</small></button>').join('') :
      '<button class="primary" id="next">下一张</button>';
    $('answer').innerHTML = '<h3>' + (correct ? '答对了' : '正确答案 ' + 'ABCD'[c.answer] +
      '，已加入错题') + '</h3><b>' + c.quick + '</b><p>' + c.formula + '</p><p>' + c.detail +
      '</p><p class="trap">提醒　' + c.trap + '</p><div class="grades">' + controls + '</div>';
  }
  $('card').onclick = e => {
    const button = e.target.closest('button');
    if (!button) return;
    if (button.dataset.option !== undefined) answer(Number(button.dataset.option));
    else if (button.id === 'again') resetQueue();
    else if (answered && (button.id === 'next' || button.dataset.grade)) {
      if (button.dataset.grade) rate(queue[position], Number(button.dataset.grade));
      position++;
      drawCard();
    }
  };
  function setDeck(subject, topic, mode) {
    $('subject').value = subject;
    modules(cards, subject, $('module'));
    $('module').value = topic;
    $('mode').value = mode;
    resetQueue();
    show('deck');
  }
  $('subject').onchange = () => setDeck($('subject').value, '', $('mode').value);
  $('module').onchange = $('mode').onchange = () => resetQueue();
  $('wrongNow').onclick = () => setDeck('B', '', 'wrong');
  $('dueNow').onclick = () => setDeck('B', '', 'due');
  $('quickSprint').onclick = () => { setDeck('B', '', 'all'); startSprint(); };

  function tick() {
    if (!sprint) return;
    const left = Math.ceil((sprint.end - Date.now()) / 1000);
    if (left <= 0) return finishSprint();
    $('clock').textContent = left + ' 秒';
    $('score').textContent = '答对 ' + sprint.correct + ' / ' + position;
  }
  function sprintControls(running) {
    for (const id of ['subject', 'module', 'mode', 'sprint']) $(id).disabled = running;
    $('sprintBar').hidden = !running;
    $('reviewHint').hidden = running;
  }
  function startSprint() {
    if (sprint) return;
    resetQueue(true);
    if (!queue.length) return;
    sprint = {correct: 0, missed: [], end: Date.now() + 60000, timer: setInterval(tick, 200)};
    sprintControls(true);
    tick();
    drawCard();
  }
  function finishSprint() {
    if (!sprint) return;
    clearInterval(sprint.timer);
    state.best = Math.max(state.best, sprint.correct);
    save();
    $('clock').textContent = '0 秒';
    $('sprintResult').textContent = '闪击结束　答对 ' + sprint.correct + ' / ' + position +
      '　最高 ' + state.best + (sprint.missed.length ? '　错题 ' + sprint.missed.join('、') : '');
    $('sprintResult').hidden = false;
    sprint = null;
    sprintControls(false);
    delete $('card').dataset.id;
    $('card').innerHTML = '<button id="again">继续练习</button> <button id="retry">错题专攻</button>';
    $('retry').onclick = () => setDeck($('subject').value, $('module').value, 'wrong');
  }
  $('sprint').onclick = startSprint;
  $('stopSprint').onclick = finishSprint;
  document.addEventListener('visibilitychange', () => { refreshDate(); tick(); });

  const hints = {
    decisions: '理力考前 72 小时做 D 卷，48 小时做 E 卷，24 小时内只练旧错。平面内逆时针为正，J(x, y) = (−y, x)，G 表示质心。',
    traps: '大物考前先闭卷做 D、E 卷，最后一天重做错题。逐条读出错因，按题号回看精讲。',
    constants: 'D、E 卷模拟用值，考试时以题给常数和约定为准。计算温度比、熵变和卡诺效率时使用开尔文温标。'
  };
  const normalize = text => text.normalize('NFKC').toLowerCase().replace(/\s+/g, '');
  const searchIndex = new Map();
  for (const list of [formulas, data.decisions, data.traps, data.constants]) {
    for (const item of list) {
      const text = Object.values(item).join(' ') + (subjects[item.subject] || '');
      searchIndex.set(item, normalize(text.replace(/<\/?[a-z][^>]*>/gi, '')));
    }
  }
  function lookup() {
    const kind = $('kind').value, query = normalize($('query').value);
    const specific = kind !== 'formulas';
    $('formulaSubject').hidden = $('formulaModule').hidden = specific;
    $('reminder').textContent = hints[kind] || '';
    const source = specific ? data[kind] : filter(formulas, $('formulaSubject').value, $('formulaModule').value);
    const results = source.filter(f => searchIndex.get(f).includes(query));
    $('matches').textContent = results.length ? '共 ' + results.length + ' 条' : '没有匹配结果，试试更短的关键词。';
    $('results').innerHTML = results.map(f => {
      const links = (f.questions || []).map(q => '<button data-paper="P' + q[0] + '" data-question="' +
        q + '">' + q + ' 精讲</button>').join('');
      const practice = f.module ? '<button data-drill="' + f.subject + '" data-topic="' + f.module +
        '">练习' + f.module + '</button>' : '';
      return '<article data-id="' + f.id + '"><span>' + f.id + '　' + (f.module || '') +
        '</span><h3>' + f.title + '</h3>' + (f.formula ? '<div class="formula">' + f.formula + '</div>' : '') +
        '<p>' + f.detail + '</p>' + (f.trap ? '<p class="trap">' + f.trap + '</p>' : '') +
        '<div class="links">' + links + practice + '</div></article>';
    }).join('');
  }
  $('kind').onchange = () => { $('query').value = ''; lookup(); };
  $('formulaSubject').onchange = () => {
    modules(formulas, $('formulaSubject').value, $('formulaModule'));
    lookup();
  };
  $('formulaModule').onchange = lookup;
  $('query').oninput = lookup;

  for (const p of papers) $('paper').add(new Option(subjects[p.subject] + ' · ' + p.id[1] + ' 卷', p.id));
  function paper(id, question) {
    $('paper').value = id;
    const p = papers.find(x => x.id === id);
    const current = p.questions.find(q => q.id === question) || p.questions[0];
    const mechanics = p.subject === 'M';
    $('timing').textContent = '原卷 120 分钟，满分 100 分。' + (mechanics ?
      '简答用 10 分钟，五道计算题依次用 16、23、23、22、16 分钟，留 10 分钟复查。' :
      '第 22、34、99、114 分钟依次结束填空、推导、计算与设计，留 6 分钟复查。') +
      '这里收录解题要点，请配合原卷使用。';
    $('questions').innerHTML = p.questions.map(q => '<button data-paper="' + id +
      '" data-question="' + q.id + '" aria-pressed="' + (q === current) + '"><b>' + q.id +
      '</b><span>' + q.title + '</span></button>').join('');
    $('problem').innerHTML = '<b>' + current.id + '　' + current.points + ' 分</b><h2>' +
      current.title + '</h2>' + current.detail + '<button id="related">' +
      (mechanics ? '查看理力选法' : '查看大物陷阱') + '</button>';
    $('related').onclick = () => {
      $('kind').value = mechanics ? 'decisions' : 'traps';
      $('query').value = !mechanics && data.traps.some(t => t.questions.includes(current.id)) ? current.id : '';
      show('lookup');
    };
  }
  $('paper').onchange = () => paper($('paper').value);

  const summary = item => '日程完成 ' + item.tasks.length + ' / ' + tasks.size + '，已练 ' +
    Object.keys(item.reviews).length + ' 张，闪击最高 ' + item.best + ' 分。';
  let pending, readNumber = 0;
  function resetImport(message = '') {
    readNumber++;
    pending = null;
    $('finalsImport').value = '';
    $('importStatus').textContent = message;
    $('applyImport').disabled = true;
    $('cancelImport').hidden = true;
  }
  $('finalsImport').onchange = () => {
    const file = $('finalsImport').files[0];
    resetImport();
    if (!file) return;
    if (file.size > 262144) return resetImport('文件超过 256 KiB，请选择本冲刺舱导出的 JSON。');
    const token = readNumber;
    const reader = new FileReader();
    $('importStatus').textContent = '正在校验备份…';
    reader.onload = () => {
      if (token !== readNumber) return;
      try {
        pending = parseBackup(reader.result);
        $('importStatus').textContent = '待恢复　' + summary(pending);
        $('applyImport').disabled = false;
        $('cancelImport').hidden = false;
      } catch {
        resetImport('备份格式无效，当前进度未改变。');
      }
    };
    reader.onerror = reader.onabort = () => {
      if (token === readNumber) resetImport('读取失败，当前进度未改变。');
    };
    reader.readAsText(file);
  };
  $('cancelImport').onclick = () => resetImport();
  $('applyImport').onclick = () => {
    if (!pending) return;
    // Commit only after the entire new state has passed validation and storage accepted it.
    try {
      localStorage.setItem(key, JSON.stringify(pending));
    } catch {
      resetImport('写入失败，当前进度未改变。');
      return;
    }
    state = pending;
    protectedRecord = false;
    warn('');
    resetImport('进度已恢复。');
    $('current').textContent = summary(state);
    calendar();
    resetQueue();
  };
  $('finalsExport').onclick = () => {
    if (navigator.userAgent.includes('BabylonAndroid/')) {
      location.href = location.pathname + '?finals-export';
      return;
    }
    const blob = new Blob([window.finalsTransferText()], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Babylon-双科冲刺舱-' + today() + '.json';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  };

  function show(id) {
    if (id !== 'deck') finishSprint();
    if (id !== 'backup') resetImport();
    for (const button of document.querySelectorAll('[data-tab]')) {
      const active = button.dataset.tab === id;
      $(button.dataset.tab).hidden = !active;
      if (active) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    }
    if (id === 'plan') calendar();
    if (id === 'lookup') lookup();
    if (id === 'backup') $('current').textContent = summary(state);
    document.documentElement.scrollTop = 0;
  }
  document.addEventListener('click', e => {
    const button = e.target.closest('button');
    if (!button) return;
    const {tab, drill, topic, paper: code, question} = button.dataset;
    if (tab) show(tab);
    if (drill) setDeck(drill, topic || '', 'all');
    if (code) {
      show('papers');
      paper(code, question);
      $('questions').querySelector('[aria-pressed="true"]').focus({preventScroll: true});
    }
  });
  modules(cards, 'B', $('module'));
  modules(formulas, 'B', $('formulaModule'));
  calendar();
  resetQueue();
  paper(papers[0].id);
})();
