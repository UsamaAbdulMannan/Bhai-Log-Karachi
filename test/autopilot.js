// Dev-only: drives the whole rally with the real physics, traffic and rules, without rendering.
// In the dev server console:  (await import('/test/autopilot.js')).run('cb150')
export async function run(ride, { seconds = 900, wall = 36000, fresh = true } = {}) {
  const C = window.__ck, car = C.car, draw = C.comp.render, read = C.input.read, log = [], out = { ride, recovered: 0 }; let last = C.g.cp, stuck = 0, was = false, tries = 0, swerve = 0, minY = 9, maxY = -9, top = 0, tilt = 0, off = 0, n = 0, mark = [car.x, car.z, 0]; const slow = [];
  if (fresh) { await C.swap(ride); C.act('rally'); last = 0; } C.comp.render = () => {};
  C.input.read = () => {
    const r = C.g.route; if (!r || r.length < 2) return { steer: 0, throttle: 0, hand: false }; let bi = 0, bd = 1e9; for (let i = 0; i < Math.min(r.length, 60); i++) { const d = Math.hypot(r[i][0] - car.x, r[i][1] - car.z); if (d < bd) { bd = d; bi = i; } }
    const q0 = C.net.query(car.x, car.z), j0 = Math.min(r.length - 1, bi + 1), tx = r[j0][0] - r[Math.max(0, j0 - 1)][0], tz = r[j0][1] - r[Math.max(0, j0 - 1)][1], lat = ((car.x - r[bi][0]) * tz - (car.z - r[bi][1]) * tx) / (Math.hypot(tx, tz) || 1), side = q0.road?.barrier && lat < -1.5 && !C.net.inNode(car.x, car.z, 6) ? -1 : 1; // stay on this side of a concrete barrier
    const v = Math.abs(car.speed), at = (k) => { const i = Math.min(r.length - 1, bi + k), j = Math.max(0, i - 1), dx = r[i][0] - r[j][0], dz = r[i][1] - r[j][1], l = Math.hypot(dx, dz) || 1; const ring = Object.values(C.net.nodes).some((q) => q.ring && Math.hypot(q.x - r[i][0], q.z - r[i][1]) < q.ring + 9), o = ring ? 1 : side * 6.2; return [r[i][0] + (dz / l) * o, r[i][1] - (dx / l) * o, Math.atan2(dx, dz)]; }, w = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    const t = at(Math.round(3 + v * 0.22)), e = w(Math.atan2(t[0] - car.x, t[1] - car.z) - car.yaw), cv = Math.abs(w(at(Math.round(5 + v * 0.5))[2] - car.yaw)), want = cv > 0.7 ? 9 : cv > 0.3 ? 15 : 26, back = stuck > 1.5 && stuck < 3.2; if (back && !was) { tries++; swerve = 1.6; } was = back; if (!back && swerve > 0) swerve -= 1 / 60;
    return { steer: swerve > 0 && !back ? (tries % 2 ? 0.7 : -0.7) : Math.max(-1, Math.min(1, e * 2.2)) * (back ? -1 : 1), throttle: back ? -1 : v < want ? 1 : v > want + 4 ? -0.6 : 0.1, hand: false };
  };
  const t0 = performance.now(); try {
    while (C.g.time < seconds && C.g.mode === 'rally' && performance.now() - t0 < wall) {
      C.frame(1 / 60); n++; minY = Math.min(minY, car.y); maxY = Math.max(maxY, car.y); top = Math.max(top, Math.abs(car.speed)); tilt = Math.max(tilt, Math.abs(car.roll), Math.abs(car.pitch)); if (C.net.query(car.x, car.z).e > 1.5) off += 1 / 60;
      if (C.g.time - mark[2] > 10) { if (Math.hypot(car.x - mark[0], car.z - mark[1]) < 9) slow.push([Math.round(C.g.time), Math.round(car.x), Math.round(car.z)]); mark = [car.x, car.z, C.g.time]; }
      stuck = Math.abs(car.speed) < 0.8 || (stuck > 1.5 && stuck < 3.2) ? stuck + 1 / 60 : 0; if (stuck > 6) { out.recovered++; log.push(['recover', Math.round(C.g.time), Math.round(car.x), Math.round(car.z)]); C.act('recover'); stuck = 0; } if (C.g.cp !== last) { last = C.g.cp; log.push([last, +C.g.time.toFixed(1)]); }
    }
  } finally { C.comp.render = draw; C.input.read = read; }
  return { ...out, finished: C.g.mode !== 'rally', cp: C.g.cp, time: +C.g.time.toFixed(1), topKmh: Math.round(top * 3.6), minY: +minY.toFixed(2), maxY: +maxY.toFixed(2), tilt: +tilt.toFixed(2), offRoad: +off.toFixed(1), msPerFrame: +((performance.now() - t0) / n).toFixed(2), at: [Math.round(car.x), Math.round(car.z)], slow: JSON.stringify(slow.slice(0, 12)), log: JSON.stringify(log) };
}
