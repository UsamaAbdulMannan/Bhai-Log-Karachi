// Small helpers for the car specs.
/** Photos shrink what is further away: scale traced [z, y] points to the maker's own dimensions. */
export const fit = (kz, ky) => (P) => P.map(([z, y, ...r]) => [z * kz, y * ky, ...r]);
/** The same for profiles written as [y, z]. */
export const fitY = (kz, ky) => (P) => P.map(([y, z, ...r]) => [y * ky, z * kz, ...r]);
export const E5 = (w1, w2, a = 0) => [0.18, 0, w1, 0.97, a, w2];
/** Round fog lamp in its bezel. */
export const fog = (d, M, x, y, r) => { d.disc('f', x, y, r * 1.3, M.gloss); d.disc('f', x, y, r, M.chrome); d.disc('f', x, y, r * 0.78, M.fog); };
/** Projector headlamp: dark bowl, bright lens. */
export const eye = (d, M, x, y, r) => { d.disc('f', x, y, r, M.lens); d.disc('f', x, y, r * 0.8, M.gloss); d.disc('f', x, y, r * 0.62, M.bulb); };
/** Dark plastic around a wheel arch. */
export const arch = (z, y, r, a = -14, b = 194) => Array.from({ length: 19 }, (_, i) => { const t = ((a + ((b - a) * i) / 18) * Math.PI) / 180; return [z + Math.cos(t) * r, y + Math.sin(t) * r]; });
/** Tall-car flanks: a shoulder line, hollow doors and a tucked-in waist. */
export const flanks = (sh, up = 1.1) => [[0.18, -0.07], [0.3, -0.03], [0.4, -0.004], [0.55, -0.02], [0.72, -0.026], [sh, 0, 1], [up, -0.02], [up + 0.18, -0.07]];
/** Cabin half-widths by height for a car hw wide and H tall with its windows starting at b. */
export const cabin = (hw, b, H, lean = 1) => [[b - 0.12, hw * 0.945], [b, hw * 0.93], [b + (H - b) * 0.25, hw * (0.93 - 0.045 * lean)], [b + (H - b) * 0.5, hw * (0.93 - 0.1 * lean)], [b + (H - b) * 0.72, hw * (0.93 - 0.17 * lean)], [b + (H - b) * 0.88, hw * (0.93 - 0.25 * lean)], [H - 0.02, hw * (0.93 - 0.35 * lean)], [H + 0.02, hw * (0.93 - 0.46 * lean)]];
