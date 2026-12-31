import * as THREE from 'three';
import { makeCanvas, makeRng, fbm, noise2, clamp, L } from '../util.js';

const S = 512, B = 128; // a facade layer is 4 bays x 4 floors
export const UR = '"Baloo Bhaijaan 2 Variable","Segoe UI",Tahoma,sans-serif';
export const DISPLAY = '"Lalezar","Baloo Bhaijaan 2 Variable",Impact,sans-serif';

const grey = (v, a = 1) => `rgba(${v},${v},${v},${a})`;

function grime(g, w, h, rng, amt = 1) {
  for (let i = 0; i < 70 * amt; i++) {
    const x = rng() * w, y = rng() * h, len = rng.range(20, 130), q = g.createLinearGradient(0, y, 0, y + len);
    q.addColorStop(0, `rgba(60,48,36,${0.09 * amt})`); q.addColorStop(1, 'rgba(60,48,36,0)');
    g.fillStyle = q; g.fillRect(x, y, rng.range(1, 7), len);
  }
  for (let i = 0; i < 900; i++) { g.fillStyle = rng.chance(0.5) ? 'rgba(0,0,0,.035)' : 'rgba(255,255,255,.05)'; g.fillRect(rng() * w, rng() * h, rng.range(1, 5), rng.range(1, 5)); }
}

// Each painter draws colour into g and, into m, a mask: white = window, grey = lit sign.
const paint = {};
paint[L.PLAIN] = (g, m, r) => { g.fillStyle = '#f4f2ee'; g.fillRect(0, 0, S, S); grime(g, S, S, r, 0.5); };

function windowBox(g, m, x, y, w, h, o = {}) {
  g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x - 3, y - 3, w + 6, h + 6);
  g.fillStyle = o.frame ?? '#d9d4c8'; g.fillRect(x - 2, y - 1, w + 5, h + 5);
  const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#141b21'); q.addColorStop(0.25, '#26323b'); q.addColorStop(1, '#3a4850');
  g.fillStyle = q; g.fillRect(x, y, w, h);
  m.fillStyle = '#fff'; m.fillRect(x + 2, y + 2, w - 4, h - 4);
  if (o.curtain) { g.fillStyle = o.curtain; g.fillRect(x, y, w * 0.28, h); g.fillRect(x + w * 0.76, y, w * 0.24, h); }
  g.fillStyle = o.frame ?? '#d9d4c8'; const n = o.panes ?? 2;
  for (let i = 1; i < n; i++) g.fillRect(x + (w * i) / n - 1.5, y, 3, h);
  if (o.bar) g.fillRect(x, y + h * 0.36, w, 3);
  if (o.grille) { g.strokeStyle = 'rgba(225,220,210,.55)'; g.lineWidth = 1.4; g.beginPath(); for (let i = 6; i < w; i += 8) { g.moveTo(x + i, y); g.lineTo(x + i, y + h); } for (let j = 10; j < h; j += 14) { g.moveTo(x, y + j); g.lineTo(x + w, y + j); } g.stroke(); }
}
const ac = (g, x, y) => { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + 3, y + 4, 32, 22); g.fillStyle = '#e2dfd6'; g.fillRect(x, y, 32, 21); g.fillStyle = '#6e6e69'; g.beginPath(); g.arc(x + 11, y + 10.5, 8, 0, 7); g.fill(); g.fillStyle = 'rgba(70,55,40,.3)'; g.fillRect(x + 6, y + 22, 4, 40); };

paint[L.SANDSTONE] = (g, m, r) => {
  g.fillStyle = '#efe4c9'; g.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 16) for (let x = (y / 16) % 2 ? -16 : 0; x < S; x += 32) { g.fillStyle = `rgba(110,80,40,${r() * 0.13})`; g.fillRect(x + 1, y + 1, 30, 14); }
  for (let f = 0; f < 4; f++) {
    g.fillStyle = 'rgba(255,248,228,.75)'; g.fillRect(0, f * B, S, 9); g.fillStyle = 'rgba(70,45,20,.4)'; g.fillRect(0, f * B + 9, S, 4);
    for (let b = 0; b < 4; b++) {
      const x = b * B + 38, y = f * B + 46, w = 52, h = 66, sh = r.pick(['#3f6b5d', '#7a4a2c', '#35607a', '#8a6b3c']);
      g.fillStyle = 'rgba(255,248,228,.85)'; g.beginPath(); g.arc(x + w / 2, y, w / 2 + 9, Math.PI, 0); g.lineTo(x + w + 9, y + h); g.lineTo(x - 9, y + h); g.fill();
      g.fillStyle = '#1d2327'; g.beginPath(); g.arc(x + w / 2, y, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.fill();
      m.fillStyle = '#fff'; m.fillRect(x + 4, y + 2, w - 8, h - 6);
      if (r.chance(0.72)) { g.fillStyle = sh; g.fillRect(x, y + 4, 15, h - 4); g.fillRect(x + w - 15, y + 4, 15, h - 4); m.fillStyle = '#000'; m.fillRect(x, y + 2, 15, h); m.fillRect(x + w - 15, y + 2, 15, h); g.fillStyle = 'rgba(0,0,0,.25)'; for (let k = 0; k < h - 8; k += 6) { g.fillRect(x + 1, y + 7 + k, 13, 2); g.fillRect(x + w - 14, y + 7 + k, 13, 2); } }
      if (r.chance(0.25)) ac(g, x + 10, y + h - 24);
    }
  }
  grime(g, S, S, r, 1.3);
};
paint[L.APARTMENT] = (g, m, r) => {
  g.fillStyle = '#f0ece3'; g.fillRect(0, 0, S, S);
  for (let f = 0; f < 4; f++) for (let b = 0; b < 4; b++) {
    const x = b * B, y = f * B;
    if (b % 2 === 0) { // recessed balcony
      g.fillStyle = '#77716a'; g.fillRect(x + 8, y + 10, 112, 104); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + 8, y + 10, 112, 24); g.fillRect(x + 8, y + 10, 12, 104);
      windowBox(g, m, x + 30, y + 34, 38, 74, { frame: '#a89f90', panes: 2 }); windowBox(g, m, x + 78, y + 42, 32, 34, { frame: '#a89f90' });
      if (r.chance(0.42)) { let q = x + 16; while (q < x + 108) { const w = r.range(9, 18); g.fillStyle = r.pick(['#a8584c', '#e8e4da', '#5d8285', '#c9a562', '#d9d3c4', '#6d83a0', '#c4a08c', '#f1eee6']); g.fillRect(q, y + 58, w, r.range(16, 30)); q += w + 3; } }
      g.fillStyle = '#ddd6c8'; g.fillRect(x + 4, y + 84, 120, 34); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x + 4, y + 118, 120, 6);
      g.fillStyle = 'rgba(80,70,60,.4)'; for (let k = 10; k < 116; k += 9) g.fillRect(x + k, y + 88, 3, 26);
    } else {
      windowBox(g, m, x + 28, y + 36, 70, 52, { frame: '#cfc8ba', panes: 3, grille: r.chance(0.6), curtain: r.chance(0.4) ? r.pick(['#b7886a', '#8aa3a0', '#c9b58a']) : null });
      g.fillStyle = '#d8d1c3'; g.fillRect(x + 20, y + 25, 88, 8); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + 20, y + 33, 88, 5);
      if (r.chance(0.55)) ac(g, x + 48, y + 93);
    }
    g.fillStyle = 'rgba(90,75,60,.22)'; g.fillRect(x, y + 125, B, 3);
  }
  g.fillStyle = 'rgba(100,90,80,.6)'; g.fillRect(253, 0, 5, S); g.fillRect(502, 0, 4, S);
  grime(g, S, S, r, 1.6);
};
paint[L.PLASTER] = (g, m, r) => {
  g.fillStyle = '#f1ece2'; g.fillRect(0, 0, S, S);
  for (let f = 0; f < 4; f++) {
    for (let b = 0; b < 4; b++) {
      const x = b * B, y = f * B;
      if (r.chance(0.1)) continue;
      windowBox(g, m, x + 34, y + 40, 58, 54, { frame: r.pick(['#7c6a52', '#e9e4d8', '#5b7a70']), grille: true, panes: 2 });
      g.fillStyle = '#e0d9cb'; g.fillRect(x + 24, y + 27, 78, 8); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x + 24, y + 35, 78, 6);
      if (r.chance(0.35)) ac(g, x + 62, y + 98);
    }
    g.fillStyle = 'rgba(60,50,40,.18)'; g.fillRect(0, f * B + 124, S, 4);
  }
  for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(120,110,100,.35)'; g.fillRect(r() * S, 0, 5, S); }
  for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(150,130,108,${r.range(0.12, 0.3)})`; g.beginPath(); g.ellipse(r() * S, r() * S, r.range(12, 40), r.range(8, 26), r() * 3, 0, 7); g.fill(); }
  grime(g, S, S, r, 2);
};
paint[L.RIBBON] = (g, m, r) => {
  g.fillStyle = '#e9e5dc'; g.fillRect(0, 0, S, S);
  for (let f = 0; f < 4; f++) {
    const y = f * B; g.fillStyle = '#1f2c35'; g.fillRect(0, y + 32, S, 62); m.fillStyle = '#fff';
    for (let b = 0; b < 8; b++) { const t = r.range(0, 0.22); g.fillStyle = `rgba(150,185,200,${t})`; g.fillRect(b * 64 + 2, y + 34, 60, 58); m.fillRect(b * 64 + 5, y + 36, 54, 54); g.fillStyle = '#b8b2a5'; g.fillRect(b * 64, y + 32, 3, 62); if (r.chance(0.3)) { g.fillStyle = 'rgba(226,218,198,.7)'; g.fillRect(b * 64 + 3, y + 34, 60, r.range(10, 36)); } }
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, y + 32, S, 7); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(0, y + 94, S, 3);
  }
  grime(g, S, S, r, 0.8);
};
paint[L.GLASS] = (g, m, r) => {
  for (let f = 0; f < 8; f++) for (let b = 0; b < 8; b++) {
    const v = r.range(0.8, 1.15); g.fillStyle = `rgb(${62 * v},${96 * v},${112 * v})`; g.fillRect(b * 64, f * 64, 64, 64);
    m.fillStyle = '#fff'; m.fillRect(b * 64 + 3, f * 64 + 3, 58, 58);
  }
  g.fillStyle = '#c3cbcd'; for (let i = 0; i <= 8; i++) { g.fillRect(i * 64 - 1, 0, 3, S); g.fillRect(0, i * 64 - 2, S, i % 2 ? 3 : 7); }
};
paint[L.FINS] = (g, m, r) => {
  g.fillStyle = '#4b5358'; g.fillRect(0, 0, S, S);
  for (let f = 0; f < 4; f++) for (let b = 0; b < 8; b++) { g.fillStyle = '#26333b'; g.fillRect(b * 64 + 18, f * B + 20, 40, 88); m.fillStyle = '#fff'; m.fillRect(b * 64 + 21, f * B + 24, 34, 80); if (r.chance(0.35)) { g.fillStyle = 'rgba(220,210,190,.5)'; g.fillRect(b * 64 + 19, f * B + 22, 38, r.range(12, 44)); } }
  for (let b = 0; b < 8; b++) { g.fillStyle = '#efebe2'; g.fillRect(b * 64, 0, 15, S); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(b * 64 + 15, 0, 5, S); }
  g.fillStyle = 'rgba(235,230,220,.6)'; for (let f = 0; f < 4; f++) g.fillRect(0, f * B + 112, S, 12);
  grime(g, S, S, r, 0.6);
};
const SHOPS = [
  ['Burns Road Nihari', 'نہاری', '#b3261e', '#ffe9a8'], ['Medical Store', 'میڈیکل اسٹور', '#0f7a4a', '#fff'], ['Mobile Centre', 'موبائل', '#1e4fa3', '#fff'], ['Chai Dhaba', 'چائے', '#e0a11b', '#5a1410'],
  ['Biryani House', 'بریانی ہاؤس', '#7a1020', '#ffd55a'], ['Book Centre', 'کتابیں', '#24415f', '#f6e7c4'], ['Cloth House', 'کپڑا', '#8b2a6b', '#fff'], ['Fresh Juice', 'جوس', '#e2611c', '#fff7d6'],
  ['Tailors', 'درزی', '#2d2a26', '#e9c46a'], ['Bakery & Sweets', 'مٹھائی', '#c2185b', '#fff4cf'], ['Auto Parts', 'آٹو پارٹس', '#3a3f45', '#ffcf33'], ['Kabab Corner', 'کباب', '#9c2a12', '#ffe082'],
  ['General Store', 'جنرل اسٹور', '#14716f', '#fff'], ['Paan Shop', 'پان', '#256b2c', '#ffe57a'], ['Hardware', 'ہارڈویئر', '#5a4630', '#fff'], ['Hair Salon', 'سیلون', '#111827', '#7fe3d4'],
  ['Milk Shop', 'دودھ دہی', '#0b5fa5', '#fff'], ['Electronics', 'الیکٹرونکس', '#c62828', '#fff'], ['Dry Fruit', 'خشک میوہ', '#6b3e14', '#ffe3a1'], ['Shoe House', 'جوتے', '#374151', '#fcd34d'],
  ['Tyre Works', 'ٹائر', '#1f2937', '#f87171'], ['Bun Kabab', 'بن کباب', '#d4380d', '#fff3c4'], ['Flower Shop', 'پھول', '#be185d', '#fff'], ['Fish Fry', 'مچھلی', '#0e7490', '#fef3c7'],
  ['Paint Store', 'رنگ', '#5b21b6', '#fff'], ['Lassi House', 'لسی', '#f59e0b', '#7c2d12'], ['Watch Repair', 'گھڑی', '#334155', '#fff'], ['Kitchen Mart', 'برتن', '#0f766e', '#fef08a'],
  ['Pharmacy', 'فارمیسی', '#15803d', '#fff'], ['Ice Cream', 'آئس کریم', '#db2777', '#fff'], ['Halwa Puri', 'حلوہ پوری', '#b45309', '#fff7ed'], ['Photo Studio', 'فوٹو', '#1d4ed8', '#fde047'],
];
const shops = (off) => (g, m, r) => {
  for (let f = 0; f < 4; f++) for (let b = 0; b < 4; b++) {
    const [en, ur, bg, fg] = SHOPS[off + f * 4 + b], x = b * B, y = f * B;
    g.fillStyle = '#cfc6b6'; g.fillRect(x, y, B, B); g.fillStyle = '#1b1713'; g.fillRect(x + 6, y + 44, 116, 80);
    const open = r.chance(0.78);
    if (open) {
      const q = g.createLinearGradient(0, y + 44, 0, y + 124); q.addColorStop(0, '#fff0c4'); q.addColorStop(0.3, '#a98a58'); q.addColorStop(1, '#3d2f1f'); g.fillStyle = q; g.fillRect(x + 8, y + 46, 112, 76);
      for (let s = 0; s < 3; s++) { let k = x + 10; while (k < x + 114) { const w = r.range(4, 11); g.fillStyle = r.pick(['#9c4a3c', '#c9a550', '#58808e', '#e8e2d2', '#5d8a68', '#b98a6a', '#c07a48']); g.fillRect(k, y + 54 + s * 18, w - 1, 13); k += w; } g.fillStyle = 'rgba(40,25,10,.7)'; g.fillRect(x + 8, y + 67 + s * 18, 112, 3); }
      g.fillStyle = '#6b5134'; g.fillRect(x + 10, y + 104, 78, 20); m.fillStyle = '#808080'; m.fillRect(x + 10, y + 46, 108, 58);
    } else { g.fillStyle = '#8c9296'; g.fillRect(x + 8, y + 46, 112, 78); g.fillStyle = 'rgba(0,0,0,.25)'; for (let k = 0; k < 78; k += 5) g.fillRect(x + 8, y + 46 + k, 112, 2); }
    g.fillStyle = bg; g.fillRect(x + 2, y + 4, 124, 38); g.strokeStyle = fg; g.lineWidth = 1.5; g.strokeRect(x + 5, y + 7, 118, 32);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `700 17px ${UR}`; g.fillText(ur, x + 64, y + 18, 108); g.font = `700 11px ${UR}`; g.fillText(en, x + 64, y + 33, 108);
    m.fillStyle = '#808080'; m.fillRect(x + 4, y + 6, 120, 34);
  }
};
paint[L.SHOPS_A] = shops(0); paint[L.SHOPS_B] = shops(16);
paint[L.HOUSE] = (g, m, r) => {
  g.fillStyle = '#f6f3ec'; g.fillRect(0, 0, S, S);
  for (let f = 0; f < 4; f++) for (let b = 0; b < 4; b += 2) {
    const x = b * B, y = f * B, wide = r.chance(0.6);
    if (wide) windowBox(g, m, x + 40, y + 34, 170, 66, { frame: '#3b3430', panes: 4 }); else { windowBox(g, m, x + 34, y + 38, 54, 58, { frame: '#5a4a3c' }); windowBox(g, m, x + 160, y + 24, 46, 98, { frame: '#5a4a3c', panes: 2, bar: true }); }
    if (r.chance(0.5)) { g.fillStyle = '#a5633f'; g.fillRect(x + 224, y + 4, 26, 120); g.fillStyle = 'rgba(0,0,0,.18)'; for (let k = 0; k < 120; k += 8) g.fillRect(x + 224, y + 4 + k, 26, 1.5); }
    g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x, y + 122, 256, 6);
  }
  grime(g, S, S, r, 0.4);
};
paint[L.ROOF] = (g, m, r) => { g.fillStyle = '#c9c0b2'; g.fillRect(0, 0, S, S); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${r.pick(['90,80,70', '235,228,214', '120,100,80'])},.14)`; g.beginPath(); g.ellipse(r() * S, r() * S, r.range(20, 90), r.range(14, 60), r() * 3, 0, 7); g.fill(); } grime(g, S, S, r, 1); };
paint[L.WALL] = (g, m, r) => {
  g.fillStyle = '#e6dfd0'; g.fillRect(0, 0, S, S); grime(g, S, S, r, 2.2);
  const words = ['پتنگ', 'کرکٹ', 'چلو کراچی', 'زندہ باد', 'روشنی', 'دوستی'];
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let f = 0; f < 4; f++) { g.fillStyle = 'rgba(70,55,40,.35)'; g.fillRect(0, f * B + 118, S, 10); for (let k = 0; k < 2; k++) if (r.chance(0.62)) { g.save(); g.translate(k * 256 + r.range(80, 180), f * B + 66); g.rotate(r.range(-0.05, 0.05)); g.fillStyle = r.pick(['#1d5c9c', '#b32018', '#1b1b1b', '#1d7a45']); g.globalAlpha = 0.72; g.font = `800 ${r.int(38, 56)}px ${UR}`; g.fillText(r.pick(words), 0, 0); g.restore(); } }
};
paint[L.METAL] = (g, m, r) => { g.fillStyle = '#ece9e4'; g.fillRect(0, 0, S, S); for (let x = 0; x < S; x += 16) { g.fillStyle = 'rgba(0,0,0,.24)'; g.fillRect(x, 0, 6, S); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x + 7, 0, 3, S); } for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(130,66,28,${r.range(0.1, 0.35)})`; g.fillRect(r() * S, r() * S, r.range(3, 16), r.range(10, 80)); } };
paint[L.KERB] = (g) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#1c1b19' : '#e9b91c'; g.fillRect(i * B, 0, B, S); } g.fillStyle = 'rgba(120,105,85,.3)'; g.fillRect(0, 0, S, S); };
paint[L.PAVER] = (g, m, r) => { g.fillStyle = '#a79e92'; g.fillRect(0, 0, S, S); for (let y = 0; y < S; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < S; x += 64) { const v = r.int(140, 182); g.fillStyle = `rgb(${v + 8},${v - 2},${v - 14})`; if (r.chance(0.16)) g.fillStyle = '#a9705a'; g.fillRect(x + 1.5, y + 1.5, 61, 29); } grime(g, S, S, r, 1); };
paint[L.ADS] = (g, m) => {
  const ad = (x, y, bg, fn) => { g.save(); g.beginPath(); g.rect(x, y, 512, 128); g.clip(); g.translate(x, y); g.fillStyle = bg; g.fillRect(0, 0, 512, 128); fn(); g.restore(); };
  g.textAlign = 'center'; g.textBaseline = 'middle'; m.fillStyle = '#808080'; m.fillRect(0, 0, S, S);
  ad(0, 0, '#0c6b58', () => { g.fillStyle = '#f5b82e'; g.beginPath(); g.arc(80, 64, 46, 0, 7); g.fill(); g.fillStyle = '#7b2f12'; g.fillRect(56, 48, 44, 34); g.strokeStyle = '#7b2f12'; g.lineWidth = 6; g.beginPath(); g.arc(104, 62, 10, 0, 7); g.stroke(); g.fillStyle = '#fff6dc'; g.font = `400 54px ${DISPLAY}`; g.fillText('ایک کپ چائے؟', 310, 50); g.font = `700 24px ${UR}`; g.fillText('One more cup of chai', 310, 100); });
  ad(0, 128, '#c22a1c', () => { g.fillStyle = '#ffd34d'; g.font = `400 72px ${DISPLAY}`; g.fillText('چلو کراچی', 256, 50); g.fillStyle = '#fff'; g.font = `700 24px ${UR}`; g.fillText('City of Lights', 256, 106); });
  ad(0, 256, '#f3d9a4', () => { g.fillStyle = '#1b5e8c'; g.fillRect(0, 86, 512, 42); g.fillStyle = '#e4572e'; g.beginPath(); g.arc(420, 84, 38, Math.PI, 0); g.fill(); g.fillStyle = '#1b3a4b'; g.font = `400 48px ${DISPLAY}`; g.fillText('Sundays at Sea View', 210, 46); });
  ad(0, 384, '#174a86', () => { g.fillStyle = '#fff'; g.font = `400 50px ${DISPLAY}`; g.fillText('شہر کو صاف رکھیں', 256, 46); g.fillStyle = '#a5e06a'; g.font = `700 26px ${UR}`; g.fillText('Keep your city clean', 256, 98); });
};
paint[L.MARBLE] = (g, m, r) => { g.fillStyle = '#fbfaf7'; g.fillRect(0, 0, S, S); g.lineWidth = 1; for (let i = 0; i < 46; i++) { g.strokeStyle = `rgba(130,135,140,${r.range(0.05, 0.2)})`; g.beginPath(); let x = r() * S, y = r() * S; g.moveTo(x, y); for (let k = 0; k < 9; k++) { x += r.range(-26, 34); y += r.range(-14, 30); g.lineTo(x, y); } g.stroke(); } g.strokeStyle = 'rgba(90,90,90,.2)'; for (let i = 0; i < S; i += 64) { g.strokeRect(i, -1, 64, S + 2); g.strokeRect(-1, i, S + 2, 64); } };
paint[L.GREEN] = (g, m, r) => { g.fillStyle = '#d9e2c4'; g.fillRect(0, 0, S, S); for (let i = 0; i < 9000; i++) { g.fillStyle = r.pick(['rgba(60,80,30,.22)', 'rgba(255,255,220,.25)', 'rgba(30,50,20,.22)']); g.fillRect(r() * S, r() * S, 2, r.range(2, 8)); } };

paint[L.STONE] = (g, m, r) => { g.fillStyle = '#e8e2d6'; g.fillRect(0, 0, S, S); for (let y = 0; y < S; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < S; x += 64) { const v = r.int(212, 252); g.fillStyle = `rgb(${v},${v - 4},${v - 10})`; g.fillRect(x + 1.5, y + 1.5, 61, 29); g.fillStyle = 'rgba(80,55,30,.12)'; g.fillRect(x + 1.5, y + 27, 61, 3.5); } grime(g, S, S, r, 1.1); };

export function cityTextureArray() {
  const n = 19, data = new Uint8Array(S * S * 4 * n), [c, g] = makeCanvas(S, S), [mc, m] = makeCanvas(S, S);
  for (let l = 0; l < n; l++) {
    g.reset(); m.reset(); m.fillStyle = '#000'; m.fillRect(0, 0, S, S);
    paint[l]?.(g, m, makeRng(100 + l * 7));
    const a = g.getImageData(0, 0, S, S).data, b = m.getImageData(0, 0, S, S).data, o = l * S * S * 4;
    data.set(a, o); for (let i = 0; i < S * S; i++) data[o + i * 4 + 3] = b[i * 4];
  }
  const t = new THREE.DataArrayTexture(data, S, S, n);
  t.format = THREE.RGBAFormat; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

export function canvasTex(c, repeat = true, aniso = 8) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

function asphalt(w, h, seed, base = 98) {
  const [c, g] = makeCanvas(w, h), im = g.createImageData(w, h), d = im.data, r = makeRng(seed);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    // blend across the seam so the texture tiles along the road
    const k = y / h, n = fbm(x * 0.012, y * 0.02, 3) * (1 - k) + fbm(x * 0.012, (y - h) * 0.02, 3) * k;
    const v = base + (n - 0.5) * 34 + (r() - 0.5) * 20, o = (y * w + x) * 4; d[o] = v * 1.05; d[o + 1] = v; d[o + 2] = v * 0.92; d[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  g.strokeStyle = 'rgba(20,18,16,.5)'; g.lineWidth = 1.6;
  for (let i = 0; i < 7; i++) { g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let q = 0; q < 12; q++) { x += r.range(-22, 22); y += r.range(-4, 22); g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(34,32,30,${r.range(0.2, 0.5)})`; g.fillRect(r() * w, r() * h * 0.8, r.range(30, 120), r.range(20, 90)); }
  return [c, g, r];
}
/** Road strip textures: u runs across the full width, v covers 24 m of length. */
export function roadTextures() {
  const line = (g, x, w, h, col, dash) => { g.fillStyle = col; if (!dash) g.fillRect(x - w / 2, 0, w, h); else for (let y = 0; y < h; y += h / dash) g.fillRect(x - w / 2, y, w, h / dash * 0.42); };
  const [mj, a] = asphalt(1024, 1024, 11); { const m = 1024 / 25, X = (l) => 512 + l * m;
    for (const s of [-1, 1]) { a.fillStyle = 'rgba(28,26,24,.16)'; for (const l of [4.1, 8.0]) { a.fillRect(X(s * l) - 1.1 * m, 0, 0.6 * m, 1024); a.fillRect(X(s * l) + 0.5 * m, 0, 0.6 * m, 1024); }
      line(a, X(s * 1.95), 6, 1024, 'rgba(236,190,60,.85)'); line(a, X(s * 6.05), 6, 1024, 'rgba(232,230,222,.8)', 3); line(a, X(s * 10.1), 6, 1024, 'rgba(232,230,222,.7)');
      a.fillStyle = 'rgba(176,150,112,.5)'; a.fillRect(s > 0 ? X(11.5) : 0, 0, m, 1024); } }
  const [sc, b] = asphalt(512, 1024, 12, 102); { const m = 512 / 14; for (const s of [-1, 1]) { line(b, 256 + s * 4, 4, 1024, 'rgba(236,190,60,.8)'); line(b, 256 + s * 6.1 * m, 5, 1024, 'rgba(230,228,220,.45)'); b.fillStyle = 'rgba(176,150,112,.45)'; b.fillRect(s > 0 ? 512 - 0.7 * m : 0, 0, 0.7 * m, 1024); } }
  const [mn, d, r] = asphalt(512, 1024, 13, 112); { d.fillStyle = 'rgba(178,152,116,.55)'; d.fillRect(0, 0, 34, 1024); d.fillRect(478, 0, 34, 1024); for (let i = 0; i < 14; i++) { d.fillStyle = `rgba(150,128,98,${r.range(0.2, 0.5)})`; d.beginPath(); d.ellipse(r() * 512, r() * 1024, r.range(10, 50), r.range(10, 40), 0, 0, 7); d.fill(); } }
  const [pl] = asphalt(1024, 1024, 14, 97);
  return { major: canvasTex(mj, true, 16), second: canvasTex(sc, true, 16), minor: canvasTex(mn, true, 16), plain: canvasTex(pl, true, 16) };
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
