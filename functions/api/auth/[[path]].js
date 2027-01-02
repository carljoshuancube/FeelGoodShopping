// Same rules as api/auth.js, written for Cloudflare Pages.
const BASE = 'https://ep-misty-breeze-bgts5vfq.neonauth.c-9.eu-central-1.aws.neon.tech/neondb/auth';
const OPEN = { 'get-session': 'GET', 'token/anonymous': 'GET', 'sign-up/email': 'POST', 'sign-in/email': 'POST', 'sign-out': 'POST', 'request-password-reset': 'POST', 'reset-password': 'POST' };
const json = (o, status) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
export async function onRequest({ request, params, env }) {
  const path = [].concat(params.path || []).join('/');
  if (!Object.hasOwn(OPEN, path) || OPEN[path] !== request.method) return json({ message: 'Not found' }, 404);
  const headers = { accept: 'application/json' };
  for (const h of ['cookie', 'origin', 'user-agent']) if (request.headers.get(h)) headers[h] = request.headers.get(h);
  const ip = request.headers.get('cf-connecting-ip'); if (ip) headers['x-forwarded-for'] = ip;
  const opt = { method: request.method, headers, redirect: 'manual', signal: AbortSignal.timeout(15000) };
  if (request.method === 'POST') { headers['content-type'] = 'application/json'; opt.body = (await request.text()) || '{}'; }
  try {
    const r = await fetch((env.AUTH_UPSTREAM || BASE) + '/' + path, opt), text = await r.text(), jwt = r.headers.get('set-auth-jwt');
    const out = new Headers({ 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    for (const c of r.headers.getSetCookie()) out.append('Set-Cookie', c.replace(/;\s*(domain=[^;]*|partitioned)/gi, '').replace(/samesite=none/i, 'SameSite=Lax'));
    if (jwt) out.set('set-auth-jwt', jwt);
    return new Response(text || 'null', { status: r.status, headers: out });
  } catch { return json({ message: 'Sign-in is not answering. Try again in a moment.' }, 502); }
}
