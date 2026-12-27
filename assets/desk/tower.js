// The PC: a hollow case with its hardware behind glass. Local axes: -x is the glass side, +z the glass front, +x the motherboard tray.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { HALF, CRIMSON, rest } from './kit.js';

export const CASE = { w: .23, h: .455, d: .42, y0: .016 };

export async function buildTower(K, g) {
  const { add, rbox, box, cyl, tube, torus, plate, paint, std, lit, M, rnd } = K;
  const { w: W, h: H, d: D, y0 } = CASE, t = .0035, x1 = W / 2, z1 = D / 2;
  K.parent = g;

  // materials only this machine uses, so that its lights can go off without touching the room
  const P = {
    led: lit(0xffdcb8, .8), red: lit(CRIMSON, 2.2),
    steel: std(0x47484e, .58, .4, { roughnessMap: K.grain, bumpMap: K.grain, bumpScale: .1, envMapIntensity: 1.3 }),
    sink: std(0x74767c, .42, .9, { roughnessMap: K.brushed, envMapIntensity: 1.7 }),
    fin: std(0x8b8d92, .4, .95, { envMapIntensity: 1.5 }),
    plastic: std(0x2f2f34, .48, .1, { roughnessMap: K.grain, envMapIntensity: 1.3 }),
    ink: std(0x0f0f12, .6, .1),
    nickel: std(0xa89a8c, .3, 1, { envMapIntensity: 1.5 }),
    gold: std(0xa58a55, .4, .9)
  };
  const lights = [[P.led, .8], [P.red, 2.2]];

  // ---------- case ----------
  add(rbox(W, .012, D, .004), P.steel, 0, y0 + .006, 0); add(rbox(W, .01, D, .004), P.steel, 0, y0 + H - .005, 0);
  add(rbox(t, H - .02, D, .0015), P.steel, x1 - t / 2, y0 + H / 2, 0);
  add(rbox(W, H - .02, t, .0015), P.steel, 0, y0 + H / 2, -z1 + t / 2);
  for (const [px, pz] of [[-x1 + .005, -z1 + .005], [x1 - .005, z1 - .005]]) add(rbox(.01, H - .015, .01, .002), P.steel, px, y0 + H / 2, pz);
  for (const [px, pz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { add(cyl(.014, .012, .016, 24), M.rubber, px * (x1 - .03), .008, pz * (z1 - .035)); add(torus(.0142, .0011, 6, 24).rotateX(HALF), M.alu, px * (x1 - .03), .0155, pz * (z1 - .035), false); }
  // roof: a fine vent, the power button and two ports
  const vent = K.tile(paint(32, 32, c => { c.fillStyle = '#3c3c41'; c.fillRect(0, 0, 32, 32); c.fillStyle = '#050506'; for (const [x, y] of [[8, 8], [24, 24]]) { c.beginPath(); c.arc(x, y, 5.4, 0, 7); c.fill(); } }), 26, 52);
  add(new THREE.PlaneGeometry(.13, .29).rotateX(-HALF), std(0xffffff, .6, .4, { map: vent }), .01, y0 + H + .0003, -.04, false);
  const BTN = [-.066, y0 + H, z1 - .026];
  add(cyl(.0105, .011, .0024, 32), M.alu, BTN[0], BTN[1] + .001, BTN[2]); const cap = add(cyl(.0078, .008, .003, 32), M.alu, BTN[0], BTN[1] + .0022, BTN[2]); cap.userData.keep = true;
  add(torus(.0092, .0009, 6, 36).rotateX(HALF), P.led, BTN[0], BTN[1] + .0024, BTN[2], false, false);
  for (const x of [-.036, -.014]) add(rbox(.013, .001, .0055, .0004, 1), P.ink, x, BTN[1] + .0002, BTN[2], false);
  await rest();

  // ---------- power supply cover ----------
  const by = y0 + .012, bh = .088, ty = by + bh, sx = -x1 + .0075;
  add(rbox(W - .014, .0022, D - .05, .001), P.steel, .003, ty, -.02); add(rbox(.0022, bh, D - .05, .001), P.steel, sx + .001, by + bh / 2, -.02);
  add(rbox(W - .014, bh, .0022, .001), P.steel, .003, by + bh / 2, z1 - .046);
  // a window in the cover with the power supply behind it, and hex vents beside it
  add(rbox(.0012, .058, .142, .0005, 1), P.ink, sx - .0004, by + .045, -.128, false);
  add(rbox(.001, .05, .134, .0005, 1), std(0xffffff, .55, .3, {
    map: paint(512, 192, (c, w, h) => {
      c.fillStyle = '#17171a'; c.fillRect(0, 0, w, h); c.fillStyle = '#1f1f23'; c.fillRect(300, 0, 212, h);
      c.fillStyle = '#d9d2c6'; c.font = '600 54px "Instrument Sans",sans-serif'; c.fillText('JL', 34, 80); c.fillStyle = '#8c8880'; c.font = '500 19px "Instrument Sans",sans-serif'; c.fillText('POWER SUPPLY', 34, 114);
      c.strokeStyle = '#46464c'; c.lineWidth = 2; for (let i = 0; i < 6; i++) c.strokeRect(318, 22 + i * 26, 172, 18); c.fillStyle = '#b5122b'; c.fillRect(34, 140, 70, 6);
    })
  }), sx - .0007, by + .045, -.128, false);
  const hex = []; for (let r = 0; r < 7; r++) for (let i = 0; i < 17; i++) hex.push(cyl(.0031, .0031, .0009, 6).rotateX(HALF).rotateY(HALF).translate(sx - .0002, by + .02 + r * .0078, -.032 + (i + r % 2 / 2) * .0092));
  add(mergeGeometries(hex), P.ink, 0, 0, 0, false);
  add(box(.0012, .0016, D - .066), P.red, sx, ty - .004, -.02, false, false);
  for (let i = 0; i < 12; i++) add(rbox(.07, .0006, .0035, .0003, 1), P.ink, -.02, ty + .0011, -.17 + i * .0085, false);
  await rest();

  // ---------- motherboard ----------
  const bx = x1 - .013, mz = -.047, my = ty + .167, MW = .244, MH = .305;
  const pcb = paint(1024, 1280, (c, w, h) => {
    c.fillStyle = '#17191d'; c.fillRect(0, 0, w, h); c.lineWidth = 2;
    for (let i = 0; i < 90; i++) { // buses: bundles of parallel traces with one bend
      const x = rnd() * w, y = rnd() * h, n = 3 + rnd() * 7 | 0, l = 60 + rnd() * 220, k = 40 + rnd() * 160, v = rnd() > .5; c.strokeStyle = `rgba(${rnd() > .82 ? '150,122,82' : '84,92,106'},${.22 + rnd() * .3})`;
      for (let j = 0; j < n; j++) { c.beginPath(); if (v) { c.moveTo(x + j * 6, y); c.lineTo(x + j * 6, y + l - j * 6); c.lineTo(x + j * 6 + 40, y + l + 40 - j * 6); c.lineTo(x + 40 + j * 6 + k, y + l + 40 - j * 6); } else { c.moveTo(x, y + j * 6); c.lineTo(x + l - j * 6, y + j * 6); c.lineTo(x + l + 40 - j * 6, y + 40 + j * 6); c.lineTo(x + l + 40 - j * 6, y + 40 + j * 6 + k); } c.stroke(); }
    }
    for (let i = 0; i < 420; i++) { c.fillStyle = ['#34373e', '#94886c', '#22242a', '#5a5e67', '#c0b49a'][i % 5]; const s = 4 + rnd() * 6, x = rnd() * w, y = rnd() * h; rnd() > .5 ? c.fillRect(x, y, s * 1.9, s) : c.fillRect(x, y, s, s * 1.9); }
    for (let i = 0; i < 220; i++) { c.fillStyle = 'rgba(190,165,110,.6)'; c.beginPath(); c.arc(rnd() * w, rnd() * h, 2.2, 0, 7); c.fill(); }
    c.fillStyle = 'rgba(200,16,46,.75)'; c.beginPath(); c.moveTo(0, h * .8); c.lineTo(w * .36, h * .8); c.lineTo(w * .5, h * .93); c.lineTo(w, h * .93); c.lineTo(w, h * .938); c.lineTo(w * .495, h * .938); c.lineTo(w * .355, h * .808); c.lineTo(0, h * .808); c.fill();
    c.fillStyle = '#cfc9be'; c.font = '600 30px "Instrument Sans",sans-serif'; c.fillText('JL · CEBU', 60, h - 34); c.font = '500 17px "Instrument Sans",sans-serif'; c.fillStyle = '#8b8a88';
    for (const [s, x, y] of [['FAN 1', 380, 36], ['FAN 2', 700, 36], ['ATX', 900, 520], ['M.2', 420, 760], ['USB', 760, h - 60], ['AUDIO', 330, h - 60]]) c.fillText(s, x, y);
  });
  add(box(.0018, MH, MW), M.deep, bx, my, mz);
  add(new THREE.PlaneGeometry(MW, MH).rotateY(-HALF), std(0xffffff, .52, .15, { map: pcb, roughnessMap: K.grain, envMapIntensity: 1.4 }), bx - .001, my, mz, false);
  const zb = mz - MW / 2, zf = mz + MW / 2;
  const on = (w, h, d, y, z, m = P.plastic, r = .002, s = 1) => add(rbox(d, h, w, r, s), m, bx - .001 - d / 2, y, z); // a part standing on the board
  const parts = (list, m, cast = false) => add(mergeGeometries(list), m, 0, 0, 0, cast);
  const at = (geo, d, y, z) => geo.translate(bx - .001 - d, y, z);
  const pin = (r, d, y, z, s = 12) => at(cyl(r, r, d, s).rotateZ(HALF), d / 2, y, z);

  // rear ports cover
  on(.04, .142, .046, my + .068, zb + .021, P.plastic, .004, 2);
  add(new THREE.PlaneGeometry(.026, .086).rotateY(-HALF), std(0xffffff, .5, .2, { map: paint(128, 424, (c, w, h) => { c.fillStyle = '#202024'; c.fillRect(0, 0, w, h); c.save(); c.translate(84, h - 22); c.rotate(-HALF); c.fillStyle = '#d5cec2'; c.font = '600 58px "Instrument Sans",sans-serif'; c.fillText('Cebu', 0, 0); c.restore(); c.fillStyle = '#b5122b'; c.fillRect(38, 26, 46, 7); }) }), bx - .0474, my + .066, zb + .021, false, false);
  // voltage regulators: finned heatsinks with a heat pipe, chokes and capacitors
  const fins = [], fz = zb + .056;
  for (let i = 0; i < 17; i++) fins.push(at(box(.026, .0016, .02), .017, my + .012 + i * .0064, fz));
  for (let i = 0; i < 15; i++) fins.push(at(box(.026, .02, .0016), .017, my + .137, fz + .018 + i * .0064));
  parts(fins, P.sink, true); on(.022, .112, .005, my + .063, fz, P.sink, .001); on(.1, .022, .005, my + .137, fz + .063, P.sink, .001);
  add(tube([[bx - .026, my + .02, fz], [bx - .026, my + .12, fz], [bx - .026, my + .137, fz + .02], [bx - .026, my + .137, fz + .11]], .0026, 40, 10), P.nickel);
  const choke = [], caps = [], rims = [];
  for (let i = 0; i < 8; i++) choke.push(at(rbox(.006, .0092, .0085, .0012, 1), .003, my + .018 + i * .0118, fz + .0195));
  for (let i = 0; i < 6; i++) choke.push(at(rbox(.006, .0085, .0092, .0012, 1), .003, my + .1175, fz + .034 + i * .0118));
  for (let i = 0; i < 9; i++) { const y = my + .014 + i * .0112; caps.push(pin(.0033, .0092, y, fz + .029)); rims.push(pin(.0029, .0096, y, fz + .029)); }
  for (const [y, z] of [[-.02, .094], [-.031, .094], [-.042, .094], [-.128, .02], [-.128, .03], [-.128, .04], [-.02, -.09], [-.031, -.09]]) { caps.push(pin(.0036, .0098, my + y, mz + z)); rims.push(pin(.0031, .0102, my + y, mz + z)); }
  parts(choke, P.plastic); parts(caps, M.deep); parts(rims, P.nickel);
  await rest();

  // memory: four sticks with notched heat spreaders and a frosted light bar along the edge
  const stick = plate([[-.058, 0], [.058, 0], [.058, .029], [.05, .034], [.02, .034], [.015, .031], [-.015, .031], [-.02, .034], [-.05, .034], [-.058, .029]], .0052, .0005);
  const bar = rbox(.108, .0052, .0036, .0016, 1), slot = [], clips = [], ramZ = mz + .06;
  const frost = std(0x8a857e, .5, 0, { emissive: 0xffe6cc, emissiveIntensity: .3 }); lights.push([frost, .3]);
  for (let i = 0; i < 4; i++) {
    const z = ramZ + i * .0098, s = add(stick, i % 2 ? P.sink : P.plastic, bx - .006, my + .062, z - .0026); s.rotation.set(0, 0, HALF);
    add(bar, frost, bx - .0405, my + .062, z, false, false).rotation.z = HALF;
    slot.push(at(rbox(.0066, .134, .0072, .001, 1), .0033, my + .062, z)); for (const y of [-.069, .069]) clips.push(at(rbox(.012, .006, .0052, .001, 1), .006, my + .062 + y, z));
  }
  parts(slot, M.deep); parts(clips, P.sink);
  // expansion slots, drive covers, chipset, battery and headers
  on(.096, .0075, .0105, my - .062, mz - .034, M.deep, .001); on(.099, .0098, .0085, my - .062, mz - .034, P.sink, .001); on(.096, .0075, .0105, my - .124, mz - .034, M.deep, .001); on(.03, .0075, .0105, my - .094, mz - .067, M.deep, .001);
  on(.108, .024, .009, my - .034, mz - .028, P.sink, .002, 2); on(.108, .022, .009, my - .096, mz + .03, P.sink, .002, 2);
  const grooves = []; for (let i = 0; i < 9; i++) grooves.push(at(box(.0004, .0014, .084), .0092, my - .042 + i * .002, mz - .022)); parts(grooves, P.ink);
  const chip = plate([[-.029, -.031], [.021, -.031], [.029, -.023], [.029, .031], [-.021, .031], [-.029, .023]], .011, .001); add(chip, P.sink, bx - .001, my - .098, mz + .084).rotation.y = -HALF;
  add(new THREE.PlaneGeometry(.046, .046).rotateY(-HALF), std(0xffffff, .4, .6, { envMapIntensity: 1.4, map: paint(192, 192, c => { c.fillStyle = '#5d5f65'; c.fillRect(0, 0, 192, 192); c.strokeStyle = '#33343a'; c.lineWidth = 3; for (let i = -12; i < 12; i++) { c.beginPath(); c.moveTo(i * 16, 192); c.lineTo(i * 16 + 192, 0); c.stroke(); } c.fillStyle = '#17171a'; c.fillRect(0, 118, 192, 74); c.fillStyle = '#e6dfd3'; c.font = '600 46px "Instrument Sans",sans-serif'; c.fillText('JL', 18, 172); c.fillStyle = '#c8102e'; c.fillRect(78, 142, 92, 5); }) }), bx - .0137, my - .098, mz + .084, false);
  add(cyl(.0098, .0098, .003, 28).rotateZ(HALF), P.nickel, bx - .003, my - .127, mz - .092, false);
  const head = [], pins = []; for (const [y, z, n] of [[-.146, -.06, 9], [-.146, -.03, 9], [-.146, .012, 7], [-.146, .05, 9], [.147, .0, 4], [.147, .05, 4]]) { head.push(at(box(.0025, .005, n * .0025), .0013, my + y, mz + z + n * .00125)); for (let i = 0; i < n; i++) pins.push(at(box(.007, .0008, .0008), .0035, my + y, mz + z + .0012 + i * .0025)); }
  parts(head, M.deep); parts(pins, P.gold);
  for (const y of [-.052, -.064, -.076]) on(.013, .0085, .0105, my + y + .012, zf - .0065, M.deep, .001);
  const screws = []; for (const [y, z] of [[.146, -.115], [.146, .115], [0, .115], [-.146, -.115], [-.146, .115], [0, -.115]]) screws.push(pin(.0034, .0026, my + y, mz + z, 14)); parts(screws, M.steel);
  // tray: cable openings with rubber edges, and tie points
  for (const y of [my + .09, my - .012, my - .1]) { add(rbox(.0024, .07, .02, .001, 1), P.ink, x1 - .0045, y, zf + .022, false); add(plate([[-.0125, -.038], [.0125, -.038], [.0125, .038], [-.0125, .038]], .002, .0008, [new THREE.Path([[-.009, -.034], [.009, -.034], [.009, .034], [-.009, .034]].map(p => new THREE.Vector2(...p)))]), M.rubber, x1 - .005, y, zf + .022, false).rotation.y = -HALF; }
  await rest();

  // ---------- cooler ----------
  const cpu = [bx - .001, my + .062, mz - .006];
  add(rbox(.006, .086, .086, .003), P.plastic, cpu[0] - .003, cpu[1], cpu[2]); add(rbox(.024, .068, .068, .009, 3), P.plastic, cpu[0] - .018, cpu[1], cpu[2]);
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { add(cyl(.0036, .0036, .009, 14).rotateZ(HALF), M.steel, cpu[0] - .008, cpu[1] + a * .0375, cpu[2] + b * .0375); }
  add(cyl(.0325, .034, .02, 56).rotateZ(HALF), M.dark, cpu[0] - .04, cpu[1], cpu[2]);
  add(torus(.0292, .0012, 8, 64).rotateY(HALF), P.red, cpu[0] - .0502, cpu[1], cpu[2], false, false);
  const face = std(0x0c0c0e, .16, .2, { emissive: 0xffffff, emissiveIntensity: .8, emissiveMap: paint(256, 256, c => { c.fillStyle = '#060607'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#e8e2d8'; c.textAlign = 'center'; c.font = '600 84px "Instrument Sans",sans-serif'; c.fillText('26°', 138, 142); c.fillStyle = '#8c8984'; c.font = '500 25px "Instrument Sans",sans-serif'; c.fillText('CPU', 128, 182); c.strokeStyle = '#c8102e'; c.lineWidth = 5; c.beginPath(); c.arc(128, 128, 104, 2.3, 4.2); c.stroke(); c.strokeStyle = '#3a3a3e'; c.beginPath(); c.arc(128, 128, 104, 4.3, 7.1); c.stroke(); }) });
  add(new THREE.CircleGeometry(.0284, 48).rotateY(-HALF), face, cpu[0] - .0503, cpu[1], cpu[2], false, false); lights.push([face, .8]);
  // radiator: side tanks, folded fins, screws
  const ry = y0 + H - .027, rx = -.004, rz = -.012;
  for (const s of [-1, 1]) add(rbox(.0032, .027, .366, .001), P.plastic, rx + s * .06, ry, rz);
  for (const s of [-1, 1]) add(rbox(.12, .0265, .022, .004), P.plastic, rx, ry, rz + s * .172);
  add(box(.116, .018, .324), std(0x2a2a2e, .5, .7, { map: K.tile(paint(64, 64, c => { c.fillStyle = '#777'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#0c0c0e'; for (let i = 0; i < 8; i++) c.fillRect(i * 8, 0, 4, 64); c.fillStyle = '#999'; c.fillRect(0, 0, 64, 9); }), 8, 5) }), rx, ry, rz, false);
  const rs = []; for (let i = 0; i < 3; i++) for (const s of [-1, 1]) rs.push(cyl(.0024, .0024, .002, 12).rotateZ(HALF).translate(rx - .0618, ry + s * .007, rz - .12 + i * .12)); parts(rs, M.steel);
  // braided tubes with metal collars
  const braid = std(0x1b1b1e, .75, .1, { bumpMap: K.weave, bumpScale: 1.2, envMapIntensity: 1.3 });
  for (const s of [0, 1]) {
    const p0 = [cpu[0] - .034, cpu[1] - .011 + s * .022, cpu[2] + .034], end = [rx + .012 - s * .03, ry - .014, rz + .172];
    const tb = tube([p0, [p0[0] - .001, p0[1], p0[2] + .022], [p0[0] - .024 - s * .006, p0[1] + .006, p0[2] + .062], [end[0] - .012, p0[1] + .05 - s * .008, end[2] - .012], [end[0], end[1] - .022, end[2] + .001], end], .0062, 64, 14);
    const uv = tb.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 5, uv.getY(i) * .7); add(tb, braid);
    add(cyl(.0074, .0074, .012, 24).rotateX(HALF), M.alu, p0[0], p0[1], p0[2] + .004); add(cyl(.0076, .0076, .011, 24), M.alu, end[0], end[1] - .006, end[2]);
  }
  await rest();

  // ---------- graphics card ----------
  const gy = my - .058, gz = -.041, gl = .31, gd = .128, gx = bx - .011 - gd / 2, gs = gx - gd / 2, gt = .054;
  add(rbox(gd - .012, .03, gl - .02, .002), P.ink, gx + .003, gy - .024, gz, true); // core
  const cf = []; for (let i = 0; i < 74; i++) cf.push(box(gd - .008, .031, .0009).translate(gx + .001, gy - .024, gz - gl / 2 + .012 + i * .0039)); parts(cf, P.fin);
  for (const [dy, a, b] of [[-.0175, -.1, .034], [-.0245, -.106, .038], [-.0315, -.112, .042]]) add(tube([[gs + .024, gy + dy, gz + a - .012], [gs + .009, gy + dy, gz + a - .002], [gs + .006, gy + dy, gz + a + .014], [gs + .006, gy + dy, gz], [gs + .006, gy + dy, gz + b - .014], [gs + .009, gy + dy, gz + b + .002], [gs + .024, gy + dy, gz + b + .012]], .0024, 36, 8), P.nickel);
  // shroud: angular side panels that leave the fins and heat pipes visible
  const panel = (pts, d, m) => { const o = add(plate(pts, d, .0008), m, gs - .001, gy, gz); o.rotation.y = -HALF; return o; };
  const zz = (z, y) => [z, y];
  panel([zz(-.155, -.0005), zz(.155, -.0005), zz(.155, -.012), zz(.09, -.012), zz(.078, -.007), zz(-.02, -.007), zz(-.032, -.012), zz(-.155, -.012)], .004, P.plastic);
  panel([zz(-.155, -.054), zz(.155, -.054), zz(.155, -.042), zz(.1, -.042), zz(.08, -.036), zz(-.075, -.036), zz(-.095, -.042), zz(-.155, -.042)], .004, P.plastic);
  panel([zz(.05, -.0125), zz(.155, -.0125), zz(.155, -.0415), zz(.066, -.0415)], .0032, M.dark); panel([zz(-.155, -.0125), zz(-.112, -.0125), zz(-.128, -.0415), zz(-.155, -.0415)], .0032, M.dark);
  add(rbox(gd, gt - .004, .006, .002), P.plastic, gx, gy - .027, gz + gl / 2 - .002); add(rbox(gd, .008, gl, .002), P.plastic, gx, gy - .05, gz);
  const logo = new THREE.MeshBasicMaterial({ transparent: true, map: paint(512, 128, c => { c.fillStyle = 'rgba(236,229,217,.92)'; c.font = '600 78px "Instrument Sans",sans-serif'; c.textBaseline = 'middle'; c.letterSpacing = '7px'; c.fillText('JOELITO', 8, 66); }) });
  add(new THREE.PlaneGeometry(.076, .019).rotateY(-HALF), logo, gs - .0068, gy - .027, gz + .11, false, false); P.logo = logo;
  add(box(.001, .0014, .12), P.red, gs - .0056, gy - .0095, gz + .03, false, false);
  // backplate with cut-outs, engraved lines and screws
  add(rbox(gd - .002, .0022, gl - .002, .001), std(0xffffff, .45, .75, {
    roughnessMap: K.brushed, envMapIntensity: 1.7, map: paint(1024, 440, (c, w, h) => {
      c.fillStyle = '#6a6c72'; c.fillRect(0, 0, w, h); c.strokeStyle = '#3b3c42'; c.lineWidth = 3;
      for (let i = 0; i < 22; i++) { c.beginPath(); c.moveTo(560 + i * 13, 60); c.lineTo(500 + i * 13, 380); c.stroke(); }
      c.fillStyle = '#141416'; for (let i = 0; i < 9; i++) { c.beginPath(); c.roundRect(850 + i * 17, 90, 8, 260, 4); c.fill(); }
      c.fillStyle = '#1d1d20'; c.beginPath(); c.moveTo(0, 0); c.lineTo(250, 0); c.lineTo(150, h); c.lineTo(0, h); c.fill(); c.fillStyle = '#c8102e'; c.beginPath(); c.moveTo(262, 0); c.lineTo(270, 0); c.lineTo(170, h); c.lineTo(162, h); c.fill();
      c.strokeStyle = '#2b2c30'; c.strokeRect(330, 130, 130, 180); c.fillStyle = '#d8d1c5'; c.font = '600 40px "Instrument Sans",sans-serif'; c.fillText('JL', 366, 232);
    })
  }), gx, gy + .0012, gz);
  const bs = []; for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0]]) bs.push(cyl(.003, .003, .0014, 12).translate(gx + a * (gd / 2 - .009), gy + .0028, gz + b * (gl / 2 - .01))); parts(bs, M.steel);
  // rear bracket, slot covers and a support arm
  add(rbox(gd, .001, .012, .0004, 1), M.steel, gx, gy + .002, -z1 + .012, false); for (let i = 0; i < 6; i++) add(rbox(gd - .01, .012, .0016, .0005, 1), P.sink, gx, gy - .012 - i * .0195, -z1 + .005, false);
  add(rbox(.016, .006, .014, .001), P.plastic, gx - .03, gy - gt - .003, gz + gl / 2 - .025); add(cyl(.0035, .0035, gy - gt - .006 - ty, 14), M.alu, gx - .03, (gy - gt - .006 + ty) / 2, gz + gl / 2 - .025); add(cyl(.009, .0095, .004, 20), P.plastic, gx - .03, ty + .003, gz + gl / 2 - .025);
  await rest();

  // ---------- fans ----------
  // Frames are merged with the case; blades are instanced so that ten fans cost a handful of draws.
  const fans = [], frameGeo = (() => {
    const h = .5, R = .462, c = .07, s = new THREE.Shape(); s.moveTo(-h + c, -h); s.lineTo(h - c, -h); s.quadraticCurveTo(h, -h, h, -h + c); s.lineTo(h, h - c); s.quadraticCurveTo(h, h, h - c, h); s.lineTo(-h + c, h); s.quadraticCurveTo(-h, h, -h, h - c); s.lineTo(-h, -h + c); s.quadraticCurveTo(-h, -h, -h + c, -h);
    s.holes.push(new THREE.Path().absarc(0, 0, R, 0, Math.PI * 2, true));
    return new THREE.ExtrudeGeometry(s, { depth: .19, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 2, curveSegments: 22 }).translate(0, 0, -.19);
  })();
  const pads = mergeGeometries([[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => K.rbox(.13, .13, .02, .009, 1).translate(a * .432, b * .432, .001)));
  const bolts = mergeGeometries([[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => cyl(.024, .024, .016, 12).rotateX(HALF).translate(a * .435, b * .435, .012)));
  const struts = mergeGeometries([0, 1, 2].map(i => K.rbox(.36, .026, .024, .008, 1).translate(.3, 0, -.176).rotateZ(i * 2.0944 + .5)));
  const blades = bladeGeometry(.442, .145, 9), hub = mergeGeometries([cyl(.148, .152, .1, 32).rotateX(HALF), torus(.446, .009, 6, 56).translate(0, 0, -.012)]), cap2 = cyl(.09, .09, .008, 28).rotateX(HALF).translate(0, 0, .053);
  const fan = (size, x, y, z, { lit = false, v = 7, rx = 0, ry = 0 } = {}) => {
    const f = new THREE.Group(); f.position.set(x, y, z); f.rotation.set(rx, ry, 0); f.scale.setScalar(size); g.add(f); K.parent = f;
    add(frameGeo, P.plastic, 0, 0, 0, false); add(pads, M.rubber, 0, 0, 0, false); add(bolts, M.steel, 0, 0, 0, false); add(struts, P.plastic, 0, 0, 0, false);
    f.updateMatrix(); fans.push({ m: f.matrix.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, -.07)), lit, v: v + rnd(), a: rnd() * 6 }); K.parent = g;
  };
  for (let i = 0; i < 3; i++) fan(.119, .018, y0 + .078 + i * .1235, z1 - .014, { lit: true, v: 7 });
  fan(.118, -.024, my + .076, -z1 + .03, { lit: true, v: 7 });
  for (let i = 0; i < 3; i++) fan(.118, rx, ry - .0145, rz - .12 + i * .12, { rx: HALF, v: 6 });
  for (const dz of [-.1, 0, .1]) fan(.094, gx, gy - gt - .0005, gz + dz, { rx: HALF, v: 8 });
  // lit blades: frosted plastic, brightest near the hub
  const glow = paint(4, 128, (c, w, h) => { const q = c.createLinearGradient(0, h, 0, 0); q.addColorStop(0, '#ffe2c4'); q.addColorStop(.28, '#8d6f58'); q.addColorStop(.7, '#2b1c17'); q.addColorStop(1, '#5a1a20'); c.fillStyle = q; c.fillRect(0, 0, w, h); });
  const frostB = std(0x3c3a3b, .42, 0, { side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: glow, emissiveIntensity: .3, envMapIntensity: 1.5 }), darkB = std(0x37373c, .42, .1, { side: THREE.DoubleSide, envMapIntensity: 1.5 });
  lights.push([frostB, .3]);
  const inst = (geo, mat, list) => { const m = new THREE.InstancedMesh(geo, mat, list.length); m.castShadow = m.receiveShadow = false; m.frustumCulled = false; g.add(m); return [m, list]; };
  const sets = [inst(blades, frostB, fans.filter(f => f.lit)), inst(blades, darkB, fans.filter(f => !f.lit)), inst(hub, P.plastic, fans), inst(cap2, M.alu, fans)];
  const mm = new THREE.Matrix4(), rot = new THREE.Matrix4();
  const spin = da => { for (const f of fans) f.a -= da * f.v; for (const [m, list] of sets) { list.forEach((f, i) => m.setMatrixAt(i, mm.multiplyMatrices(f.m, rot.makeRotationZ(f.a)))); m.instanceMatrix.needsUpdate = true; } };
  spin(0); await rest();

  // ---------- cables ----------
  const sleeve = [std(0x2c2c30, .9, 0, { bumpMap: K.weave, bumpScale: .6 }), std(0x8a1526, .85, 0, { bumpMap: K.weave, bumpScale: .6 })];
  const plug = (w, h, d, x, y, z) => add(rbox(w, h, d, .001, 1), P.ink, x, y, z);
  const run = (pts, i, red) => { const c = tube(pts, .0021, 20, 6); add(c, sleeve[red ? 1 : 0]); };
  plug(.013, .056, .011, bx - .0075, my + .062 - .012, zf - .007); // board power, combed into two rows
  for (let r = 0; r < 2; r++) for (let i = 0; i < 12; i++) { const y = my + .0252 + i * .0045, x = bx - .0055 - r * .0045; run([[x, y, zf - .003], [x - .008 - r * .002, y, zf + .006], [x - .006 - r * .002, y - .001, zf + .018], [bx + .007, y - .002, zf + .025]], i, i === 3 || i === 8); }
  for (const z of [.0095]) add(rbox(.0125, .056, .0024, .001, 1), M.steel, bx - .016, my + .05, zf + z, false);
  plug(.02, .012, .054, gs + .017, gy + .007, gz + .03); // graphics power, over the edge and into the tray
  for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) { const z = gz + .0085 + i * .0062, x = gs + .0135 + r * .0065; run([[x, gy + .012, z], [x + .002, gy + .03 + r * .005, z + .002], [x + .034, gy + .036 + r * .005, z + .022], [bx - .016, gy + .03 + r * .004, zf + .006 + i * .0022], [bx + .006, gy + .024 + r * .004, zf + .014 + i * .002]], i, i === 2 || i === 5); }
  add(rbox(.012, .0022, .053, .001, 1), M.steel, gs + .0185, gy + .029, gz + .031, false);
  plug(.012, .01, .03, bx - .007, my + .147, zb + .062); for (let i = 0; i < 6; i++) run([[bx - .01, my + .15, zb + .05 + i * .0046], [bx - .014, my + .158, zb + .05 + i * .0046], [bx + .004, my + .166, zb + .05 + i * .0046]], i, i === 1);
  // thin leads from the fans, tied to the tray
  for (let i = 0; i < 3; i++) add(tube([[.06, y0 + .06 + i * .1235, z1 - .036], [.092, y0 + .068 + i * .12, z1 - .05], [x1 - .006, y0 + .08 + i * .118, zf + .036], [x1 - .006, y0 + .05 + i * .118, zf + .034]], .0014, 20, 6), M.rubber, 0, 0, 0, false);
  await rest();
  K.bake(g); await rest();

  // ---------- glass ----------
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x0b0c0e, roughness: .035, transparent: true, opacity: .13, envMapIntensity: 2, depthWrite: false, side: THREE.DoubleSide });
  add(new THREE.PlaneGeometry(D - .012, H - .024).rotateY(-HALF), glass, -x1 + .001, y0 + H / 2, .002, false, false);
  add(new THREE.PlaneGeometry(W - .012, H - .024), glass, -.002, y0 + H / 2, z1 - .001, false, false);
  // soft window reflections and the smudges that a side light picks up
  const sheen = paint(512, 512, c => {
    const q = c.createLinearGradient(80, 0, 432, 400); q.addColorStop(0, 'rgba(190,205,235,0)'); q.addColorStop(.3, 'rgba(190,205,235,.5)'); q.addColorStop(.44, 'rgba(190,205,235,.28)'); q.addColorStop(.455, 'rgba(190,205,235,0)'); q.addColorStop(.55, 'rgba(190,205,235,.2)'); q.addColorStop(.62, 'rgba(190,205,235,0)'); c.fillStyle = q; c.fillRect(0, 0, 512, 512);
    c.lineCap = 'round'; for (let i = 0; i < 7; i++) { c.strokeStyle = `rgba(220,225,240,${.02 + rnd() * .04})`; c.lineWidth = 8 + rnd() * 16; const x = 300 + rnd() * 180, y = 30 + rnd() * 440; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 40, y - 30, x + 60 + rnd() * 60, y + rnd() * 40); c.stroke(); }
  });
  add(new THREE.PlaneGeometry(D - .014, H - .026).rotateY(-HALF), new THREE.MeshBasicMaterial({ map: sheen, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .1 }), -x1 - .0006, y0 + H / 2, .002, false, false);
  add(rbox(.0035, H - .022, .0035, .001), std(0x53635c, .2, .1), -x1 + .0015, y0 + H / 2, z1 - .0015, false);
  for (const y of [y0 + .03, y0 + H - .03]) add(cyl(.0056, .0056, .0036, 20).rotateZ(HALF), M.alu, -x1 - .0016, y, -z1 + .016, false);

  // ---------- light ----------
  add(box(.0024, .0024, D - .08), P.led, -x1 + .012, y0 + H - .0125, -.01, false, false); // strip under the front edge of the roof
  const inside = new THREE.PointLight(0xffe4cb, 1, .75, 1.3); inside.position.set(-x1 + .018, ry - .035, .06); g.add(inside);
  const base = lights.map(([m, k]) => [m, k]);
  return {
    spin, inside,
    // 0 is off, 1 is on
    level(k) { for (const [m, v] of base) m.emissiveIntensity = v * k; inside.intensity = .95 * k; logo.opacity = .25 + .75 * k; },
    press(k) { cap.position.y = BTN[1] + .0022 - k * .0016; },
    button: BTN,
    // for the close-up view: name and box in local coordinates (centre, size)
    parts: [
      ['Power button', BTN, [.03, .02, .03]], ['CPU cooler', [cpu[0] - .03, cpu[1], cpu[2]], [.05, .08, .08]], ['Memory', [bx - .024, my + .062, ramZ + .0147], [.044, .13, .042]],
      ['Voltage regulator heatsinks', [bx - .02, my + .075, fz], [.03, .15, .03]], ['Graphics card', [gx, gy - .026, gz], [gd, gt, gl]], ['Radiator', [rx, ry, rz], [.12, .045, .37]],
      ['Power supply', [sx, by + .045, -.128], [.004, .06, .142]], ['Chipset', [bx - .007, my - .098, mz + .084], [.013, .062, .058]], ['Sleeved cables', [bx - .008, my + .05, zf + .012], [.03, .06, .034]],
      ['Intake fans', [.018, y0 + .2, z1 - .024], [.12, .37, .024]], ['Exhaust fan', [-.024, my + .076, -z1 + .02], [.118, .118, .024]]
    ]
  };
}

function bladeGeometry(R, r0, n) {
  const P = [], I = [], UV = [], A = 7, B = 6;
  for (let k = 0; k < n; k++) for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) {
    const u = i / (A - 1), v = j / (B - 1) - .5, r = r0 * .95 + (R - r0 * .95) * u;
    const th = k / n * Math.PI * 2 + .75 * Math.pow(u, 1.25) + v * (.66 - .1 * u), z = -v * (R * .34) * (1 - .35 * u) + (v * v - .25) * R * -.12;
    P.push(Math.cos(th) * r, Math.sin(th) * r, z); UV.push(.5, u);
    if (i && j) { const c = k * A * B + i * B + j; I.push(c, c - 1, c - B, c - 1, c - B - 1, c - B); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
