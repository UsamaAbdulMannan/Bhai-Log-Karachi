import * as THREE from 'three';
import { HALF, SEA, LAND, LANDMARKS, VIEWS } from '../city.js';
import { clamp, lerp, smooth, fbm, noise2, makeCanvas, makeRng } from '../util.js';

const N = 450, STEP = (HALF * 2) / N, W = N + 1;

function polyDist(P, x, z) {
  let d = 1e12, inside = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [ax, az] = P[i], [bx, bz] = P[j], ex = bx - ax, ez = bz - az;
    const t = clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez), 0, 1);
    const dx = x - ax - ex * t, dz = z - az - ez * t; d = Math.min(d, dx * dx + dz * dz);
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
  }
  return inside ? Math.sqrt(d) : -Math.sqrt(d);
}
export const beachness = (x, z) => smooth(760, 930, z) * smooth(-330, -120, x);

export class Terrain {
  constructor() {
    this.sd = new Float32Array(W * W); this.h = new Float32Array(W * W);
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
      const x = i * STEP - HALF, z = j * STEP - HALF;
      let d = -1e9; for (const P of LAND) d = Math.max(d, polyDist(P, x, z));
      d += (noise2(x * 0.02, z * 0.02) - 0.5) * 7;
      this.sd[j * W + i] = d;
      const b = beachness(x, z), w = lerp(9, 76, b);
      let h;
      if (d >= w) h = 0;
      else if (d > 0) { const t = d / w; h = SEA * (1 - t) * (1 - t * 0.35) + b * Math.sin(t * Math.PI) * (noise2(x * 0.05, z * 0.09) - 0.4) * 0.9; }
      else h = SEA + Math.max(d * lerp(0.35, 0.05, b), -7);
      if (d > 60) {
        const north = smooth(-1290, -1720, z), nw = smooth(-1230, -1650, x) * smooth(-300, -520, z);
        const k = Math.max(north, nw); if (k > 0) h += k * (26 + 120 * fbm(x * 0.0042, z * 0.0042, 5) ** 1.6);
      }
      this.h[j * W + i] = h;
    }
  }
  _s(A, x, z) {
    const fx = clamp((x + HALF) / STEP, 0, N - 0.001), fz = clamp((z + HALF) / STEP, 0, N - 0.001);
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * W + i;
    // same diagonal as the mesh, so wheels touch exactly what is drawn
    return u + v <= 1 ? A[k] + (A[k + 1] - A[k]) * u + (A[k + W] - A[k]) * v
      : A[k + W + 1] + (A[k + W] - A[k + W + 1]) * (1 - u) + (A[k + 1] - A[k + W + 1]) * (1 - v);
  }
  height(x, z) { return this._s(this.h, x, z); }
  shore(x, z) { return this._s(this.sd, x, z); }

  /** Painted once and shared by the ground shader and both maps. */
  paint(net) {
    const S = 2048, [c, g] = makeCanvas(S, S), img = g.createImageData(S, S), D = img.data;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const x = ((i + 0.5) / S) * HALF * 2 - HALF, z = ((j + 0.5) / S) * HALF * 2 - HALF;
      const d = this.shore(x, z), b = beachness(x, z), h = d > 60 ? this.height(x, z) : 0, n = fbm(x * 0.03, z * 0.03, 3);
      let r = lerp(158, 176, n), gg = lerp(145, 160, n), bb = lerp(126, 138, n);
      if (b > 0) { const k = b * smooth(112, 88, d + n * 10); r = lerp(r, 214, k); gg = lerp(gg, 188, k); bb = lerp(bb, 146, k); }
      if (d < 26 && b < 0.99) { const k = (1 - b) * smooth(30, 10, d + n * 14); r = lerp(r, 104, k); gg = lerp(gg, 104, k); bb = lerp(bb, 82, k); }
      const wet = smooth(15, 1, d); r *= 1 - wet * 0.36; gg *= 1 - wet * 0.34; bb *= 1 - wet * 0.26;
      if (h > 0.5) { const k = clamp(h / 12, 0, 1), m = 0.82 + n * 0.36; r = lerp(r, 172 * m, k); gg = lerp(gg, 146 * m, k); bb = lerp(bb, 114 * m, k); }
      const o = (j * S + i) * 4; D[o] = r; D[o + 1] = gg; D[o + 2] = bb; D[o + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const k = S / (HALF * 2), T = (v) => (v + HALF) * k;
    const blob = (x, z, r, col, a = 0.9) => {
      const q = g.createRadialGradient(T(x), T(z), 0, T(x), T(z), r * k);
      q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(0.86, `rgba(${col},${a})`); q.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = q; g.beginPath(); g.arc(T(x), T(z), r * k, 0, 7); g.fill();
    };
    for (const l of Object.values(LANDMARKS)) if (l.park) blob(l.pos[0], l.pos[1], l.r + 4, '104,128,66');
    g.lineCap = 'butt'; for (const [q, x, z, w] of VIEWS) { const l = LANDMARKS[q]; g.strokeStyle = l.park ? 'rgba(104,128,66,.9)' : 'rgba(186,172,150,.9)'; g.lineWidth = w * 1.9 * k; g.beginPath(); g.moveTo(T(l.pos[0]), T(l.pos[1])); g.lineTo(T(x), T(z)); g.stroke(); }
    // dusty open plots, and dry verges along the railway
    const rng = makeRng(5);
    for (let i = 0; i < 260; i++) { const x = rng.range(-1300, 1300), z = rng.range(-1250, 900); if (this.shore(x, z) > 40) blob(x, z, rng.range(12, 46), rng.chance(0.25) ? '120,130,82' : '190,166,128', 0.35); }
    g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = 'rgba(122,108,90,.9)'; g.lineWidth = 15 * k; g.beginPath();
    net.rail.x.forEach((x, i) => g.lineTo(T(x), T(net.rail.z[i]))); g.stroke();
    this.canvas = c;
    return c;
  }

  mesh(material) {
    const group = new THREE.Group(), C = 15;
    for (let cj = 0; cj < N; cj += C) for (let ci = 0; ci < N; ci += C) {
      let flat = true;
      for (let j = cj; j <= cj + C && flat; j++) for (let i = ci; i <= ci + C; i++) if (this.h[j * W + i] !== 0) { flat = false; break; }
      const n = flat ? 1 : C, st = flat ? C : 1, pos = [], nor = [], idx = [];
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
        const a = ci + i * st, b = cj + j * st, H = (p, q) => this.h[clamp(q, 0, N) * W + clamp(p, 0, N)];
        pos.push(a * STEP - HALF, H(a, b), b * STEP - HALF);
        const nx = H(a - 1, b) - H(a + 1, b), nz = H(a, b - 1) - H(a, b + 1), k = 1 / Math.hypot(nx, 2 * STEP, nz);
        nor.push(nx * k, 2 * STEP * k, nz * k);
        if (i < n && j < n) { const p = j * (n + 1) + i; idx.push(p, p + n + 1, p + 1, p + 1, p + n + 1, p + n + 2); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
      const m = new THREE.Mesh(g, material); m.receiveShadow = true; group.add(m);
    }
    return group;
  }
  /** Shore distance as a texture for the water shader. */
  shoreTexture() {
    const d = new Uint8Array(W * W); for (let i = 0; i < d.length; i++) d[i] = clamp(128 + this.sd[i] * 1.6, 0, 255);
    const t = new THREE.DataTexture(d, W, W, THREE.RedFormat); t.unpackAlignment = 1; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
  }
}
