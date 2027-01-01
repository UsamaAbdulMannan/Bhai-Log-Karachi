// Loads the sculpted cars and puts paint, glass and number plates on them.
import * as THREE from 'three';
import { asset } from '../world/textures.js';
import { AUTOS } from '../data/autos/index.js';
import { autoSkin, glassMaterial } from './autoskin.js';
import { vehicleMaterial } from './skins.js';

const BUILT = import.meta.glob('../data/autos/built/*.json', { eager: true, import: 'default' }), INDEX = Object.assign({}, ...Object.values(BUILT)), bins = {}, cache = {};
export const isAuto = (name) => name in INDEX;
export const loadAuto = async (key) => { const f = INDEX[key].file; bins[f] ??= await (await fetch(asset(f))).arrayBuffer(); };
/** Geometry groups { body, glass, wheel } and measurements. key is a name, or name-lo for the light version. */
export function auto(key) {
  if (cache[key]) return cache[key]; const e = INDEX[key], bin = bins[e.file], out = { info: e.info };
  for (const [k, g] of Object.entries(e.groups)) { const q = new THREE.BufferGeometry(), p = new Int16Array(bin, g.p, g.n * 4), pos = new Float32Array(g.n * 3), ao = new Float32Array(g.n); for (let i = 0; i < g.n; i++) { for (let c = 0; c < 3; c++) pos[i * 3 + c] = p[i * 4 + c] / 4096; ao[i] = p[i * 4 + 3] / 32767; } q.setAttribute('ao', new THREE.BufferAttribute(ao, 1)); q.setAttribute('position', new THREE.BufferAttribute(pos, 3)); q.setAttribute('normal', new THREE.BufferAttribute(new Int16Array(bin, g.no, g.n * 4), 4, true)); q.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(bin, g.u, g.n * 2), 2, true)); q.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, g.i, g.t * 3), 1)); q.computeBoundingSphere(); out[k] = q; }
  return (cache[key] = out);
}
export function autoMaterial(name, { hi = true, color, lamps, dust = 0.45, brakes = false } = {}) { const S = AUTOS[name], k = autoSkin(name, S, hi), m = vehicleMaterial(k, { hi, color: color ?? S.colour, lamps, dust, brakes }); if (hi) { m.normalMap = k.normal; m.normalScale.set(1, 1); m.alphaTest = 0.5; m.side = THREE.DoubleSide; const old = m.onBeforeCompile; m.onBeforeCompile = (s) => { old(s); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n if (!gl_FrontFacing) gl_FragColor.rgb = min(gl_FragColor.rgb * .1, vec3(.02)); // the inside of the shell is dark trim'); }; m.customProgramCacheKey = () => 'auto-hi'; } return m; }
let glass; export const autoGlass = () => (glass ??= glassMaterial());
export { AUTOS };
