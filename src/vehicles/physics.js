import { clamp, damp, lerp, smooth, wrapAngle } from '../util.js';
import { LIMIT, SEA } from '../city.js';

const G = 9.8;
export const RIDES = {
  rickshaw: { label: 'Rickshaw', color: '#0f8f86', top: 26, acc: 5.4, brake: 11, grip: 9.2, rear: 0.97, steer: 0.62, a: 1.1, b: 0.8, track: 0.56, k: 95, d: 11, mass: 0.6, sand: 0.72, voice: 'rickshaw', horn: 'beep', lean: 1.1 },
  hatch: { label: 'Little hatchback', color: '#d8322a', top: 36, acc: 6.4, brake: 13, grip: 10.5, rear: 1.0, steer: 0.56, a: 1.1, b: 1.1, track: 0.66, k: 90, d: 12, mass: 1, sand: 0.66, voice: 'car', horn: 'car', lean: 1 },
  pickup: { label: '4x4 pickup', color: '#22333b', top: 41, acc: 7.6, brake: 13, grip: 10.8, rear: 1.0, steer: 0.54, a: 1.62, b: 1.6, track: 0.84, k: 62, d: 9, mass: 1.7, sand: 0.94, voice: 'diesel', horn: 'car', lean: 1.15 },
  bus: { label: 'W-11 minibus', color: '#c4141f', top: 30, acc: 4.6, brake: 9.5, grip: 8.8, rear: 1.05, steer: 0.52, a: 2.3, b: 2.2, track: 1, k: 58, d: 8.5, mass: 4, sand: 0.7, voice: 'bus', horn: 'musical', lean: 1.5 },
};
export const RIDE_ORDER = ['rickshaw', 'hatch', 'pickup', 'bus'];

export class Car {
  constructor(net, terrain, colliders) { this.net = net; this.terrain = terrain; this.col = colliders; this.set('rickshaw', { wheels: [], len: 3, wid: 1.4 }); this.place(0, 0, 0); this.hits = []; }
  set(key, model) { this.key = key; this.p = RIDES[key]; this.wheels = model.wheels.map((w) => ({ ...w, c: 0, load: 0, spin: 0 })); this.len = model.len; this.wid = model.wid; }
  place(x, z, yaw) {
    Object.assign(this, { x, z, yaw, vx: 0, vz: 0, vy: 0, w: 0, pitch: 0, pv: 0, roll: 0, rv: 0, steer: 0, slip: 0, skid: 0, speed: 0, air: 0, thr: 0, wet: 0, sandy: 0, gear: 1, rpm: 0, impact: 0, ax: 0, al: 0 });
    this.y = this.net.ground(x, z, 0.5) + 0.02;
  }

  step(dt, inp) {
    const p = this.p, s = Math.sin(this.yaw), c = Math.cos(this.yaw); // forward (s, c), left (c, -s)
    let vf = this.vx * s + this.vz * c, vl = this.vx * c - this.vz * s; const av = Math.abs(vf), sg = vf < -0.2 ? -1 : 1;
    const reverse = inp.throttle < 0 && vf < 1; const target = inp.steer * p.steer * lerp(1, 0.2, smooth(4, 34, av));
    this.steer += clamp(target - this.steer, -dt * 3.1, dt * 3.1) * (Math.abs(target) < Math.abs(this.steer) ? 1.5 : 1);

    // suspension: each wheel is a spring on heave, pitch and roll
    let fy = 0, mp = 0, mr = 0, down = 0, gSum = 0, n = this.wheels.length, gf = 0, gr = 0, nf = 0, nr = 0;
    const sp = Math.sin(this.pitch), sr = Math.sin(this.roll);
    for (const w of this.wheels) {
      const wx = this.x + w.x * c + w.z * s, wz = this.z - w.x * s + w.z * c, g = this.net.ground(wx, wz, this.y + 0.3); w.g = g;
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
    const mu = p.grip * lerp(1, p.sand, this.sandy) * (1 - this.wet * 0.4) * contact;

    // longitudinal
    let fx = 0; const top = p.top * lerp(1, 0.55 + p.sand * 0.35, this.sandy);
    if (inp.throttle > 0) fx = vf < -0.5 ? p.brake : p.acc * inp.throttle * Math.max(0, 1 - (Math.max(vf, 0) / top) ** 2.2) * (vf < 7 ? 1.12 : 1); else if (inp.throttle < 0) fx = reverse ? -p.acc * 0.62 * Math.max(0, 1 + vf / 8) : -p.brake * -inp.throttle;
    if (inp.hand) fx -= Math.sign(vf) * Math.min(av * 4, 6.5); fx = clamp(fx, -mu, mu);
    fx -= vf * 0.045 + vf * av * 0.0012 + Math.sign(vf) * Math.min(av, 1) * (0.25 + this.sandy * 1.3 * (1.3 - p.sand)); fx -= this.wet * vf * 1.7;
    if (nf && nr) fx -= G * clamp((gf / nf - gr / nr) / (p.a + p.b), -0.5, 0.5) * contact;

    // lateral: linear tyres with a friction limit front and rear
    const u = Math.max(av, 2.4), C = 72, sf = Math.atan2(vl + this.w * p.a, u) - this.steer * sg, sl = Math.atan2(vl - this.w * p.b, u); const rearMu = mu * p.rear * (inp.hand ? 0.42 : 1) * (1 - 0.18 * Math.max(0, inp.throttle) * smooth(3, 12, av) * smooth(0.35, 0.6, Math.abs(this.steer) / p.steer));
    const L = p.a + p.b, wf = p.b / L, wr = p.a / L; const Ff = clamp(-C * sf * wf * contact, -mu * wf, mu * wf), Fr = clamp(-C * sl * wr * contact, -rearMu * wr, rearMu * wr), fl = Ff * Math.cos(this.steer) + Fr;
    const kz = L * L * 0.27; this.w += ((Ff * p.a - Fr * p.b) / kz) * dt; this.w -= this.w * dt * (contact ? 0.6 : 0.1);
    // slow speeds follow the steering geometry exactly
    const slow = 1 - smooth(2, 6, av); if (slow > 0 && contact) { const wk = (vf * Math.tan(this.steer)) / L; this.w = lerp(this.w, wk, clamp(slow * dt * 18, 0, 1)); vl = lerp(vl, wk * p.b * 0.5, clamp(slow * dt * 14, 0, 1)); }
    this.ax = damp(this.ax, fx, 14, dt); this.al = damp(this.al, fl, 14, dt);
    vf += (fx + this.w * vl * 0) * dt; vl += fl * dt; if (av < 0.25 && !inp.throttle) vf *= 1 - dt * 6;
    this.vx = vf * s + vl * c; this.vz = vf * c - vl * s; this.x += this.vx * dt; this.z += this.vz * dt; this.yaw = wrapAngle(this.yaw + this.w * dt);
    this.slip = Math.max(Math.abs(sl), Math.abs(sf) * 0.8) * smooth(3, 7, av); this.skid = contact * clamp((this.slip - 0.13) * 5, 0, 1) + (inp.hand && av > 4 ? 0.35 * contact : 0); this.speed = vf; this.thr = inp.throttle;
    this._walls(dt); this._limits(dt); this._gears(dt);
  }

  _gears(dt) {
    const v = Math.abs(this.speed), top = this.p.top, N = this.key === 'rickshaw' ? 4 : 5, marks = [0, 0.16, 0.33, 0.54, 0.77, 1.1]; let g = this.gear; if (g < N && v > top * marks[g] * 1.04) g++; else if (g > 1 && v < top * marks[g - 1] * 0.82) g--; this.gear = g;
    const lo = g > 1 ? marks[g - 1] * 0.6 : 0, hi = marks[g] * 1.05, r = clamp((v / top - lo) / (hi - lo), 0, 1); this.rpm = damp(this.rpm, clamp(0.16 + r * 0.8 + Math.max(0, this.thr) * 0.08 + (this.air > 0.15 ? 0.2 : 0), 0, 1), 9, dt);
  }

  /** Push the car out of a contact and take the momentum along the normal. */
  contact(px, pz, nx, nz, depth, bounce = 0.18, mass = 1e9, ovx = 0, ovz = 0) {
    const share = mass > 1e8 ? 1 : mass / (mass + this.p.mass); this.x += nx * depth * share; this.z += nz * depth * share;
    const rx = px - this.x, rz = pz - this.z, vx = this.vx + this.w * rz - ovx, vz = this.vz - this.w * rx - ovz, vn = vx * nx + vz * nz; if (vn >= 0) return 0;
    const kz = this.len * this.len * 0.16, rn = rz * nx - rx * nz, j = (-(1 + bounce) * vn / (1 + (rn * rn) / kz)) * share; this.vx += nx * j; this.vz += nz * j; this.w += (rn * j) / kz * 0.8;
    const tx = -nz, tz = nx, vt = vx * tx + vz * tz, jt = clamp(-vt * 0.25, -j * 0.3, j * 0.3); this.vx += tx * jt; this.vz += tz * jt; this.impact = Math.max(this.impact, -vn); return -vn;
  }
  circles() { const r = this.wid / 2, n = this.len > 5 ? 4 : 3, out = this._c ?? (this._c = []); out.length = 0; const s = Math.sin(this.yaw), c = Math.cos(this.yaw), h = this.len / 2 - r; for (let i = 0; i < n; i++) { const t = -h + (2 * h * i) / (n - 1); out.push({ x: this.x + s * t, z: this.z + c * t, r }); } return out; }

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
    const e = LIMIT - 12; this.edge = Math.abs(this.x) > e - 25 || Math.abs(this.z) > e - 25; if (Math.abs(this.x) > e) { this.vx -= Math.sign(this.x) * (Math.abs(this.x) - e) * 3 * dt + this.vx * dt; } if (Math.abs(this.z) > e) { this.vz -= Math.sign(this.z) * (Math.abs(this.z) - e) * 3 * dt + this.vz * dt; }
    const d = this.terrain.shore(this.x, this.z); this.sunk = d < -14 && this.y < SEA - 0.55;
  }
}
