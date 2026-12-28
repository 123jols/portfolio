// Joelito OS Settings. Belongs to the shell: everything it changes is a preference of the desktop.
(() => {
  const { $, $$, esc, apps, pref, I } = JOS;
  const ACCENTS = [['crimson', 'Crimson', '#C8102E', '#F0475F'], ['clay', 'Clay', '#96492A', '#E58D66'], ['moss', 'Moss', '#4C6135', '#A9C28A'], ['harbour', 'Harbour', '#2A5674', '#86B6D6'], ['graphite', 'Graphite', '#3F3F45', '#CFCDC8']];
  JOS.setAccent = id => {
    const a = ACCENTS.find(x => x[0] === id) || ACCENTS[0], s = JOS.scr.style;
    if (a === ACCENTS[0]) { s.removeProperty('--accent'); } else s.setProperty('--accent', `light-dark(${a[2]},${a[3]})`);
    pref.set('osAccent', a[0]);
  };
  I.ui.song ||= '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 17.500V6l10-1.500V16"/><circle cx="6.500" cy="17.500" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/></svg>';
  const PANES = [['appearance', 'Appearance', 'sun'], ['wallpaper', 'Wallpaper', 'image'], ['desktop', 'Desktop and dock', 'layout'], ['motion', 'Motion and sound', 'motion'], ['music', 'Music', 'song'], ['display', 'Display', 'deskset'], ['reset', 'Reset', 'reset']];
  const seg = (label, note, k, opts, cur) => `<div class="row"><span>${label}${note ? `<small>${note}</small>` : ''}</span><div class="seg text" role="group" aria-label="${label}">${opts.map(([v, n]) => `<button data-k="${k}:${v}" aria-pressed="${v === cur}">${n}</button>`).join('')}</div></div>`;
  const sw = (label, note, k, v, off) => `<div class="row"><span>${label}<small>${note}</small></span><button class="switch" role="switch" aria-checked="${v}" aria-label="${label}" data-k="${k}" ${off ? 'disabled' : ''}></button></div>`;

  // ---------- music: everything in JOS.music.get and set. Used here and inside the Afterglow window ----------
  JOS.musicPane = el => {
    const M = JOS.music, own = () => M.tracks.filter(t => t.store !== 'demo'), pc = v => Math.round(v * 100) + '%'; let sure = null, off = false;
    const RANGE = { size: [.7, 1.5, .05, pc], opacity: [.3, 1, .05, pc], shade: [0, 1, .05, pc], amount: [0, 1, .05, pc], dim: [0, .8, .05, pc], blur: [0, 24, 1, v => v ? v + ' px' : 'None'] };
    const fill = k => { const [a, z] = RANGE[k]; return `--v:${(M.get(k) - a) / (z - a) * 100}%`; }, note = n => n ? `<small>${n}</small>` : '';
    const rng = (label, n, k) => `<div class="row"><span>${label}${note(n)}</span><div class="mrng"><input type="range" min="${RANGE[k][0]}" max="${RANGE[k][1]}" step="${RANGE[k][2]}" value="${M.get(k)}" style="${fill(k)}" data-m="${k}" aria-label="${label}" aria-valuetext="${RANGE[k][3](M.get(k))}"><output>${RANGE[k][3](M.get(k))}</output></div></div>`;
    const pick = (label, n, k, opts) => `<div class="row"><span>${label}${note(n)}</span><select class="mpick" data-m="${k}" aria-label="${label}">${opts.map(([v, t]) => `<option value="${v}" ${v === String(M.get(k) ?? 'mine') ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`;
    const one = (label, n, k, opts) => seg(label, n, k, opts, String(M.get(k))), flip = (label, n, k) => sw(label, n, k, !!M.get(k)), act = (label, n, k, text, dead) => `<div class="row"><span>${label}${note(n)}</span><button class="btn${sure === k ? ' main' : ''}" data-k="${k}" ${dead ? 'disabled' : ''}>${sure === k ? 'Confirm' : text}</button></div>`;
    const hex = () => /^#/.test(M.get('color')), group = (h, body) => `<h4>${h}</h4><div class="grp">${body}</div>`;
    const html = () => {
      const fx = M.get('effects'), film = M.get('scene') === 'cinema' && M.get('living'), n = own().length, r = M.recent.length;
      return `<div class="grp">${act('All music effects', fx ? 'Lyrics, light and video on the desktop' : 'Off. Music plays and the desktop stays still.', 'effects', fx ? 'Turn off' : 'Turn on')}</div>
        ${fx ? group('Live Lyrics', flip('Live Lyrics', 'The wallpaper moves with the song. Your own comes back when the music stops', 'live') + pick('Wallpaper', '', 'liveWall', [['mine', 'My wallpaper with lyrics'], ['album', 'Album colors'], ['cinema', 'From the theme']]) + act('Themes and lettering', '', 'liveMore', 'Choose') + act('Whole screen', 'Leave with Esc', 'liveFull', 'Open')) : ''}
        ${fx ? M.get('live') ? '' : group('Simple lyrics', flip('Simple lyrics', 'Plain lines behind your windows, for songs with a lyrics file', 'lyrics') + (M.get('lyrics') ? pick('Style', '', 'style', [['floating', 'Floating'], ['cinematic', 'Cinematic'], ['immersive', 'Immersive'], ['letter', 'Love letter'], ['mini', 'Mini']]) + rng('Size', '', 'size') + one('Place', '', 'place', [['auto', 'Auto'], ['top', 'Top'], ['middle', 'Middle'], ['bottom', 'Bottom']]) + one('Alignment', '', 'align', [['left', 'Left'], ['center', 'Center'], ['right', 'Right']]) + one('Typeface', '', 'font', [['auto', 'By style'], ['sans', 'Sans'], ['serif', 'Serif']])
          + `<div class="row"><span>Color</span><div class="mcol"><div class="seg text" role="group" aria-label="Color">${[['auto', 'Auto'], ['white', 'White'], ['cream', 'Cream'], ['own', 'Custom']].map(([v, t]) => `<button data-k="color:${v}" aria-pressed="${v === 'own' ? hex() : M.get('color') === v}">${t}</button>`).join('')}</div>${hex() ? `<input type="color" data-m="color" value="${esc(M.get('color'))}" aria-label="Custom color">` : ''}</div></div>`
          + rng('Opacity', '', 'opacity') + rng('Shade behind the words', 'Keeps them readable over a bright wallpaper', 'shade') + one('Motion', '', 'motion', [['full', 'Full'], ['soft', 'Soft'], ['none', 'None']]) : ''))
        + group('Living desktop', flip('Living desktop', 'Light on the wallpaper that follows the song', 'living') + (M.get('living') ? pick('Scene', '', 'scene', [['mine', 'My wallpaper, gently lit'], ['original', 'Original, no light'], ['silk', 'Red silk'], ['midnight', 'Midnight'], ['golden', 'Golden hour'], ['cherry', 'Cherry wine'], ['dream', 'Dreamscape'], ['aura', 'Album aura'], ['cinema', 'Cinema']]) + (M.get('scene') === 'original' ? '' : rng('Strength', '', 'amount') + flip('Film grain', '', 'grain')) : ''))
        + group('Video wallpaper', sw('Music videos on the wallpaper', 'For songs that have one. The video is silent and follows the song', 'film', film) + (film ? one('Picture', '', 'fit', [['cover', 'Fill'], ['contain', 'Whole video']]) + rng('Darken', '', 'dim') + rng('Blur', '', 'blur') + flip('Soft edges', '', 'edges') + one('Quality', '', 'quality', [['auto', 'Auto'], ['low', 'Low'], ['high', 'High']]) : '')) : ''}
        ${group('Controls', pick('Player on the desktop', '', 'widget', [['compact', 'Compact'], ['expanded', 'Expanded'], ['lyrics', 'With lyrics'], ['artwork', 'Artwork'], ['hidden', 'Hidden']]) + flip('Now Playing in the menu bar', 'When a window covers the player', 'island') + flip('Artwork on the dock icon', '', 'dockArt') + flip('Continue after a film', 'Music that a film paused comes back by itself', 'resume') + act('Welcome panel', 'The choice of music when you arrive', 'intro', 'Ask me again', M.get('intro') == null))}
        ${group('Kept in this browser', act('Listening history', r ? `${r} song${r === 1 ? '' : 's'}` : 'Empty', 'forget', 'Forget history', !r) + act('Your music', n ? `${n} song${n === 1 ? '' : 's'} you added` : 'You have not added any', 'mine', 'Remove my files', !n) + act('Music settings', 'Back to how they were. Your music and favorites are kept', 'fresh', 'Reset'))}`;
    };
    const paint = () => { if (off) return; const a = document.activeElement, f = el.contains(a) && (a.dataset.k ? `[data-k="${a.dataset.k}"]` : a.dataset.m && `[data-m="${a.dataset.m}"]`); el.innerHTML = html(); const x = f && $(f, el); x && !x.disabled && x.focus({ preventScroll: true }); };
    // while a slider or the colour field is held, only its own number changes
    const changed = () => { const a = document.activeElement; if (el.contains(a) && a.matches('input')) { if (a.type === 'range') { const k = a.dataset.m; a.value = M.get(k); a.style = fill(k); a.nextElementSibling.textContent = RANGE[k][3](M.get(k)); a.setAttribute('aria-valuetext', RANGE[k][3](M.get(k))); } return; } paint(); };
    const click = async e => {
      const t = e.target.closest('[data-k]'); if (!t) return; e.stopPropagation(); const [k, v] = t.dataset.k.split(':');
      if (/^(mine|fresh)$/.test(k) && sure !== k) { sure = k; setTimeout(() => { if (sure === k) { sure = null; paint(); } }, 4000); return paint(); } sure = null;
      if (k === 'liveMore' || k === 'liveFull') JOS.need('live').then(() => k === 'liveFull' ? JOS.live.open() : JOS.live.panel(t), () => JOS.toast('Live Lyrics did not load', 'Check the connection and try again.')); else if (k === 'forget') { M.forget(); JOS.toast('History forgotten'); } else if (k === 'fresh') { M.resetSettings(); JOS.toast('Music settings reset'); } else if (k === 'intro') { M.set('intro', null); JOS.toast('The welcome panel is back', 'You will see it the next time you arrive.'); }
      else if (k === 'mine') { const l = own(); t.disabled = true; for (const x of l) await M.remove(x); JOS.toast('Your files are removed', 'The originals on your device are untouched.'); }
      else if (k === 'film') M.set(M.get('scene') === 'cinema' && M.get('living') ? { scene: null } : { scene: 'cinema', living: true }); else if (k === 'color') M.set(k, v === 'own' ? hex() ? M.get('color') : '#F6D9C4' : v); else M.set(k, v === undefined ? !M.get(k) : v);
      paint();
    };
    const input = e => { const k = e.target.dataset.m; if (!k) return; if (e.type === 'input' ? e.target.type === 'range' || k === 'color' : e.target.matches('select')) M.set(k, e.target.type === 'range' ? +e.target.value : e.target.value === 'mine' && k === 'scene' ? null : e.target.value); };
    el.addEventListener('click', click); el.addEventListener('input', input); el.addEventListener('change', input); JOS.on('musicset', changed); JOS.on('musiclist', changed); paint();
    return () => { off = true; el.removeEventListener('click', click); el.removeEventListener('input', input); el.removeEventListener('change', input); JOS.off('musicset', changed); JOS.off('musiclist', changed); };
  };

  apps.settings = {
    name: 'Settings', w: 860, h: 600,
    menu: PANES.map(([k, n]) => ({ label: n, act: 'set:' + k })),
    state: w => ({ pane: w._pane }),
    init(b, w) {
      b.innerHTML = `<div class="stx"><nav class="stn" aria-label="Settings">${PANES.map(([k, n, i]) => `<button data-pane="${k}">${I.ui[i]}<span>${n}</span></button>`).join('')}</nav><div class="set" tabindex="-1"></div></div>`;
      const body = $('.set', b); w._pane = 'appearance';
      const is = (k, v, d) => pref.get(k, d) === v;
      let music = null;
      const DRAW = {
        music: () => '<div class="mset"></div>',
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
        if (music && w._pane === 'music') return; music && music(); music = null;
        body.innerHTML = `<h3>${p[1]}</h3>${DRAW[w._pane]()}`; if (w._pane === 'music') music = JOS.musicPane($('.mset', body)); body.scrollTop = y; if (foc) { const f = $(`[data-k="${foc}"]`, body); f && f.focus({ preventScroll: true }); }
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
      JOS.on('look', w._paint = paint); w._close = () => { JOS.off('look', paint); music && music(); }; paint();
    },
    show(w, o) { if (o.pane) w._to(o.pane); }
  };
})();
