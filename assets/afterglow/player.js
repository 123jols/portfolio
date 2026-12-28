// The playback engine. One of two sound decks plays at a time and is the only clock; the picture is always silent and follows it.
window.AG = window.AG || {};
(() => {
  const FADE = 1100, LOOP = 9, handlers = {};
  const emit = (name, detail) => (handlers[name] || []).forEach(fn => fn(detail));
  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem('ag:' + key)) ?? fallback; } catch { return fallback; } };
  const write = (key, value) => { try { localStorage.setItem('ag:' + key, JSON.stringify(value)); } catch { /* private window or full storage: playback goes on */ } };
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

  const decks = [new Audio(), new Audio()];
  let active = 0, wanted = false, run = 0, failures = 0;
  let queue = [], index = -1, unshuffled = null, shuffle = read('shuffle', false), repeat = read('repeat', 0);
  let mode = read('mode', read('watch', true) ? 'video' : 'audio'), volume = clamp(read('volume', 75) / 100, 0, 1), muted = false;
  const deck = () => decks[active], spare = () => decks[1 - active], current = () => queue[index] || null;

  // ---------- Sound ----------
  const source = (track, inMode = mode) => !track.audio || (inMode === 'video' && track.video && track.sound === 'video') ? 'video' : 'audio';
  const keyOf = (track, from) => track.id + '|' + from + '|' + track[from];
  // Seconds from the song's own clock to the clock of the file that is playing.
  const shift = (track, from) => from === 'video' && track.audio ? track.videoOffset || 0 : 0;

  const simple = new Set(); // addresses that only play the plain way
  function empty(el) { el.key = null; el.pause(); if (el.hasAttribute('src')) { el.removeAttribute('src'); el.load(); } }
  async function fill(el, track, from) {
    const key = keyOf(track, from);
    if (el.key === key && !el.error) return true;
    empty(el); el.key = key;
    const url = await AG.library.url(track, from);
    if (el.key !== key) return false;
    if (simple.has(url) && plugged.has(el)) { el.key = null; el = decks[decks.indexOf(el)] = wire(new Audio()); el.key = key; } else if (context && !simple.has(url)) plug(el);
    if (!url) { el.key = null; return false; }
    const away = /^https?:/.test(url) && new URL(url).origin !== location.origin; el.crossOrigin = away && !simple.has(url) ? 'anonymous' : null; el.address = url; // needed to hear its loudness and use the equalizer
    el.preload = 'auto'; el.src = url; el.track = track; el.from = from;
    return true;
  }

  async function open(at = 0, from = source(current())) {
    const mine = ++run, track = current(), next = spare();
    const filled = await fill(next, track, from);
    if (mine !== run) return;
    if (!filled) { deck().pause(); return failed(track, from); }
    const old = deck();
    next.wish = at; if (at || next.currentTime) next.currentTime = at;
    old.pause(); active = 1 - active;
    next.volume = volume; next.muted = muted;
    empty(old);
    if (wanted) start();
    emit('time'); picture.update(); session();
  }
  function start() {
    const el = deck(), mine = run; if (gains) connect(); if (context && context.state !== 'running') context.resume().catch(() => {});
    el.play().catch(error => {
      if (mine !== run || error.name === 'AbortError') return;
      if (error.name === 'NotAllowedError') { wanted = false; emit('state'); }
    });
  }
  function failed(track, from) {
    if (from === 'audio' && track.video) { emit('error', { track, part: 'audio', message: 'This song file did not play. Using the sound of the video.' }); return open(0, 'video'); }
    if (from === 'video' && track.audio) { emit('error', { track, part: 'video', message: 'This video did not play. Using the song.' }); return open(0, 'audio'); }
    emit('error', { track, part: 'audio', message: `“${track.title}” did not play in this browser.` });
    if (wanted && ++failures < queue.length && index < queue.length - 1) return go(index + 1);
    wanted = false; emit('state');
  }

  const wire = el => {
    el.preload = 'auto';
    const mine = fn => () => { if (el === deck() && el.key) fn(); };
    el.addEventListener('playing', mine(() => { failures = 0; picture.sync(); emit('state'); }));
    el.addEventListener('waiting', mine(() => { picture.sync(); emit('state'); }));
    // The system can stop the sound: a phone call, a headset button, another app.
    el.addEventListener('pause', mine(() => { if (!el.ended && !el.error) { wanted = false; picture.sync(); emit('state'); } }));
    el.addEventListener('play', mine(() => { wanted = true; emit('state'); }));
    el.addEventListener('timeupdate', mine(() => { picture.sync(); prepare(); emit('time'); }));
    for (const name of ['loadedmetadata', 'durationchange', 'seeked']) el.addEventListener(name, mine(() => { picture.sync(); emit('time'); session(); }));
    el.addEventListener('ended', mine(ended));
    el.addEventListener('error', mine(() => {
      const { track, from, address } = el; el.key = null;
      // Some hosts allow playing but not listening in. A new element, outside the equalizer, plays those.
      if (el.crossOrigin && !simple.has(address)) { simple.add(address); const at = el.currentTime || 0; decks[1 - active] = wire(new Audio()); return open(at || el.wish || 0, from); }
      failed(track, from);
    }));
    return el;
  };
  decks.forEach(wire);

  function ended() {
    if (repeat === 2) { deck().currentTime = 0; start(); return; }
    if (index < queue.length - 1) return go(index + 1);
    if (repeat === 1) return go(0);
    emit('end'); if (wanted && index < queue.length - 1) return go(index + 1); // whoever listens may have added more
    wanted = false; deck().currentTime = 0; picture.sync(); emit('state'); emit('time');
  }

  // The next song is fetched once this one is safely loaded, so moving on has no gap.
  function prepare() {
    const el = deck(), next = queue[index + 1] || (repeat === 1 ? queue[0] : null);
    if (!next || next === current() || repeat === 2 || el.currentTime < 4) return;
    const left = el.duration - el.currentTime, loaded = el.buffered.length && el.buffered.end(el.buffered.length - 1) >= el.duration - 1;
    if (left < 40 || (loaded && !slow())) { const from = source(next); if (spare().key !== keyOf(next, from)) fill(spare(), next, from); }
    if (left < 12) picture.prepare(next);
  }

  function go(to, at = 0) {
    index = to; emit('track'); emit('queue'); save();
    return open(at);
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
      setTimeout(() => { if (stamp === this.stamp) old.forEach(layer => { if (!layer.classList.contains('on') && !(layer.track && layer.track === queue[index + 1])) this.clear(layer); }); }, FADE + 100);
      emit('mode');
    },
    target(el) { const d = deck(); return d.currentTime + (d.from === 'audio' ? el.track.videoOffset || 0 : 0); },
    from(el) { return Math.max(0, Math.min(el.duration * .38, el.duration - LOOP)) || 0; },
    place(el) {
      if (el.want.kind === 'video') { const to = clamp(this.target(el), 0, Math.max(0, el.duration - .1) || 0); if (Math.abs(el.currentTime - to) > .1) el.currentTime = to; }
      else if (el.want.kind === 'loop') el.currentTime = this.from(el);
    },
    sync() {
      const el = this.layer();
      if (!el || !el.want || !el.src || el.id2 !== this.id || el.readyState < 1) return;
      const playing = wanted && !deck().paused && deck().readyState > 2 && this.live();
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
  setInterval(() => { if (wanted) picture.sync(); }, 200);
  document.addEventListener('visibilitychange', () => { save(); picture.update(); });
  addEventListener('pagehide', () => save());

  // ---------- Listening to the sound ----------
  // Real loudness of what is playing, for visual effects. Connected only when an effect asks, because it cannot be undone.
  let context = null, analyser, bins, top = .35, slow1 = 0; const heard = { bass: 0, mid: 0, treble: 0, energy: 0, hit: 0 };
  // Five bands between the song and the speakers. Flat until the listener changes them.
  const BANDS = [60, 230, 910, 3600, 14000]; let filters = [], gains = read('equalizer', null);
  const plugged = new WeakSet(), plug = el => { if (plugged.has(el) || (el.src && !el.crossOrigin && new URL(el.src).origin !== location.origin && !el.src.startsWith('blob:'))) return; plugged.add(el); context.createMediaElementSource(el).connect(filters[0]); };
  function connect() {
    if (!context) {
      const Context = window.AudioContext || window.webkitAudioContext; if (!Context || location.protocol === 'file:') return false; // a page opened as a file would be muted
      context = new Context({ latencyHint: 'playback' }); analyser = context.createAnalyser(); analyser.fftSize = 1024; analyser.smoothingTimeConstant = .72; bins = new Uint8Array(analyser.frequencyBinCount);
      filters = BANDS.map((hz, i) => { const f = context.createBiquadFilter(); f.type = i === 0 ? 'lowshelf' : i === 4 ? 'highshelf' : 'peaking'; f.frequency.value = hz; f.Q.value = .9; f.gain.value = gains?.[i] || 0; return f; });
      decks.forEach(plug);
      filters.reduce((a, b) => a.connect(b)).connect(analyser); analyser.connect(context.destination);
    }
    if (context.state !== 'running') context.resume().catch(() => {});
    return true;
  }
  function levels() {
    if (!wanted || deck().paused || !player.volume) { for (const key in heard) heard[key] *= .94; return heard; }
    if (!connect()) return heard;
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
  async function session() {
    const media = navigator.mediaSession, track = current();
    if (!media || !track) return;
    if (session.id !== track.id + track.art && window.MediaMetadata) {
      session.id = track.id + track.art;
      const id = session.id, art = await AG.library.url(track, 'art');
      if (session.id === id) media.metadata = new MediaMetadata({ title: track.title, artist: track.artist, album: track.album || '', artwork: art && location.protocol !== 'file:' ? [{ src: new URL(art, location.href).href }] : [] });
    }
    media.playbackState = wanted ? 'playing' : 'paused';
    const { duration, currentTime, playbackRate } = deck();
    if (Number.isFinite(duration) && duration > 0) try { media.setPositionState({ duration, position: Math.min(currentTime, duration), playbackRate }); } catch { /* not supported */ }
  }

  function save() {
    if (!current()) return;
    write('session', { ids: queue.map(track => track.id), index, time: deck().currentTime || 0 });
  }
  setInterval(() => { if (wanted) save(); }, 5000);

  function mix(list, keep) {
    const rest = list.filter(track => track !== keep);
    for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
    return keep ? [keep, ...rest] : rest;
  }

  const player = AG.player = {
    get current() { return current(); }, get queue() { return queue.slice(); }, get index() { return index; },
    get playing() { return wanted; }, get waiting() { return wanted && deck().readyState < 3; },
    get time() { return deck().currentTime || 0; },
    get songTime() { const el = deck(); return (el.currentTime || 0) - (el.track ? shift(el.track, el.from) : 0); },
    get duration() { const d = deck().duration; return Number.isFinite(d) ? d : current()?.duration || 0; },
    get mode() { return mode; }, get shown() { return picture.shown || 'audio'; }, get shuffle() { return shuffle; }, get repeat() { return repeat; },
    get volume() { return muted ? 0 : volume; }, get picture() { return picture.id ? picture.layer() : null; }, decks,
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
      if (!track) { if (current()) { wanted = true; start(); emit('state'); } return; }
      wanted = true;
      if (list) { unshuffled = shuffle ? list.slice() : null; queue = shuffle ? mix(list, track) : list.slice(); }
      let to = queue.findIndex(item => item.id === track.id);
      if (to < 0) { queue.splice(index + 1, 0, track); to = index + 1; }
      go(to, at); emit('state');
    },
    toggle() { if (!current()) return; wanted = !wanted; if (wanted) start(); else deck().pause(); emit('state'); session(); },
    pause() { wanted = false; deck().pause(); emit('state'); },
    next() { if (!queue.length) return; go((index + 1) % queue.length); },
    prev() { if (!queue.length) return; if (player.time > 3) return player.seek(0); go((index - 1 + queue.length) % queue.length); },
    seek(to) { const el = deck(); el.currentTime = clamp(to, 0, Number.isFinite(el.duration) ? Math.max(0, el.duration - .05) : to); picture.sync(); emit('time'); },
    setMode(to) {
      const track = current(), el = deck(); picture.forced = true;
      if (to === mode) return picture.update();
      mode = to; write('mode', to); emit('mode');
      if (!track) return;
      const from = source(track);
      // Same sound file: only the picture changes and the music never stops.
      if (el.from === from) return picture.update();
      open(Math.max(0, el.currentTime - shift(track, el.from) + shift(track, from)), from);
    },
    setVolume(to) { muted = to === 0; if (to) { volume = clamp(to, 0, 1); write('volume', Math.round(volume * 100)); } for (const el of decks) { el.muted = muted; el.volume = volume; } emit('state'); },
    mute() { player.setVolume(muted ? volume : 0); }, levels, bands: BANDS,
    get equalizer() { return gains || BANDS.map(() => 0); },
    // Five gains in decibels, or null for flat.
    equalize(to) { gains = to && to.some(Boolean) ? to.map(g => clamp(+g || 0, -12, 12)) : null; write('equalizer', gains); if (!gains && !context) return; if (connect()) filters.forEach((f, i) => f.gain.setTargetAtTime(gains?.[i] || 0, context.currentTime, .04)); },
    setShuffle(on) {
      shuffle = on; write('shuffle', on); const now = current();
      if (on) { unshuffled = queue.slice(); queue = queue.slice(0, index + 1).concat(mix(queue.slice(index + 1))); if (index === 0 || !now) queue = mix(queue, now); }
      else if (unshuffled) { const known = new Set(unshuffled); queue = unshuffled.filter(track => queue.includes(track)).concat(queue.filter(track => !known.has(track))); unshuffled = null; }
      index = queue.indexOf(now); emit('queue'); save();
    },
    setRepeat(to) { repeat = to; write('repeat', to); emit('queue'); },
    add(track) { queue.push(track); unshuffled?.push(track); emit('queue'); save(); },
    playNext(track) { if (track === current()) return; const at = queue.indexOf(track); if (at >= 0) { queue.splice(at, 1); if (at < index) index--; } queue.splice(index + 1, 0, track); emit('queue'); save(); },
    move(from, to) {
      if (from === to || !queue[from] || !queue[to]) return;
      const now = current(), [item] = queue.splice(from, 1); queue.splice(to, 0, item); index = queue.indexOf(now); emit('queue'); save();
    },
    removeAt(at) {
      if (!queue[at] || queue.length < 2) return;
      const was = at === index; const [gone] = queue.splice(at, 1); if (unshuffled) unshuffled = unshuffled.filter(track => track !== gone);
      if (at < index) index--;
      if (was) go(Math.min(index, queue.length - 1)); else { emit('queue'); save(); }
    },
    clear() { const now = current(); queue = now ? [now] : []; index = queue.length - 1; unshuffled = null; emit('queue'); save(); },
    async pip() {
      if (document.pictureInPictureElement) return document.exitPictureInPicture();
      const el = picture.layer(); if (!el || !el.videoWidth) throw Error('No video');
      await el.requestPictureInPicture();
    },

    // Called when the library changes: the same songs, maybe with new parts, maybe gone.
    refresh(tracks) {
      const known = new Map(tracks.filter(track => !track.hidden).map(track => [track.id, track])), now = current();
      const swap = list => list.map(track => known.get(track.id)).filter(Boolean);
      if (!now) return;
      const el = deck(), time = el.currentTime;
      queue = swap(queue); if (unshuffled) unshuffled = swap(unshuffled);
      const at = queue.findIndex(track => track.id === now.id);
      if (at < 0) {
        if (!queue.length) queue = [...known.values()];
        index = clamp(index, 0, queue.length - 1); wanted = false; if (queue.length) go(index); else { index = -1; empty(el); emit('track'); }
        emit('state'); return;
      }
      index = at; const track = current(), from = source(track);
      if (el.key && el.key !== keyOf(track, from)) open(Math.max(0, time - shift(now, el.from) + shift(track, from)), from);
      else { el.track = track; picture.layers.forEach(layer => { if (layer.track?.id === track.id) layer.track = track; }); picture.update(); }
      emit('track'); emit('queue');
    },
    restore(tracks) {
      const last = read('session', null), visible = tracks.filter(track => !track.hidden);
      queue = last ? last.ids.map(id => visible.find(track => track.id === id)).filter(Boolean) : [];
      const id = last?.ids[last.index]; index = queue.findIndex(track => track.id === id);
      if (index < 0) { queue = visible; index = visible.length ? 0 : -1; }
      if (index >= 0) go(index, queue[index].id === id ? last.time : 0);
    },
    on(name, fn) { (handlers[name] ||= []).push(fn); }, off(name, fn) { handlers[name] = (handlers[name] || []).filter(item => item !== fn); }
  };

  if (navigator.mediaSession) for (const [action, fn] of Object.entries({
    play: () => player.play(), pause: () => player.pause(), nexttrack: () => player.next(), previoustrack: () => player.prev(),
    seekto: event => player.seek(event.seekTime), seekforward: event => player.seek(player.time + (event.seekOffset || 10)), seekbackward: event => player.seek(player.time - (event.seekOffset || 10))
  })) try { navigator.mediaSession.setActionHandler(action, fn); } catch { /* not supported */ }
  player.on('state', session);
})();
