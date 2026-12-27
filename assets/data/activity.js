// What Joelito is working on now. Shared by the site's "Currently Building" section and the Joelito OS widget.
// Dates start from updatedAt in projects.js. When online, GitHub's public API can only move the date of a
// project that is already listed with a repo and a `focus` line, so new or personal repos never appear by themselves
// and commit messages are never shown.
(() => {
  const KEY = 'joelito.activity', TTL = 6 * 3600e3;
  const manila = (d, o) => new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', ...o }).format(new Date(d));
  const month = d => manila(d, { year: 'numeric', month: '2-digit' });
  const repo = p => (p.githubUrl || '').split('/').pop().toLowerCase();
  const listed = () => window.PORTFOLIO.projects.filter(p => p.focus && p.visibility === 'public');

  function build(pushed = {}, now = Date.now()) {
    const all = listed().map(p => {
      const live = pushed[repo(p)], date = live && new Date(live) > new Date(p.updatedAt) ? live : p.updatedAt;
      return { project: p, date, day: manila(date, { month: 'long', day: 'numeric' }), note: p.focus };
    }).sort((a, b) => new Date(b.date) - new Date(a.date));
    const current = all.filter(i => month(i.date) === month(now));
    return current.length
      ? { heading: 'Currently Building', label: manila(now, { month: 'long', year: 'numeric' }), items: current }
      : { heading: 'Recently Updated', label: all[0] ? manila(all[0].date, { month: 'long', year: 'numeric' }) : '', items: all.slice(0, 4) };
  }

  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const save = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { } };

  // Calls paint() at once with local or cached dates, then again if GitHub has newer ones.
  async function watch(paint) {
    const c = read();
    paint(build(c.pushed));
    if (c.at && Date.now() - c.at < TTL) return;
    try {
      const r = await fetch('https://api.github.com/users/123jols/repos?per_page=100&sort=pushed', { headers: { Accept: 'application/vnd.github+json' } });
      if (!r.ok) throw new Error(r.status); // rate limited: keep what we have and wait for the next window
      const allow = new Set(listed().map(repo)), pushed = {};
      for (const x of await r.json()) if (allow.has(x.name.toLowerCase())) pushed[x.name.toLowerCase()] = x.pushed_at;
      save({ at: Date.now(), pushed });
      paint(build(pushed));
    } catch (e) { save({ at: Date.now(), pushed: c.pushed || {} }); }
  }
  window.ACTIVITY = { build, watch };
})();
