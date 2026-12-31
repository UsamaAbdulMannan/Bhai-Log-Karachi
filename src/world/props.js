import * as THREE from 'three';
import { Geo, L, rgb, shade, makeRng, mat4, makeCanvas, noise2, lerp } from '../util.js';
import { LANDMARKS } from '../city.js';
import { canvasTex, UR } from './textures.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const CELL = 420;
/** Instanced copies split into cells so off-screen ones are culled. */
export function scatter(group, geo, mat, items, { shadow = true, color = false } = {}) {
  const cells = new Map();
  for (const it of items) { const k = `${Math.floor(it.x / CELL)},${Math.floor(it.z / CELL)}`; let a = cells.get(k); if (!a) cells.set(k, (a = [])); a.push(it); }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  for (const a of cells.values()) {
    const im = new THREE.InstancedMesh(geo, mat, a.length); im.castShadow = shadow; im.receiveShadow = shadow;
    a.forEach((it, i) => { im.setMatrixAt(i, m.compose(p.set(it.x, it.y ?? 0, it.z), q.setFromEuler(e.set(0, it.ry ?? 0, it.rz ?? 0)), s.setScalar(it.s ?? 1))); if (color) im.setColorAt(i, c.set(it.color)); });
    im.computeBoundingSphere(); group.add(im);
  }
}

function palmGeo(h = 9, date = false) {
  const g = new Geo(), rng = makeRng(date ? 4 : 2), bark = rgb('#8a7358'), K = 6, bend = date ? 0.35 : 1.5;
  for (let i = 0; i < K; i++) { const t = i / K, u = (i + 1) / K, c = new THREE.CylinderGeometry(lerp(0.3, 0.17, u), lerp(0.34, 0.2, t), h / K + 0.05, 7, 1, true); g.add(c, mat4(bend * ((t + u) / 2) ** 2, h * (t + u) / 2, 0, 0, 0, -bend * (t + u) / h), i % 2 ? bark : shade(bark, 0.86)); }
  const n = date ? 22 : 15;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 * 1.618 * 3, up = rng.range(0.1, 0.95), len = rng.range(2.6, 3.7) * (date ? 0.86 : 1), S = 6, col = shade(rgb(rng.pick(['#5d8038', '#6f8f3f', '#4c6e30', '#839a4c'])), rng.range(0.8, 1.1));
    let r0 = 0, y0 = h; const ca = Math.cos(a), sa = Math.sin(a);
    for (let k = 0; k < S; k++) {
      const t = (k + 1) / S, r1 = len * t * (1 - 0.14 * t), y1 = h + len * (up * t - 0.95 * t * t), w0 = 0.52 * Math.sin(Math.PI * (k / S) * 0.85 + 0.35), w1 = 0.52 * Math.sin(Math.PI * t * 0.85 + 0.35), dr = 0.2;
      const P = (r, y, w, d) => [bend + ca * r - sa * w, y - d, sa * r + ca * w];
      g.quad(P(r0, y0, 0, 0), P(r0, y0, w0, dr), P(r1, y1, w1, dr), P(r1, y1, 0, 0), col); g.quad(P(r0, y0, -w0, dr), P(r0, y0, 0, 0), P(r1, y1, 0, 0), P(r1, y1, -w1, dr), shade(col, 0.8)); r0 = r1; y0 = y1;
    }
  }
  return g.build();
}
function neemGeo(seed) {
  const g = new Geo(), rng = makeRng(seed), bark = rgb('#6e5a45');
  g.add(new THREE.CylinderGeometry(0.2, 0.34, 3.4, 7, 1, true), mat4(0, 1.7, 0), bark);
  for (let i = 0; i < 3; i++) { const a = i * 2.1; g.add(new THREE.CylinderGeometry(0.08, 0.16, 2.4, 5, 1, true), mat4(Math.sin(a) * 0.7, 3.9, Math.cos(a) * 0.7, a, 0.6), bark); }
  for (let i = 0; i < 11; i++) {
    const r = rng.range(1.1, 1.75), a = i * 2.4, d = i ? rng.range(0.8, 2.1) : 0, y = rng.range(4, 6.2) - d * 0.35, raw = new THREE.IcosahedronGeometry(r, 3); raw.deleteAttribute('uv'); raw.deleteAttribute('normal'); const s = mergeVertices(raw, 1e-3), p = s.attributes.position;
    for (let k = 0; k < p.count; k++) { const x = p.getX(k), yy = p.getY(k), z = p.getZ(k), n = 0.74 + 0.5 * noise2(x * 2.7 + yy * 1.9 + i * 9, z * 2.7 - yy * 2.3); p.setXYZ(k, x * n, yy * n * 0.8, z * n); }
    s.computeVertexNormals(); const b = g.count; g.add(s, mat4(Math.sin(a) * d, y, Math.cos(a) * d), rgb('#587536'));
    for (let k = b; k < g.count; k++) { const yy = g.p[k * 3 + 1], sh = (0.55 + 0.62 * ((yy - 3) / 4.4)) * (0.78 + 0.42 * noise2(g.p[k * 3] * 5 + yy * 4, g.p[k * 3 + 2] * 5)); for (let q = 0; q < 3; q++) g.c[k * 3 + q] *= sh; }
  }
  return g.build();
}
function lampGeo(double) {
  const g = new Geo(), c = rgb('#8f979a'); g.add(new THREE.CylinderGeometry(0.08, 0.14, 9, 8, 1, true), mat4(0, 4.5, 0), c); g.box(0, 0, 0, 0.5, 0.5, 0.5, 0, rgb('#77726a'));
  const head = new Geo(); for (const s of double ? [-1, 1] : [1]) { g.add(new THREE.CylinderGeometry(0.05, 0.06, 2.4, 6, 1, true), mat4(s * 1.15, 9.15, 0, 0, 0, -s * 1.35), c); g.box(s * 2.4, 9.32, 0, 1, 0.16, 0.34, 0, c); head.box(s * 2.4, 9.24, 0, 0.86, 0.09, 0.28, 0, rgb('#ffffff'), 0, { faces: 'fblrd' }); }
  return [g.build(), head.build()];
}
function personGeo(woman) {
  const cloth = new Geo(), skin = new Geo(), w = rgb('#ffffff');
  cloth.add(new THREE.CylinderGeometry(0.16, 0.27, 0.86, 9), mat4(0, 0.98, 0, 0, 0, 0, 1, 1, 0.72), w); for (const s of [-1, 1]) { cloth.add(new THREE.CylinderGeometry(0.12, 0.08, 0.62, 7), mat4(s * 0.09, 0.34, 0), w); cloth.add(new THREE.CylinderGeometry(0.05, 0.065, 0.56, 6), mat4(s * 0.24, 1.12, 0.02, 0, 0, s * 0.22), w); skin.add(new THREE.SphereGeometry(0.05, 6, 5), mat4(s * 0.3, 0.83, 0.03), rgb('#a8744f')); skin.box(s * 0.09, 0, 0.04, 0.1, 0.07, 0.24, 0, rgb('#3a2a1e')); }
  skin.add(new THREE.SphereGeometry(0.115, 10, 8), mat4(0, 1.57, 0.01, 0, 0, 0, 1, 1.15, 1), rgb('#a8744f'));
  if (woman) { cloth.add(new THREE.SphereGeometry(0.15, 10, 8), mat4(0, 1.6, -0.03, 0, 0, 0, 1, 1.12, 1), w); cloth.add(new THREE.CylinderGeometry(0.15, 0.24, 0.4, 9), mat4(0, 1.34, -0.03, 0, 0, 0, 1, 1, 0.75), w); skin.add(new THREE.SphereGeometry(0.1, 8, 6), mat4(0, 1.58, 0.065), rgb('#b27c56')); }
  else skin.add(new THREE.SphereGeometry(0.122, 10, 6, 0, 7, 0, 1.5), mat4(0, 1.6, -0.01, 0, -0.25), rgb('#1c1612'));
  return [cloth.build(), skin.build()];
}
function camelGeo() {
  const g = new Geo(), c = rgb('#c79a62'), d = rgb('#a87d4b'), S = (x, y, z, a, b, e, col = c, rx = 0) => g.add(new THREE.SphereGeometry(1, 14, 10), mat4(x, y, z, 0, rx, 0, a, b, e), col);
  S(0, 1.75, 0, 0.5, 0.58, 1.15); S(0, 2.25, -0.05, 0.3, 0.5, 0.5); S(0, 1.8, 0.95, 0.34, 0.42, 0.5);
  g.add(new THREE.CylinderGeometry(0.15, 0.24, 1.1, 8), mat4(0, 1.95, 1.55, 0, 1.05), c); g.add(new THREE.CylinderGeometry(0.13, 0.16, 1.1, 8), mat4(0, 2.65, 2.02, 0, 0.12), c);
  S(0, 3.2, 2.25, 0.16, 0.18, 0.36, c, 0.25); S(0, 3.1, 2.52, 0.11, 0.11, 0.16, d); for (const s of [-1, 1]) S(s * 0.13, 3.38, 2.02, 0.04, 0.09, 0.04, d);
  for (const x of [-0.27, 0.27]) for (const z of [-0.78, 0.82]) { g.add(new THREE.CylinderGeometry(0.1, 0.16, 0.85, 7), mat4(x, 1.05, z), c); g.add(new THREE.CylinderGeometry(0.06, 0.08, 0.75, 7), mat4(x, 0.36, z), d); S(x, 0.05, z + 0.05, 0.11, 0.06, 0.15, d); }
  g.add(new THREE.CylinderGeometry(0.02, 0.05, 0.9, 5), mat4(0, 1.5, -1.22, 0, 0.2), d);
  // bright saddle cloths, tassels and a bench
  const T = ['#c8232c', '#f0b429', '#1b7f79', '#d6418a', '#2457a6'].map(rgb); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) g.box(s * (0.46 + (i % 2) * 0.05), 1.2 + (i % 2) * 0.07, -0.8 + i * 0.32, 0.07, 1.05, 0.3, 0, T[i]);
  g.box(0, 2.35, -0.1, 0.85, 0.12, 1.5, 0, T[0]); g.box(0, 2.6, -0.8, 0.8, 0.35, 0.08, 0, T[1]); g.box(0, 2.6, 0.62, 0.8, 0.35, 0.08, 0, T[1]); S(0, 2.55, 1.85, 0.21, 0.09, 0.21, T[3]); S(0, 2.15, 1.62, 0.26, 0.08, 0.24, T[1]);
  return g.build();
}
function boatGeo() {
  const g = new Geo(), sh = (w, l) => { const s = new THREE.Shape(); s.moveTo(0, l / 2 + 1); s.quadraticCurveTo(w, l * 0.25, w * 0.9, -l * 0.3); s.quadraticCurveTo(w * 0.7, -l / 2, 0, -l / 2); s.quadraticCurveTo(-w * 0.7, -l / 2, -w * 0.9, -l * 0.3); s.quadraticCurveTo(-w, l * 0.25, 0, l / 2 + 1); return s; };
  const lay = (w, l, y, h, c) => g.add(new THREE.ExtrudeGeometry(sh(w, l), { depth: h, bevelEnabled: false, curveSegments: 6 }), mat4(0, y + h, 0, 0, Math.PI / 2), rgb(c));
  lay(1.7, 11, -0.6, 0.9, '#8a2f22'); lay(1.9, 11.6, 0.3, 0.35, '#f0e6cf'); lay(2.05, 12, 0.65, 0.4, '#1d7a86'); lay(2.1, 12.2, 1.05, 0.18, '#e9ae2c'); g.box(0, 1.2, -2.6, 2.2, 1.7, 2.8, 0, rgb('#f0e6cf')); g.box(0, 2.9, -2.6, 2.6, 0.15, 3.2, 0, rgb('#c23b2b'));
  g.add(new THREE.CylinderGeometry(0.06, 0.09, 6.5, 6), mat4(0, 4.4, 0.8), rgb('#7a5b3c')); for (let i = 0; i < 6; i++) g.box(0, 4 + (i % 2) * 0.2, -3 + i, 0.03, 0.55, 0.6, 0, rgb(['#c23b2b', '#e9ae2c', '#1d7a86'][i % 3])); return g.build();
}
function cartGeo() {
  const g = new Geo(); g.box(0, 0.75, 0, 1.9, 0.12, 1.1, 0, rgb('#7b5a3a')); g.box(0, 0.4, 0, 1.8, 0.35, 1, 0, rgb('#2a7d86')); for (const x of [-0.75, 0.75]) for (const z of [-0.56, 0.56]) g.add(new THREE.CylinderGeometry(0.34, 0.34, 0.07, 14), mat4(x, 0.34, z, 0, Math.PI / 2), rgb('#2d2620'));
  for (const x of [-0.85, 0.85]) for (const z of [-0.48, 0.48]) g.box(x, 0.85, z, 0.05, 1.5, 0.05, 0, rgb('#c9c3b4')); for (let i = 0; i < 6; i++) g.box(-0.95 + i * 0.38, 2.35, 0, 0.38, 0.06, 1.7, 0, rgb(i % 2 ? '#f3ead4' : '#c8322a')); for (let i = 0; i < 6; i++) g.box(-0.95 + i * 0.38, 2.12, 0.85, 0.38, 0.24, 0.03, 0, rgb(i % 2 ? '#f3ead4' : '#c8322a'));
  const r = makeRng(8); for (let i = 0; i < 26; i++) g.add(new THREE.SphereGeometry(0.1, 7, 5), mat4(r.range(-0.8, 0.8), 0.93 + r() * 0.08, r.range(-0.42, 0.42)), rgb(r.pick(['#e2a12b', '#d8542b', '#7fa53a', '#efd77a']))); return g.build();
}
function tableGeo() { // dhaba: a charpai, table and stools under a parasol
  const g = new Geo(), W = rgb('#8b6038'); g.box(0, 0.62, 0, 1.1, 0.06, 0.8, 0, rgb('#c23b2b')); g.box(0, 0, 0, 0.1, 0.62, 0.1, 0, W); for (const x of [-1, 1]) { g.box(x, 0.4, 0, 0.42, 0.06, 0.42, 0, rgb('#1d7a86')); g.box(x, 0, 0, 0.32, 0.4, 0.32, 0, W); }
  g.box(0, 0.42, 1.5, 2, 0.08, 0.95, 0, rgb('#e6d9b8')); for (const x of [-0.95, 0.95]) for (const z of [1.05, 1.95]) g.box(x, 0, z, 0.09, 0.62, 0.09, 0, W); for (const x of [-0.25, 0.2]) g.add(new THREE.CylinderGeometry(0.05, 0.035, 0.1, 8), mat4(x, 0.73, 0.1), rgb('#f7f3e8'));
  g.add(new THREE.CylinderGeometry(0.03, 0.03, 2.5, 6), mat4(0, 1.25, 0), rgb('#cfc8b8')); g.add(new THREE.ConeGeometry(1.7, 0.6, 10, 1, true), mat4(0, 2.6, 0), rgb('#e9ae2c')); g.add(new THREE.ConeGeometry(1.7, 0.6, 10, 1, true), mat4(0, 2.58, 0, 0, 0, 0, 0.99, 1, -0.99), rgb('#b07f1c')); return g.build();
}

const NODE_NAME = { TOWER: 'Tower', KEA: 'Keamari', KEA2: 'Port', PIDC: 'PIDC', METRO: 'Saddar', FRE: 'Frere Hall', KMC: 'Jinnah Road', CAPRI: 'Saddar', NUMA: 'Numaish', EMP: 'Empress Mkt', TT: 'Teen Talwar', DT: 'Do Talwar', SHR: 'Clifton', SV0: 'Sea View', SV1: 'Sea View', SV2: 'Sea View', SV3: 'DHA Phase 8', BB: 'Boat Basin', SUNE: 'Tooba', FTC: 'FTC', NURS: 'Nursery', KARSAZ: 'Karsaz', EAST: 'Airport', STAD: 'Stadium', HSQ: 'Hassan Sq', GUR: 'Gurumandir', NAZ: 'Nazimabad', LY: 'Lyari', NW: 'Mauripur', DH1: 'Defence', DH2: 'DHA Phase 7', KOR: 'Korangi', KORE: 'Korangi' };

export class Props {
  constructor(net, terrain, city, colliders, cityMat) {
    this.net = net; this.group = new THREE.Group(); const G = this.group, rng = makeRng(21), q = {};
    const leaf = cityMat.clone(); leaf.onBeforeCompile = cityMat.onBeforeCompile; leaf.side = THREE.DoubleSide;
    const palms = [], dates = [], neems = [[], []], lampD = [], lampS = [], pools = [], poles = [], wires = [], carts = [], tables = [], camels = [], boats = [], people = [];
    const clear = (x, z, r) => !colliders.hits(x, z, r, r, 0);
    const tree = (x, z, kind, s) => { const it = { x, z, y: Math.min(0, terrain.height(x, z)), ry: rng() * 6.3, s, color: '#fff' }; (kind === 'palm' ? palms : kind === 'date' ? dates : neems[rng.int(0, 1)]).push(it); };
    for (const [x, , z, k, s] of city.trees) tree(x, z, k, s);

    for (const r of net.roads) {
      if (r.type === 'minor') { // leaning poles and a tangle of wire
        if (r.L < 70) continue; const side = rng.chance(0.5) ? 1 : -1; let prev = null;
        for (let s = 14; s < r.L - 8; s += 36) {
          const p = net.at(r, s, side * (r.hw + 0.5)), n = net.query(p.x, p.z, false, r, q); if ((n.road && n.e < 0.5) || !clear(p.x, p.z, 0.1)) { prev = null; continue; }
          poles.push({ x: p.x, z: p.z, ry: Math.atan2(p.tx, p.tz), rz: rng.range(-0.03, 0.03) }); colliders.circle(p.x, p.z, 0.22, 8);
          if (prev) this._wire(wires, prev, p, rng); prev = { x: p.x, z: p.z };
        } continue;
      }
      for (let s = 12, i = 0; s < r.L - 10; s += r.median ? 13 : 17, i++) {
        const p = net.at(r, s); if (p.y > 0.02 || net.inNode(p.x, p.z, 5)) continue;
        const crossed = (x, z) => { const n = net.query(x, z, false, r, q); return n.road && n.e < 1; }, ry = Math.atan2(p.tx, p.tz);
        if (r.median) {
          if (!crossed(p.x, p.z)) {
            if (i % 3 === 0) { lampD.push({ x: p.x, z: p.z, ry, y: 0.1 }); for (const k of [-5, 5]) pools.push({ x: p.x + p.tz * k, z: p.z - p.tx * k, ry }); colliders.circle(p.x, p.z, 0.28, 9); }
            else if (rng.chance(0.62) && !(net.inNode(p.x, p.z, 75)?.ring)) { tree(p.x, p.z, z_sea(p.z) ? 'palm' : rng.chance(0.65) ? 'date' : 'neem', rng.range(0.55, 0.85)); colliders.circle(p.x, p.z, 0.32, 9); }
          }
        } else if (i % 2 === 0) { const l = (r.hw + 0.7) * (i % 4 ? 1 : -1), x = p.x + p.tz * l, z = p.z - p.tx * l; if (!crossed(x, z) && !net.inNode(x, z)) { lampS.push({ x, z, ry: ry + (l > 0 ? Math.PI : 0), y: 0.1 }); pools.push({ x: p.x + p.tz * l * 0.45, z: p.z - p.tx * l * 0.45, ry }); colliders.circle(x, z, 0.25, 9); } }
        for (const sd of [-1, 1]) {
          const l = (r.hw + r.walk - 1) * sd, x = p.x + p.tz * l, z = p.z - p.tx * l; if (crossed(x, z) || net.inNode(x, z)) continue;
          if (rng.chance(0.2)) { tree(x, z, z_sea(z) ? 'palm' : 'neem', rng.range(0.6, 0.95)); colliders.circle(x, z, 0.32, 9); }
          else if (rng.chance(0.1)) { carts.push({ x, z, ry: ry + Math.PI / 2 }); colliders.circle(x, z, 0.95, 2); }
          if (rng.chance(0.55)) people.push({ x: p.x + p.tz * (l + sd * 0.4 - sd * rng() * 1.4), z: p.z - p.tx * (l + sd * 0.4 - sd * rng() * 1.4), tx: p.tx, tz: p.tz });
        }
      }
    }
    // the beach
    for (let i = 0; i < 150; i++) { const x = rng.range(20, 1180), z = 952 + (x > 100 ? (x - 100) * 0.215 : 0) + rng.range(18, 62), d = terrain.shore(x, z), n = net.query(x, z, false, null, q); if (d < 42 || (n.road && n.e < 7)) continue; if (rng.chance(0.6)) { tree(x, z, 'palm', rng.range(0.7, 1.15)); colliders.circle(x, z, 0.35, 9); } else if (rng.chance(0.55)) { tables.push({ x, z, ry: rng() * 6 }); colliders.circle(x, z, 1, 2); } else { carts.push({ x, z, ry: rng() * 6 }); colliders.circle(x, z, 0.95, 2); } }
    for (let i = 0; i < 15; i++) { const x = 90 + i * 66 + rng.range(-20, 20); let z = 1000 + x * 0.2; while (terrain.shore(x, z) > rng.range(16, 34)) z += 2; camels.push({ x, z, y: terrain.height(x, z), ry: rng.range(-0.5, 0.5) + (rng.chance(0.5) ? 1.6 : -1.6), s: rng.range(0.85, 1.05) }); colliders.circle(x, z, 1.1, 3); }
    for (let i = 0; i < 90; i++) { const x = rng.range(60, 1150), z = 985 + x * 0.2 + rng.range(0, 60); if (terrain.shore(x, z) > 9 && terrain.shore(x, z) < 72) people.push({ x, z, tx: 1, tz: 0.2 }); }
    // parks
    for (const [k, l] of Object.entries(LANDMARKS)) if (l.park) for (let i = 0; i < 46; i++) { const a = rng() * 6.283, d = l.r * rng.range(k === 'bagh' ? 0.3 : 0.72, 0.97), x = l.pos[0] + Math.sin(a) * d, z = l.pos[1] + Math.cos(a) * d; if (!clear(x, z, 2.4) || net.query(x, z, false, null, q).e < 6) continue; tree(x, z, k === 'mazar' || rng.chance(0.4) ? 'date' : 'neem', rng.range(0.7, 1.05)); colliders.circle(x, z, 0.4, 9); }
    // mangroves along the harbour and creeks
    for (let i = 0; i < 1500; i++) { const x = rng.range(-1250, -150), z = rng.range(-300, 960), d = terrain.shore(x, z); if (d > -13 && d < 13 && !net.flyAt(x, z) && !(x < -850 && z > -40)) neems[i % 2].push({ x, z, y: -3.4, ry: rng() * 6, s: rng.range(0.5, 0.8) }); }
    for (let i = 0; i < 26; i++) { const a = [[-812, 160], [-820, 300], [-850, 420], [-835, -210], [-760, 250]][i % 5]; boats.push({ x: a[0] + rng.range(-26, 26), z: a[1] + rng.range(-46, 46), y: -1.5, ry: rng.range(-0.5, 0.5) + (i % 2 ? 0 : 3.1), s: rng.range(0.8, 1.3) }); }
    // empty plots get trees and parked carts
    for (let i = 0; i < 2600; i++) { const x = rng.range(-1250, 1290), z = rng.range(-1250, 900); if (!net.buildable(x, z, 2) || net.query(x, z, false, null, q).e < 1.6 || net.nearRail(x, z, 8) || net.inNode(x, z, 6) || !clear(x, z, 1.4)) continue; tree(x, z, rng.chance(0.82) ? 'neem' : 'date', rng.range(0.55, 1.05)); colliders.circle(x, z, 0.35, 9); }

    scatter(G, palmGeo(9), leaf, palms); scatter(G, palmGeo(7, true), leaf, dates); scatter(G, neemGeo(1), cityMat, neems[0]); scatter(G, neemGeo(6), cityMat, neems[1]);
    const lampMat = new THREE.MeshStandardMaterial({ color: '#fff7e0', emissive: '#ffc27a', emissiveIntensity: 0 }); this.lampMat = lampMat;
    for (const [d, list] of [[true, lampD], [false, lampS]]) { const [a, b] = lampGeo(d); scatter(G, a, cityMat, list); scatter(G, b, lampMat, list, { shadow: false }); }
    const pole = new Geo(); pole.add(new THREE.CylinderGeometry(0.1, 0.16, 7.6, 7, 1, true), mat4(0, 3.8, 0), rgb('#8b857b')); pole.box(0, 7, 0, 1.7, 0.1, 0.1, 0, rgb('#6e675d')); pole.box(0.2, 5.4, 0.16, 0.42, 0.62, 0.3, 0, rgb('#7f8a86')); scatter(G, pole.build(), cityMat, poles);
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3)); G.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: '#1b1917', transparent: true, opacity: 0.75 })));
    scatter(G, cartGeo(), cityMat, carts); scatter(G, tableGeo(), cityMat, tables); scatter(G, camelGeo(), cityMat, camels); scatter(G, boatGeo(), cityMat, boats);

    // light pools under street lamps
    const [pc, pg] = makeCanvas(128, 128), gr = pg.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,200,130,1)'); gr.addColorStop(0.35, 'rgba(255,185,110,.55)'); gr.addColorStop(0.7, 'rgba(255,170,95,.14)'); gr.addColorStop(1, 'rgba(255,150,70,0)'); pg.fillStyle = gr; pg.fillRect(0, 0, 128, 128);
    const plane = new THREE.PlaneGeometry(34, 46); plane.rotateX(-Math.PI / 2);
    this.poolMat = new THREE.MeshBasicMaterial({ map: canvasTex(pc, false), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -9, polygonOffsetUnits: -60 }); this.pools = new THREE.Group();
    scatter(this.pools, plane, this.poolMat, pools.map((p) => ({ ...p, y: 0.12 })), { shadow: false }); this.pools.traverse((o) => (o.renderOrder = 2)); G.add(this.pools);

    this._people(people, cityMat, rng); this._kites(rng); this._signs(net, cityMat, colliders); this._train(net, cityMat);
  }

  _wire(out, a, b, rng) { for (let w = 0; w < 5; w++) { const o = w < 4 ? (w - 1.5) * 0.45 : rng.range(-0.3, 0.3), y = w < 4 ? 7.1 : 6.2, sag = rng.range(0.5, 1.5), dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), nx = dz / d * o, nz = -dx / d * o; let px = a.x + nx, py = y, pz = a.z + nz; for (let i = 1; i <= 7; i++) { const t = i / 7, x = a.x + dx * t + nx, yy = y - sag * 4 * t * (1 - t), z = a.z + dz * t + nz; out.push(px, py, pz, x, yy, z); px = x; py = yy; pz = z; } } }

  _people(list, mat, rng) {
    this.people = list.map((p) => ({ ...p, hx: p.x, hz: p.z, t: rng() * 100, sp: rng.chance(0.55) ? rng.range(0.7, 1.3) : 0, span: rng.range(5, 13), ry: rng() * 6.3, dx: 0, dz: 0, w: rng.chance(0.4), s: rng.range(0.92, 1.08) }));
    this.pm = [0, 1].map((w) => { const [c, s] = personGeo(!!w), L_ = this.people.filter((p) => +p.w === w), pal = w ? ['#c2346b', '#1d8a86', '#e0a11b', '#6a3f95', '#2b2b30', '#d9622b', '#e6dccb'] : ['#f0ece0', '#d8d2c2', '#8fa3ad', '#5f6f63', '#b7a07a', '#37414d', '#e7e3da', '#9b8a72'];
      const a = new THREE.InstancedMesh(c, mat, L_.length), b = new THREE.InstancedMesh(s, mat, L_.length); a.castShadow = b.castShadow = true; a.frustumCulled = b.frustumCulled = false; const k = new THREE.Color(); L_.forEach((p, i) => { p.i = i; a.setColorAt(i, k.set(rng.pick(pal))); }); this.group.add(a, b); return { a, b, list: L_ }; });
    this._o = new THREE.Object3D(); for (const p of this.people) this._person(p, 0, 1e9, 1e9, 0);
  }
  /** People stroll near home and always step out of the way of the car. */
  _person(p, dt, cx, cz, speed) {
    p.t += dt * p.sp; let x = p.hx, z = p.hz;
    if (p.sp) { const u = (p.t / p.span) % 2, k = u < 1 ? u : 2 - u; x += p.tx * (k - 0.5) * p.span; z += p.tz * (k - 0.5) * p.span; p.ry = Math.atan2(p.tx * (u < 1 ? 1 : -1), p.tz * (u < 1 ? 1 : -1)); }
    const ex = x + p.dx - cx, ez = z + p.dz - cz, d = Math.hypot(ex, ez), R = 3.1 + speed * 0.13;
    if (d < R) { const k = (R - d) / (d || 1); p.dx += ex * k; p.dz += ez * k; p.ry = Math.atan2(-ex, -ez); } else { const f = Math.exp(-dt * 0.35); p.dx *= f; p.dz *= f; }
    const px = x + p.dx, pz = z + p.dz, o = this._o, m = this.pm?.[+p.w]; if (!m) return;
    o.position.set(px, this.net.ground(px, pz, 0) + (p.sp ? Math.abs(Math.sin(p.t * 5)) * 0.04 : 0), pz); o.rotation.set(0, p.ry, p.sp ? Math.sin(p.t * 5) * 0.03 : 0); o.scale.setScalar(p.s); o.updateMatrix(); m.a.setMatrixAt(p.i, o.matrix); m.b.setMatrixAt(p.i, o.matrix); m.a.instanceMatrix.needsUpdate = m.b.instanceMatrix.needsUpdate = true;
  }

  _kites(rng) { // black kites wheel over the whole city
    const g = new Geo(), c = rgb('#4a3a2c'); g.quad([0, 0, 0.35], [0, 0, -0.35], [1.5, 0.28, -0.3], [1.5, 0.28, 0.05], c); g.quad([0, 0, -0.35], [0, 0, 0.35], [-1.5, 0.28, 0.05], [-1.5, 0.28, -0.3], c); g.quad([-0.12, 0, 0.6], [0.12, 0, 0.6], [0.22, 0, -0.9], [-0.22, 0, -0.9], c);
    this.km = new THREE.InstancedMesh(g.build(), new THREE.MeshStandardMaterial({ color: '#4a3a2c', side: THREE.DoubleSide, roughness: 1 }), 18); this.km.frustumCulled = false; this.kites = Array.from({ length: 18 }, () => ({ a: rng() * 6, r: rng.range(14, 60), h: rng.range(28, 70), ox: rng.range(-150, 150), oz: rng.range(-150, 150), v: rng.range(0.12, 0.25) * (rng.chance(0.5) ? 1 : -1) })); this.group.add(this.km);
  }

  _signs(net, mat, colliders) { // overhead direction boards before the big junctions
    const [c, g] = makeCanvas(2048, 2048), cells = []; g.textBaseline = 'middle';
    for (const r of net.roads) if (r.type === 'major') for (const dirn of [1, -1]) {
      const n = dirn > 0 ? r.b : r.a, s = dirn > 0 ? r.L - n.r - 34 : n.r + 34; if (n.edges.length < 3 || s < 30 || s > r.L - 30 || cells.length >= 60) continue;
      const p = net.at(r, s); if (p.y > 0.02) continue; const tx = p.tx * dirn, tz = p.tz * dirn, opts = [];
      for (const e of n.edges) { if (e === r) continue; const m = e.a === n ? e.b : e.a, i = e.a === n ? 4 : e.n - 5, vx = e.x[i] - n.x, vz = e.z[i] - n.z, ang = Math.atan2(vx * tz - vz * tx, vx * tx + vz * tz); opts.push([ang > 0.5 ? '←' : ang < -0.5 ? '→' : '↑', NODE_NAME[m.id], ang]); }
      opts.sort((a, b) => b[2] - a[2]); const k = cells.length, X = (k % 4) * 512, Y = Math.floor(k / 4) * 128; g.save(); g.translate(X, Y); g.fillStyle = '#0c5a3c'; g.fillRect(0, 0, 512, 128); g.strokeStyle = '#f2f2ea'; g.lineWidth = 4; g.strokeRect(6, 6, 500, 116); g.fillStyle = '#fbfbf4'; const N = Math.min(3, opts.length), w = 492 / N;
      for (let i = 0; i < N; i++) { g.textAlign = 'center'; g.font = `800 44px ${UR}`; g.fillText(opts[i][0], 10 + w * (i + 0.5), 40); g.font = `700 ${N > 2 ? 25 : 31}px ${UR}`; g.fillText(opts[i][1], 10 + w * (i + 0.5), 92, w - 10); if (i) g.fillRect(10 + w * i, 22, 2, 84); } g.restore(); cells.push({ p, r, dirn, X, Y });
    }
    const st = new Geo(), pos = [], uv = [], idx = [], steel = rgb('#9aa09f');
    for (const { p, r, dirn, X, Y } of cells) { // over the left carriageway
      const yaw = Math.atan2(-p.tx * dirn, -p.tz * dirn), lx = p.tz * dirn, lz = -p.tx * dirn, x = p.x + lx * 6.4, z = p.z + lz * 6.4, ox = p.x + lx * (r.hw + 1), oz = p.z + lz * (r.hw + 1); if (colliders.hits(ox, oz, 0.3, 0.3, 0)) continue;
      st.box(ox, 0, oz, 0.35, 8, 0.35, yaw, steel); st.box((ox + x - lx * 5) / 2, 7.6, (oz + z - lz * 5) / 2, 12.5, 0.35, 0.35, yaw, steel); colliders.circle(ox, oz, 0.35, 9);
      const sx = Math.cos(yaw), sz = -Math.sin(yaw), fx = Math.sin(yaw) * 0.25, fz = Math.cos(yaw) * 0.25, b = pos.length / 3; for (const [a, h] of [[-4.6, 5.7], [4.6, 5.7], [4.6, 8], [-4.6, 8]]) pos.push(x + sx * a + fx, h, z + sz * a + fz); uv.push(X / 2048, 1 - (Y + 128) / 2048, (X + 512) / 2048, 1 - (Y + 128) / 2048, (X + 512) / 2048, 1 - Y / 2048, X / 2048, 1 - Y / 2048); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); st.box(x, 5.7, z, 9.2, 2.3, 0.08, yaw, steel);
    }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); bg.setIndex(idx); bg.computeVertexNormals(); const t = canvasTex(c, false, 8);
    this.signMat = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: 0, roughness: 0.6 }); this.group.add(new THREE.Mesh(bg, this.signMat)); const sm = new THREE.Mesh(st.build(), mat); sm.castShadow = true; this.group.add(sm);
  }

  _train(net, mat) {
    const g = new Geo(), G = rgb('#1c6b46'), Y = rgb('#e8b53a'), W = rgb('#e8e4d8'), D = rgb('#25282a'); g.box(0, 0.5, 0, 2.4, 0.7, 17, 0, D); g.box(0, 1.2, 0, 2.9, 1.1, 18, 0, G); g.box(0, 2.3, 0, 2.9, 0.9, 18, 0, W); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) g.box(s * 1.45, 2.35, -7.6 + i * 1.9, 0.06, 0.75, 1.25, 0, D); g.box(0, 3.2, 0, 2.9, 0.5, 18, 0, G); g.box(0, 3.7, 0, 2.3, 0.3, 17.6, 0, rgb('#b9b6ac')); g.box(0, 2.18, 0, 2.94, 0.14, 18.02, 0, Y);
    this.train = { m: new THREE.InstancedMesh(g.build(), mat, 9), s: 300, r: net.rail, cars: Array.from({ length: 9 }, () => ({ x: 0, z: 0, yaw: 0 })) }; this.train.m.castShadow = true; this.train.m.frustumCulled = false; this.group.add(this.train.m);
  }

  night(n) { this.lampMat.emissiveIntensity = n * 9; this.poolMat.opacity = n > 0.9 ? 0.33 : n > 0 ? 0.05 : 0; this.pools.visible = n > 0; this.signMat.emissiveIntensity = n * 0.5; }

  update(dt, t, cx, cz, speed) {
    for (const p of this.people) if (Math.abs(p.hx - cx) < 110 && Math.abs(p.hz - cz) < 110) this._person(p, dt, cx, cz, speed);
    const o = this._o; o.scale.setScalar(1);
    this.kites.forEach((k, i) => { k.a += k.v * dt; o.position.set(cx + k.ox + Math.sin(k.a) * k.r, k.h + Math.sin(k.a * 2.3) * 3, cz + k.oz + Math.cos(k.a) * k.r); const s = Math.sign(k.v); o.rotation.set(0, k.a + s * Math.PI / 2, -s * 0.35, 'YXZ'); o.updateMatrix(); this.km.setMatrixAt(i, o.matrix); }); this.km.instanceMatrix.needsUpdate = true; o.rotation.order = 'XYZ';
    const T = this.train; T.s = (T.s + dt * 15) % (T.r.L + 700); T.cars.forEach((c, i) => { const s = T.s - i * 18.8, on = s > 0 && s < T.r.L - 6, f = Math.max(0, Math.min(T.r.n - 1.001, s / T.r.step)), k = Math.floor(f), u = f - k; c.on = on; c.x = lerp(T.r.x[k], T.r.x[k + 1], u) + T.r.tz[k] * 2.4; c.z = lerp(T.r.z[k], T.r.z[k + 1], u) - T.r.tx[k] * 2.4; c.yaw = Math.atan2(T.r.tx[k], T.r.tz[k]); o.position.set(c.x, on ? 0.15 : -60, c.z); o.rotation.set(0, c.yaw, 0); o.updateMatrix(); T.m.setMatrixAt(i, o.matrix); }); T.m.instanceMatrix.needsUpdate = true;
  }
}
const z_sea = (z) => z > 560;
