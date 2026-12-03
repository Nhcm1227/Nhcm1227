import { handle, allow, ok } from '../_lib/http.js';
import { currentUser, publicUser } from '../_lib/auth.js';
import { methods } from '../_lib/pay.js';
import { PRICE, PACKS } from '../_lib/plan.js';

export default handle(async (req, res) => {
  allow(req, 'GET');
  const u = await currentUser(req);
  const ads = process.env.ADSENSE_CLIENT ? { client: process.env.ADSENSE_CLIENT, slot: process.env.ADSENSE_SLOT || '' } : null;
  ok(res, { user: u ? publicUser(u) : null, pay: methods(), price: PRICE, packs: PACKS, ads, now: Date.now() });
});
