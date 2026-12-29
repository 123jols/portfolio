// AG.providers: where a song may be played from. Finding a song and being allowed to play it are separate things.
// Order: the listener's own file, their connected folder, their own server, openly licensed music, then services whose terms allow it.
// A song is only ever answered with the same recording or with a reason. Terms, prices and limits: docs/PROVIDERS.md. Browser and Node.
(root => {
  'use strict';
  const AG = root.AG = root.AG || {}, heard = new Set();
  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem('ag:' + key)) ?? fallback; } catch { return fallback; } };
  const keep = (key, value) => { try { value == null ? localStorage.removeItem('ag:' + key) : localStorage.setItem('ag:' + key, JSON.stringify(value)); } catch { /* private window: known until the page closes */ } };
  const text = v => typeof v === 'string' && v.trim() ? v.trim() : null, web = v => { try { const u = new URL(v); return u.protocol === 'https:' ? u.href : null; } catch { return null; } };
  const problem = (code, message) => Object.assign(new Error(message), { code }), cancelled = () => problem('cancelled', 'Cancelled.');
  const lengthOf = song => song.durationMs ? song.durationMs / 1000 : song.duration || null, version = title => AG.match.split(title).version || null, key = v => AG.match.key(v || '');
  const first = artist => String(artist || '').split(/\s*(?:,|&|;|\bfeat\b\.?|\bft\b\.?|\bfeaturing\b)\s*/i)[0].trim() || String(artist || '').trim();
  const shape = t => ({ album: null, year: null, trackNo: null, duration: null, added: 0, art: null, profile: null, audio: null, video: null, canvas: null, colors: null, lyrics: null, lines: null, scene: null, genre: null, moods: [], instrumental: null, version: version(t.title), licence: null, source: null, sound: 'audio', videoOffset: 0, files: {}, hidden: false, ...t });
  // The same recording: same artist, title and version, and in strangers' catalogues also the same length where both are known.
  const sameSong = (t, song, slack) => { const long = lengthOf(song); return AG.match.same(t, song) && (!slack || !long || !t.duration || Math.abs(long - t.duration) <= slack); };
  const byName = (t, song) => key(t.artist) === key(first(song.artist)) || key(t.artist) === key(song.artist);
  const closest = (list, song) => { const long = lengthOf(song); return !long ? list[0] || null : [...list].sort((a, b) => Math.abs((a.duration || 1e6) - long) - Math.abs((b.duration || 1e6) - long))[0] || null; };

  // ---------- Questions to other computers ----------
  // Every answer is kept until the page closes, the same question is never asked twice at once, and it stops when nobody waits for it.
  const memory = new Map(), running = new Map(); let age = 0;
  function once(id, signal, work) {
    if (signal?.aborted) return Promise.reject(cancelled()); if (memory.has(id)) return Promise.resolve(memory.get(id));
    let job = running.get(id);
    if (!job) {
      const stop = new AbortController(), born = age, timer = setTimeout(() => stop.abort(), 12000); job = { stop, waiting: 0 }; running.set(id, job);
      job.done = work(stop.signal).then(v => { if (born === age) { memory.set(id, v); if (memory.size > 300) memory.delete(memory.keys().next().value); } return v; }).finally(() => { clearTimeout(timer); if (running.get(id) === job) running.delete(id); });
    }
    job.waiting++;
    return new Promise((yes, no) => {
      const leave = () => { if (!--job.waiting) { if (running.get(id) === job) running.delete(id); job.stop.abort(); } no(cancelled()); };
      signal?.addEventListener('abort', leave, { once: true }); job.done.then(yes, no).finally(() => signal?.removeEventListener('abort', leave));
    });
  }
  const json = async (url, signal, how = {}) => { const res = await fetch(url, { signal, credentials: 'omit', ...how }); if (!res.ok) throw problem('http_' + res.status, 'No answer.'); return res.json(); };

  // ---------- The listener's own music server ----------
  // Any server that speaks the Subsonic API, such as Navidrome. The password itself is not kept, only the token this API makes from it. It stays on this device and goes to that server only.
  const cloud = {
    server: read('server', null),
    // http is only allowed inside the home, where the server has no certificate.
    address(given) {
      let u; try { u = new URL(/^[a-z]+:\/\//i.test(given) ? given : 'https://' + given); } catch { throw problem('bad_address', 'Write the whole address, like https://music.example.com'); }
      const near = /^(localhost|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|\[::1\]|[^.]+\.local)$/i.test(u.hostname);
      if (!/^https?:$/.test(u.protocol) || !u.hostname) throw problem('bad_address', 'Write the whole address, like https://music.example.com');
      if (u.protocol === 'http:' && (!near || root.location?.protocol === 'https:' && !/^(localhost$|127\.|\[::1\])/.test(u.hostname))) throw problem('not_secure', 'This address must start with https, so nobody on the way can read your sign-in.');
      return u.origin + u.pathname.replace(/\/+$/, '').replace(/\/rest$/, '') + '/';
    },
    link(view, params, s = this.server) { const u = new URL(`rest/${view}.view`, s.url); for (const [k, v] of Object.entries({ ...params, ...(s.key ? { apiKey: s.key } : { u: s.user, t: s.token, s: s.salt }), v: '1.16.1', c: 'Afterglow', f: 'json' })) if (v != null) u.searchParams.set(k, v); return u.href; },
    async ask(view, params, signal, s = this.server) {
      let data; try { data = (await json(this.link(view, params, s), signal, { cache: 'no-store', referrerPolicy: 'no-referrer', redirect: 'error' }))['subsonic-response']; } catch { throw problem('unreachable', 'That server did not answer. It has to be on, and it has to allow this page to ask.'); }
      if (data?.status === 'ok') return data; const code = data?.error?.code;
      throw [40, 44].includes(code) ? problem('wrong_sign_in', 'That name or password is not right.') : [41, 42].includes(code) ? problem('key_needed', 'This server wants an API key instead of a password.') : problem('refused', data ? 'That server refused the request.' : 'There is no Subsonic music server at this address.');
    },
    async connect({ url, user, password, key }) {
      const s = { url: this.address(String(url || '').trim()) };
      if (text(key)) s.key = key.trim(); else { if (!text(user) || !password) throw problem('incomplete', 'Fill in your name and password.'); s.user = user.trim(); s.salt = [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join(''); s.token = md5(password + s.salt); }
      const hello = await this.ask('ping', {}, AbortSignal.timeout(12000), s); s.name = text(hello.type)?.slice(0, 40) || 'Music server'; this.server = s; keep('server', s); return true;
    },
    track: s => shape({ id: 'cloud-' + s.id, store: 'cloud', title: String(s.title || 'Untitled'), artist: text(s.artist) || 'Unknown artist', album: text(s.album), year: s.year || null, trackNo: s.track || null, duration: s.duration || null, genre: text(s.genre), audio: String(s.id), art: s.coverArt ? String(s.coverArt) : null, format: s.suffix || null }),
    find(words, signal, songCount = 40) { return once(`cloud ${this.server.url} ${words.toLowerCase()} ${songCount}`, signal, async stop => ((await this.ask('search3', { query: words, songCount, artistCount: 0, albumCount: 0 }, stop)).searchResult3?.song || []).filter(s => s.id != null && !s.isVideo).map(this.track)); },
    async resolve(song, signal) { return closest((await this.find(AG.match.split(song.title).title || song.title, signal)).filter(t => sameSong(t, song)), song); },
    byArtist: (artist, signal) => cloud.find(artist, signal, 200), fits: sameSong,
    url(track, kind) { if (!this.server || !track[kind]) return null; return kind === 'audio' ? this.link('stream', { id: track.audio, ...(track.format && AG.match.familyOf('x.' + track.format) !== 'audio' && { format: 'mp3' }) }) : kind === 'art' ? this.link('getCoverArt', { id: track.art, size: 800 }) : null; }
  };

  // ---------- Audius ----------
  // Artists publish there themselves, and its open licence lets a music player stream what they publish. Many uploads are remixes or copies by other people, so only an account
  // Audius has verified, with the artist's own name, counts as the artist. Nothing is kept after the page closes, as its terms ask.
  const AUDIUS = 'https://api.audius.co/v1/', OML = 'https://audius.org/open-music-license.pdf';
  const MARKS = /\b(re ?-?mi(x|nt)\w*|rmx|flip\w*|bootleg\w*|mash ?-?ups?|re ?-?works?|re ?-?makes?|refix|edit|cover\w*|tribute|karaoke|screwed|chopped|slowed|sped ?up|nightcore|bass ?boost\w*|type beat|ai (cover|version|song)|unofficial|dj ?set|live set|mix ?tape|work in progress|stem drop)\b|\bvs?\.? | [x×] /i;
  const audius = {
    on: read('audius', false) === true,
    // The uploader's own work, free to hear in full. A title that names somebody else, or a version of somebody else's song, is left out.
    own(t) {
      const by = t?.user?.name, words = `${t?.title || ''} , ${t?.tags || ''}`, dash = /^(.{2,60}?)\s+[-–—]\s+/.exec(t?.title || '');
      const others = by ? [...(AG.catalog?.artists || []).map(a => a.name), ...(AG.catalog?.wanted || []).map(w => w.artist)].filter(n => !AG.match.sameArtist(n, by)) : []; // known artists named in somebody else's upload
      return !!(t?.id && by && t.title && t.user.is_verified && t.is_streamable && t.access?.stream !== false && !t.is_stream_gated && !t.is_unlisted && !t.is_delete && !t.stem_of && !t.allowed_api_keys?.length && !t.access_authorities?.length && !t.is_ai_generated
        && !t.cover_original_song_title && !t.cover_original_artist && !t.remix_of?.tracks?.length && !MARKS.test(words.replace(/[_#]/g, ' ')) && !others.some(n => ` ${key(words)} `.includes(` ${key(n)} `)) && !(dash && !AG.match.sameArtist(dash[1], by)) && t.duration > 30 && t.duration < 1200);
    },
    track: t => shape({ id: 'audius-' + t.id, store: 'audius', title: t.title.trim(), artist: t.user.name.trim(), artistVerified: true, album: text(t.album_backlink?.playlist_name), year: Number(String(t.release_date || '').slice(0, 4)) || null, duration: t.duration || null, genre: text(t.genre), audio: String(t.id), art: web(t.artwork?.['1000x1000'] || t.artwork?.['480x480']),
      licence: { name: text(t.license) && t.license !== 'All rights reserved' ? t.license : 'Audius Open Music License', url: OML }, source: { name: 'Audius', url: web('https://audius.co' + (t.permalink || '')) } }),
    find(words, signal, limit = 30) { return once(`audius ${words.toLowerCase()} ${limit}`, signal, async stop => ((await json(AUDIUS + 'tracks/search?' + new URLSearchParams({ query: words, limit, app_name: 'Afterglow' }), stop)).data || []).filter(this.own).map(this.track)); },
    fits: (t, song) => byName(t, song) && sameSong(t, song, 8),
    async resolve(song, signal) { return closest((await this.find(`${song.title} ${first(song.artist)}`, signal)).filter(t => this.fits(t, song)), song); },
    byArtist: (artist, signal) => audius.find(artist, signal, 100),
    url: (track, kind) => kind === 'audio' && track.audio ? `${AUDIUS}tracks/${encodeURIComponent(track.audio)}/stream?app_name=Afterglow` : kind === 'art' ? track.art : null
  };

  // ---------- Openly licensed music ----------
  const open = {
    async resolve(song, signal) {
      if (!AG.discover?.findPlayable || AG.library?.mode !== 'server') return null; // a page without our server has only the catalogue
      return once('open ' + key(song.artist) + '|' + key(song.title) + '|' + Math.round(lengthOf(song) || 0), signal, async stop => {
        const r = await AG.discover.findPlayable({ title: song.title, artist: song.artist }, { signal: stop }), found = (r.results || []).map(AG.open.fromAnswer).find(t => t && byName(t, song) && sameSong(t, song, 8)) || null;
        if (!found && r.provider?.status && r.provider.status !== 'ok') throw problem('unreachable', 'No answer.'); return found;
      });
    }
  };

  // ---------- Jamendo ----------
  // Off until the owner adds their own free client id to .env. The Afterglow server asks, so the id is not in the page.
  let services = {};
  const jamendo = {
    get on() { return services.jamendo === true && read('jamendo', true) === true; },
    track(t) {
      const cc = /creativecommons\.org\/licenses\/([a-z-]+)\/([\d.]+)/.exec(t.licence || ''); if (!cc || !web(t.audio) || !text(t.title) || !text(t.artist)) return null;
      return shape({ id: 'open-jamendo-' + t.id, store: 'open', title: t.title.trim(), artist: t.artist.trim(), album: text(t.album), duration: t.duration || null, instrumental: t.vocal === 'instrumental' ? true : t.vocal === 'vocal' ? false : null, audio: web(t.audio), art: web(t.art), licence: { name: `CC ${cc[1].toUpperCase()} ${cc[2]}`, url: web(t.licence.replace('http:', 'https:')) }, source: { name: 'Jamendo', url: web(t.page) } });
    },
    find: (ask, signal) => once('jamendo ' + JSON.stringify(ask), signal, async stop => ((await json('api/services/jamendo?' + new URLSearchParams(ask), stop, { credentials: 'same-origin' })).results || []).map(jamendo.track).filter(Boolean)), fits: audius.fits,
    async resolve(song, signal) { return closest((await this.find({ artist: first(song.artist), title: song.title }, signal)).filter(t => this.fits(t, song)), song); },
    byArtist: (artist, signal) => jamendo.find({ artist }, signal)
  };

  // ---------- Apple Music ----------
  // Complete but off: it needs a developer token (Apple's paid programme) and the listener's own subscription. MusicKit plays inside Apple's own player, so AG.player neither hears nor
  // controls it, and its terms forbid joining the song with other content such as moving lyrics. Whoever turns it on must hand the controls over: see docs/PROVIDERS.md.
  // Only functions from Apple's MusicKit v3 documentation are used. Nothing is loaded from Apple before connect('apple').
  const apple = {
    kit: null, SCRIPT: 'https://js-cdn.music.apple.com/musickit/v3/musickit.js',
    get ready() { return !!this.kit?.isAuthorized; },
    load() {
      return this.loading ||= new Promise((yes, no) => {
        if (root.MusicKit) return yes(root.MusicKit); document.addEventListener('musickitloaded', () => yes(root.MusicKit), { once: true });
        const el = document.createElement('script'); el.src = this.SCRIPT; el.async = true; el.onerror = () => { this.loading = null; el.remove(); no(problem('unreachable', 'Apple Music cannot be reached right now.')); }; document.head.append(el);
      });
    },
    async connect() {
      if (!services.apple) await look(true); if (!services.apple) throw problem('not_configured', 'Apple Music is not set up here.');
      if (!this.kit) { const { token } = await json('api/services/apple', AbortSignal.timeout(8000), { credentials: 'same-origin', cache: 'no-store' }), MusicKit = await this.load(); await MusicKit.configure({ developerToken: token, app: { name: 'Afterglow', build: '1.0.0' } }); this.kit = MusicKit.getInstance(); }
      if (!this.kit.isAuthorized) try { await this.kit.authorize(); } catch { throw problem('needs_subscription', 'Sign in with an Apple Music subscription to use it.'); }
      return this.ready;
    },
    async disconnect() { try { await this.kit?.stop(); await this.kit?.unauthorize(); } catch { /* already signed out */ } },
    async find(words) { const r = await this.kit.api.music('/v1/catalog/{{storefrontId}}/search', { term: words, types: 'songs', limit: 10 }); return (r.data?.results?.songs?.data || []).map(s => ({ id: s.id, title: s.attributes.name, artist: s.attributes.artistName, album: s.attributes.albumName, durationMs: s.attributes.durationInMillis, page: s.attributes.url })); },
    async resolve(song) { return closest((await this.find(`${song.title} ${first(song.artist)}`)).map(t => ({ ...t, duration: lengthOf(t) })).filter(t => sameSong(t, song, 8)), song); },
    async play(id) { if (!this.ready) throw problem('needs_subscription', 'Sign in with an Apple Music subscription to use it.'); await this.kit.setQueue({ song: String(id) }); await this.kit.play(); },
    pause: () => apple.kit?.pause(), resume: () => apple.kit?.play(), stop: () => apple.kit?.stop(), seek: seconds => apple.kit?.seekToTime(seconds), volume(v) { if (this.kit) this.kit.volume = v; },
    get now() { const k = this.kit; return { playing: !!k?.isPlaying, time: k?.currentPlaybackTime || 0, duration: k?.currentPlaybackDuration || 0, song: k?.nowPlayingItem || null }; },
    on(fn) { const names = ['playbackStateDidChange', 'playbackTimeDidChange', 'nowPlayingItemDidChange']; for (const n of names) this.kit?.addEventListener(n, fn); return () => { for (const n of names) this.kit?.removeEventListener(n, fn); }; }
  };

  // Which services this server has a key for.
  let looked = null;
  function look(again) {
    if (looked && !again) return looked; if (AG.library?.mode !== 'server') return Promise.resolve();
    return looked = json('api/services', AbortSignal.timeout(6000), { credentials: 'same-origin', cache: 'no-store' }).then(s => { services = { apple: s?.apple === true, jamendo: s?.jamendo === true }; if (services.apple || services.jamendo) change(); }, () => {});
  }

  // ---------- The contract ----------
  const tell = () => { for (const fn of [...heard]) try { fn(); } catch (error) { console.error(error); } };
  function change() { age++; memory.clear(); near.clear(); tell(); }
  const nameOf = t => t.store === 'open' ? t.source?.name === 'Jamendo' ? 'jamendo' : 'open' : t.store === 'cloud' || t.store === 'audius' ? t.store : AG.library?.disk?.of(t) ? 'folder' : 'library';
  const answer = track => ({ playable: true, provider: nameOf(track), track, reason: AG.library?.disk?.of(track)?.allowed === false ? 'needs_permission' : null }); // pressing Play asks the listener for the folder again
  const none = reason => ({ playable: false, provider: null, track: null, reason });
  const real = song => !!(song?.title && song?.artist);
  // At once and without any request, remembered until the library changes. A song that already is a playable track stays itself.
  const near = new Map();
  function local(song) {
    if (!song) return null; if (song.store && (song.audio || song.video)) return song; if (!real(song)) return null;
    const id = song.artist + '\n' + song.title + '\n' + Math.round(lengthOf(song) || 0); if (near.has(id)) return near.get(id);
    const r = AG.open?.resolve(song, AG.library?.tracks || []), found = r?.playable ? r.track : null; if (near.size > 3000) near.clear(); near.set(id, found); return found;
  }
  const online = () => root.navigator?.onLine !== false;
  const sources = () => [cloud.server && cloud, open, jamendo.on && jamendo, audius.on && audius].filter(Boolean);
  async function resolve(song, { signal } = {}) {
    if (signal?.aborted) throw cancelled(); const here = local(song); if (here) return answer(here);
    if (!real(song)) return none('no_source'); if (!online()) return none('offline'); await look(); let failed = false;
    for (const s of sources()) try { const t = await s.resolve(song, signal); if (t) return answer(t); } catch { if (signal?.aborted) throw cancelled(); failed = true; }
    return none(failed ? 'offline' : 'no_source');
  }
  // For lists. Asks at most once for each of the first four artists, never once for each row. What it did not ask about is `unknown`: `resolve` can still find it.
  async function check(songs, { signal } = {}) {
    if (signal?.aborted) throw cancelled(); await look(); if (signal?.aborted) throw cancelled();
    const out = songs.map(s => { const t = local(s); return t ? answer(t) : none(!real(s) ? 'no_source' : online() ? 'unknown' : 'offline'); }), asked = sources().filter(s => s.byArtist); if (!asked.length || !online()) return out;
    const groups = new Map(); songs.forEach((s, i) => { if (out[i].playable || !real(s)) return; const k = key(first(s.artist)); groups.has(k) ? groups.get(k).push(i) : groups.set(k, [i]); });
    for (const rows of [...groups.values()].slice(0, 4)) for (const source of asked) {
      const left = rows.filter(i => !out[i].playable); if (!left.length) break;
      let list; try { list = await source.byArtist(first(songs[left[0]].artist), signal); } catch { if (signal?.aborted) throw cancelled(); continue; }
      for (const i of left) { const t = closest(list.filter(t => source.fits(t, songs[i])), songs[i]); if (t) out[i] = answer(t); }
    }
    return out;
  }
  // Playable music for the listener's words, from their own server and the services that are on. The open catalogue has its own search in AG.open.
  async function search(query, { signal, limit = 20 } = {}) {
    const words = String(query ?? '').trim(); if (words.length < 2 || !online()) return []; await look(); if (signal?.aborted) throw cancelled();
    const lists = await Promise.allSettled([cloud.server && cloud.find(words, signal), jamendo.on && jamendo.find({ query: words }, signal), audius.on && audius.find(words, signal)].filter(Boolean)); if (signal?.aborted) throw cancelled();
    const seen = new Set(); return lists.flatMap(l => l.status === 'fulfilled' ? l.value : []).filter(t => { const k = key(t.artist) + '|' + key(t.title); return !seen.has(k) && seen.add(k); }).slice(0, limit);
  }

  // `connected`: can be disconnected. `needs`: what is missing. `can`: whether connect() can do something here. `fields`: what to ask for first, given to connect() as an object.
  function list() {
    const lib = AG.library, disk = lib?.disk, folders = disk?.list() || [], locked = folders.some(f => !f.allowed), busy = folders.find(f => f.busy), songs = folders.reduce((n, f) => n + f.songs, 0), own = (lib?.tracks || []).filter(t => t.store === 'browser' || t.store === 'server').length, count = n => `${n} ${n === 1 ? 'song' : 'songs'}`;
    const all = [
      { id: 'library', name: 'Your music', ready: true, cost: 'Free', needs: null, note: own ? `${count(own)} of your own.` : 'Songs you add yourself.' },
      { id: 'folder', name: 'Music folder', ready: folders.length > 0 && !locked, connected: folders.length > 0, can: true, cost: 'Free', needs: locked ? 'Your permission to open the folder again.' : folders.length ? null : 'Choose a folder on this computer.', folders, note: busy ? `Looking through ${busy.name}${busy.total ? `, ${busy.done} of ${busy.total}` : ''}.` : folders.length ? `${folders.map(f => f.name).join(', ')}: ${count(songs)}. New ones appear by themselves.` : disk?.supported ? 'New songs appear by themselves. Your files stay where they are.' : 'This browser adds a copy of the songs once. In Chrome or Edge on a computer the folder stays connected.' },
      { id: 'cloud', name: 'Your music server', ready: !!cloud.server, connected: !!cloud.server, can: true, cost: 'Free, with a server of your own', needs: cloud.server ? null : 'The address and sign-in of your server.', fields: [{ key: 'url', label: 'Address', type: 'url' }, { key: 'user', label: 'Name', type: 'text' }, { key: 'password', label: 'Password', type: 'password' }], server: cloud.server ? { name: cloud.server.name, address: cloud.server.url, user: cloud.server.user || null } : null, note: 'For Navidrome and other servers that work with Subsonic apps. Your sign-in stays on this device.' },
      { id: 'open', name: 'Open music', ready: true, cost: 'Free', needs: null, note: 'Songs their artists released under a Creative Commons licence.' },
      services.jamendo && { id: 'jamendo', name: 'Jamendo', ready: jamendo.on, connected: jamendo.on, can: true, cost: 'Free', needs: jamendo.on ? null : 'Turn it on.', note: 'Independent artists under Creative Commons licences.' },
      { id: 'audius', name: 'Audius', ready: audius.on, connected: audius.on, can: true, cost: 'Free', needs: audius.on ? null : 'Turn it on.', terms: [{ name: 'API terms', url: 'https://audius.co/legal/api-terms' }, { name: 'Privacy', url: 'https://audius.co/legal/privacy-policy' }, { name: 'Open Music License', url: OML }], note: 'Songs that verified artists share themselves. Audius sees what you look for and play. Turning it on accepts its terms.' },
      { id: 'apple', name: 'Apple Music', ready: false, cost: 'Subscription', needs: 'An Apple developer key from the owner of this app, and your own Apple Music subscription.', note: 'Not available in Afterglow yet.' }
    ];
    return all.filter(Boolean).map(p => ({ connected: false, can: false, full: true, custom: true, ...p }));
  }
  // Browsers without the folder API: the listener chooses a folder and the songs are added once.
  const pickFolder = () => new Promise((yes, no) => {
    const el = document.createElement('input'); el.type = 'file'; el.multiple = true; if (!('webkitdirectory' in el)) return no(problem('not_supported', 'This browser cannot open a folder. Add the songs as files.'));
    el.webkitdirectory = true; el.oncancel = () => yes(false); el.onchange = () => { const files = [...el.files].filter(f => AG.match.familyOf(f.name)); files.length ? AG.library.importFiles(files).then(() => yes(true), no) : no(problem('empty', 'There is no music in that folder.')); }; el.click();
  });
  const STREAMS = /(^|\.)(youtube(-nocookie)?\.com|youtu\.be|googlevideo\.com|ytimg\.com|spotify\.com|scdn\.co|spotifycdn\.com|soundcloud\.com|sndcdn\.com|deezer\.com|dzcdn\.net|tidal\.com|apple\.com|audiomack\.com)$/i;
  // The length says whether the browser can really play it. Only the start of the file is fetched.
  const probe = url => new Promise((yes, no) => { const a = new Audio(), end = fn => { clearTimeout(t); a.onerror = a.onloadedmetadata = null; a.removeAttribute('src'); a.load(); fn(); }, t = setTimeout(() => end(() => no(problem('unreachable', 'That link did not answer.'))), 15000); a.preload = 'metadata'; a.onloadedmetadata = () => { const d = a.duration; end(() => yes(Number.isFinite(d) ? d : null)); }; a.onerror = () => end(() => no(problem('not_playable', 'That link does not lead to a sound file this browser can play.'))); a.src = url; });
  async function addLink({ link, title, artist }) {
    const url = web(link); if (!url) throw problem('bad_address', 'Write the whole link, starting with https.'); if (STREAMS.test(new URL(url).hostname)) throw problem('not_allowed', 'Music from streaming services cannot be added as a link.'); if (!text(title) || !text(artist)) throw problem('incomplete', 'Fill in the song and the artist.');
    const duration = await probe(url); return AG.library.addLink(url, { title: title.trim(), artist: artist.trim(), duration });
  }

  // Resolves to true, or false when the listener changed their mind. Throws an Error with a message for the listener.
  // folder: call it straight from a press. cloud: { url, user, password } or { url, key }, or { link, title, artist } for one sound file of their own.
  async function connect(id, options = {}) {
    let done = false;
    if (id === 'folder') { const disk = AG.library?.disk, locked = disk?.list().some(f => !f.allowed); done = locked && !options.another ? await disk.allow() : disk?.supported ? !!await disk.add() : await pickFolder(); }
    else if (id === 'cloud') done = options.link ? !!await addLink(options) : await cloud.connect(options);
    else if (id === 'audius') { audius.on = done = true; keep('audius', true); }
    else if (id === 'jamendo') { keep('jamendo', true); await look(); done = jamendo.on; }
    else if (id === 'apple') done = await apple.connect();
    if (done) change(); return done;
  }
  // folder: `which` is the id of one folder, otherwise all of them. Files are never touched.
  async function disconnect(id, which) {
    if (id === 'folder') for (const f of AG.library?.disk?.list() || []) if (!which || f.id === which) await AG.library.disk.remove(f.id);
    if (id === 'cloud') { cloud.server = null; keep('server', null); } if (id === 'audius') { audius.on = false; keep('audius', null); } if (id === 'jamendo') keep('jamendo', false); if (id === 'apple') await apple.disconnect(); change();
  }
  const address = (track, kind) => (track.store === 'cloud' ? cloud : audius).url(track, kind);
  AG.providers = { list, local, resolve, check, search, connect, disconnect, address, apple, on(name, fn) { if (name === 'change') heard.add(fn); return () => heard.delete(fn); } };
  // A new file makes its song playable by itself: what was known about it before no longer counts.
  AG.library?.on?.('change', () => { near.clear(); tell(); }); AG.library?.on?.('folders', tell);
  if (root.document) AG.library?.ready?.catch(() => {}).then(() => look());

  // The Subsonic API signs in with MD5, which browsers do not offer. Used for nothing else.
  function md5(message) {
    const bytes = [...new TextEncoder().encode(message)], size = bytes.length * 8, K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) | 0), R = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21]; let h = [0x67452301, 0xefcdab89 | 0, 0x98badcfe | 0, 0x10325476];
    bytes.push(128); while (bytes.length % 64 !== 56) bytes.push(0); for (let i = 0; i < 8; i++) bytes.push(Math.floor(size / 2 ** (8 * i)) & 255);
    for (let at = 0; at < bytes.length; at += 64) {
      const w = Array.from({ length: 16 }, (_, i) => bytes[at + i * 4] | bytes[at + i * 4 + 1] << 8 | bytes[at + i * 4 + 2] << 16 | bytes[at + i * 4 + 3] << 24); let [a, b, c, d] = h;
      for (let i = 0; i < 64; i++) { const n = i >> 4, f = n === 0 ? b & c | ~b & d : n === 1 ? d & b | ~d & c : n === 2 ? b ^ c ^ d : c ^ (b | ~d), g = [i, 5 * i + 1, 3 * i + 5, 7 * i][n] % 16, x = a + f + K[i] + w[g] | 0, r = R[n * 4 + i % 4]; a = d; d = c; c = b; b = b + (x << r | x >>> 32 - r) | 0; }
      h = [h[0] + a | 0, h[1] + b | 0, h[2] + c | 0, h[3] + d | 0];
    }
    return h.map(n => [0, 8, 16, 24].map(s => (n >>> s & 255).toString(16).padStart(2, '0')).join('')).join('');
  }
  if (typeof module !== 'undefined') module.exports = { ...AG.providers, md5, audius, cloud, jamendo };
})(typeof window !== 'undefined' ? window : globalThis);
