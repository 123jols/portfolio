// Entrance panel, desktop music widget, Now Playing, phone mini player and the Afterglow dock icon. One of them is the controller at a time, see place().
(() => {
  const { $, $$, esc, scr, desk, wm, I, isPhone, calm, gentle } = JOS, M = JOS.music, U = I.ui;
  const line = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const G = {
    heart: line('<path d="M12 19.200 5.300 12.600a4.200 4.200 0 0 1 0-6 4.200 4.200 0 0 1 6 0l.7.7.7-.7a4.200 4.200 0 0 1 6 6z"/>'), words: line('<path d="M4.500 7h15M4.500 12h10M4.500 17h12.500"/>'),
    live: line('<path d="M4 6.500h9M4 11.500h5.500M4 16.500h4"/><path d="M13 19.500c.2-4 1.400-9.500 6.500-13M13 19.500c3.600.2 6-1.400 6.700-4.600.6-2.700.3-5.600-.2-8.400"/>'), themes: line('<rect x="3.500" y="5" width="11" height="14" rx="2.500"/><path d="m17.200 6.700 2.300.7a1.500 1.500 0 0 1 1 1.900l-2.500 7.900"/>'), wide: line('<path d="M9 4.500H4.500V9M15 4.500h4.500V9M9 19.500H4.500V15M15 19.500h4.500V15"/>'),
    more: line('<path d="M6 12h.01M12 12h.01M18 12h.01" stroke-width="2.600"/>'), stop: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6.500" y="6.500" width="11" height="11" rx="2"/></svg>',
    shuffle: line('<path d="M4 7.500h2.500c5 0 5 9 10.500 9h2.500M4 16.500h2.500c1.800 0 3-1.100 4-2.600M13 9.900c1-1.400 2.200-2.400 4-2.400h2.500M17 5l2.500 2.500L17 10M17 14l2.500 2.500L17 19"/>'), mute: line('<path d="M4.500 9.500v5h3.500l4.500 4v-13l-4.500 4zM16.500 9.500l4 5M20.500 9.500l-4 5"/>')
  };
  const SIZES = [['compact', 'Compact'], ['expanded', 'Expanded'], ['lyrics', 'Lyrics'], ['artwork', 'Artwork'], ['hidden', 'Hidden']], still = () => calm() || gentle() || !M.get('effects');
  const lyr = () => !!(M.get('lyrics') && M.get('effects')), full = () => document.body.classList.contains('full');
  const live = fn => JOS.need('live').then(() => fn(JOS.live), () => JOS.toast('Live Lyrics did not load', 'Check the connection and try again.'));
  const el = (cls, html = '', tag = 'div') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
  // a fade in or out that also works as the only motion for visitors who want less of it
  const show = (e, on, from = 'translateY(8px) scale(.98)') => {
    if (!!e._on === on) return; e._on = on; e._a && e._a.cancel(); if (on) e.hidden = false; const far = { opacity: 0, transform: still() ? 'none' : from }, near = { opacity: 1, transform: 'none' };
    const a = e._a = e.animate(on ? [far, near] : [near, far], { duration: on ? 320 : 170, easing: on ? 'cubic-bezier(.2,.9,.25,1)' : 'ease-in', fill: 'backwards' }); a.onfinish = () => { e._a = null; if (!on) e.hidden = true; };
  };

  // ---------- the song's colour, moved until it reads on the glass it sits on ----------
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), lum = c => c.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
  const tint = (t, dark) => {
    let c = /^#[\da-f]{6}$/i.test(t.tint) ? rgb(t.tint) : [242, 155, 124]; const back = lum(dark ? [58, 32, 34] : [238, 232, 225]), m = Math.max(...c);
    for (let i = 0; i < 20; i++) { const l = lum(c); if ((Math.max(l, back) + .05) / (Math.min(l, back) + .05) >= 3.4) break; c = c.map(v => dark ? v + (255 - v) * .1 : v * (.9 + .06 * v / m)); }
    return `rgb(${c.map(Math.round)})`;
  };
  const night = r => r.matches('.art,.isl') || document.documentElement.classList.contains('dark') || scr.matches('.smoke,.lv-dark');

  // ---------- one set of controls, used by every surface ----------
  const btn = (k, icon, label, cls = '') => `<button class="nb ${cls}" data-m="${k}" aria-label="${label}" title="${label}">${icon}</button>`;
  const PP = `<button class="nb npp" data-m="toggle"></button>`, PREV = btn('prev', U.prev, 'Previous song'), NEXT = btn('next', U.skip, 'Next song'), LIKE = btn('like', G.heart, 'Favorite', 'nlike'), OPEN = btn('open', U.out, 'Open Afterglow');
  const SHUF = btn('shuffle', G.shuffle, 'Shuffle', 'nshuf'), LIVE = `<div class="nlive"><button class="nlv" role="switch" data-m="live" aria-label="Live Lyrics"><span>Live Lyrics</span><i></i></button>${btn('themes', G.themes, 'Lyric themes')}${btn('full', G.wide, 'Live Lyrics on the whole screen')}</div>`;
  const WHO = '<span class="nwho"><b></b><small></small></span>', EQ = '<i class="neq" aria-hidden="true"><i></i><i></i><i></i><i></i></i>', SEEK = '<div class="nseek"><canvas aria-hidden="true"></canvas><input type="range" min="0" value="0" step="1" aria-label="Position in the song"></div>', TIMES = '<div class="ntimes" aria-hidden="true"><span></span><span></span></div>';
  const surfaces = new Set(), art = (box, t) => {
    const src = t.cover || ''; if (box._s === src) return; box._s = src; const old = [...box.children], im = src ? Object.assign(new Image(), { alt: '', draggable: false, src }) : el('', I.app.afterglow, 'span'); if (src) im.style.objectPosition = `${t.focus || '50%'} 50%`;
    box.append(im); const end = () => old.forEach(o => o.remove()); old.length && !calm() ? im.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease' }).finished.then(end, end) : end();
  };
  const name = (b, s) => b.setAttribute('aria-label', s), press = (b, v) => b && b.setAttribute('aria-pressed', !!v), put = (e, v) => { if (e && e.textContent !== v) e.textContent = v; };
  function paint(r) {
    const t = M.track; if (!t) return; r.style.setProperty('--accent', tint(t, night(r))); r._ink = null;
    $$('.nart', r).forEach(b => art(b, t)); put($('.nwho b', r), t.title); put($('.nwho small', r), t.artist);
    const p = $('.npp', r), s = M.playing ? 'Pause' : 'Play'; if (p && p.title !== s) { p.innerHTML = M.playing ? U.pause : U.play; p.title = s; name(p, s); }
    press($('.nlike', r), M.liked(t)); press($('.nshuf', r), M.shuffle); const lv = $('.nlv', r); if (lv) lv.setAttribute('aria-checked', M.live);
    const v = $('.nvol input', r); if (v) { v.value = Math.round(M.volume * 100); v.style.setProperty('--v', v.value + '%'); const m = $('.nvol button', r); m.innerHTML = M.volume ? U.vol : G.mute; press(m, !M.volume); }
    clock(r);
  }
  function clock(r) {
    const d = M.duration, n = r._held ? +$('.nseek input', r).value : M.time, i = $('.nseek input', r); r.style.setProperty('--at', d ? Math.min(1, n / d) : 0);
    if (i) { i.max = Math.max(1, Math.round(d)); if (!r._held) i.value = n; i.setAttribute('aria-valuetext', `${M.clock(n)} of ${M.clock(d)}`); }
    const [a, z] = $$('.ntimes span', r); if (a) { put(a, M.clock(n)); put(z, M.clock(d)); } if (!raf) draw(r);
  }
  const DO = { toggle: () => M.toggle(), prev: () => M.prev(), next: () => M.next(), like: () => M.like(), stop: () => M.stop(), shuffle: () => { M.shuffle = !M.shuffle; }, live: () => live(l => l.toggle()), themes: e => { const b = e.target.closest('button'); live(l => l.panel(b)); }, full: () => { closeCard(); live(l => l.open()); }, mute: () => M.mute(), open: () => { closeCard(); JOS.isPhone() ? JOS.wm.open('afterglow', { view: 'now' }) : JOS.act('open:afterglow'); }, more: e => JOS.menu(e, widgetMenu()) };
  function surface(r) {
    surfaces.add(r); const i = $('.nseek input', r), v = $('.nvol input', r);
    r.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b && DO[b.dataset.m]) DO[b.dataset.m](e); });
    if (i) {
      i.addEventListener('input', () => { r._held = true; clock(r); }); i.addEventListener('change', () => { r._held = false; M.seek(+i.value); });
      i.addEventListener('keydown', e => { const k = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 }[e.key]; if (k) { e.preventDefault(); M.seek(Math.max(0, Math.min(M.duration - 1, M.time + k))); } });
    }
    v && v.addEventListener('input', () => { M.volume = v.value / 100; }); return r;
  }

  // ---------- the waveform and the small equalizers: one frame loop for all of them ----------
  let raf = 0, last = 0; const lift = [0, 0, 0, 0], shown = r => !r.hidden && r.isConnected && r.offsetWidth;
  const loud = t => { const p = t && t.peaks; if (!p || !M.playing) return 0; return p[Math.min(p.length - 1, Math.floor(M.time / (M.duration || 1) * p.length))] || 0; };
  function draw(r) {
    const c = $('.nseek canvas', r); if (!c || !shown(c)) return; const t = M.track, w = c.offsetWidth, h = c.offsetHeight, k = Math.min(2, devicePixelRatio || 1), x = c.getContext('2d');
    if (c.width !== Math.round(w * k) || c.height !== Math.round(h * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); }
    r._ink ||= [getComputedStyle(c).color, getComputedStyle(c).getPropertyValue('--accent')];
    const n = Math.floor(w / 4.5), gap = w / n, at = (r._held ? $('.nseek input', r).value : M.time) / (M.duration || 1) * n, p = t.peaks;
    x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, w, h);
    for (let i = 0; i < n; i++) { // the bars around the playhead breathe with the music, the rest stand still
      let v = .1; if (p) { v = 0; const a = Math.floor(i / n * p.length), b = Math.max(a + 1, Math.floor((i + 1) / n * p.length)); for (let j = a; j < b; j++) v = Math.max(v, p[j]); v = v ** 2.6; }
      v *= .74 + Math.exp(-(((i - at) / 2.4) ** 2)) * lift[1] * .55; const y = Math.max(2, Math.min(h, v * h)), part = Math.max(0, Math.min(1, at - i));
      const bar = (from, to) => { x.beginPath(); x.roundRect(i * gap + (gap - 2.4) / 2, (h - y) / 2, 2.4, y, 1.2); x.save(); x.clip(); x.fillRect(i * gap + from * gap, 0, (to - from) * gap, h); x.restore(); };
      if (part < 1) { x.globalAlpha = .3; x.fillStyle = r._ink[0]; bar(part, 1); } if (part > 0) { x.globalAlpha = 1; x.fillStyle = r._ink[1]; bar(0, part); }
    }
  }
  function frame(now) {
    raf = requestAnimationFrame(frame); if (now - last < 31) return; last = now;
    // Reading the real sound ties it to Web Audio for good, which stops music in the background on phones. There the song's own loudness is enough.
    const l = isPhone() ? (v => ({ bass: v, energy: v * .8, mid: v * .92, treble: v * .6 }))(loud(M.track) * (.8 + .2 * Math.sin(now / 260))) : M.levels(), want = M.playing ? [l.bass, l.energy, l.mid, l.treble] : [0, 0, 0, 0]; let busy = M.playing;
    want.forEach((v, i) => { lift[i] += (v - lift[i]) * .24; if (lift[i] > .01) busy = true; });
    let seen = 0; surfaces.forEach(r => { if (shown(r)) { seen++; draw(r); bars(r); } }); if (!busy || !seen) { cancelAnimationFrame(raf); raf = 0; }
  }
  const bars = r => $$('.neq>i', r).forEach((b, i) => { b.style.transform = `scaleY(${(.2 + [lift[0], lift[2], lift[1], lift[3]][i] * .8).toFixed(3)})`; });
  function run() {
    const go = M.playing && !document.hidden && !still() && [...surfaces].some(shown); if (go && !raf) raf = requestAnimationFrame(frame);
    if (!go && raf && (document.hidden || still())) { cancelAnimationFrame(raf); raf = 0; } if (!raf) { lift.fill(M.playing ? .5 : 0); surfaces.forEach(r => { if (shown(r)) { draw(r); bars(r); } }); }
  }

  // ---------- desktop widget ----------
  let wid, offLines = null, linesAt = 0;
  const widgetMenu = () => [...SIZES.map(([k, label]) => ({ label, on: M.get('widget') === k, run: () => M.set('widget', k) })), '-', { label: 'Open Afterglow', act: 'open:afterglow' }, { label: 'Stop', run: () => M.stop() }];
  function buildWidget() {
    wid = $('#wMus'); wid.innerHTML = `<button class="nart" data-m="open" aria-label="Open Afterglow"></button><div class="nhead">${WHO}${LIKE}${btn('more', G.more, 'Player size and more')}</div><div class="nlines"></div>${SEEK}${TIMES}<div class="nctl">${SHUF}${PREV}${PP}${NEXT}${OPEN}${btn('stop', G.stop, 'Stop', 'nstop')}</div>${LIVE}`;
    surface(wid); wid.addEventListener('contextmenu', e => { e.stopPropagation(); JOS.menu(e, widgetMenu()); });
  }
  async function lines(want) { // two lines in time with the song, from the same reader as the wallpaper lyrics
    const box = $('.nlines', wid); box.classList.toggle('on', want); if (want === !!offLines) return; const id = ++linesAt;
    if (!want) { offLines && offLines(); offLines = null; box.replaceChildren(); return; }
    offLines = () => {}; try { await JOS.need('lyrics'); } catch (e) { } if (id !== linesAt) return;
    if (JOS.lyrics) offLines = JOS.lyrics.render(box, { mode: 'two' }) || offLines; else box.innerHTML = EQ; place();
  }
  const room = () => { const d = $('#dock'), w = $('#widgets'); return desk.clientHeight - (w.offsetLeft + w.offsetWidth > (scr.clientWidth - d.offsetWidth) / 2 - 8 ? d.offsetHeight + 24 : 14); };
  // gives the widget its size and slides the ones below it. False when there is no room for even the compact one
  let shape = '';
  function sizeWidget(on) {
    const w = $('#widgets'), rest = $$('.wt', w).filter(x => x !== wid), was = rest.map(x => x.offsetTop), before = w.offsetHeight, had = !wid.hidden, want = M.get('widget'), mini = lyr() && M.get('style') === 'mini' && !!M.lines(); let ok = false;
    if (on && w.offsetWidth) { wid.hidden = false; for (const s of [...new Set([want, 'compact', 'small'])]) { wid.className = `wt wmus ${s === 'small' ? 'compact small' : s}${s === 'artwork' ? ' art' : ''}`; $('.nlines', wid).classList.toggle('on', s === 'lyrics' || mini && s !== 'small'); if (w.offsetTop + w.offsetHeight <= room()) { ok = true; break; } } }
    wid.hidden = !ok; lines(ok && $('.nlines', wid).classList.contains('on')); if (ok) { const s = wid.className; if (s !== shape || !had) { shape = s; paint(wid); if (!calm()) wid.animate([{ opacity: 0, transform: had || still() ? 'none' : 'translateY(-10px) scale(.98)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.9,.25,1)' }); } }
    if (w.offsetHeight !== before) JOS.placeIcons && JOS.placeIcons();
    rest.forEach((x, i) => { const d = was[i] - x.offsetTop; if (d && w.offsetWidth && !still()) x.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.3,.8,.2,1)' }); });
    return ok;
  }
  function covered() { // how much of the widget is under windows
    const a = wid.getBoundingClientRect(), all = a.width * a.height || 1;
    return wm.visible().reduce((n, w) => { const b = w.getBoundingClientRect(); return n + Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)); }, 0) / all > .3;
  }

  // ---------- Now Playing in the menu bar ----------
  let isl, card, wideTo = 0, cardFrom;
  function buildIsland() {
    isl = surface(el('isl', `<span class="nart"></span>${WHO}${EQ}`, 'button')); isl.hidden = true; name(isl, 'Now Playing'); isl.setAttribute('aria-haspopup', 'dialog'); isl.setAttribute('aria-expanded', 'false'); $('#mb').append(isl);
    card = surface(el('ncard', `<div class="nhead"><span class="nart"></span>${WHO}${LIKE}</div>${SEEK}${TIMES}<div class="nctl">${SHUF}${PREV}${PP}${NEXT}${OPEN}</div>${LIVE}<div class="nvol">${btn('mute', U.vol, 'Mute')}<input type="range" min="0" max="100" aria-label="Volume"></div>`)); card.hidden = true; card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', 'Now Playing'); scr.append(card);
    isl.addEventListener('click', e => card._on ? closeCard() : openCard(e.detail === 0));
    document.addEventListener('pointerdown', e => { if (card._on && !e.target.closest('.ncard,.isl,.lwpan')) closeCard(); }); addEventListener('blur', () => closeCard());
    card.addEventListener('focusout', e => { if (e.relatedTarget && !card.contains(e.relatedTarget) && e.relatedTarget !== isl && !e.relatedTarget.closest('.lwpan')) closeCard(); });
  }
  function bar() { // the free part of the menu bar, between the menus and the status icons
    const b = scr.getBoundingClientRect(), k = b.width / scr.clientWidth || 1, l = ($('#mb .menus').getBoundingClientRect().right - b.left) / k + 14, r = ($('#mb .r').getBoundingClientRect().left - b.left) / k - 14, wide = Math.min(280, r - l), size = isl.classList.contains('wide') && wide > 120 ? wide : 50;
    if (r - l < 50) return false;
    const by = $('.nwho small', isl), title = 66 + $('.nwho b', isl).offsetWidth; by.hidden = false; by.hidden = title + 4 + by.offsetWidth > wide; // half an artist's name helps nobody
    const w = size === 50 ? 50 : Math.min(wide, title + (by.hidden ? 10 : 4 + by.offsetWidth)); isl.style.width = w + 'px'; isl.style.left = Math.max(l + w / 2, Math.min(r - w / 2, scr.clientWidth / 2)) + 'px'; return true;
  }
  function tell() { // a new song shows its name for three seconds
    clearTimeout(wideTo); isl.classList.add('wide'); wideTo = setTimeout(() => { isl.classList.remove('wide'); bar(); }, 3200);
  }
  function openCard(keys) {
    clearTimeout(wideTo); isl.classList.remove('wide'); bar(); cardFrom = keys; card.hidden = false; const x = parseFloat(isl.style.left), w = card.offsetWidth; card.style.left = Math.max(10, Math.min(scr.clientWidth - w - 10, x - w / 2)) + 'px';
    paint(card); isl.setAttribute('aria-expanded', 'true'); grow(true); run(); if (keys) $('.npp', card).focus({ preventScroll: true });
  }
  function grow(on) { // it opens out of the pill and folds back into it
    card._on = on; card._a && card._a.cancel(); const w = card.offsetWidth, h = card.offsetHeight, x = parseFloat(isl.style.left) - card.offsetLeft, small = { clipPath: `inset(0 ${w - x - 25}px ${h - 24}px ${x - 25}px round 12px)`, transform: 'translateY(-34px)', opacity: 0 }, big = { clipPath: `inset(-60px -60px -60px -60px round 24px)`, transform: 'none', opacity: 1 }, mid = { clipPath: `inset(0 0 0 0 round 22px)`, transform: 'none', opacity: 1, offset: on ? .96 : .04 };
    const k = still() ? [{ opacity: 0 }, { opacity: 1 }] : [small, mid, big], a = card._a = card.animate(on ? k : k.reverse(), { duration: on ? 380 : 220, easing: on ? 'cubic-bezier(.2,.95,.25,1)' : 'cubic-bezier(.5,0,.6,1)', fill: 'backwards' }); a.onfinish = () => { card._a = null; if (!on) card.hidden = true; };
  }
  function closeCard(back) { if (!card || !card._on) return; const had = card.contains(document.activeElement); isl.setAttribute('aria-expanded', 'false'); grow(false); if (back || had && cardFrom) isl.focus({ preventScroll: true }); }

  // ---------- phone: a mini player beside the last icons, or a bar under an open app ----------
  let mini, small = false;
  function buildMini() {
    mini = surface(el('nmini', `<button class="nopen" aria-label="Open Afterglow"><span class="nart"></span>${WHO}</button>${PP}${NEXT}${btn('full', G.live, 'Live Lyrics', 'nfull')}<button class="nhide sr">Make the player smaller</button><i class="nline" aria-hidden="true"></i>`)); mini.hidden = true; mini.setAttribute('role', 'group'); mini.setAttribute('aria-label', 'Now Playing'); scr.append(mini);
    let y = null, dy = 0, moved = false; const fold = () => { if (!M.playing && M.on) return M.stop(); small = true; place(); };
    mini.addEventListener('pointerdown', e => { y = e.clientY; dy = 0; moved = false; });
    mini.addEventListener('pointermove', e => { if (y == null) return; dy = e.clientY - y; if (!moved && Math.abs(dy) > 8) { moved = true; mini.setPointerCapture(e.pointerId); } if (moved) mini.style.translate = `0 ${(Math.sign(dy) * Math.min(26, Math.abs(dy) * .45)).toFixed(1)}px`; });
    ['pointerup', 'pointercancel'].forEach(n => mini.addEventListener(n, () => { if (y == null) return; y = null; mini.style.translate = ''; if (n !== 'pointerup' || !moved) return; if (dy < -34) small ? (small = false, place()) : DO.open(); else if (dy > 34 && !small) fold(); }));
    mini.addEventListener('click', e => { if (moved) { moved = false; e.stopImmediatePropagation(); e.preventDefault(); return; } if (e.target.closest('.nhide')) return fold(); if (e.target.closest('.nopen')) { if (small) { small = false; place(); } else DO.open(); } }, true);
  }
  function placeMini(on) {
    const app = wm.top(), away = !on || app && small; scr.classList.toggle('mini-app', !!(app && !away)); mini.className = `nmini${app ? ' bar' : small ? ' puck' : ''}`; name($('.nopen', mini), small ? 'Show the player' : `Open Afterglow. ${M.track.title}, ${M.track.artist}`);
    if (!away) {
      Object.assign(mini.style, { width: '', left: '', top: '' });
      if (!app) { // the last row of icons leaves room beside it. When it does not, the gap under the widgets does
        const b = scr.getBoundingClientRect(), all = $$('#folders .fo').filter(x => x.offsetWidth), l = all.at(-1).getBoundingClientRect(), first = all[0].getBoundingClientRect(), W = scr.clientWidth - 14, free = W - (l.right - b.left) - 4, h = 60, svg = $('svg', all.at(-1)).getBoundingClientRect(), beside = free >= (small ? 60 : 230);
        const wide = small ? h : beside ? free : W - 14, wd = $('#widgets').getBoundingClientRect(), top = beside ? svg.top - b.top + (svg.height - h) / 2 : (Math.max(wd.bottom, b.top + 50) + first.top) / 2 - b.top - h / 2;
        Object.assign(mini.style, { width: wide + 'px', left: W - wide + 'px', top: top + 'px' });
      }
      paint(mini);
    }
    show(mini, !away, 'translateY(14px)');
  }

  // ---------- who has the controls ----------
  let had = null, song = null, asked = 0;
  const place = () => { if (!asked) asked = requestAnimationFrame(() => { asked = 0; settle(); }); };
  function settle() {
    if (!wid || !full()) return; const on = M.on && !(intro && intro._on), phone = isPhone(), top = wm.top(), front = !!top && top._id === 'afterglow';
    const w = sizeWidget(on && !phone && !front && M.get('widget') !== 'hidden') && !covered(), i = on && !phone && !front && !w && M.get('island') && bar();
    if (i) { paint(isl); name(isl, `Now Playing: ${M.track.title}, ${M.track.artist}`); if (!had || song !== M.track.id) tell(); } else closeCard();
    show(isl, !!i, 'scale(.7)'); if (i) bar(); had = w ? 'widget' : i ? 'island' : null; song = M.track && M.track.id;
    placeMini(on && phone && !front && !(top && top._id === 'cinema' && !M.playing)); run();
  }

  // ---------- Afterglow in the dock ----------
  let dk, tip;
  function buildDock() {
    dk = $('#dock .dk[data-app=afterglow]'); if (!dk) return; tip = $('.tip', dk); $('.hop', dk).append(el('nart dkart', '', 'span')); dk.append(el('dkeq', EQ, 'span')); dk.prepend(el('dkglow', '', 'i')); surfaces.add(dk);
  }
  function dockIcon() {
    if (!dk) return; const t = M.track, on = M.on && !!t; dk.classList.toggle('music', on); dk.classList.toggle('live', M.playing); dk.classList.toggle('lit', M.playing && M.get('effects')); dk.classList.toggle('arted', on && M.get('dockArt') && !!t.cover);
    if (on) { dk.style.setProperty('--song', t.tint); art($('.dkart', dk), t); } const s = on ? `<span>Afterglow</span><small>${esc(t.title)} · ${esc(t.artist)}</small>` : 'Afterglow'; if (tip._s !== s) { tip._s = s; tip.innerHTML = s; }
  }
  JOS.dockMusic = () => ['-', { label: M.playing ? 'Pause' : 'Play', run: () => M.toggle() }, { label: 'Next song', run: () => M.next() }, { label: 'Previous song', run: () => M.prev() }, '-', { label: 'Favorite', on: M.liked(M.track), run: () => M.like() }, { label: 'Live Lyrics', on: M.live, run: () => live(l => l.toggle()) }, { label: 'Live Lyrics on the whole screen', run: () => live(l => l.open()) },
    { label: 'Artwork on the icon', on: !!M.get('dockArt'), run: () => M.set('dockArt', !M.get('dockArt')) }, { label: 'Player on the desktop', on: M.get('widget') !== 'hidden' && !scr.classList.contains('no-widgets'), run: () => { const off = M.get('widget') === 'hidden' || scr.classList.contains('no-widgets'); if (off) JOS.setWidgets(true); M.set('widget', off ? 'compact' : 'hidden'); } }, ...(wm.wins.afterglow ? ['-'] : [])];

  // ---------- the first visit ----------
  let intro = null, introWait = 0;
  const asks = () => { try { return M.get('intro') == null && !sessionStorage.getItem('osIntro'); } catch (e) { return M.get('intro') == null; } };
  const clear = () => full() && !scr.classList.contains('locked') && $('#boot').classList.contains('done') && !wm.visible().length && $('#spot').hidden && !document.hidden;
  function greet() { if (intro || introWait || !asks() || M.on || !clear()) return; introWait = setTimeout(() => { introWait = 0; if (asks() && !M.on && clear()) buildIntro(); }, 1100); }
  function buildIntro() {
    intro = surface(el('nintro', `<h2 id="niH">What should we listen to?</h2><p>Pick a soundtrack while you explore my world.</p><div class="nsong"><span class="nart"></span><div>${WHO}<div class="nctl">${PREV}${PP}${NEXT}</div></div></div>
      <div class="nfind"><label>${U.search}<input type="search" placeholder="Search songs" aria-label="Search songs" autocomplete="off" spellcheck="false"></label><button class="nb" data-k="shuffle">${G.shuffle}<span>Shuffle</span></button></div><ul class="nhits" hidden></ul><p class="nnone" role="status"></p>
      <div class="nopt"><span>Live Lyrics on the wallpaper</span><button class="switch" role="switch" data-k="words" aria-label="Live Lyrics on the wallpaper" aria-checked="${M.live}"></button></div><div class="nopt"><span>Remember my preference</span><button class="switch" role="switch" data-k="keep" aria-label="Remember my preference" aria-checked="true"></button></div>
      <button class="nb ngo" data-k="go"></button>`, 'section')); intro.setAttribute('aria-labelledby', 'niH'); intro.hidden = true;
    const q = $('[type=search]', intro), hits = $('.nhits', intro), none = $('.nnone', intro); let own = 0; intro._mine = () => own;
    // inside the panel, moving to another song only starts it when music was already playing
    const pick = (n, go = M.playing) => { own = 1; M.pick((M.tracks.indexOf(M.track) + n + M.tracks.length) % M.tracks.length, go); };
    const find = () => { const s = q.value.trim().toLowerCase(), l = s ? M.tracks.filter(t => `${t.title} ${t.artist} ${t.album || ''}`.toLowerCase().includes(s)).slice(0, 3) : []; hits.hidden = !l.length; hits.innerHTML = l.map(t => `<li><button data-id="${esc(t.id)}">${t.cover ? `<img src="${esc(t.cover)}" alt="">` : '<i></i>'}<span class="nwho"><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></span>${U.play}</button></li>`).join(''); put(none, s && !l.length ? 'No song with that name here.' : ''); };
    const choose = id => { const t = M.byId(id); if (!t) return; own = 1; q.value = ''; find(); M.start(t, M.tracks); };
    intro.addEventListener('click', e => {
      const m = e.target.closest('[data-m]'), b = e.target.closest('[data-k],[data-id]'); if (m) { e.stopImmediatePropagation(); own = 1; return m.dataset.m === 'toggle' ? M.toggle() : pick(m.dataset.m === 'next' ? 1 : -1); } if (!b) return; if (b.dataset.id) return choose(b.dataset.id);
      const k = b.dataset.k; if (k === 'go') return leave(true); if (k === 'shuffle') { own = 1; const l = M.tracks.filter(t => t !== M.track); M.shuffle = true; return M.start(l[Math.floor(Math.random() * l.length)] || M.track, M.tracks); }
      const on = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', on); if (k === 'words') M.set(on ? { live: true, effects: true } : { live: false });
    }, true);
    q.addEventListener('input', find); intro.addEventListener('contextmenu', e => e.stopPropagation());
    intro.addEventListener('keydown', e => { const l = [q, ...$$('.nhits button', intro)], i = l.indexOf(document.activeElement); if (i < 0) return; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); l[(i + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length].focus(); } else if (e.key === 'Enter' && e.target === q && l[1]) { e.preventDefault(); choose(l[1].dataset.id); } });
    let y = null; intro.addEventListener('touchstart', e => { y = e.target.closest('input') ? null : e.touches[0].clientY; }, { passive: true }); intro.addEventListener('touchend', e => { if (y != null && isPhone() && e.changedTouches[0].clientY - y > 60) leave(true); });
    $('#windows').before(intro); paint(intro); goLabel(); seat(); show(intro, true, 'translateY(14px) scale(.97)'); run();
  }
  const goLabel = () => { if (intro) put($('.ngo', intro), M.on ? 'Continue' : 'Continue without music'); };
  function seat() { // beside the desktop icons, wherever they stand
    if (!intro) return; const l = $$('#folders .fo').filter(f => f.offsetWidth).map(f => f.offsetLeft).filter(x => x > desk.clientWidth / 2); intro.style.right = isPhone() ? '' : desk.clientWidth - Math.min(desk.clientWidth - 14, ...l) + 14 + 'px';
  }
  function leave(answered) {
    if (!intro || !intro._on) return; const p = intro, inside = p.contains(document.activeElement); try { sessionStorage.setItem('osIntro', '1'); } catch (e) { }
    if (answered && $('[data-k=keep]', p).getAttribute('aria-checked') === 'true') M.set('intro', M.on ? 'music' : 'silence');
    show(p, false); surfaces.delete(p); setTimeout(() => { p.remove(); intro = null; place(); }, 190); if (inside) desk.focus({ preventScroll: true });
  }

  // ---------- together ----------
  addEventListener('DOMContentLoaded', () => {
    buildWidget(); buildIsland(); buildMini(); buildDock(); let was = M.track && M.track.id, on = false;
    const music = () => {
      const id = M.track && M.track.id; if (M.on && !on) small = false; if (intro && intro._on) { M.playing && !intro._mine() ? leave(false) : (paint(intro), goLabel()); }
      surfaces.forEach(r => r !== dk && r !== intro && shown(r) && paint(r)); dockIcon(); run(); if (M.on !== on || id !== was) place(); else if (isPhone() || lyr()) place(); on = M.on; was = id;
    };
    JOS.on('music', music); JOS.on('musicset', () => { surfaces.forEach(r => r !== dk && shown(r) && paint(r)); if (intro) $('[data-k=words]', intro).setAttribute('aria-checked', M.live); dockIcon(); place(); });
    JOS.on('livelook', () => { surfaces.forEach(r => r !== dk && shown(r) && paint(r)); }); JOS.on('musictime', () => surfaces.forEach(r => r !== dk && shown(r) && clock(r))); JOS.on('look', () => { surfaces.forEach(r => r !== dk && paint(r)); run(); });
    JOS.on('wins', () => { if (intro && wm.visible().length) leave(false); place(); greet(); });
    new MutationObserver(() => { const l = scr.classList.contains('locked'); mini.inert = l; if (l) closeCard(); place(); surfaces.forEach(r => r !== dk && shown(r) && paint(r)); greet(); }).observe(scr, { attributes: true, attributeFilter: ['class'] });
    addEventListener('resize', () => { closeCard(); place(); seat(); }); document.addEventListener('visibilitychange', () => { run(); greet(); }); addEventListener('desk:entered', () => setTimeout(() => { place(); greet(); }, 900));
    // Esc closes what is on top: menus and search first (os.js), then these, then windows
    addEventListener('keydown', e => { if (e.key !== 'Escape' || !$('#spot').hidden || !$('#ctx').hidden || $('.mm.open') || wm.switching) return; if (card._on) { e.stopImmediatePropagation(); closeCard(true); } else if (intro && intro._on && !wm.top()) { e.stopImmediatePropagation(); const q = $('[type=search]', intro); q.value && document.activeElement === q ? (q.value = '', q.dispatchEvent(new Event('input'))) : leave(true); } }, true);
    dockIcon(); place(); greet();
  });
})();
