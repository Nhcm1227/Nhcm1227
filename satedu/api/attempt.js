// GET /api/attempt?id=123 → xem lại bài đã nộp (kèm đáp án, lời giải). Chỉ chủ bài làm mới xem được.
import { sql } from '../lib/db.js';
import { handler, send, query, fail } from '../lib/http.js';
import { requireUser } from '../lib/auth.js';
import { Q, TESTS } from '../lib/scoring.js';

export default handler(async (req, res) => {
  const user = await requireUser(req);
  const id = Number(query(req).id);
  if (!Number.isInteger(id)) throw fail(404, 'Không tìm thấy bài làm.');
  const [a] = await sql()`SELECT * FROM attempts WHERE id = ${id} AND user_id = ${user.id}`;
  if (!a) throw fail(404, 'Không tìm thấy bài làm.');
  const t = TESTS.find((x) => x.id === a.test_id);
  send(res, 200, {
    id: String(a.id), name: t ? t.name : a.test_id, date: new Date(a.created_at).getTime(),
    scores: { rw: a.rw, math: a.math, total: a.total },
    items: a.answers.map((x) => ({ ...Q[x.qid], given: x.given, correct: x.correct, time: x.time })),
  });
});
