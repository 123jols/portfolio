// Music discovery for Afterglow and Joelito OS: asks the Afterglow server, which asks n8n. No keys here. Browser and Node.
(root => {
  const AG = root.AG = root.AG || {};
  const settings = { base: '/api/discover', country: 'PH' }, WAIT = { search: 45, video: 45, lyrics: 50, artist: 80, album: 80, song: 100, recommendations: 80, health: 12 };
  const guest = () => typeof location !== 'undefined' && !/^https?:$/.test(location.protocol); // opened as a file: there is no server
  class DiscoverError extends Error { constructor(code, message, status = 0, retryAfter = null) { super(message); this.name = 'DiscoverError'; this.code = code; this.status = status; this.retryAfter = retryAfter; } }

  // ---------- Requests ----------
  const known = new Map(); // answers for this page only, gone after a reload
  async function ask(name, body, { signal, fresh = false } = {}) {
    if (signal?.aborted) throw new DiscoverError('cancelled', 'Cancelled.');
    if (guest() && !/^https?:/.test(settings.base)) throw new DiscoverError('offline', 'Music discovery needs the Afterglow server.');
    const id = name + JSON.stringify(body ?? null), keep = !['health', 'recommendations'].includes(name);
    if (keep && !fresh && known.has(id)) return structuredClone(known.get(id));
    const stop = new AbortController(), cancel = () => stop.abort(); let late = false; const timer = setTimeout(() => { late = true; stop.abort(); }, WAIT[name] * 1000); signal?.addEventListener('abort', cancel, { once: true });
    try {
      const res = await fetch(`${settings.base}/${name}`, { method: body ? 'POST' : 'GET', signal: stop.signal, cache: 'no-store', credentials: 'same-origin', headers: { Accept: 'application/json', ...(body && { 'Content-Type': 'application/json', 'X-Afterglow': '1' }) }, body: body && JSON.stringify(body) });
      let data; try { data = await res.json(); } catch (error) { if (stop.signal.aborted) throw error; throw new DiscoverError('bad_answer', 'Music discovery sent an answer that could not be read.', res.status); }
      if (!res.ok || data?.success !== true) throw Object.assign(new DiscoverError(data?.error?.code || 'error', data?.error?.message || (typeof data?.error === 'string' ? data.error : 'Music discovery had a problem.'), res.status, Number(res.headers.get('Retry-After')) || null), { data });
      const unfinished = data.provider?.status && data.provider.status !== 'ok' || data.status === 'provider_unavailable' || data.errors?.length || Object.values(data.providers || {}).some(s => ['rate_limited', 'timeout', 'unreachable', 'error'].includes(s));
      if (keep && !unfinished) { known.set(id, data); if (known.size > 60) known.delete(known.keys().next().value); }
      return structuredClone(data);
    } catch (error) {
      if (error instanceof DiscoverError) throw error;
      if (late) throw new DiscoverError('timeout', 'That took too long. Try again.'); if (signal?.aborted) throw new DiscoverError('cancelled', 'Cancelled.');
      throw new DiscoverError('unreachable', 'Music discovery cannot be reached right now.');
    } finally { clearTimeout(timer); signal?.removeEventListener('abort', cancel); }
  }
  const drop = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length)));
  const MBID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i, mbid = v => MBID.test(v || '') ? v : undefined;
  // Takes a search result, or one of your own library tracks (their `duration` is in seconds).
  const facts = t => { const ms = t.durationMs ?? (t.durationSeconds ? t.durationSeconds * 1000 : t.duration ? t.duration * 1000 : null); return { title: t.title, artist: t.artist, album: t.album, featuredArtists: t.featuredArtists, durationMs: ms ? Math.round(ms) : undefined }; };

  // ---------- The functions ----------
  const searchMusic = (query, { type = 'all', limit = 10, offset = 0, country = settings.country, ...how } = {}) => ask('search', { query: String(query ?? '').trim(), type, limit, offset, country }, how);
  const getSongDetails = (track, { include, country = settings.country, ...how } = {}) => ask('song', drop({ ...facts(track), recordingId: mbid(track.recordingId) || mbid(track.source === 'musicbrainz' ? track.id : ''), albumId: mbid(track.albumId), isrc: track.isrc, country, include }), how);
  const getMusicVideos = (track, { country = settings.country, limit, ...how } = {}) => ask('video', drop({ ...facts(track), country, limit }), how);
  const getSynchronizedLyrics = (track, { offsetMs, ...how } = {}) => ask('lyrics', drop({ ...facts(track), featuredArtists: undefined, lrclibId: track.lrclibId, offsetMs }), how);
  const getArtistDetails = (artist, { type, limit, offset, ...how } = {}) => ask('artist', drop({ ...(typeof artist === 'string' ? { artist } : { artist: artist.name || artist.artist, artistId: mbid(artist.artistId || artist.id) }), type, limit, offset }), how);
  const getAlbumDetails = (album, how = {}) => ask('album', drop(typeof album === 'string' ? { album } : { album: album.album || album.title, artist: album.artist, albumId: mbid(album.albumId), releaseId: mbid(album.releaseId) }), how);
  async function checkBackendHealth(how = {}) { try { const r = await ask('health', null, how); return { online: true, configured: r.configured === true, version: r.version, checkedAt: r.timestamp, message: r.configured ? null : 'The webhook key is missing on the server.' }; } catch (error) { return { online: false, configured: error.code !== 'not_configured', code: error.code, message: error.message }; } }

  // On Repeat and Forgotten Favorites are made here, from data that stays on this computer.
  // Nothing personal is sent unless `consent` is exactly true, and then only the fields you pass.
  async function getRecommendations(preferences = {}, how = {}) {
    const { consent, history = [], shelves, limit = 12, ...rest } = preferences, day = 86400000, now = Date.now(), wants = id => !shelves || shelves.includes(id);
    const card = (t, reason) => ({ id: '', libraryId: t.id ?? null, title: t.title, artist: t.artist, artwork: null, reason, source: 'this_device' }), local = [];
    if (wants('on-repeat')) local.push({ id: 'on-repeat', title: 'On Repeat', tracks: history.filter(t => t.plays >= 2 && now - (t.lastPlayed || 0) < 30 * day).sort((a, b) => b.plays - a.plays).slice(0, limit).map(t => card(t, `Played ${t.plays} times`)) });
    if (wants('forgotten-favorites')) local.push({ id: 'forgotten-favorites', title: 'Forgotten Favorites', tracks: history.filter(t => t.liked && t.lastPlayed && now - t.lastPlayed > 30 * day).sort((a, b) => a.lastPlayed - b.lastPlayed).slice(0, limit).map(t => card(t, `Last played ${Math.floor((now - t.lastPlayed) / day)} days ago`)) });
    const online = ['your-afterglow', 'midnight-drive', 'golden-hour', 'soft-focus', 'discover-something-new', 'late-night-in-cebu'].filter(wants), order = ['your-afterglow', 'on-repeat', 'midnight-drive', 'golden-hour', 'soft-focus', 'forgotten-favorites', 'discover-something-new', 'late-night-in-cebu'];
    const sort = l => l.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    if (!online.length) return { success: true, personalized: false, shelves: sort(local), backend: 'not_needed' };
    const share = consent === true ? drop({ favoriteArtists: rest.favoriteArtists, genres: rest.genres, recent: rest.recent, likes: rest.likes, skips: rest.skips, library: rest.library }) : {};
    try { const r = await ask('recommendations', { consent: consent === true, ...share, shelves: online, limit }, how); return { ...r, shelves: sort([...local, ...r.shelves]), backend: 'ok' }; }
    catch (error) { if (error.code === 'cancelled') throw error; return { success: true, personalized: false, shelves: sort(local), backend: error.code, message: error.message }; }
  }

  // ---------- Search box ----------
  const fold = s => String(s ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’‘`´]/g, '').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
  function searchLibrary(query, tracks = AG.library?.tracks || [], limit = 8) {
    const words = fold(query).split(' ').filter(Boolean); if (!words.length) return [];
    return tracks.filter(t => !t.hidden).map(t => { const title = fold(t.title), all = `${title} ${fold(t.artist)} ${fold(t.album)}`; return { t, points: words.every(w => all.includes(w)) ? 1 + (title.startsWith(words.join(' ')) ? 2 : 0) + (title.includes(words.join(' ')) ? 1 : 0) : 0 }; }).filter(x => x.points).sort((a, b) => b.points - a.points).slice(0, limit).map(x => x.t);
  }
  // const box = AG.discover.createSearch({ onState: draw }); input.oninput = () => box.type(input.value); form.onsubmit = () => box.now(input.value)
  // draw({ status, query, local, results, hasMore, error }) with status: idle, loading, results, empty or error. `local` is always filled at once.
  function createSearch({ onState, delay = 600, minLetters = 3, tracks, ...options }) {
    let timer, stop, last = '', state = { status: 'idle', query: '', local: [], results: [], hasMore: false, error: null };
    const set = next => { state = { ...state, ...next }; onState?.(state); }, halt = () => { clearTimeout(timer); stop?.abort(); stop = null; };
    async function run(query, offset = 0) {
      halt(); const mine = stop = new AbortController(); set({ status: 'loading', error: null, ...(offset ? {} : { results: [], hasMore: false }) });
      try { const r = await searchMusic(query, { ...options, offset, signal: mine.signal }); if (stop !== mine) return; const results = offset ? [...state.results, ...r.results] : r.results; set({ status: results.length ? 'results' : 'empty', results, hasMore: r.pagination?.hasMore === true }); }
      catch (error) { if (stop !== mine || error.code === 'cancelled') return; set({ status: 'error', error }); }
    }
    function type(text, now = false) {
      const query = String(text ?? '').trim().slice(0, 120); if (query === last && !now) return; last = query; halt();
      const local = searchLibrary(query, typeof tracks === 'function' ? tracks() : tracks), letters = [...query.replace(/\s/g, '')].length, short = /[^\p{Script=Latin}\p{P}\p{M}\s\p{N}]/u.test(query) ? 1 : now ? (/^\p{N}/u.test(query) ? 1 : 2) : minLetters; // one Chinese, Japanese or Korean letter can be a title
      if (letters < short) { set({ status: 'idle', query, local, results: [], hasMore: false, error: null }); return; }
      set({ status: 'loading', query, local, results: [], hasMore: false, error: null }); if (now) run(query); else timer = setTimeout(run, delay, query);
    }
    return { type, now: text => type(text, true), more: () => state.hasMore && state.status !== 'loading' && run(state.query, state.results.length), cancel: () => { halt(); set({ status: 'idle' }); }, get state() { return state; } };
  }

  // ---------- Helpers for the player ----------
  // Lyrics in the format of AG.lyrics: seconds, not milliseconds. An estimated line end is left out, as in AG.lyrics.parse.
  const toLines = lyrics => (lyrics?.lines || []).map(l => ({ time: l.startMs / 1000, text: l.text, ...(l.endMs != null && !l.endEstimated && { end: l.endMs / 1000 }), ...(l.words?.length && { words: l.words.map(w => ({ time: w.startMs / 1000, text: w.text })) }) }));
  // The official player address. The video must stay visible, with its own controls.
  const embedUrl = (video, { autoplay = false } = {}) => video?.embeddable && /^[\w-]{11}$/.test(video.videoId) ? `https://www.youtube-nocookie.com/embed/${video.videoId}?playsinline=1&rel=0&enablejsapi=1${autoplay ? '&autoplay=1' : ''}${typeof location !== 'undefined' && /^http/.test(location.origin) ? '&origin=' + encodeURIComponent(location.origin) : ''}` : null;
  const use = changes => Object.assign(settings, changes);

  AG.discover = { searchMusic, getSongDetails, getMusicVideos, getSynchronizedLyrics, getArtistDetails, getAlbumDetails, getRecommendations, checkBackendHealth, createSearch, searchLibrary, toLines, embedUrl, use, DiscoverError };
  if (typeof module !== 'undefined') module.exports = AG.discover;
})(typeof window !== 'undefined' ? window : globalThis);
