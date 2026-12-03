// GET  /api/test?id=t1      → đề (không kèm đáp án)
// POST /api/test            → nộp bài { testId, answers: {qid: given}, times: {qid: seconds} }
import { sql } from '../lib/db.js';
import { handler, readJson, send, query, fail } from '../lib/http.js';
import { requireUser, isPremium } from '../lib/auth.js';
import { Q, TESTS, isCorrect, scoreAnswers, publicQuestion } from '../lib/scoring.js';

function getTest(id, user) {
  const t = TESTS.find((x) => x.id === id);
  if (!t) throw fail(404, 'Không tìm thấy đề.');
  if (!t.free && !isPremium(user)) throw fail(402, 'Đề này dành cho gói Gia sư AI.');
  return t;
}

export default handler(async (req, res) => {
  const user = await requireUser(req);
  if (req.method === 'GET') {
    const t = getTest(query(req).id, user);
    return send(res, 200, { id: t.id, name: t.name, minutes: t.minutes, questions: t.questions.map((id) => publicQuestion(Q[id])) });
  }
  if (req.method !== 'POST') throw fail(405, 'Method not allowed');
  const b = await readJson(req);
  const t = getTest(b.testId, user);
  const given = b.answers || {}, times = b.times || {};
  const answers = t.questions.map((qid) => {
    const g = given[qid] === undefined || given[qid] === '' ? null : String(given[qid]).slice(0, 20);
    return { qid, given: g, correct: isCorrect(Q[qid], g), time: Math.max(0, Math.min(3600, Math.round(Number(times[qid]) || 0))) };
  });
  const s = scoreAnswers(answers);
  const [row] = await sql()`INSERT INTO attempts (user_id, test_id, answers, rw, math, total)
    VALUES (${user.id}, ${t.id}, ${JSON.stringify(answers)}, ${s.rw}, ${s.math}, ${s.total}) RETURNING id`;
  send(res, 200, { id: String(row.id) });
});
