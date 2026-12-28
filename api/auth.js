// Passes sign-in requests to Neon Auth, so its cookies belong to this site.
// A plain rewrite fails: Neon refuses the forwarded hostname that a rewrite adds.
const BASE = process.env.AUTH_UPSTREAM || 'https://ep-misty-breeze-bgts5vfq.neonauth.c-9.eu-central-1.aws.neon.tech/neondb/auth';
const OPEN = { 'get-session': 'GET', 'token/anonymous': 'GET', 'sign-up/email': 'POST', 'sign-in/email': 'POST', 'sign-out': 'POST', 'request-password-reset': 'POST', 'reset-password': 'POST' };
module.exports = async (req, res) => {
  const path = new URL(req.url, 'http://x').pathname.replace(/^\/api\/auth\/?/, '') || String([].concat(req.query?.p || '')[0]);
  res.setHeader('Cache-Control', 'no-store');
  if (OPEN[path] !== req.method) return res.status(404).json({ message: 'Not found' });
  const headers = { accept: 'application/json' };
  for (const h of ['cookie', 'origin', 'user-agent']) if (req.headers[h]) headers[h] = req.headers[h];
  if (req.headers['x-real-ip']) headers['x-forwarded-for'] = req.headers['x-real-ip'];
  const opt = { method: req.method, headers, redirect: 'manual', signal: AbortSignal.timeout(15000) };
  if (req.method === 'POST') { headers['content-type'] = 'application/json'; opt.body = JSON.stringify(req.body || {}); }
  try {
    const r = await fetch(BASE + '/' + path, opt), text = await r.text(), jwt = r.headers.get('set-auth-jwt');
    const cookies = r.headers.getSetCookie().map(c => c.replace(/;\s*(domain=[^;]*|partitioned)/gi, '').replace(/samesite=none/i, 'SameSite=Lax'));
    if (cookies.length) res.setHeader('Set-Cookie', cookies);
    if (jwt) res.setHeader('set-auth-jwt', jwt);
    res.setHeader('Content-Type', 'application/json'); res.status(r.status).send(text || 'null');
  } catch { res.status(502).json({ message: 'Sign-in is not answering. Try again in a moment.' }); }
};
