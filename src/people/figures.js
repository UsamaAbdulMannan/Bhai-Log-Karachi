import * as THREE from 'three';
import INDEX from '../data/people.json';
import { asset, LOW } from '../world/textures.js';
import { makeCanvas, makeRng } from '../util.js';
import { bake } from './body.js';

let bin = null; const cache = {};
export async function loadPeople() { bin = await (await fetch(asset('people.bin'))).arrayBuffer(); }
export const CAST = INDEX.cast, SWATCH = ['#f4f2ec', '#17181a', '#15100d', '#2a2320', '#4a3323', '#ece8dc', '#2c4fb0', '#0b0f14', '#131416', '#ffffff', '#ffffff', '#b9943f'];

/** Face, eye and swatch atlas for one character. Skin is painted near white and tinted per person. */
function faceAtlas(c) {
  const S = 512, [cv, g] = makeCanvas(S, S), r = makeRng(c.face.length * 7 + 3), FW = 300, FH = 405, X = (x) => (x / 0.2 + 0.5) * FW, Y = (y) => ((c.H + 0.01 - y) / 0.27) * FH, k = FW / 0.2, [ex, ey] = c.eye, my = c.mouth[1] + 0.004, blot = (x, y, a, b, col, rot = 0) => { g.save(); g.translate(X(x), Y(y)); g.rotate(rot); g.scale(a * k, b * k); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, col); q.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
  g.fillStyle = '#fff'; g.fillRect(0, 0, S, S); g.save(); g.beginPath(); g.rect(0, 0, FW, FH); g.clip(); g.fillStyle = '#fbf3ee'; g.fillRect(0, 0, FW, FH);
  for (const s of [-1, 1]) { blot(s * 0.042, my + 0.032, 0.026, 0.024, 'rgba(214,120,96,.34)'); blot(s * ex, ey + 0.002, 0.026, 0.016, 'rgba(112,62,42,.5)'); blot(s * 0.016, ey - 0.012, 0.012, 0.03, 'rgba(120,70,50,.2)'); blot(s * 0.012, my + 0.03, 0.007, 0.004, `rgba(60,26,18,${c.face === 'woman' ? 0.4 : 0.75})`); blot(s * 0.03, my + 0.012, 0.007, 0.022, 'rgba(120,70,52,.28)', s * -0.4); blot(s * 0.066, my + 0.01, 0.03, 0.05, 'rgba(120,76,58,.22)'); } blot(0, my + 0.043, 0.01, 0.012, 'rgba(230,150,120,.3)'); blot(0, my + 0.03, 0.015, 0.0035, `rgba(90,44,32,${c.face === 'woman' ? 0.05 : 0.4})`);
  const woman = c.face === 'woman', white = c.face === 'white', hc = white ? '205,200,192' : '18,13,10';
  const hairs = (n, f, a) => { for (let i = 0; i < n; i++) { const [x, y, dx, dy] = f(); g.strokeStyle = `rgba(${hc},${a * r.range(0.4, 1)})`; g.lineWidth = r.range(0.8, 1.6); g.beginPath(); g.moveTo(X(x), Y(y)); g.lineTo(X(x + dx), Y(y + dy)); g.stroke(); } };
  if (c.face === 'beard' || white) { blot(0, my - 0.05, 0.058, 0.05, `rgba(${hc},.8)`); for (const s of [-1, 1]) blot(s * 0.056, my - 0.012, 0.024, 0.05, `rgba(${hc},.66)`); hairs(2600, () => { const a = r.range(-1.75, 1.75), d = r.range(0.034, 0.078); return [Math.sin(a) * d * 0.98, my - 0.004 - Math.cos(a) * d * 0.88, Math.sin(a) * 0.006, -0.01]; }, 0.85); }
  else if (!woman) { blot(0, my - 0.04, 0.05, 0.04, 'rgba(60,48,44,.3)'); for (const s of [-1, 1]) blot(s * 0.05, my - 0.01, 0.024, 0.04, 'rgba(60,48,44,.24)'); }
  if (!woman) { blot(0, my + 0.0165, 0.034, 0.0085, `rgba(${hc},.85)`); hairs(420, () => { const x = r.range(-0.03, 0.03); return [x, my + r.range(0.011, 0.024) - Math.abs(x) * 0.16, Math.sign(x) * 0.005, -0.006]; }, 0.9); }
  g.fillStyle = woman ? '#b9554d' : '#a8645a'; g.beginPath(); g.moveTo(X(-0.026), Y(my)); g.quadraticCurveTo(X(-0.008), Y(my + 0.0105), X(0), Y(my + 0.007)); g.quadraticCurveTo(X(0.008), Y(my + 0.0105), X(0.026), Y(my)); g.quadraticCurveTo(X(0), Y(my - 0.0145), X(-0.026), Y(my)); g.fill(); g.strokeStyle = 'rgba(60,22,20,.85)'; g.lineWidth = 2; g.beginPath(); g.moveTo(X(-0.026), Y(my)); g.quadraticCurveTo(X(0), Y(my - 0.0015), X(0.026), Y(my)); g.stroke();
  for (const s of [-1, 1]) { g.strokeStyle = 'rgba(16,10,8,.95)'; g.lineWidth = woman ? 3.4 : 2.4; g.beginPath(); g.moveTo(X(s * (ex - 0.0165)), Y(ey - 0.001)); g.quadraticCurveTo(X(s * ex), Y(ey + 0.0125), X(s * (ex + 0.0175)), Y(ey + 0.001)); g.stroke(); hairs(170, () => { const t = r(), x = ex - 0.018 + t * 0.042; return [s * x, ey + 0.021 + 0.007 * Math.sin(t * 2.6) + r.range(-0.0028, 0.0028) * (1 - t * 0.6), s * 0.006, 0.0015]; }, woman ? 0.75 : 1); }
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(110,60,40,${r() * 0.06})`; g.fillRect(r() * FW, r() * FH, 2, 2); } g.restore();
  { const cx = 384, cy = 60; g.fillStyle = '#efe9e2'; g.fillRect(320, 0, 128, 120); g.fillStyle = '#2a1810'; g.beginPath(); g.arc(cx, cy, 25, 0, 7); g.fill(); g.fillStyle = '#050403'; g.beginPath(); g.arc(cx, cy, 11, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(cx + 8, cy - 9, 4.4, 0, 7); g.fill(); g.fillStyle = 'rgba(40,20,12,.35)'; g.fillRect(320, 0, 128, 26); }
  SWATCH.forEach((c2, i) => { g.fillStyle = c2; g.fillRect((i * S) / 16, 480, S / 16 + 1, 32); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = LOW ? 2 : 8; return t;
}
const uvOf = (kind, u, v) => (kind > 200 ? [(0.004 + u * 0.992) * 300 / 512, (v * 405) / 512] : kind > 100 ? [(320 + u * 128) / 512, (v * 120) / 512] : kind > 30 ? [(10.5) / 16, 496 / 512] : [u, 496 / 512]);

/** Character data: geometry per level of detail, atlas and baked motion. */
export function figure(name) {
  if (cache[name]) return cache[name]; const c = CAST[name], lods = c.lods.map((l) => { const g = new THREE.BufferGeometry(), n = l.n, p = new Int16Array(bin, l.p, n * 4), pos = new Float32Array(n * 3), u = new Uint16Array(bin, l.u, n * 2), a = new Uint8Array(bin, l.a, n * 4), uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { if (name === 'shirt' && a[i * 4] > 200 && Math.abs(p[i * 4]) < 0.2 * 8192 && p[i * 4 + 1] > 0.72 * 8192 && p[i * 4 + 1] < 1.2 * 8192) a[i * 4] = p[i * 4 + 1] < 1.05 * 8192 ? 170 : 85; // tucked in: no bare waist when the shirt rides up
      for (let q = 0; q < 3; q++) pos[i * 3 + q] = p[i * 4 + q] / 8192; const [x, y] = uvOf(a[i * 4 + 2], u[i * 2] / 65535, u[i * 2 + 1] / 65535); uv[i * 2] = x; uv[i * 2 + 1] = y; } g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bin, l.no, n * 4), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aInfo', new THREE.BufferAttribute(a, 4, true)); g.setAttribute('aBone', new THREE.BufferAttribute(new Uint8Array(bin, l.si, n * 4), 4)); g.setAttribute('aWeight', new THREE.BufferAttribute(new Uint8Array(bin, l.sw, n * 4), 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, l.i, l.t * 3), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2); return g; });
  return (cache[name] = { info: c, lods, map: faceAtlas(c), ...(name === 'rider' ? {} : { anim: bake(c) }) });
}

const VERT = (inst) => `
  attribute vec4 aInfo, aBone, aWeight; uniform sampler2D uBones; ${inst ? 'attribute vec3 iA, iB, iS; attribute vec3 iF;' : 'uniform vec3 iA, iB, iS;'}
  varying vec3 vCloth; varying vec4 vInfo; varying vec3 vRest;
  mat4 bone(float b, float row){ int x = int(b + .5) * 3, y = int(row + .5); vec4 a = texelFetch(uBones, ivec2(x, y), 0), c = texelFetch(uBones, ivec2(x + 1, y), 0), d = texelFetch(uBones, ivec2(x + 2, y), 0); return transpose(mat4(a, c, d, vec4(0., 0., 0., 1.))); }
  mat4 pose(float row){ return bone(aBone.x, row) * aWeight.x + bone(aBone.y, row) * aWeight.y + bone(aBone.z, row) * aWeight.z + bone(aBone.w, row) * aWeight.w; }
  mat4 skinM(){ ${inst ? 'if (iF.z < .02) return pose(iF.x); return pose(iF.x) * (1. - iF.z) + pose(iF.y) * iF.z;' : 'return pose(0.);'} }`;
const patch = (s, bones, tint, inst, colour) => {
  s.uniforms.uBones = { value: bones }; if (!inst) Object.assign(s.uniforms, tint); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT(inst)).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n mat4 sk = skinM(); objectNormal = mat3(sk) * objectNormal;');
  s.vertexShader = colour ? s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = (sk * vec4(position, 1.)).xyz; vInfo = aInfo; vRest = position; float tn = aInfo.x * 3.; vCloth = tn < .5 ? vec3(1.) : tn < 1.5 ? iA : tn < 2.5 ? iB : iS;`) : s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = (skinM() * vec4(position, 1.)).xyz;');
};
/** Shaded and shadow materials for a figure. `tint` is only needed for a single, non-instanced figure. */
export function figureMaterial(fig, { bones = fig.anim?.tex, tint = null } = {}) {
  const inst = !tint, m = new THREE.MeshStandardMaterial({ map: fig.map, roughness: 0.86, side: THREE.DoubleSide }); m.envMapIntensity = 0.9;
  m.onBeforeCompile = (s) => { patch(s, bones, tint, inst, true); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n varying vec3 vCloth; varying vec4 vInfo; varying vec3 vRest;').replace('#include <map_fragment>', `#include <map_fragment>
      vec3 cl = vCloth; if (vInfo.z > .2 && vInfo.z < .4) { vec2 pq = vec2(atan(vRest.z, vRest.x) * 5.5, vRest.y * 26.); pq.x += mod(floor(pq.y), 2.) * .5; vec2 f = fract(pq) - .5; float d = length(f), an = atan(f.y, f.x); float fl = smoothstep(.3 + .08 * cos(an * 5.), .26 + .08 * cos(an * 5.), d); cl = mix(cl, mix(vec3(1., .93, .8), vec3(1.) - cl * .6, .35), fl * .75); }
      diffuseColor.rgb *= cl; float occ = vInfo.y; diffuseColor.rgb *= mix(.34, 1., occ);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness; float tk = vInfo.x * 3.; if (tk > 2.5) roughnessFactor = .58; if (vMapUv.y > .95 && (vMapUv.x < .125 && vMapUv.x > .0625 || vMapUv.x > .375 && vMapUv.x < .5)) roughnessFactor = .16;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n if (tk > 2.5) totalEmissiveRadiance += diffuseColor.rgb * vec3(.05, .018, .01);'); };
  m.customProgramCacheKey = () => (inst ? 'fig-i' : 'fig-1'); const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); d.onBeforeCompile = (s) => patch(s, bones, tint, inst, false); d.customProgramCacheKey = () => (inst ? 'figd-i' : 'figd-1'); return [m, d];
}
export const SKINS = ['#c99572', '#b98260', '#a87150', '#d6a583', '#94603f', '#bd8a66'];
