import { clamp, damp, lerp, smooth, wrapAngle } from '../util.js';
import { SEA } from '../city.js'; import { BOUNDS } from '../places.js';

const G = 9.8;
/** `top` is the speed each one really reaches on the flat, in m/s; engine size sets both that and how hard it pulls. */
const bike = (brand, label, cc, kmh, acc, o = {}) => ({ brand, label, short: label, cc: `${cc} cc`, bike: true, color: '#b01016', top: kmh / 3.6, acc, back: 1.9, brake: 11.5, grip: 10.8, rear: 1.16, steer: 0.64, a: 0.63, b: 0.62, k: 105, d: 12.4, mass: 0.38, sand: 0.7, voice: 'single', tone: 1, horn: 'bike', lean: 0.8, ...o });
const auto = (brand, label, cc, kmh, acc, wb, o = {}) => ({ brand, label, short: label, cc: typeof cc === 'number' ? `${cc} cc` : cc, top: kmh / 3.6, acc, back: 9, brake: 13.6, grip: 11.4, rear: 1.04, steer: 0.55, a: wb / 2 + 0.05, b: wb / 2 - 0.05, k: 82, d: 11.5, mass: 1.25, sand: 0.62, voice: 'four', tone: 1, horn: 'car', lean: 0.95, ...o });
const small = { steer: 0.6, k: 88, d: 12, mass: 0.95, lean: 0.9, brake: 13.2 }, tall = { grip: 10.6, k: 78, d: 11, mass: 1.6, sand: 0.74, lean: 1.2, steer: 0.54 }, truck = { grip: 10.2, k: 76, d: 10.6, mass: 2, sand: 0.84, lean: 1.3, steer: 0.52, brake: 12.6, tone: 0.72, drive: 'rear' }, ev = { voice: 'electric', tone: 1 };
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
  atto3: auto('byd', 'Atto 3', 'Electric', 160, 7.2, 2.72, { ...tall, ...ev, mass: 1.7, grip: 11.2 }), seal: auto('byd', 'Seal', 'Electric', 180, 9.6, 2.92, { ...ev, drive: 'rear', mass: 2, grip: 12.2, brake: 14.4 }), shark6: auto('byd', 'Shark 6', 'Plug-in hybrid', 160, 8.4, 3.26, { ...truck, ...ev, drive: 'all', mass: 2.6 }),
  jolion: auto('haval', 'Jolion', 1497, 180, 6.4, 2.7, { ...tall, mass: 1.4 }), h6: auto('haval', 'H6', 1499, 190, 7.4, 2.738, tall),
};
export const RIDE_ORDER = ['cd70', ...Object.keys(RIDES).filter((k) => k !== 'cd70')]; // the CD 70 leads, as it does on the street

export class Car {
  constructor(net, terrain, colliders) { this.net = net; this.terrain = terrain; this.col = colliders; this.set('cb150', { wheels: [], len: 2, wid: 0.8 }); this.place(0, 0, 0); }
  set(key, model, p = RIDES[key]) { this.key = key; this.p = p; { const { top: t, acc } = this.p; this.rev = t / (1 - (t * 0.045 + t * t * 0.0012 + 0.25) / acc) ** (1 / 2.2); } /* where the pull runs out, so that drag settles it at exactly `top` */ this.wheels = model.wheels.map((w) => ({ ...w, c: 0, load: 0, spin: 0 })); this.len = model.len; this.wid = model.wid; }
  place(x, z, yaw) {
    Object.assign(this, { x, z, yaw, vx: 0, vz: 0, vy: 0, w: 0, pitch: 0, pv: 0, roll: 0, rv: 0, steer: 0, slip: 0, skid: 0, speed: 0, air: 0, thr: 0, wet: 0, sandy: 0, gear: 1, rpm: 0, impact: 0, ax: 0, al: 0, lean: 0, wob: 0, jolt: 0, held: 0, pool: 0, pit: 0, thump: 0, dusty: 0, ped: 0, rest: 0, grab: 0, steerN: 0, fall: 0, fv: 0, was: undefined, shift: 0 }); for (const w of this.wheels ?? []) w.g = w.soft = undefined;
    this.y = this.net.ground(x, z, 0.5) + 0.02;
  }

  /** One slice of time: surface, suspension, then either the two-wheeled or the four-wheeled model. inp: steer and throttle from -1 to 1, hand = everything stops. */
  step(dt, inp) {
    const p = this.p, s = Math.sin(this.yaw), c = Math.cos(this.yaw); // forward (s, c), left (c, -s)
    let vf = this.vx * s + this.vz * c, vl = this.vx * c - this.vz * s; const av = Math.abs(vf), sg = vf < -0.2 ? -1 : 1;
    // pedals move quickly, not instantly: no jerk, and the first touch of the brake is gentle
    const want = inp.hand ? 0 : inp.throttle; this.ped = this.ped === undefined ? 0 : this.ped; { const rate = want === 0 ? 11 : Math.sign(want) !== Math.sign(this.ped || want) ? 16 : want > 0 ? 5.5 : 7.5; this.ped += clamp(want - this.ped, -rate * dt, rate * dt); } const pedal = this.ped;
    // pulling back brakes first; going backwards needs a moment at rest
    if (want < 0 && vf < 0.5) this.rest = Math.min(1, this.rest + dt * (vf < -0.3 ? 9 : 4.2)); else if (want >= 0) this.rest = 0; const reverse = want < 0 && vf < 0.5 && this.rest >= 1;
    const gr = this._ride(dt, av, s, c), contact = gr.contact;

    // surface
    const shore = this.terrain.shore(this.x, this.z), onSand = gr.mean < -0.02 || (this.z > 860 && shore < 104 && shore > -20 && this.net.query(this.x, this.z, true).e > 1); this.sandy = damp(this.sandy, onSand ? 1 : 0, 6, dt); this.wet = clamp((SEA + 0.12 - this.y) / 0.9, 0, 1);
    const rain = this.rainy ?? 0, mu = p.grip * lerp(1, p.sand, this.sandy) * (1 - this.wet * 0.4) * (1 - rain * 0.15) * (1 - 0.24 * (this.dusty ?? 0) * (1 - rain)) * contact;

    // what the engine and brakes ask for
    const top = this.rev * lerp(1, 0.55 + p.sand * 0.35, this.sandy), L = p.a + p.b; let drive = 0, brake = 0;
    if (inp.hand) brake = Math.min(34, 10 + (this.grab = Math.min(1, (this.grab ?? 0) + dt * 9)) * 26); else { this.grab = 0; if (pedal > 0) { if (vf < -0.5) brake = p.brake * pedal; else drive = p.acc * pedal * Math.max(0, 1 - (Math.max(vf, 0) / top) ** 2.2) * (vf < 7 ? 1.12 : 1) * (1 - 0.5 * (this.shift ?? 0) * (p.voice === 'electric' ? 0 : 1)); } else if (pedal < 0) { if (reverse) drive = Math.min(p.acc, 4) * 0.7 * Math.min(0, pedal * (1 + vf / p.back)); else if (vf > 0.05) brake = p.brake * -pedal; } }
    // rolling, air, water, sand and slope
    let drag = vf * 0.045 + vf * av * 0.0012 + Math.sign(vf) * Math.min(av, 1) * (0.25 + this.sandy * 1.3 * (1.3 - p.sand)) + this.wet * vf * 1.7 + this.pool * vf * 3.4 * contact; if (!contact) drag *= 0.2; drag += G * clamp(gr.slope, -0.5, 0.5) * contact;

    const k = { dt, inp, vf, vl, av, sg, mu, drive: drive * contact, brake: brake * contact, drag, L, contact, pedal }; if (p.bike) this._two(k); else this._four(k); vf = k.vf; vl = k.vl;
    // brakes never push you backwards, and a standing vehicle stands still
    if (brake > 0 && Math.sign(k.vf) !== Math.sign(k.v0) && Math.abs(k.v0) < 3) vf = 0; if (Math.abs(vf) < 0.25 && !want) { vf *= Math.max(0, 1 - dt * 8); vl *= Math.max(0, 1 - dt * 12); }
    this.held = inp.hand && Math.abs(vf) < 0.35 && Math.abs(vl) < 0.4 ? 1 : 0; if (this.held) { vf = vl = 0; this.w *= Math.exp(-dt * 20); }

    const s2 = Math.sin(this.yaw), c2 = Math.cos(this.yaw); this.vx = vf * s2 + vl * c2; this.vz = vf * c2 - vl * s2; this.x += this.vx * dt; this.z += this.vz * dt; this.speed = vf; this.thr = inp.hand ? 0 : want;
    for (const w of this.wheels) w.spin += (vf / w.r) * dt * (inp.hand && w.z < 0 && av > 2 ? 0.08 : 1);
    this.skid = contact * clamp((this.slip - 0.15) * 4.2, 0, 1) + (inp.hand && av > 3 ? 0.55 * contact * smooth(3, 10, av) : 0) + (brake > mu * 0.97 && !inp.hand && av > 7 ? 0.16 : 0);
    this._walls(dt); this._limits(dt); this._gears(dt); if (p.bike) this.wob *= Math.exp(-dt * 2.4);
  }

  /** Bikes turn by leaning: the handlebar asks for a lean, the bike falls into it, and the lean is what bends the path. */
  _two(k) {
    const { dt, inp, av, sg, mu, L, contact } = k, p = this.p; let { vf, vl } = k; k.v0 = vf;
    const brake = Math.min(k.brake, inp.hand ? 40 : mu * 0.96), used = clamp(brake / (mu + 1e-3), 0, 1), room = Math.sqrt(1 - 0.72 * Math.min(1, used) ** 2); // braking leaves less for turning
    const tight = p.steer * 0.92, aMax = Math.max(0.5, mu * 0.9 * room), ask = inp.steer, geo = (Math.abs(Math.tan(tight * ask)) * av * av) / L, a = Math.sign(ask) * Math.min(geo, Math.abs(ask) * aMax) * smooth(0, 1.2, av);
    const phi = Math.atan(a / G), quick = (p.mass < 0.36 ? 12 : p.mass < 0.41 ? 11.2 : 10.4) * lerp(1, 0.8, smooth(8, 32, av)) * (Math.abs(phi) < Math.abs(this.fall) ? 1.12 : 1); this.fv += ((phi - this.fall) * quick * quick - 2 * 0.92 * quick * this.fv) * dt; this.fall = clamp(this.fall + this.fv * dt, -0.92, 0.92); if (!contact) this.fv *= 1 - dt * 2;
    // path: by steering angle at walking pace, by lean above it
    const slow = 1 - smooth(1.8, 4.6, av); this.steerN = damp(this.steerN, ask, 9, dt); const wGeo = (vf * Math.tan(this.steerN * tight)) / L, wLean = (G * Math.tan(this.fall)) / Math.max(av, 2.2) * sg, wish = lerp(wLean, wGeo, slow) * (contact ? 1 : 0.15);
    this.w = damp(this.w, wish, lerp(26, 15, smooth(3, 20, av)), dt); this.yaw = wrapAngle(this.yaw + this.w * dt);
    // knocks and a locked back wheel push it sideways; the tyres bring it back
    if (inp.hand && av > 5) { const out = -Math.sign(this.fall) * Math.abs(this.fall) * 5.5; vl += out * dt * smooth(5, 14, av) * 3; } const back = clamp(-vl * 13, -mu, mu); vl += back * dt;
    let fx = clamp(k.drive, -mu * 0.95, mu * 0.95) - Math.sign(vf) * brake - k.drag - Math.sign(vf) * Math.abs(this.w * vf) * 0.05; vf += fx * dt;
    this.al = damp(this.al, this.w * vf, 14, dt); this.ax = damp(this.ax, fx, 16, dt); this.slip = Math.abs(Math.atan2(vl, Math.max(av, 3))) * 1.4; this.steer = damp(this.steer, clamp(Math.atan((this.w * L) / Math.max(av, 1.2)) * sg * (av < 1.2 ? 0 : 1) + (av < 1.2 ? this.steerN * tight : 0) - this.fv * 0.05 * smooth(3, 9, av), -p.steer, p.steer), 18, dt);
    this.lean = damp(this.lean, av < 0.7 ? -0.075 : -this.fall, av < 0.7 ? 7 : 30, dt); if (av < 0.7) { this.fall *= Math.exp(-dt * 6); this.fv *= Math.exp(-dt * 9); } this.roll = 0; this.rv = 0; k.vf = vf; k.vl = vl;
  }

  /** Cars: front and rear tyres that share their grip between turning, pulling and braking, with the weight moving between them. */
  _four(k) {
    const { dt, inp, av, sg, mu, L, contact } = k, p = this.p; let { vf, vl } = k; k.v0 = vf; const drag = k.drag, fwd = p.drive !== 'rear' && p.drive !== 'all', all = p.drive === 'all';
    // steering: full lock for parking, and at speed only as much as the tyres can use
    const rate = lerp(5.2, 3.5, smooth(4, 28, av)), to = inp.steer; this.steerN += clamp(to - this.steerN, -dt * rate * (Math.abs(to) < Math.abs(this.steerN) || to * this.steerN < 0 ? 1.7 : 1), dt * rate * (Math.abs(to) < Math.abs(this.steerN) || to * this.steerN < 0 ? 1.7 : 1));
    const aim = Math.atan((L * mu * 0.93) / Math.max(av * av, 1)) + 0.03, max = Math.min(p.steer, aim), beta = av > 4 ? Math.atan2(vl, av) : 0, slide = Math.sign(beta) * Math.max(0, Math.abs(beta) - 0.07); const d = (this.steer = clamp(this.steerN * max + clamp(slide * 0.85, -0.45, 0.45), -p.steer, p.steer)); // hands follow a slide by themselves
    // weight on each axle
    const h = 0.5 * (p.lean ?? 1), shift = clamp((-this.ax * h) / (L * G), -0.22, 0.22), wf = clamp(p.b / L + shift, 0.2, 0.85), wr = 1 - wf, Mf = mu * wf, Mr = mu * (p.rear ?? 1.04) * wr;
    // along: brakes with anti-lock, drive with a little wheelspin allowed
    let Ff = 0, Fr = 0; if (k.drive) { const f = fwd ? 1 : all ? 0.45 : 0; Ff = clamp(k.drive * f, -Mf * 0.96, Mf * 0.96); Fr = clamp(k.drive * (1 - f), -Mr * 0.98, Mr * 0.98); if (fwd) Ff = clamp(k.drive, -Mf * 1.7, Mf * 1.7); } const B = inp.hand ? k.brake : Math.min(k.brake, mu * 0.98); if (B) { Ff -= sg * B * wf; Fr -= sg * B * wr; }
    // across: what is left of each tyre, strongest at about seven degrees of slip
    const u = Math.max(av, 2.6), sf = Math.atan2(vl + this.w * p.a, u) - d * sg, sl = Math.atan2(vl - this.w * p.b, u), curve = (x) => Math.sin(1.42 * Math.atan(11.5 * x)), left = (F, M) => Math.sqrt(Math.max(0.24, 1 - Math.min(1, Math.abs(F) / (M + 1e-3)) ** 2)); const Yf = -curve(sf) * Mf * left(Ff, Mf), Yr = -curve(sl) * Mr * left(inp.hand ? Mr * 0.72 : Fr, Mr), ca = Math.cos(d), sa = Math.sin(d);
    const fx = Ff * ca - Yf * sa * 0.75 * sg + Fr - drag, fy = Yf * ca + Yr, kz = L * L * 0.3; this.w += ((Yf * ca * p.a - Yr * p.b) / kz) * dt; this.w *= 1 - dt * (contact ? 1.1 : 0.1);
    const was = this.yaw; vf += fx * dt; vl += fy * dt;
    // parking speeds follow the wheels exactly
    const slow = 1 - smooth(1.6, 5, av); if (slow > 0 && contact) { const wk = (vf * Math.tan(d)) / L; this.w = lerp(this.w, wk, clamp(slow * dt * 22, 0, 1)); vl = lerp(vl, wk * p.b * 0.6, clamp(slow * dt * 20, 0, 1)); }
    this.yaw = wrapAngle(this.yaw + this.w * dt); { const t = this.yaw - was, n = Math.cos(t), m = Math.sin(t), a = vf * n + vl * -m * -1, b = vl * n - vf * m; vf = a; vl = b; } // the same velocity, seen from the turned body
    this.ax = damp(this.ax, fx, 15, dt); this.al = damp(this.al, fy, 13, dt); this.slip = Math.max(Math.abs(sl), Math.abs(sf) * 0.75) * smooth(3, 7, av); k.vf = vf; k.vl = vl;
  }

  /** Springs. The body heaves, dives, squats and rolls on them, and the wheels follow the road underneath. */
  _ride(dt, av, s, c) {
    const p = this.p, n = this.wheels.length, sp = Math.sin(this.pitch), sr = Math.sin(this.roll); let mean = 0, gf = 0, gb = 0, gl = 0, gR = 0, nf = 0, hit = 0, low = 1e9;
    for (const w of this.wheels) {
      const wx = this.x + w.x * c + w.z * s, wz = this.z - w.x * s + w.z * c, g = this.net.ground(wx, wz, this.y + 0.3);
      if (w.g !== undefined && av > 2) { const dg = g - w.g; if (dg < -0.008) this.pit = Math.min(1.3, (this.pit ?? 0) - dg * 6); else if (dg > 0.006 && this.pit > 0.05) { const kick = Math.min(1, this.pit) * Math.min(1, av / 15); hit = Math.max(hit, kick); this.pit = 0; const slow = 1 - 0.055 * kick; this.vx *= slow; this.vz *= slow; if (w.z > 0) this.pv -= kick * (p.bike ? 1.7 : 0.75); else this.pv += kick * (p.bike ? 1.3 : 0.6); this.rv += Math.sign(w.x || 0) * kick * 1.1; } }
      w.g = g; w.soft = w.soft === undefined || Math.abs(g - w.soft) > 0.6 ? g : damp(w.soft, g, 42, dt); const q = w.soft; mean += q / n; if (w.z > 0) { gf += q; nf++; } else gb += q; if (w.x > 0) gl += q; else gR += q; low = Math.min(low, this.y - sp * w.z + sr * w.x - g);
    }
    if (hit) { this.thump = Math.max(this.thump, hit); this.jolt = Math.max(this.jolt, hit * 0.7); this.vy += hit * (p.bike ? 0.95 : 0.6); if (p.bike) this.wob = Math.min(1, this.wob + hit * 0.5); }
    const front = gf / (nf || 1), back = gb / (n - nf || 1), base = p.a + p.b, slope = (front - back) / base, bank = n > 2 ? (gl - gR) / (n / 2) / (this.wid * 0.84) : 0, gap = this.y - mean, grounded = gap < 0.13 && !(this.vy > 2.2 && gap > 0.06); this.air = grounded ? 0 : this.air + dt;
    if (grounded) { const k = p.bike ? 190 : 150, d = p.bike ? 17 : 14; if (this.was === undefined) this.was = mean; const vg = clamp((mean - this.was) / dt, -6, 6); this.vy += (-k * gap - d * (this.vy - vg)) * dt; } else this.vy -= G * 1.15 * dt; this.was = mean; this.y += this.vy * dt; if (this.y < mean - 0.11) { if (this.vy < -3) this.impact = Math.max(this.impact, -this.vy * 0.35); this.y = mean - 0.11; this.vy = Math.max(this.vy, 0); }
    // dive under braking, squat under power, roll in bends, and settle with one soft rebound
    const dive = p.bike ? 0.0046 : 0.0036 * p.lean, roll = p.bike ? 0 : 0.0062 * p.lean, wantP = grounded ? -Math.atan(slope) - clamp(this.ax, -34, 9) * dive : this.pitch * 0.995, wantR = grounded ? Math.atan(bank) + this.al * roll : this.roll * 0.99, wn = p.bike ? 11.5 : 9.2, z = p.bike ? 0.5 : 0.42;
    this.pv += ((wantP - this.pitch) * wn * wn - 2 * z * wn * this.pv) * dt * (grounded ? 1 : 0.06); this.rv += ((wantR - this.roll) * wn * wn - 2 * z * wn * this.rv) * dt * (grounded ? 1 : 0.06); this.pitch = clamp(this.pitch + this.pv * dt, -0.6, 0.6); this.roll = clamp(this.roll + this.rv * dt, -0.34, 0.34);
    this.dive = this.pitch + Math.atan(slope); for (const w of this.wheels) { w.c = clamp(w.soft - (this.y - Math.sin(this.pitch) * w.z + Math.sin(this.roll) * w.x), -0.12, 0.15); w.load = grounded && w.c > -0.115 ? 1 : 0; }
    return { contact: grounded ? 1 : 0, mean, slope, low };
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
