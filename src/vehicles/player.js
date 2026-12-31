import * as THREE from 'three';
import { clamp, damp, lerp, smooth } from '../util.js';
import { vehicle } from './garage.js'; import { skin, vehicleMaterial } from './skins.js'; import { RIDES } from './physics.js';
import { figure, figureMaterial, SKINS } from '../people/figures.js'; import { Body, ROW, rideSpec } from '../people/body.js';

const col = (h) => ({ value: new THREE.Color(h) }), X = new THREE.Vector3(1, 0, 0);
/** What you see yourself on: the CB150F with its rider, or the Civic. */
export class Player {
  constructor(scene, lamps) { this.scene = scene; this.lamps = lamps; this.root = new THREE.Group(); scene.add(this.root); this.kept = {}; }
  set(key) {
    this.root.clear(); this.key = key; const k = (this.kept[key] ??= this[key]()); this.root.add(k.root); this.k = k; this.info = k.info; return k;
  }
  mesh(g, m) { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; }
  civic() {
    const V = vehicle('civic'), m = vehicleMaterial(skin('civic', true), { hi: true, color: RIDES.civic.color, lamps: this.lamps, dust: 0.45 }), root = new THREE.Group(), hull = new THREE.Group(); root.add(hull); hull.add(this.mesh(V.body, m));
    const wheels = V.info.wheels.map(([x, y, z, r]) => { const s = new THREE.Group(), o = this.mesh(V.wheel, m), f = new THREE.Group(); if (x < 0) f.rotation.y = Math.PI; f.add(o); s.add(f); s.position.set(x, y, z); root.add(s); return { s, o, side: Math.sign(x), x, y, z, r, front: z > 0 }; });
    return { root, hull, wheels, info: { len: V.info.len, wid: V.info.wid, wheels: V.info.wheels.map(([x, , z, r]) => ({ x, z, r, w: 0.2, front: z > 0 })) } };
  }
  cb150() {
    const V = vehicle('cb150'), m = vehicleMaterial(skin('cb150', true), { hi: true, color: RIDES.cb150.color, lamps: this.lamps, dust: 0.8 }), root = new THREE.Group(), hull = new THREE.Group(), head = V.info.head, front = new THREE.Group(), inner = new THREE.Group(); root.add(hull); hull.add(this.mesh(V.body, m)); front.position.set(...head); inner.position.set(...head.map((v) => -v)); front.add(inner); hull.add(front); inner.add(this.mesh(V.front, m));
    const wf = this.mesh(V.wheelF, m), wr = this.mesh(V.wheelR, m); wf.position.set(0, V.info.front[1], V.info.front[0]); wr.position.set(0, V.info.rear[1], V.info.rear[0]); inner.add(wf); hull.add(wr);
    const fig = figure('rider'), data = new Float32Array(ROW), bones = new THREE.DataTexture(data, 57, 1, THREE.RGBAFormat, THREE.FloatType), tint = { iA: col('#33241b'), iB: col('#15161a'), iS: col(SKINS[1]) }, [sm, dm] = figureMaterial(fig, { bones, tint }), rider = this.mesh(fig.lods[0], sm); rider.customDepthMaterial = dm; rider.frustumCulled = false; hull.add(rider);
    return { root, hull, front, wf, wr, rider, bones, data, body: new Body(fig.info.joints), axis: new THREE.Vector3(0, 0.918, -0.396).normalize(), head: new THREE.Vector3(...head), foot: 1, look: 0, tuck: 0, info: { len: 2.06, wid: 0.78, bike: true, wheels: [{ x: 0, z: 0.66, r: 0.3, w: 0.09, front: true }, { x: 0, z: -0.66, r: 0.31, w: 0.11, front: false }] } };
  }
  update(dt, car, t) {
    const k = this.k; k.root.position.set(car.x, car.y, car.z); k.root.rotation.set(0, car.yaw, 0);
    if (this.key === 'civic') { k.hull.rotation.set(car.pitch, 0, car.roll, 'YXZ'); k.hull.position.y = 0; k.wheels.forEach((w, i) => { const q = car.wheels[i], hy = -Math.sin(car.pitch) * w.z + Math.sin(car.roll) * w.x; w.s.position.y = w.y + hy + q.c; w.s.rotation.y = w.front ? car.steer : 0; w.o.rotation.x = q.spin * w.side; }); return; }
    const v = Math.abs(car.speed), wob = Math.sin(t * 17) * car.wob * 0.16, lean = car.lean + wob, vib = car.held ? 0 : Math.sin(t * 61) * 0.0012; k.hull.rotation.set(car.pitch * 0.9, 0, lean, 'YXZ'); k.hull.position.y = vib;
    const st = car.steer * lerp(1, 0.7, smooth(4, 20, v)) + wob * 1.2; k.front.quaternion.setFromAxisAngle(k.axis, st); k.wf.rotation.x = car.wheels[0].spin; k.wr.rotation.x = car.wheels[1].spin;
    // rider: hands follow the bars, a foot goes down at rest, body tucks at speed and braces under braking
    k.foot = damp(k.foot, v < 1.1 ? 1 : 0, 6, dt || 1); k.tuck = damp(k.tuck, smooth(15, 32, v), 2, dt || 1); k.look = damp(k.look, clamp(car.steer * 75, -34, 34), 4, dt || 1); k.brace = damp(k.brace ?? 0, clamp(-car.ax / 15, 0, 1), 9, dt || 1);
    const q = (this.q ??= new THREE.Quaternion()).setFromAxisAngle(k.axis, st), grip = (s) => (this.g ??= new THREE.Vector3()).set(s * 0.322, 1.07, 0.212).sub(k.head).applyQuaternion(q).add(k.head), H = (s) => { const g = grip(s); return [g.x - s * 0.012, g.y + 0.04, g.z - 0.075]; }, f = k.foot, down = [lerp(0.165, 0.31, f), lerp(0.4, 0.105, f), lerp(-0.1, 0.04, f)];
    k.body.solve(rideSpec(k.body, { y: 0.915 + car.jolt * 0.05 * Math.sin(t * 40), z: -0.215 - k.brace * 0.02, x: 0, lean: lerp(15, 30, k.tuck) - k.brace * 9, roll: -lean * 20, tuck: k.tuck, look: k.look, L: H(1), R: H(-1), footL: down, footR: [-0.165, 0.4, -0.1] }), k.data); k.bones.needsUpdate = true;
  }
}
