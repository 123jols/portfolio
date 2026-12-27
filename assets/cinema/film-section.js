/* The Films section on site.html. Everything here is drawn from data/films.js. */
(() => {
  const C = window.Cinema, host = document.querySelector('[data-film-section]');
  if (!C || !host) return;
  const F = C.films, { esc, clock, icons: I } = C, films = F.published, ft = F.featured;
  if (!ft) { host.closest('section').hidden = true; document.querySelectorAll('a[href="#films"]').forEach(a => a.remove()); return; }
  const $ = (s, r = host) => r.querySelector(s), $$ = (s, r = host) => [...r.querySelectorAll(s)];
  const rest = films.filter(f => f !== ft), worked = films.find(f => f.breakdown);

  // genres with more than one film get their own filter, the others share one
  const many = g => rest.filter(f => f.genre === g).length > 1;
  const groups = [['All films', () => true], ...[...new Set(rest.map(f => f.genre))].filter(many).map(g => [g + 's', f => f.genre === g]), ...(rest.some(f => !many(f.genre)) ? [['Everything else', f => !many(f.genre)]] : [])];

  // tools, grouped by the films they were used on
  const sets = new Map();
  Object.keys(F.TOOLS).forEach(t => { const by = films.filter(f => f.tools.includes(t)), k = by.map(f => f.id).join(); if (by.length) sets.set(k, { by, tools: [...(sets.has(k) ? sets.get(k).tools : []), t] }); });
  const usedOn = by => films.length - by.length < 3 ? `Every film${by.length < films.length ? ' except ' + films.filter(f => !by.includes(f)).map(f => esc(f.title)).join(' and ') : ''}` : 'Used on ' + by.map(f => `<button data-study="${f.id}">${esc(f.title)}</button>`).join('');

  host.innerHTML = `<div class="cx-in">
    <header class="cx-hd"><div><span class="kick">Motion &amp; film</span><h2 class="title" id="h-films">Films I've <em>made</em>.</h2></div><p>Short films, animations and experiments, most of them made with code and AI tools.</p></header>
    <div class="cx-feat" data-id="${ft.id}"><img src="${esc(ft.poster)}" alt="Frame from ${esc(ft.title)}" loading="lazy" width="${ft.w}" height="${ft.h}">
      <div class="cx-fi"><h3>${esc(ft.title)}</h3><p class="cx-meta">${esc(ft.genre)}, ${ft.year}, ${clock(ft.duration)}</p><p class="syn">${esc(ft.description)} ${esc(ft.note || '')}</p>
        <div class="cx-acts"><button class="cx-btn" data-do="watch">${I.play} Watch film</button><button class="cx-btn line" data-do="study">${C.label(ft)}</button></div></div></div>
    ${rest.length ? `${groups.length > 2 ? `<div class="cx-flt" role="group" aria-label="Filter films">${groups.map(([n], i) => `<button aria-pressed="${!i}">${esc(n)}</button>`).join('')}</div>` : ''}
    <div class="cx-wall">${rest.map(f => C.card(f, { link: true })).join('')}</div><button class="cx-btn line cx-all">Show all ${rest.length} films</button>` : ''}
    ${worked ? `<section class="cx-make"><h3 class="cx-h">How one film gets <em>made</em></h3><p>${esc(worked.title)}, from the first idea to the final file.</p><div data-brk></div></section>` : ''}
    <section class="cx-tech"><h3 class="cx-h">What I make them <em>with</em></h3>${[...sets.values()].map(({ by, tools }) => `<div class="cx-set"><p>${usedOn(by)}</p><dl>${tools.map(t => `<div><dt>${esc(t)}</dt><dd>${esc(F.TOOLS[t])}</dd></div>`).join('')}</dl></div>`).join('')}</section></div>`;

  const feat = $('.cx-feat'), wall = $('.cx-wall'); C.preview(feat, ft); C.onCard(host);
  feat.addEventListener('click', e => { if (!e.target.closest('button,a')) C.theater(ft, { from: $('img', feat), opener: $('[data-do=watch]', feat) }); });
  if (wall) {
    C.wireCards(wall);
    // phones start with six films and one button for the rest
    const cards = $$('.cx-c', wall), all = $('.cx-all'), FOLD = 6; let open = false, test = groups[0][1];
    const draw = () => {
      const on = cards.filter(c => { c.hidden = !test(F.get(c.dataset.id)); return !c.hidden; });
      cards.forEach(c => c.classList.toggle('fold', !open && on.indexOf(c) >= FOLD)); all.hidden = open || on.length <= FOLD;
    };
    draw(); all.onclick = () => { open = true; const n = cards.find(c => c.classList.contains('fold')); draw(); n && n.querySelector('button').focus({ preventScroll: true }); };
    const flt = $('.cx-flt');
    if (flt) flt.addEventListener('click', e => { const b = e.target.closest('button'), l = [...flt.children]; if (!b) return; l.forEach(x => x.setAttribute('aria-pressed', x === b)); test = groups[l.indexOf(b)][1]; draw(); });
    // saved places show up on the posters
    addEventListener('cinema:change', () => cards.forEach(c => {
      const t = document.createElement('template'); t.innerHTML = C.card(F.get(c.dataset.id));
      const p = $('.cx-p', c), n = t.content.querySelector('.cx-p');
      $$('.cx-len,.cx-done', p).forEach(x => x.remove()); p.append(...n.querySelectorAll('.cx-len,.cx-done')); p.setAttribute('aria-label', n.getAttribute('aria-label'));
    }));
  }
  if (worked) C.breakdown($('[data-brk]'), worked);
  host.addEventListener('click', e => { const s = e.target.closest('[data-study]'); if (s) C.study(s.dataset.study, { opener: s }); });

  // the floating header turns dark while it sits on this section
  const top = document.querySelector('.top');
  if (top) new IntersectionObserver(es => top.classList.toggle('on-film', es[es.length - 1].isIntersecting), { rootMargin: `-42px 0px ${50 - innerHeight}px 0px` }).observe(host.closest('section'));

  // site.html?film=<id> opens that film's page directly
  const want = F.get(new URLSearchParams(location.search).get('film'));
  if (want) { document.getElementById('films').scrollIntoView({ behavior: 'instant' }); C.study(want); }
})();
