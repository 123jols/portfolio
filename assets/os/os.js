// Joelito OS shell: preferences, wallpaper, widgets, menus, dock, search, lock screen and the desk contract.
(() => {
  const { $, $$, esc, root, scr, desk, pref, calm, isPhone, I, apps, wm } = JOS, D = window.PORTFOLIO, P = D.projects, ME = D.person;
  const dockApps = ['portfolio', 'projects', 'about', 'terminal', 'mail', 'cinema', 'afterglow', 'github', 'settings'].filter(id => id !== 'cinema' || apps.cinema), PHONE_DOCK = ['portfolio', 'projects', 'about', 'mail'];
  const bus = {}; JOS.on = (k, f) => (bus[k] ||= new Set()).add(f); JOS.off = (k, f) => bus[k] && bus[k].delete(f); JOS.emit = k => (bus[k] || []).forEach(f => f());
  const full = () => document.body.classList.contains('full');

  // ---------- preferences ----------
  JOS.setTheme = (d, save) => {
    if (d === root.classList.contains('dark') && !save) return;
    const go = () => { root.classList.toggle('dark', d); wm.wins.portfolio && wm.wins.portfolio._theme(d); JOS.emit('look'); };
    if (save) pref.set('theme', d ? 'dark' : 'light');
    if (document.startViewTransition && full() && !calm() && !document.hidden) document.startViewTransition(go).finished.catch(() => { }); else go();
  };
  addEventListener('storage', e => { if (e.key === 'theme') JOS.setTheme(e.newValue === 'dark', false); });
  JOS.setMotion = v => { pref.set('osMotion', v); root.classList.toggle('calm', v === 'reduce'); };
  root.classList.toggle('calm', pref.get('osMotion', 'auto') === 'reduce');
  JOS.setAccent(pref.get('osAccent', 'crimson'));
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
    const x = JOS.walls.find(w => w.id === (OLD[id] || id)) || JOS.walls[0]; if (x === JOS.wall) return; JOS.wall = x;
    const im = new Image(), first = !wallEl.firstChild; im.alt = ''; im.draggable = false; im.style.objectPosition = x.focus || '50% 50%';
    const show = () => {
      if (JOS.wall !== x) return;
      wallEl.appendChild(im); scr.classList.toggle('on-dark', !!x.dark);
      const old = [...wallEl.children].slice(0, -1), end = () => old.forEach(o => o.remove());
      if (first || calm()) end(); else im.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: 'ease-in-out' }).finished.then(end, end);
    };
    im.onload = show; im.src = innerWidth * devicePixelRatio <= 900 && x.small ? x.small : x.src;
    if (save) pref.set('osWall', x.id); JOS.emit('look');
  };
  JOS.setWall(pref.get('osWall', ''), false);
  JOS.reset = () => {
    ['theme', 'osWall', 'osAccent', 'osMotion', 'osSound', 'osQuality', 'osView', 'osVolume'].forEach(k => pref.set(k, null));
    JOS.setMotion('auto'); JOS.setAccent('crimson'); JOS.setWall('', false); ['osMotion', 'osAccent'].forEach(k => pref.set(k, null)); JOS.setTheme(matchMedia('(prefers-color-scheme: dark)').matches, false); window.__desk && window.__desk.setQuality && window.__desk.setQuality('auto');
  };

  // ---------- desktop: folders, dock, phone home screen ----------
  const FOLDERS = [['work', 'Selected Work', 'folder:work'], ['about', 'About Joelito', 'open:about'], ['lab', 'Experiments', 'folder:creative'], ...(apps.cinema ? [['films', 'Films', 'films:all']] : [])];
  const icon = (id, art, name, attrs) => id === 'github' ? `<a href="${esc(ME.github)}" target="_blank" rel="noopener" ${attrs}>${art}${name}</a>` : `<button ${attrs}>${art}${name}</button>`;
  const nameOf = id => id === 'github' ? 'GitHub' : apps[id].name;
  $('#folders').innerHTML = FOLDERS.map(([k, n, a]) => `<button class="fo f-${k}" data-act="${a}">${I.folder[k]}<span>${n}</span></button>`).join('') +
    dockApps.filter(id => !PHONE_DOCK.includes(id)).map(id => icon(id, I.app[id], `<span>${nameOf(id)}</span>`, `class="fo ph" data-app="${id}"`)).join('');
  const dock = $('#dock');
  dock.innerHTML = '<i class="dbg"></i>' + dockApps.map(id => icon(id, I.app[id], `<span class="tip">${nameOf(id)}</span>`, `class="dk${PHONE_DOCK.includes(id) ? '' : ' wide'}" data-app="${id}" aria-label="${nameOf(id)}${id === 'github' ? ', opens in a new tab' : ''}"`)).join('');
  // Magnification moves icons with transforms only, so nothing is laid out again.
  const dks = $$('.dk', dock), bg = $('.dbg', dock);
  const flat = () => { dock.classList.remove('mag'); dks.forEach(d => { d.style.transform = ''; }); bg.style.inset = ''; };
  dock.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || calm() || isPhone()) return;
    const box = dock.getBoundingClientRect(), k = dks.map(d => { const c = box.left + d.offsetLeft + d.offsetWidth / 2; return .38 * Math.pow(Math.max(0, Math.cos(Math.min(1, Math.abs(e.clientX - c) / 150) * Math.PI / 2)), 1.6); });
    const add = k.map((v, i) => v * dks[i].offsetWidth), total = add.reduce((a, b) => a + b, 0); let run = -total / 2;
    dock.classList.add('mag');
    dks.forEach((d, i) => { d.style.transform = `translateX(${(run + add[i] / 2).toFixed(2)}px) scale(${(1 + k[i]).toFixed(3)})`; run += add[i]; });
    bg.style.inset = `0 ${-total / 2}px`;
  });
  dock.addEventListener('pointerleave', flat); addEventListener('resize', flat);
  dock.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key], v = dks.filter(x => x.offsetWidth); if (d) { e.preventDefault(); v[(v.indexOf(e.target) + d + v.length) % v.length].focus(); } });

  // ---------- widgets ----------
  const fmt = o => { const f = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', ...o }); return () => f.format(new Date()); };
  const hm = fmt({ hour: 'numeric', minute: '2-digit' }), long = fmt({ weekday: 'long', month: 'long', day: 'numeric' }), short = fmt({ weekday: 'short', month: 'short', day: 'numeric' });
  $('#widgets').innerHTML = `<div class="wclock"><div id="wTime"></div><p><span id="wDate"></span><span>${esc(String(ME.location).split(',')[0])}</span></p></div>
    ${ME.availability ? `<button class="wav" data-act="open:mail"><i></i>${esc(ME.availability)}</button>` : ''}<div class="wnow" id="wNow"></div><div class="wmus" id="wMus" hidden></div>`;
  const tick = () => {
    const [t, ap] = hm().split(/\s/), put = (s, v) => { const el = $(s); if (el.textContent !== v) el.textContent = v; };
    if ($('#wTime').textContent !== t + ap) $('#wTime').innerHTML = `${t}<small>${ap}</small>`;
    put('#wDate', long()); put('#lTime', t); put('#lDate', long()); put('#mbClock', `${short()}  ${hm()}`);
  };
  tick(); setInterval(tick, 5000);
  window.ACTIVITY && window.ACTIVITY.watch(a => {
    $('#wNow').innerHTML = a.items.length ? `<h2>${esc(a.heading)}</h2>${a.items.slice(0, 3).map(x => `<button data-act="proj:${esc(x.project.slug)}"><b>${esc(x.project.name)}</b><span>${esc(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', month: 'short', day: 'numeric' }).format(new Date(x.date)))}</span></button>`).join('')}` : '';
  });
  const paintMusic = () => {
    const m = JOS.music, el = $('#wMus'); el.hidden = !m.on; if (!m.on) return; const t = m.track, f = el.contains(document.activeElement) && document.activeElement.dataset.mu;
    el.innerHTML = `<button class="t" data-mu="open" aria-label="Open Afterglow, ${esc(t.title)}">${t.art ? `<img src="${esc(t.art)}" alt="">` : ''}<span><b>${esc(t.title)}</b>${esc(t.artist)}</span></button><button class="tbb" data-mu="toggle" aria-label="${m.playing ? 'Pause' : 'Play'}">${m.playing ? I.ui.pause : I.ui.play}</button><button class="tbb" data-mu="stop" aria-label="Stop and hide the player">${I.ui.close}</button>`;
    if (f) $(`[data-mu=${f}]`, el).focus();
  };
  JOS.on('music', paintMusic);
  $('#wMus').addEventListener('click', e => { const t = e.target.closest('[data-mu]'); if (t) t.dataset.mu === 'open' ? wm.open('afterglow') : JOS.music[t.dataset.mu](); });

  // ---------- toast ----------
  JOS.toast = (t, b = '') => { const el = $('#toast'); el.innerHTML = `<b>${esc(t)}</b>${b ? `<span>${esc(b)}</span>` : ''}`; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 4600); };

  // ---------- actions ----------
  function act(a) {
    closeMenus(); const [k, v] = a.split(/:(.*)/s);
    switch (k) {
      case 'open': if (v === 'github') return window.open(ME.github, '_blank', 'noopener'); if (!apps[v]) return; if (v === 'portfolio' && isPhone()) return JOS.goSite(); return wm.open(v);
      case 'proj': return wm.open('projects', { project: v });
      case 'folder': return wm.open('projects', { set: v });
      case 'film': return wm.open('cinema', { film: v });
      case 'films': return wm.open('cinema', { view: v });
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
      case 'cycle': return wm.cycle();
      case 'closeTop': return wm.close(wm.top());
      case 'closeAll': return wm.closeAll();
    }
  }
  JOS.act = act;
  scr.addEventListener('click', e => {
    if (!full()) return;
    const a = e.target.closest('[data-act]'); if (a) return act(a.dataset.act);
    const d = e.target.closest('button[data-app]'); if (!d) return; const w = wm.wins[d.dataset.app];
    if (w && !w.hidden && w === wm.top() && d.closest('#dock')) wm.minimize(w); else act('open:' + d.dataset.app);
  });

  // ---------- menus ----------
  $('#projMenu').innerHTML = P.map(p => `<button role="menuitem" data-act="proj:${esc(p.slug)}">${esc(p.name)}<small>${esc(p.category)}</small></button>`).join('') + '<hr><button role="menuitem" data-act="open:projects">Browse all projects</button>';
  const FILMS = apps.cinema ? window.JoelitoFilms.published : [];
  $('#filmMenu').innerHTML = FILMS.map(f => `<button role="menuitem" data-act="film:${esc(f.id)}">${esc(f.title)}<small>${esc(f.genre)}</small></button>`).join('') + '<hr><button role="menuitem" data-act="films:watching">Continue watching</button><button role="menuitem" data-act="films:favs">Favorites</button>';
  if (!FILMS.length) $('#filmMenu').closest('.mm').remove();
  const mms = $$('.mm').filter(m => $('.dd', m)), ctx = $('#ctx'); let ctxFrom;
  const openM = () => mms.find(m => m.classList.contains('open'));
  JOS.hideToast = () => $('#toast').classList.remove('on');
  function closeMenus() { mms.forEach(m => { m.classList.remove('open'); m.firstElementChild.setAttribute('aria-expanded', 'false'); }); ctx.hidden = true; }
  const openMenu = (m, foc) => { closeMenus(); m.classList.add('open'); m.firstElementChild.setAttribute('aria-expanded', 'true'); if (foc) $('.dd button', m).focus(); };
  mms.forEach(m => {
    const b = m.firstElementChild;
    b.addEventListener('click', e => { const o = m.classList.contains('open'); o ? closeMenus() : openMenu(m, e.detail === 0); });
    b.addEventListener('pointerenter', () => { const o = openM(); if (o && o !== m) openMenu(m); });
  });
  function menuKeys(e, box, m) {
    const it = $$('[role=menuitem]', box), i = it.indexOf(document.activeElement);
    const n = { ArrowDown: i + 1, ArrowUp: i < 0 ? it.length - 1 : i - 1, Home: 0, End: it.length - 1 }[e.key];
    if (n != null) { e.preventDefault(); it[(n + it.length) % it.length].focus(); }
    else if (m && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); openMenu(mms[(mms.indexOf(m) + (e.key === 'ArrowRight' ? 1 : -1) + mms.length) % mms.length], true); }
    else if (e.key === 'Tab') closeMenus();
  }
  $('#mb').addEventListener('keydown', e => { const m = openM(); if (m) menuKeys(e, $('.dd', m), m); else if (e.key === 'ArrowDown') { const x = e.target.closest('.mm'); if (x && mms.includes(x)) { e.preventDefault(); openMenu(x, true); } } });
  ctx.addEventListener('keydown', e => menuKeys(e, ctx));
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.mm,.ctx')) closeMenus(); });
  addEventListener('blur', closeMenus);
  desk.addEventListener('contextmenu', e => {
    if (e.target.closest('.win') || isPhone()) return; e.preventDefault(); closeMenus(); ctxFrom = document.activeElement; ctx.hidden = false;
    const r = scr.getBoundingClientRect(); ctx.style.left = Math.min(e.clientX - r.left, r.width - ctx.offsetWidth - 8) + 'px'; ctx.style.top = Math.min(e.clientY - r.top, r.height - ctx.offsetHeight - 8) + 'px'; $('button', ctx).focus();
  });

  // ---------- search ----------
  $('#mbSearch').innerHTML = I.ui.search; $('#spotX').innerHTML = I.ui.close; $('.sin').insertAdjacentHTML('afterbegin', I.ui.search);
  const spot = $('#spot'), sq = $('#sq'), sres = $('#sres'); let sel = 0, hits = [], sFrom;
  const ITEMS = [
    ...dockApps.map(id => ({ n: nameOf(id), k: id === 'github' ? 'Link' : 'App', art: I.app[id], a: 'open:' + id })),
    ...P.map(p => ({ n: p.name, k: p.category, x: [...(p.technologies || []), p.description].join(' '), art: JOS.thumb(p), a: 'proj:' + p.slug })),
    ...FILMS.map(f => ({ n: f.title, k: f.genre, x: 'film video cinema ' + f.description, art: `<img src="${esc(f.thumb)}" alt="" loading="lazy">`, a: 'film:' + f.id })),
    ...[['Currently building', '#building'], ['Motion and film', '#films'], ['Experience', '#experience'], ['Tools I work with', '#skills'], ['Contact', '#contact']].map(([n, h]) => ({ n, k: 'Portfolio section', art: I.app.portfolio, a: 'page:' + h })),
    ...[['Switch light and dark', 'theme'], ['Next wallpaper', 'wall'], ['Copy email address', 'copy'], ['Help', 'open:help'], ['Classic portfolio', 'site'], ['Lock screen', 'lock'], ['Go back to the desk', 'desk']].map(([n, a]) => ({ n, k: 'Command', art: I.app.settings, a }))
  ];
  function paintSpot() {
    const q = sq.value.trim().toLowerCase(), score = i => { const n = i.n.toLowerCase(); return n.startsWith(q) ? 0 : n.includes(q) ? 1 : (i.k + ' ' + (i.x || '')).toLowerCase().includes(q) ? 2 : 9; };
    hits = q ? ITEMS.map(i => [score(i), i]).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0]).slice(0, 7).map(x => x[1]) : ITEMS.slice(0, 5); sel = Math.min(sel, Math.max(0, hits.length - 1));
    sres.innerHTML = hits.map((i, n) => `<div class="sr-i" role="option" id="sr${n}" data-n="${n}" aria-selected="${n === sel}">${i.art}<b>${esc(i.n)}</b><small>${esc(i.k)}</small></div>`).join('') || '<p>No matches. Try a project or a tool.</p>';
    hits.length ? sq.setAttribute('aria-activedescendant', 'sr' + sel) : sq.removeAttribute('aria-activedescendant'); const s = $('[aria-selected=true]', sres); s && s.scrollIntoView({ block: 'nearest' });
  }
  function openSpot() { closeMenus(); sFrom = document.activeElement; spot.hidden = false; sq.value = ''; sel = 0; paintSpot(); sq.focus(); }
  const closeSpot = f => { spot.hidden = true; if (f !== false && sFrom && sFrom.isConnected) sFrom.focus({ preventScroll: true }); };
  const pick = n => { const h = hits[n]; if (h) { closeSpot(); act(h.a); } };
  sq.addEventListener('input', () => { sel = 0; paintSpot(); });
  spot.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % (hits.length || 1); paintSpot(); }
    else if (e.key === 'Enter' && e.target === sq) { e.preventDefault(); pick(sel); }
    else if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === sq ? $('#spotX') : sq).focus(); }
  });
  sres.addEventListener('click', e => { const o = e.target.closest('[data-n]'); if (o) pick(+o.dataset.n); });
  spot.addEventListener('pointerdown', e => { if (e.target === spot) closeSpot(); }); $('#spotX').onclick = () => closeSpot();

  // ---------- keyboard ----------
  addEventListener('keydown', e => {
    if (!full()) return;
    if (!lk.classList.contains('out')) { if (!e.ctrlKey && !e.metaKey && !e.altKey && !['Tab', 'Shift', 'Control', 'Alt', 'Meta'].includes(e.key) && !/^F\d/.test(e.key)) { e.preventDefault(); unlock(); } return; }
    const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (mod && k === 'k') { e.preventDefault(); spot.hidden ? openSpot() : closeSpot(); }
    else if (mod && k === 'd') { e.preventDefault(); act('theme'); }
    else if (k === 'f6') { e.preventDefault(); wm.cycle(); }
    else if (k === 'escape') {
      const m = openM();
      if (!spot.hidden) closeSpot(); else if (m) { closeMenus(); m.firstElementChild.focus(); } else if (!ctx.hidden) { closeMenus(); ctxFrom && ctxFrom.focus(); }
      else if (e.target.matches && e.target.matches('input[type=search]') && e.target.value) return; else if (wm.top()) isPhone() ? wm.back() : wm.close(wm.top());
    }
  });

  // ---------- lock and boot ----------
  const lk = $('#lock'), boot = $('#boot'), parts = [$('#mb'), desk, dock];
  // Behind the lock, and while the visitor is still at the desk, nothing in here can be tabbed to.
  const guard = () => { const locked = !lk.classList.contains('out'); parts.forEach(p => { p.inert = locked || !full(); }); lk.inert = !locked || !full(); scr.classList.toggle('locked', locked); };
  function unlock() {
    if (lk.classList.contains('out')) return; lk.classList.add('out'); guard(); desk.focus({ preventScroll: true });
    if (!pref.get('osSeen')) { pref.set('osSeen', '1'); if (!isPhone()) setTimeout(() => wm.top() || JOS.toast('Welcome to my desktop', 'Start with Selected Work, or press Ctrl K to search.'), 900); }
  }
  function lock() { Object.values(wm.wins).forEach(w => w._pause && w._pause()); closeMenus(); if (!spot.hidden) closeSpot(false); lk.classList.remove('out'); guard(); full() && lk.focus({ preventScroll: true }); }
  lk.addEventListener('click', () => full() && unlock());
  if (matchMedia('(hover: none)').matches) $('#lHint').textContent = 'Tap to open';
  function startBoot() { boot.classList.remove('done', 'run'); void boot.offsetWidth; boot.classList.add('run'); clearTimeout(startBoot.t); startBoot.t = setTimeout(() => boot.classList.add('done'), calm() ? 300 : 1500); }
  let direct = new URLSearchParams(location.search).get('open');
  addEventListener('desk:entered', () => { boot.classList.add('done'); guard(); setTimeout(() => { unlock(); if (direct) { const a = direct; direct = null; act('open:' + a); } }, direct != null || calm() ? 0 : 420); });
  addEventListener('desk:left', () => { JOS.hideToast(); wm.closeAll(); lock(); });
  // the browser may scroll a focused element into view inside a fixed screen; keep it still
  [scr, desk, $('#windows')].forEach(el => el.addEventListener('scroll', () => { el.scrollTop = el.scrollLeft = 0; }));
  guard(); startBoot();
  window.__os = { scr, startBoot };
})();
