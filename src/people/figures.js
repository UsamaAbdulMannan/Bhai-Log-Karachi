import * as THREE from 'three';
import INDEX from '../data/people.json';
import { asset, LOW } from '../world/textures.js';
import { makeCanvas, makeRng } from '../util.js';
import { bake } from './body.js';

let bin = null; const cache = {};
const pics = {}, FACE = { kameez: 'beard', shirt: 'moustache', uncle: 'old', lady: 'woman', abaya: 'woman' };
const pic = (n) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok((pics[n] = i)); i.onerror = no; i.src = asset(n + '.webp'); });
export async function loadPeople() { [bin] = await Promise.all([fetch(asset('people.bin')).then((r) => r.arrayBuffer()), pic('hair'), ...['clean', 'moustache', 'beard', 'old', 'woman'].map((n) => pic('face-' + n))]); }
export const CAST = INDEX.cast, SWATCH = ['#f4f2ec', '#17181a', '#15100d', '#2a2320', '#4a3323', '#ece8dc', '#2c4fb0', '#0b0f14', '#131416', '#e9e6e2', '#ffffff', '#b9943f'];

/** Head, eye and swatch atlas: a photo skin prepared by tools/paint-faces.html, tinted per person. */
const maps = {}, HX = 900 / 1536, HY = 1440 / 1536, EX = 960 / 1536, ES = 400 / 1536;
export function faceMap(name) {
  if (maps[name]) return maps[name]; const im = pics['face-' + name], S = Math.round((im ? im.width / HX : 512) * (LOW ? 0.5 : 1)), [cv, g] = makeCanvas(S, S), r = makeRng(9); g.fillStyle = '#e9e6e2'; g.fillRect(0, 0, S, S); g.imageSmoothingQuality = 'high'; if (im) g.drawImage(im, 0, 0, S * HX, S * HY);
  { const w = ES * S, x0 = EX * S, cx = x0 + w / 2, cy = w / 2, R = w * 0.172, q = g.createRadialGradient(cx, cy, R, cx, cy, w * 0.5); q.addColorStop(0, '#f1ece6'); q.addColorStop(0.45, '#e6dcd4'); q.addColorStop(0.8, '#d3aea2'); q.addColorStop(1, '#b98478'); g.save(); g.beginPath(); g.rect(x0, 0, w, w); g.clip(); g.fillStyle = q; g.fillRect(x0, 0, w, w); // white of the eye, veined at the corners
    for (let k = 0; k < 46; k++) { const a = (r.chance(0.5) ? 0 : Math.PI) + r.range(-0.7, 0.7); let d = w * 0.48, b = a; g.strokeStyle = `rgba(176,70,58,${r.range(0.06, 0.2)})`; g.lineWidth = w * 0.003; g.beginPath(); g.moveTo(cx + Math.cos(b) * d, cy + Math.sin(b) * d); while (d > R * 1.35) { d -= w * 0.03; b += r.range(-0.09, 0.09); g.lineTo(cx + Math.cos(b) * d, cy + Math.sin(b) * d); } g.stroke(); }
    const ir = g.createRadialGradient(cx, cy, R * 0.3, cx, cy, R); ir.addColorStop(0, '#5a3216'); ir.addColorStop(0.55, '#4a2811'); ir.addColorStop(0.86, '#2c170b'); ir.addColorStop(1, '#120a06'); g.fillStyle = ir; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); for (let k = 0; k < 190; k++) { const a = r() * 6.3, a2 = a + r.range(-0.05, 0.05), d0 = R * r.range(0.4, 0.5), d1 = R * r.range(0.7, 0.93); g.strokeStyle = r.chance(0.5) ? `rgba(168,104,52,${r.range(0.12, 0.42)})` : `rgba(20,10,5,${r.range(0.1, 0.35)})`; g.lineWidth = w * 0.0035; g.beginPath(); g.moveTo(cx + Math.cos(a) * d0, cy + Math.sin(a) * d0); g.lineTo(cx + Math.cos(a2) * d1, cy + Math.sin(a2) * d1); g.stroke(); }
    g.fillStyle = '#040303'; g.beginPath(); g.arc(cx, cy, R * 0.42, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); g.ellipse(cx + R * 0.34, cy - R * 0.36, R * 0.17, R * 0.21, 0.4, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.ellipse(cx - R * 0.35, cy + R * 0.42, R * 0.2, R * 0.12, 0.7, 0, 7); g.fill(); const lid = g.createLinearGradient(0, cy - w * 0.36, 0, cy + w * 0.06); lid.addColorStop(0, 'rgba(30,14,10,.9)'); lid.addColorStop(0.55, 'rgba(30,14,10,.4)'); lid.addColorStop(1, 'rgba(30,14,10,0)'); g.fillStyle = lid; g.fillRect(x0, 0, w, w); g.restore(); }
  SWATCH.forEach((c2, i) => { g.fillStyle = c2; g.fillRect((i * S) / 16, S * 0.955, S / 16 + 1, S * 0.045 + 1); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = LOW ? 2 : 8; return (maps[name] = t);
}
const uvOf = (kind, u, v) => (kind > 200 ? [u * HX, v * HY] : kind > 100 ? [EX + u * ES, v * ES] : kind > 30 ? [10.5 / 16, 0.98] : [u, 0.98]);
/** Hairstyles as geometry for one kind of head: short01 to short04 for men, old for uncles. */
export function wigGeometry(key) { const w = INDEX.wigs[key], n = w.n, p = new Int16Array(bin, w.p, n * 4), u = new Uint16Array(bin, w.u, n * 2), pos = new Float32Array(n * 3), uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { for (let q = 0; q < 3; q++) pos[i * 3 + q] = p[i * 4 + q] / 8192; uv[i * 2] = ((w.cell % 2) + u[i * 2] / 65535) / 2; uv[i * 2 + 1] = ((w.cell >> 1) + u[i * 2 + 1] / 65535) / 2; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bin, w.no, n * 4), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, w.i, w.t * 3), 1)); return g; }
export function wigMaterial() { const im = pics.hair, S = Math.round(im.width * (LOW ? 0.5 : 1)), [cv, g] = makeCanvas(S, S); g.drawImage(im, 0, 0, S, S); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = LOW ? 2 : 8; const m = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.82, metalness: 0 }); m.envMapIntensity = 0.45; return m; }


/** Character data: geometry per level of detail, atlas and baked motion. */
export function figure(name) {
  if (cache[name]) return cache[name]; const c = CAST[name], lods = c.lods.map((l) => { const g = new THREE.BufferGeometry(), n = l.n, p = new Int16Array(bin, l.p, n * 4), pos = new Float32Array(n * 3), u = new Uint16Array(bin, l.u, n * 2), a = new Uint8Array(bin, l.a, n * 4), uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { if (name === 'shirt' && a[i * 4] > 200 && Math.abs(p[i * 4]) < 0.2 * 8192 && p[i * 4 + 1] > 0.72 * 8192 && p[i * 4 + 1] < 1.2 * 8192) a[i * 4] = p[i * 4 + 1] < 1.05 * 8192 ? 170 : 85; // tucked in: no bare waist when the shirt rides up
      for (let q = 0; q < 3; q++) pos[i * 3 + q] = p[i * 4 + q] / 8192; const [x, y] = uvOf(a[i * 4 + 2], u[i * 2] / 65535, u[i * 2 + 1] / 65535); uv[i * 2] = x; uv[i * 2 + 1] = y; } g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bin, l.no, n * 4), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aInfo', new THREE.BufferAttribute(a, 4, true)); g.setAttribute('aBone', new THREE.BufferAttribute(new Uint8Array(bin, l.si, n * 4), 4)); g.setAttribute('aWeight', new THREE.BufferAttribute(new Uint8Array(bin, l.sw, n * 4), 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, l.i, l.t * 3), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2); return g; });
  return (cache[name] = { info: c, lods, map: faceMap(FACE[name] ?? 'none'), ...(name === 'rider' ? {} : { anim: bake(c) }) });
}

const VERT = (inst) => `
  attribute vec4 aInfo, aBone, aWeight; uniform sampler2D uBones; ${inst ? 'attribute vec3 iA, iB, iS; attribute vec4 iF;' : 'uniform vec3 iA, iB, iS; const vec4 iF = vec4(0.);'}
  varying vec3 vCloth; varying vec4 vInfo; varying vec3 vRest; varying vec4 vLook;
  mat4 bone(float b, float row){ int x = int(b + .5) * 3, y = int(row + .5); vec4 a = texelFetch(uBones, ivec2(x, y), 0), c = texelFetch(uBones, ivec2(x + 1, y), 0), d = texelFetch(uBones, ivec2(x + 2, y), 0); return transpose(mat4(a, c, d, vec4(0., 0., 0., 1.))); }
  mat4 pose(float row){ return bone(aBone.x, row) * aWeight.x + bone(aBone.y, row) * aWeight.y + bone(aBone.z, row) * aWeight.z + bone(aBone.w, row) * aWeight.w; }
  mat4 skinM(){ ${inst ? 'if (iF.z < .02) return pose(iF.x); return pose(iF.x) * (1. - iF.z) + pose(iF.y) * iF.z;' : 'return pose(0.);'} }`;
const patch = (s, bones, tint, inst, colour) => {
  s.uniforms.uBones = { value: bones }; if (!inst) Object.assign(s.uniforms, tint); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT(inst)).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n mat4 sk = skinM(); objectNormal = mat3(sk) * objectNormal;');
  s.vertexShader = colour ? s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = (sk * vec4(position, 1.)).xyz; vLook = vec4(0.); if (iF.w > .5 && uv.y > .95 && position.y < .135) vLook = vec4(iF.w < 1.5 ? (position.y < .022 ? vec3(.8) : vec3(.022, .15, .55)) : vec3(.16, .062, .02), step(.1875, uv.x) * step(uv.x, .3125)); vInfo = aInfo; vRest = position; float tn = aInfo.x * 3.; vCloth = tn < .5 ? vec3(1.) : tn < 1.5 ? iA : tn < 2.5 ? iB : iS;`) : s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = (skinM() * vec4(position, 1.)).xyz;');
};
/** Shaded and shadow materials for a figure. `tint` is only needed for a single, non-instanced figure. */
export function figureMaterial(fig, { bones = fig.anim?.tex, tint = null } = {}) {
  const inst = !tint, m = new THREE.MeshStandardMaterial({ map: fig.map, roughness: 0.86, side: THREE.DoubleSide }); m.envMapIntensity = 0.9;
  m.onBeforeCompile = (s) => { patch(s, bones, tint, inst, true); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n varying vec3 vCloth; varying vec4 vInfo; varying vec3 vRest; varying vec4 vLook;').replace('#include <map_fragment>', `#include <map_fragment>
      diffuseColor.rgb = mix(diffuseColor.rgb, vLook.rgb, vLook.a); vec3 cl = vCloth; if (vInfo.z > .9) { float white = smoothstep(.05, .3, diffuseColor.b - diffuseColor.r); /* white hair is painted blue so that skin colour does not stain it */ cl = mix(cl, vec3(.95), white); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.2, .5, .3))), white); } if (vInfo.z > .2 && vInfo.z < .4) { vec2 pq = vec2(atan(vRest.z, vRest.x) * 5.5, vRest.y * 26.); pq.x += mod(floor(pq.y), 2.) * .5; vec2 f = fract(pq) - .5; float d = length(f), an = atan(f.y, f.x); float fl = smoothstep(.3 + .08 * cos(an * 5.), .26 + .08 * cos(an * 5.), d); cl = mix(cl, mix(vec3(1., .93, .8), vec3(1.) - cl * .6, .35), fl * .75); }
      diffuseColor.rgb *= cl; float occ = vInfo.y; diffuseColor.rgb *= mix(.34, 1., occ);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness; float tk = vInfo.x * 3.; if (tk > 2.5) roughnessFactor = .58; if (vInfo.z > .4 && vInfo.z < .9) roughnessFactor = .1; if (vInfo.z > .9) roughnessFactor = .5; if (vMapUv.y > .95 && (vMapUv.x < .125 && vMapUv.x > .0625 || vMapUv.x > .375 && vMapUv.x < .5)) roughnessFactor = .16;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n if (tk > 2.5) totalEmissiveRadiance += diffuseColor.rgb * vec3(.05, .018, .01);'); };
  m.customProgramCacheKey = () => (inst ? 'fig-i' : 'fig-1'); const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); d.onBeforeCompile = (s) => patch(s, bones, tint, inst, false); d.customProgramCacheKey = () => (inst ? 'figd-i' : 'figd-1'); return [m, d];
}
export const SKINS = ['#c99572', '#b98260', '#a87150', '#d6a583', '#94603f', '#bd8a66'];
