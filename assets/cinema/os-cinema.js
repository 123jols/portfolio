/* The Cinema app in Joelito OS. CinemaApp.mount(body, { active }) fills a window and returns its controls. */
(() => {
  const C = window.Cinema; if (!C) return;
  const F = C.films, { esc, clock, store, icons: I } = C;
  const kind = k => () => F.published.filter(f => f.kinds.includes(k));
  const recent = () => [...F.published].sort((a, b) => b.dateAdded.localeCompare(a.dateAdded));
  const VIEWS = [
    ['home', 'Featured Film', null], ['all', 'All Films', () => F.published], ['recent', 'Recently Added', () => recent().slice(0, 6)],
    ['watching', 'Continue Watching', store.watching, 'Nothing here yet. Start a film and stop halfway, and it will wait for you here.'],
    ['short', 'Short Films', kind('short')], ['animation', 'Animation', kind('animation')], ['experiment', 'Cinematic Experiments', kind('experiment')],
    ['bts', 'Behind the Scenes', () => F.published.filter(f => f.productionProcess.idea)], ['favs', 'Favorites', store.favs, 'No favorites yet. Press the heart under any film to keep it here. Favorites are saved in this browser only.']
  ];
  const card = (f, study) => {
    const p = store.progress(f.id), fav = store.isFav(f.id);
    return `<div class="cxa-c${f.w > f.h ? ' w' : ''}" data-id="${f.id}"><button class="p" data-do="${study ? 'study' : 'watch'}" aria-label="${study ? 'Behind the scenes of' : 'Watch'} ${esc(f.title)}"><img src="${esc(f.thumb)}" alt="" loading="lazy">${p ? `<span class="cxa-bar"><i style="width:${p.t / p.d * 100}%"></i></span>` : ''}</button>
      <b>${esc(f.title)}</b><div class="m"><span>${p ? clock(p.d - p.t) + ' left' : clock(f.duration)}</span><button data-do="fav" aria-pressed="${fav}" aria-label="Save ${esc(f.title)} to favorites">${I.heart}</button></div>${study ? '' : '<button class="d" data-do="study">Details</button>'}</div>`;
  };

  function mount(root, { active = () => true, nav } = {}) {
    root.classList.add('cx-app');
    root.innerHTML = '<div class="cxa"><nav class="cxa-side" aria-label="Film library"></nav><div class="cxa-main"></div></div>';
    const side = root.querySelector('.cxa-side'), main = root.querySelector('.cxa-main'); let view = 'home';
    const tabs = () => { side.innerHTML = VIEWS.map(([k, n, get]) => `<button data-v="${k}" class="${k === view ? 'on' : ''}" ${k === view ? 'aria-current="true"' : ''}>${n}${get ? `<i>${get().length}</i>` : ''}</button>`).join(''); };
    const shelf = k => { const [, n, get] = VIEWS.find(v => v[0] === k), l = get(); return l.length ? `<h3>${n}</h3><div class="cxa-shelf">${l.map(f => card(f)).join('')}</div>` : ''; };
    const draw = keep => {
      const top = main.scrollTop, lefts = [...main.querySelectorAll('.cxa-shelf')].map(s => s.scrollLeft); tabs();
      if (view === 'home') {
        const f = F.featured;
        main.innerHTML = `<section class="cxa-ban" data-id="${f.id}"><img src="${esc(f.poster)}" alt="Frame from ${esc(f.title)}"><div><h2>${esc(f.title)}</h2><div class="cx-mono">${f.year} / ${esc(f.genre)} / ${clock(f.duration)}</div><p>${esc(f.description)} ${esc(f.note || '')}</p><div class="cx-acts"><button class="cx-btn" data-do="watch">${I.play} Watch film</button><button class="cx-btn line" data-do="study">Behind the scenes</button></div></div></section>` + ['watching', 'short', 'animation', 'experiment'].map(shelf).join('');
        C.preview(main.firstElementChild, f);
      } else {
        const [k, n, get, none] = VIEWS.find(v => v[0] === view), l = get();
        main.innerHTML = `<h3>${n}</h3>` + (l.length ? `<div class="cxa-grid">${l.map(f => card(f, k === 'bts')).join('')}</div>` : `<p class="cxa-none">${none || 'No films here yet.'}</p>`);
      }
      main.querySelectorAll('.cxa-c').forEach(c => C.preview(c.querySelector('.p'), F.get(c.dataset.id)));
      if (keep) { main.scrollTop = top; main.querySelectorAll('.cxa-shelf').forEach((s, i) => { s.scrollLeft = lefts[i] || 0; }); } else main.scrollTop = 0;
    };
    const show = v => { if (VIEWS.some(x => x[0] === v)) { C.closeAll(root); view = v; draw(); } };
    side.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) show(b.dataset.v); });
    const open = { root, active, nav };
    main.addEventListener('click', e => {
      const b = e.target.closest('[data-do]'); if (!b) return;
      const box = b.closest('[data-id]'), id = box.dataset.id;
      if (b.dataset.do === 'fav') store.toggleFav(id);
      if (b.dataset.do === 'watch') C.theater(id, { ...open, opener: b, from: box.querySelector('img') });
      if (b.dataset.do === 'study') C.study(id, { ...open, opener: b });
    });
    const onChange = () => { // redraw hearts and progress, and keep keyboard focus where it was
      if (!root.isConnected) return;
      const a = document.activeElement, box = main.contains(a) && a.closest('[data-id]'), sel = box && a.dataset.do && `[data-id="${box.dataset.id}"] [data-do=${a.dataset.do}]`;
      draw(true); const again = sel && main.querySelector(sel); again && again.focus({ preventScroll: true });
    };
    addEventListener('cinema:change', onChange);
    draw();
    return {
      show,
      watch: async id => { await C.closeAll(root); C.theater(id, open); },
      study: async id => { await C.closeAll(root); C.study(id, open); },
      back: () => C.back(root),
      pause: () => C.pauseAll(root),
      destroy: () => { C.closeAll(root); C.pauseAll(root); C.release(root); removeEventListener('cinema:change', onChange); }
    };
  }
  if (!F.published.length) return;
  JOS.apps.cinema = {
    name: 'Cinema', w: 1080, h: 680,
    init(b, w) {
      const box = document.createElement('div'); b.appendChild(box);
      const app = w._cinema = mount(box, { active: () => JOS.wm.top() === w && JOS.$('#spot').hidden && !JOS.$('.mm.open'), nav: { step: JOS.wm.step, back: JOS.wm.back } });
      w._back = app.back; w._pause = app.pause; w._close = app.destroy;
      // a film's project opens inside the desktop
      box.addEventListener('click', e => { const a = e.target.closest('a[href*="?project="]'); if (a) { e.preventDefault(); app.pause(); JOS.act('case:' + a.href.split('project=')[1]); } });
    },
    show(w, o) { if (o.film) w._cinema.watch(o.film); else if (o.view) w._cinema.show(o.view); }
  };
})();
