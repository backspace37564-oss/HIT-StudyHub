export function openSubject(registry, banks, id, fallback) {
  const subject = registry.find(item => item.id === id && item.status === 'ready') || registry[0];
  const bank = banks[subject?.id] || fallback || { chapters: [], questions: [], meta: {} };
  return {
    subject, bank,
    chapterMap: Object.fromEntries(bank.chapters.map(chapter => [chapter.id, chapter])),
    questionMap: Object.fromEntries(bank.questions.map(question => [question.id, question])),
  };
}

export function validateBank(bank) {
  const chapterIds = new Set(bank.chapters.map(chapter => chapter.id));
  const questionIds = new Set(bank.questions.map(question => question.id));
  if (chapterIds.size !== bank.chapters.length || questionIds.size !== bank.questions.length) {
    throw new Error('Duplicate chapter or question ID');
  }
  for (const question of bank.questions) {
    if (!question.id || !chapterIds.has(question.chapterId)) {
      throw new Error(`Invalid chapter or ID for question ${question.id}`);
    }
  }
}
