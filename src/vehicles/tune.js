// What the tuners sell, what it does to the way a ride drives, and how it looks.
import * as THREE from 'three';
/** name, note, price on a bike, price on a car, effect. The first of each is what the maker fitted. */
const S = ['Standard', 'As it left the factory', 0, 0, {}];
export const PARTS = {
  engine: ['Engine', 'انجن', [S, ['Stage 1', 'Air filter and a sharper tune', 2200, 5500, { acc: 1.08, top: 1.03 }], ['Stage 2', 'Hot cams and bigger jets', 4800, 12000, { acc: 1.18, top: 1.07 }], ['Stage 3', 'Turbo on a car, big bore on a bike', 9500, 24000, { acc: 1.32, top: 1.13 }]]],
  exhaust: ['Exhaust', 'سائلنسر', [S, ['Sports silencer', 'Deeper, a little louder', 1600, 4200, { acc: 1.02, tone: 0.9, loud: 1.25 }], ['Straight pipe', 'Loud, and it pops when you lift off', 2600, 6800, { acc: 1.04, tone: 0.8, loud: 1.6, pops: true }]]],
  brakes: ['Brakes', 'بریک', [S, ['Racing pads', 'Bites harder', 900, 2600, { brake: 1.12 }], ['Big disc kit', 'Red callipers, stops much shorter', 2800, 7800, { brake: 1.26, cal: '#d8161c' }]]],
  tyres: ['Tyres', 'ٹائر', [S, ['Soft compound', 'More grip in every corner', 1500, 4800, { grip: 1.08 }], ['Racing slicks', 'Best on clean roads, poor on sand', 3200, 9000, { grip: 1.17, sand: 0.8 }], ['All terrain', 'Holds on in sand, dust and holes', 2400, 7000, { grip: 1.02, sand: 1.3 }]]],
  rims: ['Rims', 'رمز', [S, ['Mesh', 'Ten crossed spokes', 3400, 9500, { rim: 'mesh' }], ['Five star', 'Wide and simple', 2900, 8000, { rim: 'star' }], ['Blade', 'Fourteen thin blades', 3800, 10500, { rim: 'blade' }], ['Split six', 'Deep dish, forked spokes', 4200, 12500, { rim: 'split' }]], 'car'],
  finish: ['Rim colour', 'رمز کا رنگ', [S, ['Gloss black', '', 700, 1800, { fin: '#0e0f11' }], ['Gold', '', 900, 2400, { fin: '#c08a2c' }], ['Racing red', '', 800, 2000, { fin: '#b3141c' }], ['Gunmetal', '', 700, 1800, { fin: '#3b4046' }], ['White', '', 700, 1800, { fin: '#e4e6e6' }], ['Orange', '', 800, 2000, { fin: '#e8741c' }]]],
  stance: ['Suspension', 'سسپنشن', [S, ['Lowering springs', 'Sits lower, leans less', 0, 6500, { low: 0.045, lean: 0.78, grip: 1.02 }], ['Coilovers', 'As low as it goes', 0, 13500, { low: 0.075, lean: 0.62, grip: 1.05 }]], 'car'],
  neon: ['Neon', 'نیون', [S, ['Blue glow', 'Best at night', 1100, 2800, { neon: '#2a7bff' }], ['Pink glow', 'Best at night', 1100, 2800, { neon: '#ff2a8a' }], ['Green glow', 'Best at night', 1100, 2800, { neon: '#2aff6a' }], ['Purple glow', 'Best at night', 1100, 2800, { neon: '#9a3aff' }]]],
  horn: ['Horn', 'ہارن', [S, ['Pressure horn', 'The bus drivers’ favourite', 900, 1500, { horn: 'musical' }]]],
};
const MUL = ['acc', 'top', 'brake', 'grip', 'tone', 'sand', 'lean'];
/** All the effects of a set of parts together. */
export function effects(set = {}) { const o = {}; for (const [k, i] of Object.entries(set)) { const e = PARTS[k]?.[2][i]?.[4]; if (e) for (const q in e) o[q] = MUL.includes(q) ? (o[q] ?? 1) * e[q] : e[q]; } return o; }
/** A ride's numbers with its parts fitted. */
export function tuned(p, set) { const e = effects(set), o = { ...p }; for (const q of MUL) if (e[q]) o[q] = p[q] * e[q]; if (e.sand) o.sand = Math.min(0.96, p.sand * e.sand); if (e.horn) o.horn = e.horn; o.loud = e.loud ?? 1; o.pops = !!e.pops; return o; }
/** Soft light thrown on the road under the ride. */
export function neonGlow(w, l) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 4, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(0.45, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -140 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.03; m.renderOrder = 3; m.visible = false; return m; }
