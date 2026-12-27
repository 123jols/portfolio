/* Theater, video player and case studies. Shared by site.html and Joelito OS (index.html).
   Needs data/films.js first. Everything hangs off window.Cinema. */
(() => {
  const F = window.JoelitoFilms;
  if (!F) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = !!(navigator.connection && navigator.connection.saveData);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const clock = s => { s = Math.max(0, Math.floor(s || 0)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
  const frames = (s, fps) => { const n = Math.round(s * fps); return `${clock(n / fps)}:${String(n % fps).padStart(2, '0')}`; };
  const spoken = s => { const m = Math.floor(s / 60), r = Math.floor(s % 60); return (m ? `${m} minute${m > 1 ? 's' : ''} ` : '') + `${r} seconds`; };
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
    heart: svg('<path d="M12 19.500S4.500 15 4.500 9.700A4 4 0 0 1 12 7.800a4 4 0 0 1 7.500 1.900c0 5.300-7.500 9.800-7.500 9.800z"/>')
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

  // ---------- quiet looping preview while the mouse rests on a poster ----------
  function preview(el, film, host = el) {
    if (reduce || saveData || !matchMedia('(hover: hover)').matches) return;
    let v, timer;
    const stop = () => { clearTimeout(timer); if (v) { v.pause(); v.classList.remove('on'); } };
    el.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse') return;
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
      }, 180);
    });
    el.addEventListener('pointerleave', stop);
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
      if (o.onClose) await o.onClose(fast || reduce);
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
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (!document.fullscreenElement) o.leave(); return; }
      if (o.onKey && o.onKey(e)) { e.preventDefault(); e.stopPropagation(); return; }
    }
  }, true);

  // ---------- the player ----------
  const SPEEDS = [1, 1.25, 1.5, 2, 0.5, 0.75];
  function theater(film, opts = {}) {
    if (typeof film === 'string') film = F.get(film);
    if (!film) return;
    const from = opts.from && opts.from.getBoundingClientRect();
    const o = overlay('cx-th', `Now playing: ${film.title}`, opts), el = o.el, iOSFull = 'webkitEnterFullscreen' in HTMLVideoElement.prototype && !el.requestFullscreen;
    el.style.setProperty('--r', film.w / film.h);
    el.classList.toggle('cx-tall', film.h > film.w);
    const wide = film.w > film.h, sw = wide ? 160 : 90, sh = Math.round(sw * film.h / film.w);
    el.innerHTML = `
      <div class="cx-dark"></div>
      <header class="cx-head"><button class="cx-ib" data-k="close" aria-label="Leave the cinema">${I.x}</button>
        <div><b>${esc(film.title)}</b><span>${esc(film.genre)} · ${film.year}</span></div></header>
      <div class="cx-stage">
        <video data-cx="player" playsinline preload="metadata" poster="${esc(film.poster)}" src="${esc(film.videoUrl)}" aria-label="${esc(film.title)}">
          ${film.captions ? `<track kind="captions" srclang="en" label="English" src="${esc(film.captions)}">` : ''}
        </video>
        <div class="cx-cap" hidden></div>
        <div class="cx-load" role="status" aria-label="Loading"></div>
        <button class="cx-big" aria-label="Play">${I.play}</button>
        <div class="cx-skip l" aria-hidden="true">− 5</div><div class="cx-skip r" aria-hidden="true">5 +</div>
        <div class="cx-end" hidden></div>
        <div class="cx-err" hidden role="alert"></div>
      </div>
      <div class="cx-note" role="status"></div>
      <div class="cx-ctl" role="group" aria-label="Player controls">
        <div class="cx-tl"><div class="cx-tip" aria-hidden="true"><i></i><span></span></div>
          <input type="range" class="cx-seek" min="0" max="${film.duration}" step="0.05" value="0" aria-label="Seek"></div>
        <div class="cx-row">
          <button class="cx-ib" data-k="play" aria-label="Play">${I.play}</button>
          <button class="cx-ib" data-k="mute" aria-label="Mute" ${film.audio ? '' : 'hidden'}>${I.vol}</button>
          <input type="range" class="cx-vol" min="0" max="1" step="0.05" aria-label="Volume" ${film.audio ? '' : 'hidden'}>
          <span class="cx-time"><b>00:00</b> / ${clock(film.duration)}</span>
          ${film.audio ? '' : '<span class="cx-silent">Silent film</span>'}
          <span class="cx-sp"></span>
          <button class="cx-ib tx" data-k="speed" aria-label="Playback speed 1×">1×</button>
          <button class="cx-ib" data-k="cc" aria-label="Captions" aria-pressed="false" ${film.captions ? '' : 'hidden'}>${I.cc}</button>
          <button class="cx-ib" data-k="pip" aria-label="Picture in picture" ${document.pictureInPictureEnabled ? '' : 'hidden'}>${I.pip}</button>
          <button class="cx-ib" data-k="full" aria-label="Fullscreen">${I.full}</button>
        </div>
      </div>`;
    const $ = s => el.querySelector(s), v = $('video'), stage = $('.cx-stage'), seek = $('.cx-seek'), vol = $('.cx-vol'), tip = $('.cx-tip'), end = $('.cx-end');
    const btn = k => $(`[data-k=${k}]`);
    let D = film.duration, idle, saved = 0, dragging = false, resumeOnRelease = false;
    v.volume = read('vol', 1);

    const note = html => { const n = $('.cx-note'); n.innerHTML = html; n.classList.add('on'); clearTimeout(n._t); n._t = setTimeout(() => n.classList.remove('on'), 5000); };
    const wake = () => { el.classList.remove('idle'); clearTimeout(idle); if (!v.paused) idle = setTimeout(() => { if (!v.paused && !dragging && !el.querySelector('.cx-ctl :focus-visible')) el.classList.add('idle'); }, 2600); };
    const paintTime = () => {
      const t = dragging ? +seek.value : v.currentTime;
      if (!dragging) seek.value = t;
      seek.style.setProperty('--p', (t / D * 100) + '%');
      seek.setAttribute('aria-valuetext', `${spoken(t)} of ${spoken(D)}`);
      $('.cx-time b').textContent = clock(t);
    };
    const paintVol = () => {
      const off = v.muted || v.volume === 0; btn('mute').innerHTML = off ? I.mute : I.vol; btn('mute').setAttribute('aria-label', off ? 'Unmute' : 'Mute');
      vol.value = off ? 0 : v.volume; vol.style.setProperty('--p', vol.value * 100 + '%');
    };
    const play = () => { if (v.ended) v.currentTime = 0; return v.play().catch(e => { if (e.name === 'NotAllowedError') el.classList.add('ask'); }); };
    const toggle = () => { v.paused ? play() : v.pause(); wake(); };
    const jump = d => {
      v.currentTime = clamp(v.currentTime + d, 0, D - .05); paintTime(); wake();
      const s = $(d < 0 ? '.cx-skip.l' : '.cx-skip.r'); s.classList.remove('on'); void s.offsetWidth; s.classList.add('on');
    };
    const mute = () => { if (v.volume === 0) { v.volume = .6; v.muted = false; } else v.muted = !v.muted; wake(); };
    const full = () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
      else if (iOSFull) v.webkitEnterFullscreen();
    };
    let done = false; // once closing starts the video resets to 0, which must not wipe the saved place
    const save = () => { if (!done) store.setProgress(film.id, v.currentTime, D); };

    v.addEventListener('loadedmetadata', () => { if (isFinite(v.duration)) { D = v.duration; seek.max = D; } });
    v.addEventListener('play', () => { hushOthers(v); el.classList.remove('ask'); end.hidden = true; });
    ['play', 'pause', 'ended'].forEach(n => v.addEventListener(n, () => {
      const k = v.ended ? 'replay' : v.paused ? 'play' : 'pause', name = { replay: 'Replay', play: 'Play', pause: 'Pause' }[k];
      btn('play').innerHTML = I[k]; btn('play').setAttribute('aria-label', name); el.classList.toggle('paused', v.paused && !v.ended); wake();
    }));
    v.addEventListener('pause', save);
    v.addEventListener('timeupdate', () => { paintTime(); if (Math.abs(v.currentTime - saved) > 4) { saved = v.currentTime; save(); } });
    v.addEventListener('volumechange', () => { paintVol(); if (!v.muted) write('vol', v.volume); });
    let slow;
    const loading = on => { clearTimeout(slow); if (on) slow = setTimeout(() => el.classList.add('loading'), 250); else el.classList.remove('loading'); };
    v.addEventListener('waiting', () => loading(true)); ['playing', 'canplay', 'seeked', 'error'].forEach(n => v.addEventListener(n, () => loading(false)));
    v.addEventListener('progress', () => { const b = v.buffered; if (b.length) seek.style.setProperty('--b', b.end(b.length - 1) / D * 100 + '%'); });
    v.addEventListener('error', () => {
      if (o.closed) return;
      const x = $('.cx-err'); x.hidden = false;
      x.innerHTML = `<b>This film could not load.</b><span>Check your connection and try again.</span><div><button class="cx-btn" data-retry>Try again</button><a class="cx-btn line" href="${esc(film.videoUrl)}" target="_blank" rel="noopener">Open the video file</a></div>`;
      x.querySelector('[data-retry]').onclick = () => { x.hidden = true; v.load(); play(); };
    });
    v.addEventListener('ended', () => {
      store.setProgress(film.id, D, D); el.classList.remove('idle');
      const nx = F.next(film); if (nx === film) return;
      end.innerHTML = `<button class="cx-again">${I.replay}<span>Watch again</span></button>
        <button class="cx-next"><img src="${esc(nx.thumb)}" alt=""><span><small>Next film</small><b>${esc(nx.title)}</b><i>${clock(nx.duration)}</i></span></button>`;
      end.hidden = false;
      end.querySelector('.cx-again').onclick = play;
      end.querySelector('.cx-next').onclick = async () => { handover = true; await o.close(true); theater(nx, { ...opts, from: null }); handover = false; };
    });

    // timeline: dragging, plus a small frame above it
    seek.addEventListener('pointerdown', () => { dragging = true; resumeOnRelease = !v.paused; v.pause(); });
    seek.addEventListener('input', () => { v.currentTime = +seek.value; paintTime(); });
    const drop = () => { if (!dragging) return; dragging = false; if (resumeOnRelease) play(); };
    seek.addEventListener('pointerup', drop); seek.addEventListener('pointercancel', drop); seek.addEventListener('change', drop);
    if (film.sprite) { tip.style.setProperty('--sw', sw + 'px'); tip.style.setProperty('--sh', sh + 'px'); }
    seek.addEventListener('pointermove', e => {
      const r = seek.getBoundingClientRect(), p = clamp((e.clientX - r.left) / r.width, 0, 1), n = Math.min(24, Math.floor(p * 25));
      if (film.sprite && !tip._img) { tip._img = 1; tip.firstElementChild.style.backgroundImage = `url("${film.sprite}")`; }
      tip.firstElementChild.style.backgroundPosition = `${-(n % 5) * sw}px ${-Math.floor(n / 5) * sh}px`;
      tip.lastElementChild.textContent = frames(p * D, film.fps);
      tip.style.left = clamp(p * r.width, sw / 2, r.width - sw / 2) + 'px'; tip.classList.add('on');
    });
    ['pointerleave', 'pointerup'].forEach(n => seek.addEventListener(n, () => tip.classList.remove('on')));
    vol.addEventListener('input', () => { v.muted = false; v.volume = +vol.value; wake(); });

    // captions: drawn by us so they never sit under the controls; the native track is the fallback in iPhone fullscreen
    const cap = $('.cx-cap'), track = v.textTracks[0];
    let ccOn = read('cc', false);
    const paintCC = () => {
      if (!track) return;
      track.mode = ccOn ? 'hidden' : 'disabled'; btn('cc').setAttribute('aria-pressed', ccOn);
      const c = ccOn && track.activeCues && track.activeCues[0]; cap.hidden = !c; cap.textContent = c ? c.text : '';
    };
    if (track) { track.addEventListener('cuechange', paintCC); paintCC(); }
    if (track && iOSFull) { v.addEventListener('webkitbeginfullscreen', () => { if (ccOn) track.mode = 'showing'; }); v.addEventListener('webkitendfullscreen', paintCC); }

    el.addEventListener('click', e => {
      const b = e.target.closest('[data-k]'); if (!b) return;
      const k = b.dataset.k;
      if (k === 'close') o.leave();
      if (k === 'play') toggle();
      if (k === 'mute') mute();
      if (k === 'full') full();
      if (k === 'cc') { ccOn = !ccOn; write('cc', ccOn); paintCC(); }
      if (k === 'speed') { const r = SPEEDS[(SPEEDS.indexOf(v.playbackRate) + 1) % SPEEDS.length]; v.playbackRate = r; b.textContent = r + '×'; b.setAttribute('aria-label', `Playback speed ${r}×`); }
      if (k === 'pip') document.pictureInPictureElement ? document.exitPictureInPicture() : v.requestPictureInPicture().catch(() => note('Picture in picture is not available here.'));
      wake();
    });
    $('.cx-big').onclick = e => { e.stopPropagation(); play(); };
    // mouse: click plays or pauses, double click is fullscreen. touch: tap shows controls, double tap skips 5 s
    let lastTap = 0, tapT;
    stage.addEventListener('pointerup', e => {
      if (e.target !== v && e.target !== cap) return;
      if (e.pointerType === 'mouse') { if (e.button === 0) toggle(); return; }
      const now = performance.now(), r = v.getBoundingClientRect();
      if (now - lastTap < 300) { clearTimeout(tapT); lastTap = 0; jump(e.clientX < r.left + r.width / 2 ? -5 : 5); return; }
      lastTap = now; tapT = setTimeout(() => { if (v.paused) play(); else if (el.classList.contains('idle')) wake(); else el.classList.add('idle'); }, 300);
    });
    v.addEventListener('dblclick', e => { if (matchMedia('(hover: hover)').matches) { e.preventDefault(); full(); } });
    el.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') wake(); });
    el.addEventListener('focusin', wake);
    const onFull = () => { const on = document.fullscreenElement === el; el.classList.toggle('full', on); btn('full').innerHTML = on ? I.exit : I.full; btn('full').setAttribute('aria-label', on ? 'Leave fullscreen' : 'Fullscreen'); };
    document.addEventListener('fullscreenchange', onFull);
    // hiding the tab keeps sound going only if the visitor asked for picture in picture
    const onHide = () => { save(); if (document.hidden && !document.pictureInPictureElement) v.pause(); };
    document.addEventListener('visibilitychange', onHide);

    o.onKey = e => {
      const onBtn = e.target.closest && e.target.closest('button,a'), onVol = e.target === vol;
      if (e.key === ' ' || e.key === 'k') { if (e.key === ' ' && onBtn && el.contains(onBtn)) return false; if (!e.repeat) toggle(); return true; }
      if (e.key === 'ArrowLeft' && !onVol) { jump(-5); return true; }
      if (e.key === 'ArrowRight' && !onVol) { jump(5); return true; }
      if (/^f$/i.test(e.key)) { full(); return true; }
      if (/^m$/i.test(e.key)) { if (film.audio) mute(); return true; }
      return false;
    };
    o.pause = () => v.pause();

    // fly between the poster that was clicked and the screen
    const fly = (rect, back) => {
      const r = stage.getBoundingClientRect(), s = rect.width / r.width;
      const crop = Math.max(0, (r.height * s - rect.height) / 2 / s);
      const a = { transform: `translate(${rect.left + rect.width / 2 - r.left - r.width / 2}px, ${rect.top + rect.height / 2 - r.top - r.height / 2}px) scale(${s})`, clipPath: `inset(${crop}px 0)` }, b = { transform: 'none', clipPath: 'inset(0px 0)' };
      return stage.animate(back ? [b, a] : [a, b], { duration: back ? 420 : 720, easing: 'cubic-bezier(.3,0,.1,1)', fill: 'both' });
    };
    o.onClose = async fast => {
      save(); done = true; v.pause();
      document.removeEventListener('fullscreenchange', onFull); document.removeEventListener('visibilitychange', onHide);
      if (document.fullscreenElement === el) await document.exitFullscreen().catch(() => {});
      if (document.pictureInPictureElement === v) document.exitPictureInPicture().catch(() => {});
      if (!fast) {
        el.classList.remove('lit'); el.classList.add('leaving');
        const r = opts.from && opts.from.isConnected && opts.from.getBoundingClientRect();
        if (r && r.width && r.bottom > 0 && r.top < innerHeight) fly(r, true); else stage.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.97)' }], { duration: 300, fill: 'both' });
        await wait(430);
      }
      clearTimeout(idle); v.removeAttribute('src'); v.load(); // stop downloading
    };

    // lights down, poster grows into the screen, controls appear, film starts
    (async () => {
      const p = store.progress(film.id);
      if (p) { v.currentTime = p.t; saved = p.t; }
      paintVol(); paintTime(); el.classList.add('paused');
      requestAnimationFrame(() => el.classList.add('dim'));
      if (!reduce) { if (from && from.width) { const an = fly(from); await an.finished.catch(() => {}); an.cancel(); } else await wait(250); }
      if (o.closed) return;
      el.classList.add('lit'); await wait(reduce ? 0 : 220);
      if (o.closed) return;
      if (p) { note(`Resuming at ${clock(p.t)} <button data-start>Start over</button>`); $('[data-start]').onclick = () => { v.currentTime = 0; play(); $('.cx-note').classList.remove('on'); }; }
      play();
    })();
    return o;
  }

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

  // ---------- behind the scenes ----------
  // a film without notes on how it was made only has details
  const label = f => f.productionProcess.idea ? 'Behind the scenes' : 'Details';
  function study(film, opts = {}) {
    if (typeof film === 'string') film = F.get(film);
    if (!film) return;
    const o = overlay('cx-st', `${label(film)}: ${film.title}`, opts), el = o.el, P = film.productionProcess;
    const CH = [['The Idea', P.idea], ['Creative Direction', P.direction], ['AI-Assisted Production', P.ai], ['Engineering', P.engineering], ['Post-Production', P.post]].filter(c => c[1]);
    const info = [...Object.entries(film.credits), ['Production year', film.year], ['Duration', frames(film.duration, film.fps)], ['Resolution', film.resolution.replace('x', ' × ')], ['Frame rate', film.fps + ' fps'], ['Aspect ratio', film.aspectRatio], ['Sound', film.audio ? 'Stereo' : 'Silent']];
    const proj = film.project && window.PORTFOLIO && window.PORTFOLIO.projects.find(p => p.slug === film.project);
    const wide = film.w > film.h, n = i => String(i).padStart(2, '0');
    el.classList.toggle('cx-wide', wide);
    el.innerHTML = `<div class="cx-bar"><button class="cx-ib" data-x aria-label="Back">${I.back}</button><span>${label(film)}</span><button class="cx-ib cx-fav" aria-label="Save to favorites" aria-pressed="${store.isFav(film.id)}">${I.heart}</button></div>
      <article>
        <header class="cx-sh"><button class="cx-post" aria-label="Watch ${esc(film.title)}"><img src="${esc(film.poster)}" alt="Frame from ${esc(film.title)}" width="${film.w}" height="${film.h}"></button>
          <div><p class="cx-mono">${esc(film.genre)}</p><h2>${esc(film.title)}</h2><p class="cx-lead">${esc(film.description)}</p>${film.note ? `<p class="cx-warn">${esc(film.note)}</p>` : ''}
          <div class="cx-acts"><button class="cx-btn" data-w>${I.play} Watch film</button>${proj ? `<a class="cx-btn line" href="site.html?project=${esc(proj.slug)}">About ${esc(proj.name)}</a>` : ''}</div>
          <dl>${info.map(([k, x]) => `<div><dt>${esc(k)}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl></div></header>
        ${CH.map(([h, t], i) => `<section class="cx-ch"><div><span class="cx-mono">${n(i + 1)}</span><h3>${h}</h3><p>${esc(t)}</p></div>${film.stills[i] ? `<img src="${esc(film.stills[i])}" alt="Frame from the film" loading="lazy">` : ''}</section>`).join('')}
        ${film.comparison ? '<section class="cx-ch cx-one"><div><h3>Before and after</h3><div data-cmp></div></div></section>' : ''}
        ${film.tools.length ? `<section class="cx-ch cx-one"><div><span class="cx-mono">Tools</span><p class="cx-tools">${film.tools.map(esc).join(' <i>/</i> ')}</p></div></section>` : ''}
        ${CH.length ? `<section class="cx-fin"><span class="cx-mono">${n(CH.length + 1)}</span><h3>Final Film</h3><button class="cx-post" data-w aria-label="Watch ${esc(film.title)}"><img src="${esc(film.poster)}" alt="" loading="lazy" width="${film.w}" height="${film.h}"><span>${I.play}</span></button></section>` : ''}
      </article>`;
    el.querySelector('[data-x]').onclick = () => o.leave();
    const fav = el.querySelector('.cx-fav');
    fav.onclick = () => { store.toggleFav(film.id); fav.setAttribute('aria-pressed', store.isFav(film.id)); };
    el.querySelectorAll('[data-w],.cx-post').forEach(b => b.addEventListener('click', () => theater(film, { root: opts.root, active: opts.active, nav: opts.nav, opener: b, from: b.querySelector('img') || el.querySelector('.cx-post img') })));
    if (film.comparison) compare(el.querySelector('[data-cmp]'), film.comparison);
    requestAnimationFrame(() => el.classList.add('on'));
    o.onClose = async fast => { el.classList.remove('on'); if (!fast) await wait(300); };
    return o;
  }

  window.Cinema = {
    films: F, store, label, theater, study, preview, compare, esc, clock, frames, icons: I, reduce,
    pauseAll: (root = document) => root.querySelectorAll('video').forEach(v => v.pause()),
    back: root => { const s = stacks.get(root), o = s && s[s.length - 1]; if (o) o.close(); return !!o; }, hushOthers,
    closeAll: root => Promise.all([...(stacks.get(root) || [])].reverse().map(o => o.close(true))),
    release: root => stacks.delete(root)
  };
})();
