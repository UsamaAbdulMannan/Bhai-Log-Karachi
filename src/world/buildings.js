import * as THREE from 'three';
import { Geo, L, rgb, shade, makeRng, mat4, slim, still } from '../util.js';
import { inBounds } from '../places.js';
import { LOW } from './textures.js'; import { curved, dress, extras, hip, masjid, next, row, school, squeeze, works } from './homes.js';

const TERRA = rgb('#c8603a'), FL = 3.3, CH = 150; // storey height, chunk size
const YARD = { row, works, school, masjid };
const AWN = ['#93433a', '#3f6a74', '#a98238', '#476b52', '#6a4f7c', '#a3603c', '#cfc8b8', '#51606b'].map((c) => rgb(c)), TANK = ['#2f5c96', '#222224', '#dcd8ce', '#2f5c96'].map((c) => rgb(c)), WHITE = rgb('#ffffff'), CONC = rgb('#b3ab9d'), DARK = rgb('#3a3733'), STEEL = rgb('#8d8f8e');
const ACG = [rgb('#e2dfd6'), rgb('#cfcbc0')];

export class City {
  constructor(net, colliders) {
    this.net = net; this.col = colliders; this.rng = makeRng(77); this.chunks = new Map(); this.trees = []; this.q = {}; this.count = 0; this.group = new THREE.Group(); this.R = LOW ? 110 : 215; this.Rl = LOW ? 260 : 480; this.job = null;
  }
  /** Is a w x d footprint free of roads, rail, water, landmarks and neighbours? */
  free(x, z, hw, hd, yaw) {
    const net = this.net, s = Math.sin(yaw), c = Math.cos(yaw);
    if (!inBounds(x, z, 75)) return false;
    const nx = Math.max(2, Math.ceil(hw / 4)), nz = Math.max(2, Math.ceil(hd / 4));
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
      const edge = i === 0 || j === 0 || i === nx || j === nz; if (!edge && (i + j) % 2) continue;
      const lx = -hw + (2 * hw * i) / nx, lz = -hd + (2 * hd * j) / nz, px = x + lx * c + lz * s, pz = z - lx * s + lz * c, q = net.query(px, pz, false, null, this.q);
      if (q.road && q.e < (q.road.walk ? q.road.walk + 0.3 : 0.5)) return false;
      if (edge && (!net.buildable(px, pz, 1) || net.inView(px, pz) || net.nearRail(px, pz, 9))) return false;
      if (net.inNode(px, pz, 4)) return false;
    }
    return !this.col.hits(x, z, hw, hd, yaw, -0.05);
  }

  build() {
    const { net, rng } = this;
    for (const r of net.roads) { // frontage first: a continuous street wall along the main roads
      if (r.type === 'minor') continue;
      for (const sd of [1, -1]) {
        let s = 6;
        while (s < r.L - 6) {
          const p = net.at(r, s), D = net.districtAt(p.x + p.tz * sd * 30, p.z - p.tx * sd * 30), st = D.style; if (st === 'port') { s += 30; continue; }
          const nx = next(D.name, true, rng); let w = nx.w, ok = false; const d = ['villa', 'row', 'works'].includes(nx.kind) ? 20 : rng.range(15, 21);
          for (let k = 0; k < 3 && !ok; k++, w *= 0.72) {
            if (w < 7) break;
            const c = net.at(r, s + w / 2), lat = (r.hw + r.walk + 0.8 + d / 2) * sd, x = c.x + c.tz * lat, z = c.z - c.tx * lat, yaw = Math.atan2(-c.tz * sd, c.tx * sd);
            if (r.h[Math.min(r.n - 1, Math.round((s + w / 2) / r.step))] > 0.3 && rng.chance(0.3)) continue;
            if (this.free(x, z, w / 2, d / 2, yaw)) { this.place(x, z, w, d, yaw, squeeze(nx.kind, w), true, D.name); s += w + (rng.chance(0.12) ? rng.range(2, 5) : 0.15); ok = true; }
          }
          if (!ok) s += 5;
        }
      }
    }
    for (const D of net.districts) { // then fill the blocks behind
      if (D.style === 'port') continue; const pw = D.w + D.st, pd = D.d + D.st, na = Math.ceil(640 / pw), nb = Math.ceil(640 / pd);
      for (let a = -na; a <= na; a++) for (let b = -nb; b <= nb; b++) {
        const mx = (a + 0.5) * pw, mz = (b + 0.5) * pd; if (net.districtAt(D.x + mx * D.c + mz * D.s, D.z - mx * D.s + mz * D.c) !== D && Math.hypot(mx, mz) > 260) continue;
        for (const row of [-1, 1]) {
          let u = a * pw + D.st / 2 + 0.7; const end = u + D.w - 1.4;
          while (u < end - 7) { const nx = next(D.name, false, rng);
            let w = nx.w;
            if (u + w > end) w = end - u; if (end - u - w < 7) w = nx.kind === 'row' && end - u < 16 ? (end - u) / 2 : Math.min(end - u, 30); const kind = nx.kind === 'row' && w > 13 ? 'portion' : squeeze(nx.kind, w);
            const d = (D.d - 2.4) / 2, lx = u + w / 2, lz = b * pd + pd / 2 + row * (d / 2 + 0.5), x = D.x + lx * D.c + lz * D.s, z = D.z - lx * D.s + lz * D.c, yaw = D.ang + (row > 0 ? 0 : Math.PI);
            u += w + (rng.chance(0.1) ? 2 : 0.1); if (net.districtAt(x, z) !== D || !rng.chance(D.density)) continue;
            if (this.free(x, z, w / 2, d / 2, yaw)) this.place(x, z, w, d, yaw, kind, false, D.name);
            else if (w > 11 && this.free(x, z, w * 0.3, d * 0.4, yaw)) this.place(x, z, w * 0.6, d * 0.8, yaw, squeeze(kind, w * 0.6), false, D.name);
          }
        }
      }
    }
  }

  /** Decide what stands on a lot; geometry comes later, chunk by chunk. */
  place(x, z, w, d, yaw, kind, front, area) {
    const { rng } = this, o = { x, z, w, d, yaw, kind, front, seed: (rng() * 1e9) | 0 }; this.count++; dress(o, area, front, rng); if (o.shops) { o.row = o.seed & 3; o.sh = (o.seed >> 2) & 1 ? L.SHOPS_A : L.SHOPS_B; o.u0 = ((o.seed >> 3) & 3) / 4; o.ns = Math.max(1, Math.round(o.w / 4.6)); } (this.kinds ??= {})[kind] = (this.kinds[kind] ?? 0) + 1;
    o.ad = front && o.style !== 'house' && w > 12 && o.floors < 11 && (o.seed >>> 9) % 5 === 0; o.lay = rng() * 0.96; this.col.rect(x, z, w / 2, d / 2, yaw, o.H);
    const k = `${Math.floor(x / CH)},${Math.floor(z / CH)}`; let c = this.chunks.get(k); if (!c) this.chunks.set(k, (c = { lots: [], x: (Math.floor(x / CH) + 0.5) * CH, z: (Math.floor(z / CH) + 0.5) * CH, low: null, high: null })); c.lots.push(o);
    if (kind === 'villa' && rng.chance(0.26)) { const s = Math.sin(yaw), co = Math.cos(yaw), lx = (rng.chance(0.5) ? 1 : -1) * w * 0.2, lz = d / 2 - 2.6; this.trees.push([x + lx * co + lz * s, 0, z - lx * s + lz * co, rng.chance(0.4) ? 'palm' : 'neem', rng.range(0.55, 0.85)]); }
  }

  /** From far off the city is plain blocks, drawn in big pieces. Nearer, each chunk has its rooftops; nearest, every detail. Only what is close is ever built. */
  meshes(mat) {
    this.mat = mat; this.wide = []; const W = new Map(), S = CH * 3;
    for (const c of this.chunks.values()) { const k = `${Math.floor(c.x / S)},${Math.floor(c.z / S)}`; let w = W.get(k); if (!w) { W.set(k, (w = { list: [], x: (Math.floor(c.x / S) + 0.5) * S, z: (Math.floor(c.z / S) + 0.5) * S, near: false, far: null })); this.wide.push(w); } w.list.push(c); }
    for (const w of this.wide) { const g = new Geo(); for (const c of w.list) for (const o of c.lots) this.block0(g, o); w.far = this._add(g, 'far', false); } return still(this.group);
  }
  _add(g, lod, shadow = true) { const m = new THREE.Mesh(g.build(), this.mat); m.castShadow = shadow; m.receiveShadow = true; m.userData.lod = lod; slim(m); this.group.add(m); return m; }
  _drop(m) { if (m) { this.group.remove(m); m.geometry.dispose(); } return null; }
  /** Walls and a roof. */
  block0(g, o) {
    const P = this.frame(o), hw = o.w / 2, hd = o.d / 2, col = shade(o.col, o.tint);
    if (o.style === 'house') { const yard = YARD[o.kind], bw = o.w - (yard ? 1 : 4.5), bd = o.d - (yard ? 5 : 8.5), [x, , z] = P(0, 0, yard ? -1.5 : -hd + bd / 2 + 1); g.box(x, 0, z, bw, o.H, bd, o.yaw, col, L.HOUSE + o.lay, { uf: this.huv(o, bw, 0), us: this.huv(o, bd, 1), topLayer: L.ROOF, topCol: rgb('#cfc5b5'), faces: 'fblrt' }); return; }
    const C = [P(-hw, 0, hd), P(hw, 0, hd), P(hw, 0, -hd), P(-hw, 0, -hd)], H = o.H + 0.95; for (let i = 0; i < 4; i++) { const a = C[i], b = C[(i + 1) % 4], len = i % 2 ? o.d : o.w; g.quad(a, b, [b[0], H, b[2]], [a[0], H, a[2]], col, o.layer + o.lay, [o.bu / 4, o.bv / 4, (o.bu + this.bays(len)) / 4, o.bv / 4 + H / FL / 4]); } g.quad(...C.map((q) => [q[0], H, q[2]]), rgb('#c4b9a8'), L.ROOF, [o.lay, 0, o.lay + o.w / 20, o.d / 20]);
  }
  _lot(g, o, high) { if (!high) this.shell(g, o, true); else if (YARD[o.kind]) YARD[o.kind](g, o, this.frame, false); else if (o.style === 'house') this.house(g, o); else this.block(g, o); }
  /** Carries on with the chunk being built for `ms`; true when there is nothing left to do. */
  _build(ms) {
    const t = performance.now(); for (;;) { const J = this.job; if (!J) return true; while (J.i < J.c.lots.length) { this._lot(J.g, J.c.lots[J.i++], J.high); if (performance.now() - t > ms) return false; }
      const m = this._add(J.g, J.high ? 'high' : 'low'); if (J.high) { J.c.high = m; if (J.c.low) J.c.low.visible = false; } else { J.c.low = m; m.visible = false; } this.job = null; if (ms < 1e3) return false; }
  }
  /** Brings in detail as you come near, a little in every frame, and lets go of it behind you. */
  update(px, pz, all = false) {
    for (let guard = 0; guard < 400; guard++) {
      if (!this._build(all ? 1e9 : 2.5)) return; let best = null, bd = 1e9; const F = this.Rl, N = this.R;
      for (const w of this.wide) {
        const d = Math.max(Math.abs(w.x - px), Math.abs(w.z - pz)) - CH * 1.5;
        if (d > F * 1.3) { if (w.near || w.busy) { if (this.job && w.list.includes(this.job.c)) this.job = null; for (const c of w.list) { c.low = this._drop(c.low); c.high = this._drop(c.high); } w.near = w.busy = false; w.far.visible = true; } continue; } if (d > F && !w.near) continue;
        if (!w.near) { w.busy = true; let left = null, ld = 1e9; for (const c of w.list) if (!c.low) { const e = Math.hypot(c.x - px, c.z - pz); if (e < ld) { ld = e; left = c; } } if (left) { if (ld < bd) { bd = ld; best = { c: left, high: false }; } } else { w.near = true; w.far.visible = false; for (const c of w.list) c.low.visible = true; } }
        if (w.near) for (const c of w.list) { const e = Math.hypot(c.x - px, c.z - pz) - CH * 0.6; if (e < N && !c.high) { if (e - 150 < bd) { bd = e - 150; best = { c, high: true }; } } else if (c.high && e > N * 1.5) { c.high = this._drop(c.high); c.low.visible = true; } }
      }
      if (!best) return; this.job = { ...best, g: new Geo(), i: 0 }; if (!all) return;
    }
  }

  frame(o) { const s = Math.sin(o.yaw), c = Math.cos(o.yaw); return (lx, y, lz) => [o.x + lx * c + lz * s, y, o.z - lx * s + lz * c]; }
  bays(len) { return Math.max(1, Math.round(len / 3.7)); }
  shell(g, o, low) {
    if (YARD[o.kind]) { YARD[o.kind](g, o, this.frame, true); return; } const P = this.frame(o), hw = o.w / 2, hd = o.d / 2, col = shade(o.col, o.tint);
    if (o.style === 'house') { const bw = o.w - 4.5, bd = o.d - 8.5, oz = -hd + bd / 2 + 1, [x, , z] = P(0, 0, oz); g.box(x, 0, z, bw, o.H, bd, o.yaw, col, L.HOUSE + o.lay, { uf: this.huv(o, bw, 0), us: this.huv(o, bd, 1), topLayer: L.ROOF, topCol: rgb('#cfc5b5') }); g.box(o.x, 0, o.z, o.w, 2, o.d, o.yaw, col, L.WALL + o.lay, { faces: 'fblr' }); if (o.look === 2) hip(g, P, 0, oz, bw + 1, bd + 1, o.H, 2.6, TERRA); return; }
    const ly = o.layer + o.lay, base = o.shops ? 4.1 : 0, H = o.H, plain = L.PLAIN + o.lay, C = [P(-hw, 0, hd), P(hw, 0, hd), P(hw, 0, -hd), P(-hw, 0, -hd)];
    const wall = (a, b, len, y0, y1, lay, cc, uv) => g.quad([a[0], y0, a[2]], [b[0], y0, b[2]], [b[0], y1, b[2]], [a[0], y1, a[2]], cc, lay, uv ?? [o.bu / 4, o.bv / 4, (o.bu + this.bays(len)) / 4, o.bv / 4 + (y1 - y0) / FL / 4]);
    if (o.shops) { const n = o.ns; wall(C[0], C[1], o.w, 0, base, o.sh + o.lay, WHITE, [o.u0, o.row / 4, o.u0 + n / 4, (o.row + 1) / 4]); for (let i = 1; i < 4; i++) { const u = ((o.seed >> i) & 7) / 4, v = ((o.seed >> (i + 3)) & 3) / 4; wall(C[i], C[(i + 1) % 4], 1, 0, base, L.WALL + o.lay, col, [u, v, u + o.d / 15, v + 0.25]); } }
    for (let i = 0; i < 4; i++) wall(C[i], C[(i + 1) % 4], i % 2 ? o.d : o.w, base, H, ly, col);
    const top = H + 0.95, pc = shade(col, 0.95); for (let i = 0; i < 4; i++) { const a = C[i], b = C[(i + 1) % 4]; wall(a, b, 1, H, top, plain, pc, [0, 0, 1.4, 0.1]); if (!low) wall(b, a, 1, H, top, plain, shade(pc, 0.7), [0, 0, 1, 0.1]); }
    const rh = low ? top : H + 0.05; g.quad(...C.map((q) => [q[0], rh, q[2]]), rgb('#c4b9a8'), L.ROOF, [o.lay, 0, o.lay + o.w / 20, o.d / 20]);
    extras(g, o, this.frame, low, this.bays); if (low && o.floors > 2 && o.kind !== 'tower') { const [x, , z] = P(hw * 0.2, 0, -hd * 0.1); g.box(x, top, z, 3.6, 2, 4.4, o.yaw, col, plain); }
  }
  huv(o, l, k) { const u = ((o.seed >> k) & 3) / 2, v = ((o.seed >> (k + 3)) & 3) / 4; return [u, v, u + Math.max(1, Math.round(l / 7.4)) / 2, v + o.floors / 4]; }

  block(g, o) {
    this.shell(g, o, false); const rng = makeRng(o.seed), P = this.frame(o), { w, d, yaw, floors, layer, H, front } = o, hw = w / 2, hd = d / 2, col = shade(o.col, o.tint), plain = L.PLAIN + o.lay, base = o.shops ? 4.1 : 0;
    const B = (lx, y, lz, sx, sy, sz, c, lay = plain, opt) => { const p = P(lx, 0, lz); g.box(p[0], y, p[2], sx, sy, sz, yaw, c, lay, opt); };
    if (o.shops) {
      const n = o.ns, sw = w / n;
      for (let i = 0; i < n; i++) { // signboards stand proud of the wall; some shops have cloth or sheet awnings
        const x0 = -hw + sw * i + 0.08, x1 = x0 + sw - 0.16, u = o.u0 + i / 4, v = o.row / 4, a = P(x0, 2.78, hd + 0.34), b = P(x1, 2.78, hd + 0.34); g.quad(a, b, [b[0], 4.0, b[2]], [a[0], 4.0, a[2]], WHITE, o.sh + o.lay, [u + 0.004, v + 0.17, u + 0.246, v + 0.245]);
        B((x0 + x1) / 2, 2.76, hd + 0.17, sw - 0.14, 1.26, 0.33, DARK, plain, { faces: 'blrtd' });
        if (rng.chance(front ? 0.5 : 0.35)) { const e = rng.range(1.2, 2.1), cc = rng.pick(AWN), y = rng.range(2.25, 2.5), q = (X, Y, Z) => P(X, Y, Z); g.quad(q(x0, y, hd + 0.36 + e), q(x1, y, hd + 0.36 + e), q(x1, 2.8, hd + 0.34), q(x0, 2.8, hd + 0.34), cc, plain); g.quad(q(x1, y - 0.01, hd + 0.36 + e), q(x0, y - 0.01, hd + 0.36 + e), q(x0, 2.79, hd + 0.34), q(x1, 2.79, hd + 0.34), shade(cc, 0.5), plain); g.quad(q(x0, y - 0.24, hd + 0.37 + e), q(x1, y - 0.24, hd + 0.37 + e), q(x1, y, hd + 0.36 + e), q(x0, y, hd + 0.36 + e), shade(cc, 0.86), plain); for (const X of [x0 + 0.05, x1 - 0.05]) B(X, 0, hd + 0.33 + e, 0.05, y, 0.05, STEEL, plain, { faces: 'fblr' }); }
        if (front && rng.chance(0.3)) { const X = x1 - 0.1, y = rng.range(4.5, 6), h = rng.range(1.4, 2.6), k = (rng.int(0, 3)) / 4; const A = P(X, y, hd + 0.15), E = P(X, y, hd + 1.35); for (const [m, r] of [[A, E], [E, A]]) g.quad(m, r, [r[0], y + h, r[2]], [m[0], y + h, m[2]], WHITE, o.sh + o.lay, [k + 0.02, v + 0.17, k + 0.23, v + 0.245]); }
        if (rng.chance(0.35)) for (let k = rng.int(1, 4); k--;) { const s = rng.range(0.3, 0.6); B(rng.range(x0 + 0.4, x1 - 0.4), 0, hd + rng.range(0.3, 0.8), s, s * rng.range(0.6, 1.8), s, rng.pick(AWN), plain); }
      }
      B(0, base - 0.1, hd + 0.35, w, 0.18, 0.74, CONC, plain, { faces: 'flrtd' });
    }
    // facade relief lined up with the painted bays
    const faces = [0]; for (const f of faces) {
      const len = f % 2 ? d : w, n = this.bays(len), bw = len / n, off = f % 2 ? hw : hd, face = yaw + [0, Math.PI / 2, Math.PI, -Math.PI / 2][f], fs = Math.sin(face), fc = Math.cos(face), Q = (lx, y, lz) => [o.x + lx * fc + lz * fs, y, o.z - lx * fs + lz * fc], X = (lx, y, lz, sx, sy, sz, c, opt) => { const p = Q(lx, 0, lz); g.box(p[0], y, p[2], sx, sy, sz, face, c, plain, opt); }, nf = Math.min(floors, front ? 8 : 4);
      for (let b = 0; b < n; b++) {
        const lx = -len / 2 + bw * (b + 0.5), bay = (o.bu + b) % 4, run = rng.chance(0.75);
        for (let k = 0; k < nf; k++) { const y = base + k * FL;
          if (layer === L.APARTMENT && bay % 2 === 0) { if (!run) continue; const dp = 0.95; if (o.kind === 'flats' && o.look === 1) { const p = Q(lx, 0, off); curved(g, p[0], y + 0.12, p[2], face, bw * 0.47, 1.25, rng.chance(0.1) ? rng.pick(AWN) : o.acc); if (rng.chance(0.25)) X(lx, y + 1.0, off + 1.24, 0.9, -0.7, 0.03, rng.pick(AWN), { faces: 'fb' }); continue; } X(lx, y + 0.12, off + dp / 2, bw * 0.95, 0.15, dp, CONC, { faces: 'flrtd' }); const pc = rng.chance(0.1) ? rng.pick(AWN) : o.look & 1 ? o.trim : col; X(lx, y + 0.27, off + dp - 0.05, bw * 0.95, 0.84, 0.09, pc, { faces: 'fbt' }); for (const s of [-1, 1]) X(lx + s * bw * 0.45, y + 0.27, off + dp / 2, 0.09, 0.84, dp, pc, { faces: 'lrt' }); if (rng.chance(0.14)) X(lx, y + 1.11, off + dp - 0.05, bw * 0.95, 1.75, 0.05, rng.pick(AWN), { faces: 'fb' }); if (rng.chance(0.3)) X(lx + rng.range(-0.8, 0.8), y + 1.12, off + dp - 0.02, rng.range(0.5, 1.3), -0.7, 0.03, rng.pick(AWN), { faces: 'fb' }); }
          else if (layer === L.APARTMENT || layer === L.PLASTER) { X(lx, y + FL * 0.745, off + 0.27, bw * 0.7, 0.09, 0.54, CONC, { faces: 'flrtd' }); if (rng.chance(0.3)) X(lx + rng.range(-0.5, 0.6), y + 0.2, off + 0.2, 0.84, 0.56, 0.34, rng.pick(ACG), { faces: 'flrtd' }); }
          else if (layer === L.SANDSTONE) { if (rng.chance(0.34)) { X(lx, y + 0.24, off + 0.4, bw * 0.72, 0.12, 0.8, rgb('#d3bf95'), { faces: 'flrtd' }); X(lx, y + 0.36, off + 0.77, bw * 0.72, 0.78, 0.05, DARK, { faces: 'fbt' }); } if (k === 0) X(lx, y - 0.02, off + 0.16, bw, 0.22, 0.32, rgb('#dcc9a0'), { faces: 'ftd' }); }
          else if (layer === L.FINS) { if (k === 0) for (const s of [-0.5, 0]) X(lx + s * bw + 0.1, base, off + 0.14, 0.42, floors * FL, 0.28, col, { faces: 'flr' }); }
          else if (layer === L.RIBBON) { if (b === 0) X(0, y + FL * 0.74, off + 0.13, len, 0.24, 0.26, col, { faces: 'ftd' }); if (rng.chance(0.1)) X(lx, y + 0.12, off + 0.2, 0.84, 0.56, 0.34, rng.pick(ACG), { faces: 'flrtd' }); }
        }
      }
      if (layer !== L.GLASS && layer !== L.FINS) for (let k = rng.int(1, 2); k--;) X((Math.round(rng.range(0, n)) / n - 0.5) * len * 0.98, base, off + 0.07, 0.11, H - base, 0.11, rng.chance(0.5) ? STEEL : rgb('#8a6a52'), { faces: 'flr' });
    }
    // roof life: stair room, tanks, dishes, washing, masts
    const sx = rng.range(-hw * 0.4, hw * 0.4), sz = rng.range(-hd * 0.4, hd * 0.2); B(sx, H, sz, 3.6, 2.7, 4.4, col, plain, { topLayer: L.ROOF }); B(sx, H + 2.7, sz, 4, 0.14, 4.8, CONC, plain); B(sx + 0.8, H, sz + 2.22, 0.9, 2, 0.06, rgb('#6a4a36'), plain, { faces: 'f' });
    for (let i = rng.int(1, 3); i--;) this.tank(g, P(sx + rng.range(-1, 1), H + 2.84, sz + rng.range(-1.4, 1.4)), rng.pick(TANK), rng.range(0.6, 0.92)); if (rng.chance(0.45)) this.tank(g, P(-sx * 0.9, H, -sz), rng.pick(TANK), 0.9);
    for (let i = rng.int(0, 3); i--;) { const p = P(rng.range(-hw * 0.8, hw * 0.8), H + 0.9, rng.range(-hd * 0.8, hd * 0.8)); g.box(p[0], H, p[2], 0.07, 1, 0.07, 0, STEEL, plain, { faces: 'fblr' }); g.add(DISH, mat4(p[0], H + 1.15, p[2], 2.4 + rng.range(-0.3, 0.3), -0.7), rgb('#d9d6cd'), plain); }
    if (rng.chance(0.3)) { const y = H + 1.75; for (const X of [-2.4, 2.4]) B(X, H, -hd * 0.62, 0.06, 1.8, 0.06, STEEL, plain, { faces: 'fblr' }); for (let i = 0; i < 6; i++) if (rng.chance(0.8)) B(-2 + i * 0.8, y - rng.range(0.6, 1), -hd * 0.62, 0.62, 0.9, 0.02, rng.pick(AWN), plain, { faces: 'fb' }); }
    if (floors > 9) { B(sx, H + 2.7, sz, 0.3, 9, 0.3, rgb('#a34a3c'), plain, { faces: 'fblr' }); for (let i = 0; i < 3; i++) B(sx, H + 8 + i, sz, 1.6, 0.08, 0.08, STEEL, plain); }
    if (o.ad) { const bw = Math.min(w * 0.8, 11), bh = bw / 2, y = H + 1.9; for (const l of [-0.35, 0, 0.35]) { B(l * bw, H, hd - 1.15, 0.18, 2 + bh, 0.18, DARK, plain); B(l * bw, H + 1.2, hd - 2.05, 0.12, 0.12, 1.8, DARK, plain); } B(0, y - 0.1, hd - 0.85, bw + 0.3, bh + 0.2, 0.2, STEEL, plain); }
  }
  tank(g, [x, y, z], col, r) { g.add(TANKG, new THREE.Matrix4().makeScale(r, r * 1.35, r).setPosition(x, y + r * 0.7 + 0.25, z), col, L.PLAIN); g.add(TANKG, new THREE.Matrix4().makeScale(r * 0.5, r * 0.22, r * 0.5).setPosition(x, y + r * 1.45 + 0.25, z), col, L.PLAIN); }

  house(g, o) {
    const rng = makeRng(o.seed), P = this.frame(o), { w, d, yaw, floors: fl, H } = o, hw = w / 2, hd = d / 2, col = shade(o.col, o.tint), look = o.look, acc = look === 1 ? DARK : look === 2 ? rgb('#8a4a2c') : look === 3 ? o.trim : rgb(rng.pick(['#8c5a3c', '#5b6066', '#a87f4f', '#404a50', '#7a4a34'])), lay = o.lay, plain = L.PLAIN + lay;
    const B = (lx, y, lz, sx, sy, sz, c, ly = plain, opt) => { const p = P(lx, 0, lz); g.box(p[0], y, p[2], sx, sy, sz, yaw, c, ly, opt); }, wc = shade(col, 0.95), T = 0.25, gate = (o.seed >> 5) & 1 ? -1 : 1, gx = gate * (hw - 3);
    B(-hw + T / 2, 0, 0, T, 2.1, d, wc, L.WALL + lay); B(hw - T / 2, 0, 0, T, 2.1, d, wc, L.WALL + lay); B(0, 0, -hd + T / 2, w, 2.1, T, wc, L.WALL + lay); const a = gate > 0 ? -hw : gx + 2, b = gate > 0 ? gx - 2 : hw; B((a + b) / 2, 0, hd - T / 2, b - a, 2.1, T, wc, L.WALL + lay); B((a + b) / 2, 2.1, hd - T / 2, b - a, 0.1, 0.4, CONC); 
    B(gx, 0.08, hd - 0.12, 3.9, 2.2, 0.07, acc, L.METAL); for (const s of [-1, 1]) { B(gx + s * 2.1, 0, hd - 0.15, 0.5, 2.6, 0.5, col); B(gx + s * 2.1, 2.6, hd - 0.15, 0.62, 0.12, 0.62, acc); B(gx + s * 2.1, 2.72, hd - 0.15, 0.2, 0.26, 0.2, WHITE, L.ADS, { uf: [0.01, 0.01, 0.02, 0.02] }); }
    if (rng.chance(0.4)) for (let i = Math.floor((b - a) / 0.5); i--;) B(a + 0.25 + i * 0.5, 2.2, hd - T / 2, 0.03, 0.5, 0.03, DARK, plain, { faces: 'fblr' });
    const lawn = rng.chance(0.32); g.quad(P(-hw, 0.05, hd), P(hw, 0.05, hd), P(hw, 0.05, -hd), P(-hw, 0.05, -hd), lawn ? rgb('#b9c48e') : rgb('#c9bca8'), lawn ? L.GREEN : L.PAVER); g.quad(P(gx - 1.9, 0.07, hd), P(gx + 1.9, 0.07, hd), P(gx + 1.9, 0.07, -hd + 1), P(gx - 1.9, 0.07, -hd + 1), WHITE, L.PAVER);
    for (let i = lawn ? rng.int(2, 6) : rng.int(0, 1); i--;) { const p = P(rng.range(a + 0.6, b - 0.6), 0, hd - 0.9); g.add(BUSH, mat4(p[0], 0.35, p[2], rng() * 6, 0, 0, rng.range(0.4, 0.75)), rgb(rng.pick(['#5f7a3c', '#6f8a44', '#56703a', '#8a4a68'])), L.GREEN); }
    const bw = w - 4.5, bd = d - 8.5, oz = -hd + bd / 2 + 1, ox = -gate * 0.8; B(ox, 0, oz, bw, H, bd, col, L.HOUSE + lay, { uf: this.huv(o, bw, 0), us: this.huv(o, bd, 1), topLayer: L.ROOF, topCol: rgb('#cfc5b5') });
    const vw = bw * rng.range(0.4, 0.55), vx = ox - (gate * (bw - vw)) / 2, vh = H - (rng.chance(0.4) ? FL : 0), stone = look === 4 || rng.chance(0.25); B(vx, 0, oz + bd / 2 + 1.1, vw, vh, 2.2, stone ? (look === 4 ? shade(col, 0.95) : rgb('#e9dcc6')) : look === 1 ? (o.seed & 8 ? rgb('#a3a9ae') : rgb('#c08a5e')) : shade(col, 1.03), stone ? L.STONE + lay : L.HOUSE + lay, { uf: stone ? null : this.huv(o, vw, 2), us: [0.9, 0.9, 0.92, 0.92], topLayer: L.ROOF, topCol: rgb('#cfc5b5') });
    if (stone) for (let f = 0; f < Math.round(vh / FL); f++) { B(vx, f * FL + 0.9, oz + bd / 2 + 2.22, vw * 0.7, 1.7, 0.06, rgb('#2b3238'), L.GLASS + lay, { uf: [0, 0, 0.25, 0.125] }); }
    const cx = ox + (gate * vw) / 2, cw = bw - vw; for (let f = 1; f < fl; f++) { B(cx, f * FL - 0.1, oz + bd / 2 + 0.9, cw, 0.2, 1.8, CONC); B(cx, f * FL + 0.1, oz + bd / 2 + 1.72, cw, 0.85, 0.06, look === 1 ? rgb('#a9d2da') : look === 3 ? o.trim : rng.chance(0.5) ? rgb('#8fa3a8') : DARK, look === 1 ? L.GLASS + lay : plain, { faces: 'fbt' }); } B(cx + gate * cw * 0.42, 0, oz + bd / 2 + 1.6, 0.34, FL, 0.34, col);
    B(ox, H, oz, bw + 0.8, 0.32, bd + 0.8, acc, plain, { faces: 'fblrtd' }); if (look === 2) { hip(g, P, ox, oz, bw + 1.2, bd + 1.2, H + 0.3, 2.7, TERRA); if (vh > H - 1) hip(g, P, vx, oz + bd / 2 + 0.4, vw + 0.9, 4.6, H + 0.32, 1.9, TERRA); } else { B(ox, H + 0.32, oz, bw * 0.35, 2.4, bd * 0.4, col); this.tank(g, P(ox, H + 2.72, oz), rng.pick(TANK), 0.7); } if (look === 3) for (let f = 1; f <= fl; f++) B(ox, f * FL - 0.3, oz, bw + 0.2, 0.26, bd + 0.2, o.trim, plain, { faces: 'fblr' });
    if (look !== 2 && rng.chance(0.45)) { const p = P(ox + bw * 0.28, H + 0.32, oz + bd * 0.1); for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) { const q = P(ox + bw * 0.24 + k * 1.1, 0, oz - bd * 0.3 + i * 1.9); g.box(q[0], H + 0.75, q[2], 1.04, 0.05, 1.7, yaw, rgb('#1c2a44'), L.GLASS + 0.5, { ut: [0, 0, 0.5, 0.5] }); } g.box(p[0], H + 0.32, p[2], 0.1, 0.5, 0.1, yaw, STEEL, plain); }
    if (rng.chance(0.6)) B(ox + bw / 2 + 0.2, FL + 0.3, oz, 0.34, 0.56, 0.84, rng.pick(ACG)); 
  }
}
const TANKG = new THREE.CylinderGeometry(1, 1, 1, 9, 1), DISH = new THREE.SphereGeometry(0.55, 7, 2, 0, 6.283, 0, 0.9), BUSH = new THREE.IcosahedronGeometry(1, 1);
