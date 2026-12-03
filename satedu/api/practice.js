// GET  /api/practice?domain=alg   → câu hỏi luyện theo dạng (không kèm đáp án)
// POST /api/practice              → kiểm tra 1 câu { qid, given, time } → { correct, answer, explain }
import { sql } from '../lib/db.js';
import { handler, readJson, send, query, fail } from '../lib/http.js';
import { requireUser, isPremium } from '../lib/auth.js';
import { Q, QUESTIONS, FREE_QIDS, isCorrect, publicQuestion } from '../lib/scoring.js';

export default handler(async (req, res) => {
  const user = await requireUser(req);
  const pro = isPremium(user);
  if (req.method === 'GET') {
    const d = query(req).domain;
    const all = QUESTIONS.filter((q) => q.domain === d);
    const list = all.filter((q) => pro || FREE_QIDS.has(q.id));
    return send(res, 200, { total: all.length, questions: list.map(publicQuestion) });
  }
  if (req.method !== 'POST') throw fail(405, 'Method not allowed');
  const b = await readJson(req);
  const q = Q[b.qid];
  if (!q) throw fail(404, 'Không tìm thấy câu hỏi.');
  if (!pro && !FREE_QIDS.has(q.id)) throw fail(402, 'Câu này dành cho gói Gia sư AI.');
  const given = b.given === undefined || b.given === null ? null : String(b.given).slice(0, 20);
  const correct = isCorrect(q, given);
  const time = Math.max(0, Math.min(3600, Math.round(Number(b.time) || 0)));
  await sql()`INSERT INTO practice_answers (user_id, qid, given, correct, time_s) VALUES (${user.id}, ${q.id}, ${given}, ${correct}, ${time})`;
  send(res, 200, { correct, answer: q.answer, explain: q.explain });
});
