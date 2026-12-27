// The WebGL desk. Loaded by assets/desk/desk.js, which owns the framing, the poster and all input.
// The live OS (#screen) is real HTML pinned onto the monitor with a CSS matrix3d on every frame.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const DY = .74;          // desk top height, metres
const CRIMSON = 0xC8102E, WARM = 0xFFC48A, COOL = 0xBFD4FF;
const HALF = Math.PI / 2;
const url = f => new URL('desk/' + f, import.meta.url).href;
const rest = () => new Promise(r => setTimeout(r)); // let the page breathe between heavy steps

const LEVELS = {
  low: { dpr: 1, shadow: 1024 },
  medium: { dpr: 1.25, shadow: 2048 },
  high: { dpr: 1.5, shadow: 2048, bloom: true },
  ultra: { dpr: 2, shadow: 4096, bloom: true, ao: true }
};

export async function create(host) {
  const { stage, MON, VIEWS } = host;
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
  const canvas = renderer.domElement;
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d0b0a);
  const camera = new THREE.PerspectiveCamera(31, 1, .05, 12);

  // ---------- assets ----------
  const tl = new THREE.TextureLoader();
  const tex = async (f, rx, ry, srgb) => {
    const t = await tl.loadAsync(url('tex/' + f + '.webp'));
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = aniso;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const loader = new GLTFLoader(), model = f => loader.loadAsync(url('models/' + f)).then(g => g.scene);
  const [wood, woodR, woodN, wall, wallN, felt, feltN, lamp, plant, mark] = await Promise.all([
    tex('wood', 1.7, .8, true), tex('wood-r', 1.7, .8), tex('wood-n', 1.7, .8),
    tex('wall', 3, 1.5, true), tex('wall-n', 3, 1.5),
    tex('felt', 5, 2, true), tex('felt-n', 5, 2),
    model('lamp.glb'), model('plant.glb'),
    fetch(new URL('wordmark.svg', import.meta.url)).then(r => r.text())
  ]);
  stop();

  // ---------- helpers ----------
  const std = (color, roughness = .5, metalness = 0, extra) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const lit = (color, k) => new THREE.MeshStandardMaterial({ color: 0, emissive: color, emissiveIntensity: k });
  let parent = scene;
  const add = (geo, mat, x = 0, y = 0, z = 0, cast = true, receive = true) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = receive; parent.add(o); return o; };
  const group = (x = 0, y = 0, z = 0, ry = 0, into = scene) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; into.add(g); parent = g; return g; };
  const rbox = (w, h, d, r = .004, s = 3) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const cyl = (r0, r1, h, s = 40) => new THREE.CylinderGeometry(r0, r1, h, s);
  const tube = (pts, r, seg = 24, rs = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, rs);
  const paint = (w, h, draw, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; };
  const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(20261227); // same scene every time

  // surface imperfections: fine grain and smudges for roughness, directional streaks for brushed metal
  const grain = paint(256, 256, (g, w, h) => {
    const d = g.createImageData(w, h); for (let i = 0; i < d.data.length; i += 4) { const v = 205 + rnd() * 50; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0);
    for (let i = 0; i < 26; i++) { const x = rnd() * w, y = rnd() * h, r = 8 + rnd() * 34, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(140,140,140,${.12 + rnd() * .14})`); q.addColorStop(1, 'rgba(140,140,140,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); }
  }, false);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.repeat.set(2, 2);
  const brushed = paint(256, 256, (g, w, h) => { g.fillStyle = '#b4b4b4'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '60,60,60'},${rnd() * .16})`; g.fillRect(0, rnd() * h, w, .6 + rnd()); } }, false);
  brushed.wrapS = brushed.wrapT = THREE.RepeatWrapping;

  const M = {
    black: std(0x222226, .6, .1, { roughnessMap: grain }),              // matte plastic
    coat: std(0x2a2a2e, .68, .3, { roughnessMap: grain }),              // powder-coated steel
    deep: std(0x131316, .8, .1),
    rubber: std(0x111113, .95),
    alu: std(0x8e9094, .5, .95, { roughnessMap: brushed, }),
    dark: std(0x5b5c61, .48, .85, { roughnessMap: grain }),
    leather: std(0x2b2927, .72, 0, { roughnessMap: grain, bumpMap: grain, bumpScale: .25 }),
    ceramic: new THREE.MeshPhysicalMaterial({ color: 0xd9d2c5, roughness: .42, clearcoat: .55, clearcoatRoughness: .22, roughnessMap: grain }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x0b0c0e, roughness: .04, metalness: 0, transparent: true, opacity: .16, envMapIntensity: 2.2, depthWrite: false, side: THREE.DoubleSide }),
    crimson: lit(CRIMSON, 2.6), warm: lit(0xffe2c2, .9)
  };

  // soft contact shadows, cheap and stable
  const blobTex = paint(128, 128, (g, w) => { g.clearRect(0, 0, w, w); g.filter = 'blur(11px)'; g.fillStyle = '#000'; g.beginPath(); g.roundRect(26, 26, w - 52, w - 52, 14); g.fill(); });
  const blob = (w, d, x, z, o = .7, y = .0012, ry = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.68, d * 1.68), new THREE.MeshBasicMaterial({ map: blobTex, color: 0, transparent: true, opacity: o, depthWrite: false, toneMapped: false }));
    m.rotation.set(-HALF, 0, ry); m.position.set(x, y, z); m.renderOrder = 1; parent.add(m); return m;
  };

  // ---------- light that surfaces reflect: a dim room with a lamp, a window and the monitor ----------
  {
    const env = new THREE.Scene(), box = (w, h, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
    env.background = new THREE.Color(0x1b1714).multiplyScalar(.55);
    box(3.2, 2.2, -5, 3.4, 1.5, 0xffb878, 5); box(1.6, 4, 5.5, 2.2, 4, 0x9fb9e6, 3.4); box(7, .5, 0, 5.4, 2.5, 0xffe9d0, 1.6); box(9, 9, 0, -5, 0, 0x2a1a10, .5);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, .03).texture; scene.environmentIntensity = .75; pm.dispose();
  }
  await rest(); stop();

  // ---------- room and desk ----------
  const wallMesh = add(new THREE.PlaneGeometry(7, 3.4), std(0xa59a90, .95, 0, { map: wall, normalMap: wallN, normalScale: new THREE.Vector2(1.5, 1.5) }), 0, 1.7, -.78, false);
  add(new THREE.PlaneGeometry(7, 4), std(0x15110e, .8), 0, 0, 1.2, false).rotation.x = -HALF;
  add(rbox(2.5, .036, 1.1, .006, 4), std(0x8d8a86, .8, 0, { map: wood, roughnessMap: woodR, normalMap: woodN, normalScale: new THREE.Vector2(.7, .7) }), 0, DY - .018, -.2);
  for (const x of [-1.16, 1.16]) { add(rbox(.05, .7, .05, .004), M.coat, x, .36, .24); add(rbox(.05, .7, .05, .004), M.coat, x, .36, -.64); }
  add(rbox(2.3, .05, .02, .004), M.coat, 0, DY - .07, .2);

  // desk mat
  add(rbox(.92, .0035, .37, .0017), std(0x77777a, .98, 0, { map: felt, normalMap: feltN, normalScale: new THREE.Vector2(.9, .9) }), .02, DY + .0018, .1);
  blob(.95, .4, .02, .1, .5, DY + .0012);
  const MAT = DY + .0036;

  // ---------- monitor ----------
  const gMon = group(MON.x, 0, MON.z);
  add(rbox(MON.w + .014, MON.h + .018, .014, .004), M.black, 0, MON.y - .002, -.0078);
  add(rbox(MON.w - .1, MON.h - .1, .03, .014, 4), M.black, 0, MON.y, -.026);
  add(new THREE.PlaneGeometry(MON.w, MON.h), new THREE.MeshBasicMaterial({ color: 0x0a0a0c }), MON.x, MON.y, -.0004, false, false);
  add(cyl(.034, .034, .03), M.dark, 0, MON.y - .03, -.05).rotation.x = HALF;
  add(rbox(.062, .4, .016, .006), M.alu, 0, DY + .205, -.066);
  add(rbox(.25, .008, .19, .0038), M.alu, 0, DY + .0045, -.03);
  blob(.26, .2, 0, -.03, .85, DY + .0012);

  // ---------- keyboard ----------
  const gKey = group(-.075, MAT, .125, .03);
  buildKeyboard();
  parent = gKey; blob(.37, .15, 0, 0, .9, .0006);

  // ---------- mouse ----------
  const gMouse = group(.245, MAT, .13, -.16);
  add(mouseGeometry(), std(0x2c2c30, .5, .05, { roughnessMap: grain }), 0, 0, 0);
  add(tube([-.052, -.044, -.034, -.022, -.008, .004].map(z => [0, mouseTop(z) + .0001, z]), .0008, 24, 6), M.deep, 0, 0, 0, false);
  add(new THREE.TorusGeometry(.0075, .0034, 12, 32).rotateY(HALF), M.rubber, 0, mouseTop(-.034) - .0085, -.034);
  blob(.06, .115, 0, 0, .9, .0006);

  // ---------- headphones on a metal stand ----------
  const gHead = group(-.6, DY, -.3, .42);
  add(cyl(.062, .064, .009, 64), M.dark, 0, .0045, 0);
  add(cyl(.0055, .0055, .27, 20), M.dark, 0, .14, 0);
  add(tube([[0, .272, -.03], [0, .277, 0], [0, .272, .03]], .008, 12), M.alu);
  {
    const arc = (r, a0 = .12) => Array.from({ length: 9 }, (_, i) => { const a = a0 + (Math.PI - 2 * a0) * i / 8; return [Math.cos(a) * r * .92, .192 + Math.sin(a) * r * 1.02, 0]; });
    const band = add(tube(arc(.088), .0075, 48, 14), M.dark); band.scale.z = 2.3;
    const pad = add(tube(arc(.0795, .75), .008, 36, 14), M.leather); pad.scale.z = 2.1;
    for (const s of [-1, 1]) {
      add(tube([[s * .081, .2, 0], [s * .0835, .175, 0], [s * .083, .15, 0]], .0042, 10), M.alu);
      const cup = new THREE.Group(); cup.position.set(s * .078, .143, 0); cup.rotation.set(0, 0, s * .07); gHead.add(cup); parent = cup;
      const shell = new THREE.LatheGeometry([[0, 0], [.0375, 0], [.0385, .004], [.0375, .012], [.031, .0185], [.02, .0208], [0, .021]].map(p => new THREE.Vector2(...p)), 56);
      add(shell, M.black).rotation.z = -s * HALF;
      const ear = add(new THREE.TorusGeometry(.029, .0105, 18, 56), M.leather, -s * .008); ear.rotation.y = HALF; ear.scale.y = 1.12;
      add(new THREE.TorusGeometry(.0225, .0009, 8, 56).rotateY(HALF), M.alu, s * .0208, 0, 0, false);
      parent = gHead;
    }
  }
  blob(.13, .13, 0, 0, .85);

  // ---------- mug ----------
  const gMug = group(-.43, DY, .1, -.7);
  add(new THREE.LatheGeometry([[0, 0], [.028, 0], [.0335, .0025], [.0365, .009], [.0385, .03], [.0392, .06], [.0398, .088], [.0394, .0905], [.0378, .0905], [.037, .088], [.0362, .06], [.0355, .02], [.03, .009], [0, .008]].map(p => new THREE.Vector2(...p)), 72), M.ceramic);
  add(tube([[.0375, .073, 0], [.055, .074, 0], [.0655, .058, 0], [.061, .036, 0], [.0375, .023, 0]], .0052, 40, 14), M.ceramic);
  add(new THREE.CircleGeometry(.0366, 48).rotateX(-HALF), std(0x1c0d06, .16), 0, .074, 0, false);
  blob(.078, .078, 0, 0, .95);

  // ---------- plant, books, shelf ----------
  const gPlant = group(.5, DY, -.34, .6);
  plant.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.material.roughness = 1; o.material.color.setScalar(.92); } });
  plant.scale.setScalar(.92); gPlant.add(plant); blob(.13, .13, 0, 0, .95);

  const bookColors = [[0x7d1322, .034], [0xcfc6b6, .024], [0x24262b, .04], [0xb9a88c, .02], [0x3a4149, .03], [0xe3dccf, .027], [0x5b4636, .036], [0x1d1d20, .022]];
  const paper = std(0xd9cfb9, .95), foil = std(0xc9b78f, .4, .7);
  function book([color, t], h, d, x, y, z, flat) { // spine faces +z when upright
    const g = new THREE.Group(), cover = std(color, .82, 0, { roughnessMap: grain }), p = parent; p.add(g); parent = g;
    add(rbox(t, h, .0024, .001, 2), cover, 0, h / 2, d / 2);
    for (const s of [-1, 1]) add(rbox(.0022, h, d, .0009, 2), cover, s * (t / 2 - .0011), h / 2, 0);
    add(new THREE.BoxGeometry(t - .004, h - .008, d - .006), paper, 0, h / 2, -.002);
    for (const k of [.16, .8]) add(new THREE.BoxGeometry(t * .72, .0011, .0004), foil, 0, h * k, d / 2 + .0013, false);
    g.position.set(x, y, z); if (flat) { g.rotation.set(0, flat.ry, HALF); }
    parent = p; return g;
  }
  const gShelf = group(.8, 1.53, -.69);
  add(rbox(.62, .022, .17, .003), std(0x7d685a, .6, 0, { map: wood, normalMap: woodN }), 0, 0, 0);
  let bx = -.27; for (const [i, c] of bookColors.entries()) { const h = [.21, .19, .225, .18, .2, .215, .195, .17][i]; book(c, h, .13, bx + c[1] / 2, .011, .005); bx += c[1] + .0012; }
  { const lean = book([0x9a2a2f, .026], .185, .125, bx + .034, .011, .005); lean.rotation.z = .2; }
  add(new THREE.LatheGeometry([[0, 0], [.03, 0], [.044, .02], [.048, .045], [.038, .075], [.02, .092], [.018, .105], [.021, .108], [.017, .107], [.015, .095], [0, .09]].map(p => new THREE.Vector2(...p)), 56), std(0x4b4540, .7, 0, { roughnessMap: grain }), .21, .011, .01);

  const gStack = group(-.76, DY, .03);
  for (const [i, [c, t, w]] of [[0x26282d, .03, .2], [0xc9bfae, .024, .185], [0x7d1322, .02, .17]].entries()) {
    const y = [0, .031, .056][i]; const b = book([c, t], w, .14, .1 - i * .006, y + t / 2, 0, { ry: [.12, -.05, .2][i] }); b.rotation.order = 'YXZ'; b.rotation.set(0, [.12, -.05, .22][i], HALF);
  }
  blob(.2, .15, 0, 0, .85, .0012);

  // ---------- lamp ----------
  const gLamp = group(-.86, DY, -.42, 1.0);
  lamp.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (/light/i.test(o.material.name)) { o.material = lit(0xffd3a0, 5); o.castShadow = false; } else { o.material.roughness = .9; o.material.envMapIntensity = 1.5; } } });
  lamp.scale.setScalar(.72); lamp.position.y = .05; gLamp.add(lamp);
  add(new THREE.LatheGeometry([[.08, 0], [.083, .001], [.082, .015], [.075, .02], [.024, .024], [.02, .03], [0, .03]].map(p => new THREE.Vector2(...p)), 64), M.coat); // weighted base
  blob(.17, .17, 0, 0, .8);

  // ---------- signature: the wordmark as a small halo-lit sign ----------
  const gSign = group(-.62, 1.66, -.77);
  buildSign(mark);

  // ---------- PC tower ----------
  const spin = [];
  const gTower = group(.8, DY, -.22, .6);
  buildTower();
  parent = scene; blob(.25, .44, .8, -.22, .95, DY + .0012, .6);
  await rest(); stop();

  // ---------- lights ----------
  scene.add(new THREE.HemisphereLight(0x8290ac, 0x4a3324, .8));
  // 1. the lamp
  const key = new THREE.SpotLight(WARM, 6.5, 3.2, 1.08, .85, 1.6);
  key.castShadow = true; key.shadow.bias = -.0006; key.shadow.normalBias = .012; key.shadow.radius = 5; key.shadow.camera.near = .08; key.shadow.camera.far = 3;
  const shade = new THREE.PointLight(WARM, .34, 1.9, 1.5); // light that leaks out of the shade onto the wall
  scene.add(key, key.target, shade);
  const bulbGlow = new THREE.Sprite(new THREE.SpriteMaterial({ color: WARM, transparent: true, opacity: .3, depthWrite: false, blending: THREE.AdditiveBlending, map: paint(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(.25, 'rgba(255,255,255,.34)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }) }));
  bulbGlow.scale.setScalar(.34); scene.add(bulbGlow);
  // 2. the monitor, spilling forward onto the mat
  const glowFront = new THREE.SpotLight(COOL, 2.6, 2.2, 1.25, 1, 1.4); glowFront.position.set(0, MON.y + .06, MON.z + .02); glowFront.target.position.set(0, DY - .1, .42); scene.add(glowFront, glowFront.target);
  // 3. crimson behind the monitor
  const back = new THREE.PointLight(CRIMSON, 1.05, .95, 1.7); back.position.set(0, MON.y - .02, -.6); scene.add(back);
  // a little bounce from the room so nothing goes to pure black
  const fill = new THREE.DirectionalLight(0x9db0d4, .55); fill.position.set(2, 2.4, 3); scene.add(fill);

  // ---------- arrangement per view ----------
  let view = '';
  function arrange() {
    const v = host.viewName(); if (v === view) return; view = v;
    const p = v === 'port';
    gLamp.position.set(p ? -.52 : -.87, DY, p ? -.5 : -.42);
    gSign.position.set(p ? 0 : -.62, p ? 1.67 : 1.63, -.77); gSign.scale.setScalar(p ? 1.25 : 1);
    gShelf.visible = !p; gStack.visible = !p;
    gTower.position.x = p ? 1.5 : .8;
    gHead.visible = !p; gPlant.position.set(p ? .36 : .5, DY, p ? -.16 : -.34);
    gMug.position.set(p ? -.34 : -.43, DY, p ? -.06 : .1);
    scene.updateMatrixWorld(true);
    // the bulb decides where the warm light comes from
    lamp.traverse(o => { if (o.isMesh && o.material.emissiveIntensity === 5) { const b = new THREE.Box3().setFromObject(o); b.getCenter(key.position); } });
    const out = new THREE.Vector3(.18, -1, .2).normalize(); key.position.addScaledVector(out, .03); key.target.position.copy(key.position).add(out); shade.position.copy(key.position).add(a.set(0, .02, .02)); bulbGlow.position.copy(key.position).add(a.set(.01, -.045, .02));
    renderer.shadowMap.needsUpdate = true;
  }

  // ---------- quality ----------
  let level = 'high', post = null, auto = host.quality === 'auto', dead = false;
  const pickStart = q => LEVELS[q] ? q : innerWidth <= 760 ? 'low' : 'high';
  const size = () => {
    camera.aspect = innerWidth / innerHeight; camera.fov = THREE.MathUtils.radToDeg(host.vfov(VIEWS[host.viewName()])); camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, LEVELS[level].dpr)); renderer.setSize(innerWidth, innerHeight, false);
    if (post) { post.setPixelRatio(renderer.getPixelRatio()); post.setSize(innerWidth, innerHeight); }
  };
  async function buildPost(l) {
    if (!l.bloom) return null;
    const c = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { samples: 4, type: THREE.HalfFloatType }));
    c.addPass(new RenderPass(scene, camera));
    if (l.ao) { const { GTAOPass } = await import('three/addons/postprocessing/GTAOPass.js'); const ao = new GTAOPass(scene, camera, 4, 4); ao.blendIntensity = .8;
      const hide = ao.overrideVisibility.bind(ao); ao.overrideVisibility = () => { hide(); scene.traverse(o => { if (o.isSprite || (o.isMesh && o.material.transparent)) o.visible = false; }); }; ao.updateGtaoMaterial({ radius: .12, distanceExponent: 1.4, thickness: .4, scale: 1.1 }); c.addPass(ao); }
    const b = new UnrealBloomPass(new THREE.Vector2(4, 4), .2, .5, 1.15), set = b.setSize.bind(b); b.setSize = (w, h) => set(w / 2, h / 2); // half resolution is plenty for a blur
    c.addPass(b); c.addPass(new OutputPass());
    return c;
  }
  async function apply(next) {
    const l = LEVELS[next], p = await buildPost(l);
    if (key.shadow.mapSize.x !== l.shadow) { key.shadow.mapSize.set(l.shadow, l.shadow); if (key.shadow.map) { key.shadow.map.dispose(); key.shadow.map = null; } renderer.shadowMap.needsUpdate = true; }
    // materials compile differently when drawn into the post-processing buffer, so compile for the right one, off the main thread
    renderer.setRenderTarget(p ? p.renderTarget1 : null);
    const ready = renderer.compileAsync(scene, camera); renderer.setRenderTarget(null);
    await ready;
    if (dead) return;
    const old = post; post = p; level = next; old && old.dispose();
    size(); warm = 24; sum = n = 0;
  }
  const draw = () => post ? post.render() : renderer.render(scene, camera);

  // ---------- camera ----------
  const pos = new THREE.Vector3(), look = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), centre = new THREE.Vector3(MON.x, MON.y, MON.z);
  const io = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, glide = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const pose = k => { const v = VIEWS[host.viewName()]; pos.fromArray(v.far.pos).lerp(a.fromArray(v.near.pos), k); look.fromArray(v.far.look).lerp(a.fromArray(v.near.look), k); };
  const cover = () => { const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); return new THREE.Vector3(MON.x, MON.y, MON.z + Math.min(MON.h / (2 * t), MON.w / (2 * t * camera.aspect))); };
  const pointer = { x: 0, y: 0 }, drift = { x: 0, y: 0 };
  const onMove = e => { if (e.pointerType === 'touch') return; pointer.x = e.clientX / innerWidth * 2 - 1; pointer.y = e.clientY / innerHeight * 2 - 1; };
  addEventListener('pointermove', onMove, { passive: true });

  let mode = 'still', move = null, running = false, raf = 0, last = 0, warm = 24, sum = 0, n = 0, avg = 0;
  const corners = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, y]) => new THREE.Vector3(MON.x + x * MON.w / 2, MON.y + y * MON.h / 2, MON.z));
  function pin() { host.pin(corners.flatMap(c => { b.copy(c).project(camera); return [(b.x + 1) / 2 * innerWidth, (1 - b.y) / 2 * innerHeight]; })); }
  const aim = () => { camera.position.copy(pos); camera.lookAt(look); camera.updateMatrixWorld(); };

  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    const ms = now - last, dt = Math.min(ms / 1000, .05); last = now;
    const calm = host.reduced();
    if (!calm) for (const f of spin) f.o.rotation.z -= dt * f.v;
    if (move) {
      const k = calm ? 1 : Math.min(1, (now - move.t0) / move.ms), e = move.ease(k);
      pos.lerpVectors(move.p0, move.p1, e); look.lerpVectors(move.l0, move.l1, e);
      if (k >= 1) { const m = move; move = null; mode = m.then; if (m.done) { aim(); pin(); m.done(); if (!running) return; } }
    } else if (mode === 'idle') {
      const s = 1 - Math.exp(-dt * 3.2); // frame-rate independent damping
      drift.x += ((calm ? 0 : pointer.x) - drift.x) * s; drift.y += ((calm ? 0 : pointer.y) - drift.y) * s;
      pose(1); pos.x += drift.x * .11; pos.y -= drift.y * .045; look.x += drift.x * .012;
    }
    aim(); pin(); draw();
    if (ms < 250 && !move) measure(ms);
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
  function go(on) { if (on === running) return; running = on; if (on) { last = performance.now(); warm = 24; sum = n = 0; raf = requestAnimationFrame(frame); } else cancelAnimationFrame(raf); }
  let active = false;
  const onVis = () => go(active && !document.hidden);
  document.addEventListener('visibilitychange', onVis);
  const onLost = e => { e.preventDefault(); if (!dead) host.onLost('context lost'); };
  canvas.addEventListener('webglcontextlost', onLost);
  const travel = (p1, l1, ms, ease, then, done) => { move = { p0: pos.clone(), l0: look.clone(), p1, l1, t0: performance.now(), ms, ease, then, done }; mode = 'move'; };
  const nearPose = () => { pose(1); return [pos.clone(), look.clone()]; };

  // ---------- first frame, prepared without blocking ----------
  arrange(); pose(0); size(); aim();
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
      pose(0); const p = pos.clone(), l = look.clone(), [p1, l1] = nearPose(); pos.copy(p); look.copy(l);
      travel(p1, l1, 2100, glide, 'idle');
    },
    fly(into, done) {
      active = true; go(!document.hidden);
      if (into) return travel(cover(), centre.clone(), 1400, io, 'still', done);
      const [p1, l1] = nearPose(); drift.x = drift.y = 0; pos.copy(cover()); look.copy(centre); aim(); pin();
      travel(p1, l1, 1300, io, 'idle', done);
    },
    pause() { active = false; move = null; go(false); },
    resize() { arrange(); size(); if (!move) { if (mode !== 'idle') pose(1); mode = 'idle'; } if (!running) { aim(); pin(); } },
    quality(q) { auto = q === 'auto'; apply(pickStart(q)); },
    info: () => ({ mode: 'webgl', level, auto, ms: +avg.toFixed(1), dpr: renderer.getPixelRatio(), gpu, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, shadow: key.shadow.mapSize.x }),
    dispose() {
      dead = true; active = false; go(false); removeEventListener('pointermove', onMove); document.removeEventListener('visibilitychange', onVis);
      scene.traverse(o => { o.geometry && o.geometry.dispose(); for (const m of [o.material || []].flat()) { for (const v of Object.values(m)) v && v.isTexture && v.dispose(); m.dispose(); } });
      post && post.dispose(); renderer.dispose(); canvas.remove();
    },
    // used by assets/desk/export-poster.mjs and for close-up checks
    async shot(w, h, viewId, cam) {
      go(false); await apply('ultra');
      const v = VIEWS[viewId], t = Math.tan(v.fov * Math.PI / 360), asp = w / h;
      camera.aspect = asp; camera.fov = cam && cam.fov || THREE.MathUtils.radToDeg(2 * Math.atan(asp > v.aspect ? t * v.aspect / asp : t)); camera.updateProjectionMatrix();
      camera.position.fromArray(cam ? cam.pos : v.far.pos); camera.lookAt(...(cam ? cam.look : v.far.look)); camera.updateMatrixWorld();
      renderer.setPixelRatio(1); renderer.setSize(w, h, false); post.setPixelRatio(1); post.setSize(w, h);
      draw(); return canvas.toDataURL('image/png');
    }
  };

  // ==================== builders ====================

  function buildKeyboard() {
    const U = .01905, GAP = .0011;
    // [legend, width in units, look] · looks: a = alpha, m = modifier, x = accent
    const rows = [
      [['esc', 1, 'x'], ['F1', 1, 'a', .25], ['F2'], ['F3'], ['F4'], ['F5', 1, 'm', .25], ['F6', 1, 'm'], ['F7', 1, 'm'], ['F8', 1, 'm'], ['F9', 1, 'a', .25], ['F10'], ['F11'], ['F12'], ['del', 1, 'm', .25]],
      [['`~'], ['1!'], ['2@'], ['3#'], ['4$'], ['5%'], ['6^'], ['7&'], ['8*'], ['9('], ['0)'], ['-_'], ['=+'], ['backspace', 2, 'm'], ['home', 1, 'm']],
      [['tab', 1.5, 'm'], ...'QWERTYUIOP'.split('').map(c => [c]), ['[{'], [']}'], ['\\|', 1.5, 'm'], ['pgup', 1, 'm']],
      [['caps', 1.75, 'm'], ...'ASDFGHJKL'.split('').map(c => [c]), [';:'], ['\'"'], ['enter', 2.25, 'm'], ['pgdn', 1, 'm']],
      [['shift', 2.25, 'm'], ...'ZXCVBNM'.split('').map(c => [c]), [',<'], ['.>'], ['/?'], ['shift', 1.75, 'm'], ['↑', 1, 'm'], ['end', 1, 'm']],
      [['ctrl', 1.25, 'm'], ['win', 1.25, 'm'], ['alt', 1.25, 'm'], ['', 6.25, 'a'], ['alt', 1, 'm'], ['fn', 1, 'm'], ['ctrl', 1, 'm'], ['←', 1, 'm'], ['↓', 1, 'm'], ['→', 1, 'm']]
    ];
    const COL = { a: ['#d8d2c6', '#2a2a2c'], m: ['#2c2c30', '#cfcac0'], x: ['#b5122b', '#f7f1ea'] };
    const cols = 16, cellW = 128, cells = rows.flat().length, rowsN = Math.ceil(cells / cols), W = cols * cellW, H = rowsN * cellW;
    const atlas = paint(W, H, g => {
      rows.flat().forEach(([l, w = 1, c = 'a'], i) => {
        const x = i % cols * cellW, y = Math.floor(i / cols) * cellW; g.save(); g.beginPath(); g.rect(x, y, cellW, cellW); g.clip();
        g.fillStyle = COL[c][0]; g.fillRect(x, y, cellW, cellW); g.fillStyle = COL[c][1]; g.translate(x + 26, y + 26); g.scale(1 / w, 1); g.textBaseline = 'top';
        if (l.length === 2 && /[^\w←-↓]/.test(l[1])) { g.font = '600 30px "Instrument Sans",sans-serif'; g.fillText(l[1], 0, 0); g.fillText(l[0], 0, 40); }
        else { g.font = `600 ${l.length > 1 && !/^F\d/.test(l) ? 24 : /^F\d/.test(l) ? 28 : 40}px "Instrument Sans",sans-serif`; g.fillText(l, 0, 0); }
        g.restore();
      });
    });
    const geos = []; let idx = 0;
    rows.forEach((row, r) => {
      let x = 0; const z = (r === 0 ? -.25 : 0) + r;
      for (const [, w = 1, , gap = 0] of row) {
        x += gap;
        const h = [.0098, .0096, .0088, .0083, .0086, .0088][r], tilt = [.1, .075, .03, -.02, -.09, -.1][r];
        const g = keycap(w * U - GAP, U - GAP, h, idx % cols / cols, 1 - (Math.floor(idx / cols) + 1) / rowsN, 1 / cols, 1 / rowsN, w > 5);
        g.rotateX(tilt); g.translate((x + w / 2 - 8) * U, .0145 + (rnd() - .5) * .00025, (z - 2.5) * U); geos.push(g); idx++; x += w;
      }
    });
    const kw = 16 * U + .014, kd = 6.25 * U + .014;
    const board = new THREE.Group(); board.rotation.x = .045; board.position.y = .004; gKey.add(board); parent = board;
    add(rbox(kw, .013, kd, .0045, 4), M.dark, 0, .0068, -.0012);
    add(new THREE.BoxGeometry(kw - .012, .0006, kd - .012), lit(0xffd9b0, .1), 0, .0136, -.0012, false);
    add(mergeGeometries(geos), std(0xffffff, .62, 0, { map: atlas, roughnessMap: null }), 0, 0, 0);
    for (const s of [-1, 1]) add(rbox(.03, .006, .008, .002), M.rubber, s * .11, -.001, -kd / 2 + .012);
    add(cyl(.0045, .0045, .006, 24), M.alu, kw / 2 - .018, .015, -kd / 2 + .0035 + .004, false);
  }

  // One keycap as rings from the skirt to a shallow dish; the top is mapped to its legend.
  function keycap(w, d, h, u0, v0, uw, vh, bar) {
    const N = 5, P = [], UV = [], I = [], top = .0021;
    const ring = (iw, id, y, r, dish) => {
      const hw = iw / 2, hd = id / 2; r = Math.min(r, hw, hd);
      for (let q = 0; q < 4; q++) for (let i = 0; i < N; i++) {
        const t = (q + i / (N - 1)) * HALF, cx = [1, -1, -1, 1][q] * (hw - r), cz = [1, 1, -1, -1][q] * (hd - r), x = cx + Math.cos(t) * r, z = cz + Math.sin(t) * r;
        P.push(x, y + (dish ? dish * (bar ? (1 - z * z / (hd * hd)) * -1 : (x * x / (w * w / 4)) - 1) : 0), z - top * .15);
        UV.push(u0 + uw * (.5 + x / (w - top * 2) * .86), v0 + vh * (.5 - z / (d - top * 2) * .86));
      }
    };
    ring(w, d, -.0015, .0012); ring(w - top * 1.3, d - top * 1.3, h * .72, .002); ring(w - top * 1.7, d - top * 1.7, h * .93, .0024); ring(w - top * 2.1, d - top * 2.1, h, .0026); ring(w - top * 3.2, d - top * 3.2, h, .0024, .0005); ring((w - top * 3.2) * .5, (d - top * 3.2) * .5, h, .002, .0007);
    const S = 4 * N; for (let r = 0; r < 5; r++) for (let i = 0; i < S; i++) { const p = r * S + i, q = r * S + (i + 1) % S; I.push(p, p + S, q, q, p + S, q + S); }
    const c = P.length / 3; P.push(0, h - .0007, -top * .15); UV.push(u0 + uw / 2, v0 + vh / 2); for (let i = 0; i < S; i++) I.push(5 * S + i, c, 5 * S + (i + 1) % S);
    // the skirt takes the cap colour from the blank corner of its cell
    for (let i = 0; i < 3 * S; i++) { UV[i * 2] = u0 + uw * .95; UV[i * 2 + 1] = v0 + vh * .06; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
  }

  function mouseTop(z) { const s = z / .06, q = Math.sign(s) * Math.pow(Math.abs(s), 1 / .82); return .004 + Math.pow(1 - q * q, .4) * .0365 * (1 - .22 * q * q + .13 * q) * .95; }
  function mouseGeometry() {
    const g = new THREE.SphereGeometry(1, 56, 36), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const sq = v => Math.sign(v) * Math.pow(Math.abs(v), .82), waist = 1 - .1 * Math.exp(-Math.pow((z + .05) / .35, 2));
      const hump = .0365 * (1 - .22 * z * z - .13 * (-z)); // tallest behind the middle, low at the buttons
      p.setXYZ(i, sq(x) * .0315 * waist, y > 0 ? .004 + Math.pow(y, .8) * hump * .95 : .004 + y * .003, sq(z) * .06);
    }
    g.computeVertexNormals(); return g;
  }

  function buildSign(svg) {
    const paths = [...svg.matchAll(/ d="([^"]+)"/g)].map(m => m[1]), box = svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number), s = .31 / box[2];
    const face = std(0xe9e2d6, .5, .1, { emissive: 0xffe7cf, emissiveIntensity: .34 }), dot = lit(0xe01838, 1.5);
    paths.forEach((d, i) => {
      const sp = new THREE.ShapePath(); let x = 0, y = 0;
      for (const [, c, args] of d.matchAll(/([MLHVQZ])([^MLHVQZ]*)/g)) {
        const v = (args.match(/-?\d*\.?\d+/g) || []).map(Number);
        if (c === 'M') { sp.moveTo(x = v[0], -(y = v[1])); for (let k = 2; k < v.length; k += 2) sp.lineTo(x = v[k], -(y = v[k + 1])); }
        else if (c === 'L') for (let k = 0; k < v.length; k += 2) sp.lineTo(x = v[k], -(y = v[k + 1]));
        else if (c === 'H') for (const n of v) sp.lineTo(x = n, -y);
        else if (c === 'V') for (const n of v) sp.lineTo(x, -(y = n));
        else if (c === 'Q') for (let k = 0; k < v.length; k += 4) sp.quadraticCurveTo(v[k], -v[k + 1], x = v[k + 2], -(y = v[k + 3]));
      }
      const g = new THREE.ExtrudeGeometry(sp.toShapes(false), { depth: 40, bevelEnabled: true, bevelSize: 4, bevelThickness: 5, bevelSegments: 2, curveSegments: 6 });
      g.translate(-box[0] - box[2] / 2, box[1] + box[3] / 2, 0); g.scale(s, s, s); add(g, i ? dot : face, 0, 0, .014, false, false);
    });
    const halo = paint(512, 256, (g, w, h) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, 'rgba(200,16,46,.62)'); q.addColorStop(.35, 'rgba(200,16,46,.24)'); q.addColorStop(.7, 'rgba(200,16,46,.05)'); q.addColorStop(1, 'rgba(200,16,46,0)'); g.translate(w / 2, h / 2); g.scale(w / 2, h / 2); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); });
    add(new THREE.PlaneGeometry(.66, .36), new THREE.MeshBasicMaterial({ map: halo, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .42 }), 0, 0, .002, false, false);
  }

  // A cooling fan facing +z: square frame, curved twisted blades, hub, struts, screws and an optional light ring.
  function fan(size, x, y, z, { ring, v = 7, into, rx = 0, ry = 0 } = {}) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(rx, ry, 0); into.add(g); const keep = parent; parent = g;
    const h = size / 2, R = h * .92;
    const sh = new THREE.Shape(); const c = size * .07; sh.moveTo(-h + c, -h); sh.lineTo(h - c, -h); sh.quadraticCurveTo(h, -h, h, -h + c); sh.lineTo(h, h - c); sh.quadraticCurveTo(h, h, h - c, h); sh.lineTo(-h + c, h); sh.quadraticCurveTo(-h, h, -h, h - c); sh.lineTo(-h, -h + c); sh.quadraticCurveTo(-h, -h, -h + c, -h);
    sh.holes.push(new THREE.Path().absarc(0, 0, R, 0, Math.PI * 2, true));
    add(new THREE.ExtrudeGeometry(sh, { depth: size * .19, bevelEnabled: true, bevelSize: .0006, bevelThickness: .0006, bevelSegments: 2, curveSegments: 40 }), M.black, 0, 0, -size * .19, false);
    const rotor = new THREE.Group(); rotor.position.z = -size * .07; g.add(rotor); parent = rotor;
    add(bladeGeometry(R * .95, R * .3, 9), std(0x3b3b40, .5, .05, { side: THREE.DoubleSide, emissive: ring || 0, emissiveIntensity: ring ? .035 : 0 }), 0, 0, 0, false);
    add(cyl(R * .3, R * .32, size * .1, 36).rotateX(HALF), M.black, 0, 0, 0, false);
    add(cyl(R * .17, R * .17, .0008, 32).rotateX(HALF), M.alu, 0, 0, size * .051, false);
    parent = g;
    for (let i = 0; i < 4; i++) { const s = add(rbox(R, .004, .003, .001, 1), M.black, Math.cos(i * HALF + .5) * R * .6, Math.sin(i * HALF + .5) * R * .6, -size * .18, false); s.rotation.z = i * HALF + .5; }
    for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) add(cyl(.0024, .0024, .0012, 14).rotateX(HALF), M.alu, sx * h * .87, sy * h * .87, .001, false);
    if (ring) add(new THREE.TorusGeometry(R * .985, .0011, 8, 72), lit(ring, .8), 0, 0, .0012, false, false);
    spin.push({ o: rotor, v: v + rnd() }); parent = keep; return g;
  }
  function bladeGeometry(R, r0, n) {
    const P = [], I = [], A = 7, B = 6;
    for (let k = 0; k < n; k++) for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) {
      const u = i / (A - 1), v = j / (B - 1) - .5, r = r0 * .95 + (R - r0 * .95) * u;
      const th = k / n * Math.PI * 2 + .75 * Math.pow(u, 1.25) + v * (.66 - .1 * u), z = -v * (R * .34) * (1 - .35 * u) + (v * v - .25) * R * -.12;
      P.push(Math.cos(th) * r, Math.sin(th) * r, z);
      if (i && j) { const c = k * A * B + i * B + j; I.push(c, c - 1, c - B, c - 1, c - B - 1, c - B); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  }

  // Hollow chassis. Local axes: -x is the glass side, +z the glass front, +x the motherboard tray.
  function buildTower() {
    const W = .23, H = .455, D = .42, y0 = .016, t = .0035, x1 = W / 2, z1 = D / 2, g = gTower;
    // shell
    add(rbox(W, .012, D, .004), M.coat, 0, y0 + .006, 0); add(rbox(W, .01, D, .004), M.coat, 0, y0 + H - .005, 0);
    add(rbox(t, H - .02, D, .0015), M.coat, x1 - t / 2, y0 + H / 2, 0);
    add(rbox(W, H - .02, t, .0015), M.coat, 0, y0 + H / 2, -z1 + t / 2);
    for (const [px, pz] of [[-x1 + .005, -z1 + .005], [x1 - .005, z1 - .005]]) add(rbox(.01, H - .015, .01, .002), M.coat, px, y0 + H / 2, pz);
    for (const [px, pz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(cyl(.014, .012, .016, 28), M.rubber, px * (x1 - .03), .008, pz * (z1 - .035));
    // glass: side and front meet at a clean corner
    add(new THREE.PlaneGeometry(D - .012, H - .024).rotateY(-HALF), M.glass, -x1 + .001, y0 + H / 2, .002, false, false);
    add(new THREE.PlaneGeometry(W - .012, H - .024), M.glass, -.002, y0 + H / 2, z1 - .001, false, false);
    // a soft window reflection sliding across the side glass
    const sheen = paint(256, 256, c => { const q = c.createLinearGradient(40, 0, 216, 200); q.addColorStop(0, 'rgba(190,205,235,0)'); q.addColorStop(.32, 'rgba(190,205,235,.55)'); q.addColorStop(.47, 'rgba(190,205,235,.3)'); q.addColorStop(.48, 'rgba(190,205,235,0)'); q.addColorStop(.56, 'rgba(190,205,235,.22)'); q.addColorStop(.62, 'rgba(190,205,235,0)'); c.fillStyle = q; c.fillRect(0, 0, 256, 256); });
    add(new THREE.PlaneGeometry(D - .014, H - .026).rotateY(-HALF), new THREE.MeshBasicMaterial({ map: sheen, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .1 }), -x1 - .0006, y0 + H / 2, .002, false, false);
    const edge = std(0x2c3532, .2, .1); add(rbox(.0035, H - .022, .0035, .001), edge, -x1 + .0015, y0 + H / 2, z1 - .0015, false);
    // basement with the power supply
    const by = y0 + .012, bh = .088; add(rbox(W - .012, bh, D - .05, .003), M.coat, .002, by + bh / 2, -.02);
    add(new THREE.BoxGeometry(.0012, .0016, D - .07), M.crimson, -x1 + .0085, by + bh - .006, -.02, false, false);
    for (let i = 0; i < 9; i++) add(rbox(.0008, .003, .05, .0004, 1), M.deep, -x1 + .0078, by + .022 + i * .006, -.12, false);
    const ty = by + bh;
    // motherboard
    const bx = x1 - .012, mz = -.045, my = ty + .165, MW = .236, MH = .29;
    const pcb = paint(1024, 1258, (c, w, h) => {
      c.fillStyle = '#15171b'; c.fillRect(0, 0, w, h); c.lineWidth = 2;
      for (let i = 0; i < 210; i++) { c.strokeStyle = `rgba(${rnd() > .8 ? '150,120,80' : '70,78,90'},${.2 + rnd() * .3})`; let x = rnd() * w, y = rnd() * h; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 3; k++) { const l = 20 + rnd() * 130; if (rnd() > .5) x += l; else y += l; c.lineTo(x, y); x += 14; y += 14; c.lineTo(x, y); } c.stroke(); }
      for (let i = 0; i < 300; i++) { c.fillStyle = ['#2c2f35', '#8b8069', '#1d1e22', '#4c5058'][i % 4]; const s = 5 + rnd() * 9; c.fillRect(rnd() * w, rnd() * h, s * 1.7, s); }
      for (const [x, y] of [[30, 30], [w - 30, 30], [30, h - 30], [w - 30, h - 30], [30, h / 2], [w - 30, h / 2]]) { c.fillStyle = '#a89a78'; c.beginPath(); c.arc(x, y, 13, 0, 7); c.fill(); }
      c.fillStyle = '#c9c4ba'; c.font = '600 26px "Instrument Sans",sans-serif'; c.fillText('JL · CEBU  REV 2.6', 90, h - 40);
    });
    add(new THREE.BoxGeometry(.002, MH, MW), [0, 1, 2, 3, 4, 5].map(i => i === 1 ? std(0xffffff, .6, .1, { map: pcb }) : M.deep), bx, my, mz);
    const on = (w, h, d, y, z, m = M.dark, r = .003) => add(rbox(d, h, w, r), m, bx - .001 - d / 2, y, z); // a part standing on the board
    on(.03, .13, .034, my + .07, mz - MW / 2 + .02); on(.09, .024, .026, my + .127, mz - .045); // VRM heatsinks
    for (let i = 0; i < 6; i++) on(.03, .0014, .0345, my + .025 + i * .018, mz - MW / 2 + .02, M.deep, .0005);
    on(.055, .05, .012, my - .1, mz + .07, M.dark, .004); on(.1, .02, .007, my - .035, mz - .03, M.alu); // chipset and M.2 covers
    for (const y of [-.062, -.118]) on(.1, .008, .009, my + y, mz - .03, M.black, .001);
    for (let i = 0; i < 5; i++) on(.004, .11, .008, my + .062, mz + .052 + i * .0095, M.black, .001); // slots
    for (let i = 0; i < 4; i++) { const z = mz + .0535 + i * .0095; on(.0055, .118, .04, my + .062, z, M.black, .0012); add(rbox(.0024, .112, .0048, .001), M.warm, bx - .0425, my + .062, z, false, false); }
    // cooler pump
    const cpu = [bx - .02, my + .062, mz - .012];
    add(rbox(.024, .072, .072, .008), M.black, ...cpu); add(cyl(.032, .034, .018, 64).rotateZ(HALF), M.black, cpu[0] - .02, cpu[1], cpu[2]);
    add(new THREE.TorusGeometry(.029, .0011, 10, 72).rotateY(HALF), M.crimson, cpu[0] - .0295, cpu[1], cpu[2], false, false);
    add(new THREE.CircleGeometry(.0265, 48).rotateY(-HALF), std(0xffffff, .25, .2, { map: paint(256, 256, c => { c.fillStyle = '#101013'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#e8e2d8'; c.font = '600 92px "Instrument Sans",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('26°', 136, 132); }), emissive: 0xffffff, emissiveIntensity: .25 }), cpu[0] - .0293, cpu[1], cpu[2], false, false);
    // radiator and its fans under the roof
    const ry = y0 + H - .026; add(rbox(.12, .026, .365, .003), M.coat, -.012, ry, -.012);
    const fins = add(new THREE.BoxGeometry(.104, .001, .33), std(0x1c1c1f, .5, .6, { bumpMap: brushed, bumpScale: 1 }), -.012, ry - .0135, -.012, false); fins.material.bumpMap = brushed;
    for (let i = 0; i < 3; i++) fan(.116, -.012, ry - .0145, -.132 + i * .12, { into: g, rx: HALF, v: 6 });
    parent = g;
    for (const s of [0, 1]) add(tube([[cpu[0] - .012, cpu[1] - .008 + s * .02, cpu[2] + .034], [cpu[0] - .042, cpu[1] - .002 + s * .02, cpu[2] + .075 + s * .006], [cpu[0] - .055 - s * .004, cpu[1] + .03 + s * .012, cpu[2] + .125 + s * .012], [-.01 - s * .02, ry - .01, .152]], .0062, 48, 14), M.rubber);
    // graphics card with its own fans, a bracket and a lit edge
    const gy = my - .062, gz = -.045, gl = .3, gd = .125, gx = bx - .012 - gd / 2;
    add(rbox(gd, .046, gl, .008, 4), M.black, gx, gy - .02, gz); add(rbox(gd - .004, .003, gl - .006, .001), M.dark, gx, gy + .0045, gz);
    for (let i = 0; i < 11; i++) add(rbox(.0012, .026, .0035, .0005, 1), M.deep, gx - gd / 2 - .0002, gy - .02, gz - .12 + i * .008, false);
    add(new THREE.BoxGeometry(.001, .0016, .15), M.crimson, gx - gd / 2 - .0002, gy - .008, gz + .055, false, false);
    add(new THREE.PlaneGeometry(.075, .0188).rotateY(-HALF), new THREE.MeshBasicMaterial({ transparent: true, map: paint(512, 128, c => { c.fillStyle = 'rgba(235,228,216,.8)'; c.font = '600 74px "Instrument Sans",sans-serif'; c.textBaseline = 'middle'; c.letterSpacing = '6px'; c.fillText('JOELITO', 12, 66); }) }), gx - gd / 2 - .0008, gy - .024, gz + .092, false, false);
    for (const dz of [-.095, 0, .095]) fan(.088, gx, gy - .0445, gz + dz, { into: g, rx: HALF, v: 8 });
    parent = g; add(rbox(.02, .05, .006, .002), M.alu, gx - .02, gy - .022, gz + gl / 2 + .012);
    // front intake, slightly behind the glass, and the rear exhaust
    for (let i = 0; i < 3; i++) fan(.118, .02, y0 + .078 + i * .124, z1 - .014, { into: g, ring: i === 1 ? 0xffe0c0 : 0xffe0c0, v: 7 });
    fan(.112, -.02, my + .07, -z1 + .03, { into: g, ring: 0xffe0c0, v: 7 }); parent = g;
    // sleeved cables: board power, graphics power, and a loom into the basement
    const sleeve = [std(0x2a2a2d, .9), std(0x7a1020, .9)];
    for (let i = 0; i < 8; i++) { const y = my - .01 + i * .0058; add(tube([[bx - .008, y, mz + MW / 2 - .012], [bx - .034 - i % 2 * .004, y + .001, mz + MW / 2 + .004], [bx - .026, y - .002, mz + MW / 2 + .028], [bx + .004, y - .004, mz + MW / 2 + .036]], .0021, 18, 7), sleeve[i % 4 === 1 ? 1 : 0], 0, 0, 0); }
    for (let i = 0; i < 6; i++) { const z = gz + .06 + i * .0052; add(tube([[gx - .035, gy + .005, z], [gx - .04, gy + .04, z + .004], [gx + .01, gy + .038, z + .02], [bx - .004, gy + .012, z + .05]], .0021, 22, 7), sleeve[i % 3 === 1 ? 1 : 0], 0, 0, 0); }
    // top panel: power button, ports, vent
    add(cyl(.007, .007, .002, 32), M.alu, .075, y0 + H + .001, z1 - .03); add(new THREE.TorusGeometry(.0074, .0005, 6, 40).rotateX(HALF), M.warm, .075, y0 + H + .001, z1 - .03, false, false);
    // inside light: warm white, with crimson only at the edges
    const inside = new THREE.PointLight(0xffe2c6, .55, .62, 1.5); inside.position.set(-.05, ry - .06, .08); g.add(inside);

  }
}
