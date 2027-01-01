import * as THREE from 'three';
import { LANDMARKS } from '../city.js';
import { Geo, L, rgb, mat4, makeRng } from '../util.js';

const WHITE = rgb('#f1eee6'), STONE = rgb('#e0b771'), STONE2 = rgb('#cfa35c'), PINK = rgb('#d9ab86'), CREAM = rgb('#e2d0a6'), GREYM = rgb('#cbc5b8'), COPPER = rgb('#4b8f7c'), BLUE = rgb('#ffffff'), TEAL = rgb('#3b7a74'), DARK = rgb('#2b2a29'), BRONZE = rgb('#8a6436'), GREEN = rgb('#1f7f55'), SLATE = rgb('#7a5644');

const MASON = new Set([STONE, STONE2, PINK, CREAM]);
/** Wraps a Geo with a local frame so each landmark is modelled around its own origin. */
class Frame {
  constructor(g, x, z, yaw, colliders, y = 0, scale = 1) { Object.assign(this, { g, x, z, yaw, y, col: colliders, k: scale }); this.m = mat4(x, y, z, yaw, 0, 0, scale); this.s = Math.sin(yaw); this.c = Math.cos(yaw); }
  w(lx, lz) { const k = this.k; return [this.x + (lx * this.c + lz * this.s) * k, this.z + (-lx * this.s + lz * this.c) * k]; }
  box(lx, y, lz, sx, sy, sz, col, layer = MASON.has(col) ? L.STONE : L.PLAIN, opt = {}) { const [x, z] = this.w(lx, lz), k = this.k; this.g.box(x, y * k + this.y, z, sx * k, sy * k, sz * k, this.yaw + (opt.ry ?? 0), col, layer, opt); return this; }
  add(geo, m, col, layer = L.PLAIN, uv = [1, 1]) { this.g.add(geo, new THREE.Matrix4().multiplyMatrices(this.m, m), col, layer, uv); return this; }
  cyl(lx, y, lz, r0, r1, h, col, layer = MASON.has(col) ? L.STONE : L.PLAIN, seg = 20, uv = [r0 * 0.8, h / 8]) { return this.add(new THREE.CylinderGeometry(r1, r0, h, seg, 1), mat4(lx, y + h / 2, lz), col, layer, uv); }
  /** Onion or round dome by revolving a profile; `pt` pulls the crown to a point. */
  dome(lx, y, lz, r, h, col, layer = L.PLAIN, pt = 0, bulge = 0, uv = [6, 2]) {
    const pts = []; for (let i = 0; i <= 18; i++) { const t = i / 18, a = t * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(0.001, r * Math.cos(a) * (1 + bulge * Math.sin(t * Math.PI) * (1 - t))), h * (Math.sin(a) * (1 - pt) + t * pt + pt * 0.35 * t ** 6))); }
    return this.add(new THREE.LatheGeometry(pts, 32), mat4(lx, y, lz), col, layer, uv);
  }
  finial(lx, y, lz, h, col = rgb('#d9b24a')) { this.cyl(lx, y, lz, h * 0.05, 0.02, h, col, 0, 6); return this.add(new THREE.SphereGeometry(h * 0.13, 8, 6), mat4(lx, y + h * 0.3, lz), col); }
  /** Pointed-arch panel standing in the local XY plane, optionally with a frame. */
  arch(lx, y, lz, w, h, ry, col, layer = L.PLAIN, frame = null, rx = 0) {
    if (frame) { this.add(new THREE.ShapeGeometry(archShape(w * 1.24, h * 1.1), 8), mat4(lx, y, lz, ry, rx), frame); lx += Math.sin(ry) * 0.05; lz += Math.cos(ry) * 0.05; }
    return this.add(new THREE.ShapeGeometry(archShape(w, h), 8), mat4(lx, y, lz, ry, rx), col, layer);
  }
  arcade(x0, x1, n, y, z, w, h, ry, col, frame) { for (let i = 0; i < n; i++) { const t = x0 + ((x1 - x0) * (i + 0.5)) / n; if (Math.abs(Math.cos(ry)) > 0.5) this.arch(t, y, z, w, h, ry, col, 0, frame); else this.arch(z, y, t, w, h, ry, col, 0, frame); } return this; }
  /** Pointed arch opening ringed with alternating pale and golden stones, as on Frere Hall. */
  stripes(lx, y, lz, w, h, ry, a = WHITE, b = STONE2) { this.arch(lx, y, lz, w, h, ry, DARK); const s = Math.sin(ry), c = Math.cos(ry), sp = h - w * 0.85, n = 6; for (const sd of [-1, 1]) for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, q = (t) => { const u = 1 - t; return [sd * (u * u * (w / 2) + 2 * u * t * (w / 2)), y + u * u * sp + 2 * u * t * (sp + w * 0.55) + t * t * h]; }, [x0, y0] = q(t0), [x1, y1] = q(t1), k = Math.min(0.62, w * 0.2), nx = sd * (1 - 0.55 * t0), ny = 0.25 + t0, l = Math.hypot(nx, ny), nx1 = sd * (1 - 0.55 * t1), ny1 = 0.25 + t1, l1 = Math.hypot(nx1, ny1), P = (x, yy) => { const [X, Z] = this.w(lx + x * c + 0.07 * s, lz - x * s + 0.07 * c); return [X, yy * this.k + this.y, Z]; }, A = P(x0, y0), B = P(x1, y1), C = P(x1 + (nx1 / l1) * k, y1 + (ny1 / l1) * k), D = P(x0 + (nx / l) * k, y0 + (ny / l) * k); sd > 0 ? this.g.quad(A, D, C, B, i % 2 ? a : b, L.STONE) : this.g.quad(D, A, B, C, i % 2 ? a : b, L.STONE); } return this; }
  /** Octagonal corner turret with an open, domed pavilion on top. */
  chattri(lx, y, lz, r, h, col, dome, trim = col) { this.cyl(lx, y, lz, r, r, h, col, L.STONE, 8); this.cyl(lx, y + h, lz, r * 1.18, r * 1.18, 0.5, trim, L.PLAIN, 8); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; this.cyl(lx + Math.sin(a) * r * 0.86, y + h + 0.5, lz + Math.cos(a) * r * 0.86, 0.24, 0.2, r * 0.95, col, L.PLAIN, 6); } this.cyl(lx, y + h + 0.5 + r * 0.95, lz, r * 1.3, r * 1.22, 0.4, trim, L.PLAIN, 8); this.dome(lx, y + h + 0.9 + r * 0.95, lz, r * 1.02, r * 1.12, dome, L.STONE, 0.25, 0.14); return this.finial(lx, y + h + 0.9 + r * 2.0, lz, r * 0.7); }
  solid(lx, lz, hw, hd, top = 40, ry = 0) { const [x, z] = this.w(lx, lz); this.col.rect(x, z, hw * this.k, hd * this.k, this.yaw + ry, top * this.k); return this; }
  round(lx, lz, r, top = 40) { const [x, z] = this.w(lx, lz); this.col.circle(x, z, r * this.k, top * this.k); return this; }
  pyramid(lx, y, lz, w, d, h, col, layer = L.PLAIN) { return this.box(lx, y, lz, w, h, d, col, layer, { taper: 0.02 }); }
  gable(lx, y, lz, w, h, len, ry, col, layer = L.PLAIN) {
    const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]);
    return this.add(new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }), mat4(lx, y, lz, ry).multiply(mat4(0, 0, -len / 2)), col, layer, [0.1, 0.1]);
  }
}
function archShape(w, h) {
  const s = new THREE.Shape(), a = w / 2, sp = h - w * 0.85;
  s.moveTo(-a, 0); s.lineTo(a, 0); s.lineTo(a, sp); s.quadraticCurveTo(a, sp + w * 0.55, 0, h); s.quadraticCurveTo(-a, sp + w * 0.55, -a, sp); s.closePath(); return s;
}
const clock = (f, x, y, z, r, ry) => { f.add(new THREE.CircleGeometry(r, 24), mat4(x, y, z, ry), rgb('#f7f2df')); const o = 0.05; for (const [len, a] of [[0.62, 0.5], [0.82, -1.9]]) f.add(new THREE.PlaneGeometry(r * 0.1, r * len), mat4(x + Math.sin(ry) * o, y, z + Math.cos(ry) * o, ry, 0, a).multiply(mat4(0, r * len * 0.42, 0)), DARK); };

const build = {
  mazar(f) {
    // stepped marble terrace
    f.box(0, 0, 0, 104, 1.6, 104, WHITE, L.MARBLE); f.box(0, 1.6, 0, 92, 2.4, 92, WHITE, L.MARBLE);
    for (const [x, z, w, d] of [[0, 56, 20, 9], [0, -56, 20, 9], [56, 0, 9, 20], [-56, 0, 9, 20]]) for (let k = 0; k < 5; k++) f.box(x * (1 - k * 0.018), 0, z * (1 - k * 0.018), w, 0.8 * (k + 1), d, WHITE, L.MARBLE);
    for (let k = 0; k < 9; k++) f.box(0, 0, 53 + k * 1.1, 30, 4 - k * 0.44, 1.1, WHITE, L.MARBLE); for (const x of [-15.6, 15.6]) f.box(x, 0, 57.5, 1.4, 4.4, 10, WHITE, L.MARBLE);
    f.solid(0, 0, 52, 52, 4);
    const B = 26, T = 21.5, H = 27, y = 4, lean = Math.atan2(B - T, H), len = Math.hypot(B - T, H);
    // each inclined face is a slab pierced by a tall pointed arch
    const face = new THREE.Shape([[-B, 0], [B, 0], [T, len], [-T, len]].map((p) => new THREE.Vector2(...p)));
    face.holes.push(new THREE.Path(archShape(17, 21).getPoints(10)));
    const slab = new THREE.ExtrudeGeometry(face, { depth: 3.2, bevelEnabled: false, curveSegments: 10 });
    for (let i = 0; i < 4; i++) {
      const R = new THREE.Matrix4().makeRotationY((i * Math.PI) / 2);
      f.add(slab, R.clone().multiply(mat4(0, y, B, 0, -lean)).multiply(mat4(0, 0, -3.2)), WHITE, L.MARBLE, [0.06, 0.06]);
      f.add(new THREE.ShapeGeometry(archShape(17, 21), 10), R.clone().multiply(mat4(0, y, B - 3, 0, -lean)), BRONZE, L.PLAIN);
      for (let k = -3; k <= 3; k++) f.add(new THREE.BoxGeometry(0.28, 19 - Math.abs(k) * 2.4, 0.3), R.clone().multiply(mat4(k * 2.2, y, B - 2.8, 0, -lean)).multiply(mat4(0, (19 - Math.abs(k) * 2.4) / 2, 0)), rgb('#c79a55'));
      for (let k = 1; k < 7; k++) f.add(new THREE.BoxGeometry(16.6 - Math.max(0, k - 3) * 3, 0.24, 0.3), R.clone().multiply(mat4(0, y, B - 2.75, 0, -lean)).multiply(mat4(0, k * 2.8, 0)), rgb('#c79a55'));
    }
    f.box(0, y + H - 0.4, 0, T * 2, 1.6, T * 2, WHITE, L.MARBLE);
    f.cyl(0, y + H + 1.2, 0, 20.6, 20.4, 1.6, WHITE, L.MARBLE, 48); f.dome(0, y + H + 2.4, 0, 20.4, 17.5, WHITE, L.MARBLE, 0.12, 0.05, [14, 4]);
    // fountains channel and lawns' lamp plinths
    for (let k = 0; k < 6; k++) f.box(0, 0.05, 66 + k * 5.5, 7, 0.35, 4.4, rgb('#4f9fb0'), L.PLAIN);
  },
  empress(f) {
    f.box(0, 0, 0, 80, 7, 26, STONE, L.PLAIN); f.gable(0, 7, 0, 26, 6, 80, Math.PI / 2, SLATE);
    f.arcade(-39, 39, 14, 0, 13.06, 3.6, 5.4, 0, DARK, STONE2); f.box(0, 6.7, 0, 81, 0.6, 27, STONE2);
    for (const x of [-37, 37]) { f.box(x, 0, 2, 11, 12, 30, STONE); f.gable(x, 12, 2, 12, 5, 31, 0, SLATE); f.arch(x, 0, 17.05, 5, 8, 0, DARK, 0, STONE2); f.arch(x, 9.5, 17.05, 1.6, 2.6, 0, DARK, 0, STONE2); }
    f.box(0, 0, 9, 13, 29, 13, STONE); f.arch(0, 0, 15.56, 6, 10, 0, DARK, 0, STONE2);
    for (const y of [12, 21]) f.box(0, y, 9, 13.8, 0.7, 13.8, STONE2);
    for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const sx = Math.sin(ry), cz = Math.cos(ry); clock(f, sx * 6.56, 25, 9 + cz * 6.56, 2.5, ry); f.arch(sx * 6.56, 14, 9 + cz * 6.56, 2.6, 5.5, ry, DARK, 0, STONE2); }
    f.box(0, 29, 9, 14, 0.8, 14, STONE2); f.box(0, 29.8, 9, 10, 4, 10, STONE); f.pyramid(0, 33.8, 9, 10.6, 10.6, 9, SLATE); f.finial(0, 42.6, 9, 3);
    for (const x of [-6, 6]) for (const z of [3, 15]) { f.cyl(x, 0, z, 1.1, 1, 32, STONE2, L.STONE, 8); f.cyl(x, 32, z, 1.2, 0.05, 4.5, SLATE, 0, 8); }
    f.solid(0, 0, 41, 14, 12).solid(-37, 2, 6, 15.5, 14).solid(37, 2, 6, 15.5, 14).solid(0, 9, 7, 7);
  },
  kmc(f) { // golden stone, three storeys, octagonal domed corner turrets and a tall domed clock tower
    f.box(0, 0, 0, 78, 16, 20, PINK); for (const [y, h, w] of [[0.4, 5, 3.4], [6.4, 4.2, 2.6], [11.4, 3.4, 2.4]]) { f.arcade(-37, 37, 15, y, 10.06, w, h, 0, DARK, STONE); f.arcade(-37, 37, 15, y, -10.06, w, h, Math.PI, DARK, STONE); } for (const y of [5.9, 11, 15.8]) f.box(0, y, 0, 79, 0.55, 21.2, STONE); for (let i = 0; i < 27; i++) f.box(-38 + i * 2.92, 16.3, 10.1, 0.7, 0.9, 0.5, PINK);
    for (let i = 0; i < 6; i++) { f.box(-32 + i * 12.8, 6, 10.9, 4.2, 0.3, 1.7, STONE); f.box(-32 + i * 12.8, 6.3, 11.65, 4.2, 0.9, 0.2, STONE); }
    for (const x of [-37, 37]) for (const z of [-7.5, 8.5]) f.chattri(x, 0, z, 4.4, 17.5, PINK, PINK, STONE); f.box(0, 0, 4, 15, 21, 14, PINK); f.stripes(0, 0.4, 11.08, 7, 9.5, 0, STONE, PINK); f.arch(0, 11.5, 11.06, 4, 6, 0, DARK, 0, STONE); f.box(0, 10.6, 11.6, 6, 0.4, 1.6, STONE); for (const x of [-6.6, 6.6]) f.chattri(x, 14, 10.4, 1.5, 7, PINK, PINK, STONE);
    f.box(0, 21, 4, 9.6, 17, 9.6, PINK); for (const y of [21, 28.5, 37.2]) f.box(0, y, 4, 10.6, 0.7, 10.6, STONE); for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const sx = Math.sin(ry), cz = Math.cos(ry); clock(f, sx * 4.86, 33, 4 + cz * 4.86, 2.5, ry); f.arch(sx * 4.86, 22.3, 4 + cz * 4.86, 2.8, 5.4, ry, DARK, 0, STONE); } for (const x of [-4.3, 4.3]) for (const z of [-0.3, 8.3]) f.chattri(x, 37.9, z, 0.95, 1.2, PINK, PINK, STONE); f.cyl(0, 37.9, 4, 3.6, 3.6, 3.6, PINK, L.STONE, 8); f.dome(0, 41.5, 4, 4, 5, PINK, L.STONE, 0.25, 0.12); f.finial(0, 46.6, 4, 3.4); f.solid(0, 0, 41, 12, 17).solid(0, 4, 8, 8);
  },
  hbl(f) {
    f.box(0, 0, 0, 46, 9, 34, rgb('#e6e1d6'), L.RIBBON, { uf: [0, 0, 3, 0.75], topLayer: L.ROOF });
    // the tower: dark glass wrapped in a basketwork of bowed stone panels, every other one on every other floor
    const R = 14, H = 96, N = 24, S = 26, fh = H / N, BEIGE = rgb('#e2c9a2'), PALE = rgb('#f0e2c8'); f.cyl(0, 9, 0, R - 0.5, R - 0.5, H, rgb('#5a6468'), L.RIBBON, 40, [6, 7.25]);
    { const p = [], w = (Math.PI * 2 * R) / S, a = w * 0.3, b = w * 0.56, d = 1.5, V = (x, y, z) => p.push(x, y, z), quad = (...q) => { for (const k of [0, 1, 2, 0, 2, 3]) V(...q[k]); }, h = fh * 0.98, lo = [[-a, -h, 0], [a, -h, 0]], mid = [[-b, 0, 0], [b, 0, 0]], up = [[-a, h, 0], [a, h, 0]], F = (q, z) => [q[0] * 0.86, q[1] * 0.94, z]; quad(F(lo[0], d * 0.5), F(lo[1], d * 0.5), F(mid[1], d), F(mid[0], d)); quad(F(mid[0], d), F(mid[1], d), F(up[1], d * 0.5), F(up[0], d * 0.5)); quad(lo[0], F(lo[0], d * 0.5), F(mid[0], d), mid[0]); quad(mid[0], F(mid[0], d), F(up[0], d * 0.5), up[0]); quad(F(lo[1], d * 0.5), lo[1], mid[1], F(mid[1], d)); quad(F(mid[1], d), mid[1], up[1], F(up[1], d * 0.5)); quad(lo[0], lo[1], F(lo[1], d * 0.5), F(lo[0], d * 0.5)); quad(F(up[0], d * 0.5), F(up[1], d * 0.5), up[1], up[0]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2).fill(0.3), 2)); g.computeVertexNormals(); g.setIndex(Array.from({ length: p.length / 3 }, (_, i) => i)); for (let j = 0; j < N; j++) for (let i = 0; i < S; i++) { if ((i + j) % 2) continue; const t = (i / S) * Math.PI * 2; f.add(g, mat4(Math.sin(t) * (R - 0.45), 9 + (j + 0.5) * fh, Math.cos(t) * (R - 0.45), t), j % 2 ? BEIGE : PALE); } }
    f.box(0, 9, -R - 1.5, 11, H + 5, 7, PALE); for (let i = 0; i < 6; i++) f.box(-5 + i * 2, 9, -R - 5.2, 0.5, H + 5, 0.6, BEIGE); // the ribbed stair and lift tower behind
    f.cyl(0, 9 + H, 0, R + 1.3, R + 1.3, 5, rgb('#efeae0'), 0, 36); f.cyl(0, 14 + H, 0, 7, 7, 4, rgb('#cfc9bd'), 0, 20); f.cyl(0, 18 + H, 0, 0.35, 0.1, 13, rgb('#c0483a'), 0, 6);
    f.solid(0, 0, 23, 17, 110);
  },
  frere(f) { // golden limestone, striped Gothic arches, green copper spires; gable end to the road
    const G = STONE; f.box(0, 0, 0, 30, 1.3, 46, STONE2); f.box(0, 1.3, 0, 19, 16, 40, G); f.gable(0, 17.3, 0, 20.4, 9.5, 41, 0, COPPER); f.gable(0, 17.3, 20.1, 19, 8.8, 0.8, 0, G);
    f.add(new THREE.CircleGeometry(1.9, 20), mat4(0, 20.6, 20.56), WHITE); f.add(new THREE.CircleGeometry(1.4, 12), mat4(0, 20.6, 20.6), DARK); for (let i = 0; i < 8; i++) f.add(new THREE.BoxGeometry(0.16, 1.3, 0.1), mat4(Math.sin(i * 0.785) * 0.75, 20.6 + Math.cos(i * 0.785) * 0.75, 20.64, 0, 0, -i * 0.785), WHITE);
    f.box(0, 1.3, 21.6, 19, 7.6, 3.4, G); for (const x of [-6, 0, 6]) f.stripes(x, 1.3, 23.36, 4.6, 6.6, 0); f.box(0, 8.9, 21.6, 20, 0.6, 4.2, WHITE); for (let i = 0; i < 7; i++) f.stripes(-7.5 + i * 2.5, 10.2, 20.06, 1.7, 4.4, 0); f.box(0, 16.4, 20.1, 19.6, 0.5, 0.7, WHITE);
    for (const sd of [1, -1]) { f.box(sd * 11, 1.3, -2, 3.4, 7.6, 34, G); for (let i = 0; i < 7; i++) { f.stripes(sd * 12.76, 1.3, -16.2 + i * 4.75, 3.5, 6.2, (sd * Math.PI) / 2); f.stripes(sd * 9.56, 10.2, -16.2 + i * 4.75, 2, 4.6, (sd * Math.PI) / 2); } f.box(sd * 11, 8.9, -2, 4.2, 0.6, 35, WHITE); f.box(sd * 9.9, 16.4, 0, 0.8, 0.5, 40.6, WHITE); }
    f.cyl(-11, 0, 18.5, 4.5, 4.3, 25, G, L.STONE, 8); for (const y of [8.9, 17, 24.8]) f.cyl(-11, y, 18.5, 4.85, 4.85, 0.6, WHITE, 0, 8); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; f.stripes(-11 + Math.sin(a) * 4.05, 18.2, 18.5 + Math.cos(a) * 4.05, 1.7, 5.4, a); f.arch(-11 + Math.sin(a) * 4.12, 10.6, 18.5 + Math.cos(a) * 4.12, 1.1, 3.8, a, DARK); f.cyl(-11 + Math.sin(a + 0.39) * 4.5, 25.4, 18.5 + Math.cos(a + 0.39) * 4.5, 0.36, 0.03, 3, G, 0, 6); } f.cyl(-11, 25.4, 18.5, 4.3, 0.12, 13, COPPER, 0, 8); f.finial(-11, 38, 18.5, 3);
    f.cyl(0, 25, 2, 1.4, 1.1, 5, COPPER, 0, 8); f.cyl(0, 30, 2, 1.2, 0.05, 11, COPPER, 0, 8); f.finial(0, 40.6, 2, 2.4); f.solid(0, 0, 13, 23, 18).round(-11, 18.5, 4.8);
  },
  tower(f) { // slim Gothic clock tower: gabled base, corner pinnacles, steep stone spire
    const G = STONE; f.box(0, 0.3, 0, 12, 0.9, 12, STONE2); f.box(0, 1.2, 0, 7.6, 9.5, 7.6, G, L.STONE, { taper: 0.94 }); f.box(0, 10.7, 0, 6.2, 9, 6.2, G, L.STONE, { taper: 0.95 }); f.box(0, 19.7, 0, 7, 0.6, 7, WHITE);
    for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const sx = Math.sin(ry), cz = Math.cos(ry); f.stripes(sx * 3.84, 1.3, cz * 3.84, 3.6, 7, ry); f.gable(sx * 3.7, 8.6, cz * 3.7, 5.6, 4.4, 0.7, ry, G, L.STONE); f.stripes(sx * 3.14, 11.4, cz * 3.14, 1.7, 3.6, ry); clock(f, sx * 3.1, 17.4, cz * 3.1, 1.6, ry); f.gable(sx * 2.9, 20.2, cz * 2.9, 3.6, 4.2, 0.6, ry, G, L.STONE); f.arch(sx * 3.24, 20.4, cz * 3.24, 1, 2.4, ry, DARK); }
    for (const x of [-1, 1]) for (const z of [-1, 1]) { f.box(x * 4, 1.2, z * 4, 1.7, 9.6, 1.7, G); f.pyramid(x * 4, 10.8, z * 4, 1.9, 1.9, 5, G, L.STONE); f.box(x * 3.1, 10.7, z * 3.1, 1.1, 9.6, 1.1, G); f.pyramid(x * 3.1, 20.3, z * 3.1, 1.3, 1.3, 4.6, G, L.STONE); } f.pyramid(0, 20.3, 0, 5.4, 5.4, 15, G, L.STONE); f.finial(0, 34.8, 0, 2.6);
  },
  /** Tapering stone blade drawn as a flat outline and given thickness. */
  blade(f, pts, x, z, ry, depth, col) { const s = new THREE.Shape(); s.moveTo(...pts[0]); for (const p of pts.slice(1)) p.length === 2 ? s.lineTo(...p) : s.quadraticCurveTo(...p); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: depth - 0.24, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 1, curveSegments: 14 }); g.translate(0, 0, -(depth - 0.24) / 2); f.add(g, mat4(x, 0.4, z, ry), col, L.MARBLE, [0.09, 0.09]); },
  teen(f) { // three straight blades whose flared feet run together into low arches
    for (const [i, h] of [[-1, 25], [0, 27], [1, 26]]) { const S = 8.2, L0 = i === -1 ? 3.6 : S / 2, R0 = i === 1 ? 3.6 : S / 2; build.blade(f, [[-1.25, 0], [1.25, 0], [1.3, 2.6, R0, 3.5], [R0, 4.15], [1.75, 4.5, 1.32, 9], [0.95, h - 1.7], [-0.95, h], [-1.32, 9], [-1.75, 4.5, -L0, 4.15], [-L0, 3.5], [-1.3, 2.6, -1.25, 0]], i * S, i === 0 ? 0 : -1.6, i * -0.34, 2.5, GREYM); }
    hedge(f, 12.2, 26);
  },
  doT(f) { // a pair of sword blades back to back, each sweeping out into one long foot
    f.cyl(0, 0.3, 0, 9.6, 9.4, 1.1, rgb('#a87463'), L.MARBLE, 32); for (const s of [-1, 1]) build.blade(f, s > 0 ? [[0.35, 1.2], [7.6, 1.2], [7.6, 1.5], [3.4, 2.1, 2.75, 7.5], [2.05, 25.2], [0.35, 27]] : [[-0.35, 1.2], [-0.35, 27], [-2.05, 25.2], [-2.75, 7.5], [-3.4, 2.1, -7.6, 1.5], [-7.6, 1.2]], 0, 0, 0.5, 2.8, GREYM); hedge(f, 12.2, 26);
  },
  mohatta(f) { // pink and cream stone, domed pavilions on every corner, teal shutters
    const P = PINK, Y = CREAM; f.box(0, 0, 0, 46, 1.2, 34, STONE2); f.box(0, 1.2, 0, 36, 12.6, 25, P); for (const y of [7.3, 13.4]) f.box(0, y, 0, 38.4, 0.55, 27.4, Y); f.box(0, 13.9, 0, 37, 1.1, 26, P);
    for (const sd of [1, -1]) { const ry = sd > 0 ? 0 : Math.PI; for (const y of [1.6, 8.2]) { f.arcade(-17, 17, 8, y, 12.56 * sd, 2.3, 4.4, ry, TEAL, Y); f.arcade(-11, 11, 5, y, 18.06 * sd, 2.3, 4.4, ry + Math.PI / 2, TEAL, Y); } for (let i = 0; i < 3; i++) { f.box(-12 + i * 12, 7.9, 13.6 * sd, 5, 0.3, 2.2, Y); f.box(-12 + i * 12, 8.2, 14.6 * sd, 5, 0.9, 0.18, P); } }
    f.box(0, 1.2, 14, 11, 14.4, 4.5, P); f.arch(0, 1.3, 16.32, 5.4, 9.4, 0, TEAL, 0, Y); f.arch(0, 11.2, 16.32, 3, 3.8, 0, TEAL, 0, Y); for (const [x, r] of [[0, 3.4], [-7.6, 2.3], [7.6, 2.3]]) f.chattri(x, 15, x ? 4 : 2, r, 1.6, P, rgb('#cf9a78'), Y); for (const x of [-18, 18]) for (const z of [-12, 12]) f.chattri(x, 1.2, z, 3.2, 14, P, rgb('#cf9a78'), Y); f.cyl(0, 0, 30, 5, 5, 0.7, STONE2, 0, 24); f.cyl(0, 0.4, 30, 4.5, 4.5, 0.4, rgb('#4f9fb0'), 0, 24); f.solid(0, 0, 21, 16, 16);
  },
  shrine(f) { // cream stone shrine on its hill: tiled portal under a square tower, screened dome behind
    const C = CREAM; for (let k = 0; k < 4; k++) f.box(0, k * 1.7, 0, 58 - k * 6, 1.7, 56 - k * 6, rgb('#d9cbab'), L.STONE); for (let k = 0; k < 10; k++) f.box(0, k * 0.68, 31 - k * 1.2, 12, 0.68, 4, WHITE, L.MARBLE);
    f.box(0, 6.8, -2, 36, 10, 24, C); for (let i = 0; i < 9; i++) if (Math.abs(i - 4) > 1) { f.box(-16 + i * 4, 6.8, 10.4, 1.4, 11, 1, C); f.arch(-14 + i * 4, 8, 10.12, 1.6, 5, 0, DARK, 0, C); } f.box(0, 16.6, -2, 37, 0.8, 25, STONE); f.box(0, 15.2, 10.2, 36.4, 1.5, 0.6, GREEN);
    f.box(0, 6.8, 11, 13, 15, 6, C); f.box(0, 21.6, 11, 13.8, 0.6, 6.8, STONE); f.box(0, 6.9, 14.05, 9.4, 11.6, 0.16, BLUE, L.TILE, { uf: [0, 0, 1.2, 1.5] }); f.box(0, 6.9, 14.16, 6, 9.6, 0.12, DARK); f.box(0, 19.2, 14.06, 8.6, 1.7, 0.18, BLUE, L.TILE, { uf: [0, 0, 1.6, 0.3] }); f.box(0, 22.2, 11, 7.6, 10, 5.6, C); f.box(0, 24, 13.86, 3.2, 6, 0.1, rgb('#a8966e'), L.KERB, { uf: [0, 0, 0.01, 0.01] }); f.box(0, 32.2, 11, 8.6, 0.5, 6.6, STONE); f.dome(0, 32.7, 11, 3, 2.8, C, L.STONE, 0.05);
    f.cyl(0, 17.4, -4, 9.4, 9.4, 2.6, C, L.STONE, 28); f.dome(0, 20, -4, 9.6, 9.6, rgb('#a9a597'), L.PAVER, 0.1, 0.04, [9, 4]); f.finial(0, 29.4, -4, 4); for (const x of [-16.5, 16.5]) { f.cyl(x, 16.6, 8, 1.5, 1.4, 7, C, L.STONE, 12); f.dome(x, 23.6, 8, 1.7, 1.9, C, L.STONE, 0.15); f.finial(x, 25.5, 8, 1.4); } f.solid(0, 0, 29, 28, 30);
  },
  icon(f) {
    const G = rgb('#cfe0ea'); f.box(0, 0, 0, 62, 13, 50, rgb('#e8e4da'), L.RIBBON, { uf: [0, 0, 4, 1], us: [0, 0, 3, 1], topLayer: L.ROOF });
    // the tall tower steps in as it climbs, with a sail-like crown
    let y = 13, w = 27; for (const h of [70, 62, 50, 34]) { f.box(-13, y, 0, w, h, w * 0.92, G, L.GLASS + 0.3, { uf: [0, 0, w / 13, h / 13], us: [0.25, 0, 0.25 + w / 13, h / 13], topLayer: L.ROOF }); for (const sx of [-1, 1]) for (const sz of [-1, 0, 1]) f.box(-13 + sx * w / 2, y, sz * w * 0.44, 1.2, h + 3, 1.6, rgb('#f2f0ea')); for (const k of [-0.25, 0.25]) for (const sz of [-1, 1]) f.box(-13 + k * w, y, sz * w * 0.465, 1.1, h, 0.7, rgb('#f2f0ea')); y += h; w -= 3.6; }
    f.pyramid(-13, y, 0, w, w * 0.8, 17, rgb('#dfe7ea'), L.PLAIN); f.cyl(-13, y + 13, 0, 0.5, 0.1, 18, rgb('#c94b3b'), 0, 6);
    f.box(17, 13, 0, 20, 118, 22, G, L.GLASS + 0.7, { uf: [0, 0, 1.6, 9], us: [0, 0, 1.7, 9], topLayer: L.ROOF }); f.box(17, 131, 0, 21.5, 2.5, 23.5, rgb('#f2f0ea')); f.box(17, 133.5, 0, 9, 6, 9, rgb('#d8d5cc'));
    f.solid(0, 0, 31, 25, 130);
  },
  dolmen(f) {
    f.box(0, 0, 0, 92, 15, 40, rgb('#efe8da'), L.PLAIN); f.arcade(-45, 45, 11, 0, 20.06, 5, 9, 0, rgb('#2f4550'), rgb('#d9c7a2')); f.box(0, 14.6, 0, 93.4, 1.2, 41.4, rgb('#c9b48c'));
    for (const x of [-25, 25]) { f.box(x, 15, -3, 24, 112, 24, rgb('#d8e8ee'), L.GLASS + 0.2 + (x > 0 ? 0.4 : 0), { uf: [0, 0, 1.9, 8.6], us: [0, 0, 1.9, 8.6] }); for (const o of [-12, 12]) for (const q of [-12, 0, 12]) f.box(x + o, 15, -3 + q, 1.7, 115, 1.7, rgb('#efe9dd')); f.cyl(x, 127, -3, 9, 9, 6, rgb('#efe9dd'), 0, 24); f.dome(x, 133, -3, 9.2, 5, rgb('#8fb0ba'), 0, 0.1); }
    f.solid(0, 0, 46, 20, 125);
  },
  bagh(f) { // park with the domed stone pavilion of the old Parade
    f.box(0, 0, 14, 30, 1, 30, STONE2); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; f.cyl(Math.sin(a) * 8.5, 1, 14 + Math.cos(a) * 8.5, 0.7, 0.6, 7, STONE, 0, 10); }
    f.cyl(0, 8, 14, 10, 10, 1.6, STONE, L.STONE, 8); f.dome(0, 9.6, 14, 8.6, 6.5, PINK, 0, 0.25, 0.1); f.finial(0, 16, 14, 2.6); f.solid(0, 14, 15, 15, 9);
    const path = rgb('#d8c6a6'); f.box(0, 0.02, 0, 5, 0.06, 128, path, L.PAVER, { faces: 't' }); f.box(0, 0.02, 0, 128, 0.05, 5, path, L.PAVER, { faces: 't' });
    f.cyl(0, 0, -34, 9, 9, 0.8, STONE2, 0, 28); f.cyl(0, 0.5, -34, 8.2, 8.2, 0.4, rgb('#4f9fb0'), 0, 28); f.cyl(0, 0.5, -34, 1.6, 0.8, 3.2, WHITE, 0, 12); f.round(0, -34, 9, 2);
  },
  tooba(f) { // one vast cream dome springing from a ring of scalloped arches, with a slim white minaret
    const D = rgb('#dfd5bf'); f.box(0, 0, 0, 86, 0.8, 86, WHITE, L.PAVER); f.dome(0, 5, 0, 37, 15.5, D, L.MARBLE, 0, 0, [18, 4]); f.cyl(0, 0.8, 0, 34.5, 34.5, 4.6, rgb('#3d4c52'), L.PLAIN, 56);
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), sh = new THREE.Shape(); sh.moveTo(-5.1, 0); sh.lineTo(-4.5, 0); sh.quadraticCurveTo(-3.9, 4.6, 0, 4.9); sh.quadraticCurveTo(3.9, 4.6, 4.5, 0); sh.lineTo(5.1, 0); sh.lineTo(5.1, 5.4); sh.quadraticCurveTo(0, 7.2, -5.1, 5.4); f.add(new THREE.ExtrudeGeometry(sh, { depth: 2.4, bevelEnabled: false, curveSegments: 8 }), mat4(s * 36.6, 0.8, c * 36.6, a, 0.16), WHITE, L.MARBLE, [0.1, 0.1]); f.box(s * 39.3, 0.8, c * 39.3, 0.6, 3.2, 1.2, WHITE, L.PLAIN, { ry: a + Math.PI / 24 }); }
    f.cyl(0, 20.2, 0, 1.2, 0.2, 2, WHITE); f.finial(0, 22, 0, 3); f.cyl(48, 0, 30, 2.7, 2.0, 30, WHITE, L.MARBLE, 16); for (const [y, r] of [[30, 3.6], [44, 2.9]]) { f.cyl(48, y - 1.4, 30, 2, r, 1.4, WHITE, 0, 16); f.cyl(48, y, 30, r, r, 1.1, WHITE, L.MARBLE, 16); } f.cyl(48, 31, 30, 1.8, 1.4, 13, WHITE, L.MARBLE, 16); f.cyl(48, 45, 30, 1.3, 1.1, 6, WHITE, L.MARBLE, 16); f.cyl(48, 51, 30, 1.7, 0.08, 9, D, 0, 16); f.finial(48, 59, 30, 3);
    f.box(0, 0.7, 52, 9, 0.4, 22, rgb('#4f9fb0'), L.PLAIN); for (const z of [46, 58]) { f.cyl(0, 0.8, z, 0.4, 0.3, 1.2, WHITE, 0, 12); f.cyl(0, 2, z, 0.5, 2, 0.5, WHITE, 0, 20); } f.round(0, 0, 40, 20).round(48, 30, 2.9);
  },
  stadium(f) {
    const ring = (r0, y0, r1, y1, sx, sz, col, layer, uv) => { const g = new THREE.CylinderGeometry(r1, r0, y1 - y0, 48, 1, true); f.add(g, mat4(0, (y0 + y1) / 2, 0, 0, 0, 0, sx, 1, sz), col, layer, uv); };
    ring(74, 0, 78, 17, 1, 0.9, rgb('#e9e3d6'), L.FINS, [16, 1.3]);
    const tier = ['#2c7a4b', '#e9e4d8', '#2a66a5', '#e0a63a'];
    for (let k = 0; k < 4; k++) { const a = 50 + k * 6.6, b = a + 6.6, g = new THREE.CylinderGeometry(b, a, 4, 48, 1, true); g.index.array.reverse?.(); const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i) * 0.5, 0.86, -n.getZ(i) * 0.5); f.add(g, mat4(0, 2 + k * 4 + 1, 0, 0, 0, 0, 1, 1, 0.9), rgb(tier[k]), L.PLAIN, [10, 0.4]); }
    f.add(new THREE.CylinderGeometry(50, 50, 0.2, 48), mat4(0, 0.1, 0, 0, 0, 0, 1, 1, 0.9), rgb('#8dbb58'), L.GREEN, [1, 1]); f.box(0, 0.2, 0, 3.4, 0.05, 20, rgb('#dcc48e'), L.PLAIN, { faces: 't' });
    for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, x = Math.sin(a) * 68, z = Math.cos(a) * 61; f.add(new THREE.ConeGeometry(12, 7, 4, 1, true), mat4(x, 25, z, a + Math.PI / 4), WHITE); f.cyl(x * 1.1, 0, z * 1.1, 0.4, 0.3, 29, rgb('#d5d2ca'), 0, 6); }
    for (const [x, z] of [[-58, -62], [58, -62], [-58, 62], [58, 62]]) { f.cyl(x, 0, z, 1.1, 0.6, 50, rgb('#c9c9c6'), 0, 8); f.add(new THREE.BoxGeometry(11, 7, 0.8), mat4(x, 52, z, Math.atan2(-x, -z), 0.3), rgb('#fffbe8'), L.ADS, [0.001, 0.001]); f.round(x, z, 1.2); }
    f.round(0, 0, 73, 22);
  },
};

/** Clipped hedge and flower bed round a monument. */
function hedge(f, r, n) { const H = rgb('#6d8a45'); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; f.box(Math.sin(a) * r, 0.4, Math.cos(a) * r, (2 * Math.PI * r) / n + 0.1, 0.75, 0.9, H, L.GREEN, { ry: a }); if (i % 2) f.box(Math.sin(a) * (r - 1.3), 0.4, Math.cos(a) * (r - 1.3), 1.6, 0.4, 0.8, rgb(['#b8475f', '#d8a03a', '#d9d4e4'][i % 3]), L.GREEN, { ry: a }); } }
export function buildLandmarks(mat, colliders, net) {
  const group = new THREE.Group(), out = {};
  for (const [k, l] of Object.entries(LANDMARKS)) {
    if (!build[k]) continue; // FAST is built in real.js
    const g = new Geo(), f = new Frame(g, l.pos[0], l.pos[1], l.yaw, colliders, 0, l.scale ?? 1); build[k](f);
    const m = new THREE.Mesh(g.build(), mat); m.castShadow = m.receiveShadow = true; group.add(m); out[k] = m;
  }
  const g = new Geo(); harbour(g, colliders, net); const h = new THREE.Mesh(g.build(), mat); h.castShadow = h.receiveShadow = true; group.add(h);
  return group;
}

function harbour(g, col, net) {
  const rng = makeRng(9), CC = ['#a8402f', '#2f618f', '#3a6f56', '#c08a35', '#70757a', '#d8d3c6', '#7a3a50'].map(rgb), T = net.terrain;
  const stack = (x, z, yaw, n) => { const f = new Frame(g, x, z, yaw, col); for (let k = 0; k < n; k++) for (const o of [-1.4, 1.4]) f.box(o * 2, k * 2.7, 0, 5, 2.6, 12.5, rng.pick(CC), L.METAL, { uf: [0, 0, 0.6, 1], us: [0, 0, 1.6, 1] }); f.solid(0, 0, 5.4, 6.3, n * 2.7); };
  // the quay by the harbour mouth: cranes, stacks and a ship alongside
  const yaw = 0.405, dx = Math.sin(yaw), dz = Math.cos(yaw);
  for (let i = 0; i < 4; i++) {
    let x = -1424 + dx * i * 88, z = 1139 + dz * i * 88; for (let k = 0; k < 60 && T.shore(x, z) > 13; k++) { x -= dz * 2; z += dx * 2; } for (let k = 0; k < 60 && T.shore(x, z) < 13; k++) { x += dz * 2; z -= dx * 2; }
    const f = new Frame(g, x, z, yaw, col), C = rgb(i % 2 ? '#b8402e' : '#2f5f98');
    for (const a of [-9, 9]) for (const b of [-7, 7]) { f.box(a, 0, b, 1.4, 34, 1.4, C); f.round(a, b, 1.1); }
    for (const b of [-7, 7]) { f.box(0, 14, b, 19, 1.2, 1.2, C); f.box(0, 33, b, 20, 1.6, 1.4, C); }
    f.box(-14, 34, 0, 74, 1.8, 3.2, C); f.box(9, 35, 0, 1.4, 16, 5, C); f.box(4, 34, 0, 7, 5, 6, rgb('#e8e4da')); f.box(-30, 30, 0, 4, 3, 4, rgb('#e8e4da')); f.add(new THREE.BoxGeometry(0.4, 0.4, 44), mat4(-11, 43, 0, -Math.PI / 2, 0.38), C);
    for (let c = 0; c < 6; c++) for (const o of [26, 42, 58]) { const [u, v] = f.w(o, -36 + c * 14.5); if (T.shore(u, v) > 9 && net.query(u, v).e > 9) stack(u, v, yaw, rng.int(1, 4)); }
  }
  // container yards on the port land north of the approach road
  for (let i = 0; i < 260; i++) { const x = rng.range(-1230, -620), z = rng.range(600, 830), a = -0.05 + (rng.chance(0.2) ? 1.57 : 0); if (T.shore(x, z) < 26 || net.query(x, z).e < 14 || col.hits(x, z, 6.5, 7.5, a, 1) || net.nearRail(x, z, 14)) continue; stack(x, z, a, rng.int(1, 5)); }
  const ship = (x, z, yaw, len, hull, cargo) => {
    const s = new Frame(g, x, z, yaw, col, -3.2), sh = new THREE.Shape(), w = len * 0.075; sh.moveTo(-w, -len / 2); sh.lineTo(w, -len / 2); sh.lineTo(w, len * 0.3); sh.quadraticCurveTo(w * 0.8, len * 0.45, 0, len / 2); sh.quadraticCurveTo(-w * 0.8, len * 0.45, -w, len * 0.3); sh.closePath();
    const hg = new THREE.ExtrudeGeometry(sh, { depth: 11, bevelEnabled: false }); s.add(hg, mat4(0, 11, 0, 0, Math.PI / 2), rgb(hull), L.PLAIN, [0.05, 0.05]);
    s.box(0, 11, -len * 0.38, w * 1.8, 15, len * 0.1, rgb('#f0ede4'), L.RIBBON, { uf: [0, 0, 0.75, 1] }); s.cyl(0, 26, -len * 0.4, 1.8, 1.6, 6, rgb('#c94b2f'), 0, 12);
    if (cargo) for (let i = 0; i < 6; i++) for (let k = -1; k <= 1; k++) { const n = rng.int(1, 4); for (let j = 0; j < n; j++) s.box(k * 5.4, 11 + j * 2.7, -len * 0.26 + i * len * 0.1, 5.2, 2.6, len * 0.09, rng.pick(CC), L.METAL, { uf: [0, 0, 0.6, 1], us: [0, 0, 1.6, 1] }); }
  };
  ship(-1470, 1265, yaw, 190, '#1f3f5c', true); ship(-1660, 380, 0.3, 170, '#7a2e24', true); ship(-1000, 2050, 1.35, 180, '#26392f', true); ship(300, 2080, 1.7, 160, '#333a44', false); ship(-1120, 120, -0.9, 80, '#e8e2d2', false);
  const m = new Frame(g, -1394, 1602, 0, col, 0); for (let i = 0; i < 6; i++) m.cyl(0, i * 5.4, 0, 3.2 - i * 0.2, 3 - i * 0.2, 5.4, i % 2 ? WHITE : rgb('#b23a2c'), 0, 16); m.cyl(0, 32.4, 0, 2.8, 2.8, 0.7, WHITE, 0, 16); m.cyl(0, 33, 0, 1.5, 1.5, 2.6, rgb('#fff2b0'), L.ADS, 12, [0.001, 0.001]); m.dome(0, 35.6, 0, 1.9, 1.7, rgb('#b23a2c'));
}
