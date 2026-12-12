import { questionTypesFor } from './quiz.mjs';
import { restorePractice } from './practice.mjs';
import { mockProfile, mockTypeCounts } from './mock-exams.mjs';

export const STORAGE_KEY = 'hit_studyhub_state_v2';

export const RECOVERY_KEY = STORAGE_KEY + '_recovery';
const legacyKey = 'hit_control_bank_state_v1';
const emptyState = () => ({ activeSubjectId: 'auto_control', bySubject: {} });

function readState(raw) {
  if (raw == null) return emptyState();
  const data = parseBackup(raw);
  if (!data.bySubject) return { activeSubjectId: 'auto_control', bySubject: { auto_control: data } };
  return { activeSubjectId: data.activeSubjectId || 'auto_control', bySubject: data.bySubject };
}

export function loadAllState(storage) {
  return readState(storage.getItem(STORAGE_KEY) ?? storage.getItem(legacyKey));
}

// An invalid or inaccessible save must never be replaced by an empty startup state.
// Keep the last observed value to detect an intervening write from another tab.
export function openProgress(getStorage) {
  let storage, previous, raw;
  const progress = {
    state: emptyState(), error: '', recovery: null, archive: null,
    commit(next, restoring = false) {
      if (progress.recovery !== null && !restoring) return false;
      try {
        if (!storage || previous === undefined) throw new Error('Storage unavailable');
        if (storage.getItem(STORAGE_KEY) !== previous) {
          progress.error = 'conflict';
          return false;
        }
        const serialized = JSON.stringify(next);
        if (progress.recovery !== null && restoring) {
          // A failed archive or restore leaves the old primary record in place.
          storage.setItem(RECOVERY_KEY, progress.recovery);
          progress.archive = progress.recovery;
        }
        if (previous !== serialized) storage.setItem(STORAGE_KEY, serialized);
        previous = serialized;
        progress.state = next;
        progress.error = '';
        progress.recovery = null;
        return true;
      } catch {
        progress.error = 'write';
        return false;
      }
    },
  };
  try {
    storage = getStorage();
    previous = storage.getItem(STORAGE_KEY);
    raw = previous ?? storage.getItem(legacyKey);
    progress.archive = storage.getItem(RECOVERY_KEY) ?? null;
  } catch {
    previous = undefined;
    progress.error = 'read';
    return progress;
  }
  try {
    progress.state = readState(raw);
  } catch {
    progress.error = 'invalid';
    progress.recovery = raw;
  }
  return progress;
}

export function getDefaultBuilderPrefs(activeSubject, BANK) {
  const excluded = new Set(activeSubject?.defaultExcludedChapters || ['ch7', 'ch9']);
  return {
    selChapters: BANK.chapters.map(c => c.id).filter(id => !excluded.has(id)),
    typeCounts: Object.fromEntries(questionTypesFor(activeSubject?.id).map(type => [
      type, mockTypeCounts(mockProfile(activeSubject?.id))[type] || 0,
    ])),
    orderMode: 'by_type',
    bigCalcLoad: 'all',
    ansSrc: 'all',
    srcCat: 'all',
    diff: 'all',
    pool: 'all',
  };
}

export function isPlainRecord(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

const validKey = key => key && !['__proto__', 'prototype', 'constructor'].includes(key);
const timestamp = n => Number.isSafeInteger(n) && n >= 0 && n <= 8.64e15;
const strings = items => Array.isArray(items) && items.every(item => typeof item === 'string');
const optional = (value, validate) => value === undefined || validate(value);

function validMap(value, check) {
  return isPlainRecord(value) && Object.entries(value).every(([key, item]) => validKey(key) && check(item));
}

function validPractice(value) {
  return isPlainRecord(value) && strings(value.ids) && value.ids.length > 0
    && value.ids.every(validKey) && new Set(value.ids).size === value.ids.length
    && typeof value.title === 'string' && timestamp(value.idx) && value.idx < value.ids.length
    && timestamp(value.seconds) && typeof value.paused === 'boolean'
    && optional(value.checklistDrafts, drafts => validMap(drafts, strings))
    && validMap(value.selectedOpt, item => typeof item === 'string' && /^[A-Z]$/.test(item))
    && validMap(value.selfCheck, item => ['correct', 'wrong'].includes(item))
    && ['revealed', 'peeked', 'flagged'].every(key => validMap(value[key], item => typeof item === 'boolean'))
    && (value.paper == null || (isPlainRecord(value.paper)
      && optional(value.paper.minutes, Number.isFinite)
      && validMap(value.paper.points, item => item === null || Number.isFinite(item))));
}

function validSubject(value) {
  if (!isPlainRecord(value)) return false;
  const validators = {
    mastered: n => n === true || timestamp(n),
    attempted: timestamp,
    drafts: item => typeof item === 'string',
    wrong: item => isPlainRecord(item) && optional(item.addedAt, timestamp) && optional(item.dueAt, timestamp)
      && optional(item.streak, n => Number.isInteger(n) && n >= 0 && n <= 4)
      && ['tag', 'note', 'strengthening'].every(key => optional(item[key], field => typeof field === 'string')),
    scoringReviews: item => isPlainRecord(item)
      && ((strings(item.assessed) && strings(item.passed) && item.passed.every(text => item.assessed.includes(text)))
        || (Number.isFinite(item.earned) && !('assessed' in item) && !('passed' in item))),
  };
  if (!Object.keys(validators).some(key => key in value) && !isPlainRecord(value.builderPrefs) && !value.practice) return false;
  if (Object.entries(validators).some(([name, check]) => !optional(value[name], map => validMap(map, check)))) return false;
  const prefs = value.builderPrefs;
  if (prefs != null && (!isPlainRecord(prefs) || !optional(prefs.selChapters, strings)
    || !optional(prefs.srcCat, src => typeof src === 'string' || strings(src))
    || !optional(prefs.typeCounts, counts => validMap(counts, n => timestamp(n)
      || (typeof n === 'string' && /^\d+$/.test(n)))))) return false;
  return value.practice == null || validPractice(value.practice);
}

function parseBackup(text) {
  const data = JSON.parse(text);
  if (!isPlainRecord(data)) throw new Error('Invalid backup root');
  if (data.bySubject !== undefined) {
    if (!validMap(data.bySubject, validSubject) || !Object.keys(data.bySubject).length) throw new Error('Invalid subject state');
  } else if (!validSubject(data)) {
    throw new Error('Invalid progress data');
  }
  return data;
}

// Old, single-subject exports have no subject id. Match their question ids to the
// installed banks before showing the preview, so importing a control-theory backup
// from another subject never replaces the wrong progress.
function backupSections(parsed, currentId, banks) {
  if (!banks) return parsed.bySubject || { [currentId]: parsed };
  const idsBySubject = Object.entries(banks).map(([sid, bank]) =>
    [sid, new Set(bank.questions.map(q => q.id))]);
  const sections = {};
  for (const [sid, data] of Object.entries(parsed.bySubject || { [currentId]: parsed })) {
    const keys = ['wrong', 'mastered', 'drafts', 'attempted', 'scoringReviews']
      .flatMap(key => Object.keys(data[key] || {})).concat(data.practice?.ids || []);
    let choices = idsBySubject;
    for (const id of keys) {
      const owners = idsBySubject.filter(([, ids]) => ids.has(id));
      if (owners.length) choices = choices.filter(item => owners.includes(item));
    }
    const target = !parsed.bySubject && choices.length === 1 ? choices[0][0] : sid;
    if (!choices.some(([id]) => id === target)) throw new Error('Inconsistent backup subject');
    sections[target] = data;
  }
  return sections;
}

export function importBackup(text, rootState, subject, bank, banks) {
  const imported = backupSections(parseBackup(text), subject.id, banks);
  const candidate = {
    activeSubjectId: subject.id,
    bySubject: { ...rootState.bySubject, ...imported },
  };
  // Normalize only the fresh copy, never an untouched subject shared with rootState.
  if (imported[subject.id]) ensureSubjectState(candidate, subject.id, subject, bank);
  return candidate;
}

function normalizeBuilderPrefs(rawPrefs, activeSubject, BANK) {
  const defaults = getDefaultBuilderPrefs(activeSubject, BANK);
  const raw = isPlainRecord(rawPrefs) ? rawPrefs : {};
  const prefs = { ...defaults, ...raw };
  const validChapterIds = new Set(BANK.chapters.map(c => c.id));
  prefs.selChapters = Array.isArray(raw.selChapters)
    ? [...new Set(raw.selChapters.filter(id => validChapterIds.has(id)))]
    : defaults.selChapters;

  const rawCounts = isPlainRecord(raw.typeCounts) ? raw.typeCounts : {};
  prefs.typeCounts = Object.fromEntries(questionTypesFor(activeSubject?.id).map(t => [
    t,
    Math.min(9999, Math.max(0, parseInt(rawCounts[t] ?? defaults.typeCounts[t], 10) || 0)),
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
  if (prefs.diff !== 'all' && !BANK.questions.some(q => String(q.difficulty) === prefs.diff)) prefs.diff = 'all';
  const validSourceCategories = new Set(BANK.questions.map(q => q.sourceCategory || '本科真题'));
  if (Array.isArray(prefs.srcCat)) {
    prefs.srcCat = [...new Set(prefs.srcCat.filter(value => validSourceCategories.has(value)))];
    if (!prefs.srcCat.length) prefs.srcCat = 'all';
  } else if (prefs.srcCat !== 'all' && !validSourceCategories.has(prefs.srcCat)) {
    prefs.srcCat = 'all';
  }
  return prefs;
}

export function ensureSubjectState(rootState, sid, activeSubject, BANK) {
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

