import { HALF, MAP_LABELS, LANDMARKS, geoX, geoZ } from '../city.js';
import { makeCanvas } from '../util.js';
import { beachness } from '../world/terrain.js';
import { UR } from '../world/textures.js';

const S = 2048, K = S / (HALF * 2), T = (v) => (v + HALF) * K;
export class CityMap {
  constructor(net, terrain, city) {
    const [c, g] = makeCanvas(S, S), im = g.createImageData(S, S), D = im.data;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const x = (i / S) * HALF * 2 - HALF, z = (j / S) * HALF * 2 - HALF, d = terrain.shore(x, z), o = (j * S + i) * 4; let q; if (d < 0) { const k = Math.min(1, -d / 90); q = [70 - 44 * k, 158 - 62 * k, 166 - 42 * k]; } else if (d < 78 && beachness(x, z) > 0.4) q = [240, 214, 160]; else { const h = terrain.height(x, z), s = h > 1 ? (terrain.height(x - 8, z - 8) - h) * 6 : 0; q = h > 1 ? [204 - s, 178 - s, 138 - s] : [236, 225, 203]; } D[o] = q[0]; D[o + 1] = q[1]; D[o + 2] = q[2]; D[o + 3] = 255; }
    g.putImageData(im, 0, 0); g.lineCap = 'round'; g.lineJoin = 'round';
    g.fillStyle = '#9cbb72'; for (const l of Object.values(LANDMARKS)) if (l.park) { g.beginPath(); g.arc(T(l.pos[0]), T(l.pos[1]), l.r * K, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(178,156,124,.62)'; const seen = new Set(); for (const a of city.col.map.values()) for (const o of a) if (!o.r && !seen.has(o)) { seen.add(o); g.setTransform(o.c, -o.s, o.s, o.c, T(o.x), T(o.z)); g.fillRect(-o.hw * K, -o.hd * K, o.hw * 2 * K, o.hd * 2 * K); } g.setTransform(1, 0, 0, 1, 0, 0);
    const path = (r) => { g.beginPath(); for (let i = 0; i < r.n; i++) g.lineTo(T(r.x[i]), T(r.z[i])); g.stroke(); };
    g.strokeStyle = '#fff'; g.lineWidth = 3.4; for (const r of net.roads) if (r.type === 'minor') path(r); g.strokeStyle = '#6b5a4b'; g.lineWidth = 3; g.setLineDash([9, 6]); for (const r of net.rails) path(r); g.setLineDash([]);
    for (const [w, col] of [[1, 0], [0, 1]]) for (const r of net.roads) if (r.type !== 'minor') { g.strokeStyle = col ? (r.type === 'major' ? '#f2a81d' : '#ffe08a') : '#8c5a1c'; g.lineWidth = (r.type === 'major' ? 13 : 8.5) + (w ? 4 : 0); path(r); }
    this.base = c; this.net = net;
    this.big = document.getElementById('bigmap'); this.mini = document.getElementById('mini'); this.mg = this.mini.getContext('2d'); this.bg = this.big.getContext('2d');
  }
  _pin(g, x, y, r, txt, on, done) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = on ? '#c8241c' : done ? '#1d7a5c' : '#231b16'; g.fill(); g.lineWidth = r * 0.24; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff'; g.font = `800 ${r * 1.15}px ${UR}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(done ? '✓' : txt, x, y + r * 0.1); }
  _me(g, x, y, yaw, r) { g.save(); g.translate(x, y); g.rotate(Math.PI - yaw); g.beginPath(); g.moveTo(0, -r); g.lineTo(r * 0.72, r * 0.8); g.lineTo(0, r * 0.42); g.lineTo(-r * 0.72, r * 0.8); g.closePath(); g.fillStyle = '#fff'; g.strokeStyle = '#231b16'; g.lineWidth = r * 0.26; g.lineJoin = 'round'; g.stroke(); g.fill(); g.restore(); }
  drawMini(car, yaw, route, pins, cups, marks = []) {
    const g = this.mg, n = this.mini.width, z = n / 330; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#1a6070'; g.fillRect(0, 0, n, n); g.translate(n / 2, n * 0.6); g.rotate(yaw - Math.PI); g.scale(z, z); g.translate(-car.x, -car.z);
    g.drawImage(this.base, -HALF, -HALF, HALF * 2, HALF * 2); if (route) { g.beginPath(); for (const p of route) g.lineTo(p[0], p[1]); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.lineWidth = 12; g.stroke(); g.strokeStyle = '#c8241c'; g.lineWidth = 7; g.stroke(); }
    const M = (x, zz) => { const dx = (x - car.x) * z, dz = (zz - car.z) * z, a = yaw - Math.PI, c = Math.cos(a), s = Math.sin(a); return [n / 2 + dx * c - dz * s, n * 0.6 + dx * s + dz * c]; }; g.setTransform(1, 0, 0, 1, 0, 0);
    for (const c of cups) { const [x, y] = M(c.x, c.z); g.beginPath(); g.arc(x, y, 7, 0, 7); g.fillStyle = '#8a3d14'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#ffe9a8'; g.stroke(); }
    for (const p of pins) { if (!p.on) continue; let [x, y] = M(p.x, p.z); const dx = x - n / 2, dy = y - n / 2, d = Math.hypot(dx, dy), R = n / 2 - 20; if (d > R) { x = n / 2 + (dx / d) * R; y = n / 2 + (dy / d) * R; } this._pin(g, x, y, 15, p.n, p.on, p.done); }
    for (const q of marks) { let [x, y] = M(q.x, q.z); if (q.near) { if (Math.hypot(x - n / 2, y - n / 2) < n / 2 - 14) g.drawImage(q.art, x - 19, y - 19, 38, 38); continue; } const dx = x - n / 2, dy = y - n / 2, d = Math.hypot(dx, dy), R = n / 2 - 18; if (d > R) { x = n / 2 + (dx / d) * R; y = n / 2 + (dy / d) * R; } g.beginPath(); g.arc(x, y, 12, 0, 7); g.fillStyle = q.c; g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke(); }
    this._me(g, n / 2, n * 0.6, Math.PI, 17);
  }
  /** The neighbourhood you would start from, for the first screen. */
  thumb(cv, p) { const g = cv.getContext('2d'), w = cv.width, h = cv.height, span = 620, k = w / span, sh = h / k; g.drawImage(this.base, T(p.x - span / 2), T(p.z - sh / 2), span * K, sh * K, 0, 0, w, h); g.fillStyle = 'rgba(35,27,22,.28)'; g.beginPath(); g.ellipse(w / 2, h / 2 + 4, 17, 7, 0, 0, 7); g.fill(); g.fillStyle = '#c8241c'; g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(w / 2, h / 2 + 3); g.bezierCurveTo(w / 2 - 8, h / 2 - 17, w / 2 - 25, h / 2 - 27, w / 2 - 25, h / 2 - 43); g.arc(w / 2, h / 2 - 43, 25, Math.PI, 0); g.bezierCurveTo(w / 2 + 25, h / 2 - 27, w / 2 + 8, h / 2 - 17, w / 2, h / 2 + 3); g.closePath(); g.stroke(); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2, h / 2 - 43, 9, 0, 7); g.fill(); }
  /** Which spot in the city was tapped on the big map. */
  where(e) { const b = this.big.getBoundingClientRect(), W = 3900; return [((e.clientX - b.left) / b.width) * W - 1690, ((e.clientY - b.top) / b.height) * W - 2110]; }
  drawBig(car, route, pins, cups, marks = []) {
    const g = this.bg, n = this.big.width, W = 3900, ox = -1690, oz = -2110, k = n / W, M = (v) => (v - ox) * k, Mz = (v) => (v - oz) * k; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.base, T(ox), T(oz), W * K, W * K, 0, 0, n, n);
    if (route) { g.beginPath(); for (const p of route) g.lineTo(M(p[0]), Mz(p[1])); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.lineWidth = 11; g.stroke(); g.strokeStyle = '#c8241c'; g.lineWidth = 6; g.stroke(); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; for (const [en, lat, lon] of MAP_LABELS) { const x = geoX(lon), z = geoZ(lat); g.font = `800 25px ${UR}`; g.lineWidth = 6; g.strokeStyle = 'rgba(255,250,238,.92)'; g.strokeText(en, M(x), Mz(z)); g.fillStyle = '#3b2c20'; g.fillText(en, M(x), Mz(z)); }
    for (const l of Object.values(LANDMARKS)) { if (['bagh', 'icon', 'dolmen'].includes(Object.keys(LANDMARKS).find((q) => LANDMARKS[q] === l))) continue; const x = M(l.pos[0]), y = Mz(l.pos[1]); g.fillStyle = '#0f6f68'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.font = `700 17px ${UR}`; g.lineWidth = 5; g.strokeStyle = 'rgba(255,250,238,.92)'; const hb = l.name.startsWith('Habib'), right = l.pos[0] > 60 || hb; g.textAlign = right ? 'left' : 'right'; const tx = x + (right ? 24 : -24); const ty = hb ? y - 16 : y; g.strokeText(l.name, tx, ty); g.fillStyle = '#0f514c'; g.fillText(l.name, tx, ty); }
    for (const c of cups) { g.beginPath(); g.arc(M(c.x), Mz(c.z), 6, 0, 7); g.fillStyle = '#8a3d14'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#ffe9a8'; g.stroke(); } for (const q of marks) g.drawImage(q.art, M(q.x) - 25, Mz(q.z) - 25, 50, 50); for (const p of pins) this._pin(g, M(p.x), Mz(p.z), car.yaw === null ? 24 : 14, p.n, p.on, p.done); if (car.yaw !== null) this._me(g, M(car.x), Mz(car.z), car.yaw, 19);
  }
}
