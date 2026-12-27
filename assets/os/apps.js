// Joelito OS apps: Projects, About, Terminal, Mail, Settings, Help. All content comes from assets/data.
(() => {
  const { $, $$, esc, apps, wm, I, pref, isPhone } = JOS, D = window.PORTFOLIO, P = D.projects, ME = D.person;
  const arr = v => v == null ? [] : Array.isArray(v) ? v.filter(Boolean) : [v];
  const day = d => new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(d));
  const recent = () => [...P].sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
  const featured = () => P.filter(p => p.featured).sort((a, b) => a.featured - b.featured);
  JOS.ext = (href, text, cls = 'btn') => `<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener">${esc(text)}${I.ui.out}<span class="sr">(opens in a new tab)</span></a>`;
  const tone = p => p.tone ? `--pbg:${p.tone.bg};--pink:${p.tone.ink};--pac:${p.tone.accent}` : '';
  const thumb = JOS.thumb = p => {
    const c = p.coverImage;
    return c ? `<span class="th ${c.kind || ''}" style="${tone(p)}"><img src="${esc(c.small || c.src)}" alt="" loading="lazy" draggable="false"></span>` : `<span class="th none" style="${tone(p)}"><span>${esc(p.name)}</span></span>`;
  };

  // ---------- Projects ----------
  const SETS = [
    { id: 'work', name: 'Selected Work', list: featured }, { id: 'all', name: 'All Projects', list: () => P }, { id: 'recent', name: 'Recently Updated', list: () => recent().slice(0, 6) },
    ...arr(D.collections).map(({ id, name }) => ({ id, name, list: () => P.filter(p => arr(p.collections).includes(id)) })).filter(s => s.list().length)
  ];
  apps.projects = {
    name: 'Projects', w: 1060, h: 680,
    init(b, w) {
      b.innerHTML = `<div class="fx"><nav class="side" aria-label="Collections">${SETS.map(s => `<button data-set="${s.id}"><span>${s.name}</span><small>${s.list().length}</small></button>`).join('')}</nav>
        <div class="fmain"><div class="ftool"><label class="find">${I.ui.search}<input type="search" placeholder="Search projects" aria-label="Search projects" autocomplete="off" spellcheck="false"></label>
          <label class="sel"><span class="sr">Sort by</span><select><option value="">Curated order</option><option value="recent">Recently updated</option><option value="name">Name</option><option value="status">Status</option></select></label>
          <div class="seg" role="group" aria-label="View"><button data-view="grid" aria-label="Grid view">${I.ui.grid}</button><button data-view="list" aria-label="List view">${I.ui.list}</button></div></div>
          <div class="fbody" tabindex="-1"></div><div class="fstat" aria-live="polite"></div></div></div>`;
      const body = $('.fbody', b), q = $('input', b), sort = $('select', b), stat = $('.fstat', b), main = $('.fmain', b);
      let set = 'work', view = pref.get('osView', 'grid'), cur = null, shown = [];
      function list(focusSlug) {
        cur = null; main.classList.remove('detail'); wm.setTitle(w, 'Projects');
        const s = SETS.find(x => x.id === set) || SETS[1], t = q.value.trim().toLowerCase();
        shown = (t ? P : s.list()).filter(p => !t || [p.name, p.category, p.description, p.status, ...arr(p.technologies)].join(' ').toLowerCase().includes(t));
        if (sort.value === 'recent') shown = recent().filter(p => shown.includes(p));
        if (sort.value === 'name' || sort.value === 'status') shown = [...shown].sort((x, y) => String(x[sort.value]).localeCompare(y[sort.value]));
        $$('[data-set]', b).forEach(x => x.setAttribute('aria-current', !t && x.dataset.set === set));
        $$('[data-view]', b).forEach(x => x.setAttribute('aria-pressed', x.dataset.view === view));
        body.className = 'fbody ' + view;
        body.innerHTML = shown.length ? shown.map(p => `<button class="file" data-p="${esc(p.slug)}">${thumb(p)}<span class="nm"><b>${esc(p.name)}</b><small>${esc(p.category)}</small></span><span class="c st">${esc(p.status)}</span><span class="c dt">${p.updatedAt ? day(p.updatedAt) : p.year}</span></button>`).join('')
          : `<p class="none">Nothing here matches “${esc(q.value.trim())}”. <button class="lnk" data-clear>Clear search</button></p>`;
        stat.textContent = `${shown.length} ${shown.length === 1 ? 'project' : 'projects'}${t ? ' found in All Projects' : ''}`;
        body.scrollTop = 0;
        if (focusSlug) { const f = $(`[data-p="${focusSlug}"]`, body); f && f.focus(); }
      }
      function detail(p, push = true) {
        if (!shown.includes(p)) shown = P;
        if (!cur && push) wm.step();
        cur = p; main.classList.add('detail'); wm.setTitle(w, p.name); body.className = 'fbody one';
        const shots = arr(p.screenshots).length ? p.screenshots : arr(p.coverImage), i = shown.indexOf(p), n = shown.length;
        const sec = (h, v) => arr(v).length ? `<section><h4>${h}</h4>${arr(v).map(t => `<p>${esc(t)}</p>`).join('')}</section>` : '';
        const feats = arr(p.features);
        body.innerHTML = `<div class="dbar"><button class="btn quiet" data-list>${I.ui.back}All in ${esc((SETS.find(s => s.id === set) || SETS[1]).name)}</button><span>${n > 1 ? `<button class="tbb" data-go="${(i - 1 + n) % n}" aria-label="Previous: ${esc(shown[(i - 1 + n) % n].name)}">${I.ui.back}</button><button class="tbb" data-go="${(i + 1) % n}" aria-label="Next: ${esc(shown[(i + 1) % n].name)}">${I.ui.next}</button>` : ''}</span></div>
          ${shots.length ? `<div class="shots" style="${tone(p)}" tabindex="0" role="group" aria-label="${esc(p.name)} screenshots">${shots.map(s => `<figure class="${s.kind || ''}"><img src="${esc(s.src)}" alt="${esc(s.alt || p.name + ' screenshot')}" loading="lazy" ${s.w ? `width="${s.w}" height="${s.h}"` : ''}></figure>`).join('')}</div>` : `<div class="shots none" style="${tone(p)}"><span>${esc(p.name)}</span></div>`}
          <div class="dcols"><div class="dmain"><h3 tabindex="-1">${esc(p.name)}</h3><p class="lead">${esc(p.description)}</p>${sec('Overview', arr(p.longDescription).filter(t => t !== p.description))}${sec('My part', p.role)}
            ${feats.length ? `<section><h4>What it does</h4><ul>${feats.map(f => `<li>${esc(typeof f === 'string' ? f : f.title || f.name || '')}</li>`).join('')}</ul></section>` : ''}${sec('Where it is now', p.progress)}</div>
            <aside><div class="acts">${p.demoUrl ? JOS.ext(p.demoUrl, p.demoLabel || 'Open live site', 'btn main') : ''}${p.githubUrl && p.visibility !== 'private' ? JOS.ext(p.githubUrl, 'View code') : ''}<button class="btn" data-act="case:${esc(p.slug)}">Full case study</button></div>
            <dl><div><dt>Type</dt><dd>${esc(p.category)}</dd></div>${p.status ? `<div><dt>Status</dt><dd>${esc(p.status)}</dd></div>` : ''}<div><dt>Year</dt><dd>${esc(p.year)}</dd></div>${p.updatedAt ? `<div><dt>Updated</dt><dd>${day(p.updatedAt)}</dd></div>` : ''}<div><dt>Built with</dt><dd>${esc([...arr(p.technologies), ...arr(p.alsoUses)].join(', '))}</dd></div></dl>
            ${p.visibility === 'private' ? '<p class="note">The code for this one is private.</p>' : ''}</aside></div>`;
        body.scrollTop = 0; stat.textContent = n > 1 ? `${i + 1} of ${n}` : '';
        $('h3', body).focus({ preventScroll: true });
      }
      w._back = () => { if (!cur) return false; list(cur.slug); return true; };
      w._detail = slug => { const p = P.find(x => x.slug === slug); if (p) detail(p); };
      w._set = id => { set = id; q.value = ''; list(); };
      q.addEventListener('input', () => list()); sort.addEventListener('change', () => list());
      b.addEventListener('click', e => {
        const t = e.target.closest('button'); if (!t) return; const d = t.dataset;
        if (d.set) { if (cur && isPhone()) return wm.back(); q.value = ''; set = d.set; list(); }
        else if (d.view) { view = d.view; pref.set('osView', view); list(); }
        else if (d.p) detail(P.find(x => x.slug === d.p));
        else if ('list' in d) { isPhone() ? wm.back() : w._back(); }
        else if (d.go) detail(shown[+d.go]);
        else if ('clear' in d) { q.value = ''; list(); q.focus(); }
      });
      body.addEventListener('keydown', e => {
        if (cur) { if (e.target.closest('.shots')) return; const n = shown.length, i = shown.indexOf(cur); if (n > 1 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); detail(shown[(i + (e.key === 'ArrowRight' ? 1 : -1) + n) % n]); } if (e.key === 'Backspace') w._back(); return; }
        const f = $$('.file', body), i = f.indexOf(e.target); if (i < 0) return;
        const cols = view === 'list' ? 1 : f.filter(x => x.offsetTop === f[0].offsetTop).length;
        const n = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + cols, ArrowUp: i - cols, Home: 0, End: f.length - 1 }[e.key];
        if (n == null) return; e.preventDefault(); f[Math.min(Math.max(n, 0), f.length - 1)].focus();
      });
      list();
    },
    show(w, o) { if (o.set) w._set(o.set); if (o.project) w._detail(o.project); }
  };

  // ---------- About ----------
  apps.about = {
    name: 'About Joelito', w: 860, h: 600,
    init(b) {
      const bio = arr(ME.bio || ME.about || ME.intro), xp = arr(D.experience), when = e => e.period || e.when || e.date || e.year || '';
      const facts = [['Lives in', ME.location], ['Studies', [ME.program, ME.school].filter(Boolean).join(', ')], ['Interested in', arr(ME.interests).join(', ')], ['Working toward', arr(ME.goals || ME.goal).join(' ')], ['Right now', ME.availability]].filter(f => f[1]);
      b.innerHTML = `<div class="ab"><div class="abp"><img src="${esc(ME.photo)}" alt="Portrait of ${esc(ME.name)} in a graduation gown"></div><div class="abt"><h3>${esc(ME.name)}</h3>${ME.headline || ME.title ? `<p class="lead">${esc(ME.headline || ME.title)}</p>` : ''}
        ${bio.map(t => `<p>${esc(t)}</p>`).join('')}<dl>${facts.map(f => `<div><dt>${f[0]}</dt><dd>${esc(f[1])}</dd></div>`).join('')}</dl>
        ${xp.length ? `<h4>Experience and education</h4><ol class="xp">${xp.map(e => `<li><span>${esc(when(e))}</span><div><b>${esc(e.title || e.role || e.name)}</b>${esc(e.org || e.organization || e.place || '')}</div></li>`).join('')}</ol>` : ''}
        <div class="acts"><button class="btn main" data-act="open:mail">Write to me</button>${JOS.ext(ME.github, 'GitHub')}${ME.resumeUrl ? JOS.ext(ME.resumeUrl, 'Resume') : ''}</div></div></div>`;
    }
  };

  // ---------- Mail ----------
  const draft = {};
  apps.mail = {
    name: 'Mail', w: 640, h: 560,
    init(b, w) {
      b.innerHTML = `<form class="mail" novalidate><div class="mr"><span>To</span><output>${esc(ME.name)} <small>${esc(ME.email)}</small></output></div>
        <div class="mr"><label for="mName">Your name</label><input id="mName" name="name" autocomplete="name" required></div><div class="mr"><label for="mSub">Subject</label><input id="mSub" name="subject" required></div>
        <textarea name="body" aria-label="Message" placeholder="An internship, a project, a question. Anything is fine." required></textarea>
        <div class="mf"><span role="status">Send opens your own email app with this filled in.</span><button type="button" class="btn" data-act="copy">Copy address</button><button class="btn main">Send</button></div></form>`;
      const f = $('form', b), msg = $('[role=status]', b);
      for (const k in draft) f.elements[k].value = draft[k];
      f.addEventListener('input', e => { draft[e.target.name] = e.target.value; e.target.removeAttribute('aria-invalid'); });
      f.addEventListener('submit', e => {
        e.preventDefault();
        const bad = [...f.elements].find(x => x.required && !x.value.trim());
        if (bad) { bad.setAttribute('aria-invalid', 'true'); bad.focus(); msg.textContent = { name: 'Add your name so I know who is writing.', subject: 'Add a subject.', body: 'Write a message first.' }[bad.name]; return; }
        location.href = `mailto:${ME.email}?subject=${encodeURIComponent(f.elements.subject.value)}&body=${encodeURIComponent(f.elements.body.value + '\n\n' + f.elements.name.value)}`;
        msg.textContent = 'Your email app should be open now. If nothing happened, copy the address instead.';
      });
      w._subject = s => { if (!f.elements.subject.value) f.elements.subject.value = draft.subject = s; };
    },
    show(w, o) { if (o.subject) w._subject(o.subject); if (!isPhone()) ($('input:placeholder-shown,input', w)).focus({ preventScroll: true }); }
  };

  // ---------- Terminal ----------
  apps.terminal = {
    name: 'Terminal', w: 740, h: 470,
    init(b, w) {
      const PS = '<i class="u">joelito@cebu</i> <i class="d">~ %</i>';
      b.innerHTML = `<div class="term"><div class="out" role="log" aria-live="polite"></div><label class="pr"><span>${PS}</span><input aria-label="Terminal input" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go"></label></div>`;
      const term = $('.term', b), out = $('.out', b), inp = $('input', b), hist = []; let hi = 0;
      const print = h => { const d = document.createElement('div'); d.innerHTML = h || '&nbsp;'; out.appendChild(d); };
      const y = s => `<i class="y">${s}</i>`, dim = s => `<i class="d">${esc(s)}</i>`, hd = s => `<b>${esc(s)}</b>`, pad = (s, n) => esc(String(s).padEnd(n));
      const link = (u, t) => `<a href="${esc(u)}" ${/^http/.test(u) ? 'target="_blank" rel="noopener"' : ''}>${esc(t)}</a>`;
      const find = q => { const n = parseInt(q, 10); return n ? P[n - 1] : P.find(p => p.slug === q) || P.find(p => p.name.toLowerCase().startsWith(q)); };
      const FILMS = apps.cinema ? window.JoelitoFilms.published : [];
      const appIds = Object.keys(apps), walls = () => JOS.walls.map(x => x.id);
      const C = {
        help: ['this list', () => [hd('Commands'), ...Object.entries(C).filter(c => c[1][0]).map(([k, v]) => `  ${y(pad(k, 12))}${esc(v[0])}`), '', dim('Tab completes, the up arrow brings back what you typed.')]],
        whoami: ['who is this', () => [esc(`${ME.name}, ${ME.program} student at ${ME.school}, ${ME.location}`)]],
        about: ['a short introduction', () => [...arr(ME.bio || ME.about || ME.intro).map(esc), esc(ME.availability)].filter(Boolean)],
        projects: ['everything I have built (also: ls)', () => [...P.map((p, i) => `  ${dim(String(i + 1).padStart(2))}  ${hd(p.name.padEnd(23))}${dim(p.category)}`), '', `${y('open 1')} ${dim('or')} ${y('open ' + P[0].slug)} ${dim('shows one of them')}`]],
        open: ['open a project or app, e.g. open ' + P[0].slug, a => {
          if (!a) return [dim('usage: open <number, project or app>')];
          if (/^(site|website|browser|safari)$/.test(a)) a = 'portfolio';
          if (apps[a]) { JOS.act('open:' + a); return [`opening ${esc(apps[a].name)}`]; }
          const p = find(a); if (p) { JOS.act('proj:' + p.slug); return [`opening ${hd(p.name)}`]; }
          return [`open: nothing called ${esc(a)}`];
        }],
        ...(FILMS.length ? {
          cinema: ['open the Cinema app', () => { JOS.act('open:cinema'); return ['opening Cinema']; }],
          films: ['my films (also: filmography)', () => [...FILMS.map((f, i) => `  ${dim(String(i + 1).padStart(2))}  ${hd(f.title.padEnd(39))}${dim(`${window.Cinema.clock(f.duration)}  ${f.genre}`)}`), '', `${y('watch 1')} ${dim('or')} ${y('watch ' + FILMS[0].id)} ${dim('plays one of them')}`]],
          watch: ['play a film, e.g. watch ' + FILMS[0].id, a => {
            if (!a) return [dim('usage: watch <number or name>')];
            const f = /^\d+$/.test(a) ? FILMS[a - 1] : FILMS.find(x => x.id === a) || FILMS.find(x => (x.id + ' ' + x.title).toLowerCase().includes(a));
            if (!f) return [`watch: no film called ${esc(a)}. ${dim('Type films to see them.')}`];
            JOS.act('film:' + f.id); return [`playing ${hd(f.title)}`];
          }]
        } : {}),
        skills: ['what I work with', () => window.TOOLS.categories.map(c => `${hd(c.name)}\n  ${esc(c.tools.map(t => t.name).join(', '))}`)],
        experience: ['internship and capstone', () => arr(D.experience).filter(e => e.org !== ME.school).flatMap(e => [`${hd(e.title || e.role || e.name)} ${dim([e.org || e.organization, e.period || e.when || e.year].filter(Boolean).join(', '))}`, ...arr(e.text || e.description).map(t => '  ' + esc(t))])],
        education: ['where I study', () => [`${hd(ME.program)}, ${esc(ME.school)}`]],
        contact: ['how to reach me', () => [`${pad('email', 9)}${link('mailto:' + ME.email, ME.email)}`, `${pad('github', 9)}${link(ME.github, ME.github.replace('https://', ''))}`, `${y('mail')} ${dim('starts a message here')}`]],
        mail: ['write to me', () => { JOS.act('open:mail'); return ['opening Mail']; }],
        github: ['open my GitHub', () => { window.open(ME.github, '_blank', 'noopener'); return ['opening ' + link(ME.github, ME.github.replace('https://', ''))]; }],
        theme: ['theme light, theme dark, or just theme', a => { if (a && !/^(light|dark)$/.test(a)) return [dim('usage: theme [light|dark]')]; JOS.setTheme(a ? a === 'dark' : !JOS.root.classList.contains('dark'), true); return [`theme is now ${JOS.root.classList.contains('dark') ? 'dark' : 'light'}`]; }],
        wallpaper: ['wallpaper <name>, or wallpaper to list them', a => { if (!a) return [...JOS.walls.map(x => `  ${y(pad(x.id, 14))}${dim(x.name)}`)]; const x = JOS.walls.find(v => v.id === a || v.name.toLowerCase() === a); if (!x) return [`wallpaper: no ${esc(a)}. ${dim('Type wallpaper to see the names.')}`]; JOS.setWall(x.id); return [`wallpaper set to ${esc(x.name)}`]; }],
        date: ['the time in Cebu', () => [new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', dateStyle: 'full', timeStyle: 'medium' }).format(new Date()) + ' in Cebu']],
        neofetch: ['system info, Joelito edition', () => { const t = window.TOOLS.categories.reduce((n, c) => n + c.tools.length, 0); return ['<i class="u">      ▄▄</i>   <i class="u">joelito</i>@<i class="u">cebu</i>', '<i class="u">      ██</i>   ' + dim('------------'), `<i class="u">      ██</i>   ${hd('OS')}        Joelito OS`, `<i class="u">      ██</i>   ${hd('Host')}      ${esc(ME.school)}`, `<i class="u">  ██  ██</i>   ${hd('Packages')}  ${P.length} projects, ${t} tools`, `<i class="u">  ▀████▀</i>   ${hd('Shell')}     learning by building`, `           ${hd('Status')}    ${esc(ME.availability).toLowerCase()}`]; }],
        echo: ['', a => [esc(a)]],
        clear: ['clear the screen', () => { out.textContent = ''; return []; }],
        exit: ['close the terminal', () => { wm.close(w); return []; }],
        sudo: ['', a => { if (a !== 'hire-me') return ['joelito is not in the sudoers file. This will be reported to nobody.']; setTimeout(() => wm.open('mail', { subject: 'Internship opportunity' }), 900); return ['[sudo] password for recruiter: ********', '<i class="g">access granted.</i> opening a message to Joelito']; }]
      };
      C.ls = ['', C.projects[1]]; if (C.films) C.filmography = ['', C.films[1]];
      function run(raw) {
        const cmd = raw.trim(); print(`${PS} ${esc(cmd)}`); if (!cmd) return;
        if (hist[hist.length - 1] !== cmd) hist.push(cmd); hi = hist.length;
        const [c, ...r] = cmd.split(/\s+/), k = c.toLowerCase(), a = r.join(' ');
        if (Object.hasOwn(C, k)) C[k][1](k === 'echo' ? a : a.toLowerCase()).forEach(print); else print(`command not found: ${esc(c)}. ${dim('Try')} ${y('help')}`);
      }
      const ARGS = { watch: () => FILMS.map(f => f.id), open: () => [...P.map(p => p.slug), ...appIds], wallpaper: walls, theme: () => ['light', 'dark'], sudo: () => ['hire-me'] };
      function complete() {
        const v = inp.value, sp = v.indexOf(' '), pre = sp < 0 ? '' : v.slice(0, sp + 1), word = v.slice(pre.length).toLowerCase();
        const m = (sp < 0 ? Object.keys(C) : (ARGS[v.slice(0, sp)] || (() => []))()).filter(x => x.startsWith(word));
        if (!m.length) return false;
        if (m.length === 1) { inp.value = pre + m[0] + (sp < 0 && ARGS[m[0]] ? ' ' : ''); return true; }
        let s = m[0]; while (!m.every(x => x.startsWith(s))) s = s.slice(0, -1);
        if (s.length > word.length) inp.value = pre + s; else { print(`${PS} ${esc(v)}`); print(dim(m.join('  '))); }
        return true;
      }
      const end = () => { term.scrollTop = term.scrollHeight; };
      inp.addEventListener('keydown', e => {
        if (e.key === 'Enter') { const v = inp.value; inp.value = ''; run(v); end(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); if (hi > 0) inp.value = hist[--hi]; }
        else if (e.key === 'ArrowDown') { e.preventDefault(); hi = Math.min(hi + 1, hist.length); inp.value = hist[hi] || ''; }
        else if (e.key === 'Tab' && !e.shiftKey && inp.value) { if (complete()) { e.preventDefault(); end(); } } // an empty line lets Tab leave the terminal
        else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); out.textContent = ''; }
      });
      term.addEventListener('click', e => { if (!e.target.closest('a') && !String(getSelection())) inp.focus({ preventScroll: true }); });
      w._focus = () => { inp.focus({ preventScroll: true }); end(); };
      [`${hd('Joelito OS')}. Type ${y('help')} to see what this can do.`, ''].forEach(print);
    },
    show(w) { w._focus(); }
  };

  // ---------- Settings ----------
  const ACCENTS = [['crimson', 'Crimson', '#C8102E', '#F0475F'], ['clay', 'Clay', '#96492A', '#E58D66'], ['moss', 'Moss', '#4C6135', '#A9C28A'], ['harbour', 'Harbour', '#2A5674', '#86B6D6'], ['graphite', 'Graphite', '#3F3F45', '#CFCDC8']];
  JOS.setAccent = id => {
    const a = ACCENTS.find(x => x[0] === id) || ACCENTS[0], s = JOS.scr.style;
    if (a === ACCENTS[0]) { s.removeProperty('--accent'); } else s.setProperty('--accent', `light-dark(${a[2]},${a[3]})`);
    pref.set('osAccent', a[0]);
  };
  apps.settings = {
    name: 'Settings', w: 680, h: 640,
    init(b, w) {
      const paint = () => {
        const dark = JOS.root.classList.contains('dark'), on = (k, v, d) => pref.get(k, d) === v, y = b.scrollTop, foc = b.contains(document.activeElement) && document.activeElement.dataset.k;
        const seg = (label, k, opts, cur) => `<div class="row"><span>${label}</span><div class="seg text" role="group" aria-label="${label}">${opts.map(([v, n]) => `<button data-k="${k}:${v}" aria-pressed="${v === cur}">${n}</button>`).join('')}</div></div>`;
        const sw = (label, note, k, v) => `<div class="row"><span>${label}<small>${note}</small></span><button class="switch" role="switch" aria-checked="${v}" aria-label="${label}" data-k="${k}"></button></div>`;
        b.innerHTML = `<div class="set"><h3>Appearance</h3>${seg('Theme', 'theme', [['light', 'Light'], ['dark', 'Dark']], dark ? 'dark' : 'light')}
          <div class="row"><span>Accent</span><div class="acc" role="group" aria-label="Accent color">${ACCENTS.map(a => `<button data-k="accent:${a[0]}" aria-pressed="${on('osAccent', a[0], 'crimson')}" aria-label="${a[1]}" title="${a[1]}" style="--c:${dark ? a[3] : a[2]}"></button>`).join('')}</div></div>
          <div class="wps" role="group" aria-label="Wallpaper">${JOS.walls.map(x => `<button data-k="wall:${x.id}" aria-pressed="${x === JOS.wall}"><img src="${esc(x.small || x.src)}" alt="" loading="lazy" style="object-position:${x.focus || '50% 50%'}"><span>${esc(x.name)}</span></button>`).join('')}</div>
          ${JOS.wall && JOS.wall.credit ? `<p class="note">Photo: ${esc(JOS.wall.credit)}</p>` : ''}
          <h3>Motion and sound</h3>${sw('Reduce motion', 'Windows and wallpapers change without animation', 'motion', on('osMotion', 'reduce', 'auto'))}${sw('Interface sounds', 'Quiet clicks when windows open and close', 'sound', on('osSound', 'on', 'off'))}
          <h3>The desk</h3>${seg('3D quality', 'quality', [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['ultra', 'Ultra']], pref.get('osQuality', 'auto'))}
          <div class="acts"><button class="btn" data-act="desk">Go back to the desk</button><button class="btn" data-act="site">Open the classic portfolio</button></div>
          <h3>Reset</h3><div class="row"><span>Desktop preferences<small>Theme, accent, wallpaper, motion, sound and quality</small></span><button class="btn" data-k="reset">Reset</button></div></div>`;
        b.scrollTop = y; if (foc) { const f = $(`[data-k="${foc}"]`, b); f && f.focus({ preventScroll: true }); }
      };
      let armed = 0;
      b.addEventListener('click', e => {
        const t = e.target.closest('[data-k]'); if (!t) return; const [k, v] = t.dataset.k.split(':');
        if (k === 'theme') JOS.setTheme(v === 'dark', true);
        if (k === 'accent') JOS.setAccent(v);
        if (k === 'wall') JOS.setWall(v);
        if (k === 'motion') JOS.setMotion(pref.get('osMotion', 'auto') === 'reduce' ? 'auto' : 'reduce');
        if (k === 'sound') { pref.set('osSound', pref.get('osSound', 'off') === 'on' ? 'off' : 'on'); JOS.sound('open'); }
        if (k === 'quality') { pref.set('osQuality', v); window.__desk && window.__desk.setQuality && window.__desk.setQuality(v); }
        if (k === 'reset') { if (Date.now() - armed > 4000) { armed = Date.now(); t.textContent = 'Confirm reset'; return; } armed = 0; JOS.reset(); JOS.toast('Preferences reset', 'The desktop is back to how I left it.'); }
        paint();
      });
      JOS.on('look', w._paint = paint); w._close = () => JOS.off('look', paint); paint();
    }
  };

  // ---------- Help ----------
  apps.help = {
    name: 'Help', w: 560, h: 560,
    init(b) {
      const r = (k, t) => `<div><dt>${k.split(' ').map(x => `<kbd>${x}</kbd>`).join(' ')}</dt><dd>${t}</dd></div>`;
      b.innerHTML = `<div class="set help"><h3>Getting around</h3><p>Click a folder or a dock icon to open it. Drag a window by its title bar, or by any edge to resize it. Double-click the title bar to maximize.</p>
        <h3>Keyboard</h3><dl>${r('Ctrl K', 'Search apps, projects and commands')}${r('Ctrl D', 'Switch between light and dark')}${r('F6', 'Go to the next window')}${r('Esc', 'Close the front window')}${r('Tab', 'Reach the title bar, then use the keys below')}${r('← ↑ ↓ →', 'Move the window')}${r('Shift ← ↑ ↓ →', 'Resize the window')}${r('Enter', 'Maximize, or restore the size')}</dl>
        <p>Prefer a plain page? <button class="lnk" data-act="site">The classic portfolio</button> has everything too.</p></div>`;
    }
  };
})();
