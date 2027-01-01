import { shelves } from './stock.js';
import * as THREE from 'three';
import { makeCanvas, makeRng, fbm, noise2, clamp, L, once } from '../util.js';

export const LOW = matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 700; // phones get lighter textures
const S = 512, B = 128, TS = LOW ? 512 : 1024, NS = 512; // layers are painted in 512 units: 4 bays x 4 floors
export const UR = '"Baloo Bhaijaan 2 Variable","Segoe UI",Tahoma,sans-serif';
export const DISPLAY = '"Lalezar","Baloo Bhaijaan 2 Variable",Impact,sans-serif';

/* ------------------------------------------------------------- photographs */
const PHOTOS = ['asphalt', 'asphalt-n', 'pavers', 'pavers-n', 'plaster', 'grime', 'sandstone', 'sandstone-n', 'ground', 'lawn', 'sand', 'sand-n', 'ads', 'posters', 'walls'];
export const photo = {};
export const asset = (n) => new URL(`./assets/${n}?v=${__PRINTS__[n] ?? 0}`, document.baseURI).href;
export async function loadPhotos() { await Promise.all(PHOTOS.map(async (n) => { const im = new Image(); im.src = asset(n + '.webp'); await im.decode(); photo[n] = im; })); }
export function photoTex(n, srgb = true, repeat = 1) { const t = new THREE.Texture(photo[n]); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = LOW ? 4 : 12; t.repeat.set(repeat, repeat); t.needsUpdate = true; return t; }
/** Fill a region with a photo tile `size` units wide, multiplied by a tint. */
function tile(g, n, size, tint, x = 0, y = 0, w = S, h = S, alpha = 1) { const im = photo[n], k = size / im.width, p = g.createPattern(im, 'repeat'); p.setTransform(new DOMMatrix([k, 0, 0, k, 0, 0])); g.save(); g.globalAlpha = alpha; g.fillStyle = p; g.fillRect(x, y, w, h); if (tint) { g.globalCompositeOperation = 'multiply'; g.fillStyle = tint; g.fillRect(x, y, w, h); } g.restore(); }
function multiply(g, n, size, a, x = 0, y = 0, w = S, h = S) { const im = photo[n], k = size / im.width, p = g.createPattern(im, 'repeat'); p.setTransform(new DOMMatrix([k, 0, 0, k, 0, 0])); g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = a; g.fillStyle = p; g.fillRect(x, y, w, h); g.restore(); }
const lift = (g, a = 0.4) => { g.save(); g.globalCompositeOperation = 'soft-light'; g.fillStyle = `rgba(255,255,255,${a})`; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'screen'; g.fillStyle = `rgba(255,250,240,${a * 0.42})`; g.fillRect(0, 0, S, S); g.restore(); };

/* ------------------------------------------------------------- facades: g colour, m mask (white window, grey lit sign), h height */
const px = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
function drips(g, x, y, w, len, a, r) { for (let i = 0; i < w / 3; i++) { const u = x + r() * w, l = len * r.range(0.3, 1), q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, `rgba(48,40,32,${a * r()})`); q.addColorStop(1, 'rgba(48,40,32,0)'); g.fillStyle = q; g.fillRect(u, y, r.range(1, 4), l); } }
function slab({ g, h }, x, y, w, t, r, tone = '#c9c2b4') { px(g, tone, x, y, w, t); px(g, 'rgba(255,255,255,.35)', x, y, w, 1.4); const q = g.createLinearGradient(0, y + t, 0, y + t + 13); q.addColorStop(0, 'rgba(20,16,12,.55)'); q.addColorStop(1, 'rgba(20,16,12,0)'); g.fillStyle = q; g.fillRect(x, y + t, w, 13); px(h, '#fff', x, y, w, t); drips(g, x, y + t, w, 34, 0.28, r); }
function pane(g, m, x, y, w, h, r) {
  const q = g.createLinearGradient(x, y, x + w * 0.5, y + h), k = r.range(0.7, 1.25); q.addColorStop(0, `rgb(${34 * k},${44 * k},${52 * k})`); q.addColorStop(0.45, `rgb(${62 * k},${78 * k},${88 * k})`); q.addColorStop(0.5, `rgb(${40 * k},${50 * k},${58 * k})`); q.addColorStop(1, `rgb(${22 * k},${27 * k},${31 * k})`); g.fillStyle = q; g.fillRect(x, y, w, h);
  const c = r(); if (c < 0.34) { const cw = w * r.range(0.25, 0.9), col = r.pick(['190,176,150', '150,126,104', '128,142,146', '172,152,128', '204,198,186']); for (let i = 0; i < cw; i += 2.6) px(g, `rgba(${col},${r.range(0.45, 0.85)})`, x + i, y, 2, h); } else if (c < 0.42) px(g, 'rgba(196,188,170,.75)', x, y, w, h * r.range(0.2, 0.6));
  px(m, '#fff', x + 1, y + 1, w - 2, h - 2);
}
function win(K, x, y, w, h, r, o = {}) {
  const { g, m, h: H } = K, fr = o.frame ?? r.pick(['#8f8c85', '#d6d2c8', '#6a5240', '#5b5f60']), n = o.panes ?? 2;
  px(H, '#2c2c2c', x - 4, y - 4, w + 8, h + 8); px(g, '#4a433b', x - 4, y - 4, w + 8, h + 8); const q = g.createLinearGradient(0, y - 4, 0, y + 14); q.addColorStop(0, 'rgba(0,0,0,.75)'); q.addColorStop(1, 'rgba(0,0,0,0)');
  px(g, fr, x - 1, y - 1, w + 2, h + 2); px(H, '#5a5a5a', x - 1, y - 1, w + 2, h + 2); const top = o.top ? h * 0.27 : 0;
  for (let i = 0; i < n; i++) { const a = x + (w * i) / n + 1.6, b = w / n - 3.2; if (top) pane(g, m, a, y + 1.6, b, top - 3, r); pane(g, m, a, y + top + 1.6, b, h - top - 3.2, r); px(H, '#303030', a, y + 1.6, b, h - 3.2); }
  g.fillStyle = q; g.fillRect(x - 4, y - 4, w + 8, 18); px(g, 'rgba(0,0,0,.4)', x - 4, y - 4, 4, h + 8);
  if (o.grille) { g.strokeStyle = o.grille === 2 ? 'rgba(236,232,222,.85)' : 'rgba(62,56,50,.9)'; g.lineWidth = 1.1; g.beginPath(); for (let i = 5; i < w; i += 7.5) { g.moveTo(x + i, y); g.lineTo(x + i, y + h); } for (let j = 9; j < h; j += 13) { g.moveTo(x, y + j); g.lineTo(x + w, y + j); } g.stroke(); }
  if (!o.noSill) { px(g, '#bdb5a6', x - 7, y + h + 3, w + 14, 4.5); px(H, '#e8e8e8', x - 7, y + h + 3, w + 14, 4.5); drips(g, x - 6, y + h + 7, w + 12, 40, 0.34, r); }
}
function ac({ g, h: H, m }, x, y, r) { const w = 33, t = 22; px(m, '#000', x, y, w, t); px(g, 'rgba(0,0,0,.42)', x + 4, y + 5, w, t); px(H, '#fff', x, y, w, t); const q = g.createLinearGradient(0, y, 0, y + t); q.addColorStop(0, '#e9e6de'); q.addColorStop(1, '#b8b3a7'); g.fillStyle = q; g.fillRect(x, y, w, t); g.fillStyle = '#4d4b47'; g.beginPath(); g.arc(x + 11.5, y + 11, 8.6, 0, 7); g.fill(); g.strokeStyle = '#8b8881'; g.lineWidth = 0.9; for (let i = 2; i < 9; i += 2) { g.beginPath(); g.arc(x + 11.5, y + 11, i, 0, 7); g.stroke(); } px(g, '#8d887d', x + 23, y + 4, 7, 14); g.strokeStyle = 'rgba(60,54,46,.8)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x + w, y + 9); g.bezierCurveTo(x + w + 9, y + 9, x + w + 4, y - 14, x + w + 9, y - 22); g.stroke(); drips(g, x + 4, y + t, 22, 46, 0.5, r); }
const pipe = ({ g, h }, x, r) => { px(g, 'rgba(0,0,0,.3)', x + 3, 0, 5, S); px(g, r.pick(['#a29b8f', '#8d6a50', '#c9c5bb']), x, 0, 4.5, S); px(g, 'rgba(255,255,255,.3)', x + 0.6, 0, 1.2, S); px(h, '#f4f4f4', x, 0, 4.5, S); for (let y = 40; y < S; y += 128) px(g, '#77716a', x - 1.5, y, 7.5, 4); };
function weather({ g }, r, amt) { multiply(g, 'grime', 620, 0.22 * amt); for (let i = 0; i < 16 * amt; i++) { const x = r() * S, y = r() * S, q = g.createRadialGradient(x, y, 0, x, y, r.range(16, 60)); q.addColorStop(0, `rgba(84,70,56,${0.2 * amt * r()})`); q.addColorStop(1, 'rgba(84,70,56,0)'); g.fillStyle = q; g.fillRect(x - 60, y - 60, 120, 120); } }
const wall = (K, tint, size = 400) => { tile(K.g, 'plaster', size, tint); lift(K.g, 0.75); };

const paint = {};
paint[L.PLAIN] = (K, r) => { wall(K, '#fbf9f4'); weather(K, r, 0.55); };
paint[L.SANDSTONE] = (K, r) => {
  const { g, m, h } = K; tile(g, 'sandstone', 230, '#fff1d6'); lift(g, 0.55); g.save(); g.filter = 'none'; g.globalAlpha = 0.2; h.drawImage(g.canvas, 0, 0, S, S); g.restore(); px(h, 'rgba(128,128,128,.72)', 0, 0, S, S);
  for (let f = 0; f < 4; f++) {
    slab(K, 0, f * B, S, 9, r, '#d9c7a0');
    for (let b = 0; b < 4; b++) {
      const x = b * B + 38, y = f * B + 50, w = 52, hh = 60, c = x + w / 2, sh = r.pick(['#4d6a5e', '#74492f', '#46606e', '#83683f']);
      const arch = (ctx, col, e) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(c, y, w / 2 + e, Math.PI, 0); ctx.lineTo(x + w + e, y + hh); ctx.lineTo(x - e, y + hh); ctx.fill(); };
      arch(g, '#d8c69c', 9); arch(h, '#e6e6e6', 9); g.strokeStyle = 'rgba(80,58,30,.5)'; g.lineWidth = 1; for (let a = 0; a <= 8; a++) { const t = Math.PI + (a / 8) * Math.PI; g.beginPath(); g.moveTo(c + Math.cos(t) * (w / 2), y + Math.sin(t) * (w / 2)); g.lineTo(c + Math.cos(t) * (w / 2 + 9), y + Math.sin(t) * (w / 2 + 9)); g.stroke(); }
      arch(h, '#2a2a2a', 0); arch(g, '#1c2024', 0); g.save(); g.beginPath(); g.arc(c, y, w / 2 - 2, Math.PI, 0); g.lineTo(x + w - 2, y + hh); g.lineTo(x + 2, y + hh); g.clip(); pane(g, m, x + 2, y - w / 2, w / 2 - 3, hh + w / 2, r); pane(g, m, c + 1, y - w / 2, w / 2 - 3, hh + w / 2, r); g.restore(); px(g, '#6d5a42', c - 1.3, y - w / 2, 2.6, hh + w / 2); px(g, '#6d5a42', x, y - 1, w, 2.4);
      const q = g.createLinearGradient(0, y - w / 2, 0, y + 6); q.addColorStop(0, 'rgba(0,0,0,.7)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); arch(g, 'rgba(0,0,0,0)', 0); g.clip(); g.fillStyle = q; g.fillRect(x, y - w / 2, w, w); g.restore();
      if (r.chance(0.66)) for (const [a, d] of [[x - 1, 1], [x + w - 14, -1]]) { px(m, '#000', a, y, 15, hh); px(g, sh, a, y + 2, 15, hh - 2); px(h, '#9a9a9a', a, y + 2, 15, hh - 2); g.fillStyle = 'rgba(0,0,0,.32)'; for (let k = 4; k < hh - 4; k += 4.4) g.fillRect(a + 1.6, y + k, 12, 1.5); px(g, 'rgba(255,255,255,.18)', d > 0 ? a : a + 13.4, y + 2, 1.4, hh - 2); }
      px(g, '#d9c7a0', x - 9, y + hh, w + 18, 6); px(h, '#eee', x - 9, y + hh, w + 18, 6); drips(g, x - 8, y + hh + 6, w + 16, 30, 0.35, r); if (r.chance(0.24)) ac(K, x + 9, y + hh - 24, r);
    }
  }
  pipe(K, 252, r); weather(K, r, 1);
};
paint[L.APARTMENT] = (K, r) => {
  const { g, m, h } = K; wall(K, '#f6f2e9');
  for (let f = 0; f < 4; f++) for (let b = 0; b < 4; b++) {
    const x = b * B, y = f * B;
    if (b % 2 === 0) { // recessed balcony
      px(h, '#0c0c0c', x + 8, y + 10, 112, 104); const q = g.createLinearGradient(0, y + 10, 0, y + 114); q.addColorStop(0, '#2b2723'); q.addColorStop(0.35, '#5d564e'); q.addColorStop(1, '#8b8378'); g.fillStyle = q; g.fillRect(x + 8, y + 10, 112, 104); px(g, 'rgba(0,0,0,.4)', x + 8, y + 10, 10, 104);
      win({ g, m, h: K.nul }, x + 30, y + 32, 36, 80, r, { noSill: true, panes: 2 }); win({ g, m, h: K.nul }, x + 78, y + 40, 32, 34, r, { noSill: true });
      if (r.chance(0.5)) { g.strokeStyle = 'rgba(230,225,210,.6)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x + 10, y + 53); g.quadraticCurveTo(x + 64, y + 57, x + 118, y + 53); g.stroke(); let q2 = x + 16; while (q2 < x + 108) { const w = r.range(8, 17); px(g, r.pick(['#8f4a42', '#dcd8cd', '#54767a', '#b89a62', '#cfc8b8', '#5d7090', '#a88a7c', '#e4e0d6', '#3e4448']), q2, y + 55, w, r.range(15, 28)); q2 += w + r.range(1, 6); } }
      if (r.chance(0.3)) ac({ g, m, h }, x + 80, y + 78, r);
      const solid = r.chance(0.5); px(m, '#000', x + 4, y + 82, 120, 36); if (solid) { px(g, '#d6cfc1', x + 4, y + 82, 120, 34); px(h, '#d8d8d8', x + 4, y + 82, 120, 34); for (let k = 16; k < 116; k += 20) px(g, 'rgba(70,60,50,.28)', x + k, y + 88, 9, 22); } else { g.strokeStyle = '#59544d'; g.lineWidth = 1.7; g.beginPath(); for (let k = 6; k < 122; k += 5.4) { g.moveTo(x + k, y + 84); g.lineTo(x + k, y + 114); } g.stroke(); px(g, '#6a655c', x + 4, y + 82, 120, 3); }
      slab(K, x + 3, y + 114, 122, 7, r);
    } else {
      win(K, x + 28, y + 40, 70, 48, r, { panes: 3, grille: r.chance(0.6) ? r.int(1, 2) : 0, top: r.chance(0.3) }); slab(K, x + 19, y + 27, 88, 6, r); if (r.chance(0.55)) ac(K, x + r.range(30, 62), y + 97, r);
    }
  }
  pipe(K, 250, r); pipe(K, 506, r); px(g, 'rgba(60,52,44,.25)', 0, 124.5, S, 1.5); px(g, 'rgba(60,52,44,.25)', 0, 380.5, S, 1.5); weather(K, r, 1.25);
};
paint[L.PLASTER] = (K, r) => {
  wall(K, '#f8f4ea'); const { g } = K;
  for (let f = 0; f < 4; f++) for (let b = 0; b < 4; b++) { const x = b * B, y = f * B; if (r.chance(0.12)) continue; win(K, x + 34, y + 43, 58, 50, r, { grille: r.int(1, 2), panes: 2, top: r.chance(0.35) }); slab(K, x + 24, y + 29, 78, 6.5, r); if (r.chance(0.4)) ac(K, x + 58, y + 101, r); }
  for (let i = 0; i < 4; i++) { const x = r() * S, y = r() * S, w = r.range(26, 70); g.save(); g.beginPath(); for (let k = 0; k < 14; k++) { const a = (k / 14) * 6.283, d = w * r.range(0.45, 1); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7); } g.clip(); px(g, 'rgba(150,132,112,.7)', x - w, y - w, w * 2, w * 2); g.restore(); }
  pipe(K, 126, r); pipe(K, 382, r); weather(K, r, 1.7);
};
paint[L.RIBBON] = (K, r) => {
  const { g, m, h } = K; wall(K, '#f4f0e8');
  for (let f = 0; f < 4; f++) { const y = f * B; px(h, '#202020', 0, y + 34, S, 60); px(g, '#2a2f32', 0, y + 34, S, 60); for (let b = 0; b < 8; b++) { pane(g, m, b * 64 + 3, y + 36, 58, 56, r); px(g, '#a9a59c', b * 64 - 1, y + 34, 4, 60); px(h, '#808080', b * 64 - 1, y + 34, 4, 60); px(g, '#8b8880', b * 64, y + 52, 64, 1.6); } const q = g.createLinearGradient(0, y + 34, 0, y + 50); q.addColorStop(0, 'rgba(0,0,0,.7)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, y + 34, S, 16); px(g, 'rgba(255,255,255,.45)', 0, y + 94, S, 2); drips(g, 0, y + 96, S, 30, 0.2, r); if (r.chance(0.7)) ac(K, r.int(0, 7) * 64 + 14, y + 100, r); }
  weather(K, r, 0.8);
};
paint[L.GLASS] = (K, r) => {
  const { g, m, h } = K; for (let f = 0; f < 8; f++) for (let b = 0; b < 8; b++) { const v = r.range(0.82, 1.14), q = g.createLinearGradient(b * 64, f * 64, b * 64 + 40, f * 64 + 64); q.addColorStop(0, `rgb(${70 * v},${98 * v},${112 * v})`); q.addColorStop(1, `rgb(${44 * v},${66 * v},${80 * v})`); g.fillStyle = q; g.fillRect(b * 64, f * 64, 64, 64); px(m, '#fff', b * 64 + 2, f * 64 + 2, 60, 60); } px(h, '#606060', 0, 0, S, S);
  for (let i = 0; i <= 8; i++) for (const c of [[g, '#aeb5b6'], [h, '#fff']]) { px(c[0], c[1], i * 64 - 1.2, 0, 2.6, S); px(c[0], c[1], 0, i * 64 - 2, S, i % 2 ? 2.6 : 6); }
};
paint[L.FINS] = (K, r) => {
  const { g, m, h } = K; tile(g, 'plaster', 400, '#e9e5db'); px(h, '#262626', 0, 0, S, S); px(g, 'rgba(40,44,48,.8)', 0, 0, S, S);
  for (let f = 0; f < 4; f++) for (let b = 0; b < 8; b++) pane(g, m, b * 64 + 18, f * B + 18, 42, 90, r); for (let f = 0; f < 4; f++) { px(g, '#cfcabf', 0, f * B + 110, S, 13); px(h, '#a0a0a0', 0, f * B + 110, S, 13); }
  for (let b = 0; b < 8; b++) { tile(g, 'plaster', 300, '#f3efe6', b * 64, 0, 15, S); px(g, 'rgba(255,255,255,.25)', b * 64, 0, 3, S); px(g, 'rgba(0,0,0,.45)', b * 64 + 15, 0, 5, S); px(h, '#fff', b * 64, 0, 15, S); } weather(K, r, 0.7);
};
/** You can walk into any of them. */
export const SHOPS = [
  ['Burns Road Nihari', 'نہاری', '#b3261e', '#ffe9a8'], ['Medical Store', 'میڈیکل اسٹور', '#0f7a4a', '#fff'], ['Mobile Centre', 'موبائل', '#1e4fa3', '#fff'], ['Chai Dhaba', 'چائے', '#e0a11b', '#5a1410'],
  ['Biryani House', 'بریانی ہاؤس', '#7a1020', '#ffd55a'], ['Book Centre', 'کتابیں', '#24415f', '#f6e7c4'], ['Cloth House', 'کپڑا', '#8b2a6b', '#fff'], ['Fresh Juice', 'جوس', '#e2611c', '#fff7d6'],
  ['Tailors', 'درزی', '#2d2a26', '#e9c46a'], ['Bakery & Sweets', 'مٹھائی', '#c2185b', '#fff4cf'], ['Auto Parts', 'آٹو پارٹس', '#3a3f45', '#ffcf33'], ['Kabab Corner', 'کباب', '#9c2a12', '#ffe082'],
  ['General Store', 'جنرل اسٹور', '#14716f', '#fff'], ['Paan Shop', 'پان', '#256b2c', '#ffe57a'], ['Hardware', 'ہارڈویئر', '#5a4630', '#fff'], ['Hair Salon', 'سیلون', '#111827', '#7fe3d4'],
  ['Milk Shop', 'دودھ دہی', '#0b5fa5', '#fff'], ['Electronics', 'الیکٹرونکس', '#c62828', '#fff'], ['Dry Fruit', 'خشک میوہ', '#6b3e14', '#ffe3a1'], ['Shoe House', 'جوتے', '#374151', '#fcd34d'],
  ['Tyre Works', 'ٹائر', '#1f2937', '#f87171'], ['Bun Kabab', 'بن کباب', '#d4380d', '#fff3c4'], ['Flower Shop', 'پھول', '#be185d', '#fff'], ['Fish Fry', 'مچھلی', '#0e7490', '#fef3c7'],
  ['Paint Store', 'رنگ', '#5b21b6', '#fff'], ['Lassi House', 'لسی', '#f59e0b', '#7c2d12'], ['Watch Repair', 'گھڑی', '#334155', '#fff'], ['Kitchen Mart', 'برتن', '#0f766e', '#fef08a'],
  ['Pharmacy', 'فارمیسی', '#15803d', '#fff'], ['Ice Cream', 'آئس کریم', '#db2777', '#fff'], ['Halwa Puri', 'حلوہ پوری', '#b45309', '#fff7ed'], ['Photo Studio', 'فوٹو', '#1d4ed8', '#fde047'],
];
const shops = (off) => (K, r) => {
  const { g, m, h } = K; wall(K, '#d8d0c2');
  for (let f = 0; f < 4; f++) for (let b = 0; b < 4; b++) {
    const [en, ur, bg, fg] = SHOPS[off + f * 4 + b], x = b * B, y = f * B; px(h, '#101010', x + 6, y + 42, 116, 86); px(g, '#14110e', x + 6, y + 42, 116, 86);
    if (r.chance(0.8) || en) { // lit interior: shelves of stock, a counter and someone behind it
      const q = g.createLinearGradient(0, y + 42, 0, y + 128); q.addColorStop(0, '#f2e2b8'); q.addColorStop(0.18, '#a58a5d'); q.addColorStop(1, '#31261a'); g.fillStyle = q; g.fillRect(x + 9, y + 44, 110, 84);
      shelves(g, r, en, x + 9, y + 46, 110, 60, 3, 0.16);
      const p = x + r.range(26, 100); g.fillStyle = r.pick(['#cfd4d2', '#8f9aa0', '#b9a98a']); g.beginPath(); g.ellipse(p, y + 104, 9, 13, 0, 0, 7); g.fill(); g.fillStyle = '#6f4a33'; g.beginPath(); g.arc(p, y + 87, 5.4, 0, 7); g.fill(); g.fillStyle = '#17120e'; g.beginPath(); g.arc(p, y + 85, 5.6, Math.PI, 0); g.fill();
      px(g, '#5b452c', x + 12, y + 106, 80, 22); px(g, '#8a7048', x + 12, y + 104, 80, 3.4); px(g, 'rgba(255,255,255,.12)', x + 16, y + 110, 72, 12); px(m, '#808080', x + 10, y + 46, 106, 58); const sh = g.createLinearGradient(0, y + 42, 0, y + 58); sh.addColorStop(0, 'rgba(0,0,0,.6)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sh; g.fillRect(x + 6, y + 42, 116, 16);
    } else { px(g, r.pick(['#7f8689', '#6d7f8a', '#8a7a62']), x + 8, y + 44, 112, 84); px(h, '#404040', x + 8, y + 44, 112, 84); for (let k = 0; k < 84; k += 4.6) { px(g, 'rgba(0,0,0,.3)', x + 8, y + 44 + k, 112, 1.4); px(g, 'rgba(255,255,255,.14)', x + 8, y + 46 + k, 112, 1); } if (r.chance(0.5)) { g.fillStyle = 'rgba(30,60,120,.55)'; g.font = `700 15px ${UR}`; g.textAlign = 'center'; g.fillText('کرایہ کے لیے', x + 64, y + 90); } }
    const q = g.createLinearGradient(0, y + 3, 0, y + 42); q.addColorStop(0, bg); q.addColorStop(1, bg); g.fillStyle = q; g.fillRect(x + 2, y + 3, 124, 38); px(h, '#fff', x + 2, y + 3, 124, 38); px(g, 'rgba(255,255,255,.16)', x + 2, y + 3, 124, 12); g.strokeStyle = 'rgba(230,226,214,.7)'; g.lineWidth = 1.4; g.strokeRect(x + 2.7, y + 3.7, 122.6, 36.6);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 18px ${UR}`; g.fillText(ur, x + 64, y + 17, 112); g.font = `700 10.5px ${UR}`; g.fillText(en, x + 64, y + 33, 112); px(m, '#808080', x + 4, y + 5, 120, 34);
  }
  weather(K, r, 0.7);
};
paint[L.SHOPS_A] = shops(0); paint[L.SHOPS_B] = shops(16);
paint[L.HOUSE] = (K, r) => {
  const { g } = K; wall(K, '#fdfbf6');
  for (let f = 0; f < 4; f++) for (let b = 0; b < 4; b += 2) { const x = b * B, y = f * B; if (r.chance(0.55)) win(K, x + 38, y + 36, 172, 66, r, { frame: '#37322e', panes: 4, top: r.chance(0.4) }); else { win(K, x + 34, y + 40, 56, 56, r, { frame: '#4c4038' }); win(K, x + 156, y + 22, 54, 100, r, { frame: '#4c4038', panes: 2, noSill: true }); g.strokeStyle = '#4b4640'; g.lineWidth = 1.6; g.beginPath(); for (let k = 0; k < 74; k += 6) { g.moveTo(x + 146 + k, y + 88); g.lineTo(x + 146 + k, y + 122); } g.stroke(); px(g, '#4b4640', x + 144, y + 86, 78, 2.6); } if (r.chance(0.5)) { tile(g, 'sandstone', 150, r.pick(['#d9a37c', '#cbb490', '#b9b2a6']), x + 226, y + 2, 26, 121); px(K.h, '#c8c8c8', x + 226, y + 2, 26, 121); } slab(K, x, y + 121, 256, 6, r); if (r.chance(0.35)) ac(K, x + 100, y + 4, r); }
  weather(K, r, 0.45);
};
paint[L.ROOF] = (K, r) => { tile(K.g, 'grime', 420, '#fff'); lift(K.g, 1.5); tile(K.g, 'plaster', 260, '#d9cfbf', 0, 0, S, S, 0.62); weather(K, r, 1); };
paint[L.WALL] = (K, r) => {
  const { g, h } = K; wall(K, '#f0e9da'); const words = ['کرکٹ', 'بھائی لوگ کراچی', 'روشنی', 'دوستی', 'صفائی نصف ایمان']; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let f = 0; f < 4; f++) { slab(K, 0, f * B, S, 5, r); for (let k = 0; k < 4; k++) { px(g, 'rgba(0,0,0,.16)', k * B, f * B, 3, B); px(h, '#e0e0e0', k * B, f * B, 8, B); } for (let k = 0; k < 2; k++) if (r.chance(0.42) && f < 0) { g.save(); g.translate(k * 256 + r.range(80, 176), f * B + 66); g.rotate(r.range(-0.04, 0.04)); g.fillStyle = r.pick(['#27507e', '#8c2a22', '#2a2622', '#2c6040']); g.globalAlpha = 0.6; g.font = `800 ${r.int(30, 44)}px ${UR}`; g.fillText(r.pick(words), 0, 0, 210); g.restore(); } if (r.chance(0.6)) for (let q = r.int(1, 4), x = r.range(20, 400); q--;) { px(g, r.pick(['#d8d2c4', '#c9b06a', '#b9c6c9']), x, f * B + 48, 20, 28); px(g, 'rgba(40,40,60,.45)', x + 3, f * B + 53, 14, 8); x += 23; } }
  weather(K, r, 1.6);
};
paint[L.METAL] = (K, r) => { const { g, h } = K; px(g, '#ece9e4', 0, 0, S, S); for (let x = 0; x < S; x += 16) { px(g, 'rgba(0,0,0,.2)', x, 0, 6, S); px(g, 'rgba(255,255,255,.35)', x + 7, 0, 3, S); px(h, '#fff', x + 6, 0, 8, S); px(h, '#303030', x, 0, 5, S); } for (let i = 0; i < 70; i++) { const x = r() * S, y = r() * S, l = r.range(10, 90), q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, `rgba(122,62,28,${r.range(0.15, 0.5)})`); q.addColorStop(1, 'rgba(122,62,28,0)'); g.fillStyle = q; g.fillRect(x, y, r.range(2, 12), l); } };
paint[L.KERB] = (K, r) => { for (let i = 0; i < 4; i++) px(K.g, i % 2 ? '#2a2825' : '#c79f2c', i * B, 0, B, S); multiply(K.g, 'grime', 300, 0.55); tile(K.g, 'plaster', 180, '#8f8577', 0, 0, S, S, 0.3); for (let i = 0; i < 40; i++) px(K.g, 'rgba(150,140,124,.8)', r() * S, r() * S, r.range(3, 26), r.range(2, 12)); for (let i = 0; i < 4; i++) px(K.h, '#404040', i * B - 1, 0, 3, S); };
paint[L.PAVER] = (K) => { tile(K.g, 'pavers', 256, '#fff4e4'); lift(K.g, 0.9); };
paint[L.ADS] = (K) => { const { g, m } = K;
  const ad = (x, y, bg, fn) => { g.save(); g.beginPath(); g.rect(x, y, 512, 128); g.clip(); g.translate(x, y); g.fillStyle = bg; g.fillRect(0, 0, 512, 128); fn(); g.restore(); };
  g.textAlign = 'center'; g.textBaseline = 'middle'; m.fillStyle = '#808080'; m.fillRect(0, 0, S, S);
  ad(0, 0, '#0c6b58', () => { g.fillStyle = '#f5b82e'; g.beginPath(); g.arc(80, 64, 46, 0, 7); g.fill(); g.fillStyle = '#7b2f12'; g.fillRect(56, 48, 44, 34); g.strokeStyle = '#7b2f12'; g.lineWidth = 6; g.beginPath(); g.arc(104, 62, 10, 0, 7); g.stroke(); g.fillStyle = '#fff6dc'; g.font = `400 54px ${DISPLAY}`; g.fillText('ایک کپ چائے؟', 310, 50); g.font = `700 24px ${UR}`; g.fillText('One more cup of chai', 310, 100); });
  ad(0, 128, '#c22a1c', () => { g.fillStyle = '#ffd34d'; g.font = `400 72px ${DISPLAY}`; g.fillText('بھائی لوگ کراچی', 256, 50); g.fillStyle = '#fff'; g.font = `700 24px ${UR}`; g.fillText('City of Lights', 256, 106); });
  ad(0, 256, '#f3d9a4', () => { g.fillStyle = '#1b5e8c'; g.fillRect(0, 86, 512, 42); g.fillStyle = '#e4572e'; g.beginPath(); g.arc(420, 84, 38, Math.PI, 0); g.fill(); g.fillStyle = '#1b3a4b'; g.font = `400 48px ${DISPLAY}`; g.fillText('Sundays at Sea View', 210, 46); });
  ad(0, 384, '#174a86', () => { g.fillStyle = '#fff'; g.font = `400 50px ${DISPLAY}`; g.fillText('شہر کو صاف رکھیں', 256, 46); g.fillStyle = '#a5e06a'; g.font = `700 26px ${UR}`; g.fillText('Keep your city clean', 256, 98); });
};
paint[L.MARBLE] = (K, r) => { const { g, h } = K; px(g, '#f7f5f0', 0, 0, S, S); tile(g, 'plaster', 500, '#fffdf8', 0, 0, S, S, 0.35); for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(120,122,126,${r.range(0.04, 0.2)})`; g.lineWidth = r.range(0.4, 1.6); g.beginPath(); let x = r() * S, y = r() * S; g.moveTo(x, y); for (let k = 0; k < 10; k++) { x += r.range(-26, 34); y += r.range(-14, 30); g.lineTo(x, y); } g.stroke(); } for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if (r.chance(0.4)) px(g, `rgba(${r.pick(['120,112,100', '255,255,255', '150,150,156'])},.07)`, i * 64, j * 64, 64, 64); for (let i = 0; i < S; i += 64) { px(g, 'rgba(90,86,80,.35)', i, 0, 1, S); px(g, 'rgba(90,86,80,.35)', 0, i, S, 1); px(h, '#404040', i, 0, 1.5, S); px(h, '#404040', 0, i, S, 1.5); } };
paint[L.GREEN] = (K) => { tile(K.g, 'lawn', 256, '#fff'); lift(K.g, 1.1); };
paint[L.STONE] = (K, r) => { tile(K.g, 'sandstone', 256, '#fff8ea'); lift(K.g, 1.0); weather(K, r, 0.5); };

paint[L.TILE] = (K, r) => { const { g } = K; px(g, '#20418f', 0, 0, S, S); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const u = x * 64 + 32, v = y * 64 + 32; g.strokeStyle = 'rgba(236,240,246,.85)'; g.lineWidth = 2.2; for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; g.beginPath(); g.moveTo(u, v); g.quadraticCurveTo(u + Math.cos(a) * 14, v + Math.sin(a) * 14, u + Math.cos(a + 0.8) * 25, v + Math.sin(a + 0.8) * 25); g.stroke(); } g.fillStyle = '#d9b650'; g.beginPath(); g.arc(u, v, 4.5, 0, 7); g.fill(); g.fillStyle = '#3f9fb8'; g.beginPath(); g.arc(u + 32, v + 32, 6, 0, 7); g.fill(); } g.fillStyle = 'rgba(255,255,255,.95)'; g.textAlign = 'center'; for (let i = 0; i < 4; i++) { px(g, '#1a3576', 0, i * 128 + 44, S, 40); g.fillStyle = '#f4f2e8'; g.font = `400 34px ${DISPLAY}`; g.fillText('عبداللہ شاہ غازی', 256, i * 128 + 75); } px(K.h, '#808080', 0, 0, S, S); for (let i = 0; i <= 16; i++) { px(K.h, '#505050', i * 32, 0, 1.5, S); px(K.h, '#505050', 0, i * 32, S, 1.5); } };

/** Colour (alpha = window/sign mask) and normal arrays for every facade layer. */
export async function cityTextureArray(tick = () => {}) {
  const n = 20, data = new Uint8Array(TS * TS * 4 * n), nor = new Uint8Array(NS * NS * 4 * n), k = TS / S;
  const [c, g] = makeCanvas(TS, TS), [, m] = makeCanvas(TS, TS), [hc, h] = makeCanvas(TS, TS), [, nul] = makeCanvas(8, 8), [, hs] = makeCanvas(NS, NS);
  for (let l = 0; l < n; l++) {
    for (const x of [g, m, h]) { x.reset(); x.scale(k, k); } px(m, '#000', 0, 0, S, S); px(h, '#808080', 0, 0, S, S); paint[l]?.({ g, m, h, nul }, makeRng(100 + l * 7));
    const a = g.getImageData(0, 0, TS, TS).data, b = m.getImageData(0, 0, TS, TS).data, o = l * TS * TS * 4; data.set(a, o); for (let i = 0; i < TS * TS; i++) data[o + i * 4 + 3] = b[i * 4];
    const ph = { [L.PAVER]: ['pavers-n', 256], [L.STONE]: ['sandstone-n', 256] }[l], q = l * NS * NS * 4; hs.reset();
    if (ph) { const p = hs.createPattern(photo[ph[0]], 'repeat'), e = ph[1] / photo[ph[0]].width; p.setTransform(new DOMMatrix([e, 0, 0, e, 0, 0])); hs.fillStyle = p; hs.fillRect(0, 0, NS, NS); nor.set(hs.getImageData(0, 0, NS, NS).data, q); } else {
      hs.imageSmoothingQuality = 'high'; hs.drawImage(hc, 0, 0, NS, NS); const H = hs.getImageData(0, 0, NS, NS).data;
      for (let y = 0; y < NS; y++) for (let x = 0; x < NS; x++) { const at = (u, v) => H[(((v + NS) % NS) * NS + ((u + NS) % NS)) * 4], dx = (at(x - 1, y) - at(x + 1, y)) / 90, dy = (at(x, y + 1) - at(x, y - 1)) / 90, e = 1 / Math.hypot(dx, dy, 1), i = q + (y * NS + x) * 4; nor[i] = 127.5 + dx * e * 127; nor[i + 1] = 127.5 + dy * e * 127; nor[i + 2] = 127.5 + e * 127; nor[i + 3] = 255; }
    }
    if (l % 5 === 4) await tick();
  }
  const arr = (d, s, srgb) => { const t = new THREE.DataArrayTexture(d, s, s, n); t.format = THREE.RGBAFormat; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = LOW ? 2 : 8; t.needsUpdate = true; return once(t); };
  return [arr(data, TS, true), arr(nor, NS, false)];
}

export function canvasTex(c, repeat = true, aniso = 8) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = LOW ? Math.min(4, aniso) : aniso;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return c.width >= 512 ? once(t) : t;
}

/* ------------------------------------------------------------- roads */
function asphalt(w, h, seed, metres, tint) {
  const [c, g] = makeCanvas(w, h), r = makeRng(seed), im = photo.asphalt, k = (4 * w) / metres / im.width; const p = g.createPattern(im, 'repeat'), f = Math.max(1, Math.round(h / (im.height * k))), ky = h / f / im.height; p.setTransform(new DOMMatrix([k, 0, 0, ky, 0, 0])); g.fillStyle = p; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'multiply'; g.fillStyle = tint; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
  const m = w / metres; // repairs, cracks and oil
  for (let i = 0; i < 7; i++) { const x = r() * w, y = r.range(0.05, 0.8) * h, a = r.range(1, 3.4) * m, b = r.range(1.2, 5) * m; g.fillStyle = `rgba(${r.pick(['24,23,22', '40,38,35', '120,112,100'])},${r.range(0.16, 0.4)})`; g.fillRect(x, y, a, b); g.strokeStyle = 'rgba(15,14,13,.45)'; g.lineWidth = 0.05 * m; g.strokeRect(x, y, a, b); }
  g.strokeStyle = 'rgba(14,13,12,.55)'; for (let i = 0; i < 12; i++) { g.lineWidth = r.range(0.015, 0.05) * m; g.beginPath(); let x = r() * w, y = r() * h * 0.8; g.moveTo(x, y); for (let q = 0; q < 26; q++) { x += r.range(-0.28, 0.28) * m; y += r.range(-0.05, 0.32) * m; g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, d = r.range(0.2, 1.1) * m, q = g.createRadialGradient(x, y, 0, x, y, d); q.addColorStop(0, `rgba(12,11,10,${r.range(0.15, 0.4)})`); q.addColorStop(1, 'rgba(12,11,10,0)'); g.fillStyle = q; g.fillRect(x - d, y - d, 2 * d, 2 * d); }
  return [c, g, r];
}
/** Paint a road line, then scuff it with bare asphalt. */
function line(g, r, x, w, h, col, dash = 0) { const n = dash || 1; for (let i = 0; i < n; i++) { const y = (i * h) / n, l = dash ? (h / n) * 0.42 : h; g.fillStyle = col; g.fillRect(x - w / 2, y, w, l); g.save(); g.beginPath(); g.rect(x - w / 2, y, w, l); g.clip(); for (let k = 0; k < l / 9; k++) { g.fillStyle = `rgba(62,58,52,${r.range(0.15, 0.8)})`; g.fillRect(x - w / 2 + r() * w, y + r() * l, r.range(1, w * 0.6), r.range(1, 9)); } g.restore(); } }
const dust = (g, x, w, h, a) => { const q = g.createLinearGradient(x, 0, x + w, 0), L_ = w > 0; q.addColorStop(L_ ? 0 : 0, `rgba(168,146,114,${a})`); q.addColorStop(1, 'rgba(168,146,114,0)'); g.fillStyle = q; g.fillRect(Math.min(x, x + w), 0, Math.abs(w), h); };
/** Alpha atlas for road damage and stains: 4 x 4 cells. Row 0 potholes, 1 cracks and patches, 2 gutka spit, 3 wall splashes. */
export function gritAtlas() {
  const N = LOW ? 1024 : 2048, Q = N / 4, [c, g] = makeCanvas(N, N), [, h] = makeCanvas(N, N), r = makeRng(303); h.fillStyle = '#808080'; h.fillRect(0, 0, N, N);
  const blob = (rad, jag, n = 40) => { const p = []; const f = Array.from({ length: 5 }, () => [r.range(0, 6.3), r.int(2, 9), r.range(0.3, 1)]); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, k = f.reduce((s, [o, m, w]) => s + (Math.sin(a * m + o) * w) / m, 0); p.push([Math.cos(a) * rad * (1 + k * jag), Math.sin(a) * rad * (1 + k * jag) * 0.86]); } return p; }, path = (x, p) => { x.beginPath(); p.forEach((q, i) => (i ? x.lineTo(...q) : x.moveTo(...q))); x.closePath(); };
  const cell = (cx, cy, f) => { for (const x of [g, h]) { x.save(); x.beginPath(); x.rect(cx * Q, cy * Q, Q, Q); x.clip(); x.translate((cx + 0.5) * Q, (cy + 0.5) * Q); x.scale(Q / 200, Q / 200); } f(cx); for (const x of [g, h]) x.restore(); };
  for (let i = 0; i < 4; i++) {
    cell(i, 0, () => { // khadda: crumbled rim, exposed gravel, dark drop on one side, sometimes muddy water
      const o = blob(i === 3 ? 74 : 68, 0.55), inn = o.map(([x, y]) => [x * 0.86 + r.range(-3, 3), y * 0.86 + r.range(-3, 3)]); g.save(); g.filter = 'blur(2px)'; path(g, o.map(([x, y]) => [x * 1.24, y * 1.24])); g.fillStyle = 'rgba(150,132,106,.62)'; g.fill(); g.filter = 'none'; path(g, o); g.fillStyle = '#4c443a'; g.fill(); g.clip(); { const im = photo.ground, p = g.createPattern(im, 'repeat'); p.setTransform(new DOMMatrix([0.12, 0, 0, 0.12, 0, 0])); g.globalAlpha = 0.9; g.fillStyle = p; g.fillRect(-100, -100, 200, 200); g.globalAlpha = 1; g.globalCompositeOperation = 'multiply'; const q = g.createRadialGradient(6, 8, 8, 0, 0, 84); q.addColorStop(0, '#b3a48c'); q.addColorStop(0.7, '#8d7f6c'); q.addColorStop(1, '#3a332b'); g.fillStyle = q; g.fillRect(-100, -100, 200, 200); g.globalCompositeOperation = 'source-over'; }
      if (i === 1 || i === 3) { path(g, blob(44, 0.5).map(([x, y]) => [x + 6, y + 8])); g.fillStyle = 'rgba(92,78,58,.94)'; g.fill(); g.strokeStyle = 'rgba(176,160,130,.5)'; g.lineWidth = 2; g.stroke(); const q = g.createLinearGradient(-40, -30, 40, 40); q.addColorStop(0, 'rgba(200,210,216,.55)'); q.addColorStop(1, 'rgba(120,120,110,.08)'); g.fillStyle = q; g.fill(); }
      g.restore(); g.save(); path(g, o); g.clip(); g.lineWidth = 15; g.strokeStyle = 'rgba(12,10,8,.75)'; g.beginPath(); o.forEach(([x, y], k) => { if (y < 10 || x < -20) k ? g.lineTo(x, y) : g.moveTo(x, y); else g.moveTo(x, y); }); g.stroke(); g.restore(); for (let k = 0; k < 46; k++) { const a = r() * 6.3, d = r.range(60, 96), s = r.range(1, 4); g.fillStyle = r.pick(['#7b7266', '#4a443c', '#9a8e7c']); g.fillRect(Math.cos(a) * d, Math.sin(a) * d * 0.86, s, s); }
      path(h, o.map(([x, y]) => [x * 1.06, y * 1.06])); h.fillStyle = '#a8a8a8'; h.fill(); path(h, o); h.fillStyle = '#303030'; h.fill(); path(h, inn); h.fillStyle = '#181818'; h.fill(); for (let k = 0; k < 160; k++) { const a = r() * 6.3, d = r() * 52; h.fillStyle = r.pick(['#404040', '#0c0c0c', '#585858']); h.beginPath(); h.arc(Math.cos(a) * d, Math.sin(a) * d, r.range(1, 5), 0, 7); h.fill(); } });
    cell(i, 1, () => { // alligator cracks, long cracks, a sunken patch
      const crack = (x, y, a, len, w, d) => { const pts = [[x, y]]; for (let k = 0; k < len; k++) { a += r.range(-0.5, 0.5); x += Math.cos(a) * 6; y += Math.sin(a) * 6; pts.push([x, y]); if (d && r.chance(0.2)) crack(x, y, a + r.pick([-1, 1]) * r.range(0.7, 1.4), len * 0.4, w * 0.7, d - 1); } for (const [X, col, k] of [[g, 'rgba(150,136,112,.2)', 2.6], [g, 'rgba(34,30,26,.72)', 0.62], [h, '#5c5c5c', 0.9]]) { X.strokeStyle = col; X.lineWidth = w * k; X.lineJoin = 'round'; X.beginPath(); pts.forEach((p, q) => (q ? X.lineTo(...p) : X.moveTo(...p))); X.stroke(); } };
      if (i === 0) for (let k = 0; k < 9; k++) crack(r.range(-60, 60), r.range(-60, 60), r() * 6.3, 16, 1.7, 2); else if (i === 1) { crack(-92, r.range(-20, 20), 0, 34, 2.6, 2); crack(-60, 40, -0.3, 20, 1.6, 1); } else if (i === 2) { const o = blob(80, 0.3); path(g, o); g.fillStyle = 'rgba(42,39,35,.72)'; g.fill(); path(h, o); h.fillStyle = '#6a6a6a'; h.fill(); for (let k = 0; k < 6; k++) crack(r.range(-70, 0), r.range(-60, 60), r.range(-0.6, 0.6), 16, 1.4, 1); } else { g.fillStyle = 'rgba(46,43,39,.82)'; g.fillRect(-84, -46, 168, 92); g.strokeStyle = 'rgba(16,14,12,.85)'; g.lineWidth = 3; g.strokeRect(-84, -46, 168, 92); h.fillStyle = '#9a9a9a'; h.fillRect(-84, -46, 168, 92); crack(-84, -46, 0.2, 12, 1.6, 1); } });
    const spit = (w) => { const cols = ['122,22,14', '146,34,18', '96,16,12']; const n = w ? 5 : 7; for (let k = 0; k < n; k++) { const a = r() * 6.3, d = k ? r.range(10, 46) : 0, s = k ? r.range(5, 18) : r.range(26, 36); g.fillStyle = `rgba(${r.pick(cols)},${r.range(0.6, 0.86)})`; path(g, blob(s, 0.9, 26).map(([x, y]) => [x + Math.cos(a) * d, y + Math.sin(a) * d])); g.fill(); } for (let k = 0; k < 80; k++) { const a = r() * 6.3, d = 30 + 62 * r() ** 1.6, s = r.range(0.8, 4); g.fillStyle = `rgba(${r.pick(cols)},${r.range(0.45, 0.85)})`; g.beginPath(); g.ellipse(Math.cos(a) * d, Math.sin(a) * d, s * r.range(1, 2.6), s, a, 0, 7); g.fill(); } if (w) for (let k = 0; k < 13; k++) { const x = r.range(-44, 44), l = r.range(18, 86), q = g.createLinearGradient(0, -10, 0, l); q.addColorStop(0, 'rgba(122,22,14,.8)'); q.addColorStop(1, 'rgba(122,22,14,.05)'); g.fillStyle = q; g.fillRect(x, -8 + r.range(-20, 10), r.range(1.6, 5), l); } };
    cell(i, 2, () => spit(false)); cell(i, 3, () => { for (let k = 0; k < 2 + i; k++) { g.save(); g.translate(r.range(-34, 34), r.range(-46, 6)); g.scale(0.5, 0.5); spit(true); g.restore(); } });
  }
  const t = alphaTex(c), n = 512, [, s2] = makeCanvas(n, n); s2.drawImage(h.canvas, 0, 0, n, n); const H = s2.getImageData(0, 0, n, n).data, o = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const at = (u, v) => H[(Math.min(n - 1, Math.max(0, v)) * n + Math.min(n - 1, Math.max(0, u))) * 4], dx = (at(x - 1, y) - at(x + 1, y)) / 60, dy = (at(x, y + 1) - at(x, y - 1)) / 60, e = 1 / Math.hypot(dx, dy, 1), q = ((n - 1 - y) * n + x) * 4; o[q] = 127.5 + dx * e * 127; o[q + 1] = 127.5 + dy * e * 127; o[q + 2] = 127.5 + e * 127; o[q + 3] = 255; }
  const nt = new THREE.DataTexture(o, n, n); nt.generateMipmaps = true; nt.minFilter = THREE.LinearMipmapLinearFilter; nt.magFilter = THREE.LinearFilter; nt.needsUpdate = true; return [t, nt];
}
/** Loose dust: dry earth fading out in ragged tongues. */
export function dustTexture() {
  const n = 512, [c, g] = makeCanvas(n, n), r = makeRng(88), [a, h] = makeCanvas(n, n); g.fillStyle = g.createPattern(photo.sand, 'repeat'); g.save(); g.scale(0.5, 0.5); g.fillRect(0, 0, n * 2, n * 2); g.restore(); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#e6cfa4'; g.fillRect(0, 0, n, n); for (let i = 0; i < 260; i++) { const x = n / 2 + (r() - 0.5) * n * 0.78, y = n / 2 + (r() - 0.5) * n * 0.78, d = Math.hypot(x - n / 2, y - n / 2) / (n / 2), R = r.range(18, 74) * (1 - d * 0.6); if (d > 0.82) continue; const q = h.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, `rgba(255,255,255,${0.3 * (1 - d)})`); q.addColorStop(1, 'rgba(255,255,255,0)'); h.fillStyle = q; h.fillRect(x - R, y - R, R * 2, R * 2); } g.globalCompositeOperation = 'destination-in'; g.drawImage(a, 0, 0); return alphaTex(c);
}
/** Road strip textures: u runs across the full width, v covers 24 m of length. `rough` = bleached, dusty and nearly unmarked. */
export function roadTextures(rough = false) {
  const Q = LOW ? 0.5 : 1, WD = 1024 * Q, H = 1024 * Q, white = rough ? 'rgba(206,200,184,.3)' : 'rgba(226,223,212,.92)', yel = rough ? 'rgba(190,156,80,.32)' : 'rgba(214,166,48,.92)', T = rough ? ['#f2e2c8', '#f4e6cf', '#f6e8d2', '#f2e2c8'] : ['#d2d2d2', '#d8d8d6', '#eae6e0', '#d2d2d2'], bleach = (g, w) => { if (!rough) return; g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = 'rgba(96,84,66,.42)'; g.fillRect(0, 0, w, H); g.restore(); };
  const [mj, a, ra] = asphalt(WD, H, rough ? 51 : 11, 25, T[0]); bleach(a, WD); { const m = WD / 25, X = (l) => WD / 2 + l * m; for (const s of [-1, 1]) { for (const l of [4.1, 8.0]) for (const o of [-0.8, 0.8]) { const q = a.createLinearGradient(X(s * l + o) - 0.5 * m, 0, X(s * l + o) + 0.5 * m, 0); q.addColorStop(0, 'rgba(20,18,16,0)'); q.addColorStop(0.5, 'rgba(20,18,16,.26)'); q.addColorStop(1, 'rgba(20,18,16,0)'); a.fillStyle = q; a.fillRect(X(s * l + o) - 0.5 * m, 0, m, H); } line(a, ra, X(s * 1.95), 0.14 * m, H, yel); line(a, ra, X(s * 6.05), 0.14 * m, H, white, 3); line(a, ra, X(s * 10.1), 0.14 * m, H, yel); dust(a, s > 0 ? WD : 0, -s * 2.2 * m, H, 0.75); dust(a, X(s * 1.4), s * 0.7 * m, H, 0.5); } }
  const [sc, b, rb] = asphalt(WD / 2, H, rough ? 52 : 12, 14, T[1]); bleach(b, WD / 2); { const m = WD / 2 / 14, X = (l) => WD / 4 + l * m; line(b, rb, X(0), 0.13 * m, H, white, 3); for (const s of [-1, 1]) { line(b, rb, X(s * 6.1), 0.12 * m, H, yel); dust(b, s > 0 ? WD / 2 : 0, -s * 1.7 * m, H, 0.8); } }
  const [mn, d] = asphalt(WD / 2, H, rough ? 53 : 13, 7, T[2]); bleach(d, WD / 2); dust(d, 0, WD * 0.12, H, 0.95); dust(d, WD / 2, -WD * 0.12, H, 0.95);
  const [pl, pg] = asphalt(WD, H, rough ? 54 : 14, 24, T[3]); bleach(pg, WD);
  return { major: canvasTex(mj, true, 16), second: canvasTex(sc, true, 16), minor: canvasTex(mn, true, 16), plain: canvasTex(pl, true, 16) };
}

/* ------------------------------------------------------------- foliage cards */
export function leafTexture() { // a spray of neem leaves
  const n = LOW ? 256 : 512, [c, g] = makeCanvas(n, n), r = makeRng(77), k = n / 256; g.scale(k, k); g.translate(128, 246); g.lineCap = 'round';
  const leaf = (x, y, a, l, col) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.24, -l * 0.45, 0, -l); g.quadraticCurveTo(-l * 0.2, -l * 0.45, 0, 0); g.fill(); g.strokeStyle = 'rgba(210,220,150,.35)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -l * 0.9); g.stroke(); g.restore(); };
  const twig = (x, y, a, len, d) => { const n2 = Math.round(len / 7); g.strokeStyle = '#4a3c28'; g.lineWidth = d ? 1 : 2.4; let u = x, v = y, t = a; for (let i = 0; i < n2; i++) { const nx = u + Math.sin(t) * 7, ny = v - Math.cos(t) * 7; g.beginPath(); g.moveTo(u, v); g.lineTo(nx, ny); g.stroke(); u = nx; v = ny; t += r.range(-0.12, 0.12); if (d === 0 && i > 3 && i % 2 === 0) twig(u, v, t + (i % 4 ? 1 : -1) * r.range(0.5, 1.05), len * r.range(0.32, 0.55) * (1 - i / n2 / 2), 1); if (d) for (const s of [-1, 1]) { const q = r.range(0.72, 1.2); leaf(u, v, t + s * r.range(0.7, 1.2), r.range(15, 24), `rgb(${88 * q},${112 * q},${50 * q})`); } } leaf(u, v, t, 22, '#7d9a45'); };
  twig(0, 0, 0, 224, 0); for (const s of [-1, 1]) { twig(0, -10, s * 0.62, 150, 0); twig(0, -30, s * 1.05, 105, 1); } return alphaTex(c);
}
export function frondTexture() { // one palm frond, stem along +v
  const n = LOW ? 256 : 512, [c, g] = makeCanvas(n / 2, n), r = makeRng(12), k = n / 512; g.scale(k, k); g.lineCap = 'round';
  for (let y = 500; y > 14; y -= 5) { const t = 1 - y / 500, l = 118 * Math.sin(Math.PI * (0.13 + t * 0.8)) ** 0.7; for (const s of [-1, 1]) { const q = r.range(0.7, 1.15), a = 0.5 + t * 0.55; g.strokeStyle = `rgb(${96 * q},${118 * q},${52 * q})`; g.lineWidth = r.range(3, 5.2); g.beginPath(); g.moveTo(128, y); g.quadraticCurveTo(128 + s * l * 0.6, y - l * 0.35 * a, 128 + s * l * r.range(0.9, 1.04), y - l * 0.12 * a + r.range(0, 16)); g.stroke(); } } g.strokeStyle = '#a19a58'; g.lineWidth = 5; g.beginPath(); g.moveTo(128, 512); g.lineTo(128, 16); g.stroke(); return alphaTex(c);
}
function alphaTex(c) { // bleed colour outward so mip levels do not darken at the edges
  const g = c.getContext('2d'), w = c.width, h = c.height, im = g.getImageData(0, 0, w, h), d = im.data; let sr = 0, sg = 0, sb = 0, n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { sr += d[i]; sg += d[i + 1]; sb += d[i + 2]; n++; }
  const out = new Uint8Array(d.length); for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; out[i] = d[i] * a + (sr / n) * (1 - a); out[i + 1] = d[i + 1] * a + (sg / n) * (1 - a); out[i + 2] = d[i + 2] * a + (sb / n) * (1 - a); out[i + 3] = d[i + 3]; }
  const flip = new Uint8Array(out.length); for (let y = 0; y < h; y++) flip.set(out.subarray(y * w * 4, (y + 1) * w * 4), (h - 1 - y) * w * 4); const t = new THREE.DataTexture(flip, w, h); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}

/** Tileable greyscale detail: r = fine grit, g = broad mottling, b = wind ripples. */
export function detailTexture() {
  const n = 512, [c, g] = makeCanvas(n, n), im = g.createImageData(n, n), d = im.data, r = makeRng(3);
  const tile = (f, x, y) => { const u = x / n, v = y / n; return (f(x, y) * (1 - u) + f(x - n, y) * u) * (1 - v) + (f(x, y - n) * (1 - u) + f(x - n, y - n) * u) * v; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const o = (y * n + x) * 4, a = tile((p, q) => fbm(p * 0.03 + 40, q * 0.03 + 40, 4), x, y);
    const w = Math.sin((y / n) * Math.PI * 2 * 22 + (tile((p, q) => noise2(p * 0.02 + 90, q * 0.02 + 90), x, y)) * 9);
    d[o] = clamp(128 + (r() - 0.5) * 130, 0, 255); d[o + 1] = clamp(128 + (a - 0.5) * 330, 0, 255); d[o + 2] = 128 + w * 90; d[o + 3] = 255;
  }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
