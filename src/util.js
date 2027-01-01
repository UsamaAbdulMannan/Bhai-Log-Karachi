import * as THREE from 'three';

export const TAU = Math.PI * 2;
/** Phone vibration, once the player has touched the page. */
export const buzz = (p) => { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(p); };
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const wrapAngle = (a) => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };

export function makeRng(seed) {
  let a = seed >>> 0;
  const f = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.range = (lo, hi) => lo + (hi - lo) * f();
  f.int = (lo, hi) => Math.floor(lo + (hi - lo + 1) * f());
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  f.chance = (p) => f() < p;
  return f;
}

const hash2 = (x, y) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export function noise2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash2(xi, yi), hash2(xi + 1, yi), u), lerp(hash2(xi, yi + 1), hash2(xi + 1, yi + 1), u), v);
}
export function fbm(x, y, oct = 4) {
  let s = 0, a = 0.5, n = 0;
  for (let i = 0; i < oct; i++) { s += a * noise2(x, y); n += a; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= 0.5; }
  return s / n;
}

const colCache = new Map();
export function rgb(hex) {
  let c = colCache.get(hex);
  if (!c) { const k = new THREE.Color(hex); c = [k.r, k.g, k.b]; colCache.set(hex, c); }
  return c;
}
export const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

/** Nothing in this group ever moves, so its matrices are worked out once and then left alone; lights in it still are. */
export const still = (g) => { g.updateMatrixWorld(true); const live = g.children.filter((o) => o.isLight || o.userData.live); g.updateMatrixWorld = (f) => { for (const o of live) o.updateMatrixWorld(f); }; return g; };

/** Once a picture or a shape is on the graphics chip, the page's own copy is only dead weight. If the chip ever loses them, the game starts afresh (see main.js). */
export const once = (t) => { t.onUpdate = () => { const im = t.image; if (!im) return; if (im instanceof HTMLCanvasElement) im.width = im.height = 1; else if (im.data) im.data = null; t.onUpdate = null; }; return t; };
const gone = function () { this.array = null; };
export const slim = (o) => { o.traverse((m) => { if (!m.geometry) return; if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); if (m.isInstancedMesh && !m.boundingSphere) m.computeBoundingSphere(); }); o.traverse((m) => { const g = m.geometry; if (!g) return; for (const a of [...Object.values(g.attributes), g.index, m.isInstancedMesh ? m.instanceMatrix : null]) if (a?.onUpload && a.usage === THREE.StaticDrawUsage) a.onUpload(gone);  }); };

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: true })];
}

// Texture array layers used by the shared city material.
export const L = {
  PLAIN: 0, SANDSTONE: 1, APARTMENT: 2, PLASTER: 3, RIBBON: 4, GLASS: 5, FINS: 6,
  SHOPS_A: 7, SHOPS_B: 8, HOUSE: 9, ROOF: 10, WALL: 11, METAL: 12, KERB: 13, PAVER: 14, ADS: 15,
  MARBLE: 16, GREEN: 17, STONE: 18, TILE: 19,
};

/** Growable geometry with the vertex layout of the city material. */
export class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.l = []; this.i = []; }
  get count() { return this.p.length / 3; }

  vert(x, y, z, nx, ny, nz, c, u, v, layer) {
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(c[0], c[1], c[2]);
    this.u.push(u, v); this.l.push(layer);
    return this.p.length / 3 - 1;
  }
  /** Counter-clockwise quad a,b,c,d. uv = [u0,v0,u1,v1] maps a->(u0,v0), c->(u1,v1). */
  quad(a, b, c, d, col, layer = 0, uv = null) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const k = 1 / (Math.hypot(nx, ny, nz) || 1); nx *= k; ny *= k; nz *= k;
    if (!uv) { const w = Math.hypot(ux, uy, uz) / 8, h = Math.hypot(vx, vy, vz) / 8; uv = [0, 0, w, h]; }
    const i = this.vert(a[0], a[1], a[2], nx, ny, nz, col, uv[0], uv[1], layer);
    this.vert(b[0], b[1], b[2], nx, ny, nz, col, uv[2], uv[1], layer);
    this.vert(c[0], c[1], c[2], nx, ny, nz, col, uv[2], uv[3], layer);
    this.vert(d[0], d[1], d[2], nx, ny, nz, col, uv[0], uv[3], layer);
    this.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  /** Box standing on y0, rotated by yaw. `faces`: optional string subset of 'fblrtd'. */
  box(cx, y0, cz, sx, sy, sz, yaw, col, layer = 0, opt = {}) {
    const s = Math.sin(yaw), c = Math.cos(yaw), hx = sx / 2, hz = sz / 2, y1 = y0 + sy;
    const tx = opt.taper ?? 1;
    const P = (lx, y, lz, k = 1) => [cx + (lx * c + lz * s) * k, y, cz + (-lx * s + lz * c) * k];
    const A = P(-hx, y0, hz), B = P(hx, y0, hz), C = P(hx, y0, -hz), D = P(-hx, y0, -hz);
    const E = P(-hx, y1, hz, tx), F = P(hx, y1, hz, tx), G = P(hx, y1, -hz, tx), H = P(-hx, y1, -hz, tx);
    const f = opt.faces ?? 'fblrt';
    const uf = opt.uf ?? null, us = opt.us ?? uf;
    if (f.includes('f')) this.quad(A, B, F, E, col, layer, uf);
    if (f.includes('r')) this.quad(B, C, G, F, col, layer, us);
    if (f.includes('b')) this.quad(C, D, H, G, col, layer, uf);
    if (f.includes('l')) this.quad(D, A, E, H, col, layer, us);
    if (f.includes('t')) this.quad(E, F, G, H, opt.topCol ?? col, opt.topLayer ?? layer, opt.ut ?? null);
    if (f.includes('d')) this.quad(D, C, B, A, col, layer, null);
  }
  /** Append a THREE geometry (bakes the matrix). */
  add(geometry, matrix, col, layer = 0, uvScale = [1, 1]) {
    const g = geometry, pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
    const base = this.count, v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(matrix);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(matrix); this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
      this.c.push(col[0], col[1], col[2]);
      this.u.push(uv ? uv.getX(i) * uvScale[0] : 0, uv ? uv.getY(i) * uvScale[1] : 0);
      this.l.push(layer);
    }
    const flip = matrix.determinant() < 0;
    const n = g.index ? g.index.count : pos.count;
    for (let i = 0; i < n; i += 3) {
      const a = g.index ? g.index.getX(i) : i, b = g.index ? g.index.getX(i + 1) : i + 1, c = g.index ? g.index.getX(i + 2) : i + 2;
      if (flip) this.i.push(base + a, base + c, base + b); else this.i.push(base + a, base + b, base + c);
    }
  }
  build() {
    const g = new THREE.BufferGeometry(), n = this.count, nor = new Int8Array(n * 4), col = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { nor[i * 4 + k] = Math.round(this.n[i * 3 + k] * 127); col[i * 4 + k] = Math.min(255, Math.max(0, Math.round(this.c[i * 3 + k] * 255))); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); for (let i = 3; i < col.length; i += 4) col[i] = 255;
    g.setAttribute('color', new THREE.BufferAttribute(col, 4, true));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('layer', new THREE.Float32BufferAttribute(this.l, 1));
    g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    g.computeBoundingSphere();
    return g;
  }
}

export const mat4 = (x, y, z, ry = 0, rx = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));

/** Rectangles and circles in a spatial hash; used for driving, the camera and placement. */
export class Colliders {
  constructor(cell = 24) { this.cell = cell; this.map = new Map(); this.stamp = 0; }
  _add(o, r) {
    const k = this.cell;
    o.q = 0;
    for (let i = Math.floor((o.x - r) / k); i <= Math.floor((o.x + r) / k); i++)
      for (let j = Math.floor((o.z - r) / k); j <= Math.floor((o.z + r) / k); j++) {
        const key = i * 4096 + j; let a = this.map.get(key);
        if (!a) this.map.set(key, (a = [])); a.push(o);
      }
    return o;
  }
  rect(x, z, hw, hd, yaw, top = 50, y0 = -5) {
    return this._add({ x, z, hw, hd, s: Math.sin(yaw), c: Math.cos(yaw), top, y0, r: 0 }, Math.hypot(hw, hd));
  }
  circle(x, z, r, top = 50, y0 = -5, tag = null) { return this._add({ x, z, r, top, y0, tag }, r); }
  each(x, z, r, fn) {
    const k = this.cell, st = ++this.stamp;
    for (let i = Math.floor((x - r) / k); i <= Math.floor((x + r) / k); i++)
      for (let j = Math.floor((z - r) / k); j <= Math.floor((z + r) / k); j++) {
        const a = this.map.get(i * 4096 + j); if (!a) continue;
        for (const o of a) if (o.q !== st) { o.q = st; if (fn(o) === false) return; }
      }
  }
  /** Separating-axis overlap of a candidate rectangle against everything stored. */
  hits(x, z, hw, hd, yaw, pad = 0) {
    const s = Math.sin(yaw), c = Math.cos(yaw), R = Math.hypot(hw, hd); let hit = false;
    this.each(x, z, R + pad, (o) => {
      const dx = o.x - x, dz = o.z - z;
      if (o.r) {
        const lx = Math.max(Math.abs(dx * c - dz * s) - hw, 0), lz = Math.max(Math.abs(dx * s + dz * c) - hd, 0);
        if (lx * lx + lz * lz < (o.r + pad) ** 2) { hit = true; return false; }
        return;
      }
      const cc = Math.abs(c * o.c + s * o.s), ss = Math.abs(s * o.c - c * o.s);
      if (Math.abs(dx * c - dz * s) > hw + pad + o.hw * cc + o.hd * ss) return;
      if (Math.abs(dx * s + dz * c) > hd + pad + o.hw * ss + o.hd * cc) return;
      if (Math.abs(dx * o.c - dz * o.s) > o.hw + pad + hw * cc + hd * ss) return;
      if (Math.abs(dx * o.s + dz * o.c) > o.hd + pad + hw * ss + hd * cc) return;
      hit = true; return false;
    });
    return hit;
  }
}
