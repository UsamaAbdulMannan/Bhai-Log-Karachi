// Bikes are written in the pixels of the makers' own side photos (800 wide). ref ties two axles and the ground to metres.
/** Photo pixels to [z forward, y up]. */
export function toMetres({ F, R, gF, gR, wb }) { const dir = Math.sign(R[0] - F[0]), k = wb / Math.abs(R[0] - F[0]), mx = (F[0] + R[0]) / 2, g = (x) => gF + ((gR - gF) * (x - F[0])) / (R[0] - F[0]); const f = ([x, y, s]) => [(mx - x) * k * dir, (g(x) - y) * k, s]; f.k = k; f.dir = dir; return f; }
/** The part of the world shown on each half of a bike's paint sheet, and where its number plate is painted. */
export const BOX = { z0: -1.18, z1: 1.12, h: 1.22 }, PLATE = [0.003, 0.003, 0.1, 0.062];
export const sheetUV = (reg, x, y, z) => { const { z0, z1, h } = BOX; return [reg === 'L' ? (z1 - z) / (z1 - z0) : (z - z0) / (z1 - z0), (reg === 'L' ? 0 : 0.47) + 0.46 * (1 - y / h)]; };
