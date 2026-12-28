// The secure door between Afterglow and n8n. It runs on the server, so the webhook key never reaches the browser.
// No packages needed. Node.js 18 or newer. Used by server.cjs, and by Vercel through `handler` (see INTEGRATION.md).
const fs = require('node:fs'), path = require('node:path');

// ---------- Settings ----------
// Real environment variables win. A .env file next to this file fills in what is missing.
function readEnv(file = path.join(__dirname, '.env')) {
  let text; try { text = fs.readFileSync(file, 'utf8'); } catch { return {}; }
  const out = {};
  for (const row of text.replace(/^\uFEFF/, '').split(/\r?\n/)) { const m = /^\s*([A-Z][A-Z0-9_]*)\s*=\s*(.*?)\s*$/.exec(row); if (m) out[m[1]] = m[2].replace(/^(["'])(.*)\1$/, '$2'); }
  return out;
}

// path in n8n, longest wait, requests per minute for one visitor, minutes to remember an answer
const ROUTES = {
  search: { seconds: 40, perMinute: 30, minutes: 30, fields: ['query', 'type', 'limit', 'offset', 'country', 'language'] },
  video: { seconds: 40, perMinute: 10, minutes: 60, fields: ['title', 'artist', 'featuredArtists', 'album', 'durationMs', 'durationSeconds', 'country', 'limit'] },
  lyrics: { seconds: 45, perMinute: 20, minutes: 0, fields: ['title', 'artist', 'album', 'durationMs', 'durationSeconds', 'lrclibId', 'offsetMs'] },
  artist: { seconds: 75, perMinute: 15, minutes: 60, fields: ['artist', 'artistId', 'type', 'limit', 'offset', 'detail'] },
  album: { seconds: 75, perMinute: 15, minutes: 60, fields: ['album', 'artist', 'albumId', 'releaseId', 'detail'] },
  song: { seconds: 95, perMinute: 10, minutes: 0, fields: ['title', 'artist', 'featuredArtists', 'album', 'albumId', 'recordingId', 'isrc', 'durationMs', 'durationSeconds', 'country', 'include'] },
  recommendations: { seconds: 75, perMinute: 6, minutes: 0, fields: ['consent', 'favoriteArtists', 'genres', 'recent', 'likes', 'skips', 'library', 'shelves', 'limit'] }
};
const MAX_BODY = 64 * 1024, MAX_ANSWER = 4 * 1024 * 1024, HEADERS = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' };
const oops = (status, code, message, more) => Object.assign(new Error(message), { status, code, more });

function createProxy(options = {}) {
  const env = { ...readEnv(options.envFile), ...process.env, ...options.env }, base = String(env.N8N_WEBHOOK_BASE || '').trim().replace(/\/+$/, ''), key = String(env.N8N_WEBHOOK_KEY || '').trim();
  const allowed = String(env.AFTERGLOW_ALLOWED_ORIGINS || '').split(',').map(s => s.trim().replace(/\/+$/, '')).filter(Boolean), onVercel = !!env.VERCEL, send = options.fetch || globalThis.fetch;
  // The address is fixed here. Nothing a visitor sends can change where a request goes.
  let ready = false; try { const u = new URL(base); ready = u.protocol === 'https:' || ['127.0.0.1', 'localhost'].includes(u.hostname); } catch { /* not set */ }
  const memory = new Map(), running = new Map(), visits = new Map();

  function slowDown(who, name, now = Date.now()) {
    const id = name + '|' + who, recent = (visits.get(id) || []).filter(t => now - t < 60000);
    if (recent.length >= ROUTES[name].perMinute) throw oops(429, 'too_many_requests', 'That was a lot of requests. Wait a moment and try again.', { retryAfter: Math.ceil((60000 - (now - recent[0])) / 1000) });
    recent.push(now); visits.set(id, recent); if (visits.size > 5000) for (const [k, v] of visits) if (now - v[v.length - 1] > 60000) visits.delete(k);
  }
  async function toN8n(name, method, body, seconds) {
    if (!ready || (name !== 'health' && !key)) throw oops(503, 'not_configured', 'Music discovery is not set up yet.');
    let res, text;
    try {
      res = await send(`${base}/afterglow-${name}`, { method, redirect: 'error', signal: AbortSignal.timeout(seconds * 1000), headers: { Accept: 'application/json', ...(body && { 'Content-Type': 'application/json' }), ...(key && { 'X-Afterglow-Key': key }) }, body: body && JSON.stringify(body) });
      text = await res.text();
    } catch (error) { throw /abort|timeout/i.test(error.name) ? oops(504, 'timeout', 'Music discovery took too long. Try again.') : oops(502, 'unreachable', 'Music discovery cannot be reached right now.'); }
    if (text.length > MAX_ANSWER) throw oops(502, 'bad_answer', 'Music discovery sent an answer that could not be read.');
    // These come from n8n itself, not from a workflow. The reason goes to your own log, never to visitors.
    if (res.status === 401 || res.status === 403) { console.error(`Afterglow proxy: n8n refused the key for "${name}". Check N8N_WEBHOOK_KEY.`); throw oops(502, 'not_configured', 'Music discovery is not set up yet.'); }
    let data; try { data = JSON.parse(text); } catch { data = null; }
    if (res.status === 404 && typeof data?.success !== 'boolean') { console.error(`Afterglow proxy: n8n has no published workflow for "${name}".`); throw oops(502, 'not_published', 'This part of music discovery is not switched on yet.'); }
    if (typeof data?.success !== 'boolean') { console.error(`Afterglow proxy: unexpected answer for "${name}" (${res.status}).`); throw oops(502, 'bad_answer', 'Music discovery had a problem. Try again.'); }
    return { status: res.status, data };
  }
  // The same question at the same moment is asked once. Lyrics and personal requests are never remembered.
  async function ask(name, body) {
    const route = ROUTES[name], id = name + JSON.stringify(body), kept = memory.get(id);
    if (kept && kept.until > Date.now()) return kept.answer; if (kept) memory.delete(id);
    if (running.has(id)) return running.get(id);
    const job = toN8n(name, 'POST', body, route.seconds).then(answer => {
      const problem = answer.data.provider && !['ok', 'lrclib'].includes(answer.data.provider.status ?? answer.data.provider) || Object.values(answer.data.providers || {}).some(s => ['rate_limited', 'timeout', 'unreachable', 'error'].includes(s)); // a source was down: ask again next time
      if (route.minutes && answer.status === 200 && answer.data.success && !problem) { memory.set(id, { answer, until: Date.now() + route.minutes * 60000 }); if (memory.size > 200) memory.delete(memory.keys().next().value); }
      return answer;
    }).finally(() => running.delete(id));
    running.set(id, job); return job;
  }
  function clean(name, body) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw oops(400, 'invalid_request', 'Send a JSON object.');
    const out = {}; for (const f of ROUTES[name].fields) if (body[f] !== undefined) out[f] = body[f];
    if (typeof out.query === 'string' && out.query.length > 120) throw oops(400, 'invalid_request', 'Search text can be up to 120 characters.');
    return out;
  }
  async function readBody(req) {
    if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) throw oops(415, 'invalid_request', 'Send JSON.');
    if (req.body !== undefined) { const b = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; if (JSON.stringify(b ?? null).length > MAX_BODY) throw oops(413, 'too_large', 'That is too much text.'); return b; } // Vercel reads it first
    let size = 0; const parts = []; for await (const part of req) { size += part.length; if (size > MAX_BODY) throw oops(413, 'too_large', 'That is too much text.'); parts.push(part); }
    return JSON.parse(Buffer.concat(parts).toString('utf8'));
  }
  const visitor = req => (onVercel && String(req.headers['x-real-ip'] || '').trim()) || req.socket?.remoteAddress || 'unknown';

  // Answers one request. `name` is the last part of the address: search, song, health...
  async function handle(req, res, name) {
    const reply = (status, body, more = {}) => { res.writeHead(status, { ...HEADERS, ...more }); res.end(JSON.stringify(body)); };
    try {
      if (name === 'health') { if (req.method !== 'GET') throw oops(405, 'wrong_method', 'Use GET.'); const r = await toN8n('health', 'GET', null, 10); return reply(200, { ...r.data, configured: !!key }); }
      if (!Object.hasOwn(ROUTES, name)) throw oops(404, 'not_found', 'There is nothing here.');
      if (req.method !== 'POST') throw oops(405, 'wrong_method', 'Use POST.');
      let body; try { body = await readBody(req); } catch (error) { throw error.status ? error : oops(400, 'invalid_request', 'That could not be read.'); }
      const wanted = clean(name, body); slowDown(visitor(req), name); const answer = await ask(name, wanted); return reply(answer.status, answer.data);
    } catch (error) {
      if (res.headersSent) { res.destroy?.(); return; }
      if (!error.status) console.error('Afterglow proxy:', error.message);
      reply(error.status || 500, { success: false, error: { code: error.code && error.status ? error.code : 'server_error', message: error.status ? error.message : 'Something went wrong.' } }, { ...(error.more && { 'Retry-After': String(error.more.retryAfter) }), ...(error.status === 413 && { Connection: 'close' }) });
    }
  }
  // For a public website (Vercel): also checks which site is asking.
  async function handler(req, res) {
    const { origin } = req.headers, site = req.headers['sec-fetch-site'], own = origin && origin === `https://${req.headers['x-forwarded-host'] || req.headers.host}`;
    const from = !!origin && (own || allowed.includes(origin)), cors = from && !own ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {};
    for (const h in cors) res.setHeader(h, cors[h]);
    if (req.method === 'OPTIONS') { res.writeHead(from ? 204 : 403, from ? { 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Content-Type, X-Afterglow', 'Access-Control-Max-Age': '600' } : {}); return res.end(); }
    if ((origin && !from) || (req.method === 'POST' && (!from || req.headers['x-afterglow'] !== '1')) || (site && !['same-origin', 'none'].includes(site) && !from)) { res.writeHead(403, HEADERS); return res.end(JSON.stringify({ success: false, error: { code: 'not_allowed', message: 'Not allowed from another site.' } })); }
    return handle(req, res, new URL(req.url, 'http://x').pathname.replace(/\/+$/, '').split('/').pop());
  }
  return { handle, handler, ready: () => ready && !!key };
}

let shared; const proxy = () => shared ||= createProxy();
module.exports = { createProxy, handle: (...a) => proxy().handle(...a), handler: (...a) => proxy().handler(...a), readEnv };
