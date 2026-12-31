// The rider's helmet: carbon shell, peak, clear visor over a dark sun shade. The coloured panels take the colour you buy.
import * as THREE from 'three';
import { makeCanvas } from '../util.js'; import { UR, LOW } from '../world/textures.js';
import { BOX, PANELS, PORT, px } from '../data/helmet.js'; import { round } from './autobody.js'; import { auto } from './autos.js'; import { paintSwatches } from './autoskin.js'; import { vehicleMaterial } from './skins.js';

let sheet;
function paint() {
  const s = LOW ? 1024 : 2048, mk = (c) => { const [, g] = makeCanvas(s, s); g.fillStyle = c; g.fillRect(0, 0, s, s); return g; }, C = mk('#474a50'), R = mk('rgb(120,20,0)'), L = mk('#000'), { z0, z1, h } = BOX, len = z1 - z0;
  { const n = 6, k = s / 341; for (let y = 0; y < s * 0.94; y += n * k) for (let x = 0; x < s; x += n * k) { const a = ((x / (n * k)) | 0) + ((y / (n * k)) | 0); C.fillStyle = a % 2 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.10)'; C.fillRect(x, y, n * k * 0.94, n * k * 0.94); } }
  for (const side of ['L', 'R']) {
    const top = side === 'L' ? 0 : 0.47 * s, H = 0.46 * s; for (const g of [C, R]) { g.save(); g.beginPath(); g.rect(0, top, s, H); g.clip(); side === 'L' ? g.setTransform(-s / len, 0, 0, -H / h, (z1 * s) / len, top + H) : g.setTransform(s / len, 0, 0, -H / h, (-z0 * s) / len, top + H); g.lineJoin = g.lineCap = 'round'; }
    const path = (g, P) => { g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); }, fill = (P, c, r, m, pt = 0) => { const Q = round(P.map(px), 4); for (const [g, f] of [[C, c], [R, `rgb(${r},${m},${pt})`]]) { path(g, Q); g.fillStyle = f; g.fill(); if (g === C) { g.strokeStyle = 'rgba(12,13,15,.8)'; g.lineWidth = 0.0011; g.stroke(); } } };
    for (const [c, P] of PANELS) { if (c === 'grey') fill(P, '#5d6167', 95, 40); else if (c === 'white') fill(P, '#eceeee', 60, 5); else if (c === 'red') fill(P, '#ffffff', 55, 12, 255); else { fill(P, '#ffffff', 55, 12, 255); const a = px([400, 240]), b = px([535, 118]), q = C.createLinearGradient(a[0], a[1], b[0], b[1]); q.addColorStop(0, 'rgba(40,42,46,0)'); q.addColorStop(0.45, 'rgba(40,42,46,0)'); q.addColorStop(1, 'rgba(30,32,35,.96)'); path(C, round(P.map(px), 4)); C.fillStyle = q; C.fill(); } }
    { path(C, round(PORT.map((p) => p))); C.strokeStyle = '#0c0d0f'; C.lineWidth = 0.022; C.stroke(); path(R, round(PORT.map((p) => p))); R.strokeStyle = 'rgb(190,0,0)'; R.lineWidth = 0.022; R.stroke(); } // rubber round the opening
    { const [x, y] = px([447, 299]); for (const [g, f] of [[C, '#f4f5f5'], [R, 'rgb(60,5,0)']]) { g.save(); g.translate(x, y); g.rotate(side === 'L' ? -0.6 : 0.6); g.scale(side === 'L' ? -0.0001 : 0.0001, -0.0001); if (side === 'L') g.transform(1, 0, -0.18, 1, 0, 0); else g.transform(1, 0, -0.18, 1, 0, 0); g.font = `800 372px ${UR}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = f; g.scale(1.35, 1); g.fillText('LS2', 0, 0); g.restore(); } }
    for (const g of [C, R]) g.restore();
  }
  paintSwatches(C, R, L, s); const a = R.getImageData(0, 0, s, s), l = L.getImageData(0, 0, s, s).data; for (let i = 0; i < l.length; i += 4) a.data[i + 3] = l[i];
  const map = new THREE.CanvasTexture(C.canvas); map.colorSpace = THREE.SRGBColorSpace; map.flipY = false; map.anisotropy = LOW ? 2 : 8; const props = new THREE.DataTexture(new Uint8Array(a.data.buffer), s, s); props.generateMipmaps = true; props.minFilter = THREE.LinearMipmapLinearFilter; props.magFilter = THREE.LinearFilter; props.needsUpdate = true; return { map, props };
}
export const HELMET_RED = '#e0261c';
/** One helmet: its mesh, with the visor hung on it. material.userData.paint is the panel colour. */
export function makeHelmet(lamps, colour = HELMET_RED) {
  const H = auto('helmet'), m = vehicleMaterial((sheet ??= paint()), { hi: true, color: colour, lamps, dust: 0 }), o = new THREE.Mesh(H.body, m); m.clearcoat = 0.45; m.clearcoatRoughness = 0.28; const glass = new THREE.MeshPhysicalMaterial({ color: '#dfe8ee', roughness: 0.02, metalness: 0, transparent: true, opacity: 0.07, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.02, side: THREE.DoubleSide }); glass.envMapIntensity = 0.7;
  const v = new THREE.Mesh(H.visor, glass); v.renderOrder = 2; o.add(v); o.castShadow = o.receiveShadow = true; o.userData.y0 = H.info.y0; return o;
}
