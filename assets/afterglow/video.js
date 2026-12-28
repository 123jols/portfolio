// AG.video: music videos in the official, visible YouTube player, and an honest word for what is known about each one.
// Nothing here touches the sound or picture itself. The player keeps its own controls, ads and links, nothing is drawn over it,
// it starts only after the visitor presses play, and it pauses when it can no longer be seen. Browser and Node.
//
// const v = AG.video.create(host, { onState }); v.load(video, { play: true }); v.pause(); v.seek(30); v.volume = .5; v.destroy();
//   v.state: idle, loading, ready, playing, paused, buffering, ended, blocked (the browser wants a click) or error (see v.error)
//   v.time runs smoothly between the player's own reports, so lyrics can follow it. It is never a separate clock.
(root => {
  const AG = root.AG = root.AG || {};
  const ID = /^[\w-]{11}$/, clamp = (n, a, b) => Math.min(b, Math.max(a, n));

  // ---------- What is known about a video ----------
  const LABEL = { unavailable: 'Not available', region_restricted: 'Not available in your country', age_restricted: 'Only on YouTube, sign-in needed', not_embeddable: 'Only on YouTube', discoverable: 'Found on YouTube', embeddable: 'Ready to try', verified: 'Played here to the end' };
  // What YouTube's own information says. "embeddable" is a promise to try, never a promise that it plays. "verified" needs a full, uninterrupted listen on this device.
  function availability(v, seen = heard()) {
    if (!v || !ID.test(v.videoId || '') || v.removed) return 'unavailable';
    const failed = seen[v.videoId]?.state; if (failed === 'unavailable' || failed === 'not_embeddable') return failed;
    if (v.availableInRegion === false) return 'region_restricted'; if (v.ageRestricted) return 'age_restricted';
    if (failed === 'verified') return 'verified';
    if (v.embedAllowed === false) return 'not_embeddable'; if (v.embeddable === true) return 'embeddable';
    return v.embedAllowed === undefined && v.embeddable === undefined ? 'discoverable' : 'not_embeddable';
  }
  const playable = v => ['embeddable', 'verified'].includes(availability(v));
  const ORIGINAL = ['official_video', 'official_audio', 'visualizer', 'official_lyric_video', 'artist_upload'];
  // The original recording from the artist's own channel, and nothing else. Covers, karaoke, slowed or sped-up uploads never stand in for it.
  const OTHER = /\b(live|remix|acoustic|unplugged|sped[ -]?up|slowed|cover|karaoke|instrumental|teaser|snippet|behind the scenes)\b/i;
  const best = videos => (videos || []).find(v => v.fromArtistChannel && ORIGINAL.includes(v.version) && !(v.version === 'artist_upload' && OTHER.test(v.title || '')) && playable(v)) || null;
  function parseId(text) {
    const s = String(text ?? '').trim(); if (ID.test(s)) return s;
    try { const u = new URL(s), h = u.hostname.replace(/^(www|m|music)\./, ''), id = h === 'youtu.be' ? u.pathname.slice(1) : /^youtube(-nocookie)?\.com$/.test(h) ? u.searchParams.get('v') || /^\/(?:embed|shorts|live)\/([^/]+)/.exec(u.pathname)?.[1] : ''; return ID.test(id || '') ? id : null; } catch { return null; }
  }

  // Results of real playback on this device, kept for 30 days: { id: { state, at } }.
  const KEY = 'afterglow:video:v1', MONTH = 30 * 86400000;
  const store = () => { try { return root.localStorage || null; } catch { return null; } };
  function heard() { try { const all = JSON.parse(store()?.getItem(KEY) || '{}'), now = Date.now(); return Object.fromEntries(Object.entries(all).filter(([id, r]) => ID.test(id) && r && now - r.at < MONTH)); } catch { return {}; } }
  function remember(id, state) { try { store()?.setItem(KEY, JSON.stringify({ ...heard(), [id]: { state, at: Date.now() } })); } catch { /* private window */ } }

  // ---------- Errors, in plain words ----------
  const ERRORS = { 2: ['bad_request', 'This video could not be opened.'], 5: ['player', 'This video could not be played in this browser.'], 100: ['unavailable', 'This video is no longer on YouTube.'], 101: ['not_embeddable', 'This video only plays on YouTube.'], 150: ['not_embeddable', 'This video only plays on YouTube.'], 153: ['no_referrer', 'YouTube could not tell which page is asking.'], load: ['offline', 'YouTube could not be reached.'] };
  const problem = code => { const [name, message] = ERRORS[code] || ['player', 'This video could not be played.']; return { code, name, message }; };

  // ---------- Was it really played to the end? ----------
  // Feed it what the player reports. It answers "complete" only for one uninterrupted session from the start to the natural end.
  function session({ duration = 0, now = () => Date.now() } = {}) {
    const r = { started: false, startedAt: null, ended: false, duration, position: 0, played: 0, jumps: 0, pauses: 0, buffers: 0, bufferedMs: 0, errors: [], interruptions: [], endedAt: null };
    let last = null, buffering = null, playing = false;
    const note = (what, extra) => r.interruptions.push({ what, at: Math.round(r.position * 10) / 10, ...extra });
    return {
      state(s, time = r.position) {
        const t = now(); if (s !== 'buffering' && buffering !== null) { r.bufferedMs += t - buffering; buffering = null; }
        if (s === 'playing') { if (!r.started) { r.started = true; r.startedAt = t; if (time > 3) { r.jumps++; note('did not start at the beginning'); } } playing = true; last = { time, t }; r.position = time; return; }
        if (last && playing) this.tick(time);
        if (s === 'buffering' && r.started && !r.ended) { r.buffers++; buffering = t; } if (s === 'paused' && r.started && !(r.duration && r.duration - time < 1.5)) { r.pauses++; note('paused'); }
        if (s === 'ended') { r.ended = true; r.endedAt = t; } playing = false; last = null;
      },
      tick(time, rate = 1) {
        if (!playing || !last || !Number.isFinite(time)) return; const t = now(), wall = (t - last.t) / 1000, moved = time - last.time;
        if (moved < -.75 || moved > wall * rate + 1.5) { r.jumps++; note('moved by hand', { from: Math.round(last.time), to: Math.round(time) }); } else r.played += Math.max(0, moved);
        last = { time, t }; r.position = time;
      },
      error(e) { r.errors.push(e); note('error', { code: e.code }); },
      length(d) { if (d > 0) r.duration = d; },
      report() {
        const share = r.duration ? r.played / r.duration : 0, complete = r.started && r.ended && !r.jumps && !r.errors.length && r.duration > 0 && r.duration - r.played <= Math.max(3, r.duration * .02);
        return { ...r, share: Math.round(share * 1000) / 1000, complete, uninterrupted: complete && !r.pauses, verdict: complete && !r.pauses ? 'verified' : r.errors.length ? 'failed' : r.started ? 'unverified' : 'not_started' };
      }
    };
  }

  // ---------- The official player ----------
  let loading = null;
  const api = () => root.YT?.Player ? Promise.resolve(root.YT) : loading ||= new Promise((ok, no) => {
    const before = root.onYouTubeIframeAPIReady, s = document.createElement('script'), late = setTimeout(() => fail(), 15000), fail = () => { clearTimeout(late); loading = null; s.remove(); no(problem('load')); };
    root.onYouTubeIframeAPIReady = () => { clearTimeout(late); before?.(); ok(root.YT); }; s.src = 'https://www.youtube.com/iframe_api'; s.async = true; s.onerror = fail; document.head.append(s);
  });
  // The page must say who it is, or YouTube answers with error 153.
  const address = (id, at = 0) => { const p = new URLSearchParams({ enablejsapi: '1', playsinline: '1', rel: '0', ...(at > 0 && { start: String(Math.floor(at)) }), ...(/^http/.test(root.location?.origin || '') && { origin: location.origin, widget_referrer: location.origin + location.pathname }) }); return `https://www.youtube-nocookie.com/embed/${id}?${p}`; };
  const STATES = { '-1': 'ready', 0: 'ended', 1: 'playing', 2: 'paused', 3: 'buffering', 5: 'ready' };
  let current = null, joined = false; // only one video exists at a time
  const join = () => { if (joined || !AG.player?.on) return; joined = true; AG.player.on('state', () => { if (AG.player.playing && current?.playing) current.pause(); }); }; // the music player and a video never sound together

  function create(host, { onState, onTime, minimum = 200 } = {}) {
    let player = null, frame = null, timer = 0, seer = null, video = null, state = 'idle', error = null, turn = 0, wanted = false, watch = null, seen = 1, covered = 0, level = 1, quiet = false, raw = 0, rawAt = 0, est = 0, rate = 1, dead = false;
    const call = (name, ...a) => { try { return player?.[name]?.(...a); } catch { return undefined; } }, clock = () => performance.now();
    const say = (next, e = null) => { if (dead || (next === state && !e)) return; state = next; error = e; onState?.(self); };
    const read = () => { const t = call('getCurrentTime'); if (Number.isFinite(t) && t !== raw) { raw = t; rawAt = clock(); } return raw; };
    const time = () => { read(); let t = raw + (state === 'playing' ? Math.min(1, Math.max(0, clock() - rawAt) / 1000) * rate : 0); if (t < est && est - t < .3 && state === 'playing') t = est; return est = t; };
    // Things of Afterglow or of the desktop in front of the player: it pauses, because it must be seen while it plays.
    function hidden() {
      if (document.hidden || !frame?.isConnected) return true; if (document.fullscreenElement) return false; if (seen < .5) return true;
      const b = frame.getBoundingClientRect(), points = [[.5, .5], [.15, .2], [.85, .2], [.15, .8], [.85, .8]], over = points.filter(([x, y]) => { const px = b.left + b.width * x, py = b.top + b.height * y; if (px < 0 || py < 0 || px >= innerWidth || py >= innerHeight) return false; const el = document.elementFromPoint(px, py); return el && el !== frame && !el.contains(frame); }).length;
      covered = over > 1 ? covered + 1 : 0; return covered > 1;
    }
    const guard = () => { if ((state === 'playing' || state === 'buffering') && hidden()) { call('pauseVideo'); return true; } return false; };
    function beat() { if (guard()) return; const t = time(); rate = call('getPlaybackRate') || 1; watch?.length(call('getDuration')); watch?.tick(read(), rate); onTime?.(self, t); }
    const run = on => { clearInterval(timer); timer = on ? setInterval(beat, 250) : 0; }, away = () => guard();
    function clear() { turn++; run(false); seer?.disconnect(); seer = null; try { player?.destroy(); } catch { /* already gone */ } player = null; frame?.remove(); frame = null; raw = est = 0; rate = 1; covered = 0; if (current === self) current = null; }
    function refuse(e) { watch?.error(e); if (video && ['unavailable', 'not_embeddable'].includes(e.name)) remember(video.videoId, e.name); run(false); say('error', e); }

    async function load(v, { play = false, at = 0 } = {}) {
      if (dead) return; clear(); video = v; error = null; wanted = play; watch = session(); const mine = turn;
      if (!ID.test(v?.videoId || '')) return refuse(problem(2));
      if (current && current !== self) current.stop(); current = self; say('loading');
      frame = document.createElement('iframe'); Object.assign(frame, { title: v.title ? `YouTube video: ${v.title}` : 'YouTube video', allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowFullscreen: true, referrerPolicy: 'strict-origin-when-cross-origin', src: address(v.videoId, at) });
      Object.assign(frame.style, { display: 'block', width: '100%', height: '100%', minWidth: minimum + 'px', minHeight: minimum + 'px', border: '0' }); host.replaceChildren(frame);
      seer = new IntersectionObserver(l => { seen = l[l.length - 1].intersectionRatio; guard(); }, { threshold: [0, .25, .5, .75, 1] }); seer.observe(frame);
      let YT; try { YT = await api(); } catch (e) { if (mine === turn) refuse(e); return; } if (mine !== turn || dead) return;
      player = new YT.Player(frame, { events: {
        onReady: () => { if (mine !== turn) return; call('setVolume', Math.round(level * 100)); quiet ? call('mute') : 0; watch.length(call('getDuration')); if (state === 'loading') say('ready'); if (wanted && !hidden()) call('playVideo'); },
        onStateChange: e => {
          if (mine !== turn) return; const next = STATES[e.data]; if (!next) return; if (next === 'ready' && state !== 'loading') return; read(); watch.length(call('getDuration')); watch.state(next, next === 'ended' ? raw || self.duration : raw);
          if (next === 'playing') { AG.player?.pause?.(); if (current !== self) { call('pauseVideo'); return; } } run(next === 'playing' || next === 'buffering'); if (next === 'ended' && watch.report().verdict === 'verified') remember(video.videoId, 'verified'); say(next);
        },
        onPlaybackRateChange: e => { if (mine === turn) rate = e.data || 1; }, onAutoplayBlocked: () => { if (mine === turn) say('blocked'); }, onError: e => { if (mine === turn) refuse(problem(e.data)); }
      } });
    }
    const self = {
      load, get state() { return state; }, get error() { return error; }, get video() { return video; }, get playing() { return state === 'playing' || state === 'buffering'; }, get time() { return time(); }, get duration() { return call('getDuration') || video?.durationSeconds || 0; }, get rate() { return rate; },
      get report() { return watch?.report() || null; }, get element() { return frame; },
      play() { if (player && !hidden()) call('playVideo'); else wanted = true; }, pause() { wanted = false; call('pauseVideo'); }, toggle() { self.playing ? self.pause() : self.play(); },
      seek(s) { const t = clamp(+s || 0, 0, self.duration || Infinity); est = raw = t; rawAt = clock(); call('seekTo', t, true); },
      get volume() { return level; }, set volume(n) { level = clamp(+n || 0, 0, 1); call('setVolume', Math.round(level * 100)); if (level && quiet) self.muted = false; }, get muted() { return quiet; }, set muted(on) { quiet = !!on; call(quiet ? 'mute' : 'unMute'); },
      stop() { clear(); video = null; watch = null; say('idle'); }, destroy() { if (dead) return; clear(); document.removeEventListener('visibilitychange', away); dead = true; }
    };
    join(); document.addEventListener('visibilitychange', away); return self;
  }

  AG.video = { create, availability, playable, best, label: v => LABEL[typeof v === 'string' ? v : availability(v)] || '', parseId, session, problem, address, heard, remember, get current() { return current; }, LABEL };
  if (typeof module !== 'undefined') module.exports = AG.video;
})(typeof window !== 'undefined' ? window : globalThis);
