import * as THREE from 'three';
import { makeRng } from '../util.js';
import { LOW } from './textures.js';

const CELL = 260;
/** Khaday, cracks, patches and gutka stains. Clifton and DHA stay smooth and clean. */
export class Grit {
  constructor(net, city, terrain, mat, group) {
    const rng = makeRng(909), items = [], holes = (net.holes = new Map()), q = {}; this.count = 0;
    const put = (x, y, z, s, sz, ry, cx, cy, wall = false) => items.push({ x, y, z, s, sz, ry, cx, cy, wall });
    const dig = (x, z, r, d) => { this.count++; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const k = `${Math.floor(x / 8) + i},${Math.floor(z / 8) + j}`; let a = holes.get(k); if (!a) holes.set(k, (a = [])); a.push({ x, z, r, d }); } };
    for (const r of net.roads) {
      if (!r.rough) { if (r.type !== 'major') for (let s = 20; s < r.L - 20; s += rng.range(70, 160)) { const p = net.at(r, s, rng.range(-r.hw * 0.7, r.hw * 0.7)); if (p.y < 0.01) put(p.x, 0.085, p.z, 2.4, 2.4, rng() * 6, rng.int(1, 3), 1); } continue; }
      const gap = r.type === 'minor' ? [9, 30] : r.type === 'second' ? [10, 34] : [16, 60];
      for (let s = r.type === 'minor' ? 6 : r.a.r; s < r.L - 6; s += rng.range(...gap)) { // damage clusters, as on real streets
        const n = rng.chance(0.3) ? rng.int(2, 4) : 1; for (let i = 0; i < n; i++) { const lat = rng.range(r.median ? 2.4 : 0, r.hw - 0.7) * (rng.chance(0.5) ? 1 : -1), p = net.at(r, s + rng.range(-3, 3), lat); if (p.y > 0.01) continue; const o = net.query(p.x, p.z, false, r, q); if (o.road && o.e < 0 && r.type === 'minor') continue; const y = 0.088;
          if (rng.chance(0.52)) { const R = rng.range(0.34, r.type === 'major' ? 0.7 : 1.05); put(p.x, y, p.z, R * 2.9, R * rng.range(2.3, 3.1), rng() * 6.3, rng.int(0, 3), 0); dig(p.x, p.z, R, rng.range(0.045, 0.13) * (R > 0.7 ? 1.1 : 0.85)); if (rng.chance(0.6)) put(p.x + rng.range(-1, 1), y - 0.004, p.z + rng.range(-1, 1), 3.4, 3.4, rng() * 6.3, 0, 1); }
          else put(p.x, y, p.z, rng.range(2.2, 4.6), rng.range(2, 4), Math.atan2(p.tx, p.tz) + rng.pick([0, 1.57, rng() * 6]), rng.int(0, 3), 1); }
      }
      // red-brown spit along the kerbs and in the gutter
      for (let s = 8; s < r.L - 8; s += rng.range(5, 24)) { const w = r.walk || 1.2, lat = (r.hw + rng.range(-1.4, w)) * (rng.chance(0.5) ? 1 : -1), p = net.at(r, s, lat); if (p.y > 0.01 || net.inNode(p.x, p.z)) continue; const onWalk = Math.abs(lat) > r.hw && r.walk, sz = rng.range(0.35, 1.1); put(p.x, onWalk ? 0.178 : 0.09, p.z, sz, sz * rng.range(0.7, 1.2), rng() * 6.3, rng.int(0, 3), 2); }
    }
    for (const c of city.chunks.values()) for (const o of c.lots) if (o.style === 'old' || o.style === 'low' || (o.style === 'apt' && o.front && rng.chance(0.3))) { // splashes at spitting height on walls and corners
      if (!rng.chance(o.front ? 0.75 : 0.22) || net.districtAt(o.x, o.z).name.match(/Clifton|DHA|Bath/)) continue; const s = Math.sin(o.yaw), k = Math.cos(o.yaw), side = rng.chance(0.4); for (let i = rng.int(1, 3); i--;) { const lx = side ? (o.w / 2 + 0.03) * (rng.chance(0.5) ? 1 : -1) : rng.pick([-1, 1]) * (o.w / 2 - rng.range(0.4, 1.4)), lz = side ? o.d / 2 - rng.range(0.4, 4) : o.d / 2 + 0.03, sz = rng.range(0.7, 1.5); items.push({ x: o.x + lx * k + lz * s, y: sz * 0.5 + rng.range(0.02, 0.35), z: o.z - lx * s + lz * k, s: sz, sz, ry: o.yaw + (side ? (Math.sign(lx) * Math.PI) / 2 : 0), cx: rng.int(0, 3), cy: 3, wall: true }); } }
    const flat = new THREE.PlaneGeometry(1, 1), cells = new Map(), m = new THREE.Matrix4(), e = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(); this.mat = mat; this.group = group; this.flat = flat;
    for (const it of items) { const k = `${Math.floor(it.x / CELL)},${Math.floor(it.z / CELL)}`; let a = cells.get(k); if (!a) cells.set(k, (a = [])); a.push(it); }
    this.cells = []; for (const [k, a] of cells) { const g = flat.clone(), c = new Float32Array(a.length * 4), im = new THREE.InstancedMesh(g, mat, a.length); a.forEach((it, i) => { c[i * 4] = it.cx; c[i * 4 + 1] = it.cy; im.setMatrixAt(i, m.compose(P.set(it.x, it.y, it.z), Q.setFromEuler(e.set(it.wall ? 0 : -Math.PI / 2, it.ry, 0, 'YXZ')), S.set(it.s, it.sz, 1))); }); g.setAttribute('iCell', new THREE.InstancedBufferAttribute(c, 4)); im.receiveShadow = true; im.renderOrder = 1; im.computeBoundingSphere(); const [x, z] = k.split(',').map((v) => (+v + 0.5) * CELL); this.cells.push({ im, x, z }); group.add(im); }
    // fresh spit laid down while you watch
    const n = 48, g = flat.clone(); this.fresh = new THREE.InstancedMesh(g, mat, n); this.fc = new Float32Array(n * 4); g.setAttribute('iCell', new THREE.InstancedBufferAttribute(this.fc, 4)); this.fresh.frustumCulled = false; this.fresh.renderOrder = 1; this.fresh.receiveShadow = true; for (let i = 0; i < n; i++) this.fresh.setMatrixAt(i, m.makeScale(0, 0, 0)); this.fi = 0; group.add(this.fresh); this.rng = rng;
  }
  spit(x, y, z) { const i = this.fi++ % 48, s = this.rng.range(0.35, 0.65), m = new THREE.Matrix4().compose(new THREE.Vector3(x, y + 0.03, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, this.rng() * 6.3, 0, 'YXZ')), new THREE.Vector3(s, s, 1)); this.fresh.setMatrixAt(i, m); this.fc[i * 4] = this.rng.int(0, 3); this.fc[i * 4 + 1] = 2; this.fresh.instanceMatrix.needsUpdate = this.fresh.geometry.attributes.iCell.needsUpdate = true; }
  update(x, z) { const R = LOW ? 190 : 330; for (const c of this.cells) c.im.visible = Math.hypot(c.x - x, c.z - z) < R + CELL * 0.6; }
}
