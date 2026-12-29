// Every track: where it is kept, how files are added and matched, colours and video timing.
// Two stores with the same functions: `browser` (IndexedDB) and `server` (server.cjs, files in media/ and watched folders).
// In the browser store a part is a stored file, `dir:<folder>/<path>` (a file read where it is, in a folder the listener connected) or `web:<address>` (a link they gave).
(() => {
  const AG = window.AG = window.AG || {}, { match, tags, catalog } = AG;
  const PARTS = ['audio', 'video', 'canvas', 'art', 'profile'], MEDIA = ['audio', 'video', 'canvas'], MB = 1048576;
  const FIELDS = ['title', 'artist', 'album', 'year', 'trackNo', 'duration', 'hidden', 'lines', 'lyrics', 'colors', 'sound', 'videoOffset', 'aligned', 'scene', 'show', 'rights', 'tint', 'effect', 'instrumental', 'published'];
  const SHARED = ['audio', 'video', 'canvas', 'art']; // what the owner confirms they may share publicly
  const handlers = {}, addresses = new Map();
  const setting = (key, fallback) => { try { return JSON.parse(localStorage.getItem('ag:' + key)) ?? fallback; } catch { return fallback; } };
  const keep = (key, value) => { try { localStorage.setItem('ag:' + key, JSON.stringify(value)); } catch { /* private window */ } };
  const pick = (from, keys) => Object.fromEntries(keys.filter(k => from[k] !== undefined).map(k => [k, from[k]]));
  const blank = () => ({ title: '', artist: '', album: null, year: null, trackNo: null, duration: null, added: 0, hidden: false, art: null, profile: null, audio: null, video: null, canvas: null, lines: null, colors: null, sound: 'audio', videoOffset: 0, scene: null, show: false, rights: false, tint: null, effect: null, instrumental: false, published: null, files: {} });
  function shape(record, store) {
    const t = { ...blank(), ...record, store, files: { ...record.files } };
    t.sound = !t.audio && t.video ? 'video' : !t.video ? 'audio' : t.sound === 'video' ? 'video' : 'audio';
    return t;
  }
  const chain = () => { let last = Promise.resolve(); return fn => { const run = last.then(fn); last = run.catch(() => {}); return run; }; };
  const writing = chain(), importing = chain(), background = chain();

  // ---------- IndexedDB ----------
  const done = req => new Promise((resolve, reject) => { req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });
  const browser = {
    db: null, old: null,
    open() {
      return this.db ||= new Promise((resolve, reject) => {
        const req = indexedDB.open('afterglow-portable-library', 1);
        req.onupgradeneeded = () => { req.result.createObjectStore('tracks', { keyPath: 'id' }); req.result.createObjectStore('files'); };
        req.onsuccess = () => { req.result.onversionchange = () => { req.result.close(); this.db = null; }; resolve(req.result); };
        req.onerror = () => { this.db = null; reject(new Error('Turn on browser storage to keep your music here.')); };
      });
    },
    // The first player kept { id, file } in its own database. It is read where it is, never copied or made.
    openOld() {
      return this.old ||= new Promise(resolve => {
        const req = indexedDB.open('afterglow');
        req.onupgradeneeded = () => req.transaction.abort();
        req.onsuccess = () => { const db = req.result; if (db.objectStoreNames.contains('tracks')) resolve(db); else { db.close(); resolve(null); } };
        req.onerror = event => { event.preventDefault(); resolve(null); };
      });
    },
    async load() {
      const db = await this.open(), tx = db.transaction(['tracks', 'files']);
      const [records, keys, linked] = await Promise.all([done(tx.objectStore('tracks').getAll()), done(tx.objectStore('files').getAllKeys()), done(tx.objectStore('files').get('folders'))]);
      disk.list = linked || []; const kept = key => there.has(key) || /^web:/.test(key) || disk.list.some(f => key?.startsWith?.(`dir:${f.id}/`));
      const old = await this.openOld(), olds = old ? await done(old.transaction('tracks').objectStore('tracks').getAll()).catch(() => []) : [];
      const there = new Set([...keys, ...olds.map(o => 'old:' + o.id)]), known = new Set(records.map(r => r.id));
      const tracks = records.map(record => {
        const parts = Object.fromEntries(PARTS.map(k => [k, kept(record[k]) ? record[k] : null]));
        return shape({ ...record, ...parts, lines: 'lines' in record ? record.lines : setting('lines' + record.id, null) }, 'browser');
      });
      for (const { id, file } of olds) if (!known.has(id) && file) {
        const name = match.parse(file.name || ''), kind = file.type?.startsWith('video/') || name.family === 'video' ? 'video' : 'audio';
        tracks.push(shape({ id, title: name.title || file.name || 'Untitled', artist: setting('performer' + id, null) || name.artist || 'Unknown artist', trackNo: name.trackNo, added: file.lastModified || 0, [kind]: 'old:' + id, sound: kind, lines: setting('lines' + id, null), files: { [kind]: { name: file.name, size: file.size } } }, 'browser'));
      }
      return tracks;
    },
    async blob(track, kind, ask = false) {
      const key = track[kind];
      if (!key || key.startsWith?.('web:')) return null;
      if (key.startsWith?.('dir:')) return disk.file(key, ask).catch(() => null);
      if (key.startsWith?.('old:')) { const old = await this.openOld(); return old ? (await done(old.transaction('tracks').objectStore('tracks').get(key.slice(4))))?.file || null : null; }
      return await done((await this.open()).transaction('files').objectStore('files').get(key)) || null;
    },
    async url(track, kind) { if (track[kind]?.startsWith?.('web:')) return track[kind].slice(4); const file = await this.blob(track, kind, true); return file ? URL.createObjectURL(file) : null; },
    // Files and track go in together or not at all.
    async commit(work, released) {
      const db = await this.open(), tx = db.transaction(['tracks', 'files'], 'readwrite');
      const finished = new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onabort = tx.onerror = () => reject(new Error(tx.error?.name === 'QuotaExceededError' ? 'This browser is out of space. Remove something, or start Afterglow with Start-Afterglow.bat.' : 'This could not be saved in the browser.')); });
      try { work(tx.objectStore('tracks'), tx.objectStore('files')); for (const key of released) if (!key.startsWith('old:')) tx.objectStore('files').delete(key); } catch (error) { try { tx.abort(); } catch { /* already over */ } finished.catch(() => {}); throw error; }
      await finished;
      for (const key of released) if (key.startsWith('old:')) { const old = await this.openOld(); if (old) await done(old.transaction('tracks', 'readwrite').objectStore('tracks').delete(key.slice(4))).catch(() => {}); }
    },
    async save(next, files, facts, step) {
      const { store, ...record } = next, puts = [], before = PARTS.map(k => record[k]).filter(Boolean);
      record.id ||= crypto.randomUUID(); record.added ||= Date.now(); record.files = { ...record.files };
      for (const [kind, file] of Object.entries(files)) {
        if (!file) { record[kind] = null; delete record.files[kind]; continue; }
        if (file.from) { record[kind] = file.from[kind]; record.files[kind] = file.from.files[kind]; continue; }
        if (file.ref) { record[kind] = file.ref; record.files[kind] = facts[kind]; continue; }
        record[kind] = crypto.randomUUID(); record.files[kind] = facts[kind]; puts.push([file, record[kind]]);
      }
      await this.commit((tracks, stored) => { puts.forEach(([file, key]) => stored.put(file, key)); tracks.put(record); }, unused(before, next.id, record));
      if (!catalog.guest) navigator.storage?.persist?.().catch(() => {});
      step?.(1);
      return record;
    },
    remove(track) { return this.commit(tracks => tracks.delete(track.id), unused(PARTS.map(k => track[k]).filter(Boolean), track.id)); }
  };
  // Keys that no track needs any more. Songs by one artist share a photo.
  function unused(keys, id, next = {}) {
    const used = new Set(PARTS.map(k => next[k]));
    for (const t of lib.tracks) if (t.id !== id) for (const k of PARTS) used.add(t[k]);
    return [...new Set(keys)].filter(k => !used.has(k));
  }

  // ---------- server.cjs ----------
  async function api(path, body, method = body === undefined ? 'GET' : 'POST') {
    const options = { method, headers: { 'X-Afterglow': '1' }, cache: 'no-store' };
    if (body !== undefined) { options.headers['Content-Type'] = 'application/json'; options.body = JSON.stringify(body); }
    let res; try { res = await fetch('api/' + path, options); } catch { throw new Error('Afterglow’s window was closed. Start it again with Start-Afterglow.bat.'); }
    const answer = await res.json().catch(() => null);
    if (!res.ok) throw new Error(answer?.error || 'The local server could not do that.');
    return answer;
  }
  const upload = (file, name, step) => new Promise((resolve, reject) => {
    const req = new XMLHttpRequest();
    req.open('POST', 'api/uploads?name=' + encodeURIComponent(name)); req.setRequestHeader('X-Afterglow', '1'); req.setRequestHeader('Content-Type', 'application/octet-stream');
    req.upload.onprogress = e => step(e.loaded);
    req.onload = () => { let answer = null; try { answer = JSON.parse(req.responseText); } catch { /* handled below */ } req.status === 200 && answer ? resolve(answer) : reject(new Error(answer?.error || 'The upload stopped.')); };
    req.onerror = () => reject(new Error('The upload stopped.'));
    req.send(file);
  });
  const server = {
    load: async () => (await api('library')).tracks.map(t => shape(t, 'server')),
    url: async (track, kind) => track[kind] ? `api/media/${track.id}/${kind}?v=${encodeURIComponent(track[kind])}` : null,
    async blob(track, kind) { const url = await this.url(track, kind); if (!url) return null; const res = await fetch(url); return res.ok ? res.blob() : null; },
    async save(next, files, facts, step) {
      const parts = {}, all = Object.values(files).reduce((n, f) => n + (f?.size || 0), 0) || 1; let sent = 0;
      for (const [kind, file] of Object.entries(files)) {
        if (!file) parts[kind] = null; else if (file.from) parts[kind] = { from: file.from.id };
        else { parts[kind] = { upload: (await upload(file, facts[kind].name, n => step?.((sent + n) / all))).upload, embedded: facts[kind].embedded }; sent += file.size; }
      }
      const saved = await api('tracks', { ...pick(next, ['id', ...FIELDS]), parts }); step?.(1); return saved;
    },
    remove: track => api('tracks/' + track.id, undefined, 'DELETE')
  };
  // ---------- Folders of this computer, read where they are ----------
  // Needs the File System Access API (Chromium). Only the permission to look is remembered, music is never copied. Kept as [{ id, name, handle, seen: { path: stamp }, gone: [path] }].
  const SKIP = /^([.$~]|system volume information$|node_modules$|appdata$|windows$|program files|programdata$)/i;
  const disk = {
    list: [], open: new Set(), asking: new Map(), busy: new Set(), eyes: new Map(), checked: 0,
    get supported() { return typeof window.showDirectoryPicker === 'function' && home === browser; },
    async keep() { const tx = (await browser.open()).transaction('files', 'readwrite'); tx.objectStore('files').put(this.list, 'folders'); await new Promise((ok, no) => { tx.oncomplete = ok; tx.onabort = tx.onerror = () => no(new Error('This browser could not remember the folder.')); }); },
    // The browser asks the listener again only when this follows a press.
    async allowed(folder, ask) {
      let state = await folder.handle.queryPermission({ mode: 'read' }).catch(() => 'denied');
      if (state === 'prompt' && ask && navigator.userActivation?.isActive !== false) {
        if (!this.asking.has(folder.id)) this.asking.set(folder.id, folder.handle.requestPermission({ mode: 'read' }).catch(() => 'prompt').finally(() => this.asking.delete(folder.id)));
        state = await this.asking.get(folder.id); if (state === 'granted') setTimeout(() => this.index(folder).then(() => this.watch(folder)), 1500);
      }
      const on = state === 'granted', was = this.open.has(folder.id); on ? this.open.add(folder.id) : this.open.delete(folder.id); if (on !== was) tell('folders'); return on;
    },
    folderOf(key) { const id = key?.startsWith?.('dir:') && key.slice(4, key.indexOf('/')); return id ? this.list.find(f => f.id === id) || null : null; },
    async file(key, ask) {
      const folder = this.folderOf(key); if (!folder || !await this.allowed(folder, ask)) return null;
      const parts = key.slice(key.indexOf('/') + 1).split('/'), name = parts.pop(); let at = folder.handle; for (const p of parts) at = await at.getDirectoryHandle(p);
      return (await at.getFileHandle(name)).getFile();
    },
    async walk(handle, found, way = '', depth = 0) {
      for await (const [name, entry] of handle.entries()) {
        if (SKIP.test(name) || found.size >= 30000) continue; const path = way + name;
        if (entry.kind === 'directory') { if (depth < 12) await this.walk(entry, found, path + '/', depth + 1); }
        else if (match.familyOf(name)) { const file = await entry.getFile(); if (file.size) found.set(path, file); }
      }
    },
    // Looks through a folder. Only files that are new or changed since the last look are opened.
    async index(folder) {
      if (!folder || this.busy.has(folder.id) || !this.list.includes(folder) || !await this.allowed(folder, false)) return null;
      this.busy.add(folder.id); tell('folders');
      try { return await importing(() => this.look(folder)); } catch (error) { console.error('A connected folder could not be read: ' + (error.name || 'error')); return null; } // an unplugged drive keeps its songs in the list
      finally { this.busy.delete(folder.id); delete folder.total; delete folder.done; tell('folders'); }
    },
    async look(folder) {
      const found = new Map(), front = `dir:${folder.id}/`, seen = folder.seen || {}, next = {}, lost = [], fresh = [], stamp = f => f.size + '/' + f.lastModified, report = { added: 0, updated: 0, removed: 0 }; await this.walk(folder.handle, found);
      const known = new Map(); for (const t of lib.tracks) for (const k of MEDIA) if (t[k]?.startsWith?.(front)) known.set(t[k].slice(front.length), { t, k });
      for (const [path, at] of known) if (!found.has(path)) lost.push({ path, ...at });
      for (const [path, file] of found) {
        if (seen[path] === stamp(file)) { next[path] = seen[path]; continue; } const here = known.get(path);
        if (here) { // the same song with new content
          const info = await tags.read(file, file.name).catch(() => ({})), old = addresses.get(front + path); addresses.delete(front + path); old?.then(u => u && setTimeout(() => URL.revokeObjectURL(u), 3000));
          await write(here.t, { rights: here.t.rights, ...(info.duration && { duration: info.duration }) }, { [here.k]: { ref: front + path } }, { [here.k]: { name: file.name, size: file.size } }); report.updated++; next[path] = stamp(file); continue;
        }
        const moved = lost.findIndex(l => l.path.split('/').pop() === file.name && l.t.files[l.k]?.size === file.size);
        if (moved >= 0) { const [{ t, k }] = lost.splice(moved, 1); await write(t, { rights: t.rights }, { [k]: { ref: front + path } }, { [k]: t.files[k] }); next[path] = stamp(file); continue; }
        if (!folder.gone?.includes(path)) fresh.push([path, file]);
      }
      for (const { t, k } of lost) { if (MEDIA.some(m => m !== k && t[m])) await write(t, { rights: t.rights }, { [k]: null }, {}); else await erase(t); report.removed++; }
      // Folder by folder, so a cover or lyrics file finds the songs next to it.
      const dirOf = path => path.slice(0, path.lastIndexOf('/') + 1); fresh.sort((a, b) => dirOf(a[0]).localeCompare(dirOf(b[0])) || a[0].localeCompare(b[0]));
      folder.total = fresh.length; folder.done = 0;
      while (fresh.length && this.list.includes(folder)) {
        let n = Math.min(40, fresh.length); while (n < fresh.length && dirOf(fresh[n][0]) === dirOf(fresh[n - 1][0])) n++;
        const part = fresh.splice(0, n), out = await bring(part.map(p => p[1]), { refs: new Map(part.map(([path, file]) => [file, front + path])) }), failed = new Set(out.skipped.filter(e => /could not/.test(e.reason)).map(e => e.file));
        report.added += out.added.length; for (const [path, file] of part) if (!failed.has(file)) next[path] = stamp(file);
        folder.done += n; tell('folders');
      }
      if (!this.list.includes(folder)) return report;
      folder.seen = next; folder.at = Date.now(); await this.keep(); if (report.updated || report.removed) changed(); return report;
    },
    // Newer browsers tell about changes at once. Elsewhere the folder is looked through again now and then.
    async watch(folder) {
      if (typeof FileSystemObserver !== 'function' || this.eyes.has(folder.id) || !this.list.includes(folder)) return; let wait = 0;
      const eye = new FileSystemObserver(() => { clearTimeout(wait); wait = setTimeout(() => this.index(folder), 3000); }); this.eyes.set(folder.id, eye);
      try { await eye.observe(folder.handle, { recursive: true }); } catch { this.eyes.delete(folder.id); }
    },
    async wake() { this.checked = Date.now(); for (const f of [...this.list]) if (await this.allowed(f, false)) { await this.index(f); await this.watch(f); } },
    async add() {
      if (!this.supported) throw new Error('This browser cannot connect a folder.');
      let handle; try { handle = await window.showDirectoryPicker({ id: 'afterglow-music', mode: 'read', startIn: 'music' }); } catch (error) { if (error.name === 'AbortError') return null; throw new Error('This folder cannot be opened. Choose another one.'); }
      for (const f of this.list) if (await f.handle.isSameEntry(handle).catch(() => false)) { f.handle = handle; await this.allowed(f, true); this.index(f); return f; }
      const folder = { id: crypto.randomUUID().slice(0, 8), name: handle.name, handle, seen: {}, gone: [] }; this.list.push(folder);
      try { await this.keep(); } catch (error) { this.list.pop(); throw error; }
      this.open.add(folder.id); tell('folders'); this.index(folder).then(() => this.watch(folder)); return folder;
    },
    async drop(id) {
      const folder = this.list.find(f => f.id === id), front = `dir:${id}/`; if (!folder) return; this.list = this.list.filter(f => f !== folder); this.eyes.get(id)?.disconnect(); this.eyes.delete(id); await this.keep();
      await importing(async () => { for (const t of [...lib.tracks]) { const here = MEDIA.filter(k => t[k]?.startsWith?.(front)); if (!here.length) continue; if (MEDIA.some(k => t[k] && !here.includes(k))) await write(t, {}, Object.fromEntries(here.map(k => [k, null])), {}); else await erase(t); } });
      changed(); tell('folders');
    },
    // A song the listener removed stays away, although its file is still there.
    async leave(track) { let any = false; for (const k of MEDIA) { const f = this.folderOf(track[k]); if (f) { (f.gone ||= []).push(track[k].slice(track[k].indexOf('/') + 1)); any = true; } } if (any) await this.keep(); }
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && disk.list.length && Date.now() - disk.checked > (disk.list.every(f => disk.eyes.has(f.id)) ? 600000 : 30000)) disk.wake().catch(() => {}); });

  const stores = { browser, server };
  let home = browser;
  const storeOf = track => stores[track.store] || home;

  // ---------- The library ----------
  const lib = AG.library = {
    ready: null, mode: 'browser', tracks: [],
    on(name, fn) { (handlers[name] ||= new Set()).add(fn); }, off(name, fn) { handlers[name]?.delete(fn); },

    async url(track, kind) {
      const key = track?.[kind];
      if (!key) return null;
      if (track.store === 'cloud' || track.store === 'audius') return AG.providers?.address(track, kind) || null;
      if (track.store === 'demo' || track.store === 'open') return key; // demos and openly licensed music have plain addresses
      if (storeOf(track) === server) return server.url(track, kind);
      if (!addresses.has(key)) addresses.set(key, browser.url(track, kind).then(url => { if (!url) addresses.delete(key); return url; }, () => { addresses.delete(key); return null; }));
      return addresses.get(key);
    },

    async save(track, files = {}, onProgress) {
      const live = track.id ? lib.tracks.find(t => t.id === track.id) : null;
      if (track.id && !live) throw new Error('This track is no longer in your library.');
      const data = pick(track, FIELDS), parts = {}, facts = {};
      delete data.aligned;
      if (live?.store === 'demo') return saveDemo(live, data, files);
      if (SHARED.some(k => files[k] !== undefined && (files[k] || live?.[k]))) data.rights = track.confirmed === true; // new files need a new confirmation
      for (const k of PARTS) if (files[k] !== undefined && (files[k] || live?.[k])) parts[k] = files[k];
      for (const k in parts) if (parts[k]) {
        if (!parts[k].size) throw new Error(`${parts[k].name || 'That file'} is empty.`);
        facts[k] = { name: parts[k].name || k, size: parts[k].size, hash: await tags.hash(parts[k]) };
      }
      const media = MEDIA.filter(k => facts[k]);
      if (media.length) {
        await identify(new Set(media.map(k => facts[k].size)));
        for (const k of media) {
          const other = facts[k].hash && lib.tracks.find(t => t !== live && MEDIA.some(m => t.files?.[m]?.hash === facts[k].hash));
          if (other) throw Object.assign(new Error(`This file is already in your library, as “${other.title}”.`), { duplicate: other });
        }
      }
      const changedBy = k => track[k] !== undefined && JSON.stringify(track[k]) !== JSON.stringify(live ? live[k] : blank()[k]);
      for (const k of ['video', 'audio']) if (facts[k]) {
        const info = await tags.read(parts[k], parts[k].name);
        if (info.duration && (k === 'audio' || !(parts.audio ?? live?.audio))) data.duration = info.duration;
        if (info.cover && !live?.art && files.art === undefined && !parts.art) { parts.art = coverFile(info.cover); facts.art = { name: parts.art.name, size: parts.art.size, hash: await tags.hash(parts.art), embedded: true }; }
        if (info.lines && !data.lines && !live?.lines) data.lines = info.lines;
      }
      if ((parts.audio || parts.video) && !changedBy('videoOffset')) Object.assign(data, { videoOffset: 0, aligned: false }); else if (changedBy('videoOffset')) data.aligned = true;
      if (parts.audio && !live?.audio && (!live || track.sound === live.sound)) data.sound = 'audio';
      if ('art' in parts && !changedBy('colors')) data.colors = parts.art ? await colorsOf(parts.art) : null;
      const saved = await write(live, data, parts, facts, onProgress);
      changed(); settle(saved);
      return saved;
    },

    async remove(id) {
      const track = lib.tracks.find(t => t.id === id);
      if (!track) return;
      if (track.store === 'demo') { await saveDemo(track, { hidden: true }, {}); return; }
      await disk.leave(track); await erase(track);
      changed();
    },

    // Folders of this computer the listener connected, in the browser store: see `disk`. The event `folders` tells about them.
    disk: {
      get supported() { return disk.supported; }, add: () => disk.add(), remove: id => disk.drop(id),
      list: () => disk.list.map(f => ({ id: f.id, name: f.name, allowed: disk.open.has(f.id), busy: disk.busy.has(f.id), done: f.done || 0, total: f.total || 0, checked: f.at || null, songs: lib.tracks.filter(t => MEDIA.some(k => t[k]?.startsWith?.(`dir:${f.id}/`))).length })),
      // Call after a press: the browser asks the listener.
      async allow(id) { let all = true; for (const f of disk.list) if (!id || f.id === id) all = await disk.allowed(f, true) && all; return all; },
      async look() { const out = { added: 0, updated: 0, removed: 0 }; for (const f of [...disk.list]) { const r = await disk.index(f); for (const k in out) out[k] += r?.[k] || 0; } return out; },
      of: track => { const f = disk.folderOf(track?.audio) || disk.folderOf(track?.video); return f && { id: f.id, name: f.name, allowed: disk.open.has(f.id) }; }
    },
    // A link to a sound file of the listener's own, played from where it is.
    async addLink(address, facts) {
      if (home !== browser) throw new Error('Add links in the listening app.'); const key = 'web:' + address, had = lib.tracks.find(t => t.audio === key); if (had) return had;
      const saved = await write(null, pick(facts, FIELDS), { audio: { ref: key } }, { audio: { name: facts.title, size: 0 } }); changed(); return saved;
    },
    touch: () => changed(),

    importFiles: (files, options = {}) => importing(() => bring([...files], options)),

    wanted: () => catalog.wanted.map(song => {
      const own = lib.tracks.filter(t => t.store !== 'demo' && match.same(t, song)), track = own.find(t => t.audio) || own.find(t => t.video) || own[0] || null;
      return { ...song, track, audio: !!track?.audio, video: !!track?.video };
    }),

    async scan() {
      needServer();
      const report = await api('scan', {});
      await reload(); changed();
      for (const t of lib.tracks) if (t.store === 'server') settle(t);
      return report;
    },
    async folders() { needServer(); return (await api('folders')).folders; },
    async setFolders(list) { needServer(); const { folders } = await api('folders', { folders: list }, 'PUT'); await reload(); changed(); return folders; },
    // The public collection of Joelito OS, on the local server only: see js/publish.js.
    portfolio: {
      get: () => { needServer(); return api('publish'); },
      choose: path => { needServer(); return api('publish/folder', { path }, 'PUT'); },
      async write({ base, manifest, files }, onProgress) {
        needServer(); const list = [], total = files.reduce((n, f) => n + f.blob.size, 0) || 1; let done = 0;
        for (const f of files) { const live = lib.tracks.find(t => t.id === f.trackId);
          if (f.kind !== 'art' && live?.store === 'server') list.push({ name: f.name, track: f.trackId, kind: f.kind }); // already on this computer
          else list.push({ name: f.name, track: live?.store === 'server' ? f.trackId : undefined, kind: f.kind, upload: (await upload(f.blob, f.name, n => onProgress?.((done + n) / total))).upload });
          done += f.blob.size; onProgress?.(done / total); }
        return api('publish', { base, manifest, files: list });
      }
    },
    colors, align
  };
  function needServer() { if (lib.mode !== 'server') throw new Error('Start Afterglow with Start-Afterglow.bat to use folders.'); }

  const tell = name => { for (const fn of [...handlers[name] || []]) try { fn(); } catch (error) { console.error(error); } };
  let timer = 0;
  function changed() { clearTimeout(timer); timer = 0; for (const fn of [...handlers.change || []]) try { fn(); } catch (error) { console.error(error); } }
  const soon = () => { timer ||= setTimeout(changed, 300); };
  const sort = () => lib.tracks.sort((a, b) => (a.store === 'demo') - (b.store === 'demo') || (b.added || 0) - (a.added || 0));

  // Old addresses stay a moment so a playing song can hand over.
  function forget(keys, id) {
    for (const key of unused(keys.filter(Boolean), id, lib.tracks.find(t => t.id === id))) { const url = addresses.get(key); addresses.delete(key); url?.then(u => u && setTimeout(() => URL.revokeObjectURL(u), 3000)); }
  }
  // The one place a track changes. Existing track objects keep their identity, the player holds on to them.
  const write = (live, data, files, facts, step) => writing(async () => {
    if (live && !lib.tracks.includes(live)) throw new Error('This track is no longer in your library.');
    const next = { ...(live || blank()), ...data };
    if (data.rights !== true && SHARED.some(k => k in files)) next.rights = false;
    next.title = String(next.title || '').trim() || 'Untitled'; next.artist = String(next.artist || '').trim() || 'Unknown artist';
    const store = live ? storeOf(live) : home, name = store === server ? 'server' : 'browser', before = live ? PARTS.map(k => live[k]) : [];
    const has = k => k in files ? !!files[k] : !!next[k];
    next.sound = !has('audio') && has('video') ? 'video' : !has('video') ? 'audio' : next.sound;
    const saved = shape(await store.save(next, files, facts, step), name);
    if (live) { Object.assign(live, saved); forget(before, live.id); return live; }
    lib.tracks.push(saved); sort(); return saved;
  });
  const erase = track => writing(async () => {
    await storeOf(track).remove(track);
    const at = lib.tracks.indexOf(track); if (at >= 0) lib.tracks.splice(at, 1);
    forget(PARTS.map(k => track[k]), track.id);
    for (const key of ['lines', 'performer', 'bg']) try { localStorage.removeItem('ag:' + key + track.id); } catch { /* nothing kept */ }
  });
  const patch = (track, data) => lib.tracks.includes(track) ? write(track, data, {}, {}).then(soon, () => {}) : null;

  function saveDemo(live, data, files) {
    if (Object.values(files).some(Boolean)) throw new Error('This is a demo song. Add your file as a new track.');
    if (data.lines !== undefined) { live.lines = data.lines; keep('lines' + live.id, data.lines); }
    if (data.hidden !== undefined) { live.hidden = !!data.hidden; keep('hiddenDemos', lib.tracks.filter(t => t.store === 'demo' && t.hidden).map(t => t.id)); }
    changed(); return live;
  }
  const coverFile = cover => new File([cover.data], 'cover.' + cover.type.split('/')[1].replace('jpeg', 'jpg'), { type: cover.type });
  async function colorsOf(file) { const url = URL.createObjectURL(file); try { return await colors(url); } finally { URL.revokeObjectURL(url); } }

  // Tracks saved before Afterglow kept hashes get one when a new file has the same size.
  async function identify(sizes) {
    for (const t of lib.tracks) if (t.store === 'browser') for (const k of PARTS) if (t[k] && !t.files[k]?.hash) {
      const known = t.files[k]; if (known?.size && !sizes.has(known.size)) continue;
      const file = await browser.blob(t, k).catch(() => null);
      if (file) t.files[k] = { ...known, name: known?.name || file.name || k, size: file.size, ...(sizes.has(file.size) && { hash: await tags.hash(file).catch(() => null) }) };
    }
  }

  // Work that can wait: missing length, cover and colours, then the timing between song and video.
  function settle(track, timing = true) {
    if (track.store === 'server' && home !== server) return; // only the owner changes that library
    if (timing && track.audio && track.video && !track.aligned) background(async () => {
      const { offset, confidence } = await align(track).catch(() => ({ offset: 0, confidence: 0 }));
      if (!track.aligned) await patch(track, { aligned: true, ...(confidence >= 0.5 && { videoOffset: offset }) });
    });
    if (track.store === 'demo' || (track.duration && (track.colors || !track.art))) return;
    background(async () => {
      const data = {}, files = {}, facts = {}, kind = track.audio ? 'audio' : 'video';
      if (!track.duration && track[kind] && track.store === 'browser') {
        const file = await browser.blob(track, kind).catch(() => null), info = file ? await tags.read(file, file.name || track.files[kind]?.name) : {};
        if (info.duration) data.duration = info.duration;
        if (info.cover && !track.art) { files.art = coverFile(info.cover); facts.art = { name: files.art.name, size: files.art.size, hash: await tags.hash(files.art), embedded: true }; data.colors = await colorsOf(files.art); }
        for (const k of ['album', 'year', 'trackNo', 'lines']) if (info[k] && !track[k]) data[k] = info[k];
      }
      if (track.art && !track.colors) { const url = await lib.url(track, 'art'), found = url && await colors(url); if (found) data.colors = found; }
      data.rights = track.rights; // a cover from the same file changes nothing about the owner's confirmation
      if (Object.keys(data).length > 1 && lib.tracks.includes(track)) await write(track, data, files, facts).then(soon, () => {});
    });
  }

  // ---------- Importing ----------
  async function bring(files, { artist, onItem, onProgress, refs } = {}) { // refs: files that stay where they are, Map(file => key)
    const out = { added: [], updated: [], duplicates: [], skipped: [], unmatched: [] }, items = [];
    const tell = (item, state, track = null, reason = '', kind = item.kind) => {
      const entry = { file: item.file, name: item.name, kind, state, track, reason };
      out[state === 'duplicate' ? 'duplicates' : state].push(entry); onProgress?.(entry, 1); onItem?.(entry);
    };
    for (const file of files) {
      const ref = refs?.get(file), path = ref || file.webkitRelativePath || '', item = { file, name: file.name, dir: path.slice(0, path.lastIndexOf('/') + 1), size: file.size, artist, ref: ref && ['audio', 'video'].includes(match.familyOf(file.name)) ? ref : null };
      if (!match.familyOf(file.name)) { tell(item, 'skipped', null, 'Afterglow cannot play this kind of file.'); continue; }
      if (!file.size) { tell(item, 'skipped', null, 'This file is empty.'); continue; }
      onProgress?.({ file, name: file.name }, 0.05);
      try {
        item.tags = await tags.read(file, file.name);
        if (item.tags.cover) item.cover = coverFile(item.tags.cover), item.tags = { ...item.tags, cover: null, hasCover: true };
        item.kind = match.kind(item); item.hash = item.ref || await tags.hash(file); // reading every file of a whole folder would take too long
      } catch { tell(item, 'skipped', null, 'This file could not be read.'); continue; }
      onProgress?.({ file, name: file.name }, 0.3);
      items.push(item);
    }
    await identify(new Set(items.map(i => i.size)));
    const { changes, results } = match.plan(items, { tracks: lib.tracks.filter(t => t.store !== 'server' || home === server), wanted: catalog.wanted });
    const live = new Map(), failed = new Map(), placed = new Map();
    for (const c of changes) {
      const files = {}, facts = {}, data = { ...c.fill };
      for (const k in c.put) {
        const item = c.put[k], at = placed.get(item.hash + k);
        files[k] = at ? { from: at } : item.ref ? { ref: item.ref } : item.file; facts[k] = { name: item.name, size: item.size, ...(!item.ref && { hash: item.hash }) };
      }
      if (c.from.profile) files.profile = { from: live.get(c.from.profile) || c.from.profile };
      if (c.cover) { files.art = c.cover.cover; facts.art = { name: files.art.name, size: files.art.size, hash: await tags.hash(files.art), embedded: true }; }
      if (c.lines) data.lines = c.lines;
      if (files.art && !files.art.from) data.colors = await colorsOf(files.art).catch(() => null); else if (files.art) data.colors = files.art.from.colors;
      if (files.audio || files.video) Object.assign(data, { aligned: false, videoOffset: 0 });
      if (c.isNew) { const { files: _, ...facts } = c.track; for (const k of FIELDS) data[k] ??= facts[k]; }
      const names = Object.values(c.put);
      try {
        const saved = await write(c.isNew ? null : c.track, pick(data, FIELDS), files, facts, part => names.forEach(i => onProgress?.({ file: i.file, name: i.name }, 0.3 + part * 0.69)));
        live.set(c.track, saved); for (const k in c.put) placed.set(c.put[k].hash + k, saved);
        soon(); settle(saved);
      } catch (error) { failed.set(c.track, error.message || 'This could not be saved.'); }
    }
    for (const r of results) {
      const problem = failed.get(r.track);
      if (problem) tell(r.item, 'skipped', null, problem, r.kind); else tell(r.item, r.state, live.get(r.track) || r.track, r.reason, r.kind);
    }
    if (changes.length) changed();
    return out;
  }

  // ---------- Colours from artwork ----------
  function toHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255; const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
    if (!d) return [0, 0, l];
    const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, d / (1 - Math.abs(2 * l - 1)), l];
  }
  function toHex(h, s, l) {
    const f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); };
    return '#' + f(0) + f(8) + f(4);
  }
  const within = (n, low, high) => Math.min(high, Math.max(low, n));
  async function colors(address) {
    const img = new Image(); if (/^https?:/.test(address)) img.crossOrigin = 'anonymous'; img.src = address;
    let pixels;
    try {
      await img.decode();
      const canvas = document.createElement('canvas'); canvas.width = canvas.height = 48;
      const pen = canvas.getContext('2d', { willReadFrequently: true }); pen.drawImage(img, 0, 0, 48, 48); pixels = pen.getImageData(0, 0, 48, 48).data;
    } catch { return null; } // not a picture, or a file:// page that may not read it
    const bins = Array.from({ length: 24 }, () => ({ n: 0, x: 0, y: 0, s: 0, l: 0 })), greys = []; let vivid = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] < 128) continue;
      const [h, s, l] = toHsl(pixels[i], pixels[i + 1], pixels[i + 2]); greys.push(l);
      if (s < 0.14 || l < 0.07 || l > 0.95) continue;
      const n = s * (1 - Math.abs(2 * l - 1)) + 0.02, bin = bins[Math.floor(h / 15) % 24], a = h * Math.PI / 180;
      bin.n += n; bin.x += Math.cos(a) * n; bin.y += Math.sin(a) * n; bin.s += s * n; bin.l += l * n; vivid += n;
    }
    if (!greys.length) return null;
    if (vivid / greys.length < 0.015) { greys.sort((a, b) => a - b); const [x, y, z] = [0.8, 0.5, 0.2].map(q => greys[Math.floor((greys.length - 1) * q)]), a = within(x, 0.55, 0.8), b = within(y, 0.35, a - 0.12); return [a, b, within(z, 0.2, b - 0.12)].map(l => toHex(0, 0, l)); }
    const found = [];
    for (const bin of bins.filter(b => b.n > vivid * 0.03).sort((a, b) => b.n - a.n)) {
      const h = (Math.atan2(bin.y, bin.x) * 180 / Math.PI + 360) % 360;
      if (found.length < 3 && found.every(f => Math.abs((f[0] - h + 540) % 360 - 180) > 28)) found.push([h, within(bin.s / bin.n, 0.25, 0.92), within(bin.l / bin.n, 0.36, 0.74)]);
    }
    const [h, s, l] = found[0];
    while (found.length < 3) found.push([(h + (found.length === 1 ? 14 : 346)) % 360, s * 0.9, found.length === 1 ? (l > 0.55 ? l - 0.24 : l + 0.2) : within(l * 0.6, 0.26, 0.5)]);
    return found.map(f => toHex(...f));
  }

  // ---------- Song and video in step ----------
  // How sharply the loudness rises, `rate` times a second. Both recordings share this pattern even when their volume differs.
  function envelope(sound, rate) {
    const hop = Math.round(sound.sampleRate / rate), n = Math.floor(sound.length / hop), out = new Float32Array(n), left = sound.getChannelData(0), right = sound.numberOfChannels > 1 ? sound.getChannelData(1) : left;
    let before = 0, mean = 0;
    for (let i = 0; i < n; i++) {
      let energy = 0; for (let j = i * hop; j < (i + 1) * hop; j++) { const v = left[j] + right[j]; energy += v * v; }
      const loud = Math.log(energy / hop + 1e-5); out[i] = i ? Math.max(0, loud - before) : 0; before = loud; mean += out[i];
    }
    mean /= n || 1; for (let i = 0; i < n; i++) out[i] -= mean;
    return out;
  }
  function likeness(a, b, lag) {
    let ab = 0, aa = 0, bb = 0;
    for (let i = Math.max(0, -lag), end = Math.min(a.length, b.length - lag); i < end; i++) { const x = a[i], y = b[i + lag]; ab += x * y; aa += x * x; bb += y * y; }
    return aa && bb ? ab / Math.sqrt(aa * bb) : 0;
  }
  async function align(track) {
    const none = { offset: 0, confidence: 0 }, store = storeOf(track), limit = (navigator.deviceMemory || 8) < 4 ? 100 : 250;
    if (!track.audio || !track.video || track.duration > 900 || (track.files?.audio?.size || 0) > 120 * MB || (track.files?.video?.size || 0) > limit * MB) return none;
    const listen = async kind => {
      const file = track.store === 'demo' ? await fetch(track[kind]).then(r => r.blob()) : await store.blob(track, kind);
      if (!file || file.size > limit * MB || ((await tags.read(file, track.files?.[kind]?.name)).duration || 0) > 900) return null;
      const sound = await new OfflineAudioContext(1, 1, 8000).decodeAudioData(await file.arrayBuffer());
      return [envelope(sound, 50), envelope(sound, 400)];
    };
    const song = await listen('audio').catch(() => null), video = song && await listen('video').catch(() => null);
    if (!video) return none;
    const [a, fineA] = song, [b, fineB] = video, shorter = Math.min(a.length, b.length), overlap = Math.min(shorter * 0.6, Math.max(750, shorter * 0.4));
    const scores = new Map(); let best = 0, top = 0, pause = performance.now();
    for (let lag = Math.max(-2000, Math.ceil(overlap - a.length)); lag <= Math.min(12000, b.length - overlap); lag++) {
      const r = likeness(a, b, lag); scores.set(lag, r); if (r > top) { top = r; best = lag; }
      if (performance.now() - pause > 12) { await new Promise(next => setTimeout(next)); pause = performance.now(); }
    }
    let second = 0; for (const [lag, r] of scores) if (Math.abs(lag - best) > 20) second = Math.max(second, r);
    let fine = best * 8, sharp = -1; for (let lag = best * 8 - 16; lag <= best * 8 + 16; lag++) { const r = likeness(fineA, fineB, lag); if (r > sharp) { sharp = r; fine = lag; } }
    const confidence = within((top - 0.12) / 0.4, 0, 1) * within((top - second) / (0.1 * top || 1), 0, 1);
    return { offset: Math.round(fine / 400 * 1000) / 1000, confidence: Math.round(confidence * 100) / 100 };
  }

  // ---------- Start ----------
  async function reload() {
    const known = new Map(lib.tracks.map(t => [t.id, t])), fresh = await server.load();
    const kept = fresh.map(t => { const live = known.get(t.id); return live ? Object.assign(live, t) : t; });
    lib.tracks = [...kept, ...lib.tracks.filter(t => t.store !== 'server')]; sort();
  }
  // The server looks at its folders by itself. An open page asks for one number now and then, and for the library only when that number changed.
  function follow(version) {
    if (version == null) return; let last = Date.now(), busy = false;
    const look = async () => {
      if (document.hidden || busy || Date.now() - last < 15000) return; busy = true; last = Date.now();
      try { const now = (await api('version')).version; if (now !== version) { await reload(); version = now; changed(); } } catch { /* asked again later */ } finally { busy = false; }
    };
    setInterval(look, 60000); document.addEventListener('visibilitychange', look);
  }
  async function start() {
    const hidden = setting('hiddenDemos', []);
    lib.tracks = catalog.demos.map(t => ({ ...blank(), ...t, hidden: hidden.includes(t.id), lines: setting('lines' + t.id, null) }));
    if (!catalog.guest && location.protocol.startsWith('http') && ['127.0.0.1', 'localhost'].includes(location.hostname)) {
      const answer = await fetch('api/library', { headers: { 'X-Afterglow': '1' }, cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null);
      if (answer?.app === 'afterglow') { lib.mode = 'server'; follow(answer.version); if (catalog.manage) home = server; /* what a listener adds stays in their browser */ lib.tracks.push(...answer.tracks.map(t => shape(t, 'server'))); }
    }
    let problem = null;
    try { lib.tracks.push(...await browser.load()); } catch (error) { problem = error; }
    sort();
    if (problem && lib.mode === 'browser') throw problem;
    if (disk.list.length) setTimeout(() => disk.wake().catch(() => {}), 3000);
    setTimeout(() => { for (const t of [...lib.tracks]) if (t.store !== 'demo' && (!t.duration || (t.art && !t.colors))) settle(t, false); }, 2500);
    return lib.tracks;
  }
  lib.ready = start(); lib.ready.catch(() => {});
})();
