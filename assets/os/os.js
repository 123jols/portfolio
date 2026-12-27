(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scr = $('#screen'), desk = $('#desk');
  const EMAIL = 'joelitolaurente7@gmail.com', GH = 'https://github.com/123jols';
  const isPhone = () => innerWidth <= 760;
  [scr, document.scrollingElement].forEach(el => el.addEventListener ? el.addEventListener('scroll', () => { el.scrollTop = 0; el.scrollLeft = 0; }) : 0);
  addEventListener('scroll', () => scrollTo(0, 0));

  // ---------- icons ----------
  const ICO = {
    port: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round"><circle cx="12" cy="12" r="9.2" stroke-width="1.6"/><path d="M12 3.6v1.6M12 18.8v1.6M3.6 12h1.6M18.8 12h1.6M6.1 6.1l1 1M16.9 16.9l1 1M6.1 17.9l1-1M16.9 7.1l1-1" stroke-width="1.2" opacity=".55"/><path d="m16.2 7.8-5.6 2.8L7.8 16.2l5.6-2.8z" fill="currentColor" stroke="none"/><path d="m16.2 7.8-2.8 5.6-2.8-2.8z" fill="#1A1418" stroke="none"/></svg>',
    proj: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" opacity=".9"/></svg>',
    term: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 8 4 4-4 4M12 17h7"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/></svg>',
    about: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c1-4 4-6 7-6s6 2 7 6"/></svg>',
    tg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="3.5" width="15" height="14" rx="3"/><path d="M4.5 11h15M8 3.5v7.5"/><circle cx="8" cy="14.5" r="1" fill="currentColor"/><circle cx="16" cy="14.5" r="1" fill="currentColor"/><path d="M7 17.5v2.5M17 17.5v2.5"/></svg>',
    gh: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.3-3.4-1.3-.4-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.4 1.1 2.9.8.1-.7.4-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.8 1a9.6 9.6 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.4 4.7-4.6 5 .4.3.7.9.7 1.9V21c0 .3.2.6.7.5A10 10 0 0 0 12 2z"/></svg>',
    theme: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg>',
    web: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M10 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-4"/><path d="M14 4h6v6M20 4l-9 9"/></svg>'
  };
  $$('[data-ico]').forEach(el => el.innerHTML = ICO[el.dataset.ico]);

  // ---------- projects ----------
  const P = [
    { n: 'TransitGo', c: 'Mobile app · PWA', y: 2026, img: ['assets/tg0.webp', 'assets/tg1.webp', 'assets/tg2.webp'], ph: 1, k: ['mobile', 'ai'], l: ['Live app', 'https://transitgo-ashy.vercel.app'], d: 'A transit planner for Metro Cebu. It finds jeepney and bus routes between landmarks, estimates fares with rider discounts, maps the trip, sends ride notifications, and has an AI chat assistant for route questions.', t: ['React 19', 'Leaflet', 'MapLibre GL', 'Supabase', 'Gemini AI', 'Capacitor', 'PWA'] },
    { n: 'SignBridge', c: 'Capstone · Team', y: 2026, img: ['assets/sb0.webp', 'assets/sb1.webp', 'assets/sb2.webp'], ph: 1, k: ['mobile', 'ai', 'team'], d: 'A Filipino Sign Language to text prototype. A trained model reads hand signs through the camera and shows the meaning in English, Filipino and Cebuano. Spoken replies become live captions.', t: ['React', 'MediaPipe', 'TensorFlow', 'Python', 'PeerJS', 'Web Speech'], l: ['Live demo', 'https://signbridge-iota-two.vercel.app'] },
    { n: 'BAI Network Monitor', c: 'Internship · Team', y: 2026, img: ['assets/bai0.webp'], k: ['web', 'team'], d: 'A self-hosted dashboard that watches an office internet line, router and devices. It checks the connection every 30 seconds, runs speed tests, logs outages for ISP tickets and emails alerts.', t: ['Node.js', 'Python', 'SVG charts', 'REST API', 'PowerShell'] },
    { n: 'Heart Anatomy AR', c: 'AR · Prototype', y: 2026, img: ['assets/ha-d.webp'], k: ['web'], d: 'An interactive AR learning system for heart anatomy. Scan a QR card and a 3D heart appears on your desk, with a step-by-step blood circulation guide.', t: ['React', 'Three.js', 'model-viewer', 'AR Quick Look'], l: ['Live demo', 'https://heart-anatomy-ar.vercel.app'] },
    { n: 'Low Tide©', c: 'Web design', y: 2026, img: ['assets/lt-d.webp'], k: ['web'], d: 'A storefront for a small Cebu streetwear drop, with an animated hero, a scrolling brand ticker, product pages, a cart drawer and a lookbook.', t: ['HTML', 'CSS', 'JavaScript', 'Vercel'], l: ['View code', 'https://github.com/123jols/low-tide'] },
    { n: 'Nova', c: 'AI tool · Personal', y: 2026, img: ['assets/nv-d.webp'], k: ['ai'], d: 'My own AI coding assistant that runs on my PC. It answers questions, reads and edits my code projects, and I can open it from my phone anywhere.', t: ['Node.js', 'SQLite', 'Docker', 'Tailscale'] },
    { n: 'My AI Chat', c: 'AI web app', y: 2026, img: [], k: ['web', 'ai'], d: 'A personal ChatGPT-style app. Switch AI models mid-chat, upload documents to ask about, and talk with voice in and out. It remembers past conversations.', t: ['Next.js', 'TypeScript', 'Prisma', 'Claude API', 'OpenAI API'], l: ['View code', 'https://github.com/123jols/edonlano-my-ai-chat'] },
    { n: 'Mobile Store CRUD', c: 'School project', y: 2026, img: ['assets/ms-d.webp'], k: ['web'], d: 'An inventory dashboard for a phone store. Add, edit, search and delete items, with stock and inventory value totals.', t: ['Node.js', 'Express', 'MongoDB'] }
  ];
  const PID = ['p-transitgo', 'p-signbridge', 'p-bai', 'p-heart', 'p-lowtide', 'p-nova', 'p-aichat', 'p-store'];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const thumb = p => p.img.length ? `<img src="${p.img[0]}" alt="" loading="lazy">` : '';

  // Projects menu in the menu bar
  $('#projMenu').innerHTML = '<div class="hd">All projects</div>' + P.map((p, i) =>
    `<button class="it" data-act="proj:${i}">${p.img.length ? `<img src="${p.img[0]}" alt="">` : '<span class="ph">AI</span>'}<span>${esc(p.n)} <small>· ${esc(p.c)}</small></span>${p.l ? '<span class="k">↗</span>' : ''}</button>`).join('') +
    '<div class="sep"></div><div class="hd">Open directly</div>' +
    P.filter(p => p.l).map(p => `<a class="it" href="${p.l[1]}" target="_blank" rel="noopener">${esc(p.n)} — ${p.l[0]}<span class="k">↗</span></a>`).join('') +
    `<a class="it" href="${GH}" target="_blank" rel="noopener">All repositories on GitHub<span class="k">↗</span></a>`;

  // ---------- Cebu time (UTC+8, no DST) ----------
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const cebu = () => new Date(Date.now() + 8 * 3600e3);
  const tick = () => {
    const t = cebu(), h = t.getUTCHours(), m = String(t.getUTCMinutes()).padStart(2, '0'), h12 = h % 12 || 12, ap = h < 12 ? 'AM' : 'PM';
    const day = DAYS[t.getUTCDay()], mon = MON[t.getUTCMonth()], d = t.getUTCDate();
    $('#mbClock').textContent = `${day.slice(0, 3)} ${mon.slice(0, 3)} ${d}  ${h12}:${m} ${ap}`;
    $('#lTime').textContent = `${h12}:${m}`; $('#lDate').textContent = `${day}, ${mon} ${d}`;
    $('#wTime').firstChild.nodeValue = `${h12}:${m}`; $('#wAm').textContent = ap; $('#wDate').textContent = `${day}, ${mon} ${d}`;
  };
  tick(); setInterval(tick, 1000);

  // ---------- window manager ----------
  const APPS = {
    portfolio: { name: 'Safari', w: .84, h: .88 },
    projects: { name: 'Projects', w: .66, h: .76 },
    terminal: { name: 'Terminal', w: .52, h: .58 },
    mail: { name: 'Mail', w: .44, h: .74 },
    about: { name: 'About Me', w: .3, h: .7, minW: 340 }
  };
  const wins = {}; let z = 20, cascade = 0;
  // theme shared by the desktop, the site in its window and any other open tab
  function setTheme(d, save) {
    document.documentElement.classList.toggle('dark', d);
    if (save) try { localStorage.theme = d ? 'dark' : 'light'; } catch (e) {}
    try { const f = wins.portfolio && wins.portfolio._siteFrame(); f && f.contentDocument.documentElement.classList.toggle('dark', d); } catch (e) {}
  }
  addEventListener('storage', e => { if (e.key === 'theme') setTheme(e.newValue === 'dark'); });
  // bridge the site (site.html) talks to when it runs inside the monitor
  const SEC = { home: '', about: '/about', experience: '/journey', skills: '/skills', work: '/projects', contact: '/contact' };
  window.__joelitoOS = {
    act: a => act(a),
    theme: d => setTheme(d, false),
    section: id => wins.portfolio && wins.portfolio._setPath(SEC[id] ?? '')
  };
  const dockH = () => $('#dock').offsetHeight + 16;
  const area = () => ({ W: desk.clientWidth, H: desk.clientHeight - dockH() });

  function place(w, id) {
    if (isPhone()) return;
    const a = APPS[id], { W, H } = area();
    const ww = Math.min(W - 20, Math.max(a.minW || 380, W * a.w)), hh = Math.min(H - 10, Math.max(280, H * a.h));
    const off = (cascade++ % 5) * 26;
    w.style.width = ww + 'px'; w.style.height = hh + 'px';
    w.style.left = Math.max(6, (W - ww) / 2 + off - 52) + 'px'; w.style.top = Math.max(6, (H - hh) / 2 + off - 26) + 'px';
  }
  // keep windows inside the screen when the browser is resized
  addEventListener('resize', () => {
    if (isPhone()) return;
    const { W, H } = area();
    Object.values(wins).forEach(w => {
      const ww = Math.min(w.offsetWidth, W - 20), hh = Math.min(w.offsetHeight, H - 10);
      w.style.width = ww + 'px'; w.style.height = hh + 'px';
      w.style.left = Math.min(Math.max(6, w.offsetLeft), W - ww - 6) + 'px'; w.style.top = Math.min(Math.max(6, w.offsetTop), H - hh - 6) + 'px';
    });
  });
  function focusWin(w) {
    if (!w) { $('#appName').textContent = 'Finder'; return; }
    w.style.zIndex = ++z;
    Object.values(wins).forEach(x => x.classList.toggle('inactive', x !== w));
    $('#appName').textContent = APPS[w.dataset.id].name;
  }
  const topWin = () => Object.values(wins).filter(w => !w.classList.contains('min')).sort((a, b) => b.style.zIndex - a.style.zIndex)[0];
  const setRun = (id, on) => $$(`.dk[data-app="${id}"]`).forEach(d => d.classList.toggle('run', on));
  const bounce = id => $$(`.dk[data-app="${id}"]`).forEach(d => { d.classList.remove('bounce'); void d.offsetWidth; d.classList.add('bounce'); });

  // The portfolio is its own page: zoom into the monitor, then go there.
  function goSite(hash = '') {
    if (document.body.classList.contains('leaving')) return;
    const url = 'site.html?from=os' + (hash || '');
    if (reduce) { location.href = url; return; }
    document.body.classList.add('leaving');
    setTimeout(() => { location.href = url; }, 900);
  }
  // coming back with the browser's Back button: undo the zoom
  addEventListener('pageshow', e => { if (e.persisted) document.body.classList.remove('leaving'); });
  function openApp(id, opt = {}) {
    if (id === 'portfolio') return goSite(opt.hash);
    let w = wins[id];
    if (!w) {
      w = $('#t-' + id).content.firstElementChild.cloneNode(true);
      wins[id] = w; desk.appendChild(w); place(w, id); wire(w, id);
      $$('[data-ico]', w).forEach(el => el.innerHTML = ICO[el.dataset.ico]);
      w.classList.add('opening'); setTimeout(() => w.classList.remove('opening'), 520);
      INIT[id] && INIT[id](w);
      setRun(id, true); bounce(id);
    }
    w.classList.remove('min');
    focusWin(w);
    AFTER[id] && AFTER[id](w, opt);
    return w;
  }
  function closeWin(w) {
    const id = w.dataset.id; w.classList.add('closing'); setRun(id, false);
    delete wins[id];
    setTimeout(() => { w.remove(); focusWin(topWin()); }, 260);
  }
  function wire(w, id) {
    const tb = $('.tb', w);
    $('.lights .c', w).onclick = e => { e.stopPropagation(); closeWin(w); };
    const xb = document.createElement('button'); xb.className = 'xb'; xb.type = 'button'; xb.setAttribute('aria-label', 'Close window'); xb.textContent = '×';
    xb.onclick = e => { e.stopPropagation(); closeWin(w); };
    tb.appendChild(xb);
    $('.lights .n', w).onclick = e => { e.stopPropagation(); w.classList.add('min'); focusWin(topWin()); };
    $('.lights .x', w).onclick = e => { e.stopPropagation(); w.classList.toggle('max'); };
    w.addEventListener('pointerdown', () => focusWin(w), true);
    tb.addEventListener('dblclick', e => { if (!e.target.closest('button,a,form,.tab')) w.classList.toggle('max'); });
    tb.addEventListener('pointerdown', e => {
      if (isPhone() || e.button !== 0 || e.target.closest('button,a,input,form,.tab') || w.classList.contains('max')) return;
      const sx = e.clientX, sy = e.clientY, ox = w.offsetLeft, oy = w.offsetTop;
      tb.setPointerCapture(e.pointerId); scr.classList.add('dragging');
      const mv = ev => {
        const { W, H } = area();
        w.style.left = Math.min(W - 90, Math.max(90 - w.offsetWidth, ox + ev.clientX - sx)) + 'px';
        w.style.top = Math.min(H - 40, Math.max(0, oy + ev.clientY - sy)) + 'px';
      };
      const up = () => { scr.classList.remove('dragging'); tb.removeEventListener('pointermove', mv); tb.removeEventListener('pointerup', up); };
      tb.addEventListener('pointermove', mv); tb.addEventListener('pointerup', up);
    });
  }

  // ---------- app: portfolio (the real site, inside the monitor) ----------
  const INIT = {}, AFTER = {};
  // A Safari-style browser: tabs, address bar, a New Tab page of my sites.
  const SITES = [
    { n: 'Portfolio', u: 'site.html', img: 'assets/me.webp', t: 'Joelito Laurente — Portfolio' },
    { n: 'SignBridge', u: 'https://signbridge-iota-two.vercel.app', img: 'assets/sb0.webp', t: 'SignBridge · live demo' },
    { n: 'Heart AR', u: 'https://heart-anatomy-ar.vercel.app', img: 'assets/ha-d.webp', t: 'Heart Anatomy AR · live demo' },
    { n: 'Projects', act: 'open:projects', ic: 'proj', cls: 'a-proj' },
    { n: 'Low Tide©', u: 'https://github.com/123jols/low-tide', img: 'assets/lt-d.webp', ext: 1 },
    { n: 'My AI Chat', u: 'https://github.com/123jols/edonlano-my-ai-chat', tx: 'AI', ext: 1 },
    { n: 'GitHub', u: GH, ic: 'gh', cls: 'a-gh', ext: 1 },
    { n: 'Email me', act: 'open:mail', ic: 'mail', cls: 'a-mail' }
  ];
  const isSite = u => /^site\.html/.test(u || '');
  const host = u => isSite(u) ? 'joelito.portfolio' : String(u).replace(/^https?:\/\//, '').replace(/\/$/, '');
  INIT.portfolio = w => {
    const strip = $('.tabs', w), add = $('.tadd', w), pages = $('.cpages', w), omni = $('.omni input', w), bar = $('.loadbar', w), star = $('.star', w);
    const tabs = []; let cur = null;
    const barGo = () => { bar.style.opacity = 1; bar.style.width = '70%'; };
    const barDone = () => { bar.style.width = '100%'; setTimeout(() => { bar.style.opacity = 0; bar.style.width = 0; }, 400); };
    const ntpHTML = () => `<div class="ntp"><div class="nlogo">Joelito<span>.</span></div><div class="nsub">Everything I've built, one click away.</div>
      <form class="nsearch"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input placeholder="Search my projects, or type an address" aria-label="Search" autocomplete="off"></form>
      <div class="tiles">${SITES.map((x, i) => `<button class="ntile" data-s="${i}"><span class="ti">${x.img ? `<img src="${x.img}" alt="">` : x.tx ? `<b>${x.tx}</b>` : `<span class="ap ${x.cls}">${ICO[x.ic]}</span>`}</span><span>${esc(x.n)}${x.ext ? ' <small>↗</small>' : ''}</span></button>`).join('')}</div>
      <div class="nfoot">Made in Cebu with curiosity · <button data-s="0">Open my portfolio →</button></div></div>`;
    function paint(t) {
      const s = SITES.find(x => x.u && (t.url || t.lazy || '').startsWith(x.u));
      $('.tt', t.el).textContent = t.title;
      $('.fav', t.el).innerHTML = s && s.img ? `<img src="${s.img}" alt="">` : t.url || t.lazy ? 'J' : ICO.port;
      if (t !== cur) return;
      if (document.activeElement !== omni) omni.value = t.url ? host(t.url.split('#')[0]) + (isSite(t.url) ? t.path : '') : '';
      star.classList.toggle('on', !!t.url);
    }
    function nav(t, url, title) {
      const s = SITES.find(x => x.u && url.startsWith(x.u));
      t.url = url; t.lazy = null; t.path = ''; t.title = title || (s && s.t) || host(url);
      t.page.innerHTML = '';
      if (!isSite(url)) t.page.insertAdjacentHTML('beforeend', `<div class="cnote">Live site running inside Joelito OS · <a href="${url}" target="_blank" rel="noopener">Open in a real tab ↗</a></div>`);
      const f = document.createElement('iframe');
      f.className = 'frame'; f.title = t.title; f.setAttribute('allow', 'camera; microphone; xr-spatial-tracking; fullscreen');
      if (isSite(url)) f.dataset.site = 1;
      t.el.classList.add('load'); if (t === cur) barGo();
      f.addEventListener('load', () => { t.el.classList.remove('load'); if (t === cur) barDone(); });
      t.page.appendChild(f); f.src = url; t.f = f;
      paint(t);
    }
    function ntp(t) { t.url = null; t.f = null; t.title = 'New Tab'; t.page.innerHTML = ntpHTML(); paint(t); }
    function show(t) {
      cur = t;
      tabs.forEach(x => { x.el.classList.toggle('on', x === t); x.el.setAttribute('aria-selected', x === t); x.page.classList.toggle('on', x === t); });
      if (t.lazy) nav(t, t.lazy);
      paint(t);
      if (!t.url) setTimeout(() => { const i = $('.nsearch input', t.page); i && !isPhone() && i.focus(); }, 60);
    }
    function newTab(url, opt = {}) {
      const t = { url: null, path: '', title: 'New Tab' };
      t.el = document.createElement('div'); t.el.className = 'tab'; t.el.setAttribute('role', 'tab');
      t.el.innerHTML = '<span class="fav"></span><span class="tt"></span><button class="tx" aria-label="Close tab">×</button>';
      t.page = document.createElement('div'); t.page.className = 'cpage';
      strip.insertBefore(t.el, add); pages.appendChild(t.page); tabs.push(t);
      t.el.addEventListener('click', e => e.target.closest('.tx') ? closeTab(t) : show(t));
      t.el.addEventListener('auxclick', e => { if (e.button === 1) closeTab(t); });
      if (url && opt.lazy) { t.lazy = url; const s = SITES.find(x => x.u && url.startsWith(x.u)); t.title = (s && s.t) || host(url); paint(t); }
      else if (url) nav(t, url); else ntp(t);
      if (!opt.bg) show(t);
      return t;
    }
    function closeTab(t) {
      const i = tabs.indexOf(t); tabs.splice(i, 1); t.el.remove(); t.page.remove();
      if (!tabs.length) return closeWin(w);
      if (cur === t) show(tabs[Math.min(i, tabs.length - 1)]);
    }
    function openSite(x, t = cur) {
      if (x.act) return act(x.act);
      if (x.ext) return window.open(x.u, '_blank', 'noopener');
      nav(t, x.u);
    }
    // what you type in the address bar or the New Tab search
    function go(q) {
      q = q.trim(); if (!q) return;
      const l = q.toLowerCase();
      const sec = { about: '#about', journey: '#experience', experience: '#experience', skills: '#skills', projects: '#work', work: '#work', contact: '#contact' }[l.replace(/^.*\//, '')];
      if (/^(joelito|portfolio|home|joelito\.portfolio)\/?$/.test(l)) return nav(cur, 'site.html');
      if (sec) return w._goSite(sec, cur);
      const s = SITES.find(x => x.n.toLowerCase().startsWith(l));
      if (s) return openSite(s);
      const pi = P.findIndex(p => p.n.toLowerCase().includes(l));
      if (pi > -1) return act('proj:' + pi);
      if (/^[^\s]+\.[a-z]{2,}(\/.*)?$/i.test(q)) return nav(cur, /^https?:/.test(q) ? q : 'https://' + q);
      window.open('https://www.google.com/search?q=' + encodeURIComponent(q), '_blank', 'noopener');
    }
    $('.omni', w).addEventListener('submit', e => { e.preventDefault(); go(omni.value); omni.blur(); });
    omni.addEventListener('focus', () => omni.select());
    omni.addEventListener('blur', () => paint(cur));
    omni.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); omni.blur(); } });
    pages.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) openSite(SITES[+b.dataset.s]); });
    pages.addEventListener('submit', e => { e.preventDefault(); go($('input', e.target).value); });
    add.addEventListener('click', () => newTab());
    star.addEventListener('click', () => toast('Bookmarked ⭐', cur.url ? host(cur.url) + ' is saved. (It was already my favorite.)' : 'Open a page first.'));
    $$('[data-nav]', w).forEach(b => b.onclick = () => {
      const k = b.dataset.nav, f = cur.f;
      if (k === 'home') return nav(cur, 'site.html');
      if (k === 'ext') return cur.url && window.open(isSite(cur.url) ? cur.url : cur.url, '_blank', 'noopener');
      if (!f) return;
      if (k === 'reload') { barGo(); cur.el.classList.add('load'); f.src = f.src; return; }
      try { k === 'back' ? f.contentWindow.history.back() : f.contentWindow.history.forward(); } catch (e) { }
    });
    // used by the site bridge and menus
    w._goSite = (hash, into) => {
      let t = tabs.find(x => isSite(x.url));
      if (!t) { into && !into.url ? nav(into, 'site.html' + hash) : newTab('site.html' + hash); return; }
      show(t);
      try { t.f.contentWindow.location.hash = hash; } catch (e) { nav(t, 'site.html' + hash); }
    };
    w._setPath = p => { const t = tabs.find(x => isSite(x.url)); if (t && t.path !== p) { t.path = p; paint(t); } };
    w._siteFrame = () => { const t = tabs.find(x => isSite(x.url)); return t && t.f; };
    w._newTab = () => newTab();
    newTab('site.html');
    newTab('https://signbridge-iota-two.vercel.app', { lazy: 1, bg: 1 });
  };
  AFTER.portfolio = (w, o) => { if (o.hash) w._goSite(o.hash); };

  // ---------- app: projects ----------
  const COLS = [['all', 'All projects', '#E4152F'], ['mobile', 'Mobile', '#FF8A3D'], ['web', 'Web', '#3B82F6'], ['ai', 'AI & ML', '#A855F7'], ['team', 'Team work', '#22C55E']];
  INIT.projects = w => {
    const side = $('.side', w), main = $('.pmain', w);
    side.insertAdjacentHTML('beforeend', COLS.map(([k, n, c]) => `<button data-k="${k}"><i style="background:${c}"></i>${n}</button>`).join(''));
    const grid = k => {
      $$('button', side).forEach(b => b.classList.toggle('on', b.dataset.k === k));
      const list = P.map((p, i) => [p, i]).filter(([p]) => k === 'all' || p.k.includes(k));
      main.innerHTML = `<div class="ptop"><b>${COLS.find(c => c[0] === k)[1]}</b><span>${list.length} item${list.length > 1 ? 's' : ''}</span></div><div class="pgrid">` +
        list.map(([p, i], n) => `<button class="pcard" data-i="${i}" style="animation-delay:${n * 35}ms"><span class="pthumb ${p.ph ? 'ph' : ''} ${p.img.length ? '' : 'tx'}">${thumb(p) || 'AI Chat'}</span><span><b>${esc(p.n)}</b><small>${esc(p.c)}</small></span></button>`).join('') + '</div>';
      main.scrollTop = 0; w._k = k;
    };
    const detail = i => {
      const p = P[i], shots = p.ph ? p.img.map(s => `<img src="${s}" alt="">`).join('') : p.img.length ? `<img src="${p.img[0]}" alt="${esc(p.n)} screenshot">` : esc(p.n);
      main.innerHTML = `<div class="pdet"><button class="back" data-back>‹ ${COLS.find(c => c[0] === (w._k || 'all'))[1]}</button>
        <div class="dshot ${p.ph ? 'ph' : ''} ${p.img.length ? '' : 'tx'}">${shots}</div>
        <h2>${esc(p.n)}</h2><div class="meta">${esc(p.c)} · ${p.y}</div><p>${esc(p.d)}</p>
        <div class="tags">${p.t.map(t => `<span>${esc(t)}</span>`).join('')}</div>
        <div class="acts">${p.l ? `<a class="btn red" href="${p.l[1]}" target="_blank" rel="noopener">${p.l[0]} ↗</a>` : '<span class="lock-note">🔒 Private repo · preview captured locally</span>'}
        <button class="btn ghost" data-page="#${PID[i]}">See it on my website →</button></div></div>`;
      main.scrollTop = 0;
    };
    side.addEventListener('click', e => { const b = e.target.closest('button'); if (b) grid(b.dataset.k); });
    main.addEventListener('click', e => {
      const c = e.target.closest('.pcard'); if (c) return detail(+c.dataset.i);
      if (e.target.closest('[data-back]')) return grid(w._k || 'all');
      const pg = e.target.closest('[data-page]'); if (pg) act('page:' + pg.dataset.page);
    });
    w._grid = grid; w._detail = detail; grid('all');
  };
  AFTER.projects = (w, o) => { if (o.proj != null) w._detail(o.proj); };

  // ---------- app: terminal ----------
  INIT.terminal = w => {
    const term = $('.term', w), hist = []; let hi = 0;
    const line = html => { const d = document.createElement('div'); d.className = 'ln'; d.innerHTML = html; term.insertBefore(d, row); };
    const PROMPT = '<span class="u">joelito@cebu</span> <span class="p">~</span> %';
    const row = document.createElement('div'); row.className = 'prow';
    row.innerHTML = `<span>${PROMPT}</span><input aria-label="Terminal input" autocomplete="off" spellcheck="false" autocapitalize="off">`;
    term.appendChild(row);
    const inp = $('input', row);
    term.addEventListener('click', () => inp.focus());
    const CMDS = {
      help: () => ['<span class="w">Commands</span>',
        '  <span class="y">whoami</span>      who is this guy', '  <span class="y">about</span>       a short intro', '  <span class="y">projects</span>    list my projects  (alias: ls)',
        '  <span class="y">open</span> &lt;n&gt;    open a project, e.g. <span class="d">open 1</span> or <span class="d">open portfolio</span>',
        '  <span class="y">skills</span>      what I work with', '  <span class="y">neofetch</span>    system info, Joelito edition', '  <span class="y">contact</span>     how to reach me',
        '  <span class="y">github</span>      open my GitHub', '  <span class="y">date</span>        time in Cebu', '  <span class="y">theme</span>       toggle light / dark',
        '  <span class="y">clear</span>       clear the screen', '  <span class="d">psst… try</span> <span class="y">sudo hire-me</span>'],
      whoami: () => ['joelito — IT student @ ACLC College of Mandaue, Cebu PH 🇵🇭'],
      about: () => ['I\'m Joelito, a 21-year-old IT student and intern who\'s still learning.', 'I learn by building: transit apps, sign-language tools, network dashboards and AR.', 'Goal: UI/UX designer or software engineer, one project at a time.'],
      projects: () => P.map((p, i) => `  <span class="p">${String(i + 1).padStart(2, ' ')}</span>  <span class="w">${esc(p.n).padEnd(20, ' ')}</span><span class="d">${esc(p.c)}</span>`).concat(['', '<span class="d">type</span> <span class="y">open 1</span> <span class="d">to see one</span>']),
      skills: () => ['<span class="w">Frontend</span>   HTML · CSS · JavaScript · TypeScript · React · Next.js · Vite · Three.js',
        '<span class="w">Backend</span>    Node.js · Express · Supabase · PostgreSQL · MongoDB · Prisma · Python',
        '<span class="w">AI / ML</span>    Gemini · Claude · OpenAI · TensorFlow · MediaPipe · OpenCV',
        '<span class="w">Mobile</span>     Capacitor · PWA · Leaflet · MapLibre · Web Speech',
        '<span class="w">DevOps</span>     Vercel · Cloudflare · Docker · Tailscale · PowerShell'],
      neofetch: () => ['<span class="u">     ██╗██╗     </span>  <span class="u">joelito</span>@<span class="u">cebu</span>',
        '<span class="u">     ██║██║     </span>  ----------------',
        '<span class="u">     ██║██║     </span>  <span class="w">OS</span>: Joelito OS 21.0 (Curiosity)',
        '<span class="u">██   ██║██║     </span>  <span class="w">Host</span>: ACLC College of Mandaue',
        '<span class="u">╚█████╔╝███████╗</span>  <span class="w">Uptime</span>: 21 years',
        '<span class="u"> ╚════╝ ╚══════╝</span>  <span class="w">Packages</span>: 8 projects, 40+ tools',
        '                  <span class="w">Shell</span>: learning-by-building',
        '                  <span class="w">Location</span>: Cebu, Philippines (GMT+8)',
        '                  <span class="w">Status</span>: <span class="g">open to internships</span>'],
      contact: () => [`<span class="w">email</span>   <a href="mailto:${EMAIL}">${EMAIL}</a>`, `<span class="w">github</span>  <a href="${GH}" target="_blank" rel="noopener">github.com/123jols</a>`, '<span class="d">or type</span> <span class="y">mail</span> <span class="d">to open a new message</span>'],
      mail: () => { openApp('mail'); return ['opening Mail…']; },
      github: () => { window.open(GH, '_blank', 'noopener'); return ['opening github.com/123jols…']; },
      date: () => { const t = cebu(); return [t.toUTCString().replace('GMT', 'GMT+8 (Cebu)')]; },
      theme: () => { act('theme'); return ['theme toggled ✨']; },
      clear: () => { $$('.ln', term).forEach(n => n.remove()); return []; },
      exit: () => { closeWin(w); return []; },
      'sudo hire-me': () => { setTimeout(() => { const m = openApp('mail'); $('#mSub', m).value = 'Internship opportunity'; }, 900); return ['[sudo] password for recruiter: ********', '<span class="g">✔ access granted.</span> opening a message to Joelito…']; }
    };
    CMDS.ls = CMDS.projects;
    const run = raw => {
      const cmd = raw.trim(); line(`${PROMPT} ${esc(cmd)}`);
      if (!cmd) return;
      hist.push(cmd); hi = hist.length;
      const [c, ...rest] = cmd.split(/\s+/), arg = rest.join(' ').toLowerCase();
      if (c === 'echo') return line(esc(rest.join(' ')));
      if (c === 'open') {
        if (/^(portfolio|site|website|safari|chrome|browser)$/.test(arg)) { openApp('portfolio'); return line('opening Safari…'); }
        const n = parseInt(arg, 10), i = n ? n - 1 : P.findIndex(p => p.n.toLowerCase().startsWith(arg));
        if (P[i]) { openApp('projects', { proj: i }); return line(`opening <span class="w">${esc(P[i].n)}</span>…`); }
        return line('<span class="d">usage: open &lt;number | name | portfolio&gt;</span>');
      }
      const f = CMDS[cmd.toLowerCase()] || CMDS[c.toLowerCase()];
      if (f) f().forEach(line); else line(`zsh: command not found: ${esc(c)} <span class="d">— type</span> <span class="y">help</span>`);
      term.scrollTop = term.scrollHeight;
    };
    inp.addEventListener('keydown', e => {
      if (e.key === 'Enter') { run(inp.value); inp.value = ''; term.scrollTop = term.scrollHeight; }
      else if (e.key === 'ArrowUp') { if (hi > 0) inp.value = hist[--hi]; e.preventDefault(); }
      else if (e.key === 'ArrowDown') { inp.value = hi < hist.length - 1 ? hist[++hi] : (hi = hist.length, ''); e.preventDefault(); }
      else if (e.key === 'Tab') { e.preventDefault(); const m = Object.keys(CMDS).concat('open', 'echo').find(k => k.startsWith(inp.value)); if (m) inp.value = m; }
      else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); CMDS.clear(); }
    });
    ['Last login: today on console', '<span class="w">Welcome to Joelito OS</span> — type <span class="y">help</span> to see what I can do.', ''].forEach(line);
    w._focus = () => setTimeout(() => inp.focus(), 60);
  };
  AFTER.terminal = w => w._focus();

  // ---------- app: mail ----------
  INIT.mail = w => {
    const f = $('form', w);
    f.addEventListener('submit', e => {
      e.preventDefault();
      const d = new FormData(f), body = `${d.get('body')}\n\n— ${d.get('name')}`;
      location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(d.get('subject'))}&body=${encodeURIComponent(body)}`;
      toast('Message ready ✉️', 'Your email app should open with the message filled in.');
    });
  };
  AFTER.mail = w => setTimeout(() => $('#mName', w).focus(), 80);

  // ---------- actions (menus, dock, icons, terminal all go through here) ----------
  function toast(t, b) {
    $('#toastT').textContent = t; $('#toastB').textContent = b;
    const el = $('#toast'); el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 5200);
  }
  const WALLS = ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8', 'w9'], WNAMES = ['Crimson', 'Blush', 'Midnight', 'Silk', 'Blueprint', 'Sunset', 'Blood Moon', 'Itachi', 'Keyblade'];
  let wallI = Math.max(0, WALLS.indexOf((() => { try { return localStorage.osWall; } catch (e) { } })() || 'w1'));
  $('#wps').innerHTML = WALLS.map((w, i) => `<button class="wpb" data-act="wall:${i}"><span class="sw"><span class="wall ${w}"></span></span>${WNAMES[i]}</button>`).join('');
  function setWall(i) {
    wallI = (i + WALLS.length) % WALLS.length;
    $('#wall').className = 'wall ' + WALLS[wallI];
    $$('.wpb').forEach((b, n) => b.classList.toggle('on', n === wallI));
    try { localStorage.osWall = WALLS[wallI]; } catch (e) { }
  }
  setWall(wallI);
  function act(a) {
    closeMenus();
    const [k, v] = a.split(/:(.*)/s);
    if (k === 'open') return openApp(v);
    if (k === 'proj') return openApp('projects', { proj: +v });
    if (k === 'page') return openApp('portfolio', { hash: v });
    if (k === 'theme') return setTheme(!document.documentElement.classList.contains('dark'), true);
    if (k === 'wall') { setWall(v ? +v : wallI + 1); if (!v) toast('Wallpaper: ' + WNAMES[wallI], 'Pick any wallpaper from the Wallpaper menu.'); return; }
    if (k === 'copy') { navigator.clipboard && navigator.clipboard.writeText(EMAIL); return toast('Email copied 📋', EMAIL); }
    if (k === 'lock') return lock(true);
    if (k === 'desk') return window.__stepAway();
    if (k === 'spot') return openSpot();
    if (k === 'tip') return toast('Tips', 'Double-click icons · drag title bars · double-click a title bar to zoom · Ctrl K to search · right-click the desktop.');
    if (k === 'closeTop') { const t = topWin(); return t && closeWin(t); }
    if (k === 'closeAll') return Object.values(wins).forEach(closeWin);
  }
  scr.addEventListener('click', e => {
    const a = e.target.closest('[data-act]'); if (a && !a.closest('.win form')) { e.preventDefault(); act(a.dataset.act); return; }
    const d = e.target.closest('.dk[data-app]'); if (d) return openApp(d.dataset.app);
  });

  // menu bar menus: click to open, hover to switch while one is open
  const menus = $$('.mm');
  function closeMenus() { menus.forEach(m => m.classList.remove('open')); }
  menus.forEach(m => {
    const b = m.firstElementChild;
    b.addEventListener('click', e => { e.stopPropagation(); const o = m.classList.contains('open'); closeMenus(); if (!o) m.classList.add('open'); });
    b.addEventListener('mouseenter', () => { if (menus.some(x => x.classList.contains('open')) && !m.classList.contains('open')) { closeMenus(); m.classList.add('open'); } });
  });
  document.addEventListener('click', e => { if (!e.target.closest('.mm')) closeMenus(); if (!e.target.closest('.ctx')) $('#ctx').classList.remove('on'); });

  // desktop icons: click selects, double-click (or tap on phones) opens
  $('#icons').addEventListener('click', e => {
    const i = e.target.closest('.dicon'); $$('.dicon').forEach(x => x.classList.toggle('sel', x === i));
    if (i && i.dataset.app && (isPhone() || e.detail >= 2)) openApp(i.dataset.app);
  });
  desk.addEventListener('pointerdown', e => { if (e.target === desk) $$('.dicon').forEach(x => x.classList.remove('sel')); });
  desk.addEventListener('contextmenu', e => {
    if (e.target.closest('.win')) return;
    e.preventDefault(); const r = scr.getBoundingClientRect(), c = $('#ctx');
    c.style.left = Math.min(e.clientX - r.left, r.width - 220) + 'px'; c.style.top = Math.min(e.clientY - r.top, r.height - 160) + 'px'; c.classList.add('on');
  });

  // dock magnification
  const dock = $('#dock'), dks = $$('.dk', dock);
  const baseSize = () => Math.round(Math.min(54, Math.max(42, scr.clientWidth * .036)));
  const setBase = () => { const b = baseSize(); dks.forEach(d => { d.style.width = d.style.height = b + 'px'; }); scr.style.setProperty('--dockH', (b + 30) + 'px'); };
  dock.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || reduce) return;
    const b = baseSize();
    dks.forEach(d => { const r = d.getBoundingClientRect(), dist = Math.abs(e.clientX - (r.left + r.width / 2)), s = Math.max(0, 1 - dist / 150); d.style.width = d.style.height = (b + b * .55 * s) + 'px'; });
  });
  dock.addEventListener('pointerleave', setBase);
  addEventListener('resize', setBase); setBase();

  // spotlight search
  const spot = $('#spot'), sq = $('#sq'), sres = $('#sres');
  const ITEMS = [
    ...Object.entries(APPS).map(([id, a]) => ({ n: a.name, k: 'App', ic: { portfolio: 'port', projects: 'proj', terminal: 'term', mail: 'mail', about: 'about' }[id], cls: { portfolio: 'a-port', projects: 'a-proj', terminal: 'a-term', mail: 'a-mail', about: 'a-about' }[id], go: () => openApp(id) })),
    ...P.map((p, i) => ({ n: p.n, k: p.c, img: p.img[0], go: () => openApp('projects', { proj: i }) })),
    ...[['About me', '#about'], ['Journey', '#experience'], ['Skills', '#skills'], ['Projects on the website', '#work'], ['Contact', '#contact']].map(([n, h]) => ({ n, k: 'Website section', ic: 'port', cls: 'a-port', go: () => act('page:' + h) })),
    { n: 'Toggle dark mode', k: 'Action', ic: 'theme', cls: 'a-theme', go: () => act('theme') },
    { n: 'GitHub', k: 'Link', ic: 'gh', cls: 'a-gh', go: () => window.open(GH, '_blank', 'noopener') },
    { n: 'TransitGo live app', k: 'Link', ic: 'tg', cls: 'a-tg', go: () => window.open('https://transitgo-ashy.vercel.app', '_blank', 'noopener') },
    { n: 'Classic website', k: 'Link', ic: 'web', cls: 'a-web', go: () => { location.href = 'site.html'; } }
  ];
  let sSel = 0, sList = [];
  const renderSpot = () => {
    const q = sq.value.trim().toLowerCase();
    sList = q ? ITEMS.filter(i => (i.n + ' ' + i.k).toLowerCase().includes(q)).slice(0, 8) : ITEMS.slice(0, 6);
    sSel = Math.min(sSel, Math.max(0, sList.length - 1));
    sres.innerHTML = sList.map((i, n) => `<button class="sr ${n === sSel ? 'on' : ''}" data-n="${n}">${i.img ? `<img src="${i.img}" alt="">` : `<span class="ap ${i.cls || 'a-proj'}">${ICO[i.ic] || ''}</span>`}<span>${esc(i.n)}</span><small>${esc(i.k)}</small></button>`).join('');
  };
  function openSpot() { spot.classList.add('on'); sq.value = ''; sSel = 0; renderSpot(); setTimeout(() => sq.focus(), 20); }
  const closeSpot = () => spot.classList.remove('on');
  sq.addEventListener('input', () => { sSel = 0; renderSpot(); });
  sq.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { sSel = Math.min(sSel + 1, sList.length - 1); renderSpot(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { sSel = Math.max(sSel - 1, 0); renderSpot(); e.preventDefault(); }
    else if (e.key === 'Enter' && sList[sSel]) { closeSpot(); sList[sSel].go(); }
  });
  sres.addEventListener('click', e => { const b = e.target.closest('.sr'); if (b) { closeSpot(); sList[+b.dataset.n].go(); } });
  spot.addEventListener('pointerdown', e => { if (e.target === spot) closeSpot(); });

  // keyboard shortcuts
  addEventListener('keydown', e => {
    if ($('#lock').classList.contains('out') === false) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); spot.classList.contains('on') ? closeSpot() : openSpot(); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') { e.preventDefault(); act('theme'); }
    else if (e.key === 'Escape') { if (spot.classList.contains('on')) closeSpot(); else if (menus.some(m => m.classList.contains('open'))) closeMenus(); else { const t = topWin(); if (t && t.dataset.id !== 'terminal') closeWin(t); } }
  });

  // close buttons on popups
  $('#toastX').onclick = e => { e.stopPropagation(); $('#toast').classList.remove('on'); };
  $('#ctxX').onclick = e => { e.stopPropagation(); $('#ctx').classList.remove('on'); };
  $('#spotX').onclick = e => { e.stopPropagation(); spot.classList.remove('on'); };

  // ---------- lock screen ----------
  const lk = $('#lock');
  let unlocked = false;
  function unlock() {
    if (lk.classList.contains('out')) return;
    lk.classList.add('out');
    if (!unlocked) { unlocked = true; setTimeout(() => toast('Welcome to Joelito OS 👋', isPhone() ? 'Tap Safari to see my portfolio, or try Terminal and type “help”.' : 'Open Safari in the dock to see my portfolio, or try Terminal → type “help”.'), 1300); }
  }
  function lock() { lk.classList.remove('out'); setTimeout(() => lk.focus(), 50); }
  lk.addEventListener('click', unlock);
  addEventListener('keydown', e => { if (!lk.classList.contains('out')) { e.preventDefault(); isFull() ? unlock() : enter(); } });

  // ---------- boot + desk contract (see docs/ARCHITECTURE.md) ----------
  const boot = $('#boot');
  const isFull = () => document.body.classList.contains('full');
  const enter = () => window.__desk.enter();
  function startBoot() {
    boot.classList.remove('done');
    const b = $('.bbar i', boot); b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
    clearTimeout(startBoot.t); startBoot.t = setTimeout(() => boot.classList.add('done'), 2100);
  }
  window.__stepAway = () => window.__desk.leave();
  addEventListener('desk:entered', () => { boot.classList.add('done'); setBase(); setTimeout(unlock, 350); });
  addEventListener('desk:left', () => lock());
  window.__os = { scr, startBoot };
  startBoot();
})();
