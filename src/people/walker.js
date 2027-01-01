import { clamp, damp, lerp, wrapAngle } from '../util.js';
import { SEA } from '../city.js';
import { SKINS } from './figures.js'; import { MOVES } from './body.js';
import * as THREE from 'three';

const col = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, ONCE = { give: 2.3, thap: 0.5, thap2: 0.5, thap3: 0.54, slapt: 0.95, slapt2: 0.95, slapt3: 1, upper: 0.46, kick2: 0.66, kick3: 0.56, gut: 0.7, punch: 0.4, jab: 0.36, kick: 0.62, hit: 0.42, jump: 0.76, fall: 1.05, rise: 1.3 };
/** You, on foot. Quacks like a car where the world only needs a position and a speed. */
export class Walker {
  constructor(crowd, net, colliders, terrain) {
    Object.assign(this, { crowd, net, col: colliders, terrain, foot: true, x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, speed: 0, len: 0.5, wid: 0.5, thr: 0, rpm: 0, skid: 0, sandy: 0, wet: 0, pool: 0, hp: 100, en: 100, cash: 2500, state: 'move', t: 0, combo: 0, room: null, p: { bike: false, voice: 'none', mass: 0.12, horn: 'bike' } });
    this.me = { type: 'shirt', A: col('#3d2a24'), B: col('#17181c'), S: col('#d3a483'), s: 1.02, clip: 'idle', from: null, fade: 1, ph: 0 };
  }
  circles() { return [{ x: this.x, z: this.z, r: 0.26 }]; }
  place(x, z, yaw) { Object.assign(this, { x, z, yaw, vx: 0, vz: 0, speed: 0, state: 'move', air: false, vy: 0 }); this.gy = this.y = this.room ? this.room.y : this.net.ground(x, z, this.y + 1); this.crowd.set(this.me, 'idle'); }
  /** A fist, a foot or an open hand: what is 'punch', 'kick' or 'slap'. There are three of each, and nobody gets the same one again until they have had the other two. */
  strike(what) {
    if (this.state !== 'move' || this.air || this.en < 4) return false; const all = MOVES[what], q = (this.foe = this.crowd.ahead(this)), had = ((q ?? this).had ??= {}), L = had[what]?.length < all.length ? had[what] : (had[what] = had[what]?.slice(-1) ?? []), left = all.filter((k) => !L.includes(k));
    this.kind = left[this.combo++ % left.length]; L.push(this.kind); this.state = 'act'; this.done = false; this.en = Math.max(0, this.en - { kick: 7, slap: 3, punch: 4 }[what]); this.crowd.set(this.me, this.kind); this.me.fade = 0.55; return true;
  }
  /** Up and over: about a metre high, and you keep your speed. */
  jump() { if (this.state !== 'move' || this.air || this.en < 3) return false; this.air = true; this.vy = 4.9; this.en -= 3; this.crowd.set(this.me, 'jump'); this.me.fade = 0.4; return true; }
  use(clip = 'sip', clipTime = 3) { this.state = 'use'; this.t = clipTime; this.crowd.set(this.me, clip); this.me.ph = 0.06; }
  /** Take a seat: {x, z, yaw}. clip is dine or seated. */
  sit(s, clip = 'seated') { Object.assign(this, { x: s.x, z: s.z, yaw: s.yaw, vx: 0, vz: 0, speed: 0, state: 'sit', air: false }); this.crowd.set(this.me, clip); }
  /** Hands over what is in your pocket, facing whoever asked for it. */
  give(yaw) { if (this.state === 'fall' || this.state === 'rise') return; this.state = 'give'; this.yaw = yaw; this.vx = this.vz = 0; this.crowd.set(this.me, 'give'); }
  hurt(d, vx, vz, down, clip = 'hit') { if (this.state === 'fall' || this.state === 'rise') return; this.hp = Math.max(0, this.hp - d); this.vx = vx; this.vz = vz; if (this.hp <= 0 || down) { this.state = 'fall'; this.t = 0; this.crowd.set(this.me, 'fall'); } else { this.state = 'hit'; this.crowd.again(this.me, clip); this.me.fade = 0.5; } }
  update(dt, inp, camYaw, blocks, onHit) {
    if (this.state === 'sit') { const m = this.me; this.stepped = this.landed = this.running = false; this.y = this.gy = this.room ? this.room.y : this.y; m.ph += dt / (m.clip === 'dine' ? 3.9 : 7); m.ph -= Math.floor(m.ph); this.en = clamp(this.en + dt * 10, 0, 100); return; }
    const m = this.me, l = Math.hypot(inp.mx, inp.my), run = (this.running = inp.run && l > 0.3 && !this.puffed && this.state === 'move'); let sp = 0; if (this.en < 2) this.puffed = true; else if (this.en > 30) this.puffed = false;
    if (this.state === 'move' || this.state === 'use') { // where the stick points, seen from the camera
      if (l > 0.12) { const a = camYaw + Math.atan2(-inp.mx, inp.my); this.yaw = wrapAngle(this.yaw + wrapAngle(a - this.yaw) * (1 - Math.exp(-dt * 11))); sp = Math.min(1, l) * (run ? 8.4 : 3.1) * (this.shoes ?? 1) * (this.pool > 0.04 ? 0.62 : 1) * (this.state === 'use' ? 0.5 : 1); }
      const k = 1 - Math.exp(-dt * (this.air ? 1.6 : 10)); this.vx = lerp(this.vx, Math.sin(this.yaw) * sp, k); this.vz = lerp(this.vz, Math.cos(this.yaw) * sp, k); if (this.state === 'use') { this.t -= dt; if (this.t < 0) this.state = 'move'; } else if (!this.air) this.crowd.set(m, run ? 'run' : sp > 0.2 ? 'walk' : this.pose ?? 'idle');
    } else { const f = Math.exp(-dt * (this.state === 'fall' ? 2.4 : 7)); this.vx *= f; this.vz *= f; if (this.state === 'act') { const q = this.foe; if (q && !this.done) { /* square up: turn to them, and half a step in or out to the right distance */ const X = q.x - this.x, Z = q.z - this.z, l = Math.hypot(X, Z) || 1, v = clamp((l - (this.kind.startsWith('kick') ? 1.06 : this.kind === 'upper' ? 0.74 : 0.84)) * 9, -1.6, 4); this.yaw = wrapAngle(this.yaw + wrapAngle(Math.atan2(X, Z) - this.yaw) * (1 - Math.exp(-dt * 16))); this.vx = (X / l) * v; this.vz = (Z / l) * v; } if (!this.done && m.ph > 0.4) { this.done = true; onHit?.(this.kind); } if (m.ph >= 1) this.state = 'move'; } else if (this.state === 'hit' || this.state === 'give') { if (m.ph >= 1) this.state = 'move'; } else if (this.state === 'fall') { this.t += dt; if (this.t > 2 && this.hp > 0) { this.state = 'rise'; this.crowd.set(m, 'rise'); } } else if (this.state === 'rise' && m.ph >= 1) this.state = 'move'; }
    this.en = clamp(this.en + dt * (run ? -3.6 : l > 0.1 ? 6 : 14), 0, 100); if (this.hp > 0 && this.hp < 40) this.hp += dt * 0.5;
    let x = this.x + this.vx * dt, z = this.z + this.vz * dt; if (this.room) [x, z] = this.room.clamp(x, z); else {
      const R = 0.3; for (let n = 0; n < 2; n++) { this.col.each(x, z, R + 0.1, (o) => { if (this.y > o.top - 0.3) return; const dx = x - o.x, dz = z - o.z; if (o.r) { const d = Math.hypot(dx, dz), pen = o.r + R - d; if (pen > 0 && d > 1e-4) { x += (dx / d) * pen; z += (dz / d) * pen; } return; } const lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c, px = o.hw + R - Math.abs(lx), pz = o.hd + R - Math.abs(lz); if (px > 0 && pz > 0) { if (px < pz) { const s = Math.sign(lx) * px; x += o.c * s; z -= o.s * s; } else { const s = Math.sign(lz) * pz; x += o.s * s; z += o.c * s; } } }); for (const c of blocks) { const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), pen = c.r + R - d; if (pen > 0 && d > 1e-4) { x += (dx / d) * pen; z += (dz / d) * pen; } } }
      if (this.terrain.shore(x, z) < -6 && this.net.ground(x, z, this.y + 0.3) < SEA + 0.4) { x = this.x; z = this.z; }
    }
    this.speed = dt ? Math.hypot(x - this.x, z - this.z) / dt : 0; this.x = x; this.z = z; const gy = (this.gy = this.room ? this.room.y : this.net.ground(x, z, this.y + 0.4)); this.landed = false; if (this.air) { this.vy -= 13 * dt; this.y += this.vy * dt; if (this.vy < 0 && this.y <= gy) { this.y = gy; this.air = false; this.landed = true; } } else this.y = this.room ? gy : damp(this.y, gy, 16, dt);
    const g = Math.min(this.speed, 9), once = ONCE[m.clip]; m.ph += once ? dt / once : dt * (m.clip === 'walk' ? Math.max(0.35, g / 1.85) : m.clip === 'run' ? g / 3.7 : m.clip === 'sip' || m.clip === 'eat' ? 1 / 3.6 : 1 / 5.5); if (once) m.ph = Math.min(1, m.ph); else m.ph -= Math.floor(m.ph);
    const foot = m.clip === 'walk' || m.clip === 'run' ? Math.floor(m.ph * 2) : -1; this.stepped = foot >= 0 && foot !== this.lastFoot; this.lastFoot = foot;
  }
  draw(dt) { const m = this.me; let [a, b, t] = this.crowd.row(m); if (m.fade < 1) { m.fade += dt / 0.16; b = a; a = m.from; t = clamp(m.fade, 0, 1); } this.crowd.put(m.type, 2, this.x, this.y, this.z, this.yaw, m.s, m.A, m.B, m.S, a, b, t, 0, 0, (m.look ?? 0) + (this.pose === 'talk' || this.voice > this.crowd.now ? this.crowd.mouth(this) : 0)); if (m.cut !== undefined) this.crowd.hair(m.type, m.cut, m.hc, a, b, t, this.x, this.y, this.z, this.yaw, m.s); }
}
