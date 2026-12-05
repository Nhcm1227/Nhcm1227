import crypto from 'node:crypto';
import { handle, allow, sameOrigin, readJson, ok, HttpError } from '../../_lib/http.js';
import { putDoc, Conflict } from '../../_lib/store.js';
import { normEmail, emailPath, userPath, hashPassword, setSession, publicUser } from '../../_lib/auth.js';
import { TRIAL_DAYS, DAY, TERMS_VERSION } from '../../_lib/plan.js';

export default handle(async (req, res) => {
  allow(req, 'POST');
  sameOrigin(req);
  const b = await readJson(req);
  const email = normEmail(b.email);
  const password = String(b.password || '');
  const name = String(b.name || '').trim().slice(0, 60);
  if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new HttpError(400, 'That email does not look right.');
  if (password.length < 8 || password.length > 200) throw new HttpError(400, 'Password needs at least 8 characters.');
  if (b.consent !== true) throw new HttpError(400, 'Please accept the Terms and Privacy Policy and confirm you are 16 or older.');

  const id = crypto.randomUUID();
  try {
    await putDoc(emailPath(email), { uid: id }, { create: true });
  } catch (e) {
    if (e instanceof Conflict) throw new HttpError(409, 'This email already has an account. Sign in instead.');
    throw e;
  }
  const now = Date.now();
  const { salt, hash } = hashPassword(password);
  const user = {
    id, email, name, salt, hash,
    role: 'user', banned: false, sessionVersion: 0,
    createdAt: now, lastLoginAt: now,
    trialEnds: now + TRIAL_DAYS * DAY, paidUntil: 0,
    failCount: 0, lockUntil: 0, audit: [],
    // what the person agreed to, and when (GDPR art. 7, Vietnam Decree 13 art. 11)
    consent: { terms: TERMS_VERSION, health: true, age16: true, at: now },
  };
  await putDoc(userPath(id), user, { create: true });
  setSession(req, res, user);
  ok(res, { user: publicUser(user) });
});
