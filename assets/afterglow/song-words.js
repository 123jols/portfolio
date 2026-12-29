// AG.songWords: the words of a song, or the true reason why there are none. Every surface asks here. Browser and Node.
// get(track, { signal }) -> promise of { state: 'ready' | 'none', lines, credit: { text, url, licence }, timing: 'word' | 'line', reason }
// now(track) -> the same at once, or { state: 'loading' }.  on(fn) -> off; fn(track, answer).
// Order: the listener's own words, words measured by us (js/open-lyrics.js), LRCLIB for songs whose licence and origin allow it. Nothing is guessed. The rules are explained in docs/PROVIDERS.md.
(root => {
  const AG = root.AG = root.AG || {};
  // NonCommercial licences count only while Afterglow and Joelito OS are free and earn nothing. Set nonCommercial to false otherwise.
  const settings = { nonCommercial: true, lookup: true };
  const NEAR = 2, WAIT = 12000, GAP = 300, API = 'https://lrclib.net/api/search?';
  const none = reason => ({ state: 'none', lines: null, credit: null, timing: null, reason });
  const ready = (lines, credit) => ({ state: 'ready', lines, credit: credit || null, timing: lines.some(l => l.words?.length) ? 'word' : 'line', reason: null });

  // ---------- may the words be shown? Only from what the track says about itself ----------
  // 'by', 'by-sa', 'by-nc-sa', 'zero' … or null for everything that is not a Creative Commons licence or the public domain.
  function licenceOf(track) {
    const url = String(track.licence?.url || ''), name = String(track.licence?.name || '').trim();
    const m = /^https?:\/\/(?:www\.)?creativecommons\.org\/(?:licenses|licences|publicdomain)\/([a-z-]+)/i.exec(url); if (m) return m[1].toLowerCase(); if (url) return null;
    if (/^(cc0|public domain)\b/i.test(name)) return 'zero'; const n = /\bcc[ -]?(by(?:[ -](?:nc|nd|sa))*)\b/i.exec(name); return n ? n[1].toLowerCase().replace(/ /g, '-') : null;
  }
  const allowed = code => /^(zero|mark|by|by-sa)$/.test(code || '') || (settings.nonCommercial && /^by-nc(-sa)?$/.test(code || ''));
  const versionOf = track => [...new Set([track.version, AG.match.split(track.title).version].join(',').split(',').filter(Boolean))];
  const close = (a, b) => a > 0 && b > 0 && Math.abs(a - b) <= NEAR;
  // The song of our checked catalogue that this recording is, or null.
  const known = track => (AG.openCatalog || []).find(t => t.id === track.id) || (AG.openCatalog || []).find(t => AG.match.same(t, track) && close(t.duration, track.duration)) || null;
  // Anybody can upload to an archive and choose a licence there. So the release must be one we checked, or come from the artist's confirmed account.
  const trusted = track => track.artistVerified === true || !!known(track) || (AG.openCatalog || []).some(t => t.source?.url && t.source.url === track.source?.url && AG.match.sameArtist(t.artist, track.artist));
  // null when the words may be shown, else the reason.
  function refuse(track) {
    const version = versionOf(track); if (track.instrumental === true || version.includes('instrumental')) return 'instrumental';
    if (track.store !== 'open' && !track.licence) return 'not_licensed';
    if (version.some(v => !/^(live|acoustic|acapella|demo|extended)$/.test(v))) return 'not_licensed'; // a cover or remix holds somebody else's words
    return allowed(licenceOf(track)) && trusted(track) ? null : 'not_licensed';
  }

  // ---------- which of the found words belong to this recording ----------
  const bag = x => new Set(AG.match.key(x.plainLyrics || x.syncedLyrics || '').split(' ')), alike = (a, b) => { let n = 0; for (const w of a) if (b.has(w)) n++; return n / Math.max(1, Math.min(a.size, b.size)); };
  function linesOf(text, duration) {
    const lines = []; for (const l of AG.lyrics.parse(text || '')) { const last = lines.at(-1); if (/^[♪♫\s.…*-]*$/.test(l.text)) { if (last && !last.end && l.time > last.time) last.end = l.time; } else lines.push({ time: l.time, text: l.text }); }
    return lines.length > 1 && lines.every((l, i) => l.time >= 0 && l.time < duration + 1 && (!i || l.time > lines[i - 1].time)) ? lines : null;
  }
  // rows as LRCLIB gives them -> { row, lines } or { reason }
  function choose(rows, track) {
    const { split, sameArtist, key } = AG.match, version = versionOf(track).sort().join(','), title = split(track.title), album = a => key(String(a || '').replace(/[([][^)\]]*[)\]]/g, '')), mine = album(track.album);
    const other = r => /\b(instrumentals?|karaoke|remix(es|ed)?|tribute|covers?)\b/i.test(r.albumName || '') || (/\blive\b/i.test(r.albumName || '') && !/\blive\b/i.test(track.album || ''));
    const named = (Array.isArray(rows) ? rows : []).filter(r => r && split(r.trackName || '').core === title.core && sameArtist(r.artistName, track.artist)); if (!named.length) return { reason: 'not_found' };
    const fit = named.filter(r => split(r.trackName).version === version && !other(r) && close(+r.duration, track.duration)); if (!fit.length) return { reason: 'wrong_match' };
    if (fit.every(r => r.instrumental)) return { reason: 'instrumental' };
    const timed = fit.filter(r => !r.instrumental && r.syncedLyrics).map(row => ({ row, lines: linesOf(row.syncedLyrics, track.duration), words: bag(row) })).filter(x => x.lines); if (!timed.length) return { reason: 'not_found' };
    if (track.instrumental !== false) return { reason: 'wrong_match' }; // nobody confirmed that this recording is sung: people do attach the words of another song with the same name
    const points = x => (mine && album(x.row.albumName).includes(mine) ? 2 : 0) + timed.filter(y => y !== x && alike(x.words, y.words) > .8).length / timed.length - Math.abs(x.row.duration - track.duration) / 4;
    timed.forEach(x => { x.points = points(x); }); timed.sort((a, b) => b.points - a.points || a.row.id - b.row.id);
    const best = timed[0], rival = timed.find(x => x !== best && best.points - x.points < 1 && alike(best.words, x.words) < .6); return rival ? { reason: 'wrong_match' } : best;
  }

  // ---------- asking ----------
  const answers = new Map(), jobs = new Map(), heard = new Set(), given = new WeakSet(); let line = Promise.resolve(), quietUntil = 0;
  const idOf = t => [t.id, t.title, t.artist, t.duration, t.instrumental, t.version, t.licence?.url, settings.nonCommercial, settings.lookup].join('\n');
  const creditOf = (track, how) => ({ text: `Words: ${track.artist}, ${track.licence?.name || 'open licence'}. ${how}`, url: track.source?.url || track.licence?.url || null, licence: track.licence?.url || null });
  const own = track => { const l = track.lines; return Array.isArray(l) && l.length && !given.has(l) ? ready(l, null) : null; };
  function put(track, answer) { if (answer.state === 'ready' && !own(track)) { given.add(answer.lines); track.lines = answer.lines; track.lyricsCredit = answer.credit; } return answer; }
  // What can be said without the network, or null.
  function decide(track) {
    const mine = own(track); if (mine) return mine; const no = refuse(track); if (no) return none(no);
    const words = AG.openLyrics?.[known(track)?.id]; if (words?.lines?.length) return ready(words.lines, words.credit);
    if (!settings.lookup) return none('not_found'); return track.duration > 0 ? null : none('wrong_match');
  }
  const tell = (track, answer) => { for (const fn of [...heard]) try { fn(track, answer); } catch (error) { console.error(error); } };
  const sleep = ms => new Promise(done => setTimeout(done, ms));
  async function ask(track, signal) {
    if (Date.now() < quietUntil) return none('offline');
    const stop = new AbortController(), end = () => stop.abort(), timer = setTimeout(end, WAIT); signal.addEventListener('abort', end); if (signal.aborted) end();
    try {
      const r = await root.fetch(API + new URLSearchParams({ track_name: track.title, artist_name: track.artist }), { signal: stop.signal, credentials: 'omit', referrerPolicy: 'no-referrer', headers: { 'Lrclib-Client': 'Afterglow v1' } });
      if (r.status === 404) return none('not_found'); if (!r.ok) { if (r.status === 429 || r.status === 503) quietUntil = Date.now() + Math.min(600, Math.max(5, +r.headers.get('retry-after') || 30)) * 1300; return none('offline'); }
      const found = choose(await r.json(), track); return found.lines ? ready(found.lines, creditOf(track, 'Line times from LRCLIB.')) : none(found.reason);
    } catch { return none('offline'); } finally { clearTimeout(timer); signal.removeEventListener('abort', end); }
  }
  const cancelled = () => Object.assign(new Error('Cancelled'), { name: 'AbortError', code: 'cancelled' });
  function get(track, { signal } = {}) {
    if (!track) return Promise.resolve(none('not_found')); if (signal?.aborted) return Promise.reject(cancelled());
    const id = idOf(track), at = decide(track) || answers.get(id); if (at) { const before = track.lines; put(track, at); if (track.lines !== before) tell(track, at); return Promise.resolve(at); }
    let job = jobs.get(id);
    if (!job) {
      const stop = new AbortController(); job = { waiting: 0, stop, tracks: new Set() }; jobs.set(id, job);
      job.done = line = line.then(async () => {
        if (stop.signal.aborted) return none('offline'); const answer = await ask(track, stop.signal); if (jobs.get(id) === job) jobs.delete(id); if (stop.signal.aborted) return answer;
        if (answer.reason !== 'offline') answers.set(id, answer); else failed.set(id, answer); for (const t of job.tracks) { put(t, answer); tell(t, answer); } return answer;
      });
      line = job.done.then(() => sleep(GAP)); failed.delete(id);
    }
    job.tracks.add(track); job.waiting++;
    return new Promise((done, fail) => {
      const quit = () => { if (!--job.waiting && jobs.get(id) === job) { jobs.delete(id); job.stop.abort(); } fail(cancelled()); };
      signal?.addEventListener('abort', quit, { once: true }); job.done.then(answer => { signal?.removeEventListener('abort', quit); done(answer); }, fail);
    });
  }
  const failed = new Map();
  function now(track) { if (!track) return none('not_found'); const id = idOf(track), at = decide(track) || answers.get(id) || (jobs.has(id) ? null : failed.get(id)); return at ? put(track, at) : { state: 'loading', lines: null, credit: null, timing: null, reason: null }; }
  const on = fn => { heard.add(fn); return () => heard.delete(fn); };

  AG.songWords = { get, now, on, settings, choose, refuse, licenceOf, linesOf, creditOf };
  // Asked for whenever a song is chosen, and again when the connection comes back.
  if (typeof document !== 'undefined') {
    const current = () => { const t = AG.player?.now?.track; if (t) get(t).catch(() => {}); };
    const start = () => { AG.player?.on?.('track', current); current(); }; document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', start) : setTimeout(start);
    root.addEventListener('online', () => { quietUntil = 0; current(); });
  }
  if (typeof module !== 'undefined') module.exports = AG.songWords;
})(typeof window !== 'undefined' ? window : globalThis);
