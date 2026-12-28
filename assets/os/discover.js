// JOS.discover: songs beyond this collection. Names, covers and track lists come from Apple's public catalog through AG.quick, which keeps answers,
// spaces requests and takes breaks. These are facts for finding music. A found song plays in YouTube's own visible player when its artist has put it there
// for other sites (assets/afterglow/video.js); every page also offers full songs that play here.
// results(el, words), song(el, id), record(el, id), singer(el, name) and saved(el) draw into `el`; the Afterglow window handles the data-go and data-play buttons in it.
(() => {
  const { $, $$, esc, I } = JOS, M = JOS.music, known = new Map(); let ctl = null, tv = null;
  const quiet = () => { if (!tv) return; tv.destroy(); tv = null; JOS.live && JOS.live.follow(null); }, stop = () => { ctl && ctl.abort(); ctl = null; quiet(); }, wait = (ms, s) => new Promise((ok, no) => { const t = setTimeout(ok, ms); s.addEventListener('abort', () => { clearTimeout(t); no(new DOMException('', 'AbortError')); }); });
  const got = {}, script = name => got[name] ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = `assets/afterglow/${name}.js`; s.onload = ok; s.onerror = no; document.head.append(s); }).catch(e => { delete got[name]; throw e; }), ready = () => Promise.all([script('quick'), script('search'), script('discover').catch(() => {})]).then(() => { AG.find.charts(); });

  // Only addresses of Apple itself are used from an answer.
  const safe = u => { try { const x = new URL(u); if (!/^https?:$/.test(x.protocol) || !/(^|\.)(apple\.com|mzstatic\.com)$/.test(x.hostname)) return ''; x.protocol = 'https:'; return x.href; } catch (e) { return ''; } };
  async function ask(path, params, signal) {
    try { await ready(); } catch (e) { throw new Error('Search needs a connection. Your own music still plays.'); }
    try { const l = await AG.quick.ask(path, params, { signal, shape: rows => rows.map(read).filter(Boolean) }); l.forEach(x => x.kind === 'song' && known.set(x.id, x)); return l; }
    catch (e) { if (e.code === 'cancelled') throw new DOMException('', 'AbortError'); throw e; }
  }
  const text = v => typeof v === 'string' ? v.slice(0, 300) : '', num = v => Number.isSafeInteger(v) ? v : 0;
  function read(r) {
    const kind = r.kind === 'song' ? 'song' : r.wrapperType === 'collection' ? 'album' : null; if (!kind) return null;
    const x = { kind, id: num(kind === 'album' ? r.collectionId : r.trackId), title: text(kind === 'album' ? r.collectionName : r.trackName), artist: text(r.artistName), artistId: num(r.artistId), album: text(r.collectionName), albumId: num(r.collectionId), art: safe(r.artworkUrl100), url: safe(kind === 'album' ? r.collectionViewUrl : r.trackViewUrl), date: text(r.releaseDate).slice(0, 10), len: num(r.trackTimeMillis) / 1000, genre: text(r.primaryGenreName), no: num(r.trackNumber), disc: num(r.discNumber), songs: num(r.trackCount) };
    return x.id && x.title && x.url ? x : null;
  }

  // ---------- comparing titles ----------
  const plain = s => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘`]/g, "'").replace(/&/g, ' and '), bare = s => plain(s).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const base = s => bare(plain(s).replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').replace(/\s-\s.*$/, ' ').replace(/\b(feat|ft)\.? .*$/, ' ')) || bare(s), extra = s => (plain(s).match(/\([^)]*\)|\[[^\]]*\]|\s-\s.*$/g) || []).join(' ');
  const names = s => plain(s).split(/\s*(?:,| and | x | feat\.? | ft\.? )\s*/).map(bare).filter(Boolean), same = (a, b) => names(a).some(n => names(b).includes(n));
  const live = x => /\blive\b/.test(extra(x.title)), copy = x => /\b(karaoke|instrumental|tribute|in the style of|originally|made famous|cover)\b/.test(extra(x.title));
  const once = (l, key = x => bare(x.title) + '|' + bare(x.artist)) => { const s = new Set(); return l.filter(x => { const k = key(x); return s.has(k) ? false : s.add(k); }); };
  // The same song among the files that may be played here: the public collection, the open songs and the visitor's own.
  const local = x => [...M.tracks, ...M.open].find(t => base(t.title) === base(x.title) && same(t.artist, x.artist) && bare(extra(t.title)).includes('live') === live(x)) || null;
  // Full songs of a similar kind, for a song that cannot be played here.
  const KIN = [[/r&b|soul|funk/i, ['R&B', 'Trip-hop', 'Lo-fi']], [/hip-hop|rap/i, ['Trip-hop', 'Lo-fi', 'Downtempo']], [/dance|electronic|house|techno/i, ['Electronic', 'Synthwave', 'Synth-pop']], [/jazz|blues/i, ['Jazz', 'Downtempo', 'Lo-fi']], [/classical|soundtrack|instrumental/i, ['Modern classical', 'Ambient']], [/rock|alternative|metal/i, ['Alternative', 'Dream pop', 'Indie folk']], [/folk|country|singer/i, ['Indie folk', 'Alternative']], [/pop/i, ['Synth-pop', 'Dream pop', 'R&B', 'Chillwave']]];
  const kin = x => { const g = (KIN.find(([re]) => re.test(x.genre)) || [0, ['Chillwave', 'Dream pop', 'Downtempo']])[1], seen = new Set(); return M.open.filter(t => g.includes(t.genre)).sort((a, b) => g.indexOf(a.genre) - g.indexOf(b.genre)).filter(t => !seen.has(t.artist) && seen.add(t.artist)).slice(0, 5); };

  // ---------- parts ----------
  const day = d => d ? new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(d)) : '', year = x => x.date.slice(0, 4);
  const pic = (x, big) => x.art ? `<img src="${esc(big ? x.art.replace(/\/100x100bb\./, big === 2 ? '/600x600bb.' : '/300x300bb.') : x.art)}" alt="" loading="lazy" draggable="false" onerror="this.remove()">` : '';
  const rows = (l, disc) => `<ol class="agr far${disc ? ' disc' : ''}">${l.map(x => `<li>${disc ? `<i class="dn">${x.no}</i>` : `<span class="da">${pic(x)}</span>`}<button class="agrow" data-go="song:${x.id}"><span class="rt"><b>${esc(x.title)}</b><small>${esc(x.artist)}</small></span>${disc ? '' : `<span class="rl">${esc(x.album)}</span>`}<time>${x.len ? M.clock(x.len) : ''}</time></button></li>`).join('')}</ol>`;
  const full = l => `<ol class="agr far">${l.map(t => `<li><span class="da"><img src="${esc(t.cover)}" alt="" loading="lazy" draggable="false"></span><button class="agrow" data-play="${esc(t.id)}" aria-label="Play ${esc(t.title)} by ${esc(t.artist)}"><span class="rt"><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></span><span class="rl">${esc(t.genre || t.album || '')}</span><time>${t.len ? M.clock(t.len) : ''}</time></button></li>`).join('')}</ol>`;
  const shelf = l => `<ul class="agg six">${l.map(x => `<li><button data-go="record:${x.id}"><span class="ta">${pic(x, 1)}</span><b>${esc(x.title)}</b><small>${esc([x.artist, year(x)].filter(Boolean).join(', '))}</small></button></li>`).join('')}</ul>`;
  const sec = (h, body) => body ? `<section><header><h4>${h}</h4></header>${body}</section>` : '', facts = l => `<dl class="agfacts">${l.filter(f => f[1]).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
  const by = (url = 'https://music.apple.com/') => `<p class="agby">Song details from <a href="${esc(url)}" target="_blank" rel="noopener">Apple Music<span class="sr"> (opens in a new tab)</span></a></p>`;
  const busy = (el, w) => { el.innerHTML = `<p class="agw wait">${w}</p>`; }, fail = (el, e, again) => { if (e.name === 'AbortError' || !el.isConnected) return; el.innerHTML = `<div class="agw"><p>${esc(e.message)}</p><button class="btn">Try again</button></div>`; $('button', el).onclick = ev => { ev.stopPropagation(); again(); }; };

  // ---------- everything found for some words ----------
  // AG.find (assets/afterglow/search.js, shared with the Afterglow app) decides what was meant and in which order it is shown.
  const small = u => safe(String(u || '').replace(/\/\d+x\d+bb\./, '/100x100bb.')), single = s => String(s || '').replace(/ - (Single|EP)$/, '');
  const songOf = t => { const a = t.apple || {}, x = { kind: 'song', id: num(a.song), title: text(t.title), artist: text(t.artist), artistId: num(a.artist), album: text(t.album), albumId: num(a.album), art: small(t.artwork), url: safe(t.appleMusicUrl) || 'https://music.apple.com/', date: text(t.releaseDate), len: num(t.durationMs) / 1000, genre: text(t.genre), no: num(t.position), disc: num(t.disc), songs: 0 }; if (x.id && x.albumId && x.len) known.set(x.id, x); return x; };
  const recordOf = t => ({ kind: 'album', id: num((t.apple || {}).album), title: single(t.title), artist: text(t.artist), art: small(t.artwork || (t.cover || {}).artwork), date: text(t.releaseDate) });
  const place = (rank, chart) => { let c = chart && chart.country || ''; try { c = new Intl.DisplayNames(['en'], { type: 'region' }).of(c); } catch (e) { } return `<p class="agno" title="From Apple Music’s daily list of the most played songs">No. ${rank} today${c ? ` in ${/^(Philippines|United|Netherlands)/.test(c) ? 'the ' : ''}${esc(c)}` : ''}</p>`; };
  // Songs kept as favorites that have no recording here.
  const KEEP = 'joelito:found'; let kept = []; try { kept = (JSON.parse(localStorage.getItem(KEEP)) || []).filter(x => x && x.id && x.title); } catch (e) { }
  const isKept = id => kept.some(x => x.id === +id), keep = x => { const on = !isKept(x.id); kept = on ? [x, ...kept].slice(0, 300) : kept.filter(y => y.id !== x.id); try { localStorage.setItem(KEEP, JSON.stringify(kept)); } catch (e) { } return on; };
  const HEART = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7.500-4.600-7.500-10A4.300 4.300 0 0 1 12 7.300 4.300 4.300 0 0 1 19.500 10c0 5.400-7.500 10-7.500 10Z"/></svg>';
  const heart = x => `<button class="hrt" data-keep="${x.id}" aria-pressed="${isKept(x.id)}" aria-label="Favorite ${esc(x.title)}">${HEART}</button>`;
  const list = (l, ranks) => { const seen = l.map(t => [songOf(t), ranks && ranks.get(t)]).filter(r => r[0].id); return seen.length ? `<ol class="agr far">${seen.map(([x, n]) => `<li><span class="da">${pic(x)}</span><button class="agrow" data-go="song:${x.id}"><span class="rt"><b>${esc(x.title)}</b><small>${esc(x.artist)}${n ? ` · No. ${n} today` : ''}</small></span><span class="rl">${esc(single(x.album))}</span><time>${x.len ? M.clock(x.len) : ''}</time></button>${heart(x)}</li>`).join('')}</ol>` : ''; };
  const albumsOf = l => { const a = l.map(recordOf).filter(x => x.id); return a.length ? shelf(a) : ''; };
  const folk = l => `<ul class="agg six">${l.map(a => `<li class="who"><button data-go="singer:${esc(a.name)}"><span class="ta">${pic({ art: small(a.cover && a.cover.artwork) }, 1)}</span><b>${esc(a.name)}</b><small>Artist</small></button></li>`).join('')}</ul>`;
  const wire = (el, songs, on) => { const all = new Map(songs.map(t => { const x = songOf(t); return [x.id, x]; })); el.onclick = e => { const k = e.target.closest('[data-keep]'); if (k) { const x = all.get(+k.dataset.keep) || known.get(+k.dataset.keep) || kept.find(y => y.id === +k.dataset.keep); if (!x) return; const now = keep(x); $$(`[data-keep="${x.id}"]`, el).forEach(b => b.setAttribute('aria-pressed', now)); JOS.toast(now ? 'Added to Favorites' : 'Removed from Favorites', x.title); } on && on(e); }; };
  const FILTERS = [['all', 'All'], ['songs', 'Songs'], ['artists', 'Artists'], ['albums', 'Albums'], ['videos', 'Videos']], SORTS = [['relevant', 'Most relevant'], ['popular', 'Most popular now'], ['newest', 'Recently released'], ['artist', 'Artist'], ['az', 'Alphabetical']];
  let filter = 'all', order = 'relevant', asked = '', more = false;

  function topCard(f) {
    const t = f.top, person = t.kind === 'artist', x = songOf(person ? { ...t.cover } : t.song);
    return `<article class="agbest${person ? ' who' : ''}" aria-label="Top result"><i class="bg" aria-hidden="true">${pic(x, 1)}</i><span class="ta">${pic(x, 2)}</span><div><small>Top result</small><h3>${esc(person ? t.name : x.title)}</h3>${person ? `<p>${esc(['Artist', x.genre].filter(Boolean).join(' · '))}</p>` : `<p><button class="lnk" data-go="singer:${esc(x.artist)}">${esc(x.artist)}</button></p><p>${esc([single(x.album), year(x), x.len ? M.clock(x.len) : ''].filter(Boolean).join(' · '))}</p>`}${t.rank ? place(t.rank, f.chart) : ''}
      <div class="acts">${person ? `<button class="btn main" data-go="singer:${esc(t.name)}">Open artist</button>` : `<button class="btn main" data-go="song:${x.id}">${I.ui.play}Listen</button>${heart(x)}${x.albumId ? `<button class="btn" data-go="record:${x.albumId}">Album</button>` : ''}`}</div></div></article>`;
  }
  function paint(el, f, q) {
    const ranked = f.ranks.size > 0, how = order === 'popular' && !ranked ? 'relevant' : order, sort = l => AG.find.sort(l, how, f), lead = f.top && f.top.kind === 'song' ? f.top.song : null, songs = sort(f.songs), star = f.star, popular = star ? sort(star.songs) : [], wants = k => filter === k, every = [...new Set([...f.songs, ...popular])];
    const best = star && popular.length ? sec(`Popular songs by ${esc(star.name)}`, list(more ? popular : popular.slice(0, 5), f.ranks) + (popular.length > 5 ? `<button class="agl" data-more>${more ? 'Show fewer' : `Show all ${popular.length}`}</button>` : '')) : '', others = songs.filter(t => t !== lead), titled = sec('Songs', list(others.slice(0, filter === 'all' ? 6 : 60), f.ranks));
    const like = (lead || star && star.songs[0]) && filter === 'all' ? kin(songOf(lead || star.songs[0])) : [];
    const body = !f.top ? '' : wants('songs') ? sec('Songs', list(sort(every), f.ranks)) : wants('artists') ? f.artists.length ? sec('Artists', folk(f.artists)) : '' : wants('albums') ? sec('Albums', albumsOf(f.albums)) : wants('videos') ? `<div data-films></div>` : topCard(f) + (lead ? titled + (f.artists.length ? sec('Artists', folk(f.artists.slice(0, 6))) : '') + best : best + titled + (f.artists.length > 1 ? sec('Artists', folk(f.artists.slice(0, 6))) : '')) + sec('Albums', albumsOf(f.albums.slice(0, 6))) + (like.length ? sec('You might also like', full(like)) : '');
    el.innerHTML = (f.top ? `<div class="agbar"><div class="agchips" role="group" aria-label="Show">${FILTERS.map(([k, n]) => `<button data-f="${k}" aria-pressed="${filter === k}">${n}</button>`).join('')}</div>${/all|songs/.test(filter) && every.length > 1 ? `<label class="agsort"><span class="sr">Sort songs</span><select>${SORTS.filter(s => s[0] !== 'popular' || ranked).map(([k, n]) => `<option value="${k}"${k === how ? ' selected' : ''}>${n}</option>`).join('')}</select></label>` : ''}</div>` : '') + (f.corrected && f.top ? `<p class="agmeant">Showing results for <b>${esc(f.corrected)}</b></p>` : '') + (body || `<p class="agw">${f.top ? 'Nothing here. Try another filter.' : `Nothing found for “${esc(q)}”. Check the spelling, or try the artist.`}</p>`) + (f.top && filter !== 'videos' ? by() : '');
    const pick = $('select', el); if (pick) { pick.onchange = e => { e.stopPropagation(); order = pick.value; paint(el, f, q); }; }
    wire(el, every, e => { const b = e.target.closest('[data-f]'), m = e.target.closest('[data-more]'); if (b) { filter = b.dataset.f; paint(el, f, q); $(`[data-f="${filter}"]`, el).focus({ preventScroll: true }); } if (m) { more = !more; paint(el, f, q); } });
    const box = $('[data-films]', el), t = lead || star && star.songs[0] || f.songs[0]; if (box && t) films(box, songOf(t));
  }
  // Videos of one song, looked up only when somebody opens this part. YouTube's results keep their order and names.
  async function films(box, x) {
    const s = ctl ? ctl.signal : new AbortController().signal; busy(box, 'Looking for videos'); let l; try { l = await clips(x, s); } catch (e) { return; } if (!box.isConnected) return; if (!l || !l.length) { box.innerHTML = `<p class="agw">${l ? 'No official video was found for this song.' : 'Videos can’t be looked up right now.'}</p>`; return; }
    const best = AG.video.best(l), thumb = u => { try { const y = new URL(u); return y.protocol === 'https:' && /(^|\.)ytimg\.com$/.test(y.hostname) ? y.href : ''; } catch (e) { return ''; } };
    box.innerHTML = sec(`Videos of ${esc(x.title)}`, `<ul class="agg wide">${l.map(v => { const here = v === best, inside = `<span class="ta tw">${thumb(v.thumbnail) ? `<img src="${esc(thumb(v.thumbnail))}" alt="" loading="lazy" draggable="false" referrerpolicy="no-referrer">` : ''}</span><b>${esc(v.title)}</b><small>${esc(v.channel)} · ${here ? 'Plays here' : 'Opens YouTube'}</small>`; return `<li>${here ? `<button data-go="song:${x.id}">${inside}</button>` : `<a href="https://www.youtube.com/watch?v=${encodeURIComponent(v.videoId)}" target="_blank" rel="noopener">${inside}</a>`}</li>`; }).join('')}</ul>`) + '<p class="agby">From YouTube, in YouTube’s order.</p>';
  }
  async function results(el, q) {
    stop(); const c = ctl = new AbortController(), s = c.signal, term = q.replace(/\s+/g, ' ').trim(); el.classList.add('stale'); if (asked !== term) more = false; asked = term;
    try {
      try { await ready(); } catch (e) { throw new Error('Search needs a connection. Your own music still plays.'); } if (s.aborted) return;
      if (!AG.quick.hasSearch(term)) { if (!el.childElementCount) busy(el, 'Searching'); await wait(240, s); }
      const mine = [...M.tracks, ...M.open], loved = mine.filter(t => M.liked(t)), f = await AG.find.explore(term, { signal: s, taste: { artists: [...new Set([...kept.slice(0, 12), ...loved].map(t => t.artist))], genres: [...new Set(loved.map(t => t.genre).filter(Boolean))], songs: kept.map(x => 'itunes:' + x.id) } });
      if (!s.aborted) paint(el, f, q);
    } catch (e) { if (e.code === 'cancelled') return; fail(el, e, () => results(el, q)); } finally { if (ctl === c) el.classList.remove('stale'); }
  }

  // ---------- an artist ----------
  async function singer(el, name) {
    stop(); const c = ctl = new AbortController(), s = c.signal; busy(el, 'Opening the artist');
    try {
      await ready(); const [a, chart] = await Promise.all([AG.quick.artist(name, { signal: s, enrich: false }), Promise.race([AG.find.charts(), new Promise(ok => setTimeout(ok, 1200, null))])]); if (s.aborted) return;
      const ranks = new Map(a.topSongs.map(t => [t, chart && chart.rank(t)]).filter(r => r[1])), top = a.topSongs.filter(t => !(t.versions || []).some(v => v !== 'remaster')).sort((p, q) => (ranks.get(p) || 999) - (ranks.get(q) || 999)), all = [...a.albums, ...a.singles].sort((p, q) => q.releaseDate.localeCompare(p.releaseDate)), newest = all[0], together = top.filter(t => t.featuredArtists.length || bare(t.artist) !== bare(a.name)).slice(0, 5), here = [...M.tracks, ...M.open].filter(t => bare(t.artist) === bare(a.name)); let open = false;
      const names = new Set([bare(a.name)]), near = (chart ? chart.list : []).filter(t => t.genre && t.genre === a.genre && !/,|&/.test(t.artist) && !names.has(bare(t.artist)) && names.add(bare(t.artist))).slice(0, 6);
      const put = () => {
        el.innerHTML = `<header class="agh one who"><span class="ta">${top[0] ? pic(songOf(top[0]), 2) : ''}</span><div><h3>${esc(a.name)}</h3><p>${esc(['Artist', a.genre].filter(Boolean).join(' · '))}</p></div></header>${here.length ? sec('Play here', full(here.slice(0, 5))) : ''}${sec('Popular songs', list(open ? top : top.slice(0, 5), ranks) + (top.length > 5 ? `<button class="agl" data-more>${open ? 'Show fewer' : `Show all ${top.length}`}</button>` : ''))}
          ${newest ? sec('Latest release', `<ul class="agg six">${`<li><button data-go="record:${recordOf(newest).id}"><span class="ta">${pic(recordOf(newest), 1)}</span><b>${esc(newest.title)}</b><small>${esc(day(newest.releaseDate))}</small></button></li>`}</ul>`) : ''}${sec('Albums', albumsOf(a.albums.slice(0, 12)))}${sec('Singles and EPs', albumsOf(a.singles.slice(0, 12)))}${together.length > 1 ? sec('With other artists', list(together, ranks)) : ''}${top[0] ? `<section data-films><button class="btn" data-look>Videos of ${esc(top[0].title)}</button></section>` : ''}${near.length > 2 ? sec('You might also like', folk(near.map(t => ({ name: t.artist, cover: t })))) : ''}${by()}`;
        wire(el, top, e => { if (e.target.closest('[data-more]')) { open = !open; put(); } if (e.target.closest('[data-look]')) films($('[data-films]', el), songOf(top[0])); });
      }; put();
    } catch (e) { if (e.code === 'cancelled') return; fail(el, e, () => singer(el, name)); }
  }
  // Favorites without a recording here, for the Favorites page.
  function saved(el) { if (!el) return; kept.forEach(x => x.albumId && known.set(x.id, x)); el.innerHTML = kept.length ? sec('With their official videos', `<ol class="agr far">${kept.map(x => `<li><span class="da">${pic(x)}</span><button class="agrow" data-go="song:${x.id}"><span class="rt"><b>${esc(x.title)}</b><small>${esc(x.artist)}</small></span><span class="rl">${esc(single(x.album))}</span><time>${x.len ? M.clock(x.len) : ''}</time></button>${heart(x)}</li>`).join('')}</ol>`) : ''; wire(el, [], e => { if (e.target.closest('[data-keep]')) saved(el); }); }

  // ---------- an album ----------
  async function record(el, id) {
    stop(); const c = ctl = new AbortController(), s = c.signal; busy(el, 'Opening the album');
    try {
      const l = await ask('lookup', { id, entity: 'song', limit: 200, country: 'PH' }, s); if (s.aborted) return; const a = l.find(x => x.kind === 'album'), songs = l.filter(x => x.kind === 'song').sort((p, q) => p.disc - q.disc || p.no - q.no); if (!a) throw new Error('This album was not found.');
      const mine = songs.map(local).filter(Boolean), min = Math.round(songs.reduce((n, x) => n + x.len, 0) / 60);
      el.innerHTML = `<header class="agh one"><span class="ta">${pic(a, 2)}</span><div><h3>${esc(a.title)}</h3><p><button class="lnk" data-go="singer:${esc(a.artist)}">${esc(a.artist)}</button></p>${facts([['Released', day(a.date)], ['Songs', String(songs.length || a.songs)], ['Length', min ? min + ' min' : ''], ['Genre', a.genre]])}</div></header>${sec('Play now', mine.length ? full(mine) : '')}${rows(songs, true)}${by(a.url)}`;
    } catch (e) { fail(el, e, () => record(el, id)); }
  }

  // ---------- the official video ----------
  let blind = false;
  // null: nothing is known, and it is not asked again on this visit when there is nobody to ask.
  async function clips(x, signal) {
    if (blind) return null;
    try { await Promise.all([script('discover'), script('video')]); const r = await AG.discover.getMusicVideos({ title: x.title, artist: x.artist, album: x.album, durationMs: Math.round(x.len * 1000) || undefined }, { signal }); if (['not_configured', 'quota_exceeded', 'invalid_key', 'api_not_enabled'].includes(r.provider && r.provider.status)) { blind = true; return null; } return r.videos || []; }
    catch (e) { if (e.code === 'cancelled') throw new DOMException('', 'AbortError'); if (/^(not_configured|not_published|bad_answer|offline)$/.test(e.code)) blind = true; return null; }
  }
  const LEGAL = '<a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener">YouTube Terms</a>, <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">Google Privacy Policy</a>';
  const cinema = v => `<div class="agvid" data-video="${esc(v.videoId)}"><div class="agtube"></div><div class="agvc"><button data-tv="play" aria-label="Play">${I.ui.play}</button><time>0:00</time><span class="vol to"><input type="range" min="0" max="1000" value="0" step="1" data-tv="seek" aria-label="Position in the video"></span><time>${v.durationSeconds ? M.clock(v.durationSeconds) : ''}</time><span class="vol loud"><input type="range" min="0" max="100" value="${Math.round(M.volume * 100)}" data-tv="volume" aria-label="Volume of the video"></span><button data-tv="live" class="agbeside" aria-label="Live Lyrics beside the video" title="Live Lyrics beside the video"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6.500h9M4 11.500h5.500M4 16.500h4"/><path d="M13 19.500c.2-4 1.400-9.500 6.500-13M13 19.500c3.600.2 6-1.400 6.700-4.600.6-2.700.3-5.600-.2-8.400"/></svg></button></div><p class="agby" role="status"></p><p class="agby">${esc(v.channel)} on YouTube. ${LEGAL}</p></div>`;
  // The player is YouTube's own. It stays visible, keeps its controls, and nothing starts before a press.
  function screen(box, v, x, said) {
    quiet(); const b = $('[data-tv=play]', box), seek = $('[data-tv=seek]', box), vol = $('[data-tv=volume]', box), [now, all] = $$('time', box), says = $('[role=status]', box); let held = false;
    const paint = p => { const on = p.playing, d = p.duration, t = p.time; b.innerHTML = on ? I.ui.pause : I.ui.play; b.setAttribute('aria-label', on ? 'Pause' : 'Play'); if (!held) { seek.value = d ? t / d * 1000 : 0; seek.style.setProperty('--v', seek.value / 10 + '%'); now.textContent = M.clock(t); } if (d) all.textContent = M.clock(d); };
    const mine = tv = AG.video.create($('.agtube', box), { onTime: paint, onState: p => { if (tv !== mine && tv) return; paint(p); says.textContent = p.error ? p.error.message : p.state === 'blocked' ? 'Press play in the video to start it.' : ''; if (p.error && ['not_embeddable', 'unavailable'].includes(p.error.name)) says.insertAdjacentHTML('beforeend', ` <a href="https://www.youtube.com/watch?v=${encodeURIComponent(v.videoId)}" target="_blank" rel="noopener">Open on YouTube</a>`); if (p.state === 'playing') follow(mine, v, x, said); if (p.state === 'playing' || p.state === 'paused' || p.state === 'ended') JOS.live && JOS.live.poke(); if (p.state === 'playing') dispatchEvent(new CustomEvent('joelito:pause-media', { detail: { source: 'youtube' } })); } });
    b.onclick = () => { if (!mine.playing) $('.agtube', box).scrollIntoView({ block: 'nearest' }); mine.toggle(); }; vol.style.setProperty('--v', vol.value + '%'); vol.oninput = e => { e.stopPropagation(); mine.volume = vol.value / 100; vol.style.setProperty('--v', vol.value + '%'); };
    seek.oninput = e => { e.stopPropagation(); held = true; seek.style.setProperty('--v', seek.value / 10 + '%'); now.textContent = M.clock(seek.value / 1000 * mine.duration); }; seek.onchange = e => { e.stopPropagation(); held = false; mine.seek(seek.value / 1000 * mine.duration); };
    $('[data-tv=live]', box).onclick = async () => { follow(mine, v, x, said); if (!mine.playing) mine.toggle(); await JOS.need('live').catch(() => {}); JOS.live ? JOS.live.open() : JOS.toast('Live Lyrics did not load', 'Check the connection and try again.'); };
    mine.volume = vol.value / 100; mine.load(v);
  }
  // Live Lyrics on the wallpaper beside the window, in time with the video. Its picture and sound are never touched, only its position is read.
  let after = null;
  async function follow(mine, v, x, said) {
    if (!x || after === mine) return; after = mine; const t = { id: 'yt-' + v.videoId, title: x.title, artist: x.artist, lines: null, image: null, colors: null, duration: v.durationSeconds || x.len, source: () => ({ time: mine.time + M.nudge(t), playing: tv === mine && mine.playing, waiting: mine.state === 'buffering', duration: mine.duration || t.duration, levels: null }) };
    await JOS.need('live').catch(() => {}); if (!JOS.live || tv !== mine) return; JOS.live.follow(t); const l = await said().catch(() => null); if (tv === mine && l && l.status === 'available' && l.lines && l.lines.length) JOS.live.follow({ ...t, lines: l.lines });
  }
  addEventListener('joelito:pause-media', e => { if (e.detail.source !== 'youtube' && tv) tv.pause(); }); // one thing plays at a time

  // ---------- lyrics, from this site's own server ----------
  let off = false;
  // null: there is no answer, so nothing is said about it. It is not asked again on this visit.
  async function words(x, signal, more) {
    if (off) return null;
    try { await script('discover'); return await AG.discover.getSynchronizedLyrics({ title: x.title, artist: x.artist, album: x.album, durationMs: Math.round(x.len * 1000) || undefined, ...more }, { signal }); }
    catch (e) { if (e.code === 'cancelled') throw new DOMException('', 'AbortError'); if (/^(not_configured|not_published|bad_answer|offline)$/.test(e.code)) off = true; return null; }
  }
  function verses(l) {
    if (l.instrumental || l.status === 'instrumental') return '<p class="agw">This song is instrumental.</p>';
    if (l.status === 'needs_selection') return `<p class="agw">There is more than one recording. Which one is it?</p><div class="agpick">${(l.candidates || []).slice(0, 5).map(c => `<button class="btn" data-lrclib="${+c.lrclibId}">${esc([c.album || c.title, c.durationSeconds ? M.clock(c.durationSeconds) : ''].filter(Boolean).join(', '))}</button>`).join('')}</div>`;
    if (l.status !== 'available') return ''; // also when they were found but may not be shown
    return (l.lines && l.lines.length ? `<div class="agwords" tabindex="0" role="group" aria-label="Lyrics">${l.lines.map(x => `<p>${esc(x.text || '♪')}</p>`).join('')}</div>` : `<div class="agwords plain" tabindex="0" role="group" aria-label="Lyrics">${esc(l.plainLyrics || '')}</div>`) + '<p class="agby">Lyrics from <a href="https://lrclib.net" target="_blank" rel="noopener">LRCLIB</a></p>';
  }

  // ---------- one song, with everything around it ----------
  async function song(el, id) {
    stop(); const c = ctl = new AbortController(), s = c.signal; let x = known.get(+id); if (!x) busy(el, 'Opening the song');
    try { if (!x) x = (await ask('lookup', { id, entity: 'song', country: 'PH' }, s)).find(r => r.kind === 'song'); if (!x) throw new Error('This song was not found.'); await M.openMusic().catch(() => {}); } catch (e) { return fail(el, e, () => song(el, id)); }
    if (s.aborted) return; const mine = local(x), TABS = [['listen', 'Listen'], ['versions', 'Versions'], ['lyrics', 'Lyrics'], ['album', 'Album']]; let tab = 'listen', near = null, disc = null, wrong = null, discWrong = null, sung, tube;
    el.innerHTML = `<header class="agh one"><span class="ta">${pic(x, 2)}</span><div><h3>${esc(x.title)}</h3><p><button class="lnk" data-go="singer:${esc(x.artist)}">${esc(x.artist)}</button></p>${facts([['Album', x.album], ['Released', day(x.date)], ['Length', x.len ? M.clock(x.len) : ''], ['Genre', x.genre]])}</div></header>
      <div class="agtabs" role="tablist" aria-label="${esc(x.title)}">${TABS.map(([k, n]) => `<button role="tab" id="dt-${k}" data-tab="${k}" aria-controls="dtPane">${n}</button>`).join('')}</div><div id="dtPane" class="agpane" role="tabpanel"></div><div data-near></div>${by(x.url)}`;
    const pane = $('.agpane', el), wait1 = w => `<p class="agw wait">${w}</p>`;
    const PANE = {
      listen: () => {
        if (mine) return `<div class="agmine"><button class="btn main" data-play="${esc(mine.id)}">${I.ui.play}Play</button><p>${M.own(mine) ? 'You added this song to this browser.' : 'The full song plays here.'}</p></div>`;
        const v = tube && AG.video.best(tube), first = !v && tube && tube.find(t => t.fromArtistChannel), why = first && AG.video.availability(first);
        return (tube === undefined ? wait1('Looking for the official video') : v ? cinema(v) : `<p class="agw">${{ region_restricted: 'The official video isn’t available in your country.', age_restricted: 'The official video needs a YouTube account.', not_embeddable: 'The artist only shows this video on YouTube.' }[why] || 'This recording can’t be played here.'} Add your own file to hear it in Afterglow.${why && why !== 'region_restricted' ? ` <a href="https://www.youtube.com/watch?v=${encodeURIComponent(first.videoId)}" target="_blank" rel="noopener">Open on YouTube</a>` : ''}</p>`) + sec('Full songs with a similar feel', kin(x).length ? full(kin(x)) : '');
      },
      versions: () => near ? near.length ? rows(near.slice(0, 12)) : '<p class="agw">No other versions were found.</p>' : wrong ? `<p class="agw">${esc(wrong)}</p>` : wait1('Looking for other versions'),
      lyrics: () => mine && M.lines(mine) ? `<div class="agmine"><button class="btn main" data-sing="${esc(mine.id)}">${I.ui.play}Play with lyrics</button></div>` : sung === undefined ? wait1('Looking for lyrics') : sung && verses(sung) || '<p class="agw">Lyrics aren’t available for this song.</p>',
      album: () => disc ? `<div class="agdisc"><button class="lnk" data-go="record:${x.albumId}"><b>${esc(x.album)}</b></button><span>${disc.length} songs${year(x) ? ', ' + year(x) : ''}</span></div>${rows(disc, true)}` : discWrong ? `<p class="agw">${esc(discWrong)}</p>` : x.albumId ? wait1('Opening the album') : '<p class="agw">This song is not on an album.</p>'
    };
    const put = () => { quiet(); pane.innerHTML = PANE[tab](); const box = $('.agvid', pane); if (box) screen(box, tube.find(v => v.videoId === box.dataset.video), x, async () => sung !== undefined ? sung : sung = await words(x, s)); };
    const show = k => {
      tab = k; $$('[role=tab]', el).forEach(t => { const on = t.dataset.tab === k; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; }); pane.setAttribute('aria-labelledby', 'dt-' + k); put();
      if (k === 'lyrics' && sung === undefined && !(mine && M.lines(mine))) find(); if (k === 'versions' && !near && !wrong) others();
      if (k === 'album' && !disc && x.albumId) ask('lookup', { id: x.albumId, entity: 'song', limit: 200, country: 'PH' }, s).then(l => { disc = l.filter(r => r.kind === 'song').sort((a, b) => a.disc - b.disc || a.no - b.no); }, e => { if (e.name !== 'AbortError') discWrong = e.message; }).then(() => !s.aborted && tab === 'album' && (pane.innerHTML = PANE.album()));
    };
    if (mine) tube = null; else clips(x, s).then(l => { if (s.aborted) return; tube = l; if (tab === 'listen') put(); }, () => {});
    // Asked only when the tab is opened, once per song.
    const find = async more => { let r; try { r = await words(x, s, more); } catch (e) { return; } if (s.aborted) return; sung = r; if (tab === 'lyrics') pane.innerHTML = PANE.lyrics(); };
    const others = async () => { try { near = once((await ask('search', { term: `${x.artist} ${base(x.title)}`.toLowerCase(), media: 'music', entity: 'song', limit: 40, country: 'PH' }, s)).filter(r => r.kind === 'song' && r.id !== x.id && bare(r.title) !== bare(x.title) && same(r.artist, x.artist) && base(r.title) === base(x.title)), r => bare(r.title)); } catch (e) { if (e.name === 'AbortError') return; wrong = e.message; } if (!s.aborted && tab === 'versions') pane.innerHTML = PANE.versions(); };
    pane.addEventListener('click', e => { const l = e.target.closest('[data-lrclib]'); if (!l) return; sung = undefined; pane.innerHTML = PANE.lyrics(); find({ lrclibId: +l.dataset.lrclib }); });
    const tabs = $('.agtabs', el);
    tabs.addEventListener('click', e => { const t = e.target.closest('[data-tab]'); if (t) show(t.dataset.tab); });
    tabs.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); const i = TABS.findIndex(t => t[0] === tab), k = TABS[(i + d + 4) % 4][0]; show(k); $('#dt-' + k, el).focus(); });
    show('listen');
    try { const l = x.artistId ? once((await ask('lookup', { id: x.artistId, entity: 'song', limit: 25, country: 'PH' }, s)).filter(r => r.kind === 'song' && base(r.title) !== base(x.title)), r => base(r.title)).slice(0, 6) : []; if (!s.aborted) $('[data-near]', el).innerHTML = sec(`More by ${esc(x.artist)}`, l.length ? rows(l) : ''); } catch (e) { }
  }
  JOS.discover = { results, song, record, singer, saved, stop, local, ready };
})();
