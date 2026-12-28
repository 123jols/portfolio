// Timed lyrics: LRC and enhanced LRC in, lines out. Used by the player, Admin and Joelito OS. Times are only ever read, never guessed.
(root => {
  const AG = root.AG = root.AG || {};
  const seconds = mark => { const m = /(\d+):(\d+(?:[.:]\d+)?)/.exec(mark); return m ? +m[1] * 60 + +m[2].replace(':', '.') : null; };

  // => [{ time, text, end?, words?: [{ time, text }] }]. `words` only where the file times each word.
  function parse(source) {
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
