// Readers have independent chapter, quiz and draft storage. They never become
// a question-bank ID. The picker stays mounted beneath the reader, including
// on Android, so dismissing a course returns to the same selection and the
// bank timer stays suspended.
const courses = [
  { id: 'tm', name: '理论力学 F', units: '5 章', lines: '从画受力图到虚位移', examples: 22, papers: 8 },
  { id: 'ph', name: '大学物理 B2', units: '4 篇', lines: '振动波动、光学、热学与量子', examples: 31, papers: 19 }
];
export const courseHomes = courses.map(({ id, name }) => ['assets/' + id + 'study/index.html', name]);

export function courseChoices() {
  const rows = courses.map(({ id, name, units, lines, examples, papers }, n) => {
    const [url] = courseHomes[n];
    return `<article class="course-choice" data-course-choice="${id}">
      <div class="subject-card-head"><h4>${name}</h4><span>${units} · ${examples} 组例题</span></div>
      <p>${lines}</p>
      <div class="course-links">
        <a class="enter-course" href="${url}" aria-label="进入${name}">进入课程 <span aria-hidden="true">→</span></a>
        <a href="${url}#learn" aria-label="${name} 从零学或续看">从零学</a>
        <a href="${url}#plan" aria-label="${name} 每日安排">每日安排</a>
        <a href="${url}#mock" aria-label="${name} ${papers} 题整卷训练">整卷</a>
      </div>
    </article>`;
  });
  return `<div class="course-choices" role="group" aria-label="独立课程">${rows.join('')}</div>`;
}
