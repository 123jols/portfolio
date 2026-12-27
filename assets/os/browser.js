// The browser window: the classic site and the live demos, with tabs. Talks to site.html through __joelitoOS.
(() => {
  const { $, $$, esc, apps, wm, I, isPhone } = JOS, D = window.PORTFOLIO;
  const SITE = 'site.html', isSite = u => /^site\.html/.test(u || '');
  const PATH = { home: '', work: '/work', building: '/building', more: '/more', about: '/about', experience: '/experience', skills: '/tools', contact: '/contact' };
  const PLACES = () => [{ name: 'Portfolio', url: SITE, img: D.person.photo }, ...D.projects.filter(p => p.demoUrl).map(p => ({ name: p.name, url: p.demoUrl, p }))];
  const label = u => isSite(u) ? 'joelito.portfolio' : u.replace(/^https?:\/\//, '').replace(/\/$/, '');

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
    init(b, w) {
      $('.ttl', w).insertAdjacentHTML('afterend', `<div class="tabs"><div class="tablist" role="tablist" aria-label="Tabs"></div><button class="tbb" data-new aria-label="New tab">+</button></div>`);
      b.innerHTML = `<div class="bar"><button class="tbb" data-n="back" aria-label="Back">${I.ui.back}</button><button class="tbb" data-n="reload" aria-label="Reload">${I.ui.reload}</button><button class="tbb" data-n="home" aria-label="Portfolio home">${I.ui.home}</button>
        <form><input aria-label="Address or project name" placeholder="Type a project name or section" autocomplete="off" spellcheck="false"></form><button class="btn" data-n="full">Open full page${I.ui.out}</button><i class="prog"></i></div><div class="pages"></div>`;
      const strip = $('.tablist', w), pages = $('.pages', b), omni = $('input', b), prog = $('.prog', b), tabs = []; let cur, n = 0;
      const paint = () => {
        tabs.forEach(t => { const on = t === cur; t.el.classList.toggle('on', on); $('button', t.el).setAttribute('aria-selected', on); $('button', t.el).tabIndex = on ? 0 : -1; $('button', t.el).textContent = t.title; t.page.hidden = !on; });
        if (document.activeElement !== omni) omni.value = cur.url ? label(cur.url.split(/[?#]/)[0]) + (isSite(cur.url) ? cur.path : '') : '';
        $('[data-n=back]', b).disabled = !cur.url; $('[data-n=full]', b).disabled = !cur.url; $('.ttl', w).textContent = cur.title;
      };
      function load(t, url, push = true) {
        if (push && t.url) t.past.push(t.url);
        t.url = url; t.path = ''; const pl = PLACES().find(x => url.startsWith(x.url)); t.title = pl ? pl.name : label(url);
        t.page.textContent = ''; const f = t.f = document.createElement('iframe');
        f.title = t.title; f.allow = 'camera; microphone; xr-spatial-tracking; fullscreen'; f.src = url;
        prog.className = 'prog go'; f.addEventListener('load', () => { prog.className = 'prog done'; }); t.page.appendChild(f); paint();
      }
      function blank(t) {
        t.url = t.f = null; t.title = 'New tab';
        t.page.innerHTML = `<div class="start"><h3>Live sites</h3><div>${PLACES().map(x => `<button data-u="${esc(x.url)}">${x.p ? JOS.thumb(x.p) : `<span class="th"><img src="${esc(x.img)}" alt=""></span>`}<span>${esc(x.name)}</span></button>`).join('')}</div></div>`; paint();
      }
      function tab(url) {
        const t = { past: [], path: '', id: ++n }; t.el = document.createElement('div'); t.el.className = 'tab';
        t.el.innerHTML = `<button role="tab" id="tab-${n}" aria-controls="pg-${n}"></button><button class="tbb" aria-label="Close tab">${I.ui.close}</button>`;
        t.page = document.createElement('div'); t.page.className = 'page'; t.page.id = 'pg-' + n; t.page.setAttribute('role', 'tabpanel'); t.page.setAttribute('aria-labelledby', 'tab-' + n);
        $('.tbb', t.el).onclick = () => { const i = tabs.indexOf(t); tabs.splice(i, 1); t.el.remove(); t.page.remove(); if (!tabs.length) return wm.close(w); if (cur === t) cur = tabs[Math.max(0, i - 1)]; paint(); $('.on button', strip).focus(); };
        $('button', t.el).onclick = () => { cur = t; paint(); };
        strip.appendChild(t.el); pages.appendChild(t.page); tabs.push(t); cur = t; url ? load(t, url) : blank(t); return t;
      }
      strip.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; cur = tabs[(tabs.indexOf(cur) + d + tabs.length) % tabs.length]; paint(); $('.on button', strip).focus(); });
      function back() {
        if (isSite(cur.url)) { try { const l = cur.f.contentWindow.location; if (/[?&]project=/.test(l.search)) return l.replace(SITE + '#work'); if (cur.path && !cur.past.length) return l.replace('#home'); } catch (e) { } }
        const u = cur.past.pop(); u ? load(cur, u, false) : blank(cur);
      }
      function go(q) {
        q = q.trim(); const l = q.toLowerCase(); if (!q) return;
        const sec = Object.keys(PATH).find(k => k === l.replace(/^.*\//, '') || PATH[k] === '/' + l.replace(/^.*\//, ''));
        if (/^joelito\.portfolio\/?$/.test(l)) return load(cur, SITE);
        if (sec) return load(cur, SITE + '#' + sec);
        const pl = PLACES().find(x => x.name.toLowerCase().startsWith(l) || label(x.url) === label(l)); if (pl) return load(cur, pl.url);
        const p = D.projects.find(x => x.name.toLowerCase().includes(l)); if (p) return load(cur, `${SITE}?project=${p.slug}`);
        if (/^(https?:\/\/)?[^\s/]+\.[a-z]{2,}(\/\S*)?$/i.test(q)) return window.open(/^https?:/i.test(q) ? q : 'https://' + q, '_blank', 'noopener');
        JOS.toast('No page by that name', 'Try a project, or a section such as tools or contact.');
      }
      $('form', b).addEventListener('submit', e => { e.preventDefault(); go(omni.value); omni.blur(); });
      omni.addEventListener('focus', () => omni.select()); omni.addEventListener('blur', paint);
      $('[data-new]', w).onclick = () => { tab(); $('.start button', cur.page).focus(); };
      pages.addEventListener('click', e => { const u = e.target.closest('[data-u]'); if (u) load(cur, u.dataset.u); });
      b.addEventListener('click', e => {
        const k = (e.target.closest('[data-n]') || { dataset: {} }).dataset.n; if (!k) return;
        if (k === 'back') back(); if (k === 'home') load(cur, SITE); if (k === 'reload' && cur.url) load(cur, cur.url, false);
        if (k === 'full') { if (!isSite(cur.url)) return window.open(cur.url, '_blank', 'noopener'); let s = '', h = ''; try { const l = cur.f.contentWindow.location; s = (l.search.match(/project=[^&]+/) || [''])[0]; h = l.hash; } catch (x) { } JOS.goSite(s, h); }
      });
      w._go = url => {
        const t = tabs.find(x => isSite(x.url)); if (!t) return tab(url); cur = t; paint();
        try { const l = t.f.contentWindow.location; if (/#/.test(url) && !/\?/.test(url) && !/project=/.test(l.search)) { l.hash = url.split('#')[1]; return; } } catch (e) { } load(t, url);
      };
      w._section = id => { const t = tabs.find(x => isSite(x.url)); if (t) { t.path = PATH[id] || ''; t === cur && paint(); } };
      w._theme = d => tabs.forEach(t => { if (isSite(t.url)) try { t.f.contentDocument.documentElement.classList.toggle('dark', d); } catch (e) { } });
    },
    show(w, o) { const u = SITE + (o.q ? '?' + o.q : '') + (o.hash || ''); if (o.q || o.hash || !$('.tab', w)) w._go(u); }
  };
  window.__joelitoOS = {
    act: a => JOS.act(a), theme: d => JOS.setTheme(d, false),
    section: id => { const w = wm.wins.portfolio; w && w._section(id); }
  };
})();
