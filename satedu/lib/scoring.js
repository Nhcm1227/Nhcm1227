import { QUESTIONS, TESTS } from './questions.js';

export const Q = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));
export { QUESTIONS, TESTS };
export const FREE_QIDS = new Set(TESTS.filter((t) => t.free).flatMap((t) => t.questions));

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const scale = (p) => clamp(Math.round((200 + 600 * Math.pow(clamp(p, 0, 1), 0.92)) / 10) * 10, 200, 800);

export function isCorrect(q, given) {
  if (given === null || given === undefined || given === '') return false;
  if (q.type === 'spr') {
    const s = String(given).trim().replace(',', '.');
    let v;
    if (/^-?\d+\/\d+$/.test(s)) { const [a, b] = s.split('/'); v = Number(a) / Number(b); } else v = Number(s);
    return Number.isFinite(v) && Math.abs(v - q.answer) < 1e-6;
  }
  return Number(given) === q.answer;
}

export function scoreAnswers(answers) {
  const acc = { rw: { got: 0, max: 0 }, math: { got: 0, max: 0 } };
  answers.forEach((a) => {
    const q = Q[a.qid]; if (!q) return;
    const w = 1 + 0.25 * (q.diff - 1);
    acc[q.section].max += w; if (a.correct) acc[q.section].got += w;
  });
  const rw = acc.rw.max ? scale(acc.rw.got / acc.rw.max) : null;
  const math = acc.math.max ? scale(acc.math.got / acc.math.max) : null;
  return { rw, math, total: rw !== null && math !== null ? rw + math : null };
}

// Câu hỏi gửi cho trình duyệt khi đang làm bài: KHÔNG có đáp án và lời giải.
export const publicQuestion = ({ answer, explain, ...rest }) => rest;
export const meta = ({ id, section, domain, diff }) => ({ id, section, domain, diff });
