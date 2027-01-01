import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { Geo, rgb, shade, mat4, makeCanvas, makeRng, TAU } from '../util.js';
import { canvasTex, UR, DISPLAY } from '../world/textures.js';

const W = rgb('#ffffff'), BLK = rgb('#17181a'), GREY = rgb('#3a3d40'), CHROME = rgb('#c9cdd0'), RUB = rgb('#1c1b1b');

/* ------------------------------------------------------------- truck art */
const PALS = [['#e3222b', '#ffd23f', '#1a9e8f', '#ff7eb6', '#ffffff'], ['#0b63b0', '#ff8c1a', '#ffe14d', '#e3222b', '#ffffff'], ['#118a5a', '#ffd23f', '#e8318a', '#19a7ce', '#ffffff']];
function flower(g, x, y, r, c, n = 8) {
  for (const [k, col, w] of [[1, c[0], 0.36], [0.76, c[4], 0.3], [0.62, c[1], 0.26]]) for (let i = 0; i < n; i++) { const a = (i / n) * TAU; g.fillStyle = col; g.beginPath(); g.ellipse(x + Math.cos(a) * r * k * 0.55, y + Math.sin(a) * r * k * 0.55, r * k * 0.5, r * w * 0.72, a, 0, 7); g.fill(); }
  g.fillStyle = c[2]; g.beginPath(); g.arc(x, y, r * 0.26, 0, 7); g.fill(); g.fillStyle = c[1]; g.beginPath(); g.arc(x, y, r * 0.13, 0, 7); g.fill();
}
function leaf(g, x, y, r, a, col) { g.fillStyle = col; g.beginPath(); g.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r, r, r * 0.34, a, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r * 1.9, y + Math.sin(a) * r * 1.9); g.stroke(); }
function border(g, x, y, w, h, c, s = 16) {
  g.fillStyle = c[1]; g.fillRect(x, y, w, s); g.fillRect(x, y + h - s, w, s); g.fillRect(x, y, s, h); g.fillRect(x + w - s, y, s, h);
  const tri = (cx, cy, i) => { g.fillStyle = [c[0], c[2], c[3]][i % 3]; g.beginPath(); g.moveTo(cx - s / 2, cy); g.lineTo(cx, cy - s / 2 + 1); g.lineTo(cx + s / 2, cy); g.lineTo(cx, cy + s / 2 - 1); g.fill(); g.fillStyle = '#fff'; g.fillRect(cx - 1.5, cy - 1.5, 3, 3); };
  for (let i = 0; i < w / s; i++) { tri(x + s * (i + 0.5), y + s / 2, i); tri(x + s * (i + 0.5), y + h - s / 2, i + 1); } for (let i = 1; i < h / s - 1; i++) { tri(x + s / 2, y + s * (i + 0.5), i); tri(x + w - s / 2, y + s * (i + 0.5), i + 1); }
}
function peacock(g, x, y, r) {
  for (let i = -5; i <= 5; i++) { const a = -Math.PI / 2 + i * 0.27; g.strokeStyle = '#ffe14d'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.stroke(); for (const [k, c] of [[0.19, '#118a5a'], [0.13, '#ffd23f'], [0.085, '#0b63b0'], [0.04, '#fff']]) { g.fillStyle = c; g.beginPath(); g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, r * k, 0, 7); g.fill(); } }
  g.fillStyle = '#0b63b0'; g.beginPath(); g.ellipse(x, y - r * 0.08, r * 0.17, r * 0.32, 0, 0, 7); g.fill(); g.beginPath(); g.arc(x, y - r * 0.44, r * 0.11, 0, 7); g.fill(); g.fillStyle = '#ff8c1a'; g.beginPath(); g.moveTo(x + r * 0.1, y - r * 0.47); g.lineTo(x + r * 0.24, y - r * 0.42); g.lineTo(x + r * 0.1, y - r * 0.38); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + r * 0.03, y - r * 0.46, r * 0.025, 0, 7); g.fill();
}
function vines(g, x, y, w, h, c, rng) { for (let i = 0; i < (w * h) / 2600; i++) leaf(g, x + rng() * w, y + rng() * h, rng.range(7, 15), rng() * 6.3, rng.pick([c[2], c[3], c[1], '#58b84c'])); }

export function artTexture(route = 'W-11', bodyCol = '#c4141f') {
  const S = 1024, [c, g] = makeCanvas(S, S), rng = makeRng(31), text = (s, x, y, size, col, st, max, f = DISPLAY) => { g.font = `400 ${size}px ${f}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = size * 0.17; g.strokeStyle = st; g.strokeText(s, x, y, max); g.fillStyle = col; g.fillText(s, x, y, max); };
  const panel = (x, y, w, h, bg, p, fn, s = 16) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = bg; g.fillRect(x, y, w, h); vines(g, x + s, y + s, w - 2 * s, h - 2 * s, p, rng); fn?.(); border(g, x, y, w, h, p, s); g.restore(); };
  // A: bus side
  panel(0, 0, 1024, 256, bodyCol, PALS[1], () => { for (let i = 0; i < 6; i++) flower(g, 90 + i * 169, 128 + (i % 2 ? 34 : -34), 58, PALS[(i % 2) * 2]); for (const [x, s] of [[256, route], [768, 'کراچی']]) { g.fillStyle = '#ffe14d'; g.beginPath(); g.ellipse(x, 128, 122, 62, 0, 0, 7); g.fill(); g.strokeStyle = '#0b63b0'; g.lineWidth = 8; g.stroke(); text(s, x, 134, 84, '#c4141f', '#fff', 210); } });
  // B: truck side, framed scenes
  for (let i = 0; i < 4; i++) panel(i * 256, 256, 256, 256, ['#0b63b0', '#118a5a', '#e8318a', '#e3222b'][i], PALS[i % 3], () => { const x = i * 256 + 128, y = 384; if (i % 2 === 0) { g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(x, y, 92, 0, 7); g.fill(); peacock(g, x, y + 46, 88); } else { g.fillStyle = '#8fd3ee'; g.fillRect(x - 88, y - 78, 176, 156); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x - 88, y + 20); g.lineTo(x - 40, y - 52); g.lineTo(x, y + 4); g.lineTo(x + 42, y - 40); g.lineTo(x + 88, y + 20); g.fill(); g.fillStyle = '#2f9e52'; g.fillRect(x - 88, y + 16, 176, 26); g.fillStyle = '#1b86b8'; g.fillRect(x - 88, y + 42, 176, 36); flower(g, x - 62, y + 60, 22, PALS[0]); flower(g, x + 62, y + 60, 22, PALS[2]); } });
  // C: rear panel and crown
  panel(0, 512, 512, 256, '#0b63b0', PALS[0], () => { flower(g, 70, 588, 46, PALS[0]); flower(g, 442, 588, 46, PALS[0]); flower(g, 70, 700, 40, PALS[2]); flower(g, 442, 700, 40, PALS[2]); g.fillStyle = '#ffe14d'; g.fillRect(112, 566, 288, 84); text('دیکھ مگر پیار سے', 256, 606, 54, '#c4141f', '#fff', 276); text('HORN PLEASE', 256, 702, 48, '#fff', '#e3222b', 290); });
  panel(512, 512, 512, 256, '#118a5a', PALS[0], () => { peacock(g, 590, 700, 100); peacock(g, 946, 700, 100); g.fillStyle = '#e3222b'; g.beginPath(); g.ellipse(768, 640, 110, 78, 0, 0, 7); g.fill(); g.strokeStyle = '#ffd23f'; g.lineWidth = 9; g.stroke(); text(route, 768, 646, 92, '#fff', '#0b63b0', 190); });
  // D: rickshaw panels and a loose floral field
  panel(0, 768, 512, 256, '#0f7f86', PALS[0], () => { flower(g, 88, 896, 66, PALS[0]); flower(g, 424, 896, 66, PALS[0]); g.fillStyle = '#ffd23f'; g.beginPath(); g.ellipse(256, 896, 112, 66, 0, 0, 7); g.fill(); text('بھائی لوگ کراچی', 256, 902, 62, '#c4141f', '#fff', 200); });
  panel(512, 768, 512, 256, '#e8318a', PALS[2], () => { for (let i = 0; i < 4; i++) flower(g, 590 + i * 119, 896 + (i % 2 ? 24 : -24), 56, PALS[(i % 2)]); });
  return canvasTex(c, false, 8);
}
export const ART = { bus: [0, 0.75, 1, 1], truck: [0, 0.5, 1, 0.75], rear: [0, 0.25, 0.5, 0.5], crown: [0.5, 0.25, 1, 0.5], rick: [0, 0, 0.5, 0.25], floral: [0.5, 0, 1, 0.25] };

/* ------------------------------------------------------------- modelling helpers */
const V2 = (a) => a.map((p) => new THREE.Vector2(p[0], p[1]));
/** Side profile in (z, y), extruded across the car; `arches` cut wheel openings along the bottom edge. */
function profile(pts, width, { bevel = 0.05, arches = [], taper = null, y0 = 0, seg = 3, crease = 0.6 } = {}) {
  const s = new THREE.Shape(); s.moveTo(...pts[0]);
  for (const [z, y, r] of arches) { s.lineTo(z - r, y0); if (y > y0) s.lineTo(z - r, y); s.absarc(z, y, r, Math.PI, 0, true); if (y > y0) s.lineTo(z + r, y0); }
  for (let i = 1; i < pts.length; i++) s.lineTo(...pts[i]); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: seg, curveSegments: 12 });
  g.translate(0, 0, -(width - bevel * 2) / 2); g.rotateY(-Math.PI / 2);
  if (taper) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * taper(p.getY(i), p.getZ(i))); }
  return toCreasedNormals(g, crease);
}
const I = new THREE.Matrix4();
class Model {
  constructor() { this.paint = new Geo(); this.trim = new Geo(); this.glass = new Geo(); this.art = new Geo(); this.head = new Geo(); this.tail = new Geo(); this.wheels = []; }
  body(g, col = W, m = I) { this.paint.add(g, m, col); return this; }
  part(g, col, m = I) { this.trim.add(g, m, col); return this; }
  box(x, y, z, sx, sy, sz, col, to = 'trim', opt) { this[to].box(x, y, z, sx, sy, sz, 0, col, 0, opt); return this; }
  tube(a, b, r, col, to = 'trim', seg = 7) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); this[to].add(new THREE.CylinderGeometry(r, r, d.length(), seg), new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)), col); return this; }
  pipe(pts, r, col, to = 'trim') { this[to].add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.2), pts.length * 5, r, 7), I, col); return this; }
  /** Flat panels on both sides following the body width at each height. */
  side(pts, half, to, col, off = 0.012, uv = null) {
    const sh = new THREE.ShapeGeometry(new THREE.Shape(V2(pts))), p = sh.attributes.position, zs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), z0 = Math.min(...zs), z1 = Math.max(...zs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    for (const s of [1, -1]) { const G = this[to], b = G.count; for (let i = 0; i < p.count; i++) { const z = p.getX(i), y = p.getY(i), t = (z - z0) / (z1 - z0), u = s > 0 ? 1 - t : t; G.vert(s * (half(y) + off), y, z, s, 0.12, 0, col, uv ? uv[0] + (uv[2] - uv[0]) * u : 0, uv ? uv[1] + ((uv[3] - uv[1]) * (y - y0)) / (y1 - y0) : 0, 0); } for (let i = 0; i < sh.index.count; i += 3) { const [a, c, d] = [0, 1, 2].map((k) => b + sh.index.getX(i + k)); s > 0 ? G.i.push(a, d, c) : G.i.push(a, c, d); } }
    return this;
  }
  /** Panel across the car between two (z, y) edges; front-facing when f = 1, rear when -1. */
  cross(z0, y0, z1, y1, w0, w1, f, to, col, uv = [0, 0, 1, 1], off = 0.012) {
    const dz = z1 - z0, dy = y1 - y0, l = Math.hypot(dz, dy), nz = (dy / l) * f * off, ny = (-dz / l) * f * off * 1;
    this[to].quad([f * -w0, y0 + ny, z0 + nz], [f * w0, y0 + ny, z0 + nz], [f * w1, y1 + ny, z1 + nz], [f * -w1, y1 + ny, z1 + nz], col, 0, uv); return this;
  }
  lamp(x, y, z, r, to = 'head', ring = CHROME, f = 1) { const m = mat4(x, y, z, 0, Math.PI / 2); this.trim.add(new THREE.CylinderGeometry(r * 1.22, r * 1.22, 0.07, 16), m, ring); this[to].add(new THREE.CylinderGeometry(r, r, 0.09, 16), mat4(x, y, z + f * 0.012, 0, Math.PI / 2), W); return this; }
  wheel(x, y, z, r, w, front) { this.wheels.push({ x, y, z, r, w, front }); return this; }
  finish(info) { const o = { ...info, wheels: this.wheels }; for (const k of ['paint', 'trim', 'glass', 'art', 'head', 'tail']) o[k] = this[k].count ? this[k].build() : null; return o; }
}
export function wheelGeo(r, w, style = 'steel') {
  const g = new Geo(), pts = V2([[r * 0.62, -w / 2], [r * 0.93, -w / 2], [r, -w * 0.36], [r, w * 0.36], [r * 0.93, w / 2], [r * 0.62, w / 2]]), m = mat4(0, 0, 0, 0, 0, Math.PI / 2);
  g.add(new THREE.LatheGeometry(pts, 26), m, RUB); const rim = style === 'chrome' ? CHROME : style === 'black' ? rgb('#2a2c2f') : rgb('#a9adb0');
  for (const s of [-1, 1]) { g.add(new THREE.CylinderGeometry(r * 0.64, r * 0.64, 0.03, 22), mat4(s * w * 0.36, 0, 0, 0, 0, Math.PI / 2), shade(rim, 0.45)); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; g.add(new THREE.BoxGeometry(0.05, r * 0.6, r * 0.2), new THREE.Matrix4().makeRotationX(a).multiply(mat4(s * w * 0.4, r * 0.32, 0)), rim); } g.add(new THREE.CylinderGeometry(r * 0.17, r * 0.17, 0.08, 10), mat4(s * w * 0.42, 0, 0, 0, 0, Math.PI / 2), CHROME); g.add(new THREE.TorusGeometry(r * 0.64, 0.022, 6, 24), mat4(s * w * 0.46, 0, 0, Math.PI / 2), rim); }
  if (style === 'black') for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; g.add(new THREE.BoxGeometry(w * 1.02, 0.035, r * 0.13), new THREE.Matrix4().makeRotationX(a).multiply(mat4(0, r, 0, i % 2 ? 0.25 : -0.25)), RUB); }
  return g.build();
}
const plate = (m, z, y, f, txtCol = '#f3efe0') => m.cross(z, y, z, y + 0.13, 0.24, 0.24, f, 'trim', rgb(txtCol), [0, 0, 1, 1], 0.03);

/* ------------------------------------------------------------- the vehicles */
export const makers = {
  rickshaw() {
    const m = new Model(), H = 0.66, half = () => H;
    m.part(profile([[-1.2, 0.3], [0.95, 0.3], [0.95, 0.36], [-1.2, 0.36]], 1.2, { bevel: 0.02 }), GREY);
    // canopy: one curved shell for roof and back
    m.part(profile([[-1.34, 0.86], [-1.36, 1.2], [-1.24, 1.56], [-1.02, 1.7], [-0.5, 1.75], [0.5, 1.75], [0.86, 1.68], [0.86, 1.62], [0.5, 1.68], [-0.5, 1.68], [-0.98, 1.63], [-1.16, 1.5], [-1.27, 1.2], [-1.25, 0.86]], 1.36, { bevel: 0.025, crease: 0.9 }), rgb('#20242a'));
    m.body(profile([[-1.32, 0.32], [-1.38, 0.5], [-1.36, 0.9], [-0.42, 0.9], [-0.34, 0.8], [-0.34, 0.32]], 1.38, { bevel: 0.05, arches: [[-0.86, 0.3, 0.3]], y0: 0.32 }));
    // nose tapers to the single front wheel
    m.body(profile([[0.42, 0.34], [1.02, 0.42], [1.24, 0.62], [1.27, 0.82], [1.1, 1.02], [0.86, 1.08], [0.76, 1.06], [0.62, 0.42], [0.42, 0.4]], 1.24, { bevel: 0.07, taper: (y, z) => 1 - 0.46 * Math.max(0, (z - 0.6) / 0.68) ** 1.2 }));
    m.body(profile([[0.86, 0.36], [1.02, 0.52], [1.3, 0.56], [1.5, 0.42], [1.53, 0.3], [1.46, 0.36], [1.28, 0.47], [1.06, 0.44], [0.92, 0.3]], 0.26, { bevel: 0.03 }), rgb('#ffffff'));
    m.cross(0.9, 1.1, 0.8, 1.62, 0.56, 0.6, 1, 'glass', W); for (const s of [-1, 1]) { m.tube([s * 0.6, 1.02, 0.86], [s * 0.64, 1.66, 0.78], 0.024, CHROME); m.tube([s * 0.65, 0.88, -0.36], [s * 0.65, 1.68, -0.3], 0.024, CHROME); m.tube([s * 0.64, 1.66, 0.78], [s * 0.64, 1.66, -1.0], 0.02, CHROME); m.tube([s * 0.65, 1.1, -0.36], [s * 0.65, 1.1, -1.28], 0.018, CHROME); m.box(s * 0.78, 1.18, 0.82, 0.16, 0.11, 0.03, BLK); m.tube([s * 0.6, 1.2, 0.84], [s * 0.76, 1.23, 0.82], 0.012, CHROME); }
    m.box(0, 0.36, -0.72, 1.16, 0.36, 0.5, rgb('#7c1c22')); m.box(0, 0.8, -1.1, 1.16, 0.55, 0.12, rgb('#7c1c22')); m.box(0, 0.36, 0.02, 0.62, 0.34, 0.36, rgb('#1d1d20')); m.box(0, 0.8, -0.2, 0.6, 0.34, 0.07, rgb('#1d1d20'));
    m.tube([-0.34, 1.05, 0.52], [0.34, 1.05, 0.52], 0.02, BLK); m.tube([0, 0.45, 0.72], [0, 1.05, 0.52], 0.022, BLK);
    // driver
    m.part(new THREE.CapsuleGeometry(0.17, 0.34, 4, 10), rgb('#d9e2e4'), mat4(0, 1.0, 0.04, 0, 0.06)); m.part(new THREE.SphereGeometry(0.115, 12, 10), rgb('#9c6b48'), mat4(0, 1.43, 0.08)); m.part(new THREE.CylinderGeometry(0.115, 0.125, 0.08, 14), rgb('#f3efe4'), mat4(0, 1.53, 0.06)); for (const s of [-1, 1]) m.tube([s * 0.18, 1.16, 0.06], [s * 0.3, 1.06, 0.5], 0.04, rgb('#d9e2e4'));
    m.lamp(0, 0.86, 1.25, 0.1); for (const s of [-1, 1]) { m.lamp(s * 0.27, 0.74, 1.2, 0.045, 'head', rgb('#d98a1c')); m.lamp(s * 0.55, 0.56, -1.385, 0.055, 'tail', CHROME, -1); }
    m.side([[-1.3, 0.62], [-1.3, 0.87], [-0.44, 0.87], [-0.44, 0.62]], () => 0.69, 'art', W, 0.012, ART.floral); m.cross(-1.385, 0.6, -1.37, 0.89, 0.6, 0.6, -1, 'art', W, ART.floral, 0.02); m.cross(-1.375, 0.98, -1.33, 1.42, 0.56, 0.52, -1, 'art', W, ART.rick, 0.02); plate(m, -1.4, 0.42, -1, '#e8c13a');
    // tinsel fringe along the canopy edge
    const T = ['#e3222b', '#ffd23f', '#1a9e8f', '#ff7eb6'].map(rgb); for (let i = 0; i < 19; i++) for (const s of [-1, 1]) m.box(s * 0.685, 1.56, -0.96 + i * 0.096, 0.012, 0.09, 0.07, T[i % 4]); for (let i = 0; i < 13; i++) m.box(-0.6 + i * 0.1, 1.55, 0.87, 0.075, 0.09, 0.012, T[i % 4]);
    m.pipe([[-0.4, 0.42, 1.2], [-0.3, 0.44, 1.42], [0, 0.45, 1.5], [0.3, 0.44, 1.42], [0.4, 0.42, 1.2]], 0.022, CHROME); m.pipe([[-0.62, 0.4, -1.36], [-0.5, 0.36, -1.48], [0.5, 0.36, -1.48], [0.62, 0.4, -1.36]], 0.024, CHROME);
    m.wheel(0, 0.24, 1.26, 0.24, 0.12, true).wheel(0.56, 0.25, -0.86, 0.25, 0.14).wheel(-0.56, 0.25, -0.86, 0.25, 0.14);
    return m.finish({ len: 2.9, wid: 1.4, h: 1.75, wheel: 'chrome', lamps: [[0, 0.86, 1.3]] });
  },
  hatch() {
    const m = new Model(), w = 1.5, k = (y) => 1 - 0.2 * Math.max(0, (y - 0.9) / 0.52), half = (y) => (w / 2 - 0.02) * k(y);
    m.body(profile([[-1.66, 0.27], [1.62, 0.27], [1.74, 0.36], [1.75, 0.62], [1.68, 0.78], [0.76, 0.93], [-1.62, 0.95], [-1.72, 0.84], [-1.74, 0.42]], w, { bevel: 0.06, arches: [[-1.1, 0.29, 0.34], [1.1, 0.29, 0.34]], y0: 0.27 }));
    m.body(profile([[0.84, 0.9], [0.24, 1.4], [0.05, 1.44], [-1.25, 1.44], [-1.42, 1.39], [-1.68, 0.92]], w - 0.04, { bevel: 0.05, taper: (y) => k(y) }));
    m.side([[0.62, 0.97], [0.2, 1.33], [-0.44, 1.36], [-0.44, 0.97]], half, 'glass', W); m.side([[-0.52, 0.97], [-0.52, 1.36], [-1.2, 1.35], [-1.38, 0.97]], half, 'glass', W);
    m.cross(0.8, 0.96, 0.28, 1.38, 0.62, 0.53, 1, 'glass', W); m.cross(-1.65, 0.98, -1.45, 1.37, 0.6, 0.52, -1, 'glass', W);
    m.box(0, 0.32, 1.72, 1.46, 0.15, 0.13, BLK); m.box(0, 0.34, -1.72, 1.46, 0.15, 0.13, BLK); m.box(0, 0.56, 1.73, 0.74, 0.15, 0.04, BLK); m.side([[-0.7, 0.48], [-0.7, 0.55], [0.7, 0.55], [0.7, 0.48]], () => w / 2, 'trim', BLK, 0.012);
    for (const s of [-1, 1]) { m.box(s * 0.53, 0.54, 1.725, 0.28, 0.18, 0.06, W, 'head'); m.box(s * 0.71, 0.55, 1.68, 0.07, 0.16, 0.12, rgb('#e07a1a')); m.box(s * 0.6, 0.6, -1.74, 0.22, 0.24, 0.05, W, 'tail'); m.box(s * 0.82, 0.98, 0.56, 0.16, 0.11, 0.07, BLK); m.box(s * 0.745, 0.78, 0.0, 0.03, 0.03, 0.15, BLK); m.box(s * 0.745, 0.78, -0.95, 0.03, 0.03, 0.15, BLK); }
    m.tube([0.52, 1.4, 0.05], [0.56, 2, -0.1], 0.008, BLK); plate(m, 1.79, 0.36, 1); plate(m, -1.79, 0.36, -1); m.box(0, 0.3, 0, 1.2, 0.4, 3, BLK);
    for (const z of [1.1, -1.1]) for (const s of [-1, 1]) m.wheel(s * 0.655, 0.285, z, 0.285, 0.17, z > 0);
    return m.finish({ len: 3.5, wid: 1.5, h: 1.44, wheel: 'steel', lamps: [[-0.53, 0.63, 1.8], [0.53, 0.63, 1.8]] });
  },
  pickup() {
    const m = new Model(), w = 1.88, k = (y) => 1 - 0.19 * Math.max(0, (y - 1.22) / 0.66), half = (y) => (w / 2 - 0.03) * k(y);
    m.body(profile([[-2.6, 0.56], [2.34, 0.52], [2.56, 0.66], [2.6, 0.96], [2.5, 1.13], [1.1, 1.26], [-0.76, 1.28], [-0.76, 0.94], [-2.62, 0.94]], w, { bevel: 0.07, arches: [[-1.6, 0.48, 0.53], [1.62, 0.48, 0.53]], y0: 0.54 }));
    m.body(profile([[1.16, 1.22], [0.42, 1.84], [0.2, 1.9], [-0.56, 1.9], [-0.7, 1.84], [-0.8, 1.22]], w - 0.05, { bevel: 0.06, taper: (y) => k(y) }));
    for (const s of [-1, 1]) m.body(new THREE.BoxGeometry(0.09, 0.4, 1.86), W, mat4(s * 0.885, 1.11, -1.69)); m.body(new THREE.BoxGeometry(1.8, 0.42, 0.08), W, mat4(0, 1.1, -2.6)); m.box(0, 0.95, -1.68, 1.68, 0.02, 1.78, GREY);
    m.side([[0.96, 1.31], [0.36, 1.78], [-0.02, 1.8], [-0.02, 1.31]], half, 'glass', W); m.side([[-0.1, 1.31], [-0.1, 1.8], [-0.56, 1.8], [-0.68, 1.31]], half, 'glass', W); m.cross(1.12, 1.3, 0.48, 1.81, 0.78, 0.67, 1, 'glass', W); m.cross(-0.8, 1.34, -0.72, 1.8, 0.74, 0.66, -1, 'glass', W);
    m.box(0, 0.62, 2.58, 1.1, 0.4, 0.06, BLK); for (let i = 0; i < 4; i++) m.box(0, 0.7 + i * 0.09, 2.6, 1.04, 0.03, 0.04, CHROME); m.box(0, 0.42, 2.58, 1.9, 0.2, 0.22, GREY); m.box(0, 0.5, -2.68, 1.8, 0.16, 0.16, GREY);
    m.pipe([[-0.56, 0.5, 2.7], [-0.56, 1.12, 2.76], [-0.3, 1.24, 2.76], [0.3, 1.24, 2.76], [0.56, 1.12, 2.76], [0.56, 0.5, 2.7]], 0.036, BLK); m.tube([-0.56, 0.9, 2.76], [0.56, 0.9, 2.76], 0.028, BLK); m.lamp(-0.26, 1.06, 2.82, 0.1, 'head', BLK); m.lamp(0.26, 1.06, 2.82, 0.1, 'head', BLK);
    for (const s of [-1, 1]) { m.box(s * 0.74, 0.8, 2.56, 0.3, 0.22, 0.08, W, 'head'); m.box(s * 0.84, 0.98, -2.63, 0.13, 0.32, 0.06, W, 'tail'); m.box(s * 1.05, 1.32, 0.86, 0.2, 0.2, 0.1, BLK); m.box(s * 0.98, 0.42, 0, 0.16, 0.06, 1.9, BLK); m.box(s * 0.935, 1.08, 0.12, 0.03, 0.035, 0.18, CHROME); m.box(s * 0.935, 1.08, -0.52, 0.03, 0.035, 0.18, CHROME);
      for (const z of [-1.6, 1.62]) m.part(new THREE.TorusGeometry(0.54, 0.045, 6, 18, Math.PI), BLK, mat4(s * 0.93, 0.48, z, Math.PI / 2)); m.tube([s * 0.62, 1.94, 0.4], [s * 0.62, 1.94, -0.62], 0.024, BLK); m.pipe([[s * 0.84, 1.28, -0.95], [s * 0.76, 1.86, -1.05], [s * 0.76, 1.88, -1.2], [s * 0.84, 1.28, -2.1]], 0.035, BLK); }
    for (let i = 0; i < 7; i++) m.tube([-0.62, 1.95, 0.4 - i * 0.17], [0.62, 1.95, 0.4 - i * 0.17], 0.015, BLK); m.box(0, 1.97, 0.46, 1.16, 0.09, 0.08, BLK); m.box(0, 1.985, 0.505, 1.1, 0.055, 0.02, W, 'head'); m.tube([-0.76, 1.87, -1.12], [0.76, 1.87, -1.12], 0.035, BLK);
    m.part(new THREE.TorusGeometry(0.3, 0.12, 8, 20), RUB, mat4(0.3, 1.1, -1.8, 0, Math.PI / 2)); m.box(-0.45, 0.96, -1.2, 0.3, 0.42, 0.18, rgb('#c22a1c')); m.box(-0.45, 0.96, -1.5, 0.6, 0.34, 0.34, rgb('#3e5a46')); m.pipe([[0.98, 1.1, 1.3], [1.02, 1.4, 1.1], [0.88, 1.9, 0.56], [0.87, 2.02, 0.5]], 0.04, BLK); m.box(0.87, 2, 0.52, 0.11, 0.13, 0.13, BLK);
    plate(m, 2.69, 0.45, 1); plate(m, -2.77, 0.52, -1); m.box(0, 0.45, 0, 1.3, 0.5, 4.4, BLK);
    for (const z of [1.62, -1.6]) for (const s of [-1, 1]) m.wheel(s * 0.84, 0.42, z, 0.42, 0.29, z > 0);
    return m.finish({ len: 5.3, wid: 1.95, h: 1.95, wheel: 'black', lamps: [[-0.74, 0.92, 2.65], [0.74, 0.92, 2.65]], flag: [-0.8, 1.3, -2.45] });
  },
  bus() {
    const m = new Model(), w = 2.4, hw = w / 2;
    m.body(profile([[-3.8, 0.55], [3.5, 0.5], [3.72, 0.7], [3.74, 1.35], [3.52, 2.55], [3.36, 2.78], [-3.6, 2.84], [-3.82, 2.66]], w, { bevel: 0.09, arches: [[-2.2, 0.5, 0.62], [2.3, 0.5, 0.62]], y0: 0.52 }));
    for (let i = 0; i < 7; i++) m.side([[2.66 - i * 0.9, 1.62], [2.66 - i * 0.9, 2.34], [1.86 - i * 0.9, 2.34], [1.86 - i * 0.9, 1.62]], () => hw, 'glass', W); m.side([[3.44, 1.62], [3.34, 2.34], [2.78, 2.34], [2.78, 1.62]], () => hw, 'glass', W);
    m.cross(3.73, 1.5, 3.56, 2.42, 1.08, 1.04, 1, 'glass', W); m.box(0, 1.5, 3.7, 0.06, 0.95, 0.07, CHROME); m.cross(-3.82, 1.7, -3.82, 2.4, 0.85, 0.85, -1, 'glass', W);
    m.side([[-3.7, 0.98], [-3.7, 1.52], [3.6, 1.52], [3.6, 0.98]], () => hw, 'art', W, 0.02, ART.bus); m.side([[-3.6, 2.42], [-3.6, 2.76], [3.3, 2.76], [3.4, 2.42]], () => hw, 'art', W, 0.02, ART.truck); m.cross(-3.82, 0.8, -3.82, 1.62, 1.12, 1.12, -1, 'art', W, ART.rear, 0.02); m.cross(-3.82, 2.44, -3.8, 2.74, 1.1, 1.08, -1, 'art', W, ART.floral, 0.02); m.cross(3.74, 0.74, 3.75, 1.02, 0.62, 0.62, 1, 'art', W, ART.floral, 0.02);
    // the crown over the windscreen
    m.box(0, 2.72, 3.3, 2.44, 0.1, 0.9, rgb('#d8a21c')); m.cross(3.78, 2.8, 3.9, 3.52, 1.2, 1.28, 1, 'art', W, ART.crown, 0.02); m.cross(3.78, 2.8, 3.9, 3.52, 1.2, 1.28, -1, 'trim', rgb('#a3161f')); const T = ['#e3222b', '#ffd23f', '#1a9e8f', '#ff7eb6', '#0b63b0'].map(rgb);
    for (let i = 0; i < 13; i++) { m.part(new THREE.ConeGeometry(0.085, 0.26 + (i % 2) * 0.1, 4), T[i % 5], mat4(-1.2 + i * 0.2, 3.64, 3.92)); m.box(-1.2 + i * 0.2, 2.58, 3.78, 0.05, 0.2, 0.03, T[(i + 2) % 5]); } for (let i = 0; i < 9; i++) m.lamp(-0.96 + i * 0.24, 2.64, 3.72, 0.045, i % 2 ? 'tail' : 'head');
    for (const s of [-1, 1]) { m.tube([s * 1.05, 3.12, 2.8], [s * 1.05, 3.12, -3.6], 0.03, CHROME); for (let i = 0; i < 8; i++) m.tube([s * 1.05, 2.8, 2.7 - i * 0.9], [s * 1.05, 3.12, 2.7 - i * 0.9], 0.022, CHROME); m.pipe([[s * 1.2, 2.3, 3.4], [s * 1.48, 2.3, 3.7], [s * 1.48, 1.95, 3.72]], 0.02, CHROME); m.box(s * 1.48, 1.62, 3.72, 0.2, 0.36, 0.05, CHROME); m.lamp(s * 0.86, 0.96, 3.75, 0.13); m.lamp(s * 0.86, 1.26, 3.73, 0.07, 'head', rgb('#d98a1c')); m.box(s * 1, 0.68, -3.84, 0.24, 0.14, 0.05, W, 'tail'); for (let i = 0; i < 24; i++) m.box(s * 1.21, 0.86, -3.4 + i * 0.29, 0.03, 0.08, 0.2, i % 2 ? CHROME : T[i % 5]); m.tube([s * 0.3, 0.8, -3.88], [s * 0.3, 2.95, -3.88], 0.024, CHROME); }
    for (let i = 0; i < 7; i++) m.tube([-0.3, 1 + i * 0.3, -3.88], [0.3, 1 + i * 0.3, -3.88], 0.018, CHROME); m.box(0, 0.5, 3.82, 2.44, 0.24, 0.16, CHROME); m.box(0, 0.5, -3.88, 2.4, 0.2, 0.14, CHROME); m.box(0, 1.05, 3.76, 1.2, 0.26, 0.03, CHROME); for (let i = 0; i < 9; i++) m.box(-0.52 + i * 0.13, 1.08, 3.78, 0.05, 0.2, 0.03, BLK); m.box(-0.4, 2.84, -0.8, 1.2, 0.4, 1.4, rgb('#7b5a3a')); m.box(0.35, 2.84, -2.2, 0.9, 0.55, 0.9, rgb('#2a6d8c'));
    plate(m, 3.91, 0.55, 1); m.box(0, 0.45, 0, 1.6, 0.6, 7, BLK);
    for (const z of [2.3, -2.2]) for (const s of [-1, 1]) m.wheel(s * 1, 0.5, z, 0.5, 0.34, z > 0);
    return m.finish({ len: 7.8, wid: 2.45, h: 3.3, wheel: 'chrome', lamps: [[-0.86, 0.96, 3.85], [0.86, 0.96, 3.85]] });
  },
  truck() {
    const m = new Model(); m.body(profile([[1.7, 0.7], [3.3, 0.66], [3.4, 1.5], [3.2, 2.4], [1.7, 2.44]], 2.2, { bevel: 0.08, arches: [[2.5, 0.55, 0.64]], y0: 0.68 })); m.cross(3.41, 1.55, 3.23, 2.3, 0.98, 0.94, 1, 'glass', W); m.side([[3.2, 1.55], [3.08, 2.26], [2.1, 2.26], [2.1, 1.55]], () => 1.1, 'glass', W);
    m.box(0, 0.85, -1, 2.44, 0.25, 5.3, rgb('#7b4a2a')); m.box(0, 1.1, -1, 2.4, 1.9, 5.2, rgb('#a3161f')); m.side([[-3.58, 1.12], [-3.58, 2.98], [1.58, 2.98], [1.58, 1.12]], () => 1.2, 'art', W, 0.02, ART.truck); m.cross(-3.61, 1.1, -3.61, 2.98, 1.18, 1.18, -1, 'art', W, ART.rear, 0.02);
    m.box(0, 2.44, 2.3, 2.5, 0.1, 2.2, rgb('#d8a21c')); m.cross(3.3, 2.5, 3.62, 3.7, 1.25, 1.35, 1, 'art', W, ART.crown, 0.02); m.cross(3.3, 2.5, 3.62, 3.7, 1.25, 1.35, -1, 'trim', rgb('#a3161f')); const T = ['#e3222b', '#ffd23f', '#1a9e8f', '#ff7eb6'].map(rgb); for (let i = 0; i < 12; i++) { m.part(new THREE.ConeGeometry(0.1, 0.34, 4), T[i % 4], mat4(-1.2 + i * 0.218, 3.85, 3.64)); m.box(-1.1 + i * 0.2, 0.36, 3.42, 0.03, 0.26, 0.03, CHROME); }
    m.box(0, 0.62, 3.45, 2.3, 0.26, 0.16, CHROME); for (const s of [-1, 1]) { m.lamp(s * 0.8, 1.15, 3.42, 0.14); m.box(s, 0.7, -3.62, 0.22, 0.14, 0.05, W, 'tail'); } m.box(0, 0.5, -0.4, 1.4, 0.5, 6, BLK);
    for (const z of [2.5, -1.6, -2.7]) for (const s of [-1, 1]) m.wheel(s * 0.98, 0.52, z, 0.52, 0.36, z > 0); return m.finish({ len: 7.2, wid: 2.5, h: 3.7, wheel: 'chrome', lamps: [] });
  },
  van() {
    const m = new Model(), w = 1.76, k = (y) => 1 - 0.13 * Math.max(0, (y - 1.05) / 0.9), half = (y) => (w / 2 - 0.02) * k(y); m.body(profile([[-2.3, 0.35], [2.2, 0.35], [2.38, 0.5], [2.36, 0.95], [1.62, 1.72], [1.4, 1.9], [-2.1, 1.96], [-2.3, 1.8]], w, { bevel: 0.07, arches: [[-1.4, 0.33, 0.4], [1.45, 0.33, 0.4]], y0: 0.35, taper: k }));
    m.side([[1.9, 1.12], [1.5, 1.7], [0.85, 1.72], [0.85, 1.12]], half, 'glass', W); m.side([[0.75, 1.12], [0.75, 1.72], [-2.05, 1.74], [-2.05, 1.12]], half, 'glass', W); m.cross(2.26, 1.08, 1.68, 1.68, 0.76, 0.68, 1, 'glass', W); m.cross(-2.3, 1.15, -2.3, 1.72, 0.7, 0.66, -1, 'glass', W); m.box(0, 0.4, 2.36, 1.7, 0.18, 0.1, GREY); m.box(0, 0.4, -2.32, 1.7, 0.16, 0.1, GREY);
    for (const s of [-1, 1]) { m.box(s * 0.62, 0.72, 2.37, 0.34, 0.16, 0.06, W, 'head'); m.box(s * 0.76, 0.8, -2.32, 0.12, 0.4, 0.05, W, 'tail'); } m.box(0, 0.35, 0, 1.4, 0.5, 4, BLK); for (const z of [1.45, -1.4]) for (const s of [-1, 1]) m.wheel(s * 0.76, 0.33, z, 0.33, 0.2, z > 0); return m.finish({ len: 4.7, wid: 1.8, h: 1.95, wheel: 'steel', lamps: [] });
  },
  bike() {
    const m = new Model(); m.body(new THREE.SphereGeometry(0.2, 12, 8), W, mat4(0, 0.78, 0.18, 0, 0, 0, 0.75, 0.8, 1.35)); m.box(0, 0.72, -0.3, 0.24, 0.1, 0.7, BLK); m.box(0, 0.32, 0, 0.24, 0.32, 0.36, GREY); m.tube([0, 0.3, 0.72], [0, 0.98, 0.44], 0.03, CHROME); m.tube([-0.32, 1.0, 0.42], [0.32, 1.0, 0.42], 0.018, BLK); m.tube([0.14, 0.28, -0.1], [0.14, 0.3, -0.85], 0.035, CHROME); m.lamp(0, 0.86, 0.6, 0.08); m.box(0, 0.7, -0.68, 0.14, 0.07, 0.05, W, 'tail');
    const c = rgb('#e6e0d2'), s2 = rgb('#a8744f'); m.part(new THREE.CapsuleGeometry(0.16, 0.36, 4, 9), c, mat4(0, 1.12, -0.16, 0, 0.16)); m.part(new THREE.SphereGeometry(0.13, 12, 9), rgb('#b3261e'), mat4(0, 1.58, -0.08)); for (const s of [-1, 1]) { m.tube([s * 0.17, 1.28, -0.12], [s * 0.3, 1.02, 0.4], 0.045, c); m.tube([s * 0.1, 0.82, -0.2], [s * 0.2, 0.72, 0.2], 0.07, rgb('#59615c')); m.tube([s * 0.2, 0.72, 0.2], [s * 0.17, 0.3, 0.02], 0.055, rgb('#59615c')); m.part(new THREE.SphereGeometry(0.04, 6, 5), s2, mat4(s * 0.3, 1.02, 0.41)); }
    m.wheel(0, 0.29, 0.72, 0.29, 0.09, true).wheel(0, 0.29, -0.62, 0.29, 0.1); return m.finish({ len: 2, wid: 0.75, h: 1.7, wheel: 'steel', lamps: [] });
  },
};
const cache = {}; export const model = (k) => (cache[k] ??= makers[k]());

export function vehicleMaterials() {
  const art = artTexture();
  return {
    paint: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.1, clearcoat: 0.8, clearcoatRoughness: 0.12 }), aiPaint: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.15 }),
    trim: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15, side: THREE.DoubleSide }), glass: new THREE.MeshStandardMaterial({ color: '#10181d', roughness: 0.06, metalness: 0.4, envMapIntensity: 1.6, side: THREE.DoubleSide }),
    art: new THREE.MeshStandardMaterial({ map: art, roughness: 0.42, metalness: 0.05, emissiveMap: art, emissive: '#ffffff', emissiveIntensity: 0, side: THREE.DoubleSide }),
    head: new THREE.MeshStandardMaterial({ color: '#c9ccc8', roughness: 0.55, emissive: '#fff0cf', emissiveIntensity: 0.15 }), tail: new THREE.MeshStandardMaterial({ color: '#8e1414', roughness: 0.3, emissive: '#ff1a10', emissiveIntensity: 0.1 }),
  };
}
