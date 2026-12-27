// Afterglow, the small version of my music player. Five original instrumental demos, plus any files the visitor picks.
// Nothing loads or plays until someone presses play. Imported files stay in memory and never leave the device.
(() => {
  const { $, $$, esc, apps, wm, I, pref } = JOS;
  // title, artist, length, an accent picked from the artwork, and the loudness of the track in 120 steps (0 to z) for the waveform
  const T = [
    ['Midnight Drive', 'Sora Lane', 64, '#F6A08A', '56775766866675566687huopphuvxsvtupoawuxprwtmrpluwytwuvpqfwuyqsyvkromuxwsxtuorgwvyptzumrlqvwstxsumnbqmngiifba687532110000'],
    ['Solar Flare', 'Elio West', 50, '#FF8A4C', 'qrxtvxwpyswyrwwuwzoyutwswsvyvryswxrwusuyvxrtrsxtuwurxqxvqwwtwxrysutrwttxtsyqyuqxvrwvwsrvrsxvtztqvpxurwxsyuuuqtqjgb762100'],
    ['Blue Hour', 'Nami', 44, '#A3C6F2', 'hkkkjjjgcljikffgd8uxtmlhffgjhhhebdbaqttrpkokhnoolkglgejrupkhdgennkjfefkjrzxxvrlgeca9765544555555443332222222211111110000'],
    ['Last Exit', 'Nico Vale', 52, '#FF92AC', 'ojhgpslprpqlpvkigfpgwoppmrkepkqklwlljkjjkrmriurrqmztpmjmgflnkrlomlkfhhojllptqnnuukmiqllnmprpjgrskhlonqjglee8797743211000'],
    ['Soft Static', 'June Park', 46, '#A5D3BB', '5442a9afsjhbpp84tcb5sxdrsggbpqpjrde9rvhptjhbqpa3tcb5qyfrsihbpqmnrdedpwjbsjhbmod5scb6nzkrqihclqoqsde9jsmstkjcbe9321100000']
  ].map(([title, artist, len, tint, peaks], i) => ({ title, artist, len, tint, focus: [84, 62, 76, 30, 60][i] + '%', peaks: [...peaks].map(c => parseInt(c, 36) / 35), src: `assets/os/music/${i}.mp3`, art: `assets/os/music/${i}.webp` }));
  const au = new Audio(); au.preload = 'none'; au.volume = Math.min(1, Math.max(0, +pref.get('osVolume', '.7') || 0));
  let cur = T[0], queue = [...T], on = false; // `on` = a track has been started, so the desktop shows the small player
  let shuffle = pref.get('osShuffle') === '1', repeat = ['off', 'all', 'one'].includes(pref.get('osRepeat')) ? pref.get('osRepeat') : 'all';
  const emit = () => JOS.emit('music');
  const order = () => { queue = [...T]; if (shuffle) { for (let i = queue.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [queue[i], queue[j]] = [queue[j], queue[i]]; } queue = [cur, ...queue.filter(t => t !== cur)]; } };
  const set = (t, start) => { cur = t; au.src = t.src; if (start) M.play(); measure(t); emit(); };
  const step = n => queue[(queue.indexOf(cur) + n + queue.length) % queue.length];
  const M = JOS.music = {
    get on() { return on; }, get playing() { return !au.paused; }, get track() { return cur; }, get tracks() { return T; }, get queue() { return queue; },
    get time() { return au.currentTime; }, get duration() { return isFinite(au.duration) ? au.duration : cur.len || 0; },
    get shuffle() { return shuffle; }, set shuffle(v) { shuffle = !!v; pref.set('osShuffle', shuffle ? '1' : null); order(); emit(); },
    get repeat() { return repeat; }, set repeat(v) { repeat = v; pref.set('osRepeat', v); emit(); },
    get volume() { return au.volume; }, set volume(v) { au.volume = Math.min(1, Math.max(0, v)); pref.set('osVolume', au.volume); emit(); },
    pick(n, start = true) { set(T[(n + T.length) % T.length], start); },
    play() { on = true; if (!au.src) au.src = cur.src; au.play().catch(e => { if (e.name !== 'AbortError') JOS.toast('That track would not play', 'The file may be in a format this browser cannot read.'); }); emit(); },
    toggle() { au.paused ? M.play() : au.pause(); }, next() { set(step(1), true); }, prev() { au.currentTime > 4 ? au.currentTime = 0 : set(step(-1), true); },
    seek(s) { const go = () => { au.currentTime = Math.min(Math.max(0, s), Math.max(0, M.duration - .2)); }; if (au.readyState) go(); else { if (!au.src) au.src = cur.src; au.addEventListener('loadedmetadata', go, { once: true }); au.preload = 'metadata'; au.load(); } },
    stop() { au.pause(); on = false; if (au.src) au.currentTime = 0; emit(); }
  };
  if (shuffle) order();
  ['play', 'pause'].forEach(e => au.addEventListener(e, emit));
  au.addEventListener('ended', () => { if (repeat === 'one') M.play(); else if (repeat === 'all' || queue.indexOf(cur) < queue.length - 1) M.next(); });
  // one thing plays at a time: a film pauses the music, and music pauses the film
  au.addEventListener('play', () => window.Cinema ? window.Cinema.hushOthers(au, 'music') : dispatchEvent(new CustomEvent('joelito:pause-media', { detail: { source: 'music' } })));
  addEventListener('joelito:pause-media', e => { if (e.detail.source !== 'music') au.pause(); });
  const time = s => isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00';

  // the keyboard's media keys and the phone's lock screen
  const ms = navigator.mediaSession;
  if (ms && window.MediaMetadata) {
    const h = { play: M.play, pause: () => au.pause(), previoustrack: M.prev, nexttrack: M.next, stop: M.stop, seekto: d => M.seek(d.seekTime) };
    let set = false;
    JOS.media = () => {
      if (!on) { if (set) { ms.metadata = null; ms.playbackState = 'none'; Object.keys(h).forEach(k => { try { ms.setActionHandler(k, null); } catch (e) { } }); set = false; } return; }
      if (!set) { for (const k in h) try { ms.setActionHandler(k, h[k]); } catch (e) { } set = true; }
      if (!ms.metadata || ms.metadata.title !== cur.title) ms.metadata = new MediaMetadata({ title: cur.title, artist: cur.artist, album: 'Afterglow', artwork: cur.art ? [{ src: new URL(cur.art, location.href).href, type: 'image/webp' }] : [] });
      ms.playbackState = au.paused ? 'paused' : 'playing';
    };
  }

  // the waveform of a file the visitor added, worked out in the browser
  async function measure(t) {
    if (t.peaks || !t.file || t.file.size > 4e7) return; t.peaks = null;
    try {
      const a = await new OfflineAudioContext(1, 8000, 8000).decodeAudioData(await t.file.arrayBuffer()), d = a.getChannelData(0), n = 120, s = d.length / n, r = [];
      for (let k = 0; k < n; k++) { let sum = 0, c = 0; for (let j = Math.floor(k * s); j < (k + 1) * s && j < d.length; j += 4) { sum += d[j] * d[j]; c++; } r.push(Math.sqrt(sum / (c || 1))); }
      const m = Math.max(...r) || 1; t.peaks = r.map(v => v / m); emit();
    } catch (e) { }
  }
  const wave = p => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${p.length * 5} 100' preserveAspectRatio='none'>${p.map((v, i) => { const h = Math.max(5, v * v * 96); return `<rect x='${i * 5 + 1}' y='${(50 - h / 2).toFixed(1)}' width='2.6' height='${h.toFixed(1)}'/>`; }).join('')}</svg>`)}")`;
  const line = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const G = {
    shuffle: line('<path d="M4 7.500h2.500c5 0 5 9 10.500 9h2.500M4 16.500h2.500c1.800 0 3-1.100 4-2.600M13 9.900c1-1.400 2.200-2.400 4-2.400h2.500M17 5l2.500 2.500L17 10M17 14l2.500 2.500L17 19"/>'),
    repeat: line('<path d="M5 11V9.500A2.500 2.500 0 0 1 7.500 7H19M16.500 4.500 19 7l-2.500 2.500M19 13v1.500a2.500 2.500 0 0 1-2.500 2.500H5M7.500 19.500 5 17l2.500-2.500"/>'),
    mini: line('<rect x="4" y="5.500" width="16" height="13" rx="1.500"/><path d="M12.500 12h4.500v3.500h-4.500z" fill="currentColor"/>'),
    mute: line('<path d="M4.500 9.500v5h3.500l4.500 4v-13l-4.500 4zM16.500 9.500l4 5M20.500 9.500l-4 5"/>'),
    add: line('<path d="M12 5.500v13M5.500 12h13"/>')
  };

  apps.afterglow = {
    name: 'Afterglow', w: 980, h: 620,
    menu: [{ label: 'Play or pause', key: 'Space', run: () => M.toggle() }, { label: 'Next track', key: 'N', run: () => M.next() }, { label: 'Previous track', key: 'P', run: () => M.prev() }, { label: 'Add your own audio', run: w => w._add() }, { label: 'Mini player', run: w => w._mini() }, { label: 'About this project', act: 'proj:afterglow' }],
    state: () => ({ track: Math.min(T.indexOf(cur), 4) }), // files from the device are gone after a reload
    init(b, w) {
      b.innerHTML = `<div class="ag"><div class="agbg" aria-hidden="true"></div><div class="agm"><div class="cov"></div>
        <div class="agc"><div class="now"><h3></h3><p></p></div>
          <div class="seek"><div class="wv" aria-hidden="true"></div><input type="range" min="0" max="1000" value="0" step="1" aria-label="Position"></div><div class="tms"><span>0:00</span><span>0:00</span></div>
          <div class="ctrl"><button data-k="shuffle" aria-label="Shuffle">${G.shuffle}</button><button data-m="prev" aria-label="Previous track">${I.ui.prev}</button><button class="pp" data-m="toggle" aria-label="Play">${I.ui.play}</button><button data-m="next" aria-label="Next track">${I.ui.skip}</button><button data-k="repeat">${G.repeat}<i>1</i></button>
            <span class="vol"><button data-k="mute" aria-label="Mute"></button><input type="range" min="0" max="100" aria-label="Volume"></span><button data-mini aria-label="Mini player on the desktop" title="Mini player">${G.mini}</button></div></div></div>
        <aside class="agq"><div class="agqb" aria-hidden="true"></div><header><h4>Queue</h4><label class="btn">${G.add}Add audio<input type="file" accept="audio/*" multiple class="sr"></label></header><ol class="tr"></ol><p class="note">Five original demos from <button class="lnk" data-act="proj:afterglow">my Afterglow project</button>. Files you add stay on your device.</p></aside><div class="drop" aria-hidden="true">Drop audio to add it to the queue</div></div>`;
      const ag = $('.ag', b), seek = $('.seek input', b), wv = $('.wv', b), [a, z] = $$('.tms span', b), vol = $('.vol input', b), list = $('.tr', b), file = $('[type=file]', b); let held = false, last = au.volume || .7;
      const fill = r => r.parentNode.style.setProperty('--v', (r.value - r.min) / (r.max - r.min) * 100 + '%');
      const art = (box, t) => { if (box._t === t) return; box._t = t; const old = [...box.children], im = document.createElement(t.art ? 'img' : 'i'); if (t.art) { im.src = t.art; im.alt = ''; im.style.objectPosition = t.focus + ' 50%'; } box.appendChild(im); const end = () => old.forEach(o => o.remove()); if (JOS.calm() || !old.length) end(); else im.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500 }).finished.then(end, end); };
      const loud = () => { vol.value = Math.round(au.volume * 100); fill(vol); const m = $('[data-k=mute]', b); m.innerHTML = au.volume ? I.ui.vol : G.mute; m.setAttribute('aria-pressed', !au.volume); };
      const paint = () => {
        const f = document.activeElement, fi = list.contains(f) && f.closest('li') ? [...list.children].indexOf(f.closest('li')) : -1, rm = fi >= 0 && 'rm' in f.dataset;
        $('.now h3', b).textContent = cur.title; $('.now p', b).textContent = cur.artist; ag.style.setProperty('--accent', cur.tint || '#F29B7C'); art($('.agbg', b), cur); art($('.cov', b), cur); art($('.agqb', b), cur);
        const src = cur.peaks ? wave(cur.peaks) : ''; if (wv._s !== src) { wv._s = src; wv.style.maskImage = wv.style.webkitMaskImage = src; wv.classList.toggle('flat', !src); }
        const p = $('.pp', b); if (p._p !== M.playing) { p._p = M.playing; p.innerHTML = M.playing ? I.ui.pause : I.ui.play; p.setAttribute('aria-label', M.playing ? 'Pause' : 'Play'); }
        $('[data-k=shuffle]', b).setAttribute('aria-pressed', shuffle); const r = $('[data-k=repeat]', b); r.setAttribute('aria-pressed', repeat !== 'off'); r.classList.toggle('one', repeat === 'one'); r.setAttribute('aria-label', 'Repeat: ' + { off: 'off', all: 'the whole queue', one: 'this track' }[repeat]); r.title = r.getAttribute('aria-label');
        list.innerHTML = queue.map(x => `<li class="${x === cur ? 'on' : ''}${x === cur && M.playing ? ' go' : ''}"><button data-t="${T.indexOf(x)}" ${x === cur ? 'aria-current="true"' : ''}>${x.art ? `<img src="${esc(x.art)}" alt="" loading="lazy">` : `<i class="na">${I.ui.vol}</i>`}<span><b>${esc(x.title)}</b><small>${esc(x.artist)}</small></span><time>${x.len ? time(x.len) : ''}</time></button>${x.file ? `<button class="tbb" data-rm="${T.indexOf(x)}" aria-label="Remove ${esc(x.title)}">${I.ui.close}</button>` : ''}</li>`).join('');
        if (fi >= 0) { const li = list.children[Math.min(fi, list.children.length - 1)]; ($(rm ? '[data-rm]' : '[data-t]', li) || $('[data-t]', li)).focus({ preventScroll: true }); }
      };
      const tick = () => { const d = M.duration; if (isFinite(au.duration) && cur.file && !cur.len) { cur.len = au.duration; paint(); } if (!held) { seek.value = d ? au.currentTime / d * 1000 : 0; a.textContent = time(au.currentTime); } z.textContent = time(d); seek.setAttribute('aria-valuetext', `${a.textContent} of ${z.textContent}`); fill(seek); };
      const add = fs => { const n = T.length; for (const f of fs) if (/^audio\//.test(f.type) || /\.(mp3|m4a|aac|ogg|opus|wav|flac)$/i.test(f.name)) { const t = { title: f.name.replace(/\.[^.]+$/, ''), artist: 'From your device', src: URL.createObjectURL(f), file: f }; T.push(t); queue.push(t); } if (T.length > n) M.pick(n); else JOS.toast('No audio in there', 'Try an MP3, M4A, OGG or WAV file.'); };
      const drop = i => { const t = T[i], was = t === cur, go = M.playing; if (was) set(step(1), go); T.splice(T.indexOf(t), 1); queue = queue.filter(x => x !== t); URL.revokeObjectURL(t.src); emit(); };
      const volume = v => { au.volume = Math.min(1, Math.max(0, v)); if (au.volume) last = au.volume; pref.set('osVolume', au.volume); loud(); };
      const flip = { shuffle: () => { M.shuffle = !shuffle; }, repeat: () => { M.repeat = { off: 'all', all: 'one', one: 'off' }[repeat]; }, mute: () => volume(au.volume ? 0 : last) };
      seek.addEventListener('input', () => { held = true; fill(seek); a.textContent = time(seek.value / 1000 * M.duration); });
      seek.addEventListener('change', () => { held = false; M.seek(seek.value / 1000 * M.duration); });
      vol.addEventListener('input', () => volume(vol.value / 100));
      file.addEventListener('change', () => { if (file.files.length) add(file.files); file.value = ''; });
      ['dragover', 'dragleave', 'drop'].forEach(n => ag.addEventListener(n, e => { if (![...e.dataTransfer.types].includes('Files')) return; e.preventDefault(); ag.classList.toggle('over', n === 'dragover'); if (n === 'drop') add(e.dataTransfer.files); }));
      w._add = () => file.click(); w._mini = () => { on = true; emit(); JOS.isPhone() ? wm.back() : wm.minimize(w); };
      b.addEventListener('click', e => { const t = e.target.closest('button'); if (!t) return; const d = t.dataset; if (d.m) M[d.m](); else if (d.k) flip[d.k](); else if (d.t) T[d.t] === cur ? M.toggle() : M.pick(+d.t); else if (d.rm) drop(+d.rm); else if ('mini' in d) w._mini(); });
      w.addEventListener('keydown', e => {
        if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('.tb')) return; const k = e.key.toLowerCase(), range = e.target.type === 'range';
        const f = { ' ': () => M.toggle(), k: () => M.toggle(), n: M.next, p: M.prev, m: flip.mute, s: flip.shuffle, r: flip.repeat, arrowleft: () => M.seek(au.currentTime - 5), arrowright: () => M.seek(au.currentTime + 5), arrowup: () => volume(au.volume + .05), arrowdown: () => volume(au.volume - .05) }[k];
        if (!f || range && e.target === vol && /^arrow/.test(k) || k === ' ' && e.target.closest('button,label')) return; e.preventDefault(); f();
      });
      const EV = ['timeupdate', 'loadedmetadata', 'emptied', 'seeked']; EV.forEach(x => au.addEventListener(x, tick)); JOS.on('music', paint); JOS.on('music', tick);
      // closing the window while music plays keeps it going; the desktop shows the small player with a stop button
      w._close = () => { if (!M.playing) M.stop(); EV.forEach(x => au.removeEventListener(x, tick)); JOS.off('music', paint); JOS.off('music', tick); };
      loud(); paint(); tick();
    },
    show(w, o) { if (o.track != null && !on && T[o.track]) M.pick(+o.track, false); }
  };
  // JOS.on arrives with the shell, which loads after this file
  addEventListener('DOMContentLoaded', () => JOS.media && JOS.on('music', JOS.media));
})();
