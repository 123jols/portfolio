// Understands what somebody is looking for: a song, an artist, an album, or a mix of them, also half typed or misspelled.
// Afterglow and Joelito OS share this file. It asks nothing itself: AG.quick finds the songs, the server brings the chart.
(root => {
  'use strict';
  const AG = root.AG = root.AG || {};
  // How much each signal counts. Change them with AG.find.use({ title: .4 }). A signal nobody can know is left out and the rest counts for more.
  const weights = { title: .35, popularity: .25, artist: .15, original: .1, playback: .1, personal: .05 };
  const fold = s => String(s ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’‘`´]/g, '').replace(/&/g, ' and ').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
  const bare = s => fold(String(s ?? '').replace(/\s*[([](feat|ft|featuring|with)\b[^)\]]*[)\]]/gi, ' ').replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').replace(/\s[-–—]\s.*$/, ' ')) || fold(s), split = s => fold(s).split(' ').filter(Boolean);
  const LIGHT = new Set('the a an of and to in on my is it for'.split(' ')), heavy = w => LIGHT.has(w) ? .3 : 1;
  const ALIAS = [['u', 'you'], ['ur', 'your', 'youre'], ['r', 'are'], ['n', 'and'], ['ft', 'feat', 'featuring'], ['pt', 'part'], ['luv', 'love'], ['thru', 'through'], ['cuz', 'cause', 'because'], ['til', 'till', 'until'], ...'one two three four five six seven eight nine ten'.split(' ').map((w, i) => [w, String(i + 1)])], alias = new Map(ALIAS.flatMap(g => g.map(w => [w, g])));

  // Letters that differ, a swap of two neighbours counts once.
  function far(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return 9; let row = Array.from({ length: b.length + 1 }, (_, i) => i), older = null;
    for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) { let v = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1])); if (older && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, older[j - 2] + 1); next.push(v); } older = row; row = next; }
    return row[b.length];
  }
  function word(w, t, last) {
    if (w === t) return 1; if (alias.get(w)?.includes(t)) return .97; if (last && t.startsWith(w)) return .92; const room = w.length > 7 ? 2 : w.length > 3 ? 1 : 0;
    if (w.length === 3 && t.length === 3 && far(w, t, 1) === 1 && [...w].sort().join() === [...t].sort().join()) return .8; // "teh"
    if (room && far(w, t, room) <= room) return .8; return last && room && t.length > w.length && far(w, t.slice(0, w.length), 1) <= 1 ? .7 : 0;
  }
  // How well `q` and `t` are the same words: `hit` is the part of the question that is found, `cover` the part of the name that was asked for.
  function match(q, t) {
    const used = new Set(), points = q.map((w, i) => { let best = 0, at = -1; t.forEach((x, k) => { if (used.has(k)) return; const p = word(w, x, i === q.length - 1); if (p > best) { best = p; at = k; } }); if (at >= 0) used.add(at); return best; });
    const sum = (l, f) => l.reduce((n, x, i) => n + f(x, i), 0), all = sum(q, heavy) || 1, whole = sum(t, heavy) || 1; return { points, hit: sum(q, (w, i) => heavy(w) * points[i]) / all, cover: sum(t, (x, i) => used.has(i) ? heavy(x) : 0) / whole };
  }
  const fit = (q, name) => { const t = Array.isArray(name) ? name : split(name); if (!q.length || !t.length) return 0; const m = match(q, t); return m.hit * (.7 + .3 * m.cover); };
  const foreign = s => /[^\x00-\u024f\u2000-\u206f]/.test(s), COPY = /\b(karaoke|tribute|made famous|originally performed|in the style of|cover version|originally by|lullaby|8 bit|(piano|violin|guitar|orchestral|string) (version|cover|remix|instrumental))\b/, COPYIST = /\b(karaoke|tribute|sing king|lofi fruits|piano dreamers|vitamin string)\b/;

  // What a song has to do with the question. `both` means words of the title and words of the artist were used together.
  function relevance(q, song) {
    const title = split(bare(song.title)), singer = split([song.artist, ...(song.featuredArtists || [])].join(' ')), t = match(q, title), a = match(q, singer), T = t.hit * (.7 + .3 * t.cover), A = a.hit * (.7 + .3 * a.cover);
    const usesTitle = t.points.some((p, i) => p > a.points[i] && heavy(q[i]) === 1), usesArtist = a.points.some((p, i) => p > t.points[i] && heavy(q[i]) === 1), all = q.reduce((n, w) => n + heavy(w), 0) || 1;
    const J = usesTitle && usesArtist ? q.reduce((n, w, i) => n + heavy(w) * Math.max(t.points[i], a.points[i]), 0) / all * (.7 + .3 * t.cover) : 0, alone = fit(q, song.artist);
    return { title: T, artist: Math.max(alone, A * .85), both: J, album: fit(q, bare(song.album)), value: Math.max(T, J, A * .6) };
  }
  // One number from the signals that are known.
  function blend(parts) { let sum = 0, of = 0; for (const k in weights) { const v = parts[k]; if (v === undefined || v === null) continue; sum += weights[k] * v; of += weights[k]; } return of ? sum / of : 0; }

  // ---------- The chart ----------
  // Apple's daily list of the most played songs in a country. It is the only listening figure used, and only its order is known.
  function chartOf(list = []) {
    const songs = new Map(), artists = new Map(), ids = new Map();
    list.forEach((s, i) => { const rank = s.rank || i + 1; if (s.apple?.song || s.id) ids.set(String(s.apple?.song || s.id), rank); for (const n of singers(s.artist)) { const k = bare(s.title) + '|' + n; if (!songs.has(k)) songs.set(k, rank); artists.set(n, (artists.get(n) || 0) + 1); } });
    return { size: list.length, list, artist: name => Math.max(0, ...singers(name).map(n => artists.get(n) || 0)), rank: s => { if (COPY.test(fold(s.title)) || s.versions?.some(v => v !== 'remaster')) return null; const id = ids.get(String(s.apple?.song || '')); if (id) return id; const r = singers(s.artist).map(n => songs.get(bare(s.title) + '|' + n)).filter(Boolean); return r.length ? Math.min(...r) : null; } };
  }
  function singers(name) { const l = String(name ?? '').split(/\s*(?:,|&|\bfeat\.?\s|\bft\.?\s|\sx\s|\sand\s)\s*/i).map(fold).filter(Boolean); return [...new Set([fold(name), ...l])]; }

  // ---------- Putting it in order ----------
  // `songs` in the order of the catalog, `library` can be played right here. `taste` stays on this device.
  function arrange(query, { songs = [], albums = [], library = [], chart = null, taste = null } = {}) {
    const q = split(query), text = q.join(' '), asksCopy = COPY.test(text), known = chart?.size ? chart : null, fans = new Set((taste?.artists || []).map(fold)), genres = new Set((taste?.genres || []).map(fold)), mine = new Set((taste?.songs || []));
    const row = (song, i, here) => {
      const r = relevance(q, song), rank = known ? known.rank(song) : null, stands = known ? known.artist(song.artist) : 0, order = song.order ?? i, versions = (song.versions || []).filter(v => v !== 'remaster' && !text.includes(v.replace('_', ' '))), copy = !asksCopy && (COPY.test(fold(song.title)) || COPYIST.test(fold(song.artist)) || versions.some(v => v === 'cover' || v === 'instrumental'));
      // Without a place in the chart, the order Apple itself gives and on how many releases a song appears are the next best thing.
      const popularity = here ? (songs.length ? .1 : undefined) : rank ? .7 + .3 * (1 - (rank - 1) / known.size) : .55 * (1 - Math.min(order, 50) / 50) + .05 * Math.min(1, ((song.releases || 1) - 1) / 3);
      const asked = r.artist >= .8 || r.both > r.title, parts = { title: r.value, popularity, artist: asked ? Math.max(r.artist, r.both) : known ? stands ? .6 + .1 * Math.min(3, stands) / 3 : .4 : undefined, original: copy ? 0 : versions.length ? .3 : 1, playback: here ? 1 : .5, personal: fans.size || genres.size ? fans.has(fold(song.artist)) || mine.has(song.id) ? 1 : genres.has(fold(song.genre)) ? .6 : 0 : undefined };
      return { song, r, rank, order, here, copy, score: blend(parts) * (copy ? .6 : 1) * (.4 + .6 * r.value), parts };
    };
    // A song of the chart that fits, but that the catalog did not name.
    if (known) for (const s of known.list) if (s.apple && relevance(q, s).title > .95 && !songs.some(x => bare(x.title) === bare(s.title) && singers(x.artist).some(n => singers(s.artist).includes(n)) && !x.versions?.length)) songs = [...songs, { ...s, order: 25 }];
    let all = [...library.map((s, i) => row(s, i, true)), ...songs.map((s, i) => row(s, i, false))]; const odd = foreign(query);
    // The catalog always answers something, even to nonsense. Names in other scripts cannot be compared, they are kept.
    all = all.filter(x => odd || x.r.value >= .45 || x.r.album >= .8 || foreign(bare(x.song.title))).sort((a, b) => b.score - a.score || a.order - b.order);

    const people = new Map(); for (const x of all) { if (x.copy) continue; const n = x.song.artist, k = fold(n); let p = people.get(k); if (!p) people.set(k, p = { kind: 'artist', name: n, cover: x.song, apple: x.song.apple, songs: [], fit: fit(q, n), chart: known ? known.artist(n) : 0, asked: false }); p.songs.push(x); if (x.r.both > x.r.title && x.r.both > .85) p.asked = true; }
    const first = Math.min(...[...people.values()].filter(p => p.fit >= .72).map(p => Math.min(...p.songs.map(x => x.order))), 99);
    // "A & B" is not a third artist when A is there too.
    const alone = p => { const l = singers(p.name); const own = ` ${l[0]} `; return l.length < 3 || p.fit > .99 || ![...people.keys()].some(k => k !== l[0] && own.includes(` ${k} `)); };
    const artists = [...people.values()].filter(p => (p.fit >= .72 || p.asked) && alone(p)).map(p => ({ ...p, share: Math.min(1, p.songs.length / 10), score: blend({ title: p.asked && p.fit < .72 ? .6 : p.fit, popularity: Math.min(1, p.songs.length / 10) * .8 + (p.chart ? .2 : 0), artist: 1, personal: fans.size ? +fans.has(fold(p.name)) : undefined }) * (.4 + .6 * Math.max(p.fit, .5)) - (Math.min(...p.songs.map(x => x.order)) > first ? .02 : 0) })).sort((a, b) => b.score - a.score);
    // "Popular songs by": only for a name that was really asked for.
    const star = artists.find(p => p.fit >= .72 && p.songs.length > 2) || null, byChart = (a, b) => (a.rank || 999) - (b.rank || 999) || (a.here ? 1 : 0) - (b.here ? 1 : 0) || a.order - b.order;
    const popular = star ? star.songs.filter(x => !x.copy).sort(byChart).map(x => x.song) : [];
    const titled = all.filter(x => x.r.title >= .72 || x.r.both >= .72), list = titled.length ? titled : star ? [] : all;

    const boxes = new Map(), put = (a, i, own) => { const k = fold(a.title) + '|' + fold(a.artist); if (!a.title || boxes.has(k)) return; const t = fit(q, bare(a.title)), s = fit(q, a.artist), j = relevance(q, { ...a, album: '' }).both; if (Math.max(t, s, j) < .72 && !odd) return; boxes.set(k, { album: a, score: Math.max(t, j, s * .85) + (own ? .05 : 0) - i / 200 }); };
    albums.filter(a => asksCopy || !COPY.test(fold(a.title)) && !COPYIST.test(fold(a.artist))).forEach((a, i) => put(a, i, true)); for (const x of all) if (x.song.album && !x.copy) put({ kind: 'album', title: x.song.album.replace(/ - (Single|EP)$/, ''), artist: x.song.artist, artwork: x.song.artwork, releaseDate: x.song.releaseDate, apple: x.song.apple, cover: x.song }, x.order, false);
    const records = [...boxes.values()].sort((a, b) => b.score - a.score).map(x => x.album);

    const song = (list[0] || all[0]) ?? null, person = artists.find(p => p.fit >= .72), kind = !song && !person ? null : person && (!song || person.score > song.score) ? 'artist' : 'song';
    return { query, intent: kind === 'artist' ? 'artist' : song && song.r.both > song.r.title ? 'song and artist' : kind, corrected: corrected(q, kind === 'artist' ? [person.name] : song ? [bare(song.song.title) === fold(song.song.title) ? song.song.title : String(song.song.title).replace(/\s*[([].*$/, ''), song.song.artist] : []), top: kind === 'artist' ? person : kind ? { kind: 'song', song: song.song, rank: song.rank } : null, songs: list.map(x => x.song), artists, star: star && { name: star.name, songs: popular, apple: star.apple }, albums: records, ranks: new Map(all.filter(x => x.rank).map(x => [x.song, x.rank])), charted: !!known, scores: all };
  }
  // The right spelling, when a word was typed wrong. Half a word is not a mistake.
  function corrected(q, names) {
    const t = names.flatMap(split); if (!t.length) return null; const m = match(q, t); let wrong = false;
    const out = q.map((w, i) => { if (m.points[i] !== .8 && m.points[i] !== .7) return w; const best = t.map(x => [x, word(w, x, i === q.length - 1)]).sort((a, b) => b[1] - a[1])[0][0]; wrong = true; return best; }).join(' '); if (!wrong) return null;
    return names.find(n => fold(n) === out) || out;
  }
  const by = { relevant: null, popular: (a, b, c) => (c.ranks.get(a) || 999) - (c.ranks.get(b) || 999), newest: (a, b) => String(b.releaseDate || b.year || '').localeCompare(String(a.releaseDate || a.year || '')), artist: (a, b) => a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title), az: (a, b) => a.title.localeCompare(b.title) };
  const sort = (list, how, found) => by[how] ? [...list].sort((a, b) => by[how](a, b, found)) : list;

  // The song that was asked for stays first. Right after it comes what can be played and really has the words that were typed, then the rest.
  function playableFirst(list, playable, query, lead = null) {
    const q = split(query), fits = s => { const r = relevance(q, s); return Math.max(r.title, r.both, r.artist) >= .9; }, near = list.filter(s => s !== lead && playable(s) && fits(s)); return near.length ? [...list.filter(s => s === lead), ...near, ...list.filter(s => s !== lead && !near.includes(s))] : list;
  }

  // ---------- While typing ----------
  // Whole names for what was typed so far, from what this device already knows. No request is made for them.
  function complete(text, { recent = [], tracks = AG.library?.tracks || [], limit = 7 } = {}) {
    const q = split(text), typed = q.join(' '); if (!typed) return []; const out = new Map();
    const add = (label, kind, extra = 0) => { label = String(label || '').trim(); const k = fold(label); if (!k || k === typed) return; const t = split(label), m = match(q, t), s = m.hit * (.75 + .25 * m.cover) + (k.startsWith(typed) ? .3 : 0) + extra; if (m.hit < .72) return; const old = out.get(k); if (!old || old.s < s) out.set(k, { text: label, kind, s }); };
    for (const r of recent) add(r, 'recent', .1); const short = s => String(s).replace(/\s*[([].*$/, '').trim() || s, copy = COPY.test(typed);
    const seen = [...tracks.filter(t => !t.hidden), ...(chart?.list || []), ...(AG.quick?.remembered?.() || [])]; for (const t of seen) { if (!copy && (COPY.test(fold(`${t.title} ${t.album}`)) || COPYIST.test(fold(t.artist)) || /\boriginal(ly)? by\b/.test(fold(`${t.title} ${t.album}`)))) continue; add(t.artist, 'artist'); add(t.kind === 'album' ? '' : short(t.title), 'song'); add(short(t.kind === 'album' ? t.title : (t.album || '').replace(/ - (Single|EP)$/, '')), 'album', -.05); }
    return [...out.values()].sort((a, b) => b.s - a.s).slice(0, limit).map(({ text, kind }) => ({ text, kind }));
  }

  // ---------- Everything together ----------
  let chart = null, coming = null, tried = 0, fetched = 0;
  // The list changes once a day. The one from the last visit is used at once, a new one is fetched when it is older than six hours.
  const KEY = 'ag:chart1', HOURS = 3600000, box = () => { try { return root.localStorage || null; } catch { return null; } };
  const chartFrom = r => ({ ...chartOf((r.songs || []).map(s => ({ kind: 'song', id: 'itunes:' + s.id, title: s.title, artist: s.artist, featuredArtists: [], album: '', artwork: AG.quick?.picture?.(s.artwork) || null, releaseDate: s.releaseDate || '', durationMs: null, versions: [], source: 'itunes', genre: s.genre || null, rank: s.rank, apple: { song: Number(s.id) || null, album: null, artist: Number(s.artistId) || null } }))), updated: r.updated, country: r.country });
  function charts() {
    if (!chart) try { const old = JSON.parse(box()?.getItem(KEY) || 'null'), age = Date.now() - old?.at; if (age >= 0 && age < 36 * HOURS && old.r.songs.length) { chart = chartFrom(old.r); fetched = old.at; } } catch { /* none kept */ }
    if (chart && Date.now() - fetched < 6 * HOURS || !AG.discover?.getCharts || tried && Date.now() - tried < 300000) return Promise.resolve(chart || coming);
    tried = Date.now(); coming = AG.discover.getCharts().then(r => { if (!r.songs?.length) return chart; chart = chartFrom(r); fetched = Date.now(); try { box()?.setItem(KEY, JSON.stringify({ at: fetched, r })); } catch { /* this visit only */ } return chart; }, () => chart).finally(() => { coming = null; });
    return chart ? Promise.resolve(chart) : coming;
  }
  // What is already known about these words, without a request: the chart, earlier answers and the library. Null when that is not enough for a good first answer.
  function glance(query, { library = [], taste = null } = {}) {
    if (!split(query).length) return null; charts(); const known = (AG.quick?.remembered?.() || []).filter(s => s.kind !== 'album' && relevance(split(query), s).title > .95), once = new Map(known.map(s => [bare(s.title) + '|' + fold(s.artist) + '|' + (s.versions || []).join(), s]));
    const out = arrange(query, { songs: [...once.values()], library, chart, taste }); return out.top?.kind === 'song' && out.top.rank && !out.corrected ? { ...out, chart } : null;
  }
  // Two answers as one. A song's place is the middle of its places, a song that only one country lists loses a little.
  function together(a, b) {
    const key = s => bare(s.title) + '|' + fold(s.artist) + '|' + (s.versions || []).filter(v => v !== 'remaster').join(), out = new Map(), place = (s, i) => s.order ?? i;
    a.results.forEach((s, i) => out.set(key(s), { s, a: place(s, i) })); b.results.forEach((s, i) => { const k = key(s), x = out.get(k); if (x) { x.b = Math.min(x.b ?? 99, place(s, i)); x.n = s.releases; } else out.set(k, { s, b: place(s, i) }); });
    const songs = [...out.values()].map(x => ({ ...x.s, releases: Math.max(x.s.releases || 1, x.n || 1), order: x.a === undefined ? x.b + 6 : x.b === undefined ? x.a + 6 : (x.a + x.b) / 2 })), ids = new Set(a.albums.map(x => x.id)); return [songs, [...a.albums, ...b.albums.filter(x => !ids.has(x.id))]];
  }
  // The chart may take a moment the first time. A search never waits longer than `patience` for it.
  // `onFirst` gets the answer of the first country when the second one takes longer than `hold`.
  async function explore(query, { signal, library = [], taste = null, patience = 900, second = 'US', onFirst = null, hold = 250 } = {}) {
    const wait = Promise.race([charts(), new Promise(ok => setTimeout(ok, patience, null))]), found = await AG.quick.search(query, { signal }), c = await wait;
    const make = (songs, albums) => arrange(query, { songs, albums, library, chart: c, taste }); let out = make(found.results, found.albums);
    // Nothing from the chart for a title: the catalog of one country may miss the original or favor a local song. A second one is compared.
    if (out.top?.kind === 'song' && !out.top.rank && second && out.intent !== 'song and artist') {
      const early = onFirst && setTimeout(() => signal?.aborted || onFirst({ ...out, raw: found, chart: c }), hold);
      const more = await Promise.race([AG.quick.search(query, { signal, country: second }), new Promise(ok => setTimeout(ok, 2500, null))]).catch(e => { if (e.code === 'cancelled') throw e; return null; }).finally(() => clearTimeout(early));
      if (more) out = make(...together(found, more));
    }
    return { ...out, raw: found, chart: c };
  }
  AG.find = { explore, glance, arrange, complete, charts, chartOf, sort, playableFirst, relevance: (q, s) => relevance(split(q), s), fit: (q, n) => fit(split(q), n), weights, use: w => Object.assign(weights, w) };
  if (typeof module !== 'undefined') module.exports = AG.find;
})(typeof window !== 'undefined' ? window : globalThis);
