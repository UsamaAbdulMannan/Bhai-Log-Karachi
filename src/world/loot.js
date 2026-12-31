import * as THREE from 'three';
import { LOW, UR } from './textures.js'; import { makeCanvas, makeRng } from '../util.js';

/** Bundles of rupees: a few lying about the city, and whatever dacoits drop. */
export class Loot {
  constructor(scene, net) {
    this.net = net; this.rng = makeRng(777); this.list = []; const [c, g] = makeCanvas(256, 128); g.fillStyle = '#3f8f6a'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#d9ecdc'; g.fillRect(8, 8, 240, 112); g.fillStyle = '#2f7a58'; g.font = `800 54px ${UR}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('1000', 172, 46); g.font = `700 24px ${UR}`; g.fillText('روپے', 172, 92); g.beginPath(); g.arc(62, 64, 36, 0, 7); g.fill(); g.fillStyle = '#e8e2c4'; g.fillRect(112, 0, 22, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    this.m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.13, 0.21), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, emissive: '#2f7a58', emissiveIntensity: 0.25 }), 24); this.m.castShadow = true; this.m.frustumCulled = false; this.m.count = 0; this.o = new THREE.Object3D(); scene.add(this.m);
  }
  drop(x, z, amount) { const n = Math.min(5, 1 + Math.floor(amount / 900)); for (let i = 0; i < n; i++) { const a = this.rng() * 6.3, d = n > 1 ? 1.4 + this.rng() : 0.8; this.list.push({ x: x + Math.sin(a) * d, z: z + Math.cos(a) * d, n: Math.round(amount / n), age: 0, hot: true }); } if (this.list.length > 24) this.list.splice(0, this.list.length - 24); }
  update(dt, t, W, reach, got) {
    let idle = 0; this.list = this.list.filter((q) => { q.age += dt; const d = Math.hypot(q.x - W.x, q.z - W.z); if (d < reach && q.age > 0.3) { got(q.n, q.hot); return false; } if (!q.hot) idle++; return q.hot ? q.age < 90 : d < 190; }); if (idle < (LOW ? 3 : 6) && this.rng.chance(dt * 0.8)) { const r = this.rng.pick(this.net.roads); if (r.type !== 'minor' && r.L > 60) { const p = this.net.at(r, this.rng.range(20, r.L - 20), (r.hw + r.walk * this.rng.range(0.2, 0.8)) * (this.rng.chance(0.5) ? 1 : -1)), d = Math.hypot(p.x - W.x, p.z - W.z); if (d > 24 && d < 170 && p.y < 0.01) this.list.push({ x: p.x, z: p.z, n: this.rng.int(1, 6) * 100, age: 0, hot: false }); } }
    this.m.count = this.list.length; this.list.forEach((q, i) => { this.o.position.set(q.x, this.net.ground(q.x, q.z, 0.5) + 0.42 + Math.sin(t * 2.6 + i) * 0.09, q.z); this.o.rotation.set(0.35, t * 1.7 + i, 0); this.o.updateMatrix(); this.m.setMatrixAt(i, this.o.matrix); }); this.m.instanceMatrix.needsUpdate = true;
  }
}
