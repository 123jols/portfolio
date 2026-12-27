// The WebGL desk. Loaded by assets/desk/desk.js, which owns the framing, the poster, where things stand and all input.
// The live OS (#screen) is real HTML pinned onto the monitor with a CSS matrix3d on every frame. Notes: docs/DESK.md.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { makeKit, rest, DY, CRIMSON, WARM, COOL, HALF } from './desk/kit.js';
import { buildTower } from './desk/tower.js';
import * as props from './desk/props.js';

const url = f => new URL('desk/' + f, import.meta.url).href;
const LEVELS = {
  // px: how many million pixels Automatic draws at most, so that a 4K monitor does not cost four times as much
  low: { dpr: 1, px: 1.2, shadow: 1024 },
  medium: { dpr: 1.25, px: 1.9, shadow: 2048 },
  high: { dpr: 1.5, px: 2.6, shadow: 2048, bloom: true },
  ultra: { dpr: 2, px: 9, shadow: 4096, bloom: true, ao: true }
};

export async function create(host) {
  const { stage, MON, VIEWS, PLACES } = host;
  const stop = () => { if (host.cancelled()) throw new Error('cancelled'); };

  // ---------- renderer ----------
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  const gl = renderer.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '';
  if (/swiftshader|llvmpipe|software|basic render/i.test(gpu) && host.quality === 'auto') { renderer.dispose(); renderer.forceContextLoss(); throw new Error('software renderer'); }
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false; // nothing that casts a visible shadow moves
  renderer.debug.checkShaderErrors = false; // asking for shader logs makes the browser wait for the compiler
  const canvas = renderer.domElement;
  const aniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d0b0a);
  const camera = new THREE.PerspectiveCamera(31, 1, .05, 12);

  // Compiles in the background, exactly as it will be drawn: into a buffer (target) or onto the canvas.
  const dummy = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  const compile = async (root, target, tone = renderer.toneMapping, into = null) => { const was = renderer.toneMapping; renderer.toneMapping = tone; renderer.setRenderTarget(target); const p = renderer.compileAsync(root, camera, into); renderer.setRenderTarget(null); renderer.toneMapping = was; await rest(); return p; };
  const quads = list => { const g = new THREE.Group(), q = new THREE.PlaneGeometry(); list.forEach(m => m && g.add(new THREE.Mesh(q, m))); return g; };
  await rest(); // creating the context is one long step of its own

  // ---------- assets ----------
  const il = new THREE.ImageBitmapLoader(); il.setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); // decoded off the main thread
  const image = async u => { const t = new THREE.Texture(await il.loadAsync(u)); t.flipY = false; t.needsUpdate = true; return t; };
  const map = async (f, rx, ry, srgb) => {
    const t = await image(url('tex/' + f + '.webp'));
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = aniso;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const loader = new GLTFLoader(), model = f => loader.loadAsync(url('models/' + f)).then(g => g.scene);
  const [wood, woodR, woodN, wall, wallN, felt, feltN, picture, lamp, plant, cine, mark] = await Promise.all([
    map('wood', 1, 1, true), map('wood-r', 1, 1), map('wood-n', 1, 1), map('wall', 3, 1.5, true), map('wall-n', 3, 1.5), map('felt', 5, 2, true), map('felt-n', 5, 2),
    image(new URL('me.webp', import.meta.url).href), model('lamp.glb'), model('plant.glb'), model('cine.glb'),
    fetch(new URL('wordmark.svg', import.meta.url)).then(r => r.text()),
    document.fonts.load('600 40px "Instrument Sans"').catch(() => { })
  ]);
  picture.colorSpace = THREE.SRGBColorSpace; picture.anisotropy = aniso;
  { const a = picture.image.width / picture.image.height, k = .8 / a; k < 1 ? (picture.repeat.x = k, picture.offset.x = (1 - k) / 2) : (picture.repeat.y = 1 / k, picture.offset.y = (1 - 1 / k) / 2); } // crop to 4:5
  stop();
  const K = makeKit({ scene, aniso, tex: { wood, woodR, woodN } }), { add, rbox, cyl, tube, std, lit, group, blob, paint, crease, M, rnd } = K;

  // ---------- light that surfaces reflect: a dim room with a lamp, a window and the monitor ----------
  {
    const env = new THREE.Scene(), box = (w, h, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
    env.background = new THREE.Color(0x1b1714).multiplyScalar(.55);
    box(3.2, 2.2, -5, 3.4, 1.5, 0xffb878, 5); box(1.6, 4, 5.5, 2.2, 4, 0x9fb9e6, 3.4); box(7, .5, 0, 5.4, 2.5, 0xffe9d0, 1.6); box(9, 9, 0, -5, 0, 0x2a1a10, .5); box(.5, 3, -3.4, 1, 5, 0xffe0c0, 1.3);
    const pm = new THREE.PMREMGenerator(renderer);
    pm._setSize(256); pm._allocateTargets().dispose(); // so that its shaders can be compiled ahead
    await Promise.all([compile(env, dummy, THREE.NoToneMapping), compile(quads([pm._blurMaterial, new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthTest: false, depthWrite: false })]), dummy, THREE.NoToneMapping)]);
    scene.environment = pm.fromScene(env, .03).texture; pm.dispose();
  }
  await rest(); stop();

  // ---------- room ----------
  const uvBox = (g, x, y, sx, sy, turn) => { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const a = p.getX(i) + p.getZ(i), b = p.getY(i); uv.setXY(i, x + (turn ? b : a) * sx, y + (turn ? a : b) * sy); } return g; }; // lay the grain along a part, at real scale
  add(new THREE.PlaneGeometry(7, 3.4), std(0xa59a90, .95, 0, { map: wall, normalMap: wallN, normalScale: new THREE.Vector2(1.6, 1.6) }), 0, 1.7, -.78, false);
  { const f = new THREE.PlaneGeometry(4, 2.4), uv = f.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 2); add(f, K.wood(0x5d5047, .7), 0, 0, .4, false).rotation.x = -HALF; }
  // right: walnut slats over a dark backing
  group(0, 0, -.78); const SX = .56;
  add(new THREE.PlaneGeometry(1.7, 2.6), std(0x0d0a09, .95), SX + .85, 1.3, .002, false);
  { const list = []; for (let i = 0; i < 42; i++) list.push(uvBox(rbox(.024, 2.6, .02, .0022, 1), rnd(), rnd() * 3, 1.4, .55, true).translate(SX + .012 + i * .0385, 1.3, .012)); add(mergeGeometries(list), K.wood(0x6f6055, .74)); await rest(); }
  add(rbox(.012, 2.6, .034, .002), M.coat, SX - .012, 1.3, .016);
  // left: a shoji screen with night outside and the shadow of leaves on the paper
  group(0, 0, -.78); const SH = -1.06;
  const washi = paint(512, 1024, (c, w, h) => {
    const q = c.createLinearGradient(0, 0, w * .4, h); q.addColorStop(0, '#6d8fc4'); q.addColorStop(.5, '#4a6696'); q.addColorStop(1, '#26365a'); c.fillStyle = q; c.fillRect(0, 0, w, h);
    c.filter = 'blur(5px)'; c.strokeStyle = c.fillStyle = 'rgba(8,12,24,.8)'; for (const [x, y, dx, len] of [[530, 60, -70, 470], [500, -40, -150, 420], [470, 260, -60, 380], [330, -60, -60, 460], [200, 40, -80, 420]]) { c.lineWidth = 3.5; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + dx * .2, y + len * .5, x + dx, y + len); c.stroke(); for (let k = 1; k < 12; k++) { const t = k / 12, lx = x + dx * (.4 * t * (1 - t) + t * t), ly = y + len * t; c.save(); c.translate(lx, ly); c.rotate(1.45 + (k % 2 ? .8 : -.8) + rnd() * .35); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(26, -10, 66 + rnd() * 30, 0); c.quadraticCurveTo(26, 10, 0, 0); c.fill(); c.restore(); } }
    c.filter = 'none'; for (let i = 0; i < 900; i++) { c.strokeStyle = `rgba(${rnd() > .5 ? '255,255,255' : '20,24,36'},${rnd() * .09})`; c.lineWidth = .6 + rnd(); const x = rnd() * w, y = rnd() * h; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 10, y + 6 - rnd() * 12, x + 14 + rnd() * 22, y + rnd() * 14 - 7); c.stroke(); }
  });
  const paperMat = std(0x9a948a, .95, 0, { map: washi, emissive: 0xffffff, emissiveMap: washi, emissiveIntensity: .3 });
  add(new THREE.PlaneGeometry(1, 2.2), paperMat, SH - .5, 1.3, .006, false); add(uvBox(rbox(.74, .82, .012, .001, 1), .2, .1, 1.4, .6, true), K.wood(0x55463c, .75), SH - .37, .4, .014, false);
  { const list = [], bar = (w, h, x, y, z, d) => list.push(uvBox(rbox(w, h, d, .0015, 1), rnd(), rnd(), 1.4, 1.4, h > w).translate(x, y, z)); bar(.042, 2.4, SH, 1.2, .018, .036); bar(.042, 2.4, SH - .74, 1.2, .018, .036); bar(.8, .05, SH - .4, .42, .018, .03); for (let i = 1; i < 5; i++) bar(.011, 2.2, SH - i * .148, 1.3, .016, .016); bar(.74, .03, SH - .37, .815, .018, .03); for (let i = 1; i < 7; i++) bar(.74, .011, SH - .37, .8 + i * .235, .014, .016); add(mergeGeometries(list), K.wood(0x6d5546, .7)); }
  await rest(); stop();

  // ---------- desk ----------
  const gDesk = group();
  { const top = rbox(2.5, .036, 1.1, .005, 3), p = top.attributes.position, uv = top.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * .68 + .3, (p.getZ(i) - p.getY(i)) * .68 + .11); add(top, std(0xa2968c, .84, 0, { map: wood, roughnessMap: woodR, normalMap: woodN, normalScale: new THREE.Vector2(.9, .9), envMapIntensity: .9 }), 0, DY - .018, -.2); }
  for (const x of [-1.16, 1.16]) { add(rbox(.05, .7, .05, .004), M.coat, x, .36, .24); add(rbox(.05, .7, .05, .004), M.coat, x, .36, -.64); }
  add(rbox(2.3, .05, .02, .004), M.coat, 0, DY - .07, .2);
  // cables: a tray under the desk, a grommet behind the monitor, leads tied together
  add(rbox(1.3, .004, .1, .001), M.coat, .1, .6, -.6); add(rbox(1.3, .05, .004, .001), M.coat, .1, .625, -.55); for (const x of [-.5, .7]) add(rbox(.02, .11, .004, .001), M.coat, x, .67, -.55); add(rbox(.34, .034, .05, .005), M.black, .2, .622, -.6);
  for (const [i, z] of [-.012, 0, .012].entries()) add(tube([[.55 + i * .01, .64, -.6], [.7, .5 + i * .012, -.6 + z], [.86, .47 + i * .012, -.62 + z], [1.02, .56 + i * .01, -.66], [1.06, .73, -.72]], .0036, 30, 7), M.rubber, 0, 0, 0, false);
  add(K.torus(.012, .003, 8, 16).rotateY(.3), M.leather, .84, .48, -.62, false);
  add(cyl(.032, .034, .0036, 32), M.black, -.2, DY + .0016, -.62); add(cyl(.02, .02, .0042, 24), M.deep, -.2, DY + .0016, -.62, false);
  // desk mat with a stitched edge
  const feltMat = std(0x74747a, .98, 0, { map: felt, normalMap: feltN, normalScale: new THREE.Vector2(1, 1) }), MAT = DY + .0036;
  add(rbox(.92, .0035, .37, .0017), feltMat, .02, DY + .0018, .1);
  { const stitch = []; const s = (x, z, w, d) => stitch.push(new THREE.BoxGeometry(w, .0006, d).translate(x, MAT + .0001, z)); for (let i = 0; i < 100; i++) { s(-.43 + i * .0091, .1 - .179, .0056, .001); s(-.43 + i * .0091, .1 + .179, .0056, .001); } for (let i = 0; i < 38; i++) { s(.02 - .454, -.07 + i * .0091, .001, .0056); s(.02 + .454, -.07 + i * .0091, .001, .0056); } add(mergeGeometries(stitch), std(0x8e2030, .9), 0, 0, 0, false); }
  add(rbox(.0012, .0044, .02, .0004), std(0xb5122b, .8), .4805, DY + .002, .22, false);
  blob(.95, .4, .02, .1, .5, DY + .0012);
  K.bake(gDesk); K.parent = scene;
  crease(5, .34, .62).position.set(0, DY + .17, -.7735); { const c = crease(2.5, .16, .6); c.rotation.x = -HALF; c.rotation.z = Math.PI; c.position.set(0, DY + .0008, -.67); }
  await rest(); stop();

  // ---------- monitor ----------
  const gMon = group(MON.x, 0, MON.z);
  add(rbox(MON.w + .014, MON.h + .018, .014, .004), M.black, 0, MON.y - .002, -.0078);
  add(rbox(MON.w - .1, MON.h - .1, .03, .014, 4), M.black, 0, MON.y, -.026);
  add(new THREE.PlaneGeometry(MON.w, MON.h), new THREE.MeshBasicMaterial({ color: 0x0a0a0c }), MON.x, MON.y, -.0004, false, false);
  add(cyl(.034, .034, .03), M.dark, 0, MON.y - .03, -.05).rotation.x = HALF;
  add(rbox(.062, .4, .016, .006), M.dark, 0, DY + .205, -.066);
  add(rbox(.25, .008, .19, .0038), M.dark, 0, DY + .0045, -.03);
  for (const x of [-.008, 0, .008]) add(tube([[x, MON.y - .1, -.045], [x * 1.2, 1, -.08], [x - .02, .84, -.086], [-.12, DY + .012, -.2], [-.2, DY, -.31]], .0026, 30, 7), M.rubber, 0, 0, 0, false);
  add(rbox(.034, .012, .012, .003), M.rubber, 0, .87, -.079, false);
  K.bake(gMon); K.parent = gMon; blob(.26, .2, 0, -.03, .85, DY + .0012);

  // ---------- objects: one group each, placed by PLACES in desk.js ----------
  const G = {}, make = id => { const g = group(); G[id] = g; return g; };
  const keys = props.keyboard(K, group(-.075, MAT, .125, .03)); await rest();
  const gMouse = group(.245, MAT, .13, -.16); props.mouse(K, gMouse);
  props.headphones(K, make('headphones')); await rest();
  props.mug(K, make('mug')); props.photo(K, make('photo'), picture); await rest();
  props.clapper(K, make('clapper')); props.branch(K, make('branch')); props.notebook(K, make('notebook')); await rest();
  {
    const g = make('books'), book = props.bookMaker(K); K.parent = g; let x = 0;
    for (const i of [0, 1, 2, 4, 3, 5]) { const t = book(i, x + .015, 0, 0); g.children[g.children.length - 1].position.x = x + t / 2; x += t + .0014; }
    book(6, x + .034, .0005, .002, [0, 0, .2]);
    K.bake(g); await rest();
  }
  make('cine').add(cine); cine.scale.setScalar(1.05); cine.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.material.envMapIntensity = 1.6; } });
  { const g = make('shelf'), s = rbox(.86, .024, .17, .003, 2); K.parent = g; add(uvBox(s, .1, .37, .9, 1.4), K.wood(0xa9907e, .6)); add(rbox(.82, .003, .008, .001), std(0x111111, .6), 0, -.0125, -.045, false); }
  { // the light it throws on the slats, painted: smoother than a point light this close to the wall
    const wash = slats => paint(1024, 256, (c, w, h) => { const d = c.createImageData(w, h), L = PLACES.land.shelf[0] - .475; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = Math.abs(x / w * 2 - 1), at = L + x / w * .95 - SX, gap = slats && (at < 0 || at % .0385 > .024 ? .12 : 1), v = Math.pow(1 - y / h, 2.4) * Math.min(1, y / 5) * Math.pow(Math.max(0, 1 - Math.pow(u, 3)), 1.4) * (slats ? gap : 1), i = (y * w + x) * 4; d.data[i] = 255; d.data[i + 1] = 165; d.data[i + 2] = 92; d.data[i + 3] = v * 255; } c.putImageData(d, 0, 0); });
    G.shelf.userData.maps = { land: wash(true), port: wash(false) };
    G.shelf.userData.wash = add(new THREE.PlaneGeometry(.95, .5), new THREE.MeshBasicMaterial({ map: G.shelf.userData.maps.land, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), 0, -.262, -.064, false, false);
  }
  G.shelf.userData.led = add(new THREE.BoxGeometry(.82, .0022, .006), lit(0xffc890, 2.2), 0, -.0148, -.045, false, false);
  make('plant'); plant.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.material.roughness = 1; o.material.color.setScalar(.92); } });
  plant.scale.setScalar(.88); G.plant.add(plant); K.parent = G.plant; blob(.125, .125, 0, 0, .95);
  make('lamp'); let bulb;
  lamp.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (/light/i.test(o.material.name)) { bulb = o; o.material = lit(0xffd3a0, 5); o.castShadow = false; } else { o.material.roughness = .9; o.material.envMapIntensity = 1.5; } } });
  lamp.scale.setScalar(.72); lamp.position.y = .05; G.lamp.add(lamp); K.parent = G.lamp;
  add(K.lathe([[.08, 0], [.083, .001], [.082, .015], [.075, .02], [.024, .024], [.02, .03], [0, .03]], 56), M.coat); add(K.torus(.0825, .0009, 6, 56).rotateX(HALF), M.brass, 0, .0145, 0, false); blob(.17, .17, 0, 0, .8);
  props.sign(K, make('sign'), mark); await rest(); stop();
  const tower = await buildTower(K, make('tower')); K.parent = G.tower; blob(.25, .44, 0, 0, .95, .0012); K.parent = scene;
  await rest(); stop();

  // ---------- lights ----------
  const sky = new THREE.HemisphereLight(0x8290ac, 0x4a3324, .95); scene.add(sky);
  // 1. the lamp
  const key = new THREE.SpotLight(WARM, 6.5, 3.2, 1.08, .85, 1.6);
  key.castShadow = true; key.shadow.bias = -.0006; key.shadow.normalBias = .012; key.shadow.radius = 5; key.shadow.camera.near = .08; key.shadow.camera.far = 3;
  const shade = new THREE.PointLight(WARM, .34, 1.9, 1.5); // light that leaks out of the shade onto the wall
  scene.add(key, key.target, shade);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ color: WARM, transparent: true, opacity: .26, depthWrite: false, blending: THREE.AdditiveBlending, map: paint(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 8; i++) q.addColorStop(i / 8, `rgba(255,255,255,${Math.pow(1 - i / 8, 3) * .9})`); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }) }));
  halo.scale.setScalar(.42); scene.add(halo);
  // 2. the monitor, spilling forward onto the mat
  const front = new THREE.SpotLight(COOL, 2.6, 2.2, 1.25, 1, 1.4); front.position.set(0, MON.y + .06, MON.z + .02); front.target.position.set(0, DY - .1, .42); scene.add(front, front.target);
  // 3. crimson behind the monitor
  const back = new THREE.PointLight(CRIMSON, .95, .95, 1.7); back.position.set(0, MON.y - .02, -.6); scene.add(back);
  // 4. a soft downlight for the shelf and the PC; the strip under the shelf is painted (see wash)
  const down = new THREE.SpotLight(0xffd9b4, 3.4, 3.6, .52, 1, 1.4); scene.add(down, down.target);
  // 5. follows the pointer onto whatever can be clicked
  const cue = new THREE.PointLight(0xffe9d2, 0, .8, 1.2); scene.add(cue);
  const heart = tower.inside.position.clone(); scene.add(tower.inside); // the light in the PC lives in the scene: compile() would count it twice inside its group

  // ---------- arrangement per view ----------
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  let view = '', washK = 1;
  function arrange() {
    const v = host.viewName(); if (v === view) return; view = v;
    for (const id in G) { const p = PLACES[v][id]; G[id].visible = !!p; if (p) { G[id].position.set(p[0], p[1], p[2]); G[id].rotation.y = p[3] || 0; G[id].scale.setScalar(p[4] || 1); } }
    const port = v === 'port'; if (port) G.shelf.scale.set(.86, 1, 1);
    G.shelf.userData.wash.material.map = G.shelf.userData.maps[v]; washK = port ? .6 : 1;
    scene.updateMatrixWorld(true);
    new THREE.Box3().setFromObject(bulb).getCenter(key.position); // the bulb decides where the warm light comes from
    const out = b.set(.18, -1, .2).normalize(); key.position.addScaledVector(out, .03); key.target.position.copy(key.position).add(out); shade.position.copy(key.position).add(a.set(0, .02, .02)); halo.position.copy(key.position).add(a.set(.01, -.045, .02));
    const s = G.shelf.position; down.position.set(s.x - .1, 2.65, .75); down.target.position.set(s.x - .02, 1.25, -.55);
    tower.inside.position.copy(G.tower.localToWorld(a.copy(heart)));
    renderer.shadowMap.needsUpdate = true;
  }

  // ---------- lamp and power: values that ease towards a target ----------
  const now = { lamp: host.lamp() ? 1 : 0, pc: 1, fan: 1, mon: 1, cue: 0 }, goal = { ...now }, RATE = { lamp: 5, pc: 3.2, fan: 1.1, mon: 9, cue: 9 };
  const cueAt = new THREE.Vector3(); let cueK = .3, flick = 0;
  function mood() {
    const l = now.lamp, m = now.mon;
    key.intensity = 6.5 * l; shade.intensity = .34 * l; halo.material.opacity = .26 * l; bulb.material.emissiveIntensity = .05 + 4.95 * l;
    G.shelf.userData.wash.material.opacity = (.1 + .16 * l) * washK; G.shelf.userData.led.material.emissiveIntensity = 1.1 + 1.1 * l; down.intensity = 1.8 + 2.4 * l; sky.intensity = .95 + .25 * l; scene.environmentIntensity = .52 + .3 * l; paperMat.emissiveIntensity = .34 - .06 * l;
    front.intensity = 2.6 * m; back.intensity = 1.1 * (.35 + .65 * m); tower.level(now.pc * (flick > 0 ? .55 + .45 * Math.sin(flick * 60) : 1)); cue.intensity = now.cue * cueK;
  }
  function ease(dt) { // true while something still changes
    let busy = false; const calm = host.reduced();
    for (const k in goal) { const d = goal[k] - now[k]; if (!d) continue; busy = true; now[k] = Math.abs(d) < .004 || calm ? goal[k] : k === 'fan' ? now[k] + Math.sign(d) * Math.min(Math.abs(d), dt * RATE.fan) : now[k] + d * (1 - Math.exp(-dt * RATE[k])); }
    if (flick > 0) { flick -= dt; busy = true; }
    if (busy) mood(); return busy;
  }

  // ---------- quality ----------
  let level = 'high', post = null, auto = host.quality === 'auto', dead = false, shadows = null;
  const pickStart = q => LEVELS[q] ? q : innerWidth <= 760 ? 'low' : 'high';
  const ratio = q => Math.min(devicePixelRatio || 1, LEVELS[q].dpr, auto ? Math.sqrt(LEVELS[q].px * 1e6 / (innerWidth * innerHeight)) : 9);
  const size = () => {
    camera.aspect = innerWidth / innerHeight; camera.fov = THREE.MathUtils.radToDeg(host.vfov(VIEWS[host.viewName()])); camera.updateProjectionMatrix();
    renderer.setPixelRatio(ratio(level)); renderer.setSize(innerWidth, innerHeight, false);
    if (post) { post.setPixelRatio(renderer.getPixelRatio()); post.setSize(innerWidth, innerHeight); }
  };
  async function buildPost(l) {
    if (!l.bloom) return null;
    const c = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { samples: l.ao ? 4 : 2, type: THREE.HalfFloatType }));
    c.addPass(new RenderPass(scene, camera));
    if (l.ao) {
      const { GTAOPass } = await import('three/addons/postprocessing/GTAOPass.js'), ao = new GTAOPass(scene, camera, 4, 4); ao.blendIntensity = .8;
      const hide = ao.overrideVisibility.bind(ao); ao.overrideVisibility = () => { hide(); scene.traverse(o => { if (o.isSprite || (o.isMesh && o.material.transparent)) o.visible = false; }); };
      const set = ao.setSize.bind(ao); ao.setSize = (w, h) => set(Math.round(w / 2), Math.round(h / 2)); // half resolution: the shadows it adds are soft anyway
      ao.updateGtaoMaterial({ radius: .12, distanceExponent: 1.4, thickness: .4, scale: 1.1, samples: 8 }); c.addPass(ao);
    }
    const p = new UnrealBloomPass(new THREE.Vector2(4, 4), .2, .5, 1.15), set = p.setSize.bind(p); p.setSize = (w, h) => set(w / 3, h / 3); // a third of the resolution is plenty for a blur
    c.addPass(p); c.addPass(new OutputPass());
    return c;
  }
  async function apply(next) {
    const l = LEVELS[next], p = await buildPost(l);
    if (key.shadow.mapSize.x !== l.shadow) { key.shadow.mapSize.set(l.shadow, l.shadow); if (key.shadow.map) { key.shadow.map.dispose(); key.shadow.map = null; } renderer.shadowMap.needsUpdate = true; }
    // materials compile differently when drawn into the post-processing buffer, so compile for the right one, a group at a time
    const target = p ? p.renderTarget1 : null, jobs = [];
    for (const o of scene.children) if (!o.isLight) jobs.push(compile(o, target, undefined, scene)), await rest();
    if (p) {
      const [, ...later] = p.passes, o = later[later.length - 1]; o._outputColorSpace = renderer.outputColorSpace; o._toneMapping = renderer.toneMapping; o.material.defines = { SRGB_TRANSFER: '', ACES_FILMIC_TONE_MAPPING: '' }; // what OutputPass would set on its first frame
      const find = (o, out = []) => { for (const k of ['materialHighPassFilter', 'compositeMaterial', 'blendMaterial', 'gtaoMaterial', 'pdMaterial', 'depthRenderMaterial', 'copyMaterial', 'normalMaterial']) o[k] && out.push(o[k]); return out.concat(o.separableBlurMaterials || []); }; jobs.push(compile(quads(later.flatMap(x => find(x))), target), compile(quads([o.material]), null)); }
    if (!shadows) { // what the shadow map is drawn with
      shadows = quads([new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.BackSide })]); jobs.push(compile(shadows, null, undefined, scene)); }
    await Promise.all(jobs);
    if (dead) return;
    const old = post; post = p; level = next; old && old.dispose();
    size(); warm = 24; sum = n = 0; wake();
  }
  const draw = () => post ? post.render() : renderer.render(scene, camera);

  // ---------- camera ----------
  const pos = new THREE.Vector3(), look = new THREE.Vector3(), centre = new THREE.Vector3(MON.x, MON.y, MON.z);
  const io = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, glide = t => t * t * t * (t * (6 * t - 15) + 10);
  const pose = k => { const v = VIEWS[host.viewName()]; pos.fromArray(v.far.pos).lerp(a.fromArray(v.near.pos), k); look.fromArray(v.far.look).lerp(a.fromArray(v.near.look), k); };
  const cover = () => { const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); return new THREE.Vector3(MON.x, MON.y, MON.z + Math.min(MON.h / (2 * t), MON.w / (2 * t * camera.aspect))); };
  const inside = () => { const k = Math.max(1, .98 / camera.aspect); return [G.tower.localToWorld(new THREE.Vector3(-.94 * k, .335 + .06 * k, .37 * k)), G.tower.localToWorld(new THREE.Vector3(-.01, .226, .012))]; }; // close to the glass
  const pointer = { x: 0, y: 0 }, drift = { x: 0, y: 0 };
  const onMove = e => { if (e.pointerType === 'touch') return; pointer.x = e.clientX / innerWidth * 2 - 1; pointer.y = e.clientY / innerHeight * 2 - 1; if (!host.reduced()) wake(); };
  addEventListener('pointermove', onMove, { passive: true });

  let mode = 'still', move = null, running = false, raf = 0, last = 0, drawn = 0, awake = 0, warm = 24, sum = 0, n = 0, avg = 0, slow = false;
  const wake = (ms = 2500) => { awake = Math.max(awake, performance.now() + ms); };
  const corners = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, y]) => new THREE.Vector3(MON.x + x * MON.w / 2, MON.y + y * MON.h / 2, MON.z));
  const project = c => { b.copy(c).applyMatrix4(camera.matrixWorldInverse); const d = -b.z; b.applyMatrix4(camera.projectionMatrix); return [(b.x + 1) / 2 * innerWidth, (1 - b.y) / 2 * innerHeight, d]; };
  function pin() { const q = corners.map(project); host.pin(q.some(c => c[2] < .05) ? null : q.flatMap(c => [c[0], c[1]])); }
  const aim = () => { camera.position.copy(pos); camera.lookAt(look); camera.updateMatrixWorld(); };
  const mouse0 = gMouse.position.clone();

  function frame(t) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    const calm = host.reduced(), ms = t - last; last = t;
    // full rate while something happens; when nobody touches anything the fans get by with 30 frames a second, and with reduced motion nothing is drawn at all
    const idle = !move && t > awake && now.lamp === goal.lamp && now.pc === goal.pc && now.fan === goal.fan && now.mon === goal.mon && now.cue === goal.cue && flick <= 0;
    if (idle && (calm || t - drawn < 30)) { slow = true; return; }
    const dt = Math.min((t - drawn) / 1000, .05); drawn = t;
    ease(dt); if (keys.tick(dt)) wake(300);
    if (!calm && now.fan > 0) tower.spin(dt * now.fan);
    if (move) {
      const k = calm ? 1 : Math.min(1, (t - move.t0) / move.ms), e = move.ease(k);
      pos.lerpVectors(move.p0, move.p1, e); look.lerpVectors(move.l0, move.l1, e);
      if (k >= 1) { const m = move; move = null; mode = m.then; if (m.done) { aim(); pin(); m.done(); if (!running) return; } }
    } else if (mode === 'idle' || mode === 'inside') {
      const s = 1 - Math.exp(-dt * 3.2); // frame-rate independent damping
      drift.x += ((calm ? 0 : pointer.x) - drift.x) * s; drift.y += ((calm ? 0 : pointer.y) - drift.y) * s;
      if (mode === 'idle') {
        pose(1); pos.x += drift.x * .12; pos.y -= drift.y * .045; look.x += drift.x * .014;
        gMouse.position.set(mouse0.x + drift.x * .016, mouse0.y, mouse0.z + drift.y * .011); gMouse.rotation.y = -.16 - drift.x * .05;
      } else { const [p, l] = inside(); pos.copy(p); look.copy(l); pos.x += drift.x * .05; pos.y -= drift.y * .035; }
    }
    aim(); pin(); draw();
    if (!idle && !slow && ms < 250 && !move) measure(ms); slow = idle;
  }
  // Auto quality: if frames are late on average, step down; if even Low is slow, the still image is the better desk
  function measure(ms) {
    if (warm-- > 0) return;
    sum += ms; if (++n < 50) return;
    avg = sum / n; sum = n = 0;
    if (!auto) return;
    const order = ['ultra', 'high', 'medium', 'low'], i = order.indexOf(level);
    if (level === 'low') { if (avg > 45) host.onLost('too slow'); }
    else if (avg > 20) { warm = 1e9; apply(order[i + 1]); }
  }
  function go(on) { if (on === running) return; running = on; if (on) { last = drawn = performance.now(); warm = 24; sum = n = 0; wake(); raf = requestAnimationFrame(frame); } else cancelAnimationFrame(raf); }
  let active = false;
  const onVis = () => go(active && !document.hidden);
  document.addEventListener('visibilitychange', onVis);
  const onLost = e => { e.preventDefault(); if (!dead) host.onLost('context lost'); };
  canvas.addEventListener('webglcontextlost', onLost);
  const travel = (p1, l1, ms, ease, then, done) => { move = { p0: pos.clone(), l0: look.clone(), p1, l1, t0: performance.now(), ms, ease, then, done }; mode = 'move'; };
  const nearPose = () => { pose(1); return [pos.clone(), look.clone()]; };
  const home = (ms, ease, done) => { const p = pos.clone(), l = look.clone(), [p1, l1] = nearPose(); drift.x = drift.y = 0; pos.copy(p); look.copy(l); travel(p1, l1, ms, ease, 'idle', done); };

  // ---------- first frame, prepared without blocking ----------
  arrange(); mood(); pose(0); size(); aim();
  await apply(pickStart(host.quality)); stop();
  const seen = new Set();
  scene.traverse(o => { if (o.material) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'bumpMap']) o.material[k] && seen.add(o.material[k]); });
  for (const t of seen) { renderer.initTexture(t); await rest(); }
  stop();
  draw(); stage.append(canvas); await new Promise(r => requestAnimationFrame(r));

  return {
    start(near) {
      active = true; go(!document.hidden);
      if (near) { pose(1); mode = 'idle'; return; }
      pose(0); wake(6500); home(3200, glide);
    },
    fly(into, done) {
      active = true; go(!document.hidden); this.cue(null);
      if (into) return travel(cover(), centre.clone(), mode === 'inside' ? 1700 : 1400, io, 'still', done);
      pos.copy(cover()); look.copy(centre); aim(); pin(); home(1300, io, done);
    },
    inspect(on, done) { this.cue(null); if (on) { drift.x = drift.y = 0; const [p, l] = inside(); travel(p, l, 1500, io, 'inside', done); } else home(1300, io, done); },
    pause() { active = false; move = null; go(false); },
    resize() { arrange(); mood(); size(); wake(); if (!move && mode !== 'inside') { if (mode !== 'idle') pose(1); mode = 'idle'; } if (!running) { aim(); pin(); } },
    quality(q) { auto = q === 'auto'; apply(pickStart(q)); },
    lamp(on) { goal.lamp = on ? 1 : 0; },
    power(on) { goal.pc = goal.fan = goal.mon = on ? 1 : 0; if (on && !host.reduced()) flick = .32; tower.press(1); setTimeout(() => { tower.press(0); wake(100); }, 160); },
    key: code => { if (keys.press(code)) wake(300); },
    // light on one object: world box corners, or null
    cue(box, small) { goal.cue = box ? 1 : 0; if (!box) return; cueAt.set(0, 0, 0); for (const c of box) cueAt.add(a.fromArray(c)); cueAt.multiplyScalar(1 / box.length); a.copy(camera.position).sub(cueAt).normalize(); cue.position.copy(cueAt).addScaledVector(a, small ? .14 : .24); cue.position.y += small ? .03 : .1; cueK = small ? .12 : .34; },
    project: c => project(a.fromArray(c)),
    parts: () => tower.parts.map(([label, c, s]) => ({ label, box: [-1, 1].flatMap(x => [-1, 1].flatMap(y => [-1, 1].map(z => G.tower.localToWorld(new THREE.Vector3(c[0] + x * s[0] / 2, c[1] + y * s[1] / 2, c[2] + z * s[2] / 2)).toArray()))) })),
    info: () => ({ mode: 'webgl', level, auto, ms: +avg.toFixed(1), dpr: renderer.getPixelRatio(), gpu, shadow: key.shadow.mapSize.x, state: mode, running }),
    // draw calls and triangles of the scene itself, and the measured box of every object (for BOXES in desk.js)
    stats() { renderer.render(scene, camera); const r = renderer.info.render, out = { calls: r.calls, tris: r.triangles, boxes: {} }; for (const id in G) { const g = G[id], p = g.position.clone(), q = g.rotation.y, s = g.scale.clone(); g.position.set(0, 0, 0); g.rotation.y = 0; g.scale.setScalar(1); g.updateMatrixWorld(true); const x = new THREE.Box3(); g.traverse(o => { if (o.isMesh && !o.material.transparent) x.expandByObject(o); }); out.boxes[id] = [...x.getCenter(a).toArray(), ...x.getSize(b).toArray()].map(v => +v.toFixed(3)); g.position.copy(p); g.rotation.y = q; g.scale.copy(s); } scene.updateMatrixWorld(true); wake(); return out; },
    dispose() {
      dead = true; active = false; go(false); removeEventListener('pointermove', onMove); document.removeEventListener('visibilitychange', onVis);
      scene.traverse(o => { o.geometry && o.geometry.dispose(); for (const m of [o.material || []].flat()) { for (const v of Object.values(m)) v && v.isTexture && v.dispose(); m.dispose(); } });
      post && post.dispose(); renderer.dispose(); canvas.remove();
    },
    // used by assets/desk/export-poster.mjs and for close-up checks. what: a view name, 'inside', or { pos, look, fov }
    async shot(w, h, viewId, what) {
      go(false); if (level !== 'high' && !what) await apply('high');
      const v = VIEWS[viewId], t = Math.tan(v.fov * Math.PI / 360), asp = w / h;
      camera.aspect = asp; camera.fov = what && what.fov || THREE.MathUtils.radToDeg(2 * Math.atan(asp > v.aspect ? t * v.aspect / asp : t)); camera.updateProjectionMatrix();
      const [p, l] = what === 'inside' ? inside() : what ? [a.fromArray(what.pos).clone(), b.fromArray(what.look).clone()] : [a.fromArray(v.far.pos).clone(), b.fromArray(v.far.look).clone()];
      for (const k in goal) now[k] = goal[k]; mood();
      camera.position.copy(p); camera.lookAt(l); camera.updateMatrixWorld();
      renderer.setPixelRatio(1); renderer.setSize(w, h, false); if (post) { post.setPixelRatio(1); post.setSize(w, h); }
      draw(); return canvas.toDataURL('image/png');
    }
  };
}
