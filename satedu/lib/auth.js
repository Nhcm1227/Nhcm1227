import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { sql, ready } from './db.js';
import { parseCookies, fail } from './http.js';

const scrypt = promisify(crypto.scrypt);
const COOKIE = 'sid';
const MAX_AGE = 30 * 24 * 3600; // 30 ngày

export async function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(pw, salt, 64);
  return `scrypt:${salt.toString('hex')}:${key.toString('hex')}`;
}

export async function verifyPassword(pw, stored) {
  if (!stored) return false;
  const [, saltHex, keyHex] = stored.split(':');
  const key = await scrypt(pw, Buffer.from(saltHex, 'hex'), 64);
  const expected = Buffer.from(keyHex, 'hex');
  return expected.length === key.length && crypto.timingSafeEqual(expected, key);
}

const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

export async function createSession(res, userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  await sql()`INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (${sha(token)}, ${userId}, now() + interval '30 days')`;
  const secure = process.env.NODE_ENV === 'production' || process.env.VERCEL ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${MAX_AGE}${secure}`);
}

export async function destroySession(req, res) {
  const token = parseCookies(req)[COOKIE];
  if (token) await sql()`DELETE FROM sessions WHERE token_hash = ${sha(token)}`;
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

export async function currentUser(req) {
  await ready();
  const token = parseCookies(req)[COOKIE];
  if (!token) return null;
  const rows = await sql()`SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ${sha(token)} AND s.expires_at > now()`;
  return rows[0] || null;
}

export async function requireUser(req) {
  const u = await currentUser(req);
  if (!u) throw fail(401, 'Bạn cần đăng nhập.');
  return u;
}

export const isPremium = (u) => !!(u && u.premium_until && new Date(u.premium_until) > new Date());
