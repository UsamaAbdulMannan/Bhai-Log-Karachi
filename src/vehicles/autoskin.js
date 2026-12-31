// Paints the sheet for one traced car: windows, lamps, panel gaps, chrome and badges, all from the lines in its spec.
import * as THREE from 'three';
import { makeCanvas } from '../util.js';
import { UR, DISPLAY, LOW } from '../world/textures.js';
import { AR, autobody, open, round } from './autobody.js';

//        colour, roughness, metalness, { paint, lamp }
export const MAT = {
  gloss: ['#0b0c0e', 0.14, 0.1], trim: ['#17181a', 0.62, 0], clad: ['#202124', 0.7, 0], seal: ['#08090a', 0.85, 0], chrome: ['#dfe3e6', 0.1, 1], satin: ['#8d9296', 0.3, 0.9], silver: ['#a9adb0', 0.35, 0.8],
  lampBlack: ['#14171a', 0.05, 0.3], reflector: ['#59636b', 0.05, 0.75], lens: ['#6d7a84', 0.02, 0.6], bulb: ['#f1f6fa', 0.02, 0.3, { lamp: 1 }], drl: ['#e9f1f6', 0.06, 0, { lamp: 1 }], clear: ['#c4ced5', 0.03, 0.55], fog: ['#dfe6ea', 0.04, 0.4, { lamp: 1 }],
  red: ['#8a0d10', 0.06, 0.05, { lamp: 0.42 }], tail: ['#ff3b2c', 0.12, 0, { lamp: 0.5 }], smoke: ['#5d5f66', 0.05, 0.5], amberOff: ['#d9873a', 0.08, 0.2], amber: ['#e8851c', 0.1, 0.1], white: ['#e9e8e3', 0.4, 0], glass: ['#0b1014', 0.03, 0.3], paintDark: ['#ffffff', 0.3, 0.1, { paint: 1 }],
};
const SW = [['#161616', 0.92, 0], ['#1b1c1e', 0.6, 0], ['#dfe2e4', 0.1, 1], ['#b9bdc0', 0.26, 0.9], ['#17161a', 0.8, 0], ['#777a7c', 0.45, 0.6], ['#0f1011', 0.2, 0.25], ['#ffffff', 0.3, 0.1, 1], ['#07090b', 0.05, 0.2], ['#d9730f', 0.18, 0], ['#a31212', 0.15, 0, 0, 0.5], ['#e9ecec', 0.06, 0.25, 0, 1], ['#9a9da0', 0.35, 0.95], ['#a51a18', 0.35, 0.2], ['#e9e8e3', 0.5, 0], ['#b9bcbf', 0.2, 0.95], ['#ece9df', 0.5, 0], ['#d3261f', 0.4, 0], ['#0b0b0c', 0.9, 0], ['#c79a45', 0.25, 0.8], ['#d62a72', 0.5, 0], ['#178a42', 0.5, 0], ['#1b55b4', 0.45, 0], ['#efbf1c', 0.45, 0]];

/** The row of plain materials along the bottom of every sheet. */
export function paintSwatches(c, p, l, size) { SW.forEach(([col, r, m, pt = 0, lamp = 0], i) => { const x = (i / 24) * size, w = size / 24 + 1, y = 0.955 * size; for (const [g, f] of [[c, col], [p, `rgb(${r * 255},${m * 255},${pt * 255})`], [l, `rgb(${lamp * 255},0,0)`]]) { g.fillStyle = f; g.fillRect(x, y, w, size); } }); }

class Sheet {
  constructor(S, size, hi) {
    const B = (this.B = autobody(S)); this.S = S; this.s = size; this.hi = hi; const mk = (c) => { const [cv, g] = makeCanvas(size, size); g.fillStyle = c; g.fillRect(0, 0, size, size); g.lineJoin = g.lineCap = 'round'; return g; }; this.c = mk('#fff'); this.p = mk('rgb(80,82,255)'); this.l = mk('#000'); this.e = hi ? mk('rgb(128,128,128)') : null; this.G = [this.c, this.p, this.l, ...(hi ? [this.e] : [])];
    const L = B.z1 - B.z0 + 0.04, T = (r, W, H, x0, flip) => { const [a, b, c, d] = AR[r].map((v) => v * size); return { box: [a, b, c - a, d - b], m: flip ? [-(c - a) / W, 0, 0, -(d - b) / H, a + ((x0 * (c - a)) / W), d] : [(c - a) / W, 0, 0, -(d - b) / H, a - (x0 * (c - a)) / W, d], ppm: (c - a) / W }; };
    this.V = { side: T('side', L, S.H + 0.02, B.z1 + 0.02, true), front: T('front', B.sF, S.hF ?? AR.hF, 0), rear: T('rear', B.sR, S.H + 0.02, 0) }; { const [a, b, c, d] = AR.top.map((v) => v * size); this.V.top = { box: [a, b, c - a, d - b], m: [-(c - a) / L, 0, 0, (d - b) / (B.hw + 0.02), a + ((B.z1 + 0.02) * (c - a)) / L, b], ppm: (c - a) / L }; }
    paintSwatches(this.c, this.p, this.l, size);
  }
  _in(view, f) { const v = this.V[view]; for (const g of this.G) { g.save(); g.beginPath(); g.rect(...v.box); g.clip(); g.transform(...v.m); } f(); for (const g of this.G) g.restore(); }
  _path(g, P, close) { g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); if (close) g.closePath(); }
  _styles([col, r, m, o = {}], e) { if (o.paint === undefined && /^#[0-2][0-9a-f][0-2][0-9a-f][0-2][0-9a-f]$/i.test(col)) o = { ...o, paint: 1 }; /* black counts as paint, so its edges never glow */ return [[this.c, col], [this.p, `rgb(${r * 255},${m * 255},${(o.paint ?? 0) * 255})`], [this.l, `rgb(${(o.lamp ?? 0) * 255},0,0)`], ...(this.hi && e ? [[this.e, `rgb(${128 + e * 9},${128 + e * 9},${128 + e * 9})`]] : [])]; }
  /** Fill or stroke in one view, in that view's own metres. e lifts it, in millimetres. */
  fill(view, P, mat, { e = 0 } = {}) { this._in(view, () => { for (const [g, f] of this._styles(mat, e)) { this._path(g, P, true); g.fillStyle = f; g.fill(); if (g === this.p || g === this.l) continue; } }); return this; }
  stroke(view, P, w, mat, { e = 0, close } = {}) { this._in(view, () => { for (const [g, f] of this._styles(mat, e)) { this._path(g, P, close); g.strokeStyle = f; g.lineWidth = w; g.stroke(); } }); return this; }
  /** A panel gap: a fine dark line with a soft hollow either side. */
  gap(view, P, w = 0.0065) { this._in(view, () => { this._path(this.c, P); this.c.strokeStyle = 'rgba(30,34,40,.34)'; this.c.lineWidth = w * 2.8; this.c.stroke(); for (const [g, f] of this._styles(['#0a0b0c', 0.9, 0], this.hi ? -7 : 0)) { this._path(g, P); g.strokeStyle = f; g.lineWidth = w; g.stroke(); } }); return this; }
  /** Same outline carried from the nose or tail round on to the side. */
  _both(end, P, f) { const { B } = this, fr = end === 'f', view = fr ? 'front' : 'rear', R = (fr ? B.rollF : B.rollR)(P); f(view, R); if (P.some((p) => p[2] === 's')) f('side', P.map((p) => (p[2] === 's' ? [p[0], p[1], p[3]] : [fr ? B.front(p[0], p[1]) : B.back(p[0], p[1]), p[1], p[2]]))); }
  wrap(end, P, mat, o) { this._both(end, P, (v, Q) => this.fill(v, round(Q), mat, o)); return this; }
  line(end, P, w, mat, o) { this._both(end, P, (v, Q) => this.stroke(v, open(Q), w, mat, o)); return this; }
  disc(end, x, y, r, mat, o) { const C = Array.from({ length: 26 }, (_, i) => [x + Math.cos(i * 0.24166) * r, y + Math.sin(i * 0.24166) * r]); this._both(end, C, (v, Q) => this.fill(v, Q, mat, o)); return this; }
  /** Honeycomb, slats or bars, kept inside an outline. dx and dy are spacings in metres; 0 leaves that direction out. */
  mesh(end, P, dx, dy, w, mat, { skew = 0, e = 3 } = {}) { const { B } = this, view = end === 'f' ? 'front' : 'rear', Q = round((end === 'f' ? B.rollF : B.rollR)(P)), X = Q.map((q) => q[0]), Y = Q.map((q) => q[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y); this._in(view, () => { for (const [g, f] of this._styles(mat, e)) { g.save(); this._path(g, Q, true); g.clip(); g.strokeStyle = f; g.lineWidth = w; g.beginPath(); if (dx) for (let x = x0 - (y1 - y0) * Math.abs(skew); x < x1 + (y1 - y0) * Math.abs(skew); x += dx) { g.moveTo(x, y0); g.lineTo(x + (y1 - y0) * skew, y1); if (skew) { g.moveTo(x, y0); g.lineTo(x - (y1 - y0) * skew, y1); } } if (dy) for (let y = y0 + dy / 2; y < y1; y += dy) { g.moveTo(x0, y); g.lineTo(x1, y); } g.stroke(); g.restore(); } }); return this; }
  side(P, mat, o) { return this.fill('side', round(P), mat, o); }
  sideLine(P, w, mat, o) { return this.stroke('side', open(P), w, mat, o); }
  top(P, mat, o) { return this.fill('top', round(P), mat, o); }
  topLine(P, w, mat, o) { return this.stroke('top', open(P), w, mat, o); }
  /** Glass: cut right out on your own ride so you can see in, painted dark on everyone else's. */
  pane(view, P) { if (!this.hi) return this.fill(view, P, MAT.glass); this._in(view, () => { this.c.globalCompositeOperation = 'destination-out'; this._path(this.c, P, true); this.c.fill(); this.c.globalCompositeOperation = 'source-over'; }); return this; }
  /** Windscreen or back window, traced from straight ahead or behind, wherever it falls on the sheet. */
  screen(P, end, draw) { const { B, S } = this, fr = end === 'f'; if (!fr && S.cabTail) { draw('rear', B.rollR(round(P, 8).map(([x, y]) => [Math.max(0, x), y]))); return this; } const zs = S.roof.map((q) => q[0]), zAt = (x, y) => { let a = fr ? S.mid + 0.1 : S.mid - 0.1, b = fr ? Math.max(...zs) - 0.005 : Math.min(...zs) + 0.005, best = a; for (let i = 0; i <= 60; i++) { const z = a + ((b - a) * i) / 60; if (B.roofAt(x, z) >= y) best = z; else if (i > 2 && best !== a) break; } let lo = best, hi = best + (b - a) / 60; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; B.roofAt(x, m) >= y ? (lo = m) : (hi = m); } return lo; }; const Q = round(P, 8); draw('top', Q.map(([x, y]) => [zAt(x, y), Math.max(-0.02, x)])); draw(fr ? 'front' : 'rear', (fr ? B.rollF : B.rollR)(Q.map(([x, y]) => [Math.max(0, x), y])).map(([a, y], i) => { const z = zAt(Q[i][0], y), U = fr ? B.unF : B.unR; return [U(Q[i][0], y, z), y]; })); return this; }
  paint() {
    const { S, B } = this, M = MAT, g = this.c; this._in('side', () => { const q = g.createLinearGradient(0, 0.18, 0, 0.55); q.addColorStop(0, 'rgba(66,60,52,.5)'); q.addColorStop(1, 'rgba(66,60,52,0)'); g.fillStyle = q; g.fillRect(-4, 0, 8, 0.6); });
    if (S.clad) for (const P of S.clad) this.fill('side', round(P), M.clad, { e: 3 });
    const dm = S.dloMat ? M[S.dloMat] : M.gloss; for (const q of [S.dlo, ...(S.dlo2 ?? [])]) { const D = round(q); this.stroke('side', D, 0.012, M.seal, { close: true }).fill('side', D, dm, { e: -3 }); if (S.dloTrim) this.stroke('side', D, 0.012, M[S.dloTrim], { close: true, e: 3 }); } for (const p of S.panes) this.stroke('side', round(p), 0.009, M.seal, { close: true, e: -5 }).pane('side', round(p)); if (S.belt2) this.sideLine(S.belt2, S.beltW ?? 0.012, M[S.beltMat ?? 'gloss'], { e: 3 });
    for (const [P, end] of [[S.wind, 'f'], [S.back, 'r']]) if (P) this.screen(P, end, (v, Q) => this.stroke(v, Q, 0.055, M.gloss).stroke(v, Q, 0.012, M.seal, { e: -5 }).pane(v, Q));
    if (S.wind) { const y = S.wind[0][1]; this.screen([[0, y - 0.03, 1], [S.wind[1][0] + 0.02, y - 0.012, 1], [S.wind[1][0] + 0.01, y + 0.02, 1], [0, y + 0.004, 1]], 'f', (v, Q) => this.fill(v, Q, M.trim)); }
    for (const v of ['side', 'top', 'front', 'rear']) for (const P of S.gaps?.[v] ?? []) this.gap(v, open(v === 'front' ? B.rollF(P) : v === 'rear' ? B.rollR(P) : P));
    for (const [z, y, len = 0.105] of S.handles ?? []) this.fill('side', round([[z - len * 0.62, y - 0.036], [z + len * 0.62, y - 0.036], [z + len * 0.86, y], [z + len * 0.62, y + 0.024], [z - len * 0.62, y + 0.024], [z - len * 0.86, y]]), ['#ffffff', 0.34, 0.1, { paint: 1 }], { e: -9 });
    S.paint?.(this, M); this.decals(); return this;
  }
  decals() {
    const s = this.s, [x0, y0, x1, y1] = AR.decal.map((v) => v * s), W = x1 - x0, H = y1 - y0; for (const [g, f] of [[this.c, '#000'], [this.p, 'rgb(90,20,0)'], [this.l, '#000']]) { if (g === this.c) g.clearRect(x0, y0, W, H); else { g.fillStyle = f; g.fillRect(x0, y0, W, H); } } const slot = ([a, b, c, d], f) => { const X = x0 + a * W, Y = y0 + b * H, w = (c - a) * W, h = (d - b) * H; for (const g of [this.c, this.p, ...(this.hi ? [this.e] : [])]) { g.save(); g.beginPath(); g.rect(X, Y, w, h); g.clip(); g.translate(X, Y); f(g, w, h, g === this.c); g.restore(); } };
    slot(SLOT.plate, (g, w, h, c) => { g.fillStyle = c ? '#f2f1ea' : 'rgb(110,10,0)'; if (g === this.e) g.fillStyle = 'rgb(128,128,128)'; g.fillRect(0, 0, w, h); if (g === this.p) return; g.strokeStyle = g === this.e ? 'rgb(170,170,170)' : '#23262b'; g.lineWidth = h * 0.05; g.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h * 0.9); g.fillStyle = g === this.e ? 'rgb(200,200,200)' : '#14171c'; g.font = `800 ${h * 0.6}px ${UR}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(this.S.reg ?? 'BKA-742', w / 2, h * 0.46, w * 0.86); if (c) { g.fillStyle = '#1f7a45'; g.font = `800 ${h * 0.17}px ${UR}`; g.fillText('SINDH', w / 2, h * 0.86); } });
    if (!this.hi) return; const metal = (g) => (g === this.c ? '#e2e6e9' : g === this.e ? 'rgb(190,190,190)' : 'rgb(28,255,0)'); slot(SLOT.badge, (g, w, h) => { g.fillStyle = g.strokeStyle = metal(g); (BADGE[this.S.brand] ?? (() => {}))(g, w, h); });
    (this.S.words ?? []).forEach(([t, , , , , o = {}], i) => slot(SLOT['w' + i], (g, w, h) => { g.fillStyle = metal(g); if (o.red && g === this.c) g.fillStyle = '#c4161c'; g.font = `${o.w ?? 800} ${h * 0.92}px ${UR}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.transform(1, 0, -(o.slant ?? 0.12), 1, h * 0.06, 0); const m = g.measureText(t).width; g.translate(w / 2, h * 0.54); g.scale(Math.min(3, (w * 0.94) / m), 1); g.fillText(t, 0, 0); g.restore(); }));
  }
  build() {
    const s = this.s, a = this.p.getImageData(0, 0, s, s), l = this.l.getImageData(0, 0, s, s).data; for (let i = 0; i < l.length; i += 4) a.data[i + 3] = l[i];
    const tex = (d, mip = true) => { const t = new THREE.DataTexture(d, s, s); t.generateMipmaps = mip; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = LOW ? 2 : 8; t.needsUpdate = true; return t; };
    const map = new THREE.CanvasTexture(this.c.canvas); map.colorSpace = THREE.SRGBColorSpace; map.flipY = false; map.anisotropy = LOW ? 2 : 8; let normal = null;
    if (this.hi) { const h = this.e.getImageData(0, 0, s, s).data, o = new Uint8Array(s * s * 4), k = 0.0285; for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const i = (y * s + x) * 4, L = h[i - (x ? 4 : 0)], Rr = h[i + (x < s - 1 ? 4 : 0)], U = h[i - (y ? s * 4 : 0)], D = h[i + (y < s - 1 ? s * 4 : 0)], nx = (L - Rr) * k, ny = (U - D) * k, n = 1 / Math.hypot(nx, ny, 1); o[i] = 128 + nx * n * 127; o[i + 1] = 128 + ny * n * 127; o[i + 2] = 128 + n * 127; o[i + 3] = 255; } normal = tex(o); }
    const props = tex(new Uint8Array(a.data.buffer)); for (const g of [this.p, this.l, this.e]) if (g) g.canvas.width = g.canvas.height = 1; return { map, props, normal };
  }
}
export const SLOT = { plate: [0.005, 0.02, 0.36, 0.46], badge: [0.38, 0.02, 0.6, 0.5], w0: [0.005, 0.54, 0.36, 0.7], w1: [0.005, 0.73, 0.36, 0.98], w2: [0.38, 0.54, 0.72, 0.98], w3: [0.62, 0.02, 0.99, 0.46] };
/** Maker's marks, drawn simply. */
const BADGE = {
  toyota(g, w, h) { g.lineWidth = h * 0.085; const e = (x, y, a, b) => { g.beginPath(); g.ellipse(w * x, h * y, w * a, h * b, 0, 0, 7); g.stroke(); }; e(0.5, 0.5, 0.46, 0.44); e(0.5, 0.5, 0.15, 0.43); e(0.5, 0.33, 0.3, 0.2); },
  honda(g, w, h) { g.lineWidth = h * 0.075; g.beginPath(); g.roundRect(w * 0.12, h * 0.06, w * 0.76, h * 0.88, h * 0.16); g.stroke(); g.beginPath(); g.moveTo(w * 0.24, h * 0.17); g.lineTo(w * 0.37, h * 0.17); g.lineTo(w * 0.4, h * 0.44); g.lineTo(w * 0.6, h * 0.44); g.lineTo(w * 0.63, h * 0.17); g.lineTo(w * 0.76, h * 0.17); g.lineTo(w * 0.69, h * 0.83); g.lineTo(w * 0.56, h * 0.83); g.lineTo(w * 0.585, h * 0.58); g.lineTo(w * 0.415, h * 0.58); g.lineTo(w * 0.44, h * 0.83); g.lineTo(w * 0.31, h * 0.83); g.fill(); },
  suzuki(g, w, h) { const P = [[0.5, 0.02], [0.96, 0.32], [0.74, 0.46], [0.5, 0.3], [0.36, 0.39], [0.96, 0.78], [0.5, 1.0], [0.04, 0.7], [0.27, 0.56], [0.5, 0.71], [0.64, 0.62], [0.04, 0.24]]; g.beginPath(); P.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](w * x, h * (0.03 + y * 0.94))); g.fill(); },
  byd(g, w, h) { g.font = `800 ${h * 0.62}px ${UR}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(w / 2, h * 0.52); const m = g.measureText('BYD').width; g.scale((w * 0.95) / m, 1); g.fillText('BYD', 0, 0); g.restore(); },
  haval(g, w, h) { g.font = `800 ${h * 0.4}px ${UR}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(w / 2, h * 0.52); const m = g.measureText('HAVAL').width; g.scale((w * 0.97) / m, 1); g.fillText('HAVAL', 0, 0); g.restore(); },
};
const cache = {};
export function autoSkin(name, S, hi) { const k = name + (hi ? '+' : ''); return (cache[k] ??= new Sheet(S, hi ? (LOW ? 1024 : 2048) : LOW ? 512 : 1024, hi).paint().build()); }
/** Tinted glass you can look through. */
export function glassMaterial(tint = 0.74) { const m = new THREE.MeshPhysicalMaterial({ color: '#05080a', roughness: 0.14, metalness: 0.1, transparent: true, opacity: tint, side: THREE.DoubleSide, depthWrite: false, clearcoat: 0.4, clearcoatRoughness: 0.14 }); m.envMapIntensity = 0.7; return m; }
