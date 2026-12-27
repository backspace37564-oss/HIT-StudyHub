// Only serializable practice state belongs here. Runtime timers stay in the view.
export function newPractice(ids, title, paper = null) {
  return {
    ids: [...ids], title, paper, idx: 0, seconds: 0, paused: false,
    selectedOpt: {}, revealed: {}, peeked: {}, selfCheck: {}, flagged: {}, checklistDrafts: {},
  };
}

export function answerKey(question) {
  if (!question?.options?.length) return null;
  // The original bank contains both "B" and "B. 错误。" keys.
  const letter = /^([A-Z])(?:$|[、.．\s])/i.exec(question.answer?.trim())?.[1].toUpperCase();
  return letter && letter.charCodeAt(0) - 65 < question.options.length ? letter : null;
}

const isRecord = value => value && typeof value === 'object' && !Array.isArray(value);
const validSeconds = n => Number.isSafeInteger(n) && n >= 0;

// Untimed control papers intentionally have no marks. Weighted papers use half points.
export function validPaper(paper, ids) {
  if (!isRecord(paper) || !isRecord(paper.points) || Object.keys(paper.points).length !== ids.length) return false;
  const marks = ids.map(id => paper.points[id]);
  if (paper.minutes === undefined) return marks.every(n => n === null);
  return Number.isSafeInteger(paper.minutes) && paper.minutes > 0
    && marks.every(n => Number.isFinite(n) && n > 0 && Number.isSafeInteger(n * 2))
    && Number.isSafeInteger(marks.reduce((sum, n) => sum + n * 2, 0));
}

// Restore by question id, never by position in a potentially updated bank.
export function restorePractice(raw, bank) {
  if (!isRecord(raw) || !Array.isArray(raw.ids) || !raw.ids.length) return null;
  const questions = new Map(bank.questions.map(q => [q.id, q]));
  const ids = [...new Set(raw.ids.filter(id => questions.has(id)))];
  if (!ids.length) return null;
  const s = newPractice(ids, typeof raw.title === 'string' && raw.title.trim() ? raw.title.slice(0, 200) : '上次练习');
  const cursor = validSeconds(raw.idx) ? Math.min(raw.idx, raw.ids.length - 1) : 0;
  const nextId = raw.ids.slice(cursor).find(id => questions.has(id));
  s.idx = nextId ? ids.indexOf(nextId) : ids.length - 1;
  s.seconds = validSeconds(raw.seconds) ? raw.seconds : 0;
  s.paused = raw.paused === true;
  for (const id of ids) {
    const q = questions.get(id);
    const choice = raw.selectedOpt?.[id];
    if (answerKey(q)) {
      if (raw.peeked?.[id] === true) s.peeked[id] = true;
      else if (typeof choice === 'string' && /^[A-Z]$/.test(choice) && choice.charCodeAt(0) - 65 < q.options.length) {
        s.selectedOpt[id] = choice;
      }
    } else if (['correct', 'wrong'].includes(raw.selfCheck?.[id])) {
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
  if (ids.length === raw.ids.length && validPaper(paper, ids)) {
    s.paper = { minutes: paper.minutes, points: Object.fromEntries(ids.map(id => [id, paper.points[id]])) };
  }
  return s;
}

export function resultFor(session, question) {
  const id = question.id;
  const key = answerKey(question);
  if (!key) return session.selfCheck[id] || 'unanswered';
  if (session.peeked[id]) return 'viewed';
  if (!session.selectedOpt[id]) return 'unanswered';
  return session.selectedOpt[id] === key ? 'correct' : 'wrong';
}

export function summarizePractice(session, questions) {
  const correct = [], wrong = [], pending = [], flagged = [];
  let objective = 0, objectiveCorrect = 0, viewed = 0;
  for (const id of session.ids) {
    const q = questions[id];
    const result = resultFor(session, q);
    if (session.flagged[id]) flagged.push(id);
    if (result === 'unanswered' || result === 'viewed') {
      pending.push(id);
      if (result === 'viewed') viewed++;
      continue;
    }
    (result === 'correct' ? correct : wrong).push(id);
    if (answerKey(q)) {
      objective++;
      if (result === 'correct') objectiveCorrect++;
    }
  }
  return { correct, wrong, pending, flagged, objective, objectiveCorrect, viewed,
    answered: correct.length + wrong.length };
}

// Answering tracks exposure for "unseen first"; mastery is always a separate user choice.
export function recordAttempt(state, id, correct, now = Date.now()) {
  state.attempted[id] = now;
  if (!correct && !state.wrong[id]) state.wrong[id] = { addedAt: now, tag: '', note: '' };
  const entry = state.wrong[id];
  if (!entry) return;
  if (!correct) {
    entry.streak = 0;
    entry.dueAt = now;
    return;
  }
  if (entry.dueAt > now) return; // Extra drills do not advance a scheduled review twice.
  const days = [1, 3, 7, 14];
  const stage = Math.min(entry.streak || 0, days.length - 1);
  entry.streak = stage + 1;
  const due = new Date(now);
  due.setDate(due.getDate() + days[stage]);
  due.setHours(0, 0, 0, 0);
  entry.dueAt = due.getTime();
}

export function dueForReview(entry, now = Date.now()) {
  return Boolean(entry) && (!entry.dueAt || entry.dueAt <= now);
}

export function dueQuestionIds(questions, wrong, now = Date.now()) {
  const order = id => wrong[id].dueAt || wrong[id].addedAt || 0;
  return questions.map(q => q.id).filter(id => dueForReview(wrong[id], now))
    .sort((a, b) => order(a) - order(b));
}

export function filterWrongQuestions(questions, wrong, filters, hasMissedCategory, now = Date.now()) {
  const { chapter, type, tag, category, dueOnly, keyword } = filters;
  const term = keyword.trim().toLowerCase();
  return questions.filter(q => {
    const entry = wrong[q.id];
    if (!entry || (chapter !== 'all' && chapter !== q.chapterId) || (type !== 'all' && type !== q.type)) return false;
    if (dueOnly && !dueForReview(entry, now)) return false;
    if (tag !== 'all' && (entry.tag || 'untagged') !== tag) return false;
    if (category !== 'all' && !hasMissedCategory(q, category)) return false;
    if (!term) return true;
    return [q.id, q.stem, q.source, entry.note, entry.strengthening, ...(q.knowledgePoints || [])]
      .join(' ').toLowerCase().includes(term);
  }).sort((a, b) => (wrong[b.id].addedAt || 0) - (wrong[a.id].addedAt || 0));
}
