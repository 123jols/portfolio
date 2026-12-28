// Reads facts out of music and video files: tags, length, cover, lyrics. Only small slices are read,
// and a broken or hostile file gives fewer facts, never an error. Browser and Node.
(root => {
  const AG = root.AG = root.AG || {};
  const MB = 1048576, MAX_TAG = 24 * MB, MAX_COVER = 12 * MB, MAX_READ = 64 * MB, MAX_READS = 6000;

  // ---------- Readers: { size, read(start, end) } ----------
  const fromBlob = blob => ({ size: blob.size, name: blob.name || '', read: async (a, b) => new Uint8Array(await blob.slice(a, b).arrayBuffer()) });
  async function fromFile(path) { // Node. Call close() afterwards.
    const file = await require('node:fs/promises').open(path, 'r'), { size } = await file.stat();
    return { size, name: path, close: () => file.close(), async read(a, b) {
      const bytes = new Uint8Array(b - a); let n = 0;
      while (n < bytes.length) { const got = (await file.read(bytes, n, bytes.length - n, a + n)).bytesRead; if (!got) break; n += got; }
      return bytes.subarray(0, n);
    } };
  }
  // Reads ahead a little, and stops a file that asks for too much.
  function careful(source) {
    let from = 0, held = new Uint8Array(0), total = 0, count = 0, asked = 0;
    const size = Math.max(0, Number(source.size) || 0);
    return { size, async read(start, length) {
      if (++asked > 300000) throw new Error('This file asks for too much.');
      start = Math.max(0, Math.min(size, start)); const end = Math.min(size, start + Math.max(0, Math.min(length, MAX_TAG)));
      if (start < from || end > from + held.length) {
        const until = Math.min(size, Math.max(end, start + 32768));
        total += until - start;
        if (++count > MAX_READS || total > MAX_READ) throw new Error('This file asks for too much.');
        held = await source.read(start, until); from = start;
      }
      return held.subarray(start - from, Math.max(start - from, end - from));
    } };
  }

  const view = b => new DataView(b.buffer, b.byteOffset, b.byteLength);
  const u16 = (b, i, little) => i + 2 <= b.length ? view(b).getUint16(i, little) : 0;
  const u24 = (b, i) => ((b[i] << 16) | (b[i + 1] << 8) | b[i + 2]) >>> 0;
  const u32 = (b, i, little) => i + 4 <= b.length ? view(b).getUint32(i, little) : 0;
  const u64 = (b, i) => u32(b, i) * 4294967296 + u32(b, i + 4);
  const ascii = (b, i, n) => { let s = ''; for (let j = i; j < Math.min(b.length, i + n); j++) s += String.fromCharCode(b[j]); return s; };
  const text = (b, encoding = 'utf-8') => new TextDecoder(encoding).decode(b);
  const clean = (s, max = 400) => String(s ?? '').replace(/\0+$/, '').replace(/\0+/g, ', ').replace(/[\u0001-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, max) || null;
  const number = s => { const n = parseInt(s, 10); return n > 0 && n < 10000 ? n : null; };
  const yearOf = s => { const n = +(/\b(1[89]|20)\d\d/.exec(s || '')?.[0]); return n || null; };
  const set = (out, key, value) => { if (value != null && value !== '' && out[key] == null) out[key] = value; };

  function image(bytes) {
    if (bytes.length < 16 || bytes.length > MAX_COVER) return null;
    const type = bytes[0] === 0xff && bytes[1] === 0xd8 ? 'image/jpeg' : ascii(bytes, 1, 3) === 'PNG' ? 'image/png' : ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 4) === 'WEBP' ? 'image/webp' : null;
    return type && { type, data: bytes.slice() };
  }

  // "[00:12.00] words" → [{ time, text, words? }], or null when nothing has a time.
  function lrc(source) {
    const { parse } = AG.lyrics || require('./lyrics.js'), short = String(source).slice(0, MB).split(/\r\n?|\n/).map(row => row.slice(0, 2000)).join('\n');
    const out = parse(short).slice(0, 5000).map(line => ({ ...line, text: line.text.slice(0, 500) }));
    return out.some(line => line.text) ? out : null;
  }
  function lyrics(out, source) {
    if (!source) return;
    const lines = lrc(source);
    if (lines) set(out, 'lines', lines); else set(out, 'lyrics', clean(source, 20000));
  }

  // ---------- ID3 (MP3, WAV, sometimes FLAC) ----------
  const sync7 = (b, i) => ((b[i] & 127) << 21) | ((b[i + 1] & 127) << 14) | ((b[i + 2] & 127) << 7) | (b[i + 3] & 127);
  function unsync(b) { const out = new Uint8Array(b.length); let n = 0; for (let i = 0; i < b.length; i++) { out[n++] = b[i]; if (b[i] === 255 && b[i + 1] === 0) i++; } return out.subarray(0, n); }
  function decode(b, encoding) {
    if (encoding === 1) return b[0] === 0xfe && b[1] === 0xff ? text(b.subarray(2), 'utf-16be') : text(b[0] === 0xff && b[1] === 0xfe ? b.subarray(2) : b, 'utf-16le');
    return text(b, ['windows-1252', '', 'utf-16be', 'utf-8'][encoding] || 'windows-1252');
  }
  // Where a zero-ended string stops, and where the next thing starts.
  function ending(b, i, encoding) {
    if (encoding === 1 || encoding === 2) { for (; i + 1 < b.length; i += 2) if (!b[i] && !b[i + 1]) return [i, i + 2]; } else { const end = b.indexOf(0, i); if (end >= 0) return [end, end + 1]; }
    return [b.length, b.length];
  }
  const FRAMES = { TT2: 'title', TIT2: 'title', TP1: 'artist', TPE1: 'artist', TP2: 'albumArtist', TPE2: 'albumArtist', TAL: 'album', TALB: 'album', TYE: 'year', TYER: 'year', TDRC: 'year', TDRL: 'year', TRK: 'trackNo', TRCK: 'trackNo', TLE: 'length', TLEN: 'length' };
  function id3(b, out) { // b: the whole tag. Returns nothing, fills out.
    const major = b[3], flags = b[5]; let end = Math.min(b.length, 10 + sync7(b, 6)), pos = 10, front = false;
    if (major < 2 || major > 4 || (major === 2 && flags & 64)) return;
    if (flags & 128 && major < 4) { b = unsync(b.subarray(0, end)); end = b.length; }
    if (flags & 64 && major > 2) pos += major === 4 ? sync7(b, 10) : 4 + u32(b, 10);
    const short = major === 2, head = short ? 6 : 10;
    const plausible = at => at >= end - head || !b[at] || /^[A-Z0-9]{4}$/.test(ascii(b, at, 4));
    for (let n = 0; n < 2000 && pos + head <= end; n++) {
      const name = ascii(b, pos, short ? 3 : 4);
      if (!/^[A-Z0-9]+$/.test(name)) break;
      let size = short ? u24(b, pos + 3) : major === 4 ? sync7(b, pos + 4) : u32(b, pos + 4);
      if (major === 4 && size > 127 && !plausible(pos + 10 + size) && plausible(pos + 10 + u32(b, pos + 4))) size = u32(b, pos + 4); // old iTunes
      const bits = short ? 0 : b[pos + 9], start = pos + head;
      if (size <= 0 || start + size > end) break;
      pos = start + size;
      if (bits & (major === 4 ? 12 : 192)) continue; // compressed or encrypted
      let f = b.subarray(start, start + size);
      if (bits & (major === 4 ? 64 : 32)) f = f.subarray(1);
      if (major === 4 && bits & 1) f = f.subarray(4);
      if (major === 4 && (bits & 2 || flags & 128)) f = unsync(f);
      const enc = f[0], key = FRAMES[name];
      if (key && f.length > 1) {
        const value = clean(decode(f.subarray(1, 4000), enc).replace(/\ufeff/g, ''));
        set(out, key, key === 'year' ? yearOf(value) : key === 'trackNo' ? number(value) : key === 'length' ? (+value > 0 && +value < 1e9 ? +value / 1000 : null) : value);
      } else if ((name === 'APIC' || name === 'PIC') && !front) {
        const type = short ? 4 : ending(f, 1, 0)[1], picture = image(f.subarray(ending(f, type + 1, enc)[1]));
        if (picture && (!out.cover || f[type] === 3)) { out.cover = picture; front = f[type] === 3; }
      } else if (name === 'USLT' || name === 'ULT') lyrics(out, decode(f.subarray(ending(f, 4, enc)[1]), enc).replace(/\ufeff/g, ''));
      else if ((name === 'SYLT' || name === 'SLT') && f[4] === 2) timed(f, enc, out);
    }
  }
  function timed(f, enc, out) {
    const lines = []; let pos = ending(f, 6, enc)[1], parts = 0;
    while (pos < f.length && ++parts < 20000) {
      const [stop, next] = ending(f, pos, enc); if (next + 4 > f.length) break;
      const words = decode(f.subarray(pos, stop), enc).replace(/\ufeff/g, ''), time = u32(f, next) / 1000; pos = next + 4;
      lines.push({ time, words });
    }
    const joined = lines.slice(1).some(l => /^\n/.test(l.words)) && lines.slice(1).some(l => !/^\n/.test(l.words)); // syllables
    const result = [];
    for (const l of lines) if (joined && result.length && !/^\n/.test(l.words)) result.at(-1).text += l.words; else result.push({ time: l.time, text: l.words });
    const good = result.map(l => ({ time: l.time, text: (clean(l.text, 500) || '').replace(/\s+/g, ' ') })).filter(l => l.text && l.time < 86400).slice(0, 5000);
    if (good.length) set(out, 'lines', good);
  }

  // ---------- MP3 and AAC ----------
  const RATES = [[0, 32, 64, 96, 128, 160, 192, 224, 256, 288, 320, 352, 384, 416, 448], [0, 32, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 384], [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], [0, 32, 48, 56, 64, 80, 96, 112, 128, 144, 160, 176, 192, 224, 256], [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]];
  function frame(b, i) {
    if (b[i] !== 255 || (b[i + 1] & 224) !== 224 || i + 4 > b.length) return null;
    const version = (b[i + 1] >> 3) & 3, layer = 4 - ((b[i + 1] >> 1) & 3), r = b[i + 2] >> 4, hz = (b[i + 2] >> 2) & 3;
    if (version === 1 || layer === 4 || !r || r === 15 || hz === 3) return null;
    const one = version === 3, rate = RATES[one ? layer - 1 : layer === 1 ? 3 : 4][r], hertz = [44100, 48000, 32000][hz] / (one ? 1 : version === 2 ? 2 : 4);
    const samples = layer === 1 ? 384 : layer === 3 && !one ? 576 : 1152, pad = (b[i + 2] >> 1) & 1;
    return { rate, hertz, samples, length: layer === 1 ? (Math.floor(12000 * rate / hertz) + pad) * 4 : Math.floor(samples / 8 * 1000 * rate / hertz) + pad, side: one ? ((b[i + 3] >> 6) === 3 ? 17 : 32) : (b[i + 3] >> 6) === 3 ? 9 : 17 };
  }
  async function mp3(r, out) {
    let start = 0;
    for (let i = 0; i < 4; i++) { const h = await r.read(start, 10); if (ascii(h, 0, 3) !== 'ID3') break; const size = 10 + sync7(h, 6) + (h[5] & 16 ? 10 : 0); id3((await r.read(start, size)).slice(), out); start += size; }
    let end = r.size;
    const old = await r.read(r.size - 128, 128);
    if (old.length === 128 && ascii(old, 0, 3) === 'TAG') {
      end -= 128; const field = (a, n) => clean(decode(old.subarray(a, a + n), 0));
      set(out, 'title', field(3, 30)); set(out, 'artist', field(33, 30)); set(out, 'album', field(63, 30)); set(out, 'year', yearOf(field(93, 4))); if (!old[125] && old[126]) set(out, 'trackNo', old[126]);
    }
    const b = (await r.read(start, 131072)).slice();
    for (let i = 0; i < b.length - 4; i++) {
      const f = frame(b, i); if (!f || (i + f.length < b.length - 4 && !frame(b, i + f.length))) continue;
      const x = i + 4 + f.side, mark = ascii(b, x, 4), v = i + 36; let frames = 0;
      if ((mark === 'Xing' || mark === 'Info') && u32(b, x + 4) & 1) frames = u32(b, x + 8); else if (ascii(b, v, 4) === 'VBRI') frames = u32(b, v + 14);
      if (frames) out.duration = frames * f.samples / f.hertz;
      else { let bytes = 0, n = 0, p = i; for (let g; n < 400 && (g = frame(b, p)); n++) { bytes += g.length; p += g.length; } out.duration = (end - start - i) / (bytes / n) * f.samples / f.hertz; }
      break;
    }
    if (out.duration == null && out.length) out.duration = out.length;
  }
  async function aac(r, out) {
    const head = await r.read(0, 10), start = ascii(head, 0, 3) === 'ID3' ? 10 + sync7(head, 6) : 0;
    if (start) id3((await r.read(0, start)).slice(), out);
    const b = await r.read(start, 65536), hertz = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350][(b[2] >> 2) & 15]; let p = 0, n = 0;
    while (p + 7 <= b.length && b[p] === 255 && (b[p + 1] & 246) === 240) { const size = ((b[p + 3] & 3) << 11) | (b[p + 4] << 3) | (b[p + 5] >> 5); if (size < 7) break; p += size; n++; }
    if (n && hertz) out.duration = (r.size - start) / (p / n) * 1024 / hertz;
  }

  // ---------- FLAC, Ogg, Opus ----------
  function vorbis(b, out) {
    let p = 4 + u32(b, 0, true); const count = Math.min(u32(b, p, true), 2000), artists = []; p += 4;
    for (let i = 0; i < count && p + 4 <= b.length; i++) {
      const size = u32(b, p, true); p += 4; if (p + size > b.length) break;
      const at = b.subarray(p, p + Math.min(size, 40)).indexOf(61), field = at < 0 ? '' : ascii(b, p, at).toUpperCase(), raw = b.subarray(p + at + 1, p + size); p += size;
      if (field === 'METADATA_BLOCK_PICTURE') { try { picture(Uint8Array.from(atob(ascii(raw, 0, MAX_COVER)), c => c.charCodeAt(0)), out); } catch { /* not base64 */ } continue; }
      if (size > MB) continue;
      const value = text(raw);
      if (field === 'TITLE') set(out, 'title', clean(value)); else if (field === 'ARTIST') artists.push(clean(value)); else if (field === 'ALBUM') set(out, 'album', clean(value));
      else if (field === 'ALBUMARTIST') set(out, 'albumArtist', clean(value)); else if (field === 'DATE' || field === 'YEAR') set(out, 'year', yearOf(value)); else if (field === 'TRACKNUMBER') set(out, 'trackNo', number(value));
      else if (['LYRICS', 'SYNCEDLYRICS', 'UNSYNCEDLYRICS'].includes(field)) lyrics(out, value);
    }
    set(out, 'artist', clean(artists.filter(Boolean).join(', ')));
  }
  function picture(b, out) {
    let p = 8 + u32(b, 4); p += 4 + u32(b, p) + 16; const size = u32(b, p), found = p + 4 + size <= b.length ? image(b.subarray(p + 4, p + 4 + size)) : null;
    if (found && (!out.cover || u32(b, 0) === 3)) out.cover = found;
  }
  async function flac(r, out, start = 0) {
    let p = start + 4;
    for (let i = 0; i < 200 && p + 4 <= r.size; i++) {
      const h = await r.read(p, 4), size = u24(h, 1), type = h[0] & 127, last = h[0] & 128; p += 4;
      if (type === 0) { const b = await r.read(p, 34), hertz = (b[10] << 12) | (b[11] << 4) | (b[12] >> 4), samples = (b[13] & 15) * 4294967296 + u32(b, 14); if (hertz && samples) out.duration = samples / hertz; }
      if (type === 4) vorbis(await r.read(p, size), out);
      if (type === 6 && size < MAX_COVER) picture(await r.read(p, size), out);
      p += size; if (last) break;
    }
  }
  async function ogg(r, out) {
    let p = 0, packets = 0, hertz = 48000, skip = 0, parts = [], held = 0;
    for (let i = 0; i < 1500 && packets < 2 && held < MAX_TAG; i++) {
      const h = await r.read(p, 27); if (ascii(h, 0, 4) !== 'OggS') return;
      const lacing = (await r.read(p + 27, h[26])).slice(), size = lacing.reduce((a, b) => a + b, 0), body = (await r.read(p + 27 + lacing.length, size)).slice(); p += 27 + lacing.length + size;
      let from = 0, to = 0;
      for (const n of lacing) {
        to += n; if (n === 255) continue;
        parts.push(body.subarray(from, to)); held = 0; from = to;
        const b = new Uint8Array(parts.reduce((a, x) => a + x.length, 0)); let at = 0; for (const x of parts) { b.set(x, at); at += x.length; } parts = [];
        if (!packets++) { if (ascii(b, 1, 6) === 'vorbis') hertz = u32(b, 12, true) || hertz; else if (ascii(b, 0, 8) === 'OpusHead') skip = u16(b, 10, true); else return; }
        else { vorbis(b.subarray(ascii(b, 0, 8) === 'OpusTags' ? 8 : 7), out); break; }
      }
      if (packets < 2 && from < body.length) { parts.push(body.subarray(from)); held += body.length - from; }
    }
    const tail = await r.read(r.size - 65536, 65536);
    for (let i = tail.length - 27; i >= 0; i--) if (tail[i] === 79 && ascii(tail, i, 4) === 'OggS') { const samples = u32(tail, i + 6, true) + u32(tail, i + 10, true) * 4294967296; if (samples > skip && samples < 1e13) out.duration = (samples - skip) / hertz; break; }
  }

  // ---------- WAV ----------
  async function wav(r, out) {
    let p = 12, perSecond = 0;
    for (let i = 0; i < 500 && p + 8 <= r.size; i++) {
      const h = await r.read(p, 8), name = ascii(h, 0, 4), size = Math.min(u32(h, 4, true), r.size - p - 8); p += 8;
      if (name === 'fmt ') perSecond = u32(await r.read(p, 16), 8, true);
      else if (name === 'data' && perSecond) out.duration = size / perSecond;
      else if (name.toLowerCase() === 'id3 ') id3((await r.read(p, size)).slice(), out);
      else if (name === 'LIST' && size < MB) {
        const b = await r.read(p, size); if (ascii(b, 0, 4) !== 'INFO') { p += size + (size & 1); continue; }
        for (let q = 4; q + 8 <= b.length;) { const n = u32(b, q + 4, true), key = { INAM: 'title', IART: 'artist', IPRD: 'album', ICRD: 'year', ITRK: 'trackNo', IPRT: 'trackNo' }[ascii(b, q, 4)], raw = b.subarray(q + 8, q + 8 + n); if (key) { let v; try { v = new TextDecoder('utf-8', { fatal: true }).decode(raw); } catch { v = decode(raw, 0); } v = clean(v); set(out, key, key === 'year' ? yearOf(v) : key === 'trackNo' ? number(v) : v); } q += 8 + n + (n & 1); }
      }
      p += size + (size & 1);
    }
  }

  // ---------- MP4, M4A, MOV ----------
  async function* atoms(r, p, end) {
    for (let i = 0; i < 3000 && p + 8 <= end; i++) {
      const h = await r.read(p, 16); let size = u32(h, 0), head = 8; const name = ascii(h, 4, 4);
      if (size === 1) { size = u64(h, 8); head = 16; } else if (!size) size = end - p;
      if (size < head) return;
      yield { name, start: p + head, end: Math.min(end, p + size) }; p += size;
    }
  }
  async function mp4(r, out) {
    for await (const top of atoms(r, 0, r.size)) if (top.name === 'moov') {
      out.hasAudio = out.hasVideo = false; let scale = 0;
      for await (const a of atoms(r, top.start, top.end)) {
        if (a.name === 'mvhd') { const b = await r.read(a.start, 32), long = b[0] === 1, units = long ? u64(b, 24) : u32(b, 16); scale = u32(b, long ? 20 : 12); if (scale && units && units !== 0xffffffff) out.duration = units / scale; }
        else if (a.name === 'mvex') { for await (const m of atoms(r, a.start, a.end)) if (m.name === 'mehd' && scale && !out.duration) { const b = await r.read(m.start, 12); out.duration = (b[0] === 1 ? u64(b, 4) : u32(b, 4)) / scale; } }
        else if (a.name === 'trak') await track(r, a, out);
        else if (a.name === 'udta') for await (const m of atoms(r, a.start, a.end)) {
          if (m.name === 'meta') await meta(r, m, out);
          else if (m.name[0] === '\u00a9') { const b = await r.read(m.start, 2000), key = { nam: 'title', ART: 'artist', alb: 'album', day: 'year' }[m.name.slice(1)], v = clean(text(b.subarray(4, 4 + u16(b, 0)))); if (key) set(out, key, key === 'year' ? yearOf(v) : v); }
        }
      }
      return;
    }
  }
  async function track(r, trak, out) {
    let size = null, type = '';
    for await (const a of atoms(r, trak.start, trak.end)) {
      if (a.name === 'tkhd') { const b = await r.read(a.start, 96), m = b[0] === 1 ? 52 : 40, w = u32(b, m + 36) / 65536, h = u32(b, m + 40) / 65536; size = !u32(b, m) && !u32(b, m + 16) ? [h, w] : [w, h]; } // a phone video may be stored on its side
      if (a.name === 'mdia') for await (const m of atoms(r, a.start, a.end)) if (m.name === 'hdlr') type = ascii(await r.read(m.start, 12), 8, 4);
    }
    if (type === 'soun') out.hasAudio = true;
    if (type === 'vide') { out.hasVideo = true; if (size?.[0] && !out.width) [out.width, out.height] = size.map(Math.round); }
  }
  async function meta(r, a, out) {
    const start = a.start + (ascii(await r.read(a.start, 8), 4, 4) === 'hdlr' ? 0 : 4);
    for await (const list of atoms(r, start, a.end)) if (list.name === 'ilst') for await (const item of atoms(r, list.start, list.end)) for await (const d of atoms(r, item.start, item.end)) {
      if (d.name !== 'data') continue;
      const size = d.end - d.start - 8; if (size <= 0) continue;
      if (item.name === 'covr') { if (!out.cover && size < MAX_COVER) out.cover = image(await r.read(d.start + 8, size)); continue; }
      if (item.name === 'trkn') { set(out, 'trackNo', u16(await r.read(d.start + 8, 8), 2) || null); continue; }
      const key = { '\u00a9nam': 'title', '\u00a9ART': 'artist', aART: 'albumArtist', '\u00a9alb': 'album', '\u00a9day': 'year' }[item.name];
      if (key || item.name === '\u00a9lyr') { const v = text(await r.read(d.start + 8, Math.min(size, 100000))); if (!key) lyrics(out, v); else set(out, key, key === 'year' ? yearOf(v) : clean(v)); }
    }
  }

  // ---------- WebM ----------
  async function element(r, p) {
    const b = await r.read(p, 12); if (!b.length || !b[0]) return null;
    const a = Math.clz32(b[0]) - 23; if (a > 4) return null;
    let id = 0; for (let i = 0; i < a; i++) id = id * 256 + b[i];
    const n = Math.clz32(b[a]) - 23; if (!b[a] || n > 8) return null;
    let size = b[a] & (255 >> n), unknown = size === (255 >> n); for (let i = 1; i < n; i++) { size = size * 256 + b[a + i]; unknown &&= b[a + i] === 255; }
    return { id, start: p + a + n, size: unknown ? Infinity : size };
  }
  async function* elements(r, p, end) { for (let i = 0; i < 4000 && p < end; i++) { const e = await element(r, p); if (!e) return; e.end = Math.min(end, e.start + e.size); yield e; if (e.size === Infinity) return; p = e.start + e.size; } }
  async function webm(r, out) {
    const uint = async e => { let n = 0; for (const x of await r.read(e.start, Math.min(8, e.end - e.start))) n = n * 256 + x; return n; };
    const string = async e => clean(text(await r.read(e.start, Math.min(e.end - e.start, 100000))), 20000);
    for await (const top of elements(r, 0, r.size)) if (top.id === 0x18538067) for await (const a of elements(r, top.start, top.end)) {
      if (a.id === 0x1549a966) {
        let scale = 1e6, units = 0;
        for await (const e of elements(r, a.start, a.end)) { if (e.id === 0x2ad7b1) scale = await uint(e); if (e.id === 0x7ba9) set(out, 'title', await string(e)); if (e.id === 0x4489) { const b = await r.read(e.start, 8); units = e.size === 4 ? view(b).getFloat32(0) : e.size === 8 ? view(b).getFloat64(0) : 0; } }
        if (units > 0) out.duration = units * scale / 1e9;
      } else if (a.id === 0x1654ae6b) {
        out.hasAudio = out.hasVideo = false;
        for await (const t of elements(r, a.start, a.end)) for await (const e of elements(r, t.start, t.end)) {
          if (e.id === 0x83) { const type = await uint(e); if (type === 1) out.hasVideo = true; if (type === 2) out.hasAudio = true; }
          if (e.id === 0xe0) for await (const v of elements(r, e.start, e.end)) { if (v.id === 0xb0) set(out, 'width', await uint(v)); if (v.id === 0xba) set(out, 'height', await uint(v)); }
        }
      } else if (a.id === 0x1254c367) for await (const t of elements(r, a.start, a.end)) for await (const s of elements(r, t.start, t.end)) if (s.id === 0x67c8) {
        let name = '', value = null;
        for await (const e of elements(r, s.start, s.end)) { if (e.id === 0x45a3) name = String(await string(e)).toUpperCase(); if (e.id === 0x4487) value = await string(e); }
        const key = { TITLE: 'title', ARTIST: 'artist', ALBUM: 'album', DATE_RELEASED: 'year', DATE: 'year', PART_NUMBER: 'trackNo' }[name];
        if (key) set(out, key, key === 'year' ? yearOf(value) : key === 'trackNo' ? number(value) : value);
      }
    }
  }

  // source: a File, a Blob or a reader. → { title, artist, albumArtist, album, year, trackNo, duration, cover: { type, data }, lines, lyrics, hasAudio, hasVideo, width, height }
  async function read(source, name = source.name || '') {
    const out = {};
    try {
      const r = careful(source.read ? source : fromBlob(source)), ext = /\.([a-z0-9]+)$/i.exec(name)?.[1].toLowerCase();
      if (ext === 'lrc') {
        const words = await readText(r); const tag = k => clean(new RegExp(`\\[${k}:([^\\]\\n]{1,300})\\]`, 'i').exec(words)?.[1]);
        set(out, 'title', tag('ti')); set(out, 'artist', tag('ar')); set(out, 'album', tag('al')); out.lines = lrc(words); return out;
      }
      const h = (await r.read(0, 16)).slice(), mark = ascii(h, 0, 4);
      if (mark === 'RIFF' && ascii(h, 8, 4) === 'WAVE') await wav(r, out);
      else if (mark === 'fLaC') await flac(r, out);
      else if (mark === 'OggS') await ogg(r, out);
      else if (u32(h, 0) === 0x1a45dfa3) await webm(r, out);
      else if (['ftyp', 'moov', 'mdat', 'free', 'wide', 'skip'].includes(ascii(h, 4, 4))) await mp4(r, out);
      else if (mark.startsWith('ID3') || h[0] === 255) {
        const after = mark.startsWith('ID3') ? 10 + sync7(h, 6) : 0;
        if (after && ascii(await r.read(after, 4), 0, 4) === 'fLaC') { await flac(r, out, after); id3((await r.read(0, after)).slice(), out); }
        else if (ext === 'aac' || (!after && (h[1] & 246) === 240)) await aac(r, out);
        else await mp3(r, out);
      } else if (ext === 'mp3') await mp3(r, out);
    } catch { /* keep what was found */ }
    delete out.length;
    if (!(out.duration > 0 && out.duration < 1e6)) delete out.duration; else out.duration = Math.round(out.duration * 1000) / 1000;
    for (const k of ['width', 'height']) if (!(out[k] > 0 && out[k] < 100000)) delete out[k];
    return out;
  }
  async function readText(r) { const b = await r.read(0, MB); return b[0] === 255 && b[1] === 254 ? text(b.subarray(2), 'utf-16le') : text(b); }

  // The same bytes give the same text. Files over 64 MB are known by their size and seven slices.
  async function hash(source) {
    const subtle = (globalThis.crypto || (typeof require === 'function' && require('node:crypto').webcrypto))?.subtle; if (!subtle) return null;
    const r = source.read ? source : fromBlob(source), { size } = r; let bytes;
    if (size <= 64 * MB) bytes = await r.read(0, size);
    else {
      const label = new TextEncoder().encode('size ' + size); bytes = new Uint8Array(label.length + 7 * MB); bytes.set(label);
      for (let i = 0; i < 7; i++) { const at = Math.floor((size - MB) * i / 6); bytes.set(await r.read(at, at + MB), label.length + i * MB); }
    }
    return (size <= 64 * MB ? '' : 'part-') + [...new Uint8Array(await subtle.digest('SHA-256', bytes))].map(b => b.toString(16).padStart(2, '0')).join('');
  }

  AG.tags = { read, hash, lrc, fromBlob, fromFile };
  if (typeof module !== 'undefined') module.exports = AG.tags;
})(typeof window !== 'undefined' ? window : globalThis);
