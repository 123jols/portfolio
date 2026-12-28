// The dock's movement. Every icon has its own spring, so neighbours follow the pointer instead of jumping to it.
(() => {
  const { $, $$, calm, gentle, isPhone, pref } = JOS, GROW = .42, REACH = 165, STIFF = 420, DAMP = 34;
  JOS.dock = dock => {
    const items = $$('.dk', dock).map(el => ({ el, ic: $('.ic', el), hop: $('.hop', el), tip: $('.tip', el), s: 0, v: 0, to: 0 })), bg = $('.dbg', dock);
    let raf = 0, last = 0, x = null, at = [], w = 0;
    const measure = () => { const b = dock.getBoundingClientRect(); w = items[0].ic.offsetWidth; at = items.map(i => b.left + i.el.offsetLeft + i.el.offsetWidth / 2); };
    const draw = () => {
      const add = items.map(i => i.s * w), all = add.reduce((a, b) => a + b, 0); let run = -all / 2;
      items.forEach((i, n) => {
        const on = Math.abs(i.s) > .0005;
        i.el.style.transform = on || Math.abs(all) > .05 ? `translateX(${(run + add[n] / 2).toFixed(2)}px)` : ''; run += add[n];
        i.ic.style.transform = on ? `translateY(${(-5 * i.s / GROW).toFixed(2)}px) scale(${(1 + i.s).toFixed(4)})` : '';
        i.el.style.setProperty('--rise', on ? `${(-add[n] - 5 * i.s / GROW).toFixed(1)}px` : '0px');
      });
      bg.style.inset = Math.abs(all) > .05 ? `0 ${(-all / 2).toFixed(2)}px` : '';
    };
    const frame = now => {
      let dt = Math.min(.034, (now - last) / 1000 || .016), busy = false; last = now;
      items.forEach((i, n) => { i.to = x == null ? 0 : GROW * Math.pow(Math.cos(Math.min(1, Math.abs(x - at[n]) / REACH) * Math.PI / 2), 1.7); });
      for (let k = 0, h = dt / 2; k < 2; k++) items.forEach(i => { i.v += ((i.to - i.s) * STIFF - i.v * DAMP) * h; i.s += i.v * h; });
      items.forEach(i => { if (Math.abs(i.to - i.s) > .0006 || Math.abs(i.v) > .004) busy = true; else { i.s = i.to; i.v = 0; } });
      draw(); raf = busy ? requestAnimationFrame(frame) : 0;
    };
    const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    const rest = () => { x = null; wake(); };
    dock.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || calm() || gentle() || isPhone()) return;
      if (held) return; if (x == null) measure(); x = e.clientX; wake();
    });
    dock.addEventListener('pointerleave', () => { rest(); peek(null); });
    addEventListener('resize', () => { x = null; cancelAnimationFrame(raf); raf = 0; items.forEach(i => { i.s = i.v = 0; }); draw(); });

    // reordering: drag an icon along the dock, or Alt and an arrow key
    let held = null;
    const keep = () => { const by = $$('.dk', dock); items.sort((a, b) => by.indexOf(a.el) - by.indexOf(b.el)); pref.set('osDockOrder', JSON.stringify(by.map(el => el.dataset.app))); };
    const shift = (el, next, before) => { // the neighbours slide to their new places
      const was = items.map(i => i.el.offsetLeft); next[before ? 'before' : 'after'](el);
      items.forEach((i, n) => { const d = was[n] - i.el.offsetLeft; if (d && i.el !== el && !calm()) i.hop.animate([{ transform: `translateX(${d}px)` }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.3,1)' }); });
    };
    const near = (el, d) => { let n = el; do n = d < 0 ? n.previousElementSibling : n.nextElementSibling; while (n && !(n.matches('.dk') && n.offsetWidth)); return n; };
    JOS.dock.move = (el, d) => { const n = near(el, d); if (n) { shift(el, n, d < 0); keep(); } };
    dock.addEventListener('pointerdown', e => {
      const el = e.target.closest('.dk'); if (!el || e.button || e.pointerType !== 'mouse' || isPhone()) return; let from = e.clientX;
      const go = m => {
        if (!held && Math.abs(m.clientX - from) < 7) return;
        if (!held) { held = el; peek(null); rest(); el.classList.add('held'); }
        let by = m.clientX - from; const n = near(el, by), gap = el.offsetWidth;
        if (n && Math.abs(by) > gap * .6) { const was = el.offsetLeft; shift(el, n, by < 0); from += el.offsetLeft - was; by = m.clientX - from; }
        el.style.translate = `${by}px`;
      };
      const end = () => {
        removeEventListener('pointermove', go); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); if (!held) return;
        const stop = c => { c.preventDefault(); c.stopPropagation(); };
        el.classList.remove('held'); el.style.translate = ''; keep(); addEventListener('click', stop, { capture: true, once: true });
        setTimeout(() => { held = null; removeEventListener('click', stop, true); }, 30);
      };
      addEventListener('pointermove', go); addEventListener('pointerup', end); addEventListener('pointercancel', end);
    });
    dock.addEventListener('dragstart', e => e.preventDefault());

    // resting on a running app shows its window
    const box = document.createElement('div'); box.className = 'peek'; box.setAttribute('aria-hidden', 'true'); dock.after(box); let wait = 0, on = null, used = null; // `used`: just clicked, so no picture until the pointer moves on
    function peek(el) {
      if (el === on) return; on = el; clearTimeout(wait); box.classList.remove('on'); dock.classList.remove('peeking'); const w = el && JOS.wm.wins[el.dataset.app]; if (!w || held) return;
      wait = setTimeout(() => {
        const p = JOS.wm.preview(w, 236, 158); box.replaceChildren(p); p._ready && p._ready();
        const d = dock.getBoundingClientRect(), s = dock.offsetParent.getBoundingClientRect(), k = d.width / dock.offsetWidth || 1;
        box.style.left = Math.max(135, (d.left - s.left) / k + el.offsetLeft + el.offsetWidth / 2) + 'px'; box.style.bottom = dock.offsetHeight + 40 + 'px'; box.classList.add('on'); dock.classList.add('peeking');
      }, 520);
    }
    dock.addEventListener('pointerover', e => { if (e.pointerType === 'mouse' && !isPhone()) { const el = e.target.closest('.dk'); if (el !== used) { used = null; peek(el); } } });
    dock.addEventListener('pointerdown', () => { used = on; peek(null); }); dock.addEventListener('pointerleave', () => { used = null; }); JOS.on('wins', () => { if (on) { used = on; peek(null); } }); // the picture would show a window that has moved on

    // an app that starts hops once and settles; a window arriving in the dock gives a small nudge
    const HOP = [{ transform: 'none', easing: 'cubic-bezier(.2,.7,.35,1)' }, { transform: 'translateY(-19px)', offset: .32, easing: 'cubic-bezier(.6,0,.85,.4)' }, { transform: 'translateY(0) scale(1.05,.95)', offset: .6, easing: 'cubic-bezier(.2,.7,.35,1)' }, { transform: 'translateY(-5px)', offset: .79, easing: 'cubic-bezier(.6,0,.85,.4)' }, { transform: 'none' }];
    const NUDGE = [{ transform: 'none' }, { transform: 'scale(1.09)', offset: .35 }, { transform: 'none' }];
    const move = (i, k, ms) => !calm() && !gentle() && i.hop.animate(k, { duration: ms, easing: 'ease-out' });
    items.forEach(i => {
      let ran = false, away = false;
      new MutationObserver(() => { // wm.js sets the class and the label
        const r = i.el.classList.contains('run'), a = r && /minimized$/.test(i.el.getAttribute('aria-label')); if (r === ran && a === away) return;
        if (r && !ran) move(i, HOP, 680); else if (a !== away && r) move(i, NUDGE, 340);
        ran = r; away = a; i.el.classList.toggle('away', a);
      }).observe(i.el, { attributes: true, attributeFilter: ['class', 'aria-label'] });
      if (i.el.tagName === 'A') i.el.addEventListener('click', () => move(i, HOP, 680));
    });
  };
})();
