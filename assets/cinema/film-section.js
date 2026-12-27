/* The Film section on site.html. Everything here is drawn from data/films.js. */
(() => {
  const C = window.Cinema, host = document.querySelector('[data-film-section]');
  if (!C || !host) return;
  const F = C.films, { esc, clock, icons: I } = C, films = F.published, ft = F.featured;
  if (!ft) { host.closest('section').hidden = true; document.querySelectorAll('a[href="#films"]').forEach(a => a.remove()); return; }
  const $ = (s, r = host) => r.querySelector(s), $$ = (s, r = host) => [...r.querySelectorAll(s)];
  const rest = films.filter(f => f !== ft), worked = F.get('sea-urchin');

  // one real film, taken apart. Numbers come from its timing sheet and project files.
  const STEPS = [
    ['Concept', 2, 'Find the mistake first', 'I look for the thing people do by instinct that makes it worse. That mistake is the opening, and the reason behind it is the film.', 'Claude', '<b>Instinct</b>  grab the spine and pull\n<b>Reality</b>   it snaps, the tip stays in\n<b>Question</b>  so what should you do?'],
    ['Storyboard', 1, 'Every beat gets a time', 'The script is cut into beats. Each one has a single job, and the first scene lasts five seconds and stops before the answer.', 'Claude', '<b>00.00</b>  hook, foot above the urchin\n<b>05.00</b>  crunch\n<b>07.20</b>  grab, pull, snap\n<b>11.45</b>  the tip is still inside'],
    ['Asset Creation', 4, 'Build the foot properly', 'Sets, props and the hero are made in code. This story is about a foot, so the model has real toes and paler soles.', 'Three.js, WebGL, Python', '<b>Hero</b>      46,000 points\n<b>Surfaces</b>  colour, bumps and shine from noise\n<b>Sets</b>      reef, beach, inside the skin'],
    ['Animation', 0, 'Motion is a function of time', 'Ask the film for any moment and it draws exactly that picture. Nothing is random, so a shot looks the same every time it is rendered.', 'Three.js', '<b>30</b>     frames for every second\n<b>2,146</b>  frames in the film'],
    ['Editing', 3, 'Cut to the voice', 'Speech recognition finds when each word is said. Cuts and on-screen words are placed from those times.', 'Speech recognition, Python', '<b>00.96</b>  ball\n<b>01.24</b>  of\n<b>01.44</b>  needles!\n<b>02.28</b>  And'],
    ['Sound Design', 2, 'Sound made from maths', 'Waves, splashes and crunches are written as short Python functions, then tucked under the narration.', 'NumPy, ElevenLabs', '<b>Voice</b>    synthetic, ElevenLabs\n<b>Effects</b>  synthesised in NumPy\n<b>Level</b>    −15.9 LUFS'],
    ['Rendering', 4, 'One frame at a time', 'A script steps a headless browser through the film and pipes each frame to FFmpeg. If one shot is wrong, only that part is rendered again.', 'Playwright, FFmpeg', '<b>60</b>  frames in each part\n<b>36</b>  parts joined into one film'],
    ['Final Film', 0, 'It ends where it begins', 'The last word runs into the first, so the film can loop. Then it is encoded for the web at its full size.', 'FFmpeg', '<b>Size</b>      1080 × 1920\n<b>Length</b>    01:11:16\n<b>Captions</b>  English']
  ];

  // tools, grouped by the films they were used on
  const most = by => films.length - by.length < 3, except = by => { const no = films.filter(f => !by.includes(f)); return no.length ? ` except ${no.map(f => esc(f.title)).join(' and ')}` : ''; };
  const techGroups = () => {
    const g = new Map();
    Object.keys(F.TOOLS).forEach(t => { const by = films.filter(f => f.tools.includes(t)), k = by.map(f => f.id).join(); if (by.length) g.set(k, { by, tools: [...(g.get(k) ? g.get(k).tools : []), t] }); });
    return [...g.values()].map(({ by, tools }) => `<div class="cx-tg"><div><h4>${most(by) ? 'Used on every film here' + except(by) : 'Used on'}</h4>${most(by) ? '' : by.map(f => `<button data-study="${f.id}">${esc(f.title)}</button>`).join('')}</div>
      <dl>${tools.map(t => `<div><dt>${esc(t)}</dt><dd>${esc(F.TOOLS[t])}</dd></div>`).join('')}</dl></div>`).join('');
  };

  host.innerHTML = `
    <div class="cx-in cx-hd"><h2 id="h-films">Motion<br>&amp; <em>Film</em></h2><p>Exploring storytelling through code, motion, and artificial intelligence.</p></div>
    <article class="cx-feat cx-grain" aria-label="Featured film: ${esc(ft.title)}"><img src="${esc(ft.poster)}" alt="Frame from ${esc(ft.title)}" loading="lazy" width="${ft.w}" height="${ft.h}">
      <div class="cx-fi"><div class="cx-in"><h3>${esc(ft.title)}</h3>
        <p class="cx-mono">${ft.year} / ${esc(ft.genre)} / ${clock(ft.duration)} / ${esc(Object.entries(ft.credits)[0].join(': '))}</p>
        <p class="syn">${esc(ft.description)} ${esc(ft.note || '')}</p>
        <div class="cx-acts"><button class="cx-btn" data-watch="${ft.id}">${I.play} Watch film</button><button class="cx-btn line" data-study="${ft.id}">Behind the scenes</button></div></div></div></article>
    ${rest.length ? `<div class="cx-in cx-prog"><div><h3>The programme</h3><ul class="cx-flt" aria-label="Filter films"></ul><ol class="cx-list"></ol></div>
      <div class="cx-scr"><button data-watch="" tabindex="-1" aria-hidden="true">${rest.map(f => `<img data-src="${esc(f.poster)}" data-id="${f.id}" alt="">`).join('')}</button><p></p></div></div>` : ''}
    ${worked ? `<div class="cx-make"><div class="cx-in"><h3>How one film gets made</h3><p>“${esc(worked.title)}”, taken apart from first idea to final file.</p>
      <div class="cx-steps" role="tablist" aria-label="Production steps">${STEPS.map((s, i) => `<button role="tab" id="cxt${i}" aria-controls="cx-pane" aria-selected="${!i}" tabindex="${i ? -1 : 0}">${s[0]}</button>`).join('')}</div>
      <div class="cx-pane" id="cx-pane" role="tabpanel" aria-labelledby="cxt0"></div></div></div>` : ''}
    <div class="cx-in cx-tech"><h3>Creative technology &amp; AI video</h3>${techGroups()}</div>`;

  // featured film: muted preview on hover
  const feat = $('.cx-feat'); C.preview(feat, ft);
  feat.addEventListener('click', e => { if (!e.target.closest('button,a')) C.theater(ft, { from: $('img', feat), opener: $('[data-watch]', feat) }); });

  // programme
  const list = $('.cx-list'), scr = $('.cx-scr');
  if (list) {
    const genres = ['All', ...new Set(rest.map(f => f.genre))], flt = $('.cx-flt');
    flt.innerHTML = genres.map((g, i) => `<li><button aria-pressed="${!i}">${esc(g)}</button></li>`).join('');
    list.innerHTML = rest.map(f => `<li data-id="${f.id}" data-g="${esc(f.genre)}"><button class="go" data-watch="${f.id}"><img src="${esc(f.thumb)}" alt="" loading="lazy"><b>${esc(f.title)}</b><i>${clock(f.duration)}</i><span>${esc(f.genre)}, ${f.year}</span></button><button class="bts" data-study="${f.id}" aria-label="${C.label(f)}: ${esc(f.title)}">${C.label(f)}</button></li>`).join('');
    const box = $('button', scr); let cur, vt, pv;
    const show = (f, play) => {
      if (cur === f) return; cur = f;
      $$('li', list).forEach(l => l.classList.toggle('on', l.dataset.id === f.id));
      $$('img', scr).forEach(im => { const on = im.dataset.id === f.id; if (on && !im.src) im.src = im.dataset.src; im.classList.toggle('on', on); });
      $('p', scr).textContent = f.description; box.dataset.watch = f.id;
      clearTimeout(vt); if (pv) { pv.pause(); pv.remove(); pv = null; }
      if (play && !C.reduce && !(navigator.connection && navigator.connection.saveData)) vt = setTimeout(() => {
        pv = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, src: f.preview, className: 'cx-prev' });
        const me = pv; me.addEventListener('playing', () => me.classList.add('on')); box.appendChild(me); me.play().catch(() => {});
      }, 260);
    };
    const wide = matchMedia('(min-width:901px)');
    const io = new IntersectionObserver(es => {
      if (!wide.matches) return;
      if (es[0].isIntersecting) { if (!cur) show(rest[0]); else pv && pv.play().catch(() => {}); } else pv && pv.pause();
    });
    io.observe(scr);
    const pick = e => { const l = e.target.closest('li'); if (l && wide.matches) show(F.get(l.dataset.id), true); };
    list.addEventListener('pointerover', pick); list.addEventListener('focusin', pick);
    flt.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      $$('button', flt).forEach(x => x.setAttribute('aria-pressed', x === b));
      $$('li', list).forEach(l => { l.hidden = b.textContent !== 'All' && l.dataset.g !== b.textContent; });
      const first = $$('li', list).find(l => !l.hidden); if (first && wide.matches) show(F.get(first.dataset.id));
    });
  }

  // production steps
  const pane = $('.cx-pane');
  if (pane) {
    const tabs = $$('.cx-steps button');
    const go = (i, anim) => {
      const [, still, h, p, t, data] = STEPS[i];
      tabs.forEach((b, n) => { b.setAttribute('aria-selected', n === i); b.tabIndex = n === i ? 0 : -1; });
      pane.setAttribute('aria-labelledby', 'cxt' + i);
      pane.innerHTML = `<img src="${still ? worked.stills[still - 1] : worked.thumb}" alt="Frame from ${esc(worked.title)}" loading="lazy" width="540" height="960"><div><h4>${h}</h4><p>${p}</p><p class="t">${t}</p>${i === STEPS.length - 1 ? `<button class="cx-btn" style="margin-top:22px" data-watch="${worked.id}">${I.play} Watch it</button>` : ''}</div><pre>${data}</pre>`;
      if (anim && !C.reduce) { pane.classList.remove('sw'); void pane.offsetWidth; pane.classList.add('sw'); }
    };
    tabs.forEach((b, i) => {
      b.onclick = () => go(i, true);
      b.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = (i + d + tabs.length) % tabs.length; go(n, true); tabs[n].focus(); tabs[n].scrollIntoView({ block: 'nearest', inline: 'nearest' }); } };
    });
    go(0);
  }

  host.addEventListener('click', e => {
    const w = e.target.closest('[data-watch]'), s = e.target.closest('[data-study]');
    if (w && w.dataset.watch) {
      const im = w.closest('.cx-feat') ? $('img', feat) : $$('img', w).find(x => x.offsetWidth && (x.classList.contains('on') || !scr || !scr.contains(x))) || (scr && scr.offsetWidth && $('img.on', scr));
      C.theater(w.dataset.watch, { from: im, opener: w });
    } else if (s) C.study(s.dataset.study, { opener: s });
  });

  // the floating header turns dark while it sits on this section
  const top = document.querySelector('.top');
  if (top) new IntersectionObserver(es => top.classList.toggle('on-film', es[0].isIntersecting), { rootMargin: `-42px 0px ${50 - innerHeight}px 0px` }).observe(host.closest('section'));

  // site.html?film=<id> opens that film's page directly
  const want = F.get(new URLSearchParams(location.search).get('film'));
  if (want) { document.getElementById('films').scrollIntoView(); C.study(want); }
})();
