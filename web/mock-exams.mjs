import { shuffle } from './quiz.mjs';

const section = (type, scores, chapters = [], types = [type]) => ({
  type, types, scores, chapters,
});
const emLong = ['计算分析题', '作图与设计题'];
const psAnalysis = ['简答题', '作图与设计题'];
const shortcuts = (objective, big, scratch) => ({ objective, big, scratch });

const profiles = {
  auto_control: {
    label: '自控标准模考', summary: '10 选择 + 6 大题',
    sections: [section('选择题', Array(10).fill(null)), section('计算分析题', Array(4).fill(null)),
      section('作图与设计题', Array(2).fill(null))],
    ...shortcuts({ 选择题: 15, 填空题: 10 }, { 计算分析题: 4, 作图与设计题: 2 }, '传递函数、关键步骤或自测结论'),
  },
  electric_machines: {
    label: '电机学期末模考', summary: '15 判断 + 10 选择 + 6 大题',
    evidence: '参考哈工大（深圳）2025 秋回忆卷。120 分钟，100 分。大题覆盖变压器、直流、绕组、感应和同步电机。第 7 章留作专项。',
    chapterFocus: [
      '空载与短路试验常连成大题。先判试验侧，再区分串联励磁模型和并联导纳模型。',
      '先把铭牌线量换成相量，再判同名端和联结组。并列运行还要核对电压比、短路阻抗和相位。',
      '先判发电或电动，再写电枢电流和电势方程。额定轴端转矩与电磁转矩分开计算。',
      '按槽数、极数和相数确定槽电角度与每极每相槽数。单线圈电势与相绕组电势分开求。',
      '先列气隙功率、转子铜耗和轴功率，再计算转矩、转差率和效率。串阻起动需判断是否超过最优电阻。',
      '凸极机计算先用交轴电抗确定电势方向，再把直交轴电抗差的影响沿电势方向补回。',
      '实验和特种电机单独练习。深圳 2025 秋回忆卷的大题结构未单列本章。',
    ],
    minutes: 120,
    sections: [section('判断题', Array(15).fill(1)), section('选择题', Array(10).fill(1.5)),
      section('计算分析题', [12, 12, 14, 6, 12, 14], [['ch1', 'ch2'], ['ch3'], ['ch4'], ['ch4'], ['ch5'], ['ch6']], emLong)],
    ...shortcuts({ 判断题: 15, 选择题: 10 }, { 计算分析题: 5, 作图与设计题: 1 }, '每相等效参数、功率流向或相量关系'),
  },
  power_system_analysis: {
    label: '电分期末模考', summary: '6 选择 + 6 填空 + 6 分析 + 3 计算',
    evidence: '参考哈工大（深圳）2025 秋回忆卷。120 分钟，100 分。多空原题按独立作答单元改编，模考分值为选 12、填 14、分析 44、计算 30。',
    chapterFocus: [
      '三绕组变压器先核对每对短路试验的容量口径，再从三对等值量拆分各绕组参数。',
      '潮流题常把算法选择与节点导纳矩阵分开考。开断支路后减去原贡献，低压高电阻网络优先考虑完整牛顿法。',
      '区分一次调频有差、二次调频改给定。计算时满载机组在增负荷方向无上调余量，调节系数须折到同一系统基准。',
      '三相短路先完成容量和电压基准换算；同步机分析题要说明 Park 变换后哪些耦合成为常系数。',
      '先按变压器接线及接地方式画零序网，再按故障类型接序网。故障点电流与线路首端电流分开算。',
      '静态稳定看小扰动回复，暂态稳定看大扰动后的同步。进入减速区与转速回到同步值是两个时刻。',
    ],
    minutes: 120,
    sections: [section('选择题', Array(6).fill(2)), section('填空题', [2, 1, 1, 3, 3, 4]),
      section('简答题', [6, 8, 8, 8, 8, 6], [['ch3'], ['ch6'], ['ch4'], ['ch3'], ['ch3'], ['ch5']], psAnalysis),
      section('计算分析题', [6, 8, 16], [['ch3'], ['ch2'], ['ch5']])],
    ...shortcuts({ 选择题: 6, 填空题: 6 }, { 简答题: 4, 计算分析题: 3, 作图与设计题: 1 }, '标幺基准、潮流方程、序网连接或关键步骤'),
  },
};

const shenzhen2024 = {
  electric_machines: {
    ...profiles.electric_machines,
    label: '电机学 · 深圳 2024 秋卷型',
    summary: '10 判断 + 10 选择 + 6 大题',
    evidence: '参考深圳 2024 秋回忆卷，判断 10 分、选择 20 分、大题 70 分。大题分题赋分采用本应用练习配比。',
    sections: [section('判断题', Array(10).fill(1)), section('选择题', Array(10).fill(2)),
      profiles.electric_machines.sections[2]],
  },
  power_system_analysis: {
    ...profiles.power_system_analysis,
    label: '电分 · 深圳 2024 秋卷型',
    summary: '5 选择 + 3 填空组 + 5 分析 + 4 计算',
    evidence: '参考深圳 2024 秋回忆卷及补充解析，选择 10 分、填空 10 分、分析 36 分、计算 44 分。填空按练习配分组卷。',
    sections: [section('选择题', Array(5).fill(2)), section('填空题', [3, 1, 6]),
      section('简答题', [9, 6, 8, 6, 7], [['ch6'], ['ch3'], ['ch3'], ['ch5'], ['ch2']], psAnalysis),
      section('计算分析题', [7, 8, 13, 16], [['ch1'], ['ch4'], ['ch5'], ['ch5']])],
  },
};

export function mockProfile(subjectId, year = 2025) {
  return (year === 2024 && shenzhen2024[subjectId]) || profiles[subjectId] || profiles.auto_control;
}

export function mockTypeCounts(profile) {
  return Object.fromEntries(profile.sections.map(({ type, scores }) => [type, scores.length]));
}

// Match constrained slots before flexible ones, allowing earlier matches to move.
// This avoids losing a complete paper when multiple sections share a question type.
export function assembleMock(profile, questions, chapterIds) {
  const selected = new Set(chapterIds);
  const available = shuffle(questions.filter(q => selected.has(q.chapterId)
    && !q.mockExcluded && (!q.needsFigure || q.figureImg)));
  const slots = profile.sections.flatMap(part => part.scores.map((points, index) => ({
    type: part.type, points,
    chapters: part.chapters[index],
    pool: available.filter(q => part.types.includes(q.type)
      && (!part.chapters[index] || part.chapters[index].includes(q.chapterId))),
  })));
  const used = new Map();
  const assigned = [];
  function assign(index, visited) {
    for (const question of slots[index].pool) {
      const group = question.mockGroup || question.id;
      if (visited.has(group)) continue;
      visited.add(group);
      if (!used.has(group) || assign(used.get(group), visited)) {
        used.set(group, index);
        assigned[index] = question.id;
        return true;
      }
    }
    return false;
  }
  for (const { index } of slots.map((slot, index) => ({ index, size: slot.pool.length })).sort((a, b) => a.size - b.size)) {
    if (!assign(index, new Set())) {
      const slot = slots[index];
      return { error: `题库暂不足以组满：${slot.type}${slot.chapters ? `（${slot.chapters.join(' / ')}）` : ''}。` };
    }
  }
  return { ids: assigned, points: Object.fromEntries(assigned.map((id, i) => [id, slots[i].points])) };
}
