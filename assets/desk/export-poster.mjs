// Re-renders the still images from the live 3D scene. Run after changing the scene, or VIEWS and PLACES in desk.js:
//   python -m http.server 4173      (in the project folder)
//   npm i --no-save playwright sharp && npx playwright install chromium && node assets/desk/export-poster.mjs
import { chromium } from 'playwright';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
const out = f => fileURLToPath(new URL(f, process.env.OUT || import.meta.url));
const site = process.env.URL || 'http://localhost:4173/';
const b = await chromium.launch({ channel: 'chromium', args: ['--ignore-gpu-blocklist', '--enable-gpu', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])] });
async function open(viewport, dpr = 1) {
  const p = await (await b.newContext({ viewport, deviceScaleFactor: dpr })).newPage();
  await p.route('**/api.github.com/**', r => r.fulfill({ json: [] }));
  await p.addInitScript(() => localStorage.setItem('osQuality', 'high'));
  await p.goto(site + 'index.html');
  await p.waitForFunction(() => window.__desk?.info.mode === 'webgl', null, { timeout: 60000 });
  return p;
}
const save = (img, w, f, q) => sharp(img).resize(w).webp({ quality: q, effort: 6 }).toFile(out(f));
for (const [view, viewport, w, h, sizes, extra] of [['land', { width: 1600, height: 900 }, 2560, 1440, [[2560, 88], [1600, 90]], 1920], ['port', { width: 500, height: 1000 }, 1100, 2200, [[1100, 86], [600, 90]], 900]]) {
  const p = await open(viewport), shot = async (...a) => Buffer.from((await p.evaluate(a => window.__desk.shot(...a), [w, h, view, ...a])).split(',')[1], 'base64');
  const day = await shot(); for (const [s, q] of sizes) await save(day, s, `poster-${view}-${s}.webp`, q);
  await save(await shot('inside'), extra, `poster-${view}-pc.webp`, 86);
  await p.evaluate(() => window.__desk.setLamp(false)); await save(await shot(), extra, `poster-${view}-off.webp`, 86);
  await p.close();
}
if (!process.env.OUT) { // the picture shown when the link is shared
  const p = await open({ width: 1200, height: 630 }, 2); await p.waitForTimeout(6000); await p.addStyleTag({ content: '.desk-ui{display:none!important}' });
  await sharp(await p.screenshot()).resize(1200).jpeg({ quality: 88, mozjpeg: true }).toFile(out('../og-desk.jpg')); await p.close();
}
await b.close();
console.log('Posters written.');
