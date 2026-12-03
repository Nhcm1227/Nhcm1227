// GET /api/me  → dữ liệu khởi động cho ứng dụng (người dùng, gói, lịch sử, danh sách đề)
// PUT /api/me  → cập nhật hồ sơ mục tiêu
import { sql, ready } from '../lib/db.js';
import { handler, readJson, send, fail } from '../lib/http.js';
import { currentUser, requireUser, isPremium } from '../lib/auth.js';
import { QUESTIONS, TESTS, FREE_QIDS, meta } from '../lib/scoring.js';

const PROFILE = (db, id) => db`SELECT id, email, name, target, to_char(exam_date, 'YYYY-MM-DD') AS exam_date, baseline,
  premium_until, created_at, (google_sub IS NOT NULL) AS has_google FROM users WHERE id = ${id}`;

export default handler(async (req, res) => {
  await ready();
  const db = sql();

  if (req.method === 'PUT') {
    const u = await requireUser(req);
    const b = await readJson(req);
    const name = String(b.name || u.name).trim().slice(0, 80) || u.name;
    const target = Math.min(1600, Math.max(400, Number(b.target) || 1400));
    const examDate = /^\d{4}-\d{2}-\d{2}$/.test(b.examDate || '') ? b.examDate : null;
    const baseline = b.baseline ? Math.min(1600, Math.max(400, Number(b.baseline))) : null;
    await db`UPDATE users SET name = ${name}, target = ${target}, exam_date = ${examDate}, baseline = ${baseline} WHERE id = ${u.id}`;
    return send(res, 200, { ok: true });
  }
  if (req.method !== 'GET') throw fail(405, 'Method not allowed');

  const base = {
    config: { googleClientId: process.env.GOOGLE_CLIENT_ID || null },
    tests: TESTS.map((t) => ({ id: t.id, name: t.name, free: t.free, minutes: t.minutes, count: t.questions.length })),
    meta: QUESTIONS.map((q) => ({ ...meta(q), free: FREE_QIDS.has(q.id) })),
  };
  const cu = await currentUser(req);
  if (!cu) return send(res, 200, { ...base, user: null, attempts: [] });

  const [p] = await PROFILE(db, cu.id);
  const tests = await db`SELECT id, test_id, answers, rw, math, total, created_at FROM attempts WHERE user_id = ${cu.id} ORDER BY created_at DESC LIMIT 200`;
  const practice = await db`SELECT qid, correct, time_s, created_at FROM practice_answers WHERE user_id = ${cu.id} ORDER BY created_at DESC LIMIT 1000`;
  const names = Object.fromEntries(TESTS.map((t) => [t.id, t.name]));

  const attempts = tests.map((a) => ({
    id: String(a.id), testId: a.test_id, name: names[a.test_id] || a.test_id, date: new Date(a.created_at).getTime(),
    answers: a.answers.map((x) => ({ qid: x.qid, correct: x.correct, time: x.time })),
    scores: { rw: a.rw, math: a.math, total: a.total },
  }));
  // Gom các câu luyện theo dạng thành từng "buổi luyện" theo ngày.
  const byDay = {};
  practice.forEach((r) => {
    const d = new Date(r.created_at); const key = d.toISOString().slice(0, 10);
    (byDay[key] ||= { id: 'p' + key, testId: null, name: 'Luyện theo dạng', date: d.getTime(), answers: [], scores: { total: null } })
      .answers.push({ qid: r.qid, correct: r.correct, time: r.time_s });
  });
  attempts.push(...Object.values(byDay));
  attempts.sort((a, b) => a.date - b.date);

  send(res, 200, {
    ...base,
    user: {
      name: p.name, email: p.email, target: p.target, examDate: p.exam_date, baseline: p.baseline,
      createdAt: new Date(p.created_at).getTime(), hasGoogle: p.has_google,
      premium: isPremium(p), premiumUntil: p.premium_until ? new Date(p.premium_until).getTime() : null,
    },
    attempts,
  });
});
