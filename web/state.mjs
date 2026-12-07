import { questionTypesFor } from './quiz.mjs';
import { mockProfile, mockTypeCounts } from './mock-exams.mjs';

export const STORAGE_KEY = 'hit_studyhub_state_v2';

export function loadAllState(storage) {
  try {
    const raw = storage.getItem(STORAGE_KEY) || storage.getItem('hit_control_bank_state_v1');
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

function validateSubjectStateShape(value) {
  if (!isPlainRecord(value)) throw new Error('Invalid subject state');
  for (const key of ['mastered', 'wrong', 'drafts', 'scoringReviews']) {
    if (value[key] !== undefined && !isPlainRecord(value[key])) throw new Error(`Invalid ${key} state`);
  }
  if (value.builderPrefs !== undefined && !isPlainRecord(value.builderPrefs)) {
    throw new Error('Invalid builder preferences');
  }
}

export function importBackup(text, rootState, subject, bank) {
  const parsed = JSON.parse(text);
  if (!isPlainRecord(parsed)) throw new Error('Invalid backup root');
  if (parsed.bySubject !== undefined) {
    if (!isPlainRecord(parsed.bySubject)) throw new Error('Invalid subject state');
    Object.values(parsed.bySubject).forEach(validateSubjectStateShape);
    const candidate = { activeSubjectId: subject.id, bySubject: parsed.bySubject };
    ensureSubjectState(candidate, subject.id, subject, bank);
    return candidate;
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
        builderPrefs: parsed.builderPrefs || getDefaultBuilderPrefs(subject, bank),
      },
    },
  };
  ensureSubjectState(candidate, subject.id, subject, bank);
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
  if (!isPlainRecord(s.wrong)) s.wrong = {};
  if (!isPlainRecord(s.drafts)) s.drafts = {};
  if (!isPlainRecord(s.scoringReviews)) s.scoringReviews = {};
  s.builderPrefs = normalizeBuilderPrefs(s.builderPrefs, activeSubject, BANK);
  return s;
}

