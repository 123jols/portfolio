// Joelito OS Settings. Belongs to the shell: everything it changes is a preference of the desktop.
(() => {
  const { $, esc, apps, pref } = JOS;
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
})();
