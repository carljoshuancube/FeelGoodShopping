// /api/data/* -> Neon Data API
import { relay, tail } from '../../_lib/relay.js';
const TO = 'https://ep-misty-breeze-bgts5vfq.apirest.c-9.eu-central-1.aws.neon.tech/neondb/rest/v1/';
export async function onRequest({ request, params }) {
  const r = await relay(request, TO + tail(params.path) + new URL(request.url).search), out = new Response(r.body, r);
  out.headers.set('Cache-Control', 'no-store'); return out;
}
