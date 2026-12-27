// Joelito OS core: helpers, preferences and the window manager.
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
  const isPhone = () => scr.clientWidth <= 760; // the OS adapts to its own size, not the browser's
  const I = window.OSICONS;
  const JOS = window.JOS = { $, $$, esc, root, scr, desk, pref, calm, isPhone, I, apps: {}, sound() { } };

  const clamp = (v, a, b) => Math.min(Math.max(v, a), Math.max(a, b));
  const wins = {}; let z = 10, opened = 0;
  const area = () => ({ W: layer.clientWidth, H: layer.clientHeight });
  const visible = () => Object.values(wins).filter(w => !w.hidden && !w._gone).sort((a, b) => b._z - a._z);
  const top = () => visible()[0];
  const dockIcon = id => $(`#dock [data-app="${id}"]`);

  // ---------- phone navigation: every app or detail view is one step of browser history ----------
  let depth = 0;
  const step = () => { if (isPhone()) { depth++; history.pushState({ os: depth }, ''); } };
  const goBack = () => { const w = top(); if (!w) return; if (w._back && w._back()) return; close(w); };
  const back = () => depth > 0 ? history.back() : goBack();
  addEventListener('popstate', () => { if (depth > 0) { depth--; goBack(); } });

  // ---------- geometry ----------
  const MIN_W = 340, MIN_H = 240;
  function apply(w, g) { Object.assign(w._g, g); g = w._g; w.style.left = g.x + 'px'; w.style.top = g.y + 'px'; w.style.width = g.w + 'px'; w.style.height = g.h + 'px'; }
  function fit(w) {
    const { W, H } = area(), g = w._g, ww = clamp(g.w, MIN_W, W), hh = clamp(g.h, MIN_H, H);
    apply(w, { w: ww, h: hh, x: clamp(g.x, 0, W - ww), y: clamp(g.y, 0, H - hh) });
  }
  function place(w, a) {
    const { W, H } = area(), ww = Math.min(W - 24, a.w), hh = Math.min(H - 12, a.h), off = (opened++ % 5) * 28;
    w._g = {}; apply(w, { w: ww, h: hh, x: clamp((W - ww) / 2 + off - 30, 0, W - ww), y: clamp((H - hh) / 2 + off - 30, 0, H - hh) });
  }
  function resizeBy(w, dir, dx, dy, from = w._g) {
    const { W, H } = area(), g = { ...from };
    if (dir.includes('e')) g.w = clamp(from.w + dx, MIN_W, W - from.x);
    if (dir.includes('s')) g.h = clamp(from.h + dy, MIN_H, H - from.y);
    if (dir.includes('w')) { const x = clamp(from.x + dx, 0, from.x + from.w - MIN_W); g.w = from.w + from.x - x; g.x = x; }
    if (dir.includes('n')) { const y = clamp(from.y + dy, 0, from.y + from.h - MIN_H); g.h = from.h + from.y - y; g.y = y; }
    apply(w, g);
  }
  const moveTo = (w, x, y) => { const { W, H } = area(), g = w._g; apply(w, { x: clamp(x, 100 - g.w, W - 100), y: clamp(y, 0, H - 42) }); };
  addEventListener('resize', () => !isPhone() && Object.values(wins).forEach(fit));

  // ---------- focus and state ----------
  function setTitle(w, t) { $('.ttl', w).textContent = t; }
  function focus(w, keep) {
    if (!w) { $('#appName').textContent = 'Desktop'; return; }
    if (w._z !== z) { w._z = ++z; w.style.zIndex = z; }
    Object.values(wins).forEach(x => x.classList.toggle('inactive', x !== w));
    $('#appName').textContent = JOS.apps[w._id].name;
    if (!keep && !w.contains(document.activeElement)) w.focus({ preventScroll: true });
  }
  const mark = id => { const d = dockIcon(id); if (!d) return; const w = wins[id]; d.classList.toggle('run', !!w); d.setAttribute('aria-label', JOS.apps[id].name + (w ? w.hidden ? ', minimized' : ', open' : '')); };
  // where a window shrinks to when it is minimized
  function towards(w, id) {
    const d = dockIcon(id) || $('#dock'), r = w.getBoundingClientRect(), t = d.getBoundingClientRect();
    return `translate(${t.left + t.width / 2 - r.left - r.width / 2}px,${t.top + t.height / 2 - r.top - r.height / 2}px) scale(${Math.max(.05, Math.min(t.width, 60) / r.width)})`;
  }
  const play = (w, frames, ms) => { if (calm()) return Promise.resolve(); const a = w.animate(frames, { duration: ms, easing: 'cubic-bezier(.22,.7,.2,1)' }); return a.finished.catch(() => { }); };

  function open(id, opt = {}) {
    const a = JOS.apps[id]; let w = wins[id]; JOS.hideToast();
    if (!w) {
      w = document.createElement('section');
      w.className = 'win w-' + id; w.tabIndex = -1; w._id = id; w._from = document.activeElement;
      w.setAttribute('role', 'dialog'); w.setAttribute('aria-labelledby', 'ttl-' + id);
      w.innerHTML = `<header class="tb" tabindex="0" role="group" aria-label="${esc(a.name)} title bar. Arrow keys move the window, Shift and arrow keys resize it, Enter maximizes.">
          <button class="tbb bk" data-w="back" aria-label="Back">${I.ui.back}</button><h2 class="ttl" id="ttl-${id}">${esc(a.name)}</h2>
          <span class="ctl"><button class="tbb" data-w="min" aria-label="Minimize">${I.ui.min}</button><button class="tbb" data-w="max" aria-label="Maximize">${I.ui.max}</button><button class="tbb x" data-w="close" aria-label="Close">${I.ui.close}</button></span></header>
        <div class="wb"></div>${['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].map(d => `<i class="rz ${d}" data-d="${d}"></i>`).join('')}`;
      wins[id] = w; layer.appendChild(w); place(w, a); wire(w); a.init($('.wb', w), w); step();
      play(w, isPhone() || !dockIcon(id) ? [{ opacity: 0, transform: 'translateY(14px) scale(.965)' }, { opacity: 1, transform: 'none' }] : [{ opacity: 0, transform: towards(w, id) }, { opacity: 1, offset: .55 }, { opacity: 1, transform: 'none' }], isPhone() ? 260 : 400);
      JOS.sound('open'); mark(id); focus(w);
    } else if (w.hidden) restore(w); else focus(w);
    a.show && a.show(w, opt);
    return w;
  }
  async function close(w) {
    if (!w || w._gone) return;
    const id = w._id, had = w.contains(document.activeElement); w._gone = true; delete wins[id]; mark(id); JOS.sound('close');
    w._close && w._close(); w.inert = true;
    const next = top();
    if (next) focus(next, true); else focus(null);
    if (had) { const f = w._from && w._from.isConnected && w._from !== document.body && !w._from.closest('[hidden],[inert]') ? w._from : next || dockIcon(id) || $('#dock a,#dock button'); f && f.focus({ preventScroll: true }); }
    await play(w, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: isPhone() ? 'translateY(24px)' : 'scale(.97)' }], 170);
    w.remove();
  }
  async function minimize(w) {
    if (w._busy) return; w._busy = true; w._pause && w._pause(); JOS.sound('close');
    await play(w, [{ opacity: 1, transform: 'none' }, { opacity: .9, offset: .5 }, { opacity: 0, transform: towards(w, w._id) }], 380);
    w.hidden = true; w._busy = false; mark(w._id); const n = top(); focus(n || null, true); (dockIcon(w._id) || n || desk).focus({ preventScroll: true });
  }
  function restore(w) {
    w.hidden = false; focus(w); mark(w._id); JOS.sound('open');
    play(w, [{ opacity: 0, transform: towards(w, w._id) }, { opacity: 1, transform: 'none' }], 380);
  }
  function maximize(w) {
    if (isPhone()) return;
    const r = w.getBoundingClientRect(), on = w.classList.toggle('max'), n = w.getBoundingClientRect(), b = $('[data-w=max]', w);
    b.setAttribute('aria-label', on ? 'Restore size' : 'Maximize');
    play(w, [{ transformOrigin: '0 0', transform: `translate(${r.left - n.left}px,${r.top - n.top}px) scale(${r.width / n.width},${r.height / n.height})` }, { transformOrigin: '0 0', transform: 'none' }], 320);
  }

  function track(e, el, move) {
    el.setPointerCapture(e.pointerId); scr.classList.add('dragging');
    const sx = e.clientX, sy = e.clientY, mv = v => move(v.clientX - sx, v.clientY - sy);
    const up = () => { scr.classList.remove('dragging'); el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  }
  function wire(w) {
    const tb = $('.tb', w);
    w.addEventListener('pointerdown', () => focus(w, true), true);
    w.addEventListener('focusin', () => wins[w._id] === w && focus(w, true));
    tb.addEventListener('click', e => {
      const b = e.target.closest('[data-w]'); if (!b) return;
      ({ close: () => close(w), min: () => minimize(w), max: () => maximize(w), back })[b.dataset.w]();
    });
    tb.addEventListener('dblclick', e => { if (!e.target.closest('button,input,a,.tab')) maximize(w); });
    tb.addEventListener('pointerdown', e => {
      if (e.button || e.target.closest('button,a,input,.tab')) return;
      if (isPhone()) { // swipe the title bar down to go back
        let dy = 0; track(e, tb, (x, y) => { dy = Math.max(0, y); w.style.translate = `0 ${dy * .6}px`; });
        const end = () => { w.style.translate = ''; if (dy > 90) back(); }; tb.addEventListener('pointerup', end, { once: true }); tb.addEventListener('pointercancel', () => { w.style.translate = ''; tb.removeEventListener('pointerup', end); }, { once: true });
        return;
      }
      const max = w.classList.contains('max'), x = w._g.x, y = w._g.y;
      if (!max) track(e, tb, (dx, dy) => moveTo(w, x + dx, y + dy));
    });
    $$('.rz', w).forEach(h => h.addEventListener('pointerdown', e => {
      if (e.button) return; e.preventDefault(); const from = { ...w._g }; track(e, h, (dx, dy) => resizeBy(w, h.dataset.d, dx, dy, from));
    }));
    tb.addEventListener('keydown', e => {
      if (e.target !== tb || isPhone()) return;
      const k = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key];
      if (e.key === 'Enter') { e.preventDefault(); maximize(w); }
      if (!k || w.classList.contains('max')) return;
      e.preventDefault(); e.shiftKey ? resizeBy(w, 'se', ...k) : moveTo(w, w._g.x + k[0], w._g.y + k[1]);
    });
  }
  function cycle() { const v = visible(); if (v.length > 1) { const w = v[v.length - 1]; focus(w); } }

  JOS.wm = { open, close, minimize, restore, maximize, top, wins, focus, back, step, cycle, setTitle, closeAll: () => Object.values(wins).forEach(close) };
})();
