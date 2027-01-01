import * as THREE from 'three';
/** Small things are worth drawing only so far away. Each is given its place, its own size and how far off it still matters. */
class Reach {
  constructor() { this.list = []; this.k = 1; }
  add(o, x, z, r, far) { this.list.push({ o, x, z, r, far }); return o; }
  update(px, pz) { for (const q of this.list) { const f = q.far * this.k + q.r; q.o.visible = (q.x - px) ** 2 + (q.z - pz) ** 2 < f * f; } }
}
export const reach = new Reach();
/** Cuts one long mesh into pieces `size` metres across that share its vertices, so each can be skipped when out of sight: [geometry, x, z, radius]. */
export function slices(g, size) {
  const P = g.attributes.position.array, I = g.index.array, M = new Map(); for (let i = 0; i < I.length; i += 3) { const x = (P[I[i] * 3] + P[I[i + 1] * 3] + P[I[i + 2] * 3]) / 3, z = (P[I[i] * 3 + 2] + P[I[i + 1] * 3 + 2] + P[I[i + 2] * 3 + 2]) / 3, k = `${Math.floor(x / size)},${Math.floor(z / size)}`; let a = M.get(k); if (!a) M.set(k, (a = [])); a.push(I[i], I[i + 1], I[i + 2]); }
  return [...M.values()].map((a) => { const b = new THREE.Box3(), v = new THREE.Vector3(), q = new THREE.BufferGeometry(); for (const i of a) b.expandByPoint(v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])); for (const [k, t] of Object.entries(g.attributes)) q.setAttribute(k, t); q.setIndex(a); q.boundingBox = b; q.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); return [q, q.boundingSphere.center.x, q.boundingSphere.center.z, q.boundingSphere.radius]; });
}
