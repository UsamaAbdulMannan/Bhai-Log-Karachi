import * as THREE from 'three';
import { Geo, L, rgb, shade, makeRng, mat4, makeCanvas, noise2, lerp } from '../util.js';
import { LANDMARKS } from '../city.js';
import { beachness } from './terrain.js';
import { canvasTex, UR, LOW } from './textures.js';

const CELL = 190;
/** Instanced copies split into cells so off-screen ones are culled. */
export function scatter(group, geo, mat, items, { shadow = true, color = false, far = LOW ? 200 : 380 } = {}) {
  const cells = new Map();
  for (const it of items) { const k = `${Math.floor(it.x / CELL)},${Math.floor(it.z / CELL)}`; let a = cells.get(k); if (!a) cells.set(k, (a = [])); a.push(it); }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  for (const a of cells.values()) {
    const im = new THREE.InstancedMesh(geo, mat, a.length); im.castShadow = shadow; im.receiveShadow = shadow;
    a.forEach((it, i) => { im.setMatrixAt(i, m.compose(p.set(it.x, it.y ?? 0, it.z), q.setFromEuler(e.set(0, it.ry ?? 0, it.rz ?? 0)), s.setScalar(it.s ?? 1))); if (color) im.setColorAt(i, c.set(it.color)); });
    im.computeBoundingSphere(); im.userData.far = far; im.userData.c = im.boundingSphere.center; group.add(im);
  }
}

/** Palm as [trunk, fronds]; fronds are textured cards bent along their length. */
function palmGeo(h, date) {
  const t = new Geo(), f = new Geo(), rng = makeRng(date ? 4 : 2), bark = rgb('#a08a6c'), K = 9, bend = date ? 0.35 : 1.5;
  for (let i = 0; i < K; i++) { const a = i / K, u = (i + 1) / K, c = new THREE.CylinderGeometry(lerp(0.27, 0.15, u) * (date ? 1.25 : 1), lerp(0.31, 0.18, a) * (date ? 1.3 : 1), h / K + 0.05, 9, 1, true); t.add(c, mat4(bend * ((a + u) / 2) ** 2, (h * (a + u)) / 2, 0, 0, 0, (-bend * (a + u)) / h), shade(bark, i % 2 ? 1 : 0.8), L.PLAIN); }
  const n = date ? 34 : 24; for (let i = 0; i < n; i++) {
    const a = i * 2.39996, up = lerp(1.15, -0.25, i / n) + rng.range(-0.1, 0.1), len = rng.range(3, 3.8) * (date ? 0.86 : 1), S = 6, w = date ? 0.62 : 0.85, col = shade(rgb(i > n * 0.82 ? '#c9b27a' : rng.pick(['#ffffff', '#eef2d8', '#dfe8c4'])), rng.range(0.78, 1.05)), ca = Math.cos(a), sa = Math.sin(a), tw = rng.range(-0.3, 0.3); let r0 = 0, y0 = h;
    for (let k = 0; k < S; k++) { const q = (k + 1) / S, r1 = len * q * (1 - 0.12 * q), y1 = h + len * (up * q * 0.8 - 0.75 * q * q), dr = 0.24 * w, P = (r, y, s) => [bend + ca * r - sa * w * s, y - Math.abs(s) * dr + s * tw * 0.3, sa * r + ca * w * s]; f.quad(P(r0, y0, 0), P(r0, y0, 1), P(r1, y1, 1), P(r1, y1, 0), col, 0, [0.5, k / S, 1, (k + 1) / S]); f.quad(P(r0, y0, -1), P(r0, y0, 0), P(r1, y1, 0), P(r1, y1, -1), shade(col, 0.88), 0, [0, k / S, 0.5, (k + 1) / S]); r0 = r1; y0 = y1; }
  }
  for (let i = 0; i < f.count; i++) { const x = f.p[i * 3] - bend, y = f.p[i * 3 + 1] - h + 1.4, z = f.p[i * 3 + 2], l = Math.hypot(x, y, z) || 1; for (let k = 0; k < 3; k++) f.n[i * 3 + k] = [x, y, z][k] / l; }
  if (!date) for (let i = 0; i < 6; i++) t.add(new THREE.SphereGeometry(0.14, 7, 6), mat4(bend + Math.cos(i) * 0.24, h - 0.2, Math.sin(i) * 0.24), rgb('#7d8a3c'), L.PLAIN);
  return [t.build(), f.build()];
}
/** Broadleaf street tree as [branches, leaf cards]; card normals follow the crown so light rolls over it. */
function neemGeo(seed, cards = LOW ? 60 : 104) {
  const t = new Geo(), f = new Geo(), rng = makeRng(seed), bark = rgb('#83705a'), limb = (a, b, r0, r1) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); t.add(new THREE.CylinderGeometry(r1, r0, d.length(), 7, 1, true), new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)), bark, L.PLAIN); };
  limb([0, 0, 0], [0.12, 1.6, 0.05], 0.3, 0.23); limb([0.12, 1.6, 0.05], [0, 3, 0], 0.23, 0.18); const tips = [];
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + rng.range(-0.3, 0.3), l = rng.range(1.2, 2.1), y = rng.range(4.1, 5.4), m = [Math.sin(a) * l * 0.5, 3.6, Math.cos(a) * l * 0.5], e = [Math.sin(a) * l, y, Math.cos(a) * l]; limb([0, 2.7 + i * 0.07, 0], m, 0.13, 0.09); limb(m, e, 0.09, 0.03); tips.push(e); } tips.push([0, 5.9, 0]);
  const C = [0, 4.7, 0], R = [2.75, 2, 2.75];
  for (let i = 0; i < cards; i++) { const u = rng.range(-0.55, 1), a = i * 2.39996, s = Math.sqrt(1 - u * u), k = rng.range(0.55, 0.98) * (1 + 0.16 * Math.sin(a * 3 + seed)), x = C[0] + Math.sin(a) * s * R[0] * k, y = C[1] + u * R[1] * k, z = C[2] + Math.cos(a) * s * R[2] * k, sz = rng.range(0.95, 1.5), m = mat4(x, y, z, a + rng.range(-1, 1), rng.range(-1.2, 0.35), rng.range(-0.7, 0.7)), sh = (0.5 + 0.5 * k) * (0.72 + 0.3 * ((y - 2.7) / 4)) * rng.range(0.85, 1.12), col = shade(rgb(rng.pick(['#f4f6dc', '#e2ebc6', '#fff8d8', '#d5e2bd'])), sh), b = f.count, v = new THREE.Vector3(); for (const [p, q] of [[-0.5, -0.35], [0.5, -0.35], [0.5, 0.65], [-0.5, 0.65]]) { v.set(p * sz * 1.15, q * sz * 1.15, 0).applyMatrix4(m); const nx = (v.x - C[0]) / R[0], ny = (v.y - C[1] + 0.7) / R[1], nz = (v.z - C[2]) / R[2], l = Math.hypot(nx, ny, nz) || 1; f.vert(v.x, v.y, v.z, nx / l, ny / l, nz / l, col, p + 0.5, q + 0.35, 0); } f.i.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  return [t.build(), f.build()];
}
function lampGeo(double) {
  const g = new Geo(), c = rgb('#8f979a'); g.add(new THREE.CylinderGeometry(0.08, 0.14, 9, 8, 1, true), mat4(0, 4.5, 0), c); g.box(0, 0, 0, 0.5, 0.5, 0.5, 0, rgb('#77726a'));
  const head = new Geo(); for (const s of double ? [-1, 1] : [1]) { g.add(new THREE.CylinderGeometry(0.05, 0.06, 2.4, 6, 1, true), mat4(s * 1.15, 9.15, 0, 0, 0, -s * 1.35), c); g.box(s * 2.4, 9.32, 0, 1, 0.16, 0.34, 0, c); head.box(s * 2.4, 9.24, 0, 0.86, 0.09, 0.28, 0, rgb('#ffffff'), 0, { faces: 'fblrd' }); }
  return [g.build(), head.build()];
}
export function camelGeo() {
  const g = new Geo(), c = rgb('#c79a62'), d = rgb('#a87d4b'), S = (x, y, z, a, b, e, col = c, rx = 0) => g.add(new THREE.SphereGeometry(1, 10, 7), mat4(x, y, z, 0, rx, 0, a, b, e), col);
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
  const g = new Geo(); g.box(0, 0.75, 0, 1.9, 0.12, 1.1, 0, rgb('#7b5a3a')); g.box(0, 0.4, 0, 1.8, 0.35, 1, 0, rgb('#2a7d86')); for (const x of [-0.75, 0.75]) for (const z of [-0.56, 0.56]) g.add(new THREE.CylinderGeometry(0.34, 0.34, 0.07, 10), mat4(x, 0.34, z, 0, Math.PI / 2), rgb('#2d2620'));
  for (const x of [-0.85, 0.85]) for (const z of [-0.48, 0.48]) g.box(x, 0.85, z, 0.05, 1.5, 0.05, 0, rgb('#c9c3b4')); for (let i = 0; i < 6; i++) g.box(-0.95 + i * 0.38, 2.35, 0, 0.38, 0.06, 1.7, 0, rgb(i % 2 ? '#f3ead4' : '#c8322a')); for (let i = 0; i < 6; i++) g.box(-0.95 + i * 0.38, 2.12, 0.85, 0.38, 0.24, 0.03, 0, rgb(i % 2 ? '#f3ead4' : '#c8322a'));
  const r = makeRng(8); for (let i = 0; i < 22; i++) g.add(new THREE.IcosahedronGeometry(0.1, 0), mat4(r.range(-0.8, 0.8), 0.93 + r() * 0.08, r.range(-0.42, 0.42)), rgb(r.pick(['#e2a12b', '#d8542b', '#7fa53a', '#efd77a']))); return g.build();
}
function tableGeo() { // dhaba: a charpai, table and stools under a parasol
  const g = new Geo(), W = rgb('#8b6038'); g.box(0, 0.62, 0, 1.1, 0.06, 0.8, 0, rgb('#c23b2b')); g.box(0, 0, 0, 0.1, 0.62, 0.1, 0, W); for (const x of [-1, 1]) { g.box(x, 0.4, 0, 0.42, 0.06, 0.42, 0, rgb('#1d7a86')); g.box(x, 0, 0, 0.32, 0.4, 0.32, 0, W); }
  g.box(0, 0.42, 1.5, 2, 0.08, 0.95, 0, rgb('#e6d9b8')); for (const x of [-0.95, 0.95]) for (const z of [1.05, 1.95]) g.box(x, 0, z, 0.09, 0.62, 0.09, 0, W); for (const x of [-0.25, 0.2]) g.add(new THREE.CylinderGeometry(0.05, 0.035, 0.1, 8), mat4(x, 0.73, 0.1), rgb('#f7f3e8'));
  g.add(new THREE.CylinderGeometry(0.03, 0.03, 2.5, 6), mat4(0, 1.25, 0), rgb('#cfc8b8')); g.add(new THREE.ConeGeometry(1.7, 0.6, 10, 1, true), mat4(0, 2.6, 0), rgb('#e9ae2c')); g.add(new THREE.ConeGeometry(1.7, 0.6, 10, 1, true), mat4(0, 2.58, 0, 0, 0, 0, 0.99, 1, -0.99), rgb('#b07f1c')); return g.build();
}


export class Props {
  constructor(net, terrain, city, colliders, mats) { this.far = 1;
    const cityMat = mats.city;
    this.net = net; this.group = new THREE.Group(); const G = this.group, rng = makeRng(21), q = {};
    /** Whole stretches share one supply: 1 works, 2 flickers, 0 is dead. */
    const lr = makeRng(5150), power = (r, s) => { const k = r.id * 131 + Math.floor(s / 95) * 37, h = Math.abs(Math.sin(k * 12.9898) * 43758.5453) % 1, up = r.smart ? 0.98 : r.poor ? 0.34 : r.brt ? 0.5 : 0.62; if (h > up) return 0; return lr.chance(r.smart ? 0.985 : 0.88) ? 1 : lr.chance(r.smart ? 0 : 0.45) ? 2 : 0; };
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
            if (r.barrier && i % 3) { /* concrete barrier here */ } else
            if (i % 3 === 0) { { const on = power(r, s); lampD.push({ x: p.x, z: p.z, ry, y: 0.1, on }); if (on) for (const k of [-5, 5]) pools.push({ x: p.x + p.tz * k, z: p.z - p.tx * k, ry }); } colliders.circle(p.x, p.z, 0.28, 9); }
            else if (net.planted(r, s) && rng.chance(0.62) && !(net.inNode(p.x, p.z, 75)?.ring)) { tree(p.x, p.z, z_sea(p.z) ? 'palm' : rng.chance(0.65) ? 'date' : 'neem', rng.range(0.55, 0.85)); colliders.circle(p.x, p.z, 0.32, 9); }
          }
        } else if (i % 2 === 0) { const l = (r.hw + 0.7) * (i % 4 ? 1 : -1), x = p.x + p.tz * l, z = p.z - p.tx * l; if (!crossed(x, z) && !net.inNode(x, z)) { const on = power(r, s); lampS.push({ x, z, ry: ry + (l > 0 ? Math.PI : 0), y: 0.1, on }); if (on) pools.push({ x: p.x + p.tz * l * 0.45, z: p.z - p.tx * l * 0.45, ry }); colliders.circle(x, z, 0.25, 9); } }
        if (r.carfree) { for (let k = 0; k < 7; k++) { const o = rng.range(-r.hw - 2.6, r.hw + 2.6), w = net.at(r, Math.min(r.L - 6, s + rng.range(0, 17)), o); if (clear(w.x, w.z, 0.5)) people.push({ x: w.x, z: w.z, tx: w.tx, tz: w.tz, clean: true, across: null }); } continue; }
        for (const sd of [-1, 1]) {
          const l = (r.hw + r.walk - 1) * sd, x = p.x + p.tz * l, z = p.z - p.tx * l; if (crossed(x, z) || net.inNode(x, z)) continue;
          if (rng.chance(r.green ? 0.1 : r.smart ? 0.05 : 0.025)) { tree(x, z, z_sea(z) ? 'palm' : 'neem', rng.range(0.6, 0.95)); colliders.circle(x, z, 0.32, 9); }
          else if (rng.chance(0.1)) { carts.push({ x, z, ry: ry + Math.PI / 2 }); colliders.circle(x, z, 0.95, 2); }
          if (rng.chance(r.rough ? 0.62 : 0.34)) { const o = l + sd * 0.4 - sd * rng() * 1.4; people.push({ x: p.x + p.tz * o, z: p.z - p.tx * o, tx: p.tx, tz: p.tz, clean: !r.rough, across: !r.barrier && s > r.a.r + 14 && s < r.L - r.b.r - 14 ? [p.tz * sd, -p.tx * sd, Math.abs(o) * 2] : null }); }
        }
      }
    }
    // the beach, following the real shoreline
    const beach = (lo, hi) => { for (let k = 0; k < 40; k++) { const x = rng.range(-560, 560), z = rng.range(1160, 1620), d = terrain.shore(x, z); if (beachness(x, z) > 0.6 && d > lo && d < hi) return [x, z]; } return null; };
    for (let i = 0; i < 170; i++) { const b = beach(44, 100); if (!b) continue; const [x, z] = b, n = net.query(x, z, false, null, q); if ((n.road && n.e < 7) || !clear(x, z, 1.5)) continue; if (rng.chance(0.6)) { tree(x, z, 'palm', rng.range(0.7, 1.15)); colliders.circle(x, z, 0.35, 9); } else if (rng.chance(0.55)) { tables.push({ x, z, ry: rng() * 6 }); colliders.circle(x, z, 1, 2); } else { carts.push({ x, z, ry: rng() * 6 }); colliders.circle(x, z, 0.95, 2); } }
    for (let i = 0; i < 18; i++) { const b = beach(15, 34); if (!b) continue; const [x, z] = b; camels.push({ x, z, y: terrain.height(x, z), ry: rng.range(-0.5, 0.5) + (rng.chance(0.5) ? 1.6 : -1.6), s: rng.range(0.85, 1.05) }); colliders.circle(x, z, 1.1, 3); }
    for (let i = 0; i < 130; i++) { const b = beach(8, 78); if (b) people.push({ x: b[0], z: b[1], tx: 0.9, tz: 0.43, clean: true }); }
    // parks
    for (const [k, l] of Object.entries(LANDMARKS)) if (l.park) for (let i = 0; i < 46; i++) { const a = rng() * 6.283, d = l.r * rng.range(k === 'bagh' ? 0.3 : 0.72, 0.97), x = l.pos[0] + Math.sin(a) * d, z = l.pos[1] + Math.cos(a) * d; if (!clear(x, z, 2.4) || net.query(x, z, false, null, q).e < 6) continue; tree(x, z, k === 'mazar' || rng.chance(0.4) ? 'date' : 'neem', rng.range(0.7, 1.05)); colliders.circle(x, z, 0.4, 9); }
    // mangroves along the harbour and creeks
    for (let i = 0; i < 9000 && neems[0].length < 2600; i++) { const x = rng.range(-1640, 1640), z = rng.range(-700, 1400), d = terrain.shore(x, z); if (d > -13 && d < 11 && beachness(x, z) < 0.1 && net.query(x, z, true, null, q).e > 8 && ((x > -1000 && x < -200) || x > 800 || x < -1450)) neems[i % 2].push({ x, z, y: -3.4, ry: rng() * 6, s: rng.range(0.5, 0.8) }); }
    for (let i = 0; i < 34; i++) { const a = [[-1330, 200], [-1190, 330], [-1060, 160], [-940, 300], [-1400, 420]][i % 5]; boats.push({ x: a[0] + rng.range(-40, 40), z: a[1] + rng.range(-46, 46), y: -1.5, ry: rng.range(-0.5, 0.5) + (i % 2 ? 0 : 3.1), s: rng.range(0.8, 1.3) }); }
    // empty plots get trees and parked carts
    for (let i = 0; i < 6000; i++) { const x = i < 5200 ? rng.range(-1620, 1620) : rng.range(640, 1620), z = i < 5200 ? rng.range(-1620, 1500) : rng.range(-2060, -1620); if (!net.buildable(x, z, 2) || net.query(x, z, false, null, q).e < 1.6 || net.nearRail(x, z, 8) || net.inNode(x, z, 6) || !clear(x, z, 1.4) || rng.chance(0.74)) continue; tree(x, z, rng.chance(0.82) ? 'neem' : 'date', rng.range(0.55, 1.05)); colliders.circle(x, z, 0.35, 9); }

    for (const [[trunk, crown], m, list] of [[palmGeo(9), mats.frond, palms], [palmGeo(7, true), mats.frond, dates], [neemGeo(1), mats.leaf, neems[0]], [neemGeo(6), mats.leaf, neems[1]]]) { scatter(G, trunk, cityMat, list); scatter(G, crown, m, list); }
    const lampMat = new THREE.MeshStandardMaterial({ color: '#fff7e0', emissive: '#ffc27a', emissiveIntensity: 0 }); this.lampMat = lampMat; const dead = new THREE.MeshStandardMaterial({ color: '#8f948f', roughness: 0.4 }), tired = (this.tiredMat = lampMat.clone());
    for (const [d, list] of [[true, lampD], [false, lampS]]) { const [a, b] = lampGeo(d); scatter(G, a, cityMat, list); const far = LOW ? 260 : 700; scatter(G, b, lampMat, list.filter((q) => q.on === 1), { shadow: false, far }); scatter(G, b, dead, list.filter((q) => !q.on), { shadow: false, far: 200 }); scatter(G, b, tired, list.filter((q) => q.on === 2), { shadow: false, far }); }
    this._glow([...lampS.map((q) => [q, [1]]), ...lampD.map((q) => [q, [-1, 1]])]);
    const pole = new Geo(); pole.add(new THREE.CylinderGeometry(0.1, 0.16, 7.6, 7, 1, true), mat4(0, 3.8, 0), rgb('#8b857b')); pole.box(0, 7, 0, 1.7, 0.1, 0.1, 0, rgb('#6e675d')); pole.box(0.2, 5.4, 0.16, 0.42, 0.62, 0.3, 0, rgb('#7f8a86')); scatter(G, pole.build(), cityMat, poles, { far: LOW ? 120 : 230 });
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3)); G.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: '#1b1917', transparent: true, opacity: 0.75 })));
    const small = { far: LOW ? 90 : 170 }; scatter(G, cartGeo(), cityMat, carts, small); scatter(G, tableGeo(), cityMat, tables, small); scatter(G, camelGeo(), cityMat, camels, small); scatter(G, boatGeo(), cityMat, boats);

    this.lamps = [...lampS, ...lampD];
    // light pools under street lamps
    const [pc, pg] = makeCanvas(128, 128), gr = pg.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,200,130,1)'); gr.addColorStop(0.35, 'rgba(255,185,110,.55)'); gr.addColorStop(0.7, 'rgba(255,170,95,.14)'); gr.addColorStop(1, 'rgba(255,150,70,0)'); pg.fillStyle = gr; pg.fillRect(0, 0, 128, 128);
    const plane = new THREE.PlaneGeometry(34, 46); plane.rotateX(-Math.PI / 2);
    this.poolMat = new THREE.MeshBasicMaterial({ map: canvasTex(pc, false), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -70 }); this.pools = new THREE.Group();
    scatter(this.pools, plane, this.poolMat, pools.map((p) => ({ ...p, y: 0.075 })), { shadow: false }); this.pools.traverse((o) => (o.renderOrder = 2)); G.add(this.pools);

    this.sites = people; this._kites(rng); this._signs(net, cityMat, colliders); this._train(net, cityMat);
  }

  _wire(out, a, b, rng) { for (let w = 0; w < 5; w++) { const o = w < 4 ? (w - 1.5) * 0.45 : rng.range(-0.3, 0.3), y = w < 4 ? 7.1 : 6.2, sag = rng.range(0.5, 1.5), dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), nx = dz / d * o, nz = -dx / d * o; let px = a.x + nx, py = y, pz = a.z + nz; for (let i = 1; i <= 7; i++) { const t = i / 7, x = a.x + dx * t + nx, yy = y - sag * 4 * t * (1 - t), z = a.z + dz * t + nz; out.push(px, py, pz, x, yy, z); px = x; py = yy; pz = z; } } }

  _kites(rng) { // black kites wheel over the whole city
    const g = new Geo(), c = rgb('#4a3a2c'); g.quad([0, 0, 0.35], [0, 0, -0.35], [1.5, 0.28, -0.3], [1.5, 0.28, 0.05], c); g.quad([0, 0, -0.35], [0, 0, 0.35], [-1.5, 0.28, 0.05], [-1.5, 0.28, -0.3], c); g.quad([-0.12, 0, 0.6], [0.12, 0, 0.6], [0.22, 0, -0.9], [-0.22, 0, -0.9], c);
    this.km = new THREE.InstancedMesh(g.build(), new THREE.MeshStandardMaterial({ color: '#4a3a2c', side: THREE.DoubleSide, roughness: 1 }), 18); this.km.frustumCulled = false; this.km.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.kites = Array.from({ length: 18 }, () => ({ a: rng() * 6, r: rng.range(14, 60), h: rng.range(28, 70), ox: rng.range(-150, 150), oz: rng.range(-150, 150), v: rng.range(0.12, 0.25) * (rng.chance(0.5) ? 1 : -1) })); this.group.add(this.km);
  }

  _signs(net, mat, colliders) { // overhead direction boards before the big junctions
    const [c, g] = makeCanvas(2048, 2048), cells = []; g.textBaseline = 'middle';
    for (const r of net.roads) if (r.type === 'major') for (const dirn of [1, -1]) {
      const n = dirn > 0 ? r.b : r.a, s = dirn > 0 ? r.L - n.r - 34 : n.r + 34; if (n.edges.length < 3 || s < 30 || s > r.L - 30 || cells.length >= 60) continue;
      const p = net.at(r, s); if (p.y > 0.02) continue; const tx = p.tx * dirn, tz = p.tz * dirn, opts = [];
      for (const e of n.edges) { if (e === r) continue; const m = e.a === n ? e.b : e.a, i = e.a === n ? 4 : e.n - 5, vx = e.x[i] - n.x, vz = e.z[i] - n.z, ang = Math.atan2(vx * tz - vz * tx, vx * tx + vz * tz); opts.push([ang > 0.5 ? '←' : ang < -0.5 ? '→' : '↑', e.name || 'Karachi', ang]); }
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
    this.train = { m: new THREE.InstancedMesh(g.build(), mat, 9), s: 300, r: net.rail, cars: Array.from({ length: 9 }, () => ({ x: 0, z: 0, yaw: 0 })) }; this.train.m.castShadow = true; this.train.m.frustumCulled = false; this.train.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.group.add(this.train.m);
  }

  night(n) { this.n = n; this.lampMat.emissiveIntensity = n > 0.9 ? 9 : n > 0 ? 5 : 0; this.poolMat.opacity = n > 0.9 ? 0.4 : n > 0 ? 0.07 : 0; this.pools.visible = this.halo.visible = n > 0; this.halo.material.opacity = n > 0.9 ? 0.55 : 0.3; for (const l of this.real) l.visible = n > 0; this.signMat.emissiveIntensity = n * 0.5; }
  /** A soft halo round every working lamp, and a couple of true lights that follow you from lamp to lamp. */
  _glow(list) {
    const pos = [], [c, g] = makeCanvas(64, 64), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,232,190,1)'); q.addColorStop(0.18, 'rgba(255,205,140,.55)'); q.addColorStop(1, 'rgba(255,170,90,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); this.heads = [];
    for (const [p, sides] of list) if (p.on) { for (const s of sides) if (p.on === 1) pos.push(p.x + Math.cos(p.ry) * s * 2.4, 9.25, p.z - Math.sin(p.ry) * s * 2.4); this.heads.push({ x: p.x + (sides.length > 1 ? 0 : Math.cos(p.ry) * 3.4), z: p.z - (sides.length > 1 ? 0 : Math.sin(p.ry) * 3.4), weak: p.on === 2 }); }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); this.halo = new THREE.Points(b, new THREE.PointsMaterial({ map: canvasTex(c, false), size: 3.4, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, fog: false })); this.halo.renderOrder = 7; this.halo.visible = false; this.group.add(this.halo);
    this.real = Array.from({ length: LOW ? 0 : 2 }, () => { const l = new THREE.SpotLight('#ffc98c', 0, 42, 1.12, 0.95, 1.15); l.visible = false; this.group.add(l, l.target); return l; }); this.pickT = 0; this.near = [];
  }
  /** Lights up whatever stands under the nearest working lamps. */
  _follow(dt, t, x, z) {
    if (!this.n) return; const fl = Math.sin(t * 31) * Math.sin(t * 13.7) * Math.sin(t * 3.1) > -0.12 ? 1 : 0.08; this.tiredMat.emissiveIntensity = (this.n > 0.9 ? 9 : 5) * fl; if (!this.real.length) return;
    this.pickT -= dt; if (this.pickT < 0) { this.pickT = 0.2; const L = []; for (const h of this.heads) { const dx = h.x - x, dz = h.z - z; if (Math.abs(dx) < 48 && Math.abs(dz) < 48) { const d = Math.hypot(dx, dz); if (d < 48) L.push([d, h]); } } this.near = L.sort((a, b) => a[0] - b[0]).slice(0, this.real.length).map((q) => q[1]); }
    this.real.forEach((l, i) => { const h = this.near[i]; if (!h) { l.intensity = 0; return; } const d = Math.hypot(h.x - x, h.z - z), k = Math.max(0, Math.min(1, (46 - d) / 20)); l.position.set(h.x, 9.1, h.z); l.target.position.set(h.x, 0, h.z); l.target.updateMatrixWorld(); l.intensity = (this.n > 0.9 ? 48 : 12) * k * (h.weak ? fl : 1); });
  }

  update(dt, t, cx, cz, speed) {
    this._follow(dt, t, cx, cz);
    let many = 400; if (!this.cull) { this.cull = []; this.group.traverse((o) => { if (o.userData.far) this.cull.push(o); }); this.ci = 0; many = 1e9; } if (Math.abs(cx - this.px) + Math.abs(cz - this.pz) > 40) many = 1e9; this.px = cx; this.pz = cz; /* a few hundred of them each frame is plenty, unless you have jumped across the city */ for (let k = Math.min(this.cull.length, many); k--;) { const o = this.cull[(this.ci = (this.ci + 1) % this.cull.length)], c = o.userData.c, f = (o.userData.far + 60) * this.far; o.visible = (c.x - cx) ** 2 + (c.z - cz) ** 2 < f * f; }
    const o = (this._o ??= new THREE.Object3D()); o.scale.setScalar(1);
    this.kites.forEach((k, i) => { k.a += k.v * dt; o.position.set(cx + k.ox + Math.sin(k.a) * k.r, k.h + Math.sin(k.a * 2.3) * 3, cz + k.oz + Math.cos(k.a) * k.r); const s = Math.sign(k.v); o.rotation.set(0, k.a + s * Math.PI / 2, -s * 0.35, 'YXZ'); o.updateMatrix(); this.km.setMatrixAt(i, o.matrix); }); this.km.instanceMatrix.needsUpdate = true; o.rotation.order = 'XYZ';
    const T = this.train; T.s = (T.s + dt * 15) % (T.r.L + 700); T.cars.forEach((c, i) => { const s = T.s - i * 18.8, f = Math.max(0, Math.min(T.r.n - 1.001, s / T.r.step)), k = Math.floor(f), u = f - k, on = s > 0 && s < T.r.L - 6 && !T.r.under?.[k] && !T.r.under?.[Math.min(T.r.n - 1, k + 1)]; c.on = on; c.x = lerp(T.r.x[k], T.r.x[k + 1], u) + T.r.tz[k] * 2.4; c.z = lerp(T.r.z[k], T.r.z[k + 1], u) - T.r.tx[k] * 2.4; c.yaw = Math.atan2(T.r.tx[k], T.r.tz[k]); o.position.set(c.x, on ? 0.15 : -60, c.z); o.rotation.set(0, c.yaw, 0); o.updateMatrix(); T.m.setMatrixAt(i, o.matrix); }); T.m.instanceMatrix.needsUpdate = true;
  }
}
const z_sea = (z) => z > 820;
