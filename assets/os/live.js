// JOS.live: Live Lyrics as the wallpaper. The stage is shared with the Afterglow app (assets/afterglow/live*.js); this file decides when it is there,
// where the words may stand, and gives the wallpaper back when the music stops. It never replaces the visitor's wallpaper: it lies over it and fades away.
//
//   JOS.live.set(on)        switch it on or off            JOS.live.open()          the whole screen
//   JOS.live.panel(button)  themes, wallpaper, settings    JOS.live.inside(host, o) the same stage inside a window
//   JOS.live.link()         what the stage and the lyrics list follow
//   JOS.live.tone           brightness of the wallpaper while it is on, else null
(() => {
  const { $, $$, scr, desk, isPhone, esc, I } = JOS, M = JOS.music, body = document.body, root = document.documentElement, wallEl = $('#wall'), SELF = document.currentScript;
  const make = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (tag === 'button') e.type = 'button'; return e; };
  const still = () => JOS.calm() || JOS.gentle(), front = () => body.classList.contains('full') && !scr.classList.contains('locked');

  // ---------- the stage is fetched when it is first wanted ----------
  const HOME = new URL('../afterglow/', SELF.src).href; let engine = null, viewer = null;
  const css = href => new Promise(done => { const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href, onload: done, onerror: done }); document.head.append(l); });
  const js = name => new Promise((done, fail) => { const s = document.createElement('script'); s.async = false; s.src = `${HOME}${name}.js`; s.onload = done; s.onerror = () => fail(new Error(name)); document.head.append(s); });
  const load = () => engine ||= Promise.all([css(HOME + 'live.css'), ...['live-plan', 'live-back', 'live', 'live-demo', 'live-view'].map(js)]).then(() => {
    const L = AG.live; Object.assign(L.files, { base: HOME + 'live/', silk: new URL('../wall/silk.webp', SELF.src).href, less: still }); L.prefs.on(() => { tone(); paintPanel(); JOS.emit('livelook'); }); JOS.emit('livelook'); return L;
  }).catch(e => { engine = null; throw e; });
  const sorry = () => { if (navigator.onLine === false || !engine) JOS.toast('Live Lyrics did not load', 'Check the connection and try again.'); };

  // ---------- what is being followed: JOS.music and nothing else ----------
  const plays = () => M.playing;
  const source = () => ({ time: M.songTime, playing: M.playing, waiting: M.waiting, duration: M.duration, levels: isPhone() ? null : M.levels() }); // reading the sound on a phone would stop it in the background
  const poems = new Map(), EMPTY = [];
  function words(t) { // only what belongs to the song: its own file, or the words written for the public demo songs
    const own = M.lines(t); if (own || t.store !== 'demo') return own; const key = t.id + Math.round(t.len || M.duration); if (!poems.has(key)) poems.set(key, AG.demoWords(t.id, t.len || M.duration) || null); return poems.get(key);
  }
  function song() {
    const t = M.track; if (!t) return {};
    const lines = words(t), at = parseFloat(t.focus); return { id: t.id, title: t.title, artist: t.artist, lines: lines || EMPTY, colors: t.colors && t.colors.length ? t.colors : null, image: t.cover ? new URL(t.cover, document.baseURI).href : null, focus: [isFinite(at) ? at / 100 : .5, .5], duration: t.len || M.duration, wordless: !lines, reason: lines ? '' : WHY[state(lines)] };
  }

  // ---------- where the words may stand: the largest free rectangle between widgets, icons, windows and dock ----------
  let free = null, hidden = false; // hidden: a window lies over the place of the words, so only the background stays; half a word helps nobody
  const hits = (r, wins) => { let n = 0; for (let i = 0; i < 12; i++) for (let j = 0; j < 6; j++) { const x = r.x + r.w * (i + .5) / 12, y = r.y + r.h * (j + .5) / 6; if (wins.some(b => x > b.x && x < b.r && y > b.y && y < b.b)) n++; } return n / 72; };
  function measure() {
    const d = scr.getBoundingClientRect(), k = scr.clientWidth / (d.width || 1) || 1, W = scr.clientWidth, H = scr.clientHeight, small = isPhone() || scr.clientHeight < 500, pad = small ? 10 : Math.min(30, W * .02), top = ($('#mb')?.offsetHeight || 30) + (small ? 2 : 8);
    const box = e => { const r = e.getBoundingClientRect(); return { x: (r.left - d.left) * k - pad, y: (r.top - d.top) * k - pad * .6, r: (r.right - d.left) * k + pad, b: (r.bottom - d.top) * k + pad * .6 }; };
    const shown = e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden', things = [...$$('#widgets>*'), ...$$('#folders .fo'), $('#dock'), $('.nmini'), $('.lwask')].filter(e => e && !e.hidden && shown(e)).map(box).filter(r => r.r - r.x > pad * 2 + 4);
    const best = solid => {
      const xs = [...new Set([pad, W - pad, ...solid.flatMap(r => [r.x, r.r])].filter(x => x >= pad && x <= W - pad).map(Math.round))].sort((a, b) => a - b); let top1 = null;
      for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) {
        const x = xs[i], w = xs[j] - x; if (w < (small ? 200 : 260)) continue; let y = top; const cut = solid.filter(s => s.x < xs[j] - 1 && s.r > x + 1).sort((a, b) => a.y - b.y); cut.push({ y: H - pad, b: H });
        for (const s of cut) { const h = s.y - y; if (h > (small ? 64 : 130)) { const score = Math.min(w, h * 2.6) * Math.min(h, w * 1.5) * (1 - Math.abs(x + w / 2 - W / 2) / W * .5); if (!top1 || score > top1.score) top1 = { score, x, y, w, h }; } y = Math.max(y, s.b); }
      }
      return top1;
    };
    const wins = JOS.wm ? JOS.wm.visible().map(box) : [], open = best(things), beside = wins.length ? best([...things, ...wins]) : null; // beside a window when there is a good place, else behind it
    const room = beside && beside.w > 300 && beside.h > 200, r = room ? beside : open; hidden = !room && !!r && hits(r, wins) > .22; free = r ? { x: r.x, y: r.y, w: r.w, h: r.h, fill: small ? .96 : .9 } : { x: pad, y: top, w: W - pad * 2, h: H * .7, fill: .8 };
  }
  const again = (ms = 260) => { clearTimeout(again.t); again.t = setTimeout(() => { if (!stage) return; const was = JSON.stringify(free); measure(); tell(); if (JSON.stringify(free) !== was) { stage.refit(); seatNote(); } }, ms); };

  // ---------- what is shown, in words: a song without lyrics says why, quietly, and tests and screen readers can follow the rest ----------
  // data-state on .lw: lyrics, or the reason from music.js (instrumental, unavailable, none, unsure, file, loading, offline). data-line: the line being sung.
  const WHY = { instrumental: 'An instrumental. Just the music.', unavailable: 'There are no lyrics we may show for this song.', none: 'Nobody has timed the lyrics of this song yet.', unsure: 'We found no lyrics that surely belong to this recording.', file: 'This file has no timed lyrics.', loading: 'Looking for the lyrics.', offline: 'The lyrics need a connection.' };
  const state = (l = words(M.track)) => { const t = M.track; if (!t) return 'unavailable'; if ((l || EMPTY).length) return 'lyrics'; return t.instrumental === true ? 'instrumental' : M.wordsState(t); };
  function seatNote() { const n = el && el.lastChild; if (n && free) Object.assign(n.style, { left: free.x + 'px', top: free.y + 'px', width: free.w + 'px', height: free.h + 'px' }); }
  function tell() {
    if (!el) return; const t = M.track, k = state(), n = el.lastChild, key = k + t.id + t.title; stage.hush(hidden); el.classList.toggle('lwhid', hidden); if (k !== 'lyrics') AG.live.font('bodoni'); el.dataset.state = k; line(); if (n._k === key) return; n._k = key; seatNote();
    if (stage) stage.refit(); n.innerHTML = k === 'lyrics' ? t.lyricsCredit ? `<p class="lwc">${esc(t.lyricsCredit.text)}</p>` : '' : `<p class="sr">${esc(t.title)}, ${esc(t.artist)}. ${WHY[k]}</p>`;
  }
  function line() { if (!el) return; const l = song().lines, f = l.length ? AG.lyrics.find(l, M.songTime) : null, now = f && l[f.line], s = now && !(now.end && M.songTime > now.end + 1) ? now.text || '' : ''; if (el.dataset.line !== s) el.dataset.line = s; }

  // ---------- the layer ----------
  let el = null, stage = null, seen = false, busy = false, rest = 0, end = 0, covered = false, dead = false;
  function paper() { // which picture the words lie on
    const k = M.get('liveWall'), w = JOS.wall || {}, at = (w.focus || '50% 50%').split(' ').map(v => parseFloat(v) / 100), t = song();
    if (k === 'mine') return stage.back(w.id === 'silk' ? 'cloth' : 'own', { image: new URL(w.src, document.baseURI).href, focus: at, grade: .45 }); if (k === 'album' && t.image) return stage.back('album', { image: t.image, focus: [.5, .5] }); stage.back(null);
  }
  async function mount() {
    if (el || busy || dead) return; busy = true; try { await load(); } catch (e) { busy = false; dead = true; setTimeout(() => { dead = false; }, 20000); return sorry(); } busy = false; if (!wants() || el) return;
    el = make('div', 'lw', '<div class="lwstage" aria-hidden="true"></div><div class="lwnote" role="status"></div>'); wallEl.after(el); measure();
    try { stage = AG.live.create(el.firstChild, { source, safe: () => el && el.lastChild.firstChild && el.dataset.state === 'lyrics' ? { ...free, h: free.h - 26 } : free, dim: () => root.classList.contains('dark') ? .84 : 1, oncue: () => tone(), onlook: () => tone() }); } catch (e) { el.remove(); el = null; dead = true; return sorry(); }
    stage.song(song(), true); paper(); tell(); watch.forEach(([t, o]) => t && eyes.observe(t, o)); await Promise.race([stage.ready(), new Promise(r => setTimeout(r, 2500))]); if (el) update();
  }
  function unmount() { clearTimeout(end); if (!el) return; eyes.disconnect(); stage.destroy(); el.remove(); el = stage = null; seen = false; tone(); }
  const eyes = new MutationObserver(() => again()), watch = [[$('#folders'), { subtree: true, attributes: true, attributeFilter: ['style'] }], [$('#widgets'), { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] }]];
  const wants = () => M.live && plays() && front() && !(window.AG.liveView && AG.liveView.now);

  function show(on, quick) {
    if (!el) return; clearTimeout(end); seen = on; el.style.setProperty('--fade', quick || still() ? '.35s' : on ? '2.2s' : '1.6s'); if (on) { cover(); if (!covered) stage.start(); requestAnimationFrame(() => el && seen && el.classList.add('in')); }
    else { el.classList.remove('in'); end = setTimeout(() => { if (seen || !stage) return; stage.stop(); end = setTimeout(unmount, 12000); }, quick || still() ? 400 : 1700); } tone();
  }
  // Everything about being there or not. Between two songs, or while a song loads, it waits a moment before it leaves.
  function update() {
    clearTimeout(rest); if (wants()) { if (!el) return mount(); const s = song(); stage.song(s); paper(); tell(); if (!seen) show(true); else stage.wake(300); }
    else if (el && seen) { const calmly = M.live && front() && !(AG.liveView && AG.liveView.now); if (calmly) rest = setTimeout(() => !wants() && show(false), 1500); else show(false, true); } else if (engine === null && M.live && M.on) load().catch(() => {});
  }
  function cover() { // nothing is drawn when windows hide nearly all of it
    if (!stage) return; const wins = JOS.wm ? JOS.wm.visible() : []; let open = 70; if (wins.length) { open = 0; const d = scr.getBoundingClientRect(), rs = wins.map(w => w.getBoundingClientRect()); for (let i = 0; i < 10; i++) for (let j = 0; j < 7; j++) { const x = d.left + d.width * (i + .5) / 10, y = d.top + d.height * (j + .5) / 7; if (!rs.some(r => x > r.left && x < r.right && y > r.top && y < r.bottom)) open++; } }
    const now = open < 11; if (now !== covered) { covered = now; if (covered) stage.stop(); else if (seen) stage.start(); }
  }
  let toned = null;
  function tone() { // icon names and glass follow the brightness of the theme
    const t = el && seen && stage ? stage.tone : null, g = t == null ? null : stage.ground, names = t != null && (g ?? t) >= .42, dark = t != null && (g != null || t < .42); if (scr.classList.contains('lw-light') !== names) scr.classList.toggle('lw-light', names);
    if (t === toned) return; toned = t; scr.classList.toggle('lv-dark', dark || t == null && !!JOS.living && JOS.living.dark); JOS.emit('look');
  }

  // ---------- the offer: once in a visit, when the first song starts ----------
  let ask = null, askTo = 0; const asked = () => { try { return !!sessionStorage.getItem('osLive'); } catch (e) { return false; } }, noted = () => { try { sessionStorage.setItem('osLive', '1'); } catch (e) { } };
  function offer() {
    if (ask || askTo || asked() || M.live || !M.playing || !front() || !M.get('effects')) return; askTo = setTimeout(() => {
      askTo = 0; if ([...$$('.toast')].some(t => t.getClientRects().length && +getComputedStyle(t).opacity > .05)) return offer(); if (ask || asked() || M.live || !M.playing || !front() || JOS.wm && JOS.wm.visible().length || $('.nintro:not([hidden])')) return; load().catch(() => {});
      ask = make('section', 'lwask', `<i class="lwsilk" aria-hidden="true"></i><button class="lwno" aria-label="Not now" title="Not now">${I.ui.close || '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg>'}</button><p><b>Live Lyrics</b><span>${isPhone() ? 'Fill the screen with this song.' : 'Turn the wallpaper into this song.'}</span></p><button class="lwyes">Enable Live Lyrics</button>`);
      ask.setAttribute('aria-label', 'Live Lyrics'); $('#windows').before(ask); if (isPhone()) { const w = $('#widgets').getBoundingClientRect(), f = $('#folders .fo').getBoundingClientRect(), d = desk.getBoundingClientRect(); ask.style.top = Math.max(w.bottom + 8, (w.bottom + f.top - ask.offsetHeight) / 2) - d.top + 'px'; } requestAnimationFrame(() => ask && ask.classList.add('in')); let left = setTimeout(() => leave(), 16000); ask.onpointerenter = () => clearTimeout(left); ask.onpointerleave = () => { clearTimeout(left); left = setTimeout(() => leave(), 9000); };
      $('.lwno', ask).onclick = () => leave(); $('.lwyes', ask).onclick = () => { leave(); set(true); if (isPhone()) open(); };
    }, 1400);
  }
  function leave() { if (!ask) return; noted(); const a = ask; ask = null; if (a.contains(document.activeElement)) desk.focus({ preventScroll: true }); a.classList.remove('in'); a.inert = true; setTimeout(() => { a.remove(); again(0); }, 380); }

  // ---------- themes, wallpaper and settings, in one small panel ----------
  const WALLS = [['mine', 'My wallpaper'], ['album', 'Album colors'], ['cinema', 'Theme']]; let pan = null, from = null;
  function panel(btn) { if (pan) return shut(); from = btn; load().then(() => { if (!pan) build(btn); }, sorry); }
  function build(btn) {
    pan = make('section', 'lwpan'); pan.setAttribute('role', 'dialog'); pan.setAttribute('aria-label', 'Live Lyrics'); fill(); scr.append(pan); seat(btn); btn && btn.setAttribute && btn.setAttribute('aria-expanded', 'true'); if (!still()) pan.animate([{ opacity: 0, transform: 'translateY(6px) scale(.98)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,.9,.25,1)' }); ($('[aria-checked=true]', $('.lwth', pan)) || pan).focus({ preventScroll: true });
    setTimeout(() => document.addEventListener('pointerdown', outside, true)); addEventListener('resize', shut); pan.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); $('.lwtune', pan) ? fill() : shut(); } });
  }
  function seat(btn) {
    const d = scr.getBoundingClientRect(), k = scr.clientWidth / (d.width || 1), w = pan.offsetWidth, h = pan.offsetHeight, r = btn && btn.isConnected && btn.getClientRects().length ? (btn.closest('.wmus,.ncard') || btn).getBoundingClientRect() : null, W = scr.clientWidth, H = scr.clientHeight; if (isPhone()) return;
    let x = (W - w) / 2, y = (H - h) / 2; if (r) { x = (r.right - d.left) * k + 12; y = (r.top - d.top) * k; if (x + w > W - 10) x = (r.left - d.left) * k - w - 12; if (x < 10) { x = Math.min(W - w - 10, Math.max(10, (r.left - d.left) * k)); y = (r.bottom - d.top) * k + 10; } } pan.style.left = Math.max(10, Math.min(x, W - w - 10)) + 'px'; pan.style.top = Math.max(40, Math.min(y, H - h - 12)) + 'px';
  }
  function fill() {
    const P = AG.live.prefs, T = AG.live.themes; pan.innerHTML = `<header><h2>Live Lyrics</h2><button class="switch" role="switch" data-p="on" aria-label="Live Lyrics"></button></header><div class="seg text lwseg" role="group" aria-label="Wallpaper">${WALLS.map(([k, n]) => `<button data-p="wall:${k}">${n}</button>`).join('')}</div>
      <div class="lwth" role="radiogroup" aria-label="Theme">${Object.entries(T).map(([k, t]) => `<button role="radio" data-p="theme:${k}" title="${esc(t.note)}"><img src="${AG.live.files.base}live-${k}.webp" alt="" width="144" height="90" draggable="false"><span>${esc(t.name)}</span></button>`).join('')}</div>
      <footer><button class="btn" data-p="tune">Lyrics settings</button><button class="btn main" data-p="full">Full screen</button></footer>`;
    pan.onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; const [k, v] = b.dataset.p.split(':'); if (k === 'on') set(!M.live); else if (k === 'wall') M.set({ liveWall: v, live: true, effects: true }); else if (k === 'theme') { P.set('theme', v); M.set({ live: true, effects: true }); noted(); } else if (k === 'full') { shut(); open(); } else if (k === 'tune') tune(); };
    $('.lwth', pan).onkeydown = e => { const n = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 5, ArrowUp: -5 }[e.key]; if (!n) return; e.preventDefault(); const l = $$('.lwth button', pan), i = l.indexOf(document.activeElement); l[(i + n + l.length) % l.length].focus(); l[(i + n + l.length) % l.length].click(); }; paintPanel();
  }
  function tune() { const s = AG.liveView.settings(link(), () => { fill(); $('[data-p=tune]', pan).focus(); }), w = make('div', 'lx-panel lwtune'); pan.onclick = null; w.append(s); pan.replaceChildren(w); seat(from); $('button', s).focus({ preventScroll: true }); }
  function paintPanel() { if (!pan || $('.lwtune', pan)) return; const on = M.live, th = AG.live.prefs.get('theme'); $('[data-p=on]', pan).setAttribute('aria-checked', on); $$('[data-p^=wall]', pan).forEach(b => b.setAttribute('aria-pressed', b.dataset.p === 'wall:' + M.get('liveWall'))); $$('.lwth button', pan).forEach(b => { const me = b.dataset.p === 'theme:' + th; b.setAttribute('aria-checked', me); b.tabIndex = me ? 0 : -1; }); }
  const outside = e => { if (pan && !pan.contains(e.target) && !(from && from.contains && from.contains(e.target))) shut(); };
  function shut() { if (!pan) return; const p = pan, had = p.contains(document.activeElement); pan = null; document.removeEventListener('pointerdown', outside, true); removeEventListener('resize', shut); from && from.setAttribute && from.setAttribute('aria-expanded', 'false'); if (had && from && from.isConnected) from.focus({ preventScroll: true }); p.inert = true; still() ? p.remove() : p.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 130, fill: 'forwards' }).finished.then(() => p.remove(), () => p.remove()); }

  // ---------- the whole screen ----------
  function link() {
    return {
      parent: body, song, source, on: fn => { const l = ['music', 'musicset', 'musiclist']; l.forEach(n => JOS.on(n, fn)); return () => l.forEach(n => JOS.off(n, fn)); }, toggle: () => M.toggle(), prev: () => M.prev(), next: () => M.next(), seek: s => M.seek(s), get volume() { return M.volume; }, set volume(v) { M.volume = v; }, offset: () => M.nudge(), setOffset: s => M.setNudge(s),
      extra: isPhone() ? [] : [{ type: 'switch', label: 'Live Lyrics on the desktop', get: () => M.live, set }], closed: () => { setTimeout(update); }
    };
  }
  async function open() {
    try { await load(); } catch (e) { return sorry(); } 
    noted(); leave(); if (!M.playing) M.play(); AG.liveView.open(link()); if (el) show(false, true);
  }
  // The stage inside a window: it fills `host`, keeps its words in o.safe() and rests when it cannot be seen.
  async function inside(host, o) { await load(); return o.gone() ? null : AG.liveView.beside(host, { ...link(), bare: true, titles: false, safe: o.safe }); }
  function set(on) { noted(); leave(); if (on === M.live) return; M.set(on ? { live: true, effects: true } : { live: false }); }

  // ---------- events ----------
  JOS.on('musiclist', update); JOS.on('musictime', line); JOS.on('music', () => { update(); offer(); }); JOS.on('musicset', () => { update(); paintPanel(); if (stage) paper(); }); JOS.on('look', () => { if (stage) paper(); again(); }); JOS.on('wins', () => { if (ask && JOS.wm.visible().length) leave(); setTimeout(() => { cover(); again(0); }, 380); });
  const flags = new MutationObserver(() => { if (seen !== wants()) update(); if (!front()) { leave(); shut(); } again(); }); flags.observe(body, { attributes: true, attributeFilter: ['class'] }); flags.observe(scr, { attributes: true, attributeFilter: ['class'] }); flags.observe(root, { attributes: true, attributeFilter: ['class'] }); addEventListener('resize', () => again());
  JOS.live = {
    set, toggle: () => set(!M.live), open, panel, load, shut, link, inside, words: () => song().lines || [], get tone() { return el && seen && stage ? stage.tone : null; }, get theme() { return window.AG.live ? AG.live.prefs.get('theme') : 'velvet'; }, get name() { return window.AG.live ? AG.live.themes[AG.live.prefs.get('theme')].name : 'Velvet'; },
    get state() { return { on: !!el, seen, covered, free, panel: !!pan, ask: !!ask, stage: stage && stage.state(), scenes: () => stage && stage.scenes(source().time) }; }
  };
  update(); offer();
})();
