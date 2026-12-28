// Afterglow and Joelito OS share the same player, library, lyrics and music discovery code. The originals live in the Afterglow repository.
// node scripts/sync-afterglow.mjs [folder]          copy them here
// node scripts/sync-afterglow.mjs [folder] --check  only say whether they still match
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = join(dirname(fileURLToPath(import.meta.url)), '..'), args = process.argv.slice(2), check = args.includes('--check');
const from = args.find(a => !a.startsWith('--')) || join(here, '..', 'afterglow'), files = [...['player.js', 'library.js', 'match.js', 'tags.js', 'lyrics.js'].map(n => ['js/' + n, 'assets/afterglow/' + n]), ['js/afterglow-api.js', 'assets/afterglow/discover.js'], ['afterglow-proxy.cjs', 'api/_proxy.cjs']];
const read = path => existsSync(path) ? readFileSync(path, 'utf8').replace(/\r\n/g, '\n') : null; let off = 0;
for (const [name, place] of files) {
  const text = read(join(from, name)), to = join(here, place);
  if (text === null) { console.error('Not found: ' + join(from, name)); process.exit(1); }
  if (text === read(to)) continue; off++; if (!check) writeFileSync(to, text); console.log((check ? 'differs  ' : 'copied   ') + name);
}
console.log(off ? '' : 'All shared files match.'); if (check && off) process.exit(1);
