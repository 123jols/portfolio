// Joelito OS Settings. Belongs to the shell: everything it changes is a preference of the desktop.
(() => {
  const { $, $$, esc, apps, pref, I } = JOS;
  const ACCENTS = [['crimson', 'Crimson', '#C8102E', '#F0475F'], ['clay', 'Clay', '#96492A', '#E58D66'], ['moss', 'Moss', '#4C6135', '#A9C28A'], ['harbour', 'Harbour', '#2A5674', '#86B6D6'], ['graphite', 'Graphite', '#3F3F45', '#CFCDC8']];
  JOS.setAccent = id => {
    const a = ACCENTS.find(x => x[0] === id) || ACCENTS[0], s = JOS.scr.style;
    if (a === ACCENTS[0]) { s.removeProperty('--accent'); } else s.setProperty('--accent', `light-dark(${a[2]},${a[3]})`);
    pref.set('osAccent', a[0]);
  };
  const PANES = [['appearance', 'Appearance', 'sun'], ['wallpaper', 'Wallpaper', 'image'], ['desktop', 'Desktop and dock', 'layout'], ['motion', 'Motion and sound', 'motion'], ['display', 'Display', 'deskset'], ['reset', 'Reset', 'reset']];
  apps.settings = {
    name: 'Settings', w: 860, h: 600,
    menu: PANES.map(([k, n]) => ({ label: n, act: 'set:' + k })),
    state: w => ({ pane: w._pane }),
    init(b, w) {
      b.innerHTML = `<div class="stx"><nav class="stn" aria-label="Settings">${PANES.map(([k, n, i]) => `<button data-pane="${k}">${I.ui[i]}<span>${n}</span></button>`).join('')}</nav><div class="set" tabindex="-1"></div></div>`;
      const body = $('.set', b); w._pane = 'appearance';
      const seg = (label, note, k, opts, cur) => `<div class="row"><span>${label}${note ? `<small>${note}</small>` : ''}</span><div class="seg text" role="group" aria-label="${label}">${opts.map(([v, n]) => `<button data-k="${k}:${v}" aria-pressed="${v === cur}">${n}</button>`).join('')}</div></div>`;
      const sw = (label, note, k, v, off) => `<div class="row"><span>${label}<small>${note}</small></span><button class="switch" role="switch" aria-checked="${v}" aria-label="${label}" data-k="${k}" ${off ? 'disabled' : ''}></button></div>`;
      const is = (k, v, d) => pref.get(k, d) === v;
      const DRAW = {
        appearance() {
          const dark = JOS.root.classList.contains('dark'), t = pref.get('theme') || 'auto', src = esc(JOS.wall.small || JOS.wall.src);
          const look = (v, n) => `<button data-k="theme:${v}" aria-pressed="${t === v}"><span class="lookp ${v}"><img src="${src}" alt=""><i><b></b></i>${v === 'auto' ? '<i class="d"><b></b></i>' : ''}</span>${n}</button>`;
          return `<div class="looks" role="group" aria-label="Theme">${look('light', 'Light')}${look('dark', 'Dark')}${look('auto', 'Automatic')}</div><p class="note">Automatic follows your device. The classic portfolio uses the same choice.</p>
            <div class="grp"><div class="row"><span>Accent<small>Buttons, selections and switches</small></span><div class="acc" role="group" aria-label="Accent color">${ACCENTS.map(a => `<button data-k="accent:${a[0]}" aria-pressed="${is('osAccent', a[0], 'crimson')}" aria-label="${a[1]}" title="${a[1]}" style="--c:${dark ? a[3] : a[2]}"></button>`).join('')}</div></div></div>`;
        },
        wallpaper: () => `<div class="wnowp"><img src="${esc(JOS.wall.src)}" alt="" style="object-position:${JOS.wall.focus || '50% 50%'}"><p><b>${esc(JOS.wall.name)}</b>${JOS.wall.credit ? esc(/^Made/.test(JOS.wall.credit) ? JOS.wall.credit : 'Photo: ' + JOS.wall.credit) : ''}</p></div>
          ${[...new Set(JOS.walls.map(x => x.set || 'More'))].map(s => `<h4>${esc(s)}</h4><div class="wps" role="group" aria-label="${esc(s)}">${JOS.walls.filter(x => (x.set || 'More') === s).map(x => `<button data-k="wall:${x.id}" aria-pressed="${x === JOS.wall}"><img src="${esc(x.small || x.src)}" alt="" loading="lazy" style="object-position:${x.focus || '50% 50%'}"><span>${esc(x.name)}</span></button>`).join('')}</div>`).join('')}`,
        desktop: () => `<div class="grp">${seg('Dock size', 'On a phone the dock keeps its own size', 'dock', [['small', 'Small'], ['medium', 'Medium'], ['large', 'Large']], JOS.dockSize())}${sw('Show widgets', 'Clock, current projects and availability', 'widgets', !is('osWidgets', 'off', 'on'))}
          <div class="row"><span>Desktop icons<small>Drag them anywhere, or put them back in one column</small></span><button class="btn" data-k="arrange">Arrange</button></div></div>`,
        motion: () => { const calm = is('osMotion', 'reduce', 'auto') || matchMedia('(prefers-reduced-motion: reduce)').matches, sys = matchMedia('(prefers-reduced-motion: reduce)').matches; return `<div class="grp">${seg('Animation', 'Gentle uses short fades and keeps the dock still', 'intensity', [['full', 'Full'], ['gentle', 'Gentle']], pref.get('osIntensity', 'full'))}${sw('Reduce motion', sys ? 'Your device already asks for reduced motion' : 'Windows, wallpapers and the desk change without animation', 'motion', calm, sys)}</div>
          <div class="grp">${sw('Interface sounds', 'Quiet clicks when windows open and close', 'sound', is('osSound', 'on', 'off'))}${JOS.music && 'volume' in JOS.music ? `<div class="row"><span>Music volume<small>Afterglow only plays when you press play</small></span><input type="range" min="0" max="100" value="${Math.round(JOS.music.volume * 100)}" style="--v:${Math.round(JOS.music.volume * 100)}%" data-r="vol" aria-label="Music volume"></div>` : ''}</div>`; },
        display: () => `<div class="grp">${seg('3D quality', 'Resolution, shadows and light in the desk scene', 'quality', [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['ultra', 'Ultra']], pref.get('osQuality', 'auto'))}</div><p class="note">Auto measures this device and picks a level. The scene pauses while you are on the desktop.</p>
          <div class="acts"><button class="btn" data-act="desk">Go back to the desk</button><button class="btn" data-act="site">Open the classic portfolio</button></div>`,
        reset: () => `<div class="grp"><div class="row"><span>Desktop preferences<small>Theme, accent, wallpaper, dock, icons, motion, sound, quality and open windows</small></span><button class="btn" data-k="reset">Reset</button></div></div><p class="note">Everything is saved in this browser only. Your notes, film progress and favorites are kept.</p>`
      };
      const paint = () => {
        const y = body.scrollTop, a = document.activeElement, foc = body.contains(a) && a.dataset.k, p = PANES.find(x => x[0] === w._pane);
        $$('[data-pane]', b).forEach(x => x.setAttribute('aria-current', x.dataset.pane === w._pane));
        body.innerHTML = `<h3>${p[1]}</h3>${DRAW[w._pane]()}`; body.scrollTop = y; if (foc) { const f = $(`[data-k="${foc}"]`, body); f && f.focus({ preventScroll: true }); }
      };
      w._to = k => { if (!DRAW[k]) return; w._pane = k; body.scrollTop = 0; paint(); body.scrollTop = 0; $(`[data-pane=${k}]`, b).scrollIntoView({ block: 'nearest', inline: 'nearest' }); };
      let armed = 0;
      $('.stn', b).addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key], l = $$('[data-pane]', b); if (d) { e.preventDefault(); const n = l[(l.indexOf(e.target) + d + l.length) % l.length]; w._to(n.dataset.pane); n.focus(); } });
      b.addEventListener('click', e => {
        const pn = e.target.closest('[data-pane]'); if (pn) return w._to(pn.dataset.pane);
        const t = e.target.closest('[data-k]'); if (!t) return; const [k, v] = t.dataset.k.split(':');
        if (k === 'theme') v === 'auto' ? JOS.autoTheme() : JOS.setTheme(v === 'dark', true);
        if (k === 'accent') JOS.setAccent(v);
        if (k === 'wall') JOS.setWall(v);
        if (k === 'dock') JOS.setDock(v);
        if (k === 'widgets') JOS.setWidgets(is('osWidgets', 'off', 'on'));
        if (k === 'arrange') { JOS.act('arrange'); return; }
        if (k === 'intensity') JOS.setIntensity(v);
        if (k === 'motion') JOS.setMotion(is('osMotion', 'reduce', 'auto') ? 'auto' : 'reduce');
        if (k === 'sound') { pref.set('osSound', is('osSound', 'on', 'off') ? 'off' : 'on'); JOS.sound('open'); }
        if (k === 'quality') { pref.set('osQuality', v); window.__desk && window.__desk.setQuality && window.__desk.setQuality(v); }
        if (k === 'reset') { if (Date.now() - armed > 4000) { armed = Date.now(); t.textContent = 'Confirm reset'; t.classList.add('main'); return; } armed = 0; JOS.reset(); JOS.toast('Preferences reset', 'The desktop is back to how I left it.'); }
        paint();
      });
      b.addEventListener('input', e => { if (e.target.dataset.r === 'vol') { JOS.music.volume = e.target.value / 100; e.target.style.setProperty('--v', e.target.value + '%'); } });
      JOS.on('look', w._paint = paint); w._close = () => JOS.off('look', paint); paint();
    },
    show(w, o) { if (o.pane) w._to(o.pane); }
  };
})();
