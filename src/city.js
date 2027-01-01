// The city: real roads, coast and landmark positions from OpenStreetMap, at one quarter scale.
import MAP from './data/karachi.json';
import { PLACES, AREAS } from './places.js';

/** Roads the arterial map leaves out: Muhammad Ali Society's own, and Shahrah-e-Faisal carried on to the National Highway. That last stretch is far shorter than the real one. */
{
  MAP.extra = []; const LAT = (z) => MAP.LAT0 - (z * MAP.K) / 110800, LON = (x) => MAP.LON0 + (x * MAP.K) / 101000;
  const N = MAP.nodes, E = MAP.edges, len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  /** Puts a junction on an existing road at its closest point to (x, z). */
  const split = (a, b, x, z) => { const i = E.findIndex((e) => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a)), e = E[i], P = [N[e[0]], ...e[4], N[e[1]]]; let k = 1, best = 1e9, at = null; for (let j = 1; j < P.length; j++) { const [p, q] = [P[j - 1], P[j]], d = len(p, q), t = Math.min(1, Math.max(0, ((x - p[0]) * (q[0] - p[0]) + (z - p[1]) * (q[1] - p[1])) / (d * d))), c = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], w = len(c, [x, z]); if (w < best) { best = w; k = j; at = c; } } const id = N.push(at) - 1, far = (p) => len(p, at) > 14; E.splice(i, 1, [e[0], id, e[2], e[3], P.slice(1, k).filter(far)], [id, e[1], e[2], e[3], P.slice(k, -1).filter(far)]); return id; };
  const t1 = split(155, 151, 1277, -836), t2 = split(155, t1, 1229, -756), f1 = split(109, 54, 1405, -670), circle = N.push([1338, -729, 11]) - 1;
  E.push([150, t1, 0, 'Ghazi Salahuddin Road', [[1207, -934], [1243, -884]]], [t1, circle, 1, 'Ghazi Salahuddin Road', [[1297, -800], [1318, -764]]], [circle, f1, 1, 'Fatima Jinnah Road', [[1360, -711], [1384, -690]]], [t2, circle, 0, 'Johar Road', [[1264, -749], [1301, -739]]]);
  const mid = N.push([1802, -792]) - 1, end = N.push([2104, -706, 11]) - 1; E.push([108, mid, 1, 'Shahrah-e-Faisal', [[1692, -797], [1748, -800]]], [mid, end, 1, 'National Highway', [[1862, -776], [1924, -755], [1986, -735], [2046, -718]]]);
  /* Sindhi Muslim Food Walk: from the Sindhi Muslim roundabout west through Block A, closed to cars. And Bahadurabad's Char Minar on its own roundabout. */
  { const sm = split(58, 59, 471, -402), ms = split(70, 160, 245, -342); N[sm][2] = 7; E.push([sm, ms, 2, 'Sindhi Muslim Food Walk', [[440, -408], [400, -414], [360, -419], [320, -420], [285, -410], [260, -384]]]); N[split(16, 106, 724, -1004)][2] = 9; }
  /* Gulistan-e-Johar and the airport side, on the lines of the real roads. The airport itself stands nearer than it should. */
  {
    const J = (x, z, ring) => N.push(ring ? [x, z, ring] : [x, z]) - 1, by = (x, z) => N.reduce((b, n, i) => (len(n, [x, z]) < len(N[b], [x, z]) ? i : b), 0), uni = by(1639, -2015), rmr = by(1639, -1849), sta = by(1639, -1363), one = by(1435, -2073);
    const ned = J(1895, -2203), kamran = J(2568, -2097), mosam = J(2587, -2435), mor = J(1925, -1600), mill = J(2006, -1480), chow = J(2262, -1785, 9), pehl = J(2598, -1605), hill = J(2036, -2056), hill2 = J(2460, -1980), drigh = J(2250, -1078), star = J(2600, -1082), apt = J(2610, -1235);
    E.push([uni, ned, 1, 'University Road', [[1706, -2071], [1757, -2115], [1807, -2153]]], [ned, mosam, 1, 'University Road', [[1950, -2232], [2034, -2273], [2090, -2298], [2148, -2319], [2200, -2336], [2255, -2351], [2310, -2367], [2366, -2382], [2420, -2397], [2475, -2411], [2530, -2423]]], [mosam, J(2728, -2466), 1, 'University Road', [[2640, -2446], [2693, -2458]]],
      [rmr, mor, 1, 'Rashid Minhas Road', [[1680, -1815], [1722, -1780], [1783, -1729], [1843, -1678], [1885, -1638]]], [mor, mill, 1, 'Rashid Minhas Road', [[1950, -1566], [1980, -1524]]], [mill, drigh, 1, 'Rashid Minhas Road', [[2033, -1440], [2058, -1400], [2081, -1360], [2119, -1298], [2142, -1262], [2165, -1227], [2207, -1162], [2230, -1122]]], [one, J(1250, -2500), 1, 'Rashid Minhas Road', [[1382, -2144], [1340, -2200], [1300, -2256], [1272, -2310], [1256, -2361], [1250, -2430]]],
      [sta, mill, 1, 'Stadium Road', [[1675, -1375], [1711, -1389], [1760, -1413], [1812, -1438], [1866, -1457], [1920, -1470], [1962, -1478]]], [mor, chow, 1, 'Professor Ghafoor Ahmed Road', [[1970, -1580], [2024, -1606], [2085, -1650], [2144, -1695], [2200, -1738]]], [chow, pehl, 1, 'Johar Chowrangi Road', [[2310, -1752], [2365, -1712], [2415, -1688], [2464, -1667], [2530, -1638]]], [chow, hill, 1, 'Johar Chowrangi Road', [[2222, -1832], [2184, -1878], [2146, -1922], [2110, -1968], [2070, -2016]]], [hill, ned, 1, 'Johar Chowrangi Road', [[1990, -2110], [1940, -2160]]],
      [chow, hill2, 1, 'Johar Road', [[2315, -1830], [2362, -1879], [2408, -1927]]], [hill2, kamran, 1, 'Johar Road', [[2500, -2020], [2535, -2058]]], [kamran, mosam, 1, 'Johar Road', [[2588, -2150], [2602, -2205], [2610, -2257], [2606, -2312], [2597, -2368]]], [hill, hill2, 0, 'Johar Hill Road', [[2085, -2100], [2143, -2136], [2205, -2148], [2267, -2146], [2320, -2130], [2372, -2096], [2420, -2040]]], [pehl, hill2, 0, 'Pehlwan Goth Road', [[2615, -1655], [2628, -1704], [2650, -1760], [2664, -1814], [2640, -1870], [2590, -1915], [2530, -1948]]],
      [mid, drigh, 1, 'Shahrah-e-Faisal', [[1858, -826], [1900, -880], [1945, -930], [1988, -968], [2035, -1002], [2090, -1030], [2143, -1050], [2200, -1068]]], [drigh, star, 1, 'Shahrah-e-Faisal', [[2305, -1083], [2360, -1085], [2440, -1084], [2520, -1083]]], [star, J(2728, -1081), 1, 'Shahrah-e-Faisal', [[2660, -1082]]], [star, apt, 1, 'Airport Road', [[2602, -1130], [2606, -1185]]]);
    for (const [name, x, z, style, block, st, dens, ang] of [['Gulistan-e-Johar', 2110, -1800, 'apt', [88, 54], 8, 0.94, -0.64], ['Gulistan-e-Johar', 2420, -1820, 'apt', [88, 54], 8, 0.93, 0.44], ['Gulistan-e-Johar', 2210, -2030, 'apt', [88, 54], 8, 0.9, 0.3], ['Gulistan-e-Johar', 2430, -2230, 'apt', [88, 54], 8, 0.92, 0.22], ['Gulistan-e-Johar', 2130, -1560, 'apt', [88, 54], 8, 0.92, 0.5], ['Gulshan', 1790, -1960, 'apt', [88, 54], 8, 0.92, 0.73], ['Gulshan', 1740, -1590, 'apt', [88, 54], 8, 0.9, 0.7], ['Gulshan', 1420, -2280, 'apt', [88, 54], 8, 0.92, -0.9], ['Drigh Road', 1960, -1170, 'low', [78, 46], 7, 0.9, 0.5], ['Drigh Road', 2400, -1230, 'low', [78, 46], 7, 0.72, 0.02], ['Shah Faisal Colony', 2330, -930, 'low', [78, 46], 7, 0.92, 0], ['Karachi University', 2110, -2560, 'house', [120, 90], 9, 0.1, 0.25], ['Airport', 2610, -1330, 'port', [90, 60], 9, 0, 0]]) { AREAS.push([name, LAT(z), LON(x), style, block, st, dens]); MAP.extra.push([x, z, ang]); }
  }
  AREAS.push(['Muhammad Ali Society', 24.8745, 67.0885, 'house', [66, 42], 7, 0.96], ['Shah Faisal Colony', 24.8755, 67.1045, 'low', [78, 46], 7, 0.94], ['Malir', 24.8795, 67.1135, 'low', [80, 48], 7, 0.86], ['KDA Scheme 1', 24.8868, 67.0862, 'house', [92, 58], 8, 0.95]); MAP.areas.push(...MAP.extra, [1330, -748, 0.504], [1735, -720, 0.05], [1985, -790, -0.32], [1268, -1075, 1.184]);
}
export const { K } = MAP;
/** The ground: a square of side SPAN whose north-west corner is (X0, Z0). The surveyed coastline covers the first 4480 m of it from the south-west; beyond that is dry land. */
export const SPAN = 5152, X0 = -2240, Z0 = -2912;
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
  { place: 'hbl', name: 'I.I. Chundrigar Road', ur: 'آئی آئی چندریگر روڈ', note: 'Pakistan’s Wall Street, under HBL Plaza.' },
  { place: 'frere', name: 'Frere Hall', ur: 'فریئر ہال', note: 'A Venetian-Gothic hall from 1865. Sadequain painted its ceiling.' },
  { place: 'tooba', name: 'Masjid-e-Tooba', ur: 'مسجدِ طوبیٰ', note: 'One huge dome and not a single pillar holding it up.' },
  { place: 'teen', name: 'Teen Talwar', ur: 'تین تلوار', note: 'Three marble swords for Unity, Faith and Discipline.' },
  { place: 'doT', name: 'Do Talwar', ur: 'دو تلوار', note: 'Two swords. Half of Clifton gives directions from here.' },
  { place: 'bagh', name: 'Clifton', ur: 'کلفٹن', note: 'Bagh Ibne Qasim, one of the biggest parks in the city, right by the sea.' },
  { at: [24.7985, 67.0385], name: 'Sea View', ur: 'سی ویو', note: 'The beach at last. Time for chai and a camel ride.' },
];
export const START = { at: [24.9112, 67.0878], heading: -1.0 }; // University Road in Gulshan, facing Hassan Square

export const MAP_LABELS = [
  ['SMCHS', 24.8652, 67.0505],
  ['M. Ali Society', 24.8772, 67.0868], ['Shah Faisal Colony', 24.8722, 67.1052],
  ['Arabian Sea', 24.7935, 67.012], ['Karachi Harbour', 24.8395, 66.9815], ['Keamari', 24.8235, 66.9905], ['Lyari', 24.8715, 66.9935], ['Saddar', 24.8545, 67.024],
  ['Clifton', 24.8245, 67.0255], ['DHA', 24.808, 67.0605], ['PECHS', 24.8705, 67.0625], ['Gulshan', 24.9085, 67.0905], ['Gulistan-e-Johar', 24.9155, 67.1245], ['Bahadurabad', 24.8848, 67.0712], ['Karachi University', 24.9405, 67.1196], ['Airport', 24.8965, 67.1395], ['Korangi', 24.8415, 67.0935], ['Nazimabad', 24.9025, 67.028], ['Chinna Creek', 24.843, 67.0085],
];
