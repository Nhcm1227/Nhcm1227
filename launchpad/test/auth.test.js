'use strict';
process.env.DB_FILE = ':memory:';
delete process.env.SMTP_HOST;
const test = require('node:test');
const assert = require('node:assert');
const app = require('../server.js');

let server, base;
test.before(() => new Promise(r => { server = app.listen(0, () => { base = `http://127.0.0.1:${server.address().port}`; r(); }); }));
test.after(() => server.close());

// Tiny client that keeps its own session cookie.
function client() {
  let cookie = '';
  return async (method, path, body) => {
    const res = await fetch(base + path, { method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { cookie } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const sc = res.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
    return { status: res.status, body: await res.json().catch(() => ({})) };
  };
}

test('sign up, verify by email code, then use the app', async () => {
  const c = client();
  let r = await c('POST', '/api/auth/register', { name: 'An Nguyen', email: 'An@Example.com', password: 'short', role: 'founder' });
  assert.equal(r.status, 400, 'rejects short passwords');
  r = await c('POST', '/api/auth/register', { name: 'An Nguyen', email: 'An@Example.com', password: 'correct horse', role: 'founder' });
  assert.equal(r.status, 200); assert.equal(r.body.email, 'an@example.com'); assert.match(r.body.devCode, /^\d{6}$/);
  const code = r.body.devCode;

  r = await c('POST', '/api/auth/login', { email: 'an@example.com', password: 'correct horse' });
  assert.equal(r.status, 403, 'unverified accounts cannot sign in'); assert.equal(r.body.needVerify, true);
  assert.equal((await c('GET', '/api/me')).status, 401);

  r = await c('POST', '/api/auth/verify', { email: 'an@example.com', code: '000000' === code ? '111111' : '000000' });
  assert.equal(r.status, 400, 'wrong code rejected');
  // The login attempt above issued a fresh code only if the resend gap passed; the original is still valid.
  r = await c('POST', '/api/auth/verify', { email: 'an@example.com', code });
  assert.equal(r.status, 200); assert.equal(r.body.user.name, 'An Nguyen');
  assert.equal((await c('GET', '/api/me')).status, 200, 'verified user has a session');

  r = await c('POST', '/api/auth/register', { name: 'X', email: 'an@example.com', password: 'another pass', role: 'founder' });
  assert.equal(r.status, 409, 'cannot re-register a verified email');

  await c('POST', '/api/auth/logout', {});
  assert.equal((await c('GET', '/api/me')).status, 401);
  assert.equal((await c('POST', '/api/auth/login', { email: 'an@example.com', password: 'wrong password' })).status, 401);
  assert.equal((await c('POST', '/api/auth/login', { email: 'an@example.com', password: 'correct horse' })).status, 200);
});

test('codes lock after five wrong attempts', async () => {
  const c = client();
  const r = await c('POST', '/api/auth/register', { name: 'B', email: 'b@example.com', password: 'password123', role: 'talent' });
  const wrong = r.body.devCode === '123456' ? '654321' : '123456';
  for (let i = 0; i < 5; i++) await c('POST', '/api/auth/verify', { email: 'b@example.com', code: wrong });
  const last = await c('POST', '/api/auth/verify', { email: 'b@example.com', code: r.body.devCode });
  assert.equal(last.status, 400, 'right code refused once locked');
});

test('password reset by email code', async () => {
  const c = client();
  const reg = await c('POST', '/api/auth/register', { name: 'C', email: 'c@example.com', password: 'password123', role: 'investor' });
  await c('POST', '/api/auth/verify', { email: 'c@example.com', code: reg.body.devCode });
  const unknown = await c('POST', '/api/auth/forgot', { email: 'nobody@example.com' });
  assert.equal(unknown.status, 200, 'same answer for unknown emails'); assert.equal(unknown.body.devCode, undefined);
  const f = await c('POST', '/api/auth/forgot', { email: 'c@example.com' });
  assert.match(f.body.devCode, /^\d{6}$/);
  const r = await c('POST', '/api/auth/reset', { email: 'c@example.com', code: f.body.devCode, password: 'brand new pass' });
  assert.equal(r.status, 200);
  assert.equal((await c('POST', '/api/auth/login', { email: 'c@example.com', password: 'password123' })).status, 401);
  assert.equal((await c('POST', '/api/auth/login', { email: 'c@example.com', password: 'brand new pass' })).status, 200);
});

test('members appear in the directory and can message each other', async () => {
  const a = client(), b = client();
  const ra = await a('POST', '/api/auth/register', { name: 'Founder D', email: 'd@example.com', password: 'password123', role: 'founder' });
  const ua = (await a('POST', '/api/auth/verify', { email: 'd@example.com', code: ra.body.devCode })).body.user;
  const rb = await b('POST', '/api/auth/register', { name: 'Angel E', email: 'e@example.com', password: 'password123', role: 'investor' });
  const ub = (await b('POST', '/api/auth/verify', { email: 'e@example.com', code: rb.body.devCode })).body.user;
  await a('PUT', '/api/me/profile', { name: 'Founder D', profile: { role: 'founder', st: { name: 'D Labs' } } });

  const dir = (await b('GET', '/api/directory')).body;
  assert.ok(dir.members.some(m => m.id === ua.id && m.profile.st.name === 'D Labs'));

  let r = await b('POST', '/api/messages', { to: ua.id, text: 'Hi, can I see your deck?' });
  assert.equal(r.body.delivered, true);
  r = await b('POST', '/api/messages', { to: 'lua', text: 'Hello sample' });
  assert.equal(r.body.delivered, false, 'sample profiles are not delivered');
  const inbox = (await a('GET', '/api/messages')).body.messages;
  assert.equal(inbox.length, 1); assert.equal(inbox[0].other, ub.id); assert.equal(inbox[0].read, false);
  await a('POST', '/api/messages/read', { with: ub.id });
  assert.equal((await a('GET', '/api/messages')).body.messages[0].read, true);

  r = await b('POST', '/api/votes/' + encodeURIComponent(ua.id), {}); assert.deepEqual(r.body, { on: true, n: 1 });
  r = await b('POST', '/api/votes/' + encodeURIComponent(ua.id), {}); assert.deepEqual(r.body, { on: false, n: 0 });
});

test('rejects cross-site writes and non-JSON bodies', async () => {
  const r1 = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' }, body: '{}' });
  assert.equal(r1.status, 403);
  const r2 = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: 'x' });
  assert.equal(r2.status, 415);
});
