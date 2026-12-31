// The city: real roads, coast and landmark positions from OpenStreetMap, at one quarter scale.
import MAP from './data/karachi.json';
import { PLACES, AREAS } from './places.js';

/** Roads the arterial map leaves out: Muhammad Ali Society's own, and Shahrah-e-Faisal carried on to the National Highway. That last stretch is far shorter than the real one. */
{
  const N = MAP.nodes, E = MAP.edges, len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  /** Puts a junction on an existing road at its closest point to (x, z). */
  const split = (a, b, x, z) => { const i = E.findIndex((e) => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a)), e = E[i], P = [N[e[0]], ...e[4], N[e[1]]]; let k = 1, best = 1e9, at = null; for (let j = 1; j < P.length; j++) { const [p, q] = [P[j - 1], P[j]], d = len(p, q), t = Math.min(1, Math.max(0, ((x - p[0]) * (q[0] - p[0]) + (z - p[1]) * (q[1] - p[1])) / (d * d))), c = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], w = len(c, [x, z]); if (w < best) { best = w; k = j; at = c; } } const id = N.push(at) - 1, far = (p) => len(p, at) > 14; E.splice(i, 1, [e[0], id, e[2], e[3], P.slice(1, k).filter(far)], [id, e[1], e[2], e[3], P.slice(k, -1).filter(far)]); return id; };
  const t1 = split(155, 151, 1277, -836), t2 = split(155, t1, 1229, -756), f1 = split(109, 54, 1405, -670), circle = N.push([1338, -729, 11]) - 1;
  E.push([150, t1, 0, 'Ghazi Salahuddin Road', [[1207, -934], [1243, -884]]], [t1, circle, 1, 'Ghazi Salahuddin Road', [[1297, -800], [1318, -764]]], [circle, f1, 1, 'Fatima Jinnah Road', [[1360, -711], [1384, -690]]], [t2, circle, 0, 'Johar Road', [[1264, -749], [1301, -739]]]);
  const mid = N.push([1802, -792]) - 1, end = N.push([2104, -706, 11]) - 1; E.push([108, mid, 1, 'Shahrah-e-Faisal', [[1692, -797], [1748, -800]]], [mid, end, 1, 'National Highway', [[1862, -776], [1924, -755], [1986, -735], [2046, -718]]]);
  AREAS.push(['Muhammad Ali Society', 24.8745, 67.0885, 'house', [66, 42], 7, 0.96], ['Shah Faisal Colony', 24.8755, 67.1045, 'low', [78, 46], 7, 0.94], ['Malir', 24.8795, 67.1135, 'low', [80, 48], 7, 0.86], ['KDA Scheme 1', 24.8868, 67.0862, 'house', [92, 58], 8, 0.95]); MAP.areas.push([1330, -748, 0.504], [1735, -720, 0.05], [1985, -790, -0.32], [1268, -1075, 1.184]);
}
export const { HALF, LIMIT, K } = MAP;
export const SEA = -1.6; // sea level; the city sits at y = 0
export const geoX = (lon) => ((lon - MAP.LON0) * 101000) / K, geoZ = (lat) => (-(lat - MAP.LAT0) * 110800) / K;
export const SEA_MASK = MAP.sea, RAILS = MAP.rail, NODES = MAP.nodes, EDGES = MAP.edges;

export const LANDMARKS = {}, VIEWS = [];
for (const [k, l] of Object.entries(PLACES)) {
  const [x, z, yaw, rx, rz] = MAP.places[k]; LANDMARKS[k] = { ...l, pos: [x, z], yaw };
  if (rx !== undefined) VIEWS.push([k, rx, rz, Math.min(l.r * 0.86, 70)]);
}
/** FAST's campus, on the south side of the highway. */
LANDMARKS.fast = { name: 'FAST University', ur: 'فاسٹ یونیورسٹی', pos: [1938, -646], yaw: 2.82, r: 60, park: true }; VIEWS.push(['fast', 1965, -742, 46]);
export const DISTRICTS = AREAS.map(([name, , , style, block, st, density], i) => [...MAP.areas[i], style, block, st, density, name]);

// The rally, in riding order. Each stop snaps to the road beside its landmark.
export const CHECKPOINTS = [
  { place: 'stadium', name: 'National Stadium', ur: 'نیشنل اسٹیڈیم', note: 'Home of Pakistan cricket since 1955.' },
  { place: 'mazar', name: 'Mazar-e-Quaid', ur: 'مزارِ قائد', note: 'The white marble resting place of Muhammad Ali Jinnah.' },
  { place: 'empress', name: 'Empress Market', ur: 'ایمپریس مارکیٹ', note: 'Saddar’s clock tower. Spices, dry fruit, and no parking since 1889.' },
  { place: 'kmc', name: 'KMC Building', ur: 'کے ایم سی بلڈنگ', note: 'The old city hall and its clock tower, opened in 1932.' },
  { place: 'tower', name: 'Merewether Tower', ur: 'میری ویدر ٹاور', note: 'Known simply as “Tower” to every bus conductor in the city.' },
  { place: 'hbl', name: 'I.I. Chundrigar Road', ur: 'آئی آئی چندریگر روڈ', note: 'Pakistan’s Wall Street, under Habib Bank Plaza.' },
  { place: 'frere', name: 'Frere Hall', ur: 'فریئر ہال', note: 'A Venetian-Gothic hall from 1865. Sadequain painted its ceiling.' },
  { place: 'tooba', name: 'Masjid-e-Tooba', ur: 'مسجدِ طوبیٰ', note: 'One huge dome and not a single pillar holding it up.' },
  { place: 'teen', name: 'Teen Talwar', ur: 'تین تلوار', note: 'Three marble swords for Unity, Faith and Discipline.' },
  { place: 'doT', name: 'Do Talwar', ur: 'دو تلوار', note: 'Two swords. Half of Clifton gives directions from here.' },
  { place: 'bagh', name: 'Clifton', ur: 'کلفٹن', note: 'Bagh Ibne Qasim, one of the biggest parks in the city, right by the sea.' },
  { at: [24.7985, 67.0385], name: 'Sea View', ur: 'سی ویو', note: 'The beach at last. Time for chai and a camel ride.' },
];
export const START = { at: [24.9112, 67.0878], heading: -1.0 }; // University Road in Gulshan, facing Hassan Square

export const MAP_LABELS = [
  ['M. Ali Society', 24.8772, 67.0868], ['Shah Faisal Colony', 24.8722, 67.1052],
  ['Arabian Sea', 24.7935, 67.012], ['Karachi Harbour', 24.8395, 66.9815], ['Keamari', 24.8235, 66.9905], ['Lyari', 24.8715, 66.9935], ['Saddar', 24.8545, 67.024],
  ['Clifton', 24.8245, 67.0255], ['DHA', 24.808, 67.0605], ['PECHS', 24.8705, 67.0625], ['Gulshan', 24.9085, 67.0905], ['Korangi', 24.8415, 67.0935], ['Nazimabad', 24.9025, 67.028], ['Chinna Creek', 24.843, 67.0085],
];
