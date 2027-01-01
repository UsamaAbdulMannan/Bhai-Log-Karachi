// Karachi's areas with their real borders, from OpenStreetMap by way of tools/areas.js: for the map, and for telling where you are.
import DATA from './data/areas.json';
const back = (a) => { const o = []; for (let i = a.length - 2; i >= 0; i -= 2) o.push(a[i], a[i + 1]); return o; };
/** Each has its name (n), Urdu name (ur), colour (c), size in square metres (s), where its name goes (l), and its outline as flat rings of x, z. Neighbours share their border lines, so no gaps show. */
export const ZONES = DATA.zones.map((z) => { const rings = z.r.map((R) => R.flatMap((i, k) => (i < 0 ? back(DATA.arcs[~i]) : DATA.arcs[i]).slice(k ? 2 : 0))), b = [1e9, -1e9, 1e9, -1e9]; for (const r of rings) for (let i = 0; i < r.length; i += 2) { b[0] = Math.min(b[0], r[i]); b[1] = Math.max(b[1], r[i]); b[2] = Math.min(b[2], r[i + 1]); b[3] = Math.max(b[3], r[i + 1]); } return { ...z, rings, b }; });
/** Borders between two areas, leaving out the coast. */
export const BORDERS = DATA.arcs.filter((_, i) => DATA.land[i] === '1');
/** Blocks, phases and quarters inside the areas: n, z (which area), l (where the name goes), p (outline, if it has one). */
export const PARTS = DATA.parts;
export const WATER = [['Arabian Sea', 24.7935, 67.012], ['Karachi Harbour', 24.8395, 66.9815], ['Chinna Creek', 24.843, 67.0085]];
/** Which area a spot is in, or null. */
export function zoneAt(x, z) {
  for (const q of ZONES) { const b = q.b; if (x < b[0] || x > b[1] || z < b[2] || z > b[3]) continue; let o = false; for (const r of q.rings) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) o = !o; if (o) return q; } return null;
}
