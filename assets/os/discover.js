// JOS.discover: songs beyond this collection, found with the Apple iTunes Search API. Loaded on the first search.
// It reads facts and links only: no previews are played, and other services are plain search links.
// Videos (official YouTube player only) and lyrics come from this site's own server, /api/discover. Without it the tabs offer links instead.
// results(el, words) and song(el, id) draw into `el`; the Afterglow window handles the data-go and data-play buttons in it.
(() => {
  let hush = null; const { $, $$, esc, I } = JOS, M = JOS.music, API = 'https://itunes.apple.com/', cache = new Map(), known = new Map(); let ctl = null;
  const stop = () => { ctl && ctl.abort(); ctl = null; hush = null; }, wait = (ms, s) => new Promise((ok, no) => { const t = setTimeout(ok, ms); s.addEventListener('abort', () => { clearTimeout(t); no(new DOMException('', 'AbortError')); }); });

  // Only addresses of Apple itself are used from an answer.
  const safe = u => { try { const x = new URL(u); if (!/^https?:$/.test(x.protocol) || !/(^|\.)(apple\.com|mzstatic\.com)$/.test(x.hostname)) return ''; x.protocol = 'https:'; return x.href; } catch (e) { return ''; } };
  async function ask(path, params, signal) {
    const url = API + path + '?' + new URLSearchParams(params); if (cache.has(url)) return cache.get(url);
    if (navigator.onLine === false) throw new Error('You are offline. Your own music still plays.');
    let r; try { r = await fetch(url, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); } catch (e) { if (e.name === 'AbortError') throw e; throw new Error('Apple Music did not answer. Wait a moment, then try again.'); }
    if (r.status === 403 || r.status === 429) throw new Error('That was a lot of searches. Apple Music needs a minute before the next one.');
    if (!r.ok) throw new Error('Apple Music did not answer. Wait a moment, then try again.');
    let d; try { d = await r.json(); } catch (e) { if (e.name === 'AbortError') throw e; throw new Error('Apple Music sent something unreadable. Try again.'); }
    const l = (Array.isArray(d.results) ? d.results : []).map(read).filter(Boolean); if (cache.size > 60) cache.delete(cache.keys().next().value); cache.set(url, l); return l;
  }
  const text = v => typeof v === 'string' ? v.slice(0, 300) : '', num = v => Number.isSafeInteger(v) ? v : 0;
  function read(r) {
    const kind = r.kind === 'song' ? 'song' : r.kind === 'music-video' ? 'video' : r.wrapperType === 'collection' ? 'album' : null; if (!kind) return null;
    const x = { kind, id: num(kind === 'album' ? r.collectionId : r.trackId), title: text(kind === 'album' ? r.collectionName : r.trackName), artist: text(r.artistName), artistId: num(r.artistId), album: text(r.collectionName), albumId: num(r.collectionId), art: safe(r.artworkUrl100), url: safe(kind === 'album' ? r.collectionViewUrl : r.trackViewUrl), albumUrl: safe(r.collectionViewUrl), date: text(r.releaseDate).slice(0, 10), len: num(r.trackTimeMillis) / 1000, genre: text(r.primaryGenreName), no: num(r.trackNumber), disc: num(r.discNumber), songs: num(r.trackCount) };
    if (!x.id || !x.title || !x.url) return null; if (kind === 'song') known.set(x.id, x); return x;
  }

  // ---------- comparing titles ----------
  const plain = s => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘`]/g, "'").replace(/&/g, ' and '), bare = s => plain(s).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const base = s => bare(plain(s).replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').replace(/\s-\s.*$/, ' ').replace(/\b(feat|ft)\.? .*$/, ' ')) || bare(s), extra = s => (plain(s).match(/\([^)]*\)|\[[^\]]*\]|\s-\s.*$/g) || []).join(' ');
  const names = s => plain(s).split(/\s*(?:,| and | x | feat\.? | ft\.? )\s*/).map(bare).filter(Boolean), same = (a, b) => names(a).some(n => names(b).includes(n));
  const live = x => /\blive\b/.test(extra(x.title)), acoustic = x => /\b(acoustic|unplugged)\b/.test(extra(x.title));
  const once = (l, key = x => bare(x.title) + '|' + bare(x.artist)) => { const s = new Set(); return l.filter(x => { const k = key(x); return s.has(k) ? false : s.add(k); }); };
  // The same song among the files that may be played here: the public collection and the visitor's own.
  const local = x => M.tracks.find(t => base(t.title) === base(x.title) && same(t.artist, x.artist) && bare(extra(t.title)).includes('live') === live(x)) || null;

  // ---------- parts ----------
  const day = d => d ? new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(d)) : '', year = x => x.date.slice(0, 4);
  const out = (href, html, cls = '') => `<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener">${html}<span class="sr"> (opens in a new tab)</span></a>`;
  const pic = (x, big) => `<img src="${esc(big ? x.art.replace(/\/100x100bb\./, '/200x200bb.') : x.art)}" alt="" loading="lazy" draggable="false" onerror="this.remove()">`;
  const store = (x, big) => out(x.url, x.art ? pic(x, big) : '', 'da').replace('<a ', `<a aria-label="${esc(x.title)} on Apple Music" `);
  const rows = (l, disc) => `<ol class="agr far${disc ? ' disc' : ''}">${l.map(x => `<li>${disc ? `<i class="dn">${x.no}</i>` : store(x)}<button class="agrow" data-go="song:${x.id}"><span class="rt"><b>${esc(x.title)}</b><small>${esc(x.artist)}</small></span>${disc ? '' : `<span class="rl">${esc(x.album)}</span>`}<time>${x.len ? M.clock(x.len) : ''}</time></button></li>`).join('')}</ol>`;
  const shelf = (l, cls = 'six') => `<ul class="agg ${cls}">${l.map(x => `<li>${out(x.url, `<span class="ta">${pic(x, true)}</span><b>${esc(x.title)}</b><small>${esc([x.artist, year(x)].filter(Boolean).join(', '))}</small>`)}</li>`).join('')}</ul>`;
  const sec = (h, body) => body ? `<section><header><h4>${h}</h4></header>${body}</section>` : '', by = `<p class="agby">Results from <a href="https://music.apple.com/" target="_blank" rel="noopener">Apple Music<span class="sr"> (opens in a new tab)</span></a></p>`;
  const busy = el => { el.innerHTML = '<p class="agw wait">Searching Apple Music</p>'; }, fail = (el, e, again) => { if (e.name === 'AbortError' || !el.isConnected) return; el.innerHTML = `<div class="agw"><p>${esc(e.message)}</p><button class="btn">Try again</button></div>`; $('button', el).onclick = ev => { ev.stopPropagation(); again(); }; };
  const elsewhere = q => { const s = encodeURIComponent(q); return [['Spotify', 'https://open.spotify.com/search/' + s], ['YouTube Music', 'https://music.youtube.com/search?q=' + s], ['YouTube', 'https://www.youtube.com/results?search_query=' + s]]; };
  const links = l => `<ul class="agx2">${l.map(([n, note, href]) => `<li>${out(href, `<b>${esc(n)}</b><small>${esc(note)}</small>${I.ui.out}`)}</li>`).join('')}</ul>`, yt = q => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);

  async function results(el, q) {
    stop(); const c = ctl = new AbortController(), s = c.signal; el.classList.add('stale');
    try {
      await wait(cache.size ? 420 : 300, s); if (!el.childElementCount) busy(el);
      const l = await ask('search', { term: q, media: 'music', entity: 'song,musicVideo,album', limit: 25 }, s); if (s.aborted) return; const of = k => once(l.filter(x => x.kind === k));
      el.innerHTML = l.length ? sec('Songs', of('song').length ? rows(of('song').slice(0, 8)) : '') + sec('Music videos', of('video').length ? shelf(of('video').slice(0, 6), 'wide') : '') + sec('Albums', of('album').length ? shelf(of('album').slice(0, 6)) : '') + by : `<p class="agw">Nothing on Apple Music for “${esc(q)}”. Check the spelling, or try the artist.</p>`;
    } catch (e) { fail(el, e, () => results(el, q)); } finally { if (ctl === c) el.classList.remove('stale'); }
  }

  // ---------- this site's own server: videos and lyrics ----------
  const PARTS = { video: 'getMusicVideos', lyrics: 'getSynchronizedLyrics' }; let api = null, off = false;
  const server = () => api ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'assets/afterglow/discover.js'; s.onload = () => ok(AG.discover); s.onerror = no; document.head.append(s); }).catch(e => { api = null; throw e; });
  // null: the server is not there or not set up, so nothing is said about it. It is not asked again on this visit.
  async function more(kind, x, signal, extra) {
    if (off) return null;
    try { const d = await server(); return await d[PARTS[kind]]({ title: x.title, artist: x.artist, album: x.album, durationMs: Math.round(x.len * 1000) || undefined, ...extra }, { signal }); }
    catch (e) { if (e.code === 'cancelled') throw new DOMException('', 'AbortError'); if (/^(not_configured|not_published|bad_answer|offline)$/.test(e.code)) off = true; return null; }
  }
  const https = u => { try { const x = new URL(u); return x.protocol === 'https:' ? x.href : ''; } catch (e) { return ''; } };
  const VER = { official_video: 'Music video', artist_upload: 'From the artist', visualizer: 'Visualizer', official_lyric_video: 'Official lyric video', official_audio: 'Official audio', lyric_video: 'Lyric video', live: 'Live', acoustic: 'Acoustic', remix: 'Remix', cover: 'Cover', unofficial: 'Not official' };
  const tubes = l => `<div class="agtube" hidden></div><ul class="agg wide">${l.slice(0, 6).map((v, i) => { const can = AG.discover.embedUrl(v) && v.availableInRegion !== false, img = https(v.thumbnail), body = `<span class="ta">${img ? `<img src="${esc(img)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}${can ? `<i class="tv">${I.ui.play}</i>` : ''}</span><b>${esc(v.title)}</b><small>${esc([VER[v.version] || '', v.channel].filter(Boolean).join(', '))}</small>`; return `<li>${can ? `<button data-tube="${i}" aria-label="Play ${esc(v.title)}">${body}</button>` : out(https(v.watchUrl), body)}</li>`; }).join('')}</ul>
    <p class="agby">Videos play from YouTube. <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener">YouTube Terms</a>, <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">Google Privacy Policy</a></p>`;
  const lrclib = '<p class="agby">Lyrics from <a href="https://lrclib.net" target="_blank" rel="noopener">LRCLIB</a></p>';
  function verses(l) {
    if (l.instrumental || l.status === 'instrumental') return '<p class="agw">This song is instrumental.</p>';
    if (l.status === 'needs_selection') return `<p class="agw">There is more than one recording. Which one is it?</p><div class="agpick">${(l.candidates || []).slice(0, 5).map(c => `<button class="btn" data-lrclib="${+c.lrclibId}">${esc([c.album || c.title, c.durationSeconds ? M.clock(c.durationSeconds) : ''].filter(Boolean).join(', '))}</button>`).join('')}</div>`;
    if (l.status !== 'available') return ''; // also when they were found but may not be shown
    return (l.lines && l.lines.length ? `<div class="agwords" tabindex="0" role="group" aria-label="Lyrics">${l.lines.map(x => `<p>${esc(x.text || '♪')}</p>`).join('')}</div>` : `<div class="agwords plain" tabindex="0" role="group" aria-label="Lyrics">${esc(l.plainLyrics || '')}</div>`) + lrclib;
  }

  // ---------- one song, with everything around it ----------
  JOS.on('music', () => hush && hush()); // one thing plays at a time
  async function song(el, id) {
    stop(); const c = ctl = new AbortController(), s = c.signal; busy(el); let x = known.get(+id);
    try { if (!x) x = (await ask('lookup', { id, entity: 'song' }, s)).find(r => r.kind === 'song'); if (!x) throw new Error('Apple Music does not have this song any more.'); } catch (e) { return fail(el, e, () => song(el, id)); }
    if (s.aborted) return; const mine = local(x), q = `${x.artist} ${x.title.replace(/[[\]()]/g, ' ')}`.replace(/\s+/g, ' '), TABS = [['listen', 'Listen'], ['video', 'Video'], ['lyrics', 'Lyrics'], ['album', 'Album']]; let tab = 'listen', near = null, disc = null, wrong = null, discWrong = null, tube, sung;
    el.innerHTML = `<header class="agh one"><span class="ta">${store(x, true)}</span><div><h3>${esc(x.title)}</h3><p><button class="lnk" data-go="search:${esc(x.artist)}">${esc(x.artist)}</button></p>
      <dl class="agfacts">${[['Album', x.album], ['Released', day(x.date)], ['Length', x.len ? M.clock(x.len) : ''], ['Genre', x.genre]].filter(f => f[1]).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div></header>
      <div class="agtabs" role="tablist" aria-label="${esc(x.title)}">${TABS.map(([k, n]) => `<button role="tab" id="dt-${k}" data-tab="${k}" aria-controls="dtPane">${n}</button>`).join('')}</div><div id="dtPane" class="agpane" role="tabpanel"></div><div data-near></div>${by}`;
    const pane = $('.agpane', el), wait1 = w => `<p class="agw wait">${w}</p>`, others = elsewhere(q);
    const PANE = {
      listen: () => (mine ? `<div class="agmine"><button class="btn main" data-play="${esc(mine.id)}">${I.ui.play}Play in Afterglow</button><p>${mine.store === 'demo' ? 'This song is in the collection here.' : 'You added this song to this browser.'}</p></div>` : '') + links([['Apple Music', 'Open this song', x.url], ...others.map(([n, h]) => [n, 'Search for it', h])]),
      video: () => { const v = near && near.filter(r => r.kind === 'video'), l = near && near.filter(r => live(r) && !acoustic(r)), a = near && near.filter(acoustic), m = v && v.filter(r => !live(r) && !acoustic(r));
        return (mine && mine.video ? `<div class="agmine"><button class="btn main" data-film="${esc(mine.id)}">${I.ui.play}Watch in Afterglow</button></div>` : '') + (tube === undefined ? wait1('Looking for videos') : tube && tube.length ? tubes(tube) : '') + (near ? sec('Music video', m.length ? shelf(m.slice(0, 4), 'wide') : '') + sec('Live', l.length ? rowsOut(l.slice(0, 5)) : '') + sec('Acoustic', a.length ? rowsOut(a.slice(0, 5)) : '') : wrong ? `<p class="agw">${esc(wrong)}</p>` : wait1('Looking for videos and other versions'))
          + sec('On YouTube', links([['Music video', 'Search YouTube', yt(q + ' official video')], ['Live performances', 'Search YouTube', yt(q + ' live')], ['Acoustic versions', 'Search YouTube', yt(q + ' acoustic')]])); },
      lyrics: () => mine && M.lines(mine) ? `<div class="agmine"><button class="btn main" data-sing="${esc(mine.id)}">${I.ui.play}Play with lyrics</button><p>${M.lines(mine).length} timed lines in ${mine.store === 'demo' ? 'this collection' : 'this browser'}.</p></div>` : sung === undefined ? wait1('Looking for lyrics') : sung && verses(sung) || `<p class="agw">${sung && sung.status === 'display_not_authorized' ? `${sung.syncType === 'plain' ? 'Lyrics' : 'Timed lyrics'} exist for this song, but they are not shown here.` : 'There are no lyrics for this song here.'} Look for them here.</p>` + links([['Apple Music', 'Open this song', x.url], ['Musixmatch', 'Search for the lyrics', 'https://www.musixmatch.com/search?query=' + encodeURIComponent(q)]]),
      album: () => disc ? `<div class="agdisc">${x.albumUrl ? out(x.albumUrl, `<b>${esc(x.album)}</b> on Apple Music`, 'lnk') : ''}<span>${disc.length} songs${year(x) ? ', ' + year(x) : ''}</span></div>${rows(disc, true)}` : discWrong ? `<p class="agw">${esc(discWrong)}</p>` : x.albumId ? wait1('Opening the album') : '<p class="agw">Apple Music does not list an album for this song.</p>'
    };
    const rowsOut = l => `<ol class="agr far">${l.map(r => `<li>${store(r)}${out(r.url, `<span class="rt"><b>${esc(r.title)}</b><small>${esc(r.kind === 'video' ? 'Music video' : r.album)}</small></span><time>${r.len ? M.clock(r.len) : ''}</time>`, 'agrow')}</li>`).join('')}</ol>`;
    const show = k => { tab = k; $$('[role=tab]', el).forEach(t => { const on = t.dataset.tab === k; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; }); pane.setAttribute('aria-labelledby', 'dt-' + k); pane.innerHTML = PANE[k](); if (k === 'video' && tube === undefined || k === 'lyrics' && sung === undefined && !(mine && M.lines(mine))) find(k); if (k === 'album' && !disc && x.albumId) ask('lookup', { id: x.albumId, entity: 'song' }, s).then(l => { disc = l.filter(r => r.kind === 'song').sort((a, b) => a.disc - b.disc || a.no - b.no); }, e => { if (e.name !== 'AbortError') discWrong = e.message; }).then(() => !s.aborted && tab === 'album' && (pane.innerHTML = PANE.album())); };
    // Asked only when a tab is opened, once per song.
    const find = async (k, extra) => { let r; try { r = await more(k, x, s, extra); } catch (e) { return; } if (s.aborted) return; if (k === 'video') tube = r ? r.videos || [] : null; else sung = r; if (tab === k) pane.innerHTML = PANE[k](); };
    pane.addEventListener('click', e => {
      const v = e.target.closest('[data-tube]'), l = e.target.closest('[data-lrclib]'); if (l) { sung = undefined; pane.innerHTML = PANE.lyrics(); find('lyrics', { lrclibId: +l.dataset.lrclib }); } if (!v) return;
      const box = $('.agtube', pane), f = document.createElement('iframe'), t = tube[v.dataset.tube]; M.pause(); dispatchEvent(new CustomEvent('joelito:pause-media', { detail: { source: 'youtube' } }));
      Object.assign(f, { title: t.title, allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowFullscreen: true, referrerPolicy: 'strict-origin-when-cross-origin', src: AG.discover.embedUrl(t, { autoplay: true }) }); box.replaceChildren(f); box.hidden = false; box.scrollIntoView({ block: 'nearest' });
    });
    hush = () => { const box = $('.agtube', pane); if (box && !box.hidden && M.playing) { box.replaceChildren(); box.hidden = true; } };
    const tabs = $('.agtabs', el);
    tabs.addEventListener('click', e => { const t = e.target.closest('[data-tab]'); if (!t) return; show(t.dataset.tab); if (tab === 'listen' && mine && !(M.playing && M.track === mine)) M.start(mine); });
    tabs.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); const i = TABS.findIndex(t => t[0] === tab), k = TABS[(i + d + 4) % 4][0]; show(k); $('#dt-' + k, el).focus(); });
    show('listen');
    // The other versions, then more by the same artist. Both answers are kept, so going back asks nothing again.
    try { near = once((await ask('search', { term: `${x.artist} ${base(x.title)}`, media: 'music', entity: 'song,musicVideo', limit: 40 }, s)).filter(r => r.id !== x.id && same(r.artist, x.artist) && base(r.title) === base(x.title)), r => r.kind + bare(r.title)); } catch (e) { if (e.name === 'AbortError') return; wrong = e.message; }
    if (!s.aborted && tab === 'video') pane.innerHTML = PANE.video();
    try { const l = x.artistId ? once((await ask('lookup', { id: x.artistId, entity: 'song', limit: 25 }, s)).filter(r => r.kind === 'song' && base(r.title) !== base(x.title)), r => base(r.title)).slice(0, 6) : []; if (!s.aborted) $('[data-near]', el).innerHTML = sec(`More by ${esc(x.artist)}`, l.length ? rows(l) : ''); } catch (e) { }
  }
  JOS.discover = { results, song, stop, local };
})();
