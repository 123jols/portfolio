// Afterglow and Joelito OS share the same player, library, lyrics and music discovery code. The originals live in the Afterglow repository.
// node scripts/sync-afterglow.mjs [folder]          copy them here
// node scripts/sync-afterglow.mjs [folder] --check  only say whether they still match
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync, unlinkSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = join(dirname(fileURLToPath(import.meta.url)), '..'), args = process.argv.slice(2), check = args.includes('--check');
const from = args.find(a => !a.startsWith('--')) || join(here, '..', 'afterglow'), files = [...['player.js', 'library.js', 'match.js', 'tags.js', 'lyrics.js'].map(n => ['js/' + n, 'assets/afterglow/' + n]), ['js/quick.js', 'assets/afterglow/quick.js'], ['js/search.js', 'assets/afterglow/search.js'], ['js/open-catalog.js', 'assets/afterglow/open-catalog.js'], ['js/open-music.js', 'assets/afterglow/open-music.js'], ['js/providers.js', 'assets/afterglow/providers.js'], ['js/open-lyrics.js', 'assets/afterglow/open-lyrics.js'], ['js/song-words.js', 'assets/afterglow/song-words.js'], ...['live-plan.js', 'live-back.js', 'live.js', 'live-view.js', 'live-demo.js'].map(n => ['js/' + n, 'assets/afterglow/' + n]), ['css/live.css', 'assets/afterglow/live.css'], ['js/afterglow-api.js', 'assets/afterglow/discover.js'], ['afterglow-proxy.cjs', 'api/_proxy.cjs']];
const read = path => existsSync(path) ? readFileSync(path, 'utf8').replace(/\r\n/g, '\n') : null; let off = 0;
for (const [name, place] of files) {
  const text = read(join(from, name)), to = join(here, place);
  if (text === null) { console.error('Not found: ' + join(from, name)); process.exit(1); }
  if (text === read(to)) continue; off++; if (!check) writeFileSync(to, text); console.log((check ? 'differs  ' : 'copied   ') + name);
}
// Covers of the openly licensed songs: exactly the ones the catalog names.
const covers = join(here, 'assets/afterglow/open'), wanted = new Set([...read(join(from, 'js/open-catalog.js')).matchAll(/assets\/open-([\w-]+\.webp)/g)].map(m => m[1])); mkdirSync(covers, { recursive: true });
for (const n of wanted) {
  const cover = join(from, 'assets', 'open-' + n), to = join(covers, n); if (!existsSync(cover)) { console.error('Cover not found: ' + cover); process.exit(1); }
  const a = readFileSync(cover); if (existsSync(to) && readFileSync(to).equals(a)) continue; off++; if (!check) writeFileSync(to, a); console.log((check ? 'differs  ' : 'copied   ') + n);
}
for (const n of readdirSync(covers).filter(n => !wanted.has(n))) { off++; if (!check) unlinkSync(join(covers, n)); console.log((check ? 'unused   ' : 'removed  ') + n); }
// The lettering and the theme pictures of Live Lyrics, with the licence of the fonts.
const own = join(here, 'assets/afterglow/live'), kit = readdirSync(join(from, 'assets')).filter(n => /^(archivo|bodoni|bodoni-italic|serif|serif-italic|dm)\.woff2$|^live-[\w-]+\.webp$/.test(n)).map(n => [join(from, 'assets', n), n]); mkdirSync(own, { recursive: true }); kit.push([join(from, 'OFL.txt'), 'OFL.txt']);
for (const [path, n] of kit) { const a = readFileSync(path), to = join(own, n); if (existsSync(to) && readFileSync(to).equals(a)) continue; off++; if (!check) writeFileSync(to, a); console.log((check ? 'differs  ' : 'copied   ') + n); }
console.log(off ? '' : 'All shared files match.'); if (check && off) process.exit(1);
