import * as THREE from 'three';
import { NODES, EDGES, DISTRICTS, LANDMARKS, RAIL, LIMIT, VIEWS } from '../city.js';
import { clamp, smooth } from '../util.js';

const TYPES = {
  major: { hw: 12.5, walk: 4.5, median: 1.4, lanes: [4.1, 8.0], speed: 14 },
  second: { hw: 7, walk: 3, median: 0, lanes: [3.4], speed: 11 },
};
const CELL = 40;

export class Network {
  constructor(terrain) {
    this.terrain = terrain;
    this.roads = []; this.nodes = {}; this.hash = new Map(); this.fly = [];
    for (const [id, [x, z, o]] of Object.entries(NODES))
      this.nodes[id] = { id, x, z, ring: o?.ring ?? 0, edges: [], r: 0 };
    for (const [name, a, b, type, mid, fly] of EDGES) this._edge(name, a, b, type, mid, fly);
    for (const n of Object.values(this.nodes)) {
      const w = Math.max(...n.edges.map((e) => e.hw));
      n.r = n.ring ? n.ring + 15 : w * (n.edges.length > 1 ? 1.32 : 1.15);
    }
    this.rail = this._path(RAIL.map(([x, z]) => new THREE.Vector3(x, 0, z)), 6);
    this._minor();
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
  _register(r) {
    r.id = this.roads.length; this.roads.push(r);
    for (let i = 0; i < r.n; i++) {
      const k = Math.floor(r.x[i] / CELL) * 4096 + Math.floor(r.z[i] / CELL);
      let a = this.hash.get(k); if (!a) this.hash.set(k, (a = [])); a.push(r, i);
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
    this.districts = DISTRICTS.map(([x, z, ang, style, [w, d], st, density], id) => ({ id, x, z, ang, style, w, d, st, density, c: Math.cos(ang), s: Math.sin(ang) }));
    const minors = [];
    for (const D of this.districts) {
      const R = 620;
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
    if (Math.abs(x) > LIMIT + 60 || Math.abs(z) > LIMIT - 20) return false;
    if (this.districtAt(x, z) !== D) return false;
    if (!this.buildable(x, z, 16)) return false;
    const f = this.flyAt(x, z);
    if (f && Math.abs(f.lat) < f.road.hw + 3 && f.h > 0.05 && f.h < 5) return false;
    return !this.nearRail(x, z, 13);
  }
  /** On land, clear of the shore, landmarks and the port. */
  buildable(x, z, pad = 0) {
    const d = this.terrain.shore(x, z);
    if (d < (z > 800 && x > -230 ? 122 : 26)) return false;
    if (x < -800 && z > -60) return false;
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
    const r = this.rail;
    for (let i = 0; i < r.n; i++) if ((x - r.x[i]) ** 2 + (z - r.z[i]) ** 2 < w * w) return true;
    return false;
  }

  /** Closest road; `e` is distance to its edge, negative when on it. */
  query(x, z, majorsOnly = false, skip = null, out = this.out) {
    out.road = null; out.e = 1e9;
    const ci = Math.floor(x / CELL), cj = Math.floor(z / CELL);
    for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) {
      const a = this.hash.get(i * 4096 + j); if (!a) continue;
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
  flyAt(x, z) {
    for (const r of this.fly) {
      const f = this._f ?? (this._f = {});
      const i0 = Math.floor(r.fly.from / r.step), i1 = Math.ceil(r.fly.to / r.step);
      // the three flyovers are straight enough to project onto their chord first
      const ax = r.x[i0], az = r.z[i0], bx = r.x[i1], bz = r.z[i1], L2 = (bx - ax) ** 2 + (bz - az) ** 2;
      const t = ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / L2;
      if (t < -0.02 || t > 1.02) continue;
      const cx = x - ax - t * (bx - ax), cz = z - az - t * (bz - az);
      if (cx * cx + cz * cz > 1600) continue;
      let best = 1e9, m = 0; const g = Math.round(i0 + t * (i1 - i0));
      for (let i = Math.max(0, g - 6); i <= Math.min(r.n - 1, g + 6); i++) { const d = (x - r.x[i]) ** 2 + (z - r.z[i]) ** 2; if (d < best) { best = d; m = i; } }
      const dx = x - r.x[m], dz = z - r.z[m];
      f.road = r; f.lat = dx * r.tz[m] - dz * r.tx[m]; f.s = m * r.step + dx * r.tx[m] + dz * r.tz[m]; f.i = m;
      f.h = this._deck(r, f.s);
      return f;
    }
    return null;
  }

  /** Height of whatever a wheel at (x,z) would rest on, given its rough current height. */
  ground(x, z, y) {
    const f = this.flyAt(x, z);
    if (f && f.h > 0.01 && Math.abs(f.lat) < f.road.hw + 0.6 && y > f.h - 1.7) return f.h;
    let h = this.terrain.height(x, z);
    if (h > -0.05 && h < 0.05) {
      const q = this.query(x, z, true, null, this._g ?? (this._g = {}));
      if (q.road && q.e > 0 && q.e < q.road.walk && !(q.road.h[q.i] > 0.01)) {
        const m = this.query(x, z, false, q.road, this._g2 ?? (this._g2 = {}));
        if (!(m.road && m.e < 0.4) && !this.inNode(x, z)) h += 0.16;
      }
    }
    return h;
  }
  inNode(x, z, pad = 0) {
    for (const n of this._nl ?? (this._nl = Object.values(this.nodes))) if ((x - n.x) ** 2 + (z - n.z) ** 2 < (n.r + pad) ** 2) return n;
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
        const m = e.a === n ? e.b : e.a, d = dist.get(n) + e.L;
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
    for (const n of Object.values(this.nodes)) {
      if (!n.ring) continue; const R = n.ring + 8, inside = (p) => Math.hypot(p[0] - n.x, p[1] - n.z) < R; let i = pts.findIndex(inside); if (i < 0) continue; let j = i; while (j + 1 < pts.length && inside(pts[j + 1])) j++;
      if (j === pts.length - 1) continue;
      const p = i ? pts[i - 1] : [x0, z0], q = pts[j + 1], a = Math.atan2(p[1] - n.z, p[0] - n.x); let b = Math.atan2(q[1] - n.z, q[0] - n.x); while (b < a + 0.1) b += Math.PI * 2;
      const K = Math.max(3, Math.round(((b - a) * R) / 4)), arc = []; for (let k = 1; k < K; k++) { const t = a + ((b - a) * k) / K; arc.push([n.x + Math.cos(t) * R, n.z + Math.sin(t) * R]); }
      pts.splice(i, j - i + 1, ...arc);
    }
    return pts;
  }
}
