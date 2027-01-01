import * as THREE from 'three';
import { reach } from './reach.js'; import { LOW } from './textures.js';
import { Geo, L, rgb, makeRng, mat4 } from '../util.js';

const V = 1 / 24; // texture v per metre

/** All road surfaces, kerbs, medians, flyover structures and the railway. */
export function buildRoads(net, mats, colliders) {
  const group = new THREE.Group();
  const strips = {}; for (const k of ['minor', 'second', 'major', 'plain']) { strips[k] = new Strip(); strips[k + 'R'] = new Strip(); }
  const yOf = { minor: 0.045, second: 0.05, major: 0.055 };
  const chunks = new Map();
  const at = (x, z) => { const k = `${Math.floor(x / 300)},${Math.floor(z / 300)}`; let g = chunks.get(k); if (!g) chunks.set(k, (g = new Geo())); return g; };
  const kerbCol = rgb('#ffffff'), pave = rgb('#d8cfc2'), conc = rgb('#b9b2a6'), soil = rgb('#8f9a62'), bare = rgb('#cdbfa4');
  const gap = {}, onOther = (r, x, z, pad) => { const q = net.query(x, z, false, r, gap); return !!q.road && q.e < pad; };

  for (const r of net.roads) {
    const kind = r.carfree ? 'minor' : r.type, y = yOf[kind];
    // follow gentle curves with fewer segments
    const st = r.type === 'minor' ? r.n - 1 : r.fly ? 1 : 2, idx = [];
    for (let i = 0; i < r.n - 1; i += st) idx.push(i); idx.push(r.n - 1);
    strips[kind + (r.rough ? 'R' : '')].ribbon(r, idx, y);
    if (r.type === 'minor') continue;

    const P = (i, lat, h) => [r.x[i] + r.tz[i] * lat, h, r.z[i] - r.tx[i] * lat];
    const step = 1;
    for (let i = 0; i < r.n - 1; i += step) {
      const j = i + 1, mx = (r.x[i] + r.x[j]) / 2, mz = (r.z[i] + r.z[j]) / 2, h0 = r.h[i], h1 = r.h[j], g = at(mx, mz), s0 = i * r.step / 8, s1 = j * r.step / 8;
      const lifted = h0 > 0.02 || h1 > 0.02;
      if (r.brt) { /* see brt.js */ } else if (r.median && r.barrier && !net.inNode(mx, mz, 1.5) && !lifted) { // concrete barriers, painted and scuffed, instead of a planted median
        const w0 = 0.42, w1 = 0.13, h = 0.95, bc = rgb(Math.floor(i / 2) % 4 === 0 ? '#5f86a8' : '#c9c3b6'); g.quad(P(j, w0, 0), P(i, w0, 0), P(i, w1, h), P(j, w1, h), bc, L.PLAIN); g.quad(P(i, -w0, 0), P(j, -w0, 0), P(j, -w1, h), P(i, -w1, h), bc, L.PLAIN); g.quad(P(i, -w1, h), P(j, -w1, h), P(j, w1, h), P(i, w1, h), bc, L.PLAIN); if (i % 2 === 0) colliders.rect(mx, mz, 0.4, r.step + 0.1, Math.atan2(r.tx[i], r.tz[i]), 0.95);
      } else if (r.median && !net.inNode(mx, mz, 1.5) && !lifted) {
        const w = r.median, k = 0.22;
        g.quad(P(j, w, 0), P(i, w, 0), P(i, w, k), P(j, w, k), kerbCol, L.KERB, [s1, 0, s0, 0.2]);
        g.quad(P(i, -w, 0), P(j, -w, 0), P(j, -w, k), P(i, -w, k), kerbCol, L.KERB, [s0, 0, s1, 0.2]);
        if (net.planted(r, i * r.step)) g.quad(P(i, -w, k), P(j, -w, k), P(j, w, k), P(i, w, k), soil, L.GREEN); else g.quad(P(i, -w, k), P(j, -w, k), P(j, w, k), P(i, w, k), bare, L.PAVER);
      }
      if (lifted) { flySection(g, r, i, j, P, h0, h1, s0, s1, conc); continue; }
      for (const sd of [1, -1]) {
        const lat = r.hw + r.walk / 2, cx = mx + r.tz[i] * lat * sd, cz = mz - r.tx[i] * lat * sd;
        if (net.inNode(cx, cz) || onOther(r, cx, cz, 0.6) || net.terrain.shore(cx, cz) < 4) continue;
        const a = r.hw * sd, b = (r.hw + r.walk) * sd, k = 0.16;
        if (sd > 0) {
          g.quad(P(j, b, k), P(i, b, k), P(i, a, k), P(j, a, k), pave, L.PAVER);
          g.quad(P(i, a, 0), P(j, a, 0), P(j, a, k), P(i, a, k), kerbCol, L.KERB, [s0, 0, s1, 0.2]);
        } else {
          g.quad(P(i, b, k), P(j, b, k), P(j, a, k), P(i, a, k), pave, L.PAVER);
          g.quad(P(j, a, 0), P(i, a, 0), P(i, a, k), P(j, a, k), kerbCol, L.KERB, [s1, 0, s0, 0.2]);
        }
      }
    }
    if (r.fly) for (let s = r.fly.from + r.fly.ramp - 14; s < r.fly.to - r.fly.ramp + 20; s += 22) {
      const p = net.at(r, s), top = p.y - 0.9; if (top < 2.6) continue;
      const g = at(p.x, p.z), yaw = Math.atan2(p.tx, p.tz);
      if (net.nearRail(p.x, p.z, 9)) continue;
      for (const l of [-6.5, 6.5]) { const x = p.x + p.tz * l, z = p.z - p.tx * l; g.box(x, -6, z, 1.9, top + 6, 1.5, yaw, conc, L.PLAIN); colliders.circle(x, z, 1.1, top - 0.5); }
      g.box(p.x, top - 0.9, p.z, 20, 1, 1.9, yaw, conc, L.PLAIN, { faces: 'fblrd' });
    }
  }

  for (const n of net.nodes) {
    strips[n.edges.filter((e) => e.rough).length * 2 >= n.edges.length ? 'plainR' : 'plain'].disc(n.x, n.z, n.r, 0.06);
    if (!n.ring) continue;
    const g = at(n.x, n.z), R = n.ring, K = 40;
    for (let i = 0; i < K; i++) {
      const a = (i / K) * Math.PI * 2, b = ((i + 1) / K) * Math.PI * 2, c0 = [n.x + Math.cos(a) * R, n.z + Math.sin(a) * R], c1 = [n.x + Math.cos(b) * R, n.z + Math.sin(b) * R], u = (i / K) * 8;
      g.quad([c1[0], 0, c1[1]], [c0[0], 0, c0[1]], [c0[0], 0.4, c0[1]], [c1[0], 0.4, c1[1]], kerbCol, L.KERB, [u, 0, u + 0.2, 0.2]);
      g.quad([c1[0], 0.4, c1[1]], [c0[0], 0.4, c0[1]], [n.x, 0.4, n.z], [n.x, 0.4, n.z], n.x < -900 ? bare : soil, n.x < -900 ? L.PAVER : L.GREEN, [0, 0, 1, 1]);
    }
    colliders.circle(n.x, n.z, R, 30);
  }

  for (const r of net.rails) { r.under = dips(net, r); railway(r, at); }

  for (const [k, s] of Object.entries(strips)) for (const g of s.build()) {
    const m = new THREE.Mesh(g, mats.road[k]); m.receiveShadow = true; m.renderOrder = -1; group.add(m);
  }
  for (const g of chunks.values()) { const m = new THREE.Mesh(g.build(), mats.city); m.receiveShadow = m.castShadow = true; group.add(m); m.geometry.computeBoundingSphere(); const b = m.geometry.boundingSphere; reach.add(m, b.center.x, b.center.z, Math.min(b.radius, 212), LOW ? 420 : 900); }
  return group;
}

function flySection(g, r, i, j, P, h0, h1, s0, s1, conc) {
  const w = r.hw + 0.35, paint = rgb(Math.floor(i / 5) % 3 === 0 ? '#1f7f8c' : Math.floor(i / 5) % 3 === 1 ? '#f1e9d6' : '#d9a02b');
  const low = Math.min(h0, h1) < 4.3;
  for (const sd of [1, -1]) {
    const a = w * sd, inn = (w - 0.35) * sd, top0 = h0 + 0.95, top1 = h1 + 0.95;
    const b0 = low ? -0.2 : h0 - 1, b1 = low ? -0.2 : h1 - 1;
    const q = (p, c, d, e, col, lay, uv) => (sd > 0 ? g.quad(p, c, d, e, col, lay, uv) : g.quad(c, p, e, d, col, lay, uv ? [uv[2], uv[1], uv[0], uv[3]] : null));
    q(P(j, a, b1), P(i, a, b0), P(i, a, top0), P(j, a, top1), low ? paint : conc, low ? L.PLAIN : L.PLAIN);
    q(P(i, inn, h0), P(j, inn, h1), P(j, inn, top1), P(i, inn, top0), rgb('#ffffff'), L.KERB, [s0, 0, s1, 0.2]);
    q(P(j, a, top1), P(i, a, top0), P(i, inn, top0), P(j, inn, top1), conc, L.PLAIN);
  }
  if (!low) g.quad(P(i, w, h0 - 1), P(j, w, h1 - 1), P(j, -w, h1 - 1), P(i, -w, h0 - 1), conc, L.PLAIN);
}

/** Where the line would run along a road instead of crossing it, it passes underneath: 1 for each step out of sight. */
function dips(net, R) {
  const out = new Uint8Array(R.n), q = {}, on = new Uint8Array(R.n), flat = new Uint8Array(R.n); for (let i = 0; i < R.n; i++) { net.query(R.x[i], R.z[i], false, null, q); const r = q.road; if (!r || q.e > 6.5) continue; const k = Math.min(r.n - 1, Math.max(0, Math.round(q.s / r.step))); on[i] = 1; flat[i] = Math.abs(R.tx[i] * r.tx[k] + R.tz[i] * r.tz[k]) > 0.8 ? 1 : 0; }
  for (let i = 0; i < R.n; i++) if (on[i]) { let j = i, n = 0; while (j < R.n && on[j]) n += flat[j++]; if (n > 2) out.fill(1, i, j); i = j; } return out;
}
function railway(R, at) {
  const steel = rgb('#7d7770'), wood = rgb('#6d5a48');
  for (let i = 0; i < R.n - 1; i++) {
    if (R.under[i] || R.under[i + 1]) continue; const g = at(R.x[i], R.z[i]), P = (k, l, h) => [R.x[k] + R.tz[k] * l, h, R.z[k] - R.tx[k] * l];
    for (const o of [-2.4, 2.4]) for (const l of [o - 0.75, o + 0.75]) {
      g.quad(P(i, l - 0.07, 0.24), P(i + 1, l - 0.07, 0.24), P(i + 1, l + 0.07, 0.24), P(i, l + 0.07, 0.24), steel);
      g.quad(P(i + 1, l + 0.07, 0), P(i, l + 0.07, 0), P(i, l + 0.07, 0.24), P(i + 1, l + 0.07, 0.24), steel);
      g.quad(P(i, l - 0.07, 0), P(i + 1, l - 0.07, 0), P(i + 1, l - 0.07, 0.24), P(i, l - 0.07, 0.24), steel);
    }
    const yaw = Math.atan2(R.tx[i], R.tz[i]);
    for (let k = 0; k < 4; k++) for (const o of [-2.4, 2.4]) {
      const t = k * R.step / 4; g.box(R.x[i] + R.tx[i] * t + R.tz[i] * o, 0, R.z[i] + R.tz[i] * t - R.tx[i] * o, 2.5, 0.12, 0.34, yaw, wood, L.PLAIN, { faces: 'ft' });
    }
  }
}

class Strip {
  constructor() { this.parts = []; this._new(); }
  _new() { this.p = []; this.n = []; this.u = []; this.i = []; this.parts.push(this); }
  ribbon(r, idx, y) {
    const b = this.p.length / 3;
    idx.forEach((i, k) => {
      for (const sd of [1, -1]) {
        this.p.push(r.x[i] + r.tz[i] * r.hw * sd, y + r.h[i], r.z[i] - r.tx[i] * r.hw * sd);
        const a = Math.max(0, i - 1), c = Math.min(r.n - 1, i + 1), sl = (r.h[c] - r.h[a]) / ((c - a) * r.step), m = 1 / Math.hypot(1, sl);
        this.n.push(-r.tx[i] * sl * m, m, -r.tz[i] * sl * m); this.u.push(sd > 0 ? 0 : 1, i * r.step * V);
      }
      if (k) { const q = b + k * 2 - 2; this.i.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); }
    });
  }
  disc(x, z, R, y) {
    const b = this.p.length / 3, K = 40; this.p.push(x, y, z); this.n.push(0, 1, 0); this.u.push(x * V, z * V);
    for (let i = 0; i <= K; i++) { const a = (i / K) * Math.PI * 2, px = x + Math.cos(a) * R, pz = z + Math.sin(a) * R; this.p.push(px, y, pz); this.n.push(0, 1, 0); this.u.push(px * V, pz * V); if (i) this.i.push(b, b + i + 1, b + i); }
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); return [g];
  }
}
