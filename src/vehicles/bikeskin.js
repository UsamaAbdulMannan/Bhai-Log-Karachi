// Paint sheets for the traced bikes: tank and panel graphics drawn at the pixels they have in the makers' side photos.
import * as THREE from 'three';
import { makeCanvas } from '../util.js'; import { LOW, UR } from '../world/textures.js';
import { BIKES } from '../data/bikes/index.js'; import { BOX, PLATE, toMetres } from '../data/bikes/kit.js'; import { round } from './autobody.js'; import { GLASSV, LAMPUV } from '../data/bikes/lamps.js'; import { lampArt } from './lampart.js'; import { paintSwatches } from './autoskin.js';

const cache = {}, NO = { cb150: ['KHI', '2026'], cb125f: ['KLG', '1259'], cg150: ['KMD', '1503'], cg125: ['KDG', '1250'], cd70: ['KBN', '7070'], pridor: ['KFP', '1004'], gd110: ['KGD', '1105'], gs150: ['KGS', '1507'], gr150: ['KGR', '1508'] };
/** The maker's wing, as a few feathers. */
const WING = [[[-0.5, 0.42], [-0.2, 0.3], [0.46, 0.34], [0.5, 0.42], [0.1, 0.46]], [[-0.44, 0.26], [-0.1, 0.12], [0.3, 0.2], [0.44, 0.3], [-0.05, 0.27]], [[-0.4, 0.08], [-0.16, -0.06], [0.14, 0.08], [0.26, 0.17], [-0.06, 0.1]], [[-0.4, -0.12], [-0.22, -0.24], [0.02, -0.06], [0.1, 0.04], [-0.1, -0.03]], [[-0.42, -0.32], [-0.3, -0.44], [-0.08, -0.22], [-0.04, -0.12], [-0.2, -0.2]]];
export function bikeSkin(name, hi) {
  const key = name + (hi ? '+' : ''); if (cache[key]) return cache[key]; const S = BIKES[name], s = hi ? (LOW ? 1024 : 2048) : LOW ? 256 : 512, mk = (c) => { const [, g] = makeCanvas(s, s); g.fillStyle = c; g.fillRect(0, 0, s, s); return g; }, C = mk('#ffffff'), R = mk('rgb(62,15,255)'), L = mk('#000'), A = toMetres(S.ref), { z0, z1, h } = BOX, len = z1 - z0;
  for (const sd of ['L', 'R']) {
    const top = sd === 'L' ? 0 : 0.47 * s, H = 0.46 * s; for (const g of [C, R]) { g.save(); g.beginPath(); g.rect(0, top, s, H); g.clip(); sd === 'L' ? g.setTransform(-s / len, 0, 0, -H / h, (z1 * s) / len, top + H) : g.setTransform(s / len, 0, 0, -H / h, (-z0 * s) / len, top + H); g.lineJoin = 'round'; }
    const fill = (P, c) => { const Q = round(P.map((p) => [...A(p).slice(0, 2), 1]), 1); for (const [g, f] of [[C, c], [R, 'rgb(60,12,0)']]) { g.beginPath(); Q.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = f; g.fill(); } };
    for (const [c, P] of S.skin) fill(P, c);
    if (S.wing) { const [x, y, w, c] = S.wing; for (const F of WING) fill(F.map(([a, b]) => [x + a * w * (S.right ? -1 : 1) * -1 * -1, y - b * w * 0.72]), c); }
    // letters always read the right way round, climbing with the photo's own slope
    for (const [t, px, py, ph, c, ang = 0, slant = 0, wide = 1] of S.text) { const [z, y] = A([px, py]), m = ph * A.k, a = (ang * Math.PI) / 180, photo = S.right ? 'R' : 'L', turn = sd === photo ? -a : a; for (const [g, f] of [[C, c], [R, 'rgb(60,25,0)']]) { g.save(); g.translate(z, y); g.scale(sd === 'L' ? -1 : 1, -1); g.rotate(turn); g.transform(1, 0, -slant, 1, 0, 0); g.scale(0.0001 * wide, 0.0001); g.font = `800 ${m * 13500}px ${UR}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = f; g.fillText(t, 0, 0); g.restore(); } }
    for (const g of [C, R]) g.restore();
  }
  { const [u0, v0, u1, v1] = PLATE.map((v) => v * s), w = u1 - u0, H = v1 - v0; for (const [g, bg, ink] of [[C, '#ece9df', '#15181c'], [R, 'rgb(130,0,0)', 'rgb(130,0,0)']]) { g.fillStyle = bg; g.fillRect(u0, v0, w, H); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${H * 0.36}px ${UR}`; g.fillText(NO[name][0], u0 + w / 2, v0 + H * 0.26); g.font = `800 ${H * 0.52}px ${UR}`; g.fillText(NO[name][1], u0 + w / 2, v0 + H * 0.7); } C.strokeStyle = '#23262b'; C.lineWidth = H * 0.05; C.strokeRect(u0, v0, w, H); }
  if (!hi) { const [u0, v0, u1, v1] = LAMPUV.map((v) => Math.round(v * s)), w = u1 - u0, H = v1 - v0; const la = lampArt(name)[0]; C.drawImage(la, 0, 0, la.width, la.height * GLASSV, u0, v0, w, H); R.fillStyle = 'rgb(50,120,0)'; R.fillRect(u0, v0, w, H); L.fillStyle = '#fff'; L.fillRect(u0, v0, w, H); }
  paintSwatches(C, R, L, s); if (S.wheel.gold) { C.fillStyle = S.wheel.gold; C.fillRect((19 / 24) * s, 0.955 * s, s / 24, s); } if (name === 'cg150') { C.fillStyle = '#a58a5c'; C.fillRect((19 / 24) * s, 0.955 * s, s / 24, s); C.fillStyle = '#d5d8da'; C.fillRect((14 / 24) * s, 0.955 * s, s / 24, s); }
  const a = R.getImageData(0, 0, s, s), l = L.getImageData(0, 0, s, s).data; for (let i = 0; i < l.length; i += 4) a.data[i + 3] = l[i]; const map = new THREE.CanvasTexture(C.canvas); map.colorSpace = THREE.SRGBColorSpace; map.flipY = false; map.anisotropy = LOW ? 2 : 8; const props = new THREE.DataTexture(new Uint8Array(a.data.buffer), s, s); props.generateMipmaps = true; props.minFilter = THREE.LinearMipmapLinearFilter; props.magFilter = THREE.LinearFilter; props.needsUpdate = true; return (cache[key] = { map, props });
}
