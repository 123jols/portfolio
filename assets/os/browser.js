// The browser window: the classic site and the live demos, with tabs. Talks to site.html through __joelitoOS.
(() => {
  const { $, esc, apps, wm, I, isPhone } = JOS, D = window.PORTFOLIO;
  const SITE = 'site.html', isSite = u => /^site\.html/.test(u || '');
  const PATH = { home: '', work: '/work', building: '/building', more: '/more', films: '/films', about: '/about', experience: '/experience', skills: '/toolbox', contact: '/contact' };
  const PLACES = () => [{ name: 'Portfolio', url: SITE, img: D.person.photo }, ...D.projects.filter(p => p.demoUrl).map(p => ({ name: p.name, url: p.demoUrl, p }))];
  const label = u => isSite(u) ? 'joelito.portfolio' : u.replace(/^https?:\/\//, '').replace(/\/$/, '');

  const line = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

  // Leave the OS for the full page, with the same transition everywhere.
  JOS.goSite = (q = '', hash = '') => {
    if (document.body.classList.contains('leaving')) return;
    const url = `${SITE}?from=os${q ? '&' + q : ''}${hash}`;
    if (JOS.calm()) { location.href = url; return; }
    document.body.classList.add('leaving'); setTimeout(() => { location.href = url; }, 620);
  };
  addEventListener('pageshow', e => { if (e.persisted) document.body.classList.remove('leaving'); });

  apps.portfolio = {
    name: 'Portfolio', w: 1280, h: 860,
    menu: [{ label: 'New tab', run: w => w._new() }, { label: 'Reload', run: w => w._nav('reload') }, { label: 'Home page', run: w => w._nav('home') }, { label: 'Leave the desktop and open the full site', act: 'site' }],
    state: w => w._state(),
    init(b, w) {
      $('.ttl', w).insertAdjacentHTML('afterend', `<div class="tabs"><div class="tablist" role="tablist" aria-label="Tabs"></div><button class="tbb" data-new aria-label="New tab">${line('<path d="M12 6v12M6 12h12"/>')}</button></div>`);
      b.innerHTML = `<div class="bar"><button class="tbb" data-n="back" aria-label="Back">${I.ui.back}</button><button class="tbb" data-n="fwd" aria-label="Forward">${I.ui.next}</button><button class="tbb" data-n="reload" aria-label="Reload">${I.ui.reload}</button><button class="tbb" data-n="home" aria-label="Home page">${I.ui.home}</button>
        <form role="search"><span class="fav" aria-hidden="true"></span><input role="combobox" aria-expanded="false" aria-controls="omSug" aria-autocomplete="list" aria-label="Address or project name" placeholder="Type a project or a section" autocomplete="off" spellcheck="false"><div class="om" id="omSug" role="listbox" aria-label="Suggestions" hidden></div></form><button class="btn quiet" data-n="full"></button><i class="prog"></i></div><div class="pages"></div>`;
      const strip = $('.tablist', w), pages = $('.pages', b), omni = $('input', b), om = $('.om', b), prog = $('.prog', b), tabs = []; let cur, n = 0, hits = [], at = -1;
      const now = t => t.hist[t.at], placeOf = u => u && PLACES().find(x => u.startsWith(x.url));
      const inside = t => { try { return t.f.contentWindow.location; } catch (e) { return null; } }; // null for the live demos, which live on other sites
      const sub = t => { const l = isSite(now(t)) && inside(t); return !!l && (/[?&]project=/.test(l.search) || !!t.path); };
      const ico = u => { const x = placeOf(u); return x ? `<img src="${esc(x.p ? x.p.coverImage.small : x.img)}" alt="">` : line('<circle cx="12" cy="12" r="7.500"/><path d="M4.500 12h15M12 4.500c2.200 2 3.300 4.500 3.300 7.500s-1.100 5.500-3.300 7.500c-2.200-2-3.300-4.500-3.300-7.500S9.800 6.500 12 4.500z"/>'); };
      const paint = () => {
        const u = now(cur), site = isSite(u);
        tabs.forEach(t => { const on = t === cur, k = $('button', t.el); t.el.classList.toggle('on', on); k.setAttribute('aria-selected', on); k.tabIndex = on ? 0 : -1; const h = `${ico(now(t))}<span>${esc(t.title)}</span>`; if (t._h !== h) k.innerHTML = t._h = h; t.page.hidden = !on; });
        if (document.activeElement !== omni) omni.value = u ? label(u.split(/[?#]/)[0]) + (site ? cur.path : '') : '';
        $('.fav', b).innerHTML = u ? line('<rect x="6.500" y="10.500" width="11" height="8.500" rx="1.500"/><path d="M9 10.500V8.300a3 3 0 0 1 6 0v2.200"/>') : I.ui.search;
        $('[data-n=back]', b).disabled = !cur.at && !sub(cur); $('[data-n=fwd]', b).disabled = cur.at >= cur.hist.length - 1; $('[data-n=reload]', b).disabled = !u;
        const f = $('[data-n=full]', b); f.hidden = !u; f.innerHTML = `<span>${site ? 'Open full page' : 'Open in a new tab'}</span>${I.ui.out}`; f.setAttribute('aria-label', site ? 'Open full page' : 'Open in a new tab'); wm.setTitle(w, cur.title);
      };
      function render(t) { // draw the page the tab's history points at
        const url = now(t), pl = placeOf(url); t.path = ''; t.title = !url ? 'Home' : pl ? pl.name : label(url); t.page.textContent = ''; t.f = null;
        if (!url) { t.page.innerHTML = start(); if (t === cur) prog.className = 'prog'; return paint(); }
        const f = t.f = document.createElement('iframe'); f.title = t.title; f.allow = 'camera; microphone; xr-spatial-tracking; fullscreen'; f.src = url;
        if (t === cur) prog.className = 'prog go'; f.addEventListener('load', () => { if (t === cur) { prog.className = 'prog done'; paint(); } }); t.page.appendChild(f); paint();
      }
      function load(t, url) { t.hist = [...t.hist.slice(0, t.at + 1), url]; t.at = t.hist.length - 1; render(t); }
      const start = () => `<div class="start"><section class="sp"><button data-u="${SITE}" class="spm"><img src="${esc(D.person.photo)}" alt=""><span><b>${esc(D.person.name)}</b><small>The classic portfolio</small></span></button><nav aria-label="Portfolio sections">${[['work', 'Projects'], ['films', 'Films'], ['skills', 'Toolbox'], ['experience', 'Experience'], ['contact', 'Contact']].map(([k, t]) => `<button data-u="${SITE}#${k}">${t}</button>`).join('')}</nav></section>
        <h3>Live projects</h3><div class="sl">${PLACES().slice(1).map(x => `<button data-u="${esc(x.url)}">${JOS.thumb(x.p)}<b>${esc(x.name)}</b><small>${esc(label(x.url))}</small></button>`).join('')}</div>
        <h3>Public code</h3><div class="sc">${D.projects.filter(p => p.githubUrl && p.visibility !== 'private').map(p => JOS.ext(p.githubUrl, label(p.githubUrl).replace('github.com/', ''), 'lk')).join('')}</div></div>`;
      function tab(url = null) {
        const t = { hist: [url], at: 0, path: '', id: ++n }; t.el = document.createElement('div'); t.el.className = 'tab';
        t.el.innerHTML = `<button role="tab" id="tab-${n}" aria-controls="pg-${n}"></button><button class="tbb" aria-label="Close tab">${I.ui.close}</button>`;
        t.page = document.createElement('div'); t.page.className = 'page'; t.page.id = 'pg-' + n; t.page.setAttribute('role', 'tabpanel'); t.page.setAttribute('aria-labelledby', 'tab-' + n);
        const shut = () => { const i = tabs.indexOf(t); if (tabs.length === 1) return wm.close(w); tabs.splice(i, 1); t.el.remove(); t.page.remove(); if (cur === t) cur = tabs[Math.max(0, i - 1)]; paint(); $('.on button', strip).focus(); };
        $('.tbb', t.el).onclick = shut; $('button', t.el).onclick = () => { cur = t; prog.className = 'prog'; paint(); }; t.el.addEventListener('auxclick', e => { if (e.button === 1) shut(); });
        strip.appendChild(t.el); pages.appendChild(t.page); tabs.push(t); cur = t; render(t); t.el.scrollIntoView && (strip.scrollLeft = strip.scrollWidth); return t;
      }
      strip.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; cur = tabs[(tabs.indexOf(cur) + d + tabs.length) % tabs.length]; paint(); $('.on button', strip).focus(); });
      const NAV = {
        back() { // a case study or a section of the portfolio closes first
          const l = isSite(now(cur)) && inside(cur); if (l && /[?&]project=/.test(l.search)) return l.replace(SITE + '#work'); if (l && cur.path && !cur.at) return l.replace('#home');
          if (cur.at) { cur.at--; render(cur); }
        },
        fwd() { if (cur.at < cur.hist.length - 1) { cur.at++; render(cur); } }, reload() { if (now(cur)) render(cur); }, home() { if (now(cur)) load(cur, null); },
        full() { const u = now(cur); if (!isSite(u)) return window.open(u, '_blank', 'noopener'); const l = inside(cur); JOS.goSite(l ? (l.search.match(/project=[^&]+/) || [''])[0] : '', l ? l.hash : ''); }
      };
      const SECTION = { building: 'Currently building', work: 'Projects', films: 'Films', more: 'More projects', about: 'About me', experience: 'Experience', skills: 'My toolbox', contact: 'Contact' };
      const INDEX = () => [...PLACES().map(x => ({ t: x.name, d: x.p ? 'Live site' : 'Classic portfolio', u: x.url })), ...Object.entries(SECTION).map(([k, t]) => ({ t, d: 'Section', u: SITE + '#' + k, k: PATH[k] })), ...D.projects.map(p => ({ t: p.name, d: 'Case study', u: `${SITE}?project=${p.slug}` }))];
      const find = q => { const l = q.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/$/, ''); if (!l) return []; const s = x => x.t.toLowerCase().startsWith(l) ? 0 : label(x.u) === l || x.k && ('joelito.portfolio' + x.k === l || x.k === '/' + l || x.k === l) ? 0 : x.t.toLowerCase().includes(l) ? 1 : 9; return INDEX().map(x => [s(x), x]).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0]).map(x => x[1]).slice(0, 7); };
      function suggest(open) {
        hits = open ? find(omni.value) : []; if (at >= hits.length) at = -1; om.hidden = !hits.length; omni.setAttribute('aria-expanded', !!hits.length);
        om.innerHTML = hits.map((x, i) => `<div role="option" id="om${i}" data-i="${i}" aria-selected="${i === at}"><b>${esc(x.t)}</b><small>${esc(x.d)}</small></div>`).join(''); at >= 0 ? omni.setAttribute('aria-activedescendant', 'om' + at) : omni.removeAttribute('aria-activedescendant');
      }
      function go(q) {
        q = q.trim(); if (!q) return; if (/^joelito\.portfolio$/i.test(q.replace(/\/$/, ''))) return load(cur, SITE);
        const hit = hits[at] || find(q)[0]; if (hit) return load(cur, hit.u);
        if (/^(https?:\/\/)?[^\s/]+\.[a-z]{2,}(\/\S*)?$/i.test(q)) return window.open(/^https?:/i.test(q) ? q : 'https://' + q, '_blank', 'noopener');
        JOS.toast('No page by that name', 'Try a project, or a section such as toolbox or contact.');
      }
      $('form', b).addEventListener('submit', e => { e.preventDefault(); go(omni.value); at = -1; suggest(false); omni.blur(); paint(); });
      omni.addEventListener('focus', () => omni.select()); omni.addEventListener('blur', () => { suggest(false); paint(); }); omni.addEventListener('input', () => { at = -1; suggest(true); });
      omni.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d && hits.length) { e.preventDefault(); at = (at + d + hits.length + (at < 0 && d < 0 ? 1 : 0)) % hits.length; suggest(true); } else if (e.key === 'Escape') { e.stopPropagation(); omni.value = ''; omni.blur(); } });
      om.addEventListener('pointerdown', e => { const o = e.target.closest('[data-i]'); if (!o) return; e.preventDefault(); const u = hits[o.dataset.i].u; omni.blur(); load(cur, u); });
      $('[data-new]', w).onclick = w._new = () => { tab(); omni.focus(); };
      pages.addEventListener('click', e => { const u = e.target.closest('[data-u]'); if (u) load(cur, u.dataset.u); });
      b.addEventListener('click', e => { const k = e.target.closest('[data-n]'); if (k) NAV[k.dataset.n](); }); w._nav = k => NAV[k]();
      w._go = url => {
        const t = tabs.find(x => isSite(now(x))); if (!t) return tab(url); cur = t; paint();
        const l = inside(t); if (l && l.href !== 'about:blank' && /#/.test(url) && !/\?/.test(url) && !/project=/.test(l.search)) { l.hash = url.split('#')[1]; return; } load(t, url);
      };
      w._section = id => { const t = tabs.find(x => isSite(now(x))); if (t) { t.path = PATH[id] || ''; t === cur && paint(); } };
      w._theme = d => tabs.forEach(t => { if (isSite(now(t))) try { t.f.contentDocument.documentElement.classList.toggle('dark', d); } catch (e) { } });
      w._state = () => ({ tabs: tabs.slice(0, 6).map(now), tab: Math.min(tabs.indexOf(cur), 5) });
      const mine = u => u === null || typeof u === 'string' && (/^site\.html([?#][\w=&#-]*)?$/.test(u) || PLACES().some(x => x.url === u)); // a saved session may only reopen my own pages
      w._load = o => { const l = o.tabs.filter(mine); if (!l.length) return false; tabs.splice(0).forEach(t => { t.el.remove(); t.page.remove(); }); l.forEach(u => tab(u)); cur = tabs[o.tab] || tabs[0]; paint(); return true; };
    },
    show(w, o) { if (Array.isArray(o.tabs) && w._load(o)) return; const u = SITE + (o.q ? '?' + o.q : '') + (o.hash || ''); if (o.q || o.hash || !$('.tab', w)) w._go(u); }
  };
  window.__joelitoOS = {
    act: a => JOS.act(a), theme: d => JOS.setTheme(d, false),
    section: id => { const w = wm.wins.portfolio; w && w._section(id); }
  };
})();
