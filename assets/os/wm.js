// Joelito OS core: helpers, preferences and the window manager (focus, drag, resize, snap, switcher, session, phone navigation).
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const root = document.documentElement, scr = $('#screen'), desk = $('#desk'), layer = $('#windows');
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  const pref = {
    get(k, d) { try { return localStorage.getItem(k) ?? d; } catch (e) { return d; } },
    set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { } }
  };
  const calm = () => mq.matches || root.classList.contains('calm');
  const gentle = () => root.classList.contains('gentle'); // Settings, animation intensity: fades only
  const isPhone = () => scr.clientWidth <= 760; // the OS adapts to its own size, not the browser's
  const I = window.OSICONS;
  // line icons only the shell uses. icons.js wins when it has one of the same name
  const line = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const split = x => line(`<rect x="4" y="5.500" width="16" height="13" rx="2"/><path d="M12 5.500v13"/><path d="M${x} 6.300h6.400v11.400H${x}z" fill="currentColor" stroke="none" opacity=".4"/>`);
  const quarter = (x, y) => line(`<rect x="4" y="5.500" width="16" height="13" rx="2"/><path d="M${x} ${y}h6.400v5.200H${x}z" fill="currentColor" stroke="none" opacity=".45"/>`);
  const own = {
    unmax: line('<path d="M9.500 9.500v-1A1.500 1.500 0 0 1 11 7h4.500A1.500 1.500 0 0 1 17 8.500V13a1.500 1.500 0 0 1-1.500 1.500h-1"/><rect x="7" y="9.500" width="7.500" height="7.500" rx="1.500"/>'),
    left: split(4.8), right: split(12.8), tl: quarter(4.8, 6.3), tr: quarter(12.8, 6.3), bl: quarter(4.8, 12.5), br: quarter(12.8, 12.5),
    check: line('<path d="m5.500 12.500 4.500 4.500 8.500-10"/>'), stack: line('<rect x="4.500" y="8.500" width="11" height="11" rx="2.500"/><path d="M8.500 5.800a2 2 0 0 1 1.700-1.300h6.300a3 3 0 0 1 3 3v6.300a2 2 0 0 1-1.300 1.700"/>'),
    sun: line('<circle cx="12" cy="12" r="3.700"/><path d="M12 4v1.500M12 18.500V20M4 12h1.500M18.500 12H20M6.300 6.300l1.100 1.100M16.600 16.600l1.100 1.100M6.300 17.700l1.100-1.100M16.600 7.400l1.100-1.100"/>'), moon: line('<path d="M19 14.200A7.500 7.500 0 0 1 9.800 5 7.500 7.500 0 1 0 19 14.200z"/>'),
    image: line('<rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="10" r="1.500"/><path d="m4.500 17 5-4.500 3 2.500 3-3 4 4"/>'), motion: line('<path d="M4 8.500h8M4 12h5.500M4 15.500h8"/><circle cx="16.500" cy="12" r="3.500"/>'),
    deskset: line('<rect x="5" y="4.500" width="14" height="9.500" rx="1.500"/><path d="M12 14v3M3.500 17.500h17M6 17.500V20M18 17.500V20"/>'), layout: line('<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M8 15.500h8M4 8.500h16"/>'), reset: line('<path d="M5 11.500A7 7 0 1 1 7 17M5 5v6.500h6.500"/>')
  };
  for (const k in own) I.ui[k] ||= own[k];
  const JOS = window.JOS = { $, $$, esc, root, scr, desk, pref, calm, gentle, isPhone, I, apps: {}, sound() { } };

  const clamp = (v, a, b) => Math.min(Math.max(v, a), Math.max(a, b));
  const wins = {}; let z = 10, opened = 0;
  const area = () => ({ W: layer.clientWidth, H: layer.clientHeight });
  const all = () => Object.values(wins).filter(w => !w._gone).sort((a, b) => b._z - a._z); // front to back, minimized ones too
  const visible = () => all().filter(w => !w.hidden);
  const top = () => visible()[0];
  const dockIcon = id => { const d = $(`#dock [data-app="${id}"]`); return d && d.offsetWidth ? d : null; };
  const changed = () => { JOS.emit && JOS.emit('wins'); saveSoon(); };

  // ---------- phone navigation: every app or detail view is one step of browser history ----------
  let depth = 0, unwinding = false;
  const step = () => { if (isPhone()) { depth++; history.pushState({ os: depth }, ''); } };
  const goBack = () => { const w = top(); if (!w) return; if (w._back && w._back()) return; isPhone() ? put(w) : close(w); };
  const back = () => depth > 0 ? history.back() : goBack();
  addEventListener('popstate', () => {
    if (unwinding) { unwinding = false; return; }
    if (depth > 0) { depth--; goBack(); if (!depth && isPhone() && visible().some(w => !w._busy)) step(); }
  });
  // phone: an app that is left keeps running and waits in the app switcher
  async function put(w) {
    if (w._busy) return; w._busy = true; w._pause && w._pause();
    const from = w._drag || 'none'; w._drag = 0;
    await play(w, [{ transform: from, opacity: 1, borderRadius: '0px' }, { opacity: 1, offset: .55 }, { transform: towards(w, w._id), opacity: 0, borderRadius: '90px' }], 340);
    w.hidden = true; w._busy = false; const n = top(); focus(n || null, true); (n || appButton(w._id) || desk).focus({ preventScroll: true }); changed();
  }
  function home() {
    visible().slice(1).forEach(w => { w._pause && w._pause(); w.hidden = true; });
    const w = top(); if (depth) { unwinding = true; history.go(-depth); depth = 0; } if (w) put(w);
  }
  const appButton = id => dockIcon(id) || $$(`#folders [data-app="${id}"]`).find(x => x.offsetWidth);

  // ---------- geometry ----------
  const MIN_W = 340, MIN_H = 240, GAP = 8;
  function apply(w, g) { Object.assign(w._g, g); g = w._g; w.style.left = g.x + 'px'; w.style.top = g.y + 'px'; w.style.width = g.w + 'px'; w.style.height = g.h + 'px'; }
  function fit(w) {
    if (w._snap) return apply(w, zone(w._snap));
    const { W, H } = area(), g = w._g, ww = clamp(g.w, MIN_W, W), hh = clamp(g.h, MIN_H, H);
    apply(w, { w: ww, h: hh, x: clamp(g.x, 0, W - ww), y: clamp(g.y, 0, H - hh) });
  }
  function place(w, a) { // apps give a size for a laptop. Big screens get more, small ones never less than fits
    const { W, H } = area(), k = clamp(Math.min(W / 1440, H / 780), 1, 1.4), ww = Math.min(W - 24, a.w * k), hh = Math.min(H - 16, a.h * k), off = (opened++ % 5) * 28;
    w._g = {}; apply(w, { w: Math.round(ww), h: Math.round(hh), x: Math.round(clamp((W - ww) / 2 + off - 30, 0, W - ww)), y: Math.round(clamp((H - hh) / 2 + off - 30, 10, H - hh)) });
  }
  function zone(k) {
    const { W, H } = area(), w = Math.floor((W - GAP * 3) / 2), h = Math.floor((H - GAP * 3) / 2), r = GAP * 2 + w, b = GAP * 2 + h, tall = H - GAP * 2;
    return { left: { x: GAP, y: GAP, w, h: tall }, right: { x: r, y: GAP, w, h: tall }, tl: { x: GAP, y: GAP, w, h }, tr: { x: r, y: GAP, w, h }, bl: { x: GAP, y: b, w, h }, br: { x: r, y: b, w, h }, max: { x: 0, y: 0, w: W, h: H } }[k];
  }
  function resizeBy(w, dir, dx, dy, from = w._g) {
    const { W, H } = area(), g = { ...from };
    if (dir.includes('e')) g.w = clamp(from.w + dx, MIN_W, W - from.x);
    if (dir.includes('s')) g.h = clamp(from.h + dy, MIN_H, H - from.y);
    if (dir.includes('w')) { const x = clamp(from.x + dx, 0, from.x + from.w - MIN_W); g.w = from.w + from.x - x; g.x = x; }
    if (dir.includes('n')) { const y = clamp(from.y + dy, 0, from.y + from.h - MIN_H); g.h = from.h + from.y - y; g.y = y; }
    w._snap = null; apply(w, g);
  }
  const bound = (w, x, y) => { const { W, H } = area(), g = w._g; return { x: clamp(x, 120 - g.w, W - 120), y: clamp(y, 0, H - 44) }; }; // the title bar can always be reached
  addEventListener('resize', () => !isPhone() && Object.values(wins).forEach(fit));

  // ---------- focus and state ----------
  function setTitle(w, t) { $('.ttl', w).textContent = t; }
  function focus(w, keep) {
    if (!w) { $('#appName').textContent = 'Desktop'; return; }
    const was = top(); if (w._z !== z) { w._z = ++z; w.style.zIndex = z; }
    Object.values(wins).forEach(x => x.classList.toggle('inactive', x !== w));
    $('#appName').textContent = JOS.apps[w._id].name;
    if (!keep && !w.contains(document.activeElement)) w.focus({ preventScroll: true });
    if (was !== w) changed();
  }
  const mark = id => { const d = $(`#dock [data-app="${id}"]`); if (d) { const w = wins[id]; d.classList.toggle('run', !!w); d.setAttribute('aria-label', JOS.apps[id].name + (w ? w.hidden ? ', minimized' : ', open' : '')); } changed(); };
  // where a window shrinks to when it is minimized
  function towards(w, id) {
    const d = (isPhone() ? appButton(id) : dockIcon(id)) || $('#dock'), r = w.getBoundingClientRect(), t = d.getBoundingClientRect();
    return `translate(${t.left + t.width / 2 - r.left - r.width / 2}px,${t.top + t.height / 2 - r.top - r.height / 2}px) scale(${Math.max(.05, Math.min(t.width, 60) / r.width)})`;
  }
  const play = (w, frames, ms, easing = 'cubic-bezier(.3,.8,.2,1)') => {
    if (calm()) return Promise.resolve();
    if (gentle()) { frames = [{ opacity: frames[0].opacity ?? 1 }, { opacity: frames.at(-1).opacity ?? 1 }]; ms = Math.min(ms, 160); }
    return w.animate(frames, { duration: ms, easing }).finished.catch(() => { });
  };
  // animates a change of position or size with a transform, so it is laid out once
  function flip(w, change, ms = 320) {
    const r = w.getBoundingClientRect(); change(); const n = w.getBoundingClientRect(); if (gentle()) return;
    play(w, [{ transformOrigin: '0 0', transform: `translate(${r.left - n.left}px,${r.top - n.top}px) scale(${r.width / n.width},${r.height / n.height})` }, { transformOrigin: '0 0', transform: 'none' }], ms);
  }

  function build(id, a) {
    const w = document.createElement('section');
    w.className = 'win w-' + id; w.tabIndex = -1; w._id = id; w._from = document.activeElement;
    w.setAttribute('role', 'dialog'); w.setAttribute('aria-labelledby', 'ttl-' + id);
    w.innerHTML = `<header class="tb" tabindex="0" role="group" aria-label="${esc(a.name)} title bar. Arrow keys move the window, Shift and arrow keys resize it, Enter maximizes.">
        <button class="tbb bk" data-w="back" aria-label="Back">${I.ui.back}</button><i class="tbi" aria-hidden="true">${I.app[id] || ''}</i><h2 class="ttl" id="ttl-${id}">${esc(a.name)}</h2>
        <button class="tbb sw" data-w="switch" aria-label="Open apps">${I.ui.stack}</button>
        <span class="ctl"><button class="tbb" data-w="min" aria-label="Minimize">${I.ui.min}</button><span class="mx"><button class="tbb" data-w="max" aria-label="Maximize">${I.ui.max}</button>
          <span class="snp" aria-hidden="true">${[['left', 'Left half'], ['right', 'Right half'], ['tl', 'Top left'], ['tr', 'Top right'], ['bl', 'Bottom left'], ['br', 'Bottom right']].map(([k, n]) => `<button tabindex="-1" data-snap="${k}" title="${n}">${I.ui[k]}</button>`).join('')}</span></span><button class="tbb x" data-w="close" aria-label="Close">${I.ui.close}</button></span></header>
      <div class="wb"></div>${['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].map(d => `<i class="rz ${d}" data-d="${d}"></i>`).join('')}`;
    wins[id] = w; layer.appendChild(w); place(w, a); wire(w); a.init($('.wb', w), w);
    return w;
  }
  function open(id, opt = {}) {
    const a = JOS.apps[id]; let w = wins[id]; JOS.hideToast();
    if (!w) {
      const o = JOS.origin && JOS.origin.isConnected && !JOS.origin.closest('.win,[hidden]') ? JOS.origin.getBoundingClientRect() : null;
      w = build(id, a); step();
      const r = w.getBoundingClientRect();
      if (isPhone()) play(w, [{ opacity: 0, transform: towards(w, id), borderRadius: '90px' }, { opacity: 1, offset: .35 }, { opacity: 1, transform: 'none', borderRadius: '0px' }], 380);
      else play(w, [{ opacity: 0, transform: o && o.width ? `translate(${(o.left + o.width / 2 - r.left - r.width / 2) * .16}px,${(o.top + o.height / 2 - r.top - r.height / 2) * .16}px) scale(.9)` : 'translateY(16px) scale(.95)' }, { opacity: 1, offset: .5 }, { opacity: 1, transform: 'none' }], 340);
      JOS.sound('open'); focus(w); mark(id);
    } else if (w.hidden) restore(w); else focus(w);
    a.show && a.show(w, opt);
    return w;
  }
  async function close(w) {
    if (!w || w._gone) return;
    const id = w._id, had = w.contains(document.activeElement), seen = !w.hidden; w._gone = true; delete wins[id]; mark(id); seen && JOS.sound('close');
    w._close && w._close(); w.inert = true;
    const next = top();
    if (next) focus(next, true); else focus(null);
    if (had) { const f = w._from && w._from.isConnected && w._from !== document.body && !w._from.closest('[hidden],[inert]') ? w._from : next || dockIcon(id) || $('#dock a,#dock button'); f && f.focus({ preventScroll: true }); }
    if (seen) await play(w, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.96)' }], 170);
    w.remove();
  }
  async function minimize(w) {
    if (!w || w._busy) return; if (isPhone()) return back(); w._busy = true; w._pause && w._pause(); JOS.sound('close');
    await play(w, [{ opacity: 1, transform: 'none' }, { opacity: 1, offset: .6 }, { opacity: 0, transform: towards(w, w._id) }], 380, 'cubic-bezier(.5,0,.2,1)');
    w.hidden = true; w._busy = false; mark(w._id); const n = top(); focus(n || null, true); (dockIcon(w._id) || n || desk).focus({ preventScroll: true });
  }
  function restore(w) {
    w.hidden = false; step(); focus(w); mark(w._id); JOS.sound('open');
    play(w, [{ opacity: 0, transform: towards(w, w._id) }, { opacity: 1, offset: .4 }, { opacity: 1, transform: 'none' }], 380);
  }
  function setMax(w, on) {
    w.classList.toggle('max', on); const b = $('[data-w=max]', w);
    b.setAttribute('aria-label', on ? 'Restore size' : 'Maximize'); b.innerHTML = on ? I.ui.unmax : I.ui.max;
  }
  function maximize(w) { if (w && !isPhone()) { flip(w, () => setMax(w, !w.classList.contains('max'))); changed(); } }
  // half and quarter of the screen. The size from before comes back with snap(w, null)
  function snap(w, k) {
    if (!w || isPhone()) return; if (k === 'max') return w.classList.contains('max') || maximize(w);
    if (!w._snap && !w._free) w._free = { ...w._g };
    flip(w, () => { setMax(w, false); w._snap = k; if (k) apply(w, zone(k)); else { apply(w, w._free || {}); w._free = null; fit(w); } }); changed();
  }
  function splitTwo() { // the front window goes left, the one behind it right
    const [a, b] = visible(); if (!a) return; snap(a, 'left'); if (b) snap(b, 'right'); focus(a);
  }

  // ---------- pointer ----------
  scr.addEventListener('dragstart', e => e.preventDefault()); // the browser's own picture dragging would cancel a window drag
  function track(e, el, move, end) {
    el.setPointerCapture(e.pointerId);
    const sx = e.clientX, sy = e.clientY; let on = false;
    const mv = v => { if (!on) { if (Math.hypot(v.clientX - sx, v.clientY - sy) < 4) return; on = true; scr.classList.add('dragging'); } move(v.clientX - sx, v.clientY - sy, v); };
    const up = v => { scr.classList.remove('dragging'); ['pointermove', 'pointerup', 'pointercancel'].forEach((n, i) => el.removeEventListener(n, i ? up : mv)); if (on && end) end(v.type === 'pointerup', v); };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  }
  const ghost = document.createElement('i'); ghost.className = 'ghost'; ghost.setAttribute('aria-hidden', 'true'); layer.appendChild(ghost);
  function hint(k, w) { // the preview of where the window will land
    if (ghost._k === k) return; ghost._k = k; ghost.classList.toggle('on', !!k); if (!k) return;
    const g = zone(k); ghost.style.zIndex = w._z - 1; Object.assign(ghost.style, { left: g.x + 'px', top: g.y + 'px', width: g.w + 'px', height: g.h + 'px' });
  }
  function edge(x, y) { // pointer inside the desktop to a snap zone
    const { W, H } = area(), l = x < 14, r = x > W - 14;
    if (l || r) return y < H * .22 ? (l ? 'tl' : 'tr') : y > H * .78 ? (l ? 'bl' : 'br') : l ? 'left' : 'right';
    return y < 5 ? 'max' : null;
  }
  function wire(w) {
    const tb = $('.tb', w);
    w.addEventListener('pointerdown', () => focus(w, true), true);
    w.addEventListener('focusin', () => wins[w._id] === w && !w.hidden && focus(w, true));
    tb.addEventListener('click', e => {
      const s = e.target.closest('[data-snap]'); if (s) { snap(w, s.dataset.snap); s.blur(); return; }
      const b = e.target.closest('[data-w]'); if (!b) return;
      ({ close: () => close(w), min: () => minimize(w), max: () => maximize(w), back, switch: () => switcher() })[b.dataset.w]();
    });
    tb.addEventListener('dblclick', e => { if (!e.target.closest('button,input,a,.tab')) maximize(w); });
    tb.addEventListener('pointerdown', e => {
      if (e.button || e.target.closest('button,a,input,.tab')) return;
      if (isPhone()) { // pull the title bar down: the app follows the finger and goes back when let go
        const H = w.offsetHeight; let d = 0;
        return track(e, tb, (x, y) => { d = Math.max(0, y); const k = Math.min(1, d / H); w._drag = `translate(${x * .35}px,${d * .55}px) scale(${1 - k * .42})`; w.style.transform = w._drag; w.style.borderRadius = Math.min(34, d / 3) + 'px'; },
          ok => { const t = w._drag; w.style.transform = w.style.borderRadius = ''; if (ok && d > 90) { w._drag = t; back(); setTimeout(() => { if (w._drag) { w._drag = 0; } }, 400); } else { w._drag = 0; play(w, [{ transform: t }, { transform: 'none' }], 240); } });
      }
      const L = layer.getBoundingClientRect(); let from, to, k;
      track(e, tb, (dx, dy, v) => {
        if (!from) { // picking up a maximized or snapped window gives it its own size back, under the pointer
          if (w.classList.contains('max') || w._snap) {
            const r = w.getBoundingClientRect(), f = (e.clientX - r.left) / r.width; setMax(w, false); if (w._snap && w._free) apply(w, w._free); w._snap = w._free = null;
            const { W, H } = area(); apply(w, { w: Math.min(w._g.w, W - 24), h: Math.min(w._g.h, H - 16) }); apply(w, { x: e.clientX - L.left - w._g.w * f, y: r.top - L.top });
          }
          from = { ...w._g };
        }
        to = bound(w, from.x + dx, from.y + dy); w.style.translate = `${to.x - from.x}px ${to.y - from.y}px`;
        k = edge(v.clientX - L.left, v.clientY - L.top); hint(k, w);
      }, ok => { w.style.translate = ''; hint(null); if (to) apply(w, to); if (ok && k) snap(w, k); changed(); });
    });
    $$('.rz', w).forEach(h => h.addEventListener('pointerdown', e => {
      if (e.button) return; e.preventDefault(); const from = { ...w._g }; track(e, h, (dx, dy) => resizeBy(w, h.dataset.d, dx, dy, from), changed);
    }));
    tb.addEventListener('keydown', e => {
      if (e.target !== tb || isPhone() || e.ctrlKey || e.altKey || e.metaKey) return;
      const k = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key];
      if (e.key === 'Enter') { e.preventDefault(); maximize(w); }
      if (!k || w.classList.contains('max')) return;
      e.preventDefault(); e.shiftKey ? resizeBy(w, 'se', ...k) : (w._snap = null, apply(w, bound(w, w._g.x + k[0], w._g.y + k[1]))); changed();
    });
  }

  // ---------- pictures of windows ----------
  // A still copy of a window's own content, scaled down. Players and embedded pages are replaced by the app icon.
  function preview(w, mw, mh) {
    const full = isPhone() || w.classList.contains('max'), g = full ? { w: isPhone() ? scr.clientWidth : layer.clientWidth, h: isPhone() ? scr.clientHeight : layer.clientHeight } : w._g, k = Math.min(mw / g.w, mh / g.h);
    const box = document.createElement('span'), c = w.cloneNode(true), A = $$('*', w), B = $$('*', c); box.className = 'shot'; box.style.cssText = `width:${Math.round(g.w * k)}px;height:${Math.round(g.h * k)}px`;
    const scrolls = w.hidden ? [] : A.map((x, i) => [i, x.scrollTop, x.scrollLeft]).filter(x => x[1] || x[2]);
    c.hidden = false; c.inert = true; c.className = c.className.replace(/\b(inactive|max)\b/g, ''); c.removeAttribute('role'); c.removeAttribute('aria-labelledby');
    c.style.cssText = `left:0;top:0;--w:${g.w}px;--h:${g.h}px;transform:scale(${k});transform-origin:0 0`;
    B.forEach(x => { x.removeAttribute('id'); x.removeAttribute('name'); x.removeAttribute('autofocus'); });
    $$('iframe,video,audio,canvas', c).forEach(x => { const r = document.createElement('span'); r.className = 'noshot'; if (x.poster) r.style.backgroundImage = `url("${x.poster}")`; else r.innerHTML = I.app[w._id] || ''; x.replaceWith(r); });
    box.appendChild(c); box._ready = () => scrolls.forEach(([i, t, l]) => { B[i].scrollTop = t; B[i].scrollLeft = l; });
    return box;
  }

  // ---------- window switcher (Ctrl and `, F6, or the button on a phone) ----------
  const sw = document.createElement('div'); sw.className = 'switcher'; sw.hidden = true; sw.setAttribute('role', 'dialog'); sw.setAttribute('aria-modal', 'true'); sw.setAttribute('aria-label', 'Open windows'); scr.appendChild(sw);
  let list = [], at = 0, swFrom, timer;
  const paintSel = () => { $$('.swc', sw).forEach((c, i) => { c.setAttribute('aria-current', i === at); if (i === at) c.scrollIntoView({ block: 'nearest', inline: 'center' }); }); };
  function switcher(d = 1, quick) { // quick: choose by itself a moment after the last key
    if (sw.hidden) {
      list = all(); if (!list.length) return JOS.toast('Nothing is open', 'Open an app from the dock first.');
      const p = isPhone(), n = list.length, mw = p ? scr.clientWidth * .66 : clamp((scr.clientWidth - 160) / Math.min(n, 4) - 28, 150, 300), mh = p ? scr.clientHeight * .6 : mw * .68; at = 0; swFrom = document.activeElement;
      sw.innerHTML = `<div class="swl">${list.map((w, i) => `<div class="swc" data-i="${i}"><button class="swb" aria-label="${esc(JOS.apps[w._id].name)}${w.hidden ? ', minimized' : ''}"></button><p><i>${I.app[w._id] || ''}</i><b>${esc($('.ttl', w).textContent || JOS.apps[w._id].name)}</b><button class="tbb" data-x aria-label="Close ${esc(JOS.apps[w._id].name)}">${I.ui.close}</button></p></div>`).join('')}</div>${p ? '<button class="btn" data-home>Home screen</button>' : ''}`;
      const shots = list.map(w => preview(w, mw, mh)); $$('.swb', sw).forEach((b, i) => { b.style.height = mh + 'px'; b.style.width = (p ? mw : mw) + 'px'; b.appendChild(shots[i]); });
      sw.hidden = false; shots.forEach(s => s._ready()); if (p) { d = 0; swipeCards(); }
    }
    at = (at + d + list.length) % list.length; paintSel(); $$('.swb', sw)[at].focus({ preventScroll: true });
    clearTimeout(timer); if (quick) timer = setTimeout(choose, 900);
  }
  function endSwitch(f) { clearTimeout(timer); sw.hidden = true; sw.textContent = ''; if (f && swFrom && swFrom.isConnected) swFrom.focus({ preventScroll: true }); }
  function choose(i = at) { if (sw.hidden) return; const w = list[i]; endSwitch(); if (w && !w._gone) w.hidden ? restore(w) : focus(w); }
  function drop(i) { const w = list[i]; if (!w) return; const vis = !w.hidden; close(w); if (vis && isPhone() && depth) { depth--; unwinding = true; history.back(); } endSwitch(); if (all().length) switcher(0); else desk.focus({ preventScroll: true }); }
  sw.addEventListener('click', e => {
    if (e.target.closest('[data-home]')) { endSwitch(); return home(); }
    const c = e.target.closest('.swc'); if (!c) return endSwitch(true);
    if (sw._moved) return; e.target.closest('[data-x]') ? drop(+c.dataset.i) : choose(+c.dataset.i);
  });
  sw.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); endSwitch(true); }
    else if (d) { e.preventDefault(); switcher(d); }
    else if (e.key === 'Delete') { e.preventDefault(); drop(at); }
    else if (e.key === 'Tab') { e.preventDefault(); const f = $$('button', sw); f[(f.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
  });
  function swipeCards() { // flick a card up to close the app
    $$('.swc', sw).forEach(c => c.addEventListener('pointerdown', e => {
      const y = e.clientY, x = e.clientX; let d = 0; sw._moved = false;
      const mv = v => { d = Math.min(0, v.clientY - y); if (Math.abs(v.clientX - x) > 10 || d < -10) sw._moved = true; if (d < -10) { c.style.transform = `translateY(${d}px)`; c.style.opacity = 1 + d / 500; } };
      const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); setTimeout(() => { sw._moved = false; }, 60); if (d < -110) drop(+c.dataset.i); else c.style.transform = c.style.opacity = ''; };
      addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    }));
  }

  // ---------- session: what was open comes back next time ----------
  let live = false, saver;
  const saveSoon = () => { clearTimeout(saver); saver = setTimeout(save, 500); };
  function save() {
    if (!live || isPhone()) return;
    const { W, H } = area(); if (!W) return;
    pref.set('osSession', JSON.stringify({ W, H, wins: all().reverse().map(w => { let v; try { v = JOS.apps[w._id].state && JOS.apps[w._id].state(w); } catch (e) { } return { id: w._id, g: w._g, free: w._free || undefined, snap: w._snap || undefined, max: w.classList.contains('max') || undefined, min: w.hidden || undefined, v }; }) }));
  }
  addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => document.hidden && save());
  function revive() { // returns how many windows came back
    let s; try { s = JSON.parse(pref.get('osSession', 'null')); } catch (e) { } live = true;
    if (!s || !Array.isArray(s.wins) || isPhone()) return 0;
    let n = 0;
    for (const x of s.wins) {
      const a = JOS.apps[x.id]; if (!a || wins[x.id]) continue;
      try {
        const w = build(x.id, a); ['x', 'y', 'w', 'h'].every(k => isFinite(x.g[k])) && Object.assign(w._g, x.g);
        if (zone(x.snap)) { w._snap = x.snap; w._free = x.free || null; } fit(w); if (x.max) setMax(w, true);
        w._from = null; focus(w, true); a.show && a.show(w, x.v || {}); if (x.min) w.hidden = true; mark(x.id); n++;
      } catch (e) { const w = wins[x.id]; if (w) { delete wins[x.id]; w.remove(); mark(x.id); } console.info('Session: could not restore', x.id, e.message); }
    }
    focus(top() || null, true); return n;
  }

  JOS.wm = { open, close, minimize, restore, maximize, snap, split: splitTwo, top, wins, all, visible, focus, back, home, step, switcher, choose, cycle: () => switcher(1, true), setTitle, preview, save, revive, begin: () => { live = true; }, get switching() { return !sw.hidden; }, closeAll: () => all().forEach(close) };
})();
