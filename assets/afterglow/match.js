// Names: what a file is, which song it belongs to, and how a pile of files becomes tracks. Browser and Node.
(root => {
  const AG = root.AG = root.AG || {};
  const EXT = { audio: ['mp3', 'wav', 'flac', 'm4a', 'aac', 'ogg', 'opus'], video: ['mp4', 'mov', 'webm', 'm4v'], image: ['jpg', 'jpeg', 'png', 'webp'], lines: ['lrc'] };
  const extOf = name => /\.([a-z0-9]{2,5})$/i.exec(name)?.[1].toLowerCase() || '';
  const familyOf = name => Object.keys(EXT).find(k => EXT[k].includes(extOf(name))) || null;

  // The form two names are compared in: no case, accents, apostrophes or punctuation.
  const key = s => {
    const raw = String(s ?? '').slice(0, 400);
    return raw.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’‘`´ʼ′]/g, '').replace(/&/g, ' and ')
      .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim() || raw.trim().toLowerCase();
  };

  // Words that say nothing about which song it is.
  const NOISE = new Set('official music video audio lyric lyrics with hd hq uhd hdr 4k 8k visualizer visualiser explicit clean dirty remaster remastered album single original version color colour coded vevo upscaled full the in on screen high quality premiere mv m v mp3 mp4 flac lossless subs subtitles canvas topic copy'.split(' '));
  const IMAGE = new Set('cover folder front art artwork albumart album photo picture pic image profile portrait artist avatar banner'.split(' '));
  const isNumberNoise = w => /^(\d{1,2}|(19|20)\d\d|\d{3,4}[pi]|\d+ ?kbps|\d+fps)$/.test(w);
  const isNoise = (text, image) => { const k = key(text); return k === 'original mix' || k.split(' ').every(w => NOISE.has(w) || isNumberNoise(w) || w === 'loop' || (image && IMAGE.has(w))); };
  const TAIL = new Set('official video audio lyric lyrics hd hq uhd 4k 8k visualizer visualiser mv explicit remastered vevo canvas 1080p 720p 480p 1440p 2160p'.split(' '));

  // A different recording of the same song. Two names only match when these agree.
  const VERSIONS = [
    ['remix', /\b(re ?mix(ed)?|rmx|bootleg|mash ?up|flip|mix)\b/],
    ['live', /^live$|\blive$|\blive (at|from|in|on|version|session|sessions|performance|video|acoustic|lounge|\d{4})\b|\b(concert|rehearsal|unplugged|performance|tour)\b/],
    ['sped up', /\b(sped|speed|speeded) ?up\b|\bnightcore\b|\bfast(er)? version\b/],
    ['slowed', /\bslowed\b|\bslow(er)? version\b|\breverb\b/],
    ['cover', /\bcover(ed)?\b/],
    ['instrumental', /\b(instrumental|karaoke|backing track|minus one|(no|off|without) vocals?|sing ?along)\b/],
    ['acapella', /\b(a ?cap?pella|vocals? only|isolated vocals?)\b/],
    ['acoustic', /\b(acoustic|stripped|piano version|orchestral|orchestra version)\b/],
    ['extended', /\bextended\b|\b\d+ ?(hours?|hrs?)\b/],
    ['edit', /\b(edit|bass ?boost(ed)?|8d|16d|8 ?bit|reversed)\b/],
    ['demo', /\bdemo\b/],
    ['other', /\b(reaction|tutorial|lesson|behind the scenes|making of|teaser|trailer|preview|snippet|parody|dance practice|choreography|medley)\b/]
  ];
  const versionsIn = (text, image) => {
    const k = key(text), found = VERSIONS.filter(([name, re]) => !(image && name === 'cover') && re.test(k)).map(v => v[0]);
    return found.length || !/\b(version|reprise|part|pt)\b/.test(k) ? found : [k];
  };
  const TAIL_VERSION = /\s+((?:(?:sped|speed) ?up|slowed(?: ?(?:(?:and|&|\+|n|x) ?)?reverb| down)?|nightcore|remix|karaoke|instrumental|a ?cap?pella|acoustic|live|8d|reverb|cover|bass ?boosted|extended)(?: (?:version|audio|mix|edit))?|(?:live|cover(?:ed)?) (?:at|from|on|in|by) .+)$/i;
  const FEAT = /^(?:feat|ft|featuring|with|w\/)\b\.?\s*(.+)$/i, FEAT_TAIL = /\s+(?:feat|ft|featuring)\b\.?\s+(.+)$/i;

  // A title in pieces: what to show, what to compare, which version it is.
  const cache = new Map();
  function split(text, family = '') {
    const id = family + '\0' + text;
    if (cache.has(id)) return cache.get(id);
    const image = family === 'image', version = new Set(), feat = [], hints = [], kept = [], shown = [];
    let s = String(text ?? '').slice(0, 400).replace(/[\u0001-\u0004]/g, '');
    for (let i = 0; i < 4 && /[([{]/.test(s); i++) s = s.replace(/[([{]([^()[\]{}]*)(?:[)\]}]|$)/g, (all, inner) => {
      inner = inner.trim();
      if (!inner) return ' ';
      if (isNoise(inner, image)) { hints.push(key(inner)); return ' '; }
      const guest = FEAT.exec(inner), v = versionsIn(inner, image);
      v.forEach(x => version.add(x));
      if (guest && !v.length) { feat.push(guest[1]); return ' '; }
      return v.length ? `\u0001${shown.push(inner) - 1}\u0002` : `\u0003${kept.push(inner) - 1}\u0004`;
    });
    const guest = FEAT_TAIL.exec(s);
    if (guest) { feat.push(guest[1].replace(/[\u0001\u0003]\d+[\u0002\u0004]/g, '').trim()); s = s.slice(0, guest.index) + (guest[1].match(/[\u0001\u0003]\d+[\u0002\u0004]/g) || []).join(''); }
    // Loose words at the end: "7 rings official video hd".
    const words = s.trim().split(/\s+/), last = () => key(words.at(-1));
    const droppable = () => {
      const w = last(), before = hints.at(-1);
      return TAIL.has(w) || (image && IMAGE.has(w)) || (family === 'video' && w === 'loop') || (before === 'video' && w === 'music') || (/^lyrics?$/.test(before) && w === 'with');
    };
    while (words.length > 1 && droppable()) { hints.push(last()); words.pop(); }
    if (words.length === 1 && image && IMAGE.has(last())) { hints.push(last()); words.pop(); }
    s = words.join(' ');
    let core = s;
    const tail = !(image && /cover$/i.test(s)) && TAIL_VERSION.exec(s);
    if (tail && key(s.slice(0, tail.index))) { versionsIn(tail[1], image).forEach(x => version.add(x)); core = s.slice(0, tail.index); }
    const fill = (t, a, b) => t.replace(/\u0001(\d+)\u0002/g, (_, n) => a ? ` (${shown[n]}) ` : ' ').replace(/\u0003(\d+)\u0004/g, (_, n) => b ? ` (${kept[n]}) ` : ' ').replace(/\s+/g, ' ').trim();
    const out = { title: fill(s, true, true), core: key(fill(core, false, true)), base: key(fill(core, false, false)), version: [...version].sort().join(','), feat, hints };
    out.base ||= out.core;
    if (cache.size > 4000) cache.clear();
    cache.set(id, out);
    return out;
  }

  // Splits on dashes and bars, but not inside brackets.
  function pieces(s) {
    let depth = 0, from = 0; const out = [];
    for (let i = 0; i < s.length; i++) {
      if ('([{'.includes(s[i])) depth++;
      else if (')]}'.includes(s[i])) depth = Math.max(0, depth - 1);
      else if (!depth && (/[–—|]/.test(s[i]) || (s[i] === '-' && (/\s/.test(s[i - 1] ?? 'x') || /\s/.test(s[i + 1] ?? 'x'))))) { out.push(s.slice(from, i)); from = i + 1; }
    }
    return [...out, s.slice(from)].map(x => x.trim()).filter(Boolean);
  }

  // "01 - Ariana Grande - 7 rings (Official Video) [4K].mp4" → artist, title, track number and hints.
  function parse(name) {
    let s = String(name ?? '').slice(-400);
    const family = familyOf(s), hints = [];
    if (family) s = s.split(/[\\/]/).pop().replace(/\.[a-z0-9]{2,5}$/i, '');
    s = s.replace(/\.(video|canvas|cover)$/i, (_, w) => { hints.push(w.toLowerCase()); return ''; });
    // YouTube ids: "[dQw4w9WgXcQ]" and "-dQw4w9WgXcQ".
    if (family) s = s.replace(/\s*(?:[[(]([\w-]{11})[\])]|-([\w-]{11}))$/, (all, boxed, dashed) => {
      const id = boxed || dashed, mixed = /\d|_|[a-z][A-Z]|[A-Z]{2}/.test(id);
      return mixed && !versionsIn(id).length && !isNoise(id) && (boxed || (/[a-z]/.test(id) && /[A-Z]/.test(id))) ? '' : all;
    });
    s = s.replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
    if (family && !s.includes(' ') && (s.match(/\./g) || []).length > 1 && /[a-z]{3,}\./i.test(s)) s = s.replace(/\./g, ' ');
    let trackNo = null;
    const number = family && /^(?:\d-)?(\d{1,3})(?:\s*[.)]\s+|\s+[-–—]\s+)(?=\S)|^(?:\d-)?(\d{2,3})[-.)](?=[^\d\s])|^(?:\d-)?(0\d)\s+(?=\S)|^\d-(\d\d)\s+(?=\S)/.exec(s);
    if (number) { trackNo = +(number[1] || number[2] || number[3] || number[4]); s = s.slice(number[0].length); }

    let parts = pieces(s), version = [];
    if (parts.length > 2) parts = parts.filter((p, i) => { const n = i && i < parts.length - 1 && /^\d{1,3}$/.test(p); if (n) trackNo ??= +p; return !n; });
    while (parts.length > 1 && isNoise(parts.at(-1), family === 'image') && /[a-z]/i.test(parts.at(-1))) hints.push(...key(parts.pop()).split(' '));
    if (parts.length > 1) {
      const last = parts.at(-1), bare = last.replace(/[([{].*$/, ''), pure = TAIL_VERSION.exec(' ' + last)?.index === 0;
      if (pure || (parts.length > 2 && versionsIn(bare, family === 'image').length)) { version = versionsIn(last, family === 'image'); parts.pop(); parts.push(`${parts.pop()} (${last})`); }
    }
    const known = name => AG.catalog?.artists.some(a => key(a.name) === key(name));
    if (parts.length === 2 && known(parts[1]) && !known(parts[0])) parts.reverse();
    const own = split(parts.at(-1) ?? '', family), artist = parts.length > 1 ? parts[0] : null;
    const guest = artist && FEAT_TAIL.exec(artist);
    return {
      ...own, hints: [...hints, ...own.hints], family, ext: family ? extOf(name) : '', trackNo,
      version: [...new Set([...own.version.split(','), ...version])].filter(Boolean).sort().join(','),
      artist: artist ? cleanArtist(guest ? artist.slice(0, guest.index) : artist) : null,
      album: parts.length > 2 ? parts[1] : null,
      whole: parts.map((p, i) => i === parts.length - 1 ? own.core : key(p)).join(' ').trim()
    };
  }

  const cleanArtist = s => String(s).replace(/\s*-\s*Topic$/i, '').replace(/\s*VEVO$/i, '').trim();
  const squash = s => key(cleanArtist(s)).replace(/^\d{1,2} (?=\D)/, '').replace(/ /g, '');
  const people = s => String(s).split(/\s*(?:,|&|;|\/|\+|\bfeat\b\.?|\bft\b\.?|\bfeaturing\b|\bwith\b|\bx\b)\s*/i).filter(Boolean).map(squash);
  function sameArtist(a, b) {
    if (!a || !b) return false;
    if (key(a) === key(b) || squash(a) === squash(b)) return true;
    const x = people(a), y = people(b);
    return x.includes(squash(b)) || y.includes(squash(a)) || (!!x[0] && x[0] === y[0]);
  }

  // 2: the same title. 1: the same without its "(wait for your love)" part. 0: another song.
  const level = (a, b) => !b.core ? 0 : a.core === b.core ? 2 : (a.core === b.base || a.base === b.core) && !(listed(a.core) && listed(b.core)) ? 1 : 0;
  // "One Last Time (Attends-Moi)" and "One Last Time" are two songs, because the song index has both.
  let titles = null;
  function listed(core) {
    if (!titles && AG.catalog) titles = new Set(Object.values(AG.catalog.index).flat().map(row => split(row[0]).core));
    return !!titles?.has(core);
  }
  function sameTitle(a, b) {
    const x = split(a), y = split(b), n = x.version === y.version ? level(x, y) : 0;
    return n === 2 || (n === 1 && x.base.includes(' '));
  }

  // What we believe about a file: tags first, then its name, then where it was put.
  function describe(item) {
    const name = parse(item.name || ''), tags = item.tags || {}, views = [];
    const junk = t => /^(((audio )?track|title|untitled|unknown|video|movie|audio|recording|\d+) ?)+$/.test(key(t)) && !(tags.artist && !/track|untitled|unknown/.test(key(t)));
    const tagged = tags.title && !junk(tags.title) ? { ...parse(tags.title), full: split(tags.title, name.family || '') } : null;
    const tagArtist = tags.artist || tags.albumArtist || null;
    if (tagged) {
      if (tagArtist) views.push({ ...tagged.full, artist: tagArtist, whole: tagged.full.core });
      views.push({ ...tagged, artist: tagged.artist || tagArtist });
    }
    if (!tagged || !tagArtist || [name.core, name.base].includes(tagged.core) || [name.core, name.base].includes(tagged.full.core)) views.push({ ...name, artist: name.artist || tagArtist });
    for (const v of views) v.artist ||= item.artist || null;
    const version = [...new Set([tagged?.version, name.version].join(',').split(','))].filter(Boolean).sort().join(',');
    let title = views[0].title;
    if (name.version && tagged && !tagged.version) title += ` (${name.version.replace(/,/g, ', ')})`;
    return { title: title || name.title || String(item.name || 'Untitled'), artist: cleanArtist(tagArtist || tagged?.artist || name.artist || item.artist || '') || null,
      album: tags.album || name.album || null, trackNo: tags.trackNo || name.trackNo || null, version, hints: name.hints, family: name.family, views };
  }

  // 0 is no match. Known artists that differ never match, and neither do different versions.
  function score(info, song) {
    const s = split(song.title);
    if (!s.core || s.version !== info.version) return 0;
    let best = 0;
    for (const v of info.views) {
      const l = level(v, s);
      let n = 0;
      if (l && v.artist) n = sameArtist(v.artist, song.artist) ? l + 2 : 0;
      else if (l) n = l === 2 || s.base.includes(' ') ? l : 0;
      if (!n) { // "Ariana Grande 7 rings", "7 rings - Ariana Grande", "7 rings by Ariana Grande"
        const a = key(song.artist), w = v.whole || '';
        const rest = a && w.startsWith(a + ' ') ? w.slice(a.length + 1) : a && w.endsWith(' ' + a) ? w.slice(0, -a.length - 1).replace(/ by$/, '') : null;
        if (rest) n = rest === s.core ? 4 : rest === s.base ? 3 : 0;
      }
      best = Math.max(best, n);
    }
    return best;
  }

  const asItem = x => typeof x === 'string' ? { name: x } : x.name != null ? x : { name: '', tags: x };
  // The song a file belongs to, or null. Two equally good but different songs count as no match.
  function find(item, songs) {
    const info = item.views ? item : describe(asItem(item));
    let best = null, top = 0, tie = false;
    for (const song of songs) {
      const n = score(info, song);
      if (n > top) { best = song; top = n; tie = false; }
      else if (n && n === top && split(song.title).core !== split(best.title).core) tie = true;
    }
    return tie ? null : best;
  }
  const same = (a, b) => sameArtist(a.artist, b.artist) && sameTitle(a.title, b.title);

  // audio, video, canvas, art, profile, lines, or null. The same words a track uses.
  function kind(item) {
    const p = parse(item.name || ''), t = item.tags || {}, has = w => p.hints.some(h => h.split(' ').includes(w));
    if (p.family === 'audio' || p.family === 'lines') return p.family;
    const text = key(String(item.name || '').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/_/g, ' '));
    if (p.family === 'image') return /\b(artist|profile|photo|portrait|avatar)\b/.test(text) && !/\b(cover|folder|front|album art|artwork|albumart)\b/.test(text) ? 'profile' : 'art';
    if (p.family !== 'video') return null;
    if (t.hasAudio && t.hasVideo === false) return 'audio';
    if (has('canvas') || has('loop') || /\bcanvas\b/.test(text)) return 'canvas';
    if (t.height > t.width && t.duration > 0 && t.duration <= (t.hasAudio === false ? 20 : 9)) return 'canvas';
    return 'video';
  }

  // Decides where every file goes, without touching storage. items: [{ name, dir, tags, kind, hash, artist, all }].
  // changes: one per track, { track, isNew, put: { audio: item }, fill, cover, lines, from }; results: one per item.
  // An item with a `track` is already in place and only says what its folder holds.
  // all: import every song, not only wanted ones. keep: never replace lyrics or photos that are already there.
  function plan(items, { tracks = [], wanted = [], all = true, keep = false } = {}) {
    const list = tracks.filter(t => t.store !== 'demo'), seen = new Map(), changes = new Map(), results = [], placed = [];
    for (const t of list) for (const f of Object.values(t.files || {})) if (f?.hash && (!seen.has(f.hash) || seen.get(f.hash).hidden)) seen.set(f.hash, t);
    const change = (track, isNew = false) => changes.get(track) || changes.set(track, { track, isNew, put: {}, fill: {}, from: {}, cover: null, lines: null, lrc: null }).get(track);
    const has = (track, k) => !!(track[k] || changes.get(track)?.put[k]);
    const near = item => [...new Set(placed.filter(p => p.dir === (item.dir ?? '')).map(p => p.track))];
    const order = { audio: 0, video: 1, canvas: 2, art: 3, profile: 4, lines: 5 };
    const rank = w => /lyric|visuali|\baudio\b/.test(w.info.hints.join(' ')) ? 1 : 0;

    for (const item of items) if (item.track) placed.push({ dir: item.dir ?? '', track: item.track });
    const work = items.filter(item => !item.track).map(item => ({ item, kind: item.kind || kind(item), info: describe(item) }))
      .sort((a, b) => (order[a.kind] ?? 9) - (order[b.kind] ?? 9) || rank(a) - rank(b));

    for (const { item, kind, info } of work) {
      const done = (state, track = null, reason = '', as = kind) => {
        results.push({ item, kind: as, state, track, reason });
        if (item.hash && (state === 'added' || state === 'updated')) seen.set(item.hash, track);
      };
      if (!kind) { done('skipped', null, 'Afterglow cannot play this kind of file.'); continue; }
      if (item.hash && seen.has(item.hash)) {
        const track = seen.get(item.hash);
        placed.push({ dir: item.dir ?? '', track });
        done('duplicate', track, 'Already in your library.'); continue;
      }
      const whole = item.all ?? all;
      if (order[kind] < 3) {
        const song = find(info, wanted), what = { audio: 'a sound file', video: 'a video', canvas: 'a loop' }[kind];
        if (!song && !whole) { done('unmatched', null, 'Not one of the wanted songs.'); continue; }
        let track = (song && list.find(t => same(t, song))) || find(info, list);
        if (!track && kind === 'canvas') { done('unmatched', null, 'Add the song first, then its loop.'); continue; }
        if (track && has(track, kind)) { placed.push({ dir: item.dir ?? '', track }); done('skipped', track, `This song already has ${what}.`); continue; }
        const isNew = !track, t = item.tags || {};
        const facts = { album: song?.album || info.album, year: song?.year || t.year || null, trackNo: info.trackNo };
        if (isNew) {
          track = { title: song?.title || info.title, artist: song?.artist || info.artist || 'Unknown artist', ...facts, duration: null, art: null, profile: null, audio: null, video: null, canvas: null, lines: null, files: {} };
          const friend = list.find(o => o.profile && sameArtist(o.artist, track.artist));
          list.push(track);
          if (friend) change(track, true).from.profile = friend;
        }
        const c = change(track, isNew);
        const hadAudio = has(track, 'audio');
        c.put[kind] = item;
        for (const k in facts) if (!track[k] && facts[k]) c.fill[k] = facts[k];
        if (kind === 'audio' || (kind === 'video' && !hadAudio)) { c.fill.sound = kind; if (t.duration) c.fill.duration = t.duration; }
        if (kind !== 'canvas') {
          if (!has(track, 'art') && !c.cover && (t.cover || t.hasCover)) c.cover = item;
          if (!track.lines && !c.lines && t.lines) c.lines = t.lines;
          if (!track.lyrics && !c.fill.lyrics && t.lyrics) c.fill.lyrics = t.lyrics;
        }
        placed.push({ dir: item.dir ?? '', track });
        done(isNew ? 'added' : 'updated', track);
        continue;
      }

      const belongs = t => whole || wanted.some(w => same(t, w));
      if (kind === 'lines') {
        const track = find(info, list.filter(belongs));
        if (!item.tags?.lines) done('skipped', null, 'No timestamps found in this lyrics file.');
        else if (!track) done('unmatched', null, 'No song in your library has this name.');
        else if (keep && track.lines) done('skipped', track, 'This song already has lyrics.');
        else { const c = change(track); c.lines = item.tags.lines; c.lrc = item; done('updated', track); }
        continue;
      }

      // Pictures: by song, album or artist name, or by the folder they sit in.
      const p = parse(item.name), label = p.core, siblings = near(item).filter(belongs);
      const byArtist = name => list.filter(t => belongs(t) && sameArtist(name, t.artist));
      const single = (tracks, f) => tracks.length > 0 && new Set(tracks.map(t => key(t[f]))).size === 1;
      let targets = [], as = kind;
      if (kind === 'profile') targets = byArtist(label ? p.title : item.artist || (single(siblings, 'artist') ? siblings[0].artist : ''));
      else if (label) {
        const track = find(info, list.filter(belongs));
        targets = list.filter(t => belongs(t) && t.album && key(t.album) === label && (!p.artist || sameArtist(p.artist, t.artist)));
        if (track && !targets.includes(track)) targets = [track];
        if (!targets.length && !p.hints.length && (targets = byArtist(p.title)).length) as = 'profile';
      } else if (siblings.length === 1 || (single(siblings, 'album') && siblings[0].album)) targets = siblings;
      if (!targets.length) { done('unmatched', null, kind === 'art' ? 'No song or album in your library has this name.' : 'No artist in your library has this name.'); continue; }
      const open = targets.filter(t => !changes.get(t)?.put[as] && (!t[as] || (as === 'art' ? t.files?.art?.embedded : !keep)));
      if (!open.length) { done('skipped', targets[0], as === 'art' ? 'This song already has a cover.' : 'This artist already has a photo.'); continue; }
      for (const t of open) { const c = change(t); c.put[as] = item; if (as === 'art') c.cover = null; else delete c.from.profile; }
      done('updated', open[0], '', as);
    }
    return { changes: [...changes.values()], results };
  }

  AG.match = { key, parse, split, describe, kind, find, same, sameTitle, sameArtist, plan, familyOf, extOf, extensions: EXT };
  if (typeof module !== 'undefined') module.exports = AG.match;
})(typeof window !== 'undefined' ? window : globalThis);
