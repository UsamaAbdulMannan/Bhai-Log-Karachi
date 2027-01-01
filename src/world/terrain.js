import * as THREE from 'three';
import { SPAN, X0, Z0, SEA, SEA_MASK, LANDMARKS, VIEWS } from '../city.js';
import { clamp, lerp, smooth, fbm, noise2, makeCanvas, makeRng } from '../util.js';

const STEP = SEA_MASK.step, N = SPAN / STEP, W = N + 1;

/** Exact distance (in cells) to the nearest cell where mask === v. */
function distance(mask, v) {
  const INF = 1e9, D = new Float32Array(W * W), f = new Float32Array(W), d = new Float32Array(W), idx = new Int32Array(W), z = new Float32Array(W + 1);
  for (let i = 0; i < D.length; i++) D[i] = mask[i] === v ? 0 : INF;
  const line = (get, set) => {
    for (let q = 0; q < W; q++) f[q] = get(q); let k = 0; idx[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < W; q++) { let s; do { const p = idx[k]; s = (f[q] + q * q - f[p] - p * p) / (2 * q - 2 * p); } while (s <= z[k] && --k >= 0); idx[++k] = q; z[k] = s; z[k + 1] = INF; }
    k = 0; for (let q = 0; q < W; q++) { while (z[k + 1] < q) k++; d[q] = (q - idx[k]) ** 2 + f[idx[k]]; } for (let q = 0; q < W; q++) set(q, d[q]);
  };
  for (let x = 0; x < W; x++) line((q) => D[q * W + x], (q, a) => (D[q * W + x] = a));
  for (let y = 0; y < W; y++) line((q) => D[y * W + q], (q, a) => (D[y * W + q] = a));
  for (let i = 0; i < D.length; i++) D[i] = Math.sqrt(D[i]); return D;
}
/** 1 along the open-sea beach from Clifton to Sea View. */
export const beachness = (x, z) => smooth(1080, 1180, z) * smooth(-780, -690, x) * (1 - smooth(640, 800, x));

export class Terrain {
  constructor() {
    const mask = new Uint8Array(W * W); { const n = SEA_MASK.n, old = new Uint8Array(n * n), up = W - n; let i = 0, v = 0; for (const run of SEA_MASK.rle) { if (v) old.fill(1, i, i + run); i += run; v ^= 1; } /* the ground beyond the surveyed square carries on as its edge does */ for (let j = 0; j < W; j++) for (let k = 0; k < W; k++) mask[j * W + k] = old[Math.max(0, j - up) * n + Math.min(n - 1, k)]; }
    const toSea = distance(mask, 1), toLand = distance(mask, 0); let sd = new Float32Array(W * W);
    for (let i = 0; i < sd.length; i++) sd[i] = mask[i] ? 0.5 - toLand[i] : toSea[i] - 0.5;
    for (let k = 0; k < 2; k++) { const o = new Float32Array(sd); for (let j = 1; j < N; j++) for (let i = 1; i < N; i++) { const q = j * W + i; o[q] = (sd[q] * 4 + (sd[q - 1] + sd[q + 1] + sd[q - W] + sd[q + W]) * 2 + sd[q - W - 1] + sd[q - W + 1] + sd[q + W - 1] + sd[q + W + 1]) / 16; } sd = o; }
    this.sd = sd; this.h = new Float32Array(W * W); const flat = Object.values(LANDMARKS);
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
      const x = i * STEP + X0, z = j * STEP + Z0, b = beachness(x, z), d = (sd[j * W + i] = sd[j * W + i] * STEP + (noise2(x * 0.02, z * 0.02) - 0.5) * 6 * b + 18 * b);
      const w = lerp(9, 76, b); let h;
      if (d >= w) h = 0;
      else if (d > 0) { const t = d / w; h = SEA * (1 - t) * (1 - t * 0.35) + b * Math.sin(t * Math.PI) * (noise2(x * 0.05, z * 0.09) - 0.4) * 0.9; }
      else h = SEA + Math.max(d * lerp(0.35, 0.05, b), -7);
      if (d < w) for (const l of flat) { const k = 1 - smooth(l.r - 6, l.r + 16, Math.hypot(x - l.pos[0], z - l.pos[1])); if (k > 0) { h *= 1 - k; } }
      if (d > 60) {
        const arm = smooth(480, 610, x), far = smooth(1000, 1120, x), north = Math.max(lerp(lerp(smooth(-1660, -2060, z), smooth(-2100, -2240, z) * 0.45, arm), smooth(-2540, -2800, z) * 0.5, far), smooth(2745, 2900, x) * 0.3), // hills behind the city, but not across Gulshan
          nw = smooth(-1660, -2050, x) * smooth(-300, -620, z);
        const k = Math.max(north, nw); if (k > 0) h += k * (26 + 120 * fbm(x * 0.0042, z * 0.0042, 5) ** 1.6);
      }
      this.h[j * W + i] = h;
    }
  }
  _s(A, x, z) {
    const fx = clamp((x - X0) / STEP, 0, N - 0.001), fz = clamp((z - Z0) / STEP, 0, N - 0.001);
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
      const x = ((i + 0.5) / S) * SPAN + X0, z = ((j + 0.5) / S) * SPAN + Z0;
      const d = this.shore(x, z), b = beachness(x, z), h = d > 60 ? this.height(x, z) : 0, n = fbm(x * 0.03, z * 0.03, 3);
      let r = lerp(158, 176, n), gg = lerp(145, 160, n), bb = lerp(126, 138, n);
      if (b > 0) { const k = b * smooth(108, 84, d + n * 10); r = lerp(r, 214, k); gg = lerp(gg, 188, k); bb = lerp(bb, 146, k); }
      if (d < 26 && b < 0.99) { const k = (1 - b) * smooth(30, 10, d + n * 14); r = lerp(r, 104, k); gg = lerp(gg, 104, k); bb = lerp(bb, 82, k); }
      const wet = smooth(15, 1, d); r *= 1 - wet * 0.36; gg *= 1 - wet * 0.34; bb *= 1 - wet * 0.26;
      if (h > 0.5) { const k = clamp(h / 12, 0, 1), m = 0.82 + n * 0.36; r = lerp(r, 172 * m, k); gg = lerp(gg, 146 * m, k); bb = lerp(bb, 114 * m, k); }
      const o = (j * S + i) * 4; D[o] = r; D[o + 1] = gg; D[o + 2] = bb; D[o + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const k = S / SPAN, T = (v) => (v - X0) * k, U = (v) => (v - Z0) * k;
    const blob = (x, z, r, col, a = 0.9) => {
      const q = g.createRadialGradient(T(x), U(z), 0, T(x), U(z), r * k);
      q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(0.86, `rgba(${col},${a})`); q.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = q; g.beginPath(); g.arc(T(x), U(z), r * k, 0, 7); g.fill();
    };
    for (const l of Object.values(LANDMARKS)) if (l.park) blob(l.pos[0], l.pos[1], l.r + 4, '104,128,66');
    g.lineCap = 'butt'; for (const [q, x, z, w] of VIEWS) { const l = LANDMARKS[q]; g.strokeStyle = l.park ? 'rgba(104,128,66,.9)' : 'rgba(186,172,150,.9)'; g.lineWidth = w * 1.9 * k; g.beginPath(); g.moveTo(T(l.pos[0]), U(l.pos[1])); g.lineTo(T(x), U(z)); g.stroke(); }
    // dusty open plots, and dry verges along the railway
    const rng = makeRng(5);
    for (let i = 0; i < 420; i++) { const x = rng.range(-1640, 1640), z = rng.range(-1640, 1500); if (this.shore(x, z) > 40) blob(x, z, rng.range(12, 46), rng.chance(0.25) ? '120,130,82' : '190,166,128', 0.35); } for (let i = 0; i < 120; i++) { const x = rng.range(1600, 2720), z = rng.range(-2500, -700); blob(x, z, rng.range(12, 46), '190,166,128', 0.35); }
    g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = 'rgba(122,108,90,.9)'; g.lineWidth = 15 * k; for (const r of net.rails) { g.beginPath(); r.x.forEach((x, i) => g.lineTo(T(x), U(r.z[i]))); g.stroke(); }
    this.canvas = c;
    return c;
  }

  mesh(material) {
    const group = new THREE.Group(), C = 46, fp = [], fn = [], fi = [];
    for (let cj = 0; cj < N; cj += C) for (let ci = 0; ci < N; ci += C) {
      let flat = true;
      for (let j = cj; j <= cj + C && flat; j++) for (let i = ci; i <= ci + C; i++) if (this.h[j * W + i] !== 0) { flat = false; break; }
      const n = flat ? 1 : C, st = flat ? C : 1, pos = [], nor = [], idx = [];
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
        const a = ci + i * st, b = cj + j * st, H = (p, q) => this.h[clamp(q, 0, N) * W + clamp(p, 0, N)];
        pos.push(a * STEP + X0, H(a, b), b * STEP + Z0);
        const nx = H(a - 1, b) - H(a + 1, b), nz = H(a, b - 1) - H(a, b + 1), k = 1 / Math.hypot(nx, 2 * STEP, nz);
        nor.push(nx * k, 2 * STEP * k, nz * k);
        if (i < n && j < n) { const p = j * (n + 1) + i; idx.push(p, p + n + 1, p + 1, p + 1, p + n + 1, p + n + 2); }
      }
      if (flat) { const b = fp.length / 3; fp.push(...pos); fn.push(...nor); fi.push(...idx.map((q) => q + b)); continue; }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
      const m = new THREE.Mesh(g, material); m.receiveShadow = true; group.add(m);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(fn, 3)); g.setIndex(fi); const m = new THREE.Mesh(g, material); m.receiveShadow = true; group.add(m);
    return group;
  }
  /** Shore distance as a texture for the water shader. */
  shoreTexture() {
    const d = new Uint8Array(W * W); for (let i = 0; i < d.length; i++) d[i] = clamp(128 + this.sd[i] * 1.6, 0, 255);
    const t = new THREE.DataTexture(d, W, W, THREE.RedFormat); t.unpackAlignment = 1; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
  }
}
