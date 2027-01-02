// "Things I've built", "My toolbox" and the case studies on site.html. Content comes from assets/data.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const P = window.PORTFOLIO.projects, T = window.TOOLS;
  const calm = document.documentElement.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const link = p => `site.html?project=${p.slug}`;
  const wrapAt = (i, n) => (i + n) % n;

  // ---------- images ----------
  const smallW = s => s.kind === 'phone' ? Math.min(440, s.w) : 800;
  const img = (s, { sizes = '100vw', cls = '', eager, alt } = {}) =>
    `<img${cls ? ` class="${cls}"` : ''} src="${esc(s.src)}"${s.small && s.small !== s.src && smallW(s) < s.w ? ` srcset="${esc(s.small)} ${smallW(s)}w, ${esc(s.src)} ${s.w}w" sizes="${sizes}"` : ''} width="${s.w}" height="${s.h}" alt="${esc(alt ?? s.alt)}"${eager ? '' : ' loading="lazy"'} decoding="async" draggable="false">`;
  const thumb = (s, cls = '') => `<img${cls ? ` class="${cls}"` : ''} src="${esc(s.small || s.src)}" width="${s.w}" height="${s.h}" alt="" loading="lazy" decoding="async" draggable="false">`;
  const key = s => s.src.replace(/^.*\/|\.\w+$/g, '');
  // [['studio', 'Front'], …] with the screenshots that exist
  const pick = (p, list) => list.map(([k, label]) => ({ s: p.screenshots.find(s => key(s) === k), label })).filter(x => x.s);
  // SignBridge's own colours follow its current interface
  const TONE = { signbridge: { bg: '#C7FF34', ink: '#11130A', accent: '#11130A' } };
  const tone = p => { const t = TONE[p.slug] || p.tone; return t ? `--pbg:${t.bg};--pink:${t.ink};--pacc:${t.accent}` : ''; };

  // ---------- shared pieces ----------
  const OUT = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 16 17 7M9 7h8v8"/></svg>';
  const ARROW = d => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d < 0 ? 'M19 12H5M11 6l-6 6 6 6' : 'M5 12h14M13 6l6 6-6 6'}"/></svg>`;
  const demo = p => p.demoUrl ? `<a class="ab line" href="${esc(p.demoUrl)}" target="_blank" rel="noopener">${esc(p.demoLabel)}${OUT}</a>` : '';
  const code = p => p.githubUrl && p.visibility === 'public' ? `<a class="ab text" href="${esc(p.githubUrl)}" target="_blank" rel="noopener">Code${OUT}<span class="sr"> for ${esc(p.name)} on GitHub</span></a>` : '';
  const acts = p => `<div class="acts2"><a class="ab" href="${link(p)}">Case study<span class="sr">: ${esc(p.name)}</span></a>${demo(p)}${code(p)}</div>`;
  const name = p => `<h3 class="pname">${esc(p.name)}</h3>`;
  const meta = p => `<p class="pmeta">${[p.category, p.year, p.status].filter(Boolean).map(esc).join(' · ')}</p>`;
  const text = p => `${name(p)}<p class="pdesc">${esc(p.description)}</p>${meta(p)}${acts(p)}`;
  // a stage with several screenshots and the tabs that switch them
  const stage = (id, shots, o = {}) => `<div class="stage" id="${id}" role="tabpanel" aria-labelledby="${id}-0">${shots.map(({ s }, i) => img(s, { cls: `im ${s.kind}${i ? '' : ' on'}`, sizes: s.kind === 'phone' ? '280px' : o.sizes })).join('')}</div>`;
  const tabs = (id, shots, label, cls = '', inner = x => esc(x.label)) => `<div class="tabs2 ${cls}" role="tablist" aria-label="${esc(label)}"${cls.includes('vert') ? ' aria-orientation="vertical"' : ''}>${shots.map((x, i) => `<button type="button" role="tab" id="${id}-${i}" aria-controls="${id}" aria-selected="${!i}" tabindex="${i ? -1 : 0}">${inner(x, i)}</button>`).join('')}</div>`;

  // ---------- featured: one composition per project ----------
  const LAYOUT = {
    forme(p) {
      const turn = pick(p, [['studio', 'Front'], ['back', 'Back']]), look = pick(p, [['wardrobe', 'Wardrobe'], ['home', 'Home'], ['pose', 'Poses'], ['phone-discover', 'On a phone']]);
      return `<div class="fig vw" data-vw>${stage('f-turn', turn, { sizes: '(max-width:820px) 190vw, 1000px' })}${tabs('f-turn', turn, 'Turn the mannequin', 'seg')}</div>
        <div class="side">${text(p)}<div class="look vw" data-vw>${stage('f-look', look, { sizes: '560px' })}${tabs('f-look', look, 'FORME screens', 'words')}</div></div>`;
    },
    signbridge(p) {
      const v = pick(p, [['sign', 'Signing'], ['captions', 'Captions'], ['home', 'Home'], ['translate', 'Guide'], ['welcome', 'Welcome'], ['desktop', 'Computer']]);
      return `<div class="ptext">${text(p)}</div><div class="talk vw" data-vw>${tabs('f-sign', v, 'SignBridge screens', 'words')}${stage('f-sign', v, { sizes: '620px' })}<p class="cc" data-cap>${esc(v[0].s.caption)}</p></div>`;
    },
    transitgo(p) {
      const v = pick(p, [['results', 'Compare the ways'], ['map', 'Look at the map'], ['details', 'Check for floods'], ['explore', 'Find places nearby'], ['trips', 'Plan a trip'], ['welcome', 'Start as a guest']]);
      return `<div class="vw ride" data-vw><div class="mapbox"><img class="map" src="assets/site/transit-map.webp" width="780" height="600" alt="" loading="lazy" decoding="async">${stage('f-ride', v)}</div>
        <div class="ptext">${text(p)}${tabs('f-ride', v, 'TransitGo screens', 'stops vert', x => `<i></i><span>${esc(x.label)}</span>`)}</div></div>`;
    },
    unti(p) {
      const v = pick(p, [['welcome', 'Welcome'], ['home', 'Today'], ['new-goal', 'New bill'], ['garden', 'Garden'], ['talk', 'Ask Tingi'], ['companion', 'Outfits']]);
      return `<div class="ptext">${text(p)}</div><div class="hill vw" data-vw>${stage('f-unti', v)}${tabs('f-unti', v, 'UNTI screens', 'words')}</div>`;
    },
    jyn(p) {
      const v = pick(p, ['campaign-gemini', 'home', 'campaign-camp', 'product', 'phone-home', 'lookbook', 'shop', 'phone-product', 'collection'].map(k => [k, ''])).map(x => x.s);
      return `<div class="wrap jhead"><div>${name(p)}${meta(p)}</div><p class="pdesc">${esc(p.description)}</p>${acts(p)}</div>
        <div class="strip" tabindex="0" role="group" aria-label="JYN campaign and store, ${v.length} images, scroll sideways">${v.map(s => `<figure class="${s.kind}"><a href="${link(p)}" data-shot="${esc(s.src)}" tabindex="-1">${img(s, { sizes: s.kind === 'phone' ? '240px' : s.kind === 'art' ? '400px' : '790px' })}</a><figcaption>${esc(s.caption)}</figcaption></figure>`).join('')}</div>
        <div class="wrap jnav"><div class="jbar" aria-hidden="true"><i></i></div><button type="button" class="rb2" data-by="-1" aria-label="Earlier images">${ARROW(-1)}</button><button type="button" class="rb2" data-by="1" aria-label="More images">${ARROW(1)}</button></div>`;
    },
    afterglow(p) {
      const v = pick(p, [['now', 'Player'], ['desktop', 'On Joelito OS'], ['song', 'Song page'], ['live', 'Live Lyrics'], ['phone-lyrics', 'On a phone']]);
      return `<div class="vw cine" data-vw><div class="amb" aria-hidden="true">${v.map((x, i) => `<img class="${i ? '' : 'on'}" src="${esc(x.s.small)}" alt="" loading="lazy">`).join('')}</div>
        <div class="chead2"><div>${name(p)}<p class="pdesc">${esc(p.description)}</p></div><div>${meta(p)}${acts(p)}</div></div>
        ${stage('f-glow', v, { sizes: '(max-width:820px) 95vw, 800px' })}${tabs('f-glow', v, 'Afterglow scenes', 'queue', x => `<span class="qi">${thumb(x.s)}</span><span class="qt"><b>${esc(x.label)}</b><small>${esc(x.s.caption)}</small></span>`)}</div>`;
    }
  };
  // a newly featured project without its own layout
  const plain = p => { const v = p.screenshots.map((s, i) => ({ s, label: String(i + 1) })); return `<div class="side">${text(p)}</div><div class="vw look" data-vw>${stage('f-' + p.slug, v, { sizes: '700px' })}${v.length > 1 ? tabs('f-' + p.slug, v, `${p.name} screens`, 'words') : ''}</div>`; };
  const feat = P.filter(p => p.featured).sort((a, b) => a.featured - b.featured), rest = P.filter(p => !p.featured), order = [...feat, ...rest];
  $('#featured').innerHTML = feat.map(p => `<article class="pj w-${LAYOUT[p.slug] ? p.slug : 'plain'}" id="${p.id}" data-slug="${p.slug}" style="${tone(p)}">${(LAYOUT[p.slug] || plain)(p)}</article>`).join('');

  // horizontal swipe on a stage; a tap still counts as a click
  const swipe = (el, by) => {
    let x0 = null, y0, moved;
    el.addEventListener('pointerdown', e => { if (e.button) return; x0 = e.clientX; y0 = e.clientY; moved = false; });
    addEventListener('pointerup', e => { if (x0 === null) return; const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null; if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.2) { moved = true; by(dx < 0 ? 1 : -1); } });
    el.addEventListener('pointercancel', () => { x0 = null; });
    el.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
  };
  $$('[data-vw]').forEach(vw => {
    const st = $('.stage', vw), ims = $$('.im', st), tl = $('[role=tablist]', vw), bs = $$('[role=tab]', tl), cap = $('[data-cap]', vw), amb = $$('.amb img', vw), p = P.find(x => x.slug === vw.closest('.pj').dataset.slug);
    let at = 0;
    const show = (i, focus) => {
      i = wrapAt(i, ims.length); at = i;
      const nx = wrapAt(i + 1, ims.length);
      ims.forEach((m, k) => { m.classList.toggle('on', k === i); m.classList.toggle('nx', k === nx && k !== i); m.classList.toggle('was', k < i); m.setAttribute('aria-hidden', k !== i); });
      amb.forEach((m, k) => m.classList.toggle('on', k === i));
      bs.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; });
      st.setAttribute('aria-labelledby', bs[i].id); st.classList.toggle('iswide', ims[i].classList.contains('desktop'));
      vw.style.setProperty('--at', bs.length > 1 ? i / (bs.length - 1) : 0);
      const s = p.screenshots.find(x => x.src === ims[i].getAttribute('src')); if (cap) { cap.textContent = s.caption; if (!calm && focus !== null) cap.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'ease-out' }); }
      // keep the chosen tab in view without moving the page
      if (tl.scrollWidth > tl.clientWidth + 2) tl.scrollTo({ left: bs[i].offsetLeft - tl.clientWidth / 2 + bs[i].offsetWidth / 2, behavior: calm ? 'auto' : 'smooth' });
      if (focus) bs[i].focus({ preventScroll: true });
    };
    tl.addEventListener('click', e => { const b = e.target.closest('[role=tab]'); if (b) show(bs.indexOf(b)); });
    tl.addEventListener('keydown', e => {
      const to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: bs.length - 1 }[e.key];
      if (to !== undefined) { e.preventDefault(); show(to, true); }
    });
    swipe(st, d => show(at + d));
    st.addEventListener('click', e => {
      const k = ims.findIndex(m => m === e.target);
      if (k >= 0 && k !== at) return show(k); // the phone waiting behind comes forward
      opener = $('.ab', vw.closest('.pj')); go(p.slug, ims[at].getAttribute('src'));
    });
    show(0, null);
  });

  // JYN: a lookbook strip you can drag, scroll or step through
  const strip = $('.strip');
  if (strip) {
    const bar = $('.jbar i'), nav = $$('.jnav .rb2');
    const paint = () => { const max = strip.scrollWidth - strip.clientWidth, w = strip.clientWidth / strip.scrollWidth; bar.style.width = w * 100 + '%'; bar.style.left = (max ? strip.scrollLeft / max : 0) * (1 - w) * 100 + '%'; nav[0].disabled = strip.scrollLeft < 4; nav[1].disabled = strip.scrollLeft > max - 4; };
    strip.addEventListener('scroll', paint, { passive: true }); addEventListener('resize', paint); paint();
    nav.forEach(b => b.onclick = () => {
      const d = +b.dataset.by, pad = parseFloat(getComputedStyle(strip).paddingLeft), xs = $$('figure', strip).map(f => f.offsetLeft - pad), x = strip.scrollLeft;
      const to = d > 0 ? xs.find(v => v > x + 8) : xs.filter(v => v < x - 8).pop();
      strip.scrollTo({ left: to ?? (d > 0 ? strip.scrollWidth : 0), behavior: calm ? 'auto' : 'smooth' });
    });
    let x0 = null, s0, moved;
    strip.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button) return; x0 = e.clientX; s0 = strip.scrollLeft; moved = false; });
    addEventListener('pointermove', e => { if (x0 === null) return; if (Math.abs(e.clientX - x0) > 5 && !moved) { moved = true; strip.classList.add('drag'); } if (moved) strip.scrollLeft = s0 - (e.clientX - x0); });
    addEventListener('pointerup', () => { x0 = null; strip.classList.remove('drag'); });
    strip.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  }

  // ---------- archive ----------
  const arch = $('#arch'), pane = $('#pane');
  $('#more').hidden = !rest.length;
  arch.innerHTML = rest.map(p => `<li id="${p.id}"><a href="${link(p)}" data-row="${p.slug}">${thumb(p.coverImage, 'th')}<span class="n">${esc(p.name)}</span><span class="c">${esc(p.category)}</span><span class="d">${esc(p.description)}</span>${ARROW(1)}</a></li>`).join('');
  if (rest.length) {
    pane.innerHTML = `<div class="pv">${rest.map(p => `<div class="set" data-set="${p.slug}" style="${tone(p)}">${p.screenshots.map((s, i) => thumb(s, s.kind + (i ? '' : ' on'))).join('')}</div>`).join('')}</div><p class="pd"></p>`;
    let cur = null, timer;
    const show = p => {
      if (cur === p) return; cur = p; clearInterval(timer);
      $$('a', arch).forEach(a => a.classList.toggle('on', a.dataset.row === p.slug));
      $$('.set', pane).forEach(s => s.classList.toggle('on', s.dataset.set === p.slug));
      $('.pd', pane).textContent = p.description;
      const ims = $$(`[data-set="${p.slug}"] img`, pane); let i = 0;
      const step = n => { i = n; ims.forEach((m, k) => m.classList.toggle('on', k === i)); }; step(0);
      // stay on a row to see its other screens
      show.play = () => { clearInterval(timer); if (!calm && ims.length > 1) timer = setInterval(() => step(wrapAt(i + 1, ims.length)), 1700); };
    };
    show(rest[0]);
    const from = e => { const a = e.target.closest('a[data-row]'); if (a) { const p = rest.find(x => x.slug === a.dataset.row), same = cur === p; show(p); if (!same || e.type === 'focusin') show.play(); } };
    arch.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') from(e); }); arch.addEventListener('focusin', from);
    arch.addEventListener('pointerleave', () => clearInterval(timer)); arch.addEventListener('focusout', () => clearInterval(timer));
    pane.addEventListener('click', () => { opener = $(`[data-row="${cur.slug}"]`); go(cur.slug); });
  }

  // ---------- toolbox ----------
  const rgb = c => { const n = parseInt(c.slice(1), 16); return (.299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255)) / 255; };
  // brand colours that would vanish on the page are moved toward its ink
  const onLight = c => rgb(c) > .72 ? `color-mix(in srgb,${c} 72%,#3a2400)` : c, onDark = c => rgb(c) < .1 ? '#fff' : rgb(c) < .42 ? `color-mix(in srgb,${c} 55%,#fff)` : c;
  // the marks fill their boxes differently; this evens out how large they look
  const SIZE = { html: 0.87, css: 0.8, javascript: 0.8, typescript: 0.8, react: 0.93, 'next-js': 0.8, 'tailwind-css': 1.13, vite: 0.86, gsap: 1.25, eslint: 0.88, 'node-js': 0.93, express: 1.05, supabase: 0.87, postgresql: 0.92, mongodb: 1.23, prisma: 0.96, sqlite: 0.85, 'rest-api': 1.39, python: 0.82, tensorflow: 0.89, mediapipe: 0.81, opencv: 0.89, 'scikit-learn': 1.13, 'google-gemini': 0.94, 'claude-api': 0.86, 'openai-api': 0.87, 'ai-agents': 1.11, 'three-js': 0.92, webgl: 1.25, 'ar-3d': 1.17, svg: 0.88, '3d-visualization': 1.11, capacitor: 0.83, pwa: 1.25, leaflet: 1, 'maplibre-gl': 0.82, openstreetmap: 0.87, peerjs: 1.27, 'web-speech': 1.15, github: 0.87, vercel: 0.9, docker: 1.02, cloudflare: 1.2, aws: 1.14, tailscale: 0.89, powershell: 0.91, 'network-tools': 1.11, sentry: 0.94, n8n: 1.05, gohighlevel: 1.05 };
  const ico = t => `<i class="ti" style="--i:url('${new URL(t.icon, document.baseURI)}');--b:${onLight(t.color)};--bd:${onDark(t.color)};--s:${SIZE[t.icon.replace(/^.*\/|\.svg$/g, '')] || 1}"></i>`;
  const box = $('#tbox'), panel = $('#tpanel'), say = $('#tsay'), cats = T.categories, all = cats.flatMap(c => c.tools), FIRST = 4;
  const rank = c => [...c.tools].sort((a, b) => (b.core - a.core) || T.usedIn(b.name).length - T.usedIn(a.name).length);
  box.innerHTML = cats.map(c => {
    const list = rank(c), more = list.length - FIRST;
    return `<section class="tcat" aria-labelledby="tc-${c.id}"><div class="tch"><h3 id="tc-${c.id}">${esc(c.name)}</h3>${more > 0 ? `<button type="button" class="tmore" aria-expanded="false" aria-controls="tl-${c.id}" data-n="${more}">${more} more</button>` : ''}</div>
      <ul class="tset" id="tl-${c.id}">${list.map((t, i) => `<li${i < FIRST ? '' : ' class="x"'}><button class="tool" type="button" aria-pressed="false" data-tool="${esc(t.name)}">${ico(t)}<span>${esc(t.name)}</span></button></li>`).join('')}</ul></section>`;
  }).join('');
  const tcats = $$('.tcat', box), every = $('#tall'), side = matchMedia('(min-width:981px)');
  const setCat = (el, o) => {
    const b = $('.tmore', el); if (!b) return;
    el.classList.toggle('xp', o); b.setAttribute('aria-expanded', o); b.textContent = o ? 'Show less' : `${b.dataset.n} more`;
    b.setAttribute('aria-label', `${b.textContent}: ${$('h3', el).textContent}`);
  };
  const syncAll = () => { const o = tcats.every(c => c.classList.contains('xp') || !$('.tmore', c)); every.setAttribute('aria-expanded', o); every.textContent = o ? 'Show fewer tools' : `Show all ${all.length} tools`; };
  every.onclick = () => { const o = every.getAttribute('aria-expanded') !== 'true'; tcats.forEach(c => setCat(c, o)); syncAll(); };
  tcats.forEach(c => setCat(c, false)); syncAll();
  let tool = null;
  const place = () => { // beside the list on a wide screen, under its own category on a small one
    const b = tool && $(`.tool[data-tool="${CSS.escape(tool)}"]`, box);
    if (side.matches) { if (panel.parentNode !== $('#tside')) $('#tside').append(panel); }
    else if (b) b.closest('.tcat').append(panel);
    panel.hidden = !tool;
  };
  const choose = (n, quiet) => {
    tool = n; $$('.tool', box).forEach(b => b.setAttribute('aria-pressed', b.dataset.tool === n));
    if (n) {
      const t = all.find(x => x.name === n), u = T.usedIn(n), c = u.length === 1 ? 'one project' : `${u.length} projects`;
      panel.innerHTML = `<div class="tph">${ico(t)}<div><h4>${esc(n)}</h4><p>${u.length ? `Used in ${c}` : 'Not linked to a project here yet'}</p></div></div>
        ${u.length ? `<ul class="tpl${u.length > 5 ? ' many' : ''}">${u.map((p, i) => `<li style="--n:${i}"><a href="${link(p)}">${thumb(p.coverImage)}<span><b>${esc(p.name)}</b><small>${esc(p.category)}</small></span>${ARROW(1)}</a></li>`).join('')}</ul>` : `<p class="tpn">It is part of my toolbox, but none of the ${P.length} projects on this page lists it.</p>`}`;
      if (!quiet) say.textContent = u.length ? `${n} is used in ${u.map(p => p.name).join(', ')}` : `${n} is not linked to a project here`;
    }
    place();
    if (!quiet && n && !side.matches) { const r = panel.getBoundingClientRect(); if (r.bottom > innerHeight - 12) scrollBy({ top: Math.min(r.bottom - innerHeight + 20, $(`.tool[data-tool="${CSS.escape(n)}"]`, box).getBoundingClientRect().top - 96), behavior: calm ? 'auto' : 'smooth' }); }
  };
  box.addEventListener('click', e => {
    const m = e.target.closest('.tmore'), t = e.target.closest('.tool');
    if (m) { const c = m.closest('.tcat'); setCat(c, !c.classList.contains('xp')); syncAll(); }
    else if (t) choose(t.dataset.tool === tool && !side.matches ? null : t.dataset.tool);
  });
  side.addEventListener('change', () => { if (side.matches && !tool) choose('React', true); else place(); });
  if (side.matches) choose('React', true); else place();

  // ---------- case studies ----------
  const dlg = $('#case'), baseTitle = document.title;
  let open = null, first = null, step = () => { }, unzoom = null;
  const slugNow = () => new URLSearchParams(location.search).get('project');
  const list = v => Array.isArray(v) ? v : v ? [v] : [];
  const sec = (h, v, ul) => { const a = list(v); return !a.length ? '' : `<section><h2>${h}</h2>${ul ? `<ul>${a.map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : a.map(x => `<p>${esc(x)}</p>`).join('')}</section>`; };
  function render(p) {
    const i = order.indexOf(p), prev = order[wrapAt(i - 1, order.length)], next = order[wrapAt(i + 1, order.length)];
    const S = p.screenshots, tall = S.filter(s => s.kind === 'phone').length > S.length / 2, team = p.collections.includes('team') ? ', built with a team' : '';
    const kind = { personal: 'Personal project', capstone: 'Capstone', internship: 'Internship', school: 'School project' }[p.projectType] + team;
    const fact = (k, v) => v ? `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>` : '';
    const known = p.technologies.map(n => all.find(t => t.name === n)).filter(Boolean);
    dlg.innerHTML = `<div class="cin"><div class="cbar"><button type="button" data-close>${ARROW(-1)}All projects</button><nav aria-label="Projects"><a href="${link(prev)}" aria-label="Previous project: ${esc(prev.name)}">Previous</a><a href="${link(next)}" aria-label="Next project: ${esc(next.name)}">Next</a></nav></div>
      <article style="${tone(p)}"><header><div class="cw"><h1 id="caseTitle" tabindex="-1">${esc(p.name)}</h1><p class="lede">${esc(p.description)}</p><div class="acts2">${demo(p)}${code(p)}</div></div></header>
        <div class="cgal${tall ? ' tall' : ''}"><div class="cw"><div class="cst"><button type="button" class="cim" aria-label="Enlarge this screenshot"></button>${S.length > 1 ? `<button type="button" class="rb2 l" data-by="-1" aria-label="Previous screenshot">${ARROW(-1)}</button><button type="button" class="rb2 r" data-by="1" aria-label="Next screenshot">${ARROW(1)}</button>` : ''}</div>
          <p class="ccap" aria-live="polite"><span></span><b></b></p>
          ${S.length > 1 ? `<ul class="cth" aria-label="All screenshots">${S.map((s, k) => `<li><button type="button" data-k="${k}" aria-label="${esc(s.caption || s.alt)}">${thumb(s)}</button></li>`).join('')}</ul>` : ''}</div></div>
        <div class="cw cbody"><aside><dl>${fact('Type', p.category)}${fact('Context', kind)}${fact('Year', p.year)}${fact('Status', p.status)}</dl>
          <h2>Built with</h2><ul class="cte">${known.map(t => `<li>${ico(t)}${esc(t.name)}</li>`).join('')}${p.alsoUses.map(t => `<li class="o">${esc(t)}</li>`).join('')}</ul></aside>
          <div class="ctx">${sec('Overview', p.longDescription)}${sec('My part', p.role)}${sec('The problem', p.problem)}${sec('The approach', p.approach)}${sec('What it does', p.features, 1)}${sec('What was hard', p.challenges)}${sec('Where it is now', p.progress)}
            ${!code(p) || !p.demoUrl ? `<p class="cnote">${[!code(p) && 'The code for this project is private.', !p.demoUrl && 'There is no public demo.'].filter(Boolean).join(' ')}</p>` : ''}</div></div></article>
      <a class="cnext" href="${link(next)}"><span class="cw"><span><small>Next project</small><strong>${esc(next.name)}</strong></span>${thumb(next.coverImage, next.coverImage.kind)}</span></a></div>
      <div class="zm" role="group" aria-label="Enlarged screenshot" hidden><div class="zv"></div><p></p><button type="button" class="rb2 x" data-z="x" aria-label="Close the enlarged screenshot"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>${S.length > 1 ? `<button type="button" class="rb2 l" data-by="-1" aria-label="Previous screenshot">${ARROW(-1)}</button><button type="button" class="rb2 r" data-by="1" aria-label="Next screenshot">${ARROW(1)}</button>` : ''}</div>`;
    let k = Math.max(0, S.findIndex(s => s.src === (first || p.coverImage.src)));
    const cim = $('.cim', dlg), th = $('.cth', dlg), zm = $('.zm', dlg), zv = $('.zv', zm);
    const paint = () => {
      const s = S[k];
      cim.innerHTML = img(s, { eager: 1, sizes: s.kind === 'phone' ? '360px' : '(max-width:1200px) 95vw, 1120px', cls: s.kind });
      $('.ccap span', dlg).textContent = s.caption || s.alt; $('.ccap b', dlg).textContent = S.length > 1 ? `${k + 1} / ${S.length}` : '';
      if (th) { $$('button', th).forEach((b, n) => n === k ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); const b = $('[aria-current]', th); th.scrollTo({ left: b.offsetLeft - th.clientWidth / 2 + b.offsetWidth / 2, behavior: calm ? 'auto' : 'smooth' }); }
      [k + 1, k - 1].forEach(n => { if (S.length > 1) new Image().src = S[wrapAt(n, S.length)].src; });
      if (!zm.hidden) zpaint();
    };
    const zpaint = () => { const s = S[k]; zm.classList.remove('big'); zv.innerHTML = `<img src="${esc(s.src)}" alt="${esc(s.alt)}" width="${s.w}" height="${s.h}" draggable="false">`; $('p', zm).textContent = s.caption || s.alt; };
    step = d => { k = wrapAt(k + d, S.length); paint(); const im = $('img', zm.hidden ? cim : zv); if (!calm && S.length > 1) im.animate([{ opacity: 0, transform: `translateX(${d * 28}px)` }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.16,1,.3,1)' }); };
    cim.onclick = () => { zm.hidden = false; $('.cin', dlg).inert = true; zpaint(); $('.x', zm).focus(); unzoom = () => { zm.hidden = true; $('.cin', dlg).inert = false; unzoom = null; cim.focus({ preventScroll: true }); }; };
    if (th) th.onclick = e => { const b = e.target.closest('[data-k]'); if (b) step(+b.dataset.k - k); };
    $$('.rb2[data-by]', dlg).forEach(b => b.onclick = () => step(+b.dataset.by));
    $('.x', zm).onclick = () => unzoom();
    swipe($('.cst', dlg), d => step(d));
    // in the enlarged view: click to see it at full size, drag to move around
    let g = null;
    zv.addEventListener('pointerdown', e => { if (e.button) return; g = { x: e.clientX, y: e.clientY, l: zv.scrollLeft, t: zv.scrollTop, m: false, type: e.pointerType }; });
    zv.addEventListener('pointermove', e => { if (!g) return; if (Math.hypot(e.clientX - g.x, e.clientY - g.y) > 6) g.m = true; if (g.m && g.type === 'mouse' && zm.classList.contains('big')) { zv.scrollLeft = g.l - (e.clientX - g.x); zv.scrollTop = g.t - (e.clientY - g.y); } });
    zv.addEventListener('pointerup', e => { if (!g) return; const d = e.clientX - g.x; if (!zm.classList.contains('big') && Math.abs(d) > 40) step(d < 0 ? 1 : -1); });
    zv.addEventListener('click', e => {
      if (g && g.m) { g = null; return; } g = null; const im = e.target.closest('img'); if (!im) return unzoom();
      const r = im.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
      im.style.width = zm.classList.toggle('big') ? Math.max(r.width * 1.8, S[k].w / Math.min(2, devicePixelRatio)) + 'px' : '';
      const q = im.getBoundingClientRect(); zv.scrollTo(q.width * fx - zv.clientWidth / 2, q.height * fy - zv.clientHeight / 2);
    });
    paint(); document.title = `${p.name} · Joelito Laurente`; first = null;
  }
  dlg.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d && !e.altKey && !e.metaKey && !e.ctrlKey) { e.preventDefault(); step(d); } });
  let opener = null;
  function sync() {
    const p = P.find(x => x.slug === slugNow());
    if (p === open || (!p && !open)) return;
    unzoom = null;
    if (p) {
      const fresh = !open; open = p; render(p);
      if (fresh) { document.body.classList.add('locked'); dlg.showModal(); }
      dlg.scrollTop = 0; $('#caseTitle').focus({ preventScroll: true });
      if (!calm) $('article', dlg).animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.16,1,.3,1)' });
    } else {
      const was = open; open = null; document.title = baseTitle;
      dlg.close(); dlg.innerHTML = ''; document.body.classList.remove('locked');
      const el = opener?.isConnected && opener.getAttribute('href') === link(was) ? opener : $(`#${was.id} a[href="${link(was)}"]:not([tabindex="-1"])`);
      const r = el.getBoundingClientRect(); el.focus({ preventScroll: true });
      if (r.bottom < 80 || r.top > innerHeight) document.getElementById(was.id).scrollIntoView({ block: 'start', behavior: 'instant' });
      opener = null;
    }
  }
  const go = (slug, shot) => {
    const u = new URL(location.href); u.searchParams.set('project', slug); u.hash = ''; first = shot || null;
    if (open) history.replaceState(history.state, '', u); else history.pushState({ casePushed: 1 }, '', u);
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
    e.preventDefault(); if (!open) opener = a.tabIndex < 0 ? null : a;
    go(slug, a.dataset.shot);
  });
  dlg.addEventListener('cancel', e => { e.preventDefault(); unzoom ? unzoom() : leave(); });
  addEventListener('popstate', sync);

  // the sections were empty when the browser looked for the anchor
  const at = /^#(p-|work|more|building|films|contact)/.test(location.hash) && document.getElementById(location.hash.slice(1));
  if (at) { at.scrollIntoView({ behavior: 'instant' }); addEventListener('load', () => at.scrollIntoView({ behavior: 'instant' }), { once: true }); }
  sync();
})();
