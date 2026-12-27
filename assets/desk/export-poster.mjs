// Re-renders the still images from the live 3D scene. Run after changing assets/desk3d.js or VIEWS in desk.js:
//   python -m http.server 4173      (in the project folder)
//   npm i --no-save playwright sharp && node assets/desk/export-poster.mjs
import { chromium } from 'playwright';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
const out = f => fileURLToPath(new URL(f, process.env.OUT || import.meta.url));
const b = await chromium.launch({ channel: 'chromium', args: ['--ignore-gpu-blocklist', '--enable-gpu', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])] });
async function render(viewport, w, h, view) {
  const p = await (await b.newContext({ viewport })).newPage();
  await p.addInitScript(() => localStorage.setItem('osQuality', 'high'));
  await p.goto((process.env.URL || 'http://localhost:4173/') + 'index.html');
  await p.waitForFunction(() => window.__desk?.info.mode === 'webgl', null, { timeout: 45000 });
  const d = await p.evaluate(a => window.__desk.shot(...a), [w, h, view]);
  await p.close();
  return Buffer.from(d.split(',')[1], 'base64');
}
const [land, port] = await Promise.all([render({ width: 1600, height: 900 }, 2560, 1440, 'land'), render({ width: 500, height: 1000 }, 1100, 2200, 'port')]);
const save = (img, w, f, q) => sharp(img).resize(w).webp({ quality: q, effort: 6 }).toFile(out(f));
await Promise.all([
  save(land, 2560, 'poster-land-2560.webp', 90), save(land, 1600, 'poster-land-1600.webp', 92),
  save(port, 1100, 'poster-port-1100.webp', 90), save(port, 600, 'poster-port-600.webp', 92)
]);
await b.close();
console.log('Posters written.');
