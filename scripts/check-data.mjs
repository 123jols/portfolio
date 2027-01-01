// Checks assets/data/*.js and the files they point to. Run from anywhere: node scripts/check-data.mjs
// No packages needed. Exits with 1 when something must be fixed.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const exists = f => fs.existsSync(path.join(root, f));
const errors = [], notes = [];
const need = (ok, msg) => { if (!ok) errors.push(msg); };

// Projects that may have no image, and why. Empty means every project needs one.
const NO_IMAGE = {};

const STATUS = ['In development', 'Live', 'Prototype', 'Complete'];
const TYPES = ['personal', 'capstone', 'internship', 'school'];
const KINDS = ['desktop', 'phone', 'art'];

const box = { Intl, Date }; box.window = box;
vm.createContext(box);
for (const f of ['assets/data/projects.js', 'assets/data/films.js', 'assets/data/tools.js', 'assets/data/activity.js', 'assets/data/music.js']) {
  const code = read(f);
  need(!/SKELETON|placeholder/i.test(code), `${f}: still has a skeleton or placeholder marker`);
  vm.runInContext(code, box, { filename: f });
}
const { projects, collections, experience, person } = box.PORTFOLIO;
const tools = box.TOOLS.categories.flatMap(c => c.tools);
const names = new Set(tools.map(t => t.name)), groups = new Set(collections.map(c => c.id));

// width and height from a WebP header
function size(file) {
  const b = fs.readFileSync(path.join(root, file)), type = b.toString('latin1', 12, 16);
  if (type === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (type === 'VP8L') { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]; }
  return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
}

for (const key of ['id', 'slug', 'name']) {
  const seen = projects.map(p => p[key]);
  seen.filter((v, i) => seen.indexOf(v) !== i).forEach(v => errors.push(`two projects share the ${key} "${v}"`));
}
const order = projects.map(p => p.featured).filter(Boolean).sort((a, b) => a - b);
need(order.every((n, i) => n === i + 1), `featured numbers must run 1, 2, 3… and are ${order}`);

for (const p of projects) {
  const at = m => `${p.name}: ${m}`;
  for (const k of ['id', 'name', 'slug', 'description', 'category', 'role']) need(typeof p[k] === 'string' && p[k], at(`${k} is missing`));
  need(/^p-[a-z0-9-]+$/.test(p.id), at('id must look like p-name'));
  need(/^[a-z0-9-]+$/.test(p.slug), at('slug must be lowercase words joined by -'));
  need(Array.isArray(p.longDescription) && p.longDescription.length, at('longDescription needs a paragraph'));
  need(p.status === null || STATUS.includes(p.status), at(`unknown status "${p.status}"`));
  need(TYPES.includes(p.projectType), at(`unknown projectType "${p.projectType}"`));
  need(['public', 'private'].includes(p.visibility), at('visibility must be public or private'));
  need(p.visibility === 'public' || !p.githubUrl, at('a private project must not link to a repository'));
  need(p.visibility === 'private' || p.githubUrl, at('a public project needs its githubUrl'));
  need(!p.demoUrl === !p.demoLabel, at('demoUrl and demoLabel go together'));
  for (const u of [p.githubUrl, p.demoUrl]) need(!u || /^https:\/\//.test(u), at(`bad address ${u}`));
  need(p.updatedAt === null || !isNaN(new Date(p.updatedAt)), at('updatedAt must be a date or null'));
  need(!p.focus || p.updatedAt, at('focus needs an updatedAt'));
  p.collections.forEach(c => need(groups.has(c), at(`unknown collection "${c}"`)));
  p.technologies.forEach(t => need(names.has(t), at(`"${t}" is not in tools.js`)));
  for (const k of ['bg', 'ink', 'accent']) need(/^#[0-9A-F]{6}$/i.test(p.tone?.[k]), at(`tone.${k} must be a hex colour`));

  if (!p.screenshots.length) {
    if (NO_IMAGE[p.slug]) notes.push(at(`no image, because ${NO_IMAGE[p.slug]}`)); else errors.push(at('has no screenshots'));
  } else need(p.coverImage, at('coverImage is missing'));
  for (const s of p.screenshots) {
    need(KINDS.includes(s.kind), at(`${s.src}: unknown kind "${s.kind}"`));
    need(s.alt, at(`${s.src}: alt text is missing`));
    for (const f of [s.src, s.small]) need(exists(f), at(`${f} does not exist`));
    if (exists(s.src)) { const [w, h] = size(s.src); need(w === s.w && h === s.h, at(`${s.src} is ${w}×${h}, the data says ${s.w}×${s.h}`)); }
  }
}

const used = new Set(projects.flatMap(p => p.screenshots.flatMap(s => [s.src, s.small])));
if (exists('assets/work')) for (const d of fs.readdirSync(path.join(root, 'assets/work'))) for (const f of fs.readdirSync(path.join(root, 'assets/work', d))) {
  if (!used.has(`assets/work/${d}/${f}`)) notes.push(`assets/work/${d}/${f} is not used`);
}
tools.forEach(t => need(exists(t.icon), `${t.name}: ${t.icon} does not exist`));
need(names.size === tools.length, 'two tools share a name');
experience.flatMap(e => e.projects).forEach(s => need(projects.some(p => p.slug === s), `experience links to unknown project "${s}"`));
need(exists(person.photo), `${person.photo} does not exist`);
need(!person.resumeUrl || exists(person.resumeUrl), `${person.resumeUrl} does not exist`);

for (const f of box.JoelitoFilms.published) {
  const at = m => `film ${f.id}: ${m}`;
  for (const k of ['title', 'genre', 'description', 'year', 'duration', 'resolution', 'fps', 'dateAdded']) need(f[k], at(`${k} is missing`));
  for (const x of [f.videoUrl, f.preview, f.poster, f.thumb, f.sprite, f.captions, ...f.stills, ...(f.tall ? [f.tall.videoUrl, f.tall.poster, f.tall.thumb, f.tall.sprite] : [])]) need(!x || /^https?:/.test(x) || exists(x), at(`${x} does not exist`));
  need(!f.project || projects.some(p => p.slug === f.project), at(`unknown project "${f.project}"`));
}

const { tracks, playlists, featured, projects: soundtracks } = box.MUSIC, songs = new Set(tracks.map(t => t.id)), lists = new Set(playlists.map(p => p.id));
need(songs.size === tracks.length, 'two songs share an id');
for (const t of tracks) {
  const at = m => `song ${t.id}: ${m}`;
  for (const k of ['title', 'artist', 'duration', 'audio']) need(t[k], at(`${k} is missing`));
  for (const x of [t.audio, t.video, t.canvas, t.art]) need(!x || (/^assets\/os\/music\/[\w.-]+$/.test(x) && exists(x)), at(`${x} does not exist in assets/os/music`));
  need(!t.lines || t.lines.every((l, i) => Number.isFinite(l.time) && (!i || l.time >= t.lines[i - 1].time)), at('lines must have rising times'));
}
for (const p of playlists) p.tracks.forEach(id => need(songs.has(id), `playlist ${p.id}: unknown song "${id}"`));
need(!featured || lists.has(featured), `unknown featured playlist "${featured}"`);
for (const [slug, id] of Object.entries(soundtracks)) { need(projects.some(p => p.slug === slug), `soundtrack for unknown project "${slug}"`); need(songs.has(id) || lists.has(id), `soundtrack "${id}" does not exist`); }

const alone = tools.filter(t => !box.TOOLS.usedIn(t.name).length).map(t => t.name);
if (alone.length) notes.push(`tools with no project linked: ${alone.join(', ')}`);
const work = box.ACTIVITY.build();
notes.push(`${work.heading}, ${work.label}: ${work.items.map(i => `${i.day} ${i.project.name}`).join(', ')}`);

console.log(`${projects.length} projects, ${projects.reduce((n, p) => n + p.screenshots.length, 0)} screenshots, ${tools.length} tools, ${box.JoelitoFilms.published.length} films, ${tracks.length} songs`);
notes.forEach(n => console.log('note  ' + n));
errors.forEach(e => console.log('FAIL  ' + e));
console.log(errors.length ? `${errors.length} to fix` : 'All checks passed');
process.exitCode = errors.length ? 1 : 0;
