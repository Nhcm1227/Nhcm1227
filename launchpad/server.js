'use strict';
// Launchpad server: accounts with email verification, shared directory, votes, messages.
// Requires Node.js 22.5+ (built-in node:sqlite).
const express = require('express');
const crypto = require('node:crypto');
const path = require('node:path');
const fs = require('node:fs');
const { DatabaseSync } = require('node:sqlite');
const nodemailer = require('nodemailer');

const PORT = +process.env.PORT || 3000;
const APP_URL = (process.env.APP_URL || `http://localhost:${PORT}`).replace(/\/$/, '');
const PROD = process.env.NODE_ENV === 'production';
const DB_FILE = process.env.DB_FILE || path.join(__dirname, 'data', 'launchpad.db');
const SMTP = process.env.SMTP_HOST
  ? { host: process.env.SMTP_HOST, port: +process.env.SMTP_PORT || 587, secure: +process.env.SMTP_PORT === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined }
  : null;
const MAIL_FROM = process.env.MAIL_FROM || 'Launchpad <no-reply@localhost>';
if (PROD && !SMTP) { console.error('SMTP_HOST is required in production so verification emails can be sent.'); process.exit(1); }
const mailer = SMTP ? nodemailer.createTransport(SMTP) : null;

const CODE_TTL = 15 * 60e3, SESSION_TTL = 30 * 864e5, RESEND_GAP = 60e3, MAX_ATTEMPTS = 5;

/* ---------- Database ---------- */
if (DB_FILE !== ':memory:') fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
const db = new DatabaseSync(DB_FILE);
db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL, pass TEXT NOT NULL,
  verified INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, profile TEXT NOT NULL DEFAULT '{}', state TEXT NOT NULL DEFAULT '{}');
CREATE TABLE IF NOT EXISTS codes(user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, purpose TEXT NOT NULL,
  hash TEXT NOT NULL, expires INTEGER NOT NULL, created INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(user_id,purpose));
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS votes(user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, item TEXT NOT NULL, PRIMARY KEY(user_id,item));
CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY, from_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  to_key TEXT NOT NULL, text TEXT NOT NULL, at INTEGER NOT NULL, delivered INTEGER NOT NULL, read INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS msg_to ON messages(to_key);`);
const q = sql => db.prepare(sql);

/* ---------- Crypto helpers ---------- */
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const hashPass = pw => { const salt = crypto.randomBytes(16); return 'scrypt$' + salt.toString('base64') + '$' + crypto.scryptSync(pw, salt, 64).toString('base64'); };
const checkPass = (pw, stored) => {
  const [, s, h] = String(stored).split('$'); if (!s || !h) return false;
  const a = crypto.scryptSync(pw, Buffer.from(s, 'base64'), 64), b = Buffer.from(h, 'base64');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};
const DUMMY = hashPass(crypto.randomBytes(8).toString('hex')); // equalises timing for unknown emails
const sixDigits = () => String(crypto.randomInt(0, 1e6)).padStart(6, '0');

/* ---------- Email ---------- */
async function sendCode(user, purpose) {
  const prev = q('SELECT created FROM codes WHERE user_id=? AND purpose=?').get(user.id, purpose);
  if (prev && Date.now() - prev.created < RESEND_GAP) return { wait: Math.ceil((RESEND_GAP - (Date.now() - prev.created)) / 1000) };
  const code = sixDigits(), now = Date.now();
  q('INSERT OR REPLACE INTO codes(user_id,purpose,hash,expires,created,attempts) VALUES(?,?,?,?,?,0)').run(user.id, purpose, sha(code), now + CODE_TTL, now);
  const link = `${APP_URL}/?${purpose}=1&email=${encodeURIComponent(user.email)}&code=${code}`;
  const subject = purpose === 'verify' ? `Your Launchpad verification code: ${code}` : `Reset your Launchpad password: ${code}`;
  const lead = purpose === 'verify' ? 'Confirm your email to activate your Launchpad account.' : 'Someone asked to reset the password for this Launchpad account. If it was not you, ignore this email.';
  const text = `Hi ${user.name},\n\n${lead}\n\nYour code: ${code}\nOr open: ${link}\n\nThe code expires in 15 minutes.\n\n— Launchpad`;
  const html = `<p>Hi ${escHtml(user.name)},</p><p>${lead}</p><p style="font-size:28px;font-weight:700;letter-spacing:4px">${code}</p><p><a href="${escHtml(link)}">${purpose === 'verify' ? 'Verify my email' : 'Reset my password'}</a></p><p>The code expires in 15 minutes.</p>`;
  if (mailer) { await mailer.sendMail({ from: MAIL_FROM, to: user.email, subject, text, html }); return {}; }
  console.log(`\n[dev mail, SMTP not configured] to ${user.email}\n${subject}\n${link}\n`);
  return { devCode: code };
}
const escHtml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function useCode(user, purpose, code) {
  const row = q('SELECT * FROM codes WHERE user_id=? AND purpose=?').get(user.id, purpose);
  if (!row || row.expires < Date.now() || row.attempts >= MAX_ATTEMPTS) return 'This code has expired. Request a new one.';
  if (sha(String(code || '').trim()) !== row.hash) {
    q('UPDATE codes SET attempts=attempts+1 WHERE user_id=? AND purpose=?').run(user.id, purpose);
    return row.attempts + 1 >= MAX_ATTEMPTS ? 'Too many wrong codes. Request a new one.' : 'That code is not right.';
  }
  q('DELETE FROM codes WHERE user_id=? AND purpose=?').run(user.id, purpose);
  return null;
}

/* ---------- App ---------- */
const app = express();
app.disable('x-powered-by');
if (process.env.TRUST_PROXY) app.set('trust proxy', 1);
app.use(express.json({ limit: '64kb' }));
app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'DENY',
    'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'" });
  // Cross-site request guard: state-changing calls must come from our own origin as JSON.
  if (req.method !== 'GET' && req.path.startsWith('/api/')) {
    const o = req.get('origin');
    let bad = false;
    if (o && o !== APP_URL) { try { bad = new URL(o).host !== req.get('host'); } catch { bad = true; } }
    if (bad) return res.status(403).json({ error: 'Bad origin' });
    if (!req.is('application/json') && req.method !== 'DELETE') return res.status(415).json({ error: 'JSON only' });
  }
  next();
});

const hits = new Map();
const limit = (max, win) => (req, res, next) => {
  const k = req.path + '|' + req.ip, now = Date.now(), h = (hits.get(k) || []).filter(t => now - t < win);
  if (h.length >= max) return res.status(429).json({ error: 'Too many attempts. Try again in a few minutes.' });
  h.push(now); hits.set(k, h); next();
};
setInterval(() => { hits.clear(); q('DELETE FROM sessions WHERE expires<?').run(Date.now()); }, 15 * 60e3).unref();

const cookieOpts = { httpOnly: true, sameSite: 'lax', secure: APP_URL.startsWith('https://'), path: '/' };
function login(res, uid) {
  const t = crypto.randomBytes(32).toString('base64url');
  q('INSERT INTO sessions VALUES(?,?,?)').run(sha(t), uid, Date.now() + SESSION_TTL);
  res.cookie('sid', t, { ...cookieOpts, maxAge: SESSION_TTL });
}
const readCookie = (req, name) => (req.get('cookie') || '').split(';').map(s => s.trim().split('=')).find(([k]) => k === name)?.[1];
function auth(req, res, next) {
  const t = readCookie(req, 'sid');
  const s = t && q('SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.expires>? AND u.verified=1').get(sha(t), Date.now());
  if (!s) return res.status(401).json({ error: 'Please sign in.' });
  req.user = s; next();
}
const pub = u => ({ id: 'u:' + u.id, email: u.email, name: u.name, profile: JSON.parse(u.profile), state: JSON.parse(u.state) });
const normEmail = e => String(e || '').trim().toLowerCase();
const okEmail = e => /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 254;
const wrap = fn => (req, res) => Promise.resolve(fn(req, res)).catch(e => { console.error(e); res.status(500).json({ error: 'Something went wrong. Please try again.' }); });

app.get('/api/health', (req, res) => res.json({ ok: true, mail: !!mailer }));

app.post('/api/auth/register', limit(10, 15 * 60e3), wrap(async (req, res) => {
  const email = normEmail(req.body.email), name = String(req.body.name || '').trim().slice(0, 80), pw = String(req.body.password || '');
  const role = ['founder', 'investor', 'talent'].includes(req.body.role) ? req.body.role : 'founder';
  if (!name) return res.status(400).json({ error: 'Enter your name.' });
  if (!okEmail(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
  if (pw.length < 8 || pw.length > 200) return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  let u = q('SELECT * FROM users WHERE email=?').get(email);
  if (u && u.verified) return res.status(409).json({ error: 'An account with this email already exists. Sign in instead.' });
  if (u) q('UPDATE users SET name=?, pass=?, profile=? WHERE id=?').run(name, hashPass(pw), JSON.stringify({ role }), u.id);
  else q('INSERT INTO users(email,name,pass,created,profile) VALUES(?,?,?,?,?)').run(email, name, hashPass(pw), Date.now(), JSON.stringify({ role }));
  u = q('SELECT * FROM users WHERE email=?').get(email);
  const r = await sendCode(u, 'verify');
  res.json({ ok: true, email, ...r });
}));

app.post('/api/auth/resend', limit(6, 15 * 60e3), wrap(async (req, res) => {
  const u = q('SELECT * FROM users WHERE email=? AND verified=0').get(normEmail(req.body.email));
  if (!u) return res.json({ ok: true });
  const r = await sendCode(u, 'verify');
  if (r.wait) return res.status(429).json({ error: `Wait ${r.wait}s before asking for another code.` });
  res.json({ ok: true, ...r });
}));

app.post('/api/auth/verify', limit(20, 15 * 60e3), (req, res) => {
  const u = q('SELECT * FROM users WHERE email=?').get(normEmail(req.body.email));
  if (!u) return res.status(400).json({ error: 'That code is not right.' });
  if (!u.verified) { const err = useCode(u, 'verify', req.body.code); if (err) return res.status(400).json({ error: err }); q('UPDATE users SET verified=1 WHERE id=?').run(u.id); }
  else return res.status(400).json({ error: 'This email is already verified. Sign in.' });
  login(res, u.id);
  res.json({ user: pub(q('SELECT * FROM users WHERE id=?').get(u.id)) });
});

app.post('/api/auth/login', limit(10, 15 * 60e3), wrap(async (req, res) => {
  const u = q('SELECT * FROM users WHERE email=?').get(normEmail(req.body.email));
  const good = checkPass(String(req.body.password || ''), u ? u.pass : DUMMY);
  if (!u || !good) return res.status(401).json({ error: 'Email or password is incorrect.' });
  if (!u.verified) { const r = await sendCode(u, 'verify'); return res.status(403).json({ error: 'Verify your email first. We sent you a code.', needVerify: true, email: u.email, devCode: r.devCode }); }
  login(res, u.id);
  res.json({ user: pub(u) });
}));

app.post('/api/auth/logout', (req, res) => {
  const t = readCookie(req, 'sid'); if (t) q('DELETE FROM sessions WHERE token=?').run(sha(t));
  res.clearCookie('sid', cookieOpts); res.json({ ok: true });
});

app.post('/api/auth/forgot', limit(6, 15 * 60e3), wrap(async (req, res) => {
  const u = q('SELECT * FROM users WHERE email=? AND verified=1').get(normEmail(req.body.email));
  let r = {};
  if (u) r = await sendCode(u, 'reset');
  // Same answer whether or not the account exists.
  res.json({ ok: true, devCode: r.devCode });
}));

app.post('/api/auth/reset', limit(10, 15 * 60e3), (req, res) => {
  const u = q('SELECT * FROM users WHERE email=? AND verified=1').get(normEmail(req.body.email));
  const pw = String(req.body.password || '');
  if (pw.length < 8 || pw.length > 200) return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  if (!u) return res.status(400).json({ error: 'That code is not right.' });
  const err = useCode(u, 'reset', req.body.code); if (err) return res.status(400).json({ error: err });
  q('UPDATE users SET pass=? WHERE id=?').run(hashPass(pw), u.id);
  q('DELETE FROM sessions WHERE user_id=?').run(u.id);
  login(res, u.id);
  res.json({ user: pub(u) });
});

app.get('/api/me', auth, (req, res) => res.json({ user: pub(req.user) }));
app.put('/api/me/profile', auth, (req, res) => {
  const p = req.body.profile; if (!p || typeof p !== 'object') return res.status(400).json({ error: 'Bad profile' });
  const name = String(req.body.name || req.user.name).trim().slice(0, 80) || req.user.name;
  q('UPDATE users SET profile=?, name=? WHERE id=?').run(JSON.stringify(p).slice(0, 20000), name, req.user.id);
  res.json({ ok: true });
});
app.put('/api/me/state', auth, (req, res) => {
  const s = JSON.stringify(req.body.state || {}); if (s.length > 40000) return res.status(413).json({ error: 'Too much data' });
  q('UPDATE users SET state=? WHERE id=?').run(s, req.user.id); res.json({ ok: true });
});
app.delete('/api/me', auth, (req, res) => {
  q('DELETE FROM users WHERE id=?').run(req.user.id); res.clearCookie('sid', cookieOpts); res.json({ ok: true });
});

app.get('/api/directory', auth, (req, res) => {
  const members = q("SELECT id,name,profile,created FROM users WHERE verified=1").all()
    .map(u => ({ id: 'u:' + u.id, name: u.name, created: u.created, profile: JSON.parse(u.profile) }))
    .filter(m => m.profile.public !== false);
  const votes = Object.fromEntries(q('SELECT item, COUNT(*) n FROM votes GROUP BY item').all().map(r => [r.item, r.n]));
  const mine = q('SELECT item FROM votes WHERE user_id=?').all(req.user.id).map(r => r.item);
  res.json({ members, votes, mine });
});
app.post('/api/votes/:item', auth, (req, res) => {
  const item = String(req.params.item).slice(0, 40);
  const had = q('SELECT 1 FROM votes WHERE user_id=? AND item=?').get(req.user.id, item);
  if (had) q('DELETE FROM votes WHERE user_id=? AND item=?').run(req.user.id, item);
  else q('INSERT INTO votes VALUES(?,?)').run(req.user.id, item);
  res.json({ on: !had, n: q('SELECT COUNT(*) n FROM votes WHERE item=?').get(item).n });
});

app.get('/api/messages', auth, (req, res) => {
  const me = 'u:' + req.user.id;
  const rows = q('SELECT m.*, u.name from_name FROM messages m JOIN users u ON u.id=m.from_id WHERE m.from_id=? OR m.to_key=? ORDER BY m.at').all(req.user.id, me);
  res.json({ messages: rows.map(r => ({ id: r.id, mine: r.from_id === req.user.id, other: r.from_id === req.user.id ? r.to_key : 'u:' + r.from_id,
    otherName: r.from_id === req.user.id ? null : r.from_name, text: r.text, at: r.at, delivered: !!r.delivered, read: !!r.read })) });
});
app.post('/api/messages', auth, limit(60, 60 * 60e3), (req, res) => {
  const to = String(req.body.to || '').slice(0, 40), text = String(req.body.text || '').trim().slice(0, 4000);
  if (!to || !text) return res.status(400).json({ error: 'Write a message first.' });
  const m = /^u:(\d+)$/.exec(to);
  if (m && +m[1] === req.user.id) return res.status(400).json({ error: 'You cannot message yourself.' });
  const delivered = m ? !!q('SELECT 1 FROM users WHERE id=? AND verified=1').get(+m[1]) : false;
  if (m && !delivered) return res.status(404).json({ error: 'That member no longer exists.' });
  q('INSERT INTO messages(from_id,to_key,text,at,delivered) VALUES(?,?,?,?,?)').run(req.user.id, to, text, Date.now(), delivered ? 1 : 0);
  res.json({ ok: true, delivered });
});
app.post('/api/messages/read', auth, (req, res) => {
  const m = /^u:(\d+)$/.exec(String(req.body.with || ''));
  if (m) q('UPDATE messages SET read=1 WHERE to_key=? AND from_id=?').run('u:' + req.user.id, +m[1]);
  res.json({ ok: true });
});

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
app.use(express.static(path.join(__dirname, 'public'), { index: 'index.html', maxAge: PROD ? '1h' : 0 }));

if (require.main === module) app.listen(PORT, () => console.log(`Launchpad on ${APP_URL}${mailer ? '' : '  (dev mode: emails print here, SMTP not configured)'}`));
module.exports = app;
