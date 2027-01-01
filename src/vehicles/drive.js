import { clamp, damp, wrapAngle } from '../util.js';

/** Nothing solid between two points? */
export function clearPath(col, x0, z0, x1, z1) { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 1.2); let ok = true; for (let i = 1; i < n && ok; i++) { const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n; col.each(x, z, 0.6, (o) => { const dx = x - o.x, dz = z - o.z; if (o.top > 0.4 && (o.r ? Math.hypot(dx, dz) < o.r + 0.25 : Math.abs(dx * o.c - dz * o.s) < o.hw + 0.4 && Math.abs(dx * o.s + dz * o.c) < o.hd + 0.4)) { ok = false; return false; } }); } return ok; }
/** Moves a vehicle that has left the traffic system (dacoits, police) towards a point. Returns the distance left. */
export function driveTo(c, tx, tz, v, dt, net, col, turn = 2.3) {
  const dx = tx - c.x, dz = tz - c.z, d = Math.hypot(dx, dz), off = wrapAngle(Math.atan2(dx, dz) - c.yaw), rate = clamp(off * 3.2, -turn, turn), bike = !!c.riders; c.yaw = wrapAngle(c.yaw + rate * dt * clamp(c.v / 2.4 + 0.08, 0, 1)); const want = v * (Math.abs(off) > 1.2 ? 0.3 : Math.abs(off) > 0.5 ? 0.62 : 1); c.v = want < c.v ? Math.max(want, c.v - dt * 13) : Math.min(want, c.v + dt * 7);
  const s = Math.sin(c.yaw), k = Math.cos(c.yaw); let x = c.x + s * c.v * dt, z = c.z + k * c.v * dt; const R = c.wid / 2, h = c.len / 2 - R; for (const q of [h, -h]) col.each(x + s * q, z + k * q, R + 0.2, (o) => { if (o.top < 0.3) return; const X = x + s * q - o.x, Z = z + k * q - o.z; if (o.r) { const l = Math.hypot(X, Z), p = o.r + R - l; if (p > 0 && l > 1e-3) { x += (X / l) * p; z += (Z / l) * p; } return; } const lx = X * o.c - Z * o.s, lz = X * o.s + Z * o.c, px = o.hw + R - Math.abs(lx), pz = o.hd + R - Math.abs(lz); if (px > 0 && pz > 0) { if (px < pz) { const m = Math.sign(lx) * px; x += o.c * m; z -= o.s * m; } else { const m = Math.sign(lz) * pz; x += o.s * m; z += o.c * m; } } });
  c.moved = Math.hypot(x - c.x, z - c.z) / (dt || 1); c.x = x; c.z = z; c.y = Math.max(0, net.ground(x, z, c.y + 0.4) - 0.057); c.hx = s; c.hz = k; c.base_yaw = c.yaw; c.pitch = 0; c.roll = bike ? damp(c.roll ?? 0, clamp(-rate * c.v * 0.05, -0.45, 0.45), 6, dt) : 0; return d;
}
/** Hands a vehicle back to normal traffic on the nearest main road, heading away from (fx, fz). */
export function rejoin(traffic, c, fx, fz) {
  let b = null, bd = 1e12; for (const r of traffic.roads) for (let i = 2; i < r.n - 2; i += 2) { if (r.h[i] > 0.01) continue; const d = (r.x[i] - c.x) ** 2 + (r.z[i] - c.z) ** 2; if (d < bd) { bd = d; b = [r, i]; } } const [r, i] = b, x = c.x, z = c.z, yaw = c.yaw, lo = r.a.r + 6, hi = r.L - r.b.r - 6;
  Object.assign(c, { busy: false, road: r, turn: null, lane: 0, s: clamp(i * r.step, Math.min(lo, r.L / 2), Math.max(hi, r.L / 2)), dir: (r.x[i] - fx) * r.tx[i] + (r.z[i] - fz) * r.tz[i] >= 0 ? 1 : -1, ox: 0, oz: 0, oyaw: 0, kx: 0, kz: 0, kw: 0, stuck: 0 }); traffic._pose(c, 1); c.ox = x - c.px; c.oz = z - c.pz; c.oyaw = wrapAngle(yaw - c.base_yaw); c.x = x; c.z = z; c.yaw = yaw;
}
