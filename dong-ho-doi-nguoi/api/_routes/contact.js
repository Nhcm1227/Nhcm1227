// Support, complaints, refund and privacy requests. Stored privately; read on /admin.
import crypto from 'node:crypto';
import { handle, allow, sameOrigin, readJson, ok, HttpError } from '../_lib/http.js';
import { putDoc } from '../_lib/store.js';
import { currentUser } from '../_lib/auth.js';

const TOPICS = ['support', 'refund', 'privacy', 'complaint', 'other'];

export default handle(async (req, res) => {
  allow(req, 'POST');
  sameOrigin(req);
  const b = await readJson(req);
  const email = String(b.email || '').trim().toLowerCase().slice(0, 200);
  const message = String(b.message || '').trim().slice(0, 4000);
  const topic = TOPICS.includes(b.topic) ? b.topic : 'other';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new HttpError(400, 'Add an email so we can reply.');
  if (message.length < 10) throw new HttpError(400, 'Tell us a little more (10 characters or more).');
  const u = await currentUser(req);
  const id = `${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
  await putDoc(`contact/${id}.json`, { id, email, topic, message, uid: u ? u.id : null, at: Date.now(), status: 'open' }, { create: true });
  ok(res, { ok: true, ticket: id });
});
