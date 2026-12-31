// Headlights of the nine bikes, shaped from front views of the makers' own units. T and B are the top and bottom of the glass in the side photo; w is its width in metres.
const half = (P) => [...P, ...P.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
const SHAPE = {
  shield: half([[0, -1], [0.3, -0.94], [0.55, -0.74], [0.73, -0.42], [0.86, 0], [0.94, 0.45], [1, 0.9], [0.96, 1], [0.8, 0.92], [0.55, 0.87], [0.28, 0.88], [0, 0.9]]),
  square: half([[0, -1], [0.45, -0.98], [0.7, -0.88], [0.82, -0.62], [0.9, 0], [0.98, 0.6], [0.97, 0.82], [0.87, 0.93], [0.5, 0.98], [0, 1]]),
  smile: half([[0, -1], [0.38, -0.95], [0.66, -0.76], [0.85, -0.36], [0.97, 0.25], [1, 0.82], [0.94, 1], [0.78, 0.92], [0.54, 0.7], [0.28, 0.56], [0, 0.52]]),
  heart: half([[0, -1], [0.2, -0.92], [0.48, -0.66], [0.71, -0.3], [0.86, 0.12], [0.94, 0.52], [1, 0.88], [0.93, 0.98], [0.72, 0.9], [0.48, 0.87], [0.24, 0.93], [0, 0.98]]),
  // the four below are traced over front photos of the genuine units
  cb150: half([[0, -1], [0.2, -0.975], [0.37, -0.88], [0.55, -0.66], [0.71, -0.33], [0.8, 0], [0.86, 0.35], [0.93, 0.7], [1, 0.97], [0.95, 1], [0.76, 0.87], [0.5, 0.71], [0.25, 0.62], [0, 0.59]]),
  cb125: half([[0, -1], [0.16, -0.95], [0.34, -0.85], [0.54, -0.7], [0.68, -0.42], [0.78, -0.07], [0.86, 0.28], [0.93, 0.62], [1, 0.94], [0.93, 1], [0.6, 0.83], [0.3, 0.77], [0, 0.75]]),
  pridor: half([[0, -1], [0.4, -1], [0.58, -0.96], [0.68, -0.8], [0.76, -0.5], [0.87, 0], [0.97, 0.5], [1, 0.8], [0.93, 0.96], [0.7, 1], [0.35, 1], [0, 1]]),
  gr150: half([[0, -1], [0.14, -0.94], [0.42, -0.72], [0.68, -0.39], [0.81, -0.05], [0.9, 0.34], [0.97, 0.66], [0.98, 0.82], [0.87, 0.85], [0.55, 0.92], [0.28, 0.98], [0, 1]]),
  oblong: Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * 6.28318, c = Math.cos(a), s = Math.sin(a), n = 2 / 5.5; return [Math.sign(c) * Math.abs(c) ** n, Math.sign(s) * Math.abs(s) ** n]; }),
  round: Array.from({ length: 32 }, (_, i) => [Math.cos((i / 32) * 6.28318), Math.sin((i / 32) * 6.28318)]),
};
// cowl rings: width, height above, height below (times the glass), and how far back
const FAIR = [[1.02, 1.02, 1.02, 0.001], [1.1, 1.08, 1.09, 0.012], [1.17, 1.16, 1.12, 0.042], [1.16, 1.22, 1.04, 0.092], [0.98, 1.14, 0.74, 0.142], [0.5, 0.7, 0.3, 0.17]];
export const LAMPS = {
  cb150: { T: [211, 129], B: [188, 181], w: 0.216, h: 0.178, shape: 'cb150', art: 'cb150', bulge: 0.02, wrap: 0.052,
    face: { m: 'cb150', P: [[0, -1.13], [0.36, -1.0], [0.62, -0.72], [0.82, -0.34], [0.93, 0.02], [1.0, 0.4], [1.1, 0.8], [1.2, 1.16], [1.02, 1.34], [0.72, 1.36], [0.4, 1.42], [0, 1.44]], sweep: [0.05, 0.034], back: [0.96, -0.02] },
    screen: { m: 'glass', P: [[0, 0.95], [0.4, 1.06], [0.74, 1.24], [0.84, 1.42], [0.7, 1.86], [0.47, 2.4], [0.2, 2.84], [0, 2.9]], lean: 0.24, lift: 0.012, curve: 0.034 }, badge: ['HONDA', 1.24, 0.42, '#d9dee2', 'glass'] },
  cb125f: { T: [222, 137], B: [199, 183], w: 0.208, h: 0.17, shape: 'cb125', art: 'cb125', bulge: 0.018, wrap: 0.05,
    face: { m: 'cb125', P: [[0, -1.14], [0.24, -1.06], [0.62, -0.84], [0.84, -0.46], [0.96, -0.06], [1.06, 0.34], [1.18, 0.74], [1.24, 1.08], [1.06, 1.2], [0.7, 1.12], [0.35, 1.08], [0, 1.06]], sweep: [0.055, 0.03], back: [0.97, -0.02] },
    screen: { m: 'glass', P: [[0, 0.86], [0.45, 0.9], [0.86, 1.02], [0.98, 1.16], [0.94, 1.8], [0.84, 2.5], [0.7, 2.86], [0.36, 2.98], [0, 3.0]], lean: 0.32, lift: 0.006, curve: 0.046 }, badge: ['HONDA', 1.5, 0.5, '#e6eaee', 'glass'] },
  cg150: { T: [187, 117], B: [177, 171], w: 0.178, shape: 'round', art: 'led', bulge: 0.012, wrap: 0, rim: ['black', 0.0105], rim2: ['chrome', 0.0035], bucket: { m: 'black', d: 0.105, k: 0.45 }, ears: 'chrome' },
  cg125: { T: [199, 131], B: [194, 168], w: 0.172, shape: 'oblong', art: 'flute', bulge: 0.013, wrap: 0.006, rim: ['chrome', 0.0075], bucket: { m: 'black', d: 0.098, k: 0.7 }, ears: 'black' },
  cd70: { T: [188.6, 128.5], B: [184.6, 159.5], w: 0.138, h: 0.096, shape: 'oblong', art: 'flute', bulge: 0.013, wrap: 0.005, rim: ['chrome', 0.0062], bucket: { m: 'black', d: 0.082, k: 0.7 }, ears: 'paint' },
  pridor: { T: [217, 121], B: [196, 166], w: 0.192, h: 0.157, shape: 'pridor', art: 'pridor', bulge: 0.02, wrap: 0.03,
    face: { m: 'pridor', P: [[0, -1.5], [0.36, -1.46], [0.62, -1.24], [0.8, -0.84], [0.93, -0.36], [1.05, 0.12], [1.2, 0.6], [1.42, 1.06], [1.5, 1.32], [1.12, 1.3], [0.6, 1.22], [0, 1.2]], sweep: [0.06, 0.05], back: [0.97, 0] },
    screen: { m: 'smoke', P: [[0, 1.04], [0.5, 1.05], [0.94, 1.12], [1.08, 1.3], [1.0, 1.8], [0.84, 2.24], [0.5, 2.42], [0.2, 2.26], [0, 2.14]], lean: 0.46, lift: 0.01, curve: 0.03, humps: 0.022 }, slot: [-1.24, 0.42, 0.13] },
  gd110: { T: [604, 164], B: [625, 224], w: 0.202, shape: 'smile', art: 'multi', bulge: 0.024, wrap: 0.05, skin: 'paint', cowl: [[1.02, 1.02, 1.02, 0.001], [1.1, 1.06, 1.12, 0.01], [1.2, 1.18, 1.26, 0.045], [1.2, 1.3, 1.2, 0.105], [0.96, 1.16, 0.8, 0.16], [0.5, 0.7, 0.3, 0.19]], visor: { m: 'glass', at: 0.5, w: [0.098, 0.07], h: 0.195, back: 0.62 } },
  gs150: { T: [602, 161], B: [608, 222], w: 0.172, shape: 'round', art: 'round', bulge: 0.016, wrap: 0, rim: ['chrome', 0.0085], bucket: { m: 'chrome', d: 0.1, k: 0.42 }, ears: 'black' },
  gr150: { T: [606, 160], B: [635, 236], w: 0.2, h: 0.206, shape: 'gr150', art: 'gr150', bulge: 0.026, wrap: 0.055,
    face: { m: 'paint', P: [[0, -1.2], [0.2, -1.12], [0.52, -0.86], [0.8, -0.47], [0.94, -0.06], [1.02, 0.36], [1.1, 0.8], [1.18, 1.26], [1.24, 1.7], [1.1, 1.72], [0.62, 1.56], [0.3, 1.58], [0, 1.6]], sweep: [0.055, 0.03], back: [0.97, 0] },
    screen: { m: 'glass', P: [[0, 1.5], [0.4, 1.5], [0.86, 1.62], [0.94, 1.76], [0.84, 2.12], [0.68, 2.6], [0.34, 2.78], [0, 2.8]], lean: 0.36, lift: 0.008, curve: 0.036 }, badge: ['SUZUKI', 1.2, 0.6, '#f4f6f7', 'cowl'] },
};
/** The glass edge in metres, h tall, resampled to n even-handed points and rounded off. */
export function edge(L, h, n = 72, own) { const P = own ? half(own) : SHAPE[L.shape], N = P.length, cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), D = []; for (let i = 0; i < N; i++) for (let k = 0; k < 8; k++) { const q = (j) => P[(i + j + N) % N]; D.push([0, 1].map((e) => cr(q(-1)[e], q(0)[e], q(1)[e], q(2)[e], k / 8))); } const S = D.map(([x, y]) => [(x * L.w) / 2, (y * h) / 2]), len = [0]; for (let i = 1; i <= S.length; i++) { const a = S[i - 1], b = S[i % S.length]; len.push(len[i - 1] + Math.hypot(a[0] - b[0], a[1] - b[1])); } const O = []; let j = 0; for (let i = 0; i < n; i++) { const t = (i / n) * len.at(-1); while (len[j + 1] < t) j++; const f = (t - len[j]) / (len[j + 1] - len[j] || 1), a = S[j], b = S[(j + 1) % S.length]; O.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); } return O; }
/** Where the lamp's picture sits on the light version's paint sheet. */
export const LAMPUV = [0.886, 0.004, 0.994, 0.06];
/** The glass fills the top of the lamp's picture; the maker's name sits in a strip below. */
export const GLASSV = 0.9;
