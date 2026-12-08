// Cloudflare Worker: serves the Google Calendar iCal feed live, so the fridge sees changes within seconds
// instead of waiting for the GitHub sync. The secret iCal URL stays in the Worker, not in the public page.
// Env: ICS_URL (secret: the "Secret address in iCal format"), ALLOWED_ORIGIN (e.g. "https://saintdaveuk.github.io")
// Deploy: new Worker -> paste this file -> add the two variables -> put the Worker's URL in CAL_URL in js/app.js.
export default {
  async fetch(request, env) {
    const cors = { 'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN, 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' };
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (request.method !== 'GET') return new Response('GET only', { status: 405, headers: cors });
    if (request.headers.get('Origin') !== env.ALLOWED_ORIGIN) return new Response('forbidden', { status: 403, headers: cors });
    // Google can take a while to publish edits; a 10s edge cache keeps load on it tiny.
    const res = await fetch(env.ICS_URL, { cf: { cacheTtl: 10, cacheEverything: true } });
    if (!res.ok) return new Response('upstream ' + res.status, { status: 502, headers: cors });
    return new Response(res.body, { headers: Object.assign({ 'Content-Type': 'text/calendar; charset=utf-8', 'Cache-Control': 'no-store' }, cors) });
  },
};
