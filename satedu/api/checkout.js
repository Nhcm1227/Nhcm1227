// POST /api/checkout { plan }  → tạo đơn hàng + mã QR chuyển khoản (SePay / VietQR)
// GET  /api/checkout?code=...  → trạng thái đơn (trình duyệt hỏi lại vài giây một lần)
import crypto from 'node:crypto';
import { sql } from '../lib/db.js';
import { handler, readJson, send, query, fail } from '../lib/http.js';
import { requireUser } from '../lib/auth.js';
import { PLANS } from '../lib/plans.js';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // bỏ ký tự dễ nhầm (0/O, 1/I)
const newCode = () => 'SED' + Array.from(crypto.randomBytes(8), (b) => ALPHABET[b % ALPHABET.length]).join('');

export default handler(async (req, res) => {
  const user = await requireUser(req);
  const db = sql();

  if (req.method === 'GET') {
    const code = String(query(req).code || '');
    const [o] = await db`SELECT o.status, o.plan, u.premium_until FROM orders o JOIN users u ON u.id = o.user_id
      WHERE o.code = ${code} AND o.user_id = ${user.id}`;
    if (!o) throw fail(404, 'Không tìm thấy đơn hàng.');
    return send(res, 200, { status: o.status, premiumUntil: o.premium_until ? new Date(o.premium_until).getTime() : null });
  }
  if (req.method !== 'POST') throw fail(405, 'Method not allowed');

  const { plan } = await readJson(req);
  const p = PLANS[plan];
  if (!p) throw fail(400, 'Gói không hợp lệ.');
  const acc = process.env.SEPAY_BANK_ACCOUNT, bank = process.env.SEPAY_BANK_NAME;
  if (!acc || !bank) throw fail(503, 'Thanh toán đang được cấu hình, vui lòng quay lại sau.');

  // Dùng lại đơn đang chờ của cùng gói trong 24h để học sinh không bị tạo nhiều mã.
  let [o] = await db`SELECT code, amount FROM orders WHERE user_id = ${user.id} AND plan = ${plan} AND status = 'pending'
    AND created_at > now() - interval '24 hours' ORDER BY created_at DESC LIMIT 1`;
  if (!o) [o] = await db`INSERT INTO orders (code, user_id, plan, amount) VALUES (${newCode()}, ${user.id}, ${plan}, ${p.amount}) RETURNING code, amount`;

  const qrUrl = `https://qr.sepay.vn/img?acc=${encodeURIComponent(acc)}&bank=${encodeURIComponent(bank)}&amount=${o.amount}&des=${o.code}`;
  send(res, 200, {
    code: o.code, amount: o.amount, plan: p.name, qrUrl,
    bank: { name: bank, account: acc, holder: process.env.SEPAY_ACCOUNT_HOLDER || '' },
  });
});
