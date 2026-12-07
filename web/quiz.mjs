export const QUESTION_TYPES = ['选择题', '填空题', '简答题', '计算分析题', '作图与设计题'];
export function questionTypesFor(subjectId) {
  return subjectId === 'electric_machines' ? ['判断题', ...QUESTION_TYPES] : QUESTION_TYPES;
}
export const BIG_TYPES = new Set(['计算分析题', '作图与设计题', '简答题']);

export function selectedSourceCategories(prefs) {
  const value = prefs?.srcCat;
  if (Array.isArray(value)) return [...new Set(value.filter(item => typeof item === 'string' && item && item !== 'all'))];
  return typeof value === 'string' && value && value !== 'all' ? [value] : [];
}

export function getEligiblePoolForType(questions, prefs, state, typeName) {
  const selChSet = new Set(prefs.selChapters);
  return questions.filter(q => {
    if (q.type !== typeName) return false;
    if (!selChSet.has(q.chapterId)) return false;
    const sourceCategories = selectedSourceCategories(prefs);
    if (sourceCategories.length && !sourceCategories.includes(q.sourceCategory || '本科真题')) return false;
    if (prefs.ansSrc !== 'all' && (q.answerSourceType || 'original') !== prefs.ansSrc) return false;
    if (prefs.diff !== 'all' && String(q.difficulty) !== prefs.diff) return false;
    if (prefs.pool === 'wrong_only' && !state.wrong[q.id]) return false;
    if (prefs.bigCalcLoad !== 'all' && BIG_TYPES.has(q.type)) {
      if (q.calcLoad !== prefs.bigCalcLoad) return false;
    }
    return true;
  });
}

export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function pickFromPool(pool, count, poolMode, state) {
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

export function matchesKnowledgePoint(q, name, guide) {
  const names = [name, ...(guide?.points?.[name]?.aliases || [])];
  const normalize = value => value.toLowerCase().replace(/\s+/g, '').replace(/梅森/g, '梅逊');
  const terms = names.map(normalize);
  const stem = normalize(q.stem);
  return terms.some(term => stem.includes(term) || (q.knowledgePoints || []).some(label => {
    const tag = normalize(label);
    return tag && (tag.includes(term) || term.includes(tag));
  }));
}

export function filterChapterQuestions(questions, ui, state, guide) {
  const kw = ui.chSearch.trim().toLowerCase();
  return questions.filter(q => {
    if (q.chapterId !== ui.activeChapterId) return false;
    if (ui.activeKp && !matchesKnowledgePoint(q, ui.activeKp, guide)) return false;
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

