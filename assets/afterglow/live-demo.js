// Words written for the five Afterglow demo songs. The songs are instrumental; these are ours to show.
// Midnight Drive is set word by word on its own beat (86 a minute, the first beat at 0.499 s). The others are short poems, spread evenly.
(root => {
  const AG = root.AG = root.AG || {}, BEAT = 60 / 86, at = b => Math.round((.499 + b * BEAT) * 1000) / 1000;
  // word|beat. The last number is where the phrase ends. A line without beats arrives as one phrase.
  const drive = `Low|8 light|9 on|10 the|10.5 dashboard|11 >12.5
Empty|13 road|14 ahead|14.75 >15.6
We|16 own|17 the|18.5 night|19 >22
Windows|23 down|24 >25
every|26 color|27 running|28 >29
Faster|29.5 >30.3
faster|30.75 >31.6
We|32 own|33 the|34.5 night|35 >38
Hold|39 the|40 silence|40.5 like|42 a|42.5 promise|43 >45.5
Red|46 lights|47 >48.4
turn|48.5 to|49.25 rubies|49.75 in|51 the|51.25 mirror|51.5 >53
Every|54 road|54.5 we|55 never|55.5 took|56 is|56.75 burning|57 gold|58 behind|59 us|59.75 now|60 and|61 calling|61.5 out|62.25 our|62.75 names|63 >64.5
Run|65 >65.6
run|66 through|66.5 the|67 rain|67.25 >68
run|68.25 through|68.75 the|69.25 fire|69.5 >70.6
We|71 own|72 the|73.5 night|74 >76.6
Nothing|77 left|78 but|78.75 velvet|79 and|80 thunder|80.5 >82.4
Stay|83 >85.4
86 until the morning finds us >90`;
  const lines = drive.split('\n').map(row => { const end = +row.split('>')[1], words = row.split('>')[0].trim().split(' '); if (!words[0].includes('|')) return { time: at(+words[0]), text: words.slice(1).join(' ') };
    const list = words.map((w, i) => { const [text, beat] = w.split('|'); return { time: at(+beat), text: i === words.length - 1 ? text : text + ' ' }; }); return { time: list[0].time, text: list.map(w => w.text).join(''), end: at(end), words: list }; });
  const poems = [null,
    ['The water caught fire', 'A long gold line to the shore', 'I held my breath', 'And let the summer in', 'The tide took the rest'],
    ['A blue hush on the lake', 'Even the pines stood still', 'I watched the moon rise twice', 'Once above the ridge', 'Once beneath my feet'],
    ['One more stop before the dawn', 'A hum beneath the pink lights', 'An old map in the glovebox', 'No ink where we were going', 'So we drove'],
    ['Rain drew rivers on the glass', 'A hundred little races', 'Every town a passing glow', 'I missed my stop again', 'Just to hear the rain']];
  const NAMES = ['midnight-drive', 'solar-flare', 'blue-hour', 'last-exit', 'soft-static'];
  // demoWords(scene or name, seconds) => timed lines
  AG.demoWords = (which, duration) => { const n = typeof which === 'number' ? which : NAMES.indexOf(which); return n === 0 ? lines : poems[n] ? poems[n].map((text, i, all) => ({ text, time: Math.round((2 + i * (duration - 4) / all.length) * 100) / 100 })) : null; };
  if (typeof module !== 'undefined') module.exports = AG.demoWords;
})(typeof window !== 'undefined' ? window : globalThis);
