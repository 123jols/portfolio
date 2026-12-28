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
  lyrics: { seconds: 45, perMinute: 20, minutes: 0, fields: ['title', 'artist', 'album', 'durationMs', 'durationSeconds', 'lrclibId', 'offsetMs'] },
  artist: { seconds: 75, perMinute: 15, minutes: 60, fields: ['artist', 'artistId', 'type', 'limit', 'offset', 'detail'] },
  album: { seconds: 75, perMinute: 15, minutes: 60, fields: ['album', 'artist', 'albumId', 'releaseId', 'detail'] },
  song: { seconds: 95, perMinute: 10, minutes: 0, fields: ['title', 'artist', 'featuredArtists', 'album', 'albumId', 'recordingId', 'isrc', 'durationMs', 'durationSeconds', 'country', 'include'] },
  video: { seconds: 40, perMinute: 10, minutes: 60, fields: ['title', 'artist', 'featuredArtists', 'album', 'durationMs', 'durationSeconds', 'country', 'limit'] }, // facts about official videos, for the visible player
  recommendations: { seconds: 75, perMinute: 6, minutes: 0, fields: ['consent', 'favoriteArtists', 'genres', 'recent', 'likes', 'skips', 'library', 'shelves', 'limit'] },
  playable: { seconds: 8, perMinute: 20, minutes: 360, fields: ['query', 'title', 'artist'] }, // answered right here, not by n8n
  charts: { seconds: 10, perMinute: 10, minutes: 360, fields: ['country'] } // Apple's public list of most played songs, also answered here
};
const MAX_BODY = 64 * 1024, MAX_ANSWER = 4 * 1024 * 1024, HEADERS = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' };
const oops = (status, code, message, more) => Object.assign(new Error(message), { status, code, more });

// ---------- Music that may be played ----------
// Netlabel releases on the Internet Archive: collections run by labels, each with a Creative Commons licence. Only facts and addresses
// pass through here, the sound goes straight from the Archive to the listener. Why this source: docs/PLAYBACK.md.
const ARCHIVE = 'https://archive.org/', NOT_ORIGINAL = /\b(re-?mix(e[sd])?|rmx|bootleg|mash-?ups?|covers?( of| version)?|tribute|dj[ -]?(mix|set)|mixtape|continuous mix|podcast|compilation|various( artists)?|v\.?\/?a\.?|sampler)\b/i, ADULT = /\b(erotic|porn\w*|orgy|xxx|nsfw|sex|hentai|gore|goregrind|nazi|fuck\w*|cunt|rape\w*)\b/i;
const GENRE = /^(ambient|dark ambient|electronic|electronica|synth-?wave|chill-?wave|vapor-?wave|synth-?pop|dream-?pop|indie|indie[ -]?(pop|rock|folk|tronic\w*)|shoegaze|down-?tempo|trip-?hop|hip-?hop|lo-?fi|chill-?(out|hop)|jazz|nu-?jazz|electro-?jazz|funk|soul|r ?& ?b|pop|rock|post-?rock|alternative( rock)?|folk|acoustic|piano|(neo|modern )?-?classical|house|deep house|techno|minimal|dub|reggae|drum ?(and|&|n) ?bass|idm|glitch|experimental|soundtrack|singer-songwriter|blues|country|latin|world|disco|punk|metal)$/i;
const list = v => (Array.isArray(v) ? v : v == null ? [] : [v]).map(String), fold = s => String(s ?? '').normalize('NFKD').replace(/[\u0300-\u036f'’‘`]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const seconds = v => { const n = String(v ?? '').split(':').reduce((sum, part) => sum * 60 + Number(part), 0); return Number.isFinite(n) ? n : 0; };
const slug = s => fold(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// '[wm056] Lee Rosevere - Play 2' => 'Play 2'
const tidy = (s, artist) => { let t = String(s ?? '').replace(/^\s*[[(][\w .-]{2,16}[\])]\s*/, '').replace(/\s*[[(][a-z]{1,8}[ _-]?\d{1,5}[\])]\s*$/i, '').replace(/^[A-Z]{2,6}[.\d/v_-]*\d[.\d/v_-]*\s+/, '').replace(/^(0\d\s*[._-]?|\d{1,2}\s*[._-])\s*(?=\D)/, '').replace(/\s*[([]?\b(EP|LP|E\.P\.)[)\]]?$/, '').replace(/_/g, ' ').trim(); if (artist && fold(t).startsWith(fold(artist) + ' ')) t = t.slice(artist.length).replace(/^\s*[-–—:|]\s*/, '').trim() || t; return t.replace(/^["“](.*)["”]$/, '$1').slice(0, 200); };
function licenceOf(url) { const m = /^https?:\/\/creativecommons\.org\/(?:licenses\/(by(?:-nc)?(?:-nd|-sa)?)\/([\d.]+)|publicdomain\/zero\/([\d.]+))/.exec(url || ''); return m ? { name: m[1] ? `CC ${m[1].toUpperCase()} ${m[2]}` : 'CC0', url: url.replace('http:', 'https:') } : null; }

function tracksOf(item, words) {
  const m = item?.metadata, licence = licenceOf(m?.licenseurl), id = m?.identifier; if (!licence || !/^[\w.-]{1,100}$/.test(id || '') || item.is_dark || NOT_ORIGINAL.test(`${m.title} ${list(m.creator)[0]}`) || ADULT.test(`${m.title} ${list(m.creator)} ${list(m.subject)}`)) return [];
  const files = item.files || [], address = name => `${ARCHIVE}download/${id}/${encodeURIComponent(name)}`, creator = list(m.creator)[0], album = tidy(m.title, creator), subjects = list(m.subject).join(' ; ').split(/[;,]/).map(s => s.trim()).filter(Boolean);
  const pictures = files.filter(f => /\.(jpe?g|png)$/i.test(f.name) && f.source === 'original' && f.size > 15000 && f.size < 2500000 && !/^__ia_thumb/.test(f.name) && !/back|disc|disk|inlay|inside|tray|credits/i.test(f.name)).sort((a, b) => /front|cover|folder/i.test(b.name) - /front|cover|folder/i.test(a.name) || b.size - a.size);
  const best = new Map(); for (const f of files) { // the same song can be there in several qualities: the smallest full one is plenty
    if (!/\.mp3$/i.test(f.name) || /64kb|_vbr/i.test(f.name) || f.private === 'true') continue; const time = seconds(f.length), title = tidy(f.title || f.name.replace(/^.*\//, '').replace(/\.mp3$/i, ''), f.artist || creator);
    if (time < 45 || time > 900 || !title || NOT_ORIGINAL.test(title) || ADULT.test(title)) continue; const at = fold(title), old = best.get(at); if (!old || Number(f.size) < Number(old.f.size)) best.set(at, { f, title, time });
  }
  if (new Set([...best.values()].map(b => fold(b.f.artist || creator))).size > 3) return []; // a compilation: whose songs these are is not clear enough
  const about = fold(`${creator} ${album} ${subjects.join(' ')}`);
  return [...best.values()].map(({ f, title, time }) => {
    const artist = String(f.artist || f.creator || creator || '').slice(0, 200).trim(), all = `${fold(title)} ${fold(artist)} ${about}`; if (!artist || !words.every(w => all.includes(w))) return null;
    const near = words.filter(w => fold(title).includes(w)).length * 2 + words.filter(w => fold(artist).includes(w)).length;
    return { near, track: { id: `open-ia-${slug(id).slice(0, 60)}-${slug(title).slice(0, 40) || slug(f.name).slice(0, 40) || 'song'}`, title, artist, album: tidy(m.title, artist) || album || null, artwork: pictures[0] ? address(pictures[0].name) : null, durationMs: Math.round(time * 1000), playable: true, playbackType: 'authorized', hasVideo: false, hasLyrics: null, audio: address(f.name), genre: (g => g ? g[0].toUpperCase() + g.slice(1).toLowerCase() : null)(subjects.find(s => GENRE.test(s))), licence, source: { name: 'Internet Archive', url: `${ARCHIVE}details/${id}` } } };
  }).filter(Boolean).sort((a, b) => b.near - a.near).slice(0, 4);
}
// The feed cannot be read by a browser from another website, so the server fetches it. It gives an order, never a number of plays.
async function findCharts({ country }, send, limit) {
  const res = await send(`https://rss.marketingtools.apple.com/api/v2/${country}/music/most-played/100/songs.json`, { signal: AbortSignal.timeout(limit), headers: { Accept: 'application/json' } }); if (!res.ok) throw Object.assign(new Error('Chart ' + res.status), { status: 502, code: 'provider_unavailable' });
  const { feed } = await res.json(); return { success: true, source: 'Apple Music', country: country.toUpperCase(), updated: feed?.updated || null, songs: (feed?.results || []).filter(s => s.name && s.artistName).slice(0, 100).map((s, i) => ({ id: String(s.id || ''), title: String(s.name).slice(0, 300), artist: String(s.artistName).slice(0, 300), rank: i + 1, artistId: String(s.artistId || ''), artwork: String(s.artworkUrl100 || '').slice(0, 500), releaseDate: String(s.releaseDate || '').slice(0, 10), genre: (s.genres || []).map(g => g.name).find(n => n !== 'Music') || null })) };
}
async function findPlayable(body, send, limit = 8000) {
  const wordsIn = v => [...new Set(fold(v).split(' ').filter(w => w.length > 1 || !/[a-z0-9]/.test(w)))].slice(0, 8), words = wordsIn(body.query || `${body.artist ?? ''} ${body.title ?? ''}`), first = !body.query && wordsIn(body.artist).length ? wordsIn(body.artist) : words, answer = (status, results = []) => ({ success: true, results, provider: { status } });
  if (!words.length) return answer('ok');
  const signal = AbortSignal.timeout(limit), ask = async url => { const r = await send(url, { signal, headers: { Accept: 'application/json' } }); if (!r.ok) throw Object.assign(new Error('Archive ' + r.status), { status: r.status }); return r.json(); };
  // Only letters and numbers reach the query, so a visitor cannot change what it asks for.
  const q = `collection:netlabels AND mediatype:audio AND licenseurl:*creativecommons* AND ${first.filter(w => !['the', 'and', 'of'].includes(w) || first.length === 1).map(w => `(title:${w} OR creator:${w} OR subject:${w})`).join(' AND ') || `title:${first[0]}`}`; // the Archive lists albums, not songs, so a known song is looked for by its artist
  try {
    const found = await ask(`${ARCHIVE}advancedsearch.php?${new URLSearchParams([['q', q], ['fl[]', 'identifier'], ['fl[]', 'title'], ['sort[]', 'downloads desc'], ['rows', '16'], ['output', 'json']])}`);
    const ids = (found.response?.docs || []).filter(d => /^[\w.-]{1,100}$/.test(d.identifier) && !NOT_ORIGINAL.test(d.title || '')).slice(0, 6).map(d => d.identifier);
    const items = await Promise.allSettled(ids.map(id => ask(`${ARCHIVE}metadata/${id}`))), seen = new Set(), all = items.flatMap(i => i.status === 'fulfilled' ? tracksOf(i.value, words) : []).sort((a, b) => b.near - a.near);
    const results = all.map(x => x.track).filter(t => { const k = fold(t.artist) + '|' + fold(t.title); return !seen.has(k) && !seen.has(t.id) && seen.add(k) && seen.add(t.id); }).slice(0, 12);
    return answer(items.some(i => i.status === 'rejected') ? 'partial' : 'ok', results);
  } catch (error) { return answer(/abort|timeout/i.test(error.name) ? 'timeout' : error.status === 429 ? 'rate_limited' : 'unreachable'); }
}
// Only the `video` answer may name video sites, because its page shows the official player with its source. Everywhere else such links are taken out.
const TUBE = /(^|[/.])(youtube(-nocookie)?\.com|youtu\.be|ytimg\.com)(\/|$)/i;
function withoutVideos(v) {
  if (Array.isArray(v)) return v.filter(x => !(typeof x === 'string' ? TUBE.test(x) : x && typeof x === 'object' && Object.values(x).some(y => typeof y === 'string' && y.length < 2000 && TUBE.test(y)))).map(withoutVideos);
  if (!v || typeof v !== 'object') return v;
  return Object.fromEntries(Object.entries(v).filter(([k, x]) => k !== 'videos' && k !== 'youtube' && !(typeof x === 'string' && TUBE.test(x))).map(([k, x]) => [k, withoutVideos(x)]));
}

const RESTING = 'Search is resting right now. Try again in a moment.';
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
    if (!ready || (name !== 'health' && !key)) throw oops(503, 'not_configured', RESTING);
    let res, text;
    try {
      res = await send(`${base}/afterglow-${name}`, { method, redirect: 'error', signal: AbortSignal.timeout(seconds * 1000), headers: { Accept: 'application/json', ...(body && { 'Content-Type': 'application/json' }), ...(key && { 'X-Afterglow-Key': key }) }, body: body && JSON.stringify(body) });
      text = await res.text();
    } catch (error) { throw /abort|timeout/i.test(error.name) ? oops(504, 'timeout', 'That took too long. Try again.') : oops(502, 'unreachable', RESTING); }
    if (text.length > MAX_ANSWER) throw oops(502, 'bad_answer', RESTING);
    // These come from n8n itself, not from a workflow. The reason goes to your own log, never to visitors.
    if (res.status === 401 || res.status === 403) { console.error(`Afterglow proxy: n8n refused the key for "${name}". Check N8N_WEBHOOK_KEY.`); throw oops(502, 'not_configured', RESTING); }
    let data; try { data = JSON.parse(text); } catch { data = null; }
    if (res.status === 404 && typeof data?.success !== 'boolean') { console.error(`Afterglow proxy: n8n has no published workflow for "${name}".`); throw oops(502, 'not_published', RESTING); }
    if (typeof data?.success !== 'boolean') { console.error(`Afterglow proxy: unexpected answer for "${name}" (${res.status}).`); throw oops(502, 'bad_answer', RESTING); }
    return { status: res.status, data };
  }
  // The same question at the same moment is asked once. Lyrics and personal requests are never remembered.
  async function ask(name, body) {
    const route = ROUTES[name], id = name + JSON.stringify(body), kept = memory.get(id);
    if (kept && kept.until > Date.now()) return kept.answer; if (kept) memory.delete(id);
    if (running.has(id)) return running.get(id);
    const job = (name === 'charts' ? findCharts(body, send, route.seconds * 1000).then(data => ({ status: 200, data })) : name === 'playable' ? findPlayable(body, send, route.seconds * 1000).then(data => ({ status: 200, data })) : toN8n(name, 'POST', body, route.seconds).then(a => name === 'video' ? a : { ...a, data: withoutVideos(a.data) })).then(answer => {
      const problem = answer.data.provider && !['ok', 'lrclib'].includes(answer.data.provider.status ?? answer.data.provider) || Object.values(answer.data.providers || {}).some(s => ['rate_limited', 'timeout', 'unreachable', 'error'].includes(s)); // a source was down: ask again next time
      if (route.minutes && answer.status === 200 && answer.data.success && !problem) { memory.set(id, { answer, until: Date.now() + route.minutes * 60000 }); if (memory.size > 200) memory.delete(memory.keys().next().value); }
      return answer;
    }).finally(() => running.delete(id));
    running.set(id, job); return job;
  }
  function clean(name, body) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw oops(400, 'invalid_request', 'That could not be read.');
    const out = {}; for (const f of ROUTES[name].fields) if (body[f] !== undefined) out[f] = body[f];
    if (typeof out.query === 'string' && out.query.length > 120) throw oops(400, 'invalid_request', 'Search text can be up to 120 characters.');
    if (name === 'playable') for (const f of ROUTES.playable.fields) if (out[f] !== undefined) { if (typeof out[f] !== 'string') throw oops(400, 'invalid_request', 'That could not be read.'); out[f] = out[f].trim().slice(0, 200); }
    if (name === 'charts') out.country = /^[a-z]{2}$/i.test(out.country || '') ? out.country.toLowerCase() : 'ph';
    if (name === 'song') out.include = Array.isArray(out.include) ? out.include.filter(p => p !== 'videos' && p !== 'video') : ['album', 'artist', 'related', 'lyrics'];
    return out;
  }
  async function readBody(req) {
    if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) throw oops(415, 'invalid_request', 'That could not be read.');
    if (req.body !== undefined) { const b = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; if (JSON.stringify(b ?? null).length > MAX_BODY) throw oops(413, 'too_large', 'That is too much text.'); return b; } // Vercel reads it first
    let size = 0; const parts = []; for await (const part of req) { size += part.length; if (size > MAX_BODY) throw oops(413, 'too_large', 'That is too much text.'); parts.push(part); }
    return JSON.parse(Buffer.concat(parts).toString('utf8'));
  }
  const visitor = req => (onVercel && String(req.headers['x-real-ip'] || '').trim()) || req.socket?.remoteAddress || 'unknown';

  // Answers one request. `name` is the last part of the address: search, song, health...
  async function handle(req, res, name) {
    const reply = (status, body, more = {}) => { res.writeHead(status, { ...HEADERS, ...more }); res.end(JSON.stringify(body)); };
    try {
      if (name === 'health') { if (req.method !== 'GET') throw oops(405, 'wrong_method', 'That is not possible here.'); const r = await toN8n('health', 'GET', null, 10); return reply(200, { ...r.data, configured: !!key }); }
      if (!Object.hasOwn(ROUTES, name)) throw oops(404, 'not_found', 'There is nothing here.');
      if (req.method !== 'POST') throw oops(405, 'wrong_method', 'That is not possible here.');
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
module.exports = { createProxy, findPlayable, withoutVideos, handle: (...a) => proxy().handle(...a), handler: (...a) => proxy().handler(...a), readEnv };
