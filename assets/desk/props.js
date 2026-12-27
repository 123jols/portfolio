// Everything on the desk and the shelf. Each builder fills the group that desk3d.js gives it.
import * as THREE from 'three';
import { HALF, CRIMSON } from './kit.js';

export function headphones(K, g) { // around-ear, on a walnut and steel stand
  const { add, cyl, tube, torus, lathe, M, std } = K; K.parent = g;
  add(lathe([[0, 0], [.066, 0], [.067, .002], [.067, .011], [.0655, .0135], [0, .0135]], 64), M.walnut);
  add(cyl(.0052, .0052, .268, 20), M.steel, 0, .146, 0); add(cyl(.011, .012, .006, 28), M.steel, 0, .0155, 0);
  add(tube([[0, .268, -.034], [0, .2765, -.026], [0, .279, 0], [0, .2765, .026], [0, .268, .034]], .0075, 20, 14), M.steel);
  const arc = (r, a0, y = .186) => Array.from({ length: 11 }, (_, i) => { const a = a0 + (Math.PI - 2 * a0) * i / 10; return [Math.cos(a) * r * .94, y + Math.sin(a) * r * 1.04, 0]; });
  const strap = (r, a0, thick, wide, mat) => { // a flat band: a tube squashed along the arc and widened front to back
    const c = new THREE.CatmullRomCurve3(arc(r, a0).map(p => new THREE.Vector3(...p))), s = 48, n = 14, P = [], N = [], U = [], I = [];
    for (let i = 0; i <= s; i++) { const p = c.getPointAt(i / s), t = c.getTangentAt(i / s), nx = t.y, ny = -t.x; for (let j = 0; j <= n; j++) { const a = j / n * Math.PI * 2, q = v => Math.sign(v) * Math.pow(Math.abs(v), .5), u = q(Math.cos(a)) * thick, w = q(Math.sin(a)) * wide * (1 - .25 * Math.pow(Math.abs(i / s * 2 - 1), 3)); P.push(p.x + nx * u, p.y + ny * u, w); U.push(i / s * 8, j / n * 2); if (i < s && j < n) { const k = i * (n + 1) + j; I.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2); } } }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); b.setIndex(I); b.computeVertexNormals(); return add(b, mat);
  };
  strap(.0915, .1, .0022, .0125, M.dark); strap(.0845, .3, .0048, .0155, M.cloth);
  for (const s of [-1, 1]) {
    add(tube([[s * .0855, .197, 0], [s * .0875, .18, 0], [s * .0875, .168, 0]], .0034, 10, 12), M.steel);
    add(torus(.0405, .0024, 10, 40).rotateY(HALF).scale(1, 1.08, 1), M.dark, s * .0855, .135, 0); // yoke
    const cup = new THREE.Group(); cup.position.set(s * .077, .135, 0); cup.rotation.z = s * .05; g.add(cup); K.parent = cup;
    const oval = o => { o.scale.y = 1.13; return o; }, turn = -s * HALF;
    const shell = add(lathe([[0, .0215], [.026, .0215], [.0275, .02], [.0285, .0188], [.034, .0165], [.0378, .0105], [.0385, .004], [.0378, 0], [0, 0]].reverse(), 56), M.black); shell.rotation.z = turn; shell.scale.x = 1.13;
    const ring = add(torus(.0272, .0011, 8, 56).rotateY(HALF), M.steel, s * .0205, 0, 0, false); oval(ring);
    const cap = add(new THREE.CircleGeometry(.0262, 48).rotateY(s * HALF), M.cloth, s * .0217, 0, 0, false); oval(cap);
    oval(add(torus(.0285, .0112, 18, 52).rotateY(HALF).scale(.95, 1, 1), M.leather, -s * .0085, 0, 0));
    oval(add(new THREE.CircleGeometry(.021, 32).rotateY(-s * HALF), M.cloth, -s * .0045, 0, 0, false));
    K.parent = g;
  }
  K.bake(g); K.parent = g; K.blob(.135, .135, 0, 0, .85);
}

export function mug(K, g) { // hand-thrown stoneware, unglazed foot, iron-coloured rim, on a cork coaster
  const { add, cyl, tube, lathe, M, std, paint, rnd } = K; K.parent = g;
  add(cyl(.05, .05, .005, 48), std(0x8a6a4a, .95, 0, { bumpMap: K.grain, bumpScale: .8 }), 0, .0026, 0);
  const glaze = paint(1024, 512, (c, w, h) => { // v runs from the foot, over the rim, to the bottom inside
    c.fillStyle = '#cfc6b6'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(${rnd() > .5 ? '255,248,235' : '120,100,80'},${rnd() * .07})`; c.fillRect(0, rnd() * h, w, 2 + rnd() * 9); }
    for (let i = 0; i < 620; i++) { c.fillStyle = `rgba(74,52,36,${.2 + rnd() * .5})`; c.beginPath(); c.arc(rnd() * w, rnd() * h, .5 + rnd() * rnd() * 2.4, 0, 7); c.fill(); }
    const y = v => h * (1 - v); // foot, then the rim
    const q = c.createLinearGradient(0, y(.2), 0, y(.12)); q.addColorStop(0, 'rgba(122,92,68,0)'); q.addColorStop(.4, '#8a6b50'); q.addColorStop(1, '#8a6b50'); c.fillStyle = q; c.fillRect(0, y(.2), w, h);
    const r = c.createLinearGradient(0, y(.64), 0, y(.5)); r.addColorStop(0, 'rgba(96,60,38,0)'); r.addColorStop(.42, 'rgba(96,60,38,.95)'); r.addColorStop(.6, 'rgba(96,60,38,.8)'); r.addColorStop(1, 'rgba(96,60,38,0)'); c.fillStyle = r; c.fillRect(0, y(.64), w, y(.5) - y(.64));
  });
  const rings = K.tile(paint(4, 256, (c, w, h) => { for (let y = 0; y < h; y++) { const v = 128 + Math.sin(y * .42) * 40 + (rnd() - .5) * 26; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(0, y, w, 1); } }, false), 1);
  const clay = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: glaze, roughness: .46, bumpMap: rings, bumpScale: .7, clearcoat: .5, clearcoatRoughness: .28, envMapIntensity: 1.1 });
  const y0 = .005, prof = [[0, 0], [.029, 0], [.0325, .002], [.0338, .008], [.036, .014], [.0385, .03], [.0394, .05], [.0392, .07], [.0398, .083], [.0396, .0862], [.0384, .0872], [.0372, .0858], [.0366, .07], [.0366, .04], [.034, .016], [.028, .009], [0, .008]];
  add(lathe(prof, 72), clay, 0, y0, 0);
  const hg = tube([[.0375, .069, 0], [.05, .0725, 0], [.0615, .064, 0], [.0625, .046, 0], [.053, .031, 0], [.0372, .0245, 0]], .0052, 40, 14).scale(1, 1, 1.35); const uv = hg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .4, .3 + uv.getY(i) * .1);
  add(hg, clay, 0, y0, 0);
  add(new THREE.CircleGeometry(.0366, 40).rotateX(-HALF), std(0x1f0f07, .14), 0, y0 + .07, 0, false);
  add(new THREE.RingGeometry(.0335, .0366, 40).rotateX(-HALF), std(0x5a3219, .3), 0, y0 + .0702, 0, false);
  K.blob(.1, .1, 0, 0, .9);
}

// Books. The spines carry the names of my own projects.
const BOOKS = [ // title, colour, ink, thickness, height, depth, style
  ['TransitGo', '#1d4a35', '#efe6d0', .03, .205, 0], ['FORME', '#d8cfbf', '#2a2622', .022, .222, 1], ['SignBridge', '#23242c', '#d9b98a', .035, .213, 2], ['JYN', '#7d1322', '#f3e7d6', .026, .196, 1],
  ['Low Tide', '#c9b48f', '#5a1b1b', .019, .186, 0], ['Liloan in Six Stamps', '#2d3a57', '#e9dcc2', .033, .216, 2], ['Nova', '#e2dacb', '#8d2f1c', .017, .19, 1], ['Afterglow', '#3a1a1f', '#e6a083', .028, .203, 0]
];
export function bookMaker(K) {
  const { add, rbox, std, M, paint, rnd } = K, W = 2048, H = 512, n = BOOKS.length;
  const atlas = paint(W, H, g => BOOKS.forEach(([title, bg, ink, t, h, style], i) => { // spines drawn lying on their side, one row each
    const y = i * H / n, rh = H / n; g.save(); g.beginPath(); g.rect(0, y, W, rh); g.clip(); g.fillStyle = bg; g.fillRect(0, y, W, rh);
    for (let k = 0; k < 500; k++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '0,0,0'},${rnd() * .07})`; g.fillRect(rnd() * W, y + rnd() * rh, 20 + rnd() * 90, 1); }
    const sh = g.createLinearGradient(0, y, 0, y + rh); sh.addColorStop(0, 'rgba(0,0,0,.4)'); sh.addColorStop(.2, 'rgba(0,0,0,0)'); sh.addColorStop(.8, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.4)'); g.fillStyle = sh; g.fillRect(0, y, W, rh);
    g.fillStyle = ink; g.textBaseline = 'middle'; const k = h / t / (W / rh); // keeps letters in proportion on a spine of this shape
    g.translate(0, y + rh / 2); g.save(); g.translate(style === 1 ? 200 : 330, 2); g.scale(1 / k, 1); g.font = style === 2 ? '600 27px "Instrument Sans",sans-serif' : '600 34px "Instrument Sans",sans-serif'; if (style === 1) g.letterSpacing = '4px'; g.fillText(title, 0, 0); g.restore();
    if (style === 0) for (const x of [150, 176, 1860]) g.fillRect(x, -rh / 2, 7, rh);
    if (style === 1) { g.fillRect(1800, -9, 64, 18); }
    if (style === 2) { g.globalAlpha = .8; g.fillRect(110, -rh / 2 + 7, 1820, 1.6); g.fillRect(110, rh / 2 - 9, 1820, 1.6); }
    g.restore();
  }));
  const pages = K.tile(paint(64, 64, c => { c.fillStyle = '#d6ccb6'; c.fillRect(0, 0, 64, 64); for (let i = 0; i < 64; i++) { c.fillStyle = `rgba(110,90,64,${rnd() * .34})`; c.fillRect(i, 0, 1, 64); } }), 1), pageMat = std(0xffffff, .95, 0, { map: pages });
  const spine = std(0xffffff, .78, 0, { map: atlas, bumpMap: K.weave, bumpScale: .25, roughnessMap: K.grain });
  return function book(i, x, y, z, rot) { // stands on its lower edge, spine towards +z
    const [, bg, , t, h] = BOOKS[i], d = .132 + i % 3 * .006, g = new THREE.Group(), into = K.parent; into.add(g); K.parent = g;
    const cover = std(new THREE.Color(bg), .8, 0, { roughnessMap: K.grain, bumpMap: K.grain, bumpScale: .12 });
    const R = t * .62, a = Math.asin(t / 2 / R), sg = new THREE.CylinderGeometry(R, R, h, 14, 1, true, -a, a * 2), uv = sg.attributes.uv;
    for (let k = 0; k < uv.count; k++) { const u = uv.getX(k), v = uv.getY(k); uv.setXY(k, 1 - v, 1 - (i + 1 - u) / n); } // titles read from top to bottom
    add(sg, spine, 0, h / 2, d / 2 - R * Math.cos(a));
    for (const s of [-1, 1]) add(rbox(.0024, h, d, .0009, 1), cover, s * (t / 2 - .0012), h / 2, 0);
    add(new THREE.BoxGeometry(t - .0046, h - .008, d - .009), pageMat, 0, h / 2, -.0005); add(new THREE.BoxGeometry(t - .003, h, .003), cover, 0, h / 2, d / 2 - .003, false);
    g.position.set(x, y, z); rot && g.rotation.set(...rot, 'YXZ'); K.parent = into; g.userData.t = t; return t;
  };
}

export function photo(K, g, picture) { // a small walnut frame with a paper mat, leaning on its stand
  const { add, box, plate, M, std } = K, w = .125, h = .158, b = .011, lean = new THREE.Group(); lean.rotation.x = -.17; g.add(lean); K.parent = lean;
  const hole = new THREE.Path([[-w / 2 + b, b], [w / 2 - b, b], [w / 2 - b, h - b], [-w / 2 + b, h - b]].map(p => new THREE.Vector2(...p)));
  add(plate([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], .013, .0012, [hole]), M.walnut);
  add(box(w - .012, h - .012, .003), std(0x2a2521, .9), 0, h / 2, .003);
  add(new THREE.PlaneGeometry(w - .018, h - .018), std(0xf0e2c8, .92, 0, { bumpMap: K.grain, bumpScale: .1 }), 0, h / 2, .0052, false);
  add(new THREE.PlaneGeometry(.071, .071 * 1.25), std(0xffffff, .5, 0, { map: picture, envMapIntensity: .6, emissive: 0xffffff, emissiveMap: picture, emissiveIntensity: .1 }), 0, h / 2 + .002, .0056, false);
  K.bake(lean); K.parent = lean;
  add(new THREE.PlaneGeometry(w - .02, h - .02), new THREE.MeshPhysicalMaterial({ color: 0, roughness: .06, transparent: true, opacity: .08, envMapIntensity: 1.4, depthWrite: false }), 0, h / 2, .0085, false, false);
  K.parent = g; add(box(.03, .125, .003), std(0x2a2521, .9), 0, .06, -.041).rotation.x = .3; K.blob(.125, .05, 0, -.018, .8);
}

export function clapper(K, g) { // the film slate, leaning on the wall
  const { add, rbox, plate, cyl, M, std, paint, rnd } = K, w = .215, h = .145; K.parent = g;
  const slate = paint(1024, 700, (c, W, H) => {
    c.fillStyle = '#17181a'; c.fillRect(0, 0, W, H); for (let i = 0; i < 26; i++) { c.save(); c.translate(rnd() * W, rnd() * H); c.rotate(rnd() - .5); c.fillStyle = `rgba(230,230,225,${.012 + rnd() * .03})`; c.fillRect(-180, -24, 360, 30 + rnd() * 40); c.restore(); } // wiped chalk
    c.strokeStyle = '#e9e4d8'; c.lineWidth = 5; c.strokeRect(26, 26, W - 52, H - 52); const L = (a, b, d, e) => { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); };
    L(26, 190, W - 26, 190); L(26, 420, W - 26, 420); L(26, 560, W - 26, 560); L(350, 190, 350, 420); L(674, 190, 674, 420); L(600, 560, 600, H - 26);
    c.fillStyle = '#d8d2c4'; c.font = '600 27px "Instrument Sans",sans-serif'; for (const [s, x, y] of [['FILM', 48, 66], ['ROLL', 48, 228], ['SCENE', 372, 228], ['TAKE', 696, 228], ['MADE BY', 48, 456], ['PLACE', 48, 596], ['YEAR', 622, 596]]) c.fillText(s, x, y);
    c.fillStyle = '#f5f1e6'; c.textBaseline = 'alphabetic'; c.font = '600 84px "Instrument Sans",sans-serif'; c.fillText('Midnight Drive', 168, 146); c.font = '600 130px "Instrument Sans",sans-serif'; c.textAlign = 'center'; for (const [s, x] of [['A1', 188], ['1', 512], ['3', 842]]) c.fillText(s, x, 388);
    c.textAlign = 'left'; c.font = '600 62px "Instrument Sans",sans-serif'; c.fillText('Joelito Laurente', 196, 516); c.fillText('Cebu', 196, 650); c.fillText('2026', 740, 650);
  });
  const stripes = paint(1024, 96, (c, W, H) => { c.fillStyle = '#ece7db'; c.fillRect(0, 0, W, H); c.fillStyle = '#17181a'; for (let i = 0; i < 9; i++) { const x = i * 128 - 40; c.beginPath(); c.moveTo(x, H); c.lineTo(x + 64, H); c.lineTo(x + 128, 0); c.lineTo(x + 64, 0); c.fill(); } c.fillStyle = '#c8102e'; c.fillRect(0, 0, 74, H); });
  const face = (gw, gh, map) => new THREE.MeshStandardMaterial({ map, roughness: .62, roughnessMap: K.grain });
  add(rbox(w, h, .008, .002, 2), std(0x1c1c1f, .6), 0, h / 2, 0); add(new THREE.PlaneGeometry(w - .004, h - .004), face(0, 0, slate), 0, h / 2, .0042, false);
  const stick = (y, a) => { const s = new THREE.Group(); s.position.set(-w / 2 + .012, y, 0); s.rotation.z = a; g.add(s); K.parent = s; add(rbox(w, .02, .011, .0015, 2), M.walnut, w / 2 - .012, 0, 0); add(new THREE.PlaneGeometry(w - .003, .0178), face(0, 0, stripes), w / 2 - .012, 0, .0057, false); K.parent = g; };
  stick(h + .0105, 0); stick(h + .032, .17);
  add(plate([[-.011, -.017], [.013, -.017], [.013, .012], [.004, .02], [-.011, .02]], .0012, .0004), std(0x77797e, .4, .9), -w / 2 + .013, h + .02, .0062); for (const [x, y] of [[0, .012], [.007, .034], [0, .034]]) add(cyl(.0024, .0024, .0014, 14).rotateX(HALF), M.steel, -w / 2 + .012 + x, h + y - .002, .0078, false);
  K.bake(g); K.parent = g;
}

export function branch(K, g) { // a dark stoneware vase with one branch of plum blossom
  const { add, tube, lathe, M, std, rnd } = K; K.parent = g;
  add(lathe([[0, 0], [.027, 0], [.03, .002], [.043, .02], [.048, .043], [.043, .066], [.027, .086], [.0145, .098], [.0125, .112], [.0155, .123], [.0145, .1245], [.0108, .113], [.0125, .098], [0, .09]], 56), std(0x4d443d, .5, .05, { roughnessMap: K.grain, bumpMap: K.grain, bumpScale: .6, envMapIntensity: 1.2 }));
  const bark = std(0x3a2a22, .92, 0, { bumpMap: K.grain, bumpScale: .8 }), tips = [];
  const limb = (pts, r) => { const c = tube(pts, r, 26, 7), p = c.attributes.position, n = c.attributes.normal; for (let i = 0; i < p.count; i++) { const k = -r * .62 * Math.floor(i / 8) / 26; p.setXYZ(i, p.getX(i) + n.getX(i) * k, p.getY(i) + n.getY(i) * k, p.getZ(i) + n.getZ(i) * k); } add(c, bark); tips.push(new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q)))); };
  limb([[0, .06, 0], [.004, .13, .002], [-.012, .18, .008], [-.05, .222, .012], [-.082, .238, .02], [-.13, .272, .018]], .0036);
  limb([[-.014, .184, .008], [.004, .222, .014], [-.002, .262, .02], [.018, .3, .024]], .0022); limb([[-.052, .223, .012], [-.082, .216, .026], [-.116, .222, .034], [-.15, .21, .036]], .0019); limb([[-.09, .243, .02], [-.092, .27, .024], [-.108, .3, .022]], .0015); limb([[.001, .232, .015], [.026, .244, .02], [.046, .262, .022]], .0014);
  const petal = []; for (let i = 0; i < 5; i++) petal.push(new THREE.SphereGeometry(.0044, 8, 5).scale(1, .36, 1).translate(.0046, .0012, 0).rotateZ(.35).rotateY(i * 1.2566));
  const n = 34, flowers = new THREE.InstancedMesh(merge(petal), std(0xffffff, .8, 0, { side: THREE.DoubleSide }), n), hearts = new THREE.InstancedMesh(new THREE.SphereGeometry(.0015, 8, 6), std(0xe9c27c, .7), n), o = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(), col = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const c = tips[i % 5], u = i % 5 ? .3 + rnd() * .7 : .5 + rnd() * .5; c.getPointAt(Math.min(1, u), o.position); d.set(rnd() - .5, rnd() * .9 + .1, rnd() * .9 + .2).normalize(); o.quaternion.setFromUnitVectors(up, d); o.position.addScaledVector(d, .003); o.scale.setScalar(i % 6 === 5 ? .5 : .75 + rnd() * .45); o.updateMatrix();
    flowers.setMatrixAt(i, o.matrix); hearts.setMatrixAt(i, o.matrix.clone().multiply(new THREE.Matrix4().makeTranslation(0, .0022, 0))); flowers.setColorAt(i, col.setHSL(.965 + rnd() * .02, .5 + rnd() * .14, .34 + rnd() * rnd() * .42));
  }
  flowers.castShadow = true; g.add(flowers, hearts);
}
function merge(list) { // same attributes everywhere, so a plain join is enough
  const g = new THREE.BufferGeometry(); let c = 0; const P = [], N = [], I = []; for (const x of list) { P.push(...x.attributes.position.array); N.push(...x.attributes.normal.array); for (const i of x.index.array) I.push(i + c); c += x.attributes.position.count; }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}

export function notebook(K, g) { // an open sketchbook with thumbnail frames, and a pencil
  const { add, rbox, cyl, M, std, paint, rnd } = K; K.parent = g;
  const page = paint(1024, 720, (c, W, H) => {
    c.fillStyle = '#e4dccb'; c.fillRect(0, 0, W, H); for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(120,100,70,${rnd() * .05})`; c.fillRect(rnd() * W, rnd() * H, 30 * rnd(), 2); }
    const fold = c.createLinearGradient(W / 2 - 80, 0, W / 2 + 80, 0); fold.addColorStop(0, 'rgba(70,50,30,0)'); fold.addColorStop(.5, 'rgba(70,50,30,.5)'); fold.addColorStop(1, 'rgba(70,50,30,0)'); c.fillStyle = fold; c.fillRect(W / 2 - 80, 0, 160, H);
    c.strokeStyle = c.fillStyle = '#4a4440'; c.lineWidth = 3; const j = () => (rnd() - .5) * 4;
    for (let r = 0; r < 3; r++) for (let q = 0; q < 2; q++) { const x = 46 + q * 218, y = 50 + r * 210, w = 190, h = 108; for (let k = 0; k < 2; k++) { c.beginPath(); c.moveTo(x + j(), y + j()); c.lineTo(x + w + j(), y + j()); c.lineTo(x + w + j(), y + h + j()); c.lineTo(x + j(), y + h + j()); c.closePath(); c.stroke(); }
      c.beginPath(); const hy = y + 66 + r * 8 - q * 14; c.moveTo(x, hy); c.lineTo(x + 60, hy - 18 + q * 12); c.lineTo(x + 110, hy + 4); c.lineTo(x + w, hy - 12); c.stroke(); c.beginPath(); c.arc(x + 60 + q * 70, hy - 26 + r * 5, 11, 0, 7); c.stroke(); if (r === 1) { c.beginPath(); c.moveTo(x + 70, y + h); c.lineTo(x + 95, hy); c.lineTo(x + 120, y + h); c.stroke(); }
      c.fillRect(x, y + h + 16, 120 + rnd() * 50, 3); c.fillRect(x, y + h + 30, 60 + rnd() * 80, 3); }
    c.lineWidth = 4; c.strokeRect(590, 60, 380, 236); c.lineWidth = 2; c.strokeRect(590, 60, 380, 30); c.strokeRect(614, 116, 150, 154); for (let i = 0; i < 4; i++) c.fillRect(790, 124 + i * 28, 150 - i % 2 * 46, 3);
    c.strokeStyle = '#b5122b'; c.lineWidth = 5; c.beginPath(); c.ellipse(690, 194, 104, 98, .1, 0, 6.6); c.stroke(); c.fillStyle = '#4a4440'; for (let i = 0; i < 9; i++) c.fillRect(592, 360 + i * 34, 330 - (i * 53 % 140), 3);
  });
  add(rbox(.258, .004, .186, .0018, 1), std(0x25201d, .85, 0, { bumpMap: K.grain, bumpScale: .4 }), 0, .002, 0);
  const pg = new THREE.PlaneGeometry(.25, .178, 28, 1).rotateX(-HALF), p = pg.attributes.position; for (let i = 0; i < p.count; i++) { const x = Math.abs(p.getX(i)) / .125; p.setY(i, .0052 + .0075 * Math.sin(Math.min(1, x * 1.15) * Math.PI) * (1 - .35 * x)); } pg.computeVertexNormals();
  add(pg, std(0xffffff, .93, 0, { map: page }), 0, 0, 0, false);
  for (const s of [-1, 1]) add(rbox(.122, .0045, .176, .001, 1), M.paper, s * .0625, .0045, 0);
  const pen = new THREE.Group(); pen.position.set(.052, .0145, .02); pen.rotation.set(0, .62, 0); g.add(pen); K.parent = pen;
  add(cyl(.0034, .0034, .14, 6).rotateZ(HALF), std(0x9c1a2e, .42)); add(cyl(.0034, .0006, .015, 6).rotateZ(HALF), std(0xc9a77c, .8), -.0775, 0, 0); add(cyl(.0035, .0035, .009, 14).rotateZ(-HALF), M.brass, .074, 0, 0);
  K.parent = g; K.bake(g); K.parent = g; K.blob(.262, .19, 0, 0, .7);
}

export function mouse(K, g) {
  const { add, tube, M, std } = K; K.parent = g;
  const top = z => { const s = z / .06, q = Math.sign(s) * Math.pow(Math.abs(s), 1 / .82); return .004 + Math.pow(1 - q * q, .4) * .0365 * (1 - .22 * q * q + .13 * q) * .95; };
  const b = new THREE.SphereGeometry(1, 52, 32), p = b.attributes.position, sq = v => Math.sign(v) * Math.pow(Math.abs(v), .82);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), waist = 1 - .1 * Math.exp(-Math.pow((z + .05) / .35, 2)), hump = .0365 * (1 - .22 * z * z + .13 * z); p.setXYZ(i, sq(x) * .0315 * waist, y > 0 ? .004 + Math.pow(y, .8) * hump * .95 : .004 + y * .003, sq(z) * .06); } // tallest behind the middle, low at the buttons
  b.computeVertexNormals(); add(b, std(0x2e2e33, .52, .05, { roughnessMap: K.grain, envMapIntensity: 1.2 }), 0, 0, 0, false);
  const seam = [-.052, -.044, -.034, -.022, -.008, .004]; add(tube(seam.map(z => [0, top(z) + .0001, z]), .0008, 24, 6), M.deep, 0, 0, 0, false);
  for (const s of [-1, 1]) add(tube([[s * .002, top(.004) + .0001, .004], [s * .014, top(.007) - .0028, .007], [s * .0225, top(.012) - .0105, .012]], .0006, 14, 5), M.deep, 0, 0, 0, false);
  add(K.torus(.0075, .0034, 12, 28).rotateY(HALF), M.rubber, 0, top(-.034) - .0085, -.034, false); add(K.torus(.0076, .0036, 6, 24).rotateY(HALF).scale(.35, 1.01, 1.01), M.steel, 0, top(-.034) - .0085, -.034, false);
  for (const z of [-.012, .008]) add(K.rbox(.0024, .0062, .0165, .0011, 2), M.deep, -.0292, .0205, z, false).rotation.z = -.22;
  K.bake(g); K.parent = g; K.blob(.06, .115, 0, 0, .9, .0006);
}

// Compact mechanical keyboard. Returns press(code, depth): caps share one mesh and are moved in the vertex shader.
export function keyboard(K, g) {
  const { add, rbox, cyl, M, std, lit, paint, rnd } = K, U = .01905, GAP = .0011; K.parent = g;
  // [legend, width in units, look] · looks: a = alpha, m = modifier, x = accent
  const rows = [
    [['esc', 1, 'x'], ['F1', 1, 'a', .25], ['F2'], ['F3'], ['F4'], ['F5', 1, 'm', .25], ['F6', 1, 'm'], ['F7', 1, 'm'], ['F8', 1, 'm'], ['F9', 1, 'a', .25], ['F10'], ['F11'], ['F12'], ['del', 1, 'm', .25]],
    [['`~'], ['1!'], ['2@'], ['3#'], ['4$'], ['5%'], ['6^'], ['7&'], ['8*'], ['9('], ['0)'], ['-_'], ['=+'], ['backspace', 2, 'm'], ['home', 1, 'm']],
    [['tab', 1.5, 'm'], ...'QWERTYUIOP'.split('').map(c => [c]), ['[{'], [']}'], ['\\|', 1.5, 'm'], ['pgup', 1, 'm']],
    [['caps', 1.75, 'm'], ...'ASDFGHJKL'.split('').map(c => [c]), [';:'], ['\'"'], ['enter', 2.25, 'm'], ['pgdn', 1, 'm']],
    [['shift', 2.25, 'm'], ...'ZXCVBNM'.split('').map(c => [c]), [',<'], ['.>'], ['/?'], ['shift', 1.75, 'm'], ['↑', 1, 'm'], ['end', 1, 'm']],
    [['ctrl', 1.25, 'm'], ['win', 1.25, 'm'], ['alt', 1.25, 'm'], ['', 6.25, 'a'], ['alt', 1, 'm'], ['fn', 1, 'm'], ['ctrl', 1, 'm'], ['←', 1, 'm'], ['↓', 1, 'm'], ['→', 1, 'm']]
  ];
  const key = s => s.split('').map(c => 'Key' + c), CODES = ['Escape', ...Array.from({ length: 12 }, (_, i) => 'F' + (i + 1)), 'Delete', 'Backquote', ...'1234567890'.split('').map(c => 'Digit' + c), 'Minus', 'Equal', 'Backspace', 'Home', 'Tab', ...key('QWERTYUIOP'), 'BracketLeft', 'BracketRight', 'Backslash', 'PageUp', 'CapsLock', ...key('ASDFGHJKL'), 'Semicolon', 'Quote', 'Enter', 'PageDown', 'ShiftLeft', ...key('ZXCVBNM'), 'Comma', 'Period', 'Slash', 'ShiftRight', 'ArrowUp', 'End', 'ControlLeft', 'MetaLeft', 'AltLeft', 'Space', 'AltRight', 'Fn', 'ControlRight', 'ArrowLeft', 'ArrowDown', 'ArrowRight'];
  const COL = { a: ['#d8d2c6', '#2a2a2c'], m: ['#2c2c30', '#cfcac0'], x: ['#b5122b', '#f7f1ea'] };
  const cols = 16, cellW = 128, cells = rows.flat().length, rowsN = Math.ceil(cells / cols), W = cols * cellW, H = rowsN * cellW;
  const atlas = paint(W, H, c => rows.flat().forEach(([l, w = 1, k = 'a'], i) => {
    const x = i % cols * cellW, y = Math.floor(i / cols) * cellW; c.save(); c.beginPath(); c.rect(x, y, cellW, cellW); c.clip();
    c.fillStyle = COL[k][0]; c.fillRect(x, y, cellW, cellW); c.fillStyle = COL[k][1]; c.translate(x + 26, y + 26); c.scale(1 / w, 1); c.textBaseline = 'top';
    if (l.length === 2 && /[^\w←-↓]/.test(l[1])) { c.font = '600 30px "Instrument Sans",sans-serif'; c.fillText(l[1], 0, 0); c.fillText(l[0], 0, 40); }
    else { c.font = `600 ${l.length > 1 && !/^F\d/.test(l) ? 24 : /^F\d/.test(l) ? 28 : 40}px "Instrument Sans",sans-serif`; c.fillText(l, 0, 0); }
    c.restore();
  }));
  const P = [], UV = [], IDX = [], KEY = []; let idx = 0; const place = new THREE.Matrix4(), v = new THREE.Vector3();
  rows.forEach((row, r) => {
    let x = 0; const z = (r === 0 ? -.25 : 0) + r;
    for (const [, w = 1, , gap = 0] of row) {
      x += gap; const first = P.length / 3;
      keycap(P, UV, IDX, w * U - GAP, U - GAP, [.0098, .0096, .0088, .0083, .0086, .0088][r], idx % cols / cols, 1 - (Math.floor(idx / cols) + 1) / rowsN, 1 / cols, 1 / rowsN, w > 5);
      place.makeRotationX([.1, .075, .03, -.02, -.09, -.1][r]).setPosition((x + w / 2 - 8) * U, .0145 + (rnd() - .5) * .00025, (z - 2.5) * U);
      for (let i = first; i < P.length / 3; i++) { v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(place); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z; KEY.push(idx); }
      idx++; x += w;
    }
  });
  const caps = new THREE.BufferGeometry(); caps.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); caps.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); caps.setAttribute('aKey', new THREE.Float32BufferAttribute(KEY, 1)); caps.setIndex(IDX); caps.computeVertexNormals();
  const uKey = { value: new THREE.Vector4(-1, -1, -1, -1) }, uDown = { value: new THREE.Vector4() };
  const pbt = std(0xffffff, .62, 0, { map: atlas, bumpMap: K.grain, bumpScale: .1 });
  pbt.onBeforeCompile = s => { s.uniforms.uKey = uKey; s.uniforms.uDown = uDown; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aKey; uniform vec4 uKey, uDown;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y -= dot(step(abs(uKey - aKey), vec4(.5)), uDown);'); };
  const kw = 16 * U + .014, kd = 6.25 * U + .014, board = new THREE.Group(); board.rotation.x = .045; board.position.y = .004; g.add(board); K.parent = board;
  add(rbox(kw, .013, kd, .0045, 4), M.dark, 0, .0068, -.0012);
  add(new THREE.BoxGeometry(kw - .012, .0006, kd - .012), lit(0xffd9b0, .1), 0, .0136, -.0012, false);
  add(caps, pbt).userData.keep = true;
  for (const s of [-1, 1]) add(rbox(.03, .006, .008, .002), M.rubber, s * .11, -.001, -kd / 2 + .012);
  add(cyl(.0045, .0045, .006, 24), M.alu, kw / 2 - .018, .015, -kd / 2 + .0075, false);
  K.bake(board); K.parent = g; K.blob(.37, .15, 0, 0, .9, .0006);
  const down = []; // up to four keys at once
  return {
    press(code) { const i = CODES.indexOf(code); if (i < 0) return false; const slot = down.find(d => d.i === i) || (down.length < 4 ? (down.push({}), down[down.length - 1]) : down.shift() && (down.push({}), down[3])); slot.i = i; slot.t = 0; return true; },
    tick(dt) { // true while something moves
      if (!down.length) return false;
      for (let n = 0; n < 4; n++) { const d = down[n]; if (!d) { uKey.value.setComponent(n, -1); uDown.value.setComponent(n, 0); continue; } d.t += dt; const k = d.t < .05 ? d.t / .05 : Math.max(0, 1 - (d.t - .09) / .13); uKey.value.setComponent(n, d.i); uDown.value.setComponent(n, Math.min(1, k) * .0034); }
      while (down.length && down[0].t > .24) down.shift();
      return true;
    }
  };
}
// One keycap as rings from the skirt to a shallow dish; the top is mapped to its legend.
function keycap(PO, UVO, IO, w, d, h, u0, v0, uw, vh, bar) {
  const N = 5, P = [], UV = [], top = .0021, base = PO.length / 3;
  const ring = (iw, id, y, r, dish) => {
    const hw = iw / 2, hd = id / 2; r = Math.min(r, hw, hd);
    for (let q = 0; q < 4; q++) for (let i = 0; i < N; i++) {
      const t = (q + i / (N - 1)) * HALF, cx = [1, -1, -1, 1][q] * (hw - r), cz = [1, 1, -1, -1][q] * (hd - r), x = cx + Math.cos(t) * r, z = cz + Math.sin(t) * r;
      P.push(x, y + (dish ? dish * (bar ? (1 - z * z / (hd * hd)) * -1 : (x * x / (w * w / 4)) - 1) : 0), z - top * .15);
      UV.push(u0 + uw * (.5 + x / (w - top * 2) * .86), v0 + vh * (.5 - z / (d - top * 2) * .86));
    }
  };
  ring(w, d, -.0015, .0012); ring(w - top * 1.3, d - top * 1.3, h * .72, .002); ring(w - top * 1.7, d - top * 1.7, h * .93, .0024); ring(w - top * 2.1, d - top * 2.1, h, .0026); ring(w - top * 3.2, d - top * 3.2, h, .0024, .0005); ring((w - top * 3.2) * .5, (d - top * 3.2) * .5, h, .002, .0007);
  const S = 4 * N; for (let r = 0; r < 5; r++) for (let i = 0; i < S; i++) { const p = base + r * S + i, q = base + r * S + (i + 1) % S; IO.push(p, p + S, q, q, p + S, q + S); }
  const c = P.length / 3; P.push(0, h - .0007, -top * .15); UV.push(u0 + uw / 2, v0 + vh / 2); for (let i = 0; i < S; i++) IO.push(base + 5 * S + i, base + c, base + 5 * S + (i + 1) % S);
  // the skirt takes the cap colour from the blank corner of its cell
  for (let i = 0; i < 3 * S; i++) { UV[i * 2] = u0 + uw * .95; UV[i * 2 + 1] = v0 + vh * .06; }
  PO.push(...P); UVO.push(...UV);
}

export function sign(K, g, svg) { // my wordmark as a small halo-lit sign
  const { add, std, lit, paint } = K; K.parent = g;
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
    const e = new THREE.ExtrudeGeometry(sp.toShapes(false), { depth: 40, bevelEnabled: true, bevelSize: 4, bevelThickness: 5, bevelSegments: 2, curveSegments: 6 });
    e.translate(-box[0] - box[2] / 2, box[1] + box[3] / 2, 0); e.scale(s, s, s); add(e, i ? dot : face, 0, 0, .014, false, false);
  });
  K.bake(g); K.parent = g;
  const halo = paint(512, 256, (c, w, h) => { const q = c.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, 'rgba(200,16,46,.62)'); q.addColorStop(.35, 'rgba(200,16,46,.24)'); q.addColorStop(.7, 'rgba(200,16,46,.05)'); q.addColorStop(1, 'rgba(200,16,46,0)'); c.translate(w / 2, h / 2); c.scale(w / 2, h / 2); c.fillStyle = q; c.fillRect(-1, -1, 2, 2); });
  add(new THREE.PlaneGeometry(.66, .36), new THREE.MeshBasicMaterial({ map: halo, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .42 }), 0, 0, .002, false, false);
}
