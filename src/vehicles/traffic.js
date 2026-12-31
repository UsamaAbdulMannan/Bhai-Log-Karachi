import * as THREE from 'three';
import { clamp, lerp, makeRng, wrapAngle } from '../util.js'; import { SURF } from '../world/network.js';
import { model, wheelGeo } from './models.js';

import { STREET, STREET_BIKES, vehicle } from './garage.js'; import { bikeSkin } from './bikeskin.js'; import { AUTOS, auto, autoMaterial } from './autos.js'; import { ambulanceKit, policeKit, skin, vehicleMaterial } from './skins.js';

// What actually fills a Karachi road, roughly in proportion
const MIX = [['cd70', 22], ['cg125', 10], ['cb150', 4], ['gd110', 3], ['cb125f', 3], ['scooty', 11], ['mehran', 8], ['alto', 9], ['corolla', 7], ['city', 5], ['cultus', 4], ['swift', 4], ['civic', 4], ['yaris', 3], ['every', 3], ['revo', 3], ['fortuner', 3], ['hrv', 1], ['h6', 1], ['jolion', 1], ['atto3', 1], ['bolan', 7], ['hiace', 5], ['rickshaw', 13], ['redbus', 4], ['pinkbus', 2], ['bus', 5], ['bus25', 5], ['truck', 4], ['chhipa', 3], ['dacoit', 3], ['police', 2]];
const SPEED = { cb150: 1.26, gd110: 1.16, cb125f: 1.2, alto: 1, city: 1.08, cultus: 1.02, yaris: 1.08, every: 0.92, revo: 1.12, fortuner: 1.14, hrv: 1.1, h6: 1.1, jolion: 1.1, atto3: 1.1, cg125: 1.2, dacoit: 1.12, swift: 1.1, police: 1.05, chhipa: 1.3, cd70: 1.12, scooty: 0.98, bus25: 0.88, mehran: 0.95, corolla: 1.08, civic: 1.14, bolan: 0.92, hiace: 1, rickshaw: 0.8, redbus: 0.84, pinkbus: 0.84, bus: 0.88, truck: 0.7 }, MASS = { cb150: 0.42, gd110: 0.38, cb125f: 0.4, alto: 0.8, city: 1.2, cultus: 0.95, yaris: 1.2, every: 1.05, revo: 2.1, fortuner: 2.1, hrv: 1.45, h6: 1.65, jolion: 1.5, atto3: 1.75, cg125: 0.38, dacoit: 0.38, swift: 1.05, police: 1.9, chhipa: 2, cd70: 0.35, scooty: 0.35, bus25: 4, mehran: 0.9, corolla: 1.4, civic: 1.5, bolan: 1.1, hiace: 2, rickshaw: 0.6, redbus: 9, pinkbus: 9, bus: 4, truck: 6 };
const PAINT = { cb150: ['#c4121c', '#1f3fb5', '#15161a'], gd110: ['#131417', '#8a1018', '#1d3f7a'], cb125f: ['#b8121b', '#15161a', '#1f3fb5'], alto: ['#e8e9e8', '#e8e9e8', '#aeb3b7', '#6d7479', '#23262b', '#7c2226'], city: ['#3a3f45', '#dfe1e1', '#b4b8bc', '#17181b', '#6a2a2c'], cultus: ['#8c9094', '#dfe1e1', '#23262b', '#a51c24', '#31517c'], yaris: ['#dfe1e1', '#b9bec2', '#17181b', '#4c5157', '#5b4638'], every: ['#e4e5e6', '#aeb3b7', '#23262b'], revo: ['#e9ebeb', '#17181b', '#6d7479', '#8a5a30'], fortuner: ['#eceeee', '#17181b', '#5a6066', '#4a3c32'], hrv: ['#a51c24', '#e4e5e6', '#5a6066'], h6: ['#e3e5e6', '#17181b', '#4c5157'], jolion: ['#3e6f86', '#e3e5e6', '#23262b'], atto3: ['#2d5fae', '#e3e5e6', '#5a6066'], cg125: ['#111215', '#b01016', '#111215'], dacoit: ['#15161a', '#5a0d10', '#15161a'], swift: ['#d9dbdc', '#a3161f', '#5a6066', '#24406e', '#17181b'], police: ['#1c2740'], chhipa: ['#f4f3ee'], scooty: ['#d8527f', '#e9e7e0', '#1f7f86', '#b3161c', '#243a5e', '#d8527f'], bus25: ['#ffffff'], cd70: ['#a81016', '#a81016', '#15161a', '#1d3f7a'], mehran: ['#e4e0d4', '#e4e0d4', '#a9adb0', '#7a1c1c', '#26364e', '#b8ab88', '#4a6a5a'], corolla: ['#dcdedd', '#b4b8bc', '#17181b', '#5a6066', '#7a1f22', '#dcdedd'], civic: ['#dcdedd', '#1a1c20', '#8a9198', '#7a1418', '#24406e'], bolan: ['#e0dccf', '#dcd8ca', '#a8b4b8', '#c9c2ac'], hiace: ['#e4e1d8', '#d4d4ce', '#9aa3a8'], rickshaw: ['#1d6a3a', '#1d6a3a', '#0f5f86', '#b8901c', '#8c2428'], redbus: ['#ffffff'], pinkbus: ['#ffffff'], bus: ['#ffffff'], truck: ['#0b5394', '#a81420', '#127048'] };
const RIDERS = ['kameez', 'shirt', 'kameez', 'shirt', 'uncle'];

const OFF = new THREE.Color('#5a0d0d'), ON = new THREE.Color('#e0261c'), STOP = new THREE.Color(5, 0.5, 0.35);
/** Lanes are plotted on the soil; the asphalt sits a little above it. */
export const LIFT = SURF + 0.002;
/** Drives on the left, follows the road graph, and only exists near the player. */
export class Traffic {
  constructor(net, mats, scene, count, lamps, crowd) {
    this.net = net; this.rng = makeRng(404); this.cars = []; this.roads = net.roads.filter((r) => r.type !== 'minor'); this.o = new THREE.Object3D(); this.crowd = crowd; this.kinds = {}; this.tails = {}; this.lights = 0; this.calm = 1;
    const TWO = ['cd70', 'cg125', 'cb150', 'gd110', 'cb125f'], mix = MIX.filter(([k]) => (!(k in AUTOS) || STREET.includes(k)) && (!TWO.includes(k) || STREET_BIKES.includes(k))), total = mix.reduce((a, m) => a + m[1], 0);
    for (const [kind, w] of mix) {
      const n = kind === 'dacoit' ? (count < 60 ? 2 : 3) : Math.max(2, Math.round((count * w) / total)), old = ['rickshaw', 'truck'].includes(kind), meshes = [], add = (g, m, shadow = true, lit = false) => { if (!g) return; if (lit) { const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(g.index); q.boundingSphere = g.boundingSphere; q.setAttribute('iBrake', new THREE.InstancedBufferAttribute(new Float32Array(n), 1)); g = q; } const im = new THREE.InstancedMesh(g, m, n); im.frustumCulled = false; im.castShadow = shadow; im.receiveShadow = true; scene.add(im); meshes.push(im); return im; }; let len, wid;
      if (old) { const M = model(kind); ({ len, wid } = M); add(M.paint, mats.aiPaint); add(M.trim, mats.trim); add(tint(wheelGeo, M), mats.trim); add(M.glass, mats.glass, false); add(M.art, mats.art); add(M.head, mats.head, false); { const t = add(M.tail, new THREE.MeshBasicMaterial(), false); if (t) { for (let i = 0; i < n; i++) t.setColorAt(i, OFF); this.tails[kind] = t; } } }
      else if (kind in AUTOS) { const V = auto(kind + '-lo'); ({ len, wid } = V.info); add(V.body, autoMaterial(kind, { hi: false, color: '#ffffff', lamps, dust: 0.75, brakes: true }), true, true); }
      else if (TWO.includes(kind) || kind === 'dacoit') { const base = kind === 'dacoit' ? 'cg125' : kind, V = auto(base + '-lo'); ({ len, wid } = V.info); add(V.body, vehicleMaterial(bikeSkin(base, false), { color: '#ffffff', lamps, dust: 0.9, brakes: true }), true, true); }
      else { const FILE = { redbus: 'redbus', pinkbus: 'redbus', bus: 'w11', bus25: 'w11', chhipa: 'hiace-lo' }, SKIN = { bus: 'w11', bus25: 'w25' }, name = FILE[kind] ?? kind + '-lo', V = vehicle(name); ({ len, wid } = V.info); add(V.body, vehicleMaterial(skin(SKIN[kind] ?? kind), { lamps, dust: kind.endsWith('bus') ? 0.5 : 1, brakes: true }), true, true); if (kind === 'chhipa') { const [g, m, g2, m2] = ambulanceKit(); add(g, m, false); add(g2, m2, false); this.siren = m2; } if (kind === 'police') { const [g, m, red, mr, blue, mb] = policeKit(); add(g, m, false); add(red, mr, false); add(blue, mb, false); this.beacon = [mr, mb]; } }
      this.kinds[kind] = meshes; for (let i = 0; i < n; i++) { const c = new THREE.Color(this.rng.pick(PAINT[kind])); meshes[0].setColorAt(i, c); const o = { color: c, kind, i, meshes, len, wid, on: false, x: 0, y: -50, z: 0, yaw: 0, v: 0, kx: 0, kz: 0, kw: 0, ox: 0, oz: 0, oyaw: 0, mass: MASS[kind], stuck: 0, honk: 0, pitch: 0, roll: 0 }; if (kind === 'police') { const [, , S] = crowd.outfit('shirt'), kit = { type: 'shirt', A: [0.012, 0.014, 0.022], B: [0.4, 0.31, 0.15], S }; o.crew = [{ ...kit, clip: 'idle', at: [-0.3, 1.14, -0.75], turn: -0.3 }, { ...kit, clip: 'talk', at: [0.35, 1.14, -1.6], turn: 1.2 }]; }
        if (kind === 'dacoit') { const black = ['#101114', '#1d1a1c', '#2a1416'], mk = (type, clip) => { const [A, B, S] = crowd.outfit(type); return { type, clip, A, B, S, mask: this.rng.pick(black) }; }; o.riders = [mk('shirt', 'ride70'), mk(i % 2 ? 'kameez' : 'shirt', 'pillion')]; }
        if (kind === 'scooty' || TWO.includes(kind)) { const ev = kind === 'scooty', mk = (type, clip) => { const [A, B, S] = crowd.outfit(type); return { type, clip, A, B, S }; }; o.riders = [mk(this.rng.pick(ev ? ['lady', 'abaya', 'lady', 'abaya', 'lady', 'abaya', 'lady', 'shirt'] : RIDERS), ev ? 'scoot' : ['cd70', 'cg125'].includes(kind) ? 'ride70' : 'rideS')]; if (this.rng.chance(ev ? 0.25 : 0.42)) o.riders.push(mk(this.rng.pick(ev ? ['lady', 'abaya', 'abaya'] : ['kameez', 'shirt', 'lady', 'abaya']), ev ? 'scootP' : 'pillion')); } this.cars.push(o); }
    }
  }
  spawn(c, px, pz, r0, r1, view) {
    const { net, rng } = this;
    for (let k = 0; k < 24; k++) {
      const r = rng.pick(this.roads), s = rng.range(24, r.L - 24); if (r.L < 60) continue; const p = net.at(r, s), d = Math.hypot(p.x - px, p.z - pz); if (d < r0 || d > r1) continue;
      if (view && d < 230 && (p.x - px) * view[0] + (p.z - pz) * view[1] > d * 0.35) continue;
      const dir = rng.chance(0.5) ? 1 : -1, lane = rng.int(0, r.lanes.length - 1); if (this.cars.some((o) => o.on && o !== c && o.road === r && o.dir === dir && o.lane === lane && Math.abs(o.s - s) < 16)) continue;
      if (c.riders) for (const q of c.riders) q.off = false; Object.assign(c, { busy: false, down: 0, thrown: false, roll: 0, on: true, road: r, dir, lane, s, turn: null, v: r.speed * 0.7, base: SPEED[c.kind] * rng.range(0.85, 1.12), kx: 0, kz: 0, kw: 0, ox: 0, oz: 0, oyaw: 0, stuck: 0, sway: rng() * 9 }); this._pose(c, 1); return true;
    } return false;
  }
  /** Puts a vehicle on a road between r0 and r1 metres away, heading towards (px, pz) if it can. */
  spawnNear(c, px, pz, r0, r1, open = null) {
    const L = []; for (const r of this.roads) if (r.L > 60) for (let i = 6; i < r.n - 6; i += 3) { if (r.h[i] > 0.01) continue; const d = Math.hypot(r.x[i] - px, r.z[i] - pz); if (d > r0 && d < r1) L.push([r, i]); } if (!L.length) return false; let r, i, dir, ok = false; for (let k = 0; k < 40 && !ok; k++) { [r, i] = this.rng.pick(L); dir = (px - r.x[i]) * r.tx[i] + (pz - r.z[i]) * r.tz[i] > 0 ? 1 : -1; ok = !open || open(r.x[i] + r.tz[i] * r.lanes[0] * dir, r.z[i] - r.tx[i] * r.lanes[0] * dir); } if (!ok) return false; if (c.riders) for (const q of c.riders) q.off = false;
    Object.assign(c, { busy: false, down: 0, thrown: false, roll: 0, on: true, road: r, dir, lane: 0, s: clamp(i * r.step, 24, r.L - 24), turn: null, v: r.speed * 0.8, base: SPEED[c.kind], kx: 0, kz: 0, kw: 0, ox: 0, oz: 0, oyaw: 0, stuck: 0 }); this._pose(c, 1); return true;
  }
  _lane(r, s, dir, lane, out) { const q = this.net.at(r, s, (r.lanes[Math.min(lane, r.lanes.length - 1)]) * dir, out); q.dx = q.tx * dir; q.dz = q.tz * dir; return q; }
  _pose(c, snap) {
    let x, y, z, dx, dz; if (c.turn) { const t = c.turn, f = clamp(c.s / t.len, 0, 1) * (t.p.length - 1), i = Math.min(t.p.length - 2, Math.floor(f)), u = f - i, a = t.p[i], b = t.p[i + 1]; x = lerp(a[0], b[0], u); z = lerp(a[1], b[1], u); y = 0; dx = b[0] - a[0]; dz = b[1] - a[1]; } else { const q = this._lane(c.road, c.s, c.dir, c.lane, this._q ?? (this._q = {})); x = q.x; y = q.y; z = q.z; dx = q.dx; dz = q.dz; const q2 = this.net.at(c.road, c.s + c.dir * 3, 0, this._q2 ?? (this._q2 = {})); c.pitch = -Math.atan2(q2.y - y, 3); }
    c.hx = dx; c.hz = dz; const yaw = Math.atan2(dx, dz); const turnBy = snap ? 0 : wrapAngle(yaw - c.base_yaw) * 0.22; c.base_yaw = snap ? yaw : c.base_yaw + turnBy; if (c.riders) c.roll = c.roll * 0.9 + clamp(-turnBy * c.v * 1.4, -0.5, 0.5) * 0.1; c.px = x; c.pz = z; c.x = x + c.ox; c.z = z + c.oz; c.y = y; c.yaw = c.base_yaw + c.oyaw;
  }
  _next(c) {
    const n = c.dir > 0 ? c.road.b : c.road.a, opts = n.edges.filter((e) => e !== c.road), r = opts.length ? this.rng.pick(opts) : c.road, dir = r.a === n ? 1 : -1, from = this._lane(c.road, c.s, c.dir, c.lane, {}), ns = n.r + 1.5; const lane = Math.min(c.lane, r.lanes.length - 1), to = this._lane(r, dir > 0 ? ns : r.L - ns, dir, lane, {}), p = [];
    if (n.ring || r === c.road) { // clockwise around the island
      const R = (n.ring || 4) + 4 + c.lane * 3.6; let a = Math.atan2(from.z - n.z, from.x - n.x), b = Math.atan2(to.z - n.z, to.x - n.x); while (b < a + 0.15) b += Math.PI * 2; const r0 = Math.hypot(from.x - n.x, from.z - n.z), r1 = Math.hypot(to.x - n.x, to.z - n.z), K = 22; for (let i = 0; i <= K; i++) { const t = i / K, w = lerp(a, b, t), e = Math.min(t, 1 - t) * 4, rr = lerp(t < 0.5 ? r0 : r1, R, clamp(e, 0, 1) ** 0.7); p.push([n.x + Math.cos(w) * rr, n.z + Math.sin(w) * rr]); }
    } else { const d = Math.hypot(to.x - from.x, to.z - from.z) * 0.42; for (let i = 0; i <= 14; i++) { const t = i / 14, u = 1 - t, a = u * u * u, b = 3 * u * u * t, e = 3 * u * t * t, f = t * t * t; p.push([from.x * a + (from.x + from.dx * d) * b + (to.x - to.dx * d) * e + to.x * f, from.z * a + (from.z + from.dz * d) * b + (to.z - to.dz * d) * e + to.z * f]); } }
    let len = 0; for (let i = 1; i < p.length; i++) len += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); c.turn = { p, len, road: r, dir, lane, s: dir > 0 ? ns : r.L - ns }; c.s = 0;
  }
  reset(px, pz) { for (const c of this.cars) { Object.assign(c, { on: false, ox: 0, oz: 0, kx: 0, kz: 0, kw: 0, oyaw: 0 }); this.spawn(c, px, pz, 24, 310); } }

  update(dt, car, train, view, onHonk) {
    const px = car.x, pz = car.z, s = Math.sin(car.yaw), co = Math.cos(car.yaw), walkers = this.crowd.crossing;
    for (const c of this.cars) {
      if (!c.on) { if (this.rng.chance(0.08)) this.spawn(c, px, pz, 130, 300, view); if (!c.on) continue; }
      if (!c.busy && Math.hypot(c.x - px, c.z - pz) > 335) { c.on = false; continue; }
      if (c.busy) continue; // driven by dacoits.js or police.js
      if (c.down) { // knocked over: slides to a stop on its side
        c.down += dt; c.tip = Math.min(1, c.tip + dt * 3.4); c.roll = c.fall * 1.38 * c.tip * c.tip; const f = Math.exp(-dt * 1.9); c.ox += c.kx * dt; c.oz += c.kz * dt; c.oyaw += c.kw * dt; c.kx *= f; c.kz *= f; c.kw *= f; c.v = 0; const far = Math.hypot(c.x - px, c.z - pz); c.x = c.px + c.ox; c.z = c.pz + c.oz; c.y = this.net.ground(c.x, c.z, 0.4) - LIFT + 0.13 * c.tip; c.yaw = c.base_yaw + c.oyaw; if (c.down > (far > 40 ? 9 : 26)) Object.assign(c, { on: false, down: 0, thrown: false, roll: 0 }); continue;
      }
      // look ahead for anything in the lane
      const l = Math.hypot(c.hx, c.hz) || 1, fx = c.hx / l, fz = c.hz / l, look = 6 + c.v * 1.25; let gap = 1e9, byPlayer = false; const see = (x, y, z, half, w) => { const dx = x - c.x, dz = z - c.z, f = dx * fx + dz * fz; if (f < 0.4 || f > look + half + c.len / 2 || Math.abs(y - c.y) > 2.5) return 1e9; return Math.abs(dx * fz - dz * fx) < (w + c.wid) / 2 + 0.35 ? f - half - c.len / 2 : 1e9; };
      if (c.stuck < 4) for (const o of this.cars) if (o !== c && o.on && !(o.down > 3)) { const g = see(o.x, o.y, o.z, (o.hx * fx + o.hz * fz) / (Math.hypot(o.hx, o.hz) || 1) > 0.5 ? o.len / 2 : o.wid, o.wid); if (g < gap) gap = g; }
      const g = Math.min(see(px, car.y, pz, 1.2, car.wid), see(px + s * car.len * 0.35, car.y, pz + co * car.len * 0.35, 0.8, car.wid), see(px - s * car.len * 0.35, car.y, pz - co * car.len * 0.35, 0.8, car.wid)); if (g < gap) { gap = g; byPlayer = true; }
      for (const q of walkers) { const e = see(q.x, 0, q.z, 0.4, 0.9); if (e < gap) gap = e; }
      if (c.y < 2) for (const t of train) if (t.on && Math.abs(t.x - c.x) < 40 && Math.abs(t.z - c.z) < 40) for (const k of [-6, 0, 6]) gap = Math.min(gap, see(t.x + Math.sin(t.yaw) * k, 0, t.z + Math.cos(t.yaw) * k, 4, 5));
      if (!c.turn && this.signals) { const h = this.signals.hold(c.road, c.dir, c.s) - c.len / 2; if (h < gap) { gap = Math.max(0, h) + 1.4; byPlayer = false; c.stuck = 0; } }
      let want = (c.turn ? 7.5 : c.road.speed) * c.base * this.calm * (1 - 0.62 * Math.min(1, (c.pool ?? 0) / 0.2)); if (gap < 1e8) want = Math.min(want, Math.max(0, (gap - 1.6) * 0.95)); c.v = want < c.v ? Math.max(want, c.v - dt * 11) : Math.min(want, c.v + dt * 3.2); c.slow = want < c.v - 0.12 || c.v < 0.35 ? 0.3 : Math.max(0, (c.slow ?? 0) - dt); if (c.v < 0.4) c.stuck += dt; else c.stuck = Math.max(0, c.stuck - dt * 2); if (c.stuck > 7) c.stuck = 0;
      c.honk -= dt; if (byPlayer && c.v < 1.5 && c.stuck > 1.2 && c.honk < 0 && gap < 6) { c.honk = this.rng.range(2.5, 7); onHonk?.(c); }
      // knocked aside, then drift back to the lane
      const K = Math.hypot(c.kx, c.kz); c.ox += c.kx * dt; c.oz += c.kz * dt; c.oyaw += c.kw * dt; const f = Math.exp(-dt * 2.6); c.kx *= f; c.kz *= f; c.kw *= f; if (K < 0.6) { const b = Math.exp(-dt * 0.8); c.ox *= b; c.oz *= b; c.oyaw *= b; } else c.v *= Math.exp(-dt * 2);
      if (c.turn) { c.s += c.v * dt; if (c.s >= c.turn.len) { const t = c.turn; c.road = t.road; c.dir = t.dir; c.lane = t.lane; c.s = t.s; c.turn = null; } } else { c.s += c.v * dt * c.dir; const n = c.dir > 0 ? c.road.b : c.road.a, e = c.dir > 0 ? c.road.L - c.s : c.s; if (e < n.r + 1.5) this._next(c); }
      this._pose(c);
    }
    this._draw(car, view);
  }
  /** Only what is in front of you, or close enough to cast a shadow into view, goes to the GPU. */
  _draw(car, view) {
    if (this.beacon) { const on = this.cars.some((c) => c.siren), f = performance.now() % 440 < 220; this.beacon[0].emissiveIntensity = on ? (f ? 5 : 0.2) : 0.3; this.beacon[1].emissiveIntensity = on ? (f ? 0.2 : 5) : 0.3; }
    if (this.siren) this.siren.emissiveIntensity = performance.now() % 520 < 260 ? 3.2 : 0.3;
    const n = {}, o = this.o; for (const c of this.cars) { if (!c.on) { c.seen = false; continue; } const dx = c.x - car.x, dz = c.z - car.z, d = Math.hypot(dx, dz); c.seen = d < 24 || (d < 330 && (dx * view[0] + dz * view[1]) > d * 0.12); if (!c.seen) continue; const k = (n[c.kind] = (n[c.kind] ?? -1) + 1); o.position.set(c.x, c.y + LIFT, c.z); o.rotation.set(c.turn ? 0 : c.pitch, c.yaw, c.roll, 'YXZ'); o.updateMatrix(); for (const m of c.meshes) m.setMatrixAt(k, o.matrix); c.meshes[0].setColorAt(k, c.color); { const on = !c.down && (c.slow > 0 || (c.busy && c.v < 0.5)) ? 1 : 0, B = c.meshes[0].geometry.attributes.iBrake, T = this.tails[c.kind]; if (B) B.array[k] = on; if (T) T.setColorAt(k, on ? STOP : this.lights ? ON : OFF); } if (d < 120) this.blobs?.add(c.x, c.y + LIFT, c.z, c.yaw, c.wid * 1.25, c.len * 1.12, 0.72); }
    for (const [k, l] of Object.entries(this.kinds)) for (const m of l) { m.count = (n[k] ?? -1) + 1; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; const B = m.geometry.attributes.iBrake; if (B) B.needsUpdate = true; }
  }

  /** A hard hit puts a bike on its side and its riders on the road. */
  topple(c, nx, nz, hit) { const s = Math.sin(c.yaw), k = Math.cos(c.yaw); c.down = 0.001; c.tip = 0; c.fall = -nx * k + nz * s > 0 ? -1 : 1; c.turn = null; c.kx *= 1.15; c.kz *= 1.15; if (!c.thrown) { c.thrown = true; c.busy = false; this.onTopple?.(c); c.riders.forEach((q, i) => q.off || this.crowd.thrown(i ? { ...q, back: true } : q, c.x - s * i * 0.5, c.y, c.z - k * i * 0.5, c.yaw, c.kx * 0.8 + c.hx * 0 + (i ? 0.6 : -0.4) * k, c.kz * 0.8 - (i ? 0.6 : -0.4) * s, hit)); } }
  /** Shoves between the player and everything else on the road. */
  collide(car, train, onHit) {
    for (const c of this.cars) {
      if (!c.on || c.down || Math.abs(c.x - car.x) > 9 || Math.abs(c.z - car.z) > 9 || Math.abs(c.y - car.y) > 2) continue; const s = Math.sin(c.yaw), k = Math.cos(c.yaw), r = c.wid / 2, n = c.len > 5 ? 5 : 3, h = c.len / 2 - r, l = Math.hypot(c.hx, c.hz) || 1;
      for (const q of car.circles()) for (let i = 0; i < n; i++) { const t = -h + (2 * h * i) / (n - 1), dx = q.x - c.x - s * t, dz = q.z - c.z - k * t, d = Math.hypot(dx, dz), pen = r + q.r - d; if (pen <= 0) continue; const nx = dx / (d || 1), nz = dz / (d || 1), ovx = (c.hx / l) * c.v + c.kx, ovz = (c.hz / l) * c.v + c.kz, hit = car.contact(q.x - nx * q.r, q.z - nz * q.r, nx, nz, pen, 0.2, c.mass, ovx, ovz), back = car.p.mass / (car.p.mass + c.mass); c.ox -= nx * pen * back; c.oz -= nz * pen * back; if (hit > 0) { const j = hit * 1.15 * back; c.kx -= nx * j; c.kz -= nz * j; c.kw = clamp(c.kw + (t * (-(nx * k - nz * s)) * j) / (c.len * 0.9), -2.5, 2.5); c.v *= 0.6; if (hit > 1.5) onHit?.(c, hit); if (c.riders && hit > 5.4) { this.topple(c, nx, nz, hit); break; } } }
    }
    for (const t of train) if (t.on && car.y < 2 && Math.abs(t.x - car.x) < 16 && Math.abs(t.z - car.z) < 16) { const s = Math.sin(t.yaw), k = Math.cos(t.yaw); for (const q of car.circles()) { const dx = q.x - t.x, dz = q.z - t.z, lx = dx * k - dz * s, lz = dx * s + dz * k; if (Math.abs(lz) < 9 + q.r && Math.abs(lx) < 1.5 + q.r) { const sg = Math.sign(lx) || 1; car.contact(q.x - k * sg * q.r, q.z + s * sg * q.r, k * sg, -s * sg, 1.5 + q.r - Math.abs(lx), 0.4); } } }
  }
}
function tint(make, M) { // wheels keep their own vertex colours
  const parts = M.wheels.map((w) => { const g = make(w.r, w.w, M.wheel === 'black' ? 'steel' : M.wheel); g.translate(w.x, w.y, w.z); return g; }), out = new THREE.BufferGeometry(); let base = 0; const idx = [];
  for (const a of ['position', 'normal', 'color', 'uv']) { const A0 = parts[0].attributes[a], n = A0.itemSize, arr = new A0.array.constructor(parts.reduce((s, g) => s + g.attributes[a].count * n, 0)); let o = 0; for (const g of parts) { arr.set(g.attributes[a].array, o); o += g.attributes[a].array.length; } out.setAttribute(a, new THREE.BufferAttribute(arr, n, A0.normalized)); }
  for (const g of parts) { for (const i of g.index.array) idx.push(i + base); base += g.attributes.position.count; } out.setIndex(idx); return out;
}
