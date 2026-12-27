// The desk controller. Works with no WebGL at all: it shows a poster (a render of the 3D scene),
// pins the live OS (#screen) onto the monitor in it, and swaps in assets/desk3d.js when that is ready.
// It also owns what can be clicked. Contract: docs/ARCHITECTURE.md. Notes: docs/DESK.md.
(() => {
  const root = document.documentElement, body = document.body, $ = id => document.getElementById(id);
  const stage = $('deskStage'), scr = $('screen'), room = $('room'), nav = $('deskNav'), menu = $('deskMenu'), menuBtn = $('deskMenuBtn'), panel = $('deskInside'), tip = $('deskTip');
  const params = new URLSearchParams(location.search);
  const store = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const save = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
  const reduced = () => store('osMotion') === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fire = (n, detail) => dispatchEvent(new CustomEvent(n, { detail }));

  // ---------- framing, shared with desk3d.js ----------
  // Each view is composed for one aspect ratio and then cropped like object-fit: cover, so the poster and the
  // WebGL scene always line up. `far` is where the intro starts (and what the poster shows), `near` is where it rests.
  const MON = { w: .84, h: .525, x: 0, y: 1.185, z: -.3 }, DY = .74;
  const VIEWS = {
    land: { aspect: 16 / 9, fov: 31, far: { pos: [.5, 1.5, 2.8], look: [.03, 1.09, -.3] }, near: { pos: [0, 1.39, 2.42], look: [.015, 1.1, -.3] } },
    port: { aspect: .5, fov: 35, far: { pos: [.06, 1.82, 3.05], look: [0, 1.09, -.2] }, near: { pos: [0, 1.76, 2.72], look: [0, 1.09, -.2] } }
  };
  // Where things stand: [x, y, z, turn, scale]. Leave one out and it is not in that view.
  const PLACES = {
    land: {
      lamp: [-.9, DY, -.43, 1], headphones: [-.57, DY, -.33, .4], photo: [-.77, DY, -.02, .42], mug: [-.42, DY, .09, -.7], plant: [.5, DY, -.42, .6], notebook: [.7, DY, .2, -.2], tower: [.79, DY, -.27, .7],
      sign: [-.6, 1.63, -.77], shelf: [.96, 1.48, -.69], books: [.555, 1.492, -.69], clapper: [.92, 1.492, -.69, -.08], cine: [1.09, 1.494, -.68, -.45], branch: [1.27, 1.492, -.68]
    },
    port: { lamp: [-.5, DY, -.5, 1], mug: [-.33, DY, -.05, -.7], plant: [.36, DY, -.16, .6], sign: [0, 1.9, -.77, 0, .9], shelf: [0, 1.6, -.69], books: [-.33, 1.612, -.69], clapper: [.05, 1.612, -.69, -.08, .86], branch: [.28, 1.612, -.68, 0, .8], tower: [.8, DY, -.27, .7] }
  };
  // What the pointer can hit: [cx, cy, cz, w, h, d] in the object's own space. `stats()` in desk3d.js measures them.
  const BOXES = {
    headphones: [[0, .143, 0, .2, .286, .134]], clapper: [[0, .11, 0, .216, .221, .016]], cine: [[0, .074, .018, .08, .152, .139]], books: [[.108, .11, .004, .216, .223, .153]], photo: [[0, .08, -.01, .127, .161, .05]],
    notebook: [[0, .009, 0, .258, .018, .186]], lamp: [[0, .02, 0, .17, .04, .17], [-.002, .54, -.09, .16, .2, .26], [0, .3, .1, .06, .52, .24]], tower: [[0, .237, 0, .233, .475, .42]], power: [[-.066, .474, .184, .022, .006, .022]]
  };
  const ITEMS = [
    { id: 'headphones', label: 'Afterglow, my music player', open: 'open:afterglow' },
    { id: 'clapper', also: 'cine', label: 'My film library', open: 'open:cinema' },
    { id: 'books', label: 'Education and experience', open: 'about:education' },
    { id: 'photo', label: 'About me', open: 'about:profile' },
    { id: 'notebook', label: 'Notes', open: 'open:notes' },
    { id: 'lamp', label: () => lampOn ? 'Turn the lamp off' : 'Turn the lamp on', run: () => setLamp(!lampOn) },
    { id: 'power', label: 'Restart the PC', run: restart },
    { id: 'tower', label: 'Look inside the PC', run: () => inspect(true) }
  ];
  const nameOf = i => typeof i.label === 'function' ? i.label() : i.label;

  const viewName = () => innerWidth / innerHeight < .85 ? 'port' : 'land';
  const vfov = v => { const a = innerWidth / innerHeight, t = Math.tan(v.fov * Math.PI / 360); return 2 * Math.atan(a > v.aspect ? t * v.aspect / a : t); };
  const sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(...a); return a.map(x => x / l); };
  const CORNERS = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, y]) => [MON.x + x * MON.w / 2, MON.y + y * MON.h / 2, MON.z]);
  function project(points) { // world to window, as the poster sees it
    const v = VIEWS[viewName()], pose = v.far, z = norm(sub(pose.pos, pose.look)), x = norm(cross([0, 1, 0], z)), y = cross(z, x), f = 1 / Math.tan(vfov(v) / 2), a = innerWidth / innerHeight;
    return points.map(c => { const d = sub(c, pose.pos), w = -dot(d, z); return [(dot(d, x) * f / a / w + 1) / 2 * innerWidth, (1 - dot(d, y) * f / w) / 2 * innerHeight, w]; });
  }
  const quad = () => project(CORNERS).flatMap(p => [p[0], p[1]]);

  // ---------- pinning ----------
  let SW = 1440, SH = 900;
  function layout() { // sized so that the OS is at exactly 1:1 when the monitor covers the window: text stays crisp
    if (innerWidth <= 760) { SW = 800; SH = 500; }
    else if (innerWidth / innerHeight > 1.6) { SW = innerWidth; SH = Math.round(innerWidth / 1.6); }
    else { SH = innerHeight; SW = Math.round(innerHeight * 1.6); }
    scr.style.width = SW + 'px'; scr.style.height = SH + 'px';
  }
  const pin = q => { scr.style.visibility = q ? '' : 'hidden'; if (q) scr.style.transform = matrix3d(SW, SH, q); }; // null: the monitor is behind the camera

  // ---------- poster mode ----------
  let zoom = 1, anim = 0, posterMap = (x, y) => [x, y];
  function drawPoster() { // scales poster and screen together about the centre of the monitor
    const q = quad(), cx = (q[0] + q[2] + q[4] + q[6]) / 4, cy = (q[1] + q[3] + q[5] + q[7]) / 4;
    const k = (zoom - 1) / Math.max(.001, coverZoom(q) - 1), tx = cx + (innerWidth / 2 - cx) * Math.max(0, k), ty = cy + (innerHeight / 2 - cy) * Math.max(0, k);
    posterMap = (x, y) => [tx + (x - cx) * zoom, ty + (y - cy) * zoom]; const o = posterMap(0, 0);
    stage.style.transform = zoom === 1 ? '' : `translate(${o[0]}px,${o[1]}px) scale(${zoom})`;
    pin([0, 2, 4, 6].flatMap(i => posterMap(q[i], q[i + 1])));
  }
  const coverZoom = q => Math.max(innerWidth / Math.min(q[2] - q[0], q[6] - q[4]), innerHeight / Math.min(q[5] - q[1], q[7] - q[3])) * 1.03;
  const restZoom = () => viewName() === 'port' ? 1.08 : 1.06;
  const io = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, out = t => 1 - Math.pow(1 - t, 3);
  function posterTo(to, ms, ease, done) {
    cancelAnimationFrame(anim);
    const from = zoom, t0 = performance.now(); ms = reduced() ? 0 : ms;
    const step = t => {
      const k = ms ? Math.min(1, Math.max(0, (t - t0) / ms)) : 1;
      zoom = from + (to - from) * ease(k); drawPoster();
      if (k < 1) anim = requestAnimationFrame(step); else done && done();
    };
    step(t0);
  }
  // other renders of the same room, loaded when they are first needed: the lamp off, and the PC up close
  const stills = {};
  function still(kind, on, into = stage) {
    let el = stills[kind];
    if (on && !el) {
      el = stills[kind] = document.createElement('picture'); el.className = 'desk-still'; const src = v => `assets/desk/poster-${v}-${kind}.webp`;
      el.innerHTML = `<source media="(max-aspect-ratio: 85/100)" srcset="${src('port')}"><img src="${src('land')}" alt="" draggable="false">`;
      const img = el.lastChild; img.onload = () => { el.dataset.ready = ''; el.classList.toggle('on', el._on); }; into.append(el);
    }
    if (el) { el._on = on; el.classList.toggle('on', on && 'ready' in el.dataset); }
  }

  // ---------- state ----------
  // desk, flying (a camera move is running), inside (close to the PC), full (in the OS)
  let state = 'desk', gl = null, loading = false, settled = false, opening = null;
  const busy = on => { root.classList.toggle('desk-busy', on); if (on) { point(null); toggleMenu(false); } };

  function goFull() {
    const pinned = state === 'flying';
    state = 'full'; point(null); toggleMenu(false); if (gl) gl.pause(); finishRestart();
    cancelAnimationFrame(anim); zoom = restZoom(); stage.style.transform = ''; scr.style.transform = ''; scr.style.visibility = ''; still('pc', false); showInside(false);
    body.classList.add('full'); scr.inert = false;
    if (pinned && !reduced()) { scr.classList.add('desk-in'); setTimeout(() => scr.classList.remove('desk-in'), 520); }
    busy(false); const open = opening; opening = null; fire('desk:entered', { open });
  }
  function enter(o) {
    if (state !== 'desk' && state !== 'inside') return;
    opening = o && o.open || null; still('pc', false); showInside(false); state = 'flying'; busy(true);
    if (gl) return gl.fly(true, goFull);
    posterTo(coverZoom(quad()), 1250, io, goFull);
  }
  function skip() { if (state !== 'full') { opening = null; goFull(); } }
  function leave() {
    if (state !== 'full') return;
    state = 'flying'; busy(true); layout();
    body.classList.remove('full'); scr.inert = true;
    const done = () => { state = 'desk'; busy(false); $('deskEnter').focus({ preventScroll: true }); };
    if (gl) gl.fly(false, done);
    else { zoom = coverZoom(quad()); posterTo(restZoom(), 1250, io, done); load(); }
    fire('desk:left');
  }
  // no WebGL (or not wanted): the poster is the desk, with a slow push towards the monitor
  function settle() { if (!settled && state === 'desk') { settled = true; posterTo(restZoom(), 2200, out); } }

  // ---------- things you can do at the desk ----------
  let lampOn = store('deskLamp') !== 'off', restarting = 0;
  function setLamp(on) { lampOn = on; save('deskLamp', on ? 'on' : 'off'); if (gl) gl.lamp(on); still('off', !on); label(); }
  const osPower = on => window.__os && window.__os.power && window.__os.power(on);
  function restart() { // off, a breath, then fans, light and the boot screen in that order
    if (restarting) return;
    const q = reduced(); osPower(false); if (gl) gl.power(false);
    restarting = setTimeout(() => { if (gl) gl.power(true); restarting = setTimeout(() => { restarting = 0; osPower(true); }, q ? 0 : 650); }, q ? 250 : 1500);
  }
  function finishRestart() { if (!restarting) return; clearTimeout(restarting); restarting = 0; if (gl) gl.power(true); osPower(true); }
  function showInside(on) { panel.hidden = !on; nav.hidden = on; root.classList.toggle('desk-inside', on); }
  function inspect(on) {
    if (state !== (on ? 'desk' : 'inside')) return;
    const done = () => { state = on ? 'inside' : 'desk'; busy(false); (on ? $('deskBack') : menuBtn).focus({ preventScroll: true }); };
    state = 'flying'; busy(true); showInside(on); spots = null;
    if (gl) return gl.inspect(on, done);
    still('pc', on, room); setTimeout(done, reduced() ? 0 : 450);
  }

  // ---------- pointing at things ----------
  let spots = null, hot = null;
  const world = (id, b) => { // the eight corners of an object's box
    const p = PLACES[viewName()][id]; if (!p) return null;
    const c = Math.cos(p[3] || 0), s = Math.sin(p[3] || 0), k = p[4] || 1;
    return [-1, 1].flatMap(i => [-1, 1].flatMap(j => [-1, 1].map(l => { const x = (b[0] + i * b[3] / 2) * k, y = (b[1] + j * b[4] / 2) * k, z = (b[2] + l * b[5] / 2) * k; return [p[0] + x * c + z * s, p[1] + y, p[2] - x * s + z * c]; })));
  };
  function getSpots() {
    if (spots) return spots;
    if (state === 'inside') return spots = gl ? gl.parts().map(p => ({ part: p.label, label: p.label, boxes: [p.box] })) : [];
    return spots = ITEMS.map(i => ({ ...i, item: i, boxes: [i.id, i.also].filter(Boolean).flatMap(id => (BOXES[id] || []).map(b => world(id === 'power' ? 'tower' : id, b))).filter(Boolean) })).filter(i => i.boxes.length);
  }
  const seen = box => gl ? box.map(gl.project) : project(box).map(p => [...posterMap(p[0], p[1]), p[2]]);
  function hull(pts) { const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = l => { const h = []; for (const q of l) { while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; }; return [...half(p), ...half(p.reverse())]; }
  const area = h => Math.abs(h.reduce((s, p, i) => { const q = h[(i + 1) % h.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
  const within = (h, x, y) => h.every((p, i) => { const q = h[(i + 1) % h.length]; return (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]) >= 0; });
  function pick(x, y) { // the nearest thing under the pointer wins
    let best = null, near = Infinity;
    for (const s of getSpots()) for (const b of s.boxes) {
      const p = seen(b); if (p.some(c => c[2] < .05)) continue;
      const h = hull(p), z = s.part ? area(h) : p.reduce((t, c) => t + c[2], 0) / 8; if (s.id === 'power') { const cx = p.reduce((t, c) => t + c[0], 0) / 8, cy = p.reduce((t, c) => t + c[1], 0) / 8, r = Math.max(15, Math.sqrt(area(h)) * .6); if (Math.hypot(x - cx, y - cy) < r) return s; continue; }
      if (z < near && within(h, x, y)) { best = s; near = z; } // parts of the PC overlap in depth: there the smallest wins
    }
    return best;
  }
  const onScreen = (x, y) => { const h = hull(CORNERS.map(c => seen([c])[0])); return state === 'desk' && h.length > 2 && within(h, x, y); };
  function point(s) {
    const k = s && (s.part || s.id) || null; if (k === hot) return; hot = k;
    room.classList.toggle('desk-hot', !!s && !s.part); tip.classList.toggle('on', !!s); if (s) tip.textContent = nameOf(s);
    if (gl) gl.cue(s && s.boxes && s.boxes[0] || null, !!(s && s.part));
  }
  function run(i) { if (i.run) i.run(); else enter({ open: i.open }); }

  // ---------- the menu: the same things by keyboard and touch ----------
  ITEMS.forEach(i => {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.item = i.id; i.button = b; menu.append(b);
    b.addEventListener('click', () => { const stay = i.id === 'lamp' || i.id === 'power'; if (!stay) toggleMenu(false); run(i); });
    const light = on => { if (!gl || state !== 'desk') return; const s = getSpots().find(s => s.id === i.id); gl.cue(on && s ? s.boxes[0] : null); };
    b.addEventListener('focus', () => light(true)); b.addEventListener('blur', () => light(false)); b.addEventListener('pointerenter', () => light(true)); b.addEventListener('pointerleave', () => light(false));
  });
  function label() { ITEMS.forEach(i => { i.button.textContent = nameOf(i); }); if (hot) { const s = getSpots().find(s => s.id === hot); if (s) tip.textContent = nameOf(s); } }
  function toggleMenu(on, back) { if (menu.hidden === !on) return; menu.hidden = !on; menuBtn.setAttribute('aria-expanded', on); if (on) { point(null); menu.firstChild.focus({ preventScroll: true }); } else if (back) menuBtn.focus({ preventScroll: true }); }

  // ---------- WebGL ----------
  const quality = () => store('osQuality') || 'auto';
  // phones keep the poster unless a quality is picked in Settings: it looks the same and costs no battery
  const wanted = () => quality() !== 'auto' || !(innerWidth <= 760 || (matchMedia('(pointer: coarse)').matches && innerWidth < 1100) || (navigator.connection && navigator.connection.saveData));
  async function load() {
    if (gl || loading) return;
    if (!wanted() || !window.WebGL2RenderingContext) return settle();
    loading = true;
    try {
      const m = await import(new URL('assets/desk3d.js', document.baseURI).href);
      const g = await m.create({ stage, MON, VIEWS, PLACES, viewName, vfov, pin, reduced, lamp: () => lampOn, quality: quality(), onLost: drop, cancelled: () => state === 'full' });
      g.lamp(lampOn);
      if (state === 'desk') { gl = g; cancelAnimationFrame(anim); stage.style.transform = ''; g.start(settled || zoom > 1.001); root.classList.add('desk-live'); }
      else if (state === 'full') { gl = g; root.classList.add('desk-live'); g.pause(); }
      else pending = g; // mid-flight on the poster: take over next time
    } catch (e) { if (e && e.message !== 'cancelled') console.info('Desk: staying on the still image.', e && e.message || e); settle(); }
    loading = false;
  }
  let pending = null;
  addEventListener('desk:entered', () => { if (pending) { gl = pending; pending = null; root.classList.add('desk-live'); gl.pause(); } });
  function drop(why) { // context lost or far too slow: back to the poster, same framing
    if (!gl) return;
    console.info('Desk: back to the still image.', why || '');
    const g = gl; gl = null; g.pause(); root.classList.remove('desk-live'); setTimeout(() => g.dispose(), 800);
    zoom = restZoom(); settled = true; spots = null;
    if (state === 'desk') drawPoster(); else if (state === 'inside') { drawPoster(); still('pc', true, room); }
    else if (state === 'flying') { if (panel.hidden && opening === null && !root.classList.contains('desk-inside')) goFull(); else { drawPoster(); state = panel.hidden ? 'desk' : 'inside'; if (!panel.hidden) still('pc', true, room); busy(false); } }
  }

  window.__desk = {
    get full() { return state === 'full'; },
    enter, leave, skip, restart, setLamp,
    get lamp() { return lampOn; },
    setQuality(q) {
      save('osQuality', q);
      if (gl) { if (q === 'auto' && !wanted()) drop('quality auto'); else gl.quality(q); }
    },
    shot: (...a) => gl.shot(...a), stats: () => gl.stats(), // used by export-poster.mjs and while editing the scene
    get info() { return gl ? gl.info() : { mode: 'poster' }; }
  };

  // ---------- input ----------
  const ours = e => e.target.closest('#deskUi');
  room.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' || (state !== 'desk' && state !== 'inside')) return;
    if (ours(e)) return point(null);
    const s = pick(e.clientX, e.clientY) || (onScreen(e.clientX, e.clientY) ? { id: 'monitor', label: 'Log in' } : null); point(s);
    if (s) { const w = tip.offsetWidth, x = Math.min(innerWidth - w - 12, e.clientX + 16), y = e.clientY + 22 > innerHeight - 90 ? e.clientY - 46 : e.clientY + 22; tip.style.transform = `translate(${x}px,${y}px)`; }
  }, { passive: true });
  document.addEventListener('pointerleave', () => point(null));
  room.addEventListener('click', e => {
    if (state === 'full' || ours(e)) return;
    e.preventDefault(); e.stopPropagation();
    if (!menu.hidden) return toggleMenu(false);
    if (state === 'inside') { const s = pick(e.clientX, e.clientY); if (s && s.part === 'Power button') restart(); else if (s) { point(null); point(s); tip.style.transform = `translate(${Math.min(innerWidth - tip.offsetWidth - 12, e.clientX + 12)}px,${e.clientY - 44}px)`; } else inspect(false); return; }
    if (state !== 'desk') return;
    const s = pick(e.clientX, e.clientY); if (s) run(s.item); else if (onScreen(e.clientX, e.clientY)) enter();
  }, true);
  $('deskEnter').addEventListener('click', () => enter());
  $('deskSkip').addEventListener('click', skip);
  $('deskBack').addEventListener('click', () => inspect(false));
  menuBtn.addEventListener('click', () => toggleMenu(menu.hidden));
  $('deskUi').addEventListener('focusout', e => { if (!menu.hidden && e.relatedTarget && !e.relatedTarget.closest('#deskMenu,#deskMenuBtn')) toggleMenu(false); });
  // at the desk the OS must not see the keyboard: Enter or Space logs in unless a control has focus, other keys only move the keyboard
  addEventListener('keydown', e => {
    if (state === 'full') return;
    e.stopImmediatePropagation();
    const control = e.target.closest && e.target.closest('a,button');
    if (gl && !e.repeat && state === 'desk') gl.key(e.code);
    if (e.key === 'Escape') { if (!menu.hidden) toggleMenu(false, true); else if (state === 'inside') inspect(false); return; }
    if (control && !menu.hidden && menu.contains(control) && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); const l = [...menu.children], i = l.indexOf(control); l[(i + (e.key === 'ArrowDown' ? 1 : l.length - 1)) % l.length].focus(); return; }
    if ((e.key === 'Enter' || e.key === ' ') && !control && state === 'desk' && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); enter(); }
  }, true);
  addEventListener('resize', () => { spots = null; if (state === 'full') return; layout(); if (gl) gl.resize(); else drawPoster(); });

  // ---------- go ----------
  label();
  if (params.has('open')) { state = 'full'; goFull(); }
  else { scr.inert = true; layout(); drawPoster(); if (!lampOn) still('off', true); load(); }

  // CSS matrix3d that maps a w by h box onto 4 screen points (tl, tr, bl, br)
  function matrix3d(w, h, d) {
    const adj = m => [m[4] * m[8] - m[5] * m[7], m[2] * m[7] - m[1] * m[8], m[1] * m[5] - m[2] * m[4], m[5] * m[6] - m[3] * m[8], m[0] * m[8] - m[2] * m[6], m[2] * m[3] - m[0] * m[5], m[3] * m[7] - m[4] * m[6], m[1] * m[6] - m[0] * m[7], m[0] * m[4] - m[1] * m[3]];
    const mm = (a, b) => { const c = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { let s = 0; for (let k = 0; k < 3; k++) s += a[3 * i + k] * b[3 * k + j]; c[3 * i + j] = s; } return c; };
    const mv = (m, x) => [m[0] * x[0] + m[1] * x[1] + m[2] * x[2], m[3] * x[0] + m[4] * x[1] + m[5] * x[2], m[6] * x[0] + m[7] * x[1] + m[8] * x[2]];
    const basis = p => { const m = [p[0], p[2], p[4], p[1], p[3], p[5], 1, 1, 1], v = mv(adj(m), [p[6], p[7], 1]); return mm(m, [v[0], 0, 0, 0, v[1], 0, 0, 0, v[2]]); };
    const t = mm(basis(d), adj(basis([0, 0, w, 0, 0, h, w, h])));
    for (let i = 0; i < 9; i++) t[i] /= t[8];
    return `matrix3d(${t[0]},${t[3]},0,${t[6]},${t[1]},${t[4]},0,${t[7]},0,0,1,0,${t[2]},${t[5]},0,${t[8]})`;
  }
})();
