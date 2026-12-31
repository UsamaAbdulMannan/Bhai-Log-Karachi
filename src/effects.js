import * as THREE from 'three';
import { clamp, lerp, makeCanvas, Geo, L, rgb, mat4 } from './util.js';
import { canvasTex, UR, DISPLAY } from './world/textures.js';
import { ART } from './vehicles/models.js';

/** Dust, spray and tyre smoke in one points cloud. */
export class Particles {
  constructor(scene, n = 420) {
    this.n = n; this.i = 0; this.p = Array.from({ length: n }, () => ({ l: 0, m: 1 })); const g = (this.g = new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3).fill(-99), 3)); g.setAttribute('col', new THREE.BufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('size', new THREE.BufferAttribute(new Float32Array(n), 1));
    this.u = { uH: { value: 800 }, uL: { value: 1 } }; const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, vertexShader: 'attribute vec4 col; attribute float size; varying vec4 vC; uniform float uH; void main(){ vC = col; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = min(size * uH / max(-p.z, .6), 420.); }', fragmentShader: 'varying vec4 vC; uniform float uL; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = smoothstep(1., .1, d) * vC.a; if (a < .004) discard; gl_FragColor = vec4(vC.rgb * uL, a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    this.o = new THREE.Points(g, m); this.o.frustumCulled = false; this.o.renderOrder = 8; scene.add(this.o);
  }
  add(x, y, z, vx, vy, vz, size, grow, life, c, a, g = 0) { Object.assign(this.p[this.i], { g, x, y, z, vx, vy, vz, size, grow, l: life, m: life, c, a }); this.i = (this.i + 1) % this.n; }
  update(dt) { const P = this.g.attributes.position.array, C = this.g.attributes.col.array, S = this.g.attributes.size.array; this.p.forEach((p, i) => { if (p.l <= 0) { C[i * 4 + 3] = 0; return; } p.l -= dt; const f = Math.exp(-dt * 1.8); p.vx *= f; p.vz *= f; p.vy = p.vy * f + (p.g ?? 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.size += p.grow * dt; const t = clamp(p.l / p.m, 0, 1); P[i * 3] = p.x; P[i * 3 + 1] = p.y; P[i * 3 + 2] = p.z; C[i * 4] = p.c[0]; C[i * 4 + 1] = p.c[1]; C[i * 4 + 2] = p.c[2]; C[i * 4 + 3] = p.a * t * Math.min(1, (1 - t) * 8); S[i] = p.size; }); for (const k of ['position', 'col', 'size']) this.g.attributes[k].needsUpdate = true; }
}

/** Soft contact shadows that tie people and vehicles to the ground, whatever the light. */
export class Blobs {
  constructor(scene, n = 260) { const [c, g] = makeCanvas(64, 64), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(0.45, 'rgba(0,0,0,.72)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); const p = new THREE.PlaneGeometry(1, 1); p.rotateX(-Math.PI / 2); this.a = new Float32Array(n); p.setAttribute('iO', (this.at = new THREE.InstancedBufferAttribute(this.a, 1))); const m = new THREE.MeshBasicMaterial({ map: canvasTex(c, false), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -12, polygonOffsetUnits: -90 }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n attribute float iO; varying float vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vO = iO;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n varying float vO;').replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.a *= vO;'); }; this.n = n; this.i = 0; this.m = new THREE.InstancedMesh(p, m, n); this.m.frustumCulled = false; this.m.renderOrder = 1; this.o = new THREE.Object3D(); scene.add(this.m); }
  begin() { this.i = 0; }
  add(x, y, z, yaw, w, l, a) { if (this.i >= this.n) return; const o = this.o; o.position.set(x, y + 0.035, z); o.rotation.y = yaw; o.scale.set(w, 1, l); o.updateMatrix(); this.a[this.i] = a; this.m.setMatrixAt(this.i++, o.matrix); }
  end() { this.m.count = this.i; this.m.instanceMatrix.needsUpdate = this.at.needsUpdate = true; }
}

/** Ring buffer of tyre marks. */
export class Tracks {
  constructor(scene, n = 1400) {
    this.n = n; this.i = 0; this.last = new Map(); const g = (this.g = new THREE.BufferGeometry()), idx = []; for (let i = 0; i < n; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 12).fill(-50), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 16), 4)); g.setIndex(idx);
    this.m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -10, polygonOffsetUnits: -90 })); this.m.frustumCulled = false; this.m.renderOrder = 1; scene.add(this.m);
  }
  mark(id, x, y, z, lx, lz, w, a, c) {
    const L_ = this.last.get(id); if (a <= 0.02) { this.last.delete(id); return; } const cur = { x, y, z, a, lx: lx * w / 2, lz: lz * w / 2 }; if (!L_) { this.last.set(id, cur); return; } const d = Math.hypot(x - L_.x, z - L_.z); if (d < 0.45) return; if (d > 5) { this.last.set(id, cur); return; }
    const P = this.g.attributes.position, C = this.g.attributes.color, k = this.i * 4; [[L_, 1], [L_, -1], [cur, 1], [cur, -1]].forEach(([q, s], j) => { P.setXYZ(k + j, q.x + q.lx * s, q.y + 0.1, q.z + q.lz * s); C.setXYZW(k + j, c[0], c[1], c[2], q.a); }); P.needsUpdate = C.needsUpdate = true; this.i = (this.i + 1) % this.n; this.last.set(id, cur);
  }
  clear() { this.g.attributes.color.array.fill(0); this.g.attributes.color.needsUpdate = true; this.last.clear(); }
}

/** A pair of truck-art banners and a light column for the next checkpoint. */
export function makeGate(artMat) {
  const G = new THREE.Group(), pole = new THREE.MeshStandardMaterial({ color: '#d9d4c8', roughness: 0.5 }); const [r0, r1] = [ART.floral, ART.truck];
  const banner = new THREE.PlaneGeometry(1.5, 5.4, 1, 10), uv = banner.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, r1[0] + 0.25 * uv.getX(i), r1[1] + (r1[3] - r1[1]) * uv.getY(i)); G.posts = [];
  for (const s of [-1, 1]) { const p = new THREE.Group(), a = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 7.4, 8), pole), b = new THREE.Mesh(banner.clone(), artMat); a.position.y = 3.7; b.position.set(0.82, 4.4, 0); a.castShadow = b.castShadow = true; p.add(a, b); G.add(p); G.posts.push(p); }
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 60, 32, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 1 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vU; uniform float t, k; void main(){ float a = pow(1. - vU.y, 3.) * .34 + .22 * smoothstep(.03, .0, abs(fract(vU.y * 7. - t * .5) - .5) * vU.y); gl_FragColor = vec4(vec3(1., .42, .14) * k, a * k); }' })); beam.position.y = 30; G.beam = beam; G.add(beam); return G;
}

export function chaiGeo() {
  const g = new Geo(), clay = rgb('#b5562a'); const pts = [[0, 0], [0.24, 0], [0.3, 0.16], [0.36, 0.6], [0.4, 0.64], [0.34, 0.64], [0.31, 0.56], [0, 0.56]].map((p) => new THREE.Vector2(...p)); g.add(new THREE.LatheGeometry(pts, 22), mat4(0, 0, 0), clay); g.add(new THREE.CircleGeometry(0.31, 22), mat4(0, 0.575, 0, 0, -Math.PI / 2), rgb('#c98a4e')); g.add(new THREE.CylinderGeometry(0.385, 0.375, 0.07, 22, 1, true), mat4(0, 0.5, 0), rgb('#ffcf3f')); g.add(new THREE.CylinderGeometry(0.34, 0.325, 0.07, 22, 1, true), mat4(0, 0.22, 0), rgb('#0f6f68')); return g.build();
}
export function flagMesh() {
  const [c, g] = makeCanvas(384, 256); g.fillStyle = '#fff'; g.fillRect(0, 0, 384, 256); g.fillStyle = '#01411c'; g.fillRect(96, 0, 288, 256); g.fillStyle = '#fff'; g.beginPath(); g.arc(240, 128, 76, 0, 7); g.fill(); g.fillStyle = '#01411c'; g.beginPath(); g.arc(262, 110, 68, 0, 7); g.fill(); g.fillStyle = '#fff'; g.save(); g.translate(284, 86); g.rotate(-0.7); g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 10 : 25, a = (i / 10) * Math.PI * 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); g.restore();
  const geo = new THREE.PlaneGeometry(1.02, 0.68, 12, 4); geo.translate(0.51, 0, 0); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: canvasTex(c, false), side: THREE.DoubleSide, roughness: 0.8 })); m.castShadow = true; const b = geo.attributes.position.array.slice(); m.wave = (t, v) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = b[i * 3]; p.setZ(i, Math.sin(x * 6 - t * (6 + v * 0.5)) * 0.1 * x); p.setY(i, b[i * 3 + 1] - x * 0.16 / (1 + v * 0.3)); } p.needsUpdate = true; }; return m;
}
