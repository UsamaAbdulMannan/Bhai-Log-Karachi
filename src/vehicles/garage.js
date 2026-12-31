import * as THREE from 'three';
import INDEX from '../data/vehicles.json';
import { asset, LOW } from '../world/textures.js';
import { loadAuto } from './autos.js';

const bins = {}, cache = {}, load = async (f) => (bins[f] ??= await (await fetch(asset(f))).arrayBuffer());
/** Everything that drives itself. Your own ride comes in its own file, fetched when chosen. */
export const loadGarage = () => Promise.all([load('vehicles.bin'), loadAuto('helmet'), ...[...STREET, ...STREET_BIKES].map((k) => loadAuto(k + '-lo'))]);
export const STREET_BIKES = ['cd70', 'cg125', 'cb150', ...(LOW ? [] : ['gd110', 'cb125f'])];
/** Real models that also turn up in traffic. Phones carry fewer kinds. */
export const STREET = ['corolla', 'alto', 'city', 'cultus', 'civic', 'swift', 'every', 'yaris', 'revo', 'fortuner', ...(LOW ? [] : ['hrv', 'h6', 'jolion', 'atto3'])];
export const loadRide = (name) => loadAuto(name);
/** Geometry groups of a sculpted model: { body, wheel?, front?, ... } plus its measurements. */
export function vehicle(name) {
  if (cache[name]) return cache[name]; const e = INDEX[name], bin = bins[e.file], out = { info: e.info };
  for (const [k, g] of Object.entries(e.groups)) { const q = new THREE.BufferGeometry(), p = new Int16Array(bin, g.p, g.n * 4), pos = new Float32Array(g.n * 3); for (let i = 0; i < g.n; i++) for (let c = 0; c < 3; c++) pos[i * 3 + c] = p[i * 4 + c] / 4096; const ao = new Float32Array(g.n); for (let i = 0; i < g.n; i++) ao[i] = p[i * 4 + 3] / 32767; q.setAttribute('ao', new THREE.BufferAttribute(ao, 1)); q.setAttribute('position', new THREE.BufferAttribute(pos, 3)); q.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bin, g.no, g.n * 4), 4, true)); q.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(bin, g.u, g.n * 2), 2, true)); q.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, g.i, g.t * 3), 1)); q.computeBoundingSphere(); out[k] = q; }
  return (cache[name] = out);
}
