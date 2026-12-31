import { clamp, damp, lerp, smooth, wrapAngle } from '../util.js';
import { SEA } from '../city.js'; import { BOUNDS } from '../places.js';

const G = 9.8;
/** `top` is the speed each one really reaches on the flat, in m/s; engine size sets both that and how hard it pulls. */
const bike = (brand, label, cc, kmh, acc, o = {}) => ({ brand, label, short: label, cc: `${cc} cc`, bike: true, color: '#b01016', top: kmh / 3.6, acc, back: 1.9, brake: 11.5, grip: 10.8, rear: 1.16, steer: 0.64, a: 0.63, b: 0.62, k: 105, d: 12.4, mass: 0.38, sand: 0.7, voice: 'single', tone: 1, horn: 'bike', lean: 0.8, ...o });
const auto = (brand, label, cc, kmh, acc, wb, o = {}) => ({ brand, label, short: label, cc: typeof cc === 'number' ? `${cc} cc` : cc, top: kmh / 3.6, acc, back: 9, brake: 13.6, grip: 11.4, rear: 1.04, steer: 0.55, a: wb / 2 + 0.05, b: wb / 2 - 0.05, k: 82, d: 11.5, mass: 1.25, sand: 0.62, voice: 'four', tone: 1, horn: 'car', lean: 0.95, ...o });
const small = { steer: 0.6, k: 88, d: 12, mass: 0.95, lean: 0.9, brake: 13.2 }, tall = { grip: 10.6, k: 78, d: 11, mass: 1.6, sand: 0.74, lean: 1.2, steer: 0.54 }, truck = { grip: 10.2, k: 76, d: 10.6, mass: 2, sand: 0.84, lean: 1.3, steer: 0.52, brake: 12.6, tone: 0.72 }, ev = { voice: 'electric', tone: 1 };
export const BRANDS = [['honda', 'Honda', 'ہونڈا'], ['suzuki', 'Suzuki', 'سوزوکی'], ['toyota', 'Toyota', 'ٹویوٹا'], ['byd', 'BYD', 'بی وائی ڈی'], ['haval', 'Haval', 'ہیول']];
export const RIDES = {
  cb150: bike('honda', 'CB 150F', 150, 122, 6.4, { color: '#c4121c', brake: 13, grip: 11.4, rear: 1.18, steer: 0.62, a: 0.66, b: 0.65, k: 110, d: 13, mass: 0.42, sand: 0.72 }),
  cg150: bike('honda', 'CG 150', 150, 118, 6, { color: '#c0161e', a: 0.65, b: 0.65, mass: 0.41, tone: 0.9 }), cb125f: bike('honda', 'CB 125F', 125, 110, 5.4, { color: '#b8121b', a: 0.65, b: 0.64, brake: 12.4, mass: 0.4, tone: 1.04 }),
  cg125: bike('honda', 'CG 125', 125, 108, 5.3, { color: '#111215', a: 0.6, b: 0.6, d: 12, tone: 0.82 }), pridor: bike('honda', 'Pridor', 100, 92, 4, { color: '#b3131c', a: 0.61, b: 0.61, brake: 10.8, grip: 10.5, mass: 0.34, tone: 1.16 }),
  cd70: bike('honda', 'CD 70', 70, 83, 3.4, { color: '#c0141d', brake: 10.5, grip: 10.4, rear: 1.14, steer: 0.68, a: 0.59, b: 0.58, k: 100, d: 12, mass: 0.32, sand: 0.66, tone: 1.28 }),
  gd110: bike('suzuki', 'GD 110S', 110, 101, 4.5, { color: '#131417', brake: 11.8, grip: 11, rear: 1.17, d: 12.5, tone: 1.08 }), gs150: bike('suzuki', 'GS 150', 150, 116, 5.9, { color: '#131417', a: 0.64, b: 0.63, mass: 0.43, tone: 0.88 }), gr150: bike('suzuki', 'GR 150', 150, 120, 6.2, { color: '#131417', a: 0.65, b: 0.64, brake: 12.8, grip: 11.3, mass: 0.43, tone: 0.96 }),
  civic: auto('honda', 'Civic RS', 1498, 200, 7.8, 2.735, { brake: 14.2, grip: 11.8 }), city: auto('honda', 'City', 1199, 165, 5.6, 2.6, { tone: 1.05, mass: 1.1 }), hrv: auto('honda', 'HR-V', 1498, 170, 6.8, 2.61, { ...tall, mass: 1.4, grip: 11 }),
  alto: auto('suzuki', 'Alto', 658, 140, 4.4, 2.46, { ...small, mass: 0.7, tone: 1.25, steer: 0.64 }), cultus: auto('suzuki', 'Cultus', 998, 150, 5, 2.425, { ...small, tone: 1.16 }), swift: auto('suzuki', 'Swift', 1197, 165, 6.4, 2.45, { ...small, grip: 11.9, rear: 1.05, tone: 1.1 }), every: auto('suzuki', 'Every', 658, 120, 3.9, 2.43, { ...small, mass: 0.95, grip: 9.8, lean: 1.3, tone: 1.2 }),
  corolla: auto('toyota', 'Corolla', 1798, 190, 6.9, 2.7, { tone: 0.94, lean: 1 }), yaris: auto('toyota', 'Yaris', 1496, 175, 6, 2.55, { tone: 1.04, mass: 1.08 }), fortuner: auto('toyota', 'Fortuner', 2755, 180, 6.6, 2.745, truck), revo: auto('toyota', 'Hilux Revo', 2755, 175, 6.4, 3.085, truck),
  atto3: auto('byd', 'Atto 3', 'Electric', 160, 7.2, 2.72, { ...tall, ...ev, mass: 1.7, grip: 11.2 }), seal: auto('byd', 'Seal', 'Electric', 180, 9.6, 2.92, { ...ev, mass: 2, grip: 12.2, brake: 14.4 }), shark6: auto('byd', 'Shark 6', 'Plug-in hybrid', 160, 8.4, 3.26, { ...truck, ...ev, mass: 2.6 }),
  jolion: auto('haval', 'Jolion', 1497, 180, 6.4, 2.7, { ...tall, mass: 1.4 }), h6: auto('haval', 'H6', 1499, 190, 7.4, 2.738, tall),
};
export const RIDE_ORDER = ['cd70', ...Object.keys(RIDES).filter((k) => k !== 'cd70')]; // the CD 70 leads, as it does on the street

export class Car {
  constructor(net, terrain, colliders) { this.net = net; this.terrain = terrain; this.col = colliders; this.set('cb150', { wheels: [], len: 2, wid: 0.8 }); this.place(0, 0, 0); }
  set(key, model, p = RIDES[key]) { this.key = key; this.p = p; { const { top: t, acc } = this.p; this.rev = t / (1 - (t * 0.045 + t * t * 0.0012 + 0.25) / acc) ** (1 / 2.2); } /* where the pull runs out, so that drag settles it at exactly `top` */ this.wheels = model.wheels.map((w) => ({ ...w, c: 0, load: 0, spin: 0 })); this.len = model.len; this.wid = model.wid; }
  place(x, z, yaw) {
    Object.assign(this, { x, z, yaw, vx: 0, vz: 0, vy: 0, w: 0, pitch: 0, pv: 0, roll: 0, rv: 0, steer: 0, slip: 0, skid: 0, speed: 0, air: 0, thr: 0, wet: 0, sandy: 0, gear: 1, rpm: 0, impact: 0, ax: 0, al: 0, lean: 0, wob: 0, jolt: 0, held: 0, pool: 0, pit: 0, thump: 0, dusty: 0 });
    this.y = this.net.ground(x, z, 0.5) + 0.02;
  }

  step(dt, inp) {
    const p = this.p, s = Math.sin(this.yaw), c = Math.cos(this.yaw); // forward (s, c), left (c, -s)
    let vf = this.vx * s + this.vz * c, vl = this.vx * c - this.vz * s; const av = Math.abs(vf), sg = vf < -0.2 ? -1 : 1;
    if (inp.hand) { this._stop(dt, inp); if (this.held) return; vf = this.vx * s + this.vz * c; vl = this.vx * c - this.vz * s; } else this.held = 0;
    const reverse = inp.throttle < 0 && vf < 1; const target = inp.steer * p.steer * lerp(1, p.bike ? 0.13 : 0.2, smooth(3, p.bike ? 26 : 34, av));
    this.steer += clamp(target - this.steer, -dt * 3.1, dt * 3.1) * (Math.abs(target) < Math.abs(this.steer) ? 1.5 : 1);

    // suspension: each wheel is a spring on heave, pitch and roll
    let fy = 0, mp = 0, mr = 0, down = 0, gSum = 0, n = this.wheels.length, gf = 0, gr = 0, nf = 0, nr = 0;
    const sp = Math.sin(this.pitch), sr = Math.sin(this.roll);
    for (const w of this.wheels) {
      const wx = this.x + w.x * c + w.z * s, wz = this.z - w.x * s + w.z * c, g = this.net.ground(wx, wz, this.y + 0.3); if (w.g !== undefined && av > 2.5) { const dg = g - w.g; if (dg < -0.012) { this.jolt = Math.max(this.jolt, Math.min(1, -dg * av * 0.95)); this.pit = Math.min(1.4, (this.pit ?? 0) - dg * 6); } else if (dg > 0.008 && this.pit > 0.05) { const kick = Math.min(1, this.pit) * Math.min(1, av / 16); this.vy += kick * (p.bike ? 1.15 : 0.7); this.jolt = Math.max(this.jolt, kick * 0.8); const slow = 1 - 0.13 * kick; this.vx *= slow; this.vz *= slow; vf *= slow; const side = (Math.random() - 0.5) * kick; if (p.bike) { this.w += side * 2.6; this.wob = Math.min(1, this.wob + kick * 0.75); } else this.rv += side * 2.2; this.pit = 0; this.thump = kick; } } w.g = g;
      const hy = this.y - sp * w.z + sr * w.x, comp = g - hy + 0.09, vel = this.vy - this.pv * w.z + this.rv * w.x;
      let f = 0; if (comp > 0) { f = (p.k * comp + (comp > 0.24 ? (comp - 0.24) * 500 : 0) - p.d * vel) / n; if (f < 0) f = 0; down++; } w.c = clamp(comp - 0.09, -0.13, 0.17); w.load = f;
      fy += f; mp -= f * w.z; mr += f * w.x; gSum += g; if (w.z > 0) { gf += g; nf++; } else { gr += g; nr++; }
      w.spin += (vf / w.r) * dt * (inp.hand && w.z < 0 ? 0.1 : 1);
    }
    const contact = down / n; this.air = contact ? 0 : this.air + dt; const base = p.k * 0.09;
    // geometry-neutral ride height: offset gravity by the static spring load
    this.vy += (fy - base - (contact ? 0 : G - base)) * dt * (contact ? 1 : 1); if (contact && this.vy > 0 && fy < base) this.vy -= (G - base) * dt * 0.3;
    const iz = (this.len * this.len) / 9, ix = (this.wid * this.wid) / 3.2;
    this.pv += (mp / iz - this.ax * 0.24 * p.lean / Math.max(1, iz * 0.45)) * dt; this.rv += (mr / ix + this.al * 0.34 * p.lean / Math.max(0.5, ix)) * dt; this.pv *= 1 - dt * 1.6; this.rv *= 1 - dt * 2.2;
    if (!contact) { this.pv *= 1 - dt * 1.5; this.rv += -this.roll * 9 * dt; this.pv += -this.pitch * 5 * dt; }
    this.y += this.vy * dt; this.pitch = clamp(this.pitch + this.pv * dt, -0.6, 0.6); this.roll = clamp(this.roll + this.rv * dt, -0.34, 0.34);
    const mean = gSum / n; if (this.y < mean - 0.16) { this.y = mean - 0.16; if (this.vy < 0) { this.impact = Math.max(this.impact, -this.vy * 0.4); this.vy *= -0.15; } }

    // surface
    const shore = this.terrain.shore(this.x, this.z), onSand = mean < -0.02 || (this.z > 860 && shore < 104 && shore > -20 && this.net.query(this.x, this.z, true).e > 1); this.sandy = damp(this.sandy, onSand ? 1 : 0, 6, dt); this.wet = clamp((SEA + 0.12 - this.y) / 0.9, 0, 1);
    const mu = p.grip * lerp(1, p.sand, this.sandy) * (1 - this.wet * 0.4) * (1 - (this.rainy ?? 0) * 0.15) * (1 - 0.24 * (this.dusty ?? 0) * (1 - (this.rainy ?? 0))) * contact;

    // longitudinal
    let fx = 0; const top = this.rev * lerp(1, 0.55 + p.sand * 0.35, this.sandy);
    if (inp.throttle > 0) fx = vf < -0.5 ? p.brake : p.acc * inp.throttle * Math.max(0, 1 - (Math.max(vf, 0) / top) ** 2.2) * (vf < 7 ? 1.12 : 1); else if (inp.throttle < 0) fx = reverse ? -Math.min(p.acc, 4) * 0.7 * Math.max(0, 1 + vf / p.back) : -p.brake * -inp.throttle;
    if (inp.hand) fx = 0; fx = clamp(fx, -mu * 1.25, mu);
    fx -= vf * 0.045 + vf * av * 0.0012 + Math.sign(vf) * Math.min(av, 1) * (0.25 + this.sandy * 1.3 * (1.3 - p.sand)); fx -= this.wet * vf * 1.7 + this.pool * vf * 3.4 * contact;
    if (nf && nr) fx -= G * clamp((gf / nf - gr / nr) / (p.a + p.b), -0.5, 0.5) * contact;

    // lateral: linear tyres with a friction limit front and rear
    const u = Math.max(av, 2.4), C = 72, sf = Math.atan2(vl + this.w * p.a, u) - this.steer * sg, sl = Math.atan2(vl - this.w * p.b, u); const rearMu = mu * p.rear * (1 - 0.18 * Math.max(0, inp.throttle) * smooth(3, 12, av) * smooth(0.35, 0.6, Math.abs(this.steer) / p.steer));
    const L = p.a + p.b, wf = p.b / L, wr = p.a / L; const Ff = clamp(-C * sf * wf * contact, -mu * wf, mu * wf), Fr = clamp(-C * sl * wr * contact, -rearMu * wr, rearMu * wr), fl = Ff * Math.cos(this.steer) + Fr;
    const kz = L * L * 0.27; this.w += ((Ff * p.a - Fr * p.b) / kz) * dt; this.w -= this.w * dt * (contact ? 0.6 : 0.1);
    // slow speeds follow the steering geometry exactly
    const slow = 1 - smooth(2, 6, av); if (slow > 0 && contact) { const wk = (vf * Math.tan(this.steer)) / L; this.w = lerp(this.w, wk, clamp(slow * dt * 18, 0, 1)); vl = lerp(vl, wk * p.b * 0.5, clamp(slow * dt * 14, 0, 1)); }
    this.ax = damp(this.ax, fx, 14, dt); this.al = damp(this.al, fl, 14, dt);
    vf += (fx + this.w * vl * 0) * dt; vl += fl * dt; if (av < 0.25 && !inp.throttle) vf *= 1 - dt * 6;
    this.vx = vf * s + vl * c; this.vz = vf * c - vl * s; this.x += this.vx * dt; this.z += this.vz * dt; this.yaw = wrapAngle(this.yaw + this.w * dt);
    this.slip = Math.max(Math.abs(sl), Math.abs(sf) * 0.8) * smooth(3, 7, av); this.skid = contact * clamp((this.slip - 0.13) * 5, 0, 1) + (inp.hand && av > 4 ? 0.35 * contact : 0); this.speed = vf; this.thr = inp.throttle;
    this._walls(dt); this._limits(dt); this._gears(dt);
    if (p.bike) { this.roll = 0; this.rv = 0; const hold = av < 0.7 ? 0.075 : 0; this.lean = damp(this.lean, hold ? -hold : -Math.atan2(this.w * vf * 1.08, G) * smooth(1, 5, av), 8.5, dt); this.wob *= Math.exp(-dt * 1.7); }
  }
  /** Space bar: everything stops, now. No creeping forwards or backwards while it is held. */
  _stop(dt) {
    const v = Math.hypot(this.vx, this.vz), k = v > 0.25 ? Math.max(0, v - 58 * dt) / v : 0; this.vx *= k; this.vz *= k; this.w *= Math.exp(-dt * 16); this.skid = this.air ? 0 : smooth(1.5, 9, v); this.ax = damp(this.ax, v > 0.5 ? -15 : 0, 12, dt); if (k === 0) { this.vx = this.vz = this.w = 0; this.speed = 0; this.held = 1; this.thr = 0; this.al = 0; this.steer = damp(this.steer, 0, 3, dt); this.pitch = damp(this.pitch, 0, 9, dt); this.pv = 0; this.y = damp(this.y, this.net.ground(this.x, this.z, this.y + 0.3), 12, dt); this.vy = 0; if (this.p.bike) this.lean = damp(this.lean, -0.075, 7, dt); this._walls(dt); this._gears(dt); }
  }

  _gears(dt) {
    const v = Math.abs(this.speed), top = this.p.top, N = 5, marks = [0, 0.16, 0.33, 0.54, 0.77, 1.1]; let g = this.gear; const g0 = g; if (g < N && v > top * marks[g] * 1.04) g++; else if (g > 1 && v < top * marks[g - 1] * 0.82) g--; this.gear = g; if (g !== g0) this.shift = 1; this.shift = Math.max(0, (this.shift ?? 0) - dt * 5);
    const lo = g > 1 ? marks[g - 1] * 0.6 : 0, hi = marks[g] * 1.05, r = clamp((v / top - lo) / (hi - lo), 0, 1); this.rpm = damp(this.rpm, clamp(0.16 + r * 0.8 + Math.max(0, this.thr) * 0.08 + (this.air > 0.15 ? 0.2 : 0), 0, 1), 9, dt);
  }

  /** Push the car out of a contact and take the momentum along the normal. */
  contact(px, pz, nx, nz, depth, bounce = 0.18, mass = 1e9, ovx = 0, ovz = 0) {
    const share = mass > 1e8 ? 1 : mass / (mass + this.p.mass); this.x += nx * depth * share; this.z += nz * depth * share;
    const rx = px - this.x, rz = pz - this.z, vx = this.vx + this.w * rz - ovx, vz = this.vz - this.w * rx - ovz, vn = vx * nx + vz * nz; if (vn >= 0) return 0;
    const kz = this.len * this.len * 0.16, rn = rz * nx - rx * nz, j = (-(1 + bounce) * vn / (1 + (rn * rn) / kz)) * share; this.vx += nx * j; this.vz += nz * j; this.w += (rn * j) / kz * 0.8;
    const tx = -nz, tz = nx, vt = vx * tx + vz * tz, jt = clamp(-vt * 0.25, -j * 0.3, j * 0.3); this.vx += tx * jt; this.vz += tz * jt; this.impact = Math.max(this.impact, -vn); return -vn;
  }
  circles() { const r = this.p.bike ? 0.36 : this.wid / 2, n = 3, out = this._c ?? (this._c = []); out.length = 0; const s = Math.sin(this.yaw), c = Math.cos(this.yaw), h = this.len / 2 - r; for (let i = 0; i < n; i++) { const t = -h + (2 * h * i) / (n - 1); out.push({ x: this.x + s * t, z: this.z + c * t, r }); } return out; }

  _walls() {
    const y = this.y;
    for (const q of this.circles()) {
      this.col.each(q.x, q.z, q.r + 0.1, (o) => {
        if (y > o.top - 0.35 || y < o.y0 - 0.1) return; const dx = q.x - o.x, dz = q.z - o.z;
        if (o.r) { const d = Math.hypot(dx, dz), pen = o.r + q.r - d; if (pen > 0) { const nx = dx / (d || 1), nz = dz / (d || 1); this.contact(q.x - nx * q.r, q.z - nz * q.r, nx, nz, pen); } return; }
        const lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c, cx = clamp(lx, -o.hw, o.hw), cz = clamp(lz, -o.hd, o.hd); let ex = lx - cx, ez = lz - cz, d = Math.hypot(ex, ez), pen;
        if (d > 1e-4) { pen = q.r - d; if (pen <= 0) return; ex /= d; ez /= d; } else { const px = o.hw - Math.abs(lx), pz = o.hd - Math.abs(lz); if (px < pz) { ex = Math.sign(lx) || 1; ez = 0; pen = px + q.r; } else { ex = 0; ez = Math.sign(lz) || 1; pen = pz + q.r; } }
        const nx = ex * o.c + ez * o.s, nz = -ex * o.s + ez * o.c; this.contact(q.x - nx * q.r, q.z - nz * q.r, nx, nz, pen);
      });
      // flyover parapets from above, retaining walls from below
      const f = this.net.flyAt(q.x, q.z); if (f && f.h > 0.35) { const w = f.road.hw, al = Math.abs(f.lat), sg = Math.sign(f.lat) || 1, i = f.i, nx = f.road.tz[i] * sg, nz = -f.road.tx[i] * sg;
        if (y > f.h - 1.7) { if (al > w - q.r && al < w + 1.5) this.contact(q.x + nx * q.r, q.z + nz * q.r, -nx, -nz, al - (w - q.r)); } else if (f.h < 4.4 && al < w + 0.4 + q.r) this.contact(q.x - nx * q.r, q.z - nz * q.r, nx, nz, Math.min(0.6, w + 0.4 + q.r - al)); }
    }
  }
  _limits(dt) {
    const B = BOUNDS, e = B.W - 12, E = B.E ?? { x: 0, z0: 1e9, z1: -1e9 }, east = this.x > e - 40 && this.z > E.z0 - 8 && this.z < E.z1 + 8, arm = this.x > B.armX + 12, n = -(arm ? B.N : B.W) + 12, push = (k, over) => { this[k] -= over * 3 * dt + this[k] * dt; }; this.edge = (east ? this.x > E.x - 37 : Math.abs(this.x) > e - 25) || this.z > e - 25 || this.z < n + 25; if (east) { if (this.x > E.x - 12) push('vx', this.x - E.x + 12); if (this.x > e) { if (this.z < E.z0 + 8) push('vz', this.z - E.z0 - 8); if (this.z > E.z1 - 8) push('vz', this.z - E.z1 + 8); } } else if (Math.abs(this.x) > e) push('vx', this.x - Math.sign(this.x) * e); if (this.z > e) push('vz', this.z - e); if (this.z < n) { if (!arm && this.z < -B.W - 6) push('vx', this.x - B.armX - 12); else push('vz', this.z - n); }
    const d = this.terrain.shore(this.x, this.z); this.sunk = d < -14 && this.y < SEA - 0.55;
  }
}
