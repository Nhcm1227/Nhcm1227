// POST /api/auth  { action: 'register' | 'login' | 'google' | 'logout', ... }
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { sql, ready } from '../lib/db.js';
import { handler, readJson, send, fail } from '../lib/http.js';
import { hashPassword, verifyPassword, createSession, destroySession } from '../lib/auth.js';

const GOOGLE_JWKS = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default handler(async (req, res) => {
  if (req.method !== 'POST') throw fail(405, 'Method not allowed');
  await ready();
  const body = await readJson(req);
  const db = sql();

  if (body.action === 'logout') { await destroySession(req, res); return send(res, 200, { ok: true }); }

  if (body.action === 'register') {
    const email = String(body.email || '').trim().toLowerCase();
    const name = String(body.name || '').trim().slice(0, 80);
    const password = String(body.password || '');
    if (!EMAIL_RE.test(email)) throw fail(400, 'Email không hợp lệ.');
    if (!name) throw fail(400, 'Vui lòng nhập tên.');
    if (password.length < 8) throw fail(400, 'Mật khẩu cần ít nhất 8 ký tự.');
    const exists = await db`SELECT id FROM users WHERE email = ${email}`;
    if (exists.length) throw fail(409, 'Email này đã có tài khoản. Hãy đăng nhập.');
    const hash = await hashPassword(password);
    const [u] = await db`INSERT INTO users (email, name, password_hash) VALUES (${email}, ${name}, ${hash}) RETURNING id`;
    await createSession(res, u.id);
    return send(res, 200, { ok: true });
  }

  if (body.action === 'login') {
    const email = String(body.email || '').trim().toLowerCase();
    const [u] = await db`SELECT id, password_hash FROM users WHERE email = ${email}`;
    if (!u || !(await verifyPassword(String(body.password || ''), u.password_hash))) {
      throw fail(401, u && !u.password_hash ? 'Tài khoản này đăng nhập bằng Google.' : 'Email hoặc mật khẩu không đúng.');
    }
    await createSession(res, u.id);
    return send(res, 200, { ok: true });
  }

  if (body.action === 'google') {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) throw fail(503, 'Đăng nhập Google chưa được cấu hình.');
    let payload;
    try {
      ({ payload } = await jwtVerify(String(body.credential || ''), GOOGLE_JWKS, {
        issuer: ['https://accounts.google.com', 'accounts.google.com'], audience: clientId,
      }));
    } catch { throw fail(401, 'Đăng nhập Google không hợp lệ, vui lòng thử lại.'); }
    if (!payload.email || !payload.email_verified) throw fail(401, 'Email Google chưa được xác minh.');
    const email = payload.email.toLowerCase();
    let [u] = await db`SELECT id FROM users WHERE google_sub = ${payload.sub}`;
    if (!u) {
      [u] = await db`UPDATE users SET google_sub = ${payload.sub} WHERE email = ${email} AND google_sub IS NULL RETURNING id`;
    }
    if (!u) {
      [u] = await db`INSERT INTO users (email, name, google_sub) VALUES (${email}, ${String(payload.name || email.split('@')[0]).slice(0, 80)}, ${payload.sub}) RETURNING id`;
    }
    await createSession(res, u.id);
    return send(res, 200, { ok: true });
  }

  throw fail(400, 'Yêu cầu không hợp lệ.');
});
