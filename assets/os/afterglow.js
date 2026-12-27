// Afterglow, the small version of my music player. Five original instrumental demos, plus any files the visitor picks.
// Nothing loads or plays until someone presses play. Imported files stay in memory and never leave the device.
(() => {
  const { $, $$, esc, apps, wm, I, pref } = JOS;
  const T = [['Midnight Drive', 'Sora Lane'], ['Solar Flare', 'Elio West'], ['Blue Hour', 'Nami'], ['Last Exit', 'Nico Vale'], ['Soft Static', 'June Park']]
    .map(([title, artist], i) => ({ title, artist, src: `assets/os/music/${i}.mp3`, art: `assets/os/music/${i}.webp` }));
  const au = new Audio(); au.preload = 'none'; au.volume = Math.min(1, Math.max(0, +pref.get('osVolume', '.7') || 0));
  let i = 0, on = false; // `on` = a track has been started, so the desktop shows the small player
  const M = JOS.music = {
    get on() { return on; }, get playing() { return !au.paused; }, get track() { return T[i]; },
    pick(n, start = true) { i = (n + T.length) % T.length; au.src = T[i].src; if (start) M.play(); emit(); },
    play() { on = true; if (!au.src) au.src = T[i].src; au.play().catch(() => JOS.toast('That track would not play', 'The file may be in a format this browser cannot read.')); },
    toggle() { au.paused ? M.play() : au.pause(); }, next() { M.pick(i + 1); }, prev() { au.currentTime > 4 ? au.currentTime = 0 : M.pick(i - 1); },
    stop() { au.pause(); on = false; if (au.src) au.currentTime = 0; emit(); }
  };
  const emit = () => JOS.emit('music');
  ['play', 'pause'].forEach(e => au.addEventListener(e, emit)); au.addEventListener('ended', () => M.next());
  // one thing plays at a time: a film pauses the music, and music pauses the film
  au.addEventListener('play', () => window.Cinema && window.Cinema.hushOthers(au, 'music'));
  addEventListener('joelito:pause-media', e => { if (e.detail.source !== 'music') au.pause(); });
  const time = s => isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00';

  apps.afterglow = {
    name: 'Afterglow', w: 860, h: 540,
    init(b, w) {
      b.innerHTML = `<div class="ag"><div class="cov"><img alt=""></div><div class="agr"><div class="now"><h3></h3><p></p></div>
        <div class="seek"><input type="range" min="0" max="1000" value="0" aria-label="Position"><div><span>0:00</span><span>0:00</span></div></div>
        <div class="ctrl"><button data-m="prev" aria-label="Previous track">${I.ui.prev}</button><button class="pp" data-m="toggle" aria-label="Play">${I.ui.play}</button><button data-m="next" aria-label="Next track">${I.ui.skip}</button><label class="vol">${I.ui.vol}<input type="range" min="0" max="100" aria-label="Volume"></label></div>
        <ol class="tr"></ol><div class="agf"><label class="btn">Add your own audio<input type="file" accept="audio/*" multiple class="sr"></label><button class="btn" data-mini>Mini player</button></div></div></div>`;
      const seek = $('.seek input', b), [a, z] = $$('.seek span', b), vol = $('.vol input', b), list = $('.tr', b); let held = false;
      vol.value = au.volume * 100; const fill = r => r.style.setProperty('--v', (r.value - r.min) / (r.max - r.min) * 100 + '%'); fill(vol);
      const paint = () => {
        const t = M.track, f = document.activeElement, fi = list.contains(f) && f.dataset.t; $('.now h3', b).textContent = t.title; $('.now p', b).textContent = t.artist;
        const im = $('.cov img', b); if (im.getAttribute('src') !== (t.art || '')) { t.art ? im.src = t.art : im.removeAttribute('src'); im.hidden = !t.art; }
        const p = $('.pp', b); p.innerHTML = M.playing ? I.ui.pause : I.ui.play; p.setAttribute('aria-label', M.playing ? 'Pause' : 'Play');
        list.innerHTML = T.map((x, n) => `<li><button data-t="${n}" ${n === i ? 'aria-current="true"' : ''}><b>${esc(x.title)}</b><span>${esc(x.artist)}</span></button></li>`).join('');
        if (fi) $(`[data-t="${fi}"]`, list).focus();
      };
      const tick = () => { if (!held) seek.value = au.duration ? au.currentTime / au.duration * 1000 : 0; a.textContent = time(au.currentTime); z.textContent = time(au.duration); seek.setAttribute('aria-valuetext', `${a.textContent} of ${z.textContent}`); fill(seek); };
      seek.addEventListener('input', () => { held = true; fill(seek); if (au.duration) a.textContent = time(seek.value / 1000 * au.duration); });
      seek.addEventListener('change', () => { held = false; if (au.duration) au.currentTime = seek.value / 1000 * au.duration; });
      vol.addEventListener('input', () => { au.volume = vol.value / 100; pref.set('osVolume', au.volume); fill(vol); });
      $('[type=file]', b).addEventListener('change', e => { const n = T.length; for (const f of e.target.files) T.push({ title: f.name.replace(/\.[^.]+$/, ''), artist: 'From your device', src: URL.createObjectURL(f) }); e.target.value = ''; if (T.length > n) M.pick(n); });
      b.addEventListener('click', e => { const t = e.target.closest('[data-m],[data-t],[data-mini]'); if (!t) return; if (t.dataset.m) M[t.dataset.m](); else if (t.dataset.t) M.pick(+t.dataset.t); else { on = true; emit(); JOS.isPhone() ? wm.back() : wm.minimize(w); } });
      ['timeupdate', 'loadedmetadata', 'emptied'].forEach(x => au.addEventListener(x, tick)); JOS.on('music', paint);
      // closing the window while music plays keeps it going; the desktop shows the small player with a stop button
      w._close = () => { if (!M.playing) M.stop(); ['timeupdate', 'loadedmetadata', 'emptied'].forEach(x => au.removeEventListener(x, tick)); JOS.off('music', paint); };
      paint(); tick();
    }
  };
})();
