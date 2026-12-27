// The desk controller. Works with no WebGL at all: it shows a poster (a render of the 3D scene),
// pins the live OS (#screen) onto the monitor in it, and swaps in assets/desk3d.js when that is ready.
// Contract: docs/ARCHITECTURE.md. Notes: docs/DESK.md.
(() => {
  const root = document.documentElement, body = document.body, $ = id => document.getElementById(id);
  const stage = $('deskStage'), scr = $('screen'), ui = $('deskUi');
  const params = new URLSearchParams(location.search);
  const store = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const reduced = () => store('osMotion') === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fire = n => dispatchEvent(new CustomEvent(n));

  // ---------- framing, shared with desk3d.js ----------
  // Each view is composed for one aspect ratio and then cropped like object-fit: cover, so the poster and the
  // WebGL scene always line up. `far` is where the intro starts (and what the poster shows), `near` is where it rests.
  const MON = { w: .84, h: .525, x: 0, y: 1.185, z: -.3 };
  const VIEWS = {
    land: { aspect: 16 / 9, fov: 31, far: { pos: [.15, 1.45, 2.62], look: [.01, 1.075, -.3] }, near: { pos: [0, 1.36, 2.14], look: [0, 1.085, -.3] } },
    port: { aspect: .5, fov: 35, far: { pos: [.06, 1.82, 3.05], look: [0, 1.04, -.2] }, near: { pos: [0, 1.76, 2.72], look: [0, 1.045, -.2] } }
  };
  const viewName = () => innerWidth / innerHeight < .85 ? 'port' : 'land';
  const vfov = v => { const a = innerWidth / innerHeight, t = Math.tan(v.fov * Math.PI / 360); return 2 * Math.atan(a > v.aspect ? t * v.aspect / a : t); };

  const sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(...a); return a.map(x => x / l); };
  const CORNERS = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, y]) => [MON.x + x * MON.w / 2, MON.y + y * MON.h / 2, MON.z]);
  function project(pose, fov) {
    const z = norm(sub(pose.pos, pose.look)), x = norm(cross([0, 1, 0], z)), y = cross(z, x), f = 1 / Math.tan(fov / 2), a = innerWidth / innerHeight;
    return CORNERS.flatMap(c => { const d = sub(c, pose.pos), w = -dot(d, z); return [(dot(d, x) * f / a / w + 1) / 2 * innerWidth, (1 - dot(d, y) * f / w) / 2 * innerHeight]; });
  }

  // ---------- pinning ----------
  let SW = 1440, SH = 900;
  function layout() { // sized so that the OS is at exactly 1:1 when the monitor covers the window: text stays crisp
    if (innerWidth <= 760) { SW = 800; SH = 500; }
    else if (innerWidth / innerHeight > 1.6) { SW = innerWidth; SH = Math.round(innerWidth / 1.6); }
    else { SH = innerHeight; SW = Math.round(innerHeight * 1.6); }
    scr.style.width = SW + 'px'; scr.style.height = SH + 'px';
  }
  const pin = quad => { scr.style.transform = matrix3d(SW, SH, quad); };

  // ---------- poster mode ----------
  let zoom = 1, anim = 0;
  function drawPoster() { // scales poster and screen together about the centre of the monitor
    const q = project(VIEWS[viewName()].far, vfov(VIEWS[viewName()]));
    const cx = (q[0] + q[2] + q[4] + q[6]) / 4, cy = (q[1] + q[3] + q[5] + q[7]) / 4;
    const k = (zoom - 1) / Math.max(.001, coverZoom(q) - 1), tx = cx + (innerWidth / 2 - cx) * Math.max(0, k), ty = cy + (innerHeight / 2 - cy) * Math.max(0, k);
    const map = (x, y) => [tx + (x - cx) * zoom, ty + (y - cy) * zoom], o = map(0, 0);
    stage.style.transform = zoom === 1 ? '' : `translate(${o[0]}px,${o[1]}px) scale(${zoom})`;
    pin([0, 2, 4, 6].flatMap(i => map(q[i], q[i + 1])));
  }
  const coverZoom = q => Math.max(innerWidth / Math.min(q[2] - q[0], q[6] - q[4]), innerHeight / Math.min(q[5] - q[1], q[7] - q[3])) * 1.01;
  const restZoom = () => { const v = VIEWS[viewName()]; return (v.far.pos[2] - MON.z) / (v.near.pos[2] - MON.z); };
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

  // ---------- state ----------
  let state = 'desk', gl = null, loading = false, settled = false;
  const busy = on => root.classList.toggle('desk-busy', on);

  function goFull() {
    const pinned = state === 'flying';
    state = 'full'; gl && gl.pause();
    cancelAnimationFrame(anim); zoom = restZoom(); stage.style.transform = ''; scr.style.transform = '';
    body.classList.add('full'); scr.inert = false;
    if (pinned && !reduced()) { scr.classList.add('desk-in'); setTimeout(() => scr.classList.remove('desk-in'), 520); }
    busy(false); fire('desk:entered');
  }
  function enter() {
    if (state !== 'desk') return;
    state = 'flying'; busy(true);
    if (gl) return gl.fly(true, goFull);
    const q = project(VIEWS[viewName()].far, vfov(VIEWS[viewName()]));
    posterTo(coverZoom(q), 1250, io, goFull);
  }
  function skip() { if (state !== 'full') { goFull(); } }
  function leave() {
    if (state !== 'full') return;
    state = 'flying'; busy(true); layout();
    body.classList.remove('full'); scr.inert = true;
    const done = () => { state = 'desk'; busy(false); $('deskEnter').focus({ preventScroll: true }); };
    if (gl) gl.fly(false, done);
    else { zoom = coverZoom(project(VIEWS[viewName()].far, vfov(VIEWS[viewName()]))); posterTo(restZoom(), 1250, io, done); load(); }
    fire('desk:left');
  }
  // no WebGL (or not wanted): the poster is the desk, with a slow push towards the monitor
  function settle() { if (!settled && state === 'desk') { settled = true; posterTo(restZoom(), 2200, out); } }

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
      const g = await m.create({ stage, MON, VIEWS, viewName, vfov, pin, reduced, quality: quality(), poster: () => settled, onLost: drop, cancelled: () => state === 'full' });
      gl = g;
      if (state === 'desk') { cancelAnimationFrame(anim); stage.style.transform = ''; g.start(settled || zoom > 1.001); root.classList.add('desk-live'); }
      else if (state === 'full') { root.classList.add('desk-live'); g.pause(); }
      else { gl = null; pending = g; } // mid-flight on the poster: take over next time
    } catch (e) { if (e && e.message !== 'cancelled') console.info('Desk: staying on the still image.', e && e.message || e); settle(); }
    loading = false;
  }
  let pending = null;
  addEventListener('desk:entered', () => { if (pending) { gl = pending; pending = null; root.classList.add('desk-live'); gl.pause(); } });
  function drop(why) { // context lost or far too slow: back to the poster, same framing
    if (!gl) return;
    console.info('Desk: back to the still image.', why || '');
    const g = gl; gl = null; g.pause(); root.classList.remove('desk-live'); setTimeout(() => g.dispose(), 800);
    zoom = restZoom(); settled = true;
    if (state === 'desk') drawPoster(); else if (state === 'flying') goFull();
  }

  window.__desk = {
    get full() { return state === 'full'; },
    enter, leave, skip,
    setQuality(q) {
      try { localStorage.setItem('osQuality', q); } catch (e) { }
      if (gl) { if (q === 'auto' && !wanted()) drop('quality auto'); else gl.quality(q); }
    },
    shot: (...a) => gl.shot(...a), // used by export-poster.mjs
    get info() { return gl ? gl.info() : { mode: 'poster' }; }
  };

  // ---------- input ----------
  $('room').addEventListener('click', e => { if (state === 'desk' && !e.target.closest('#deskUi')) { e.preventDefault(); e.stopPropagation(); enter(); } }, true);
  $('deskEnter').addEventListener('click', enter);
  $('deskSkip').addEventListener('click', skip);
  // at the desk the OS must not see the keyboard; Enter logs in unless a control has focus
  addEventListener('keydown', e => {
    if (state === 'full') return;
    e.stopImmediatePropagation();
    if (e.key === 'Enter' && !e.target.closest('a,button')) { e.preventDefault(); enter(); }
  }, true);
  addEventListener('resize', () => { if (state === 'full') return; layout(); if (gl) gl.resize(); else drawPoster(); });

  // ---------- go ----------
  if (params.has('open')) { state = 'full'; goFull(); }
  else { scr.inert = true; layout(); drawPoster(); load(); }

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
