import * as THREE from 'three';
import { LANDMARKS } from '../city.js';
import { Geo, L, rgb, mat4, makeRng } from '../util.js';

const WHITE = rgb('#fdfcf8'), STONE = rgb('#ecd29c'), STONE2 = rgb('#d9b877'), PINK = rgb('#e3a58c'), DARK = rgb('#2b2a29'), BRONZE = rgb('#8a6436'), GREEN = rgb('#1f7f55'), SLATE = rgb('#7a5644');

const MASON = new Set([STONE, STONE2, PINK]);
/** Wraps a Geo with a local frame so each landmark is modelled around its own origin. */
class Frame {
  constructor(g, x, z, yaw, colliders, y = 0) { Object.assign(this, { g, x, z, yaw, y, col: colliders }); this.m = mat4(x, y, z, yaw); this.s = Math.sin(yaw); this.c = Math.cos(yaw); }
  w(lx, lz) { return [this.x + lx * this.c + lz * this.s, this.z - lx * this.s + lz * this.c]; }
  box(lx, y, lz, sx, sy, sz, col, layer = MASON.has(col) ? L.STONE : L.PLAIN, opt = {}) { const [x, z] = this.w(lx, lz); this.g.box(x, y + this.y, z, sx, sy, sz, this.yaw + (opt.ry ?? 0), col, layer, opt); return this; }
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
  solid(lx, lz, hw, hd, top = 40, ry = 0) { const [x, z] = this.w(lx, lz); this.col.rect(x, z, hw, hd, this.yaw + ry, top); return this; }
  round(lx, lz, r, top = 40) { const [x, z] = this.w(lx, lz); this.col.circle(x, z, r, top); return this; }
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
  kmc(f) {
    f.box(0, 0, 0, 78, 14, 20, PINK); f.arcade(-38, 38, 13, 0, 10.06, 3.8, 5.6, 0, DARK, STONE); f.arcade(-38, 38, 13, 7.4, 10.06, 3.2, 5, 0, DARK, STONE);
    f.box(0, 6.5, 0, 79, 0.6, 21, STONE); f.box(0, 13.6, 0, 79.4, 1, 21.4, STONE);
    for (const x of [-34, 34]) { f.box(x, 0, 1.5, 10, 18, 22, PINK); f.arch(x, 2, 12.56, 4, 9, 0, DARK, 0, STONE); f.cyl(x, 18, 1.5, 4.2, 4.2, 3, STONE, L.STONE, 16); f.dome(x, 21, 1.5, 4.4, 4.6, WHITE, L.MARBLE, 0.3, 0.12); f.finial(x, 26, 1.5, 2.4); }
    f.box(0, 0, 4, 12, 36, 12, PINK); for (const y of [15, 24, 35.5]) f.box(0, y, 4, 13, 0.8, 13, STONE);
    for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const sx = Math.sin(ry), cz = Math.cos(ry); clock(f, sx * 6.06, 30, 4 + cz * 6.06, 2.3, ry); f.arch(sx * 6.06, 16.5, 4 + cz * 6.06, 3, 6, ry, DARK, 0, STONE); }
    f.arch(0, 0, 10.1, 6, 10, 0, DARK, 0, STONE);
    f.cyl(0, 36, 4, 5, 5, 4.5, STONE, L.STONE, 16); f.dome(0, 40.5, 4, 5.4, 6, WHITE, L.MARBLE, 0.3, 0.14); f.finial(0, 47, 4, 3.2);
    for (const x of [-5.4, 5.4]) for (const z of [-1.4, 9.4]) { f.cyl(x, 36, z, 1, 1, 2.6, STONE, L.STONE, 8); f.dome(x, 38.6, z, 1.2, 1.5, WHITE, 0, 0.3); }
    f.solid(0, 0, 40, 11, 15).solid(0, 4, 6.5, 6.5);
  },
  hbl(f) {
    f.box(0, 0, 0, 46, 9, 34, rgb('#e6e1d6'), L.RIBBON, { uf: [0, 0, 3, 0.75], topLayer: L.ROOF });
    const R = 14, H = 96; f.cyl(0, 9, 0, R, R, H, rgb('#ffffff'), L.RIBBON, 36, [6, 7.25]);
    for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2; f.add(new THREE.BoxGeometry(0.7, H + 3, 1.5), mat4(Math.sin(a) * (R + 0.4), 9 + H / 2 + 1, Math.cos(a) * (R + 0.4), a), rgb('#f3efe6')); }
    f.cyl(0, 9 + H, 0, R + 1.3, R + 1.3, 5, rgb('#efeae0'), 0, 36); f.cyl(0, 14 + H, 0, 7, 7, 4, rgb('#cfc9bd'), 0, 20); f.cyl(0, 18 + H, 0, 0.35, 0.1, 13, rgb('#c0483a'), 0, 6);
    f.solid(0, 0, 23, 17, 110);
  },
  frere(f) {
    f.box(0, 0, 0, 46, 1.4, 26, STONE2); f.box(0, 1.4, 0, 40, 15, 20, STONE); f.gable(0, 16.4, 0, 21, 8, 41, Math.PI / 2, SLATE);
    for (const sd of [1, -1]) { const ry = sd > 0 ? 0 : Math.PI; f.arcade(-20, 20, 9, 1.4, 12.6 * sd, 2.9, 5.6, ry, DARK, STONE2); f.arcade(-19, 19, 7, 9, 10.06 * sd, 2.4, 5.4, ry, DARK, WHITE); f.box(0, 1.4, 11.2 * sd, 42, 7, 2.7, STONE); f.box(0, 8.2, 11.2 * sd, 43, 0.6, 3.4, STONE2); }
    for (const x of [-23, 23]) { f.box(x, 0, 0, 7, 13, 14, STONE); f.gable(x, 13, 0, 14.6, 5, 7.6, Math.PI / 2, SLATE); f.arch(x + Math.sign(x) * 3.56, 1.4, 0, 4, 8, Math.sign(x) * Math.PI / 2, DARK, 0, STONE2); }
    f.cyl(-15, 0, 12.5, 4.4, 4.2, 25, STONE, L.STONE, 8); for (const y of [8, 16, 24.6]) f.cyl(-15, y, 12.5, 4.8, 4.8, 0.7, STONE2, L.STONE, 8);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + Math.PI / 8; f.arch(-15 + Math.sin(a) * 4, 18, 12.5 + Math.cos(a) * 4, 1.7, 5, a, DARK); }
    f.cyl(-15, 25.3, 12.5, 4.7, 0.1, 15, rgb('#5f6b60'), 0, 8); f.finial(-15, 40, 12.5, 3);
    f.solid(0, 0, 23, 13.5, 17).solid(0, 0, 27, 7, 14).round(-15, 12.5, 4.6);
  },
  tower(f) {
    f.box(0, 0.3, 0, 11, 1, 11, STONE2); f.box(0, 1.3, 0, 7.4, 9, 7.4, STONE); f.box(0, 10, 0, 8.6, 0.8, 8.6, STONE2); f.box(0, 10.8, 0, 6.2, 12, 6.2, STONE); f.box(0, 22.6, 0, 7.6, 0.8, 7.6, STONE2);
    for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const sx = Math.sin(ry), cz = Math.cos(ry); clock(f, sx * 3.16, 19, cz * 3.16, 1.9, ry); f.arch(sx * 3.76, 1.4, cz * 3.76, 3.4, 7.4, ry, DARK, 0, STONE2); f.arch(sx * 3.16, 11.6, cz * 3.16, 1.7, 4.6, ry, DARK, 0, STONE2); }
    f.box(0, 23.4, 0, 4.6, 3.4, 4.6, STONE); f.pyramid(0, 26.8, 0, 5, 5, 9, SLATE); f.finial(0, 35.4, 0, 2.6);
    for (const x of [-3.4, 3.4]) for (const z of [-3.4, 3.4]) { f.cyl(x, 0.3, z, 0.8, 0.7, 24, STONE2, L.STONE, 8); f.cyl(x, 24.3, z, 0.8, 0.02, 3.6, SLATE, 0, 8); }
  },
  sword(f, x, z, h, ry, flip) {
    // a broad talwar blade standing on its hilt
    const s = new THREE.Shape(), w = h * 0.13; s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.bezierCurveTo(w * 0.55, h * 0.35, w * 1.05, h * 0.62, w * 1.55, h); s.bezierCurveTo(w * 0.35, h * 0.9, -w * 0.4, h * 0.55, -w / 2, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: w * 0.34, bevelEnabled: true, bevelThickness: w * 0.12, bevelSize: w * 0.1, bevelSegments: 2, curveSegments: 18 }); g.translate(0, 0, -w * 0.17);
    const m = mat4(x, 3.2, z, ry, 0, 0, flip, 1, 1); f.add(g, m, WHITE, L.MARBLE, [0.12, 0.12]);
    f.box(x, 2.2, z, w * 2.1, 1.1, w * 0.9, rgb('#e9e4d8'), L.MARBLE, { ry }); f.box(x, 0.4, z, w * 1.5, 1.9, w * 1.1, WHITE, L.MARBLE, { ry });
  },
  teen(f) { f.cyl(0, 0.3, 0, 8.4, 8, 0.8, WHITE, L.MARBLE, 32); for (const [x, h] of [[-4.6, 19], [0, 23], [4.6, 19]]) build.sword(f, x, 0, h, 0, 1); },
  doT(f) { f.cyl(0, 0.3, 0, 8, 7.6, 0.8, WHITE, L.MARBLE, 32); build.sword(f, 3, 0, 19, 0, 1); build.sword(f, -3, 0, 19, 0, -1); },
  mohatta(f) {
    const Y = rgb('#efd9a6'); f.box(0, 0, 0, 44, 1.2, 34, STONE2); f.box(0, 1.2, 0, 38, 13, 28, PINK); f.box(0, 7.4, 0, 39, 0.5, 29, Y); f.box(0, 14, 0, 39.6, 0.9, 29.6, Y);
    for (const sd of [1, -1]) { const ry = sd > 0 ? 0 : Math.PI; f.arcade(-18, 18, 9, 1.2, 14.06 * sd, 2.7, 5, ry, DARK, Y); f.arcade(-18, 18, 9, 8, 14.06 * sd, 2.4, 4.6, ry, DARK, Y); f.arcade(-13, 13, 6, 1.2, 19.06 * sd, 2.7, 5, ry + Math.PI / 2, DARK, Y); f.arcade(-13, 13, 6, 8, 19.06 * sd, 2.4, 4.6, ry + Math.PI / 2, DARK, Y); }
    f.box(0, 1.2, 15.5, 11, 14.5, 5, PINK); f.arch(0, 1.2, 18.06, 6, 10, 0, DARK, 0, Y);
    f.cyl(0, 14.9, 0, 6.2, 6.2, 3.4, PINK, 0, 24); f.dome(0, 18.3, 0, 6.6, 7, rgb('#e9b8a0'), L.PLAIN, 0.3, 0.16); f.finial(0, 25.4, 0, 3);
    for (const x of [-16.5, 16.5]) for (const z of [-11.5, 11.5]) { f.cyl(x, 1.2, z, 3, 3, 16, PINK, 0, 12); f.cyl(x, 17, z, 3.4, 3.4, 0.5, Y, 0, 12); f.dome(x, 17.5, z, 3, 3.6, rgb('#e9b8a0'), 0, 0.3, 0.16); f.finial(x, 21.2, z, 1.8); }
    f.solid(0, 0, 21, 16, 16);
  },
  shrine(f) {
    const BL = rgb('#2b7fb0'); for (let k = 0; k < 4; k++) f.box(0, k * 1.8, 0, 58 - k * 7, 1.8, 58 - k * 7, rgb('#e6dcc6'), L.MARBLE); // the hill as terraces
    for (let k = 0; k < 9; k++) f.box(0, k * 0.8, 30 - k * 1.5, 10, 0.8, 5, WHITE, L.MARBLE);
    f.box(0, 7.2, 0, 24, 11, 24, WHITE, L.MARBLE); f.box(0, 17.6, 0, 25, 1.4, 25, BL); f.box(0, 7.2, 0, 24.5, 1, 24.5, BL);
    for (let i = 0; i < 4; i++) { const ry = (i * Math.PI) / 2, s = Math.sin(ry), c = Math.cos(ry); f.arch(s * 12.06, 8.2, c * 12.06, 5, 8, ry, BL, 0, rgb('#f5efe0')); f.arch(s * 12.2, 8.2, c * 12.2, 3.4, 6.2, ry, DARK); for (const o of [-8, 8]) f.arch(s * 12.06 + c * o, 9.2, c * 12.06 - s * o, 2.8, 5, ry, GREEN); }
    f.cyl(0, 19, 0, 8.6, 8.6, 3, WHITE, L.MARBLE, 32); f.dome(0, 22, 0, 9.2, 9.6, GREEN, L.PLAIN, 0.25, 0.14); f.finial(0, 31.6, 0, 4);
    for (const x of [-11.4, 11.4]) for (const z of [-11.4, 11.4]) { f.cyl(x, 7.2, z, 1.4, 1.2, 15, WHITE, L.MARBLE, 12); f.dome(x, 22.2, z, 1.7, 2.3, GREEN, 0, 0.3, 0.15); f.finial(x, 24.5, z, 1.5); }
    f.solid(0, 0, 29, 29, 30);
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
  tooba(f) {
    f.box(0, 0, 0, 84, 0.9, 84, WHITE, L.MARBLE); f.cyl(0, 0.9, 0, 37.5, 37.5, 3.4, WHITE, L.MARBLE, 56);
    for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; f.arch(Math.sin(a) * 37.62, 0.9, Math.cos(a) * 37.62, 3.6, 3, a, rgb('#3a5660')); }
    f.cyl(0, 4.3, 0, 39.5, 38.5, 1, WHITE, L.MARBLE, 56); f.dome(0, 5.3, 0, 37.5, 15.5, WHITE, L.MARBLE, 0, 0, [18, 4]);
    f.cyl(47, 0, 30, 2.6, 1.7, 54, WHITE, L.MARBLE, 16); f.cyl(47, 46, 30, 3.4, 3.4, 1.1, WHITE, L.MARBLE, 16); f.cyl(47, 54, 30, 1.9, 0.1, 9, WHITE, 0, 16); f.finial(47, 62, 30, 3);
    f.round(0, 0, 39.5, 20).round(47, 30, 2.8);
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

export function buildLandmarks(mat, colliders, net) {
  const group = new THREE.Group(), out = {};
  for (const [k, l] of Object.entries(LANDMARKS)) {
    const g = new Geo(), f = new Frame(g, l.pos[0], l.pos[1], l.yaw, colliders); build[k](f);
    const m = new THREE.Mesh(g.build(), mat); m.castShadow = m.receiveShadow = true; group.add(m); out[k] = m;
  }
  const g = new Geo(); harbour(g, colliders, net); const h = new THREE.Mesh(g.build(), mat); h.castShadow = h.receiveShadow = true; group.add(h);
  return group;
}

function harbour(g, col) {
  const rng = makeRng(9), CC = ['#b5402f', '#2d6aa0', '#2e7d5b', '#d99a2b', '#7a7f84', '#e8e4da', '#8a3a5a'].map(rgb);
  const f = new Frame(g, 0, 0, 0, col);
  // container stacks
  for (let i = 0; i < 9; i++) for (const x of [-1128, -1112, -975, -958]) {
    const z = 170 + i * 34, n = rng.int(1, 5); if (x > -1000 && z > 470) continue;
    for (let k = 0; k < n; k++) for (const o of [-1.4, 1.4]) f.box(x + o * 2, k * 2.7, z, 5, 2.6, 12.5, rng.pick(CC), L.METAL, { uf: [0, 0, 0.6, 1], us: [0, 0, 1.6, 1] });
    f.solid(x, z, 5.4, 6.3, n * 2.7);
  }
  // gantry cranes along the west quay
  for (const z of [205, 290, 375, 450]) {
    const x = -1160, C = rgb(z % 2 ? '#c8402c' : '#2b6cae');
    for (const dx of [-9, 9]) for (const dz of [-7, 7]) { f.box(x + dx, 0, z + dz, 1.4, 34, 1.4, C); f.round(x + dx, z + dz, 1.1); }
    for (const dz of [-7, 7]) { f.box(x, 14, z + dz, 19, 1.2, 1.2, C); f.box(x, 33, z + dz, 20, 1.6, 1.4, C); }
    f.box(x - 14, 34, z, 74, 1.8, 3.2, C); f.box(x + 9, 35, z, 1.4, 16, 5, C); f.box(x + 4, 34, z, 7, 5, 6, rgb('#e8e4da')); f.box(x - 30, 30, z, 4, 3, 4, rgb('#e8e4da'));
    f.add(new THREE.BoxGeometry(0.4, 0.4, 44), mat4(x - 11, 43, z, -Math.PI / 2, 0.38), C);
  }
  // ships
  const ship = (x, z, yaw, len, hull, cargo) => {
    const s = new Frame(g, x, z, yaw, col, -3.2), sh = new THREE.Shape(), w = len * 0.075; sh.moveTo(-w, -len / 2); sh.lineTo(w, -len / 2); sh.lineTo(w, len * 0.3); sh.quadraticCurveTo(w * 0.8, len * 0.45, 0, len / 2); sh.quadraticCurveTo(-w * 0.8, len * 0.45, -w, len * 0.3); sh.closePath();
    const hg = new THREE.ExtrudeGeometry(sh, { depth: 11, bevelEnabled: false }); s.add(hg, mat4(0, 11, 0, 0, Math.PI / 2), rgb(hull), L.PLAIN, [0.05, 0.05]);
    s.box(0, 11, -len * 0.38, w * 1.8, 15, len * 0.1, rgb('#f0ede4'), L.RIBBON, { uf: [0, 0, 0.75, 1] }); s.cyl(0, 26, -len * 0.4, 1.8, 1.6, 6, rgb('#c94b2f'), 0, 12);
    if (cargo) for (let i = 0; i < 6; i++) for (let k = -1; k <= 1; k++) { const n = rng.int(1, 4); for (let j = 0; j < n; j++) s.box(k * 5.4, 11 + j * 2.7, -len * 0.26 + i * len * 0.1, 5.2, 2.6, len * 0.09, rng.pick(CC), L.METAL, { uf: [0, 0, 0.6, 1], us: [0, 0, 1.6, 1] }); }
  };
  ship(-1206, 330, 0.03, 190, '#1f3f5c', true); ship(-1500, 620, 0.7, 170, '#7a2e24', true); ship(-560, 1560, 1.35, 180, '#26392f', true); ship(760, 1720, 1.7, 160, '#333a44', false); ship(-820, -170, 1.2, 70, '#e8e2d2', false);
  // Manora lighthouse
  const m = new Frame(g, -1010, 1005, 0, col, 0); for (let i = 0; i < 6; i++) m.cyl(0, i * 5.4, 0, 3.2 - i * 0.2, 3 - i * 0.2, 5.4, i % 2 ? WHITE : rgb('#c0392b'), 0, 16); m.cyl(0, 32.4, 0, 2.8, 2.8, 0.7, WHITE, 0, 16); m.cyl(0, 33, 0, 1.5, 1.5, 2.6, rgb('#fff2b0'), L.ADS, 12, [0.001, 0.001]); m.dome(0, 35.6, 0, 1.9, 1.7, rgb('#c0392b'));
  for (let i = 0; i < 14; i++) m.box(rng.range(-180, 40), 0, rng.range(-40, 40), rng.range(8, 14), rng.range(4, 9), rng.range(8, 14), rgb('#e5dac4'), L.PLASTER + 0.3, { uf: [0, 0, 0.75, 0.5] });
}
