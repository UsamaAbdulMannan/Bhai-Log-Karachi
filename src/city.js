// The city: real roads, coast and landmark positions from OpenStreetMap, at one quarter scale.
import MAP from './data/karachi.json';
import { PLACES, AREAS } from './places.js';

export const { HALF, LIMIT, K } = MAP;
export const SEA = -1.6; // sea level; the city sits at y = 0
export const geoX = (lon) => ((lon - MAP.LON0) * 101000) / K, geoZ = (lat) => (-(lat - MAP.LAT0) * 110800) / K;
export const SEA_MASK = MAP.sea, RAILS = MAP.rail, NODES = MAP.nodes, EDGES = MAP.edges;

export const LANDMARKS = {}, VIEWS = [];
for (const [k, l] of Object.entries(PLACES)) {
  const [x, z, yaw, rx, rz] = MAP.places[k]; LANDMARKS[k] = { ...l, pos: [x, z], yaw };
  if (rx !== undefined) VIEWS.push([k, rx, rz, Math.min(l.r * 0.86, 70)]);
}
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
  ['Arabian Sea', 24.7935, 67.012], ['Karachi Harbour', 24.8395, 66.9815], ['Keamari', 24.8235, 66.9905], ['Lyari', 24.8715, 66.9935], ['Saddar', 24.8545, 67.024],
  ['Clifton', 24.8245, 67.0255], ['DHA', 24.808, 67.0605], ['PECHS', 24.8705, 67.0625], ['Gulshan', 24.9085, 67.0905], ['Korangi', 24.8415, 67.0935], ['Nazimabad', 24.9025, 67.028], ['Chinna Creek', 24.843, 67.0085],
];
