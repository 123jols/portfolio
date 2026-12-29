// Live Lyrics, the director: reads timed lyrics and decides how every phrase is set, where each word stands and how it arrives and leaves.
// No screen here, only numbers, and nothing random: the same song in the same theme is always staged the same way, so seeking and pausing just work.
(root => {
  const AG = root.AG = root.AG || {};
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ h >>> 13) >>> 0; };
  const dice = seed => { let a = hash(String(seed)); return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const draw = (r, table) => { const list = Object.entries(table).filter(x => x[1] > 0); let n = r() * list.reduce((s, x) => s + x[1], 0); for (const [k, w] of list) if ((n -= w) <= 0) return k; return list[0]?.[0]; };

  // ---------- themes ----------
  // type: hero (oversized), soft (the small words between), small (supporting lines). At most two families in a theme.
  // comps: how often each composition is chosen. moves: entrances for the large words and the small ones. out: how a phrase leaves.
  const BODONI = (w = 800, o) => ({ f: 'bodoni', w, up: true, ...o }), GROT = (w = 800, o) => ({ f: 'archivo', w, up: true, ...o }), DM = (w = 500, o) => ({ f: 'dm', w, ...o }), SERIF = o => ({ f: 'serif', w: 400, ...o });
  const themes = {
    velvet: { name: 'Velvet', note: 'Red silk and ivory type', back: 'cloth', colors: ['#920E24', '#390810', '#E8C9A0', '#10090C'], ink: '#FFF5E5', accent: '#E8C9A0', tone: .06, shadow: .85, lit: .5, tint: .2,
      type: { hero: BODONI(800), soft: BODONI(500, { up: false, it: true }), small: DM(500) }, comps: { lockup: 5, giant: 4, stairs: 3, split: 3, calm: 2, side: 2, arc: 1 }, moves: { hero: { silk: 9, grow: 1 }, weak: { silk: 3, blur: 1 } }, out: { silk: 3, blur: 1 }, decor: .45 },
    moonlight: { name: 'Moonlight', note: 'Silver light on night clouds', back: 'moon', colors: ['#BFCBDD', '#34435C', '#EEF2F8', '#060910'], ink: '#EDF1F8', accent: '#D2DCEB', tone: .09, shadow: .8, lit: .2,
      type: { hero: DM(400, { up: false }), soft: SERIF({ it: true }), small: DM(500) }, comps: { lockup: 3, giant: 3, calm: 3, stairs: 2, split: 2, arc: 2 }, moves: { hero: { blur: 4, silk: 2, grow: 1 }, weak: { blur: 3, wipe: 1 } }, out: { sink: 1, blur: 3 }, decor: .1 },
    golden: { name: 'Golden Hour', note: 'Amber light over warm water', back: 'sunset', colors: ['#FF9A3D', '#A33A1F', '#FFD9A0', '#2A0F14'], ink: '#FFF3DF', accent: '#FFE3B4', tone: .3, shadow: .6, lit: .18,
      type: { hero: SERIF({ up: false }), soft: SERIF({ it: true }), small: DM(500) }, comps: { calm: 4, lockup: 3, arc: 3, split: 2, stairs: 2, giant: 3 }, moves: { hero: { blur: 3, silk: 3, grow: 1 }, weak: { blur: 3 } }, out: { blur: 3, lift: 2 }, decor: .2 },
    midnight: { name: 'Midnight', note: 'Deep navy and electric blue', back: 'beams', colors: ['#2F6BFF', '#0D2A6B', '#A9C6FF', '#050A1C'], ink: '#EEF4FF', accent: '#B9CFFF', tone: .1, shadow: .7, lit: .22,
      type: { hero: GROT(800, { st: 'extra-condensed' }), soft: SERIF({ it: true }), small: SERIF() }, comps: { lockup: 4, giant: 4, side: 3, tilt: 2, wall: 2, stairs: 2 }, moves: { hero: { slide: 3, far: 2, wipe: 2 }, weak: { slide: 2, blur: 2 } }, out: { pass: 1, blur: 3 }, decor: .4 },
    sakura: { name: 'Sakura', note: 'Soft pink petals and cream', back: 'petals', colors: ['#F4B6C4', '#E88BA2', '#FFF3EA', '#F9DDE0'], ink: '#571A31', accent: '#A02C50', tone: .78, shadow: .12, lit: 0, light: true,
      type: { hero: SERIF({ up: false }), soft: SERIF({ it: true }), small: DM(450) }, comps: { calm: 5, arc: 3, stairs: 3, split: 3, giant: 2, lockup: 1 }, moves: { hero: { blur: 3, letters: 2, wipe: 1 }, weak: { blur: 3 } }, out: { lift: 3, blur: 3 }, decor: .15 },
    mono: { name: 'Monochrome', note: 'Black and white, like a fashion page', back: 'photo', colors: ['#E8E6E1', '#4B4A48', '#FFFFFF', '#0A0A0A'], ink: '#FFFFFF', accent: '#FFFFFF', tone: .16, shadow: .5, lit: 0,
      type: { hero: BODONI(700), soft: BODONI(400, { up: false, it: true }), small: DM(500) }, comps: { lockup: 4, split: 4, side: 3, giant: 3, stairs: 2, calm: 1 }, moves: { hero: { wipe: 4, slide: 1, grow: 1 }, weak: { wipe: 2, fade: 1 } }, out: { wipe: 3, blur: 1 }, decor: .3 },
    kinetic: { name: 'Kinetic', note: 'Bold colour that moves with the words', back: 'planes', colors: ['#2B3FF2', '#FF4B2B', '#FFB800', '#121013'], ink: '#FFF4E2', accent: '#FFB800', tone: .35, shadow: 0, lit: 0, flat: true,
      grounds: [['#2B3FF2', '#FFF4E2', '#FFB800', '#1E2CC4'], ['#FF4B2B', '#1A0B08', '#FFF4E2', '#E93A1B'], ['#FFB800', '#17120A', '#D9280B', '#F2A500'], ['#FFF1DC', '#141012', '#2B3FF2', '#FFC9DC'], ['#141114', '#FFF1DC', '#FF4B2B', '#262026'], ['#FF9EC7', '#2A0716', '#B3123E', '#F783B4']],
      type: { hero: GROT(900, { st: 'condensed' }), soft: SERIF({ it: true }), small: GROT(600, { up: false }) }, comps: { giant: 5, lockup: 4, tilt: 4, stairs: 3, ring: 2, side: 2, arc: 1 }, moves: { hero: { stretch: 4, slide: 3, letters: 3, grow: 2 }, weak: { slide: 2, letters: 1 } }, out: { stretch: 2, slide: 3 }, decor: .35 },
    chrome: { name: 'Chrome', note: 'Liquid metal in a dark studio', back: 'chrome', colors: ['#C6CCD4', '#2E3238', '#F7FAFD', '#08090B'], ink: '#EDF0F4', accent: '#D6DCE4', tone: .1, shadow: .9, lit: .08, metal: 1,
      type: { hero: GROT(850, { st: 'expanded' }), soft: GROT(500, { st: 'expanded', up: false }), small: GROT(500, { st: 'expanded', up: false }) }, comps: { lockup: 4, giant: 4, wall: 3, stairs: 2, split: 2, side: 1 }, moves: { hero: { far: 3, stretch: 2, turn: 2 }, weak: { blur: 3, wipe: 1 } }, out: { sink: 2, blur: 2 }, decor: .2 },
    perspective: { name: 'Perspective', note: 'Type with real depth', back: 'hall', colors: ['#E4B98B', '#3A2A2A', '#FBE9D2', '#0B090B'], ink: '#FBF3E8', accent: '#E9B27C', tone: .1, shadow: .9, lit: .15,
      type: { hero: GROT(820, { st: 'normal' }), soft: SERIF({ it: true }), small: SERIF() }, comps: { wall: 6, floor: 3, ring: 3, giant: 2, side: 1, tilt: 1 }, moves: { hero: { near: 3, far: 3, turn: 3 }, weak: { far: 2, turn: 1 } }, out: { pass: 4, sink: 2 }, decor: .25 },
    minimal: { name: 'Minimal', note: 'Quiet type, window light', back: 'paper', colors: ['#E9E3D8', '#CFC6B6', '#FFFDF7', '#EFEAE0'], ink: '#1D1A18', accent: '#8A4B32', tone: .85, shadow: 0, lit: 0, light: true,
      type: { hero: DM(500, { up: false }), soft: SERIF({ it: true }), small: DM(400) }, comps: { calm: 6, split: 3, stairs: 1 }, moves: { hero: { wipe: 1, blur: 2 }, weak: { blur: 1, wipe: 1 } }, out: { blur: 1 }, decor: 0 },
    poster: { name: 'Poster', note: 'Shapes and type from a printed bill', back: 'shapes', colors: ['#E0452C', '#5E8ADB', '#F0B323', '#E9E0CD'], ink: '#161312', accent: '#161312', tone: .7, shadow: 0, lit: 0, light: true, flat: true,
      type: { hero: GROT(900, { st: 'semi-condensed' }), soft: BODONI(600, { up: false, it: true }), small: BODONI(600, { up: false }) }, comps: { lockup: 5, giant: 3, side: 4, tilt: 3, split: 2, stairs: 2 }, moves: { hero: { slide: 3, wipe: 3, stretch: 1 }, weak: { wipe: 2, slide: 1 } }, out: { slide: 2, wipe: 2 }, decor: 0 }
  };

  // ---------- reading the lyrics ----------
  const WEAK = new Set(`a an the and or nor but of to in on at for from with by as is are was were be been am i we you he she it they me us him her them my your our his its their this that these those so if then than just like into onto over oh ooh ah uh yeah na la do does did not when where while who what how will would can could should have has had there here until till through every all some i'm you're we're it's i'll we'll you'll don't won't can't i've we've got get let up down out off too`.split(' '));
  const plain = w => w.toLowerCase().replace(/[’`]/g, "'").replace(/[^\p{L}\p{N}']/gu, '');
  const LATIN = /^[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}\p{N}\p{P}\p{S}\s]+$/u, RTL = /[\p{Script=Arabic}\p{Script=Hebrew}]/u, DENSE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u;
  function split(text) {
    const list = text.trim().split(/\s+/).filter(Boolean); if (RTL.test(text)) return [text.trim()];
    return list.flatMap(w => { if (!DENSE.test(w) || w.length < 6) return [w]; if (root.Intl && Intl.Segmenter) { const out = []; for (const s of new Intl.Segmenter(undefined, { granularity: 'word' }).segment(w)) { if (out.length && (!s.isWordLike || out[out.length - 1].length < 2)) out[out.length - 1] += s.segment; else out.push(s.segment); } return out; } return w.match(/.{1,5}/gu); });
  }
  // One cue is one picture on screen: a line, or part of a long line when the file really says when each word is sung.
  function cues(lines, duration) {
    const out = [], seen = new Map(), list = (lines || []).filter((l, i, all) => !i || l.time > all[i - 1].time + .02 || !all[i - 1].text);
    list.forEach((line, i) => {
      const text = (line.text || '').trim(); if (!text || /^[♪♫\s.…*-]+$/.test(text)) return;
      const next = list[i + 1]?.time ?? (duration > line.time ? duration : line.time + 8), timed = !!line.words?.length && !RTL.test(text);
      const words = timed ? line.words.map(w => ({ text: w.text.trim(), time: w.time })).filter(w => w.text) : split(text).map(w => ({ text: w, time: null })), end = line.end ?? null;
      let parts = [words];
      if (timed && words.length > 7) { // cut where the singer breathes, or at a comma
        parts = []; let rest = words; while (rest.length > 7) { let best = 4, top = -1; for (let n = 3; n <= Math.min(6, rest.length - 2); n++) { const v = rest[n].time - rest[n - 1].time + (/[,.;:!?—–-]$/.test(rest[n - 1].text) ? .5 : 0) - Math.abs(n - 5) * .04; if (v > top) { top = v; best = n; } } parts.push(rest.slice(0, best)); rest = rest.slice(best); } parts.push(rest);
      }
      parts.forEach((tokens, k) => {
        const from = k ? tokens[0].time : line.time, stop = parts[k + 1] ? parts[k + 1][0].time : next, last = timed ? (k === parts.length - 1 && end ? end : tokens[tokens.length - 1].time + .8) : end ?? from;
        const to = Math.min(stop, Math.max(last + 1.5, from + clamp(1.8 + tokens.length * .55, 3.2, 8))), key = tokens.map(t => plain(t.text)).join(' '), n = seen.get(key) || 0; seen.set(key, n + 1);
        if (to - from > .12) out.push({ n: out.length, line: i, text: tokens.map(t => t.text).join(' '), tokens, timed, from, to, last: Math.min(last, to), key, again: n, rate: tokens.length / Math.max(.3, (timed ? last : to) - from), part: k });
      });
    });
    out.forEach((c, i) => { c.next = out[i + 1]?.from ?? Infinity; c.before = out[i - 1]?.to ?? 0; }); return out;
  }
  // Which words carry the phrase: long ones, rare ones, held ones, the last one.
  function weigh(cue, common) {
    const t = cue.tokens; t.forEach((w, i) => { const p = plain(w.text), held = w.time != null ? clamp(((t[i + 1]?.time ?? cue.last) - w.time) / 1.2) : 0; w.weak = WEAK.has(p) || !p; w.score = (w.weak ? 0 : 1) + Math.min(p.length, 9) * .07 + held * .8 + (i === t.length - 1 ? .35 : 0) + (common.get(p) > 2 && !w.weak ? .25 : 0) + (/[!?]$/.test(w.text) ? .2 : 0); });
    if (t.every(w => w.weak)) [...t].sort((a, b) => b.score - a.score)[0].weak = false; const top = [...t].sort((a, b) => b.score - a.score)[0]; t.forEach(w => { w.hero = w === top; w.strong = !w.weak; });
  }

  // ---------- setting type ----------
  const tidy = (w, s) => { const x = w.replace(/^["“”(\[]+|["“”)\],;:.…]+$/g, '') || w; return s.up ? x.toLocaleUpperCase() : x; };
  // Rows that each end in a strong word, with the small words in front of it.
  function rowsOf(tokens, most) {
    let t = tokens.map(w => ({ ...w })), build = () => { const rows = []; let row = { lead: [], main: null, tail: [] }; for (const w of t) { if (w.strong) { if (row.main) { rows.push(row); row = { lead: [], main: null, tail: [] }; } row.main = w; } else if (row.main) { rows.push(row); row = { lead: [w], main: null, tail: [] }; } else row.lead.push(w); } if (row.main) rows.push(row); else if (rows.length) rows[rows.length - 1].tail = row.lead; else { row.main = row.lead.pop(); rows.push(row); } return rows; };
    let rows = build(); while (rows.length > most) { const low = t.filter(w => w.strong && !w.hero).sort((a, b) => a.score - b.score)[0]; if (!low) break; low.strong = false; rows = build(); } return rows;
  }
  function stage(cue, ctx) {
    const { theme, w: W, h: H, measure, least, r, type } = ctx, tall = H > W * 1.15, items = [], flip = ctx.flip ? -1 : 1, em = (text, s) => measure(text, s);
    const put = (tok, s, size, left, base, more) => { const text = tidy(tok.text, s), m = em(text, s); items.push({ tok, text, style: s, size, x: left + m.w * size / 2, y: base + (m.d - m.a) * size / 2, z: 0, rx: 0, ry: 0, rz: 0, w: m.w * size, h: (m.a + m.d) * size, role: tok.hero ? 'hero' : tok.strong ? 'strong' : 'weak', em: !!tok.em && !!s.it, ...more }); return m.w * size; };
    const width = (tok, s) => em(tidy(tok.text, s), s).w, capOf = s => em(s.up ? 'H' : 'h', s).a;
    // small words as a little block of lines
    function block(list, s, wide) { const lines = [[]]; let n = 0; for (const w of list) { if (n && n + w.text.length > wide) { lines.push([]); n = 0; } lines[lines.length - 1].push(w); n += w.text.length + 1; } const gap = .38, ws = lines.map(l => l.reduce((a, x, i) => a + width(x, s) + (i ? gap : 0), 0)); return { lines, ws, w: Math.max(0, ...ws), gap }; }
    function set(b, s, size, left, top, align = 0) { b.lines.forEach((l, i) => { let x = left + (b.w - b.ws[i]) * size * align; const base = top + size * (capOf(s) + i * 1.02); for (const w of l) x += put(w, s, size, x, base) + b.gap * size; }); }
    // the main editorial block. fill: width of a row, line up: where narrower rows stand
    function rows(list, box, o = {}) {
      const base = o.hero || type.hero, soft = o.soft || type.soft, slant = { ...soft, w: Math.min(700, soft.w + 60) }, rs = list.map(row => {
        const lead = [...row.lead], b = lead.length ? block(lead, soft, lead.length > 3 ? 11 : 9) : null, tail = row.tail.length ? block(row.tail, soft, 14) : null, s = row.main.em ? slant : base, mw = width(row.main, s), ratio = b ? [0, .42, .33, .27, .23][Math.min(4, b.lines.length)] : 0;
        const over = b && (o.over ?? (mw * 1.0 > 3.4 || tall)); return { row, s, b, tail, mw, ratio, over, w: mw + (b && !over ? b.w * ratio + .14 : 0) };
      });
      const most = Math.max(...rs.map(x => x.w)); rs.forEach(x => { x.size = box.w * (o.fill || 1) / x.w; }); const low = Math.min(...rs.map(x => x.size)); rs.forEach(x => { x.size = Math.min(x.size, low * (o.spread || 2.3) * (x.row.main.hero ? 1.15 : .9)); if (o.even) x.size = Math.min(x.size, low); });
      const measureH = k => rs.reduce((sum, x, i) => { const z = x.size * k, s = x.s, m = em(tidy(x.row.main.text, s), s); x.small = Math.max(least, z * (x.over ? clamp(x.mw * .4 / x.b.w, .3, .5) : x.ratio)); if (x.b && x.over) x.small = Math.min(x.small, box.w / x.b.w); x.tailSize = x.tail ? Math.max(least, z * clamp(x.mw * .36 / x.tail.w, .3, .46)) : 0; x.up = m.a; x.down = s.up ? 0 : m.d; x.top = x.over ? x.b.lines.length * x.small * 1.02 + z * .1 : 0; x.bot = x.tail ? x.tail.lines.length * x.tailSize * 1.02 + z * .1 : 0; return sum + x.top + z * (x.up + x.down * .8) + x.bot + (i ? z * .13 : 0); }, 0);
      let k = 1; for (let n = 0; n < 6; n++) { const h = measureH(k); if (h <= box.h) break; k *= Math.max(.5, box.h / h * .995); } const full = measureH(k);
      let y = box.y + (box.h - full) * (o.v ?? .5); rs.forEach((x, i) => {
        const z = x.size * k, wide = x.over || !x.b ? x.mw * z : x.b.w * x.small + z * .14 + x.mw * z, free = Math.max(0, box.w - wide), at = typeof o.at === 'function' ? o.at(i, rs.length) : o.at ?? 0; let left = box.x + free * at; if (i) y += z * .13;
        if (x.over) { set(x.b, soft, x.small, clamp(left + (x.mw * z - x.b.w * x.small) * (at > .6 ? 1 : 0), box.x, box.x + box.w), y, at > .6 ? 1 : 0); y += x.top; }
        if (x.b && !x.over) { const bh = x.b.lines.length * x.small * 1.02, low = o.low ?? (i % 2 ? 1 : 0); set(x.b, soft, x.small, left, y + (z * x.up - bh) * low + (low ? x.small * .2 : 0), 1); left += x.b.w * x.small + z * .14; }
        put(x.row.main, x.s, z, left, y + z * x.up); y += z * (x.up + x.down * .8);
        if (x.tail) { const tw = x.tail.w * x.tailSize; set(x.tail, soft, x.tailSize, clamp(left + x.mw * z - tw, box.x, Math.max(box.x, box.x + box.w - tw)), y + z * .1, 1); y += x.bot; }
      });
    }
    const all = { x: -W / 2, y: -H / 2, w: W, h: H }, most = tall ? 5 : 3, t = cue.tokens, group = { rx: 0, ry: 0, rz: 0, z: 0 }; let kind = ctx.kind, cam = {};
    if (kind === 'giant') rows(rowsOf(t.map(w => ({ ...w, strong: t.length <= (tall ? 4 : 2) || w.strong })), most), all, { spread: 3, at: i => i % 2 ? 1 : 0 });
    else if (kind === 'lockup') rows(rowsOf(t, most), all, { at: r() < .5 ? 0 : i => i % 2 ? 1 : 0, low: r() < .5 ? 0 : undefined });
    else if (kind === 'stairs') rows(rowsOf(t, tall ? 5 : 4), all, { fill: tall ? .88 : .64, spread: 1.7, at: (i, n) => flip > 0 ? (n > 1 ? i / (n - 1) : .2) : 1 - (n > 1 ? i / (n - 1) : .2) });
    else if (kind === 'split') {
      const cut = Math.max(1, Math.round(t.length / 2)), a = t.slice(0, cut), b = t.slice(cut); for (const part of [a, b]) if (part.length && !part.some(w => w.strong)) part[part.length - 1].strong = true;
      const wa = tall ? .94 : .74, left = flip > 0, ha = .49, H = Math.min(ctx.h, W * 1.35); /* on a tall screen the two halves stay within one look */ if (!b.length) rows(rowsOf(a, most), { ...all, w: W * .7, x: left ? -W / 2 : W * -.2 }, { v: .2 });
      else { rows(rowsOf(a, 2), { x: left ? -W / 2 : W / 2 - W * wa, y: -H / 2, w: W * wa, h: H * ha }, { v: 0, at: left ? 0 : 1, spread: 1.5 }); rows(rowsOf(b, 2), { x: left ? W / 2 - W * wa : -W / 2, y: H / 2 - H * ha, w: W * wa, h: H * ha }, { v: 1, at: left ? 1 : 0, spread: 1.5 }); }
    } else if (kind === 'side') {
      const hero = t[cue.edge ?? 0], s = type.hero, m = em(tidy(hero.text, s), s), rest = t.filter(w => w !== hero), size = Math.min(H / m.w, W * (rest.length ? tall ? .42 : .34 : .8) / m.a), th = (m.a + m.d) * size, x = rest.length ? (hero === t[0] ? -W / 2 + th / 2 : W / 2 - th / 2) : 0, first = hero === t[0];
      items.push({ tok: hero, text: tidy(hero.text, s), style: s, size, x, y: 0, z: 0, rx: 0, ry: 0, rz: -Math.PI / 2, w: m.w * size, h: th, role: 'hero' }); const gap = Math.min(W * .05, th * .3);
      if (rest.length) { if (!rest.some(w => w.strong)) rest[rest.length - 1].strong = true; const bw = W - th - gap; rows(rowsOf(rest, tall ? 5 : 3), { x: first ? -W / 2 + th + gap : -W / 2, y: -H / 2, w: bw, h: H }, { at: first ? 0 : 1, spread: 1.6, v: r() < .5 ? 1 : .5, fill: .94 }); }
    } else if (kind === 'arc' || kind === 'ring') {
      const s = kind === 'ring' ? type.hero : r() < .5 ? type.hero : type.soft, words = t.map(w => tidy(w.text, s)), space = .28, total = words.reduce((a, w, i) => a + em(w, s).w + (i ? space : 0), 0);
      if (kind === 'arc') { const bend = 1.15, size = Math.min(W * .98 * (bend / 2) / Math.sin(bend / 2) / total, H * .5), R = Math.max(total * size, W * .4) / bend; let at = -total * size / 2 / R; t.forEach((tok, i) => { const w = em(words[i], s).w * size, mid = at + w / 2 / R; items.push({ tok, text: words[i], style: s, size, x: Math.sin(mid) * R, y: R - Math.cos(mid) * R, z: 0, rx: 0, ry: 0, rz: mid, w, h: size * .9, role: tok.hero ? 'hero' : 'strong', arc: R }); at += (w + space * size) / R; }); const low = Math.max(...items.map(i => i.y)); items.forEach(i => { i.y -= low / 2; }); }
      else { const span = clamp(total * .36, 1, 1.75), size = Math.min(W * .6 * span / total, H * .5), R = total * size / span; let at = -span / 2; t.forEach((tok, i) => { const w = em(words[i], s).w * size, mid = at + w / 2 / R; items.push({ tok, text: words[i], style: s, size, x: Math.sin(mid) * R, y: 0, z: Math.cos(mid) * R - R, rx: 0, ry: mid, rz: 0, w, h: size * .8, role: tok.hero ? 'hero' : 'strong', ring: R }); at += (w + space * size) / R; }); group.rx = -.12 * flip; group.rz = .05 * flip; cam.spin = -.16 * flip; }
    } else if (kind === 'calm') {
      const s0 = type.hero.up ? type.soft : type.hero, s1 = type.hero.up ? type.soft.f === 'serif' ? { ...type.soft, it: !type.soft.it } : { ...type.soft, w: Math.min(900, type.soft.w + 200) } : type.soft, st = w => w.hero ? s1 : s0, gap = .27, ws = t.map(w => width({ text: w.text }, st(w))), total = ws.reduce((a, b) => a + b + gap, -gap); let best = null;
      for (let n = 1; n <= Math.min(tall ? 7 : 4, t.length); n++) { const lines = [[]], aim = total / n; let run = 0; t.forEach((w, i) => { if (run && run + ws[i] / 2 > aim && lines.length < n) { lines.push([]); run = 0; } lines[lines.length - 1].push(i); run += ws[i] + gap; }); const wide = Math.max(...lines.map(l => l.reduce((a, i) => a + ws[i] + gap, -gap))), size = Math.min(W / wide, H / (lines.length * 1.08), H * .3); if (!best || size > best.size * 1.04) best = { lines, size, wide }; }
      const z = best.size, lh = z * 1.06, side = tall ? 0 : r() < .4 ? 0 : .5; let y = -best.lines.length * lh / 2; for (const l of best.lines) { const lw = l.reduce((a, i) => a + ws[i] + gap, -gap) * z; let x = side ? -lw / 2 : -best.wide * z / 2; for (const i of l) { const text = tidy(t[i].text, st(t[i])); const kept = /[,?!]$/.test(t[i].text) ? t[i].text : text; put({ ...t[i], text: kept }, { ...st(t[i]), keep: true }, z, x, y + lh * .78); x += (ws[i] + gap) * z; } y += lh; }
    } else { rows(rowsOf(t, most), all, { at: r() < .5 ? 0 : i => i % 2 ? 1 : 0, spread: 1.9 }); if (kind === 'tilt') group.rz = -.11 * flip; if (kind === 'wall') { group.ry = .5 * flip; cam.x = .05 * flip; items.forEach(i => { i.z = i.role === 'weak' ? H * .05 : 0; }); } if (kind === 'floor') { group.rx = .62; cam.z = .1; } }
    return { items, group, cam };
  }

  // ---------- fitting ----------
  const spin = (p, rx, ry, rz) => { let [x, y, z] = p, c = Math.cos(rz), s = Math.sin(rz); [x, y] = [x * c - y * s, x * s + y * c]; c = Math.cos(ry); s = Math.sin(ry); [x, z] = [x * c + z * s, z * c - x * s]; c = Math.cos(rx); s = Math.sin(rx); return [x, y * c - z * s, y * s + z * c]; };
  // Where the corners of a word land on the screen, for a camera at distance F.
  function corners(it, g, F) { return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { let p; if (it.ring) { const th = it.ry + a * it.w / 2 / it.ring; p = [Math.sin(th) * it.ring, it.y + b * it.h / 2, Math.cos(th) * it.ring - it.ring]; } else if (it.arc) { const th = it.rz + a * it.w / 2 / it.arc, R = it.arc - b * it.h / 2, cy = it.y - (it.arc - Math.cos(it.rz) * it.arc) + it.arc; p = [Math.sin(th) * R, cy - Math.cos(th) * R, it.z]; } else { p = spin([a * it.w / 2, b * it.h / 2, 0], it.rx, it.ry, it.rz); p = [p[0] + it.x, p[1] + it.y, p[2] + it.z]; } p = spin(p, g.rx, g.ry, g.rz); const k = F / Math.max(F * .1, F - p[2] - (g.z || 0)); return [p[0] * k, p[1] * k]; }); }
  function bounds(items, g, F) { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const it of items) for (const [x, y] of corners(it, g, F)) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return { x: a, y: b, w: c - a, h: d - b, r: c, b: d }; }
  function fit(items, g, box, F) { // the lyrics always stay whole inside the box
    for (let n = 0; n < 5; n++) {
      const b = bounds(items, g, F), k = Math.min(box.w / b.w, box.h / b.h, n ? 1 : 1.25), cx = b.x + b.w / 2, cy = b.y + b.h / 2; if (n && k > .998 && Math.abs(cx) < 1 && Math.abs(cy) < 1) break;
      for (const it of items) { for (const p of ['x', 'y', 'z', 'w', 'h', 'size']) it[p] *= k; if (it.arc) it.arc *= k; if (it.ring) it.ring *= k; } const co = Math.max(.5, Math.cos(g.ry)), up = Math.max(.5, Math.cos(g.rx)), shift = spin([-cx * k / co, -cy * k / up, 0], 0, 0, -g.rz); for (const it of items) { if (it.ring) it.y += shift[1]; else { it.x += shift[0]; it.y += shift[1]; } }
    }
  }

  // ---------- the plan of a whole song ----------
  const ANIM = { calm: { hero: { blur: 1, wipe: .4 }, weak: { blur: 1 }, out: { blur: 1 }, comps: { calm: 6, split: 2, stairs: 1 } }, expressive: { hero: { stretch: 3, near: 2, slide: 3, letters: 2, turn: 1 }, weak: { slide: 2, letters: 1 }, out: { pass: 2, slide: 2, stretch: 1 }, comps: { giant: 4, tilt: 3, lockup: 3, ring: 1, side: 2, wall: 2, stairs: 2 } }, silk: { hero: { silk: 1 }, weak: { silk: 1 }, out: { silk: 1 } } };
  const FACES = { serif: { hero: BODONI(800), soft: BODONI(500, { up: false, it: true }), small: DM(500) }, elegant: { hero: SERIF(), soft: SERIF({ it: true }), small: DM(500) }, grotesk: { hero: GROT(850), soft: SERIF({ it: true }), small: SERIF() }, clean: { hero: DM(700, { up: false }), soft: DM(400, { it: false }), small: DM(400) } };
  // song: { id, title, lines, duration }, view: { w, h, safe:{x,y,w,h} from the top left }, look: { theme, type, anim, size, intensity }
  function plan(song, look = {}) {
    const theme = themes[look.theme] || themes.velvet, seed = `${song.id || ''}|${song.title || ''}`, list = cues(song.lines, song.duration), common = new Map(), anim = ANIM[look.anim]; for (const c of list) for (const w of c.tokens) { const p = plain(w.text); common.set(p, (common.get(p) || 0) + 1); }
    const own = dice(seed + 'identity'), flip = own() < .5, comps = { ...(anim?.comps || theme.comps) }, keys = Object.keys(comps); // every song leans towards some compositions of its theme
    for (const k of keys) comps[k] *= .55 + own() * .9; const kinds = new Map(); let prev = '', prevHero = '', ground = Math.floor(own() * 6);
    for (const c of list) {
      weigh(c, common); const r = dice(`${seed}|${c.key}|${c.again}`), n = c.tokens.length, chars = c.text.length, len = c.to - c.from, fast = c.rate > 3.1 || len < 1.3, slow = c.rate < 1.25 && len > 3, table = { ...comps }, off = (...k) => k.forEach(x => { delete table[x]; });
      if (n === 1) off('split', 'stairs', 'lockup', 'calm', 'wall'); if (n === 1 && !Object.keys(table).length) table.calm = 1; if (n > 2) off('giant'); if (n > 5 || chars > 30) off('arc', 'ring'); if (chars < 7) off('arc', 'ring'); if (n > 7) off('stairs', 'split', 'tilt', 'side'); if (n > 10 || chars > 60) { for (const k in table) delete table[k]; table.calm = 1; } if (!LATIN.test(c.text)) { off('arc', 'ring', 'side', 'tilt'); if (RTL.test(c.text)) { for (const k in table) delete table[k]; table.calm = 1; } }
      // a vertical word may only open or close the phrase, or the reading order breaks
      const end = c.tokens[n - 1], start = c.tokens[0]; if (n > 1) { if (end.strong && end.text.length > 3) c.edge = n - 1; else if (start.strong && start.text.length > 3) c.edge = 0; else off('side'); } if (table.calm && n < 7 && theme.type.hero.up) { if (c === list[0]) off('calm'); else table.calm *= .16; } if (n < 6 && theme.type.hero.up && (c === list[0] || common.get(plain(c.tokens[n - 1].text)) > 2)) { for (const k of ['lockup', 'giant']) if (table[k]) table[k] *= 3; } // the first phrase makes an entrance
      if (fast) off('ring', 'arc', 'floor', 'wall', 'calm');  if (!Object.keys(table).length) table[n > 7 ? 'calm' : 'lockup'] = 1; if (Object.keys(table).length > 1) delete table[prev];
      const known = kinds.get(c.key); let kind = known && known !== prev && table[known] ? known : draw(r, table); if (!known) kinds.set(c.key, kind); prev = kind;
      const moves = anim || theme.moves, heroes = { ...moves.hero }; if (Object.keys(heroes).length > 2) delete heroes[prevHero]; if (!LATIN.test(c.text)) delete heroes.letters; const hero = fast ? draw(r, { wipe: 1, slide: theme.flat || look.theme === 'midnight' ? 2 : 0, grow: 1 }) : draw(r, Object.keys(heroes).length ? heroes : { blur: 1 }); prevHero = hero;
      const g = theme.grounds; if (g) { const was = ground; ground = (ground + 1 + Math.floor(r() * (g.length - 1))) % g.length; c.ground = g[ground]; c.was = g[was]; }
      Object.assign(c, { kind, fast, slow, flip: (c.again % 2 ? !flip : flip) !== (r() < .45), hero, weak: draw(r, fast ? { wipe: 1, fade: 1 } : moves.weak), out: draw(r, fast ? { blur: 1 } : anim ? anim.out : theme.out), decor: !fast && n < 7 && LATIN.test(c.text) && r() < theme.decor, seed: `${seed}|${c.key}|${c.again}`, side: r() < .5 ? -1 : 1, shape: [r(), r(), r(), r()] });
      const h = c.tokens.find(w => w.hero); c.em = r() < .42 && !fast && n > 1 && !!h && h.text.length > 3 && h.text.length < 11 && LATIN.test(h.text); // one word of the phrase, set large in italics
    }
    return { theme, id: look.theme || 'velvet', cues: list, seed };
  }
  // Puts one cue on a screen. Sizes and places are in pixels from the middle of the screen.
  function compose(plan, cue, view, measure, look = {}) {
    const theme = plan.theme, type = FACES[look.type] || theme.type, F = view.h * 1.5 + view.w * .25, s = view.safe?.w > 60 && view.safe.h > 40 ? view.safe : { x: 0, y: 0, w: view.w, h: view.h }, fill = clamp((s.fill || .88) * (look.size || 1), .4, 1), box = { w: s.w * fill, h: s.h * fill }, tall = s.h > s.w * 1.15; let kind = cue.kind;
    if (tall && kind === 'wall') kind = 'floor'; if (tall && kind === 'arc' && cue.text.length > 16) kind = 'stairs'; if (tall && kind === 'giant' && cue.tokens.length === 1 && cue.text.length > 6) kind = 'side'; if (!tall && kind === 'side' && cue.tokens.length === 1) kind = 'tilt'; if (s.h < 210 && s.w > s.h * 1.3) kind = cue.tokens.length > 3 ? 'calm' : 'lockup'; else if (s.w / s.h > 3.2 && kind !== 'calm') kind = cue.tokens.length > 4 ? 'calm' : kind === 'arc' ? 'arc' : 'lockup';
    const { items, group, cam } = stage({ ...cue, tokens: cue.tokens.map(w => ({ ...w, em: cue.em && w.hero && type.hero.up && type.soft.it })) }, { theme, type, kind, w: box.w, h: box.h, flip: cue.flip, measure, r: dice(cue.seed + 'stage'), least: Math.min(Math.max(20, Math.min(view.w, view.h) * .038), Math.max(15, box.h * .13)) });
    fit(items, group, box, F); const len = cue.to - cue.from, n = items.length, r = dice(cue.seed + 'time'), quick = cue.fast ? .55 : cue.slow ? 1.35 : 1, order = cue.tokens;
    const spread = Math.min(.09 * n, len * .28, .55); // a phrase without word times arrives as one gesture
    items.forEach(it => {
      const i = Math.max(0, order.findIndex(w => w.text === it.tok.text && !w.used)); if (order[i]) order[i].used = true; const move = it.role === 'weak' ? cue.weak : cue.hero, dur = ({ silk: 1.5, grow: .8, stretch: .7, letters: .75, blur: .85, slide: .6, near: .75, far: .9, turn: .8, wipe: .65, fade: .5 }[move] || .7) * quick * (it.role === 'weak' ? .8 : 1);
      it.t0 = (it.tok.time ?? cue.from + (n > 1 ? spread * i / (n - 1) : 0)) - dur * (move === 'silk' ? .42 : .22); const end = it.t0 + Math.min(dur, Math.max(.22, (cue.to - it.t0) * .6)); if (move === 'silk') it.t0 = Math.min(Math.max(it.t0, cue.before - .22), end - .6); it.dur = end - it.t0; if (it.tok.time != null) { it.at = it.tok.time; it.till = Math.max(it.at + .1, order[i + 1]?.time ?? Math.min(cue.last, it.at + 2.5)); } it.move = move; it.dir = r() < .5 ? -1 : 1; it.n = i; delete it.tok;
    }); order.forEach(w => { delete w.used; });
    const out = Math.min(.6, len * .3) * (cue.fast ? .6 : 1), leave = Math.min(cue.to, cue.next) - out * .35, big = items.find(i => i.role === 'hero') || items[0], extra = [];
    if (cue.decor && look.decor !== false && big && kind !== 'ring' && kind !== 'arc' && kind !== 'side') { const up = cue.side, one = measure(big.text, big.style).w, size = Math.min(view.h * (tall ? .5 : .78), s.w < view.w * .92 ? s.w * 1.28 / one : Infinity, s.h < view.h * .8 ? s.h * .9 : Infinity); extra.push({ text: big.text, style: { ...big.style, line: true }, size, x: s.w < view.w * .92 ? 0 : cue.side * view.w * .06, y: up * s.h * .2, z: -F * .35, rx: 0, ry: 0, rz: 0, w: measure(big.text, big.style).w * size, h: size * .8, role: 'decor', move: 'fade', t0: items[0].t0, dur: 1.2, dir: cue.side, n: 0 }); }
    return { cue, items: [...extra, ...items], group, F, cam: { x: cam.x || (cue.shape[0] - .5) * .03, y: (cue.shape[1] - .5) * .02, z: cam.z || .035 + cue.shape[2] * .04, spin: cam.spin || 0 }, cx: s.x + s.w / 2 - view.w / 2, cy: s.y + s.h / 2 - view.h / 2, start: Math.min(...items.map(i => i.t0)), leave, gone: leave + out, outFor: out, out: cue.out, kind, ink: cue.ground ? cue.ground[1] : theme.ink, accent: cue.ground ? cue.ground[2] : theme.accent };
  }
  // The cue on screen at a moment, and the one before it while it is still leaving.
  function at(list, time) { let a = -1, low = 0, high = list.length - 1; while (low <= high) { const m = low + high >> 1; if (list[m].from - .4 <= time) { a = m; low = m + 1; } else high = m - 1; } return a; }

  AG.plan = { themes, plan, compose, cues, at, bounds, corners, spin, hash, dice, clamp, mix, tidy, LATIN, RTL };
  if (typeof module !== 'undefined') module.exports = AG.plan;
})(typeof window !== 'undefined' ? window : globalThis);
