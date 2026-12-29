// The Afterglow window: the full music app inside Joelito OS. It plays through JOS.music and holds no sound of its own.
// Standard is the window, compact is the same window made small, full screen is a layer over the whole OS (over the app on a phone).
// Now Playing (scene) is the same in the window, on the whole screen and on a phone: artwork, words over the living background, queue and related songs.
(() => {
  const { $, $$, esc, apps, wm, I } = JOS, M = JOS.music, time = M.clock, phone = JOS.isPhone;
  const line = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const G = {
    shuffle: line('<path d="M4 7.500h2.500c5 0 5 9 10.500 9h2.500M4 16.500h2.500c1.800 0 3-1.100 4-2.600M13 9.900c1-1.400 2.200-2.400 4-2.400h2.500M17 5l2.500 2.500L17 10M17 14l2.500 2.500L17 19"/>'),
    repeat: line('<path d="M5 11V9.500A2.500 2.500 0 0 1 7.500 7H19M16.500 4.500 19 7l-2.500 2.500M19 13v1.500a2.500 2.500 0 0 1-2.500 2.500H5M7.500 19.500 5 17l2.500-2.500"/>'),
    mini: line('<rect x="4" y="5.500" width="16" height="13" rx="1.500"/><path d="M12.500 12h4.500v3.500h-4.500z" fill="currentColor"/>'), big: line('<rect x="4" y="5.500" width="16" height="13" rx="1.500"/><path d="M4 14.500h16"/>'),
    mute: line('<path d="M4.500 9.500v5h3.500l4.500 4v-13l-4.500 4zM16.500 9.500l4 5M20.500 9.500l-4 5"/>'), add: line('<path d="M12 5.500v13M5.500 12h13"/>'),
    full: line('<path d="M9 4.500H4.500V9M15 4.500h4.500V9M4.500 15v4.500H9M19.500 15v4.500H15"/>'), small: line('<path d="M4.500 9H9V4.500M19.500 9H15V4.500M4.500 15H9v4.500M19.500 15H15v4.500"/>'),
    heart: line('<path d="M12 19.500C7 16 4 13 4 9.400A4.300 4.300 0 0 1 8.300 5c1.500 0 2.900.8 3.700 2.100C12.800 5.800 14.200 5 15.700 5A4.300 4.300 0 0 1 20 9.400c0 3.600-3 6.600-8 10.100z"/>'),
    queue: line('<path d="M4 6.500h16M4 12h9.500M4 17.500h7.500"/><path d="M16.500 11.800v6l4.500-3z" fill="currentColor"/>'), lyrics: line('<path d="M5.500 5h13A1.500 1.500 0 0 1 20 6.500v9a1.500 1.500 0 0 1-1.500 1.500H11l-4 3v-3H5.500A1.500 1.500 0 0 1 4 15.500v-9A1.500 1.500 0 0 1 5.500 5zM8 9.300h8M8 12.700h5"/>'),
    wave: line('<path d="M4 10.500v3M8 7v10M12 9.500v5M16 5v14M20 10v4"/>'),
    themes: line('<rect x="3.500" y="5" width="11" height="14" rx="2.500"/><path d="m17.200 6.700 2.300.7a1.500 1.500 0 0 1 1 1.900l-2.500 7.900"/>'), read: line('<path d="M4 6.500h9M4 12h16M4 17.500h12"/>'), up: line('<path d="m6 14.500 6-6 6 6"/>'),
    more: line('<path d="M6 12h.01M12 12h.01M18 12h.01" stroke-width="2.600"/>'), down: line('<path d="m6 9.500 6 6 6-6"/>'), grip: line('<path d="M6 9.500h12M6 14.500h12"/>'),
    songs: line('<path d="M9 17.500V6l10-1.500V16"/><circle cx="6.500" cy="17.500" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>'), artists: line('<circle cx="12" cy="8.500" r="3.700"/><path d="M4.800 19.500c.8-3.600 3.700-5.300 7.200-5.300s6.400 1.700 7.200 5.300"/>'),
    albums: line('<circle cx="12" cy="12" r="7.700"/><circle cx="12" cy="12" r="2.200"/>'),
    recent: line('<circle cx="12" cy="12" r="7.500"/><path d="M12 7.800V12l2.800 1.800"/>'), lists: line('<rect x="4.500" y="8.500" width="15" height="11" rx="2"/><path d="M7 5.500h10"/>'), gear: line('<path d="M4 8h9M17.500 8H20M4 16h2.500M11 16h9"/><circle cx="15.200" cy="8" r="2.200"/><circle cx="8.800" cy="16" r="2.200"/>')
  };

  // ---------- drawn covers, one idea for each playlist ----------
  const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join(''), bar = (x, y, w, h, c, o = 1) => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(w, h) / 2}" fill="${c}" opacity="${o}"/>`;
  const DRAWN = {
    // a moon over water, and the water is lines of code
    night: () => `<path fill="#0E1326" d="M0 0h200v200H0z"/><circle cx="140" cy="56" r="27" fill="#F4E5CB"/>${[[24, 62], [38, 40], [38, 78], [52, 34], [52, 58], [38, 30], [24, 46], [24, 18]].map(([x, w], i) => bar(x, 100 + i * 11.500, w, 4, '#46568F') + bar(x + w + 8, 100 + i * 11.500, 10 + i * 5 % 13, 4, '#2C3765')).join('')}${[46, 30, 38, 22, 30, 16, 22, 10].map((w, i) => bar(140 - w / 2 + [0, 5, -4, 3, -3, 4, -2, 0][i], 100 + i * 11.500, w, 4, i === 3 ? '#F09A73' : '#F4E5CB', 1 - i * .08)).join('')}`,
    // the bridge over the Mactan channel
    city: () => `<path fill="#1A1530" d="M0 0h200v200H0z"/><path fill="#43213F" d="M0 84h200v54H0z"/><path fill="#8E3B45" d="M0 108h200v30H0z"/><path fill="#D96F4B" d="M0 126h200v12H0z"/><path fill="#15101F" d="M0 138h200v62H0z"/>${[62, 138].map(x => seq(9, i => `<path d="M${x} ${38 + i * 5}L${x - 8 - i * 7} 131M${x} ${38 + i * 5}L${x + 8 + i * 7} 131" stroke="#F6C9A8" stroke-width=".8" opacity=".75"/>`) + `<path d="M${x - 5} 150 ${x - 1.500} 30h3L${x + 5} 150z" fill="#F9DCC0"/>`).join('')}<path d="M0 134q100-7 200 0" stroke="#F9DCC0" stroke-width="3" fill="none"/>${seq(14, i => bar(8 + i * 14, 146 + i * 7 % 5, 3, 8 + i * 11 % 26, i % 3 ? '#E98A5B' : '#F9DCC0', .7))}`,
    // the sun as the loudness of a song
    glow: () => `<path fill="#2B0E17" d="M0 0h200v200H0z"/><path fill="#1D0910" d="M0 134h200v66H0z"/>${seq(13, i => { const d = (i - 6) * 11.400, h = Math.sqrt(6100 - d * d), k = 1 - Math.abs(i - 6) / 7; return bar(97 + d, 126 - h * (.88 + .12 * ((i * 5) % 7) / 6), 6, h * (.88 + .12 * ((i * 5) % 7) / 6), k > .7 ? '#FFDDB4' : k > .4 ? '#FFAA78' : '#EB6A45') + bar(97 + d, 142, 6, h * .5 * (.5 + ((i * 3) % 5) / 8), '#B63A38', .75); })}`,
    // an artboard with a curve half drawn
    grid: () => `<path fill="#EEE6D8" d="M0 0h200v200H0z"/>${seq(4, i => `<path d="M${40 * i + 40} 0v200M0 ${40 * i + 40}h200" stroke="#D0C4B1" stroke-width=".8"/>`)}<path fill="#C8102E" d="M40 160V40a120 120 0 0 1 120 120z"/><path fill="#22364F" d="M120 40h40v40h-40z"/><circle cx="60" cy="140" r="20" fill="#EEE6D8"/><path d="M40 160C40 80 100 40 160 40" fill="none" stroke="#17151A" stroke-width="2"/><path d="M40 160V82M160 40h-66" stroke="#17151A" stroke-width="1"/><circle cx="40" cy="82" r="3.500" fill="#17151A"/><circle cx="94" cy="40" r="3.500" fill="#17151A"/><path fill="#fff" stroke="#17151A" stroke-width="1.500" d="M36 156h8v8h-8zM156 36h8v8h-8z"/>`,
    // window light on a wall, with a plant in the way
    noon: () => `<path fill="#DDA04B" d="M0 0h200v200H0z"/>${[[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => `<path fill="#F8DB97" d="M${48 + x * 52 + y * 22} ${26 + y * 74 + x * 14}l46 12 19 64-46-12z"/>`).join('')}<path d="M14 200C40 150 66 122 122 92" stroke="#B0742B" stroke-width="3" fill="none"/>${[[34, 164, 200], [34, 164, 290], [56, 138, 195], [56, 138, 300], [80, 116, 190], [80, 116, 312], [104, 101, 205], [104, 101, 320], [122, 92, 255]].map(([x, y, a], i) => `<path fill="#B0742B" transform="translate(${x} ${y}) rotate(${a + 90})" d="M0 0C-13-16-11-38 0-${50 - i * 2}C11-38 13-16 0 0z"/>`).join('')}`,
    // the last glass
    wine: () => `<path fill="#2C0812" d="M0 0h200v200H0z"/><circle cx="128" cy="78" r="66" fill="#4E0F1F"/><path fill="#1C050B" d="M0 158h200v42H0z"/><path fill="#C22B45" d="M63 74h74c0 27-16 41-37 41S63 101 63 74z"/><path fill="#E4566A" d="M63 74h74c0 3 0 5-.6 8H63.600C63 79 63 77 63 74z"/><path d="M60 46c-3 42 10 69 40 69s43-27 40-69M100 115v49M76 166c8-3 40-3 48 0" fill="none" stroke="#F3D9CC" stroke-width="2.600" stroke-linecap="round"/><path d="M71 56c-1 12 0 20 3 28" stroke="#F3D9CC" stroke-width="2.600" stroke-linecap="round" fill="none" opacity=".5"/>`,
    // folded from three pieces of paper
    heart: () => `<path fill="#EAD5C6" d="M0 0h200v200H0z"/><g transform="translate(0 6)"><path fill="#A30E27" d="M100 160 48 108a34 34 0 0 1 52-46z"/><path fill="#D92A45" d="M100 160l52-52a34 34 0 0 0-52-46z"/><path fill="#C8102E" d="M100 160 48 108l52-46 52 46z"/><path fill="#E8566B" d="M100 62a34 34 0 0 1 52 46L100 62z"/></g>`,
    // two records, one groove
    loop: () => `<path fill="#10211F" d="M0 0h200v200H0z"/>${seq(6, i => `<circle cx="70" cy="100" r="${12 + i * 8}" fill="none" stroke="#A9D6BE" stroke-width="3.200"/>`)}${seq(6, i => `<circle cx="130" cy="100" r="${12 + i * 8}" fill="none" stroke="#F08C6C" stroke-width="3.200"/>`)}<circle cx="70" cy="100" r="4" fill="#A9D6BE"/><circle cx="130" cy="100" r="4" fill="#F08C6C"/>`
  };
  const cover = JOS.playlistCover = k => `<svg viewBox="0 0 200 200" aria-hidden="true">${(DRAWN[k] || DRAWN.glow)()}</svg>`;

  // ---------- small parts ----------
  // A song's colour, made light enough to read on the dark window.
  const tone = t => { const c = (t.tint.match(/[\da-f]{2}/gi) || []).slice(0, 3).map(x => parseInt(x, 16)); if (c.length < 3) return '#F29B7C'; const lum = v => { const [r, g, b] = v.map(x => (x /= 255) <= .04 ? x / 12.900 : ((x + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; }; let v = c, k = 0; while (lum(v) < .28 && k < 1) { k += .08; v = c.map(x => x + (255 - x) * k); } return `rgb(${v.map(Math.round).join(' ')})`; };
  const art = (t, lazy = true) => t.cover ? `<img src="${esc(t.cover)}" alt="" ${lazy ? 'loading="lazy"' : ''} draggable="false" style="object-position:${esc(t.focus || '50%')} 50%">` : `<i class="na" style="--t:${esc(t.tint)}"><span>${esc(t.title)}</span></i>`;
  // The picture changes with a fade, and only when it is another picture.
  const swap = (box, t) => { const key = t.id + (t.cover || ''); if (box._k === key) return; box._k = key; const old = [...box.children]; box.insertAdjacentHTML('beforeend', art(t, false)); const end = () => old.forEach(o => o.remove()); JOS.calm() || !old.length ? end() : box.lastChild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600 }).finished.then(end, end); };
  const groups = (key, of = M.tracks) => { const m = new Map(); of.forEach(t => { const k = key(t); if (k) m.has(k) ? m.get(k).push(t) : m.set(k, [t]); }); return [...m]; };
  const own = () => M.tracks.filter(M.own), count = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const all = () => [...M.tracks, ...M.open], woven = {};
  // The songs of a mood, one album after the other in turns, so an artist never plays twice in a row. Each mood begins somewhere else.
  function weave(k) {
    if (woven[k] && woven[k].of === M.open) return woven[k]; const by = groups(t => t.album || t.artist, M.open.filter(t => t.moods.includes(k))).map(x => [...x[1]]), from = MOODS.findIndex(m => m[0] === k) * 5 % (by.length || 1), turn = [...by.slice(from), ...by.slice(0, from)], l = [];
    while (turn.some(x => x.length)) turn.forEach(x => x.length && l.push(x.shift())); l.of = M.open; return woven[k] = l;
  }
  const COLL = { library: () => M.tracks, own, likes: () => M.likes, recent: () => M.recent, playlist: id => (M.playlist(id) || { tracks: [] }).tracks, artist: n => all().filter(t => t.artist === n), album: n => all().filter(t => t.album === n), open: () => M.open, mood: weave };
  const MOODS = [['night', 'Late night'], ['drive', 'Night drive'], ['golden', 'Golden hour'], ['focus', 'Focus'], ['heart', 'Close to the heart'], ['energy', 'Energy']];
  // Who made it and under which licence it is shared. Creative Commons asks for this wherever a song is offered.
  const credit = l => { const m = new Map(); l.filter(t => t.licence).forEach(t => m.set(t.artist + t.licence.name, t)); return m.size ? `<p class="agby">${[...m.values()].map(t => `<a href="${esc(t.source.url)}" target="_blank" rel="noopener">${esc(t.artist)}</a>, <a href="${esc(t.licence.url)}" target="_blank" rel="license noopener">${esc(t.licence.name)}</a>`).join('. ')}.</p>` : ''; };
  const coll = key => { const [k, v] = key.split(/:(.*)/s); return COLL[k] ? COLL[k](v) : []; }, plays = l => M.on && l.length === M.queue.length && l.includes(M.track) && l.every(t => M.queue.includes(t));
  const pp = '<button class="pp" data-k="toggle"></button>';
  const DECK = `<div class="tp"><button data-k="shuffle" aria-label="Shuffle" title="Shuffle">${G.shuffle}</button><button data-k="prev" aria-label="Previous song">${I.ui.prev}</button>${pp}<button data-k="next" aria-label="Next song">${I.ui.skip}</button><button data-k="repeat">${G.repeat}<i>1</i></button></div>
    <div class="sk"><span>0:00</span><div class="seek"><div class="wv" aria-hidden="true"></div><input type="range" min="0" max="1000" value="0" step="1" aria-label="Position"></div><span>0:00</span></div>`;
  const VOL = `<span class="vol"><button data-k="mute"></button><input type="range" min="0" max="100" aria-label="Volume"></span>`, HEART = `<button class="hrt" data-k="like">${G.heart}</button>`;
  const FLIP = { shuffle: () => { M.shuffle = !M.shuffle; }, repeat: () => { M.repeat = { off: 'all', all: 'one', one: 'off' }[M.repeat]; }, mute: () => M.mute(), toggle: () => M.toggle(), next: () => M.next(), prev: () => M.prev(), like: () => M.like() };

  // One set of controls: the bar of the window and the full screen player use the same.
  function deck(root) {
    const seek = $('.seek input', root), wv = $('.wv', root), [a, z] = $$('.sk>span', root), vol = $('.vol input', root); let held = false;
    const fill = r => r.parentNode.style.setProperty('--v', (r.value - r.min) / (r.max - r.min) * 100 + '%');
    const tick = () => { const d = M.duration; if (!held) { seek.value = d ? M.time / d * 1000 : 0; a.textContent = time(M.time); } z.textContent = time(d); seek.setAttribute('aria-valuetext', `${a.textContent} of ${z.textContent}`); fill(seek); };
    const paint = () => {
      const t = M.track; if (!t) return; root.style.setProperty('--accent', tone(t)); root.style.setProperty('--deep', t.colors && t.colors[1] || '#5A2430');
      $$('[data-title]', root).forEach(x => { x.textContent = t.title; }); $$('[data-artist]', root).forEach(x => { x.textContent = t.artist; }); $$('[data-art]', root).forEach(x => swap(x, t));
      const src = t.peaks ? M.wave(t.peaks) : ''; if (wv._s !== src) { wv._s = src; wv.style.maskImage = wv.style.webkitMaskImage = src; wv.classList.toggle('flat', !src); }
      const p = $('.pp', root), go = M.playing; if (p._p !== go) { p._p = go; p.innerHTML = go ? I.ui.pause : I.ui.play; p.setAttribute('aria-label', go ? 'Pause' : 'Play'); } root.classList.toggle('playing', go); p.classList.toggle('wait', M.waiting);
      $('[data-k=shuffle]', root).setAttribute('aria-pressed', M.shuffle); const r = $('[data-k=repeat]', root); r.setAttribute('aria-pressed', M.repeat !== 'off'); r.classList.toggle('one', M.repeat === 'one'); r.title = { off: 'Repeat: off', all: 'Repeat: the whole queue', one: 'Repeat: this song' }[M.repeat]; r.setAttribute('aria-label', r.title);
      $$('[data-k=like]', root).forEach(h => { h.setAttribute('aria-pressed', M.liked(t)); h.setAttribute('aria-label', M.liked(t) ? 'Remove from Favorites' : 'Add to Favorites'); });
      vol.value = Math.round(M.volume * 100); fill(vol); const m = $('[data-k=mute]', root); m.innerHTML = M.volume ? I.ui.vol : G.mute; m.setAttribute('aria-pressed', !M.volume); m.setAttribute('aria-label', 'Mute'); tick();
    };
    seek.addEventListener('input', () => { held = true; fill(seek); a.textContent = time(seek.value / 1000 * M.duration); });
    seek.addEventListener('change', () => { held = false; M.seek(seek.value / 1000 * M.duration); });
    vol.addEventListener('input', () => { M.volume = vol.value / 100; });
    const run = { paint, tick, off() { JOS.off('music', paint); JOS.off('musiclist', paint); JOS.off('musictime', tick); } };
    JOS.on('music', paint); JOS.on('musiclist', paint); JOS.on('musictime', tick); paint(); return run;
  }
  // Timed lyrics are drawn by assets/os/lyrics.js. Returns a function that takes them away again.
  function sing(el) {
    let off = null, gone = false; el.textContent = '';
    JOS.need('lyrics').then(() => { if (gone) return; if (!JOS.lyrics) throw 0; off = JOS.lyrics.render(el, { mode: 'full' }); }).catch(() => { if (!gone) el.innerHTML = '<p class="none">The lyrics did not load. Check the connection and open them again.</p>'; });
    return () => { gone = true; typeof off === 'function' && off(); el.textContent = ''; };
  }

  const PLACES = [['home', 'Home', I.ui.home], ['search', 'Search', I.ui.search], ['open', 'Full songs', I.ui.play], ['library', 'Songs', G.songs, 'Library'], ['artists', 'Artists', G.artists], ['albums', 'Albums', G.albums], ['likes', 'Favorites', G.heart], ['recent', 'Recently played', G.recent], ['playlists', 'Playlists', G.lists]];
  const STANDALONE = 'https://123jols.github.io/afterglow/', COMPACT = { w: 340, h: 240 };

  apps.afterglow = {
    name: 'Afterglow', w: 1080, h: 690,
    menu: w => [{ label: 'Play or pause', key: 'Space', run: () => M.toggle() }, { label: 'Next song', key: 'N', run: () => M.next() }, { label: 'Previous song', key: 'P', run: () => M.prev() }, '-',
      { label: 'Compact player', run: () => w._size('compact'), on: w.classList.contains('mini') }, { label: 'Standard player', run: () => w._size('standard'), on: !w.classList.contains('mini') }, { label: 'Full screen player', key: 'F', run: () => w._stage(true) }, '-',
      { label: 'Now Playing', key: 'L', run: () => w._go('now') }, { label: 'Queue', key: 'Q', run: () => w._go('queue') }, { label: 'Add your own music', run: () => w._add() }, '-',
      { label: 'Open the standalone Afterglow', run: () => window.open(STANDALONE, '_blank', 'noopener') }, { label: 'About this project', act: 'proj:afterglow' }],
    state: w => ({ view: w._at(), track: M.track && M.track.store === 'demo' ? M.track.id : undefined }),
    init(b, w) {
      b.innerHTML = `<div class="ag"><nav class="agn" aria-label="Afterglow"></nav><section class="agv" tabindex="-1" aria-label="Afterglow"></section>
        <footer class="agp" aria-label="Player"><div class="agi"><button class="agc" data-k="open" aria-label="Open Now Playing"><span data-art></span></button><div class="agt"><b data-title></b><small data-artist></small></div>${HEART}</div><div class="agw2"><button class="switch" role="switch" data-k="desk" aria-label="Lyrics on Desktop"></button><span>Lyrics on Desktop</span></div><div class="agd">${DECK}</div>
          <div class="age"><button data-k="lyrics" aria-label="Lyrics" title="Lyrics">${G.lyrics}</button><button data-k="queue" aria-label="Queue" title="Queue">${G.queue}</button>${VOL}<button data-k="compact"></button><button data-k="full" aria-label="Full screen player" title="Full screen">${G.full}</button></div><button class="agnext" data-k="next" aria-label="Next song">${I.ui.skip}</button></footer>
        <div class="drop" aria-hidden="true">Drop your music here</div><input type="file" multiple hidden accept="audio/*,image/*,.lrc,.mp3,.m4a,.flac,.ogg,.opus,.wav"><input type="file" hidden accept=".lrc,.txt"></div>`;
      const ag = $('.ag', b), nav = $('.agn', b), view = $('.agv', b), [files, lrc] = $$('[type=file]', b), ctl = deck(ag);
      let loc = { v: 'home' }, past = [], lists = [], stg = null, offLyr = null, wanted = null, hero = null, sc = null, shown = true, asked = 0;
      const pools = {}, at = () => loc.v + (loc.id != null ? ':' + loc.id : ''); // pools: songs listed in Now Playing, by name

      // ---------- pieces of a view ----------
      const rows = (l, opt = {}) => { const n = opt.pool || lists.push(l) - 1; if (opt.pool) pools[n] = l; return `<ol class="agr${opt.cls ? ' ' + opt.cls : ''}">${l.map((t, i) => `<li data-id="${esc(t.id)}"><button class="agrow" data-t="${n}:${i}"><span class="ra">${art(t)}<u aria-hidden="true"><i></i><i></i><i></i></u></span><span class="rt"><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></span><span class="rl">${esc(t.album || '')}</span><time>${t.len ? time(t.len) : ''}</time></button>${opt.tail ? opt.tail(t, i) : `<button class="hrt" data-like="${esc(t.id)}" aria-pressed="${M.liked(t)}" aria-label="Favorite ${esc(t.title)}">${G.heart}</button><button class="rm" data-more="${esc(t.id)}" aria-label="More for ${esc(t.title)}">${G.more}</button>`}</li>`).join('')}</ol>`; };
      const tile = (go, pic, name, sub, cls = '', all) => `<li class="${cls}"><button data-go="${esc(go)}"><span class="ta">${pic}</span><b>${esc(name)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</button>${all ? `<button class="tpl" data-all="${esc(all)}" data-n="${esc(name)}">${I.ui.play}</button>` : ''}</li>`;
      const tiles = (l, cls = '') => `<ul class="agg ${cls}">${l.join('')}</ul>`;
      const mosaic = l => { const four = [...new Map(l.map(t => [t.cover, t])).values()].slice(0, 4); return four.length > 3 ? `<span class="mos">${four.map(t => art(t)).join('')}</span>` : art(l[0]); };
      const pl = l => l.map(p => tile('playlist:' + p.id, cover(p.cover), p.name, count(p.tracks.length, 'song'), '', 'playlist:' + p.id)), people = l => l.map(([n, t]) => tile('artist:' + n, art(t[0]), n, count(t.length, 'song'), 'who')), records = l => l.map(([n, t]) => tile('album:' + n, mosaic(t), n, new Set(t.map(x => x.artist)).size > 1 ? 'Various artists' : t[0].artist, '', 'album:' + n));
      const sec = (h, body, more) => `<section><header><h4>${h}</h4>${more || ''}</header>${body}</section>`, link = (go, t) => `<button class="agl" data-go="${esc(go)}">${t}</button>`;
      const playAll = (key, name) => `<button class="btn main" data-all="${esc(key)}" data-n="${esc(name)}" data-words></button>`, addBtn = `<button class="btn" data-k="add">${G.add}Add music</button>`;
      const back = () => past.length ? `<button class="agb" data-k="back">${I.ui.back}Back</button>` : '';
      const none = (icon, text, more = '') => `<div class="none">${icon}<p>${text}</p>${more}</div>`;
      const page = (title, acts, body, note = '') => `<header class="agh"><div><h3>${title}</h3>${note ? `<p>${note}</p>` : ''}</div><div class="acts">${acts}</div></header>${body}`;
      const detail = (pic, title, sub, key, l, cls = '') => l.length ? `${back()}<header class="agh one ${cls}"><span class="ta">${pic}</span><div><h3>${esc(title)}</h3><p>${sub}</p><div class="acts">${playAll(key, title)}</div></div></header>${rows(l)}` : none(G.songs, 'This is not here any more.', `<button class="btn" data-go="home">Home</button>`);
      const long = l => { const s = l.reduce((n, t) => n + (t.len || 0), 0); return `${count(l.length, 'song')}${s ? `, ${s < 90 ? Math.round(s) + ' seconds' : count(Math.round(s / 60), 'minute')}` : ''}`; };
      const heroOf = t => `<div class="hero" data-hero="${esc(t.id + (t.cover || ''))}">${art(t, false)}<div><h3>${esc(t.title)}</h3><p>${esc(t.artist)}</p><div class="acts"><button class="btn main" data-now></button></div></div></div>`;

      const queued = pool => { const real = AG.player.queue.length > 0; return rows(M.queue, real ? { pool, cls: 'move', tail: (t, i) => `<button class="rm" data-rm="${i}" aria-label="Remove ${esc(t.title)} from the queue">${I.ui.close}</button><button class="grip" data-grip="${i}" aria-label="Move ${esc(t.title)}. Arrow keys change its place.">${G.grip}</button>` } : { pool }); };
      // Songs that play here and share the artist, the kind or the mood, never more than two by one artist.
      const near = t => { const n = {}, p = x => (x.artist === t.artist ? 3 : 0) + (x.album && x.album === t.album ? 1 : 0) + (t.genre && x.genre === t.genre ? 2 : 0) + (t.moods || []).filter(m => (x.moods || []).includes(m)).length + (x.store === t.store ? .5 : 0); return all().filter(x => x !== t && p(x)).map((x, i) => [p(x), i, x]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map(r => r[2]).filter(x => (n[x.artist] = (n[x.artist] || 0) + 1) < 3).slice(0, 12); };

      const VIEW = {
        home: () => { const r = M.recent.slice(0, 6), mine = own(); hero = M.track; return `${heroOf(M.track)}
          ${M.playlists.length ? `<section class="lead2"><header><h3>Music I <em>build things to.</em></h3></header>${tiles(pl(M.playlists), 'six')}</section>` : ''}
          ${mine.length ? sec('Your music', rows(mine.slice(0, 5)), link('library', 'See all')) : ''}${sec('Songs', rows(M.tracks.filter(t => t.store === 'demo').slice(0, 6)), addBtn)}
          ${M.open.length ? sec('Full songs to play now', tiles(MOODS.map(([k, n]) => [n, coll('mood:' + k), k]).filter(m => m[1].length > 3).map(([n, l, k]) => tile('mood:' + k, mosaic(l), n, count(l.length, 'song'), '', 'mood:' + k)), 'six'), link('open', 'See all')) : ''}
          ${r.length > 1 ? sec('Recently played', tiles(r.map(t => `<li><button data-play="${esc(t.id)}"><span class="ta">${art(t)}</span><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></button></li>`), 'six'), link('recent', 'See all')) : ''}
          <p class="agf"><a class="lnk" href="${STANDALONE}" target="_blank" rel="noopener">Open the standalone Afterglow<span class="sr"> (opens in a new tab)</span></a></p>`; },
        search: () => `<div class="ags"><label class="find">${I.ui.search}<input type="search" placeholder="Songs, artists, albums" aria-label="Search music" autocomplete="off" spellcheck="false" enterkeyhint="search" value="${esc(loc.id || '')}"></label><div class="agsug" data-sug></div></div><div data-local></div><div data-far aria-live="polite"></div>`,
        library: () => { const mine = own(), more = `<ul class="agm">${PLACES.filter(p => !/^(home|search|library)$/.test(p[0])).map(([k, n, i]) => `<li><button data-go="${k}">${i}<span>${n}</span>${I.ui.next}</button></li>`).join('')}<li><button data-go="settings">${G.gear}<span>Settings</span>${I.ui.next}</button></li></ul>`;
          return page('Songs', playAll('library', 'all songs') + addBtn, `${more}${mine.length ? sec('Your music', rows(mine)) + sec('From Joelito', rows(M.tracks.filter(t => t.store === 'demo'))) : rows(M.tracks)}`, 'Music you add stays in this browser.'); },
        artists: () => page('Artists', '', tiles(people(groups(t => t.artist)))), albums: () => page('Albums', '', groups(t => t.album).length ? tiles(records(groups(t => t.album))) : none(G.albums, 'No albums yet.')),
        likes: () => page('Favorites', M.likes.length ? playAll('likes', 'Favorites') : '', (M.likes.length ? rows(M.likes) : none(G.heart, 'Songs you mark with a heart are kept here.')) + '<div data-saved></div>'),
        recent: () => page('Recently played', M.recent.length ? '<button class="btn" data-k="forget">Forget history</button>' : '', M.recent.length ? rows(M.recent) : none(G.recent, 'Nothing played yet.')),
        playlists: () => page('Playlists', '', tiles(pl(M.playlists), 'big')),
        playlist: id => { const p = M.playlist(id); return p ? detail(cover(p.cover), p.name, `${p.note ? esc(p.note) + ' ' : ''}${long(p.tracks)}`, 'playlist:' + id, p.tracks) : detail('', '', '', '', []); },
        artist: n => { const l = coll('artist:' + n); return l.length ? detail(art(l[0], false), n, long(l), 'artist:' + n, l, 'who') + `<p class="agf">${link('search:' + n, `Find more by ${esc(n)}`)}</p>` : detail('', '', '', '', []); },
        album: n => { const l = coll('album:' + n); return l.length ? detail(mosaic(l), n, [new Set(l.map(t => t.artist)).size > 1 ? 'Various artists' : esc(l[0].artist), l[0].year, long(l)].filter(Boolean).join(', '), 'album:' + n, l) + credit(l) : detail('', '', '', '', []); },
        open: () => M.open.length ? page('Full songs', playAll('open', 'all full songs'), tiles(MOODS.map(([k, n]) => tile('mood:' + k, mosaic(coll('mood:' + k)), n, count(coll('mood:' + k).length, 'song'), '', 'mood:' + k)), 'six') + groups(t => t.genre, M.open).map(([g, l]) => sec(esc(g), rows(l) + credit(l))).join(''), 'Shared by the artists under Creative Commons licences.') : none(G.songs, 'These songs need a connection.', '<button class="btn" data-go="home">Home</button>'),
        mood: k => { const l = coll('mood:' + k), m = MOODS.find(x => x[0] === k); return detail(l.length ? mosaic(l) : '', m ? m[1] : '', long(l), 'mood:' + k, l) + credit(l); },
        record: () => `${back()}<div data-far aria-live="polite"></div>`, singer: () => `${back()}<div data-far aria-live="polite"></div>`,
        song: () => `${back()}<div data-far aria-live="polite"></div>`,
        queue: () => { const l = queued(); return page('Queue', AG.player.queue.length > 1 ? '<button class="btn" data-k="clear">Clear</button>' : '', l); }, now: () => '',
        settings: () => page('Settings', '', `<div class="set"></div><p class="agf"><a class="lnk" href="${STANDALONE}" target="_blank" rel="noopener">Open the standalone Afterglow<span class="sr"> (opens in a new tab)</span></a></p>`)
      };

      // ---------- drawing ----------
      function drawNav() {
        const L = M.playlists; nav.innerHTML = `${PLACES.slice(0, 8).map(([k, n, i, h]) => `${h ? `<h4>${h}</h4>` : ''}<button data-go="${k}"${/home|search|library/.test(k) ? ' data-tab' : ''}>${i}${k === 'library' ? '<span class="wid">Songs</span><span class="nar">Library</span>' : `<span>${n}</span>`}</button>`).join('')}${L.length ? `<h4>Playlists</h4>${L.map(p => `<button class="np" data-go="playlist:${esc(p.id)}">${cover(p.cover)}<span>${esc(p.name)}</span></button>`).join('')}` : ''}<button class="ns" data-go="settings">${G.gear}<span>Settings</span></button>`;
      }
      function draw() {
        const f = document.activeElement, li = view.contains(f) && f.closest('li'), had = view.contains(f), fi = li ? [...$$('li', view)].indexOf(li) : -1, which = li ? [...$$('button', li)].indexOf(f) : -1;
        const now = loc.v === 'now'; w.classList.toggle('innow', now); if (now && sc) return sc.show(loc.id), mark(); sc && sc.off(); sc = null;
        offLyr && offLyr(); offLyr = null; lists = []; view.innerHTML = VIEW[loc.v](loc.id); view.dataset.v = loc.v;
        if (fi >= 0) { const l = $$('li', view)[Math.min(fi, $$('li', view).length - 1)], x = l && ($$('button', l)[which] || $('button', l)); x ? x.focus({ preventScroll: true }) : view.focus({ preventScroll: true }); } else if (had && f.isConnected === false) view.focus({ preventScroll: true });
        if (loc.v === 'search') { local(); far(loc.id); } if (loc.v === 'likes') JOS.need('discover', false).then(() => { const el = $('[data-saved]', view); JOS.discover.saved(el); if (el && el.childElementCount) { const n = $('.none', view); n && n.remove(); } }).catch(() => {}); if (/^(song|record|singer)$/.test(loc.v)) { const kind = loc.v, id = loc.id; JOS.need('discover', false).then(() => loc.v === kind && loc.id === id && JOS.discover[kind]($('[data-far]', view), id), lost); }
        if (now) { sc = scene(view, { tab: loc.id, close: G.down, onlook: v => w.classList.toggle('pale', v) }); ctl.paint(); } if (loc.v === 'settings') offLyr = JOS.musicPane($('.set', view)); mark();
      }
      const lost = () => { const el = $('[data-far]', view); if (el) el.innerHTML = '<p class="agw">Search beyond this collection needs a connection.</p>'; };
      function mark() { // what plays, what is liked, without drawing the view again
        const t = M.track, go = M.playing; [view, stg && stg.el].forEach(r => r && $$('[data-id]', r).forEach(li => { const on = li.dataset.id === t.id; li.classList.toggle('on', on); li.classList.toggle('go', on && go); const x = $('.agrow', li); on ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current'); }));
        $$('[data-like]', view).forEach(h => h.setAttribute('aria-pressed', M.liked(M.byId(h.dataset.like))));
        $$('[data-all]', view).forEach(x => { const on = go && plays(coll(x.dataset.all)); x.innerHTML = (on ? I.ui.pause : I.ui.play) + ('words' in x.dataset ? on ? 'Pause' : 'Play' : ''); x.setAttribute('aria-label', `${on ? 'Pause' : 'Play'} ${x.dataset.n}`); x.classList.toggle('on', on); });
        const n = $('[data-now]', view); if (n) n.innerHTML = M.on ? G.up + 'Now Playing' : I.ui.play + 'Play'; const d = $('[data-k=desk]', b); if (d) d.setAttribute('aria-checked', M.live);
        $$('[data-go]', nav).forEach(x => { const here = x.dataset.go === at() || x.dataset.go === loc.v || low() && x.dataset.go === root(); here ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'); });
        $$('.age [data-k=lyrics],.age [data-k=queue]', ag).forEach(x => x.setAttribute('aria-pressed', loc.v === 'now' && loc.id === x.dataset.k));
      }
      const low = () => nav.offsetWidth > nav.offsetHeight; // the places are a row at the bottom
      const root = () => { const v = [loc, ...[...past].reverse()].find(x => /^(home|search|library)$/.test(x.v)); return v ? v.v : ''; };
      const song = () => { // another song: only the parts that show it are drawn again
        const t = M.track; if (loc.v === 'home' && hero && $('.hero', view) && $('.hero', view).dataset.hero !== t.id + (t.cover || '')) { hero = t; $('.hero', view).outerHTML = heroOf(t); }
        if (loc.v === 'queue') { const s = M.queue.map(x => x.id).join() + AG.player.queue.length; if (song.q !== s) { song.q = s; draw(); } } sc && sc.paint(); stg && stg.paint(); mark();
      };
      const listed = () => { drawNav(); if (!/^(search|song|record|singer|settings|queue|now)$/.test(loc.v) || loc.v === 'search' && !$('[data-far]', view)) { const y = view.scrollTop; draw(); view.scrollTop = y; } else { loc.v === 'search' && local(); mark(); } };
      // ---------- Now Playing: the living background fills everything, the artwork stands left, the words right ----------
      // tab: 'lyrics', 'queue', 'related' or null (only the artwork, on a phone). The words are the Velvet stage, or a list to read along.
      const TABS = [['lyrics', 'Lyrics'], ['queue', 'Queue'], ['related', 'Related']];
      let read = false; try { read = localStorage.getItem('osRead') === '1'; } catch (e) { }
      function scene(host, o) {
        const el = document.createElement('div'); el.className = 'agnow'; el.innerHTML = `<div class="nwbg" aria-hidden="true"><div class="nwblur" data-art></div><div class="nwstage"></div></div>
          <header><button data-k="${o.shut || 'back'}" aria-label="Close Now Playing" title="Close">${o.close}</button><div class="nwtabs" role="tablist" aria-label="Now Playing">${TABS.map(([k, n]) => `<button role="tab" data-tab2="${k}">${n}</button>`).join('')}</div><div class="nwx"><button data-nw="read">${G.read}</button><button data-nw="themes" aria-label="Lyric themes and settings" title="Themes">${G.themes}</button></div></header>
          <div class="nwl"><div class="nwart" data-art></div><div class="nwn"><div><h3 data-title></h3><p><button data-nw="artist" data-artist></button></p><small></small></div><div class="nwact">${HEART}<button data-nw="more" aria-label="More for this song" title="More">${G.more}</button></div></div></div>
          <div class="nwr" role="tabpanel"><div class="nwread nwpane"></div><div class="nwlist nwpane" tabindex="-1"></div></div><p class="nwnone"></p>`;
        host.append(el); let tab = o.tab === undefined ? 'lyrics' : o.tab, live = null, gone = false, offRead = null, mode = '', was = '', filled = ''; const bg = $('.nwbg', el), list = $('.nwlist', el), right = $('.nwr', el), readBox = $('.nwread', el);
        const safe = () => { const a = right.getBoundingClientRect(), z = bg.getBoundingClientRect(); return { x: a.left - z.left, y: a.top - z.top, w: Math.max(60, a.width), h: Math.max(60, a.height), fill: .96 }; };
        const lines = () => JOS.live && window.AG.demoWords ? JOS.live.words() : M.lines() || [];
        const S = {
          el, get tab() { return tab; }, show(k) { if (k !== undefined) tab = k; S.paint(); },
          paint() {
            const t = M.track; if (!t || gone) return; const has = lines().length > 0, next = tab !== 'lyrics' ? tab || 'art' : !has ? 'none' : read ? 'read' : 'words', id = t.id + (t.album || '') + (t.year || '');
            if (was !== id) { $('small', el).textContent = [t.album, t.year].filter(Boolean).join(', '); if (was && !JOS.calm()) $('.nwn>div', el).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, easing: 'ease-out' }); was = id; }
            $$('[data-tab2]', el).forEach(x => { const on = x.dataset.tab2 === tab; x.setAttribute('aria-selected', on); x.tabIndex = on || !tab ? 0 : -1; });
            const r = $('[data-nw=read]', el); r.setAttribute('aria-pressed', read); r.title = read ? 'Show the words one by one' : 'Read all the words'; r.setAttribute('aria-label', r.title); r.hidden = !/^(words|read)$/.test(next);
            const note = $('.nwnone', el), say = next !== 'none' ? '' : M.own(t) ? `<span>No timed lyrics for this song</span><button class="btn" data-lrc="${esc(t.id)}">Add lyrics (.lrc)</button>` : t.instrumental ? 'Instrumental' : 'No timed lyrics for this song'; if (note._s !== say) { note._s = say; note.innerHTML = say; }
            if (next !== mode) {
              const first = !mode; mode = next; el.dataset.mode = mode; live && live.hush(mode !== 'words'); offRead && offRead(); offRead = null; if (mode === 'read') { if (JOS.live && AG.liveView) { const x = AG.liveView.lines(readBox, JOS.live.link()); offRead = () => x.destroy(); } else offRead = sing(readBox); }
              if (!first && !JOS.calm() && mode !== 'words') right.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' }); requestAnimationFrame(() => live && live.refit());
            }
            if (tab === 'queue' || tab === 'related') { const l = tab === 'queue' ? M.queue : near(t), key = tab + l.map(x => x.id).join() + AG.player.queue.length; if (key !== filled) { const f = document.activeElement, y = filled.startsWith(tab) ? list.scrollTop : 0, i = list.contains(f) ? $$('button', list).indexOf(f) : -1; filled = key; list.innerHTML = l.length ? tab === 'queue' ? queued('queue') : rows(l, { pool: 'related' }) + credit(l) : `<p class="agw">Nothing similar here yet.</p>`; list.scrollTop = y; if (i >= 0) ($$('button', list)[i] || list).focus({ preventScroll: true }); } } else filled = '';
            const st = live && live.stage, pale = !!st && (st.ground ?? st.tone) >= .42; el.classList.toggle('pale', pale); o.onlook && o.onlook(pale);
          },
          off() { gone = true; offRead && offRead(); live && live.destroy(); o.onlook && o.onlook(false); el.remove(); }
        };
        el.addEventListener('click', e => {
          const x = e.target.closest('[data-nw]'), k = x && x.dataset.nw; if (!x) return; e.stopPropagation(); const t = M.track;
          if (k === 'read') { read = !read; try { localStorage.setItem('osRead', read ? '1' : '0'); } catch (e) { } S.paint(); } else if (k === 'themes') JOS.need('live').then(() => JOS.live.panel(x), () => {}); else if (k === 'more') more(e, t); else if (k === 'artist') { stage(false); go('artist:' + t.artist); }
        });
        $('.nwtabs', el).addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); const k = TABS[(TABS.findIndex(x => x[0] === tab) + d + 3) % 3][0], x = $(`[data-tab2=${k}]`, el); x.click(); x.focus(); });
        el.addEventListener('pointerdown', e => grips(e)); S.paint();
        JOS.need('live').then(() => JOS.live.inside($('.nwstage', el), { safe, gone: () => gone })).then(async x => { if (!x) return; if (gone) return x.destroy(); live = x; x.hush(mode !== 'words'); await Promise.race([x.stage.ready(), new Promise(r => setTimeout(r, 2500))]); if (gone) return; bg.classList.add('on'); mode = mode === 'read' ? mode : ''; S.paint(); }).catch(() => {});
        return S;
      }

      // ---------- search: this collection first, then the wider catalogue ----------
      function local() {
        const el = $('[data-local]', view), q = (loc.id || '').trim().toLowerCase(); lists = [];
        sug(q); if (!q) { el.innerHTML = sec('Artists', tiles(people(groups(t => t.artist, [...M.tracks, ...M.open]).slice(0, 12)), 'six')); return mark(); }
        const flat = t => ' ' + t.toLowerCase().replace(/[’'`]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), w = flat(q).split(' ').filter(Boolean), hit = s => w.length && w.every(x => flat(s).includes(' ' + x)), s = [...M.tracks, ...M.open].filter(t => hit(`${t.title} ${t.artist} ${t.album || ''} ${t.genre || ''}`)).slice(0, 8), p = M.playlists.filter(x => hit(x.name));
        el.innerHTML = s.length || p.length ? sec('Play now', (s.length ? rows(s) : '') + (p.length ? tiles(pl(p), 'six') : '')) : ''; mark();
      }
      // Finished words under the search field, from the songs here and from earlier searches.
      function sug(q) { const el = $('[data-sug]', view), l = q && AG.find ? AG.find.complete(q, { tracks: [...M.tracks, ...M.open], limit: 5 }) : []; el.innerHTML = l.map(x => `<button data-q="${esc(x.text)}">${esc(x.text)}</button>`).join(''); }
      view.addEventListener('click', e => { const x = e.target.closest('[data-q]'); if (!x) return; const f = $('[type=search]', view); f.value = loc.id = x.dataset.q; local(); far(loc.id); f.focus({ preventScroll: true }); });
      const far = q => { const el = $('[data-far]', view); if ((q || '').trim().length < 2) { JOS.discover && JOS.discover.stop(); el.textContent = ''; return; } JOS.need('discover', false).then(() => el.isConnected && (loc.id || '') === q && JOS.discover.results(el, q.trim()), lost); };
      view.addEventListener('input', e => { if (e.target.type === 'search') { loc.id = e.target.value; local(); far(loc.id); } });
      view.addEventListener('keydown', e => { if (e.target.type === 'search' && e.key === 'Escape' && e.target.value) { e.preventDefault(); e.stopPropagation(); e.target.value = loc.id = ''; local(); far(''); } });

      // ---------- moving around ----------
      function go(to, how) {
        let [v, id] = to.split(/:(.*)/s); if (v === 'lyrics' || v === 'queue' && !phone()) { id = v; v = 'now'; } if (!VIEW[v]) return; if (v === 'now') { id ||= 'lyrics'; if (phone()) return openStage({ tab: id }); to = 'now:' + id; if (loc.v === 'now') { loc.id = id; return draw(); } } if (at() === to && !how) { view.scrollTo({ top: 0, behavior: JOS.calm() ? 'instant' : 'smooth' }); return; }
        loc.y = view.scrollTop; const tab = how === 'tab'; if (tab) past = []; else if (how !== 'start') { past.push(loc); past.length > 40 && past.shift(); wm.step(); }
        loc = { v, id }; draw(); view.scrollTop = 0; if (v === 'search' && !phone()) $('[type=search]', view).focus({ preventScroll: true }); else if (!nav.contains(document.activeElement) && !$('.agp', b).contains(document.activeElement) && how !== 'start') view.focus({ preventScroll: true });
      }
      const goBack = () => { if (!past.length) return false; loc = past.pop(); draw(); view.scrollTop = loc.y || 0; view.focus({ preventScroll: true }); return true; }, leave = () => phone() ? wm.back() : goBack();

      // ---------- adding and removing the visitor's own files ----------
      async function bring(list, options) {
        const l = [...list]; if (!l.length) return; JOS.toast(l.length === 1 ? 'Adding 1 file' : `Adding ${l.length} files`);
        try {
          const o = await M.import(l, options), ids = k => new Set(o[k].map(x => x.track && x.track.id)), fresh = ids('added'), n = fresh.size, u = [...ids('updated')].filter(x => !fresh.has(x)).length, left = [...o.skipped, ...o.unmatched], head = n ? `Added ${count(n, 'song')}` : u ? `Updated ${count(u, 'song')}` : o.duplicates.length ? 'Already in your music' : 'Nothing was added';
          JOS.toast(head, [n && u ? `${count(u, 'song')} updated.` : '', o.duplicates.length && (n || u) ? `${count(o.duplicates.length, 'file')} already here.` : '', left.length ? `${left.length === 1 ? esc(left[0].name).slice(0, 60) : count(left.length, 'file')} left out. ${left[0].reason || ''}` : ''].filter(Boolean).join(' '));
          if ((n || u) && !w._gone && !/^(library|now|song)$/.test(loc.v)) go('library');
        } catch (e) { JOS.toast('Your files could not be added', 'This browser may be blocking storage, or it is full.'); }
      }
      // A file for a found song: the visitor says what it is, so it takes the names of that song when its own tags say something else.
      async function given(file, x) {
        JOS.toast('Adding your file', x.title);
        try {
          const o = await M.import([file]), r = [...o.added, ...o.duplicates, ...o.updated][0], t = r && r.track && M.byId(r.track.id); if (!t) return JOS.toast('That file could not be added', (o.skipped[0] || {}).reason || 'Choose a sound file such as MP3, M4A or FLAC.');
          if (JOS.discover.local(x) !== t) await (await M.library()).save({ id: t.id, title: x.title, artist: x.artist, album: t.album || x.album || null, year: t.year || +x.date.slice(0, 4) || null, genre: t.genre || x.genre || null });
          JOS.toast('Added to your music', x.title); if (!w._gone && at() === 'song:' + x.id) draw();
        } catch (e) { JOS.toast('Your file could not be added', 'This browser may be blocking storage, or it is full.'); }
      }
      async function words(file, t) {
        try { const l = AG.lyrics.parse(await file.text()); if (!l.length) return JOS.toast('No timed lines in that file', 'An .lrc file has a time in front of every line.'); await (await M.library()).save({ id: t.id, lines: l }); JOS.toast('Lyrics added', `${count(l.length, 'line')} for ${t.title}.`); JOS.emit('music'); }
        catch (e) { JOS.toast('The lyrics were not saved', 'Try the file again.'); }
      }
      const drop = async t => { await M.remove(t); JOS.toast('Removed from this browser', t.title); };
      let meant = null; files.addEventListener('change', () => { const l = [...files.files], x = meant; meant = null; files.value = ''; x && l.length === 1 ? given(l[0], x) : bring(l); }); files.addEventListener('cancel', () => { meant = null; }); lrc.addEventListener('change', () => { lrc.files[0] && wanted && words(lrc.files[0], wanted); lrc.value = ''; });
      ['dragover', 'dragleave', 'drop'].forEach(n => ag.addEventListener(n, e => { if (![...e.dataTransfer.types].includes('Files')) return; e.preventDefault(); if (n === 'dragleave' && ag.contains(e.relatedTarget)) return; ag.classList.toggle('over', n === 'dragover'); if (n === 'drop') bring(e.dataTransfer.files); }));
      const more = (e, t) => JOS.menu(e, [{ label: 'Play next', run: () => M.playNext(t), off: t === M.track }, { label: 'Add to queue', run: () => { M.add(t); JOS.toast('Added to the queue', t.title); } }, { label: M.liked(t) ? 'Remove from Favorites' : 'Add to Favorites', run: () => M.like(t) }, '-', { label: 'Go to artist', run: () => go('artist:' + t.artist) }, ...(t.album ? [{ label: 'Go to album', run: () => go('album:' + t.album) }] : []),
        ...(t.licence ? ['-', { label: `Licence: ${t.licence.name}`, run: () => window.open(t.licence.url, '_blank', 'noopener') }, { label: 'Where it comes from', run: () => window.open(t.source.url, '_blank', 'noopener') }] : []), ...(!M.own(t) ? [] : ['-', { label: t.lines ? 'Replace lyrics (.lrc)' : 'Add lyrics (.lrc)', run: () => { wanted = t; lrc.click(); } }, { label: 'Remove from this browser', run: () => drop(t) }])]);

      // ---------- compact and standard: the same window, two sizes ----------
      function size(kind) {
        if (phone()) return; const mini = w.classList.contains('mini'); if (kind === 'compact' === mini) return;
        if (w.classList.contains('max')) wm.maximize(w); if (w._snap) wm.snap(w, null);
        const L = $('#windows'), W = L.clientWidth, H = L.clientHeight, g = w._g, k = (v, a, z) => Math.min(Math.max(v, a), Math.max(a, z)), r = w.getBoundingClientRect(); let n;
        if (!mini) { w._big = { w: g.w, h: g.h }; n = { ...COMPACT }; } else n = { w: Math.min(W - 24, (w._big || {}).w || 1080), h: Math.min(H - 16, (w._big || {}).h || 690) };
        n.x = k(g.x + g.w - n.w, 0, W - n.w); n.y = k(g.y + g.h - n.h, 0, H - n.h); Object.assign(g, n); for (const [p, v] of [['left', n.x], ['top', n.y], ['width', n.w], ['height', n.h]]) w.style[p] = v + 'px'; small();
        const q = w.getBoundingClientRect(); if (!JOS.calm()) w.animate(JOS.gentle() ? [{ opacity: 0 }, { opacity: 1 }] : [{ transformOrigin: '0 0', transform: `translate(${r.left - q.left}px,${r.top - q.top}px) scale(${r.width / q.width},${r.height / q.height})`, opacity: .4 }, { transformOrigin: '0 0', transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.3,.8,.2,1)' });
      }
      function small() { const on = !phone() && w.offsetHeight > 0 && w.offsetHeight < 330, x = $('.agp [data-k=compact]', b); if (w.hidden) return; w.classList.toggle('mini', on); x.innerHTML = on ? G.big : G.mini; x.title = on ? 'Standard player' : 'Compact player'; x.setAttribute('aria-label', x.title); if (small.low !== low()) { small.low = low(); mark(); } }
      const ro = new ResizeObserver(small); ro.observe(w);

      // ---------- full screen, and Now Playing on a phone ----------
      function stage(on, opt = {}) {
        if (!on) { if (stg) stg.close(opt); return; } if (stg) { opt.tab && stg.tab(opt.tab); return; }
        const ph = phone(), from = document.activeElement, el = document.createElement('div'); el.className = 'agx stg' + (ph ? ' ph' : ''); el.tabIndex = -1; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Now playing');
        el.innerHTML = `<footer><div class="sd">${DECK}</div><div class="sx"><button data-k="words" aria-label="Lyrics" title="Lyrics">${G.lyrics}</button><button data-k="toqueue" aria-label="Queue" title="Queue">${G.queue}</button>${VOL}</div></footer>`;
        const S = stg = { root: opt.root, el }; let idle, fs = false, gone = false;
        const N = scene(el, { tab: opt.tab === undefined ? ph ? null : 'lyrics' : opt.tab, shut: 'shut', close: ph ? G.down : G.small, onlook: v => el.classList.toggle('pale', v) }); el.prepend(N.el); (ph ? w : JOS.scr).append(el); const c = deck(el);
        S.paint = () => {
          N.paint();
          $('[data-k=words]', el).setAttribute('aria-pressed', N.tab === 'lyrics'); $('[data-k=toqueue]', el).setAttribute('aria-pressed', N.tab === 'queue'); if (!M.playing) wake();
        };
        S.tab = k => { N.show(ph && k === N.tab ? null : k); S.paint(); mark(); };
        const wake = () => { el.classList.remove('idle'); clearTimeout(idle); if (!ph) idle = setTimeout(() => M.playing && N.tab === 'lyrics' && !el.querySelector('footer:hover,header:hover,.nwl:hover') && !$('.lwpan') && el.classList.add('idle'), 3200); };
        const over = () => !!$('.lwpan') || !$('#ctx').hidden; // a panel or menu lies on the player and has the keys
        const keys = e => { // the player is in front of everything, so its keys are taken first
          if (over()) return; if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); return leave2(); } if (ph) return;
          if (e.key === 'Tab') { const f = $$('button,input,.nwlist', el).filter(x => x.tabIndex >= 0 && x.offsetWidth && !x.disabled), i = f.indexOf(document.activeElement); e.preventDefault(); e.stopImmediatePropagation(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); } else if (press(e)) e.stopImmediatePropagation(); wake();
        };
        const leave2 = () => ph ? wm.back() : S.close(), out = () => { if (fs && !document.fullscreenElement) { fs = false; S.close(); } }, away = () => S.close({ now: true });
        S.close = ({ now } = {}) => {
          if (gone) return; gone = true; stg = null; clearTimeout(idle); JOS.live && JOS.live.shut(); c.off(); removeEventListener('keydown', keys, true); removeEventListener('desk:left', away); document.removeEventListener('fullscreenchange', out); if (fs && document.fullscreenElement) document.exitFullscreen().catch(() => {});
          const y = S.y || 0, end = () => { N.off(); el.remove(); }; el.inert = true; from && from.isConnected && from.offsetWidth ? from.focus({ preventScroll: true }) : w.focus({ preventScroll: true });
          if (now || JOS.calm()) end(); else el.animate(ph && !JOS.gentle() ? [{ transform: `translateY(${y}px)` }, { transform: 'translateY(100%)' }] : [{ opacity: 1 }, { opacity: 0 }], { duration: ph ? 280 : 220, easing: 'cubic-bezier(.4,0,.6,1)' }).finished.then(end, end);
        };
        el.addEventListener('click', e => { const t = e.target.closest('button'), k = t && t.dataset.k; if (!t) return; if (k === 'shut') leave2(); else if (k === 'words') S.tab('lyrics'); else if (k === 'toqueue') S.tab('queue'); else if (t.dataset.tab2) S.tab(t.dataset.tab2); else if (FLIP[k]) FLIP[k](); else act(e); });
        ['pointermove', 'pointerdown', 'focusin'].forEach(n => el.addEventListener(n, wake));
        if (ph) swipe(el, S); else { document.addEventListener('fullscreenchange', out); const de = document.documentElement; if (!document.fullscreenElement && de.requestFullscreen && navigator.userActivation && navigator.userActivation.isActive) de.requestFullscreen().then(() => { fs = true; if (gone) document.exitFullscreen().catch(() => {}); }, () => {}); }
        addEventListener('keydown', keys, true); addEventListener('desk:left', away); S.paint(); wake(); el.focus({ preventScroll: true });
        if (!JOS.calm()) el.animate(ph && !JOS.gentle() ? [{ transform: 'translateY(100%)' }, { transform: 'none' }] : [{ opacity: 0 }, { opacity: 1 }], { duration: ph ? 360 : 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
      }
      // Pull the player down with a finger: it follows, and lets go to the mini player.
      function swipe(el, S) {
        let y0 = null, x0, d = 0, t0;
        el.addEventListener('touchstart', e => { const s = e.target.closest('.nwpane'); y0 = e.touches.length > 1 || e.target.closest('input') || s && [...$$('*', s), s].some(x => x.scrollTop > 0) ? null : e.touches[0].clientY; x0 = e.touches[0].clientX; d = 0; t0 = e.timeStamp; }, { passive: true });
        el.addEventListener('touchmove', e => { if (y0 == null) return; const y = e.touches[0].clientY - y0; if (!d && (y < 8 || Math.abs(e.touches[0].clientX - x0) > y)) { if (y < -8 || Math.abs(e.touches[0].clientX - x0) > 12) y0 = null; return; } e.cancelable && e.preventDefault(); d = Math.max(1, y); el.style.transform = `translateY(${d}px)`; }, { passive: false });
        const up = e => { if (y0 == null || !d) return; const go = e.type === 'touchend' && (d > 120 || d > 40 && d / (e.timeStamp - t0) > .6); y0 = null; if (go) { S.y = d; if (S.root) w._drag = `translateY(${d}px)`; wm.back(); setTimeout(() => { if (stg === S && !w.hidden) el.style.transform = ''; }, 500); } else { el.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' }); el.style.transform = ''; } d = 0; };
        el.addEventListener('touchend', up); el.addEventListener('touchcancel', up);
      }
      const openStage = opt => { if (phone() && !stg) wm.step(); stage(true, opt); };

      // ---------- presses and keys ----------
      const tab = k => loc.v === 'now' && loc.id === k && !stg ? goBack() || go('home', 'tab') : go('now:' + k);
      const DO = {
        ...FLIP, back: () => leave() || loc.v === 'now' && go('home', 'tab'), open: () => phone() ? openStage() : tab('lyrics'), full: () => openStage(), lyrics: () => tab('lyrics'), queue: () => tab('queue'), desk: () => JOS.need('live').then(() => JOS.live.toggle(), () => JOS.toast('Live Lyrics did not load', 'Check the connection and try again.')), compact: () => size(w.classList.contains('mini') ? 'standard' : 'compact'),
        add: () => files.click(), clear: () => M.clear(), forget: () => M.forget()
      };
      const playList = l => plays(l) ? M.toggle() : M.playList(l);
      b.addEventListener('click', e => act(e));
      function act(e) {
        const t = e.target.closest('button'); if (!t) return; const d = t.dataset, pick = s => { const [n, i] = s.split(':'), l = pools[n] || lists[n]; return [l, l[i]]; }; if (stg && (d.go || d.k === 'add')) stage(false);
        if (d.go) { if (nav.contains(t) && low()) go(d.go, 'tab'); else go(d.go); } else if (d.t) { const [l, x] = pick(d.t); x === M.track && M.on ? M.toggle() : M.start(x, (loc.v === 'queue' || d.t.startsWith('queue:')) && AG.player.queue.length ? undefined : l); }
        else if (d.sing) { const x = M.byId(d.sing); if (x !== M.track || !M.playing) M.start(x); go('lyrics'); } else if (d.own) { meant = JOS.discover.found(d.own); files.click(); }
        else if (d.play) { const x = M.byId(d.play); x === M.track && M.on ? M.toggle() : M.start(x); } else if ('now' in d) M.on ? go('now') : M.play(); else if (d.all) playList(coll(d.all)); else if (d.like) M.like(M.byId(d.like)); else if (d.more) more(e, M.byId(d.more));
        else if (d.rm) M.removeAt(+d.rm); else if (d.lrc) { wanted = M.byId(d.lrc); lrc.click(); } else if (d.tab2) go('now:' + d.tab2); else if (d.k && DO[d.k]) DO[d.k](e);
      }
      view.addEventListener('contextmenu', e => { const li = e.target.closest('[data-id]'); if (li && !phone()) more(e, M.byId(li.dataset.id)); });
      // the order of the queue: drag the handle, or use the arrow keys on it
      const grips = e => {
        const g = e.target.closest('[data-grip]'); if (!g || e.button) return; e.preventDefault(); g.focus({ preventScroll: true }); const li = g.closest('li'), all = [...li.parentNode.children], i = +g.dataset.grip, h = li.offsetHeight + 2, y = e.clientY; let to = i; li.classList.add('lift'); g.setPointerCapture(e.pointerId);
        const mv = v => { const d = v.clientY - y; to = Math.min(Math.max(i + Math.round(d / h), 0), all.length - 1); li.style.transform = `translateY(${d}px)`; all.forEach((x, n) => { if (x !== li) x.style.transform = n > i && n <= to ? `translateY(${-h}px)` : n < i && n >= to ? `translateY(${h}px)` : ''; }); };
        const up = v => { g.removeEventListener('pointermove', mv); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up); li.classList.remove('lift'); all.forEach(x => { x.style.transform = ''; }); if (v.type === 'pointerup' && to !== i) shift(i, to); };
        g.addEventListener('pointermove', mv); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
      }; view.addEventListener('pointerdown', e => !sc && grips(e));
      const shift = (i, to) => { M.move(i, to); const g = $(`[data-grip="${to}"]`, stg ? stg.el : view); g && g.focus({ preventScroll: true }); };
      const loud = v => { M.volume = Math.round((M.volume + v) * 100) / 100; };
      function press(e) { // one-letter keys, everywhere in the app except while typing
        if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return; const k = e.key.toLowerCase(), t = e.target, range = t.type === 'range';
        if (t.matches && t.matches('input:not([type=range]),select,textarea') || range && !t.closest('.seek') && /^arrow/.test(k) || t.closest && t.closest('.tb,.switch')) return;
        const f = { ' ': FLIP.toggle, k: FLIP.toggle, n: FLIP.next, p: FLIP.prev, m: FLIP.mute, s: FLIP.shuffle, r: FLIP.repeat, f: () => stg ? stg.close() : openStage(), l: () => stg ? stg.tab('lyrics') : DO.lyrics(), q: () => stg ? stg.tab('queue') : DO.queue(), arrowleft: () => M.seek(M.time - 5), arrowright: () => M.seek(M.time + 5), arrowup: () => loud(.05), arrowdown: () => loud(-.05) }[k];
        if (!f || k === ' ' && t.closest && t.closest('button,a')) return; e.preventDefault(); f(); return true;
      }
      w.addEventListener('keydown', e => {
        const g = e.target.closest && e.target.closest('[data-grip]'), d = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (g && d) { e.preventDefault(); const i = +g.dataset.grip, to = i + d; if (to >= 0 && to < M.queue.length) shift(i, to); return; }
        if (e.altKey && e.key === 'ArrowLeft') { e.preventDefault(); return goBack(); } press(e);
      });

      // Hidden windows draw nothing: lyrics and the video come back with the window.
      const wins = () => { if (w._gone || shown === !w.hidden) return; shown = !w.hidden; stg && stg.paint(); };
      const look = () => { sc && sc.paint(); stg && stg.paint(); mark(); }, EV = [['music', song], ['musiclist', listed], ['musicset', look], ['livelook', look], ['wins', wins]]; EV.forEach(([k, f]) => JOS.on(k, f));
      Object.assign(w, { _add: () => files.click(), _size: size, _stage: (on, o) => on ? openStage(o) : stage(false), _at: at, _go: (to, how) => { stage(false, { now: true }); go(to, how); }, _back: () => { if (stg && !stg.root) { stg.close(); return true; } if (stg) return false; return goBack(); } });
      w._show = o => {
        const v = o.view, S = stg, [v1, v2] = String(v || '').split(':'), inner = v1 === 'now' ? v2 : v1 === 'lyrics' || v1 === 'queue' && phone() && M.on ? v1 : null; if (phone() && (v1 === 'now' || inner)) { if (stg) return inner && stg.tab(inner); return stage(true, { root: true, tab: inner || null }); }
        if (S && S.root) S.close({ now: true }); if (v && (v !== at() || o.q) && VIEW[v.split(':')[0]]) go(v === 'search' && o.q ? 'search:' + o.q : v, asked ? undefined : 'start'); if (o.mode === 'full') openStage({ tab: 'lyrics' }); else if (o.mode) size(o.mode);
        asked = 1;
      };
      // Closing the window while music plays keeps it going.
      w._close = () => { stage(false, { now: true }); if (!M.playing) M.stop(); ro.disconnect(); ctl.off(); sc && sc.off(); offLyr && offLyr(); JOS.discover && JOS.discover.stop(); EV.forEach(([k, f]) => JOS.off(k, f)); };
      drawNav(); draw(); small(); M.openMusic().catch(() => {}); JOS.need('discover', false).then(() => JOS.discover.ready()).catch(() => {});
    },
    // o: { view: 'home' | 'search' | 'lyrics' | 'queue' | 'now' | 'playlist:<id>' …, q, mode: 'compact' | 'standard' | 'full', lyrics, track }
    show(w, o) { if (o.track != null && !M.on) { const t = M.byId(o.track) || M.tracks[o.track]; if (t && t !== M.track) M.pick(M.tracks.indexOf(t), false); } w._show(o); }
  };
})();
