// Music that may be played here: decides what is playable and finds more of it. The browser gets sound straight from the host, see docs/PLAYBACK.md.
(root => {
  const AG = root.AG = root.AG || {};
  const text = v => typeof v === 'string' && v.trim() ? v.trim() : null, web = v => { try { const u = new URL(v); return u.protocol === 'https:' ? u.href : null; } catch { return null; } };
  // version: null as released, or what the title says: 'remix', 'live', 'cover' and so on. instrumental: null when nobody said.
  const versionOf = title => AG.match?.split(title).version || null;
  const shape = t => ({ version: versionOf(t.title), album: null, year: null, trackNo: null, duration: null, added: 0, art: null, profile: null, audio: null, video: null, canvas: null, colors: null, lyrics: null, scene: null, genre: null, instrumental: null, ...t, store: 'open', hidden: false, lines: null, sound: t.audio ? 'audio' : 'video', videoOffset: t.videoOffset || 0, moods: t.moods || [], files: {} });
  const tracks = (AG.openCatalog || []).map(shape);
  const plays = t => !!(t && !t.hidden && (t.audio || t.video)), key = t => AG.match.key(t.artist) + '\n' + AG.match.key(t.title);

  // One found recording in the shape of a library track.
  function fromAnswer(r) {
    if (!r?.playable || !text(r.title) || !text(r.artist) || !/^open-[a-z0-9-]{1,120}$/.test(r.id) || !web(r.audio)) return null;
    return shape({ id: r.id, title: r.title.trim(), artist: r.artist.trim(), album: text(r.album), duration: r.durationMs > 0 ? r.durationMs / 1000 : null, art: web(r.artwork), audio: web(r.audio), genre: text(r.genre), licence: { name: text(r.licence?.name) || 'Open licence', url: web(r.licence?.url) }, source: { name: text(r.source?.name) || '', url: web(r.source?.url) } });
  }
  const local = (query, limit) => AG.discover.searchLibrary(query, tracks, limit);
  // The catalogue answers at once and without a connection. More is asked for only when there is room.
  async function search(query, { signal, limit = 12 } = {}) {
    const found = local(query, limit), known = new Set(found.map(key)); if (found.length >= limit || String(query ?? '').trim().length < 3 || (typeof window !== 'undefined' && AG.library?.mode !== 'server')) return found; // a website without the server has only the catalogue
    let more = []; try { more = (await AG.discover.findPlayable({ query }, { signal })).results || []; } catch (error) { if (error.code === 'cancelled') throw error; /* without it the catalogue is the answer */ }
    for (const t of more.map(fromAnswer).filter(Boolean)) if (!known.has(key(t))) { known.add(key(t)); found.push(t); }
    return found.slice(0, limit);
  }
  // By the same artist, then what shares its genre and mood.
  function related(track, limit = 8) {
    const points = t => (AG.match.sameArtist(t.artist, track.artist) ? 3 : 0) + (track.genre && t.genre === track.genre ? 2 : 0) + (track.moods || []).filter(m => t.moods.includes(m)).length;
    const ranked = tracks.filter(t => t.id !== track.id).map((t, i) => ({ t, i, points: points(t) })).filter(x => x.points).sort((a, b) => b.points - a.points || a.i - b.i), each = new Map();
    return ranked.filter(({ t }) => { const n = each.get(t.artist) || 0; each.set(t.artist, n + 1); return n < 3; }).slice(0, limit).map(x => x.t);
  }
  // Can this song be played here? A file of your own first, then the open catalogue.
  function resolve(song, libraryTracks = AG.library?.tracks || []) {
    const same = t => plays(t) && AG.match.same(t, song), long = song.durationMs ? song.durationMs / 1000 : song.duration, near = t => same(t) && (!long || !t.duration || Math.abs(t.duration - long) <= 8), own = libraryTracks.find(t => t.store !== 'open' && same(t)), open = !own && (tracks.find(near) || libraryTracks.find(t => t.store === 'open' && near(t))); // another length is another recording
    return own ? { playable: true, playbackType: 'library', track: own } : open ? { playable: true, playbackType: 'authorized', track: open } : { playable: false, playbackType: null, track: null };
  }
  AG.open = { tracks, search, local, related, resolve, fromAnswer };
  if (typeof module !== 'undefined') module.exports = AG.open;
})(typeof window !== 'undefined' ? window : globalThis);
