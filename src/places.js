// Real places, by latitude and longitude. tools/build-map.mjs snaps them onto the road network.
// foot: how close a road may come; r: ground kept clear of ordinary buildings.
/** The playable area, as rectangles that overlap: [x0, x1, z0, z1]. The old square, Gulshan north of it, Lucky One, and the whole north-east: Gulistan-e-Johar, the airport side and the road out past FAST. */
export const RECTS = [[-1640, 1640, -1640, 1640], [620, 1640, -2075, -1600], [1130, 1700, -2520, -2000], [1560, 2730, -2520, -470]];
export const inBounds = (x, z, pad = 0) => RECTS.some(([a, b, c, d]) => x > a - pad && x < b + pad && z > c - pad && z < d + pad);
/** How far inside the playable area a point is, and the shortest way back in when it is not: [depth, dx, dz]. */
export function inside(x, z) { let best = [-1e9, 0, 0]; for (const [a, b, c, d] of RECTS) { const e = [[x - a, 1, 0], [b - x, -1, 0], [z - c, 0, 1], [d - z, 0, -1]].sort((p, q) => p[0] - q[0])[0]; if (e[0] > best[0]) best = e; } return best; }
export const PLACES = {
  tower: { name: 'Merewether Tower', ur: 'میری ویدر ٹاور', at: [24.8489, 66.9974], ring: 11, r: 14 },
  teen: { name: 'Teen Talwar', ur: 'تین تلوار', at: [24.8338, 67.0337], ring: 13, r: 14 },
  doT: { name: 'Do Talwar', ur: 'دو تلوار', at: [24.821, 67.0341], ring: 13, r: 14 },
  mazar: { name: 'Mazar-e-Quaid', ur: 'مزارِ قائد', at: [24.8747, 67.0393], foot: 46, r: 72, scale: 0.72, park: true },
  frere: { name: 'Frere Hall', ur: 'فریئر ہال', at: [24.8475, 67.0331], foot: 30, r: 56, park: true },
  empress: { name: 'Empress Market', ur: 'ایمپریس مارکیٹ', at: [24.8625, 67.0295], foot: 42, r: 50 },
  kmc: { name: 'KMC Building', ur: 'کے ایم سی', at: [24.8555, 67.0077], foot: 40, r: 48 },
  hbl: { name: 'HBL Plaza', ur: 'حبیب بینک پلازہ', at: [24.8499, 67.0055], foot: 27, r: 32 },
  mohatta: { name: 'Mohatta Palace', ur: 'موہٹہ پیلس', at: [24.8143, 67.0327], foot: 28, r: 46, park: true },
  shrine: { name: 'Abdullah Shah Ghazi Shrine', ur: 'عبداللہ شاہ غازی', at: [24.8104, 67.0305], foot: 42, r: 46 },
  icon: { name: 'Icon Tower', ur: 'آئیکون ٹاور', at: [24.8116, 67.0287], foot: 40, r: 42 },
  bagh: { name: 'Bagh Ibne Qasim', ur: 'باغ ابنِ قاسم', at: [24.8085, 67.0246], foot: 60, r: 70, park: true },
  dolmen: { name: 'Dolmen Mall Clifton', ur: 'ڈولمن مال کلفٹن', at: [24.8021, 67.0302], foot: 48, r: 52 },
  tooba: { name: 'Masjid-e-Tooba', ur: 'مسجدِ طوبیٰ', at: [24.8433, 67.0542], foot: 56, r: 64, park: true },
  stadium: { name: 'National Stadium', ur: 'نیشنل اسٹیڈیم', at: [24.8953, 67.0816], foot: 86, r: 90 },
};
// name, lat, lon, building style, block [w, d], street width, density
export const AREAS = [
  ['Kharadar', 24.8515, 67.0015, 'old', [72, 46], 7, 0.97], ['Lyari', 24.867, 66.998, 'low', [64, 40], 6, 0.97], ['Lyari', 24.879, 66.985, 'low', [64, 40], 6, 0.96], ['SITE', 24.898, 66.995, 'low', [80, 50], 8, 0.85],
  ['Chundrigar', 24.8475, 67.0085, 'office', [96, 58], 8, 0.92], ['Saddar', 24.858, 67.0265, 'old', [78, 48], 7.5, 0.97], ['Saddar', 24.8625, 67.0165, 'old', [76, 48], 7, 0.97], ['Garden', 24.874, 67.0215, 'old', [78, 48], 7, 0.95],
  ['Civil Lines', 24.849, 67.03, 'apt', [90, 54], 8, 0.88], ['Cantt', 24.845, 67.046, 'apt', [96, 58], 9, 0.7], ['Bath Island', 24.833, 67.0255, 'apt', [90, 56], 8, 0.88], ['Clifton', 24.8265, 67.031, 'apt', [90, 54], 8, 0.92], ['Clifton', 24.819, 67.024, 'apt', [90, 54], 8, 0.92], ['Clifton', 24.8165, 67.038, 'house', [92, 58], 8, 0.95],
  ['DHA', 24.8315, 67.055, 'house', [92, 58], 8, 0.95], ['DHA', 24.832, 67.0735, 'house', [92, 58], 8, 0.93], ['DHA', 24.8175, 67.0525, 'house', [92, 58], 8, 0.95], ['DHA', 24.814, 67.0665, 'house', [92, 58], 8, 0.95], ['DHA', 24.805, 67.0425, 'house', [92, 60], 8, 0.95], ['DHA', 24.8015, 67.0565, 'house', [92, 60], 8, 0.95], ['DHA', 24.794, 67.0675, 'house', [92, 60], 8, 0.95],
  ['Mehmoodabad', 24.8545, 67.071, 'low', [74, 44], 6.5, 0.96], ['Korangi', 24.846, 67.0915, 'low', [80, 48], 7, 0.92], ['PECHS', 24.866, 67.0605, 'apt', [88, 54], 8, 0.92], ['PECHS', 24.8765, 67.0665, 'house', [90, 56], 8, 0.93], ['Bahadurabad', 24.8855, 67.0715, 'apt', [88, 54], 8, 0.93], ['Karsaz', 24.869, 67.0845, 'apt', [92, 56], 8, 0.86],
  ['Soldier Bazaar', 24.879, 67.0315, 'old', [78, 48], 7, 0.95], ['Jamshed Town', 24.8855, 67.045, 'apt', [86, 52], 7.5, 0.94], ['PIB Colony', 24.8935, 67.0535, 'low', [76, 46], 6.5, 0.95], ['Nazimabad', 24.902, 67.0245, 'low', [84, 48], 7, 0.94], ['Liaquatabad', 24.9035, 67.0425, 'low', [76, 46], 6.5, 0.96], ['Gulshan', 24.9115, 67.0885, 'apt', [88, 54], 8, 0.94], ['Gulshan', 24.9175, 67.0965, 'apt', [88, 54], 8, 0.93], ['Gulshan', 24.9165, 67.082, 'apt', [88, 52], 8, 0.94], ['Gulshan', 24.9035, 67.0735, 'apt', [92, 56], 8, 0.92], ['Dalmia', 24.8995, 67.094, 'low', [76, 46], 7, 0.94],
  ['Port', 24.8265, 66.984, 'port', [90, 50], 8, 0], ['Keamari', 24.816, 66.9905, 'low', [80, 48], 7, 0.75],
];
