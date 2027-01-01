// "Watch demo": the game plays itself. A short tour by day, rain, sunset and night on whatever ride is chosen, with a stop to eat. Any key or tap hands over the controls.
import { LANDMARKS, geoX, geoZ } from './city.js';
import { clamp, lerp, smooth, wrapAngle } from './util.js';

const LL = (lat, lon) => [geoX(lon), geoZ(lat)];
/** cam: [style, seconds]. orbit turns round a landmark or a point. */
const SCENES = [
  { from: LL(24.9128, 67.0898), to: LL(24.9035, 67.0762), tod: 'morning', wx: 'clear', v: 12, cam: [['crane', 4.6], ['front', 3.4], ['chase', 3.4]], cap: ['کراچی میری جان', 'Karachi Meri Jaan', 'Ride real bikes and cars through the real map of the city'] },
  { from: LL(24.8898, 67.068), to: LL(24.8953, 67.081), tod: 'noon', wx: 'clear', v: 14, orbit: { place: 'stadium', r: 175, h: 62, y: 6 }, cam: [['orbit', 4.4], ['front', 3.2], ['chase', 4]], cap: ['نیشنل اسٹیڈیم', 'National Stadium', 'Aga Khan Hospital, Expo Centre and streets that look like the real ones'] },
  { from: LL(24.8792, 67.0838), to: LL(24.8757, 67.0878), tod: 'noon', wx: 'cloudy', v: 9, orbit: { near: 'Marina Executive Tower', r: 58, h: 26, y: 15 }, cam: [['orbit', 4.4], ['side', 3], ['chase', 3]], cap: ['محمد علی سوسائٹی', 'Muhammad Ali Society', 'Marina Executive Tower, Paysys Labs and Systems Limited'] },
  { shop: 'Kababjees Fried Chicken', tod: 'noon', wx: 'clear', cap: ['بھوک لگی ہے؟', 'Every shop is open', 'Get off, walk in, order and eat'] },
  { from: LL(24.8638, 67.0215), to: LL(24.8715, 67.0335), tod: 'noon', wx: 'storm', v: 10, cam: [['front', 3.4], ['low', 3], ['chase', 3.4]], cap: ['بارش', 'Monsoon on M.A. Jinnah Road', 'Rain, flooded roads, dust storms and fog'] },
  { from: LL(24.8712, 67.0322), to: LL(24.8795, 67.0432), tod: 'sunset', wx: 'clear', v: 11, orbit: { place: 'mazar', r: 96, h: 27, y: 15 }, cam: [['orbit', 5], ['chase', 4]], cap: ['مزارِ قائد', 'Mazar-e-Quaid', 'Famous places wait to be found all over the city'] },
  { from: LL(24.8592, 67.0492), to: LL(24.8655, 67.0712), tod: 'sunset', wx: 'clear', v: 19, cam: [['side', 3.6], ['front', 3], ['chase', 4]], cap: ['شاہراہِ فیصل', 'Shahrah-e-Faisal', 'CDC House, Folio3, ibex and FTC, and traffic police at the signals'] },
  { from: LL(24.8362, 67.0342), to: LL(24.8268, 67.0318), tod: 'night', wx: 'clear', v: 13, orbit: { place: 'teen', r: 40, h: 11, y: 8 }, cam: [['orbit', 4.4], ['front', 3], ['chase', 3.6]], cap: ['کلفٹن کی رات', 'Clifton by night', 'Dacoits, police chases, fights and tuning shops'] },
  { beach: true, tod: 'sunset', wx: 'clear', v: 11, cam: [['side', 4], ['orbitMe', 6]], cap: ['سی ویو', 'Sea View', 'Now it is your turn'] },
];

export class Demo {
  /** E: everything the tour needs from the game. */
  constructor(E) { this.E = E; this.i = -1; this.on = false; this.t = 0; this.inp = { steer: 0, throttle: 0, hand: false }; this.path = null; this.aim = null; }
  start() { this.on = true; this.next(); }
  stop() { this.on = false; clearTimeout(this.w); }
  next() { if (!this.on || this.busy) return; if (this.i + 1 >= SCENES.length) { this.on = false; this.E.done(); return; } this.busy = true; this.E.fade(() => { this.busy = false; if (!this.on) return; this.i++; try { this.load(SCENES[this.i]); } catch (e) { console.warn('demo', e); this.next(); } }); }
  load(s) {
    const E = this.E, c = E.car; if (E.g.foot) E.mount(); this.s = s; this.t = 0; this.still = 0; this.walkTo = null; this.path = null; this.shot = 0; this.step = 0; this.look = null; this.of = 0; this.inp = { steer: 0, throttle: 0, hand: false }; E.setTime(s.tod); E.setWeather(s.wx); E.settle();
    let x, z, yaw; if (s.shop) { const d = (this.door = E.shops.extra.filter((q) => q.name === s.shop).sort((a, b) => Math.hypot(a.x - 1230, a.z + 760) - Math.hypot(b.x - 1230, b.z + 760))[0]); yaw = Math.atan2(d.nz, -d.nx); x = d.x + d.nx * 6.2 + d.nz * 3.4; z = d.z + d.nz * 6.2 - d.nx * 3.4; for (let k = 0; k < 6 && E.col.hits(x, z, 1.2, 1.2, 0); k++) { x += d.nx * 1.2; z += d.nz * 1.2; } }
    else { this.path = s.beach ? this.sand() : this.way(...s.from, ...s.to); const [a, b] = [this.path[0], this.path[2]]; x = a[0]; z = a[1]; yaw = Math.atan2(b[0] - a[0], b[1] - a[1]); this.k = 0; }
    c.place(x, z, yaw); if (this.path) { c.vx = Math.sin(yaw) * s.v * 0.7; c.vz = Math.cos(yaw) * s.v * 0.7; } if (s.orbit) this.look = s.orbit.place ? [...LANDMARKS[s.orbit.place].pos] : (() => { const d = E.shops.extra.find((q) => q.name === s.orbit.near); return [d.x - d.nx * 8, d.z - d.nz * 8]; })();
    if (s.orbit) this.a0 = this.clear(s.orbit); E.fresh(x, z, s.orbit ? this.look : null); E.caption(...s.cap, this.i, SCENES.length); this.dur = s.shop ? 60 : s.cam.reduce((a, q) => a + q[1], 0);
  }
  /** The left-hand lane along the route from one place to another. */
  way(x0, z0, x1, z1) {
    const { net } = this.E, P = net.route(x0, z0, x1, z1).pts, L = []; let lane = 5; for (let i = 0; i < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < 0.5) continue; const tx = (b[0] - a[0]) / d, tz = (b[1] - a[1]) / d, q = net.query(P[i][0], P[i][1], true), r = q.road; if (r && q.e < 1) lane = lerp(lane, r.lanes.length > 1 ? (r.lanes[0] + r.lanes[1]) / 2 : r.lanes[0], 0.3); L.push([P[i][0] + tz * lane, P[i][1] - tx * lane]); }
    for (let n = 0; n < 5; n++) for (let i = 1; i < L.length - 1; i++) { L[i][0] = (L[i - 1][0] + L[i][0] * 2 + L[i + 1][0]) / 4; L[i][1] = (L[i - 1][1] + L[i][1] * 2 + L[i + 1][1]) / 4; } return L;
  }
  /** Along the wet sand at Sea View. */
sand() { const { terrain, col } = this.E, L = []; for (let x = 110; x > -300; x -= 4) { let z = 1240 + (x + 500) * 0.55; while (z < 1720 && (terrain.shore(x, z) > 17 || terrain.height(x, z) > 3)) z += 1.5; if (!col.hits(x, z, 2, 2, 0)) L.push([x, z]); } for (let n = 0; n < 10; n++) for (let i = 1; i < L.length - 1; i++) L[i][1] = (L[i - 1][1] + L[i][1] + L[i + 1][1]) / 3; return L; }
  /** The side of a landmark with the clearest view of it, so no building walks into the shot. */
  clear(o) { const [X, Z] = this.look; let best = 0, most = -1; for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; let n = 0; for (const e of [0, 0.3, 0.6]) for (let k = 0.3; k <= 1; k += 0.07) { const r = o.r * k; if (!this.E.blocked(X + Math.sin(a + e) * r, o.y + (o.h - o.y) * k - 1.5, Z + Math.cos(a + e) * r)) n++; else if (k > 0.85) n -= 3; } if (n > most) { most = n; best = a; } } return best; }
  update(dt) {
    if (!this.on || !this.s || this.busy) return; this.t += dt; if (this.s.shop) { this.eat(dt); return; } if (this.t > this.dur) { this.next(); return; }
    let a = 0; this.shot = 0; for (const [, d] of this.s.cam) { if (this.t < a + d) break; a += d; this.shot++; } this.shot = Math.min(this.shot, this.s.cam.length - 1); this.st = this.t - a; this.drive(dt); if (Math.abs(this.E.car.speed) < 0.8) { if ((this.still += dt) > 3.2) this.next(); } else this.still = 0;
  }
  drive(dt) {
    const { car, traffic } = this.E, P = this.path, v = Math.abs(car.speed); let bd = 1e9; for (let i = this.k; i < Math.min(P.length, this.k + 30); i++) { const d = Math.hypot(P[i][0] - car.x, P[i][1] - car.z); if (d < bd) { bd = d; this.k = i; } } if (this.k > P.length - 4) { this.inp = { steer: 0, throttle: -0.4, hand: v > 1 }; return; }
    let i = this.k, left = 6 + v * 0.75; while (i < P.length - 1 && left > 0) { left -= Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); i++; } const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw); let want = this.s.v, near = 1e9, side = 0;
    for (const c of traffic.cars) if (c.on) { const dx = c.x - car.x, dz = c.z - car.z, f = dx * fx + dz * fz, l = dx * fz - dz * fx; if (f > 0 && f < 26 && Math.abs(l) < 1.5 + c.wid / 2 && f < near) { near = f; side = l > 0 ? -1 : 1; want = Math.min(want, Math.max(0, (f - 5.5 - c.len / 2) * 0.75 + (c.v ?? 0) * 0.6)); } } this.of = lerp(this.of, near < 26 ? side * 2.1 : 0, 1 - Math.exp(-dt * 1.4));
    const T = P[i], d = wrapAngle(Math.atan2(T[0] + fz * this.of - car.x, T[1] - fx * this.of - car.z) - car.yaw); want = Math.min(want, 7 + 9 / (0.35 + Math.abs(d) * 3)); this.inp = { steer: clamp(d * 2.1, -1, 1), throttle: v < want ? clamp((want - v) * 0.6, 0.12, 1) : v > want + 1.5 ? -0.5 : 0, hand: want < 0.3 && v > 0.5 };
  }
  /** Off the bike, into the shop, order, eat, out again. */
  eat(dt) {
    const E = this.E, w = E.walker, d = this.door, next = (n) => { this.step = n; this.t = 0; }, inside = !!w.room; this.wait = this.t;
    if (this.step === 0) { if (this.t > 1.5) { E.getOff(); next(1); } }
    else if (this.step === 1) { this.walkTo = [d.x + d.nx * 0.5, d.z + d.nz * 0.5]; if (Math.hypot(w.x - this.walkTo[0], w.z - this.walkTo[1]) < 1 || this.t > 7) { this.walkTo = null; E.enterShop(d); next(2); } }
    else if (this.step === 2) { if (inside && !E.g.fading && this.t > 0.9) { const q = w.room.spots.find((s) => s.menu) ?? w.room.spots[0]; this.goal = q; next(3); } }
    else if (this.step === 3) { this.walkTo = [this.goal.x, this.goal.z]; if (E.g.ctx?.label === 'Order food' || this.t > 6) { this.walkTo = null; E.openMenu(); next(4); } }
    else if (this.step === 4) { if (this.t > 1.2) { E.pick(0); next(5); } }
    else if (this.step === 5) { if (this.t > 1.1) { E.pick(1); next(6); } }
    else if (this.step === 6) { if (this.t > 0.9) { E.pick(4); next(7); } }
    else if (this.step === 7) { if (this.t > 1) { E.pick(E.rows() - 1); next(8); } }
    else if (this.step === 8) { if (this.t > 5.4) this.next(); }
  }
  walk() { const w = this.E.walker, T = this.walkTo; if (!T) return { mx: 0, my: 0, run: false }; const a = Math.atan2(T[0] - w.x, T[1] - w.z) - (this.E.g.camYaw ?? w.yaw), d = Math.hypot(T[0] - w.x, T[1] - w.z), k = Math.min(1, d); return { mx: -Math.sin(a) * k, my: Math.cos(a) * k, run: false }; }
  /** Film angles. Returns false to leave it to the usual camera behind the ride. */
  camera(cam, dt) {
    const s = this.s, c = this.E.car; if (!s || s.shop || !s.cam || this.busy && !this.path) return false; const [k] = s.cam[this.shot], T = this.st ?? 0, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), lx = fz, lz = -fx, big = c.p.bike ? 1 : 1.5, y = c.y; let p, q, fov = 48;
    if (k === 'orbit') { const o = s.orbit, a = this.a0 + T * 0.13; p = [this.look[0] + Math.sin(a) * o.r, o.h - T * 0.7, this.look[1] + Math.cos(a) * o.r]; q = [this.look[0], o.y, this.look[1]]; fov = 52; }
    else if (k === 'orbitMe') { const a = c.yaw + 2.4 + T * 0.24, r = (4.4 + T * 1.1) * big; p = [c.x + Math.sin(a) * r, y + 1.1 + T * 0.35, c.z + Math.cos(a) * r]; q = [c.x, y + 0.9, c.z]; fov = 50; }
    else if (k === 'crane') { const e = smooth(0, 4.4, T); p = [c.x - fx * lerp(30, 7 * big, e) + lx * lerp(-9, -1.4, e), y + lerp(25, 2.4, e), c.z - fz * lerp(30, 7 * big, e) + lz * lerp(-9, -1.4, e)]; q = [c.x + fx * 6, y + 1, c.z + fz * 6]; fov = 54; }
    else if (k === 'side') { const g = (T - 1.6) * 1.3; p = [c.x - lx * 4.3 * big + fx * g, y + 1.05, c.z - lz * 4.3 * big + fz * g]; q = [c.x + fx * 0.3, y + 0.85, c.z + fz * 0.3]; fov = 46; }
    else if (k === 'front') { const r = (7.4 - T * 0.7) * big; p = [c.x + fx * r - lx * 1.9, y + 1.3, c.z + fz * r - lz * 1.9]; q = [c.x, y + 0.95, c.z]; fov = 44; }
    else if (k === 'low') { p = [c.x - lx * 1.7 * big - fx * 2.6 * big, y + 0.55, c.z - lz * 1.7 * big - fz * 2.6 * big]; q = [c.x + fx * 5, y + 0.8, c.z + fz * 5]; fov = 60; } else return false;
    const gy = this.E.net.ground(p[0], p[2], p[1]) + 0.35; p[1] = Math.max(p[1], gy); if (k !== 'orbit' && this.E.blocked(...p)) return false; cam.position.set(...p); cam.lookAt(...q); if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); } this.E.g.camInit = false; this.E.g.camYaw = c.yaw; return true;
  }
}
