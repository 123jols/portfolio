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

// What each question may hold and how long its answer is good. `keep`: hours, `none`: minutes to remember that nothing was found, `disk`: also kept in a file, so a restart asks nothing again.
// There is no `video` here: a music app never asks for videos. The workflow stays in n8n, unused.
const HOUR = 3600000, DAY = 24 * HOUR;
const ROUTES = {
  search: { seconds: 40, perMinute: 30, keep: 24, none: 360, disk: true, fields: { query: 'line', type: 'word', country: 'country' } },
  lyrics: { seconds: 45, perMinute: 20, keep: 0, none: 360, fields: { title: 'text', artist: 'text', album: 'text', durationMs: 'length', durationSeconds: 'number', lrclibId: 'number', offsetMs: 'number' } },
  artist: { seconds: 75, perMinute: 15, keep: 168, none: 360, disk: true, fields: { artist: 'text', artistId: 'id', type: 'word', limit: 'number', offset: 'number', detail: 'word' } },
  album: { seconds: 75, perMinute: 15, keep: 168, none: 360, disk: true, fields: { album: 'text', artist: 'text', albumId: 'id', releaseId: 'id', detail: 'word' } },
  song: { seconds: 95, perMinute: 10, keep: 24, none: 360, disk: true, fields: { title: 'text', artist: 'text', featuredArtists: 'texts', album: 'text', albumId: 'id', recordingId: 'id', isrc: 'word', durationMs: 'length', durationSeconds: 'number', country: 'country', include: 'texts' } },
  recommendations: { seconds: 75, perMinute: 6, keep: 6, fields: { consent: 'yes', favoriteArtists: 'songs', genres: 'texts', recent: 'songs', likes: 'songs', skips: 'songs', library: 'songs', shelves: 'texts', limit: 'number' } },
  playable: { seconds: 8, perMinute: 20, keep: 6, disk: true, fields: { query: 'line', title: 'text', artist: 'text' } }, // answered right here, not by n8n
  charts: { seconds: 10, perMinute: 10, keep: 6, disk: true, fields: { country: 'country' } } // Apple's public list of most played songs, also answered here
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
  const res = await send(`https://rss.marketingtools.apple.com/api/v2/${country}/music/most-played/100/songs.json`, { signal: AbortSignal.timeout(limit), headers: { Accept: 'application/json' } }); if (!res.ok) throw oops(502, 'provider_unavailable', RESTING);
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
// Links to video sites are taken out of every answer.
const TUBE = /(^|[/.])(youtube(-nocookie)?\.com|youtu\.be|ytimg\.com)(\/|$)/i;
function withoutVideos(v) {
  if (Array.isArray(v)) return v.filter(x => !(typeof x === 'string' ? TUBE.test(x) : x && typeof x === 'object' && Object.values(x).some(y => typeof y === 'string' && y.length < 2000 && TUBE.test(y)))).map(withoutVideos);
  if (!v || typeof v !== 'object') return v;
  return Object.fromEntries(Object.entries(v).filter(([k, x]) => k !== 'videos' && k !== 'youtube' && !(typeof x === 'string' && TUBE.test(x))).map(([k, x]) => [k, withoutVideos(x)]));
}

// ---------- Which recording is it ----------
// The same names as in the workflows and js/quick.js. Only the notes of a title count, so "Live Forever" and "Cover Me Up" stay originals.
const VERSIONS = [['remix', /\b(re ?mix(ed)?|rmx|bootleg|mash ?up|flip)\b/], ['live', /\blive\b|\b(unplugged|concert)\b/], ['sped_up', /\b(sped|speed|speeded) ?up\b|\bnightcore\b/], ['slowed', /\bslowed\b|\breverb\b/], ['cover', /\bcover(ed)?\b|\btribute\b|\bin the style of\b|\boriginally (performed|recorded|by)\b|\bmade famous\b/], ['karaoke', /\bkaraoke\b|\b(backing|sing ?along) (track|version)\b|\bminus one\b/], ['instrumental', /\binstrumental\b/], ['acapella', /\ba ?cap?pella\b/], ['acoustic', /\b(acoustic|stripped)\b/], ['extended', /\bextended\b/], ['edit', /\bedit\b/], ['demo', /\bdemo\b/], ['remaster', /\bremaster(ed)?\b/]];
const TAIL = /\b(slowed( (and|n) reverb| reverb)?|(sped|speed) up|nightcore|karaoke( version)?|instrumental( version)?)$/, COPYIST = /\bkaraoke\b|\btribute\b|\bbacking tracks?\b|\bcover (version|band|nation|all stars)\b|\bin the style of\b|\bmade famous\b/;
function versionsOf(song) {
  const title = String(song.title ?? ''), notes = fold(`${(title.match(/\([^)]*\)|\[[^\]]*\]|\s[-–—]\s.*$/g) || []).join(' ')} ${TAIL.exec(fold(title))?.[0] ?? ''} ${song.note ?? ''}`), out = VERSIONS.filter(([, re]) => re.test(notes)).map(v => v[0]);
  const around = fold(`${song.artist} ; ${song.album ?? ''}`); if (COPYIST.test(around) && !out.some(v => v === 'karaoke' || v === 'cover')) out.unshift(/karaoke|backing/.test(around) ? 'karaoke' : 'cover');
  return [...new Set([...out, ...(Array.isArray(song.versions) ? song.versions : [])])];
}
// Adds `versions` (all of them), `version` (the one that matters, or null) and `original`.
const marked = song => { const versions = versionsOf(song), version = versions.find(v => v !== 'remaster') || null; return { ...song, versions, version, original: !version }; };
function mark(d) {
  const songs = l => Array.isArray(l) ? l.map(s => s?.title && (!s.kind || s.kind === 'song') ? marked(s) : s) : l;
  for (const k of ['results', 'relatedTracks', 'otherVersions']) if (d[k]) d[k] = songs(d[k]);
  if (d.track?.title) d.track = marked(d.track); if (d.album?.tracks) d.album.tracks = songs(d.album.tracks); if (d.shelves) for (const s of d.shelves) s.tracks = songs(s.tracks);
  return d;
}
// Apple's public song search, in the shape of the search workflow. It needs no key, so most searches never start a workflow.
async function findSongs({ query, country }, send, limit) {
  const res = await send(`https://itunes.apple.com/search?${new URLSearchParams({ term: query, media: 'music', entity: 'song', limit: '50', country })}`, { signal: AbortSignal.timeout(limit), headers: { Accept: 'application/json' } });
  if (!res.ok) throw Object.assign(new Error('Apple ' + res.status), { busy: [403, 429].includes(res.status), wait: Number(res.headers.get('retry-after')) || 0 });
  const web = u => /^https:\/\/([\w-]+\.)*(apple|mzstatic)\.com\//.test(u || '') ? String(u).slice(0, 500) : null, seen = new Set(), asked = new Set(versionsOf({ title: `(${query})` }));
  const songs = ((await res.json()).results || []).filter(r => r?.kind === 'song' && r.trackId && r.trackName && r.artistName).map(r => marked({ kind: 'song', id: 'itunes:' + r.trackId, title: String(r.trackName).slice(0, 300), artist: String(r.artistName).slice(0, 300), artistId: '', featuredArtists: (/[([]\s*(?:feat\.?|ft\.?|featuring)\s+([^)\]]+)[)\]]/i.exec(r.trackName)?.[1] || '').split(/\s*[,&]\s*/).filter(Boolean), album: String(r.collectionName || '').slice(0, 300), albumId: '', releaseId: '', releaseDate: String(r.releaseDate || '').slice(0, 10), releaseType: null, durationMs: r.trackTimeMillis || null, artwork: web(r.artworkUrl100)?.replace(/\/\d+x\d+bb\./, '/600x600bb.') || null, isrc: null, genre: r.primaryGenreName || null, note: '', matchScore: null, appleMusicUrl: web(r.trackViewUrl), source: 'itunes' }))
    .filter(s => { const k = [fold(s.title), fold(s.artist), Math.round((s.durationMs || 0) / 5000)].join('|'); return !seen.has(k) && seen.add(k); });
  const copy = s => s.version && !s.versions.some(v => asked.has(v)) ? ['cover', 'karaoke'].includes(s.version) ? 2 : 1 : 0; // Apple's order, with copies nobody asked for at the end
  return { success: true, query, results: songs.sort((a, b) => copy(a) - copy(b)), providers: { itunes: 'ok', musicbrainz: 'skipped' } };
}

// ---------- Reading a question ----------
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i, plain = (v, max) => String(v).replace(/[\p{Cc}\p{Cf}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const unread = () => oops(400, 'invalid_request', 'That could not be read.'), wordy = v => typeof v === 'string' || typeof v === 'number';
const READ = {
  line: v => { if (!wordy(v)) throw unread(); if (String(v).length > 120) throw oops(400, 'invalid_request', 'Search text can be up to 120 characters.'); return plain(v, 120); },
  text: v => { if (!wordy(v)) throw unread(); return plain(v, 200); }, word: v => wordy(v) ? plain(v, 40) : undefined, id: v => UUID.test(v) ? String(v).toLowerCase() : undefined, country: v => /^[a-z]{2}$/i.test(v) ? String(v).toUpperCase() : undefined,
  number: v => Number.isFinite(Number(v)) && wordy(v) ? Number(v) : undefined, length: v => Number(v) >= 1000 ? Math.round(Number(v) / 1000) * 1000 : undefined, yes: v => v === true,
  texts: v => Array.isArray(v) ? v.filter(wordy).slice(0, 10).map(x => plain(x, 200)).filter(Boolean) : undefined,
  songs: v => Array.isArray(v) ? v.slice(0, 300).map(x => wordy(x) ? plain(x, 200) : x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(['id', 'title', 'name', 'artist', 'artistId', 'plays', 'daysAgo', 'genres'].filter(k => wordy(x[k]) || k === 'genres' && Array.isArray(x[k])).map(k => [k, k === 'genres' ? READ.texts(x[k]) : typeof x[k] === 'number' ? x[k] : plain(x[k], 200)])) : null).filter(Boolean) : undefined
};
const PERSONAL = ['favoriteArtists', 'genres', 'recent', 'likes', 'skips', 'library'], PARTS = ['album', 'artist', 'related'];
function clean(name, body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw unread();
  const out = {}; for (const [f, kind] of Object.entries(ROUTES[name].fields)) if (body[f] !== undefined && body[f] !== null) { const v = READ[kind](body[f]); if (v !== undefined && v !== '') out[f] = v; }
  // What a workflow would refuse is refused here, so it costs nothing.
  if (name === 'search') { if (!out.query || /^[\p{Script=Latin}\p{P}]$/u.test(out.query)) throw oops(400, 'invalid_request', 'Write at least 2 letters to search.'); out.type = ['song', 'artist', 'album'].includes(out.type) ? out.type : 'all'; out.country ||= 'PH'; }
  if (name === 'charts') out.country = (out.country || 'PH').toLowerCase();
  if (name === 'lyrics' && !(out.title && out.artist) && !out.lrclibId || name === 'song' && !(out.title && out.artist) && !out.recordingId || name === 'artist' && !out.artist && !out.artistId || name === 'album' && !out.album && !out.albumId && !out.releaseId) throw unread();
  // An empty list would make the workflow load everything, videos too. Lyrics have a question of their own.
  if (name === 'song') { out.country ||= 'PH'; const wants = PARTS.filter(p => out.include?.includes(p)); out.include = wants.length ? wants : PARTS; }
  if (name === 'recommendations' && !out.consent) for (const f of PERSONAL) delete out[f];
  return out;
}

const RESTING = 'Search is resting right now. Try again in a moment.';
const SAYS = { not_found: 'Nothing was found.', invalid_request: 'That could not be read.' };
// Why there are no words, for the apps: `reason` is null when there are some.
const LYRICS = { display_not_authorized: 'Lyrics for this song cannot be shown here.', unavailable: 'No lyrics were found for this song.', instrumental: 'This song is instrumental.', needs_selection: 'There is more than one recording. Which one is it?', provider_unavailable: 'Lyrics cannot be looked up right now.' };
const wordless = status => ({ success: true, available: false, status, reason: status === 'unavailable' ? 'not_found' : status, syncType: 'none', instrumental: status === 'instrumental', provider: 'lrclib', lines: [], plainLyrics: null, message: LYRICS[status] });
// Texts for the owner of n8n are not for listeners.
function tidyAnswer(name, body, data) {
  const d = mark(withoutVideos(data)); if (Array.isArray(d.errors)) d.errors = d.errors.map(e => ({ part: e.part, code: e.code }));
  if (d.success === false) d.error = { code: d.error?.code || 'error', message: SAYS[d.error?.code] || RESTING };
  if (name === 'lyrics' && d.success) { const { status } = d; return status === 'available' ? { ...d, reason: null, message: null } : { ...d, ...wordless(LYRICS[status] ? status : 'unavailable'), ...(d.syncType && { syncType: d.syncType }), ...(d.provider && { provider: d.provider }) }; }
  // The workflow may know somebody under another name, or take a namesake. The page can see it.
  if (name === 'artist' && d.artist && body.artist) d.sameName = fold(d.artist.name) === fold(body.artist);
  if (name === 'album' && d.album && body.album) d.sameName = fold(d.album.title) === fold(body.album) && (!body.artist || fold(d.album.artist).includes(fold(body.artist)) || fold(body.artist).includes(fold(d.album.artist)));
  return d;
}

function createProxy(options = {}) {
  const env = { ...readEnv(options.envFile), ...process.env, ...options.env }, base = String(env.N8N_WEBHOOK_BASE || '').trim().replace(/\/+$/, ''), key = String(env.N8N_WEBHOOK_KEY || '').trim();
  const allowed = String(env.AFTERGLOW_ALLOWED_ORIGINS || '').split(',').map(s => s.trim().replace(/\/+$/, '')).filter(Boolean), onVercel = !!env.VERCEL, send = options.fetch || globalThis.fetch, clock = options.now || Date.now;
  // The address is fixed here. Nothing a visitor sends can change where a request goes.
  let ready = false; try { const u = new URL(base); ready = u.protocol === 'https:' || ['127.0.0.1', 'localhost'].includes(u.hostname); } catch { /* not set */ }
  const cap = (v, or) => v !== undefined && v !== '' && Number(v) >= 0 ? Number(v) : or, perMinute = cap(env.N8N_MAX_PER_MINUTE, 20), perDay = cap(env.N8N_MAX_PER_DAY, 200);

  // ---------- Kept answers: at most 300 and 8 MB, the ones used longest ago go first ----------
  const memory = new Map(), running = new Map(), visits = new Map(), file = options.cacheFile || null; let bytes = 0, saving = null, spent = { day: '', count: 0 };
  const today = () => new Date(clock()).toISOString().slice(0, 10), forget = id => { const row = memory.get(id); if (row) { bytes -= row.size; memory.delete(id); } };
  function put(id, row) { forget(id); row.size ??= JSON.stringify(row.answer).length; if (row.size > MAX_ANSWER / 2) return; memory.set(id, row); bytes += row.size; while (memory.size > 300 || bytes > 2 * MAX_ANSWER) forget(memory.keys().next().value); }
  function recall(id) { const row = memory.get(id); if (!row) return null; if (row.old < clock()) { forget(id); return null; } memory.delete(id); memory.set(id, row); return row; }
  if (file) try { const kept = JSON.parse(fs.readFileSync(file, 'utf8')); if (kept.v === 1) { if (Number.isInteger(kept.spent?.count)) spent = kept.spent; for (const [id, row] of kept.rows) if (typeof id === 'string' && ROUTES[id.split('{')[0]]?.disk && row?.answer?.data && row.old > clock()) put(id, { answer: row.answer, until: row.until, old: row.old }); } } catch { /* the first time, or not readable: start empty */ }
  function write() { saving = null; try { const rows = [...memory].filter(([id]) => ROUTES[id.split('{')[0]].disk).map(([id, { answer, until, old }]) => [id, { answer, until, old }]); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file + '.new', JSON.stringify({ v: 1, spent, rows })); fs.renameSync(file + '.new', file); } catch { /* memory still works */ } }
  const saveSoon = () => { if (file && !saving) { saving = setTimeout(write, options.saveAfter ?? 1500); saving.unref?.(); } };

  function slowDown(who, name, now = clock()) {
    const id = name + '|' + who, most = ROUTES[name]?.perMinute ?? 20, recent = (visits.get(id) || []).filter(t => now - t < 60000);
    if (recent.length >= most) throw oops(429, 'too_many_requests', 'That was a lot of requests. Wait a moment and try again.', { retryAfter: Math.ceil((60000 - (now - recent[0])) / 1000) });
    recent.push(now); visits.set(id, recent); if (visits.size > 5000) for (const [k, v] of visits) if (now - v[v.length - 1] > 60000) visits.delete(k);
  }

  // ---------- The one way to n8n ----------
  // Three at a time, so many a minute and so many a day. After "too many requests" or two failures in a row it stays closed for a while, longer each time.
  const door = { until: 0, fails: 0, code: 'resting' }, shut = new Map(), starts = [], waiting = []; let busy = 0;
  const later = (code, ms) => oops(503, code, RESTING, { retryAfter: Math.max(1, Math.ceil(ms / 1000)) }), close = (seconds, code = 'resting') => { door.until = Math.max(door.until, clock() + seconds * 1000); door.code = code; };
  function mayGo(name) {
    const now = clock(), closed = shut.get(name); if (door.until > now) throw later(door.code, door.until - now); if (closed > now) throw later('not_published', closed - now);
    while (starts.length && now - starts[0] >= 60000) starts.shift(); if (starts.length >= perMinute) throw later('resting', 60000 - (now - starts[0]));
    if (spent.day !== today()) spent = { day: today(), count: 0 }; if (spent.count >= perDay) throw later('daily_limit', DAY - now % DAY);
  }
  const broke = () => { if (++door.fails >= 2) close(Math.min(300, 15 * 2 ** (door.fails - 2))); };
  async function turn() {
    if (busy < 3) { busy++; return; } if (waiting.length >= 12) throw later('resting', 5000);
    await new Promise((ok, no) => { const w = { ok: () => { clearTimeout(w.timer); ok(); } }; w.timer = setTimeout(() => { waiting.splice(waiting.indexOf(w), 1); no(later('resting', 5000)); }, 15000); waiting.push(w); });
  }
  const done = () => { const next = waiting.shift(); if (next) next.ok(); else busy--; };
  async function toN8n(name, method, body, seconds) {
    if (!ready || (name !== 'health' && !key)) throw oops(503, 'not_configured', RESTING);
    mayGo(name); await turn(); let res, text;
    try {
      mayGo(name); starts.push(clock()); spent.count++; saveSoon();
      try {
        res = await send(`${base}/afterglow-${name}`, { method, redirect: 'error', signal: AbortSignal.timeout(seconds * 1000), headers: { Accept: 'application/json', ...(body && { 'Content-Type': 'application/json' }), ...(key && { 'X-Afterglow-Key': key }) }, body: body && JSON.stringify(body) });
        text = await res.text();
      } catch (error) { broke(); throw /abort|timeout/i.test(error.name) ? oops(504, 'timeout', 'That took too long. Try again.') : oops(502, 'unreachable', RESTING); }
    } finally { done(); }
    if (res.status === 429) { const wait = Math.min(600, Number(res.headers.get('retry-after')) || 30); close(wait); throw later('resting', wait * 1000); }
    if (text.length > MAX_ANSWER) throw oops(502, 'bad_answer', RESTING);
    // These come from n8n itself, not from a workflow. The reason goes to your own log, never to visitors.
    if (res.status === 401 || res.status === 403) { console.error(`Afterglow proxy: n8n refused the key for "${name}". Check N8N_WEBHOOK_KEY.`); close(300, 'not_configured'); throw oops(502, 'not_configured', RESTING); }
    let data; try { data = JSON.parse(text); } catch { data = null; }
    if (res.status === 404 && typeof data?.success !== 'boolean') { console.error(`Afterglow proxy: n8n has no published workflow for "${name}".`); shut.set(name, clock() + 60000); throw oops(502, 'not_published', RESTING); }
    if (typeof data?.success !== 'boolean') { console.error(`Afterglow proxy: unexpected answer for "${name}" (${res.status}).`); broke(); throw oops(502, 'bad_answer', RESTING); }
    door.fails = 0; return { status: res.status, data };
  }

  // ---------- One question ----------
  let appleShut = 0, wordsOff = 0; // until when Apple wants quiet, and until when the workflow's answer "words may not be shown" is taken for every song
  async function work(name, body) {
    const ms = ROUTES[name].seconds * 1000;
    if (name === 'charts') return { status: 200, data: await findCharts(body, send, ms) }; if (name === 'playable') return { status: 200, data: await findPlayable(body, send, ms) };
    if (name === 'search' && body.type !== 'artist' && body.type !== 'album' && appleShut <= clock()) try { const data = await findSongs(body, send, 6000); if (data.results.length) return { status: 200, data }; } catch (error) { if (error.busy) appleShut = clock() + Math.min(600, error.wait || 60) * 1000; }
    if (name === 'lyrics' && wordsOff > clock()) return { status: 200, data: wordless('display_not_authorized'), once: true };
    const answer = await toN8n(name, 'POST', name === 'search' ? { ...body, limit: 25, offset: 0 } : body, ROUTES[name].seconds), data = tidyAnswer(name, body, answer.data);
    if (name === 'lyrics' && data.reason === 'display_not_authorized') wordsOff = clock() + HOUR; return { status: answer.status, data };
  }
  // The same question at the same moment is asked once. Words of a song and personal requests are never remembered.
  async function ask(name, body) {
    const route = ROUTES[name], id = name + JSON.stringify(body).toLowerCase(), kept = recall(id); if (kept && kept.until > clock()) return kept.answer; if (running.has(id)) return running.get(id);
    const older = () => kept?.good && { status: 200, data: { ...kept.answer.data, stale: true } };
    const job = work(name, body).then(answer => {
      const d = answer.data, now = clock(), problem = !d.success && answer.status !== 404 || d.status === 'provider_unavailable' || d.provider && !['ok', 'lrclib'].includes(d.provider.status ?? d.provider) || Object.values(d.providers || {}).some(s => ['rate_limited', 'timeout', 'unreachable', 'error'].includes(s)); // a source was down: ask again soon
      if (answer.once || name === 'recommendations' && body.consent) return answer; if (problem && kept) { const o = older(); if (o) return o; }
      const none = name === 'lyrics' ? d.status !== 'available' : answer.status === 404 || !d.success || d.results?.length === 0, stay = problem ? name === 'playable' ? 0 : 60000 : d.reason === 'display_not_authorized' ? HOUR : none ? (route.none ?? 60) * 60000 : route.keep * HOUR;
      if (stay && !(name === 'lyrics' && d.lines?.length)) { const good = !problem && !none; put(id, { answer, until: now + stay, old: now + stay + (good ? 7 * DAY : 0), good }); if (route.disk) saveSoon(); }
      return answer;
    }).catch(error => { const o = older(); if (o) return o; throw error; }).finally(() => running.delete(id));
    running.set(id, job); return job;
  }
  // Every page of a search is cut from one kept answer.
  function pageOf(answer, sent) {
    if (!answer.data.success || !Array.isArray(answer.data.results)) return answer; const whole = (v, low, high, or) => Number.isFinite(Number(v)) && v != null ? Math.min(high, Math.max(low, Math.trunc(Number(v)))) : or, limit = whole(sent.limit, 1, 25, 10), offset = whole(sent.offset, 0, 49, 0), all = answer.data.results;
    return { ...answer, data: { ...answer.data, results: all.slice(offset, offset + limit), pagination: { offset, limit, hasMore: all.length > offset + limit } } };
  }
  let health = null; // looked at once a minute at most
  async function isWell() {
    if (health?.until > clock()) return health.job; const mine = health = { until: clock() + 60000, job: toN8n('health', 'GET', null, 10).then(r => ({ success: true, online: true, configured: !!key, version: r.data.version ?? null, timestamp: r.data.timestamp ?? null })) };
    mine.job.catch(() => { mine.until = clock() + 20000; }); return mine.job;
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
      if (name === 'health') { if (req.method !== 'GET') throw oops(405, 'wrong_method', 'That is not possible here.'); slowDown(visitor(req), name); return reply(200, await isWell()); }
      if (!Object.hasOwn(ROUTES, name)) throw oops(404, 'not_found', 'There is nothing here.');
      if (req.method !== 'POST') throw oops(405, 'wrong_method', 'That is not possible here.');
      let body; try { body = await readBody(req); } catch (error) { throw error.status ? error : oops(400, 'invalid_request', 'That could not be read.'); }
      const wanted = clean(name, body); slowDown(visitor(req), name); let answer = await ask(name, wanted); if (name === 'search') answer = pageOf(answer, body); return reply(answer.status, answer.data);
    } catch (error) {
      if (res.headersSent) { res.destroy?.(); return; }
      if (!error.status) console.error('Afterglow proxy:', error.message);
      reply(error.status || 500, { success: false, error: { code: error.code && error.status ? error.code : 'server_error', message: error.status ? error.message : 'Something went wrong.' } }, { ...(error.more && { 'Retry-After': String(error.more.retryAfter) }), ...(error.status === 413 && { Connection: 'close' }) });
    }
  }
  // For a public website (Vercel): also checks which site is asking.
  async function handler(req, res) {
    const { origin } = req.headers, site = req.headers['sec-fetch-site'], own = origin && origin === `https://${req.headers['x-forwarded-host'] || req.headers.host}`;
    const from = !!origin && (own || allowed.includes(origin)), cors = from && !own ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Expose-Headers': 'Retry-After', Vary: 'Origin' } : {};
    for (const h in cors) res.setHeader(h, cors[h]);
    if (req.method === 'OPTIONS') { res.writeHead(from ? 204 : 403, from ? { 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Content-Type, X-Afterglow', 'Access-Control-Max-Age': '600' } : {}); return res.end(); }
    if ((origin && !from) || (req.method === 'POST' && (!from || req.headers['x-afterglow'] !== '1')) || (site && !['same-origin', 'none'].includes(site) && !from)) { res.writeHead(403, HEADERS); return res.end(JSON.stringify({ success: false, error: { code: 'not_allowed', message: 'Not allowed from another site.' } })); }
    return handle(req, res, new URL(req.url, 'http://x').pathname.replace(/\/+$/, '').split('/').pop());
  }
  return { handle, handler, ready: () => ready && !!key, spent: () => spent.day === today() ? spent.count : 0 };
}

// The kept answers are public facts about music, in a file next to the listener's own library. A website host has no lasting disk, there they stay in memory.
let shared; const proxy = () => shared ||= createProxy({ cacheFile: process.env.VERCEL ? null : path.join(process.env.AFTERGLOW_MEDIA || path.join(__dirname, 'media'), '.discover.json') });
module.exports = { createProxy, findPlayable, withoutVideos, versionsOf, handle: (...a) => proxy().handle(...a), handler: (...a) => proxy().handler(...a), readEnv };
