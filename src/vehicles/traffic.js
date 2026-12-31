import * as THREE from 'three';
import { clamp, lerp, makeRng, wrapAngle } from '../util.js';
import { model, wheelGeo } from './models.js';

const MIX = [['bike', 26], ['hatch', 20], ['rickshaw', 18], ['van', 9], ['bus', 7], ['truck', 6], ['pickup', 5]];
const SPEED = { bike: 1.15, hatch: 1.05, rickshaw: 0.82, van: 1, bus: 0.86, truck: 0.72, pickup: 1.05 }, MASS = { bike: 0.35, hatch: 1, rickshaw: 0.6, van: 1.7, bus: 4, truck: 5, pickup: 1.7 };
const PAINT = { bike: ['#b3261e', '#1b1c1f', '#1d4f8f'], hatch: ['#f2f0ea', '#f2f0ea', '#b9bcbf', '#8f1d1d', '#2b3f5c', '#1d1f22', '#d8c9a4', '#5d7d6a'], rickshaw: ['#1d7a3e', '#0f6f9c', '#d4a017', '#1d7a3e', '#a3262a'], van: ['#f2f0ea', '#e8e6de', '#9aa3a8', '#d8c9a4'], bus: ['#c4141f', '#0b63b0', '#118a5a', '#d97a16'], truck: ['#0b63b0', '#c4141f', '#118a5a'], pickup: ['#e8e6de', '#2b2f33', '#6c7378'] };

/** Drives on the left, follows the road graph, and only exists near the player. */
export class Traffic {
  constructor(net, mats, scene, count = 74) {
    this.net = net; this.rng = makeRng(404); this.cars = []; this.kinds = {}; this.roads = net.roads.filter((r) => r.type !== 'minor'); this.o = new THREE.Object3D();
    const total = MIX.reduce((a, m) => a + m[1], 0);
    for (const [kind, w] of MIX) {
      const n = Math.max(3, Math.round((count * w) / total)), M = model(kind), meshes = [];
      const wm = tint(wheelGeo, M); for (const [g, m] of [[M.paint, mats.aiPaint], [M.trim, mats.trim], [wm, mats.trim], [M.glass, mats.glass], [M.art, mats.art], [M.head, mats.head], [M.tail, mats.tail]]) if (g) { const im = new THREE.InstancedMesh(g, m, n); im.frustumCulled = false; im.castShadow = m !== mats.head && m !== mats.tail && m !== mats.glass; im.receiveShadow = true; scene.add(im); meshes.push(im); }
      const c = new THREE.Color(); for (let i = 0; i < n; i++) { meshes[0].setColorAt(i, c.set(this.rng.pick(PAINT[kind]))); this.cars.push({ kind, i, meshes, len: M.len, wid: M.wid, on: false, x: 0, y: -50, z: 0, yaw: 0, v: 0, kx: 0, kz: 0, kw: 0, ox: 0, oz: 0, oyaw: 0, mass: MASS[kind], stuck: 0, honk: 0, pitch: 0 }); }
    }
  }
  spawn(c, px, pz, r0, r1, view) {
    const { net, rng } = this;
    for (let k = 0; k < 24; k++) {
      const r = rng.pick(this.roads), s = rng.range(24, r.L - 24); if (r.L < 60) continue; const p = net.at(r, s), d = Math.hypot(p.x - px, p.z - pz); if (d < r0 || d > r1) continue;
      if (view && d < 230 && (p.x - px) * view[0] + (p.z - pz) * view[1] > d * 0.35) continue;
      const dir = rng.chance(0.5) ? 1 : -1, lane = rng.int(0, r.lanes.length - 1); if (this.cars.some((o) => o.on && o !== c && o.road === r && o.dir === dir && o.lane === lane && Math.abs(o.s - s) < 16)) continue;
      Object.assign(c, { on: true, road: r, dir, lane, s, turn: null, v: r.speed * 0.7, base: SPEED[c.kind] * rng.range(0.85, 1.12), kx: 0, kz: 0, kw: 0, ox: 0, oz: 0, oyaw: 0, stuck: 0, sway: rng() * 9 }); this._pose(c, 1); return true;
    } return false;
  }
  _lane(r, s, dir, lane, out) { const q = this.net.at(r, s, (r.lanes[Math.min(lane, r.lanes.length - 1)]) * dir, out); q.dx = q.tx * dir; q.dz = q.tz * dir; return q; }
  _pose(c, snap) {
    let x, y, z, dx, dz; if (c.turn) { const t = c.turn, f = clamp(c.s / t.len, 0, 1) * (t.p.length - 1), i = Math.min(t.p.length - 2, Math.floor(f)), u = f - i, a = t.p[i], b = t.p[i + 1]; x = lerp(a[0], b[0], u); z = lerp(a[1], b[1], u); y = 0; dx = b[0] - a[0]; dz = b[1] - a[1]; } else { const q = this._lane(c.road, c.s, c.dir, c.lane, this._q ?? (this._q = {})); x = q.x; y = q.y; z = q.z; dx = q.dx; dz = q.dz; const q2 = this.net.at(c.road, c.s + c.dir * 3, 0, this._q2 ?? (this._q2 = {})); c.pitch = -Math.atan2(q2.y - y, 3); }
    c.hx = dx; c.hz = dz; const yaw = Math.atan2(dx, dz); c.base_yaw = snap ? yaw : c.base_yaw + wrapAngle(yaw - c.base_yaw) * 0.22; c.px = x; c.pz = z; c.x = x + c.ox; c.z = z + c.oz; c.y = y; c.yaw = c.base_yaw + c.oyaw;
  }
  _next(c) {
    const n = c.dir > 0 ? c.road.b : c.road.a, opts = n.edges.filter((e) => e !== c.road), r = opts.length ? this.rng.pick(opts) : c.road, dir = r.a === n ? 1 : -1, from = this._lane(c.road, c.s, c.dir, c.lane, {}), ns = n.r + 1.5; const lane = Math.min(c.lane, r.lanes.length - 1), to = this._lane(r, dir > 0 ? ns : r.L - ns, dir, lane, {}), p = [];
    if (n.ring || r === c.road) { // clockwise around the island
      const R = (n.ring || 4) + 4 + c.lane * 3.6; let a = Math.atan2(from.z - n.z, from.x - n.x), b = Math.atan2(to.z - n.z, to.x - n.x); while (b < a + 0.15) b += Math.PI * 2; const r0 = Math.hypot(from.x - n.x, from.z - n.z), r1 = Math.hypot(to.x - n.x, to.z - n.z), K = 22; for (let i = 0; i <= K; i++) { const t = i / K, w = lerp(a, b, t), e = Math.min(t, 1 - t) * 4, rr = lerp(t < 0.5 ? r0 : r1, R, clamp(e, 0, 1) ** 0.7); p.push([n.x + Math.cos(w) * rr, n.z + Math.sin(w) * rr]); }
    } else { const d = Math.hypot(to.x - from.x, to.z - from.z) * 0.42; for (let i = 0; i <= 14; i++) { const t = i / 14, u = 1 - t, a = u * u * u, b = 3 * u * u * t, e = 3 * u * t * t, f = t * t * t; p.push([from.x * a + (from.x + from.dx * d) * b + (to.x - to.dx * d) * e + to.x * f, from.z * a + (from.z + from.dz * d) * b + (to.z - to.dz * d) * e + to.z * f]); } }
    let len = 0; for (let i = 1; i < p.length; i++) len += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); c.turn = { p, len, road: r, dir, lane, s: dir > 0 ? ns : r.L - ns }; c.s = 0;
  }
  reset(px, pz) { for (const c of this.cars) { Object.assign(c, { on: false, ox: 0, oz: 0, kx: 0, kz: 0, kw: 0, oyaw: 0 }); this.spawn(c, px, pz, 34, 420); } }

  update(dt, car, train, view, onHonk) {
    const px = car.x, pz = car.z, s = Math.sin(car.yaw), co = Math.cos(car.yaw);
    for (const c of this.cars) {
      if (!c.on) { if (this.rng.chance(0.08)) this.spawn(c, px, pz, 170, 400, view); if (!c.on) { this._write(c); continue; } }
      if (Math.hypot(c.x - px, c.z - pz) > 440) { c.on = false; continue; }
      // look ahead for anything in the lane
      const l = Math.hypot(c.hx, c.hz) || 1, fx = c.hx / l, fz = c.hz / l, look = 6 + c.v * 1.25; let gap = 1e9, byPlayer = false; const see = (x, y, z, half, w) => { const dx = x - c.x, dz = z - c.z, f = dx * fx + dz * fz; if (f < 0.4 || f > look + half + c.len / 2 || Math.abs(y - c.y) > 2.5) return 1e9; return Math.abs(dx * fz - dz * fx) < (w + c.wid) / 2 + 0.35 ? f - half - c.len / 2 : 1e9; };
      if (c.stuck < 4) for (const o of this.cars) if (o !== c && o.on) { const g = see(o.x, o.y, o.z, (o.hx * fx + o.hz * fz) / (Math.hypot(o.hx, o.hz) || 1) > 0.5 ? o.len / 2 : o.wid, o.wid); if (g < gap) gap = g; }
      const g = Math.min(see(px, car.y, pz, 1.2, car.wid), see(px + s * car.len * 0.35, car.y, pz + co * car.len * 0.35, 0.8, car.wid), see(px - s * car.len * 0.35, car.y, pz - co * car.len * 0.35, 0.8, car.wid)); if (g < gap) { gap = g; byPlayer = true; }
      if (c.y < 2) for (const t of train) if (t.on && Math.abs(t.x - c.x) < 40 && Math.abs(t.z - c.z) < 40) for (const k of [-6, 0, 6]) gap = Math.min(gap, see(t.x + Math.sin(t.yaw) * k, 0, t.z + Math.cos(t.yaw) * k, 4, 5));
      let want = (c.turn ? 7.5 : c.road.speed) * c.base; if (gap < 1e8) want = Math.min(want, Math.max(0, (gap - 1.6) * 0.95)); c.v = want < c.v ? Math.max(want, c.v - dt * 11) : Math.min(want, c.v + dt * 3.2); if (c.v < 0.4) c.stuck += dt; else c.stuck = Math.max(0, c.stuck - dt * 2); if (c.stuck > 7) c.stuck = 0;
      c.honk -= dt; if (byPlayer && c.v < 1.5 && c.stuck > 1.2 && c.honk < 0 && gap < 6) { c.honk = this.rng.range(2.5, 7); onHonk?.(c); }
      // knocked aside, then drift back to the lane
      const K = Math.hypot(c.kx, c.kz); c.ox += c.kx * dt; c.oz += c.kz * dt; c.oyaw += c.kw * dt; const f = Math.exp(-dt * 2.6); c.kx *= f; c.kz *= f; c.kw *= f; if (K < 0.6) { const b = Math.exp(-dt * 0.8); c.ox *= b; c.oz *= b; c.oyaw *= b; } else c.v *= Math.exp(-dt * 2);
      if (c.turn) { c.s += c.v * dt; if (c.s >= c.turn.len) { const t = c.turn; c.road = t.road; c.dir = t.dir; c.lane = t.lane; c.s = t.s; c.turn = null; } } else { c.s += c.v * dt * c.dir; const n = c.dir > 0 ? c.road.b : c.road.a, e = c.dir > 0 ? c.road.L - c.s : c.s; if (e < n.r + 1.5) this._next(c); }
      this._pose(c); this._write(c);
    }
    for (const c of this.cars) if (c.i === 0) for (const m of c.meshes) m.instanceMatrix.needsUpdate = true;
  }
  _write(c) { const o = this.o; o.position.set(c.x, c.on ? c.y + 0.02 : -80, c.z); o.rotation.set(c.turn ? 0 : c.pitch, c.yaw, 0, 'YXZ'); o.updateMatrix(); for (const m of c.meshes) m.setMatrixAt(c.i, o.matrix); }

  /** Shoves between the player and everything else on the road. */
  collide(car, train, onHit) {
    for (const c of this.cars) {
      if (!c.on || Math.abs(c.x - car.x) > 9 || Math.abs(c.z - car.z) > 9 || Math.abs(c.y - car.y) > 2) continue; const s = Math.sin(c.yaw), k = Math.cos(c.yaw), r = c.wid / 2, n = c.len > 5 ? 5 : 3, h = c.len / 2 - r, l = Math.hypot(c.hx, c.hz) || 1;
      for (const q of car.circles()) for (let i = 0; i < n; i++) { const t = -h + (2 * h * i) / (n - 1), dx = q.x - c.x - s * t, dz = q.z - c.z - k * t, d = Math.hypot(dx, dz), pen = r + q.r - d; if (pen <= 0) continue; const nx = dx / (d || 1), nz = dz / (d || 1), ovx = (c.hx / l) * c.v + c.kx, ovz = (c.hz / l) * c.v + c.kz, hit = car.contact(q.x - nx * q.r, q.z - nz * q.r, nx, nz, pen, 0.2, c.mass, ovx, ovz), back = car.p.mass / (car.p.mass + c.mass); c.ox -= nx * pen * back; c.oz -= nz * pen * back; if (hit > 0) { const j = hit * 1.15 * back; c.kx -= nx * j; c.kz -= nz * j; c.kw = clamp(c.kw + (t * (-(nx * k - nz * s)) * j) / (c.len * 0.9), -2.5, 2.5); c.v *= 0.6; if (hit > 1.5) onHit?.(c, hit); } }
    }
    for (const t of train) if (t.on && car.y < 2 && Math.abs(t.x - car.x) < 16 && Math.abs(t.z - car.z) < 16) { const s = Math.sin(t.yaw), k = Math.cos(t.yaw); for (const q of car.circles()) { const dx = q.x - t.x, dz = q.z - t.z, lx = dx * k - dz * s, lz = dx * s + dz * k; if (Math.abs(lz) < 9 + q.r && Math.abs(lx) < 1.5 + q.r) { const sg = Math.sign(lx) || 1; car.contact(q.x - k * sg * q.r, q.z + s * sg * q.r, k * sg, -s * sg, 1.5 + q.r - Math.abs(lx), 0.4); } } }
  }
}
function tint(make, M) { // wheels keep their own vertex colours
  const parts = M.wheels.map((w) => { const g = make(w.r, w.w, M.wheel === 'black' ? 'steel' : M.wheel); g.translate(w.x, w.y, w.z); return g; }), out = new THREE.BufferGeometry(); let base = 0; const idx = [];
  for (const a of ['position', 'normal', 'color', 'uv']) { const n = parts[0].attributes[a].itemSize, arr = new Float32Array(parts.reduce((s, g) => s + g.attributes[a].count * n, 0)); let o = 0; for (const g of parts) { arr.set(g.attributes[a].array, o); o += g.attributes[a].array.length; } out.setAttribute(a, new THREE.BufferAttribute(arr, n)); }
  for (const g of parts) { for (const i of g.index.array) idx.push(i + base); base += g.attributes.position.count; } out.setIndex(idx); return out;
}
