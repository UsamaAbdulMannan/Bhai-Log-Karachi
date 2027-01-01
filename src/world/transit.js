// Getting about without your own wheels: bus stops along the main roads, the red Peoples Bus, the W-11 and W-25, and rickshaws that take you where you ask.
import * as THREE from 'three';
import { makeCanvas, makeRng } from '../util.js'; import { DISPLAY, LOW, UR, canvasTex } from './textures.js'; import { Kit } from './uneven.js';

export const BUSY = /Shahrah-e-Faisal|University Road|^M\.A\. Jinnah|Chundrigar|Shaheed ?e ?Millat|Stadium Road|Khayaban e Ittehad|Khayaban-e-Rumi|Abdullah Haroon|Ghazi Salahuddin|Tariq Road|Shahrah-e-Qaideen|Korangi Road|Shahrah-e-Liaquat|Nishtar Road|National Highway|Rashid Minhas/;
/** name, Urdu, the places it will take you, fare for a ride of so many real kilometres */
export const PUBLIC = {
  redbus: { name: 'Peoples Bus', ur: 'پیپلز بس', to: ['FAST University', 'Shahrah-e-Faisal', 'Saddar', 'I.I. Chundrigar', 'Teen Talwar', 'Sea View', 'Gulshan'], fare: () => 80 },
  bus: { name: 'W-11', ur: 'ڈبلیو گیارہ', to: ['Gulshan', 'National Stadium', 'Mazar-e-Quaid', 'Saddar', 'I.I. Chundrigar', 'Lyari'], fare: () => 50 },
  bus25: { name: 'W-25', ur: 'ڈبلیو پچیس', to: ['Gulshan', 'Tariq Road', 'Shahrah-e-Faisal', 'Korangi', 'Saddar', 'Teen Talwar'], fare: () => 50 },
  rickshaw: { name: 'Rickshaw', ur: 'رکشہ', to: null, fare: (km) => 100 + Math.round((km * 45) / 10) * 10 },
  pinkbus: { name: 'Pink Bus', ur: 'پنک بس', women: true },
};
/** A bike you ring for: he comes to you, and you ride behind him. */
export const BYKEA = { name: 'Bykea', ur: 'بائیکیا', to: null, fare: (km) => 60 + Math.round((km * 25) / 10) * 10 };
export const service = (c) => (c.bykea ? BYKEA : PUBLIC[c.kind]);
const shelter = () => { const K = new Kit(), red = '#c8241c', steel = '#8d9397'; for (const x of [-1.9, 1.9]) for (const z of [-0.55, 0.45]) K.box(x, 0, z, 0.09, 2.5, 0.09, steel); K.box(0, 2.5, 0, 4.4, 0.1, 1.6, red); K.box(0, 2.3, 0.72, 4.4, 0.32, 0.06, red); K.box(0, 0.5, -0.56, 3.8, 1.7, 0.04, '#b9d3d8'); K.box(0, 0.42, -0.2, 3, 0.07, 0.42, '#b98a52'); for (const x of [-1.3, 1.3]) K.box(x, 0, -0.2, 0.08, 0.42, 0.36, steel); K.box(2.7, 0, 0.3, 0.08, 2.9, 0.08, steel); return K.build(); };

export class Transit {
  constructor(net, col, scene, crowd) {
    this.net = net; this.stops = []; this.at = new Map(); const r = makeRng(1125), max = LOW ? 44 : 78;
    for (const e of net.roads) if (e.type !== 'minor' && BUSY.test(e.name) && e.L > 80 && this.stops.length < max) for (const dir of [1, -1]) for (let s = Math.max(e.a.r + 34, Math.min(e.L * 0.5, 120)); s < e.L - e.b.r - 30; s += 270) { const S = dir > 0 ? s : e.L - s, lat = (e.hw + Math.min(1.25, Math.max(0.7, (e.walk || 1.6) * 0.55))) * dir, p = net.at(e, S, lat, {}); if (p.y > 0.02 || net.inNode(p.x, p.z, 8)) continue; const yaw = Math.atan2(-p.tz * dir, p.tx * dir); if (col.hits(p.x, p.z, 2.1, 0.5, yaw) || this.stops.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 26)) continue; const st = { id: this.stops.length, r: e, s: S, dir, x: p.x, z: p.z, yaw, tx: p.tx * dir, tz: p.tz * dir }; this.stops.push(st); let L = this.at.get(e); if (!L) this.at.set(e, (L = [])); L.push(st); }
    const o = new THREE.Object3D(), y = 0.16, body = new THREE.InstancedMesh(shelter(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), this.stops.length), [c, g] = makeCanvas(512, 256); g.fillStyle = '#c8241c'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#fff6e0'; g.fillRect(12, 150, 488, 94); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `400 96px ${DISPLAY}`; g.fillText('بس اسٹاپ', 256, 76, 470); g.fillStyle = '#231b16'; g.font = `800 42px ${UR}`; g.fillText('W-11   W-25   Bus', 256, 198, 470);
    const sign = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.5, 0.75).translate(2.7, 2.85, 0.36), new THREE.MeshStandardMaterial({ map: canvasTex(c, false, 4), roughness: 0.85, side: THREE.DoubleSide }), this.stops.length); this.stops.forEach((q, i) => { o.position.set(q.x, y, q.z); o.rotation.y = q.yaw; o.updateMatrix(); body.setMatrixAt(i, o.matrix); sign.setMatrixAt(i, o.matrix); const S = Math.sin(q.yaw), C = Math.cos(q.yaw); for (const u of [-1.9, 1.9]) col.circle(q.x + u * C - 0.5 * S, q.z - u * S - 0.5 * C, 0.12, 2.6); for (let k = r.int(2, LOW ? 3 : 5); k--;) { const a = r.range(-3.4, 3.4), b = r.range(0.1, 0.85); crowd.add({ x: q.x + a * C + b * S, z: q.z - a * S + b * C, tx: q.tx, tz: q.tz, wait: true, yaw: q.yaw + r.range(-1.1, 1.1) }); } }); body.castShadow = body.receiveShadow = true; for (const m of [body, sign]) { m.computeBoundingSphere(); m.frustumCulled = false; scene.add(m); } this.group = [body, sign];
  }
  /** How far this vehicle may roll before it has to stop for passengers: its bus stop, someone waving, or your own destination. */
  hold(c, dt, W) {
    if (c.panda) { if (c.halt) return 0; const k = c.goal?.r === c.road && !c.turn ? (c.goal.s - c.s) * c.dir : 99; if (k < -3 || k > 40) return 1e9; if (k < 3 && c.v < 1.4) c.goal.here = true; return Math.max(0, k); }
    if (!service(c)) return 1e9; if (c.halt) return 0; if (c.hail > 0) { c.hail -= dt; const f = ((W.x - c.x) * c.hx + (W.z - c.z) * c.hz) / (Math.hypot(c.hx, c.hz) || 1); return Math.max(0, f - 0.6); }
    if (c.turn) return 1e9; let d = 1e9; if (c.goal && c.goal.r === c.road) { const k = (c.goal.s - c.s) * c.dir; if (k > -3 && k < 34) { d = Math.max(0, k); if (k < 3 && c.v < 1.4) c.goal.here = true; } }
    if (c.bykea || (c.kind === 'rickshaw' && c.goal)) return d; const L = this.at.get(c.road); if (L) for (const q of L) { if (q.dir !== c.dir || c.done === q || (c.kind === 'rickshaw' && (q.id + c.i) % 3 && this.here !== q)) continue; const k = (q.s - c.s) * c.dir; if (k < -2 || k > 32) continue; if (k < 2.4 && c.v < 1.8) { c.dwell = (c.dwell ?? (this.here === q ? 11 : c.goal ? 3.4 : c.kind === 'rickshaw' ? 9 : 6.5)) - dt; if (c.dwell < 0) { c.done = q; c.dwell = undefined; continue; } } d = Math.min(d, Math.max(0, k)); } return d;
  }
  /** Wait at a stop on foot and something turns up within a few seconds. */
  call(dt, W, traffic, waiting) {
    this.here = waiting ? this.stops.find((q) => Math.abs(q.x - W.x) < 9 && Math.abs(q.z - W.z) < 9) ?? null : null; if (!this.here) { this.due = 2.5; return; } if ((this.due -= dt) > 0) return; this.due = 11; const q = this.here, room = (q.dir > 0 ? q.s : q.r.L - q.s) - 26, L = traffic.cars.filter((c) => c.kind in PUBLIC && !PUBLIC[c.kind].women && !c.busy && !c.goal && (!c.on || Math.hypot(c.x - W.x, c.z - W.z) > 150)); if (!L.length) return; const c = L[Math.floor(Math.random() * L.length)];
    if (room > 45) { const s = q.s - q.dir * Math.min(120, room); c.on = false; if (traffic.cars.some((o) => o.on && o.road === q.r && o.dir === q.dir && Math.abs(o.s - s) < 12)) { this.due = 2; return; } Object.assign(c, { goal: null, halt: false, hail: 0, done: null, dwell: undefined, down: 0, thrown: false, roll: 0, on: true, road: q.r, dir: q.dir, lane: q.r.lanes.length - 1, s, turn: null, v: q.r.speed * 0.7, base: 0.95, kx: 0, kz: 0, kw: 0, ox: 0, oz: 0, oyaw: 0, stuck: 0 }); traffic._pose(c, 1); } else if (traffic.spawnNear(c, q.x, q.z, 60, 130)) c.lane = c.road.lanes.length - 1;
  }
  /** Something to climb into, or to wave at, from (x, z). */
  find(W, cars) {
    let best = null, bd = 1e9; for (const c of cars) { if (!c.on || c.down || c.busy || !service(c)) continue; const l = Math.hypot(c.hx, c.hz) || 1, fx = c.hx / l, fz = c.hz / l, dx = W.x - c.x, dz = W.z - c.z, f = dx * fx + dz * fz, s = dx * fz - dz * fx; if (c.v < 1.3 && Math.abs(f) < c.len / 2 + 4 && Math.abs(s) < c.wid / 2 + 3.6) { const d = Math.abs(s); if (d < bd) { bd = d; best = { c, board: true }; } } else if (!best?.board && !(c.hail > 0) && f > 7 && f < 46 && Math.abs(s) < 11 && c.v > 1.5 && !c.bykea && !PUBLIC[c.kind].women && 100 + f < bd) { bd = 100 + f; best = { c, board: false }; } } return best;
  }
  /** Sends it to a place: distances from every junction, so it always takes the shorter way. */
  send(c, x, z) {
    let r = null, s = 0, bd = 1e12; for (const e of this.net.roads) if (e.type !== 'minor' && !e.carfree) for (let i = 0; i < e.n; i += 2) { const S = i * e.step; if (S < e.a.r + 10 || S > e.L - e.b.r - 10 || e.h[i] > 0.1) continue; const d = (e.x[i] - x) ** 2 + (e.z[i] - z) ** 2; if (d < bd) { bd = d; r = e; s = S; } } const D = new Map([[r.a, s], [r.b, r.L - s]]), open = new Set([r.a, r.b]); while (open.size) { let n = null; for (const o of open) if (!n || D.get(o) < D.get(n)) n = o; open.delete(n); for (const e of n.edges) { if (e.type === 'minor' || e.carfree) continue; const m = e.a === n ? e.b : e.a, d = D.get(n) + e.L; if (d < (D.get(m) ?? 1e12)) { D.set(m, d); open.add(m); } } } c.goal = { r, s, D }; return c.goal;
  }
  /** Metres still to go. */
  left(c) { const G = c.goal; if (!G) return 0; if (c.road === G.r) return Math.abs(G.s - c.s); const n = c.dir > 0 ? c.road.b : c.road.a; return (c.dir > 0 ? c.road.L - c.s : c.s) + (G.D.get(n) ?? 0); }
  /** Which way to turn at n for someone on board. */
  static way(c, n, opts) { const G = c.goal; let b = null, bd = 1e12; for (const e of [...opts, c.road]) { const m = e.a === n ? e.b : e.a, d = (e === G.r ? (e.a === n ? G.s : e.L - G.s) : e.L + (G.D.get(m) ?? 1e11)) + (e === c.road ? 90 : 0); if (d < bd) { bd = d; b = e; } } return b; }
}
