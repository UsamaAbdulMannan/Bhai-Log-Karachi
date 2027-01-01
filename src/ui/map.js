import { SPAN, X0, Z0, MAP_LABELS, LANDMARKS, geoX, geoZ } from '../city.js';
import { clamp, makeCanvas } from '../util.js';
import { beachness } from '../world/terrain.js';
import { LOW, UR } from '../world/textures.js';

const S = LOW ? 2048 : 3072, K = S / SPAN, T = (v) => (v - X0) * K, U = (v) => (v - Z0) * K;
/** The whole city on the big map: its middle, and how many metres fit across. */
const ALL = { x: 530, z: -430, w: 4480 }, CLOSEST = 520;
export class CityMap {
  constructor(net, terrain, city) {
    const q0 = 1024, [land, lg] = makeCanvas(q0, q0), im = lg.createImageData(q0, q0), D = im.data, [c, g] = makeCanvas(S, S);
    for (let j = 0; j < q0; j++) for (let i = 0; i < q0; i++) { const x = (i / q0) * SPAN + X0, z = (j / q0) * SPAN + Z0, d = terrain.shore(x, z), o = (j * q0 + i) * 4; let q; if (d < 0) { const k = Math.min(1, -d / 90); q = [70 - 44 * k, 158 - 62 * k, 166 - 42 * k]; } else if (d < 78 && beachness(x, z) > 0.4) q = [240, 214, 160]; else { const h = terrain.height(x, z), s = h > 1 ? (terrain.height(x - 8, z - 8) - h) * 6 : 0; q = h > 1 ? [204 - s, 178 - s, 138 - s] : [236, 225, 203]; } D[o] = q[0]; D[o + 1] = q[1]; D[o + 2] = q[2]; D[o + 3] = 255; }
    lg.putImageData(im, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(land, 0, 0, S, S); g.lineCap = 'round'; g.lineJoin = 'round'; const pen = K / 0.457; // line widths were drawn for a smaller sheet
    g.fillStyle = '#9cbb72'; for (const l of Object.values(LANDMARKS)) if (l.park) { g.beginPath(); g.arc(T(l.pos[0]), U(l.pos[1]), l.r * K, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(178,156,124,.62)'; const seen = new Set(); for (const a of city.col.map.values()) for (const o of a) if (!o.r && !seen.has(o)) { seen.add(o); g.setTransform(o.c, -o.s, o.s, o.c, T(o.x), U(o.z)); g.fillRect(-o.hw * K, -o.hd * K, o.hw * 2 * K, o.hd * 2 * K); } g.setTransform(1, 0, 0, 1, 0, 0);
    const path = (r) => { g.beginPath(); for (let i = 0; i < r.n; i++) g.lineTo(T(r.x[i]), U(r.z[i])); g.stroke(); };
    g.strokeStyle = '#fff'; g.lineWidth = 3.4 * pen; for (const r of net.roads) if (r.type === 'minor') path(r); g.strokeStyle = '#6b5a4b'; g.lineWidth = 3 * pen; g.setLineDash([9 * pen, 6 * pen]); for (const r of net.rails) path(r); g.setLineDash([]);
    for (const [w, col] of [[1, 0], [0, 1]]) for (const r of net.roads) if (r.type !== 'minor') { g.strokeStyle = col ? (r.type === 'major' ? '#f2a81d' : '#ffe08a') : '#8c5a1c'; g.lineWidth = ((r.type === 'major' ? 13 : 8.5) + (w ? 4 : 0)) * pen; path(r); }
    this.base = c; this.net = net;
    this.big = document.getElementById('bigmap'); this.mini = document.getElementById('mini'); this.mg = this.mini.getContext('2d'); this.bg = this.big.getContext('2d'); this.view = { ...ALL }; this.full = true; this.a = this.u = 1; this.places = []; this._hands();
  }
  _pin(g, x, y, r, txt, on, done) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = on ? '#c8241c' : done ? '#1d7a5c' : '#231b16'; g.fill(); g.lineWidth = r * 0.24; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff'; g.font = `800 ${r * 1.15}px ${UR}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(done ? '✓' : txt, x, y + r * 0.1); }
  _me(g, x, y, yaw, r, col = '#fff', edge = '#231b16') { g.save(); g.translate(x, y); g.rotate(Math.PI - yaw); g.beginPath(); g.moveTo(0, -r); g.lineTo(r * 0.72, r * 0.8); g.lineTo(0, r * 0.42); g.lineTo(-r * 0.72, r * 0.8); g.closePath(); g.fillStyle = col; g.strokeStyle = edge; g.lineWidth = r * 0.26; g.lineJoin = 'round'; g.stroke(); g.fill(); g.restore(); }
  drawMini(car, yaw, route, pins, cups, marks = []) {
    const g = this.mg, n = this.mini.width, z = n / 330; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#1a6070'; g.fillRect(0, 0, n, n); g.translate(n / 2, n * 0.6); g.rotate(yaw - Math.PI); g.scale(z, z); g.translate(-car.x, -car.z);
    g.drawImage(this.base, X0, Z0, SPAN, SPAN); if (route) { g.beginPath(); for (const p of route) g.lineTo(p[0], p[1]); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.lineWidth = 12; g.stroke(); g.strokeStyle = '#c8241c'; g.lineWidth = 7; g.stroke(); }
    const M = (x, zz) => { const dx = (x - car.x) * z, dz = (zz - car.z) * z, a = yaw - Math.PI, c = Math.cos(a), s = Math.sin(a); return [n / 2 + dx * c - dz * s, n * 0.6 + dx * s + dz * c]; }; g.setTransform(1, 0, 0, 1, 0, 0);
    for (const c of cups) { const [x, y] = M(c.x, c.z); g.beginPath(); g.arc(x, y, 7, 0, 7); g.fillStyle = '#8a3d14'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#ffe9a8'; g.stroke(); }
    for (const p of pins) { if (!p.on) continue; let [x, y] = M(p.x, p.z); const dx = x - n / 2, dy = y - n / 2, d = Math.hypot(dx, dy), R = n / 2 - 20; if (d > R) { x = n / 2 + (dx / d) * R; y = n / 2 + (dy / d) * R; } this._pin(g, x, y, 15, p.n, p.on, p.done); }
    for (const q of marks) { let [x, y] = M(q.x, q.z); if (q.near) { if (Math.hypot(x - n / 2, y - n / 2) < n / 2 - 14) g.drawImage(q.art, x - 19, y - 19, 38, 38); continue; } const dx = x - n / 2, dy = y - n / 2, d = Math.hypot(dx, dy), R = n / 2 - 18; if (d > R) { x = n / 2 + (dx / d) * R; y = n / 2 + (dy / d) * R; } g.beginPath(); g.arc(x, y, 12, 0, 7); g.fillStyle = q.c; g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke(); }
    this._me(g, n / 2, n * 0.6, Math.PI, 17);
  }
  /** The neighbourhood you would start from, for the first screen. */
  thumb(cv, p) { const g = cv.getContext('2d'), w = cv.width, h = cv.height, span = 620, k = w / span, sh = h / k; g.drawImage(this.base, T(p.x - span / 2), U(p.z - sh / 2), span * K, sh * K, 0, 0, w, h); g.fillStyle = 'rgba(35,27,22,.28)'; g.beginPath(); g.ellipse(w / 2, h / 2 + 4, 17, 7, 0, 0, 7); g.fill(); g.fillStyle = '#c8241c'; g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(w / 2, h / 2 + 3); g.bezierCurveTo(w / 2 - 8, h / 2 - 17, w / 2 - 25, h / 2 - 27, w / 2 - 25, h / 2 - 43); g.arc(w / 2, h / 2 - 43, 25, Math.PI, 0); g.bezierCurveTo(w / 2 + 25, h / 2 - 27, w / 2 + 8, h / 2 - 17, w / 2, h / 2 + 3); g.closePath(); g.stroke(); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2, h / 2 - 43, 9, 0, 7); g.fill(); }
  /** The sheet is drawn at the size it is shown, whatever its shape. u: canvas pixels to one on the screen; a: height over width. */
  _fit() { const c = this.big, b = c.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1), w = Math.round((b.width || 700) * d), h = Math.round((b.height || 700) * d); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } this.u = d; this.a = h / w; if (this.full) this.view = { x: ALL.x, z: ALL.z, w: this._most() }; }
  /** Metres across when the whole city shows. */
  _most() { return ALL.w / Math.min(1, this.a ?? 1); }
  /** Which spot in the city was tapped on the big map. */
  where(e) { const b = this.big.getBoundingClientRect(), v = this.view, k = v.w / b.width; return [v.x + (e.clientX - b.left - b.width / 2) * k, v.z + (e.clientY - b.top - b.height / 2) * k]; }
  /** Closer by k, keeping the spot at (fx, fy) of the map under the finger. */
  zoom(k, fx = 0.5, fy = 0.5) { const v = this.view, w = clamp(v.w * k, CLOSEST, this._most()), d = v.w - w; this._look(v.x + (fx - 0.5) * d, v.z + (fy - 0.5) * d * this.a, w); }
  _look(x, z, w) { const a = this.a ?? 1, m = Math.max(0, (ALL.w * 1.04 - w) / 2), n = Math.max(0, (ALL.w - w * a) / 2); this.full = false; this.view = { x: clamp(x, ALL.x - m, ALL.x + m), z: clamp(z, ALL.z - n, ALL.z + n), w }; if (this.last && !this.due) { this.due = true; requestAnimationFrame(() => { this.due = false; this.drawBig(...this.last); }); } }
  /** Opens on the whole city, or on w metres round a spot. */
  whole() { this.full = true; }
  round(x, z, w) { this._fit(); this._look(x, z, w); }
  /** Drag to move, wheel or pinch to come closer. `this.moved` tells a drag from a tap. */
  _hands() {
    const el = this.big, P = new Map(), at = (e) => { const b = el.getBoundingClientRect(); return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height]; }; el.style.touchAction = 'none';
    el.addEventListener('wheel', (e) => { e.preventDefault(); this.zoom(Math.exp(clamp(e.deltaY, -120, 120) * 0.0022), ...at(e)); }, { passive: false });
    el.addEventListener('pointerdown', (e) => { if (!P.size) this.moved = false; P.set(e.pointerId, at(e)); try { el.setPointerCapture(e.pointerId); } catch { /* already gone */ } });
    el.addEventListener('pointermove', (e) => { const a = P.get(e.pointerId); if (!a) return; const b = at(e), v = this.view; if (P.size === 1) { if (!this.moved && Math.hypot(b[0] - a[0], (b[1] - a[1]) * this.a) < 0.012) return; this.moved = true; this._look(v.x - (b[0] - a[0]) * v.w, v.z - (b[1] - a[1]) * v.w * this.a, v.w); } else { this.moved = true; const o = [...P.entries()].find(([id]) => id !== e.pointerId)[1], d0 = Math.hypot(a[0] - o[0], a[1] - o[1]), d1 = Math.hypot(b[0] - o[0], b[1] - o[1]); if (d1 > 0.02) this.zoom(d0 / d1, (b[0] + o[0]) / 2, (b[1] + o[1]) / 2); } P.set(e.pointerId, b); });
    for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, (e) => P.delete(e.pointerId)); addEventListener('resize', () => { if (this.last && this.big.offsetParent) this.drawBig(...this.last); });
  }
  drawBig(car, route, pins, cups, marks = []) {
    this.last = [car, route, pins, cups, marks]; this._fit(); const g = this.bg, { width: nw, height: nh } = this.big, v = this.view, W = v.w, H = W * this.a, ox = v.x - W / 2, oz = v.z - H / 2, k = nw / W, M = (q) => (q - ox) * k, Mz = (q) => (q - oz) * k, u = this.u, far = u / k > 4.3; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#1a6070'; g.fillRect(0, 0, nw / 2, nh); g.fillStyle = '#ece1cb'; g.fillRect(nw / 2, 0, nw / 2, nh);
    g.setTransform(k, 0, 0, k, -ox * k, -oz * k); g.drawImage(this.base, X0, Z0, SPAN, SPAN); g.setTransform(1, 0, 0, 1, 0, 0);
    if (route) { g.beginPath(); for (const p of route) g.lineTo(M(p[0]), Mz(p[1])); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.lineWidth = 7 * u; g.stroke(); g.strokeStyle = '#c8241c'; g.lineWidth = 4 * u; g.stroke(); }
    // names: areas first, then the best known places; each goes where it fits, and the rest appear as you come closer
    g.textBaseline = 'middle'; g.lineJoin = 'round'; const taken = [], free = (x0, y0, x1, y1) => x0 > 4 && y0 > 4 && x1 < nw - 4 && y1 < nh - 4 && !taken.some((r) => x0 < r[2] && x1 > r[0] && y0 < r[3] && y1 > r[1]), hold = (q, r) => taken.push([M(q.x) - r * u, Mz(q.z) - r * u, M(q.x) + r * u, Mz(q.z) + r * u]), write = (t, x, y, col, al) => { g.textAlign = al; g.lineWidth = 3.6 * u; g.strokeStyle = 'rgba(255,250,238,.94)'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };
    for (const q of marks) hold(q, 13); for (const p of pins) hold(p, 12); if (car.yaw !== null) hold(car, 13);
    g.font = `800 ${16 * u}px ${UR}`; for (const [en, lat, lon] of MAP_LABELS) { const x = M(geoX(lon)), y = Mz(geoZ(lat)), h = g.measureText(en).width / 2; if (!free(x - h, y - 10 * u, x + h, y + 10 * u)) continue; taken.push([x - h - 3 * u, y - 10 * u, x + h + 3 * u, y + 10 * u]); write(en, x, y, '#3b2c20', 'center'); }
    const P = this.places.filter((p) => { const x = M(p.x), y = Mz(p.z); return x > 0 && y > 0 && x < nw && y < nh && (p.rank < 2 || !far); }).sort((a, b) => a.rank - b.rank); g.fillStyle = '#0f6f68'; for (const p of P) { g.beginPath(); g.arc(M(p.x), Mz(p.z), (p.rank ? 2.6 : 3.4) * u, 0, 7); g.fill(); }
    for (const p of P) { const x = M(p.x), y = Mz(p.z), fs = (p.rank ? 12 : 13) * u, h = fs * 0.6, o = 6 * u; g.font = `700 ${fs}px ${UR}`; const w = g.measureText(p.name).width; for (const [al, tx, ty, x0] of [['left', x + o, y, x + o], ['right', x - o, y, x - o - w], ['center', x, y + h + o, x - w / 2], ['center', x, y - h - o, x - w / 2]]) { if (!free(x0, ty - h, x0 + w, ty + h)) continue; taken.push([x0 - 2 * u, ty - h, x0 + w + 2 * u, ty + h]); write(p.name, tx, ty, '#0f514c', al); break; } }
    for (const c of cups) { g.beginPath(); g.arc(M(c.x), Mz(c.z), 3.6 * u, 0, 7); g.fillStyle = '#8a3d14'; g.fill(); g.lineWidth = 1.8 * u; g.strokeStyle = '#ffe9a8'; g.stroke(); } for (const q of marks) g.drawImage(q.art, M(q.x) - 14 * u, Mz(q.z) - 14 * u, 28 * u, 28 * u); for (const p of pins) this._pin(g, M(p.x), Mz(p.z), (car.yaw === null ? 14 : 9) * u, p.n, p.on, p.done); if (car.yaw !== null) this._me(g, M(car.x), Mz(car.z), car.yaw, 14 * u, '#c8241c', '#fff');
  }
}
