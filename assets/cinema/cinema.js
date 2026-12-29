/* Theater, video player and case studies. Shared by site.html and Joelito OS (index.html).
   Needs data/films.js first. Everything hangs off window.Cinema. */
(() => {
  const F = window.JoelitoFilms;
  if (!F) return;
  const mq = matchMedia('(prefers-reduced-motion: reduce)'), calm = () => mq.matches || document.documentElement.classList.contains('calm');
  const saveData = !!(navigator.connection && navigator.connection.saveData);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const clock = s => { s = Math.max(0, Math.floor(s || 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const frames = (s, fps) => { const n = Math.round(s * fps); return `${clock(n / fps)}:${String(n % fps).padStart(2, '0')}`; };
  const spoken = s => { const m = Math.floor(s / 60), r = Math.floor(s % 60); return (m ? `${m} minute${m > 1 ? 's' : ''} ` : '') + `${r} second${r === 1 ? '' : 's'}`; };
  const svg = (d, fill) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="${fill ? 'currentColor' : 'none'}" stroke="${fill ? 'none' : 'currentColor'}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const I = {
    play: svg('<path d="M7 4.5v15l12.5-7.5z"/>', 1), pause: svg('<path d="M7 5h3.4v14H7zM13.6 5H17v14h-3.4z"/>', 1),
    replay: svg('<path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5M4.5 4.5v4h4"/>'),
    vol: svg('<path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>'),
    mute: svg('<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>'),
    cc: svg('<rect x="3" y="5.500" width="18" height="13" rx="2"/><path d="M10.500 10.600a2 2 0 1 0 0 2.800M17 10.600a2 2 0 1 0 0 2.800"/>'),
    pip: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12.500 12h5.500v4h-5.500z" fill="currentColor"/>'),
    full: svg('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>'), exit: svg('<path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/>'),
    x: svg('<path d="M5.500 5.500l13 13M18.500 5.500l-13 13"/>'), back: svg('<path d="M14.500 5l-7 7 7 7"/>'),
    heart: svg('<path d="M12 19.500S4.500 15 4.500 9.700A4 4 0 0 1 12 7.800a4 4 0 0 1 7.500 1.900c0 5.300-7.500 9.800-7.500 9.800z"/>'),
    info: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 7.800v.1"/>'),
    next: svg('<path d="M6 5.500v13l9.500-6.500zM17 5.500h1.800v13H17z"/>', 1),
    b10: svg('<path d="M4.500 12a7.500 7.500 0 1 0 2.400-5.500M4.500 4.500v4h4"/><text x="12.300" y="14.900" font-size="7.500" font-weight="700" text-anchor="middle" fill="currentColor" stroke="none">10</text>'),
    f10: svg('<path d="M19.500 12a7.500 7.500 0 1 1-2.400-5.500M19.500 4.500v4h-4"/><text x="11.800" y="14.900" font-size="7.500" font-weight="700" text-anchor="middle" fill="currentColor" stroke="none">10</text>'),
    lights: svg('<path d="M4 7.500c2.600-1.300 5.200-2 8-2s5.400.7 8 2v9c-2.600-1.300-5.200-2-8-2s-5.400.7-8 2z"/><path d="M8 19.500h8"/>'),
    search: svg('<circle cx="11" cy="11" r="6"/><path d="M15.500 15.500L20 20"/>')
  };

  // ---------- what the visitor has watched and saved (this browser only) ----------
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem('cinema.' + k)) ?? d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem('cinema.' + k, JSON.stringify(v)); } catch (e) {} };
  const changed = () => window.dispatchEvent(new CustomEvent('cinema:change'));
  const store = {
    progress: id => read('progress', {})[id] || null,
    setProgress(id, t, d) {
      const p = read('progress', {});
      if (t < 3 || t > d - 3) delete p[id]; else p[id] = { t: Math.round(t * 10) / 10, d, at: Date.now() };
      write('progress', p);
    },
    watching: () => { const p = read('progress', {}); return F.published.filter(f => p[f.id]).sort((a, b) => p[b.id].at - p[a.id].at); },
    isFav: id => read('favs', []).includes(id),
    toggleFav(id) { const s = read('favs', []); write('favs', s.includes(id) ? s.filter(x => x !== id) : [...s, id]); changed(); },
    favs: () => { const s = read('favs', []); return F.published.filter(f => s.includes(f.id)); }
  };

  // ---------- only one thing makes sound at a time ----------
  // Pauses other players on the page, tells embedded pages (such as Afterglow) and other tabs to pause too.
  const bus = 'BroadcastChannel' in window ? new BroadcastChannel('joelito-media') : null;
  const tabId = Math.random().toString(36).slice(2);
  function hushOthers(v, source = 'cinema') {
    document.querySelectorAll('video,audio').forEach(m => { if (m !== v && !m.muted && !m.paused) m.pause(); });
    document.querySelectorAll('iframe').forEach(f => {
      try { f.contentDocument.querySelectorAll('video,audio').forEach(m => m.pause()); }
      catch (e) { f.contentWindow && f.contentWindow.postMessage({ type: 'joelito:pause-media' }, '*'); }
    });
    window.dispatchEvent(new CustomEvent('joelito:pause-media', { detail: { source } }));
    bus && bus.postMessage({ type: 'pause', from: tabId });
  }
  if (bus) bus.onmessage = e => {
    if (!e.data || e.data.type !== 'pause' || e.data.from === tabId) return;
    document.querySelectorAll('video,audio').forEach(m => { if (!m.muted && !m.paused) m.pause(); });
    window.dispatchEvent(new CustomEvent('joelito:pause-media', { detail: { source: 'tab' } }));
  };
  document.addEventListener('play', e => { if (!e.target.muted && e.target.dataset.cx !== 'player') document.querySelectorAll('video[data-cx=player]').forEach(v => v !== e.target && v.pause()); }, true);

  // music (or anything else) that starts pauses the film
  addEventListener('joelito:pause-media', e => { if (!e.detail || e.detail.source !== 'cinema') document.querySelectorAll('video[data-cx=player]').forEach(v => v.pause()); });

  // ---------- quiet looping preview while the mouse or keyboard focus rests on a poster ----------
  function preview(el, film, host = el) {
    if (saveData || !matchMedia('(hover: hover)').matches) return;
    let v, timer;
    const stop = () => { clearTimeout(timer); if (v) { v.pause(); v.classList.remove('on'); } };
    const start = () => {
      clearTimeout(timer); if (calm()) return;
      timer = setTimeout(() => {
        if (!v) {
          v = document.createElement('video');
          Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'none', src: film.preview, className: 'cx-prev', tabIndex: -1 });
          v.setAttribute('aria-hidden', 'true');
          v.addEventListener('playing', () => v.classList.add('on'));
          host.appendChild(v);
          new IntersectionObserver(es => { if (!es[0].isIntersecting) stop(); }).observe(v);
        }
        v.play().catch(() => {});
      }, 220);
    };
    el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') start(); });
    el.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) start(); });
    el.addEventListener('pointerleave', stop); el.addEventListener('focusout', stop);
    return stop;
  }

  // ---------- overlays: theater and case study ----------
  // root = document.body on the site, or a window's body inside Joelito OS.
  const stacks = new Map();
  const stackOf = root => { if (!stacks.has(root)) stacks.set(root, []); return stacks.get(root); };
  let pushed = false, ignorePop = false, handover = false; // handover: one film replaces another, so keep the history entry

  function overlay(cls, label, { root = document.body, opener = document.activeElement, active = () => true, nav } = {}) {
    const el = document.createElement('div'), stack = stackOf(root), page = root === document.body;
    el.className = `cx ${cls}${page ? ' cx-page' : ''}`; el.tabIndex = -1;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', label); if (page) el.setAttribute('aria-modal', 'true');
    const hidden = [...root.children].filter(c => !c.inert && !/^(SCRIPT|STYLE|TEMPLATE)$/.test(c.tagName));
    hidden.forEach(c => { c.inert = true; });
    root.appendChild(el);
    const o = { el, root, active, onKey: null, onClose: null, closed: false };
    // nav: Joelito OS keeps its own Back history on phones, so leaving goes through it
    o.leave = () => nav ? nav.back() : o.close();
    if (nav && !handover) nav.step();
    stack.push(o);
    if (page) {
      document.documentElement.classList.add('cx-lock');
      if (!pushed) { pushed = true; history.pushState({ cinema: 1 }, ''); } // the phone's Back button leaves the cinema, not the site
    }
    el.focus({ preventScroll: true });
    o.close = async (fast) => {
      if (o.closed) return; o.closed = true;
      const i = stack.indexOf(o); stack.splice(i, 1);
      if (o.onClose) await o.onClose(fast || calm());
      el.remove(); hidden.forEach(c => { c.inert = false; });
      if (page && !stack.length) {
        document.documentElement.classList.remove('cx-lock');
        if (pushed && !handover) { pushed = false; ignorePop = true; history.back(); setTimeout(() => { ignorePop = false; }, 300); }
      }
      if (opener && opener.isConnected) opener.focus({ preventScroll: true });
      changed();
    };
    return o;
  }
  addEventListener('popstate', () => {
    if (ignorePop) { ignorePop = false; return; }
    if (!pushed) return;
    pushed = false; [...stackOf(document.body)].reverse().forEach(o => o.close(true));
  });
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
    for (const stack of stacks.values()) {
      const o = stack[stack.length - 1];
      if (!o || !o.active()) continue;
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && !o.el.contains(e.target);
      if (typing) continue;
      if (e.key === 'Escape' && o.escape && o.escape()) { e.preventDefault(); e.stopPropagation(); return; }
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (!document.fullscreenElement) o.leave(); return; }
      if (o.onKey && o.onKey(e)) { e.preventDefault(); e.stopPropagation(); return; }
    }
  }, true);

  // ---------- a poster with its title, used by the site, the app and the film pages ----------
  const label = f => f.productionProcess.idea ? 'Behind the scenes' : 'Details';
  function card(f, { fav, link, info } = {}) {
    const p = store.progress(f.id), on = store.isFav(f.id), t = esc(f.title);
    return `<article class="cx-c${f.w > f.h ? ' w' : ''}" data-id="${f.id}" style="--r:${(f.w / f.h).toFixed(4)}">
      <button class="cx-p" data-do="watch" aria-label="${p ? 'Resume' : 'Watch'} ${t}, ${spoken(f.duration)}"><img src="${esc(f.thumb)}" alt="" width="${f.w}" height="${f.h}" loading="lazy" decoding="async"><i class="cx-go">${I.play}</i><span class="cx-len">${p ? clock(p.d - p.t) + ' left' : clock(f.duration)}</span>${p ? `<span class="cx-done"><i style="width:${p.t / p.d * 100}%"></i></span>` : ''}</button>
      <div class="cx-cc"><div><button class="cx-t" data-do="study" aria-label="${label(f)}: ${t}">${t}</button><span>${esc(f.genre)}</span></div>
      ${fav ? `<button class="cx-i cx-fav" data-do="fav" aria-pressed="${on}" aria-label="Keep ${t} in favorites">${I.heart}</button>` : ''}</div>
      ${info ? `<button class="cx-i cx-inf" data-do="study" tabindex="-1" aria-hidden="true" title="${label(f)}">${I.info}</button>` : ''}${link ? `<button class="cx-more" data-do="study" tabindex="-1" aria-hidden="true">${label(f)}</button>` : ''}</article>`;
  }
  // previews start on hover or keyboard focus
  const wireCards = host => host.querySelectorAll('.cx-c').forEach(c => preview(c.querySelector('.cx-p'), F.get(c.dataset.id)));
  function onCard(host, opts = () => ({})) {
    host.addEventListener('click', e => {
      const b = e.target.closest('[data-do]'), box = b && b.closest('[data-id]'); if (!box || !host.contains(box)) return;
      const id = box.dataset.id, o = { ...opts(), opener: b };
      if (b.dataset.do === 'fav') store.toggleFav(id);
      if (b.dataset.do === 'watch') theater(id, { ...o, from: box.querySelector('img') });
      if (b.dataset.do === 'study') study(id, o);
    });
  }

  // ---------- the player ----------
  const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
  // opts: root, opener, active, nav (see overlay), from (the picture it grows out of), at (start second), lights(on) for cinema mode in a window
  function theater(film, opts = {}) {
    if (typeof film === 'string') film = F.get(film);
    if (!film) return;
    // some films have a second cut for upright screens
    const room = opts.root && opts.root !== document.body ? opts.root.getBoundingClientRect() : { width: innerWidth, height: innerHeight };
    if (film.tall && room.height > room.width) film = { ...film, ...film.tall };
    const from = opts.from && opts.from.getBoundingClientRect(), inApp = !!opts.lights;
    const o = overlay('cx-th', `Now playing: ${film.title}`, opts), el = o.el, iOSFull = 'webkitEnterFullscreen' in HTMLVideoElement.prototype && !el.requestFullscreen;
    o.film = film; el.style.setProperty('--r', film.w / film.h);
    const wide = film.w > film.h, sw = wide ? 160 : 90, sh = Math.round(sw * film.h / film.w), more = F.next(film).id !== film.id;
    el.classList.toggle('cx-tall', !wide);
    const ib = (k, icon, name, tip = name, more = '') => `<button class="cx-ib" data-k="${k}" aria-label="${name}" data-tip="${tip}" ${more}>${icon}</button>`;
    el.innerHTML = `
      <div class="cx-dark"><img src="${esc(film.thumb)}" alt=""></div>
      <header class="cx-head">${ib('close', I.x, 'Leave the cinema', 'Close (Esc)')}
        <div><b>${esc(film.title)}</b><span>${esc(film.genre)}, ${film.year}</span></div><span class="cx-sp"></span>
        ${ib('fav', I.heart, 'Keep in favorites', 'Favorite', `aria-pressed="${store.isFav(film.id)}"`)}${ib('info', I.info, label(film), label(film))}</header>
      <div class="cx-stage">
        <video data-cx="player" playsinline preload="metadata" poster="${esc(film.poster)}" src="${esc(film.videoUrl)}" aria-label="${esc(film.title)}">
          ${film.captions ? `<track kind="captions" srclang="en" label="English" src="${esc(film.captions)}">` : ''}
        </video>
        <div class="cx-cap" hidden></div>
        <div class="cx-load" role="status" aria-label="Loading"></div>
        <button class="cx-big" aria-label="Play">${I.play}</button>
        <div class="cx-skip l" aria-hidden="true"></div><div class="cx-skip r" aria-hidden="true"></div>
        <div class="cx-err" hidden role="alert"></div>
      </div>
      <div class="cx-end" hidden></div>
      <div class="cx-note" role="status"></div>
      <div class="cx-ctl" role="group" aria-label="Player controls">
        <div class="cx-tl"><div class="cx-tip" aria-hidden="true"><i></i><span></span></div>
          <input type="range" class="cx-seek" min="0" max="${film.duration}" step="0.05" value="0" aria-label="Seek"></div>
        <div class="cx-row">
          ${ib('play', I.play, 'Play', 'Play (Space)')}
          ${ib('b10', I.b10, 'Back 10 seconds', 'Back 10 s (J)')}${ib('f10', I.f10, 'Forward 10 seconds', 'Forward 10 s (L)')}
          ${more ? ib('next', I.next, 'Next film', 'Next film (N)') : ''}
          ${film.audio ? ib('mute', I.vol, 'Mute', 'Mute (M)') + '<input type="range" class="cx-vol" min="0" max="1" step="0.05" aria-label="Volume">' : ''}
          <span class="cx-time"><b>0:00</b> / ${clock(film.duration)}</span>
          ${film.audio ? '' : '<span class="cx-silent">Silent film</span>'}
          <span class="cx-sp"></span>
          <span class="cx-spd"><button class="cx-ib tx" data-k="speed" aria-haspopup="menu" aria-expanded="false" aria-label="Playback speed 1×" data-tip="Speed">1×</button>
            <span class="cx-menu" role="menu" aria-label="Playback speed" hidden>${SPEEDS.map(s => `<button role="menuitemradio" aria-checked="${s === 1}" data-s="${s}">${s === 1 ? 'Normal' : s + '×'}</button>`).join('')}</span></span>
          ${film.captions ? ib('cc', I.cc, 'Captions', 'Captions (C)', 'aria-pressed="false"') : ''}
          ${document.pictureInPictureEnabled ? ib('pip', I.pip, 'Picture in picture', 'Picture in picture (P)', 'aria-pressed="false"') : ''}
          ${inApp ? ib('lights', I.lights, 'Cinema mode', 'Cinema mode (T)', 'aria-pressed="false"') : ''}
          ${el.requestFullscreen || iOSFull ? ib('full', I.full, 'Fullscreen', 'Fullscreen (F)') : ''}
        </div>
      </div>`;
    const $ = s => el.querySelector(s), v = $('video'), stage = $('.cx-stage'), seek = $('.cx-seek'), vol = $('.cx-vol'), tip = $('.cx-tip'), end = $('.cx-end'), menu = $('.cx-menu');
    const btn = k => $(`[data-k=${k}]`), set = (k, icon, name) => { const b = btn(k); if (b) { b.innerHTML = icon; b.setAttribute('aria-label', name); } };
    let D = film.duration, idle, saved = 0, dragging = false, resumeOnRelease = false, resumeAt = 0;
    v.volume = clamp(+read('vol', 1) || 0, 0, 1) || 1;

    const note = html => { const n = $('.cx-note'); n.innerHTML = html; n.classList.add('on'); clearTimeout(n._t); n._t = setTimeout(() => n.classList.remove('on'), 5000); };
    const wake = () => { el.classList.remove('idle'); clearTimeout(idle); if (!v.paused) idle = setTimeout(() => { if (!v.paused && !dragging && menu.hidden && !el.querySelector('.cx-ctl :focus-visible')) el.classList.add('idle'); }, 2600); };
    const paintTime = () => {
      const t = dragging ? +seek.value : v.currentTime;
      if (!dragging) seek.value = t;
      seek.style.setProperty('--p', (t / D * 100) + '%');
      seek.setAttribute('aria-valuetext', `${spoken(t)} of ${spoken(D)}`);
      $('.cx-time b').textContent = clock(t);
    };
    const paintVol = () => {
      if (!vol) return;
      const off = v.muted || v.volume === 0; set('mute', off ? I.mute : I.vol, off ? 'Unmute' : 'Mute');
      vol.value = off ? 0 : v.volume; vol.style.setProperty('--p', vol.value * 100 + '%');
    };
    const play = () => { if (v.ended) v.currentTime = 0; return v.play().catch(() => {}); };
    const toggle = () => { v.paused ? play() : v.pause(); wake(); };
    const seekTo = t => { v.currentTime = clamp(t, 0, D - .05); end.hidden = true; paintTime(); wake(); };
    const jump = d => {
      seekTo(v.currentTime + d);
      const s = $(d < 0 ? '.cx-skip.l' : '.cx-skip.r'); s.textContent = (d < 0 ? '− ' : '+ ') + Math.abs(d) + ' s'; s.classList.remove('on'); void s.offsetWidth; s.classList.add('on');
    };
    const mute = () => { if (!vol) return; if (v.volume === 0) { v.volume = .6; v.muted = false; } else v.muted = !v.muted; wake(); };
    const louder = d => { if (!vol) return; v.muted = false; v.volume = clamp(Math.round((v.volume + d) * 20) / 20, 0, 1); note(`Volume ${Math.round(v.volume * 100)}%`); wake(); };
    const full = () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (el.requestFullscreen) el.requestFullscreen().then(() => { if (wide && matchMedia('(pointer: coarse)').matches && screen.orientation && screen.orientation.lock) return screen.orientation.lock('landscape'); }).catch(() => {});
      else if (iOSFull) v.webkitEnterFullscreen();
    };
    const pip = () => document.pictureInPictureElement ? document.exitPictureInPicture() : v.requestPictureInPicture && v.requestPictureInPicture().catch(() => note('Picture in picture is not available here.'));
    const lights = on => { if (!inApp) return; el.classList.toggle('house', on); opts.lights(on); btn('lights').setAttribute('aria-pressed', on); set('lights', I.lights, on ? 'Leave cinema mode' : 'Cinema mode'); wake(); };
    const openMenu = on => { menu.hidden = !on; btn('speed').setAttribute('aria-expanded', on); if (on) menu.querySelector('[aria-checked=true]').focus(); wake(); };
    const speed = r => {
      v.playbackRate = r; btn('speed').textContent = r + '×'; btn('speed').setAttribute('aria-label', `Playback speed ${r}×`);
      menu.querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', +b.dataset.s === r));
    };
    // swap to another film, keeping the room as it is
    const goTo = async f => { const lit = el.classList.contains('house'), big = document.fullscreenElement === el; handover = true; await o.close(true); const n = theater(f, { ...opts, from: null, at: null }); handover = false; if (lit) n.lights(true); if (big) n.el.requestFullscreen().catch(() => {}); };
    let done = false; // once closing starts the video resets to 0, which must not wipe the saved place
    const save = () => { if (!done && v.readyState) store.setProgress(film.id, v.currentTime, D); };

    v.addEventListener('loadedmetadata', () => { if (isFinite(v.duration)) { D = v.duration; seek.max = D; } if (resumeAt) { v.currentTime = Math.min(resumeAt, D - .05); resumeAt = 0; } });
    v.addEventListener('play', () => { hushOthers(v); end.hidden = true; });
    ['play', 'pause', 'ended'].forEach(n => v.addEventListener(n, () => {
      const k = v.ended ? 'replay' : v.paused ? 'play' : 'pause';
      set('play', I[k], { replay: 'Replay', play: 'Play', pause: 'Pause' }[k]); btn('play').dataset.tip = { replay: 'Replay', play: 'Play (Space)', pause: 'Pause (Space)' }[k];
      el.classList.toggle('paused', v.paused && !v.ended); wake();
    }));
    v.addEventListener('pause', save);
    v.addEventListener('timeupdate', () => { paintTime(); if (Math.abs(v.currentTime - saved) > 4) { saved = v.currentTime; save(); } });
    v.addEventListener('volumechange', () => { paintVol(); if (!v.muted) write('vol', v.volume); });
    let slow, slower;
    const loading = on => {
      clearTimeout(slow); clearTimeout(slower);
      if (on) { slow = setTimeout(() => el.classList.add('loading'), 250); slower = setTimeout(() => { if (!o.closed) note('Still loading. The connection may be slow.'); }, 9000); } else el.classList.remove('loading');
    };
    v.addEventListener('waiting', () => loading(true)); ['playing', 'canplay', 'seeked', 'error', 'emptied'].forEach(n => v.addEventListener(n, () => loading(false)));
    v.addEventListener('progress', () => { // the stretch that is loaded around the playhead
      const b = v.buffered; let e = 0; for (let i = 0; i < b.length; i++) if (b.start(i) <= v.currentTime + .5) e = b.end(i);
      seek.style.setProperty('--b', e / D * 100 + '%');
    });
    v.addEventListener('error', () => {
      if (o.closed) return;
      const x = $('.cx-err'), at = v.currentTime || saved; x.hidden = false; el.classList.add('failed');
      x.innerHTML = '<b>This film could not load.</b><span>Check your connection and try again.</span><button class="cx-btn" data-retry>Try again</button>';
      x.querySelector('[data-retry]').onclick = () => { x.hidden = true; el.classList.remove('failed'); resumeAt = at; v.load(); play(); };
    });
    v.addEventListener('ended', () => {
      store.setProgress(film.id, D, D); el.classList.remove('idle');
      if (!more) return;
      const nx = F.next(film);
      end.innerHTML = `<button class="cx-next" style="--r:${nx.w / nx.h}"><img src="${esc(nx.thumb)}" alt=""><span><small>Next film</small><b>${esc(nx.title)}</b><i>${esc(nx.genre)}, ${clock(nx.duration)}</i></span></button>
        <div><button class="cx-btn line" data-again>${I.replay} Watch again</button><button class="cx-btn line" data-info>${label(film)}</button></div>`;
      end.hidden = false;
      end.querySelector('[data-again]').onclick = play; end.querySelector('[data-info]').onclick = info;
      end.querySelector('.cx-next').onclick = () => goTo(nx);
    });
    const info = async () => {
      if (opts.study) return o.leave(); // the film page is already open underneath
      handover = true; await o.close(true); study(film, { root: opts.root, active: opts.active, nav: opts.nav, lights: opts.lights, opener: opts.opener }); handover = false;
    };

    // timeline: dragging, plus a small frame above it
    seek.addEventListener('pointerdown', () => { dragging = true; resumeOnRelease = !v.paused; v.pause(); });
    seek.addEventListener('input', () => { v.currentTime = +seek.value; end.hidden = true; paintTime(); });
    const drop = () => { if (!dragging) return; dragging = false; if (resumeOnRelease) play(); };
    ['pointerup', 'pointercancel', 'change'].forEach(n => seek.addEventListener(n, drop));
    tip.style.setProperty('--sw', sw + 'px'); tip.style.setProperty('--sh', sh + 'px'); if (!film.sprite) tip.firstElementChild.hidden = true;
    const showTip = e => {
      const r = seek.getBoundingClientRect(), p = clamp((e.clientX - r.left) / r.width, 0, 1), n = Math.min(24, Math.floor(p * 25));
      if (film.sprite && !tip._img) { tip._img = 1; tip.firstElementChild.style.backgroundImage = `url("${film.sprite}")`; }
      tip.firstElementChild.style.backgroundPosition = `${-(n % 5) * sw}px ${-Math.floor(n / 5) * sh}px`;
      tip.lastElementChild.textContent = clock(p * D);
      tip.style.left = clamp(p * r.width, sw / 2, r.width - sw / 2) + 'px'; tip.classList.add('on');
    };
    ['pointermove', 'pointerdown'].forEach(n => seek.addEventListener(n, showTip));
    ['pointerleave', 'pointercancel'].forEach(n => seek.addEventListener(n, () => tip.classList.remove('on')));
    seek.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') tip.classList.remove('on'); });
    if (vol) vol.addEventListener('input', () => { v.muted = false; v.volume = +vol.value; wake(); });

    // captions: drawn by us so they never sit under the controls; the native track is the fallback in iPhone fullscreen
    const cap = $('.cx-cap'), track = film.captions && v.textTracks[0];
    let ccOn = read('cc', false);
    const paintCC = () => {
      if (!track) return;
      track.mode = ccOn ? 'hidden' : 'disabled'; btn('cc').setAttribute('aria-pressed', ccOn);
      const c = ccOn && track.activeCues && track.activeCues[0]; cap.hidden = !c; cap.textContent = c ? c.text : '';
    };
    const captions = () => { if (!track) return; ccOn = !ccOn; write('cc', ccOn); paintCC(); note(ccOn ? 'Captions on' : 'Captions off'); };
    if (track) { track.addEventListener('cuechange', paintCC); paintCC(); }
    if (track && iOSFull) { v.addEventListener('webkitbeginfullscreen', () => { if (ccOn) track.mode = 'showing'; }); v.addEventListener('webkitendfullscreen', paintCC); }

    const DO = {
      close: () => o.leave(), play: toggle, mute, full, pip, info, cc: captions, b10: () => jump(-10), f10: () => jump(10), next: () => goTo(F.next(film)),
      lights: () => lights(!el.classList.contains('house')), speed: () => openMenu(menu.hidden),
      fav: () => { store.toggleFav(film.id); btn('fav').setAttribute('aria-pressed', store.isFav(film.id)); }
    };
    el.addEventListener('click', e => {
      const s = e.target.closest('[data-s]'), b = e.target.closest('[data-k]');
      if (s) { speed(+s.dataset.s); openMenu(false); btn('speed').focus({ preventScroll: true }); } else if (b) DO[b.dataset.k]();
      if (!menu.hidden && !(b && b.dataset.k === 'speed')) openMenu(false);
      if (!o.closed) wake();
    });
    $('.cx-big').onclick = e => { e.stopPropagation(); play(); };
    // mouse: click plays or pauses, double click is fullscreen. touch: tap shows controls, double tap skips 10 s
    let lastTap = 0, tapT;
    stage.addEventListener('pointerup', e => {
      if (e.target !== v && e.target !== cap) return;
      if (e.pointerType === 'mouse') { if (e.button === 0 && menu.hidden) toggle(); return; }
      const now = performance.now(), r = v.getBoundingClientRect();
      if (now - lastTap < 300) { clearTimeout(tapT); lastTap = 0; jump(e.clientX < r.left + r.width / 2 ? -10 : 10); return; }
      lastTap = now; tapT = setTimeout(() => { if (v.paused) play(); else if (el.classList.contains('idle')) wake(); else el.classList.add('idle'); }, 300);
    });
    v.addEventListener('dblclick', e => { if (matchMedia('(hover: hover)').matches) { e.preventDefault(); full(); } });
    el.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') wake(); });
    el.addEventListener('focusin', wake);
    const onFull = () => { const on = document.fullscreenElement === el; el.classList.toggle('full', on); set('full', on ? I.exit : I.full, on ? 'Leave fullscreen' : 'Fullscreen'); };
    document.addEventListener('fullscreenchange', onFull);
    ['enterpictureinpicture', 'leavepictureinpicture'].forEach((n, i) => v.addEventListener(n, () => btn('pip') && btn('pip').setAttribute('aria-pressed', !i)));
    // hiding the tab keeps sound going only if the visitor asked for picture in picture
    const onHide = () => { save(); if (document.hidden && !document.pictureInPictureElement) v.pause(); };
    document.addEventListener('visibilitychange', onHide); addEventListener('pagehide', onHide);

    o.escape = () => { if (!menu.hidden) { openMenu(false); btn('speed').focus({ preventScroll: true }); return true; } if (!document.fullscreenElement && el.classList.contains('house')) { lights(false); return true; } return false; };
    o.onKey = e => {
      const onBtn = e.target.closest && e.target.closest('button,a'), k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (!menu.hidden) {
        const it = [...menu.children], d = { ArrowDown: 1, ArrowUp: -1 }[k]; if (!d) return false;
        it[(it.indexOf(document.activeElement) + d + it.length) % it.length].focus(); return true;
      }
      if (k === ' ' && onBtn && el.contains(onBtn)) return false;
      if (/^[0-9]$/.test(k)) { seekTo(D * k / 10); return true; }
      const a = { ' ': () => e.repeat || toggle(), k: () => e.repeat || toggle(), ArrowLeft: () => jump(-5), ArrowRight: () => jump(5), j: () => jump(-10), l: () => jump(10), ArrowUp: () => louder(.05), ArrowDown: () => louder(-.05), Home: () => seekTo(0), End: () => seekTo(D), m: mute, f: full, c: captions, p: pip, n: () => more && goTo(F.next(film)), t: () => lights(!el.classList.contains('house')) }[k];
      if (!a || (e.target === vol && /^Arrow(Left|Right)|Home|End$/.test(k))) return false;
      a(); return true;
    };
    o.pause = () => v.pause(); o.lights = lights;

    // fly between the poster that was clicked and the screen
    const fly = (rect, back) => {
      const r = stage.getBoundingClientRect(), s = rect.width / r.width;
      const crop = Math.max(0, (r.height * s - rect.height) / 2 / s);
      const a = { transform: `translate(${rect.left + rect.width / 2 - r.left - r.width / 2}px, ${rect.top + rect.height / 2 - r.top - r.height / 2}px) scale(${s})`, clipPath: `inset(${crop}px 0)` }, b = { transform: 'none', clipPath: 'inset(0px 0)' };
      return stage.animate(back ? [b, a] : [a, b], { duration: back ? 380 : 620, easing: 'cubic-bezier(.3,0,.1,1)', fill: 'both' });
    };
    o.onClose = async fast => {
      save(); done = true; v.pause(); if (inApp) opts.lights(false);
      document.removeEventListener('fullscreenchange', onFull); document.removeEventListener('visibilitychange', onHide); removeEventListener('pagehide', onHide);
      if (document.fullscreenElement === el && !handover) await document.exitFullscreen().catch(() => {});
      if (document.pictureInPictureElement === v) document.exitPictureInPicture().catch(() => {});
      if (!fast) {
        el.classList.remove('lit'); el.classList.add('leaving');
        const r = opts.from && opts.from.isConnected && opts.from.getBoundingClientRect();
        if (r && r.width && r.bottom > 0 && r.top < innerHeight) fly(r, true); else stage.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.97)' }], { duration: 300, fill: 'both' });
        await wait(390);
      }
      clearTimeout(idle); clearTimeout(slow); clearTimeout(slower); v.removeAttribute('src'); v.load(); // stop downloading
    };

    // lights down, poster grows into the screen, controls appear, film starts
    (async () => {
      const p = opts.at == null && store.progress(film.id), t = p ? p.t : opts.at || 0;
      if (t) { v.currentTime = t; saved = t; }
      paintVol(); paintTime(); el.classList.add('paused');
      requestAnimationFrame(() => el.classList.add('dim'));
      if (!calm()) { if (from && from.width) { const an = fly(from); await an.finished.catch(() => {}); an.cancel(); } else await wait(200); }
      if (o.closed) return;
      el.classList.add('lit'); await wait(calm() ? 0 : 160);
      if (o.closed) return;
      if (p) { note(`Resuming at ${clock(p.t)} <button data-start>Start over</button>`); $('[data-start]').onclick = () => { seekTo(0); play(); $('.cx-note').classList.remove('on'); }; }
      if (onScreen(el)) play();
    })();
    return o;
  }
  // a window that was minimised while the lights went down must not start playing
  const onScreen = el => !!el.offsetWidth && !el.closest('[inert]');

  // ---------- before / after: two synced videos under one divider ----------
  function compare(host, c) {
    host.innerHTML = `<div class="cx-cmp" style="--x:50%;aspect-ratio:${esc(c.aspect || '16/9')}"><video muted playsinline loop preload="metadata" src="${esc(c.after)}"></video><video class="b" muted playsinline loop preload="metadata" src="${esc(c.before)}"></video>
      <span class="l">${esc(c.beforeLabel || 'Original')}</span><span class="r">${esc(c.afterLabel || 'Edited')}</span><input type="range" min="0" max="100" value="50" aria-label="Move the divider between the original and the edit"></div>
      <button class="cx-btn line">Play both</button>`;
    const [a, b] = host.querySelectorAll('video'), box = host.firstElementChild, bt = host.querySelector('button');
    host.querySelector('input').oninput = e => box.style.setProperty('--x', e.target.value + '%');
    const sync = () => { if (Math.abs(a.currentTime - b.currentTime) > .06) b.currentTime = a.currentTime; };
    a.addEventListener('timeupdate', sync); a.addEventListener('seeked', sync);
    a.addEventListener('play', () => { b.play().catch(() => {}); bt.textContent = 'Pause both'; });
    a.addEventListener('pause', () => { b.pause(); sync(); bt.textContent = 'Play both'; });
    a.addEventListener('waiting', () => b.pause()); a.addEventListener('playing', () => b.play().catch(() => {}));
    bt.onclick = () => a.paused ? a.play() : a.pause();
    new IntersectionObserver(es => { if (!es[0].isIntersecting) a.pause(); }).observe(box);
  }

  // ---------- one film taken apart, step by step (films.js: breakdown) ----------
  let uid = 0;
  function breakdown(host, film) {
    const S = film.breakdown, id = 'cxb' + ++uid;
    host.innerHTML = `<div class="cx-steps" role="tablist" aria-label="Production steps">${S.map((s, i) => `<button role="tab" id="${id}-${i}" aria-controls="${id}" aria-selected="${!i}" tabindex="${i ? -1 : 0}">${esc(s.step)}</button>`).join('')}</div>
      <div class="cx-pane" id="${id}" role="tabpanel"></div>`;
    const pane = host.querySelector('.cx-pane'), tabs = [...host.querySelectorAll('[role=tab]')];
    const go = (i, anim) => {
      const s = S[i];
      tabs.forEach((b, n) => { b.setAttribute('aria-selected', n === i); b.tabIndex = n === i ? 0 : -1; });
      pane.setAttribute('aria-labelledby', `${id}-${i}`);
      pane.innerHTML = `<img src="${esc(s.still ? film.stills[s.still - 1] : film.thumb)}" alt="Frame from ${esc(film.title)}" loading="lazy" width="${film.w}" height="${film.h}"><div><h4>${esc(s.title)}</h4><p>${esc(s.text)}</p><p class="cx-tags">${s.tools.map(t => `<span>${esc(t)}</span>`).join('')}</p></div><dl>${s.data.map(([k, x]) => `<div><dt>${esc(k)}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl>`;
      if (anim && !calm()) { pane.classList.remove('sw'); void pane.offsetWidth; pane.classList.add('sw'); }
      if (anim) { const l = tabs[i].parentElement; l.scrollTo({ left: tabs[i].offsetLeft - (l.clientWidth - tabs[i].offsetWidth) / 2, behavior: calm() ? 'auto' : 'smooth' }); }
    };
    tabs.forEach((b, i) => {
      b.onclick = () => go(i, true);
      b.onkeydown = e => { const n = { ArrowRight: (i + 1) % S.length, ArrowLeft: (i - 1 + S.length) % S.length, Home: 0, End: S.length - 1 }[e.key]; if (n != null) { e.preventDefault(); e.stopPropagation(); go(n, true); tabs[n].focus({ preventScroll: true }); } };
    });
    go(0);
  }

  // ---------- a film's page: details, how it was made, every frame of the contact sheet ----------
  const seconds = s => s.split(':').reduce((a, b) => a * 60 + +b, 0);
  const cues = text => text.replace(/\r/g, '').split('\n\n').map(b => b.split('\n')).map(l => { const i = l.findIndex(x => x.includes('-->')); return i < 0 ? null : { t: seconds(l[i].split(' ')[0]), text: l.slice(i + 1).join(' ') }; }).filter(Boolean);
  function study(film, opts = {}) {
    if (typeof film === 'string') film = F.get(film);
    if (!film) return;
    film = F.get(film.id) || film;
    const o = overlay('cx-st', `${label(film)}: ${film.title}`, opts), el = o.el, P = film.productionProcess, t = esc(film.title);
    o.film = film;
    const CH = [['The idea', P.idea], ['Direction', P.direction], ['Working with AI', P.ai], ['Engineering', P.engineering], ['Editing and sound', P.post]].filter(c => c[1]);
    const info = [...Object.entries(film.credits), ['Resolution', film.resolution.replace('x', ' × ')], ['Frame rate', film.fps + ' fps'], ['Aspect ratio', film.aspectRatio], ['Sound', film.audio ? 'Stereo' : 'Silent'], ...(film.captions ? [['Captions', 'English']] : [])];
    const proj = film.project && window.PORTFOLIO && window.PORTFOLIO.projects.find(p => p.slug === film.project);
    const wide = film.w > film.h, rest = F.published.filter(f => f !== film), more = [...rest.filter(f => f.genre === film.genre), ...rest.filter(f => f.genre !== film.genre)].slice(0, 5);
    const go = () => { const p = store.progress(film.id); return `${I.play} ${p ? 'Resume from ' + clock(p.t) : 'Watch film'}`; };
    el.classList.toggle('cx-wide', wide);
    el.innerHTML = `<div class="cx-bar"><button class="cx-ib" data-x aria-label="Back">${I.back}</button><span>${label(film)}</span><button class="cx-ib cx-fav" data-f aria-label="Keep in favorites" aria-pressed="${store.isFav(film.id)}">${I.heart}</button></div>
      <article style="--r:${film.w / film.h}">
        <header class="cx-sh"><img class="cx-bg" src="${esc(wide ? film.poster : film.thumb)}" alt="">
          <button class="cx-post" data-w tabindex="-1" aria-hidden="true"><img src="${esc(film.poster)}" alt="" width="${film.w}" height="${film.h}"></button>
          <div><h2>${t}</h2><p class="cx-meta">${esc(film.genre)}, ${film.year}, ${clock(film.duration)}</p><p class="cx-lead">${esc(film.description)} ${esc(film.note || '')}</p>
          <div class="cx-acts"><button class="cx-btn" data-w data-go>${go()}</button>${proj ? `<a class="cx-btn line" href="site.html?project=${esc(proj.slug)}">About ${esc(proj.name)}</a>` : ''}</div></div></header>
        ${film.stills.length ? `<div class="cx-stills">${film.stills.map((s, i) => `<img src="${esc(s)}" alt="Frame ${i + 1} from ${t}" loading="lazy" width="${film.w}" height="${film.h}">`).join('')}</div>` : ''}
        ${CH.length ? `<section class="cx-ch"><h3>How it was made</h3><dl>${CH.map(([h, x]) => `<div><dt>${h}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl></section>` : ''}
        ${film.comparison ? '<section class="cx-ch cx-one"><h3>Before and after</h3><div data-cmp></div></section>' : ''}
        ${film.breakdown ? '<section class="cx-ch cx-one"><h3>Step by step</h3><div data-brk></div></section>' : ''}
        ${film.sprite ? `<section class="cx-ch cx-one"><h3>Contact sheet</h3><p>Twenty-five frames, evenly spaced. Choose one to play from there.</p><div class="cx-sheet" role="group" aria-label="Contact sheet, use the arrow keys" style="--s:url('${esc(new URL(film.sprite, location.href).href)}')">${Array.from({ length: 25 }, (_, i) => `<button data-at="${(film.duration * i / 25).toFixed(2)}" tabindex="${i ? -1 : 0}" aria-label="Play from ${spoken(film.duration * i / 25)}" style="background-position:${i % 5 * 25}% ${Math.floor(i / 5) * 25}%"><span>${clock(film.duration * i / 25)}</span></button>`).join('')}</div></section>` : ''}
        ${film.captions ? '<details class="cx-ch cx-one cx-words"><summary><h3>Transcript</h3></summary><ol></ol></details>' : ''}
        <section class="cx-ch cx-facts"><h3>Details</h3><dl>${info.map(([k, x]) => `<div><dt>${esc(k)}</dt><dd>${esc(x)}</dd></div>`).join('')}${film.tools.length ? `<div><dt>Tools</dt><dd>${film.tools.map(esc).join(', ')}</dd></div>` : ''}</dl></section>
        ${more.length ? `<section class="cx-ch cx-one"><h3>More films</h3><div class="cx-shelf">${more.map(f => card(f)).join('')}</div></section>` : ''}
      </article>`;
    const $ = s => el.querySelector(s), pass = { root: opts.root, active: opts.active, nav: opts.nav, lights: opts.lights };
    const watch = (b, at) => theater(film, { ...pass, opener: b, at, study: true, from: at == null ? $('.cx-post img').offsetWidth ? $('.cx-post img') : $('.cx-bg') : b });
    $('[data-x]').onclick = () => o.leave();
    $('[data-f]').onclick = e => { store.toggleFav(film.id); e.currentTarget.setAttribute('aria-pressed', store.isFav(film.id)); };
    el.querySelectorAll('[data-w]').forEach(b => { b.onclick = () => watch(b.hasAttribute('data-go') ? b : $('[data-go]')); });
    const sheet = $('.cx-sheet');
    if (sheet) {
      sheet.onclick = e => { const b = e.target.closest('[data-at]'); if (b) watch(b, +b.dataset.at); };
      sheet.onkeydown = e => {
        const it = [...sheet.children], i = it.indexOf(e.target), cols = getComputedStyle(sheet).gridTemplateColumns.split(' ').length, d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key], n = it[i + d];
        if (d) { e.preventDefault(); if (n) { e.target.tabIndex = -1; n.tabIndex = 0; n.focus(); } }
      };
    }
    const words = $('.cx-words');
    if (words) words.addEventListener('toggle', async () => {
      const ol = words.querySelector('ol'); if (!words.open || ol.children.length) return;
      try { ol.innerHTML = cues(await (await fetch(film.captions)).text()).map(c => `<li><button data-at="${c.t}"><time>${clock(c.t)}</time>${esc(c.text)}</button></li>`).join(''); }
      catch (e) { ol.innerHTML = '<li>The transcript could not load.</li>'; }
    });
    if (words) words.addEventListener('click', e => { const b = e.target.closest('[data-at]'); if (b) watch(b, +b.dataset.at); });
    if (film.comparison) compare($('[data-cmp]'), film.comparison);
    if (film.breakdown) breakdown($('[data-brk]'), film);
    const shelf = $('.cx-shelf');
    if (shelf) {
      wireCards(shelf);
      shelf.addEventListener('click', async e => {
        const b = e.target.closest('[data-do]'); if (!b) return; const box = b.closest('[data-id]');
        if (b.dataset.do === 'watch') return theater(box.dataset.id, { ...pass, opener: b, from: box.querySelector('img') });
        handover = true; await o.close(true); study(box.dataset.id, opts); handover = false; // one film page replaces another
      });
    }
    const onChange = () => { if (!o.closed) { $('[data-go]').innerHTML = go(); $('[data-f]').setAttribute('aria-pressed', store.isFav(film.id)); } };
    addEventListener('cinema:change', onChange);
    requestAnimationFrame(() => el.classList.add('on'));
    o.onClose = async fast => { removeEventListener('cinema:change', onChange); el.classList.remove('on'); if (!fast) await wait(220); };
    return o;
  }

  const topOf = root => { const s = stacks.get(root); return s && s[s.length - 1]; };
  window.Cinema = {
    films: F, store, label, theater, study, preview, compare, breakdown, card, wireCards, onCard, esc, clock, frames, icons: I,
    get reduce() { return calm(); },
    // a film the visitor moved to picture in picture keeps playing when its window is put away
    pauseAll: (root = document) => root.querySelectorAll('video').forEach(v => { if (v !== document.pictureInPictureElement) v.pause(); }),
    top: topOf,
    back: root => { const o = topOf(root); if (o) o.close(); return !!o; }, hushOthers,
    closeAll: root => Promise.all([...(stacks.get(root) || [])].reverse().map(o => o.close(true))),
    release: root => stacks.delete(root)
  };
})();
