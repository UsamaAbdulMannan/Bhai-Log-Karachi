import * as THREE from 'three';
import { clamp, damp, lerp, smooth } from '../util.js';
import { vehicleMaterial } from './skins.js'; import { bikeSkin } from './bikeskin.js'; import { lampMaterial } from './lampart.js'; import { AUTOS, auto, autoGlass, autoMaterial } from './autos.js'; import { HELMET_RED, makeHelmet } from './gear.js'; import { autoSkin } from './autoskin.js'; import { effects, neonGlow } from './tune.js'; import { RIDES } from './physics.js';
import { figure, figureMaterial, SKINS } from '../people/figures.js'; import { Body, ROW, rideSpec } from '../people/body.js';

const col = (h) => ({ value: new THREE.Color(h) }), X = new THREE.Vector3(1, 0, 0);
/** What you see yourself on: the CB150F with its rider, or the Civic. */
export class Player {
  constructor(scene, lamps) { this.scene = scene; this.lamps = lamps; this.root = new THREE.Group(); scene.add(this.root); this.kept = {}; }
  /** The ride's file must already be loaded (see loadRide). */
  set(key) {
    this.root.clear(); this.key = key; const k = (this.kept[key] ??= RIDES[key].bike ? this.bike(key) : this.car(key)); this.root.add(k.root); this.k = k; this.info = k.info; if (k.hat) k.hat.material.userData.paint.set(this.hatColour ?? HELMET_RED); return k;
  }
  /** Fits a set of tuning parts so you can see them. Rim shapes must already be loaded. */
  tune(set) {
    const k = this.k, e = effects(set), V4 = (h) => { const c = new THREE.Color(h ?? '#000'); return [c.r, c.g, c.b, h ? 1 : 0]; }; k.rim.fin.value.set(...V4(e.fin)); k.rim.cal.value.set(...V4(e.cal)); k.low = e.low ?? 0; k.neon.visible = !!e.neon; if (e.neon) k.neon.material.color.set(e.neon);
    if (k.wheels) for (const w of k.wheels) { const G = e.rim ? auto('rim-' + e.rim).body : w.own; w.o.geometry = G; e.rim ? w.o.scale.set(w.ww / 0.21, w.r / 0.33, w.r / 0.33) : w.o.scale.set(1, 1, 1); }
  }
  paint(colour) { this.k.paint.set(colour); }
  hat(colour) { this.hatColour = colour; if (this.k.hat) this.k.hat.material.userData.paint.set(colour); }
  /** A loose helmet for trying on. */
  helmet(eye) { const o = makeHelmet(this.lamps, this.hatColour), H = { info: { y0: o.userData.y0 } }; o.matrixAutoUpdate = false; o.userData.seat = new THREE.Matrix4().makeTranslation(0, eye[1] + 0.012 - H.info.y0, eye[2] - 0.085); this.scene.add(o); return o; }
  /** Clothes: shirt and trousers. */
  wear(a, b) { this.dress = [a, b]; for (const k of Object.values(this.kept)) if (k.tint) { k.tint.iA.value.set(a); k.tint.iB.value.set(b); } }
  mesh(g, m) { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; }
  car(key) {
    const V = auto(key), S = AUTOS[key], m = autoMaterial(key, { hi: true, lamps: this.lamps, dust: 0.45 }), root = new THREE.Group(), hull = new THREE.Group(), pane = new THREE.Mesh(V.glass, autoGlass()); root.add(hull); pane.renderOrder = 1; hull.add(this.mesh(V.body, m), pane);
    const rim = { fin: { value: new THREE.Vector4() }, cal: { value: new THREE.Vector4() } }, mw = vehicleMaterial(autoSkin(key, S, true), { hi: true, lamps: this.lamps, dust: 0.45, rim }), neon = neonGlow(S.W * 1.7, V.info.len * 1.18); root.add(neon);
    const wheels = V.info.wheels.map(([x, y, z, r]) => { const s = new THREE.Group(), o = this.mesh(V.wheel, mw), f = new THREE.Group(); if (x < 0) f.rotation.y = Math.PI; f.add(o); s.add(f); s.position.set(x, y, z); root.add(s); return { s, o, own: V.wheel, ww: S.ww, side: Math.sign(x), x, y, z, r, front: z > 0 }; });
    return { root, hull, wheels, rim, neon, low: 0, paint: m.userData.paint, pane, eye: [-S.W * 0.2, S.H - (S.H > 1.7 ? 0.32 : 0.265), (S.seatZ ?? 0.12) + 0.02], info: { len: V.info.len, wid: V.info.wid, wheels: V.info.wheels.map(([x, , z, r]) => ({ x, z, r, w: 0.2, front: z > 0 })) } };
  }
  bike(key) {
    const V = auto(key), fit = { grip: [0.322, 1.07, 0.212], seat: [0.915, -0.215], peg: [0.165, 0.4, -0.1], wide: [0.078, 0.098], ...V.info }, m = vehicleMaterial(bikeSkin(key, true), { hi: true, color: RIDES[key].color, lamps: this.lamps, dust: 0.55 }), root = new THREE.Group(), hull = new THREE.Group(), head = V.info.head, front = new THREE.Group(), inner = new THREE.Group(); root.add(hull); const stand = this.mesh(V.stand, m); hull.add(this.mesh(V.body, m), stand); front.position.set(...head); inner.position.set(...head.map((v) => -v)); front.add(inner); hull.add(front); inner.add(this.mesh(V.front, m)); const lens = this.mesh(V.lens, lampMaterial(key)); inner.add(lens);
    const rim = { fin: { value: new THREE.Vector4() }, cal: { value: new THREE.Vector4() } }, mw = vehicleMaterial(bikeSkin(key, true), { hi: true, color: RIDES[key].color, lamps: this.lamps, dust: 0.55, rim }), neon = neonGlow(1.5, 2.6); root.add(neon); const wf = this.mesh(V.wheelF, mw), wr = this.mesh(V.wheelR, mw); wf.position.set(0, V.info.front[1], V.info.front[0]); wr.position.set(0, V.info.rear[1], V.info.rear[0]); inner.add(wf); hull.add(wr);
    const fig = figure('rider'), data = new Float32Array(ROW), bones = new THREE.DataTexture(data, 57, 1, THREE.RGBAFormat, THREE.FloatType), tint = { iA: col('#33241b'), iB: col('#15161a'), iS: col('#d3a483') }, [sm, dm] = figureMaterial(fig, { bones, tint }), rider = this.mesh(fig.lods[0], sm); fit.sit = Math.min(fit.seat[1], fit.grip[2] - 0.525); /* far enough back for easy arms */ rider.customDepthMaterial = dm; rider.frustumCulled = false; hull.add(rider);
    const hat = makeHelmet(this.lamps, this.hatColour), H = { body: hat.geometry, info: { y0: hat.userData.y0 } }, eye = fig.info.eye; hat.matrixAutoUpdate = false; hat.userData.seat = new THREE.Matrix4().makeTranslation(0, eye[1] + 0.012 - H.info.y0, eye[2] - 0.085); H.body.computeBoundingBox(); hat.userData.rest = new THREE.Matrix4().makeRotationY(0.5).setPosition(0, fit.seat[0] - 0.1 - H.body.boundingBox.min.y, fit.seat[1] + 0.02); hull.add(hat); if (this.dress) { tint.iA.value.set(this.dress[0]); tint.iB.value.set(this.dress[1]); }
    return { root, hull, front, lens: lens.material, wf, wr, stand, rim, neon, low: 0, rider, hat, fit, tint, paint: m.userData.paint, bones, data, body: new Body(fig.info.joints), axis: new THREE.Vector3(0, 0.918, -0.396).normalize(), head: new THREE.Vector3(...head), foot: 1, look: 0, tuck: 0, info: { len: V.info.len, wid: V.info.wid, bike: true, wheels: [{ x: 0, z: V.info.front[0], r: V.info.front[1], w: fit.wide[0], front: true }, { x: 0, z: V.info.rear[0], r: V.info.rear[1], w: fit.wide[1], front: false }] } };
  }
/** Somebody slapped you: dir is the way your head goes. */
  slap(dir) { this.hit = 0.8; this.side = dir; }
  give(side) { this.gv = 0.0001; this.gs = side; }
  /** Where the hand on that side is, in the world. */
  hand(side, grip, out) { const k = this.k, d = k.data, o = (side > 0 ? 11 : 12) * 12; k.hull.updateWorldMatrix(true, false); return out.copy(k.hull.matrixWorld).multiply((this.hm ??= new THREE.Matrix4()).set(d[o], d[o + 1], d[o + 2], d[o + 3], d[o + 4], d[o + 5], d[o + 6], d[o + 7], d[o + 8], d[o + 9], d[o + 10], d[o + 11], 0, 0, 0, 1)).multiply(grip); }
  update(dt, car, t) {
    const k = this.k; k.root.position.set(car.x, car.y, car.z); k.root.rotation.set(0, car.yaw, 0);
    if (k.wheels) { k.hull.rotation.set(car.pitch, 0, car.roll, 'YXZ'); k.hull.position.y = -k.low; k.wheels.forEach((w, i) => { const q = car.wheels[i], hy = -Math.sin(car.pitch) * w.z + Math.sin(car.roll) * w.x; w.s.position.y = w.y + hy + q.c; w.s.rotation.y = w.front ? clamp(car.steer * lerp(1, 2.1, smooth(3, 13, Math.abs(car.speed))), -0.64, 0.64) : 0; /* at speed a real car needs only a few degrees: shown a little larger, so that you see it */ w.o.rotation.x = q.spin * w.side; }); return; }
    const F = k.fit.grip, [pgx, pgy, pgz] = k.fit.peg, v = Math.abs(car.speed), wob = Math.sin(t * 17) * car.wob * 0.16, lean = car.lean + wob, vib = car.held ? 0 : Math.sin(t * 61) * 0.0012; k.hull.rotation.set(car.pitch, 0, lean, 'YXZ'); /* past the forks' travel it stands on one wheel, not in the road */ k.hull.position.y = vib + Math.max(0, Math.abs(car.dive ?? 0) - 0.05) * 0.62;
    const st = car.steer * lerp(1, 0.7, smooth(4, 20, v)) + wob * 1.2; k.front.quaternion.setFromAxisAngle(k.axis, st); k.lens.emissiveIntensity = this.lamps.head.value * 0.55; k.wf.rotation.x = car.wheels[0].spin; k.wr.rotation.x = car.wheels[1].spin;
    // rider: hands follow the bars, a foot goes down at rest, body tucks at speed and braces under braking
    k.stand.visible = !!this.off; k.foot = damp(k.foot, v < 1.1 ? 1 : 0, 6, dt || 1); k.tuck = damp(k.tuck, smooth(15, 32, v), 2, dt || 1); k.look = damp(k.look, clamp(car.steer * 75, -34, 34), 4, dt || 1); /* a slap snaps the head round, then it comes back */ if (this.hit > 0) this.hit -= dt; const h = this.hit > 0 ? 0.8 - this.hit : 9, jerk = h < 0.8 ? smooth(0, 0.09, h) * (1 - smooth(0.16, 0.78, h)) * this.side : 0; k.brace = damp(k.brace ?? 0, clamp(-car.ax / 15, 0, 1), 9, dt || 1);
    const q = (this.q ??= new THREE.Quaternion()).setFromAxisAngle(k.axis, st), grip = (s) => (this.g ??= new THREE.Vector3()).set(s * F[0], F[1], F[2]).sub(k.head).applyQuaternion(q).add(k.head), H = (s) => { const g = grip(s); return [g.x - s * 0.012, g.y + 0.04, g.z - 0.075]; }, f = k.foot, down = [lerp(pgx, 0.31, f), lerp(pgy, 0.105, f), lerp(pgz, k.fit.sit + 0.2, f)];
    let HL = H(1), HR = H(-1), turn = 0; if (this.gv > 0) { this.gv += dt / 2.3; const u = this.gv, sd = this.gs, mix = (a, b, w) => a.map((v, i) => lerp(v, b[i], w)), down = smooth(0, 0.2, u) * (1 - smooth(0.42, 0.56, u)), out = smooth(0.44, 0.62, u) * (1 - smooth(0.84, 1, u)), to = mix(mix(H(sd), [sd * 0.21, k.fit.seat[0] + 0.02, k.fit.sit + 0.07], down), [sd * 0.66, k.fit.seat[0] + 0.3, k.fit.sit + 0.34], out); if (sd > 0) HL = to; else HR = to; turn = sd * 48 * smooth(0, 0.16, u) * (1 - smooth(0.86, 1, u)); if (u >= 1) this.gv = 0; }
    k.body.solve(rideSpec(k.body, { y: k.fit.seat[0] + car.jolt * 0.05 * Math.sin(t * 40), z: k.fit.sit - k.brace * 0.015, x: 0, lean: lerp(5, 11, k.tuck) - k.brace * 4, roll: -lean * 20 - jerk * 9, tuck: k.tuck, look: k.look + jerk * 82 + turn, L: HL, R: HR, footL: down, footR: [-pgx, pgy, pgz] }), k.data); k.bones.needsUpdate = true;
    const d = k.data, o = 48; if (this.off) k.hat.matrix.copy(k.hat.userData.rest); else k.hat.matrix.set(d[o], d[o + 1], d[o + 2], d[o + 3], d[o + 4], d[o + 5], d[o + 6], d[o + 7], d[o + 8], d[o + 9], d[o + 10], d[o + 11], 0, 0, 0, 1).multiply(k.hat.userData.seat); k.hat.matrixWorldNeedsUpdate = true;
  }
}
