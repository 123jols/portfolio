// JOS.music: the one music system of Joelito OS. Every window, widget, menu and terminal command controls this and nothing else makes sound.
// The engine itself is shared with the Afterglow app (assets/afterglow/player.js). See docs/MUSIC.md.
(() => {
  const { pref } = JOS, AG = window.AG = window.AG || {}, P = AG.player, DATA = window.MUSIC || { tracks: [], playlists: [], projects: {} };
  const read = (k, d) => { try { return JSON.parse(pref.get(k)) ?? d; } catch (e) { return d; } }, emit = k => JOS.emit && JOS.emit(k);

  // ---------- tracks: the public collection, then what this visitor added ----------
  const wear = t => Object.assign(t, { len: t.duration || 0, tint: t.tint || (t.colors && t.colors[0]) || '#F29B7C', cover: /^(demo|open)$/.test(t.store) ? t.art : t.cover || null });
  const PUBLIC = DATA.tracks.map(t => wear({ profile: null, sound: 'audio', videoOffset: 0, files: {}, ...t, store: 'demo', peaks: t.peaks ? [...t.peaks].map(c => parseInt(c, 36) / 35) : null }));
  let T = [...PUBLIC], cur = T[0] || null, on = false, cued = true, book = null;
  AG.library = { tracks: T, url: async (t, kind) => t && t[kind] || null };
  const byId = id => T.find(t => t.id === id) || OPEN.find(t => t.id === id) || null;

  // Full songs that artists share under Creative Commons licences. The list is fetched when music is looked for, a song only when it is played.
  let OPEN = [], opening = null;
  const openMusic = () => opening ||= script('assets/afterglow/open-catalog.js').then(() => { OPEN = AG.openCatalog.filter(t => !t.hidden).map(t => wear({ files: {}, peaks: null, ...t, art: t.art && t.art.replace(/^assets\/open-/, 'assets/afterglow/open/') })); emit('musiclist'); return OPEN; }).catch(e => { opening = null; throw e; });
  // Their colours come from the cover, for the living desktop and the accents.
  async function colour(t) {
    if (t.colors || !t.art) return; t.colors = [];
    try {
      const img = new Image(); img.src = t.art; await img.decode(); const c = document.createElement('canvas'); c.width = c.height = 12; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, 12, 12); const d = x.getImageData(0, 0, 12, 12).data, l = [];
      for (let i = 0; i < d.length; i += 4) { const p = [d[i], d[i + 1], d[i + 2]], hi = Math.max(...p), lo = Math.min(...p); l.push({ p, sat: hi - lo, lum: (hi + lo) / 2 }); }
      const hex = p => '#' + p.map(v => Math.round(v).toString(16).padStart(2, '0')).join(''), vivid = [...l].sort((a, b) => b.sat * (b.lum > 60 ? 1 : .4) - a.sat * (a.lum > 60 ? 1 : .4)), far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])), one = vivid[0].p, two = (vivid.find(v => far(v.p, one) > 70) || vivid[20]).p, dark = [...l].sort((a, b) => a.lum - b.lum)[14].p;
      t.colors = [hex(one), hex(two), hex(dark)]; t.tint = t.colors[0]; if (cur === t) emit('music');
    } catch (e) { }
  }

  // The words of a song: from its own file, else from the shared rules (assets/afterglow/song-words.js), which look only at the song's licence and recording. Fetched with the first song that needs them.
  // t._words says how it stands: loading, lyrics, instrumental, unavailable (not allowed), none (nothing found), unsure (no safe match), file (a file without timed lyrics), offline.
  let singer = null; const WORDS = { not_licensed: 'unavailable', not_found: 'none', wrong_match: 'unsure', instrumental: 'instrumental', offline: 'offline' };
  const songbook = () => singer ||= (async () => { if (!AG.match) await script('assets/afterglow/match.js'); await openMusic(); for (const f of ['open-lyrics', 'song-words']) await script(`assets/afterglow/${f}.js`); return AG.songWords; })().catch(e => { singer = null; throw e; });
  async function sing(t) {
    if (!t || t.store === 'demo' || t.lines && t.lines.length || /^(loading|lyrics|unavailable|none|unsure|file)$/.test(t._words)) return; if (t.instrumental === true) { t._words = 'instrumental'; return; }
    t._words = 'loading'; try { const a = await (await songbook()).get(t); t._words = a.state === 'ready' ? 'lyrics' : t.store !== 'open' && !t.licence ? 'file' : WORDS[a.reason] || 'none'; } catch (e) { t._words = 'offline'; } if (t === cur) emit('music');
  }
  addEventListener('online', () => sing(cur));

  // The library code (reading files, matching, storage) is only fetched for visitors who add their own music.
  const script = src => new Promise((done, fail) => { const s = document.createElement('script'); s.src = src; s.onload = done; s.onerror = () => fail(new Error('Could not load ' + src)); document.head.append(s); });
  const library = () => book ||= (async () => {
    AG.catalog = { guest: true, demos: PUBLIC, wanted: [], artists: [], index: {} };
    for (const f of ['match', 'tags', 'library']) await script(`assets/afterglow/${f}.js`);
    await AG.library.ready.catch(() => {});
    AG.library.on('change', gather); gather(); return AG.library;
  })().catch(e => { book = null; throw e; });
  function gather() {
    const own = AG.library.tracks.filter(t => t.store !== 'demo' && !t.hidden); T = [...PUBLIC, ...own]; own.forEach(wear);
    pref.set('osOwnMusic', own.length ? '1' : null);
    own.forEach(async t => { if (t.art && t._art !== t.art) { t._art = t.art; t.cover = await AG.library.url(t, 'art'); emit('musiclist'); emit('music'); } else if (!t.art) t.cover = null; });
    if (P.current) P.refresh([...T, ...OPEN]); if (on && P.current) cur = P.current; else if (!T.includes(cur)) cur = byId(cur && cur.id) || T[0] || null;
    emit('musiclist'); emit('music');
  }

  // ---------- what the visitor chose, kept in this browser ----------
  const DEFAULTS = {
    effects: true,                                          // the master switch: false turns every visual effect off
    lyrics: false, style: 'floating',                       // floating cinematic immersive letter mini
    size: 1, align: 'center', font: 'auto', opacity: 1, motion: 'full', color: 'auto', shade: .35, place: 'auto',
    live: false, liveWall: null,                            // Live Lyrics on the wallpaper; on my wallpaper (mine), the cover's colours (album) or the theme (cinema). null: nothing chosen, see paper()
    living: true, scene: null, amount: 1, grain: false,     // scene: null is "my wallpaper, gently lit"; original silk midnight golden cherry dream aura cinema
    fit: 'cover', dim: .35, blur: 0, edges: true, quality: 'auto',
    widget: 'compact', island: true, dockArt: false, resume: false, intro: null
  };
  let SET = { ...DEFAULTS, ...read('osMusic', {}) }, likes = read('osLikes', []), recent = read('osRecent', []), nudges = read('osNudge', {});
  if (SET.liveWall === 'cinema' && !SET.livePick) SET.liveWall = null; // saved by itself in an earlier version, never chosen
  const volume = pref.get('osVolume') == null ? .7 : Math.min(1, Math.max(0, +pref.get('osVolume') || 0)), KINDS = ['off', 'all', 'one'];
  P.setVolume(volume); P.setRepeat(Math.max(0, KINDS.indexOf(pref.get('osRepeat') || 'all'))); P.setShuffle(pref.get('osShuffle') === '1');
  if (P.mode !== 'audio') P.setMode('audio');

  const M = JOS.music = {
    get on() { return on; }, get playing() { return on && P.playing; }, get waiting() { return on && P.waiting; },
    get track() { return cur; }, get tracks() { return T; }, get queue() { return P.queue.length ? P.queue : T; },
    get time() { return on ? P.time : 0; }, get songTime() { return on ? P.songTime + (nudges[cur.id] || 0) : 0; }, get duration() { return on && P.duration || cur && cur.len || 0; },
    get shuffle() { return P.shuffle; }, set shuffle(v) { P.setShuffle(!!v); pref.set('osShuffle', v ? '1' : null); emit('music'); },
    get repeat() { return KINDS[P.repeat]; }, set repeat(v) { P.setRepeat(Math.max(0, KINDS.indexOf(v))); pref.set('osRepeat', KINDS[P.repeat]); emit('music'); },
    get volume() { return P.volume; }, set volume(v) { P.setVolume(Math.min(1, Math.max(0, v))); pref.set('osVolume', P.volume); emit('music'); },
    mute() { P.mute(); pref.set('osVolume', P.volume); emit('music'); },
    // Loudness right now: bass, mid, treble, energy and hit (a sudden beat), each 0 to 1. Call it from an animation frame.
    levels: () => P.levels(),

    byId, openMusic, get open() { return OPEN; }, own: t => !!t && !/^(demo|open)$/.test(t.store),
    start(t, list) { if (!t) return; cur = t; cued = false; on = true; P.play(t, list || (P.queue.includes(t) ? null : t.store === 'open' ? OPEN : T)); },
    pick(n, start = true) { const t = T[(n + T.length) % T.length]; if (start || M.playing) M.start(t); else { if (on) M.stop(); cur = t; cued = true; emit('music'); } },
    play() { if (!cur) return; if (cued || !P.current) M.start(cur); else { on = true; P.play(); } },
    pause() { P.pause(); }, toggle() { M.playing ? P.pause() : M.play(); },
    next() { step(1); }, prev() { on && P.time > 4 ? P.seek(0) : step(-1); },
    seek(s) { if (on) P.seek(s); },
    stop() { P.stop(); on = false; emit('music'); },
    add(t) { P.queue.length ? P.add(t) : P.playNext(t); }, playNext(t) { P.playNext(t); }, move: (a, b) => P.move(a, b), removeAt: i => P.removeAt(i), clear: () => P.clear(),

    // Playlists that have songs. A playlist, an album or any list of tracks starts with playList(list, track?).
    get playlists() { return DATA.playlists.map(p => ({ ...p, tracks: p.tracks.map(byId).filter(Boolean) })).filter(p => p.tracks.length); },
    playlist: id => M.playlists.find(p => p.id === id) || null, get featured() { return M.playlist(DATA.featured) || M.playlists[0] || null; },
    playList(list, t) { const all = Array.isArray(list) ? list : list.tracks; if (all.length) M.start(t || (P.shuffle ? all[Math.floor(Math.random() * all.length)] : all[0]), all); },
    // The soundtrack set for a project: { name, tracks } or null.
    soundtrack(slug) { const id = DATA.projects && DATA.projects[slug], t = id && byId(id); return t ? { name: t.title, tracks: [t] } : id ? M.playlist(id) : null; },

    liked: t => !!t && likes.includes(t.id), like(t = cur) { if (!t) return; likes = likes.includes(t.id) ? likes.filter(x => x !== t.id) : [t.id, ...likes]; pref.set('osLikes', JSON.stringify(likes)); emit('music'); emit('musiclist'); },
    get likes() { return likes.map(byId).filter(Boolean); }, get recent() { return recent.map(byId).filter(Boolean); }, forget() { recent = []; pref.set('osRecent', null); emit('musiclist'); },
    // Timed lines or null. Never made up: a song without a lyrics file has none.
    // Why there are none yet: loading, offline or unavailable.
    wordsState: t => t._words || 'unavailable',
    lines: (t = cur) => t && t.lines && t.lines.length ? t.lines : null,
    // Seconds this visitor moved the lyrics of a song: plus shows them earlier.
    nudge: (t = cur) => t && nudges[t.id] || 0, setNudge(s, t = cur) { if (!t) return; s = Math.round(s * 100) / 100; if (s) nudges[t.id] = s; else delete nudges[t.id]; pref.set('osNudge', JSON.stringify(nudges)); emit('musicset'); },

    // Files stay in this browser. Resolves to { added, updated, skipped, results }.
    async import(files, options) { const lib = await library(), out = await lib.importFiles(files, options); gather(); return out; },
    async remove(t) { if (!M.own(t)) return; const lib = await library(); if (t === cur && P.queue.length < 2) M.stop(); await lib.remove(t.id); }, library,

    // Without a choice the default silk gives way to the theme, and a wallpaper the visitor picked stays.
    get: k => k === 'liveWall' ? SET.liveWall || (JOS.wall && JOS.wall.id !== 'silk' ? 'mine' : 'cinema') : SET[k], defaults: DEFAULTS,
    set(k, v) { if (typeof k === 'object') Object.assign(SET, k); else SET[k] = v; if (k === 'liveWall' || k.liveWall) SET.livePick = true; pref.set('osMusic', JSON.stringify(SET)); emit('musicset'); },
    // Effects are off for good with `effects`, and stay small when the visitor asks for less motion.
    get lively() { return SET.effects && SET.living && SET.scene !== 'original' && !SET.live; }, get live() { return !!(SET.effects && SET.live); }, get calm() { return JOS.calm() || JOS.gentle() || SET.motion === 'none'; },
    resetSettings() { SET = { ...DEFAULTS, intro: SET.intro }; pref.set('osMusic', JSON.stringify(SET)); emit('musicset'); },

    // The one silent video that follows the song. The last one to ask for it has it; give it back with the function returned.
    screen(host) { const claim = { host }; claims.push(claim); place(); return () => { const i = claims.indexOf(claim); if (i >= 0) { claims.splice(i, 1); place(); } }; },
    get picture() { return P.picture; }
  };
  const step = n => { const q = M.queue, i = q.indexOf(cur); if (!on || cued) { cur = q[(i + n + q.length) % q.length]; return M.start(cur); } n > 0 ? P.next() : P.queue.length && (P.play(q[(i - 1 + q.length) % q.length])); };

  const claims = []; let videos = null, host = null;
  function place() {
    const to = claims.length ? claims[claims.length - 1].host : null; if (to === host) return; host = to;
    if (!to) { P.watch(false); P.attach([]); videos && videos.forEach(v => v.remove()); videos = null; P.setMode('audio'); emit('musicscreen'); return; }
    P.attach([]); videos && videos.forEach(v => v.remove());
    videos = [0, 1].map(() => { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.className = 'mvid'; v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1; v.disablePictureInPicture = true; return v; });
    to.append(...videos); P.attach(videos); P.setMode('video'); P.watch(true); emit('musicscreen');
  }

  // ---------- what the engine says ----------
  P.on('track', () => { if (!P.current || !on) return; cur = P.current; sing(cur); emit('music'); measure(cur); if (cur.store === 'open') colour(cur); });
  P.on('state', () => { if (P.playing && P.current) { on = true; cur = P.current; cued = false; } emit('music'); });
  P.on('queue', () => emit('music')); P.on('time', () => on && emit('musictime')); P.on('mode', () => emit('musicscreen'));
  P.on('error', e => { if (e.part !== 'data') JOS.toast && JOS.toast(e.part === 'video' ? 'Showing the artwork' : 'That song would not play', e.message); });
  let noted = null; P.on('time', () => { if (on && P.current && noted !== P.current.id && P.time > 5) { noted = P.current.id; recent = [noted, ...recent.filter(x => x !== noted)].slice(0, 30); pref.set('osRecent', JSON.stringify(recent)); emit('musiclist'); } });

  // One thing plays at a time: a film pauses the music, and music pauses the film. Music only comes back by itself if the visitor asked for that.
  let owed = false;
  P.decks.forEach(d => d.addEventListener('play', () => { owed = false; window.Cinema ? window.Cinema.hushOthers(d, 'music') : dispatchEvent(new CustomEvent('joelito:pause-media', { detail: { source: 'music' } })); }));
  addEventListener('joelito:pause-media', e => { if (e.detail.source === 'music') return; if (M.playing) owed = true; P.pause(); });
  const quiet = () => { if (!owed || !SET.resume) return; setTimeout(() => { if (owed && ![...document.querySelectorAll('video,audio')].some(v => !v.muted && !v.paused && !v.ended)) { owed = false; M.play(); } }, 700); };
  document.addEventListener('ended', quiet, true);

  // The waveform of a file the visitor added, worked out in the browser.
  async function measure(t) {
    if (!t || t.peaks || !M.own(t) || t._measured) return; t._measured = true;
    try {
      const url = await AG.library.url(t, t.audio ? 'audio' : 'video'), file = await (await fetch(url)).blob(); if (file.size > 4e7) return;
      const d = (await new OfflineAudioContext(1, 8000, 8000).decodeAudioData(await file.arrayBuffer())).getChannelData(0), n = 120, s = d.length / n, r = [];
      for (let k = 0; k < n; k++) { let sum = 0, c = 0; for (let j = Math.floor(k * s); j < (k + 1) * s && j < d.length; j += 4) { sum += d[j] * d[j]; c++; } r.push(Math.sqrt(sum / (c || 1))); }
      const m = Math.max(...r) || 1; t.peaks = r.map(v => v / m); emit('music');
    } catch (e) { }
  }
  // The loudness of a song as a CSS mask.
  M.wave = p => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${p.length * 5} 100' preserveAspectRatio='none'>${p.map((v, i) => { const h = Math.max(5, v * v * 96); return `<rect x='${i * 5 + 1}' y='${(50 - h / 2).toFixed(1)}' width='2.6' height='${h.toFixed(1)}'/>`; }).join('')}</svg>`)}")`;
  M.clock = s => isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00';

  // Lyrics on the wallpaper and the living desktop are fetched the first time they are needed.
  const got = {}; JOS.need = (name, css = true) => got[name] ||= (css && document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `assets/os/${name}.css` })), script(`assets/os/${name}.js`).catch(e => { delete got[name]; throw e; }));
  const wake = () => { if (!M.on) return; if (SET.effects) JOS.need('live').catch(() => {}); if (SET.effects && SET.lyrics && !SET.live) JOS.need('lyrics').catch(() => {}); if (M.lively) JOS.need('living').catch(() => {}); };
  addEventListener('DOMContentLoaded', () => { JOS.on('music', wake); JOS.on('musicset', wake); JOS.on('wins', quiet); if ([...likes, ...recent].some(id => /^open-/.test(id))) (window.requestIdleCallback || setTimeout)(() => openMusic().catch(() => {}), { timeout: 4000 }); if (pref.get('osOwnMusic')) (window.requestIdleCallback || setTimeout)(() => library().catch(() => {}), { timeout: 4000 }); });
})();
