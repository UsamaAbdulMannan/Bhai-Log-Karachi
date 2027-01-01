import * as THREE from 'three';
import { Geo, L, makeRng, mat4, rgb } from '../util.js';
import { LOW, photo } from './textures.js';

// Sheets are painted by tools/paint-ads.html. Rectangles are pixels on a 2048 square: [x, y, w, h].
const BRANDS = Array.from({ length: 32 }, (_, i) => [(i % 4) * 512 + 3, (i >> 2) * 256 + 3, 506, 250]), TALL = [0, 1, 2, 3, 4].map((i) => [i * 400 + 1, 1, 398, 598]), WIDE = [0, 1, 2, 3, 4].map((i) => [(i % 3) * 682 + 2, 602 + Math.floor(i / 3) * 341, 677, 337]), FLAG = [0, 1, 2, 3, 4].map((i) => [i * 384 + 2, 1286, 380, 252]), WALLS = Array.from({ length: 16 }, (_, i) => [(i % 2) * 1024 + 6, (i >> 1) * 256 + 6, 1012, 244]);
const CARE = [25, 27], CHHIPA = [1366, 943, 678, 337], CELL = 220; // Shaukat Khanum boards; chunk size

class Quads {
  constructor() { this.p = []; this.n = []; this.u = []; this.i = []; }
  /** Upright panel centred on (x, y, z), facing yaw. */
  add(x, y, z, w, h, yaw, r) { const s = Math.sin(yaw), c = Math.cos(yaw), b = this.p.length / 3; for (const [a, e] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) { this.p.push(x + c * a * w, y + e * h, z - s * a * w); this.n.push(s, 0, c); this.u.push((r[0] + (a + 0.5) * r[2]) / 2048, 1 - (r[1] + (0.5 - e) * r[3]) / 2048); } this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); return g; }
}
function sheet(name) { let im = photo[name]; if (LOW) { const c = document.createElement('canvas'); c.width = c.height = 1024; c.getContext('2d').drawImage(im, 0, 0, 1024, 1024); im = c; } const t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = LOW ? 3 : 12; t.needsUpdate = true; return t; }

/** Billboards, rooftop boards, wall chalking, posters and party flags. */
export class Ads {
  constructor(net, city, colliders, cityMat, lamps, time) {
    const rng = makeRng(4711), group = (this.group = new THREE.Group()), cells = new Map(), q = {}; this.count = { boards: 0, walls: 0, posters: 0, flags: 0 };
    const cell = (x, z) => { const k = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`; let c = cells.get(k); if (!c) cells.set(k, (c = { x: (Math.floor(x / CELL) + 0.5) * CELL, z: (Math.floor(z / CELL) + 0.5) * CELL, boards: new Quads(), post: new Quads(), walls: new Quads(), steel: new Geo(), flags: [] })); return c; };
    const smart = (x, z) => /Clifton|DHA|Bath/.test(net.districtAt(x, z).name), steel = rgb('#7f8686'), dark = rgb('#33383a');
    // every brand appears before any repeats; charity and party boards are dealt in evenly
    let bag = [], n = 0, pol = 0, care = 0; const next = () => { const i = n++; if (i % 11 === 7) return ['post', CHHIPA]; if (i % 9 === 4) return ['boards', BRANDS[CARE[care++ % 2]]]; if (i % 5 === 2) return ['post', WIDE[pol++ % 5]]; if (!bag.length) bag = BRANDS.map((_, k) => k).filter((k) => !CARE.includes(k)).sort(() => rng() - 0.5); return ['boards', BRANDS[bag.pop()]]; };

    for (const r of net.roads) if (r.type !== 'minor' && !r.carfree) for (const sd of [1, -1]) for (let s = rng.range(50, 150); s < r.L - 45; s += rng.range(170, 330)) { // big boards on a single post
      const p = net.at(r, s); if (p.y > 0.02 || net.inNode(p.x, p.z, 12)) continue; const lat = (r.hw + r.walk - 0.35) * sd, x = p.x + p.tz * lat, z = p.z - p.tx * lat, o = net.query(x, z, false, r, q); if ((o.road && o.e < 4) || colliders.hits(x, z, 0.35, 0.35, 0) || net.inView(x, z)) continue;
      const w = r.type === 'major' ? 9 : 7.4, h = w / 2, y = 7.6 + h / 2, bl = lat - sd * (w / 2 - 1.1), bx = p.x + p.tz * bl, bz = p.z - p.tx * bl, yaw = Math.atan2(-p.tx, -p.tz), c = cell(bx, bz), fx = Math.sin(yaw), fz = Math.cos(yaw);
      for (const [d, a] of [[1, yaw], [-1, yaw + Math.PI]]) { const [k, rect] = next(); c[k].add(bx + fx * d * 0.2, y, bz + fz * d * 0.2, w, h, a, rect); this.count.boards++; } c.steel.box(bx, y - h / 2 - 0.12, bz, w + 0.24, h + 0.24, 0.34, yaw, dark); c.steel.add(new THREE.CylinderGeometry(0.2, 0.27, y - h / 2, 9, 1, true), mat4(x, (y - h / 2) / 2, z), steel); c.steel.box((x + bx) / 2, y - h / 2 - 0.42, (z + bz) / 2, Math.hypot(x - bx, z - bz) + 0.6, 0.32, 0.3, yaw, steel); for (const e of [-0.3, 0.3]) for (const d of [-1, 1]) c.steel.box(bx + Math.cos(yaw) * e * w + fx * d * 0.65, y - h / 2 - 0.2, bz - Math.sin(yaw) * e * w + fz * d * 0.65, 0.3, 0.1, 0.9, yaw, steel);
      colliders.circle(x, z, 0.3, 9);
    }
    const party = (x, z) => (Math.abs(Math.floor(x / 230) * 7 + Math.floor(z / 230) * 13) + 2) % 5;
    for (const ch of city.chunks.values()) for (const o of ch.lots) { if (o.clean) continue; // no chalking on masjids and schools
      const s = Math.sin(o.yaw), c = Math.cos(o.yaw), hw = o.w / 2, hd = o.d / 2, at = (lx, lz) => [o.x + lx * c + lz * s, o.z - lx * s + lz * c], rd = makeRng(o.seed ^ 0x5bd1);
      if (o.ad) { const w = Math.min(o.w * 0.8, 11), y = o.H + 1.9 + w / 4; for (const [lz, a] of [[hd - 0.72, 0], [hd - 0.98, Math.PI]]) { const [x, z] = at(0, lz), [k, rect] = next(); cell(x, z)[k].add(x, y, z, w, w / 2, o.yaw + a, rect); this.count.boards++; } }
      // painted walls: only where someone on a road can read them
      const tall = o.style !== 'house', sides = []; if (tall && o.shops) sides.push([hw, 0, Math.PI / 2, o.d], [0, -hd, Math.PI, o.w], [-hw, 0, -Math.PI / 2, o.d]); else if (!tall) { const g = (o.seed >> 5) & 1 ? -1 : 1, gx = g * (hw - 3), a = g > 0 ? -hw : gx + 2.4, b = g > 0 ? gx - 2.4 : hw; sides.push([(a + b) / 2, hd, 0, b - a], [hw, 0, Math.PI / 2, o.d], [0, -hd, Math.PI, o.w], [-hw, 0, -Math.PI / 2, o.d]); } else continue;
      const posh = smart(o.x, o.z); for (const [lx, lz, a, len] of sides) {
        const yaw = o.yaw + a, nx = Math.sin(yaw), nz = Math.cos(yaw), [x, z] = at(lx, lz), px = x + nx * 3, pz = z + nz * 3; if (len < 4.5 || !rd.chance(posh ? 0.14 : 0.62) || colliders.hits(px, pz, 0.6, 0.6, 0)) continue; const f = net.query(px, pz, false, null, q); if (!f.road || f.e > 8) continue;
        const tx = Math.cos(yaw), tz = -Math.sin(yaw), put = (k, u, y, w, h, r, off) => cell(x, z)[k].add(x + tx * u + nx * off, y, z + tz * u + nz * off, w, h, yaw, r);
        if (tall && rd.chance(0.34)) { const m = Math.min(6, Math.floor((len - 1) / 0.95)), who = party(x, z), u0 = rd.range(-1, 1) * (len / 2 - 0.5 - m * 0.47); for (let i = 0; i < m; i++) { put('post', u0 + (i - (m - 1) / 2) * 0.93, 2.35 + rd.range(-0.03, 0.03), 0.9, 1.35, TALL[who], 0.05); this.count.posters++; } if (len > 13) { put('walls', 0, 0.95, Math.min(5.4, len - 1), 1.3, WALLS[rd.int(0, 15)], 0.045); this.count.walls++; } continue; }
        const h = tall ? rd.range(1.6, 2.3) : rd.range(1.25, 1.6), w = Math.min(h * 4.1, len - 0.5), m = Math.max(1, Math.min(3, Math.floor(len / (w + 0.8)))), y = tall ? rd.range(1.45, 1.9) : 1.02; for (let i = 0; i < m; i++) if (i === 0 || rd.chance(0.7)) { put('walls', (i - (m - 1) / 2) * (w + 0.7), y, w, w / 4.1, WALLS[rd.int(0, 15)], 0.045); this.count.walls++; }
      }
    }
    // poles carry party flags and hanging posters
    lamps.forEach((l) => { const k = rng(), x = l.x, z = l.z, c = cell(x, z), i = rng.chance(0.7) ? party(x, z) : rng.int(0, 4), a = l.ry, fl = [0, 0, 1, 2, 3][i]; if (k < 0.3) { for (const [d, e] of [[0.03, 0], [-0.03, Math.PI]]) c.post.add(x + Math.cos(a) * 0.72 + Math.sin(a) * d, 4.5, z - Math.sin(a) * 0.72 + Math.cos(a) * d, 1.1, 1.65, a + e, TALL[i]); for (const y of [3.64, 5.34]) c.steel.box(x + Math.cos(a) * 0.65, y, z - Math.sin(a) * 0.65, 1.3, 0.035, 0.035, a, steel); this.count.posters++; } else if (k < 0.62) { c.flags.push([x, 6.5, z, a + rng.range(-0.5, 0.5), rng.range(1.5, 1.9), rng.chance(0.12) ? 4 : fl]); if (rng.chance(0.35)) c.flags.push([x, 5.2, z, a + Math.PI + rng.range(-0.4, 0.4), 1.3, fl]); } });
    // strings of little flags across the lanes
    const lanes = net.roads.filter((r) => r.type === 'minor' && r.L > 60); for (let i = 0; i < (LOW ? 40 : 90); i++) { const r = rng.pick(lanes), p = net.at(r, rng.range(20, r.L - 20)); if (p.y > 0.02 || smart(p.x, p.z)) continue; const c = cell(p.x, p.z), w = r.hw + 1.4, a = Math.atan2(p.tx, p.tz), f = [0, 0, 1, 2, 3][party(p.x, p.z)]; for (let k = 0; k <= 13; k++) { const t = k / 13 - 0.5, y = 6.1 - 1.1 * (1 - 4 * t * t); c.flags.push([p.x + p.tz * w * 2 * t, y, p.z - p.tx * w * 2 * t, a + Math.PI / 2, 0.5, rng.chance(0.2) ? 4 : f]); } }

    const at = sheet('ads'), pt = sheet('posters'), wt = sheet('walls'); this.board = new THREE.MeshStandardMaterial({ map: at, emissiveMap: at, emissive: '#fff', emissiveIntensity: 0, roughness: 0.5 }); this.post = new THREE.MeshStandardMaterial({ map: pt, emissiveMap: pt, emissive: '#fff', emissiveIntensity: 0, roughness: 0.62 }); const wall = new THREE.MeshStandardMaterial({ map: wt, transparent: true, depthWrite: false, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -40 });
    const cloth = new THREE.MeshStandardMaterial({ map: pt, side: THREE.DoubleSide, roughness: 0.85 }), fg = new THREE.PlaneGeometry(1, 0.66, 8, 2); fg.translate(0.5, 0, 0); cloth.onBeforeCompile = (sh) => { sh.uniforms.uTime = time; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n attribute float iF; uniform float uTime;').replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv = vec2((iF * 384. + 3. + uv.x * 378.) / 2048., 1. - (1286. + (1. - uv.y) * 250.) / 2048.);').replace('#include <beginnormal_vertex>', 'float ph = instanceMatrix[3].x * .8 + instanceMatrix[3].z; float wv = position.x * 6.5 - uTime * 6. + ph; vec3 objectNormal = normalize(vec3(-cos(wv) * .75 * position.x, 0., 1.));').replace('#include <begin_vertex>', 'vec3 transformed = position; transformed.z += sin(wv) * .12 * position.x; transformed.y -= position.x * position.x * .16 + sin(uTime * 1.7 + ph) * .04 * position.x;'); };
    const m = new THREE.Matrix4(), e = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(); this.cells = [];
    for (const c of cells.values()) {
      const near = [], far = [], mesh = (g, mat, list, sh) => { const o = new THREE.Mesh(g, mat); o.castShadow = sh; o.receiveShadow = true; group.add(o); list.push(o); }; if (c.boards.i.length) mesh(c.boards.build(), this.board, far, false); if (c.post.i.length) mesh(c.post.build(), this.post, far, false); if (c.steel.count) mesh(c.steel.build(), cityMat, far, true); if (c.walls.i.length) mesh(c.walls.build(), wall, near, false);
      if (c.flags.length) { const g = fg.clone(), a = new Float32Array(c.flags.length), im = new THREE.InstancedMesh(g, cloth, c.flags.length); c.flags.forEach(([x, y, z, yaw, k, f], i) => { a[i] = f; im.setMatrixAt(i, m.compose(P.set(x, y, z), Q.setFromEuler(e.set(0, yaw, 0)), S.setScalar(k))); }); g.setAttribute('iF', new THREE.InstancedBufferAttribute(a, 1)); im.computeBoundingSphere(); im.receiveShadow = true; group.add(im); near.push(im); this.count.flags += c.flags.length; }
      this.cells.push({ x: c.x, z: c.z, near, far });
    }
  }
  night(n) { this.board.emissiveIntensity = n * 0.55; this.post.emissiveIntensity = n * 0.22; }
  update(x, z) { for (const c of this.cells) { const d = Math.hypot(c.x - x, c.z - z) - CELL * 0.7; for (const o of c.near) o.visible = d < (LOW ? 60 : 130); for (const o of c.far) o.visible = d < (LOW ? 190 : 430); } }
}
