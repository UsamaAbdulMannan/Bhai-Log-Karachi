import { clamp, makeRng } from '../util.js';
import { clearPath, driveTo, rejoin } from '../vehicles/drive.js';

const DEMAND = [['Jo kuch hai nikaal do!', 'جو کچھ ہے نکال دو!'], ['Mobile aur paisay, jaldi!', 'موبائل اور پیسے، جلدی!'], ['Hilna mat! Batwa nikaal!', 'ہلنا مت! بٹوہ نکال!'], ['Shor kiya to goli maar doonga!', 'شور کیا تو گولی مار دوں گا!']], BYE = [['Chal nikal, bhaag!', 'چل نکل، بھاگ!'], ['Kisi ko batana mat!', 'کسی کو بتانا مت!'], ['Bike start kar, chal!', 'بائیک اسٹارٹ کر، چل!']], CRY = [['Chor! Chor! Pakro!', 'چور! چور! پکڑو!'], ['Haye mera mobile!', 'ہائے میرا موبائل!'], ['Loot liya mujhe!', 'لوٹ لیا مجھے!'], ['Qistein baqi theen phone ki!', 'قسطیں باقی تھیں فون کی!']];
const SLAP = ['Mobile nikal, jaldi!', 'موبائل نکال، جلدی!'];
/** Masked pairs on CG 125s. They hold up people on the pavement, and now and then you. */
export class Dacoits {
  constructor({ net, col, traffic, crowd, on }) {
    Object.assign(this, { net, col, traffic, crowd, on, rng: makeRng(420), next: 50, mug: null }); this.cars = traffic.cars.filter((c) => c.kind === 'dacoit'); this.cars.forEach((c, i) => { c.gang = { cool: 7 + i * 8, loot: 0, job: null }; });
  }
  start(c, job) { c.gang.job = { phase: 'ride', t: 0, shots: 0, ...job }; c.busy = true; c.turn = null; if (job.player) { this.mug = c.gang.job; job.c = c; c.gang.job.c = c; this.on.coming?.(); } }
  update(dt, W, o) {
    this.W = W;
    this.next -= dt; const sp = Math.abs(W.speed); for (const c of this.cars) {
      const G = c.gang; G.cool -= dt; if (c.fast > 0) { c.fast -= dt; c.base = c.fast > 0 ? c.pace ?? 2 : 1.12; } if (!c.on || c.down) { if (G.job) this.drop(c); if (!c.on) G.loot = 0; continue; } if (G.job) { this.run(c, dt, W, o, sp); continue; } const d = Math.hypot(c.x - W.x, c.z - W.z);
      if (!this.mug && this.next < 0 && !o.safe && sp < 4 && d < 130 && c.y < 0.5 && clearPath(this.col, c.x, c.z, W.x, W.z)) this.start(c, { player: true }); else if (G.cool < 0 && d < 85 && !c.turn && c.y < 0.5) { const v = this.victim(c, W); if (v) this.start(c, { who: v }); else G.cool = 1.5; }
    }
    if (this.next < -3 && !this.mug && !o.safe && sp < 4) { const c = this.cars.find((q) => !q.busy && !q.down); if (c) { if (this.traffic.spawnNear(c, W.x, W.z, 38, 110, (x, z) => clearPath(this.col, x, z, W.x, W.z))) this.start(c, { player: true }); } else this.next = -2; }
  }
  victim(c, W) { let b = null, bd = 17; for (const p of this.crowd.people) if (!p.temp && !p.fixed && !p.worker && ['stand', 'walk', 'pause', 'wait'].includes(p.state)) { const d = Math.hypot(p.x - c.x, p.z - c.z); if (d < bd && Math.hypot(p.x - W.x, p.z - W.z) > 4 && clearPath(this.col, c.x, c.z, p.x, p.z)) { bd = d; b = p; } } return b; }
  run(c, dt, W, o, sp) {
    const G = c.gang, j = G.job, T = j.player ? W : j.who, d = Math.hypot(T.x - c.x, T.z - c.z), r = this.rng; j.t += dt; if (j.player && o.safe && j.phase !== 'back') { this.recall(c); return; } if (!j.player && T.state === 'fall') { this.recall(c); return; }
    if (j.phase === 'ride') {
      const stop = j.player && !o.foot ? 3.9 : 3; driveTo(c, T.x, T.z, clamp((d - stop) * 1.5, 0, 12.5), dt, this.net, this.col); if (d < stop + 0.7) { c.v = 0; this.dismount(c); } else if (j.t > 15 || d > 150) this.recall(c); return;
    }
    c.v = 0; const p = j.p; if (p.state === 'fall') { this.felled(c, W); return; } const pd = Math.hypot(T.x - p.x, T.z - p.z); j.pt = [T.x, T.z];
    if (j.phase === 'go') { if (pd < 2.1 && j.player && !o.foot && W.p?.bike && !j.slapped) { j.phase = 'slap'; j.t = 0; j.slapped = true; j.sw = -1; } else if (pd < 1.9) { j.phase = 'hold'; j.t = 0; const [en, ur] = r.pick(DEMAND); this.on.shout(p, en, ur, true); if (!j.player) { T.state = 'robbed'; T.face = p; T.t = 0; if (r.chance(0.3)) this.fire(p, null); } } else if (j.t > 9 || (j.player && pd > 14)) this.shootOrLeave(c, pd); }
    else if (j.phase === 'slap') { /* riders get a slap first */ if (pd > 6.5 || sp > 6) { this.shootOrLeave(c, pd); return; } { const n = Math.cos(W.yaw), s = Math.sin(W.yaw); j.side ??= (p.x - W.x) * n - (p.z - W.z) * s >= 0 ? 1 : -1; j.pt = [W.x + n * j.side * 0.84 + s * 0.02, W.z - s * j.side * 0.84 + n * 0.02]; } if (j.sw < 0) { if (Math.hypot(p.x - j.pt[0], p.z - j.pt[1]) < 0.16 || j.t > 2.4) j.sw = 0; } else { const was = j.sw; j.sw += dt; if (was < 0.25 && j.sw >= 0.25) this.on.slap(p); if (j.sw > 0.66) { j.phase = 'hold'; j.t = 0; this.on.shout(p, SLAP[0], SLAP[1], true); } } }
    else if (j.phase === 'hold') { if (j.player) { if (pd > 6.5 || sp > 6) { this.shootOrLeave(c, pd); return; } if (j.t > 7) this.hand(true); } else { if (j.t > 1.3) T.giving = true; if (j.t > 3.9) { T.giving = false; G.loot += r.int(5, 30) * 100; T.state = 'stand'; T.t = 0; T.cool = 0; const [en, ur] = r.pick(CRY); setTimeout(() => this.on.shout(T, en, ur, false), 900); j.robbed = T; this.back(c); } } }
    else if (j.phase === 'give') { /* out of your pocket, across, and into his */ if (!j.took && (pd > 6.5 || sp > 6)) { this.shootOrLeave(c, pd); return; } if (!j.took && j.t > 1.55) { j.took = true; this.take(j.forced); } if (j.t > 2.35) this.back(c); }
    else if (j.phase === 'shoot') { j.gap -= dt; if (j.gap < 0) { j.gap = r.range(0.45, 0.75); this.fire(p, W, o.foot ? 1 : 0.55); if (--j.shots <= 0) { if (pd < 3 && j.player && !j.paid) { j.phase = 'hold'; j.t = 3; } else this.back(c); } } }
    else if (j.phase === 'back' && (Math.hypot(c.x - p.x, c.z - p.z) < 1.25 || j.t > 9)) this.leave(c, W);
  }
  shootOrLeave(c, pd) { const j = c.gang.job; if (j.player && pd < 32) { j.phase = 'shoot'; j.shots = this.rng.int(2, 3); j.gap = 0.25; } else this.back(c); }
  /** The one on the back gets off with the gun. */
  dismount(c) {
    const q = c.riders[1], j = c.gang.job, s = Math.sin(c.yaw), k = Math.cos(c.yaw); q.off = true; j.phase = 'go'; j.t = 0; const p = { type: q.type, A: q.A, B: q.B, S: q.S, woman: false, mask: q.mask, gun: true, gang: c, hp: 105, brave: false, x: c.x + k * 0.9, z: c.z - s * 0.9, y: c.y + 0.1, yaw: c.yaw, vx: 0, vz: 0, hx: c.x, hz: c.z, tx: s, tz: k, s: 1.02, ph: 0, clip: 'idle', from: null, fade: 1, sp: 1.2, span: 2, u: 0, dir: 1, t: 0, cool: 0, alert: false, job: 'idle', state: 'ai', temp: true };
    p.think = (dt) => { const J = c.gang.job, W0 = J?.player ? this.W : {}; if (!J) return { go: 0, hold: 'idle' }; const [tx, tz] = J.phase === 'back' ? [c.x, c.z] : J.pt ?? [c.x, c.z], dx = tx - p.x, dz = tz - p.z, l = Math.hypot(dx, dz) || 1, near = J.phase === 'back' ? 0.9 : J.phase === 'slap' ? 0.05 : J.phase === 'give' ? (W0.foot ? 1.16 : 1.2) : W0.foot ? 1.12 : 1.55, go = l > near + (J.phase === 'hold' ? (W0.foot ? 0.2 : 0.7) : 0) && J.phase !== 'shoot' && !(J.sw >= 0 && J.phase === 'slap') ? (J.phase === 'hold' || J.phase === 'slap' || J.phase === 'give' ? 2.4 : 5.2) : 0; p.x += (dx / l) * Math.min(go * dt, Math.max(0, l - near)); p.z += (dz / l) * Math.min(go * dt, Math.max(0, l - near)); return { go, want: J.phase === 'slap' && l < 1 ? Math.atan2(this.W.x - p.x, this.W.z - p.z) : Math.atan2(dx, dz), hold: J.phase === 'back' ? 'idle' : J.phase === 'slap' && J.sw >= 0 ? 'slap' : (J.phase === 'give' && J.t > 1.05) || (!J.player && J.phase === 'hold' && J.t > 2.35) ? 'grab' : 'aim' }; }; this.crowd.people.push(p); j.p = p;
  }
  fire(p, W, luck = 1) { const [x, y, z] = this.crowd.muzzle(p); this.on.shot(x, y, z, p.yaw); this.crowd.scare(p.x, p.z, 24); if (W && this.rng.chance(clamp(0.78 - Math.hypot(W.x - p.x, W.z - p.z) * 0.035, 0.1, 0.62) * luck)) this.on.wounded(this.rng.int(12, 20), p); }
  /** You reach for your pocket, by choice or not. */
  hand(forced) { const j = this.mug; if (!j || j.paid || j.phase === 'give') return; j.phase = 'give'; j.t = 0; j.forced = forced; this.on.giving?.(j); }
  /** Cash changes hands. */
  take(forced) { const j = this.mug; if (!j || j.paid) return; j.paid = true; const n = this.on.rob(forced); j.c.gang.loot += n; const [en, ur] = this.rng.pick(BYE); this.on.shout(j.p, en, ur, true); }
  back(c) { const j = c.gang.job; j.phase = 'back'; j.t = 0; }
  recall(c) { const j = c.gang.job; if (j.p) this.back(c); else this.leave(c, { x: c.x, z: c.z }); }
  leave(c, W) { const j = c.gang.job; if (j.p) { j.p.gone = this.crowd.gone = true; c.riders[1].off = false; } if (j.who) j.who.giving = false; if (j.who?.state === 'robbed') j.who.state = 'stand'; this.done(c); rejoin(this.traffic, c, W.x, W.z); c.v = 6; c.fast = 14; if (j.player && j.paid) this.on.fled?.(c); }
  done(c) { const j = c.gang.job; c.gang.job = null; c.gang.cool = this.rng.range(22, 48); if (this.mug === j) { this.mug = null; this.next = this.rng.range(85, 150); } }
  /** Beaten on foot: he drops everything and his partner rides off alone. */
  felled(c, W) { const j = c.gang.job, n = c.gang.loot; c.gang.loot = 0; j.p.gun = false; if (j.who) { j.who.giving = false; j.who.state = 'stand'; this.on.thanks?.(j.who); } if (n) this.on.drop(j.p.x, j.p.z, n); this.on.felled?.(n, !!j.player); j.p.gang = null; this.done(c); rejoin(this.traffic, c, W.x, W.z); c.v = 7; c.fast = 14; }
  /** Bike knocked over: loot on the road. */
  drop(c) { const n = c.gang.loot, j = c.gang.job; if (j?.p && !j.p.gone) { j.p.state = 'flee'; j.p.t = 0; } if (j?.who?.state === 'robbed') j.who.state = 'stand'; if (c.down && n) { this.on.drop(c.x, c.z, n); this.on.felled?.(n, true); } c.gang.loot = 0; if (j) this.done(c); c.busy = false; }
  crashed(c) { if (c.gang) this.drop(c); }
}
