// Classic portfolio. All project and tool content comes from assets/data.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const { projects: P, person } = window.PORTFOLIO, html = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const store = { get(s, k) { try { return s[k]; } catch (e) { } }, set(s, k, v) { try { s[k] = v; } catch (e) { } } };
  const link = p => `site.html?project=${p.slug}`;

  // ---------- images ----------
  const img = (s, { sizes = '100vw', eager, alt } = {}) => !s ? '' :
    `<img src="${esc(s.src)}"${s.small && s.small !== s.src ? ` srcset="${esc(s.small)} ${Math.min(800, s.w - 1)}w, ${esc(s.src)} ${s.w}w" sizes="${sizes}"` : ''} width="${s.w}" height="${s.h}" alt="${esc(alt ?? s.alt)}"${eager ? '' : ' loading="lazy"'} decoding="async">`;
  const shot = (s, o) => `<div class="shot">${img(s, o)}</div>`;
  const phone = (s, o) => `<div class="phone">${img(s, o)}</div>`;
  const shots = (p, kind) => (p.screenshots || []).filter(s => s.kind === kind);
  const wide = p => p.coverImage && p.coverImage.kind !== 'phone' ? p.coverImage : shots(p, 'desktop')[0] || shots(p, 'art')[0] || p.coverImage;
  const tone = p => p.tone ? `--pbg:${p.tone.bg};--pink:${p.tone.ink};--pacc:${p.tone.accent}` : '';

  // ---------- selected work: one composition per project ----------
  const title = p => `<h3 class="pname">${esc(p.name)}</h3>`;
  const copy = p => `<p class="pdesc">${esc(p.description)}</p><p class="pmeta"><span>${esc(p.category)}</span><span>${esc(p.year)}</span>${p.status ? `<span>${esc(p.status)}</span>` : ''}</p>`;
  const demo = p => p.demoUrl ? `<a class="link" href="${esc(p.demoUrl)}" target="_blank" rel="noopener">${esc(p.demoLabel || 'Open live site')}<span class="sr"> for ${esc(p.name)}, opens in a new tab</span></a>` : '';
  const acts = p => `<div class="pacts"><a class="link" data-case="${p.slug}" href="${link(p)}">Read case study<span class="sr">: ${esc(p.name)}</span></a>${demo(p)}</div>`;
  const cover = (p, inner, cls = '', st = '') => `<a class="cover ${cls}" ${st ? `style="${st}"` : ''} data-case="${p.slug}" href="${link(p)}" tabindex="-1" aria-hidden="true">${inner}</a>`;
  // streets, a coastline and one route, drawn like the app's own map
  const STREETS = '<svg class="streets" viewBox="0 0 500 660" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true"><path d="M392-10c-26 96 34 150 18 250s-62 150-34 250 60 120 40 190h100V-10z" fill="var(--pacc)" fill-opacity=".1"/><g stroke="var(--pacc)" stroke-opacity=".2" stroke-width="7"><path d="M-10 96 420 40M-10 236l418-44M-10 392l380-26M-10 540l400 10M70-10l44 690M196-10l30 690M318-10l-6 690"/></g><g stroke="var(--pacc)" stroke-opacity=".13" stroke-width="2.5"><path d="M-10 166l426-50M-10 312l410-32M-10 466l372 2M-10 606l410 8M22-10l40 690M134-10l38 690M258-10l12 690M360-10l-16 690"/></g><path d="M24 640c50-30 72-70 84-118s70-62 116-104 40-120 92-164 34-120 82-178" stroke="var(--pacc)" stroke-width="7" stroke-linecap="round"/><circle cx="24" cy="640" r="11" fill="var(--pbg)" stroke="var(--pacc)" stroke-width="6"/><circle cx="398" cy="76" r="12" fill="var(--pacc)"/></svg>';

  const LAYOUT = {
    forme: p => `<article class="pj w-forme toned rv" id="${p.id}" style="${tone(p)}"><div class="wrap grid"><div class="ptext">${title(p)}${copy(p)}${acts(p)}</div>${cover(p, shot(wide(p), { sizes: '(max-width:820px) 95vw, 68vw' }))}</div></article>`,
    signbridge: p => {
      const d = shots(p, 'desktop')[0], f = shots(p, 'phone');
      const art = d ? shot(d, { sizes: '(max-width:820px) 95vw, 58vw' }) + (f[0] ? phone(f[0], { sizes: '200px' }) : '') : f.slice(0, 2).map(s => phone(s, { sizes: '260px' })).join('');
      return `<article class="pj w-signbridge rv ${d ? '' : 'onlyph'}" id="${p.id}">${cover(p, `<div class="stage">${art}</div>`, 'toned', tone(p))}<div class="ptext">${title(p)}${copy(p)}${acts(p)}</div></article>`;
    },
    transitgo: p => `<article class="pj w-transitgo rv" id="${p.id}">${cover(p, `<div class="stage">${STREETS}${phone(shots(p, 'phone')[0] || p.coverImage, { sizes: '320px' })}</div>`, 'toned', tone(p))}<div class="ptext">${title(p)}${copy(p)}${acts(p)}</div></article>`,
    jyn: p => `<article class="pj w-jyn rv" id="${p.id}"><div class="wrap">${cover(p, shot(wide(p), { sizes: '96vw' }))}</div><div class="wrap grid ptext">${title(p)}<div class="pcopy">${copy(p)}</div>${acts(p)}</div></article>`,
    afterglow: p => `<article class="pj w-afterglow toned rv" id="${p.id}" style="${tone(p)}"><div class="wrap">${cover(p, shot(wide(p), { sizes: '(max-width:820px) 95vw, 1240px' }))}</div><div class="wrap"><div class="ptext">${title(p)}<div class="pcopy">${copy(p)}${acts(p)}</div></div></div></article>`
  };
  const feat = P.filter(p => p.featured).sort((a, b) => a.featured - b.featured);
  // a newly featured project without its own layout gets the wide one
  const draw = p => (LAYOUT[p.slug] || LAYOUT.jyn)(p);
  let out = '';
  for (let i = 0; i < feat.length; i++) {
    const pair = feat[i].slug === 'signbridge' && feat[i + 1]?.slug === 'transitgo';
    out += pair ? `<div class="wrap grid pair">${draw(feat[i])}${draw(feat[++i])}</div>` : draw(feat[i]);
  }
  $('#featured').innerHTML = out;

  // ---------- archive ----------
  const rest = P.filter(p => !p.featured), arch = $('#arch'), peek = $('#peek');
  $('#more').hidden = !rest.length;
  arch.innerHTML = rest.map(p => {
    const c = p.coverImage;
    return `<li id="${p.id}"><a class="grid" data-case="${p.slug}" href="${link(p)}">${c ? `<img class="thumb" src="${esc(c.small || c.src)}" width="${c.w}" height="${c.h}" alt="" loading="lazy">` : '<span class="thumb"></span>'}<span class="n">${esc(p.name)}</span><span class="d">${esc(p.description)}</span><span class="c">${esc(p.category)}</span><span class="y mono">${esc(p.year)}</span></a></li>`;
  }).join('');
  if (matchMedia('(hover: hover)').matches) {
    let cur = null;
    const show = (a, x, y) => {
      const p = P.find(q => q.slug === a.dataset.case), c = p.coverImage;
      if (!c) return peek.classList.remove('on');
      if (cur !== p) { cur = p; peek.style.background = p.tone?.bg || ''; peek.innerHTML = `<img class="${c.kind === 'phone' ? 'tall' : ''}" src="${esc(c.small || c.src)}" alt="">`; }
      const w = 340, h = 227;
      peek.style.transform = `translate(${Math.min(innerWidth - w - 16, Math.max(16, x))}px,${Math.min(innerHeight - h - 16, Math.max(80, y))}px)`;
      peek.classList.add('on');
    };
    arch.addEventListener('pointermove', e => { const a = e.target.closest('a'); if (a) show(a, e.clientX + 28, e.clientY - 250); });
    arch.addEventListener('pointerleave', () => peek.classList.remove('on'));
    arch.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) { const r = e.target.getBoundingClientRect(); show(e.target, r.left + r.width * .42, r.top - 240); } });
    arch.addEventListener('focusout', () => peek.classList.remove('on'));
    addEventListener('scroll', () => peek.classList.remove('on'), { passive: true });
  }

  // ---------- films ----------
  const F = window.PORTFOLIO.films || [];
  $('#films').hidden = !F.length;
  $('#flist').innerHTML = F.map(f => {
    const p = P.find(q => q.slug === f.project);
    return `<article class="film ${f.h > f.w ? 'tall' : ''}"><video controls playsinline preload="none" poster="${esc(f.poster)}" width="${f.w}" height="${f.h}" src="${esc(f.src)}" aria-label="${esc(f.title)}: ${esc(f.alt)}"></video>
      <div><h3>${esc(f.title)}</h3><p>${esc(f.text)}</p><p class="pmeta"><span>${esc(f.kind)}</span><span>${esc(f.length)}</span></p>${p ? `<a class="link" data-case="${p.slug}" href="${link(p)}">About ${esc(p.name)}</a>` : ''}</div></article>`;
  }).join('');
  // one film at a time
  $('#flist').addEventListener('play', e => $$('video', $('#flist')).forEach(v => v !== e.target && v.pause()), true);

  // ---------- currently building ----------
  window.ACTIVITY.watch(a => {
    $('#building').hidden = !a.items.length;
    $('#h-building').textContent = a.heading; $('#month').textContent = a.label;
    $('#blist').innerHTML = a.items.map(i => `<li><time class="mono" datetime="${esc(i.date)}">${esc(i.day)}</time><div><h3><a data-case="${i.project.slug}" href="${link(i.project)}">${esc(i.project.name)}</a></h3><p>${esc(i.note)}</p></div></li>`).join('');
  });

  // ---------- tools ----------
  const lum = c => { const n = parseInt((c || '#777777').slice(1), 16); return (.299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255)) / 255; };
  const tidx = $('#tidx'), cats = window.TOOLS.categories;
  const tool = t => `<li${t.core ? '' : ' class="x"'}><button class="tool" type="button" aria-pressed="false" data-tool="${esc(t.name)}" style="--i:url('${new URL(t.icon, document.baseURI)}');--brand:${t.color && lum(t.color) < .82 ? t.color : 'var(--ink)'};--brand-d:${t.color && lum(t.color) > .3 ? t.color : 'var(--ink)'}"><i></i>${esc(t.name)}</button></li>`;
  tidx.innerHTML = cats.map(c => {
    const core = c.tools.filter(t => t.core), extra = c.tools.filter(t => !t.core);
    return `<div class="tcat" data-extra="${extra.length}"><h3 class="tw">${extra.length ? `<button class="thead" type="button" aria-expanded="false" aria-controls="tm-${c.id}"><b>${esc(c.name)}</b><span></span></button>` : `<span class="thead"><b>${esc(c.name)}</b></span>`}</h3>
      <ul class="tset" id="tm-${c.id}">${[...core, ...extra].map(tool).join('')}</ul><div class="used" role="status"></div></div>`;
  }).join('') + '<button class="link tall" type="button" id="tall" aria-expanded="false"></button>';
  const tcats = $$('.tcat', tidx), total = cats.reduce((n, c) => n + c.tools.length, 0);
  const setCat = (el, o) => {
    if (!+el.dataset.extra) return;
    el.classList.toggle('open', o);
    const gone = !o && $('.x .tool[aria-pressed=true]', el); if (gone) { gone.setAttribute('aria-pressed', 'false'); $('.used', el).innerHTML = ''; }
    const b = $('.thead', el); b.setAttribute('aria-expanded', o); $('span', b).textContent = o ? 'Show fewer' : `${el.dataset.extra} more`;
  };
  const syncAll = () => { const o = tcats.every(c => !+c.dataset.extra || c.classList.contains('open')); $('#tall').textContent = o ? 'Show core tools only' : `View all ${total} tools`; $('#tall').setAttribute('aria-expanded', o); };
  tcats.forEach(c => setCat(c, false)); syncAll();
  const names = ps => ps.map(p => `<a data-case="${p.slug}" href="${link(p)}">${esc(p.name)}</a>`).join(', ').replace(/, ([^,]*)$/, ' and $1');
  tidx.addEventListener('click', e => {
    const h = e.target.closest('button.thead'), t = e.target.closest('.tool');
    if (h) { const c = h.closest('.tcat'); setCat(c, !c.classList.contains('open')); syncAll(); }
    else if (e.target.id === 'tall') { const o = e.target.getAttribute('aria-expanded') !== 'true'; tcats.forEach(c => setCat(c, o)); syncAll(); }
    else if (t) {
      const on = t.getAttribute('aria-pressed') !== 'true';
      $$('.tool', tidx).forEach(x => x.setAttribute('aria-pressed', on && x === t)); $$('.used', tidx).forEach(u => u.innerHTML = '');
      if (!on) return;
      const n = t.dataset.tool, u = window.TOOLS.usedIn(n);
      $('.used', t.closest('.tcat')).innerHTML = `<p>${u.length ? `${esc(n)} is used in ${names(u)}.` : `No project on this page is linked to ${esc(n)}.`}</p>`;
    }
  });

  // ---------- case studies ----------
  const box = $('#case'), order = [...feat, ...rest], baseTitle = document.title;
  let open = null, opener = null, pushed = false;
  const slugNow = () => new URLSearchParams(location.search).get('project');
  const paras = v => (Array.isArray(v) ? v : v ? [v] : []);
  const block = (h, v, list) => { const a = paras(v); return !a.length ? '' : `<section class="wrap grid cs"><h2>${h}</h2><div class="t">${list ? `<ul>${a.map(f => `<li>${f && f.title ? `<b>${esc(f.title)}</b>${esc(f.text || '')}` : esc(f)}</li>`).join('')}</ul>` : a.map(x => `<p>${esc(x)}</p>`).join('')}</div></section>`; };
  const fig = (s, inner) => `<figure>${inner}${s.caption ? `<figcaption>${esc(s.caption)}</figcaption>` : ''}</figure>`;
  // phones sit in a row; the rest go two across, with the first one full width when the count is odd
  const gallery = list => {
    const ph = list.filter(s => s.kind === 'phone'), d = list.filter(s => s.kind === 'desktop').concat(list.filter(s => s.kind === 'art'));
    if (!list.length) return '';
    return `<div class="wrap cgal">${d.length ? `<div class="wide">${d.map(s => fig(s, `<div class="shot">${img(s, { sizes: d.length > 1 ? '(max-width:820px) 95vw, 50vw' : '96vw' })}</div>`)).join('')}</div>` : ''}${ph.length ? `<div class="phones" ${ph.length > 1 ? 'tabindex="0" role="group" aria-label="Phone screenshots"' : ''}>${ph.map(s => fig(s, phone(s, { sizes: '290px' }))).join('')}</div>` : ''}</div>`;
  };
  function render(p) {
    const i = order.indexOf(p), prev = order[(i - 1 + order.length) % order.length], next = order[(i + 1) % order.length];
    const all = p.screenshots || [], c = p.coverImage || all[0];
    const lead = c && c.kind === 'phone' ? shots(p, 'phone').slice(0, 3) : c ? [c] : [];
    const left = all.filter(s => !lead.some(l => l.src === s.src));
    // two groups of images break up the text; phones always stay together
    const big = left.filter(s => s.kind !== 'phone'), ph = left.filter(s => s.kind === 'phone'), mid = Math.ceil(big.length / 2);
    const groups = big.length ? [big.slice(0, mid), [...big.slice(mid), ...ph]] : [ph, []];
    const leadHTML = !lead.length ? '' : `<div class="wrap ccover">${lead[0].kind === 'phone' ? `<div class="phones">${lead.map(s => phone(s, { eager: 1, sizes: '290px' })).join('')}</div>` : `<div class="shot ${lead[0].h > lead[0].w * 1.2 ? 'crop' : ''}">${img(lead[0], { eager: 1 })}</div>`}</div>`;
    const kind = { personal: 'Personal project', capstone: 'Capstone, built with a team', internship: 'Internship, built with a team', school: 'School project' }[p.projectType];
    const tools = [...(p.technologies || []), ...(p.alsoUses || [])];
    const code = p.githubUrl && p.visibility === 'public' ? `<a class="link" href="${esc(p.githubUrl)}" target="_blank" rel="noopener">View the code on GitHub</a>` : '';
    const fact = (k, v) => v ? `<dt>${k}</dt><dd>${esc(v)}</dd>` : '';
    box.innerHTML = `<div class="cbar"><div class="wrap"><button type="button" data-close><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12H5M11 6l-6 6 6 6"/></svg>All work</button><a data-step href="${link(prev)}" data-case="${prev.slug}" aria-label="Previous project: ${esc(prev.name)}">Previous</a><a data-step href="${link(next)}" data-case="${next.slug}" aria-label="Next project: ${esc(next.name)}">Next</a></div></div>
      <article><header class="toned" style="${tone(p)}"><div class="wrap grid chead"><h1 id="caseTitle" tabindex="-1">${esc(p.name)}</h1><p class="lede">${esc(p.description)}</p>
        <dl class="cfacts">${fact('Type', p.category)}${fact('Context', kind)}${fact('Year', p.year)}${fact('Status', p.status)}</dl></div>${leadHTML}</header>
      <div class="cbody">${block('Overview', p.longDescription)}${block('My part', p.role)}${block('The problem', p.problem)}${gallery(groups[0])}${block('Approach', p.approach)}${block('What it does', p.features, 1)}${gallery(groups[1])}${block('What was hard', p.challenges)}${block('Where it is now', p.progress)}
        ${tools.length ? `<section class="wrap grid cs"><h2>Built with</h2><p class="t tl">${tools.map(esc).join(', ')}</p></section>` : ''}
        <section class="wrap grid cs"><h2>Links</h2><div class="t"><div class="pacts" style="margin:0">${demo(p)}${code}</div>${!code ? `<p>The code for this project is private.</p>` : ''}${!p.demoUrl ? '<p>There is no public demo.</p>' : ''}</div></section></div>
      <nav class="cnext" aria-label="Next project"><div class="wrap"><a data-step data-case="${next.slug}" href="${link(next)}"><span>Next project</span><strong>${esc(next.name)}</strong></a></div></nav></article>`;
    document.title = `${p.name} · Joelito Laurente`;
  }
  const cardMedia = slug => { const m = $(`#featured .cover[data-case="${slug}"]`); if (!m) return null; const r = m.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight ? m : null; };
  function morph(from, change, to) {
    if (reduce || !document.startViewTransition || document.hidden) return change();
    if (from) from.style.viewTransitionName = 'shot';
    const vt = document.startViewTransition(() => { if (from) from.style.viewTransitionName = ''; change(); const t = from && to(); if (t) t.style.viewTransitionName = 'shot'; });
    vt.finished.catch(() => { }).then(() => $$('[style*="view-transition-name"]').forEach(e => e.style.viewTransitionName = ''));
    vt.ready.catch(() => { });
  }
  function sync() {
    const slug = slugNow(), p = P.find(x => x.slug === slug);
    if (p === open || (!p && !open)) return;
    if (p) {
      const first = !open; open = p;
      morph(first ? cardMedia(p.slug) : null, () => {
        render(p);
        if (first) { document.body.classList.add('locked'); box.showModal(); }
        box.scrollTop = 0; $('#caseTitle').focus({ preventScroll: true });
      }, () => $('.ccover .shot, .ccover .phones', box));
    } else {
      const was = open; open = null; document.title = baseTitle;
      const el = opener && opener.isConnected && opener.dataset.case === was.slug ? opener : $(`#${was.id} a[data-case]:not([tabindex="-1"])`);
      const lead = $('.ccover .shot, .ccover .phones', box);
      morph(box.scrollTop < innerHeight * .6 ? lead : null, () => {
        box.close(); box.innerHTML = ''; document.body.classList.remove('locked');
        if (el) { const r = el.getBoundingClientRect(); el.focus({ preventScroll: true }); if (r.bottom < 80 || r.top > innerHeight) el.scrollIntoView({ block: 'center', behavior: 'instant' }); }
      }, () => cardMedia(was.slug));
      opener = null;
    }
  }
  const go = slug => {
    const u = new URL(location.href); u.searchParams.set('project', slug); u.hash = '';
    if (open) history.replaceState(history.state, '', u); else { history.pushState({ casePushed: 1 }, '', u); }
    sync();
  };
  const leave = () => {
    if (history.state?.casePushed) return history.back();
    const u = new URL(location.href); u.searchParams.delete('project'); u.hash = open ? open.id : '';
    history.replaceState(null, '', u); sync();
  };
  document.addEventListener('click', e => {
    if (e.target.closest('[data-close]')) return leave();
    const a = e.target.closest('a[href*="?project="]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button) return;
    const slug = new URL(a.href).searchParams.get('project');
    if (!P.some(p => p.slug === slug)) return;
    e.preventDefault(); if (!open) { opener = a.matches('[tabindex="-1"]') ? null : a; if (opener) opener.dataset.case = slug; }
    go(slug);
  });
  box.addEventListener('cancel', e => { e.preventDefault(); leave(); });
  addEventListener('popstate', sync);

  // ---------- theme, shared with Joelito OS and other tabs ----------
  const OS = (() => { try { return window.top !== window && window.parent.__joelitoOS; } catch (e) { return null; } })();
  const tbtn = $('#theme'), label = () => tbtn.setAttribute('aria-pressed', html.classList.contains('dark'));
  const setDark = d => { html.classList.toggle('dark', d); label(); };
  tbtn.onclick = () => { const d = !html.classList.contains('dark'); setDark(d); store.set(localStorage, 'theme', d ? 'dark' : 'light'); OS && OS.theme(d); };
  addEventListener('storage', e => { if (e.key === 'theme') setDark(e.newValue === 'dark'); });
  label();

  // ---------- Joelito OS bridge ----------
  if (OS) {
    html.classList.add('in-os');
    document.addEventListener('click', e => { if (e.target.closest('a[href^="mailto:"]')) { e.preventDefault(); OS.act('open:mail'); } });
  } else {
    let ss; try { ss = sessionStorage; } catch (e) { ss = {}; }
    const u = new URL(location.href);
    if (u.searchParams.get('from') === 'os') { store.set(ss, 'fromOS', '1'); u.searchParams.delete('from'); history.replaceState(history.state, '', u); }
    if (store.get(ss, 'fromOS')) $$('.os-out').forEach(a => { a.href = 'index.html?open'; a.textContent = 'Back to Joelito OS'; });
  }

  // ---------- header: background on scroll, current section, phone menu ----------
  const top = $('#top'), nav = $('#nav'), menu = $('#menu');
  const solid = () => top.classList.toggle('solid', scrollY > 8);
  addEventListener('scroll', solid, { passive: true }); solid();
  const small = matchMedia('(max-width:940px)');
  const setMenu = o => { top.classList.toggle('open', o); menu.setAttribute('aria-expanded', o); menu.textContent = o ? 'Close' : 'Menu'; document.body.classList.toggle('locked', o || !!open); $('#main').inert = o; };
  menu.onclick = () => setMenu(!top.classList.contains('open'));
  nav.addEventListener('click', e => { if (e.target.closest('a') && top.classList.contains('open')) setMenu(false); });
  $('.sig').addEventListener('click', () => top.classList.contains('open') && setMenu(false));
  addEventListener('keydown', e => { if (e.key === 'Escape' && top.classList.contains('open')) { setMenu(false); menu.focus(); } });
  small.addEventListener('change', () => top.classList.contains('open') && setMenu(false));
  const owner = { building: 'work', more: 'work' };
  const spy = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const id = owner[e.target.id] || e.target.id;
    $$('a[href^="#"]', nav).forEach(a => a.hash === '#' + id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    OS && OS.section && OS.section(id);
  }), { rootMargin: '-45% 0px -54% 0px' });
  $$('main > section[id]').forEach(s => spy.observe(s));

  // ---------- image reveals ----------
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  $$('.rv').forEach(e => io.observe(e));

  // ---------- copy email ----------
  $('#copy').onclick = async e => {
    const b = e.currentTarget; let ok = true;
    try { await navigator.clipboard.writeText(person.email); } catch (x) { ok = false; }
    b.textContent = $('#said').textContent = ok ? 'Email address copied' : 'Copying is blocked here. The address is above.';
    setTimeout(() => { b.textContent = 'Copy email address'; $('#said').textContent = ''; }, 2200);
  };

  // ---------- Cebu: clock and dotted globe ----------
  const cebu = o => new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', ...o }).format(new Date());
  const clock = () => { $('#ctime').textContent = cebu({ hour: 'numeric', minute: '2-digit' }); $('#cday').textContent = `${cebu({ weekday: 'long', month: 'long', day: 'numeric' })}, local time in Cebu`; };
  clock(); setInterval(clock, 5000);

  const gc = $('#globe'), gx = gc.getContext('2d'), gwrap = $('#gwrap'), D = Math.PI / 180, CEBU = [10.3157, 123.8854];
  let dots = null, S = 0, dpr = 1, drag = 0, dragV = 0, dragging = false, lastX = 0, seen = false, raf = 0;
  const size = () => { dpr = Math.min(devicePixelRatio || 1, 2); const n = Math.round(gwrap.clientWidth * dpr); if (n && n !== S) { S = gc.width = gc.height = n; } kick(); };
  const load = () => {
    dots = [];
    fetch('assets/land-110m.json').then(r => r.json()).then(topo => {
      // decode the TopoJSON land outline onto a small map, then sample dots from it
      const [sx, sy] = topo.transform.scale, [tx, ty] = topo.transform.translate;
      const arcs = topo.arcs.map(a => { let x = 0, y = 0; return a.map(([dx, dy]) => [(x += dx) * sx + tx, (y += dy) * sy + ty]); });
      const ring = r => r.flatMap((i, k) => { const a = i < 0 ? arcs[~i].slice().reverse() : arcs[i]; return k ? a.slice(1) : a; });
      const W = 1440, H = 720, c = document.createElement('canvas'); c.width = W; c.height = H;
      const x = c.getContext('2d', { willReadFrequently: true });
      topo.objects.land.geometries.forEach(g => (g.type === 'Polygon' ? [g.arcs] : g.arcs).forEach(poly => {
        const rings = poly.map(ring), lo = rings[0].map(q => q[0]), la = rings[0].map(q => q[1]);
        if (Math.max(...lo) - Math.min(...lo) > 300 && Math.max(...la) - Math.min(...la) < 10) return; // Fiji wraps the date line and would smear into a stripe
        x.beginPath();
        rings.forEach(rg => rg.forEach(([lo, la], k) => { const px = (lo + 180) / 360 * W, py = (90 - la) / 180 * H; k ? x.lineTo(px, py) : x.moveTo(px, py); }));
        x.fill('evenodd');
      }));
      const px = x.getImageData(0, 0, W, H).data, step = 1.5;
      for (let la = -60; la <= 82; la += step) {
        const n = Math.max(1, Math.round(360 * Math.cos(la * D) / step));
        for (let i = 0; i < n; i++) {
          const lo = -180 + (i + .5) * 360 / n;
          if (px[(Math.floor((90 - la) / 180 * H) * W + Math.min(W - 1, Math.floor((lo + 180) / 360 * W))) * 4 + 3] > 100) dots.push([Math.sin(la * D), Math.cos(la * D), lo * D, la > 4 && la < 21.5 && lo > 116 && lo < 127.5]);
        }
      }
      kick();
    }).catch(() => { });
  };
  const paint = now => {
    const dark = html.classList.contains('dark'), c = S / 2, r = S * .47;
    const ink = dark ? '241,240,237' : '17,17,19', red = dark ? '240,71,95' : '200,16,46';
    gx.clearRect(0, 0, S, S);
    gx.beginPath(); gx.arc(c, c, r, 0, 7); gx.fillStyle = dark ? '#18181A' : '#EFEDE8'; gx.fill();
    const lon0 = (122 + (reduce ? 0 : Math.sin(now / 5200) * 14) + drag) * D, lat0 = 11 * D, sl0 = Math.sin(lat0), cl0 = Math.cos(lat0);
    const proj = (sLa, cLa, lo) => { const d = lo - lon0, cd = Math.cos(d); return [cLa * Math.sin(d), cl0 * sLa - sl0 * cLa * cd, sl0 * sLa + cl0 * cLa * cd]; };
    for (const [sLa, cLa, lo, ph] of dots || []) {
      const [x, y, z] = proj(sLa, cLa, lo); if (z <= 0) continue;
      gx.fillStyle = ph ? `rgba(${red},${.6 + .4 * z})` : `rgba(${ink},${.12 + .5 * z})`;
      gx.beginPath(); gx.arc(c + x * r, c - y * r, (ph ? 2.1 : 1.45) * S / 520 * (.45 + .55 * z), 0, 7); gx.fill();
    }
    const [x, y, z] = proj(Math.sin(CEBU[0] * D), Math.cos(CEBU[0] * D), CEBU[1] * D);
    if (z > .05) {
      const X = c + x * r, Y = c - y * r, k = dpr;
      if (!reduce) { const q = (now / 2600) % 1; gx.beginPath(); gx.arc(X, Y, (5 + q * 20) * k, 0, 7); gx.strokeStyle = `rgba(${red},${(1 - q) * .7})`; gx.lineWidth = 1.5 * k; gx.stroke(); }
      gx.beginPath(); gx.arc(X, Y, 5 * k, 0, 7); gx.fillStyle = `rgb(${red})`; gx.fill();
      gx.strokeStyle = `rgb(${ink})`; gx.lineWidth = k; gx.beginPath(); gx.moveTo(X + 8 * k, Y - 8 * k); gx.lineTo(X + 34 * k, Y - 34 * k); gx.stroke();
      gx.font = `500 ${16 * k}px 'Instrument Sans',sans-serif`;
      const w = gx.measureText('Cebu').width; gx.fillStyle = dark ? '#101011' : '#F7F6F3'; gx.fillRect(X + 34 * k, Y - 50 * k, w + 16 * k, 27 * k);
      gx.fillStyle = `rgb(${ink})`; gx.fillText('Cebu', X + 42 * k, Y - 31 * k);
    }
  };
  const loop = now => { raf = 0; if (!dragging) { drag += dragV; dragV *= .92; drag *= .97; } paint(now); if (seen && !reduce && !document.hidden && !open) raf = requestAnimationFrame(loop); };
  function kick() { if (!raf && S && seen) raf = requestAnimationFrame(loop); }
  new IntersectionObserver(es => { seen = es[0].isIntersecting; if (seen && !dots) load(); kick(); }, { rootMargin: '200px' }).observe(gwrap);
  new ResizeObserver(size).observe(gwrap);
  new MutationObserver(kick).observe(html, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', kick); box.addEventListener('close', () => setTimeout(kick));
  gwrap.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; gwrap.setPointerCapture(e.pointerId); });
  gwrap.addEventListener('pointermove', e => { if (!dragging) return; dragV = (lastX - e.clientX) * .35; drag += dragV; lastX = e.clientX; kick(); });
  for (const t of ['pointerup', 'pointercancel']) gwrap.addEventListener(t, () => { dragging = false; kick(); });

  // ---------- deep links: the gallery is drawn after the browser looked for the hash ----------
  if (location.hash.length > 1) { const t = document.getElementById(decodeURIComponent(location.hash.slice(1))); t && t.scrollIntoView({ behavior: 'instant' }); }
  sync();
})();
