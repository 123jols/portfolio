// Fast music search. Names, covers and track lists come straight from Apple's public catalog, the slower music database fills in the rest later.
// Every answer has the same fields as in AG.discover. These are facts for finding music: nothing here can be played. Browser and Node.
// AG.quick.createSearch({ onState, tracks }), .album(track, how), .artist(name, how), .suggest(text, tracks)
(root => {
  const AG = root.AG = root.AG || {}, HOUR = 3600000, DAY = 24 * HOUR, settings = { country: 'PH', fetch: (...a) => root.fetch(...a), store: null, now: () => Date.now(), pause: null, patience: 4000 };
  const oops = (code, message) => Object.assign(new Error(message), { name: 'DiscoverError', code }), cancelled = () => oops('cancelled', 'Cancelled.');
  const sleep = (ms, signal) => settings.pause ? settings.pause(ms) : new Promise((ok, no) => { if (signal?.aborted) return no(cancelled()); const stop = () => { clearTimeout(t); no(cancelled()); }, t = setTimeout(() => { signal?.removeEventListener('abort', stop); ok(); }, ms); signal?.addEventListener('abort', stop, { once: true }); });

  // ---------- Kept answers: fresh for a day, shown at once and renewed behind the scenes for a week ----------
  const memory = new Map(), PREFIX = 'ag:q1:', disk = () => { try { return settings.store || root.localStorage || null; } catch { return null; } };
  function keep(key, value) {
    const row = { at: settings.now(), value }; memory.delete(key); memory.set(key, row); if (memory.size > 120) memory.delete(memory.keys().next().value);
    const d = disk(); if (!d) return; const text = JSON.stringify(row); if (text.length > 60000) return;
    const mine = () => Object.keys(d).filter(k => k.startsWith(PREFIX)).map(k => { let at = 0; try { at = JSON.parse(d.getItem(k)).at || 0; } catch { /* broken */ } return [k, at]; }).sort((a, b) => a[1] - b[1]);
    try { const old = mine(); for (const [k] of old.slice(0, Math.max(0, old.length - 59))) d.removeItem(k); d.setItem(PREFIX + key, text); }
    catch { try { for (const [k] of mine()) d.removeItem(k); d.setItem(PREFIX + key, text); } catch { /* no room: memory only */ } }
  }
  function kept(key) {
    let row = memory.get(key); if (!row) { try { row = JSON.parse(disk()?.getItem(PREFIX + key) || 'null'); } catch { row = null; } if (row?.at) memory.set(key, row); }
    const age = row?.at ? settings.now() - row.at : Infinity; return age < 7 * DAY && age > -DAY ? { value: structuredClone(row.value), fresh: age < DAY } : null;
  }

  // ---------- One line per provider: spacing, waiting after "too busy", and one request for the same question ----------
  // Apple allows about 20 requests a minute. Up to `burst` go out at once, then one every `every` milliseconds.
  const LINES = { apple: { every: 3000, burst: 8 } }, lines = new Map(), running = new Map();
  function line(name) { if (!lines.has(name)) lines.set(name, { tokens: LINES[name].burst, at: settings.now(), closed: 0 }); return lines.get(name); }
  async function turn(name, signal) {
    const l = line(name), { every, burst } = LINES[name];
    for (;;) { const now = settings.now(); if (l.closed > now) throw oops('busy', 'Search needs a short break. Try again in a moment.'); l.tokens = Math.min(burst, l.tokens + (now - l.at) / every); l.at = now; if (l.tokens >= 1) { l.tokens--; return; } await sleep(Math.ceil((1 - l.tokens) * every), signal); }
  }
  // Several callers can wait for one request. It is stopped only when nobody waits any more.
  function shared(key, signal, work) {
    if (signal?.aborted) return Promise.reject(cancelled());
    let job = running.get(key); if (!job) { const stop = new AbortController(); job = { stop, waiting: 0, done: false }; job.promise = work(stop.signal).finally(() => { job.done = true; if (running.get(key) === job) running.delete(key); }); job.promise.catch(() => {}); running.set(key, job); }
    job.waiting++;
    return new Promise((ok, no) => {
      let left = false; const leave = () => { if (left) return; left = true; signal?.removeEventListener('abort', quit); if (!--job.waiting && !job.done) { running.delete(key); job.stop.abort(); } }, quit = () => { leave(); no(cancelled()); };
      signal?.addEventListener('abort', quit, { once: true }); job.promise.then(v => { leave(); ok(v); }, e => { leave(); no(e); });
    });
  }
  async function apple(path, params, signal) {
    const url = `https://itunes.apple.com/${path}?${new URLSearchParams(params)}`;
    for (let attempt = 0; ; attempt++) {
      await turn('apple', signal); let res, wait = null; const stop = new AbortController(), quit = () => stop.abort(), timer = setTimeout(quit, [3500, 5000, 8000][attempt]); signal.addEventListener('abort', quit, { once: true });
      try { res = await settings.fetch(url, { signal: stop.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); if (res.ok) return ((await res.json()).results || []).filter(Boolean); wait = Number(res.headers?.get?.('retry-after')) || null; }
      catch { if (signal.aborted) throw cancelled(); }
      finally { clearTimeout(timer); signal.removeEventListener('abort', quit); }
      const busy = res && [403, 429].includes(res.status), again = !res || res.ok || res.status >= 500;
      // "Too many requests" closes the line for everybody, so typing on does not make it worse.
      if (busy) { line('apple').closed = settings.now() + Math.min(120, wait || 30) * 1000; throw oops('busy', 'Search needs a short break. Try again in a moment.'); }
      if (!again) throw oops('error', 'Search had a problem. Try again.');
      if (attempt >= 2) throw oops('unreachable', root.navigator?.onLine === false ? 'You are offline. Your own music still plays.' : 'Search cannot be reached right now.');
      await sleep((wait ? wait * 1000 : 400 * 2 ** attempt) + Math.random() * 200, signal);
    }
  }
  // Kept answer first. `later` gets the renewed one when the kept one was old.
  async function cached(key, signal, work, later) {
    const old = kept(key), renew = () => shared(key, signal, async s => { const v = await work(s); if (v) keep(key, v); return v; }).then(v => structuredClone(v));
    if (!old) return { value: await renew(), cached: false };
    if (!old.fresh) renew().then(v => later?.(v), () => {});
    return { value: old.value, cached: true };
  }

  // ---------- One shape for everything ----------
  const fold = s => String(s ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’‘`´]/g, '').replace(/&/g, ' and ').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
  const VERSIONS = [['remix', /\b(remix(ed)?|rmx|mash ?up|bootleg)\b/], ['live', /\blive\b|\bunplugged\b|\bconcert\b/], ['sped_up', /\bsped ?up\b|\bspeed up\b|\bnightcore\b/], ['slowed', /\bslowed\b|\breverb\b/], ['cover', /\bcover\b|\btribute\b|\bin the style of\b|\boriginally (performed|recorded|by)\b|\bmade famous\b/], ['instrumental', /\binstrumental\b|\bkaraoke\b|\bbacking track\b|\bminus one\b/], ['acapella', /\ba ?cap?pella\b/], ['acoustic', /\bacoustic\b|\bstripped\b/], ['extended', /\bextended\b/], ['edit', /\bedit\b/], ['demo', /\bdemo\b/], ['remaster', /\bremaster(ed)?\b/]];
  const notes = s => (String(s).match(/\([^)]*\)|\[[^\]]*\]|\s[-–—]\s.*$/g) || []).join(' '), versionsOf = title => { const n = fold(notes(title)); return VERSIONS.filter(([, re]) => re.test(n)).map(v => v[0]); };
  const FEAT = /\s*[([]\s*(?:feat\.?|ft\.?|featuring|with)\s+([^)\]]+)[)\]]/i, base = title => fold(String(title).replace(FEAT, '').replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').replace(/\s[-–—]\s.*$/, ' ')) || fold(title);
  const names = s => fold(String(s ?? '').replace(/\s*(,|&|\bfeat\.?|\bft\.?|\bx\b)\s*/gi, '\n')) ? String(s).split(/\s*(?:,|&|\bfeat\.?\s|\bft\.?\s|\sx\s|\sand\s)\s*/i).map(fold).filter(Boolean) : [], sameArtist = (a, b) => fold(a) === fold(b) || names(a).some(n => names(b).includes(n));
  const sameSong = (a, b) => base(a.title) === base(b.title) && sameArtist(a.artist, b.artist) && versionsOf(a.title).filter(v => v !== 'remaster').join() === versionsOf(b.title).filter(v => v !== 'remaster').join() && !(a.durationMs && b.durationMs && Math.abs(a.durationMs - b.durationMs) > 10000);
  const web = u => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) && /(^|\.)(apple\.com|mzstatic\.com)$/.test(x.hostname) ? 'https:' + x.href.slice(x.protocol.length) : null; } catch { return null; } }, art = (u, size = 600) => web(u)?.replace(/\/\d+x\d+bb\./, `/${size}x${size}bb.`) || null;
  const say = v => typeof v === 'string' ? v.slice(0, 300) : '', num = v => Number.isSafeInteger(v) && v > 0 ? v : null;
  const songOf = r => ({ kind: 'song', id: 'itunes:' + r.trackId, title: say(r.trackName), artist: say(r.artistName), artistId: '', featuredArtists: (FEAT.exec(r.trackName)?.[1] || '').split(/\s*(?:,|&)\s*/).filter(Boolean), album: say(r.collectionName), albumId: '', releaseId: '', releaseDate: say(r.releaseDate).slice(0, 10), releaseType: null, durationMs: num(r.trackTimeMillis), artwork: art(r.artworkUrl100), isrc: null, versions: versionsOf(r.trackName), note: '', matchScore: null, appleMusicUrl: web(r.trackViewUrl), source: 'itunes', genre: say(r.primaryGenreName) || null, disc: num(r.discNumber) || 1, position: num(r.trackNumber), apple: { song: num(r.trackId), album: num(r.collectionId), artist: num(r.artistId) } });
  const albumOf = r => ({ kind: 'album', id: 'itunes:' + r.collectionId, title: say(r.collectionName).replace(/ - (Single|EP)$/, ''), artist: say(r.artistName), artistId: '', featuredArtists: [], releaseDate: say(r.releaseDate).slice(0, 10), releaseType: / - Single$/.test(r.collectionName) ? 'Single' : / - EP$/.test(r.collectionName) ? 'EP' : 'Album', trackCount: num(r.trackCount), artwork: art(r.artworkUrl100), label: null, source: 'itunes', appleMusicUrl: web(r.collectionViewUrl), apple: { album: num(r.collectionId), artist: num(r.artistId) } });
  const isSong = r => r.kind === 'song' && r.trackId && r.trackName && r.artistName, isAlbum = r => r.wrapperType === 'collection' && r.collectionId && r.collectionName && r.artistName;

  // Karaoke and copies "in the style of" go last, unless they were asked for. The same song on several albums is shown once.
  function rank(songs, query) {
    const q = fold(query), asked = VERSIONS.filter(([, re]) => re.test(q)).map(v => v[0]), words = q.split(' '), once = new Map();
    const points = (s, i) => { const all = fold(`${s.title} ${s.artist}`), title = base(s.title), own = s.versions.filter(v => v !== 'remaster' && !asked.includes(v)); return words.filter(w => all.includes(w)).length / words.length + (title === q || `${title} ${fold(s.artist)}` === q || `${fold(s.artist)} ${title}` === q ? .3 : 0) - (own.length ? .35 : 0) - (own.some(v => v === 'cover' || v === 'instrumental') ? .5 : 0) - i / 60; };
    for (const x of songs.map((s, i) => ({ s, p: points(s, i) })).sort((a, b) => b.p - a.p)) { const k = [base(x.s.title), fold(x.s.artist), x.s.versions.filter(v => v !== 'remaster').join()].join('|'); const old = once.get(k); if (!old) once.set(k, Object.assign(x.s, { order: songs.indexOf(x.s), releases: 1 })); else { old.releases++; old.order = Math.min(old.order, songs.indexOf(x.s)); } }
    return [...once.values()]; // `order` is the place in Apple's own answer, `releases` on how many records the song appears
  }

  // ---------- Search ----------
  // The catalog of a country sometimes lists only a live version or a remix. Then the larger one is asked once for the original.
  const clean = s => !s.versions.some(v => v !== 'remaster');
  // Apple may be blocked, busy or slow on somebody's connection. Then our own server is asked, and its songs are put in Apple's shape.
  async function viaServer(q, country, signal) {
    const { results = [] } = await AG.discover.searchMusic(q, { limit: 25, country, signal }), seen = new Set();
    const rows = results.map(r => { const link = /\/(\d+)\?(?:.*&)?i=(\d+)/.exec(r.appleMusicUrl || ''), id = Number(/^itunes:(\d+)$/.exec(r.id)?.[1] || link?.[2]); if (!id || seen.has(id)) return null; seen.add(id);
      return { wrapperType: 'track', kind: 'song', trackId: id, trackName: r.title + (r.featuredArtists?.length && !FEAT.test(r.title) ? ` (feat. ${r.featuredArtists.join(' & ')})` : ''), artistName: r.artist, collectionId: Number(link?.[1]) || undefined, collectionName: r.album, trackTimeMillis: r.durationMs, artworkUrl100: r.artwork, trackViewUrl: r.appleMusicUrl, releaseDate: r.releaseDate, primaryGenreName: r.genre }; }).filter(Boolean);
    if (!rows.length) throw oops('unreachable', 'Search cannot be reached right now.'); return rows;
  }
  async function catalog(params, s) {
    const main = apple('search', params, s); if (!AG.discover?.searchMusic) return main;
    let timer; const late = new Promise(ok => { timer = setTimeout(ok, settings.patience); }), failed = main.then(() => new Promise(() => {}), error => { if (error.code === 'cancelled') throw error; });
    try { return await Promise.any([main, Promise.race([late, failed]).then(() => viaServer(params.term, params.country, s))]); }
    catch { return await main; } // both failed: Apple's own reason is the useful one
    finally { clearTimeout(timer); }
  }
  async function find(q, country, s) {
    const rows = await catalog({ term: q, media: 'music', entity: 'song,album', limit: 50, country }, s), songs = rows.filter(isSong), key = fold(q); let all = songs; const top = rank(songs.map(songOf), q)[0];
    if (top && !clean(top) && !VERSIONS.some(([, re]) => re.test(key)) && key.includes(base(top.title)) && !songs.map(songOf).some(x => clean(x) && base(x.title) === base(top.title) && sameArtist(x.artist, top.artist))) {
      try { const more = (await apple('search', { term: q, media: 'music', entity: 'song', limit: 25, country: country === 'US' ? 'GB' : 'US' }, s)).filter(isSong).filter(r => { const x = songOf(r); return clean(x) && base(x.title) === base(top.title) && sameArtist(x.artist, top.artist); }); all = [...more, ...songs]; } catch (error) { if (error.code === 'cancelled') throw error; /* the first answer is still useful */ }
    }
    const raw = new Map(all.map(r => ['itunes:' + r.trackId, r])); return { songs: rank(all.map(songOf), q), raw, albums: rows.filter(isAlbum) };
  }
  // The same search as rows of Apple, best first, for a page that reads them itself. `shape` runs once and its result is kept.
  const rowsKey = (q, country) => `r:${country}:${fold(q) || q}`, tidy = q => String(q ?? '').replace(/\s+/g, ' ').trim().slice(0, 120);
  const rows = async (query, { signal, shape = x => x, onRenew, country = settings.country } = {}) => { const q = tidy(query); if (!q) return []; return (await cached(rowsKey(q, country), signal, async s => { const f = await find(q, country, s); return shape([...f.songs.map(x => f.raw.get(x.id)), ...f.albums]); }, onRenew)).value; };
  const hasRows = (query, country = settings.country) => !!kept(rowsKey(tidy(query), country));

  async function search(query, { signal, country = settings.country, onRenew } = {}) {
    const q = String(query ?? '').replace(/\s+/g, ' ').trim().slice(0, 120); if (!q) return { query: q, results: [], albums: [], cached: false };
    const work = async s => { const f = await find(q, country, s); return { results: f.songs, albums: f.albums.map(albumOf).slice(0, 12) }; };
    const r = await cached(`s:${country}:${fold(q) || q}`, signal, work, onRenew && (v => onRenew({ query: q, ...v, cached: false }))); return { query: q, ...r.value, cached: r.cached };
  }
  // The music database adds its ids and what Apple does not list. The order on screen never changes while somebody reads it.
  function merge(first, more) {
    const out = first.map(s => ({ ...s })), extra = [];
    for (const m of more) { const s = out.find(x => x.source === 'itunes' && !x.recordingId && sameSong(x, m)); if (s) { if (m.source === 'musicbrainz') { s.recordingId = m.id; for (const k of ['artistId', 'albumId', 'releaseId', 'releaseType', 'isrc']) s[k] ||= m[k]; } } else if (!out.some(x => sameSong(x, m)) && !extra.some(x => sameSong(x, m))) extra.push(m); }
    return [...out, ...extra];
  }

  // Finished words while typing: what was searched before, then names from the library.
  function suggest(text, tracks = AG.library?.tracks || [], limit = 6) {
    const q = fold(text); if (!q) return []; const out = new Map(), add = (label, kind) => { const k = fold(label); if (k && k !== q && !out.has(k)) out.set(k, { text: label, kind }); }, hit = s => { const k = fold(s); return k.startsWith(q) || k.includes(' ' + q); };
    for (const t of tracks) { if (t.hidden) continue; if (hit(t.artist)) add(t.artist, 'artist'); if (hit(t.title)) add(t.title, 'song'); if (t.album && hit(t.album)) add(t.album, 'album'); }
    for (const [k, row] of [...memory].reverse()) if (k.startsWith('s:')) for (const s of (row.value.results || []).slice(0, 12)) { if (hit(s.artist)) add(s.artist, 'artist'); if (hit(s.title)) add(s.title.replace(FEAT, ''), 'song'); }
    return [...out.values()].slice(0, limit);
  }

  // Same use as AG.discover.createSearch. Also in the state: albums, suggestions, refining (more is on its way), ms (time to the first answer).
  // `local` and `suggestions` are filled at once. Answers of an older text are never drawn.
  function createSearch({ onState, delay = 160, minLetters = 2, tracks, limit = 12, enrich = true, enrichDelay = 700, country = settings.country }) {
    let timer, stop, last = null, all = [], state = { status: 'idle', query: '', local: [], suggestions: [], results: [], albums: [], hasMore: false, refining: false, error: null, ms: null };
    const own = () => typeof tracks === 'function' ? tracks() : tracks, set = next => { state = { ...state, ...next }; onState?.(state); }, halt = () => { clearTimeout(timer); stop?.abort(); stop = null; };
    const draw = (more = {}) => { const n = Math.max(limit, state.results.length); set({ status: all.length || state.albums.length || more.albums?.length ? 'results' : 'empty', results: all.slice(0, n), hasMore: all.length > n, ...more }); };
    async function run(query) {
      halt(); const mine = stop = new AbortController(), started = settings.now(), gone = () => stop !== mine; if (state.status !== 'loading') set({ status: 'loading', error: null });
      const wants = enrich && AG.discover?.searchMusic; let first = null, problem = null;
      try { first = await search(query, { country, signal: mine.signal, onRenew: v => { if (!gone()) { all = merge(v.results, all.filter(x => x.source === 'musicbrainz')); draw({ albums: v.albums }); } } }); } catch (error) { if (gone() || error.code === 'cancelled') return; problem = error; }
      if (gone()) return;
      if (first) { all = first.results; draw({ albums: first.albums, ms: settings.now() - started, refining: !!wants }); }
      if (!wants) { if (problem) set({ status: 'error', error: problem }); return; }
      try { if (first) await sleep(enrichDelay, mine.signal); const more = await AG.discover.searchMusic(query, { limit: 25, country, signal: mine.signal }); if (gone()) return; all = merge(all, more.results || []); draw({ refining: false, error: null }); }
      catch (error) { if (gone() || error.code === 'cancelled') return; if (first) set({ refining: false }); else set({ status: 'error', error: problem || error, refining: false }); }
    }
    function type(text, now = false) {
      const query = String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, 120); if (query === last && !now) return; last = query; halt();
      const library = own(), local = AG.discover?.searchLibrary ? AG.discover.searchLibrary(query, library) : [], suggestions = suggest(query, library), letters = [...query.replace(/\s/g, '')].length, least = now || /[^\p{Script=Latin}\p{P}\p{M}\s]/u.test(query) ? 1 : minLetters;
      all = []; const ready = letters >= least && kept(`s:${country}:${fold(query) || query}`);
      set({ status: letters < least ? 'idle' : 'loading', query, local, suggestions, results: [], albums: [], hasMore: false, refining: false, error: null, ms: null });
      if (letters < least) return; if (now || ready) run(query); else timer = setTimeout(run, delay, query);
    }
    return { type, now: text => type(text, true), more: () => { if (state.hasMore) { const n = state.results.length + limit; set({ results: all.slice(0, n), hasMore: all.length > n }); } }, cancel: () => { halt(); last = null; set({ status: 'idle', refining: false }); }, get state() { return state; } };
  }

  // ---------- Album: the track list at once, label and database ids later through onMore ----------
  // `want` is a song or album of a search, or { album, artist }.
  async function album(want, { signal, country = settings.country, onMore, enrich = true } = {}) {
    const title = say(want.kind === 'album' ? want.title : want.album || want.title), artist = say(want.artist); if (!title) throw oops('invalid_request', 'Which album?');
    const id = num(want.apple?.album), key = `b:${country}:${id || fold(artist) + ':' + fold(title)}`;
    const work = async s => {
      let from = id;
      if (!from) { const found = (await apple('search', { term: `${artist} ${title}`.trim(), media: 'music', entity: 'album', limit: 15, country }, s)).filter(isAlbum), exact = fold(title.replace(/ - (Single|EP)$/i, '')), fits = found.filter(r => !artist || sameArtist(r.artistName, artist)); from = (fits.find(r => fold(albumOf(r).title) === exact) || fits.find(r => base(albumOf(r).title) === base(title)))?.collectionId; if (!from) throw oops('not_found', 'This album was not found.'); }
      const rows = await apple('lookup', { id: from, entity: 'song', limit: 200, country }, s), head = rows.find(isAlbum); if (!head) throw oops('not_found', 'This album was not found.');
      const tracks = rows.filter(isSong).map(songOf).sort((a, b) => a.disc - b.disc || a.position - b.position), length = tracks.reduce((n, t) => n + (t.durationMs || 0), 0);
      return { ...albumOf(head), trackCount: tracks.length || num(head.trackCount), durationMs: length || null, tracks };
    };
    const r = await cached(key, signal, work), out = r.value;
    if (enrich && onMore && AG.discover?.getAlbumDetails) AG.discover.getAlbumDetails({ album: out.title, artist: out.artist, albumId: want.albumId }, { signal }).then(({ album: m, relatedReleases = [] }) => {
      if (signal?.aborted || !m || base(m.title) !== base(out.title) || !sameArtist(m.artist, out.artist)) return;
      onMore({ ...out, albumId: m.id, releaseId: m.releaseId, label: m.label || null, firstReleaseDate: m.firstReleaseDate || '', releaseType: m.releaseType || out.releaseType, tracks: out.tracks.map(t => { const x = m.tracks.find(y => sameSong(t, { ...y, artist: y.artist || m.artist })); return x ? { ...t, recordingId: x.recordingId, isrc: x.isrc } : t; }), relatedReleases });
    }).catch(() => {});
    return { ...out, cached: r.cached };
  }

  // ---------- Artist: songs and albums at once, photo and life story later through onMore ----------
  async function artist(want, { signal, country = settings.country, onMore, enrich = true } = {}) {
    const name = say(typeof want === 'string' ? want : want.name || want.artist).trim(); if (!name) throw oops('invalid_request', 'Which artist?'); const known = num(want.apple?.artist);
    const r = await cached(`a:${country}:${known || fold(name)}`, signal, async s => {
      let from = known, songs = [];
      if (!from) { songs = (await apple('search', { term: name, media: 'music', entity: 'song', attribute: 'artistTerm', limit: 50, country }, s)).filter(isSong); const mine = songs.find(x => fold(x.artistName) === fold(name)) || songs.find(x => sameArtist(x.artistName, name)); if (!mine) throw oops('not_found', 'This artist was not found.'); from = mine.artistId; }
      const [a, b] = await Promise.all([apple('lookup', { id: from, entity: 'album', limit: 100, country }, s), songs.length ? songs : apple('lookup', { id: from, entity: 'song', limit: 50, country }, s)]), who = a.find(x => x.wrapperType === 'artist');
      const seen = new Set(), albums = a.filter(isAlbum).map(albumOf).filter(x => { const k = fold(x.title) + x.releaseType; return !seen.has(k) && seen.add(k); }).sort((x, y) => y.releaseDate.localeCompare(x.releaseDate)), full = say(who?.artistName) || name;
      return { name: full, genre: say(who?.primaryGenreName) || null, topSongs: rank(b.filter(isSong).filter(x => sameArtist(x.artistName, full)).map(songOf), full).slice(0, 50), albums: albums.filter(x => x.releaseType === 'Album'), singles: albums.filter(x => x.releaseType !== 'Album'), apple: { artist: from } };
    });
    if (enrich && onMore && AG.discover?.getArtistDetails) AG.discover.getArtistDetails(r.value.name, { signal }).then(m => { if (!signal?.aborted && m.artist && fold(m.artist.name) === fold(r.value.name)) onMore({ ...r.value, ...{ artistId: m.artist.id, genres: m.artist.genres, biography: m.artist.biography, photo: m.artist.photo, area: m.artist.area, activeFrom: m.artist.activeFrom, relatedArtists: m.relatedArtists || [] } }); }).catch(() => {});
    return { ...r.value, cached: r.cached };
  }
  // For apps with their own shape: the same kept answers, spacing and breaks. `shape` turns Apple's rows into what is kept.
  const ask = (path, params, { signal, shape = rows => rows, onRenew } = {}) => cached(`r:${path}?${new URLSearchParams(params)}`, signal, async s => shape(await apple(path, params, s)), onRenew).then(r => r.value), has = (path, params) => !!kept(`r:${path}?${new URLSearchParams(params)}`);
  // Loads what will probably be opened next, only when there is room in the line.
  const warm = want => { const l = line('apple'); if (l.tokens >= 3 && l.closed < settings.now()) album(want, { enrich: false }).catch(() => {}); };
  function forget() { memory.clear(); const d = disk(); if (d) for (const k of Object.keys(d)) if (k.startsWith(PREFIX)) d.removeItem(k); }

  AG.quick = { search, createSearch, suggest, album, artist, ask, has, warm, forget, merge, sameSong, use: changes => Object.assign(settings, changes), reset: () => { memory.clear(); lines.clear(); running.clear(); }, rows, hasRows, picture: u => art(u), hasSearch: (query, country = settings.country) => !!kept(`s:${country}:${fold(tidy(query)) || tidy(query)}`), remembered: () => [...memory].reverse().filter(([k]) => k.startsWith('s:')).flatMap(([, r]) => [...(r.value.results || []).slice(0, 25), ...(r.value.albums || [])]) };
  if (typeof module !== 'undefined') module.exports = AG.quick;
})(typeof window !== 'undefined' ? window : globalThis);
