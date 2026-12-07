// Joelito OS: the 3D gaming desk you see before logging in.
// The live OS (#screen) is pinned onto the 3D monitor with a CSS matrix3d,
// so it stays real HTML. Clicking flies the camera into the monitor.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const html = document.documentElement;
const OS = window.__os;
const SW = 1440, SH = 900; // CSS size the OS is laid out at while on the monitor

if (OS && html.classList.contains('pre')) {
  try { await init(); } catch (e) { console.warn('3D desk unavailable, using the 2D desk', e); OS.fallback(); }
}

async function init() {
  const room = document.getElementById('room');
  const scr = OS.scr;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- renderer ----------
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 760 ? 1.5 : 1.75));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  room.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050304);
  scene.fog = new THREE.Fog(0x050304, 3.2, 7);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.32;

  const camera = new THREE.PerspectiveCamera(36, innerWidth / innerHeight, 0.05, 30);

  // ---------- helpers ----------
  const std = (color, roughness = 0.5, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const rgb = []; // emissive materials that cycle colour
  const glow = (phase = 0, intensity = 3) => { const m = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xE4152F, emissiveIntensity: intensity }); rgb.push({ m, phase }); return m; };
  let parent = scene; // where new meshes go (a group while building one)
  const mesh = (geo, mat, x = 0, y = 0, z = 0, { cast = true, receive = true } = {}) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = receive; parent.add(o); return o; };
  const group = () => { const g = new THREE.Group(); scene.add(g); parent = g; return g; };
  const endGroup = () => { parent = scene; };
  const rbox = (w, h, d, r = 0.008) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2));

  const DY = 0.75; // desk top height (metres)

  // ---------- room ----------
  const wallMat = std(0x0d0809, 0.92);
  mesh(new THREE.PlaneGeometry(10, 5), wallMat, 0, 1.6, -0.76, { cast: false });
  const floor = mesh(new THREE.PlaneGeometry(10, 10), std(0x0a0607, 0.6), 0, 0, 0, { cast: false });
  floor.rotation.x = -Math.PI / 2;

  // soft red light on the wall behind the monitor (bias lighting)
  const haloTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, 'rgba(255,60,80,1)'); gr.addColorStop(.45, 'rgba(228,21,47,.45)'); gr.addColorStop(1, 'rgba(228,21,47,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const halo = mesh(new THREE.PlaneGeometry(2.1, 1.35), new THREE.MeshBasicMaterial({ map: haloTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .38 }), 0, 1.24, -0.755, { cast: false, receive: false });

  // LED strip along the wall
  mesh(new THREE.BoxGeometry(3.2, 0.008, 0.008), glow(0, 2.2), 0, DY + 0.33, -0.75, { cast: false });

  // hexagon light panels (left wall)
  const gHex = group();
  const hexR = 0.105, hexes = [[0, 0], [1, 0], [0.5, 1], [1.5, 1], [-0.5, 1], [0, 2], [1, 2]];
  hexes.forEach(([q, r], i) => {
    const x = -1.02 + q * hexR * Math.sqrt(3) * 1.04, y = 1.5 + r * hexR * 1.5 * 1.04;
    const frame = mesh(new THREE.CylinderGeometry(hexR, hexR, 0.018, 6), std(0x0d0a0b, .4, .3), x, y, -0.745, { cast: false });
    frame.rotation.set(Math.PI / 2, 0, 0);
    const face = mesh(new THREE.CylinderGeometry(hexR * .84, hexR * .84, 0.02, 6), glow(i * .9, i % 3 === 1 ? 1.2 : 2.6), x, y, -0.742, { cast: false });
    face.rotation.copy(frame.rotation);
  });
  endGroup();

  // neon sign (right wall)
  try { await Promise.race([document.fonts.load("italic 600 140px 'Playfair Display'"), new Promise(r => setTimeout(r, 1500))]); } catch (e) { }
  const neonTex = (() => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 300;
    const g = c.getContext('2d');
    g.font = "italic 600 170px 'Playfair Display', Georgia, serif"; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = '#ff2a44'; g.shadowBlur = 28; g.fillStyle = '#ffd6dc';
    for (let i = 0; i < 3; i++) g.fillText('Joelito.', 512, 150);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const gNeon = group();
  const neonMat = new THREE.MeshBasicMaterial({ map: neonTex, transparent: true, color: new THREE.Color(1.5, 1.5, 1.5), toneMapped: false, depthWrite: false });
  mesh(new THREE.PlaneGeometry(0.62, 0.18), neonMat, 0.82, 1.78, -0.74, { cast: false, receive: false });
  const neonLight = new THREE.PointLight(0xff3350, 0.5, 1.2, 2); neonLight.position.set(0.82, 1.74, -0.55); parent.add(neonLight);
  endGroup();

  // shelf under the neon with a few books
  const gShelf = group();
  mesh(rbox(0.5, 0.022, 0.14, .004), std(0x2a1915, .55), 0.82, 1.47, -0.69);
  [[0.64, .15, 0x8E0B1C], [0.675, .13, 0xe8e2df], [0.71, .16, 0x2b2224], [0.745, .12, 0xC8102E]].forEach(([x, h, c]) => mesh(rbox(0.03, h, 0.11, .003), std(c, .6), x, 1.481 + h / 2, -0.69));
  endGroup();

  // ---------- desk ----------
  mesh(rbox(2.7, 0.05, 0.86, .01), std(0x1b1112, .38, .05), 0, DY - 0.025, -0.2);
  mesh(new THREE.BoxGeometry(2.7, 0.005, 0.005), glow(.5, 2.2), 0, DY - 0.03, 0.233, { cast: false });
  [-1.25, 1.25].forEach(x => mesh(new THREE.BoxGeometry(0.06, DY - 0.05, 0.7), std(0x0c0809, .5, .3), x, (DY - 0.05) / 2, -0.2));

  // deskmat with a glowing rim
  mesh(rbox(1.3, 0.004, 0.44, .002), std(0x0e0e11, .95), 0.04, DY + 0.0035, 0.03);
  mesh(new THREE.BoxGeometry(1.315, 0.0025, 0.455), glow(1.2, 1.8), 0.04, DY + 0.0013, 0.03, { cast: false });

  // ---------- monitor ----------
  const MW = 0.96, MH = 0.6, MC = new THREE.Vector3(0, DY + 0.47, -0.34);
  mesh(rbox(MW + 0.026, MH + 0.03, 0.032, .006), std(0x08080a, .32, .45), MC.x, MC.y - 0.006, MC.z - 0.017);
  mesh(rbox(0.3, 0.2, 0.05, .02), std(0x0b0b0d, .4, .4), MC.x, MC.y - 0.02, MC.z - 0.055);
  const screenPlane = mesh(new THREE.PlaneGeometry(MW, MH), new THREE.MeshBasicMaterial({ color: 0x000000 }), MC.x, MC.y, MC.z + 0.0005, { cast: false, receive: false });
  mesh(rbox(0.06, 0.32, 0.03, .008), std(0x18181b, .28, .85), MC.x, DY + 0.17, MC.z - 0.08);
  mesh(rbox(0.36, 0.012, 0.22, .005), std(0x18181b, .28, .85), MC.x, DY + 0.006, MC.z - 0.04);
  mesh(new THREE.BoxGeometry(0.14, 0.004, 0.004), glow(2, 3), MC.x, DY + 0.0125, MC.z + 0.07, { cast: false });
  const screenLight = new THREE.PointLight(0xff9aa6, 0.9, 1.8, 2); screenLight.position.set(0, MC.y - 0.1, MC.z + 0.35); scene.add(screenLight);

  // ---------- keyboard ----------
  const KX = -0.05, KZ = 0.07;
  mesh(rbox(0.45, 0.022, 0.155, .007), std(0x111114, .35, .35), KX, DY + 0.015, KZ);
  mesh(new THREE.BoxGeometry(0.462, 0.003, 0.167), glow(1.6, 2.4), KX, DY + 0.0045, KZ, { cast: false });
  mesh(new THREE.PlaneGeometry(0.43, 0.135).rotateX(-Math.PI / 2), glow(1.6, 1.7), KX, DY + 0.0262, KZ, { cast: false });
  const keyGeo = rbox(0.0235, 0.012, 0.0235, .003), cols = 16, rows = 5;
  const keys = new THREE.InstancedMesh(keyGeo, std(0x1c1c21, .55, .1), cols * rows);
  const dummy = new THREE.Object3D(); let n = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    dummy.position.set(KX - 0.2 + c * 0.0267, DY + 0.0325, KZ - 0.054 + r * 0.027); dummy.updateMatrix(); keys.setMatrixAt(n++, dummy.matrix);
  }
  keys.castShadow = true; keys.receiveShadow = true; scene.add(keys);

  // ---------- mouse ----------
  const mouse = mesh(new THREE.SphereGeometry(0.032, 32, 20), std(0x0f0f12, .3, .25), 0.4, DY + 0.017, 0.08);
  mouse.scale.set(1, 0.5, 1.65);
  mesh(new THREE.SphereGeometry(0.0045, 12, 8), glow(2.4, 5), 0.4, DY + 0.031, 0.11, { cast: false });

  // ---------- PC tower with RGB fans ----------
  const gTower = group();
  const TX = 1.02, TZ = -0.3, TW = 0.24, TH = 0.52, TD = 0.46;
  mesh(rbox(TW, TH, TD, .012), std(0x09090b, .35, .55), TX, DY + TH / 2, TZ);
  const fans = [];
  [0.13, 0.27, 0.41].forEach((h, i) => {
    const g = new THREE.Group(); g.position.set(TX, DY + h, TZ + TD / 2 + 0.004); parent.add(g);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.0065, 12, 56), glow(i * .7, 4)); g.add(ring);
    const blades = new THREE.Group(); g.add(blades);
    for (let b = 0; b < 7; b++) {
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.016, 0.002), std(0x1a1a1f, .4, .2));
      bl.position.set(Math.cos(b / 7 * Math.PI * 2) * 0.03, Math.sin(b / 7 * Math.PI * 2) * 0.03, 0);
      bl.rotation.z = b / 7 * Math.PI * 2 + 0.6; blades.add(bl);
    }
    blades.add(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.006, 20).rotateX(Math.PI / 2), std(0x111114, .3, .4)));
    fans.push(blades);
  });
  // glass side panel facing the camera, with a glowing interior
  const glass = mesh(new THREE.PlaneGeometry(TD - 0.04, TH - 0.05), new THREE.MeshPhysicalMaterial({ color: 0x101014, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.28, clearcoat: 1 }), TX - TW / 2 - 0.001, DY + TH / 2, TZ, { cast: false });
  glass.rotation.y = -Math.PI / 2;
  const inner = mesh(new THREE.PlaneGeometry(TD - 0.06, TH - 0.07), glow(3, 0.55), TX + TW / 2 - 0.02, DY + TH / 2, TZ, { cast: false });
  inner.rotation.y = -Math.PI / 2;
  [0, 1, 2, 3].forEach(i => mesh(new THREE.BoxGeometry(0.008, 0.12, 0.012), glow(i * .4, 3.5), TX + 0.03, DY + 0.36, TZ - 0.12 + i * 0.022, { cast: false }));
  mesh(rbox(0.03, 0.06, 0.28, .004), std(0x15151a, .4, .5), TX + 0.01, DY + 0.22, TZ);
  const pcLight = new THREE.PointLight(0xE4152F, 0.8, 1, 2); pcLight.position.set(TX - 0.2, DY + 0.3, TZ + 0.1); parent.add(pcLight);
  endGroup();

  // ---------- headset on a stand ----------
  const gHead = group();
  const HX = -0.98, HZ = -0.26;
  mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.014, 32), std(0x0d0d10, .35, .5), HX, DY + 0.007, HZ);
  mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.3, 16), std(0x1a1a1e, .3, .8), HX, DY + 0.16, HZ);
  mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.004, 32), glow(4, 2.5), HX, DY + 0.001, HZ, { cast: false });
  const band = mesh(new THREE.TorusGeometry(0.088, 0.013, 14, 48, Math.PI), std(0x121215, .45, .2), HX, DY + 0.235, HZ);
  band.rotation.y = Math.PI / 2;
  [-1, 1].forEach(s => {
    const cup = mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.04, 32), std(0x0f0f12, .5, .2), HX, DY + 0.215, HZ + s * 0.088);
    cup.rotation.x = Math.PI / 2;
    const ring = mesh(new THREE.TorusGeometry(0.04, 0.004, 10, 40), glow(4 + s, 3.5), HX, DY + 0.215, HZ + s * 0.109, { cast: false });
  });

  endGroup();

  // ---------- mug ----------
  const gMug = group();
  mesh(new THREE.CylinderGeometry(0.038, 0.034, 0.1, 32), std(0xC8102E, .32, .05), -0.62, DY + 0.05, 0.04);
  const handle = mesh(new THREE.TorusGeometry(0.024, 0.007, 10, 24), std(0xC8102E, .32), -0.583, DY + 0.052, 0.04);
  handle.rotation.y = 0;
  endGroup();

  // ---------- lights ----------
  scene.add(new THREE.HemisphereLight(0x2a1a1e, 0x050304, 0.6));
  const spot = new THREE.SpotLight(0xfff0e8, 26, 5, 0.6, 0.85, 1.6);
  spot.position.set(0.35, 2.7, 0.9); spot.target.position.set(0, DY, -0.2);
  spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0004; spot.shadow.radius = 4;
  scene.add(spot, spot.target);
  const bias = new THREE.PointLight(0xE4152F, 1.4, 2.2, 2); bias.position.set(0, MC.y, -0.62); scene.add(bias);
  const hexLight = new THREE.PointLight(0xff2a50, 0.7, 1.4, 2); hexLight.position.set(-0.9, 1.65, -0.5); scene.add(hexLight);

  // ---------- post-processing: bloom makes the RGB glow ----------
  const rt = new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.5, 0.45, 0.86);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // ---------- camera framing ----------
  const target = new THREE.Vector3(), base = { pos: new THREE.Vector3(), look: new THREE.Vector3() };
  function frame() {
    const a = innerWidth / innerHeight;
    camera.aspect = a; camera.updateProjectionMatrix();
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const portrait = a < 1;
    // portrait (phones): monitor fills ~90% of the width; gear moves in close
    const d = portrait ? (MW / 0.9) / (2 * tan * a) : Math.max(1.75, 3.35 / a);
    base.pos.set(0, DY + (portrait ? 0.62 : 0.5) + d * 0.06, MC.z + d);
    base.look.set(0, DY + (portrait ? 0.22 : 0.32), MC.z);
    gHex.visible = gShelf.visible = hexLight.visible = !portrait;
    gNeon.position.set(portrait ? -0.82 : 0, portrait ? 0.16 : 0, 0);
    gTower.position.set(portrait ? -0.34 : 0, 0, 0);
    gHead.position.set(portrait ? 0.38 : 0, 0, 0);
    gMug.position.set(portrait ? 0.24 : 0, 0, portrait ? 0.17 : 0);
    renderer.setSize(innerWidth, innerHeight, false);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(innerWidth, innerHeight);
    bloom.setSize(innerWidth, innerHeight);
  }
  frame();
  addEventListener('resize', frame);
  // intro: start a little higher and further back, glide in
  camera.position.copy(base.pos).add(new THREE.Vector3(0.25, 0.25, 0.7));
  const look = base.look.clone().add(new THREE.Vector3(0, 0.1, 0));
  camera.lookAt(look);

  // ---------- pin the HTML screen onto the 3D monitor ----------
  const corners = [[-MW / 2, MH / 2], [MW / 2, MH / 2], [-MW / 2, -MH / 2], [MW / 2, -MH / 2]].map(([x, y]) => new THREE.Vector3(MC.x + x, MC.y + y, MC.z + 0.001));
  const v = new THREE.Vector3();
  function pin() {
    const dst = [];
    for (const c of corners) { v.copy(c).project(camera); dst.push((v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight); }
    scr.style.transform = matrix3d(SW, SH, dst);
  }

  // ---------- animation ----------
  const pointer = { x: 0, y: 0 };
  addEventListener('pointermove', e => { pointer.x = e.clientX / innerWidth * 2 - 1; pointer.y = e.clientY / innerHeight * 2 - 1; });
  let mode = 'intro', t0 = performance.now(), fly = null, running = true;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const clock = new THREE.Clock();
  const col = new THREE.Color();

  function tick() {
    if (!running) return;
    requestAnimationFrame(tick);
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;

    // RGB wave in the red/pink family
    for (const { m, phase } of rgb) m.emissive.copy(col.setHSL((0.985 + 0.035 * Math.sin(t * 0.9 - phase)) % 1, 1, 0.5));
    bias.color.copy(col.setHSL((0.99 + 0.02 * Math.sin(t * 0.9)) % 1, 1, 0.5));
    if (!reduce) fans.forEach((f, i) => f.rotation.z -= dt * (9 + i));
    neonMat.opacity = Math.sin(t * 13) > 0.97 && (t % 7) < 0.4 ? 0.55 : 1;

    if (mode === 'intro') {
      const k = Math.min(1, (performance.now() - t0) / 2200), e = ease(k);
      camera.position.lerp(base.pos, reduce ? 1 : 0.035 + e * 0.05);
      look.lerp(base.look, 0.06);
      if (k >= 1) mode = 'idle';
    } else if (mode === 'idle') {
      const px = reduce ? 0 : pointer.x, py = reduce ? 0 : pointer.y;
      target.set(base.pos.x + px * 0.16, base.pos.y - py * 0.07, base.pos.z);
      camera.position.lerp(target, 0.05);
      look.lerp(base.look, 0.08);
    } else if (fly) {
      const k = Math.min(1, (performance.now() - fly.start) / fly.dur), e = ease(k);
      camera.position.lerpVectors(fly.fromPos, fly.toPos, e);
      look.lerpVectors(fly.fromLook, fly.toLook, e);
      if (k >= 1) { const cb = fly.done; fly = null; mode = 'still'; if (cb) { cb(); if (!running) return; } }
    }
    if (!running) return;
    camera.lookAt(look);
    pin();
    composer.render();
  }

  // camera distance at which the monitor exactly covers the browser window
  function coverPos() {
    const a = innerWidth / innerHeight, tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const d = a < 1 ? MW / (2 * tan * a) : Math.min(MH / (2 * tan), MW / (2 * tan * a)) * 0.995;
    return new THREE.Vector3(MC.x, MC.y, MC.z + d);
  }

  window.__desk3d = {
    ready: true,
    zoom(done) {
      if (mode === 'fly') return;
      mode = 'fly';
      fly = { start: performance.now(), dur: reduce ? 1 : 1300, fromPos: camera.position.clone(), toPos: coverPos(), fromLook: look.clone(), toLook: MC.clone(), done };
    },
    pause() { running = false; },
    back() {
      if (!running) { running = true; clock.getDelta(); requestAnimationFrame(tick); }
      camera.position.copy(coverPos()); look.copy(MC); camera.lookAt(look); pin();
      mode = 'fly';
      fly = { start: performance.now(), dur: reduce ? 1 : 1300, fromPos: camera.position.clone(), toPos: base.pos.clone(), fromLook: MC.clone(), toLook: base.look.clone(), done: () => { mode = 'idle'; } };
    }
  };

  pin();
  html.classList.add('three');
  html.classList.remove('pre');
  OS.startBoot();
  requestAnimationFrame(tick);
}

// CSS matrix3d that maps a w×h box onto 4 screen points (tl, tr, bl, br)
function matrix3d(w, h, d) {
  const adj = m => [m[4] * m[8] - m[5] * m[7], m[2] * m[7] - m[1] * m[8], m[1] * m[5] - m[2] * m[4], m[5] * m[6] - m[3] * m[8], m[0] * m[8] - m[2] * m[6], m[2] * m[3] - m[0] * m[5], m[3] * m[7] - m[4] * m[6], m[1] * m[6] - m[0] * m[7], m[0] * m[4] - m[1] * m[3]];
  const mm = (a, b) => { const c = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { let s = 0; for (let k = 0; k < 3; k++) s += a[3 * i + k] * b[3 * k + j]; c[3 * i + j] = s; } return c; };
  const mv = (m, x) => [m[0] * x[0] + m[1] * x[1] + m[2] * x[2], m[3] * x[0] + m[4] * x[1] + m[5] * x[2], m[6] * x[0] + m[7] * x[1] + m[8] * x[2]];
  const basis = p => { const m = [p[0], p[2], p[4], p[1], p[3], p[5], 1, 1, 1], v = mv(adj(m), [p[6], p[7], 1]); return mm(m, [v[0], 0, 0, 0, v[1], 0, 0, 0, v[2]]); };
  const t = mm(basis(d), adj(basis([0, 0, w, 0, 0, h, w, h])));
  for (let i = 0; i < 9; i++) t[i] /= t[8];
  return `matrix3d(${t[0]},${t[3]},0,${t[6]},${t[1]},${t[4]},0,${t[7]},0,0,1,0,${t[2]},${t[5]},0,${t[8]})`;
}
