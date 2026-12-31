import * as THREE from 'three';
import { Geo, L, rgb, shade, makeRng } from '../util.js';
import { LIMIT } from '../city.js';

const FL = 3.3; // storey height
const PAL = {
  old: ['#f3dfb0', '#ecd9b4', '#e8c9a0', '#efe6d2', '#d9c7a6', '#e6d3c0', '#cfd6cc'],
  low: ['#e9dcc3', '#c9d8d6', '#e6c9b0', '#d8d2c4', '#bcd0c2', '#e8d79f', '#d9b7a6', '#b9cfe0', '#d5cbbd'],
  apt: ['#ece4d4', '#ddd3c1', '#d6cfc4', '#e4d2bb', '#cfd3cf', '#e9ddc6', '#d9c3b0'],
  office: ['#e7e2d8', '#d8d8d4', '#e8dcc4', '#cfd4d6'],
  house: ['#f7f3ea', '#efe6d6', '#e9e2d8', '#f2e4cd', '#e2ddd6', '#e8d5c0'],
};
const AWN = ['#c0392b', '#1f7a8c', '#e0a11b', '#2e7d4f', '#7b3fa0', '#d9622b', '#e8e2d2'].map((c) => rgb(c));
const TANK = ['#2a5fa8', '#1d1d1f', '#e8e4da'].map((c) => rgb(c));

export class City {
  constructor(net, colliders) {
    this.net = net; this.col = colliders; this.rng = makeRng(77); this.chunks = new Map(); this.trees = []; this.stalls = [];
    this.q = {}; this.count = 0;
  }
  geo(x, z) { const k = `${Math.floor(x / 280)},${Math.floor(z / 280)}`; let g = this.chunks.get(k); if (!g) this.chunks.set(k, (g = new Geo())); return g; }

  /** Is a w x d footprint free of roads, rail, water, landmarks and neighbours? */
  free(x, z, hw, hd, yaw, own = null) {
    const net = this.net, s = Math.sin(yaw), c = Math.cos(yaw);
    if (Math.abs(x) > LIMIT + 90 || Math.abs(z) > LIMIT - 10) return false;
    const nx = Math.max(2, Math.ceil(hw / 4)), nz = Math.max(2, Math.ceil(hd / 4));
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
      const lx = -hw + (2 * hw * i) / nx, lz = -hd + (2 * hd * j) / nz, px = x + lx * c + lz * s, pz = z - lx * s + lz * c;
      const edge = i === 0 || j === 0 || i === nx || j === nz;
      if (edge && (!net.buildable(px, pz, 1) || net.inView(px, pz))) return false;
      const q = net.query(px, pz, false, null, this.q);
      if (q.road && q.e < (q.road.walk ? q.road.walk + 0.3 : 1.2)) return false;
      if (net.inNode(px, pz, 4)) return false;
      if (edge && net.nearRail(px, pz, 9)) return false;
    }
    return !this.col.hits(x, z, hw, hd, yaw, -0.05);
  }

  build() {
    const { net, rng } = this;
    // Frontage first: a continuous street wall along the main roads.
    for (const r of net.roads) {
      if (r.type === 'minor') continue;
      for (const sd of [1, -1]) {
        let s = 6;
        while (s < r.L - 6) {
          const p = net.at(r, s), D = net.districtAt(p.x, p.z), st = this.styleAt(p.x + p.tz * sd * 30, p.z - p.tx * sd * 30, D.style);
          let w = st === 'office' ? rng.range(22, 34) : st === 'house' ? rng.range(18, 24) : rng.range(13, 24);
          const d = st === 'house' ? 20 : rng.range(15, 21);
          let ok = false;
          for (let k = 0; k < 3 && !ok; k++, w *= 0.72) {
            if (w < 8) break;
            const c = net.at(r, s + w / 2), lat = (r.hw + r.walk + 0.8 + d / 2) * sd;
            const x = c.x + c.tz * lat, z = c.z - c.tx * lat, yaw = Math.atan2(-c.tz * sd, c.tx * sd);
            if (r.h[Math.min(r.n - 1, Math.round((s + w / 2) / r.step))] > 0.3 && rng.chance(0.3)) continue;
            if (this.free(x, z, w / 2, d / 2, yaw)) { this.place(x, z, w, d, yaw, st, true); s += w + (rng.chance(0.12) ? rng.range(2, 5) : 0.15); ok = true; }
          }
          if (!ok) s += 5;
        }
      }
    }
    // Then fill the blocks behind.
    for (const D of net.districts) {
      const pw = D.w + D.st, pd = D.d + D.st;
      for (let a = -8; a <= 8; a++) for (let b = -13; b <= 13; b++) for (const row of [-1, 1]) {
        let u = a * pw + D.st / 2 + 0.7; const end = u + D.w - 1.4;
        while (u < end - 7) {
          let w = D.style === 'house' ? rng.range(17, 22) : D.style === 'office' ? rng.range(20, 32) : D.style === 'low' ? rng.range(9, 15) : rng.range(12, 22);
          if (u + w > end) w = end - u; if (end - u - w < 7) w = Math.min(w + (end - u - w), 30);
          const d = (D.d - 2.4) / 2, lx = u + w / 2, lz = b * pd + pd / 2 + row * (d / 2 + 0.5);
          const x = D.x + lx * D.c + lz * D.s, z = D.z - lx * D.s + lz * D.c, yaw = D.ang + (row > 0 ? 0 : Math.PI);
          u += w + (rng.chance(0.1) ? 2 : 0.1);
          if (net.districtAt(x, z) !== D || !rng.chance(D.density)) continue;
          const st = this.styleAt(x, z, D.style);
          if (this.free(x, z, w / 2, d / 2, yaw)) this.place(x, z, w, d, yaw, st, false);
          else if (w > 11 && this.free(x, z, w * 0.3, d * 0.4, yaw)) this.place(x, z, w * 0.6, d * 0.8, yaw, st === 'office' ? 'old' : st, false);
        }
      }
    }
  }
  styleAt(x, z, base) {
    if (x > 330 && z > 880 && base === 'house') return this.rng.chance(0.5) ? 'apt' : 'house'; // sea-facing blocks
    return base;
  }

  place(x, z, w, d, yaw, style, front) {
    const { rng } = this; this.count++;
    if (style === 'house') return this.house(x, z, w, d, yaw, front);
    let floors, layer;
    if (style === 'office') { floors = rng.int(7, 19); layer = rng.pick([L.RIBBON, L.FINS, L.GLASS, L.RIBBON, L.FINS]); if (rng.chance(0.25)) { floors = rng.int(4, 6); layer = L.SANDSTONE; } }
    else if (style === 'apt') { floors = rng.chance(0.14) ? rng.int(12, 17) : rng.int(4, 10); layer = rng.pick([L.APARTMENT, L.APARTMENT, L.APARTMENT, L.RIBBON, L.PLASTER]); }
    else if (style === 'old') { floors = rng.int(3, 7); layer = rng.pick([L.SANDSTONE, L.SANDSTONE, L.APARTMENT, L.PLASTER]); }
    else { floors = rng.int(2, 4); layer = rng.pick([L.PLASTER, L.PLASTER, L.APARTMENT]); }
    const col = layer === L.GLASS ? rgb('#ffffff') : shade(rgb(rng.pick(PAL[style])), rng.range(0.86, 1.04));
    const shops = front ? rng.chance(0.9) : rng.chance(style === 'old' || style === 'low' ? 0.5 : 0.25);
    this.block(x, z, w, d, yaw, floors, layer, col, shops, front);
  }

  block(x, z, w, d, yaw, floors, layer, col, shops, front) {
    const { rng } = this, g = this.geo(x, z), s = Math.sin(yaw), c = Math.cos(yaw), hw = w / 2, hd = d / 2;
    const P = (lx, y, lz) => [x + lx * c + lz * s, y, z - lx * s + lz * c];
    const seed = rng() * 0.96, ly = layer + seed, base = shops ? 4.1 : 0, H = base + floors * FL, plain = L.PLAIN + seed;
    const bu = rng.int(0, 7) / 4, bv = rng.int(0, 7) / 4;
    const wall = (a, b, len, y0, y1, lay, cc, uv) => g.quad([a[0], y0, a[2]], [b[0], y0, b[2]], [b[0], y1, b[2]], [a[0], y1, a[2]], cc, lay, uv ?? [bu, bv, bu + Math.max(1, Math.round(len / 3.7)) / 4, bv + (y1 - y0) / FL / 4]);
    const A = P(-hw, 0, hd), B = P(hw, 0, hd), C = P(hw, 0, -hd), D = P(-hw, 0, -hd);
    if (shops) {
      const n = Math.max(1, Math.round(w / 4.6)), row = rng.int(0, 3), sh = rng.chance(0.5) ? L.SHOPS_A : L.SHOPS_B, u0 = rng.int(0, 3) / 4;
      wall(A, B, w, 0, base, sh + seed, rgb('#ffffff'), [u0, row / 4, u0 + n / 4, (row + 1) / 4]);
      for (const [p, q] of [[B, C], [C, D], [D, A]]) wall(p, q, 1, 0, base, plain, col, [0, 0, 2, 0.5]);
      for (let i = 0; i < n; i++) if (rng.chance(front ? 0.62 : 0.4)) { // awnings
        const x0 = -hw + (w * i) / n + 0.25, x1 = -hw + (w * (i + 1)) / n - 0.25, o = rng.range(1.2, 2), cc = rng.pick(AWN);
        g.quad(P(x0, 2.45, hd + o), P(x1, 2.45, hd + o), P(x1, 2.95, hd + 0.02), P(x0, 2.95, hd + 0.02), cc, L.PLAIN);
        g.quad(P(x1, 2.44, hd + o), P(x0, 2.44, hd + o), P(x0, 2.94, hd + 0.02), P(x1, 2.94, hd + 0.02), shade(cc, 0.45), L.PLAIN);
        g.quad(P(x0, 2.2, hd + o), P(x1, 2.2, hd + o), P(x1, 2.45, hd + o), P(x0, 2.45, hd + o), cc, L.PLAIN);
      }
      g.box(...this.lp(x, z, 0, hd + 0.3, s, c, base - 0.12), w, 0.22, 0.7, yaw, col, L.PLAIN, { faces: 'flrtd' });
    }
    wall(A, B, w, base, H, ly, col); wall(B, C, d, base, H, ly, col); wall(C, D, w, base, H, ly, col); wall(D, A, d, base, H, ly, col);
    // parapet with a readable inner face from above
    const top = H + 0.9, pc = shade(col, 0.96);
    for (const [p, q] of [[A, B], [B, C], [C, D], [D, A]]) { wall(p, q, 1, H, top, plain, pc, [0, 0, 1, 0.1]); wall(q, p, 1, H, top, plain, shade(pc, 0.7), [0, 0, 1, 0.1]); }
    g.quad([A[0], H + 0.05, A[2]], [B[0], H + 0.05, B[2]], [C[0], H + 0.05, C[2]], [D[0], H + 0.05, D[2]], rgb('#c4b9a8'), L.ROOF, [seed, 0, seed + w / 20, d / 20]);
    // roof clutter
    const sx = rng.range(-hw * 0.4, hw * 0.4), sz = rng.range(-hd * 0.4, hd * 0.3);
    g.box(...this.lp(x, z, sx, sz, s, c, H), 3.6, 2.7, 4.4, yaw, col, plain, { topLayer: L.ROOF });
    for (let i = rng.int(1, 3); i--;) { const t = this.lp(x, z, sx + rng.range(-1, 1), sz + rng.range(-1.4, 1.4), s, c, H + 2.7); this.tank(g, t, rng.pick(TANK), rng.range(0.6, 0.95)); }
    if (rng.chance(0.4)) this.tank(g, this.lp(x, z, -sx, -sz, s, c, H), rng.pick(TANK), 0.9);
    if (floors > 9) g.box(...this.lp(x, z, sx, sz, s, c, H + 2.7), 0.18, 7, 0.18, yaw, rgb('#b0463a'), L.PLAIN, { faces: 'fblr' });
    if (front) {
      if (layer === L.APARTMENT || layer === L.SANDSTONE || layer === L.PLASTER) {
        const n = Math.max(2, Math.round(w / 3.7)), rail = shade(col, 0.8);
        for (let b = 0; b < n; b++) if (rng.chance(0.42)) {
          const lx = -hw + (w * (b + 0.5)) / n;
          for (let f = 0; f < Math.min(floors, 7); f++) if (rng.chance(0.85)) {
            const y = base + f * FL - 0.05, [px, , pz] = this.lp(x, z, lx, hd + 0.55, s, c, 0);
            g.box(px, y, pz, 2.9, 0.14, 1.1, yaw, rail, L.PLAIN, { faces: 'flrtd' }); g.box(...this.lp(x, z, lx, hd + 1.05, s, c, y + 0.14), 2.9, 0.86, 0.07, yaw, rng.chance(0.3) ? rng.pick(AWN) : col, L.PLAIN, { faces: 'fbt' });
          }
        }
      }
      if (rng.chance(0.2) && w > 13 && floors < 11) { // rooftop hoarding
        const bw = Math.min(w * 0.85, 15), bh = bw / 4, k = rng.int(0, 3) / 4, y = H + 2.2;
        for (const l of [-bw * 0.35, bw * 0.35]) g.box(...this.lp(x, z, l, hd - 1, s, c, H), 0.3, 2.4 + bh, 0.3, yaw, rgb('#55524e'), L.PLAIN);
        const a = P(-bw / 2, y, hd - 0.7), b = P(bw / 2, y, hd - 0.7);
        g.quad(a, b, [b[0], y + bh, b[2]], [a[0], y + bh, a[2]], rgb('#ffffff'), L.ADS, [0, k, 1, k + 0.25]);
        const q = P(-bw / 2, y, hd - 0.95), v = P(bw / 2, y, hd - 0.95); g.quad(v, q, [q[0], y + bh, q[2]], [v[0], y + bh, v[2]], rgb('#ffffff'), L.ADS, [0, (k + 0.25) % 1, 1, ((k + 0.25) % 1) + 0.25]);
      }
    }
    this.col.rect(x, z, hw, hd, yaw, H);
  }
  lp(x, z, lx, lz, s, c, y) { return [x + lx * c + lz * s, y, z - lx * s + lz * c]; }
  tank(g, [x, y, z], col, r) { const m = new THREE.Matrix4().makeScale(r, r * 1.5, r).setPosition(x, y + r * 0.75 + 0.3, z); g.add(TANKG, m, col, L.PLAIN); }

  house(x, z, w, d, yaw, front) {
    const { rng } = this, g = this.geo(x, z), s = Math.sin(yaw), c = Math.cos(yaw), hw = w / 2, hd = d / 2, seed = rng() * 0.96;
    const P = (lx, y, lz) => [x + lx * c + lz * s, y, z - lx * s + lz * c], col = shade(rgb(rng.pick(PAL.house)), rng.range(0.92, 1.03));
    const acc = rng.pick(['#8a5a3c', '#5b5f63', '#a9825a', '#3f4a50']);
    // boundary wall and gate
    const wc = shade(col, 0.95), T = 0.25, gate = rng.chance(0.5) ? -1 : 1, gx = gate * (hw - 3);
    g.box(...this.lp(x, z, -hw + T / 2, 0, s, c, 0), T, 2.1, d, yaw, wc, L.WALL + seed); g.box(...this.lp(x, z, hw - T / 2, 0, s, c, 0), T, 2.1, d, yaw, wc, L.WALL + seed);
    g.box(...this.lp(x, z, 0, -hd + T / 2, s, c, 0), w, 2.1, T, yaw, wc, L.WALL + seed);
    const a = gate > 0 ? -hw : gx + 2, b = gate > 0 ? gx - 2 : hw; g.box(...this.lp(x, z, (a + b) / 2, hd - T / 2, s, c, 0), b - a, 2.1, T, yaw, wc, L.WALL + seed);
    g.box(...this.lp(x, z, gx, hd - 0.12, s, c, 0), 4, 2.4, 0.1, yaw, rgb(acc), L.METAL);
    g.quad(P(-hw, 0.05, hd), P(hw, 0.05, hd), P(hw, 0.05, -hd), P(-hw, 0.05, -hd), rgb(rng.chance(0.7) ? '#a2b56a' : '#c9bca8'), rng.chance(0.7) ? L.GREEN : L.ROOF);
    // two offset volumes
    const bw = w - 4.5, bd = d - 8.5, oz = -hd + bd / 2 + 1, fl = rng.chance(0.25) ? 3 : 2, H = fl * FL + 0.4, ox = -gate * 0.8;
    const uv = (l, n) => { const u = rng.int(0, 3) / 2, v = rng.int(0, 3) / 4; return [u, v, u + Math.max(1, Math.round(l / 7.4)) / 2, v + n / 4]; };
    g.box(...this.lp(x, z, ox, oz, s, c, 0), bw, H, bd, yaw, col, L.HOUSE + seed, { uf: uv(bw, fl), us: uv(bd, fl), topLayer: L.ROOF, topCol: rgb('#cfc5b5') });
    const vw = bw * rng.range(0.4, 0.55), vx = ox + gate * (bw - vw) / 2 * -1;
    g.box(...this.lp(x, z, vx, oz + bd / 2 + 1.1, s, c, 0), vw, H - rng.range(0, 1) * FL, 2.2, yaw, shade(col, 1.03), L.HOUSE + seed, { uf: uv(vw, fl), us: [0.9, 0.9, 0.92, 0.92], topLayer: L.ROOF, topCol: rgb('#cfc5b5') });
    g.box(...this.lp(x, z, ox, oz, s, c, H), bw + 0.7, 0.35, bd + 0.7, yaw, rgb(acc), L.PLAIN, { faces: 'fblrtd' });
    g.box(...this.lp(x, z, ox, oz, s, c, H + 0.35), bw * 0.35, 2.4, bd * 0.4, yaw, col, L.PLAIN + seed);
    this.tank(g, this.lp(x, z, ox, oz, s, c, H + 2.75), rng.pick(TANK), 0.7);
    if (rng.chance(0.6)) this.trees.push([...this.lp(x, z, -gx * 0.6, hd - 2.6, s, c, 0), rng.chance(0.4) ? 'palm' : 'neem', rng.range(0.55, 0.85)]);
    this.col.rect(x, z, hw, hd, yaw, H);
  }

  meshes(mat) {
    const group = new THREE.Group();
    for (const g of this.chunks.values()) { const m = new THREE.Mesh(g.build(), mat); m.castShadow = m.receiveShadow = true; group.add(m); }
    this.chunks.clear(); return group;
  }
}
const TANKG = new THREE.CylinderGeometry(1, 1, 1, 9, 1);
