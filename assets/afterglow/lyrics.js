// Timed lyrics: LRC, enhanced LRC, SRT, WebVTT and JSON with word times in, lines out. Used by the player, Admin and Joelito OS. Times are only ever read, never guessed.
(root => {
  const AG = root.AG = root.AG || {};
  const seconds = mark => { const m = /(\d+):(\d+(?:[.:]\d+)?)/.exec(mark); return m ? +m[1] * 60 + +m[2].replace(':', '.') : null; };

  // Subtitle files (.srt, .vtt): one block for each line. WebVTT may also say when each word starts: <00:00:12.300>.
  const long = mark => { const m = /(?:(\d+):)?(\d+):(\d+)[.,](\d+)/.exec(mark); return m ? Math.round(((+m[1] || 0) * 3600 + +m[2] * 60 + +m[3] + +('0.' + m[4])) * 1000) / 1000 : null; };
  const clean = v => v.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/\{\\[^}]*\}/g, '').replace(/\s+/g, ' ');
  function fromCues(source) {
    const lines = [];
    for (const block of source.split(/\r?\n[ \t]*\r?\n/)) {
      const rows = block.split(/\r?\n/), n = rows.findIndex(r => r.includes('-->')); if (n < 0) continue; const [from, to] = rows[n].split('-->'), time = long(from), end = long(to), body = rows.slice(n + 1).join(' ').trim(); if (time === null || !body) continue;
      const line = { time, text: clean(body).trim() }; if (end !== null && end > time) line.end = end; if (!line.text) continue;
      if (/<(?:\d+:)?\d+:\d+\.\d+>/.test(body)) { const words = []; let at = time; for (const part of body.split(/(<(?:\d+:)?\d+:\d+\.\d+>)/)) { if (/^<[\d:.]+>$/.test(part)) { at = long(part); continue; } const t = clean(part); if (t.trim()) words.push({ time: at, text: t.replace(/^\s+/, '') }); } if (words.length > 1) { words.forEach((w, i) => { w.text = i === words.length - 1 ? w.text.trimEnd() : w.text; }); line.words = words; } }
      lines.push(line);
    }
    return lines.sort((a, b) => a.time - b.time);
  }
  // JSON: a list of lines, or { lines: [...] } / { segments: [...] }. Only times that are written down are used; names ending in Ms are milliseconds.
  function fromJson(source) {
    let data; try { data = JSON.parse(source); } catch { return null; } const list = Array.isArray(data) ? data : data.lines || data.segments || data.lyrics; if (!Array.isArray(list)) return null;
    const num = (o, names) => { for (const n of names) { const ms = o[n + 'Ms'] ?? (n === 'start' ? o.startTimeMs : n === 'end' ? o.endTimeMs : undefined); if (ms != null && ms !== '' && isFinite(ms)) return Math.round(+ms) / 1000; if (o[n] != null && o[n] !== '' && isFinite(o[n])) return Math.round(+o[n] * 1000) / 1000; } return null; }, words = o => o.text ?? o.word ?? o.line ?? o.punctuated_word ?? '';
    return list.map(o => {
      if (!o || typeof o !== 'object') return null; const w = Array.isArray(o.words) ? o.words.map(x => ({ time: num(x, ['time', 'start']), text: String(words(x)).trim() })).filter(x => x.text) : [], time = num(o, ['time', 'start']) ?? w[0]?.time ?? null, text = (typeof o.words === 'string' ? o.words : String(words(o)) || w.map(x => x.text).join(' ')).replace(/\s+/g, ' ').trim(); if (time === null) return null;
      const line = { time, text }, end = num(o, ['end']); if (end !== null && end > time) line.end = end; if (w.length && w.every(x => x.time !== null)) line.words = w.map((x, i) => ({ time: x.time, text: i === w.length - 1 ? x.text : x.text + ' ' })); return line;
    }).filter(Boolean).sort((a, b) => a.time - b.time);
  }

  // => [{ time, text, end?, words?: [{ time, text }] }]. `words` only where the file times each word.
  function parse(source) {
    const text = String(source).replace(/^\uFEFF/, '').trim(); if (/^[[{]\s*["{[\]}]/.test(text)) { const l = fromJson(text); if (l) return l; } if (/^WEBVTT/.test(text) || /^\s*(?:\d+:)?\d+:\d+[.,]\d+\s*-->/m.test(text)) return fromCues(text);
    const lines = [], shift = +(/\[offset:\s*([+-]?\d+)\s*\]/i.exec(source)?.[1] || 0) / 1000, at = value => Math.max(0, Math.round((value - shift) * 1000) / 1000);
    for (const row of String(source).replace(/^\uFEFF/, '').split(/\r?\n/)) {
      const marks = [...row.matchAll(/\[(\d+:\d+(?:[.:]\d+)?)\]/g)].map(m => seconds(m[1])); if (!marks.length) continue;
      const body = row.replace(/\[[^\]]*\]/g, '').trim(), words = []; let end = null;
      if (/<\d+:\d+/.test(body)) {
        for (const m of body.matchAll(/<(\d+:\d+(?:[.:]\d+)?)>([^<]*)/g)) { if (m[2].trim()) words.push({ time: seconds(m[1]), text: m[2] }); else end = seconds(m[1]); }
        const lead = body.slice(0, body.indexOf('<')).trim(); if (lead && words.length) words.unshift({ time: marks[0], text: lead + ' ' });
      }
      const text = body.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
      for (const mark of marks) {
        const by = mark - marks[0], line = { time: at(mark), text };
        if (words.length) { line.words = words.map((word, i) => ({ time: at(word.time + by), text: i === words.length - 1 ? word.text.trimEnd() : word.text })); if (end !== null) line.end = at(end + by); }
        lines.push(line);
      }
    }
    return lines.sort((a, b) => a.time - b.time);
  }
  const stamp = time => `${String(Math.floor(time / 60)).padStart(2, '0')}:${(time % 60).toFixed(2).padStart(5, '0')}`;
  const format = lines => lines.map(line => `[${stamp(line.time)}]` + (line.words ? line.words.map(word => `<${stamp(word.time)}>${word.text}`).join('') + (line.end ? `<${stamp(line.end)}>` : '') : line.text)).join('\n') + '\n';
  // Where the song is: the line (-1 before the first), the word in it, and how far that word has been sung (0 to 1).
  function find(lines, time) {
    let line = -1, low = 0, high = lines.length - 1; while (low <= high) { const mid = low + high >> 1; if (lines[mid].time <= time) { line = mid; low = mid + 1; } else high = mid - 1; }
    const words = lines[line]?.words; if (!words) return { line, word: -1, part: 0 };
    let word = -1; while (word + 1 < words.length && words[word + 1].time <= time) word++;
    const from = words[word]?.time ?? 0, to = words[word + 1]?.time ?? lines[line].end ?? Math.min(from + .6, lines[line + 1]?.time ?? from + .6);
    return { line, word, part: word < 0 ? 0 : Math.min(1, (time - from) / Math.max(.05, to - from)) };
  }
  AG.lyrics = { parse, format, find };
  if (typeof module !== 'undefined') module.exports = AG.lyrics;
})(typeof window !== 'undefined' ? window : globalThis);
