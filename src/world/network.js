import * as THREE from 'three';
import { inBounds } from '../places.js'; import { NODES, EDGES, DISTRICTS, LANDMARKS, RAILS, VIEWS } from '../city.js';
import { clamp, smooth } from '../util.js';
import { beachness } from './terrain.js';

const TYPES = {
  major: { hw: 12.5, walk: 4.5, median: 1.4, lanes: [4.1, 8.0], speed: 14 },
  /** For people only. */
  walk: { hw: 5.4, walk: 3.6, median: 0, lanes: [2.6], speed: 3 },
  second: { hw: 7, walk: 3, median: 0, lanes: [3.4], speed: 11 },
};
const CELL = 40, key = (x, z) => (Math.floor(x / CELL) + 512) * 1024 + Math.floor(z / CELL) + 512;

/** Thickness of the road surface: what you see and what you ride on. */
export const SURF = 0.055;
export class Network {
  /** plan(net) runs once the main roads are down and returns plots that side streets must leave alone. */
  constructor(terrain, plan) {
    this.terrain = terrain; this.roads = []; this.hash = new Map(); this.fhash = new Map(); this.rhash = new Map(); this.fly = [];
    this.nodes = NODES.map(([x, z, ring], id) => ({ id, x, z, ring: ring ?? 0, edges: [], r: 0 }));
    for (const [a, b, major, name, mid, fly] of EDGES) this._edge(name, a, b, major === 2 ? 'walk' : major ? 'major' : 'second', mid, fly && { from: fly[0], to: fly[1], ramp: fly[2], h: fly[3], over: fly[4] });
    for (const n of this.nodes) {
      const w = Math.max(...n.edges.map((e) => e.hw));
      n.r = n.ring ? n.ring + 15 : w * (n.edges.length > 1 ? 1.32 : 1.15);
    }
    this.rails = RAILS.map((r) => this._path(r.map(([x, z]) => new THREE.Vector3(x, 0, z)), 6)); this.rail = this.rails[0];
    for (const r of this.rails) for (let i = 0; i < r.n; i++) { const k = key(r.x[i], r.z[i]); let a = this.rhash.get(k); if (!a) this.rhash.set(k, (a = [])); a.push(r.x[i], r.z[i]); }
    this.keep = plan?.(this) ?? []; this._minor();
    const SMART = new Set(['KDA Scheme 1', 'Karsaz', 'Muhammad Ali Society', 'DHA', 'Clifton', 'Bath Island', 'Cantt', 'Civil Lines']), POOR = new Set(['Dalmia', 'Shah Faisal Colony', 'Lyari', 'SITE', 'Korangi', 'Mehmoodabad', 'PIB Colony', 'Liaquatabad', 'Nazimabad', 'Keamari', 'Malir']), FINE = /Shahrah-e-Faisal|Khayaban|Marine Promenade|Sunset Boulevard|Zamzama|Saba Avenue|Club Road|Creek Avenue|Chundrigar|Ghazi Salahuddin|Fatima Jinnah Road|Johar Road/; this.poor = POOR; for (const r of this.roads) { const m = r.n >> 1, D = r.district ?? this.districtAt(r.x[m], r.z[m]); r.area = D.name; /* smart: looked after, like DHA, Sea View, Cantt and Shahrah-e-Faisal. poor: hardly ever repaired. */ r.carfree = r.type === 'walk'; r.smart = r.carfree || SMART.has(D.name) || FINE.test(r.name); /* few of Karachi's roads are planted, and those only in places */ r.green = /^(Shahrah-e-Faisal|Marine Promenade|Khayaban-e-Hafiz|Club Road|Sunset Boulevard)$/.test(r.name); r.poor = !r.smart && POOR.has(D.name); r.rough = !r.smart && D.name !== 'Port'; r.barrier = r.rough && r.type === 'major' && ['old', 'low', 'office'].includes(D.style); if (r.name === 'University Road' && r.type === 'major') { r.brt = r.barrier = r.rough = true; r.median = 3; r.lanes = [5.2, 8.9]; r.speed = 9; } }
    this.dust = new Map();
    this.out = { road: null, i: 0, lat: 0, s: 0, e: 1e9 };
  }

  _path(pts, step) {
    const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    c.arcLengthDivisions = 400;
    const L = c.getLength(), n = Math.max(1, Math.round(L / step)), P = c.getSpacedPoints(n);
    const r = { n: n + 1, L, step: L / n, x: [], z: [], tx: [], tz: [] };
    for (let i = 0; i <= n; i++) {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], d = Math.hypot(b.x - a.x, b.z - a.z);
      r.x.push(P[i].x); r.z.push(P[i].z); r.tx.push((b.x - a.x) / d); r.tz.push((b.z - a.z) / d);
    }
    return r;
  }
  /** Whether the median here is looked after and planted, rather than bare concrete and dust. */
  planted(r, s) { return !!r.green && Math.abs(Math.sin((r.id * 31 + Math.floor(s / 120)) * 12.9898) * 43758.5453) % 1 < 0.5; }
  _register(r) {
    r.id = this.roads.length; this.roads.push(r);
    for (let i = 0; i < r.n; i++) {
      const k = key(r.x[i], r.z[i]);
      let a = this.hash.get(k); if (!a) this.hash.set(k, (a = [])); a.push(r, i);
      if (r.fly) { a = this.fhash.get(k); if (!a) this.fhash.set(k, (a = [])); a.push(r, i); }
    }
  }
  _edge(name, a, b, type, mid, fly) {
    const A = this.nodes[a], B = this.nodes[b];
    const r = this._path([A, ...mid.map(([x, z]) => ({ x, z })), B].map((p) => new THREE.Vector3(p.x, 0, p.z)), 4);
    Object.assign(r, TYPES[type], { name, type, a: A, b: B, fly });
    r.h = Array.from({ length: r.n }, (_, i) => this._deck(r, i * r.step));
    A.edges.push(r); B.edges.push(r);
    this._register(r);
    if (fly) this.fly.push(r);
  }
  _deck(r, s) {
    const f = r.fly; if (!f) return 0;
    return f.h * Math.min(smooth(f.from, f.from + f.ramp, s), 1 - smooth(f.to - f.ramp, f.to, s));
  }

  // Side streets: a rotated grid per district, kept only where it fits.
  _minor() {
    this.districts = DISTRICTS.map(([x, z, ang, style, [w, d], st, density, name], id) => ({ id, name, x, z, ang, style, w, d, st, density, c: Math.cos(ang), s: Math.sin(ang) }));
    const minors = [];
    for (const D of this.districts) {
      if (D.style === 'port') continue; const R = 640;
      for (const axis of [0, 1]) {
        const pitch = axis ? D.d + D.st : D.w + D.st;
        for (let k = -Math.floor(R / pitch); k <= R / pitch; k++) {
          let run = null;
          const flush = (end) => { if (run !== null && end - run > 44) minors.push([D, axis, k * pitch, run, end]); run = null; };
          for (let t = -R; t <= R; t += 8) {
            const lx = axis ? t : k * pitch, lz = axis ? k * pitch : t;
            const x = D.x + lx * D.c + lz * D.s, z = D.z - lx * D.s + lz * D.c;
            if (this._minorOk(x, z, D)) { if (run === null) run = t; } else flush(t - 8);
          }
          flush(R);
        }
      }
    }
    for (const [D, axis, off, t0, t1] of minors) {
      const at = (t) => { const lx = axis ? t : off, lz = axis ? off : t; return { x: D.x + lx * D.c + lz * D.s, z: D.z - lx * D.s + lz * D.c }; };
      const p = at(t0), q = at(t1), len = Math.hypot(q.x - p.x, q.z - p.z), n = Math.round(len / 8);
      const tx = (q.x - p.x) / len, tz = (q.z - p.z) / len;
      const r = { n: n + 1, L: len, step: len / n, x: [], z: [], tx: [], tz: [], h: [], hw: D.st / 2, walk: 0, median: 0, type: 'minor', name: '', district: D };
      for (let i = 0; i <= n; i++) { r.x.push(p.x + tx * i * r.step); r.z.push(p.z + tz * i * r.step); r.tx.push(tx); r.tz.push(tz); r.h.push(0); }
      this._register(r);
    }
  }
  districtAt(x, z) {
    let b = null, bd = 1e12;
    for (const D of this.districts) { const d = (x - D.x) ** 2 + (z - D.z) ** 2; if (d < bd) { bd = d; b = D; } }
    return b;
  }
  _minorOk(x, z, D) {
    if (!inBounds(x, z, -20) && !inBounds(x, z, 0)) return false;
    if (this.districtAt(x, z) !== D) return false;
    if (!this.buildable(x, z, 16)) return false;
    for (const k of this.keep) { const dx = x - k.x, dz = z - k.z; if (dx * dx + dz * dz > 2500) continue; const s = Math.sin(k.yaw), c = Math.cos(k.yaw); if (Math.abs(dx * c - dz * s) < k.w / 2 + 6 && Math.abs(dx * s + dz * c) < k.d / 2 + 6) return false; }
    const f = this.flyAt(x, z);
    if (f && Math.abs(f.lat) < f.road.hw + 3 && f.h > 0.05 && f.h < 5) return false;
    return !this.nearRail(x, z, 13);
  }
  /** On land, clear of the shore, landmarks and the port. */
  buildable(x, z, pad = 0) {
    if (this.terrain.shore(x, z) < (beachness(x, z) > 0.3 ? 116 : 24)) return false;
    for (const l of Object.values(LANDMARKS)) if ((x - l.pos[0]) ** 2 + (z - l.pos[1]) ** 2 < (l.r + pad) ** 2) return false;
    return true;
  }
  /** Inside the open ground kept in front of a landmark. */
  inView(x, z) {
    for (const [k, tx, tz, w] of VIEWS) {
      const [ax, az] = LANDMARKS[k].pos, L = Math.hypot(tx - ax, tz - az), dx = (tx - ax) / L, dz = (tz - az) / L, al = (x - ax) * dx + (z - az) * dz;
      if (al > 0 && al < L + 4 && Math.abs((x - ax) * dz - (z - az) * dx) < w) return true;
    }
    return false;
  }
  nearRail(x, z, w) {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const a = this.rhash.get(key(x + i * CELL, z + j * CELL)); if (a) for (let k = 0; k < a.length; k += 2) if ((x - a[k]) ** 2 + (z - a[k + 1]) ** 2 < w * w) return true; }
    return false;
  }

  /** Closest road; `e` is distance to its edge, negative when on it. */
  query(x, z, majorsOnly = false, skip = null, out = this.out) {
    out.road = null; out.e = 1e9;
    const ci = Math.floor(x / CELL) + 512, cj = Math.floor(z / CELL) + 512;
    for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) {
      const a = this.hash.get(i * 1024 + j); if (!a) continue;
      for (let k = 0; k < a.length; k += 2) {
        const r = a[k], m = a[k + 1];
        if (r === skip || (majorsOnly && r.type === 'minor')) continue;
        const dx = x - r.x[m], dz = z - r.z[m], al = dx * r.tx[m] + dz * r.tz[m];
        if (al > r.step * 0.6 || al < -r.step * 0.6) continue;
        const lat = dx * r.tz[m] - dz * r.tx[m], e = Math.abs(lat) - r.hw;
        if (e < out.e) { out.e = e; out.road = r; out.i = m; out.lat = lat; out.s = clamp(m * r.step + al, 0, r.L); }
      }
    }
    return out;
  }
  /** The raised road at a point, if any (rest of a flyover road reports h = 0). */
  flyAt(x, z) {
    const f = this._f ?? (this._f = {}); let best = 30 * 30, r = null, m = 0;
    if (!this.fhash.size) return null;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const a = this.fhash.get(key(x + i * CELL, z + j * CELL)); if (a) for (let k = 0; k < a.length; k += 2) { const q = a[k], n = a[k + 1], d = (x - q.x[n]) ** 2 + (z - q.z[n]) ** 2; if (d < best) { best = d; r = q; m = n; } } }
    if (!r) return null; const dx = x - r.x[m], dz = z - r.z[m];
    f.road = r; f.lat = dx * r.tz[m] - dz * r.tx[m]; f.s = m * r.step + dx * r.tx[m] + dz * r.tz[m]; f.i = m; f.h = this._deck(r, f.s); return f;
  }

  /** Height of whatever a wheel at (x,z) would rest on, given its rough current height. Roads are laid SURF above the soil. */
  ground(x, z, y) {
    const f = this.flyAt(x, z);
    if (f && f.h > 0.01 && Math.abs(f.lat) < f.road.hw + 0.6 && y > f.h - 1.7) return f.h + SURF;
    let h = this.terrain.height(x, z);
    if (this.holes && h > -0.05) { const a = this.holes.get(`${Math.floor(x / 8)},${Math.floor(z / 8)}`); if (a) for (const q of a) { const d = ((x - q.x) ** 2 + (z - q.z) ** 2) / (q.r * q.r); if (d < 1) return h + SURF - q.d * (1 - d * d); } }
    if (h > -0.05 && h < 0.05) {
      const a = this.query(x, z, false, null, this._g2 ?? (this._g2 = {})); if ((a.road && a.e < 0 && !(a.road.h[a.i] > 0.01)) || this.inNode(x, z)) return h + SURF;
      const q = this.query(x, z, true, null, this._g ?? (this._g = {}));
      if (q.road && q.e > 0 && q.e < q.road.walk && !(q.road.h[q.i] > 0.01)) {
        const m = this.query(x, z, false, q.road, this._g2 ?? (this._g2 = {}));
        if (!(m.road && m.e < 0.4) && !this.inNode(x, z)) h += 0.16;
      }
    }
    return h;
  }
  /** How dusty the road is here, 0 to 1. */
  dustAt(x, z) { return this.dust.get(`${Math.floor(x / 8)},${Math.floor(z / 8)}`) ?? 0; }
  inNode(x, z, pad = 0) {
    if (!this.nhash) { this.nhash = new Map(); for (const n of this.nodes) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const q = `${Math.floor(n.x / 100) + i},${Math.floor(n.z / 100) + j}`; let a = this.nhash.get(q); if (!a) this.nhash.set(q, (a = [])); a.push(n); } }
    const a = this.nhash.get(`${Math.floor(x / 100)},${Math.floor(z / 100)}`); if (a) for (const n of a) if ((x - n.x) ** 2 + (z - n.z) ** 2 < (n.r + pad) ** 2) return n;
    return null;
  }

  /** Point on road r at arclength s, lateral offset lat (positive = left of a->b). */
  at(r, s, lat = 0, out = {}) {
    const f = clamp(s / r.step, 0, r.n - 1.0001), i = Math.floor(f), t = f - i;
    out.tx = r.tx[i] + (r.tx[i + 1] - r.tx[i]) * t; out.tz = r.tz[i] + (r.tz[i + 1] - r.tz[i]) * t;
    const k = 1 / Math.hypot(out.tx, out.tz); out.tx *= k; out.tz *= k;
    out.x = r.x[i] + (r.x[i + 1] - r.x[i]) * t + out.tz * lat;
    out.z = r.z[i] + (r.z[i + 1] - r.z[i]) * t - out.tx * lat;
    out.y = r.fly ? this._deck(r, s) : 0;
    return out;
  }

  /** Shortest road route between two world points as a polyline [[x, z], ...]. */
  route(x0, z0, x1, z1) {
    const main = (x, z) => {
      let best = null, bd = 1e12;
      for (const r of this.roads) if (r.type !== 'minor') for (let i = 0; i < r.n; i += 2) {
        const d = (x - r.x[i]) ** 2 + (z - r.z[i]) ** 2; if (d < bd) { bd = d; best = { r, i }; }
      }
      return best;
    };
    const A = main(x0, z0), B = main(x1, z1), pts = [];
    const slice = (r, i, j) => { const s = i < j ? 1 : -1; for (let k = i; k !== j + s; k += s) pts.push([r.x[k], r.z[k]]); };
    const direct = A.r === B.r ? Math.abs(A.i - B.i) * A.r.step : 1e9;
    const dist = new Map(), prev = new Map(), open = new Set();
    const seed = (n, d) => { if (d < (dist.get(n) ?? 1e12)) { dist.set(n, d); open.add(n); prev.set(n, null); } };
    seed(A.r.a, A.i * A.r.step); seed(A.r.b, A.r.L - A.i * A.r.step);
    while (open.size) {
      let n = null; for (const o of open) if (!n || dist.get(o) < dist.get(n)) n = o;
      open.delete(n);
      for (const e of n.edges) {
        if (e.carfree) continue; const m = e.a === n ? e.b : e.a, d = dist.get(n) + e.L;
        if (d < (dist.get(m) ?? 1e12)) { dist.set(m, d); prev.set(m, e); open.add(m); }
      }
    }
    const da = dist.get(B.r.a) + B.i * B.r.step, db = dist.get(B.r.b) + B.r.L - B.i * B.r.step;
    if (direct <= Math.min(da, db)) { slice(A.r, A.i, B.i); return { pts: this._around(pts, x0, z0), len: direct }; }
    const chain = []; const end = da < db ? B.r.a : B.r.b; let n = end;
    while (prev.get(n)) { const e = prev.get(n); chain.unshift([e, n]); n = e.a === n ? e.b : e.a; }
    slice(A.r, A.i, n === A.r.a ? 0 : A.r.n - 1);
    for (const [e, to] of chain) to === e.b ? slice(e, 0, e.n - 1) : slice(e, e.n - 1, 0);
    slice(B.r, end === B.r.a ? 0 : B.r.n - 1, B.i);
    return { pts: this._around(pts, x0, z0), len: Math.min(da, db) };
  }
  /** Bend a route clockwise round each monument instead of straight through it. */
  _around(pts, x0, z0) {
    for (const n of this.nodes) {
      if (!n.ring) continue; const R = n.ring + 8, inside = (p) => Math.hypot(p[0] - n.x, p[1] - n.z) < R; let i = pts.findIndex(inside); if (i < 0) continue; let j = i; while (j + 1 < pts.length && inside(pts[j + 1])) j++;
      if (j === pts.length - 1) continue;
      const p = i ? pts[i - 1] : [x0, z0], q = pts[j + 1], a = Math.atan2(p[1] - n.z, p[0] - n.x); let b = Math.atan2(q[1] - n.z, q[0] - n.x); while (b < a + 0.1) b += Math.PI * 2;
      const K = Math.max(3, Math.round(((b - a) * R) / 4)), arc = []; for (let k = 1; k < K; k++) { const t = a + ((b - a) * k) / K; arc.push([n.x + Math.cos(t) * R, n.z + Math.sin(t) * R]); }
      pts.splice(i, j - i + 1, ...arc);
    }
    return pts;
  }
}
