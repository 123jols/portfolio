/* The Cinema app in Joelito OS. CinemaApp.mount(body, { active }) fills a window and returns its controls. */
(() => {
  const C = window.Cinema; if (!C || !window.JOS) return;
  const F = C.films, { esc, clock, store, icons: I } = C, films = F.published;
  if (!films.length) return;
  const kind = k => () => films.filter(f => f.kinds.includes(k));
  // id, name, films, what to say when it is empty. '-' starts a new group in the sidebar
  const VIEWS = [
    ['home', 'Home', null], ['all', 'All films', () => films],
    ['watching', 'Continue watching', store.watching, 'Nothing here yet. Stop a film halfway and it will wait for you here.'],
    ['favs', 'Favorites', store.favs, 'No favorites yet. Press the heart next to a film to keep it here. Favorites stay in this browser.'],
    '-', ['short', 'Short films', kind('short')], ['animation', 'Animation', kind('animation')], ['experiment', 'Experiments', kind('experiment')],
    '-', ['bts', 'Behind the scenes', () => films.filter(f => f.productionProcess.idea)]
  ], views = VIEWS.filter(v => v !== '-'), viewOf = k => views.find(v => v[0] === k);
  const SORTS = { order: ['My order', null], title: ['Title', (a, b) => a.title.localeCompare(b.title)], short: ['Shortest first', (a, b) => a.duration - b.duration], long: ['Longest first', (a, b) => b.duration - a.duration] };
  const many = films.map(f => f.genre).filter((g, i, l) => l.indexOf(g) === i && l.filter(x => x === g).length > 1);

  function mount(root, { active = () => true, nav, lights = () => {} } = {}) {
    root.classList.add('cx-app');
    root.innerHTML = '<div class="cxa"><nav class="cxa-side" aria-label="Film library"></nav><div class="cxa-main" tabindex="-1"></div></div>';
    const side = root.querySelector('.cxa-side'), main = root.querySelector('.cxa-main'); let view = 'home', q = '', sort = 'order';
    const row = l => l.map(f => C.card(f, { fav: true, info: true })).join('');
    const shelf = (n, l) => l.length ? `<section><h3>${esc(n)}</h3><div class="cx-shelf">${row(l)}</div></section>` : '';
    const tabs = () => { side.innerHTML = VIEWS.map(v => v === '-' ? '<hr>' : `<button data-v="${v[0]}" ${v[0] === view ? 'aria-current="true"' : ''}>${v[1]}${v[2] && v[2]().length ? `<i>${v[2]().length}</i>` : ''}</button>`).join(''); };
    const list = () => {
      const [, , get, none] = viewOf(view), w = q.trim().toLowerCase().split(/\s+/).filter(Boolean), by = SORTS[sort][1];
      const l = get().filter(f => { const x = [f.title, f.genre, f.description, ...f.tools].join(' ').toLowerCase(); return w.every(y => x.includes(y)); }); if (by) l.sort(by);
      main.querySelector('.cxa-wall').innerHTML = l.length ? row(l) : `<p class="cxa-none">${w.length ? `No film matches “${esc(q.trim())}”.` : none}</p>`;
      main.querySelector('[role=status]').textContent = l.length ? `${l.length} film${l.length > 1 ? 's' : ''}, ${Math.max(1, Math.round(l.reduce((a, f) => a + f.duration, 0) / 60))} min` : ''; C.wireCards(main);
    };
    const draw = keep => {
      const top = main.scrollTop, lefts = [...main.querySelectorAll('.cx-shelf')].map(s => s.scrollLeft); tabs();
      if (view === 'home') {
        const f = F.featured, made = films.find(x => x.breakdown), p = store.progress(f.id);
        main.innerHTML = `<section class="cxa-ban" data-id="${f.id}"><img src="${esc(f.poster)}" alt="Frame from ${esc(f.title)}"><div><h2>${esc(f.title)}</h2><p class="cx-meta">${esc(f.genre)}, ${f.year}, ${clock(f.duration)}</p><p>${esc(f.description)} ${esc(f.note || '')}</p><div class="cx-acts"><button class="cx-btn" data-do="watch">${I.play} ${p ? 'Resume from ' + clock(p.t) : 'Watch film'}</button><button class="cx-btn line" data-do="study">${C.label(f)}</button></div></div></section>`
          + shelf('Continue watching', store.watching()) + many.map(g => shelf(g + 's', films.filter(x => x.genre === g))).join('')
          + (made ? `<section class="cxa-made" data-id="${made.id}"><div class="im" aria-hidden="true">${made.stills.slice(0, 4).map(s => `<img src="${esc(s)}" alt="" loading="lazy">`).join('')}</div><div><h3>How ${esc(made.title)} was made</h3><p>From the first idea to the final file: the timing sheet, the 3D model, the sound and the render.</p><button class="cx-btn line" data-do="study">See the steps</button></div></section>` : '')
          + shelf('More films', films.filter(x => x !== f && !many.includes(x.genre)));
        C.preview(main.firstElementChild, f); C.wireCards(main);
      } else {
        main.innerHTML = `<header class="cxa-hd"><div><h2>${viewOf(view)[1]}</h2><p role="status"></p></div>
          <label class="cxa-q">${I.search}<input type="search" placeholder="Search" aria-label="Search films" value="${esc(q)}" autocomplete="off" spellcheck="false"></label>
          <label class="cxa-s"><span>Sort</span><select aria-label="Sort films">${Object.entries(SORTS).map(([k, [n]]) => `<option value="${k}" ${k === sort ? 'selected' : ''}>${n}</option>`).join('')}</select></label></header><div class="cxa-wall"></div>`;
        const inp = main.querySelector('input'); inp.oninput = () => { q = inp.value; list(); };
        inp.onkeydown = e => { if (e.key === 'Escape' && inp.value) { e.stopPropagation(); e.preventDefault(); inp.value = q = ''; list(); } };
        main.querySelector('select').onchange = e => { sort = e.target.value; list(); };
        list();
      }
      if (keep) { main.scrollTop = top; main.querySelectorAll('.cx-shelf').forEach((s, i) => { s.scrollLeft = lefts[i] || 0; }); } else main.scrollTop = 0;
    };
    const show = v => { if (v === 'recent') v = 'all'; if (!viewOf(v)) return; C.closeAll(root); if (v !== view) q = ''; view = v; draw(); const b = side.querySelector('[aria-current]'); b && side.scrollTo({ left: b.offsetLeft - 16 }); };
    side.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) { show(b.dataset.v); side.querySelector('[aria-current]').focus({ preventScroll: true }); } });
    const open = { root, active, nav, lights };
    C.onCard(main, () => open);
    const onChange = () => { // redraw hearts and progress, and keep keyboard focus where it was
      if (!root.isConnected) return;
      const a = document.activeElement, box = main.contains(a) && a.closest('[data-id]'), sel = box && a.dataset.do && `[data-id="${box.dataset.id}"] [data-do=${a.dataset.do}]`;
      draw(true); const again = sel && main.querySelector(sel); again && again.focus({ preventScroll: true });
    };
    addEventListener('cinema:change', onChange);
    draw();
    const go = fn => async id => { const f = F.get(id), t = C.top(root); if (!f || (t && t.film === f && (fn === C.theater) === t.el.classList.contains('cx-th'))) return; await C.closeAll(root); fn(id, open); };
    return {
      show, watch: go(C.theater), study: go(C.study),
      search: () => { if (view === 'home' || C.top(root)) show('all'); main.querySelector('input').focus(); },
      any: () => { const now = C.top(root), l = films.filter(f => !now || now.film !== f); go(C.theater)(l[Math.floor(Math.random() * l.length)].id); },
      // what the desktop needs to bring this window back: never a playing film, only its page
      state: () => { const t = C.top(root); return t ? { view, study: t.film.id } : { view }; },
      back: () => C.back(root),
      pause: () => C.pauseAll(root),
      destroy: () => { C.closeAll(root); root.querySelectorAll('video').forEach(v => v.pause()); C.release(root); removeEventListener('cinema:change', onChange); }
    };
  }
  JOS.apps.cinema = {
    name: 'Cinema', w: 1120, h: 720,
    menu: [
      { label: 'Search films', run: w => w._cinema.search() }, { label: 'Play a random film', run: w => w._cinema.any() },
      { label: 'All films', act: 'films:all' }, { label: 'Continue watching', act: 'films:watching' }, { label: 'Favorites', act: 'films:favs' }
    ],
    init(b, w) {
      const box = document.createElement('div'), shown = s => { const e = JOS.$(s); return !!e && !e.hidden && e.getClientRects().length > 0; }; b.appendChild(box);
      const wm = JOS.wm, app = w._cinema = mount(box, {
        active: () => wm.top() === w && !w.closest('[inert]') && !shown('#spot') && !JOS.$('.mm.open'),
        nav: wm.step && wm.back && { step: wm.step, back: wm.back }, lights: on => w.classList.toggle('cx-lights', on)
      });
      w._back = app.back; w._pause = app.pause; w._close = app.destroy;
      // a film's project opens inside the desktop
      box.addEventListener('click', e => { const a = e.target.closest('a[href*="?project="]'); if (a) { e.preventDefault(); app.pause(); JOS.act('case:' + a.href.split('project=')[1]); } });
    },
    state: w => w._cinema.state(),
    show(w, o = {}) { const c = w._cinema; if (o.view) c.show(o.view); if (o.film) c.watch(o.film); else if (o.study) c.study(o.study); }
  };
})();
