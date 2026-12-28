// The Afterglow window: the full music app inside Joelito OS. It plays through JOS.music.
(() => {
  const { $, $$, esc, apps, wm, I } = JOS, M = JOS.music, wave = M.wave, time = M.clock;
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
})();
