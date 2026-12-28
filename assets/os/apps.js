// Joelito OS apps: Projects, Notes, About, Mail, Terminal, Help. All content comes from assets/data.
(() => {
  const { $, $$, esc, apps, wm, I, pref, calm, isPhone } = JOS, D = window.PORTFOLIO, P = D.projects, ME = D.person;
  const arr = v => v == null ? [] : Array.isArray(v) ? v.filter(Boolean) : [v];
  const day = d => new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(d));
  const recent = () => P.filter(p => p.updatedAt).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  const featured = () => P.filter(p => p.featured).sort((a, b) => a.featured - b.featured);
  const films = p => window.JoelitoFilms.published.filter(f => f.project === p.slug);
  const saved = (k, d) => { try { return JSON.parse(pref.get(k)) || d; } catch (e) { return d; } };
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const ext = JOS.ext = (href, text, cls = 'btn') => `<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener">${esc(text)}${I.ui.out}<span class="sr">(opens in a new tab)</span></a>`;
  const tone = p => p.tone ? `--pbg:${p.tone.bg};--pink:${p.tone.ink};--pac:${p.tone.accent}` : '';
  JOS.thumb = p => {
    const c = p.coverImage;
    return c ? `<span class="th ${c.kind || ''}" style="${tone(p)}"><img src="${esc(c.small || c.src)}" alt="" loading="lazy" draggable="false"></span>` : `<span class="th none" style="${tone(p)}"><span>${esc(p.name)}</span></span>`;
  };

  // small line icons that only the apps use
  const line = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const G = JOS.glyph = {
    star: line('<path d="m12 4.300 2.400 4.900 5.300.8-3.900 3.800.9 5.400-4.700-2.500-4.700 2.500.9-5.400L4.300 10l5.300-.8z"/>'),
    clock: line('<circle cx="12" cy="12" r="7.500"/><path d="M12 7.800V12l2.800 1.800"/>'),
    stack: line('<path d="M4.500 7.500A1.500 1.500 0 0 1 6 6h3.600l2 2H18a1.500 1.500 0 0 1 1.500 1.500V17a1.500 1.500 0 0 1-1.500 1.500H6A1.500 1.500 0 0 1 4.500 17z"/>'),
    pin: line('<path d="M7 4.500h10v15l-5-3.700-5 3.700z"/>'),
    web: line('<rect x="4" y="5.500" width="16" height="13" rx="1.500"/><path d="M4 9.500h16M6.700 7.500h.01M9 7.500h.01"/>'),
    mobile: line('<rect x="7.500" y="3.500" width="9" height="17" rx="2"/><path d="M11 17.500h2"/>'),
    creative: line('<path d="M5 19c3.500 0 4.500-1.500 4.500-3.200A2.300 2.300 0 0 0 5 15.500c0 1.700-.4 2.700-1.500 3.200.5.200 1 .3 1.500.3zM9.500 13.500 18.300 5a1.400 1.400 0 0 1 2 2l-8.600 8.700"/>'),
    ai: line('<path d="M3.500 12s3-5.500 8.500-5.500 8.500 5.500 8.500 5.500-3 5.500-8.500 5.500S3.500 12 3.500 12z"/><circle cx="12" cy="12" r="2.500"/>'),
    '3d': line('<path d="m12 4 7 4v8l-7 4-7-4V8zM5.200 8.100 12 12l6.800-3.900M12 12v7.800"/>'),
    film: line('<rect x="4" y="5.500" width="16" height="13" rx="1.500"/><path d="M8 5.500v13M16 5.500v13M4 9.800h4M4 14.200h4M16 9.800h4M16 14.200h4"/>'),
    team: line('<circle cx="9" cy="9" r="3"/><path d="M3.500 18.500c0-3 2.300-5 5.500-5s5.500 2 5.500 5M15.500 6.300a3 3 0 0 1 0 5.400M17 14c2.200.6 3.500 2.300 3.500 4.500"/>'),
    info: line('<rect x="4" y="5" width="16" height="14" rx="1.500"/><path d="M14.500 5v14"/>'),
    zoom: line('<path d="M14.500 4.500h5v5M9.500 19.500h-5v-5M19.500 4.500l-6 6M4.500 19.500l6-6"/>'),
    pen: line('<path d="M12.500 5.500H6A1.500 1.500 0 0 0 4.500 7v11A1.500 1.500 0 0 0 6 19.500h11a1.500 1.500 0 0 0 1.500-1.500v-6.500"/><path d="m10 14 .6-2.600L18 4a1.400 1.400 0 0 1 2 2l-7.400 7.400z"/>'),
    lines: line('<path d="M6 5h12v14H6zM9 9h6M9 12h6M9 15h3.500"/>'),
    device: line('<rect x="4" y="5" width="16" height="11" rx="1.500"/><path d="M9 19.500h6M12 16v3.500"/>'),
    bin: line('<path d="M5.500 7.500h13M10 7.500V5h4v2.500M7 7.500l.8 11.500h8.400L17 7.500"/>')
  };
  const mask = src => `-webkit-mask:url(${src}) center/contain no-repeat;mask:url(${src}) center/contain no-repeat`;
  const TOOL = Object.fromEntries(window.TOOLS.categories.flatMap(c => c.tools).map(t => [t.name, t]));

  // ---------- Projects ----------
  const FAVS = 'osFavs', favs = () => arr(saved(FAVS, []));
  const inSet = id => () => P.filter(p => arr(p.collections).includes(id));
  // The names a visitor sees in the sidebar. A new collection in projects.js appears by itself.
  const NAMES = { web: 'Web applications', mobile: 'Mobile applications', creative: 'Creative development', ai: 'AI and computer vision', '3d': '3D and AR' };
  const order = Object.keys(NAMES), known = arr(D.collections).filter(c => inSet(c.id)().length), first = known.filter(c => NAMES[c.id]).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  const coll = c => ({ id: c.id, name: NAMES[c.id] || c.name, list: inSet(c.id) });
  const SETS = [
    { id: 'favs', name: 'Favorites', list: () => P.filter(p => favs().includes(p.slug)), none: 'No favorites yet. Select a project and press the star. They are saved in this browser only.' },
    { id: 'recent', name: 'Recent', list: recent, note: 'newest update first' }, { id: 'all', name: 'All projects', list: () => P }, { id: 'work', name: 'Selected Work', list: featured },
    ...first.map(coll), { id: 'film', name: 'Film projects', list: () => P.filter(p => films(p).length) }, ...known.filter(c => !NAMES[c.id]).map(coll)
  ];
  const ICON = { favs: G.star, recent: G.clock, all: G.stack, work: G.pin };
  const setOf = id => SETS.find(s => s.id === id);
  // a file looks like what is in it: a page, or a few phone screens side by side
  const preview = p => {
    const s = p.screenshots, phone = s[0] && s[0].kind === 'phone';
    return `<span class="pv${phone ? ' ph' : ''}">${(phone ? s.filter(x => x.kind === 'phone').slice(0, 3) : s.slice(0, 1)).map(x => `<img src="${esc(x.small || x.src)}" alt="" loading="lazy" draggable="false" style="aspect-ratio:${x.w}/${x.h}">`).join('')}</span>`;
  };
  const COLS = [['name', 'Name'], ['category', 'Kind'], ['status', 'Status'], ['pictures', 'Pictures'], ['recent', 'Updated']];
  const value = { name: p => p.name, category: p => p.category, status: p => p.status, pictures: p => p.screenshots.length, recent: p => p.updatedAt && new Date(p.updatedAt).getTime() };
  const links = p => (p.demoUrl ? ext(p.demoUrl, p.demoLabel || 'Open live project', 'btn main') : '') + (p.githubUrl && p.visibility !== 'private' ? ext(p.githubUrl, 'Public repository') : '');

  apps.projects = {
    name: 'Projects', w: 1120, h: 720,
    menu: [
      { label: 'Open', key: 'Enter', run: w => w._cmd('open') }, { label: 'Quick preview', key: 'Space', run: w => w._cmd('quick') }, { label: 'Add or remove favorite', run: w => w._cmd('fav') },
      { label: 'View as grid', run: w => w._cmd('grid') }, { label: 'View as list', run: w => w._cmd('list') }, { label: 'Show or hide details', run: w => w._cmd('info') }
    ],
    state: w => w._state(),
    init(b, w) {
      b.innerHTML = `<div class="fx"><nav class="side" aria-label="Collections"></nav>
        <div class="fmain"><div class="ftool"><div class="nav"><button class="tbb" data-n="back" aria-label="Back">${I.ui.back}</button><button class="tbb" data-n="fwd" aria-label="Forward">${I.ui.next}</button></div><nav class="crumbs" aria-label="Path"></nav>
          <label class="find">${I.ui.search}<input type="search" placeholder="Search" aria-label="Search projects" autocomplete="off" spellcheck="false"></label>
          <label class="sel"><span class="sr">Sort by</span><select><option value="">Curated order</option><option value="recent">Last updated</option><option value="name">Name</option><option value="category">Kind</option><option value="status">Status</option><option value="pictures">Pictures</option></select></label>
          <div class="seg" role="group" aria-label="View"><button data-view="grid" aria-label="Grid view">${I.ui.grid}</button><button data-view="list" aria-label="List view">${I.ui.list}</button></div>
          <button class="tbb tg-info" data-n="info" aria-label="Details panel">${G.info}</button></div>
          <div class="fsplit"><div class="fcol"><div class="fhead" role="group" aria-label="Sort by column">${COLS.map(([k, n]) => `<button data-sort="${k}">${n}</button>`).join('')}</div><div class="fbody" tabindex="-1"></div></div><aside class="insp" aria-label="Selected project"></aside></div>
          <div class="fstat"><span role="status"></span><span class="hint">Enter opens, Space previews</span></div></div></div>`;
      const fx = $('.fx', b), side = $('.side', b), body = $('.fbody', b), q = $('.find input', b), sort = $('select', b), stat = $('.fstat [role=status]', b), main = $('.fmain', b), insp = $('.insp', b), crumbs = $('.crumbs', b);
      let loc = { set: 'all', slug: null }, past = [], ahead = [], sel = null, dir = 1, shown = [], over = null, shot = 0, gal = null;
      let view = pref.get('osView', 'grid') === 'list' ? 'list' : 'grid', info = pref.get('osInfo', '1') === '1';
      const get = slug => P.find(p => p.slug === slug), cur = () => loc.slug && get(loc.slug), text = () => q.value.trim(), here = () => setOf(loc.set) || setOf('all');
      const place = () => text() ? `Search: ${text()}` : here().name;

      function files() {
        const t = text().toLowerCase(), tool = t.startsWith('tool:') && t.slice(5).trim();
        let l = t ? P.filter(p => tool ? [...arr(p.technologies), ...arr(p.alsoUses)].some(x => x.toLowerCase() === tool) : [p.name, p.category, p.description, p.status, ...arr(p.technologies), ...arr(p.alsoUses)].join(' ').toLowerCase().includes(t)) : [...here().list()];
        const f = value[sort.value];
        if (f) l = [...l].sort((x, y) => { const u = f(x), v = f(y); return u == null || v == null ? (u == null) - (v == null) : (typeof u === 'number' ? v - u : u.localeCompare(v)) * dir; }); // unknown values stay last
        return l;
      }
      function chrome() {
        const c = cur(), t = text();
        main.classList.toggle('detail', !!c); main.classList.toggle('noinfo', !info); wm.setTitle(w, c ? c.name : place());
        side.innerHTML = SETS.map(s => `<button data-set="${s.id}" ${!t && s.id === loc.set ? 'aria-current="true"' : ''}>${ICON[s.id] || G[s.id] || G.stack}<span>${esc(s.name)}</span><small>${s.list().length}</small></button>`).join('');
        const on = $('[aria-current]', side); if (on) side.scrollLeft = on.offsetLeft - 60;
        crumbs.innerHTML = `<button data-set="all">Projects</button>` + (t || loc.set !== 'all' ? `<i>${I.ui.next}</i>${c ? `<button data-up>${esc(place())}</button>` : `<b>${esc(place())}</b>`}` : '') + (c ? `<i>${I.ui.next}</i><b aria-current="page">${esc(c.name)}</b>` : '');
        $('[data-n=back]', b).disabled = !past.length; $('[data-n=fwd]', b).disabled = !ahead.length; $('[data-n=info]', b).setAttribute('aria-pressed', info);
        $$('[data-view]', b).forEach(x => x.setAttribute('aria-pressed', x.dataset.view === view));
        $$('[data-sort]', b).forEach(x => { x.classList.toggle('on', x.dataset.sort === sort.value); x.classList.toggle('up', dir < 0); });
      }
      function list(focus) {
        gal = null; shown = files(); if (!shown.some(p => p.slug === sel)) sel = shown[0] ? shown[0].slug : null;
        chrome(); body.className = 'fbody ' + view; main.classList.toggle('aslist', view === 'list');
        if (shown.length) { body.setAttribute('role', 'listbox'); body.setAttribute('aria-label', place()); } else { body.removeAttribute('role'); body.removeAttribute('aria-label'); }
        const f = favs();
        body.innerHTML = shown.map(p => `<div class="file" role="option" data-p="${esc(p.slug)}" aria-selected="false" tabindex="-1" aria-label="${esc([p.name, p.category, p.status].filter(Boolean).join(', '))}">${preview(p)}<span class="nm"><b>${esc(p.name)}${f.includes(p.slug) ? `<i class="fv">${G.star}</i>` : ''}</b><small>${esc(p.category)}</small></span><span class="c">${esc(p.category)}</span><span class="c">${esc(p.status)}</span><span class="c num">${p.screenshots.length}</span><span class="c num">${p.updatedAt ? day(p.updatedAt) : ''}</span></div>`).join('')
          || (text() ? `<div class="none"><p>Nothing matches “${esc(text())}”.</p><button class="btn" data-clear>Clear search</button></div>` : `<div class="none">${G.star}<p>${here().none || 'Nothing here yet.'}</p></div>`);
        if (loc.set === 'film' && !text()) body.insertAdjacentHTML('beforeend', `<div class="more"><p>These projects have a film. All ${window.JoelitoFilms.published.length} films are in Cinema.</p><button class="btn" data-act="open:cinema">Open Cinema</button></div>`);
        pick(sel, focus); if (!focus) body.scrollTop = 0;
        stat.textContent = shown.length ? `${plural(shown.length, 'project')}${text() ? ' found' : here().note && !sort.value ? ', ' + here().note : ''}` : '';
      }
      function pick(slug, focus) {
        sel = slug; let el;
        $$('.file', body).forEach(f => { const on = f.dataset.p === slug; f.setAttribute('aria-selected', on); f.tabIndex = on ? 0 : -1; if (on) el = f; });
        if (el && focus) { el.focus({ preventScroll: true }); reveal(body, el); }
        const p = get(slug); insp.hidden = !p; if (!p) return;
        insp.innerHTML = `<button class="ipv" data-quick aria-label="Quick preview of ${esc(p.name)}" style="${tone(p)}">${preview(p)}</button><div class="ihd"><h3>${esc(p.name)}</h3>${star(p)}</div><p>${esc(p.description)}</p>
          <dl>${facts(p).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><div class="acts"><button class="btn main" data-open>Open project</button>${p.demoUrl ? ext(p.demoUrl, p.demoLabel) : ''}${p.githubUrl && p.visibility !== 'private' ? ext(p.githubUrl, 'Public repository') : ''}</div>`;
      }
      const star = p => { const on = favs().includes(p.slug); return `<button class="tbb star" data-fav="${esc(p.slug)}" aria-pressed="${on}" aria-label="Favorite ${esc(p.name)}" title="${on ? 'Remove from Favorites' : 'Add to Favorites'}">${G.star}</button>`; };
      const facts = p => [['Kind', esc(p.category)], p.status && ['Status', esc(p.status)], ['Year', esc(p.year)], p.updatedAt && ['Updated', day(p.updatedAt)], ['Pictures', p.screenshots.length], films(p).length && ['Films', films(p).length]].filter(Boolean);
      const reveal = (box, el) => { const r = el.getBoundingClientRect(), o = box.getBoundingClientRect(); if (r.top < o.top + 8) box.scrollTop -= o.top + 8 - r.top; else if (r.bottom > o.bottom - 8) box.scrollTop += r.bottom - o.bottom + 8; };

      function detail(p) {
        shown = files(); if (!shown.includes(p)) shown = P;
        sel = p.slug; chrome(); body.className = 'fbody one'; body.removeAttribute('role'); body.setAttribute('aria-label', p.name);
        const s = p.screenshots, n = shown.length, i = shown.indexOf(p), r = x => (x.w / x.h).toFixed(4), F = films(p);
        const sec = (h, v) => arr(v).length ? `<section><h4>${h}</h4>${arr(v).map(t => `<p>${esc(t)}</p>`).join('')}</section>` : '', ul = (h, v) => arr(v).length ? `<section><h4>${h}</h4><ul>${arr(v).map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>` : '';
        const sib = (k, cls, ic) => { const x = shown[(k + n) % n]; return `<button class="${cls}" data-p="${esc(x.slug)}">${ic}<span><small>${cls === 'pr' ? 'Previous' : 'Next'}</small>${esc(x.name)}</span></button>`; };
        body.innerHTML = `<article class="pj" style="${tone(p)}"><header><div><h3 tabindex="-1">${esc(p.name)}</h3><p class="lead">${esc(p.description)}</p></div><div class="acts">${links(p)}<button class="btn" data-act="case:${esc(p.slug)}">Case study</button>${song(p)}${star(p)}</div></header>
          <div class="gal${s[0].kind === 'phone' ? ' tall' : ''}${s.length < 2 ? ' solo' : ''}"><div class="trk" tabindex="0" role="group" aria-label="${esc(p.name)} pictures. Arrow keys change the picture, Enter enlarges it.">${s.map((x, k) => `<figure class="${x.kind}" data-k="${k}" style="--r:${r(x)}"><img src="${esc(x.src)}" alt="${esc(x.alt)}" ${k > 1 ? 'loading="lazy"' : ''} width="${x.w}" height="${x.h}" draggable="false"></figure>`).join('')}</div>
            <div class="gbar"><p class="cap"></p><span class="cnt"></span><button class="tbb" data-g="-1" aria-label="Previous picture">${I.ui.back}</button><button class="tbb" data-g="1" aria-label="Next picture">${I.ui.next}</button><button class="tbb" data-zoom aria-label="Enlarge">${G.zoom}</button></div>
            <div class="fs">${s.map((x, k) => `<button data-k="${k}" class="${x.kind}" aria-label="Picture ${k + 1}: ${esc(x.caption || x.alt)}" style="aspect-ratio:${r(x)}"><img src="${esc(x.small || x.src)}" alt="" loading="lazy" draggable="false"></button>`).join('')}</div></div>
          <div class="dc"><div class="tx">${sec('Overview', arr(p.longDescription).filter(t => t !== p.description))}${sec('The problem', p.problem)}${sec('How I approached it', p.approach)}${ul('What it does', p.features)}${ul('What was hard', p.challenges)}${sec('Where it is now', p.progress)}</div>
            <aside><dl>${[['Role', esc(p.role)], ...facts(p).filter(f => f[0] !== 'Films' && f[0] !== 'Pictures')].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
            <h4>Built with</h4><div class="tech">${arr(p.technologies).map(t => `<button data-tool="${esc(t)}" title="Projects that use ${esc(t)}">${TOOL[t] ? `<i style="${mask(TOOL[t].icon)}"></i>` : ''}${esc(t)}</button>`).join('')}${arr(p.alsoUses).map(t => `<button data-tool="${esc(t)}" title="Projects that use ${esc(t)}">${esc(t)}</button>`).join('')}</div>
            ${F.length ? `<h4>Film</h4>${F.map(f => `<button class="flm" data-act="film:${esc(f.id)}"><span><img src="${esc(f.thumb)}" alt="" loading="lazy">${I.ui.play}</span><b>${esc(f.title)}</b><small>Watch in Cinema</small></button>`).join('')}` : ''}
            ${p.visibility === 'private' ? '<p class="note">The code for this project is private.</p>' : ''}</aside></div>
          ${n > 1 ? `<footer>${sib(i - 1, 'pr', I.ui.back)}${sib(i + 1, 'nx', I.ui.next)}</footer>` : ''}</article>`;
        body.scrollTop = 0; stat.textContent = n > 1 ? `${i + 1} of ${n} in ${place()}` : ''; gallery(p);
        $('h3', body).focus({ preventScroll: true });
      }
      // A project can have a soundtrack (assets/data/music.js). It only plays when asked for.
      const heard = s => JOS.music.playing && s.tracks.includes(JOS.music.track) && JOS.music.queue.length === s.tracks.length && s.tracks.every(t => JOS.music.queue.includes(t));
      const song = p => { const s = JOS.music && JOS.music.soundtrack(p.slug), on = s && heard(s); return s ? `<button class="btn" data-snd="${esc(p.slug)}" title="${esc(s.name)}">${on ? I.ui.pause : I.ui.play}${on ? 'Pause' : 'Play'} project soundtrack</button>` : ''; };
      const sound = () => { const x = $('[data-snd]', body), p = x && get(x.dataset.snd); if (!p) return; const h = song(p), had = document.activeElement === x; if (h !== x.outerHTML) { x.outerHTML = h; had && $('[data-snd]', body).focus({ preventScroll: true }); } };
      const listen = s => { const M = JOS.music; if (heard(s)) M.pause(); else if (M.on && s.tracks.includes(M.track) && M.queue.length === s.tracks.length) M.play(); else M.playList(s); };
      if (JOS.music) { JOS.on('music', sound); w._close = () => JOS.off('music', sound); }
      function gallery(p) {
        const trk = $('.trk', body), figs = $$('figure', trk), th = $$('.fs button', body), fs = $('.fs', body), s = p.screenshots; let busy = 0;
        const mark = i => {
          shot = i; figs.forEach((f, k) => f.classList.toggle('on', k === i)); th.forEach((t, k) => k === i ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current'));
          $('.cap', body).textContent = s[i].caption || ''; $('.cnt', body).textContent = `${i + 1} of ${s.length}`; $('[data-g="-1"]', body).disabled = !i; $('[data-g="1"]', body).disabled = i === s.length - 1;
          const t = th[i]; fs.scrollLeft = t.offsetLeft - (fs.clientWidth - t.offsetWidth) / 2;
        };
        gal = (i, smooth = true) => { i = Math.min(Math.max(i, 0), s.length - 1); mark(i); busy = Date.now() + 700; const f = figs[i]; trk.scrollTo({ left: f.offsetLeft - (trk.clientWidth - f.offsetWidth) / 2, behavior: smooth && !calm() ? 'smooth' : 'instant' }); };
        trk.addEventListener('scroll', () => { if (Date.now() < busy) return; const max = trk.scrollWidth - trk.clientWidth, i = max > 0 ? Math.round(trk.scrollLeft / max * (s.length - 1)) : shot; if (i !== shot) mark(i); }, { passive: true });
        trk.addEventListener('pointerdown', () => { busy = 0; }); gal(0, false);
      }

      // ---------- quick preview and full-size pictures share one layer over the window ----------
      function layer(cls, label, html) {
        shut(); const el = document.createElement('div'); el.className = cls; el.tabIndex = -1; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', label); el.innerHTML = html;
        over = { el, from: document.activeElement }; [...fx.children].forEach(c => { c.inert = true; }); fx.appendChild(el); el.focus({ preventScroll: true });
        if (!calm()) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 }); wm.step(); return el;
      }
      function shut() { if (!over) return false; const { el, from } = over; over = null; el.remove(); [...fx.children].forEach(c => { c.inert = false; }); from && from.isConnected && from.focus({ preventScroll: true }); return true; }
      const leave = () => isPhone() ? wm.back() : shut();
      function quick(slug) {
        const p = get(slug); if (!p) return; const s = p.screenshots[0];
        const fill = el => { el.innerHTML = `<div class="qk" style="${tone(p)}"><div class="qb"><b>${esc(p.name)}</b><button class="btn" data-open>Open project</button><button class="tbb" data-x aria-label="Close preview">${I.ui.close}</button></div><div class="qs">${s.kind === 'phone' ? preview(p) : `<img src="${esc(s.src)}" alt="${esc(s.alt)}">`}</div><p>${esc(p.description)}</p></div>`; el.setAttribute('aria-label', 'Quick preview of ' + p.name); };
        if (over && over.el.className === 'quick') fill(over.el); else { layer('quick', '', ''); fill(over.el); }
      }
      function zoom(i) {
        const p = cur(), s = p.screenshots, el = layer('zoom', `${p.name} pictures`, `<div class="zb"><span class="cnt"></span><p class="cap"></p><button class="tbb" data-z="fit" aria-label="Actual size" aria-pressed="false">${I.ui.search}</button><button class="tbb" data-x aria-label="Close">${I.ui.close}</button></div><div class="zs"><img alt="" draggable="false"></div>${s.length > 1 ? `<button class="tbb zp" data-z="-1" aria-label="Previous picture">${I.ui.back}</button><button class="tbb zn" data-z="1" aria-label="Next picture">${I.ui.next}</button>` : ''}`);
        const im = $('img', el), box = $('.zs', el); let big = false, drag = null, moved = false;
        const size = (on, x = .5, y = .5) => { const fit = im.offsetWidth; big = on; el.classList.toggle('big', on); im.style.width = on ? Math.max(s[i].w, fit * 1.6) + 'px' : ''; $('[data-z=fit]', el).setAttribute('aria-pressed', on); if (on) { box.scrollLeft = im.offsetWidth * x - box.clientWidth / 2; box.scrollTop = im.offsetHeight * y - box.clientHeight / 2; } };
        const show = k => { i = (k + s.length) % s.length; size(false); im.src = s[i].src; im.alt = s[i].alt; im.width = s[i].w; im.height = s[i].h; $('.cnt', el).textContent = `${i + 1} of ${s.length}`; $('.cap', el).textContent = s[i].caption || ''; gal(i, false); };
        el._key = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d && !big) { show(i + d); return true; } if (d || e.key === 'ArrowUp' || e.key === 'ArrowDown') { if (d) box.scrollLeft += d * 80; else box.scrollTop += e.key === 'ArrowDown' ? 80 : -80; return true; } if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('button')) { size(!big); return true; } };
        el.addEventListener('click', e => { const z = e.target.closest('[data-z]'); if (z) { z.dataset.z === 'fit' ? size(!big) : show(i + +z.dataset.z); return; } if (e.target === im && !moved) { const r = im.getBoundingClientRect(); size(!big, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); } else if (e.target === box && !moved) leave(); });
        box.addEventListener('pointerdown', e => { moved = false; drag = { x: e.clientX, y: e.clientY, l: box.scrollLeft, t: box.scrollTop, touch: e.pointerType === 'touch' }; });
        box.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 5) moved = true; if (big && !drag.touch) { box.scrollLeft = drag.l - dx; box.scrollTop = drag.t - dy; } });
        box.addEventListener('pointerup', e => { if (!drag) return; const dx = e.clientX - drag.x; if (!big && drag.touch && Math.abs(dx) > 50) show(i + (dx < 0 ? 1 : -1)); drag = null; });
        ['pointercancel', 'pointerleave'].forEach(t => box.addEventListener(t, () => { drag = null; }));
        show(i);
      }

      // ---------- moving around ----------
      const paint = focus => { shut(); const p = cur(); p ? detail(p) : list(focus); };
      function go(to, how) {
        const into = to.slug && !loc.slug; if (to.set === loc.set && to.slug === loc.slug && !text()) return paint();
        if (!how) { past.push(loc); ahead = []; } loc = to; if (into && !how) wm.step(); paint(!to.slug && how === 'up');
      }
      const open = slug => { const p = get(slug); if (p) go({ set: loc.set, slug }); };
      const up = () => { if (!loc.slug) return false; const at = past.length && !past[past.length - 1].slug; if (at) { ahead.push(loc); go(past.pop(), 'up'); } else { past.push(loc); go({ set: loc.set, slug: null }, 'up'); } return true; };
      const goBack = () => { if (past.length) { ahead.push(loc); go(past.pop(), 'up'); } }, goFwd = () => { if (ahead.length) { past.push(loc); go(ahead.pop(), 'up'); } };
      const toggle = slug => { if (!slug) return; const f = favs(), on = !f.includes(slug); pref.set(FAVS, JSON.stringify(on ? [...f, slug] : f.filter(x => x !== slug))); if (cur()) { chrome(); $('.pj .star', body).outerHTML = star(get(slug)); $('.pj .star', body).focus(); } else { list(); const s = $('.star', insp); s && s.focus(); } };
      const setView = v => { view = v; pref.set('osView', v); if (!cur()) list(); }, setInfo = () => { info = !info; pref.set('osInfo', info ? '1' : '0'); chrome(); };
      w._cmd = c => ({ open: () => open(sel), quick: () => !cur() && quick(sel), fav: () => toggle(loc.slug || sel), grid: () => setView('grid'), list: () => setView('list'), info: setInfo })[c]();
      w._back = () => over ? shut() : up();
      w._state = () => ({ set: loc.set, project: loc.slug, q: text() || undefined, sort: sort.value || undefined });
      w._go = o => {
        if (o.sort != null) sort.value = o.sort; q.value = o.q || '';
        const set = setOf(o.set) ? o.set : o.project && here().list().some(p => p.slug === o.project) ? loc.set : 'all', slug = get(o.project) ? o.project : null;
        if (!past.length && !w._used) { loc = { set, slug: null }; w._used = true; if (slug) return go({ set, slug }); return paint(); } // the first place has nothing before it
        go({ set, slug });
      };

      q.addEventListener('input', () => { if (loc.slug) { past.push(loc); loc = { set: loc.set, slug: null }; } list(); });
      q.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'Enter') { e.preventDefault(); pick(sel, true); } else if (e.key === 'Escape' && q.value) { e.stopPropagation(); e.preventDefault(); q.value = ''; list(); } });
      sort.addEventListener('change', () => { dir = 1; list(); });
      b.addEventListener('click', e => {
        const f = e.target.closest('.file'); // one click selects, the second opens. On touch one tap opens.
        if (f) { const touch = isPhone() || e.pointerType === 'touch'; if (touch || f.dataset.p === sel && f.contains(document.activeElement) && f._seen) return open(f.dataset.p); pick(f.dataset.p, true); f._seen = true; return; }
        const fig = e.target.closest('.trk figure'); if (fig) { const k = +fig.dataset.k; return k === shot ? zoom(k) : gal(k); }
        const t = e.target.closest('button'); if (!t) return; const d = t.dataset;
        if (d.set) { q.value = ''; go({ set: d.set, slug: null }); }
        else if (d.view) setView(d.view); else if (d.sort) { dir = sort.value === d.sort ? -dir : 1; sort.value = d.sort; list(); }
        else if (d.p) open(d.p); else if ('up' in d) up(); else if (d.fav) toggle(d.fav); else if ('quick' in d) quick(sel); else if ('open' in d) { shut(); open(sel); }
        else if (d.tool) { q.value = 'tool:' + d.tool; past.push(loc); ahead = []; loc = { set: 'all', slug: null }; list(true); }
        else if (d.k) gal(+d.k); else if (d.g) gal(shot + +d.g); else if ('zoom' in d) zoom(shot); else if (d.snd) listen(JOS.music.soundtrack(d.snd)); else if ('x' in d) leave();
        else if ('clear' in d) { q.value = ''; list(); q.focus(); }
        else if (d.n) ({ back: goBack, fwd: goFwd, info: setInfo })[d.n]();
      });
      body.addEventListener('contextmenu', e => {
        const f = e.target.closest('.file'); if (!f || !JOS.menu || isPhone()) return; pick(f.dataset.p, true); const p = get(sel);
        JOS.menu(e, [{ label: 'Open', key: 'Enter', run: () => open(p.slug) }, { label: 'Quick preview', key: 'Space', run: () => quick(p.slug) }, { label: favs().includes(p.slug) ? 'Remove from Favorites' : 'Add to Favorites', run: () => toggle(p.slug) }, { label: 'Case study', act: 'case:' + p.slug },
          ...(p.demoUrl ? [{ label: p.demoLabel, run: () => window.open(p.demoUrl, '_blank', 'noopener') }] : []), ...(p.githubUrl && p.visibility !== 'private' ? [{ label: 'Public repository', run: () => window.open(p.githubUrl, '_blank', 'noopener') }] : [])]);
      });
      fx.addEventListener('click', e => { if (over && over.el.className === 'quick' && e.target === over.el) leave(); });
      w.addEventListener('keydown', e => {
        const stop = () => { e.preventDefault(); e.stopPropagation(); };
        if (over) {
          if (e.key === 'Escape') { stop(); return leave(); }
          if (over.el._key) { if (over.el._key(e)) stop(); }
          else if (e.key === ' ' && !e.target.closest('button,a')) { stop(); leave(); }
          else if (e.key === 'Enter' && !e.target.closest('button,a')) { stop(); shut(); open(sel); }
          else if (/^Arrow/.test(e.key)) { stop(); const i = shown.findIndex(p => p.slug === sel), n = shown[(i + (/Right|Down/.test(e.key) ? 1 : -1) + shown.length) % shown.length]; pick(n.slug); quick(n.slug); }
          return;
        }
        if (e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { stop(); return e.key === 'ArrowLeft' ? goBack() : goFwd(); }
        if (!body.contains(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key === 'Backspace') { stop(); return up() || goBack(); }
        if (cur()) {
          if (e.key === 'Escape' && !isPhone()) { stop(); return up(); }
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { stop(); gal(shot + (e.key === 'ArrowRight' ? 1 : -1)); }
          else if (e.key === 'Enter' && e.target.closest('.trk')) { stop(); zoom(shot); }
          return;
        }
        const f = $$('.file', body), i = f.indexOf(e.target.closest('.file')); if (i < 0) return;
        if (e.key === 'Enter') { stop(); return open(sel); } if (e.key === ' ') { stop(); return quick(sel); }
        const cols = view === 'list' ? 1 : f.filter(x => x.offsetTop === f[0].offsetTop).length, n = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + cols, ArrowUp: i - cols, Home: 0, End: f.length - 1 }[e.key];
        if (n != null) { e.preventDefault(); pick(f[Math.min(Math.max(n, 0), f.length - 1)].dataset.p, true); }
        else if (e.key.length === 1) { const k = e.key.toLowerCase(), m = [...shown.slice(i + 1), ...shown.slice(0, i + 1)].find(p => p.name.toLowerCase().startsWith(k)); if (m) pick(m.slug, true); }
      });
      paint();
    },
    show(w, o) { if (o.set || o.project || o.q) w._go(o); }
  };

  // ---------- Notes ----------
  const MINE = 'osNotes';
  apps.notes = {
    name: 'Notes', w: 980, h: 640,
    menu: [{ label: 'New note', run: w => w._new() }, { label: 'Search notes', run: w => $('.find input', w).focus() }],
    state: w => w._state(),
    init(b, w) {
      const N = arr(window.NOTES), FOLD = [...new Set(N.map(n => n.folder))];
      let mine = arr(saved(MINE, [])).filter(n => n && n.id && typeof n.text === 'string'), fold = 'all', id = N[0] && N[0].id, armed = 0, warned = false;
      b.innerHTML = `<div class="nt"><nav class="side" aria-label="Folders"></nav><div class="nl"><div class="ntool"><label class="find">${I.ui.search}<input type="search" placeholder="Search notes" aria-label="Search notes" autocomplete="off" spellcheck="false"></label><button class="tbb" data-new aria-label="New note" title="New note">${G.pen}</button></div><div class="nls" role="listbox" aria-label="Notes"></div></div><div class="nr" tabindex="-1"></div></div>`;
      const nt = $('.nt', b), side = $('.side', b), ls = $('.nls', b), rd = $('.nr', b), q = $('.find input', b);
      const save = () => { try { localStorage.setItem(MINE, JSON.stringify(mine)); } catch (e) { if (!warned) JOS.toast('This note could not be saved', 'Your browser is not letting this page store anything.'); warned = true; } };
      const own = n => 'text' in n, title = n => own(n) ? n.text.trim().split('\n')[0].slice(0, 80) || 'New note' : n.title;
      const plain = n => own(n) ? n.text.trim().split('\n').slice(1).join(' ') : arr(n.body).map(x => typeof x === 'string' ? x : x.h ? '' : arr(x.list).join(' ')).filter(Boolean).join(' ');
      const stamp = d => /^\d{4}-\d\d-\d\d$/.test(d) ? day(d + 'T12:00:00+08:00') : day(d);
      const inFold = f => f === 'all' ? [...mine, ...N] : f === 'mine' ? mine : N.filter(n => n.folder === f);
      const get = i => mine.find(n => n.id === i) || N.find(n => n.id === i);
      function folders() {
        side.innerHTML = [['all', 'All notes', G.lines], ...FOLD.map(f => [f, f, G.stack]), ['mine', 'Your notes', G.device]].map(([k, n, ic]) => `<button data-f="${esc(k)}" ${k === fold && !q.value.trim() ? 'aria-current="true"' : ''}>${ic}<span>${esc(n)}</span><small>${inFold(k).length}</small></button>`).join('') + '<p class="note">“Your notes” is for you to write in. It is saved in this browser only.</p>';
        const on = $('[aria-current]', side); if (on) side.scrollLeft = on.offsetLeft - 60;
      }
      function list() {
        const t = q.value.trim().toLowerCase(), l = (t ? inFold('all') : inFold(fold)).filter(n => !t || (title(n) + ' ' + plain(n)).toLowerCase().includes(t)); folders();
        if (!l.some(n => n.id === id) && !nt.classList.contains('reading')) id = l[0] && l[0].id;
        ls.innerHTML = l.map(n => `<button role="option" data-id="${esc(n.id)}" aria-selected="${n.id === id}" tabindex="${n.id === id ? 0 : -1}"><b>${esc(title(n))}</b><span>${esc(plain(n).slice(0, 200)) || (own(n) ? 'No more text' : '')}</span><small>${own(n) ? 'Only in this browser' : esc(n.folder)}</small></button>`).join('')
          || (t ? `<p class="none">No note mentions “${esc(q.value.trim())}”.</p>` : '<p class="none">You have not written anything yet.</p>');
        if (!$('[tabindex="0"]', ls) && $('button', ls)) $('button', ls).tabIndex = 0; return l;
      }
      function read() {
        const n = get(id); armed = 0; rd.classList.toggle('own', !!n && own(n));
        if (!n) { rd.innerHTML = `<div class="none">${G.pen}<p>Write something of your own. It is saved in this browser only.</p><button class="btn" data-new>New note</button></div>`; return; }
        const bk = `<button class="btn quiet nbk" data-list>${I.ui.back}Notes</button>`;
        if (own(n)) {
          rd.innerHTML = `<div class="nbar">${bk}<span role="status">Saved only in this browser, ${esc(stamp(n.at))}</span><button class="tbb" data-del aria-label="Delete this note">${G.bin}</button></div><textarea aria-label="Your note" placeholder="The first line is the title." spellcheck="true"></textarea>`; $('textarea', rd).value = n.text;
        } else rd.innerHTML = `<div class="nbar">${bk}<span>${esc(n.folder)}</span></div><article><h3>${esc(n.title)}</h3>${n.date ? `<time datetime="${esc(n.date)}">${stamp(n.date)}</time>` : ''}${arr(n.body).map(x => typeof x === 'string' ? `<p>${esc(x)}</p>` : x.h ? `<h4>${esc(x.h)}</h4>` : `<ul>${arr(x.list).map(t => `<li>${esc(t)}</li>`).join('')}</ul>`).join('')}${arr(n.links).length ? `<div class="nlk">${n.links.map(k => `<button class="btn" data-act="${esc(k.act)}">${esc(k.label)}${I.ui.next}</button>`).join('')}</div>` : ''}</article>`;
        rd.scrollTop = 0;
      }
      const tidy = () => { const k = mine.filter(n => n.text.trim()); if (k.length !== mine.length) { mine = k; save(); } }; // an empty note is not kept
      const narrow = () => rd.offsetParent === null || nt.classList.contains('reading');
      function pick(i, into = true) { if (i !== id) tidy(); id = i; list(); if (into && !nt.classList.contains('reading') && getComputedStyle(rd).display === 'none') { nt.classList.add('reading'); wm.step(); } read(); }
      const leave = () => { if (!nt.classList.contains('reading')) return false; nt.classList.remove('reading'); tidy(); list(); const s = $('[aria-selected=true]', ls); s && s.focus(); return true; };
      w._back = leave;
      w._new = () => { tidy(); const n = { id: 'my-' + Date.now().toString(36), text: '', at: new Date().toISOString() }; mine.unshift(n); q.value = ''; fold = 'mine'; id = n.id; pick(id); $('textarea', rd).focus(); };
      w._state = () => ({ folder: fold, note: id, open: nt.classList.contains('reading') || undefined });
      w._show = o => { if (o.folder && (o.folder === 'all' || o.folder === 'mine' || FOLD.includes(o.folder))) fold = o.folder; q.value = ''; if (get(o.note)) { id = o.note; if (!inFold(fold).some(n => n.id === id)) fold = 'all'; } list(); read(); if (o.note && o.open !== undefined && get(o.note)) pick(o.note); };
      w._close = tidy;
      b.addEventListener('click', e => {
        const t = e.target.closest('button'); if (!t) return; const d = t.dataset;
        if (d.f) { tidy(); fold = d.f; q.value = ''; list(); read(); } else if (d.id) { pick(d.id); if (narrow()) rd.focus({ preventScroll: true }); } else if ('new' in d) w._new(); else if ('list' in d) isPhone() ? wm.back() : leave();
        else if ('del' in d) {
          if (!armed) { armed = 1; t.outerHTML = '<button class="btn" data-del>Delete this note</button>'; $('[data-del]', rd).focus(); return; }
          mine = mine.filter(n => n.id !== id); save(); if (nt.classList.contains('reading')) isPhone() ? wm.back() : leave(); list(); read(); const s = $('[aria-selected=true]', ls); s && s.focus();
        }
      });
      rd.addEventListener('input', e => { const n = get(id); if (!n || e.target.tagName !== 'TEXTAREA') return; n.text = e.target.value; n.at = new Date().toISOString(); save(); const s = $(`[data-id="${n.id}"]`, ls); if (s) { $('b', s).textContent = title(n); $('span', s).textContent = plain(n).slice(0, 200) || 'No more text'; } });
      q.addEventListener('input', () => { list(); if (getComputedStyle(rd).display !== 'none') read(); });
      q.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); const s = $('[tabindex="0"]', ls); s && s.focus(); } else if (e.key === 'Escape' && q.value) { e.stopPropagation(); q.value = ''; list(); } });
      ls.addEventListener('keydown', e => { const l = $$('button', ls), i = l.indexOf(e.target), n = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: l.length - 1 }[e.key]; if (n == null || i < 0) return; e.preventDefault(); const k = l[Math.min(Math.max(n, 0), l.length - 1)].dataset.id; pick(k, false); $(`[data-id="${k}"]`, ls).focus(); });
      list(); read();
    },
    show(w, o) { if (o.note || o.folder) w._show(o); }
  };

  // ---------- About ----------
  const TABS = [['profile', 'Profile'], ['education', 'Education'], ['experience', 'Experience']];
  apps.about = {
    name: 'About Joelito', w: 920, h: 620,
    menu: [...TABS.map(([k, n]) => ({ label: n, act: 'about:' + k })), { label: 'Write to me', act: 'open:mail' }],
    state: w => ({ tab: w._tab }),
    init(b, w) {
      const xp = arr(D.experience), work = xp.filter(e => e.org !== ME.school), school = xp.filter(e => e.org === ME.school);
      const row = p => `<button class="pjr" data-act="proj:${esc(p.slug)}">${preview(p)}<span><b>${esc(p.name)}</b><small>${esc(p.description)}</small></span>${I.ui.next}</button>`;
      const facts = [['Lives in', ME.location], ['Studies', [ME.program, ME.school].filter(Boolean).join(', ')], ['Interested in', arr(ME.interests).join(', ')], ['Right now', ME.availability]].filter(f => f[1]);
      const entry = (e, list) => `<li><time>${esc(e.when)}</time><h4>${esc(e.title)}</h4><p class="org">${esc(e.org)}</p><p>${esc(e.text)}</p>${list.map(row).join('')}</li>`;
      const own = e => arr(e.projects).map(s => P.find(p => p.slug === s)).filter(Boolean), studies = P.filter(p => p.projectType === 'capstone' || p.projectType === 'school');
      const pane = {
        profile: () => `<h3>${esc(ME.name)}</h3><p class="lead">${esc(ME.headline)}</p><p>${esc(ME.about)}</p><p>${esc(arr(ME.goals).join(' '))}</p><dl>${facts.map(f => `<div><dt>${f[0]}</dt><dd>${esc(f[1])}</dd></div>`).join('')}</dl>
          <div class="acts"><button class="btn main" data-act="open:mail">Write to me</button>${ext(ME.github, 'GitHub')}${ME.resumeUrl ? ext(ME.resumeUrl, 'Resume') : ''}</div>`,
        education: () => `<h3>Education</h3><ol class="xp">${school.map(e => entry(e, studies)).join('')}</ol>`,
        experience: () => `<h3>Experience</h3><ol class="xp">${work.map(e => entry(e, own(e))).join('')}</ol><p class="note">${esc(ME.availability)}. <button class="lnk" data-act="open:mail">Send me a message</button></p>`
      };
      b.innerHTML = `<div class="ab"><div class="abp"><img src="${esc(ME.photo)}" alt="Portrait of ${esc(ME.name)} in a graduation gown"></div><div class="abt"><div class="tabl" role="tablist" aria-label="About ${esc(ME.name)}">${TABS.map(([k, n]) => `<button role="tab" id="ab-${k}" data-tab="${k}" aria-controls="abPane">${n}</button>`).join('')}</div><div class="abb" id="abPane" role="tabpanel" tabindex="-1"></div></div></div>`;
      const box = $('.abb', b), tabs = $$('[data-tab]', b);
      w._show = k => { if (!pane[k]) return; w._tab = k; tabs.forEach(t => { const on = t.dataset.tab === k; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; }); box.setAttribute('aria-labelledby', 'ab-' + k); box.innerHTML = pane[k](); box.scrollTop = 0; };
      $('.tabl', b).addEventListener('click', e => { const t = e.target.closest('[data-tab]'); if (t) w._show(t.dataset.tab); });
      $('.tabl', b).addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const t = tabs[(tabs.findIndex(x => x.dataset.tab === w._tab) + d + tabs.length) % tabs.length]; w._show(t.dataset.tab); t.focus(); });
      w._show('profile');
    },
    show(w, o) { const t = o.tab || o.view || o.section; if (t) w._show(t); }
  };

  // ---------- Mail ----------
  const draft = {};
  apps.mail = {
    name: 'Mail', w: 680, h: 580,
    menu: [{ label: 'Copy my address', act: 'copy' }, { label: 'Clear this draft', run: w => w._clear() }],
    state: () => ({ draft: { ...draft } }),
    init(b, w) {
      const SUBJECTS = ['Internship', 'A project idea', 'A question'];
      b.innerHTML = `<form class="mail" novalidate><div class="mr"><span>To</span><output>${esc(ME.name)} <small>${esc(ME.email)}</small></output><button type="button" class="btn quiet" data-act="copy">Copy</button></div>
        <div class="mr"><label for="mName">From</label><input id="mName" name="name" autocomplete="name" placeholder="Your name" required></div><div class="mr"><label for="mSub">Subject</label><input id="mSub" name="subject" required></div>
        <div class="ms" role="group" aria-label="Suggested subjects">${SUBJECTS.map(s => `<button type="button" data-s="${s}">${s}</button>`).join('')}</div>
        <textarea name="body" aria-label="Message" placeholder="An internship, a project, a question. Anything is fine." required></textarea>
        <div class="mf"><span role="status">Send opens your own email app with this message in it.</span><button class="btn main">Send</button></div></form>`;
      const f = $('form', b), msg = $('[role=status]', b), START = msg.textContent, keys = ['name', 'subject', 'body'];
      const sync = () => { $('.ms', b).hidden = !!f.elements.subject.value; };
      const fill = d => { keys.forEach(k => { if (typeof d[k] === 'string') f.elements[k].value = draft[k] = d[k]; }); sync(); };
      fill(draft);
      f.addEventListener('input', e => { draft[e.target.name] = e.target.value; e.target.removeAttribute('aria-invalid'); sync(); });
      f.addEventListener('click', e => { const s = e.target.closest('[data-s]'); if (s) { fill({ subject: s.dataset.s }); f.elements.subject.removeAttribute('aria-invalid'); f.elements[f.elements.name.value ? 'body' : 'name'].focus(); } });
      f.addEventListener('submit', e => {
        e.preventDefault();
        const bad = [...f.elements].find(x => x.required && !x.value.trim());
        if (bad) { bad.setAttribute('aria-invalid', 'true'); bad.focus(); msg.textContent = { name: 'Add your name so I know who is writing.', subject: 'Add a subject.', body: 'Write a message first.' }[bad.name]; return; }
        location.href = `mailto:${ME.email}?subject=${encodeURIComponent(f.elements.subject.value)}&body=${encodeURIComponent(f.elements.body.value + '\n\n' + f.elements.name.value)}`;
        msg.textContent = 'Your email app should be open now. If nothing happened, copy my address instead.';
      });
      w._fill = fill; w._subject = s => { if (!f.elements.subject.value) fill({ subject: s }); };
      w._clear = () => { fill({ name: '', subject: '', body: '' }); msg.textContent = START; f.elements.name.focus(); };
    },
    show(w, o) { if (o.draft) return w._fill(o.draft); if (o.subject) w._subject(o.subject); if (!isPhone()) ($$('.mr input', w).find(x => !x.value) || $('textarea', w)).focus({ preventScroll: true }); }
  };

  // ---------- Terminal: a simulation. What you type is only ever looked up in the list of commands below. ----------
  apps.terminal = {
    name: 'Terminal', w: 780, h: 520,
    menu: [{ label: 'Clear the screen', key: 'Ctrl L', run: w => w._run('clear') }, { label: 'List commands', run: w => w._run('help') }],
    state: w => ({ hist: w._hist.slice(-20) }),
    init(b, w) {
      const PS = '<i class="u">joelito@cebu</i> <i class="d">~ %</i>';
      b.innerHTML = `<div class="term"><div class="tscr"><div class="out" role="log" aria-live="polite"></div><label class="pr"><span>${PS}</span><span class="in"><span class="gh" aria-hidden="true"></span><input aria-label="Terminal input" role="combobox" aria-autocomplete="list" aria-controls="tSug" aria-expanded="true" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go"></span></label></div><div class="sug" id="tSug" role="listbox" aria-label="Suggestions"></div></div>`;
      const scr = $('.tscr', b), out = $('.out', b), inp = $('input', b), gh = $('.gh', b), sug = $('.sug', b), hist = w._hist = []; let hi = 0, opts = [], at = -1, held = '';
      const print = h => { const d = document.createElement('div'); d.innerHTML = h || '&nbsp;'; out.appendChild(d); };
      const dim = s => `<i class="d">${esc(s)}</i>`, hd = s => `<b>${esc(s)}</b>`, cmd = (c, t = c) => `<button data-run="${esc(c)}">${esc(t)}</button>`;
      const link = (u, t) => `<a href="${esc(u)}" ${/^http/.test(u) ? 'target="_blank" rel="noopener"' : ''}>${esc(t)}</a>`;
      const table = (rows, cls = '') => `<div class="tbl ${cls}">${rows.map(r => r.map(c => `<span>${c}</span>`).join('')).join('')}</div>`;
      const FILMS = apps.cinema ? window.JoelitoFilms.published : [], M = JOS.music, tracks = () => arr(M && M.tracks);
      const byName = (list, a, name, id) => /^\d+$/.test(a) ? list[a - 1] : list.find(x => id(x) === a) || list.find(x => name(x).toLowerCase().startsWith(a)) || list.find(x => name(x).toLowerCase().includes(a));
      // the closest word, for a typo
      const near = (a, list) => {
        const dist = (s, t) => { let p = [...Array(t.length + 1).keys()], o = []; for (let i = 1; i <= s.length; i++) { const r = [i]; for (let j = 1; j <= t.length; j++) { r[j] = Math.min(p[j] + 1, r[j - 1] + 1, p[j - 1] + (s[i - 1] !== t[j - 1])); if (i > 1 && j > 1 && s[i - 1] === t[j - 2] && s[i - 2] === t[j - 1]) r[j] = Math.min(r[j], o[j - 2] + 1); } o = p; p = r; } return p[t.length]; };
        const [d, x] = list.map(x => [dist(a, x), x]).sort((m, n) => m[0] - n[0])[0] || []; return d <= Math.max(1, Math.floor(a.length / 3)) ? x : null;
      };
      const miss = (what, a, list, pre) => { const n = near(a, list); return [`${what}: nothing called ${hd(a)}.${n ? ` Did you mean ${cmd(pre + n)}?` : ''}`]; };
      const entry = e => [`${hd(e.title)}  ${dim(`${e.org}, ${e.when}`)}`, `<p>${esc(e.text)}</p>`, ...arr(e.projects).map(s => cmd('open ' + s))];
      // the parts of `music`: [what to type, what it does]
      const MUSIC = [['play', 'start, or go on'], ['pause', 'hold the song'], ['next', 'the next song'], ['previous', 'the song before'], ['stop', 'stop and go quiet'], ['shuffle', 'mix the order'], ['list', 'every song here'], ['search', ''], ['now', 'what is playing'], ['favorite', 'keep this song, or let it go'], ['volume 50', 'from 0 to 100'], ['lyrics on', 'words on the desktop'], ['lyrics off', ''], ['visualizer on', 'a desktop that moves with the song'], ['visualizer off', ''], ['wallpaper', 'the look of the desktop while music plays'], ['wallpaper cinema', ''], ['wallpaper original', '']];
      const SCENES = [['original', 'the wallpaper, untouched'], ['gentle', 'your wallpaper, gently lit'], ['silk', 'red silk'], ['midnight', 'moonlight and shadow'], ['golden', 'the last sun of the day'], ['cherry', 'dark cherry and wine'], ['dream', 'soft focus'], ['aura', 'the colours of the artwork'], ['cinema', 'the music video']];
      const C = {
        help: ['this list', () => [table(Object.entries(C).filter(c => c[1][0]).map(([k, v]) => [cmd(k), dim(v[0])])), '', dim('Tab goes through the suggestions. The up arrow brings back earlier commands.')]],
        about: ['a short introduction', () => [`<p>${esc(ME.about)}</p>`, `<p>${esc(arr(ME.goals).join(' '))}</p>`, dim(ME.availability + '.')]],
        whoami: ['who is this', () => [esc(`${ME.name}, ${ME.program} student at ${ME.school}, ${ME.location}`)]],
        projects: ['everything I have built', () => [table(P.map((p, i) => [dim(i + 1), cmd('open ' + p.slug, p.name), dim([p.category, p.status].filter(Boolean).join(', '))]), 'n'), '', `${dim('Open one with')} ${cmd('open ' + P[0].slug)} ${dim('or')} ${cmd('open 1')}`]],
        open: ['open a project or an app by name', a => {
          if (!a) return [`${dim('Usage: open <project, number or app>. For example')} ${cmd('open ' + P[0].slug)}`];
          if (/^(site|website|browser)$/.test(a)) a = 'portfolio';
          if (Object.hasOwn(apps, a)) { JOS.act('open:' + a); return [`Opening ${esc(apps[a].name)}`]; }
          const p = byName(P, a, x => x.name, x => x.slug); if (p) { JOS.act('proj:' + p.slug); return [`Opening ${hd(p.name)}`]; }
          return [...miss('open', a, [...P.map(x => x.slug), ...Object.keys(apps)], 'open '), dim('Type projects to see the names.')];
        }],
        skills: ['what I work with', () => window.TOOLS.categories.flatMap((c, i) => [i ? '' : null, hd(c.name), `<p>${esc(c.tools.map(t => t.name).join(', '))}</p>`]).filter(x => x !== null)],
        experience: ['internship and capstone', () => arr(D.experience).filter(e => e.org !== ME.school).flatMap((e, i) => [...(i ? [''] : []), ...entry(e)])],
        education: ['where I study', () => arr(D.experience).filter(e => e.org === ME.school).flatMap(entry)],
        contact: ['how to reach me', () => [table([[dim('email'), link('mailto:' + ME.email, ME.email)], [dim('github'), link(ME.github, ME.github.replace('https://', ''))]]), `${cmd('mail')} ${dim('starts a message here')}`]],
        mail: ['write to me', () => { JOS.act('open:mail'); return ['Opening Mail']; }],
        github: ['open my GitHub in a new tab', () => { const t = window.open(ME.github, '_blank'); if (t) t.opener = null; return [`${t ? 'Opened' : 'Your browser blocked the new tab. Open'} ${link(ME.github, ME.github.replace('https://', ''))}`]; }],
        ...(FILMS.length ? {
          cinema: ['open the Cinema app', () => { JOS.act('open:cinema'); return ['Opening Cinema']; }],
          films: ['my films', () => [table(FILMS.map((f, i) => [dim(i + 1), cmd('watch ' + f.id, f.title), dim(`${window.Cinema.clock(f.duration)}  ${f.genre}`)]), 'n')]],
          watch: ['play a film by name', a => {
            if (!a) return [`${dim('Usage: watch <film or number>. For example')} ${cmd('watch ' + FILMS[0].id)}`];
            const f = byName(FILMS, a, x => x.title, x => x.id); if (!f) return [...miss('watch', a, FILMS.map(x => x.id), 'watch '), dim('Type films to see the names.')];
            JOS.act('film:' + f.id); return [`Opening ${hd(f.title)}`];
          }]
        } : {}),
        ...(M ? {
          music: ['play and control music, from play to wallpaper', a => {
            const say = t => `${hd(t.title)} ${dim('by ' + t.artist)}`, now = () => `${M.playing ? 'Playing' : 'Paused'}: ${say(M.track)} ${dim(`${M.clock(M.time)} of ${M.clock(M.duration)}`)}`, idle = [`${dim('Nothing is playing.')} ${cmd('music play')} ${dim('starts')} ${esc(M.track.title)}`];
            const songs = l => table(l.map(t => { const i = tracks().indexOf(t) + 1; return [dim(i), cmd('music ' + i, t.title), dim(t.artist)]; }), 'n'), [k, ...r] = (a || '').split(/\s+/), v = r.join(' '), usage = (...l) => [`${dim('Usage:')} ${l.map(x => cmd('music ' + x)).join(dim(', '))}`];
            const flip = { on: true, off: false }[v], started = () => [`Playing ${say(M.track)}. ${cmd('music pause')} ${dim('stops it.')}`];
            if (!k) return [M.on ? now() : idle[0], '', table(MUSIC.filter(m => m[1]).map(([c, d]) => [cmd('music ' + c), dim(d)]))];
            const DO = {
              list: () => [songs(tracks()), '', M.on ? now() : idle[0]], now: () => M.on ? [now(), dim(`Volume ${Math.round(M.volume * 100)}, shuffle ${M.shuffle ? 'on' : 'off'}, repeat ${M.repeat}`)] : idle,
              play: () => { if (v) return song(v); M.play(); return started(); }, pause: () => { if (!M.playing) return M.on ? [dim('It is paused already.')] : idle; M.pause(); return ['Paused']; }, stop: () => { if (!M.on) return idle; M.stop(); return ['Stopped']; },
              next: () => { M.next(); return started(); }, previous: () => { M.on && M.time > 4 && M.seek(0); M.prev(); return started(); }, shuffle: () => { if (v && flip == null) return usage('shuffle on', 'shuffle off'); M.shuffle = flip ?? !M.shuffle; return [`Shuffle is ${M.shuffle ? 'on' : 'off'}`]; },
              search: () => { if (!v) return [`${dim('Usage: music search <words>. For example')} ${cmd('music search ' + tracks()[0].artist.toLowerCase())}`]; const w = v.split(/\s+/), l = tracks().filter(t => w.every(x => `${t.title} ${t.artist} ${t.album || ''}`.toLowerCase().includes(x))); return [l.length ? songs(l) : dim(`Nothing called “${v}” in this collection.`), `<button data-find="${esc(v)}">Search Apple Music for “${esc(v)}”</button> ${dim('opens Afterglow')}`]; },
              volume: () => { if (!v) return [`Volume is ${Math.round(M.volume * 100)}. ${dim('Set it with')} ${cmd('music volume 50')}`]; const n = +v.replace('%', ''); if (!(n >= 0 && n <= 100)) return [`music volume: use a number from 0 to 100, like ${cmd('music volume 50')}`]; M.volume = n / 100; return [`Volume is now ${Math.round(M.volume * 100)}`]; },
              lyrics: () => { if (flip == null) return [`Lyrics on the desktop are ${M.get('lyrics') && M.get('effects') ? 'on' : 'off'}.`, ...usage('lyrics on', 'lyrics off')]; M.set(flip ? { lyrics: true, effects: true } : { lyrics: false }); return [`Lyrics on the desktop are ${v}`, ...(flip && !M.lines() ? [dim(`${M.track.title} has no timed lyrics, so you will see its visualizer.`)] : [])]; },
              visualizer: () => { if (flip == null) return [`The living desktop is ${M.lively ? 'on' : 'off'}.`, ...usage('visualizer on', 'visualizer off')]; M.set(flip ? { living: true, effects: true, scene: M.get('scene') === 'original' ? null : M.get('scene') } : { living: false }); return [`The living desktop is ${v}`, ...(flip && !M.playing ? [dim('It moves while music plays.')] : [])]; },
              wallpaper: () => { const mine = M.get('scene') || 'gentle', on = M.get('effects') && M.get('living'); if (!v) return [table(SCENES.map(([s, d]) => [cmd('music wallpaper ' + s, s), dim(d + (s === (on ? mine : 'original') ? ' (now)' : ''))]))]; if (!SCENES.some(s => s[0] === v)) return miss('music wallpaper', v, SCENES.map(s => s[0]), 'music wallpaper '); M.set({ scene: v === 'gentle' ? null : v, ...(v !== 'original' && { living: true, effects: true }) });
                return [v === 'original' ? 'Your wallpaper is as it was' : `Music wallpaper set to ${hd(v)}`, ...(v === 'cinema' && !M.track.video ? [dim(`${M.track.title} has no music video.`) + (tracks().some(t => t.video) ? ` ${cmd('music ' + (tracks().findIndex(t => t.video) + 1), tracks().find(t => t.video).title)} ${dim('has one.')}` : '')] : v !== 'original' && !M.playing ? [dim('You will see it while music plays.')] : [])]; },
              favorite: () => { M.like(); return [M.liked(M.track) ? `Added ${say(M.track)} to Favorites` : `Removed ${say(M.track)} from Favorites`]; }
            };
            const song = n => { const t = byName(tracks(), n, x => x.title, x => x.title.toLowerCase()); if (!t) return [...miss('music', n, [...tracks().map(x => x.title.toLowerCase()), ...MUSIC.map(m => m[0].split(' ')[0])], 'music '), `${cmd('music search ' + n)} ${dim('looks further.')}`]; M.start(t); return started(); };
            const c = { prev: 'previous', back: 'previous', skip: 'next', favourite: 'favorite', like: 'favorite', vol: 'volume', find: 'search', ls: 'list' }[k] || k;
            return Object.hasOwn(DO, c) ? DO[c]() : song(a);
          }]
        } : {}),
        theme: ['theme light or theme dark', a => { const dark = () => JOS.root.classList.contains('dark'); if (a && !/^(light|dark)$/.test(a)) return [`theme: use ${cmd('theme light')} or ${cmd('theme dark')}`]; JOS.setTheme(a ? a === 'dark' : !dark(), true); return [`Theme is now ${a || (dark() ? 'dark' : 'light')}`]; }],
        wallpaper: ['list wallpapers, or wallpaper <name>', a => { if (!a) return [table(JOS.walls.map(x => [cmd('wallpaper ' + x.id, x.id), dim(x.name)]))]; const x = byName(JOS.walls, a, v => v.name, v => v.id); if (!x) return miss('wallpaper', a, JOS.walls.map(v => v.id), 'wallpaper '); JOS.setWall(x.id); return [`Wallpaper set to ${hd(x.name)}`]; }],
        date: ['the time in Cebu', () => [new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', dateStyle: 'full', timeStyle: 'medium' }).format(new Date()) + ' in Cebu']],
        history: ['what you typed', () => [table(hist.map((h, i) => [dim(i + 1), cmd(h)]), 'n')]],
        neofetch: ['system info, Joelito edition', () => {
          const n = window.TOOLS.categories.reduce((s, c) => s + c.tools.length, 0);
          return [`<div class="nf"><pre class="u" aria-hidden="true">      ▄▄\n      ██\n      ██\n      ██\n  ██  ██\n  ▀████▀</pre>${table([[hd('joelito@cebu'), ''], [dim('OS'), 'Joelito OS'], [dim('Host'), esc(ME.school)], [dim('Packages'), `${P.length} projects, ${FILMS.length} films, ${n} tools`], [dim('Theme'), JOS.root.classList.contains('dark') ? 'dark' : 'light'], [dim('Status'), esc(ME.availability)]])}</div>`];
        }],
        clear: ['clear the screen', () => { out.textContent = ''; return []; }],
        exit: ['close the terminal', () => { wm.close(w); return []; }],
        echo: ['', a => [esc(a)]],
        sudo: ['', a => { if (a !== 'hire-me') return ['joelito is not in the sudoers file. This will be reported to nobody.']; setTimeout(() => wm.open('mail', { subject: 'Internship' }), 900); return ['[sudo] password for recruiter: ********', '<i class="g">Access granted.</i> Opening a message to Joelito']; }]
      };
      C.ls = ['', C.projects[1]]; if (C.films) C.filmography = ['', C.films[1]];
      const ARGS = {
        open: () => [...P.map(p => [p.slug, p.category]), ...Object.keys(apps).map(k => [k, 'App'])], watch: () => FILMS.map(f => [f.id, f.genre]), wallpaper: () => JOS.walls.map(x => [x.id, x.name]), theme: () => [['light', ''], ['dark', '']],
        music: () => [...MUSIC, ...SCENES.map(([k, d]) => ['wallpaper ' + k, d]).filter(s => !MUSIC.some(m => m[0] === s[0])), ...tracks().map(t => [t.title.toLowerCase(), t.artist])]
      };
      const START = ['help', 'projects', C.films ? 'films' : 'skills', 'about', 'experience', 'contact'];
      const need = c => c === 'open' || c === 'watch';

      function run(raw) {
        const line = raw.trim(); print(`${PS} ${esc(line)}`); out.lastChild.className = 'cmd'; if (!line) return end();
        if (hist[hist.length - 1] !== line) hist.push(line); hi = hist.length;
        const [c, ...r] = line.split(/\s+/), k = c.toLowerCase(), a = r.join(' ');
        if (Object.hasOwn(C, k)) C[k][1](k === 'echo' ? a : a.toLowerCase()).forEach(print);
        else { const p = byName(P, k, x => x.name, x => x.slug), n = near(k, Object.keys(C)); print(`Command not found: ${hd(c)}.${n ? ` Did you mean ${cmd([n, ...r].join(' '))}?` : k.length > 2 && !/^\d+$/.test(k) && p ? ` To see the project, use ${cmd('open ' + p.slug)}` : ` ${cmd('help')} ${dim('lists what works.')}`}`); }
        end();
      }
      w._run = l => { run(l); suggest(); };
      function matches(v) {
        if (!v.trim()) return START.map(c => ({ v: c, t: c }));
        const sp = v.indexOf(' '); if (sp < 0) return Object.keys(C).filter(k => C[k][0] && k.startsWith(v.toLowerCase())).map(k => ({ v: k + (need(k) ? ' ' : ''), t: k, d: C[k][0] }));
        const c = v.slice(0, sp).toLowerCase(), word = v.slice(sp + 1).toLowerCase(); return Object.hasOwn(ARGS, c) ? ARGS[c]().filter(x => x[0].startsWith(word)).map(([t, d]) => ({ v: `${c} ${t}`, t, d })) : [];
      }
      function suggest(keep) {
        const v = inp.value; if (!keep) { opts = matches(v); at = -1; held = v; }
        const g = !keep && v && opts[0] && opts[0].v.toLowerCase().startsWith(v.toLowerCase()) ? opts[0].v.slice(v.length) : ''; gh.innerHTML = g ? `<i>${esc(v)}</i>${esc(g)}` : '';
        sug.innerHTML = opts.map((o, i) => `<button role="option" id="tS${i}" tabindex="-1" data-i="${i}" aria-selected="${i === at}">${esc(o.t)}${o.d ? `<small>${esc(o.d)}</small>` : ''}</button>`).join('') || `<p>${v.includes(' ') ? 'Enter runs it' : 'No command starts with that'}</p>`;
        at >= 0 ? inp.setAttribute('aria-activedescendant', 'tS' + at) : inp.removeAttribute('aria-activedescendant');
        const s = $('[aria-selected=true]', sug); if (s) sug.scrollLeft = s.offsetLeft - 40; else sug.scrollLeft = 0;
      }
      const end = () => { scr.scrollTop = scr.scrollHeight; }, put = v => { inp.value = v; inp.setSelectionRange(v.length, v.length); };
      inp.addEventListener('input', () => suggest());
      inp.addEventListener('keydown', e => {
        const v = inp.value;
        if (e.key === 'Enter') { e.preventDefault(); inp.value = ''; run(v); suggest(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); if (hi > 0) put(hist[--hi]); suggest(); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); hi = Math.min(hi + 1, hist.length); put(hist[hi] || ''); suggest(); }
        else if (e.key === 'ArrowRight' && gh.textContent && inp.selectionStart === v.length) { e.preventDefault(); put(opts[0].v); suggest(); }
        else if (e.key === 'Tab' && v && opts.length && !(e.shiftKey && at < 0)) { // an empty line lets Tab leave the terminal
          e.preventDefault(); if (opts.length === 1) { put(opts[0].v); return suggest(); }
          at = (at + (e.shiftKey ? -1 : 1) + opts.length) % opts.length; put(opts[at].v); suggest(true);
        }
        else if (e.key === 'Escape' && v) { e.stopPropagation(); if (at >= 0) put(held); else inp.value = ''; suggest(); }
        else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); out.textContent = ''; }
      });
      b.addEventListener('click', e => {
        const r = e.target.closest('[data-run]'), s = e.target.closest('[data-i]');
        const q = e.target.closest('[data-find]'); if (q) return wm.open('afterglow', { view: 'search', q: q.dataset.find });
        if (r) { inp.value = ''; run(r.dataset.run); suggest(); }
        else if (s) { const o = opts[s.dataset.i]; if (/ $/.test(o.v)) { put(o.v); suggest(); inp.focus({ preventScroll: true }); return; } inp.value = ''; run(o.v); suggest(); }
        if (!e.target.closest('a') && !String(getSelection()) && !isPhone() && wm.top() === w) inp.focus({ preventScroll: true });
      });
      scr.addEventListener('click', e => { if (isPhone() && !e.target.closest('a,button') && !String(getSelection())) inp.focus({ preventScroll: true }); });
      w._load = l => { hist.push(...arr(l).filter(x => typeof x === 'string').map(x => x.slice(0, 200))); hi = hist.length; };
      w._focus = () => { if (!isPhone()) inp.focus({ preventScroll: true }); end(); };
      [`${hd('Joelito OS')}`, `${dim('Type')} ${cmd('help')} ${dim('to see what this can do, or pick a command below.')}`, ''].forEach(print); suggest();
    },
    show(w, o) { if (o.hist && !w._hist.length) w._load(o.hist); w._focus(); if (o.run) w._run(o.run); }
  };

  // ---------- Help ----------
  apps.help = {
    name: 'Help', w: 620, h: 640,
    menu: [{ label: 'Open the classic portfolio', act: 'site' }],
    init(b) {
      const dl = l => `<dl>${l.map(([k, t]) => `<div><dt>${k.split(' ').map(x => `<kbd>${x}</kbd>`).join(' ')}</dt><dd>${t}</dd></div>`).join('')}</dl>`;
      const end = '<p>Prefer a plain page? <button class="lnk" data-act="site">The classic portfolio</button> has everything too.</p></div>';
      if (isPhone()) {
        b.innerHTML = `<div class="set help"><h3>Getting around</h3><ul>${['Tap an icon or a folder to open it.', 'The arrow at the top left goes back. So does your phone’s own back gesture, or pulling the title bar down.', 'The button at the top right shows the apps you have open.', 'In Projects, swipe the pictures to see more, and tap one twice to enlarge it.', 'Music keeps playing when you leave Afterglow.'].map(t => `<li>${t}</li>`).join('')}</ul>${end}`; return;
      }
      b.innerHTML = `<div class="set help"><h3>Getting around</h3><p>Click a folder or a dock icon to open it. Drag a window by its title bar, or by any edge to resize it. Drag it against the side of the screen to fill that half. Double-click the title bar to maximize. Right-click the desktop or a project for more.</p>
        <h3>Desktop</h3>${dl([['Ctrl K', 'Search apps, projects and films'], ['Ctrl `', 'Switch between open windows'], ['F6', 'Go to the next window'], ['Ctrl Shift ← →', 'Fill the left or right half'], ['Ctrl Shift ↑ ↓', 'Maximize, or restore and minimize'], ['Ctrl D', 'Switch between light and dark'], ['Esc', 'Close the front window']])}
        <h3>Title bar</h3><p>Press Tab until the title bar is outlined, then use these keys.</p>${dl([['← ↑ ↓ →', 'Move the window'], ['Shift ← ↑ ↓ →', 'Resize it'], ['Enter', 'Maximize, or restore the size']])}
        <h3>Projects</h3>${dl([['← ↑ ↓ →', 'Choose a project'], ['Enter', 'Open it'], ['Space', 'Quick preview'], ['← →', 'Next picture, in an open project'], ['Backspace', 'Go back']])}
        <h3>Afterglow</h3>${dl([['Space', 'Play or pause'], ['← →', 'Five seconds back or ahead'], ['↑ ↓', 'Volume'], ['N P', 'Next or previous track'], ['S R M', 'Shuffle, repeat, mute']])}
        <h3>Terminal</h3>${dl([['Tab', 'Go through the suggestions'], ['↑ ↓', 'Earlier commands'], ['Ctrl L', 'Clear the screen']])}${end}`;
    }
  };
})();
