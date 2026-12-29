// The playback engine and the only place that makes sound. One deck plays and is the only clock; the second one holds the next song, or fades out
// the last one during a crossfade. The picture is always silent and follows. Every surface reads `AG.player.now`.
window.AG = window.AG || {};
(() => {
  const FADE = 1100, LOOP = 9, CUT = .12, handlers = {};
  const emit = (name, detail) => { for (const fn of [...(handlers[name] || [])]) try { fn(detail); } catch (error) { console.error(error); } }; // a fault on a page never stops the music
  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem('ag:' + key)) ?? fallback; } catch { return fallback; } };
  const write = (key, value) => { try { localStorage.setItem('ag:' + key, JSON.stringify(value)); } catch { /* private window or full storage: playback goes on */ } };
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

  const decks = [new Audio(), new Audio()];
  // On iPhone and iPad a page cannot change the volume, and sound that goes through Web Audio stops when the screen locks. There the song plays the plain way.
  const agent = navigator.userAgent || '', apple = /iP(hone|ad|od)/.test(agent) || (/Macintosh/.test(agent) && navigator.maxTouchPoints > 1);
  const fades = !apple && (() => { const el = new Audio(); el.volume = .5; return el.volume === .5; })();
  let active = 0, wanted = false, run = 0, failures = 0, natural = false; // natural: the song before ended by itself, nobody pressed anything
  // What the current song needs until its own file answers. Before `ready` nothing of the deck belongs to it, so its time and length are never read.
  let ready = false, loading = false, held = null, origin = 'audio', fault = null, retried = false, stopped = false;
  let queue = [], index = -1, unshuffled = null, shuffle = !!read('shuffle', false), repeat = clamp(read('repeat', 0) | 0, 0, 2);
  let mode = read('mode', 'audio') === 'canvas' ? 'canvas' : 'audio', once = null, volume = clamp(read('volume', 75) / 100, 0, 1), muted = false, dim = 1, crossfade = clamp(+read('crossfade', 0) || 0, 0, 12);
  const deck = () => decks[active], spare = () => decks[1 - active], current = () => queue[index] || null;
  const time = () => held ?? (ready ? deck().currentTime || 0 : 0);
  const duration = () => { const d = ready ? deck().duration : NaN; return Number.isFinite(d) && d > 0 ? d : current()?.duration || 0; };
  const waiting = () => wanted && (!ready || held !== null || deck().readyState < 3);
  const upcoming = () => index < queue.length - 1 ? index + 1 : repeat === 1 && queue.length ? 0 : -1;

  // ---------- Loudness ----------
  // Each deck has a gain of its own on top of the volume. Fades follow the clock, so a slow timer in the background only makes them coarser.
  const moving = new Map(); let ticking = 0;
  const loud = el => { el.muted = muted; el.volume = clamp(volume * dim * (el.gain ?? 1), 0, 1); };
  function ramp(el, to, seconds, done) { moving.set(el, { from: el.gain ?? 1, to, seconds, done, start: performance.now() }); ticking ||= setInterval(tick, 30); }
  function tick() {
    for (const [el, f] of moving) {
      const p = clamp((performance.now() - f.start) / 1000 / f.seconds, 0, 1);
      el.gain = Math.sqrt(f.from ** 2 + (f.to ** 2 - f.from ** 2) * Math.sin(p * Math.PI / 2) ** 2); loud(el); // equal power: the two together stay as loud as one
      if (p === 1) { moving.delete(el); f.done?.(); }
    }
    if (!moving.size) { clearInterval(ticking); ticking = 0; }
  }
  // Ends every fade at once: only the current deck is left.
  function settle() { for (const [el, f] of [...moving]) { moving.delete(el); el.gain = f.to; loud(el); f.done?.(); } clearInterval(ticking); ticking = 0; }
  // Lets go of a deck. A short fade avoids a click; resolves when it is silent.
  function hush(el) {
    el.key = null;
    if (!fades || el.paused || el.ended || document.hidden || muted || !volume) { empty(el); return Promise.resolve(); }
    return new Promise(done => ramp(el, 0, CUT, () => { empty(el); done(); }));
  }

  // ---------- Sound ----------
  const source = (track, inMode = mode) => !track.audio || (inMode === 'video' && track.video && track.sound === 'video') ? 'video' : 'audio';
  const keyOf = (track, from) => track.id + '|' + from + '|' + track[from];
  // Seconds from the song's own clock to the clock of the file that is playing.
  const shift = (track, from) => from === 'video' && track.audio ? track.videoOffset || 0 : 0;

  const simple = new Set(); // addresses that only play the plain way
  function empty(el) { el.key = el.filling = null; el.pause(); if (el.hasAttribute('src')) { el.removeAttribute('src'); el.load(); } }
  // Puts a song on a deck. Resolves to the deck, or to null when there is no file or the deck was given to another song meanwhile.
  function fill(el, track, from) {
    const key = keyOf(track, from);
    if (el.key === key && !el.error) return el.filling;
    empty(el); el.key = key;
    return el.filling = (async () => {
      const url = await Promise.resolve(AG.library.url(track, from)).catch(() => null);
      if (el.key !== key) return null;
      if (!url) { el.key = null; return null; }
      if (simple.has(url) && plugged.has(el)) { // a new element, outside the equalizer. It still tells whoever listens to the old one that it plays
        const old = el, filling = el.filling; el.key = null; el = decks[decks.indexOf(old)] = wire(new Audio()); el.key = key; el.filling = filling; el.addEventListener('play', () => old.dispatchEvent(new Event('play')));
      } else if (!simple.has(url)) plug(el);
      const away = /^https?:/.test(url) && new URL(url).origin !== location.origin; el.crossOrigin = away && !simple.has(url) ? 'anonymous' : null; el.address = url; // needed to hear its loudness and use the equalizer
      el.gain = 1; loud(el); el.preload = 'auto'; el.src = url; el.track = track; el.from = from;
      return el;
    })();
  }

  // Loads the current song. The old one is silent before the new one starts; a load that was overtaken ends without a trace.
  async function open(at = 0, from = source(current())) {
    const mine = ++run, track = current(); ready = false; loading = true; held = Math.max(0, at || 0); origin = from; fault = null; stopped = false; settle();
    const silent = hush(deck()), next = await fill(spare(), track, from); await silent;
    if (mine !== run) return;
    loading = false;
    if (!next) return failed(track, from);
    active = decks.indexOf(next); ready = true; next.gain = 1; loud(next);
    if (next.error) return next.dispatchEvent(new Event('error')); // it failed while the old song faded
    if (next.readyState >= 1) land(next); else if (held) next.currentTime = held;
    if (wanted) start();
    emit('state'); emit('time'); picture.update(); session();
  }
  // The file is known: go to the place that was asked for, also when somebody moved the position while it was loading.
  function land(el) { if (held === null) return; const to = clamp(held, 0, Number.isFinite(el.duration) ? Math.max(0, el.duration - .05) : held); held = null; if (Math.abs(el.currentTime - to) > .05) el.currentTime = to; }
  function start() {
    if (!ready) { if (!loading && current()) { tried.clear(); open(held || 0); } return; } // it did not load before: try again
    const el = deck(), mine = run; stopped = false; if (gains) connect(); if (context && context.state !== 'running') context.resume().catch(() => {});
    el.play()?.catch(error => {
      if (mine !== run || el !== deck() || error.name === 'AbortError') return;
      if (error.name === 'NotAllowedError') { wanted = false; settle(); emit('state'); }
    });
  }
  function failed(track, from) {
    ready = false; loading = false; const tell = (part, message) => { fault = message; const mine = run; emit('error', { track, title: track.title, part, message, reason: track[from] ? 'did_not_load' : 'no_source' }); return mine === run; }, at = Math.max(0, (held || 0) - shift(track, from));
    if (from !== 'video' && track.video && !tried.has(keyOf(track, 'video'))) { tried.add(keyOf(track, from)); return tell('audio', 'This song file did not play. Using the sound of the video.') && open(at + shift(track, 'video'), 'video'); }
    if (from === 'video' && track.audio && !tried.has(keyOf(track, 'audio'))) { tried.add(keyOf(track, from)); return tell('video', 'This video did not play. Using the song.') && open(at, 'audio'); }
    // Another song never takes the place of the one somebody chose. Only a queue that goes on by itself skips a song, and says so.
    held = 0; const to = upcoming(), on = wanted && natural && to >= 0 && ++failures < queue.length;
    if (!tell('audio', `“${track.title}” did not play in this browser.${on ? ` Going on with “${queue[to].title}”.` : ''}`)) return;
    if (on && wanted) return go(to, 0, true);
    wanted = false; failures = 0; emit('state'); emit('time'); session();
  }
  const tried = new Set(); // the parts of this song that failed, so its song file and its video do not take turns forever

  const wire = el => {
    el.preload = 'auto';
    // Events arrive late. Each one counts only when it is about the song that is on now and still true.
    const mine = (fn, still = () => true) => () => { if (el === deck() && ready && el.key && still()) fn(); };
    el.addEventListener('playing', mine(() => { failures = 0; natural = false; fault = null; picture.sync(); emit('state'); }));
    el.addEventListener('waiting', mine(() => { picture.sync(); emit('state'); }));
    // The system can stop the sound: a phone call, a headset button, another app.
    el.addEventListener('pause', mine(() => { wanted = false; settle(); picture.sync(); emit('state'); }, () => wanted && el.paused && !el.ended && !el.error));
    el.addEventListener('play', mine(() => { wanted = true; emit('state'); }, () => !wanted && !el.paused));
    el.addEventListener('timeupdate', mine(() => { picture.sync(); prepare(); blend(); emit('time'); }));
    el.addEventListener('loadedmetadata', mine(() => land(el)));
    for (const name of ['loadedmetadata', 'durationchange', 'seeked', 'ratechange']) el.addEventListener(name, mine(() => { picture.sync(); emit('time'); session(); }));
    el.addEventListener('ended', mine(ended, () => el.ended));
    el.addEventListener('error', mine(() => {
      const { track, from, address, error } = el, at = time(); el.key = null;
      if (el.crossOrigin && !simple.has(address)) { simple.add(address); return open(at, from); } // some hosts allow playing but not listening in
      if (error.code === 2 && !retried) { retried = true; return open(at, from); } // the connection was lost for a moment
      held = at; failed(track, from);
    }, () => el.error));
    return el;
  };
  decks.forEach(wire);
  // iPhone and iPad let an element play later only after a touch reached it once.
  if (apple) for (const name of ['touchend', 'click', 'keydown']) document.addEventListener(name, () => { for (const el of decks) if (!el.blessed && !el.hasAttribute('src')) { el.blessed = true; el.load(); } }, true);

  function ended() {
    if (repeat === 2) { deck().currentTime = 0; start(); emit('time'); return; }
    if (index < queue.length - 1) return go(index + 1, 0, true);
    if (repeat === 1) return go(0, 0, true);
    const mine = run; emit('end'); if (mine !== run) return; if (wanted && index < queue.length - 1) return go(index + 1, 0, true); // whoever listens may have added more
    wanted = false; deck().currentTime = 0; picture.sync(); emit('state'); emit('time'); session();
  }

  // The next song is fetched once this one is safely loaded, so moving on has no gap.
  function prepare() {
    const el = deck(), next = queue[upcoming()];
    if (moving.size || !next || next === current() || repeat === 2 || el.currentTime < 4) return;
    const left = el.duration - el.currentTime, loaded = el.buffered.length && el.buffered.end(el.buffered.length - 1) >= el.duration - 1;
    if (left < 40 || (loaded && !slow())) fill(spare(), next, source(next, once || mode));
    if (left < 12) picture.prepare(next);
  }

  // Everything that belongs to the last song ends here, before anybody hears about the new one.
  function become(to) {
    const last = current(); run++; index = to; fault = null; retried = false; tried.clear(); stopped = false;
    if (once && last !== current()) { mode = once; once = null; turned = true; }
    return run;
  }
  let turned = false; const tellAll = () => { emit('track'); if (turned) { turned = false; emit('mode'); } emit('queue'); emit('time'); emit('state'); save(); session(); };
  function go(to, at = 0, byItself = false) {
    become(to); natural = byItself; ready = false; loading = true; held = Math.max(0, at || 0); origin = source(current()); settle(); deck().key = null;
    const opening = open(held, origin), now = run; tellAll(); if (now === run) picture.update();
    return opening;
  }

  // The song ends by itself and the next one is loaded: let them overlap. In every other case it is a plain change.
  function blend() {
    if (!crossfade || !fades || !wanted || repeat === 2 || moving.size) return;
    const to = upcoming(), track = queue[to], el = deck(), next = spare(), left = el.duration - el.currentTime;
    if (!track || track.id === current().id || el.plain === run || el.paused || !(left > .4) || left > crossfade || left > el.duration / 2) return;
    const from = source(track, once || mode); if (next.key !== keyOf(track, from) || next.error || next.readyState < 3 || !(next.duration > 0)) return;
    const seconds = Math.min(left, next.duration / 2);
    if (left > seconds) return;
    const mine = become(to); natural = true; active = 1 - active; ready = true; loading = false; held = null; origin = from; next.gain = 0; loud(next); el.key = null; ramp(el, 0, seconds, () => empty(el));
    if (next.currentTime) next.currentTime = 0; tellAll(); if (mine !== run) return; if (!wanted) { next.gain = 1; return loud(next); }
    ramp(next, 1, seconds); start(); picture.update();
  }

  // ---------- Picture ----------
  const slow = () => { const c = navigator.connection; return !!c && (c.saveData || /2g/.test(c.effectiveType || '')); };
  const picture = {
    layers: [], top: 0, id: null, kind: null, watching: false, forced: false, stamp: 0, lastJump: 0, lead: .1,
    want(track = current()) {
      if (!track || mode === 'audio') return null;
      if (mode === 'canvas') return track.canvas ? { kind: 'canvas', from: 'canvas' } : track.video ? { kind: 'loop', from: 'video' } : null;
      return track.video ? { kind: 'video', from: 'video' } : null;
    },
    idOf: (track, want) => want ? [track.id, want.kind, track[want.from]].join('|') : null,
    layer() { return this.layers[this.top]; },
    inPip() { return !!document.pictureInPictureElement && this.layers.includes(document.pictureInPictureElement); },
    live() { return (this.watching && !document.hidden) || this.inPip(); },
    clear(el) { el.id2 = null; el.classList.remove('on'); el.pause(); if (el.hasAttribute('src')) { el.removeAttribute('src'); el.load(); } },
    async load(el, track, want) {
      const id = this.idOf(track, want);
      if (el.id2 === id) return true;
      this.clear(el); el.id2 = id; el.want = want; el.track = track;
      const url = await AG.library.url(track, want.from);
      if (el.id2 !== id || !url) return false;
      el.muted = true; el.loop = want.kind === 'canvas'; el.playbackRate = 1; el.preload = 'auto'; el.src = url;
      return true;
    },
    prepare(track) {
      const want = this.want(track);
      if (!want || !this.live() || this.inPip() || (slow() && !this.forced)) return;
      const other = this.layers[1 - this.top];
      if (other && !other.classList.contains('on')) this.load(other, track, want);
    },
    async update() {
      if (!this.layers.length || !this.live()) { this.layers.forEach(el => el.pause()); return; }
      const track = current(), want = this.want(track), id = this.idOf(track || {}, want);
      if (id === this.id) return this.sync();
      const stamp = ++this.stamp; this.id = id;
      if (!want || (slow() && !this.forced)) {
        if (want) emit('error', { track, part: 'data', message: 'Video is off on this slow connection. Choose Video to load it.' });
        this.show(null, null, stamp); return;
      }
      // A window that floats above other apps belongs to one element, so there the video is replaced in place.
      const el = this.inPip() ? document.pictureInPictureElement : this.layers[1 - this.top];
      // Do not leave the last song's video on screen while this one loads.
      setTimeout(() => { if (stamp === this.stamp && this.kind !== want.kind + id) this.layer().classList.remove('on'); }, 900);
      const loaded = await this.load(el, track, want);
      if (stamp !== this.stamp) return;
      if (!loaded) return this.fail(el);
      if (el.readyState < 2) await new Promise(done => { el.addEventListener('loadeddata', done, { once: true }); el.addEventListener('error', done, { once: true }); });
      if (stamp !== this.stamp) return;
      if (el.error || !el.videoWidth) return this.fail(el);
      this.place(el);
      if (el.seeking) await new Promise(done => { el.addEventListener('seeked', done, { once: true }); setTimeout(done, 2500); });
      if (stamp === this.stamp) this.show(el, want, stamp);
    },
    fail(el) {
      this.clear(el); this.show(null, null, this.stamp);
      emit('error', { track: current(), part: 'video', message: 'This video did not play here. Showing the artwork.' });
    },
    show(el, want, stamp) {
      const old = this.layers.filter(layer => layer !== el);
      if (el) { this.top = this.layers.indexOf(el); el.classList.add('on'); }
      this.kind = want ? want.kind + this.id : null; this.shown = want ? mode : 'audio';
      this.sync(); old.forEach(layer => layer.classList.remove('on'));
      setTimeout(() => { if (stamp === this.stamp) old.forEach(layer => { if (!layer.classList.contains('on') && !(layer.track && layer.track === queue[upcoming()])) this.clear(layer); }); }, FADE + 100);
      emit('mode');
    },
    target(el) { return time() + (origin === 'audio' ? el.track.videoOffset || 0 : 0); },
    from(el) { return Math.max(0, Math.min(el.duration * .38, el.duration - LOOP)) || 0; },
    place(el) {
      if (el.want.kind === 'video') { const to = clamp(this.target(el), 0, Math.max(0, el.duration - .1) || 0); if (Math.abs(el.currentTime - to) > .1) el.currentTime = to; }
      else if (el.want.kind === 'loop') el.currentTime = this.from(el);
    },
    sync() {
      const el = this.layer();
      if (!el || !el.want || !el.src || el.id2 !== this.id || el.readyState < 1) return;
      const playing = wanted && !waiting() && !deck().paused && this.live();
      const play = on => { if (on && el.paused) el.play().catch(() => {}); else if (!on && !el.paused) el.pause(); };
      if (el.want.kind !== 'video') {
        if (el.want.kind === 'loop' && (el.currentTime > this.from(el) + LOOP || el.ended)) el.currentTime = this.from(el);
        return play(playing);
      }
      const to = this.target(el), outside = to < -.05 || to > el.duration - .05;
      el.classList.toggle('out', outside);
      if (outside) return play(false);
      play(playing);
      if (el.seeking) return;
      const drift = el.currentTime - to, now = performance.now(), since = now - this.lastJump;
      if (Math.abs(drift) > .16 || (!playing && Math.abs(drift) > .06)) {
        // A seek takes time to show. How far off the last one landed tells how far ahead to aim on this device.
        if (playing && since < 700) return;
        if (playing && since < 2500) this.lead = clamp(this.lead - drift, 0, .8);
        this.lastJump = now; el.playbackRate = 1; el.currentTime = Math.max(0, to + (playing ? this.lead : 0));
      } else el.playbackRate = Math.abs(drift) > .03 ? clamp(1 - drift * 1.4, .8, 1.25) : 1;
    }
  };
  setInterval(() => { if (wanted) { picture.sync(); if (ready && held === null) blend(); } }, 200);
  document.addEventListener('visibilitychange', () => { save(); picture.update(); });
  addEventListener('pagehide', () => save());

  // ---------- Listening to the sound ----------
  // Real loudness of what is playing, for visual effects. Connected only when an effect asks, because it cannot be undone.
  let context = null, analyser, bins, top = .35, slow1 = 0, looked = 0; const heard = { bass: 0, mid: 0, treble: 0, energy: 0, hit: 0 };
  // Five bands between the song and the speakers. Flat until the listener changes them.
  const BANDS = [60, 230, 910, 3600, 14000]; let filters = [], gains = read('equalizer', null);
  // A deck is led through only while the context really runs: until then it would be silent.
  const plugged = new WeakSet(), plug = el => { if (context?.state !== 'running' || plugged.has(el) || (el.src && !el.crossOrigin && new URL(el.src).origin !== location.origin && !el.src.startsWith('blob:'))) return; plugged.add(el); context.createMediaElementSource(el).connect(filters[0]); };
  function connect() {
    if (!context) {
      const Context = window.AudioContext || window.webkitAudioContext; if (!Context || apple || location.protocol === 'file:') return false; // a page opened as a file would be muted
      context = new Context({ latencyHint: 'playback' }); analyser = context.createAnalyser(); analyser.fftSize = 1024; analyser.smoothingTimeConstant = .72; bins = new Uint8Array(analyser.frequencyBinCount);
      filters = BANDS.map((hz, i) => { const f = context.createBiquadFilter(); f.type = i === 0 ? 'lowshelf' : i === 4 ? 'highshelf' : 'peaking'; f.frequency.value = hz; f.Q.value = .9; f.gain.value = gains?.[i] || 0; return f; });
      filters.reduce((a, b) => a.connect(b)).connect(analyser); analyser.connect(context.destination);
      context.onstatechange = () => { if (context.state === 'running') decks.forEach(plug); else if (wanted) context.resume().catch(() => {}); };
    }
    if (context.state !== 'running') { context.resume().catch(() => {}); return false; }
    decks.forEach(plug); return true;
  }
  function levels() {
    const now = performance.now(); if (now - looked < 8) return heard; looked = now; // several effects in one frame share one look
    if (!wanted || !ready || deck().paused || !player.volume || !connect()) { for (const key in heard) heard[key] = heard[key] < .004 ? 0 : heard[key] * .9; return heard; }
    analyser.getByteFrequencyData(bins);
    const step = context.sampleRate / analyser.fftSize, band = (from, to) => { let sum = 0, n = 0; for (let i = Math.max(1, Math.round(from / step)); i <= to / step && i < bins.length; i++) { sum += bins[i]; n++; } return sum / (n || 1) / 255; };
    const bass = band(35, 170), mid = band(170, 2200), treble = band(2200, 9000), all = bass * .45 + mid * .4 + treble * .15;
    // Quiet and loud songs, and any volume setting, end up on the same scale.
    top = Math.max(.12, all > top ? top + (all - top) * .2 : top * .9995);
    const scale = value => Math.min(1, value / top * .72), ease = (key, value) => { heard[key] += (value - heard[key]) * (value > heard[key] ? .35 : .09); };
    slow1 += (bass - slow1) * .06; ease('bass', scale(bass)); ease('mid', scale(mid)); ease('treble', scale(treble * 1.4)); ease('energy', scale(all)); ease('hit', clamp((bass - slow1) / top * 1.6, 0, 1));
    return heard;
  }

  // ---------- System controls ----------
  // Apple's covers come in any size; other covers have one.
  const covers = url => { const m = /^(https:\/\/[\w.-]+\.mzstatic\.com\/.+\/)\d+x\d+(bb[\w-]*\.\w+)$/.exec(url); return m ? [96, 256, 512].map(n => ({ src: `${m[1]}${n}x${n}${m[2]}`, sizes: `${n}x${n}` })) : [{ src: url }]; };
  function session() {
    const media = navigator.mediaSession, track = current(); if (!media) return;
    const place = state => { try { media.setPositionState?.(state); } catch { /* not supported */ } };
    if (!track || stopped) { session.id = null; media.metadata = null; media.playbackState = 'none'; return place(); }
    const id = [track.id, track.art, track.title, track.artist, track.album].join('|');
    if (window.MediaMetadata && (session.id !== id || (wanted && !media.metadata))) {
      session.id = id; const show = artwork => { media.metadata = new MediaMetadata({ title: track.title, artist: track.artist, album: track.album || '', artwork }); }; show([]);
      if (location.protocol !== 'file:') Promise.resolve(AG.library.url(track, 'art')).then(art => { if (art && session.id === id) show(covers(new URL(art, location.href).href)); }).catch(() => {});
    }
    media.playbackState = wanted ? 'playing' : 'paused';
    const length = duration(); length > 0 ? place({ duration: length, position: clamp(time(), 0, length), playbackRate: deck().playbackRate || 1 }) : place();
  }

  function save() {
    if (!current()) return;
    write('session', { ids: queue.map(track => track.id), index, time: time() });
  }
  setInterval(() => { if (wanted) save(); }, 5000);

  function mix(list, keep) {
    const rest = list.filter(track => track !== keep);
    for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
    return keep ? [keep, ...rest] : rest;
  }
  const forget = track => { const i = unshuffled ? unshuffled.indexOf(track) : -1; if (i >= 0) unshuffled.splice(i, 1); };

  const player = AG.player = {
    // The one truth: the song that is on, and only facts about that song.
    get now() { return { track: current(), playing: wanted, waiting: waiting(), time: time(), duration: duration(), error: fault }; },
    get current() { return current(); }, get queue() { return queue.slice(); }, get index() { return index; },
    get playing() { return wanted; }, get waiting() { return waiting(); },
    get time() { return time(); },
    get songTime() { const track = current(); return time() - (track ? shift(track, origin) : 0); },
    get duration() { return duration(); },
    get mode() { return mode; }, get shown() { return picture.shown || 'audio'; }, get shuffle() { return shuffle; }, get repeat() { return repeat; },
    get volume() { return muted ? 0 : volume; }, get picture() { return picture.id ? picture.layer() : null; }, decks,
    // Seconds that two songs overlap, 0 for off. `canCrossfade` is false where a page cannot change the volume (iPhone, iPad).
    get crossfade() { return crossfade; }, set crossfade(to) { crossfade = clamp(+to || 0, 0, 12); write('crossfade', crossfade); emit('state'); }, canCrossfade: fades,
    // Softer for a while without touching the listener's volume: 0 to 1, for the sleep timer.
    get dim() { return dim; }, set dim(to) { dim = clamp(+to || 0, 0, 1); decks.forEach(loud); },
    can: (track, inMode) => inMode === 'audio' || !!(track && (track.video || (inMode === 'canvas' && track.canvas))),

    // The picture can move to other elements, for example from a window to the wallpaper. An empty list switches it off.
    attach(videos) {
      picture.layers.forEach(el => picture.clear(el)); picture.layers = videos; picture.top = 0; picture.id = picture.kind = null; picture.stamp++;
      for (const el of videos) {
        el.muted = true;
        el.addEventListener('leavepictureinpicture', () => { emit('mode'); picture.update(); });
        el.addEventListener('enterpictureinpicture', () => emit('mode'));
        el.addEventListener('error', () => { if (el.id2 && el.id2 === picture.id && el.classList.contains('on')) picture.fail(el); });
      }
    },
    watch(on) { picture.watching = on; picture.update(); },

    play(track, list, at = 0) {
      if (!track) { if (!current()) { if (!queue.length) return; wanted = true; go(0); return; } wanted = true; start(); emit('state'); session(); return; }
      // Without a file nothing can start: what is heard goes on, and stays what is shown.
      if (!track.audio && !track.video) return emit('error', { track, title: track.title, part: 'audio', message: `“${track.title}” cannot be played here.`, reason: 'no_source' });
      wanted = true; failures = 0;
      if (list) { unshuffled = shuffle ? list.slice() : null; queue = shuffle ? mix(list, list.find(item => item.id === track.id) || track) : list.slice(); index = -1; }
      let to = queue.findIndex(item => item.id === track.id);
      if (to < 0) { queue.splice(index + 1, 0, track); to = index + 1; } else { const i = unshuffled ? unshuffled.indexOf(queue[to]) : -1; if (i >= 0) unshuffled[i] = track; queue[to] = track; }
      go(to, at);
    },
    playAt(at) { if (!queue[at]) return; wanted = true; failures = 0; go(at); },
    toggle() { if (!current()) return; wanted ? player.pause() : player.play(); },
    pause() { wanted = false; if (ready) { settle(); deck().pause(); } picture.sync(); emit('state'); session(); save(); },
    // Back to the start and off the system's controls until something plays again.
    stop() { if (!current()) return; player.pause(); player.seek(0); stopped = true; session(); },
    next() { if (!queue.length) return; failures = 0; go((index + 1) % queue.length); },
    prev() { if (!queue.length) return; if (time() > 3) return player.seek(0); failures = 0; go((index - 1 + queue.length) % queue.length); },
    seek(to) {
      if (!current()) return; const el = deck(), length = duration(); to = clamp(+to || 0, 0, length ? Math.max(0, length - .05) : Infinity);
      if (ready && held === null) { settle(); el.currentTime = to; } else held = to;
      el.plain = length - to <= crossfade + .5 ? run : null; // a jump to the last seconds is not the song ending by itself
      picture.sync(); emit('time'); session();
    },
    // `once`: only for this song, the next one goes back to what it was.
    setMode(to, { once: single = false } = {}) {
      const track = current(); picture.forced = true;
      if (single) { if (to !== mode) once ||= mode; if (once === to) once = null; } else { once = null; write('mode', to); }
      if (to === mode) return picture.update();
      mode = to; emit('mode');
      if (!track) return;
      const from = source(track);
      // Same sound file: only the picture changes and the music never stops.
      if (origin === from) return picture.update();
      open(Math.max(0, time() - shift(track, origin) + shift(track, from)), from);
    },
    setVolume(to) { to = clamp(+to || 0, 0, 1); muted = to === 0; if (to) { volume = to; write('volume', Math.round(volume * 100)); } decks.forEach(loud); emit('state'); },
    mute() { player.setVolume(muted ? volume : 0); }, levels, bands: BANDS,
    get equalizer() { return gains || BANDS.map(() => 0); }, canEqualize: !apple && location.protocol !== 'file:',
    // Five gains in decibels, or null for flat.
    equalize(to) { gains = to && to.some(Boolean) ? to.map(g => clamp(+g || 0, -12, 12)) : null; write('equalizer', gains); if (!gains && !context) return; connect(); if (context) filters.forEach((f, i) => f.gain.setTargetAtTime(gains?.[i] || 0, context.currentTime, .04)); },
    setShuffle(on) {
      on = !!on; const now = current(); write('shuffle', on);
      if (on) { if (!shuffle || !unshuffled) unshuffled = queue.slice(); queue = queue.slice(0, index + 1).concat(mix(queue.slice(index + 1))); }
      else if (unshuffled) { const known = new Set(unshuffled), here = new Set(queue); queue = unshuffled.filter(track => here.has(track)).concat(queue.filter(track => !known.has(track))); unshuffled = null; index = queue.indexOf(now); }
      shuffle = on; emit('queue'); save();
    },
    setRepeat(to) { repeat = clamp(to | 0, 0, 2); write('repeat', repeat); emit('queue'); },
    add(track) { queue.push(track); unshuffled?.push(track); emit('queue'); save(); },
    playNext(track) { if (track === current()) return; const at = queue.indexOf(track); if (at >= 0) { queue.splice(at, 1); if (at < index) index--; } queue.splice(index + 1, 0, track); emit('queue'); save(); },
    move(from, to) {
      if (from === to || !queue[from] || !queue[to]) return;
      const [item] = queue.splice(from, 1); queue.splice(to, 0, item);
      index = from === index ? to : from < index && to >= index ? index - 1 : from > index && to <= index ? index + 1 : index; emit('queue'); save();
    },
    removeAt(at) {
      if (!queue[at] || queue.length < 2) return;
      const was = at === index; const [gone] = queue.splice(at, 1); forget(gone);
      if (at < index) index--;
      if (was) go(Math.min(index, queue.length - 1)); else { emit('queue'); save(); }
    },
    clear() { const now = current(); queue = now ? [now] : []; index = queue.length - 1; unshuffled = null; emit('queue'); save(); },
    async pip() {
      if (document.pictureInPictureElement) return document.exitPictureInPicture();
      const el = picture.layer(); if (!el || !el.videoWidth) throw Error('No video');
      await el.requestPictureInPicture();
    },

    // Called when the library changes: the same songs, maybe with new parts, maybe gone. A song that never was in the library stays in the queue.
    refresh(tracks) {
      const now = current(), all = new Map(tracks.map(track => [track.id, track])); if (!now) return;
      const fresh = track => { const it = all.get(track.id); return it ? it.hidden ? null : it : /^(demo|browser|server)$/.test(track.store) ? null : track; }, swap = list => list.map(fresh).filter(Boolean);
      const at = time(), same = fresh(now), before = swap(queue.slice(0, index)).length;
      queue = swap(queue); if (unshuffled) unshuffled = swap(unshuffled); index = before;
      if (!same) {
        wanted = false; if (!queue.length) { queue = tracks.filter(track => !track.hidden); index = 0; }
        if (queue.length) return go(Math.min(index, queue.length - 1));
        run++; index = -1; ready = loading = false; held = fault = null; settle(); decks.forEach(empty); picture.update(); tellAll(); return;
      }
      let from = source(same); if (same[origin] && tried.has(keyOf(same, from))) from = origin; const changed = (ready ? deck() : spare()).key !== keyOf(same, from);
      if (changed && (ready || loading)) open(Math.max(0, at - shift(now, origin) + shift(same, from)), from);
      else { if (ready) deck().track = same; picture.layers.forEach(layer => { if (layer.track?.id === same.id) layer.track = same; }); picture.update(); }
      tellAll();
    },
    restore(tracks) {
      const last = read('session', null), visible = tracks.filter(track => !track.hidden), ids = Array.isArray(last?.ids) ? last.ids : [];
      queue = ids.map(id => visible.find(track => track.id === id)).filter(Boolean);
      const id = ids[last?.index]; index = queue.findIndex(track => track.id === id);
      if (index < 0) { queue = visible; index = visible.length ? 0 : -1; }
      if (index >= 0) go(index, queue[index].id === id ? last.time : 0);
    },
    on(name, fn) { (handlers[name] ||= []).push(fn); }, off(name, fn) { handlers[name] = (handlers[name] || []).filter(item => item !== fn); }
  };

  if (navigator.mediaSession) for (const [action, fn] of Object.entries({
    play: () => player.play(), pause: () => player.pause(), stop: () => player.stop(), nexttrack: () => player.next(), previoustrack: () => player.prev(),
    seekto: event => player.seek(event.seekTime), seekforward: event => player.seek(time() + (event.seekOffset || 10)), seekbackward: event => player.seek(time() - (event.seekOffset || 10))
  })) try { navigator.mediaSession.setActionHandler(action, fn); } catch { /* not supported */ }
})();
