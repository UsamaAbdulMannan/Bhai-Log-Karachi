// "Watch demo": the game plays itself and says what there is to do. A tour of under two minutes, scene by scene. Any key or tap hands over the controls.
import { LANDMARKS, geoX, geoZ } from './city.js';
import { BRANDS, RIDES } from './vehicles/physics.js'; import { driveTo } from './vehicles/drive.js';
import { clamp, lerp, smooth, wrapAngle } from './util.js';

const LL = (lat, lon) => [geoX(lon), geoZ(lat)];
/** What every scene has: how long it lasts (from its shots, or `secs`), the time of day and weather, and words for as long as they are true (`cap`; a scene without any goes on under the last ones). cam: [style, seconds]. orbit turns round a landmark or a point. kind: what happens, when it is more than a ride. */
const SCENES = [
  { from: LL(24.9128, 67.0898), to: LL(24.9035, 67.0762), tod: 'morning', wx: 'clear', v: 12, cam: [['crane', 4.8], ['front', 2.6]], cap: ['بھائی لوگ کراچی', 'Bhai Log Karachi', 'A free 3D game set in the real Karachi. It runs in your browser.'] },
  { kind: 'map', secs: 7, tod: 'noon', wx: 'clear', cap: ['اصلی نقشہ', 'The real map', 'Real roads, real landmarks, and 55 areas where they really are.'] },
  { from: LL(24.8712, 67.0322), to: LL(24.8795, 67.0432), tod: 'sunset', wx: 'clear', v: 11, orbit: { place: 'mazar', r: 96, h: 27, y: 15 }, cam: [['orbit', 3.8]], cap: ['جانی پہچانی جگہیں', 'Places you know', 'Mazar-e-Quaid, Teen Talwar, the National Stadium and many more.'], hold: 11 },
  { from: LL(24.8362, 67.0342), to: LL(24.8268, 67.0318), tod: 'night', wx: 'clear', v: 13, orbit: { place: 'teen', r: 40, h: 11, y: 8 }, cam: [['orbit', 3.4]] },
  { from: LL(24.8898, 67.068), to: LL(24.8953, 67.081), tod: 'noon', wx: 'clear', v: 14, orbit: { place: 'stadium', r: 175, h: 62, y: 6 }, cam: [['orbit', 3.4]] },
  { kind: 'rides', secs: 8, at: LL(24.8268, 67.0318), tod: 'sunset', wx: 'clear', cap: ['اپنی سواری چنو', 'Pick your ride', ''] },
  { kind: 'mission', secs: 9.4, tod: 'morning', wx: 'clear', cap: ['مشن', 'Play missions', 'Deliver nihari, catch thieves, win a race. Each one opens the next.'], hold: 13 },
  { kind: 'carry', from: LL(24.8995, 67.0743), to: LL(24.9063, 67.0656), tod: 'morning', wx: 'clear', v: 13, cam: [['behind', 3.4]] },
  { kind: 'panda', secs: 7.6, tod: 'noon', wx: 'clear', cap: ['زندہ شہر', 'A living city', 'Buses, hawkers, foodpanda riders, and people who answer back.'] },
  { kind: 'shop', shop: 'Kababjees Fried Chicken', tod: 'noon', wx: 'clear', cap: ['ہر دکان کھلی ہے', 'Go inside', 'Walk into the shops. Order food, buy a helmet or tune your ride.'], hold: 11 },
  { kind: 'loot', secs: 9.6, tod: 'sunset', wx: 'clear', cap: ['ڈاکو!', 'Watch out for dacoits', 'They will take your phone, your cash or the whole bike.'], hold: 9.4 },
  { kind: 'after', ride: 'cb150', secs: 5, tod: 'sunset', wx: 'clear', cap: ['پکڑو!', 'Chase them down', 'Knock them off the bike and take it all back.'] },
  { kind: 'police', ride: 'civic', secs: 7, from: LL(24.8592, 67.0492), to: LL(24.8655, 67.0712), tod: 'night', wx: 'clear', v: 19, cap: ['پولیس!', 'Mind the police', 'Hit somebody and they come after you, with up to five stars.'] },
  { from: LL(24.8638, 67.0215), to: LL(24.8715, 67.0335), tod: 'noon', wx: 'storm', v: 10, cam: [['front', 3.2], ['low', 2.8]], cap: ['بارش', 'Every kind of day', 'Monsoon floods, dust storms, fog, sunny noons and city nights.'] },
  { beach: true, tod: 'sunset', wx: 'clear', v: 11, cam: [['side', 3], ['orbitMe', 5.4]], cap: ['اب آپ کی باری', 'Now it is your turn', 'Free to play, on phone and computer.'] },
];
const SHOWN = ['cd70', 'cb150', 'civic', 'fortuner'];

export class Demo {
  /** E: everything the tour needs from the game. */
  constructor(E) { this.E = E; this.cast = []; this.held = []; this.i = -1; this.on = false; this.t = 0; this.inp = { steer: 0, throttle: 0, hand: false }; this.path = null; this.aim = null; }
  start() { this.on = true; this.next(); }
  stop() { this.on = false; clearTimeout(this.w); this.tidy(); }
  /** Whoever and whatever a scene brought in goes again. */
  tidy() { const E = this.E; for (const p of this.cast) { p.gone = true; E.crowd.gone = true; } this.cast = []; for (const c of this.held) Object.assign(c.c, { busy: false, on: false, siren: false, riders: c.riders }); this.held = []; if (this.chased) { this.chased = false; E.police.c = null; E.police.phase = null; } if (this.mapped) { this.mapped = false; E.map(false); } if (this.job) { this.job = false; E.noMission(); } E.panda.drop(); }
  /** Takes a vehicle out of the traffic for a part in a scene, and puts it where it is wanted. */
  hire(c, x, z, yaw, v = 0) { const old = { c, riders: c.riders }; this.held.push(old); if (c.riders) c.riders = c.riders.map((q) => ({ ...q, off: false })); Object.assign(c, { busy: true, parked: false, down: 0, thrown: false, turn: null, goal: null, halt: false, on: true, seen: true, x, z, yaw, base_yaw: yaw, v, hx: Math.sin(yaw), hz: Math.cos(yaw), y: Math.max(0, this.E.net.ground(x, z, 0.5) - 0.057), pitch: 0, roll: 0, ox: 0, oz: 0, kx: 0, kz: 0, kw: 0, oyaw: 0, dents: null, dmg: 0 }); return c; }
  actor(o, x, z, yaw, think) { const p = this.E.panda.person(o, x, z, yaw, think); this.cast.push(p); return p; }
  next() { if (!this.on || this.busy) return; if (this.i + 1 >= SCENES.length) { this.on = false; this.E.done(); return; } this.busy = true; this.E.fade(() => { this.busy = false; if (!this.on) return; this.i++; try { this.load(SCENES[this.i]); } catch (e) { console.warn('demo', e); this.next(); } }); }
  load(s) {
    const E = this.E, c = E.car; this.tidy(); if (E.g.foot) E.mount(); this.eye = null; this.way2 = null; this.said = 0; E.ride(s.ride ?? this.mine); this.s = s; this.t = 0; this.still = 0; this.walkTo = null; this.path = null; this.shot = 0; this.step = 0; this.look = null; this.of = 0; this.inp = { steer: 0, throttle: 0, hand: false }; E.setTime(s.tod); E.setWeather(s.wx); E.settle();
    this.total = s.hold ?? s.secs ?? s.cam?.reduce((a, q) => a + q[1], 0) ?? 8; if (s.kind && !['shop', 'carry', 'police'].includes(s.kind)) { this['set_' + s.kind](s); this.words(s); this.dur = s.secs; return; }
    let x, z, yaw; if (s.shop) { const d = (this.door = E.shops.extra.filter((q) => q.name === s.shop).sort((a, b) => Math.hypot(a.x - 1230, a.z + 760) - Math.hypot(b.x - 1230, b.z + 760))[0]); yaw = Math.atan2(d.nz, -d.nx); x = d.x + d.nx * 6.2 + d.nz * 3.4; z = d.z + d.nz * 6.2 - d.nx * 3.4; for (let k = 0; k < 6 && E.col.hits(x, z, 1.2, 1.2, 0); k++) { x += d.nx * 1.2; z += d.nz * 1.2; } }
    else { this.path = s.beach ? this.sand() : this.way(...s.from, ...s.to); const [a, b] = [this.path[0], this.path[2]]; x = a[0]; z = a[1]; yaw = Math.atan2(b[0] - a[0], b[1] - a[1]); this.k = 0; }
    c.place(x, z, yaw); if (this.path) { c.vx = Math.sin(yaw) * s.v * 0.7; c.vz = Math.cos(yaw) * s.v * 0.7; } if (s.orbit) this.look = s.orbit.place ? [...LANDMARKS[s.orbit.place].pos] : (() => { const d = E.shops.extra.find((q) => q.name === s.orbit.near); return [d.x - d.nx * 8, d.z - d.nz * 8]; })();
    if (s.orbit) this.a0 = this.clear(s.orbit); E.fresh(x, z, s.orbit ? this.look : null); this.words(s); this.dur = s.secs ?? (s.shop ? 60 : s.cam.reduce((a, q) => a + q[1], 0)); if (s.kind === 'carry') this.set_carry(); if (s.kind === 'police') this.set_police();
  }
  words(s) { if (s.cap) this.E.caption(...s.cap, this.i, SCENES.length, this.total); else this.E.caption(null, '', '', this.i, SCENES.length, 0); }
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
    if (!this.on || !this.s || this.busy) return; this.t += dt; if (this.s.shop) { this.eat(dt); return; } if (this.t > this.dur) { this.next(); return; } const k = this.s.kind; if (k) { this['run_' + k](dt); if (k !== 'carry' && k !== 'police') return; }
    if (!this.s.cam) return; let a = 0; this.shot = 0; for (const [, d] of this.s.cam) { if (this.t < a + d) break; a += d; this.shot++; } this.shot = Math.min(this.shot, this.s.cam.length - 1); this.st = this.t - a; this.drive(dt); if (Math.abs(this.E.car.speed) < 0.8) { if ((this.still += dt) > 3.2) this.next(); } else this.still = 0;
  }
  drive(dt) {
    const { car, traffic } = this.E, P = this.path, v = Math.abs(car.speed); let bd = 1e9; for (let i = this.k; i < Math.min(P.length, this.k + 30); i++) { const d = Math.hypot(P[i][0] - car.x, P[i][1] - car.z); if (d < bd) { bd = d; this.k = i; } } if (this.k > P.length - 4) { this.inp = { steer: 0, throttle: -0.4, hand: v > 1 }; return; }
    let i = this.k, left = 6 + v * 0.75; while (i < P.length - 1 && left > 0) { left -= Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); i++; } const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw); let want = this.s.v, near = 1e9, side = 0;
    for (const c of traffic.cars) if (c.on) { const dx = c.x - car.x, dz = c.z - car.z, f = dx * fx + dz * fz, l = dx * fz - dz * fx; if (f > 0 && f < 26 && Math.abs(l) < 1.5 + c.wid / 2 && f < near) { near = f; side = l > 0 ? -1 : 1; want = Math.min(want, Math.max(0, (f - 5.5 - c.len / 2) * 0.75 + (c.v ?? 0) * 0.6)); } } this.of = lerp(this.of, near < 26 ? side * 2.1 : 0, 1 - Math.exp(-dt * 1.4));
    const T = P[i], d = wrapAngle(Math.atan2(T[0] + fz * this.of - car.x, T[1] - fx * this.of - car.z) - car.yaw); want = Math.min(want, 7 + 9 / (0.35 + Math.abs(d) * 3)); this.inp = { steer: clamp(d * 2.1, -1, 1), throttle: v < want ? clamp((want - v) * 0.6, 0.12, 1) : v > want + 1.5 ? -0.5 : 0, hand: want < 0.3 && v > 0.5 };
  }
  /* ------------------------------------------------------------ scenes with a story of their own: set_ puts it up, run_ plays it */
  /** A spot on a wide, straight, level piece of road near (x, z): { r, s, at(d, lateral) } in the direction of travel. */
  stage(lat, lon, room = 60) { const { net, col } = this.E, [x, z] = LL(lat, lon); let b = null, bd = 1e12; for (const r of net.roads) if (r.type !== 'minor' && !r.carfree && r.walk) for (let i = 4; i < r.n - 4; i += 2) { const s = i * r.step; if (s < r.a.r + room || s > r.L - r.b.r - room || r.h[i] > 0.02) continue; const j = Math.min(r.n - 1, i + 8), h = Math.max(0, i - 8); if (r.tx[h] * r.tx[j] + r.tz[h] * r.tz[j] < 0.985) continue; const d = (r.x[i] - x) ** 2 + (r.z[i] - z) ** 2; if (d < bd) { bd = d; b = { r, s }; } } const { r, s } = b, at = (d, lat2) => net.at(r, s + d, lat2, {}), m = at(0, 0); return { r, s, at, yaw: Math.atan2(m.tx, m.tz), kerb: r.hw, walk: r.walk, clear: (q) => !col.hits(q.x, q.z, 0.5, 0.5, 0) }; }
  /** No other traffic within R of a spot. */
  sweep(x, z, R) { for (const c of this.E.traffic.cars) if (!c.busy && Math.hypot(c.x - x, c.z - z) < R) c.on = false; }
  say(n, p, en, ur, hard = true) { if (this.said < n) { this.said = n; this.E.shout(p, en, ur, hard); } }

  set_map() { this.mapped = true; const c = this.E.car; this.E.fresh(c.x, c.z); this.E.map(true); }
  run_map() { const e = smooth(1.3, 5.4, this.t); this.E.view(lerp(530, 420, e), lerp(-430, 560, e), e < 0.001 ? 0 : Math.exp(lerp(Math.log(8200), Math.log(1750), e))); }

  set_rides(s) { const E = this.E, q = this.stage(24.8268, 67.0318, 40), p = q.at(0, q.kerb - 3.2); E.car.place(p.x, p.z, q.yaw); E.fresh(p.x, p.z); this.sweep(p.x, p.z, 45); this.pick = -1; this.turn = q.yaw; this.list = SHOWN.filter((k) => E.ready(k)); if (!this.list.length) this.list = [this.mine]; }
  run_rides() {
    const E = this.E, i = Math.min(this.list.length - 1, Math.floor(this.t / (this.dur / this.list.length))), c = E.car; this.sweep(c.x, c.z, 20); this.inp = { steer: 0, throttle: 0, hand: true }; if (i !== this.pick) { this.pick = i; E.ride(this.list[i]); const R = RIDES[this.list[i]]; E.line(`${BRANDS.find((b) => b[0] === R.brand)[1]} ${R.label}. One of ${Object.keys(RIDES).length} bikes and cars you can drive.`); this.hop = this.t; }
    const big = c.p.bike ? 1 : 1.85, a = this.turn + 2.5 - this.t * 0.2, d = (3.5 + 0.5 * Math.exp((this.hop - this.t) * 4)) * big; this.eye = { p: [c.x + Math.sin(a + Math.PI) * d, c.y + 1.15 * (big > 1 ? 1.2 : 1), c.z + Math.cos(a + Math.PI) * d], q: [c.x, c.y + (big > 1 ? 0.62 : 0.68), c.z], fov: 44 };
  }

  set_mission() { this.job = true; this.E.mission(); }
  run_mission() { const g = this.E.g.scene; if (g && this.said < 1 && this.t > 1.9) { this.said = 1; g.next(); } }
  set_carry() { this.E.mission(true); this.job = true; } run_carry() { /* the pot rides on the back */ }

  set_panda() {
    const E = this.E, P = E.panda, q = this.stage(24.8125, 67.0548, 45), m = q.at(0, 0), far = q.at(-17, 3 - q.kerb); E.car.place(far.x, far.z, q.yaw); E.fresh(m.x, m.z); this.sweep(m.x, m.z, 40); const c = P.bikes.find((b) => !b.busy) ?? P.bikes[0]; let J = null; if (c) for (let k = 0; k < 40 && !J; k++) { Object.assign(c, { on: true, busy: false, parked: false, down: 0, thrown: false, turn: null, goal: null, halt: false, road: q.r, dir: 1, lane: q.r.lanes.length - 1, s: q.s - 20 - k, v: 5, ox: 0, oz: 0, kx: 0, kz: 0, kw: 0, oyaw: 0, roll: 0, pull: 0, stuck: 0, base: 1 }); E.traffic._pose(c, 1); J = P.plan(c, E.car); } if (!J) { this.dur = 0; return; } P.start(J); c.s = J.s - 11; c.v = 6.5; E.traffic._pose(c, 1); this.J = J; this.yaw = q.yaw; this.sweep(J.x, J.z, 0);
  }
  run_panda() {
    const J = this.J, c = J.c, t = this.t, s = Math.sin(this.yaw), k = Math.cos(this.yaw), w = smooth(1.4, 3.4, t), mx = lerp((J.x * 1.3 + c.x) / 2.3, J.x - k * 0.2, w), mz = lerp((J.z * 1.3 + c.z) / 2.3, J.z + s * 0.2, w), y = J.k.y; this.inp = { steer: 0, throttle: 0, hand: true }; for (const o of this.E.traffic.cars) if (o !== c && !o.busy && Math.hypot(o.x - J.x, o.z - J.z) < 9) o.on = false; if (this.E.panda.job === J && J.phase === 'go' && J.t > 2.4) J.there = true;
    const a = lerp(0.72, 1.42, smooth(0.6, 3.6, t)) + t * 0.012, d = lerp(6.2, 3.7, smooth(1, 3.8, t)), lx = k, lz = -s; /* from the road ahead, then along the pavement, so that both faces show */ const px = mx - (lx * Math.cos(a) - s * Math.sin(a)) * d, pz = mz - (lz * Math.cos(a) - k * Math.sin(a)) * d; this.eye = { p: [px, y + 1.62, pz], q: [mx, y + 1.05, mz], fov: 46 };
  }

  /** Two dacoits, a man on his way home, and the man's bike. */
  set_loot() {
    const E = this.E, q = (this.q = this.stage(24.8715, 67.0592, 70)), T = E.traffic.cars, lane = q.kerb - 1.5, A = q.at(0, lane), D0 = q.at(-27, lane - 2.2), far = q.at(-19, 2.4 - q.kerb); E.car.place(far.x, far.z, q.yaw); E.fresh(A.x, A.z); this.sweep(A.x, A.z, 75); const bike = T.find((c) => c.kind === 'cd70' && c.riders && !c.panda && !c.busy), gang = T.find((c) => c.kind === 'dacoit'); this.V = this.hire(bike, A.x, A.z, q.yaw); this.G = this.hire(gang, D0.x, D0.z, q.yaw, 12); const [R1, R2] = this.G.riders; R1.mask ||= '#101114'; R2.mask ||= '#1d1a1c';
    const [a, b, S] = E.crowd.outfit('shirt'), man = { type: 'shirt', A: a, B: b, S }; this.V.riders = [{ ...man, clip: 'ride70' }]; this.man = null; this.gun = null; this.look2 = [A.x, A.z]; this.R2 = R2;
  }
  run_loot(dt) {
    const E = this.E, { V, G, q, t } = this, s = Math.sin(q.yaw), k = Math.cos(q.yaw), side = (c, lat, on = 0) => [c.x + k * lat + s * on, c.z - s * lat + k * on]; this.inp = { steer: 0, throttle: 0, hand: true }; this.sweep(V.x, V.z, 34);
    const stop = q.at(-3.4, q.kerb - 3.9); if (t < 6.2) { const d = Math.hypot(stop.x - G.x, stop.z - G.z); driveTo(G, stop.x + s * 3, stop.z + k * 3, t > 0.1 && d > 0.7 && !this.there ? clamp(d * 1.35, 0, 13) : 0, dt, E.net, E.col); if (d < 1 || t > 3) { this.there = true; G.v = 0; } } V.v = 0;
    if (t > 1.5 && !this.man) { const r = V.riders[0], [x, z] = side(V, -0.95, 0.1); r.off = true; this.man = this.actor({ type: r.type, A: r.A, B: r.B, S: r.S }, x, z, q.yaw + Math.PI, (p) => (d) => { const g = this.gun, run = this.t > 7; if (run && this.t < 9) { p.x += s * 4.4 * d; p.z += k * 4.4 * d; } return { go: run && this.t < 9 ? 4.4 : 0, want: run ? q.yaw : g ? Math.atan2(g.x - p.x, g.z - p.z) : q.yaw + Math.PI, hold: run ? 'angry' : this.t < 3 ? 'idle' : this.t > 4.3 && this.t < 5.9 ? 'give' : 'hands' }; }); }
    if (this.there && !this.gun && this.man) { const r = G.riders[1]; r.off = true; const [x, z] = side(G, -0.9, 0); this.gun = this.actor({ type: r.type, A: r.A, B: r.B, S: r.S, mask: r.mask, gun: true }, x, z, q.yaw, (p) => (d) => { const on = this.t > 5.7, [tx, tz] = on ? side(V, -0.55, -0.2) : [this.man.x - s * 1.25, this.man.z - k * 1.25], dx = tx - p.x, dz = tz - p.z, l = Math.hypot(dx, dz), go = l > 0.12 ? 3.4 : 0; p.x += (dx / (l || 1)) * Math.min(go * d, l); p.z += (dz / (l || 1)) * Math.min(go * d, l); this.near = on && l < 0.3; return { go, want: go ? Math.atan2(dx, dz) : Math.atan2(this.man.x - p.x, this.man.z - p.z), hold: 'aim' }; }); }
    if (this.gun && t > 2.6) this.say(1, this.gun, 'Chaabi de! Bike chhor!', 'چابی دے! بائیک چھوڑ!'); if (t > 4.4) this.say(2, this.man, 'Le lo bhai, goli mat chalana!', 'لے لو بھائی، گولی مت چلانا!', false);
    if (!this.took && this.gun && (this.near || t > 7)) { this.took = true; this.gun.gone = true; E.crowd.gone = true; const r = this.R2; V.riders = [{ type: r.type, A: r.A, B: r.B, S: r.S, mask: r.mask, clip: 'ride70' }]; this.go = t; } if (this.took) { for (const [c, lat, v] of [[V, q.kerb - 2.4, 15], [G, q.kerb - 5, 14]]) { const on = (c.x - this.look2[0]) * s + (c.z - this.look2[1]) * k, p = q.at(clamp(on + 12, -50, 62), lat); driveTo(c, p.x, p.z, Math.min(v, (t - this.go) * 7), dt, E.net, E.col); } if (t > this.go + 0.9) this.say(3, this.man, 'Meri bike! Koi pakro inko!', 'میری بائیک! کوئی پکڑو ان کو!'); }
    const u = smooth(0.2, 2.6, t), X = this.look2[0], Z = this.look2[1], y = V.y, w = smooth(6.3, 8.2, t), on = lerp(lerp(8.2, 3.5, u), 5.4, w), lat = lerp(lerp(5.2, 3.7, u), 3.2, w), /* from up the road, looking back at them as they come; then round, to watch them go */ a = lerp(1, -1, w), px = X + s * on * a - k * lat, pz = Z + k * on * a + s * lat, f = clamp((V.x - X) * s + (V.z - Z) * k, 0, 22) * 0.75, b = lerp(-1.3, f, w); this.eye = { p: [px, y + lerp(lerp(2, 1.6, u), 1.9, w), pz], q: [X - k * 0.5 + s * b, y + 1.02, Z + s * 0.5 + k * b], fov: lerp(lerp(50, 43, u), 50, w) };
  }
  /** You go after them. */
  set_after() { const E = this.E, q = (this.q = this.stage(24.8715, 67.0592, 70)), L = q.kerb - 3, T = E.traffic.cars, me = q.at(-58, L - 1), a = q.at(-49, L), b = q.at(-51.5, L - 2.6); E.car.place(me.x, me.z, q.yaw); E.fresh(me.x, me.z); this.sweep(me.x, me.z, 130); E.car.vx = Math.sin(q.yaw) * 15; E.car.vz = Math.cos(q.yaw) * 15; const r = this.R2 ?? T.find((c) => c.kind === 'dacoit').riders[1]; this.V = this.hire(T.find((c) => c.kind === 'cd70' && c.riders && !c.panda && !c.busy), a.x, a.z, q.yaw, 15); this.V.riders = [{ type: r.type, A: r.A, B: r.B, S: r.S, mask: r.mask ?? '#101114', clip: 'ride70' }]; this.G = this.hire(T.find((c) => c.kind === 'dacoit'), b.x, b.z, q.yaw, 15); this.G.riders[1].off = true; this.O = q.at(0, 0); }
  run_after(dt) {
    const E = this.E, { q, V, G, O, t } = this, s = Math.sin(q.yaw), k = Math.cos(q.yaw), c = E.car, on = (o) => (o.x - O.x) * s + (o.z - O.z) * k; this.sweep(c.x, c.z, 60); for (const [b, lat, w] of [[V, q.kerb - 3, 0], [G, q.kerb - 5.6, 1.7]]) { const p = q.at(clamp(on(b) + 12, -70, 69), lat + Math.sin(t * 2.2 + w) * 0.7); driveTo(b, p.x, p.z, on(b) > 62 ? 4 : 14.6, dt, E.net, E.col); }
    const me = q.at(clamp(on(c) + 9, -70, 69), q.kerb - 4 - Math.sin(t * 1.4) * 0.8), d = wrapAngle(Math.atan2(me.x - c.x, me.z - c.z) - c.yaw), gap = on(V) - on(c), v = Math.abs(c.speed), want = on(c) > 52 ? 2 : clamp(14.6 + (gap - 5.6) * 1.2, 6, 20); this.inp = { steer: clamp(d * 2.1, -1, 1), throttle: v < want ? 1 : -0.3, hand: false };
    const e = smooth(2.1, 2.6, t); if (t < 2.3) this.eye = { p: [c.x - s * 3.4 + k * 1.1, c.y + 1.5, c.z - k * 3.4 - s * 1.1], q: [c.x + s * 7, c.y + 0.9, c.z + k * 7], fov: 54 }; else this.eye = { p: [V.x + s * 5.4 - k * 2.6, V.y + 1.25, V.z + k * 5.4 + s * 2.6], q: [lerp(V.x, c.x, 0.35), V.y + 0.95, lerp(V.z, c.z, 0.35)], fov: 48 - e * 2 };
  }
  /** Three mobiles on your tail. */
  set_police() { const E = this.E, c = E.car, s = Math.sin(c.yaw), k = Math.cos(c.yaw); this.cops = E.police.cars.slice(0, 3).map((o, i) => { const d = 6.6 + i * 4.6, lat = [1.5, -1.9, 1.2][i]; this.hire(o, c.x - s * d + k * lat, c.z - k * d - s * lat, c.yaw, this.s.v * 0.8); o.siren = true; return o; }); this.chased = true; Object.assign(E.police, { c: this.cops[0], phase: 'chase', dist: 10 }); this.trail = []; this.s.cam = [['front', 7]]; }
  run_police(dt) {
    const E = this.E, c = E.car, T = this.trail; const last = T[T.length - 1]; if (!last || Math.hypot(last[0] - c.x, last[1] - c.z) > 1.4) T.push([c.x, c.z]); this.cops.forEach((o, i) => { const d = 5.9 + i * 4.3; let n = T.length - 1, l = 0; while (n > 0 && l < d - 3) { l += Math.hypot(T[n][0] - T[n - 1][0], T[n][1] - T[n - 1][1]); n--; } const gap = Math.hypot(o.x - c.x, o.z - c.z), P = l < d - 3 ? [c.x, c.z] : T[n], s = Math.sin(c.yaw), k = Math.cos(c.yaw), lat = [1.5, -2, 1.3][i]; driveTo(o, P[0] + k * lat, P[1] - s * lat, clamp(Math.abs(c.speed) + (gap - d) * 1.9, 0, 29), dt, E.net, E.col, 2); });
    if (this.t > 0.9) this.say(1, { x: this.cops[0].x, y: this.cops[0].y + 0.6, z: this.cops[0].z, woman: false }, 'Gaari side pe lagao!', 'گاڑی سائیڈ پہ لگاؤ!'); const s = Math.sin(c.yaw), k = Math.cos(c.yaw), t = this.t; if (t < 4.4) this.eye = { p: [c.x + s * (7.4 - t * 0.3) - k * 2.1, c.y + 1.75, c.z + k * (7.4 - t * 0.3) + s * 2.1], q: [c.x - s * 4, c.y + 0.7, c.z - k * 4], fov: 43 }; else { const o = this.cops[0], a = Math.sin(o.yaw), b = Math.cos(o.yaw); this.eye = { p: [o.x - a * 7.2, o.y + 2.7, o.z - b * 7.2], q: [o.x + a * 8, o.y + 0.9, o.z + b * 8], fov: 52 }; } if (this.E.blocked(...this.eye.p)) this.eye = null;
  }
  /** Off the bike, into the shop, order, eat, out again. */
  eat(dt) {
    const E = this.E, w = E.walker, d = this.door, next = (n) => { this.step = n; this.t = 0; }, inside = !!w.room; this.wait = this.t;
    if (this.step === 0) { if (this.t > 0.7) { E.getOff(); next(1); } }
    else if (this.step === 1) { this.way2 ??= E.route(d) ?? []; const T = this.way2[0]; if (!T || this.t > 14) { this.next(); return; } this.walkTo = T; if (Math.hypot(w.x - T[0], w.z - T[1]) < 0.5) { this.way2.shift(); if (!this.way2.length) { this.walkTo = null; E.enterShop(d); next(2); } } }
    else if (this.step === 2) { if (inside && !E.g.fading && this.t > 0.9) { const q = w.room.spots.find((s) => s.menu) ?? w.room.spots[0], dx = w.x - q.x, dz = w.z - q.z, l = Math.hypot(dx, dz) || 1; this.goal = q; if (l > 2.6) w.place(q.x + (dx / l) * 2.6, q.z + (dz / l) * 2.6, Math.atan2(-dx, -dz)); next(3); } }
    else if (this.step === 3) { this.walkTo = [this.goal.x, this.goal.z]; if (E.g.ctx?.label === 'Order food' || this.t > 6) { this.walkTo = null; E.openMenu(); next(4); } }
    else if (this.step === 4) { if (this.t > 1) { E.pick(0); next(5); } }
    else if (this.step === 5) { if (this.t > 0.7) { E.pick(1); next(6); } }
    else if (this.step === 6) { if (this.t > 0.7) { E.pick(4); next(7); } }
    else if (this.step === 7) { if (this.t > 0.7) { E.pick(E.rows() - 1); next(8); } }
    else if (this.step === 8) { if (this.t > 3.6) this.next(); }
  }
  walk() { const w = this.E.walker, T = this.walkTo; if (!T) return { mx: 0, my: 0, run: false }; const a = Math.atan2(T[0] - w.x, T[1] - w.z) - (this.E.g.camYaw ?? w.yaw), d = Math.hypot(T[0] - w.x, T[1] - w.z), k = Math.min(1, d); return { mx: -Math.sin(a) * k, my: Math.cos(a) * k, run: false }; }
  /** Film angles. Returns false to leave it to the usual camera behind the ride. */
  camera(cam, dt) {
    const s = this.s, c = this.E.car; if (!s || s.shop) return false; if (this.eye) { const { p, q, fov = 46 } = this.eye; cam.position.set(...p); cam.lookAt(...q); if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); } this.E.g.camInit = false; this.E.g.camYaw = Math.atan2(q[0] - p[0], q[2] - p[2]); return true; } if (!s.cam || (this.busy && !this.path)) return false; const [k] = s.cam[this.shot], T = this.st ?? 0, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), lx = fz, lz = -fx, big = c.p.bike ? 1 : 1.5, y = c.y; let p, q, fov = 48;
    if (k === 'orbit') { const o = s.orbit, a = this.a0 + T * 0.13; p = [this.look[0] + Math.sin(a) * o.r, o.h - T * 0.7, this.look[1] + Math.cos(a) * o.r]; q = [this.look[0], o.y, this.look[1]]; fov = 52; }
    else if (k === 'orbitMe') { const a = c.yaw + 2.4 + T * 0.24, r = (4.4 + T * 1.1) * big; p = [c.x + Math.sin(a) * r, y + 1.1 + T * 0.35, c.z + Math.cos(a) * r]; q = [c.x, y + 0.9, c.z]; fov = 50; }
    else if (k === 'crane') { const e = smooth(0, 4.4, T); p = [c.x - fx * lerp(30, 7 * big, e) + lx * lerp(-9, -1.4, e), y + lerp(25, 2.4, e), c.z - fz * lerp(30, 7 * big, e) + lz * lerp(-9, -1.4, e)]; q = [c.x + fx * 6, y + 1, c.z + fz * 6]; fov = 54; }
    else if (k === 'side') { const g = (T - 1.6) * 1.3; p = [c.x - lx * 4.3 * big + fx * g, y + 1.05, c.z - lz * 4.3 * big + fz * g]; q = [c.x + fx * 0.3, y + 0.85, c.z + fz * 0.3]; fov = 46; }
    else if (k === 'behind') { const a = T * 0.16; p = [c.x - fx * (4.1 - a) + lx * (1.5 - a * 2), y + 1.75, c.z - fz * (4.1 - a) + lz * (1.5 - a * 2)]; q = [c.x + fx * 2.5, y + 0.95, c.z + fz * 2.5]; fov = 46; }
    else if (k === 'front') { const r = (7.4 - T * 0.7) * big; p = [c.x + fx * r - lx * 1.9, y + 1.3, c.z + fz * r - lz * 1.9]; q = [c.x, y + 0.95, c.z]; fov = 44; }
    else if (k === 'low') { p = [c.x - lx * 1.7 * big - fx * 2.6 * big, y + 0.55, c.z - lz * 1.7 * big - fz * 2.6 * big]; q = [c.x + fx * 5, y + 0.8, c.z + fz * 5]; fov = 60; } else return false;
    const gy = this.E.net.ground(p[0], p[2], p[1]) + 0.35; p[1] = Math.max(p[1], gy); if (k !== 'orbit' && this.E.blocked(...p)) return false; cam.position.set(...p); cam.lookAt(...q); if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); } this.E.g.camInit = false; this.E.g.camYaw = c.yaw; return true;
  }
}
