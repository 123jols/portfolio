// JOS.lyrics: synchronized lyrics on the wallpaper, and the same lyrics drawn inside any element. Songs without timed lines get the thread, a slow drawing of their own loudness.
//
// const off = JOS.lyrics.render(host, options)   draws in `host`, follows the current song by itself, and `off()` removes everything.
//   mode    'full' (default): every line, scrolling with the song. Give the host a height. Click, tap or Enter on a line goes there, the arrow keys move between lines.
//           'two': the current line and the one after it, for a small widget. Takes its height from the text size.
//   align   'left' (default) 'center' 'right'
//   seek    false: lines are plain text (mode 'full')
//   visual  false: nothing is drawn for songs without lyrics. In mode 'two' the thread is as high as the two lines.
// Size, font and colour come from the host (font-size, font-family, color). The thread uses the song's colour and takes --lyr-ink when set.
(() => {
  const { $, $$, scr, desk } = JOS, M = JOS.music, root = document.documentElement, body = document.body;
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b), make = (tag, cls) => Object.assign(document.createElement(tag), { className: cls || '' }), still = () => M.calm;
  const rgb = c => { const m = /^#?([\da-f]{6})$/i.exec(c || ''), n = m ? parseInt(m[1], 16) : 0xF29B7C; return [n >> 16, n >> 8 & 255, n & 255]; }, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), css = (c, a = 1) => `rgb(${c.map(v => Math.round(v)).join(' ')} / ${a})`;
  const lum = c => { const [r, g, b] = c.map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return r * .2126 + g * .7152 + b * .0722; }, contrast = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
  const hue = c => { const [r, g, b] = c, hi = Math.max(r, g, b), lo = Math.min(r, g, b); return hi ? (hi - lo) / hi : 0; };

  // ---------- one clock, one loop ----------
  // currentTime moves in steps on some browsers, so the time in between is counted here and never runs backwards by itself.
  let raw = -1, seen = 0, est = 0;
  const clock = now => { const r = M.songTime; if (r !== raw) { raw = r; seen = now; } let t = raw + (M.playing && !M.waiting ? Math.min(.25, Math.max(0, now - seen) / 1000) : 0); if (t < est && est - t < .06) t = est; return est = t; };
  const views = new Set(); let raf = 0, last = 0;
  const tick = now => { raf = 0; const dt = Math.min(.1, (now - last) / 1000), t = clock(now); last = now; let any = false; for (const v of views) if (v.awake()) { any = true; v.draw(t, dt); } if (any) raf = requestAnimationFrame(tick); };
  const wake = () => { if (raf || document.hidden || ![...views].some(v => v.awake())) return; last = performance.now(); raf = requestAnimationFrame(tick); };
  const poke = () => { const t = clock(performance.now()); for (const v of views) if (!v.awake()) v.draw(t, 0); };

  // ---------- a line whose words can be lit ----------
  const has = l => !!l && !!l.text, RTL = /[\u0590-\u08FF]/;
  function build(line, tag = 'div') {
    const el = make(tag, 'll' + (line.words ? '' : ' whole') + (RTL.test(line.text) ? ' rtl' : '')); let part = null; el.words = [];
    for (const { text } of line.words || line.text.split(/(?<=\s)/).map(text => ({ text }))) {
      if (/^\s/.test(text) && part) { el.append(' '); part = null; }
      if (!part) el.append(part = make('span', 'lp')); // syllables of one word stay together
      const w = make('span', 'lw'); w.textContent = w.dataset.t = text.trim(); part.append(w); el.words.push(w); w.at = 0;
      if (/\s$/.test(text)) { el.append(' '); part = null; }
    }
    return el;
  }
  // Light up to a word. Only the word being sung changes on each frame.
  function light(el, word, part) {
    el.words.forEach((w, i) => { const p = i < word ? 1 : i === word ? part : 0; if (w.at === p) return; w.at = p; w.classList.toggle('on', p === 1); w.classList.toggle('now', p > 0 && p < 1); if (p > 0 && p < 1) w.style.setProperty('--p', p.toFixed(3)); });
  }
  const all = (el, on) => light(el, on ? 1e9 : -1, 0);

  // ---------- the thread: strands of light shaped by how loud the song is from beginning to end ----------
  function shape(peaks) { // the loudness, smoothed until only the arc of the song is left
    const n = 72; if (!peaks || !peaks.length) return Array(n + 1).fill(.6);
    const r = Array.from({ length: n + 1 }, (_, i) => { let sum = 0, all = 0; const c = i / n * (peaks.length - 1); for (let j = Math.max(0, Math.floor(c - 9)); j < Math.min(peaks.length, c + 10); j++) { const w = Math.exp(-((j - c) ** 2) / 22); sum += peaks[j] * w; all += w; } return sum / all; }), lo = Math.min(...r), hi = Math.max(...r);
    return r.map(v => .3 + .7 * (v - lo) / (hi - lo || 1));
  }
  function thread(host, look = () => ({})) {
    const c = make('canvas', 'lyr-thread'), g = c.getContext('2d'), a = { amp: .35, turn: .3, lift: 0, at: 0 }; let W = 0, H = 0, ph = 2.1, of, arc; host.append(c);
    const size = () => { const d = Math.min(2, devicePixelRatio || 1); W = c.clientWidth; H = c.clientHeight; c.width = Math.round(W * d); c.height = Math.round(H * d); g.setTransform(d, 0, 0, d, 0, 0); };
    return {
      el: c, size, off: () => c.remove(),
      draw(dt) {
        if (!W || !H) { size(); if (!W || !H) return; }
        const t = M.track; if (!t) return; if (of !== t.peaks || !arc) arc = shape(of = t.peaks);
        const L = still() ? { energy: .5, mid: .4, treble: .2, bass: .4 } : M.levels(), k = s => dt ? 1 - Math.exp(-dt / s) : 1, to = clamp(M.time / (M.duration || 1), 0, 1);
        a.amp += (.28 + L.energy * .72 - a.amp) * k(1.1); a.turn += (L.mid - a.turn) * k(1.8); a.lift += (L.treble - a.lift) * k(1.4); a.at += (to - a.at) * (Math.abs(to - a.at) > .05 ? k(.5) : k(.2));
        if (!still()) ph += dt * (.2 + a.turn * .22);
        const o = look(), tint = rgb(o.tint || t.tint), dark = o.dark !== false, hot = dark ? mix(tint, [255, 250, 244], .72) : mix(tint, [30, 14, 12], .72), base = dark ? mix(tint, [255, 250, 246], .3) : mix(tint, [40, 18, 16], .45), N = H < 90 ? 7 : 13, S = arc.length - 1, h = H * .47;
        g.clearRect(0, 0, W, H); g.lineJoin = 'round';
        const fade = g.createLinearGradient(0, 0, W, 0), glint = g.createLinearGradient(0, 0, W, 0), x = clamp(a.at, .001, .999), wide = .17;
        [[0, 0], [.14, .55], [.5, .75], [.86, .55], [1, 0]].forEach(([p, v]) => fade.addColorStop(p, css(base, v)));
        const edge = p => Math.min(1, p / .08, (1 - p) / .08); [[0, 0], [clamp(x - wide, 0, 1), 0], [x, .95 * clamp(edge(x) + .25, 0, 1)], [clamp(x + wide * .55, 0, 1), 0], [1, 0]].forEach(([p, v]) => glint.addColorStop(p, css(hot, v)));
        const line = u => { const pts = []; for (let i = 0; i <= S; i++) { const q = i / S, env = Math.sin(Math.PI * q) ** .9 * arc[i] * a.amp; pts.push([q * W, H / 2 + env * h * (Math.sin(q * 6.4 - ph + u * .55) * .56 + Math.sin(q * 11.8 + ph * .62 + u * (.7 + a.turn)) * .2 + u * .34 * Math.sin(q * 7.2 - ph * .5 + 1))]); } return pts; };
        const trace = (p, back) => { p = back ? [...p].reverse() : p; back ? g.lineTo(...p[0]) : g.moveTo(...p[0]); for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); g.lineTo(...p[p.length - 1]); };
        const all = Array.from({ length: N }, (_, i) => line(i / (N - 1) * 2 - 1)), mid = N >> 1;
        // a veil between the strands, then the strands, then the light where the song is now
        g.globalAlpha = dark ? .13 : .1; g.fillStyle = fade; for (let i = 0; i < N - 1; i += 2) { g.beginPath(); trace(all[i]); trace(all[Math.min(N - 1, i + 2)], true); g.fill(); }
        all.forEach((p, i) => { const near = 1 - Math.abs(i - mid) / (mid + 1); g.beginPath(); trace(p); g.lineWidth = i === mid ? 1.7 : .8; g.globalAlpha = .16 + near ** 2 * .84; g.strokeStyle = fade; g.stroke(); g.globalAlpha = .3 + near * .7; g.strokeStyle = glint; g.stroke(); if (i === mid) { g.globalAlpha = .1; g.lineWidth = H < 90 ? 6 : 14; g.stroke(); g.globalAlpha = .2; g.lineWidth = 5; g.stroke(); } });
        g.globalAlpha = 1;
      }
    };
  }

  // ---------- lyrics inside a window, a phone sheet or the widget ----------
  function render(host, { mode = 'full', align = 'left', seek = true, visual = true } = {}) {
    const two = mode === 'two', el = make('div', `lyr-in lyr-${two ? 'two' : 'full'} a-${align}`); let lines = null, of = null, rows = [], at = -2, th = null, hold = 0, inView = true, gone = false; host.append(el);
    const go = i => { const by = M.songTime - M.time; if (!M.on) return M.play(); M.seek(Math.max(0, lines[i].time - by + .01)); if (!M.playing) M.play(); hold = 0; at = -2; poke(); };
    function fill() {
      const t = M.track, next = t && !t.instrumental ? M.lines() : null; if (t === of && next === lines && (rows.length || th || !visual)) return; of = t; lines = next; rows = []; at = -2; hold = 0; th && th.off(); th = null; el.textContent = ''; el.classList.toggle('bare', !lines);
      if (!lines) { if (visual && t) th = thread(el, () => ({ dark: lum((getComputedStyle(el).color.match(/[\d.]+/g) || [255, 255, 255]).slice(0, 3).map(Number)) > .3, tint: getComputedStyle(el).getPropertyValue('--lyr-ink').trim() || null })); return; }
      if (two) return;
      const list = make('div', 'lyr-list'); if (seek) { list.setAttribute('role', 'group'); list.setAttribute('aria-label', 'Lyrics'); }
      rows = lines.map((l, i) => { if (!has(l)) return null; const r = build(l, seek ? 'button' : 'div'); if (seek) { r.type = 'button'; r.tabIndex = rows.length ? -1 : 0; r.setAttribute('aria-label', l.text); r.onclick = () => go(i); } list.append(r); return r; });
      const first = rows.find(Boolean); if (seek && first) rows.forEach(r => r && (r.tabIndex = r === first ? 0 : -1)); el.append(list);
    }
    const center = (r, smooth) => el.scrollTo({ top: r.offsetTop + r.offsetHeight / 2 - el.clientHeight * .42, behavior: smooth && !still() ? 'smooth' : 'auto' });
    function draw(t, dt) {
      if (gone) return; if (th) return th.draw(dt); if (!lines) return;
      const f = AG.lyrics.find(lines, t);
      if (two) {
        if (f.line !== at) {
          const near = [f.line, f.line + 1].map(i => lines[i]), jump = f.line !== at + 1 || at === -2; at = f.line; let i = f.line + 1; while (i < lines.length && !has(lines[i])) i++;
          rows.forEach(r => { if (!r) return; r.className = r.className.replace(/ (cur|nxt)/g, '') + ' past'; setTimeout(() => r.remove(), 600); });
          rows = [has(near[0]) ? near[0] : null, lines[i] || null].map((l, n) => { if (!l) return null; const r = build(l); r.classList.add(n ? 'nxt' : 'cur'); if (!jump && !still()) r.classList.add('in'); el.append(r); return r; });
          el.offsetWidth; rows.forEach(r => r && r.classList.remove('in')); if (rows[0]) all(rows[0], !lines[f.line].words);
        }
      } else if (f.line !== at) {
        const was = at; at = f.line; rows.forEach((r, i) => { if (!r) return; r.classList.toggle('cur', i === at); r.classList.toggle('past', i < at); r.toggleAttribute('aria-current', i === at); if (i !== at) all(r, false); else if (!lines[i].words) all(r, true); });
        const r = rows[at] || rows[rows.findIndex((r, i) => r && i >= at)]; if (r && performance.now() > hold) center(r, was !== -2);
      }
      const now = two ? rows[0] : rows[at]; if (now && lines[at].words) light(now, f.word, f.part);
    }
    // Scrolling by hand is respected; the song takes over again after a moment.
    const own = () => { hold = performance.now() + 3500; clearTimeout(own.t); own.t = setTimeout(() => { at = -3; poke(); wake(); }, 3600); };
    const key = e => { const n = { ArrowDown: 1, ArrowUp: -1 }[e.key], f = rows.filter(Boolean), i = f.indexOf(document.activeElement), to = e.key === 'Home' ? 0 : e.key === 'End' ? f.length - 1 : n ? clamp(i + n, 0, f.length - 1) : -1; if (i < 0 || to < 0) return; e.preventDefault(); e.stopPropagation(); f.forEach((r, j) => { r.tabIndex = j === to ? 0 : -1; }); f[to].focus({ preventScroll: true }); center(f[to], true); own(); };
    if (!two) { ['wheel', 'touchmove'].forEach(n => el.addEventListener(n, own, { passive: true })); if (seek) el.addEventListener('keydown', key); }
    const see = new IntersectionObserver(([e]) => { inView = e.isIntersecting; if (inView) { at = at === -2 ? -2 : -3; poke(); wake(); } }), fit = new ResizeObserver(() => { th && th.size(); const r = rows[at]; if (!two && r && performance.now() > hold) center(r); poke(); });
    const view = { awake: () => !gone && inView && M.playing, draw }, upd = () => { fill(); poke(); wake(); }, time = () => { if (!view.awake()) poke(); };
    const nudged = () => { at = -3; upd(); };
    views.add(view); see.observe(el); fit.observe(el); JOS.on('music', upd); JOS.on('musiclist', upd); JOS.on('musictime', time); JOS.on('musicset', nudged); upd();
    return () => { if (gone) return; gone = true; views.delete(view); see.disconnect(); fit.disconnect(); clearTimeout(own.t); JOS.off('music', upd); JOS.off('musiclist', upd); JOS.off('musictime', time); JOS.off('musicset', nudged); th && th.off(); el.remove(); };
  }

  // ---------- on the wallpaper ----------
  // big: text size as a part of the free width, with limits. near: size of the lines around it. wide: longest line in em. anchor: where the current line sits
  const STYLES = {
    floating: { big: .07, min: 24, max: 80, near: .48, gap: .66, wide: 15, anchor: 'middle', rows: 3 },
    cinematic: { big: .036, min: 20, max: 42, near: .66, gap: .5, wide: 25, anchor: 'bottom', rows: 2 },
    immersive: { big: .2, min: 34, max: 230, near: .2, gap: .34, wide: 99, anchor: 'middle', rows: 4 },
    letter: { big: .062, min: 23, max: 72, near: .54, gap: .74, wide: 17, anchor: 'middle', rows: 3 }
  };
  let stage = null, back = null;
  const rel = (r, d) => ({ x: r.left - d.left, y: r.top - d.top, r: r.right - d.left, b: r.bottom - d.top });

  // The largest sensible empty rectangle: every pair of vertical edges is tried, and the empty stretches between them are scored.
  function room(style) {
    const d = desk.getBoundingClientRect(), k = desk.clientWidth / (d.width || 1) || 1, W = desk.clientWidth, H = desk.clientHeight, pad = W < 761 ? 12 : 26;
    const solid = [...$$('#widgets>*'), ...$$('#folders .fo'), $('#dock'), ...$$('[data-keep-clear]')].filter(e => e && !stage?.el.contains(e) && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden').map(e => { const r = rel(e.getBoundingClientRect(), d); return { x: r.x * k - pad, y: r.y * k - pad * .7, r: r.r * k + pad, b: r.b * k + pad * .7 }; }).filter(r => r.r - r.x > pad * 2 + 4);
    const dockTop = Math.min(H, ...solid.filter(r => r.y > H * .7 && r.r - r.x > W * .3).map(r => r.y)), xs = [...new Set([pad, W - pad, ...solid.flatMap(r => [r.x, r.r])].filter(x => x >= pad && x <= W - pad).map(Math.round))].sort((a, b) => a - b), want = STYLES[style]; let best = null;
    for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) {
      const x = xs[i], r = xs[j], w = r - x; if (w < 200) continue; let y = pad * .6;
      const cut = solid.filter(s => s.x < r && s.r > x).sort((a, b) => a.y - b.y); cut.push({ y: Math.min(H - pad * .6, dockTop), b: H });
      for (const s of cut) { const h = s.y - y; if (h > 74) { const off = Math.abs((x + r) / 2 - W / 2) / W, low = style === 'cinematic' ? (H - s.y) / H : 0, score = Math.min(w, want.wide * 60) ** 1.3 * Math.min(h, style === 'immersive' ? 9e9 : H * .62) * (1 - off * .9) * (1 - low * .8); if (!best || score > best.score) best = { score, x, y, w, h }; } y = Math.max(y, s.b); }
    }
    if (!best) return null;
    // A little narrower and centred on the screen looks more deliberate than using every pixel.
    const half = Math.min(W / 2 - best.x, best.x + best.w - W / 2); if (style !== 'immersive' && half * 2 > best.w * .72) { best.x = W / 2 - half; best.w = half * 2; }
    return best;
  }

  // How bright the wallpaper is behind the text, 0 to 1, from its small version.
  const sample = make('canvas'); sample.width = 64; sample.height = 36; let wallOf = null, pixels = null;
  function backdrop(box) {
    const live = JOS.living && JOS.living.tone; if (live != null) return live;
    const w = JOS.wall; if (!w) return .1;
    if (wallOf !== w.id) { wallOf = w.id; pixels = null; const im = new Image(); im.onload = () => { if (wallOf !== w.id) return; try { const g = sample.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, 64, 36); pixels = g.getImageData(0, 0, 64, 36).data; } catch (e) { } if (stage) stage.dress(); }; im.src = w.small || w.src; }
    if (!pixels) return w.dark ? .1 : .7;
    const W = desk.clientWidth, H = scr.clientHeight, x0 = Math.floor(box.x / W * 64), x1 = Math.ceil((box.x + box.w) / W * 64), y0 = Math.floor((box.y + 32) / H * 36), y1 = Math.ceil((box.y + box.h + 32) / H * 36); let sum = 0, n = 0;
    for (let y = clamp(y0, 0, 35); y < clamp(y1, 1, 36); y++) for (let x = clamp(x0, 0, 63); x < clamp(x1, 1, 64); x++) { const i = (y * 64 + x) * 4; sum += lum([pixels[i], pixels[i + 1], pixels[i + 2]]); n++; }
    return sum / (n || 1) * (root.classList.contains('dark') ? .5 : 1);
  }
  // Text colour, the colour of the soft shade behind it and how strong that has to be.
  function palette(track, box) {
    const pick = M.get('color'), letter = M.get('style') === 'letter', bg = backdrop(box), tint = rgb(track.tint), deep = rgb((track.colors || [])[2] || track.tint); let ink, light = bg < (JOS.wall && JOS.wall.dark ? .55 : .34); // on a mixed photo light text with a shade reads better than dark text
    if (pick === 'white') ink = [255, 255, 255]; else if (pick === 'cream') ink = [246, 231, 204]; else if (/^#[\da-f]{6}$/i.test(pick)) ink = rgb(pick);
    else if (light) ink = letter ? mix([248, 233, 205], tint, .06) : mix([255, 252, 248], tint, hue(tint) > .12 ? .15 : .06);
    else { ink = letter ? [66, 38, 24] : mix(deep, [18, 10, 12], .45); while (lum(ink) > .035) ink = ink.map(v => v * .86); }
    if (pick !== 'auto') light = lum(ink) > .22;
    const under = light ? [8, 5, 8] : [255, 251, 246], c = contrast(lum(ink), bg), need = clamp((7 - c) / 8, 0, .4);
    return { ink, light, under, shade: clamp(M.get('shade') * .95 + (M.get('shade') > 0 ? need * .8 : 0), 0, .92), dim: (.42 + need * .45).toFixed(2), tint: light ? tint : mix(tint, [60, 20, 20], .35) };
  }

  function mount() {
    const el = make('div', 'lyr'), air = make('i', 'lyr-air'), shade = make('i', 'lyr-shade'), box = make('div', 'lyr-box'); el.setAttribute('aria-hidden', 'true'); box.append(shade); el.append(air, box); desk.prepend(el);
    let rect = null, lines = null, of = null, cur = -2, gap = null, els = new Map(), sizes = new Map(), th = null, thOn = false, look = {}, shown = false, covered = false, S, style, due = 0, look2 = 0;
    const s = {
      el, get rect() { return rect; }, get covered() { return covered; }, get shown() { return shown; },
      awake: () => shown && M.playing, draw, dress, plan, check,
      off() { ro.disconnect(); mo.disconnect(); clearTimeout(plan.t); views.delete(s); JOS.off('look', plan); JOS.off('wins', check); JOS.off('musictime', check); th && th.off(); el.remove(); }
    };
    // Icons can be dragged, the widgets grow and the dock changes size: measure again when they have settled.
    function plan() { clearTimeout(plan.t); plan.t = setTimeout(layout, 180); }
    const ro = new ResizeObserver(plan), mo = new MutationObserver(plan); [desk, $('#widgets'), $('#dock')].forEach(e => e && ro.observe(e));
    mo.observe($('#folders'), { subtree: true, attributes: true, attributeFilter: ['style'] }); mo.observe($('#widgets'), { childList: true }); mo.observe(scr, { attributes: true, attributeFilter: ['class'] }); JOS.on('look', plan); JOS.on('wins', check); JOS.on('musictime', check);

    function layout() {
      if (!el.isConnected || $('.fo.held')) return; style = STYLES[M.get('style')] ? M.get('style') : 'floating'; S = STYLES[style]; rect = room(style);
      const f = M.get('font'), serif = f === 'serif' || f === 'auto' && style === 'letter', m = still() ? 'none' : M.get('motion');
      el.className = `lyr s-${style} a-${M.get('align')} f-${serif ? 'serif' : 'sans'} m-${m}` + (shown ? ' in' : ''); el.style.setProperty('--o', M.get('opacity'));
      if (rect) { box.style.cssText = `left:${rect.x}px;top:${rect.y}px;width:${rect.w}px;height:${rect.h}px`; }
      sizes.clear(); els.forEach(e => e.remove()); els.clear(); cur = -2; gap = null; th && th.size(); dress(); check(); if (shown) draw(clock(performance.now()), 0);
    }
    function dress() { if (!rect || !M.track) return; const at = M.get('place') === 'auto' ? S.anchor : M.get('place'), h = rect.h * (style === 'immersive' ? .8 : .36); look = palette(M.track, { ...rect, y: rect.y + (at === 'top' ? 0 : at === 'bottom' ? rect.h - h : (rect.h - h) / 2), h }); // only the part that has text on it
      el.classList.toggle('ink-dark', !look.light); for (const [k, v] of Object.entries({ ink: css(look.ink), glow: css(look.tint, .26), under: look.under.map(Math.round).join(' '), shade: look.shade.toFixed(3), low: look.dim })) el.style.setProperty('--' + k, v); }

    // A window over a good part of the text puts the layer to rest. Two limits, so it does not flicker at the edge.
    function check() {
      const now = performance.now(); if (!S || now - look2 < 200 && now > look2) { clearTimeout(check.t); check.t = setTimeout(check, 210); return; } look2 = now;
      const wins = JOS.wm ? JOS.wm.visible() : []; let hit = 0;
      if (rect && wins.length) { const d = desk.getBoundingClientRect(), rs = wins.map(w => rel(w.getBoundingClientRect(), d)), h = style === 'cinematic' ? .5 : 1; for (let i = 0; i < 12; i++) for (let j = 0; j < 8; j++) { const x = rect.x + rect.w * (.08 + .84 * i / 11), y = rect.y + rect.h * (1 - h + h * (.12 + .76 * j / 7)); if (rs.some(r => x > r.x && x < r.r && y > r.y && y < r.b)) hit++; } hit /= 96; }
      covered = hit > (covered ? .14 : .26); show();
    }
    function show() {
      const on = !!rect && !covered && M.playing && body.classList.contains('full') && !scr.classList.contains('locked'); if (on === shown) return; shown = on; el.classList.toggle('in', on);
      if (on) { cur = -2; draw(clock(performance.now()), 0); wake(); }
    }

    // The size of a line, once: as large as its style asks and never outside the free space.
    function fit(i) {
      let z = sizes.get(i); if (z) return z; const e = els.get(i), big = style === 'immersive';
      const k = M.get('size'), cap = big ? rect.h * .72 : rect.h * (rect.h < 260 ? .5 : .56); let px = size();
      if (big) px = Math.min(px, Math.sqrt(rect.w * rect.h * .62 / Math.max(6, lines[i].text.length * .56)) * k); // fill the space with this many letters
      e.style.maxWidth = Math.min(rect.w, px * S.wide) + 'px';
      for (let n = 0; n < 14; n++) { e.style.fontSize = px + 'px'; e.style.maxWidth = Math.min(rect.w, px * S.wide) + 'px'; const wide = Math.max(0, ...[...e.children].map(c => c.offsetWidth)); if (e.offsetHeight <= cap && wide <= rect.w && (e.offsetHeight <= px * 1.3 * S.rows || px <= S.min)) break; px *= .92; }
      sizes.set(i, z = { px, h: e.offsetHeight, w: e.offsetWidth }); return z;
    }
    const size = () => clamp(Math.max(rect.w * S.big, Math.min(rect.w * S.big * 1.5, S.min * 1.35)), S.min, S.max) * M.get('size'), near = i => Math.max(S.near, Math.min(.8, 14 / fit(i).px)); // the lines around it never get too small to read
    const get = i => { let e = els.get(i); if (!e) { e = build(lines[i]); e.classList.add('lyr-line', 'fresh'); box.append(e); els.set(i, e); fit(i); } return e; };
    const put = (i, y, scale, cls, fresh) => { const e = get(i); if (e.classList.contains('fresh')) { e.style.transform = `translate(var(--ax),${y + (fresh || 0)}px) scale(${scale})`; e.offsetWidth; e.classList.remove('fresh'); } e.style.transform = `translate(var(--ax),${y}px) scale(${scale})`; e.classList.remove('prev', 'cur', 'next', 'gone'); e.classList.add(cls); };

    function place(i, blank) {
      const step = d => { let j = i + d; while (lines[j] && !has(lines[j])) j += d; return lines[j] ? j : -1; }, p = step(-1), n = step(1), keep = new Set(), k = S.near, H = rect.h, kn = n >= 0 ? (get(n), near(n)) : k, kp = p >= 0 ? (get(p), near(p)) : k;
      const c = blank ? -1 : i, base = size(), ch = c >= 0 ? (get(c), fit(c).h) : base * 1.2, g = (style === 'immersive' ? Math.min(60, H * .07) : base * S.gap), nh = n >= 0 ? fit(n).h * kn : 0, ph = p >= 0 ? fit(p).h * kp : 0;
      const where = M.get('place') === 'auto' ? S.anchor : M.get('place'), tail = Math.min(base * 1.25 * k * 1.1, H * .2) + g; // room kept for one more row, so the current line stays put
      let y = where === 'top' ? tail : where === 'bottom' ? H - ch - (style === 'cinematic' ? Math.max(tail, nh + g) : tail) - 4 : (H - ch) / 2; y = clamp(y, 0, Math.max(0, H - ch));
      if (c >= 0) { put(c, y, 1, 'cur', clamp(H - y - ch, 0, base * .7)); keep.add(c); }
      const py = y - g - ph, ny = y + ch + g; if (p >= 0 && py >= 0) { put(p, py, kp, 'prev', -8); all(get(p), true); keep.add(p); } if (n >= 0 && ny + nh <= H) { put(n, ny, kn, 'next', clamp(H - ny - nh, 0, base * .5)); keep.add(n); }
      els.forEach((e, j) => { if (keep.has(j)) return; e.classList.remove('prev', 'cur', 'next'); e.classList.add('gone'); e.style.transform = `translate(var(--ax),${j < i ? Math.max(0, py - 10) : Math.min(H - fit(j).h * near(j), ny + 14)}px) scale(${near(j)})`; els.delete(j); sizes.delete(j); setTimeout(() => e.remove(), 900); });
      const cw = c >= 0 ? fit(c).w : rect.w * .5, sh = ch + (keep.has(p) ? ph + g : 0) + (keep.has(n) ? nh + g : 0), top = keep.has(p) ? py : y, a = M.get('align'), cx = a === 'left' ? cw / 2 : a === 'right' ? rect.w - cw / 2 : rect.w / 2;
      shade.style.transform = `translate(${cx}px,${top + sh / 2}px) scale(${Math.max(cw, 260) * 2.1 / 100},${Math.max(sh, 90) * 2.5 / 100})`;
      box.style.setProperty('--ty', y + ch / 2 + 'px');
    }
    function threadOn(on, small) {
      if (on && !th) { th = thread(box, () => ({ dark: look.light, tint: M.get('color') === 'auto' ? null : M.get('color') === 'white' ? '#FFFFFF' : M.get('color') === 'cream' ? '#F6E7CC' : M.get('color') })); th.el.offsetWidth; }
      if (th) { const was = th.el.classList.contains('small'); th.el.classList.toggle('small', small); if (was !== small) th.size(); th.el.classList.toggle('on', on); } if (on !== thOn) { thOn = on; if (!on) { const old = th; th = null; old && setTimeout(old.off, 900); } }
    }
    function draw(t, dt) {
      if (!rect || !M.track) return; if (of !== M.track) { of = M.track; dress(); }
      const want = of.instrumental ? null : M.lines(); if (want !== lines) { lines = want; els.forEach(e => { e.classList.add('gone'); setTimeout(() => e.remove(), 700); }); els.clear(); sizes.clear(); cur = -2; gap = null; }
      if (!lines) { if (cur !== 'art') { cur = 'art'; const low = (M.get('place') === 'auto' ? S.anchor : M.get('place')); box.style.setProperty('--ty', { top: rect.h * .22, middle: rect.h * .5, bottom: rect.h * (style === 'cinematic' ? .84 : .76) }[low] + 'px'); shade.style.transform = `translate(${rect.w / 2}px,${rect.h / 2}px) scale(0)`; } threadOn(true, false); return th.draw(dt); }
      const f = AG.lyrics.find(lines, t), l = lines[f.line]; let j = f.line + 1; while (lines[j] && !has(lines[j])) j++;
      const until = lines[j] ? lines[j].time - t : 1e9, done = l && l.end && t > l.end + 1.2 && until > 2.5, blank = !has(l) || !!done; // nobody sings: before the first line, in a break, after the last
      if (f.line !== cur || blank !== gap) { cur = f.line; gap = blank; place(f.line, blank); if (!blank) all(els.get(f.line), !l.words); }
      const rest = blank && until > (thOn ? .7 : 3.2); if (rest || thOn) threadOn(rest, true); if (rest) th.draw(dt);
      if (!blank && l.words) light(els.get(f.line), f.word, f.part);
    }
    views.add(s); layout(); requestAnimationFrame(show); return s;
  }

  function sync() {
    const want = M.on && !M.live && M.get('effects') && M.get('lyrics') && M.get('style') !== 'mini';
    if (want) { clearTimeout(back); back = null; if (!stage) stage = mount(); stage.check(); poke(); wake(); }
    else if (stage && !back) { stage.el.classList.remove('in'); back = setTimeout(() => { stage && stage.off(); stage = back = null; }, 700); }
  }
  JOS.on('music', sync); JOS.on('musicset', () => { if (stage) stage.plan(); sync(); }); JOS.on('musictime', () => { if (stage && !stage.awake()) return; wake(); });
  new MutationObserver(sync).observe(body, { attributes: true, attributeFilter: ['class'] }); new MutationObserver(sync).observe(scr, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { poke(); wake(); } });
  JOS.lyrics = { render, thread, dress: () => stage && stage.dress(), get stage() { return stage; } };
  sync();
})();
