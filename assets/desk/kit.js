// Shared by the desk scene: geometry helpers, materials and painted textures. Used by desk3d.js, props.js and tower.js.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const DY = .74; // desk top height, metres
export const CRIMSON = 0xC8102E, WARM = 0xFFC48A, COOL = 0xBFD4FF, HALF = Math.PI / 2;
export const rest = () => new Promise(r => setTimeout(r)); // let the page breathe between heavy steps

export function makeKit({ scene, aniso, tex }) {
  const K = { scene, tex, parent: scene };
  const rnd = K.rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(20261227); // same scene every time

  // ---------- geometry ----------
  K.rbox = (w, h, d, r = .004, s = 2) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  K.box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  K.cyl = (r0, r1, h, s = 32) => new THREE.CylinderGeometry(r0, r1, h, s);
  K.tube = (pts, r, seg = 24, rs = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, rs);
  K.lathe = (pts, s = 48) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), s);
  K.torus = (r, t, a = 10, b = 48) => new THREE.TorusGeometry(r, t, a, b);
  // a flat outline with a small bevel, standing in the xy plane and facing +z
  K.plate = (pts, depth, bevel = .0006, holes) => {
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); if (holes) s.holes.push(...holes);
    return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 24 });
  };
  K.add = (geo, mat, x = 0, y = 0, z = 0, cast = true, receive = true) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = receive; K.parent.add(o); return o; };
  K.group = (x = 0, y = 0, z = 0, ry = 0, into = scene) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; into.add(g); K.parent = g; return g; };

  // Joins everything in a group that never moves into one mesh per material. Set userData.keep on what must stay separate.
  K.bake = g => {
    g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), sets = new Map(), m4 = new THREE.Matrix4();
    const walk = o => {
      if (o.userData.keep) return;
      if (o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material) && !o.material.transparent) {
        const k = o.material.uuid + o.castShadow + o.receiveShadow; sets.has(k) || sets.set(k, []); sets.get(k).push(o);
      }
      o.children.forEach(walk);
    };
    g.children.forEach(walk);
    for (const list of sets.values()) {
      if (list.length < 2) continue;
      const geos = list.map(o => {
        const s = o.geometry, n = new THREE.BufferGeometry(), c = s.attributes.position.count;
        for (const a of ['position', 'normal']) n.setAttribute(a, s.attributes[a].clone());
        n.setAttribute('uv', s.attributes.uv ? s.attributes.uv.clone() : new THREE.BufferAttribute(new Float32Array(c * 2), 2));
        n.setIndex(s.index ? s.index.clone() : [...Array(c).keys()]);
        return n.applyMatrix4(m4.multiplyMatrices(inv, o.matrixWorld));
      });
      const o = new THREE.Mesh(mergeGeometries(geos), list[0].material); o.castShadow = list[0].castShadow; o.receiveShadow = list[0].receiveShadow;
      geos.forEach(x => x.dispose()); list.forEach(x => x.removeFromParent()); g.add(o);
    }
  };

  // ---------- painted textures ----------
  const paint = K.paint = (w, h, draw, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; };
  const tile = (t, x = 1, y = x) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };
  K.tile = tile;
  // surface imperfections: fine grain and smudges, streaks for brushed metal, a weave for cloth and sleeves
  const grain = K.grain = tile(paint(256, 256, (g, w, h) => {
    const d = g.createImageData(w, h); for (let i = 0; i < d.data.length; i += 4) { const v = 200 + rnd() * 55; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0);
    for (let i = 0; i < 30; i++) { const x = rnd() * w, y = rnd() * h, r = 8 + rnd() * 34, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(130,130,130,${.12 + rnd() * .16})`); q.addColorStop(1, 'rgba(130,130,130,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); }
  }, false), 2);
  const brushed = K.brushed = tile(paint(256, 256, (g, w, h) => { g.fillStyle = '#b4b4b4'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '60,60,60'},${rnd() * .16})`; g.fillRect(0, rnd() * h, w, .6 + rnd()); } }, false));
  const weave = K.weave = tile(paint(64, 64, (g, w) => { g.fillStyle = '#777'; g.fillRect(0, 0, w, w); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const q = g.createLinearGradient(x * 8, y * 8, x * 8 + ((x + y) % 2 ? 8 : 0), y * 8 + ((x + y) % 2 ? 0 : 8)); q.addColorStop(0, '#333'); q.addColorStop(.5, '#ddd'); q.addColorStop(1, '#333'); g.fillStyle = q; g.fillRect(x * 8, y * 8, 8, 8); } }, false), 6);

  // ---------- materials ----------
  const std = K.std = (color, roughness = .5, metalness = 0, extra) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const lit = K.lit = (color, k) => new THREE.MeshStandardMaterial({ color: 0, roughness: .9, emissive: color, emissiveIntensity: k });
  const wood = (color, roughness = .62) => std(color, roughness, 0, { map: tex.wood, roughnessMap: tex.woodR, normalMap: tex.woodN, normalScale: new THREE.Vector2(.6, .6) });
  K.wood = wood;
  K.M = {
    black: std(0x222226, .6, .1, { roughnessMap: grain }),              // matte plastic
    coat: std(0x2b2b2f, .66, .3, { roughnessMap: grain, bumpMap: grain, bumpScale: .12 }), // powder-coated steel
    deep: std(0x121215, .8, .1),
    rubber: std(0x111113, .95),
    alu: std(0x96989c, .48, .95, { roughnessMap: brushed }),
    steel: std(0xb4b6ba, .3, 1, { roughnessMap: grain }),
    dark: std(0x595a5f, .46, .85, { roughnessMap: grain }),
    brass: std(0xb08d57, .38, 1, { roughnessMap: grain }),
    leather: std(0x2b2927, .66, 0, { roughnessMap: grain, bumpMap: grain, bumpScale: .3 }),
    cloth: std(0x232326, .97, 0, { bumpMap: weave, bumpScale: .5 }),
    paper: std(0xd9cfb9, .95),
    walnut: wood(0xa58d7c),
    crimson: lit(CRIMSON, 2.2), warm: lit(0xffe2c2, .9)
  };

  // soft contact shadows, cheap and stable
  const blobTex = paint(128, 128, (g, w) => { g.filter = 'blur(11px)'; g.fillStyle = '#000'; g.beginPath(); g.roundRect(26, 26, w - 52, w - 52, 14); g.fill(); });
  const flat = new THREE.PlaneGeometry(1, 1);
  K.blob = (w, d, x, z, o = .7, y = .0012, ry = 0) => {
    const m = new THREE.Mesh(flat, new THREE.MeshBasicMaterial({ map: blobTex, color: 0, transparent: true, opacity: o, depthWrite: false, toneMapped: false }));
    m.scale.set(w * 1.68, d * 1.68, 1); m.rotation.set(-HALF, 0, ry); m.position.set(x, y, z); m.renderOrder = 1; K.parent.add(m); return m;
  };
  // darkening where two surfaces meet: strongest at the bottom edge of the plane, gone at the top
  const edgeTex = paint(4, 64, (g, w, h) => { const q = g.createLinearGradient(0, h, 0, 0); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(.3, 'rgba(0,0,0,.42)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); });
  K.crease = (w, h, o) => { const m = new THREE.Mesh(flat, new THREE.MeshBasicMaterial({ map: edgeTex, color: 0, transparent: true, opacity: o, depthWrite: false, toneMapped: false })); m.scale.set(w, h, 1); m.renderOrder = 1; K.parent.add(m); return m; };
  return K;
}
