// Joelito OS shell: preferences, wallpaper, widgets, desktop icons, menus, search, lock screen and the desk contract.
(() => {
  const { $, $$, esc, root, scr, desk, pref, calm, gentle, isPhone, I, apps, wm } = JOS, D = window.PORTFOLIO, P = D.projects, ME = D.person;
  const dockApps = ['projects', 'portfolio', 'about', 'cinema', 'afterglow', 'terminal', 'mail', 'notes', 'github', 'settings'].filter(id => I.app[id] && (id === 'github' || apps[id])), PHONE_DOCK = ['projects', 'about', 'cinema', 'mail'];
  const bus = {}; JOS.on = (k, f) => (bus[k] ||= new Set()).add(f); JOS.off = (k, f) => bus[k] && bus[k].delete(f); JOS.emit = k => (bus[k] || []).forEach(f => f());
  const full = () => document.body.classList.contains('full');

  // ---------- preferences ----------
  const nightMQ = matchMedia('(prefers-color-scheme: dark)');
  JOS.setTheme = (d, save) => {
    if (d === root.classList.contains('dark') && !save) return;
    const go = () => { root.classList.toggle('dark', d); wm.wins.portfolio && wm.wins.portfolio._theme(d); themeIcon(); JOS.emit('look'); };
    if (save) pref.set('theme', d ? 'dark' : 'light');
    if (document.startViewTransition && full() && !calm() && !document.hidden) document.startViewTransition(go).finished.catch(() => { }); else go();
  };
  JOS.autoTheme = () => { pref.set('theme', null); JOS.setTheme(nightMQ.matches, false); JOS.emit('look'); };
  nightMQ.addEventListener('change', e => { if (!pref.get('theme')) JOS.setTheme(e.matches, false); });
  addEventListener('storage', e => { if (e.key === 'theme') JOS.setTheme(e.newValue ? e.newValue === 'dark' : nightMQ.matches, false); });
  const themeIcon = () => { $('#mbTheme').innerHTML = root.classList.contains('dark') ? I.ui.moon : I.ui.sun; };
  JOS.setMotion = v => { pref.set('osMotion', v); root.classList.toggle('calm', v === 'reduce'); };
  JOS.setIntensity = v => { pref.set('osIntensity', v); root.classList.toggle('gentle', v === 'gentle'); };
  root.classList.toggle('calm', pref.get('osMotion', 'auto') === 'reduce'); root.classList.toggle('gentle', pref.get('osIntensity', 'full') === 'gentle');
  JOS.setAccent(pref.get('osAccent', 'crimson'));
  const DOCK = { small: 44, medium: 52, large: 60 };
  JOS.setDock = v => { v = DOCK[v] ? v : 'medium'; pref.set('osDock', v === 'medium' ? null : v); scr.style.setProperty('--dock-size', DOCK[v] + 'px'); dispatchEvent(new Event('resize')); };
  JOS.dockSize = () => DOCK[pref.get('osDock', '')] ? pref.get('osDock') : 'medium';
  scr.style.setProperty('--dock-size', DOCK[JOS.dockSize()] + 'px');
  JOS.setWidgets = on => { pref.set('osWidgets', on ? null : 'off'); scr.classList.toggle('no-widgets', !on); placeIcons(); };
  scr.classList.toggle('no-widgets', pref.get('osWidgets') === 'off');
  let ac;
  JOS.sound = k => { // two soft clicks, only when the visitor turned sounds on
    if (pref.get('osSound', 'off') !== 'on') return;
    try { ac ||= new AudioContext(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = 'sine'; o.frequency.setValueAtTime(k === 'open' ? 520 : 380, t); o.frequency.exponentialRampToValueAtTime(k === 'open' ? 700 : 280, t + .07); g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.0001, t + .12); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .13); } catch (e) { }
  };

  // ---------- wallpaper ----------
  JOS.walls = window.WALLS && window.WALLS.length ? window.WALLS : [{ id: 'moon', name: 'Blood Moon', src: 'assets/wall/moon.webp', small: 'assets/wall/moon.webp', focus: '50% 35%', dark: true }];
  // ids saved by the previous version of the desktop
  const OLD = { w1: 'silk', w2: 'paper', w3: 'silk', w4: 'silk', w5: 'paper', w6: 'osmena', w7: 'moon', w8: 'itachi', w9: 'keyblade' }, wallEl = $('#wall');
  JOS.setWall = (id, save = true) => {
    const x = JOS.walls.find(w => w.id === (OLD[id] || id)) || JOS.walls[0]; if (save) pref.set('osWall', x.id); if (x === JOS.wall) return; JOS.wall = x;
    const im = new Image(), first = !wallEl.firstChild; im.alt = ''; im.draggable = false; im.style.objectPosition = x.focus || '50% 50%';
    const show = () => {
      if (JOS.wall !== x) return;
      wallEl.appendChild(im); scr.classList.toggle('on-dark', !!x.dark); scr.classList.toggle('smoke', !!x.deep);
      const old = [...wallEl.children].slice(0, -1), end = () => old.forEach(o => o.remove());
      if (first || calm()) end(); else im.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: 'ease-in-out' }).finished.then(end, end);
    };
    im.onload = show; im.src = x.src; JOS.emit('look');
  };
  JOS.setWall(pref.get('osWall', ''), false);
  JOS.reset = () => {
    ['theme', 'osWall', 'osAccent', 'osMotion', 'osIntensity', 'osSound', 'osQuality', 'osView', 'osVolume', 'osDock', 'osDockOrder', 'osWidgets', 'osIcons', 'osSession', 'osInfo', 'osShuffle', 'osRepeat', 'osNudge'].forEach(k => pref.set(k, null));
    root.classList.remove('calm', 'gentle'); JOS.setAccent('crimson'); pref.set('osAccent', null); JOS.setWall('', false); JOS.setDock('medium'); JOS.setWidgets(true); window.__desk && __desk.setLamp && __desk.setLamp(true); cells = {}; placeIcons(true);
    JOS.music.volume = .7; JOS.music.shuffle = false; JOS.music.repeat = 'all'; ['osVolume', 'osRepeat'].forEach(k => pref.set(k, null)); JOS.music.resetSettings();
    JOS.setTheme(nightMQ.matches, false); if (window.__desk && window.__desk.setQuality) { window.__desk.setQuality('auto'); pref.set('osQuality', null); } JOS.emit('look');
  };

  // ---------- desktop: folders, dock, phone home screen ----------
  const FOLDERS = [['work', 'Selected Work', 'folder:work'], ...(apps.cinema ? [['films', 'Film Library', 'films:all']] : []), ['about', 'About Joelito', 'open:about'], ['lab', 'Creative Experiments', 'folder:creative']];
  const icon = (id, art, name, attrs) => id === 'github' ? `<a href="${esc(ME.github)}" target="_blank" rel="noopener" draggable="false" ${attrs}>${art}${name}</a>` : `<button ${attrs}>${art}${name}</button>`;
  const nameOf = id => id === 'github' ? 'GitHub' : id === 'about' ? 'About' : apps[id].name;
  $('#folders').innerHTML = FOLDERS.map(([k, n, a]) => `<button class="fo f-${k}" data-act="${a}" data-icon="${k}">${I.folder[k]}<span>${n}</span></button>`).join('') +
    dockApps.filter(id => !PHONE_DOCK.includes(id)).map(id => icon(id, I.app[id], `<span>${nameOf(id)}</span>`, `class="fo ph" data-app="${id}"`)).join('');
  let sorted = []; try { sorted = JSON.parse(pref.get('osDockOrder', '[]')); } catch (e) { }
  if (Array.isArray(sorted) && sorted.length) dockApps.sort((a, b) => (sorted.indexOf(a) + 1 || 99) - (sorted.indexOf(b) + 1 || 99));
  const dock = $('#dock');
  dock.innerHTML = '<i class="dbg"></i>' + dockApps.map(id => icon(id, `<span class="ic"><span class="hop">${I.app[id]}</span></span>`, `<span class="tip">${nameOf(id)}</span>`, `class="dk${PHONE_DOCK.includes(id) ? '' : ' wide'}" data-app="${id}" aria-label="${nameOf(id)}${id === 'github' ? ', opens in a new tab' : ''}"`)).join('');
  JOS.dock(dock);
  dock.addEventListener('contextmenu', e => {
    const d = e.target.closest('.dk'); if (!d || isPhone()) return; e.preventDefault(); e.stopPropagation(); const id = d.dataset.app, w = wm.wins[id];
    JOS.menu(e, [{ label: w ? w.hidden ? 'Restore' : 'Bring to front' : 'Open', run: () => id === 'github' ? d.click() : act('open:' + id) }, ...(id === 'afterglow' && JOS.dockMusic ? JOS.dockMusic() : []), ...(w && !w.hidden ? [{ label: 'Minimize', run: () => wm.minimize(w) }] : []), ...(w ? [{ label: 'Close', run: () => wm.close(w) }] : []), '-', { label: 'Move left', run: () => JOS.dock.move(d, -1) }, { label: 'Move right', run: () => JOS.dock.move(d, 1) }, { label: 'Dock settings', act: 'set:desktop' }]);
  });
  dock.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key], v = $$('.dk', dock).filter(x => x.offsetWidth); if (d) { e.preventDefault(); if (e.altKey) { const t = e.target.closest('.dk'); JOS.dock.move(t, d); return t.focus(); } v[(v.indexOf(e.target) + d + v.length) % v.length].focus(); } });

  // Desktop icons sit on a grid that is counted from the top right corner, so they stay in reach at any size.
  const CW = 118, CH = 112, fos = $$('.fo:not(.ph)'), box = $('#folders');
  let cells = {}; try { cells = JSON.parse(pref.get('osIcons', '{}')) || {}; } catch (e) { }
  const gridSize = () => ({ cols: Math.max(1, Math.floor((desk.clientWidth - 24) / CW)), rows: Math.max(1, Math.floor((desk.clientHeight - 104) / CH)) });
  const spot2 = (c, r) => ({ x: desk.clientWidth - 14 - (c + 1) * CW, y: 14 + r * CH });
  function taken(c, r) { // under the widgets
    const w = $('#widgets'); if (!w.offsetWidth) return false; const p = spot2(c, r);
    return p.x < w.offsetLeft + w.offsetWidth && p.y < w.offsetTop + w.offsetHeight;
  }
  function nearest(c, r, used) {
    const { cols, rows } = gridSize(); let best = null, bd = 1e9; const free = pass => { for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const d = (i - c) ** 2 + (j - r) ** 2; if (d < bd && !used.has(i + ',' + j) && (pass || !taken(i, j))) { bd = d; best = [i, j]; } } };
    free(false); if (!best) free(true); return best || [0, 0];
  }
  function placeIcons(glide) {
    if (isPhone() || !desk.clientWidth) return; const used = new Set();
    // saved places first, so an icon that was never moved does not take one
    [...fos].sort((a, b) => !!cells[b.dataset.icon] - !!cells[a.dataset.icon]).forEach(f => {
      const i = fos.indexOf(f), want = cells[f.dataset.icon], ok = Array.isArray(want) && want.every(Number.isFinite), [c, r] = nearest(...(ok ? want : [0, i]), used), p = spot2(c, r); used.add(c + ',' + r); f._cell = [c, r];
      const from = [f.offsetLeft, f.offsetTop]; f.style.setProperty('--x', p.x + 'px'); f.style.setProperty('--y', p.y + 'px');
      if (glide && !calm()) f.animate([{ transform: `translate(${from[0] - p.x}px,${from[1] - p.y}px)` }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.3,.8,.2,1)' });
    });
  }
  function moveIcon(f, c, r) {
    const { cols, rows } = gridSize(), used = new Set(fos.filter(x => x !== f).map(x => x._cell + '')), to = nearest(Math.min(Math.max(c, 0), cols - 1), Math.min(Math.max(r, 0), rows - 1), used);
    fos.forEach(x => { cells[x.dataset.icon] = x._cell; }); cells[f.dataset.icon] = to; pref.set('osIcons', JSON.stringify(cells)); return to;
  }
  fos.forEach(f => {
    f.addEventListener('pointerdown', e => {
      if (e.button || isPhone()) return; const sx = e.clientX, sy = e.clientY; let dx = 0, dy = 0, on = false; f.setPointerCapture(e.pointerId);
      const mv = v => { dx = v.clientX - sx; dy = v.clientY - sy; if (!on) { if (Math.hypot(dx, dy) < 6) return; on = true; f.classList.add('held'); } f.style.transform = `translate(${dx}px,${dy}px)`; };
      const up = v => {
        ['pointermove', 'pointerup', 'pointercancel'].forEach((n, i) => f.removeEventListener(n, i ? up : mv)); if (!on) return;
        f.classList.remove('held'); f.style.transform = ''; f._held = true; setTimeout(() => { f._held = false; }, 50); if (v.type !== 'pointerup') return;
        const x = f.offsetLeft + dx, y = f.offsetTop + dy, p = moveIcon(f, Math.round((desk.clientWidth - 14 - x) / CW - 1), Math.round((y - 14) / CH)), q = spot2(...p); placeIcons();
        if (!calm()) f.animate([{ transform: `translate(${x - q.x}px,${y - q.y}px)` }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.3,.8,.2,1)' });
      };
      f.addEventListener('pointermove', mv); f.addEventListener('pointerup', up); f.addEventListener('pointercancel', up);
    });
    f.addEventListener('click', e => { if (f._held) { e.preventDefault(); e.stopPropagation(); } });
    f.addEventListener('keydown', e => { // arrows go from icon to icon, Shift and an arrow moves the icon
      const k = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!k || isPhone()) return; e.preventDefault();
      if (e.shiftKey) { moveIcon(f, f._cell[0] + k[0], f._cell[1] + k[1]); return placeIcons(true); }
      const o = fos.filter(x => x !== f).map(x => { const a = (x._cell[0] - f._cell[0]) * k[0] + (x._cell[1] - f._cell[1]) * k[1], b = Math.abs((x._cell[0] - f._cell[0]) * k[1]) + Math.abs((x._cell[1] - f._cell[1]) * k[0]); return [a > 0 ? a + b * 2 : 1e9, x]; }).sort((a, b) => a[0] - b[0])[0]; if (o && o[0] < 1e9) o[1].focus();
    });
  });
  let rt; addEventListener('resize', () => { cancelAnimationFrame(rt); rt = requestAnimationFrame(() => placeIcons()); });

  // ---------- widgets ----------
  const fmt = o => { const f = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', ...o }); return (d = new Date()) => f.format(d); };
  const hm = fmt({ hour: 'numeric', minute: '2-digit' }), long = fmt({ weekday: 'long', month: 'long', day: 'numeric' }), short = fmt({ weekday: 'short', month: 'short', day: 'numeric' }), md = fmt({ month: 'short', day: 'numeric' });
  const CITY = String(ME.location).split(',')[0];
  // sunrise and sunset in Cebu City (10.32 N, 123.89 E) for the day in Manila, worked out here, no service asked
  function sunTimes(now = Date.now()) {
    const DAY = 864e5, rad = Math.PI / 180, lat = 10.3157, lon = 123.8854, n = Math.floor((now + 8 * 36e5) / DAY) - 10957; // whole days since 1 Jan 2000
    const J = n - lon / 360 + .0008, m = (357.5291 + .98560028 * J) % 360, c = 1.9148 * Math.sin(m * rad) + .02 * Math.sin(2 * m * rad), l = (m + c + 282.9372) % 360, noon = J + .0053 * Math.sin(m * rad) - .0069 * Math.sin(2 * l * rad), d = Math.asin(Math.sin(l * rad) * Math.sin(23.4397 * rad)), h = Math.acos((Math.sin(-.833 * rad) - Math.sin(lat * rad) * Math.sin(d)) / (Math.cos(lat * rad) * Math.cos(d))) / rad / 360;
    const at = j => 946728000000 + j * DAY; return { rise: at(noon - h), set: at(noon + h) };
  }
  $('#widgets').innerHTML = `<div class="wt wclock"><div id="wTime"></div><p><span id="wDate"></span></p><div class="wsun"><svg viewBox="0 0 216 46" aria-hidden="true"><path class="arc" d="M10 38C50 -6 166 -6 206 38"/><path class="done" pathLength="100" d="M10 38C50 -6 166 -6 206 38"/><path class="hz" d="M0 38.500h216"/><circle r="5"/></svg><p><span>${esc(CITY)}</span><span id="wSun"></span></p></div></div>
    <section class="wt wmus" id="wMus" aria-label="Music" hidden></section><div class="wt wnow" id="wNow"></div>${ME.availability ? `<button class="wt wav" data-act="open:mail"><i></i><span>${esc(ME.availability)}</span>${I.ui.next}</button>` : ''}`;
  const put = (s, v) => { const el = $(s); if (el.textContent !== v) el.textContent = v; };
  let lastMin;
  const tick = () => {
    const now = Date.now(), min = Math.floor(now / 6e4); if (min === lastMin) return; lastMin = min;
    const [t, ap] = hm().split(/\s/); $('#wTime').innerHTML = `${t}<small>${ap}</small>`;
    put('#wDate', long()); put('#lTime', t); put('#lDate', long()); put('#mbClock', `${short()}  ${hm()}`);
    const s = sunTimes(now), day = now > s.rise && now < s.set, k = day ? (now - s.rise) / (s.set - s.rise) : now < s.rise ? 0 : 1, el = $('.wsun');
    // the same curve as the path above, as a cubic Bezier
    const b = (a, c, d, e) => (1 - k) ** 3 * a + 3 * (1 - k) ** 2 * k * c + 3 * (1 - k) * k * k * d + k ** 3 * e, dot = $('circle', el);
    el.classList.toggle('night', !day); dot.setAttribute('cx', b(10, 50, 166, 206).toFixed(1)); dot.setAttribute('cy', b(38, -6, -6, 38).toFixed(1)); $('.done', el).style.strokeDasharray = `${k * 100} 100`;
    put('#wSun', day ? 'Sunset ' + hm(s.set) : 'Sunrise ' + hm(now < s.rise ? s.rise : sunTimes(now + 864e5).rise));
  };
  tick(); setInterval(tick, 2000);
  const cover = p => p.coverImage ? `<img src="${esc(p.coverImage.small || p.coverImage.src)}" alt="" loading="lazy" draggable="false">` : '<i></i>';
  window.ACTIVITY && window.ACTIVITY.watch(a => {
    $('#wNow').innerHTML = a.items.length ? `<h2>${esc(a.heading)}</h2>${a.items.slice(0, 3).map(x => `<button data-act="proj:${esc(x.project.slug)}">${cover(x.project)}<b>${esc(x.project.name)}</b><span>${esc(md(new Date(x.date)))}</span></button>`).join('')}` : '';
    placeIcons();
  });
  placeIcons();
  JOS.placeIcons = placeIcons;

  // ---------- toast ----------
  JOS.toast = (t, b = '') => { const el = $('#toast'); el.innerHTML = `<b>${esc(t)}</b>${b ? `<span>${esc(b)}</span>` : ''}`; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 4600); };
  JOS.hideToast = () => $('#toast').classList.remove('on');

  // ---------- actions ----------
  function act(a) {
    closeMenus(); const [k, v] = a.split(/:(.*)/s);
    switch (k) {
      case 'open': if (v === 'github') return window.open(ME.github, '_blank', 'noopener'); if (!apps[v]) return; if (v === 'portfolio' && isPhone()) return JOS.goSite(); return wm.open(v);
      case 'proj': return wm.open('projects', { project: v });
      case 'folder': return wm.open('projects', { set: v });
      case 'film': return wm.open('cinema', { film: v });
      case 'films': return wm.open('cinema', { view: v });
      case 'song': return wm.open('afterglow', { view: 'search', q: v });
      case 'about': return wm.open('about', { tab: v });
      case 'set': return wm.open('settings', { pane: v });
      case 'case': return isPhone() ? JOS.goSite('project=' + v) : wm.open('portfolio', { q: 'project=' + v });
      case 'page': return isPhone() ? JOS.goSite('', v) : wm.open('portfolio', { hash: v });
      case 'site': return JOS.goSite();
      case 'theme': return JOS.setTheme(!root.classList.contains('dark'), true);
      case 'wall': if (v) return JOS.setWall(v); { const l = JOS.walls; JOS.setWall(l[(l.indexOf(JOS.wall) + 1) % l.length].id); return JOS.toast(JOS.wall.name, JOS.wall.credit ? 'Photo: ' + JOS.wall.credit : ''); }
      case 'copy': return Promise.resolve(navigator.clipboard ? navigator.clipboard.writeText(ME.email) : Promise.reject()).then(() => JOS.toast('Address copied', ME.email), () => JOS.toast('Could not copy', 'My address is ' + ME.email));
      case 'github': return act('open:github');
      case 'lock': return lock();
      case 'desk': return window.__desk && window.__desk.leave();
      case 'spot': return openSpot();
      case 'arrange': cells = {}; pref.set('osIcons', null); return placeIcons(true);
      case 'cycle': return wm.switcher();
      case 'snap': return wm.snap(wm.top(), v);
      case 'split': return wm.split();
      case 'max': return wm.maximize(wm.top());
      case 'min': return wm.minimize(wm.top());
      case 'closeTop': return wm.close(wm.top());
      case 'closeAll': return wm.closeAll();
    }
  }
  JOS.act = act;
  scr.addEventListener('click', e => {
    if (!full()) return;
    const a = e.target.closest('[data-act]'); JOS.origin = e.target.closest('button,a'); if (a) return act(a.dataset.act);
    const d = e.target.closest('button[data-app]'); if (!d) return; const w = wm.wins[d.dataset.app];
    if (w && !w.hidden && w === wm.top() && d.closest('#dock')) wm.minimize(w); else act('open:' + d.dataset.app);
  });

  // ---------- menus ----------
  // Every menu is a list of items: { label, act | run(win), key?, note?, on? (a tick), off? (disabled), sub? } or '-' for a line.
  const FILMS = apps.cinema ? window.JoelitoFilms.published : [];
  const M = JOS.music, MUSIC = () => [{ label: 'Lyrics on the desktop', run: () => M.set(M.get('lyrics') && M.get('effects') ? { lyrics: false } : { lyrics: true, effects: true }), on: M.get('lyrics') && M.get('effects') }, { label: 'Living desktop', run: () => M.set(M.lively ? { living: false } : { living: true, effects: true, scene: M.get('scene') === 'original' ? null : M.get('scene') }), on: M.lively }];
  const MENUS = {
    os: () => [{ label: 'About Joelito', act: 'open:about' }, { label: 'Contact', sub: [{ label: 'New message', act: 'open:mail' }, { label: 'Copy email address', act: 'copy' }, { label: 'GitHub', act: 'github' }] }, { label: 'Help and shortcuts', act: 'open:help' }, '-', { label: 'Settings', act: 'open:settings' }, { label: 'Classic portfolio', act: 'site' }, '-', { label: 'Lock screen', act: 'lock' }, { label: 'Go back to the desk', act: 'desk' }],
    app: () => { const w = wm.top(); return w ? [{ label: `Close ${apps[w._id].name}`, act: 'closeTop', key: 'Esc' }, { label: 'Minimize', act: 'min' }, { label: 'Hide the other windows', run: () => wm.visible().slice(1).reverse().forEach(wm.minimize), off: wm.visible().length < 2 }] : [{ label: 'Settings', act: 'open:settings' }, { label: 'Help and shortcuts', act: 'open:help' }]; },
    file: () => {
      const w = wm.top(), m = w && apps[w._id].menu;
      return [...(m && m.length ? [...(typeof m === 'function' ? m(w) : m), '-'] : []),
        { label: 'Open project', sub: [...P.map(p => ({ label: p.name, note: p.category, act: 'proj:' + p.slug })), '-', { label: 'All projects', act: 'open:projects' }] },
        ...(FILMS.length ? [{ label: 'Open film', sub: [...FILMS.map(f => ({ label: f.title, note: f.genre, act: 'film:' + f.id })), '-', { label: 'Continue watching', act: 'films:watching' }, { label: 'Favorites', act: 'films:favs' }] }] : []),
        { label: 'New message', act: 'open:mail' }, '-', { label: 'Close window', act: 'closeTop', key: 'Esc', off: !w }];
    },
    view: () => [{ label: 'Light', run: () => JOS.setTheme(false, true), on: pref.get('theme') === 'light' }, { label: 'Dark', run: () => JOS.setTheme(true, true), on: pref.get('theme') === 'dark' }, { label: 'Automatic', run: JOS.autoTheme, on: !pref.get('theme') }, '-',
      { label: 'Next wallpaper', act: 'wall' }, { label: 'Choose a wallpaper', act: 'set:wallpaper' }, '-', { label: 'Show widgets', run: () => JOS.setWidgets(pref.get('osWidgets') === 'off'), on: pref.get('osWidgets') !== 'off' }, { label: 'Arrange icons', act: 'arrange' }, '-', ...MUSIC()],
    window: () => {
      const w = wm.top(), l = wm.all(), off = !w;
      return [{ label: 'Minimize', act: 'min', off }, { label: w && w.classList.contains('max') ? 'Restore size' : 'Maximize', act: 'max', key: 'Ctrl Shift ↑', off }, { label: 'Left half', act: 'snap:left', key: 'Ctrl Shift ←', off }, { label: 'Right half', act: 'snap:right', key: 'Ctrl Shift →', off }, { label: 'Two side by side', act: 'split', off: wm.visible().length < 2 }, '-',
        { label: 'Switch windows', act: 'cycle', key: 'Ctrl `', off: !l.length }, { label: 'Close all', act: 'closeAll', off: !l.length }, ...(l.length ? ['-', ...[...l].sort((a, b) => a._id < b._id ? -1 : 1).map(x => ({ label: $('.ttl', x).textContent || apps[x._id].name, note: x.hidden ? 'minimized' : '', on: x === w, run: () => x.hidden ? wm.restore(x) : wm.focus(x) }))] : [])];
    },
    desktop: () => [{ label: 'Change wallpaper', act: 'set:wallpaper' }, { label: 'Change appearance', act: 'set:appearance' }, { label: 'Arrange icons', act: 'arrange' }, '-', ...MUSIC(), '-', { label: 'Open Projects', act: 'open:projects' }, { label: 'Open Terminal', act: 'open:terminal' }, '-', { label: 'Display settings', act: 'set:display' }, { label: 'Return to desk', act: 'desk' }]
  };
  const menuHTML = l => l.map((x, i) => x === '-' ? '<hr>' : `<div class="mi${x.sub ? ' hs' : ''}"><button role="menuitem${x.on != null ? 'checkbox' : ''}" ${x.on != null ? `aria-checked="${!!x.on}"` : ''} ${x.off ? 'disabled' : ''} ${x.sub ? 'aria-haspopup="menu" aria-expanded="false"' : ''} data-i="${i}"><span>${x.on ? I.ui.check : ''}</span>${esc(x.label)}${x.key ? `<kbd>${esc(x.key)}</kbd>` : x.note ? `<small>${esc(x.note)}</small>` : x.sub ? I.ui.next : ''}</button>${x.sub ? `<div class="dd sub" role="menu" aria-label="${esc(x.label)}">${menuHTML(x.sub)}</div>` : ''}</div>`).join('');
  const fill = (el, l) => { el._l = l; el.classList.toggle('ticks', l.some(x => x.on != null)); el.innerHTML = menuHTML(l); $$('.sub', el).forEach(s => { s._l = l[s.previousElementSibling.dataset.i].sub; }); };
  const openSub = (h, foc) => { closeSub(h.closest('.dd,.ctx')); h.parentNode.classList.add('open'); h.setAttribute('aria-expanded', 'true'); if (foc) $('.sub button', h.parentNode).focus(); };
  const closeSub = el => $$('.hs.open', el).forEach(h => { h.classList.remove('open'); h.firstElementChild.setAttribute('aria-expanded', 'false'); });
  function wireMenu(el) {
    el.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b) return; e.stopPropagation(); const x = b.closest('.dd,.ctx')._l[b.dataset.i]; if (x.sub) return openSub(b, e.detail === 0); const w = wm.top(); closeMenus(); JOS.origin = null; x.act ? act(x.act) : x.run(w); });
    el.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const b = e.target.closest('[data-i]'); if (!b) return; const s = b.closest('.sub'); if (b.hasAttribute('aria-haspopup')) { if (!b.parentNode.classList.contains('open')) openSub(b); } else if (!s) closeSub(el); });
  }
  const mms = $$('.mm').filter(m => $('.dd', m)), ctx = $('#ctx'), snd = $('#mbSound').closest('.mm'); let ctxFrom;
  mms.forEach(m => m !== snd && wireMenu($('.dd', m))); wireMenu(ctx);
  const openM = () => mms.find(m => m.classList.contains('open'));
  function closeMenus() { mms.forEach(m => { m.classList.remove('open'); m.firstElementChild.setAttribute('aria-expanded', 'false'); }); ctx.hidden = true; }
  const openMenu = (m, foc) => { closeMenus(); m === snd ? paintSound() : fill($('.dd', m), MENUS[m.dataset.menu]()); m.classList.add('open'); m.firstElementChild.setAttribute('aria-expanded', 'true'); if (foc) { const f = $('.dd button:not(:disabled)', m); f && f.focus(); } };
  mms.forEach(m => {
    const b = m.firstElementChild;
    b.addEventListener('click', e => { m.classList.contains('open') ? closeMenus() : openMenu(m, e.detail === 0); });
    b.addEventListener('pointerenter', () => { const o = openM(); if (o && o !== m) openMenu(m); });
  });
  function menuKeys(e, root, m) {
    const cur = document.activeElement, inBox = cur.closest && root.contains(cur) ? cur.closest('.dd,.ctx') : root, it = [...inBox.children].map(x => x.firstElementChild).filter(x => x && !x.disabled), i = it.indexOf(cur);
    const n = { ArrowDown: i + 1, ArrowUp: i < 0 ? it.length - 1 : i - 1, Home: 0, End: it.length - 1 }[e.key];
    if (n != null) { e.preventDefault(); it[(n + it.length) % it.length].focus(); }
    else if (e.key === 'ArrowRight' && cur.hasAttribute('aria-haspopup') && root.contains(cur)) { e.preventDefault(); openSub(cur, true); }
    else if (e.key === 'ArrowLeft' && inBox.classList.contains('sub')) { e.preventDefault(); inBox.previousElementSibling.focus(); closeSub(root); }
    else if (m && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); const l = mms.filter(x => x !== snd && x.offsetWidth); openMenu(l[(l.indexOf(m) + (e.key === 'ArrowRight' ? 1 : -1) + l.length) % l.length], true); }
    else if (e.key === 'Tab') closeMenus();
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && e.key !== ' ') { const f = [...it.slice(i + 1), ...it].find(x => x.textContent.trim().toLowerCase().startsWith(e.key.toLowerCase())); if (f) { e.preventDefault(); f.focus(); } }
  }
  $('#mb').addEventListener('keydown', e => { const m = openM(); if (m === snd) return; if (m) menuKeys(e, $('.dd', m), m); else if (e.key === 'ArrowDown') { const x = e.target.closest('.mm'); if (x && mms.includes(x)) { e.preventDefault(); openMenu(x, true); } } });
  ctx.addEventListener('keydown', e => menuKeys(e, ctx));
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.mm,.ctx')) closeMenus(); });
  addEventListener('blur', closeMenus);
  // a right click menu anywhere: JOS.menu(event, items)
  JOS.menu = (e, items) => {
    e.preventDefault(); closeMenus(); ctxFrom = document.activeElement; fill(ctx, items); ctx.hidden = false; const r = scr.getBoundingClientRect(), key = !e.clientX && !e.clientY, t = key && e.target.getBoundingClientRect();
    const x = key ? t.left + 20 : e.clientX - r.left, y = key ? t.top + 20 : e.clientY - r.top;
    ctx.style.left = Math.max(8, Math.min(x, r.width - ctx.offsetWidth - 8)) + 'px'; ctx.style.top = Math.max(8, Math.min(y, r.height - ctx.offsetHeight - 8)) + 'px'; $('button', ctx).focus({ preventScroll: true });
  };
  desk.addEventListener('contextmenu', e => { if (!e.target.closest('.win') && !isPhone()) JOS.menu(e, MENUS.desktop()); });

  // ---------- sound popover ----------
  function paintSound() {
    const el = $('.dd', snd), m = JOS.music, t = m && m.track, f = el.contains(document.activeElement) && document.activeElement.dataset.k;
    el.innerHTML = `<div class="row"><span>Interface sounds</span><button class="switch" role="switch" aria-label="Interface sounds" aria-checked="${pref.get('osSound', 'off') === 'on'}" data-k="ui"></button></div>${m ? `<div class="pnow">${t && t.cover ? `<img src="${esc(t.cover)}" alt="">` : ''}<span><b>${esc(t.title)}</b>${esc(t.artist)}</span><button class="tbb" data-k="toggle" aria-label="${m.playing ? 'Pause' : 'Play'} music">${m.playing ? I.ui.pause : I.ui.play}</button></div>${'volume' in m ? `<label class="pvol">${I.ui.vol}<input type="range" min="0" max="100" value="${Math.round(m.volume * 100)}" style="--v:${Math.round(m.volume * 100)}%" aria-label="Music volume" data-k="vol"></label>` : ''}<button class="lnk" data-k="open">Open Afterglow</button>` : ''}`;
    if (f) { const x = $(`[data-k=${f}]`, el); x && x.focus(); }
  }
  $('.dd', snd).addEventListener('click', e => {
    const k = (e.target.closest('button[data-k]') || { dataset: {} }).dataset.k; e.stopPropagation(); if (!k) return;
    if (k === 'ui') { pref.set('osSound', pref.get('osSound', 'off') === 'on' ? 'off' : 'on'); JOS.sound('open'); paintSound(); JOS.emit('look'); }
    if (k === 'toggle') { JOS.music.toggle(); paintSound(); } if (k === 'open') act('open:afterglow');
  });
  $('.dd', snd).addEventListener('input', e => { if (e.target.dataset.k === 'vol') { JOS.music.volume = e.target.value / 100; e.target.style.setProperty('--v', e.target.value + '%'); } });
  JOS.on('music', () => snd.classList.contains('open') && paintSound());

  // ---------- search ----------
  $('#mbSearch').innerHTML = I.ui.search; $('#mbSound').innerHTML = I.ui.vol; $('#mbApps').innerHTML = I.ui.stack; themeIcon(); $('#spotX').innerHTML = I.ui.close; $('.sin').insertAdjacentHTML('afterbegin', I.ui.search);
  JOS.on('wins', () => { $('#mbApps').hidden = !wm.all().length; });
  const spot = $('#spot'), sq = $('#sq'), sres = $('#sres'); let sel = 0, hits = [], sFrom;
  const setting = (n, pane, x = '') => ({ g: 'Settings', n, k: 'Settings', x: x + ' settings preferences', art: I.app.settings, a: 'set:' + pane }), cmd = (n, a, x = '', key = '') => ({ g: 'Commands', n, k: key, x: 'command ' + x, art: '', a });
  const ITEMS = [
    ...dockApps.map(id => ({ g: 'Apps', n: nameOf(id), k: id === 'github' ? 'Opens in a new tab' : 'App', art: I.app[id], a: 'open:' + id })), { g: 'Apps', n: 'Help', k: 'App', x: 'keyboard shortcuts', art: I.app.help, a: 'open:help' },
    ...P.map(p => ({ g: 'Projects', n: p.name, k: p.category, x: [...(p.technologies || []), p.description].join(' '), d: p.description, art: JOS.thumb(p), a: 'proj:' + p.slug })),
    ...FILMS.map(f => ({ g: 'Films', n: f.title, k: f.genre, x: 'film video cinema ' + f.description, d: f.description, art: `<img src="${esc(f.thumb)}" alt="" loading="lazy">`, a: 'film:' + f.id })),
    ...[['Currently building', '#building'], ['Motion and film', '#films'], ['Experience', '#experience'], ['Tools I work with', '#skills'], ['Contact', '#contact']].map(([n, h]) => ({ g: 'Portfolio pages', n, k: 'Classic portfolio', art: I.app.portfolio, a: 'page:' + h })),
    setting('Appearance', 'appearance', 'light dark theme automatic accent colour color'), setting('Wallpaper', 'wallpaper', 'background photo cebu'), setting('Desktop and dock', 'desktop', 'dock size widgets icons'), setting('Music', 'music', 'lyrics living desktop video wallpaper effects afterglow'), setting('Motion and sound', 'motion', 'reduce motion animation intensity sounds volume'), setting('Display', 'display', '3d graphics quality desk'), setting('Reset preferences', 'reset', 'defaults'),
    cmd('Switch light and dark', 'theme', 'theme', 'Ctrl D'), cmd('Next wallpaper', 'wall', 'background'), cmd('Copy email address', 'copy', 'contact mail'), cmd('Arrange icons', 'arrange', 'desktop'), cmd('Two windows side by side', 'split', 'snap split screen'), cmd('Switch windows', 'cycle', 'apps', 'Ctrl `'), cmd('Close all windows', 'closeAll'), cmd('Classic portfolio', 'site', 'website full page'), cmd('Lock screen', 'lock'), cmd('Go back to the desk', 'desk', '3d room')
  ];
  function paintSpot() {
    const q = sq.value.trim().toLowerCase(), words = q.split(/\s+/), score = i => { const n = i.n.toLowerCase(), t = (n + ' ' + i.k + ' ' + (i.x || '')).toLowerCase(); return n.startsWith(q) ? 0 : n.split(/\s+/).some(w => w.startsWith(q)) ? 1 : n.includes(q) ? 2 : words.every(w => t.includes(w)) ? 3 : 9; };
    let r = q ? ITEMS.map(i => [score(i), i]).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0]).slice(0, 9).map(x => x[1]) : ITEMS.filter(i => ['open:projects', 'open:cinema', 'open:about', 'open:mail'].includes(i.a)).concat(P.filter(p => p.featured).slice(0, 3).map(p => ITEMS.find(i => i.a === 'proj:' + p.slug)));
    const groups = [...new Set(r.map(i => i.g))]; r = groups.flatMap(g => r.filter(i => i.g === g)); // the group of the best match comes first
    if (q.length > 1) r.push({ g: 'Music', n: `Find “${sq.value.trim()}” in Afterglow`, k: 'Songs, artists and albums', art: I.app.afterglow, a: 'song:' + sq.value.trim() });
    hits = r; sel = Math.min(sel, Math.max(0, hits.length - 1));
    sres.innerHTML = hits.map((i, n) => `${n && hits[n - 1].g === i.g ? '' : `<h3 role="presentation">${i.g}</h3>`}<div class="sr-i" role="option" id="sr${n}" data-n="${n}" aria-selected="${n === sel}">${i.art || '<i></i>'}<b>${esc(i.n)}</b><small>${esc(i.k)}</small></div>`).join('') || `<p>Nothing matches “${esc(sq.value.trim())}”. Try a project, a film or a tool such as React.</p>`;
    hits.length ? sq.setAttribute('aria-activedescendant', 'sr' + sel) : sq.removeAttribute('aria-activedescendant'); const s = $('[aria-selected=true]', sres); if (s) sel ? s.scrollIntoView({ block: 'nearest' }) : sres.scrollTop = 0;
  }
  function openSpot() { closeMenus(); sFrom = document.activeElement; spot.hidden = false; sq.value = ''; sel = 0; paintSpot(); sq.focus(); }
  const closeSpot = f => { spot.hidden = true; if (f !== false && sFrom && sFrom.isConnected) sFrom.focus({ preventScroll: true }); };
  const pick = n => { const h = hits[n]; if (h) { closeSpot(); JOS.origin = null; act(h.a); } };
  sq.addEventListener('input', () => { sel = 0; paintSpot(); });
  spot.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % (hits.length || 1); paintSpot(); }
    else if (e.key === 'Enter' && e.target === sq) { e.preventDefault(); pick(sel); }
    else if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === sq ? $('#spotX') : sq).focus(); }
  });
  sres.addEventListener('click', e => { const o = e.target.closest('[data-n]'); if (o) pick(+o.dataset.n); });
  spot.addEventListener('pointerdown', e => { if (e.target === spot) closeSpot(); }); $('#spotX').onclick = () => closeSpot();

  // ---------- keyboard ----------
  const typing = t => t.matches && t.matches('input:not([type=range]):not([type=checkbox]),textarea,select,[contenteditable]');
  addEventListener('keydown', e => {
    if (!full()) return;
    if (!lk.classList.contains('out')) { if (!e.ctrlKey && !e.metaKey && !e.altKey && !['Tab', 'Shift', 'Control', 'Alt', 'Meta'].includes(e.key) && !/^F\d/.test(e.key)) { e.preventDefault(); unlock(); } return; }
    const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (e.ctrlKey && e.code === 'Backquote') { e.preventDefault(); if (spot.hidden) wm.switcher(e.shiftKey ? -1 : 1); }
    else if (mod && k === 'k') { e.preventDefault(); spot.hidden ? openSpot() : closeSpot(); }
    else if (mod && k === 'd') { e.preventDefault(); act('theme'); }
    else if (mod && e.shiftKey && !typing(e.target) && /^arrow/.test(k)) {
      const w = wm.top(); if (!w || isPhone()) return; e.preventDefault(); const max = w.classList.contains('max');
      if (k === 'arrowup') max || wm.maximize(w); else if (k === 'arrowdown') max ? wm.maximize(w) : w._snap ? wm.snap(w, null) : wm.minimize(w); else wm.snap(w, w._snap === k.slice(5) && !max ? null : k.slice(5));
    }
    else if (k === 'f6') { e.preventDefault(); wm.cycle(); }
    else if (k === 'escape') {
      const m = openM();
      if (!spot.hidden) closeSpot(); else if (m) { closeMenus(); m.firstElementChild.focus(); } else if (!ctx.hidden) { closeMenus(); ctxFrom && ctxFrom.focus(); }
      else if (e.target.matches && e.target.matches('input[type=search]') && e.target.value) return; else if (wm.top()) isPhone() ? wm.back() : wm.close(wm.top());
    }
  });
  addEventListener('keyup', e => { if (e.key === 'Control' && wm.switching) wm.choose(); });

  // ---------- lock and boot ----------
  const lk = $('#lock'), boot = $('#boot'), parts = [$('#mb'), desk, dock], hintEl = $('#lHint'); let entered = 0, away;
  const touch = matchMedia('(hover: none)').matches;
  const setHint = () => { hintEl.textContent = full() ? touch ? 'Tap to open' : 'Click or press any key' : touch ? 'Tap to log in' : 'Click or press Enter'; };
  // Behind the lock, and while the visitor is still at the desk, nothing in here can be tabbed to.
  const guard = () => { const locked = !lk.classList.contains('out'); parts.forEach(p => { p.inert = locked || !full(); }); lk.inert = !locked || !full(); scr.classList.toggle('locked', locked); setHint(); };
  // the clock on the lock screen travels to its place on the desktop
  function flyClock() {
    const a = $('#lTime'), b = $('#wTime'); if (calm() || gentle() || !b.offsetWidth || wm.top()) return;
    const r = a.getBoundingClientRect(), fs = el => parseFloat(getComputedStyle(el).fontSize), f = document.createElement('span'), base = scr.getBoundingClientRect(); f.className = 'fly'; f.textContent = a.textContent; f.setAttribute('aria-hidden', 'true');
    f.style.cssText = `left:${r.left - base.left}px;top:${r.top - base.top}px;font-size:${fs(a)}px`; scr.appendChild(f); a.style.visibility = 'hidden'; b.style.opacity = 0;
    const t = b.getBoundingClientRect(), k = fs(b) / fs(a), end = () => { f.remove(); a.style.visibility = ''; };
    f.animate([{ transform: 'none', opacity: 1 }, { opacity: 1, offset: .8 }, { transform: `translate(${t.left - r.left}px,${t.top - r.top}px) scale(${k})`, opacity: 0 }], { duration: 720, easing: 'cubic-bezier(.6,0,.15,1)' }).finished.then(end, end);
    b.animate([{ opacity: 0 }, { opacity: 0, offset: .78 }, { opacity: 1 }], { duration: 720 }).finished.then(() => { b.style.opacity = ''; }, () => { b.style.opacity = ''; });
  }
  function unlock(quiet) {
    if (lk.classList.contains('out')) return; placeIcons(); if (!quiet) flyClock(); lk.classList.add('out'); guard(); (wm.top() || desk).focus({ preventScroll: true });
    if (!pref.get('osSeen')) { pref.set('osSeen', '1'); if (!isPhone()) setTimeout(() => wm.top() || JOS.toast('Welcome to my desktop', 'Start with Selected Work, or press Ctrl K to search.'), 1300); }
  }
  function lock() { wm.save(); wm.all().forEach(w => w._pause && w._pause()); closeMenus(); if (!spot.hidden) closeSpot(false); lk.classList.remove('out'); guard(); full() && lk.focus({ preventScroll: true }); }
  lk.addEventListener('click', () => full() && unlock());
  function startBoot() { boot.classList.remove('done', 'run', 'off'); void boot.offsetWidth; boot.classList.add('run'); clearTimeout(startBoot.t); startBoot.t = setTimeout(() => boot.classList.add('done'), calm() ? 300 : 1500); }
  function power(on) { if (on) return startBoot(); clearTimeout(startBoot.t); boot.classList.remove('done', 'run'); boot.classList.add('off'); }
  let direct = new URLSearchParams(location.search).get('open');
  addEventListener('desk:entered', e => {
    const want = e.detail && e.detail.open || (direct ? 'open:' + direct : ''), now = !!want || direct != null || calm(); direct = null;
    clearTimeout(away); scr.classList.remove('away'); clearTimeout(startBoot.t); boot.classList.remove('off'); boot.classList.add('done'); guard();
    // something was asked for: open that. Otherwise bring back what was open last time
    if (!entered++) want ? wm.begin() : wm.revive();
    setTimeout(() => { if (!full()) return; unlock(!!want); if (want) act(want); }, now ? 0 : 420);
  });
  addEventListener('desk:left', () => { JOS.hideToast(); if (wm.switching) wm.choose(-1); if (isPhone()) wm.home(); lock(); away = setTimeout(() => scr.classList.add('away'), 700); });
  // the browser may scroll a focused element into view inside a fixed screen; keep it still
  [scr, desk, $('#windows')].forEach(el => el.addEventListener('scroll', () => { el.scrollTop = el.scrollLeft = 0; }));
  guard(); startBoot();
  window.__os = { scr, startBoot, power };
})();
