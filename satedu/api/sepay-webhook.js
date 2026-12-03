// POST /api/sepay-webhook — SePay gọi vào đây khi tài khoản ngân hàng nhận được tiền.
// Cấu hình trong SePay: URL = https://<tên-miền>/api/sepay-webhook, xác thực "API Key" = SEPAY_API_KEY.
import { sql, ready } from '../lib/db.js';
import { handler, readJson, send, fail } from '../lib/http.js';
import { PLANS } from '../lib/plans.js';
import crypto from 'node:crypto';

function authorized(req) {
  const key = process.env.SEPAY_API_KEY;
  if (!key) return false;
  const h = String(req.headers.authorization || '').trim();
  const m = h.match(/^(?:apikey|bearer)\s+(.+)$/i);
  if (!m) return false;
  const a = Buffer.from(m[1]), b = Buffer.from(key);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export default handler(async (req, res) => {
  if (req.method !== 'POST') throw fail(405, 'Method not allowed');
  if (!authorized(req)) throw fail(401, 'Unauthorized');
  await ready();
  const tx = await readJson(req, { requireJsonType: false });
  const db = sql();

  if (tx.transferType && tx.transferType !== 'in') return send(res, 200, { success: true });
  const sepayId = String(tx.id ?? '');
  if (!sepayId) throw fail(400, 'Missing id');

  const text = `${tx.code || ''} ${tx.content || ''} ${tx.description || ''}`;
  const code = (text.match(/SED[A-Z0-9]{8}/i) || [''])[0].toUpperCase() || null;
  const amount = Number(tx.transferAmount) || 0;

  // Ghi nhận giao dịch; nếu SePay gửi lại cùng giao dịch thì bỏ qua (chống cộng gói hai lần).
  const inserted = await db`INSERT INTO payments (sepay_id, order_code, amount, content, raw)
    VALUES (${sepayId}, ${code}, ${amount}, ${String(tx.content || '').slice(0, 500)}, ${JSON.stringify(tx)})
    ON CONFLICT (sepay_id) DO NOTHING RETURNING id`;
  if (!inserted.length || !code) return send(res, 200, { success: true });

  const [order] = await db`SELECT * FROM orders WHERE code = ${code}`;
  if (!order || order.status !== 'pending') return send(res, 200, { success: true });
  if (amount < order.amount) {
    await db`UPDATE orders SET status = 'underpaid' WHERE id = ${order.id} AND status = 'pending'`;
    console.warn('Đơn chuyển thiếu tiền', code, amount, order.amount);
    return send(res, 200, { success: true });
  }
  const days = PLANS[order.plan]?.days || 30;
  // Câu lệnh có điều kiện status = 'pending' đảm bảo chỉ một lần cộng thời hạn.
  const paid = await db`UPDATE orders SET status = 'paid', paid_at = now() WHERE id = ${order.id} AND status = 'pending' RETURNING id`;
  if (paid.length) {
    await db`UPDATE users SET premium_until = GREATEST(COALESCE(premium_until, now()), now()) + make_interval(days => ${days})
      WHERE id = ${order.user_id}`;
  }
  send(res, 200, { success: true });
});
