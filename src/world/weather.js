import * as THREE from 'three';
import { clamp, damp, makeRng, smooth } from '../util.js';
import { U } from './materials.js';
import { LOW } from './textures.js';

/** cloud cover, share of sunlight left, tint of the overcast, fog density, rain, how wet it gets, standing water, blown dust. */
export const WEATHER = {
  clear: { label: 'Clear', grey: 0, sun: 1, rain: 0, wet: 0, flood: 0 },
  cloudy: { label: 'Cloudy', grey: 0.72, sun: 0.3, tint: '#aeb6bd', cloud: 1.0, dens: 0.0012, rain: 0, wet: 0, flood: 0 },
  drizzle: { label: 'Light rain', grey: 0.85, sun: 0.14, tint: '#9aa5ae', cloud: 1.12, dens: 0.0021, rain: 0.32, wet: 0.6, flood: 0 },
  storm: { label: 'Heavy rain', grey: 0.95, sun: 0.05, tint: '#87929b', cloud: 1.25, dens: 0.0042, rain: 1, wet: 1, flood: 1 },
  dust: { label: 'Dust storm', grey: 0.92, sun: 0.3, tint: '#c79c62', cloud: 0.6, dens: 0.0105, rain: 0, wet: 0, flood: 0, dust: 1 },
  fog: { label: 'Fog', grey: 0.9, sun: 0.16, tint: '#c3c9cc', cloud: 0.9, dens: 0.0125, rain: 0, wet: 0.2, flood: 0 },
};
export const WEATHER_ORDER = ['clear', 'cloudy', 'drizzle', 'storm', 'dust', 'fog'];

/** Rain, puddles, flooded streets, lightning and blowing dust. */
export class Weather {
  constructor(scene, net) {
    this.net = net; this.w = WEATHER.clear; this.rain = this.wet = this.flood = this.dust = 0; this.flash = 0; this.next = 4; this.group = new THREE.Group(); scene.add(this.group);
    // falling streaks wrap around the camera, so a few thousand fill the whole sky
    const N = LOW ? 1300 : 4600, g = new THREE.InstancedBufferGeometry(), r = makeRng(12), a = new Float32Array(N * 4); for (let i = 0; i < a.length; i++) a[i] = r(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iR', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = 0; this.N = N;
    this.u = { uTime: U.time, uVel: { value: new THREE.Vector3(1.5, -13, 0.8) }, uCam: { value: new THREE.Vector3() }, uCol: { value: new THREE.Color() }, uA: { value: 0 }, uLen: { value: 0.55 }, uFall: { value: new THREE.Vector3() } };
    this.streaks = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `attribute vec4 iR; uniform vec3 uVel, uCam, uFall; uniform float uLen; varying float vA; void main(){ vec3 box = vec3(34., 20., 34.), c = iR.xyz * box + uFall * (.85 + .3 * iR.w); c = mod(c - uCam + box * .5, box) - box * .5 + uCam; vec3 d = normalize(uVel), e = c - uCam; float l = length(e); vec3 s = normalize(cross(d, e)); vec3 p = c + d * position.y * uLen * (.6 + .8 * iR.w) + s * position.x * (.007 + l * .0011); vA = smoothstep(.9, 2.4, l) * smoothstep(17., 9., l) * (.45 + .55 * position.y); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`, fragmentShader: 'uniform vec3 uCol; uniform float uA; varying float vA; void main(){ gl_FragColor = vec4(uCol, vA * uA);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); this.streaks.frustumCulled = false; this.streaks.renderOrder = 9; this.group.add(this.streaks);
    this._flood();
  }
  /** Low stretches that fill up in heavy rain. Edges taper to nothing, so the water meets the road. */
  _flood() {
    const { net } = this, r = makeRng(1970), p = [], sh = [], idx = []; this.pools = new Map(); this.list = []; const roads = net.roads.filter((o) => o.L > 90 && !/bridge/i.test(o.name ?? '')), want = { major: 26, second: 34, minor: 52 };
    for (let k = 0; k < 4000 && (want.major || want.second || want.minor); k++) { const o = r.pick(roads); if (!want[o.type] || this.pools.has(o)) continue; const len = Math.min(r.range(44, 120), o.L - (o.a?.r ?? 3) - (o.b?.r ?? 3) - 24); if (len < 36) continue; const s0 = r.range((o.a?.r ?? 3) + 10, o.L - (o.b?.r ?? 3) - 10 - len), s1 = s0 + len; let ok = true; for (let s = s0; s <= s1; s += 8) if (net.at(o, s).y > 0.005) ok = false; if (!ok) continue; want[o.type]--; const half = o.hw + (o.walk || 1.2) * 0.8; this.pools.set(o, { s0, s1, half }); const c = net.at(o, (s0 + s1) / 2); this.list.push({ road: o, s: (s0 + s1) / 2, x: c.x, z: c.z, len });
      const A = Math.ceil(len / 4), B = 8, b0 = p.length / 3; for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) { const s = s0 + (len * i) / A, l = (j / B - 0.5) * 2, q = net.at(o, s, l * half); p.push(q.x, 0, q.z); sh.push(this._shape((s - s0) / len, l)); if (i < A && j < B) { const a = b0 + i * (B + 1) + j; idx.push(a, a + 1, a + B + 1, a + 1, a + B + 2, a + B + 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('shape', new THREE.Float32BufferAttribute(sh, 1)); g.setIndex(idx); g.computeBoundingSphere();
    const m = new THREE.MeshStandardMaterial({ color: '#4a3f31', roughness: 0.07, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -14, polygonOffsetUnits: -100 }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uTime: U.time, uRain: U.rain, uFlood: U.flood }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n attribute float shape; varying float vSh; varying vec3 vWp; uniform float uFlood;').replace('#include <begin_vertex>', 'vec3 transformed = position; vSh = shape; transformed.y = .07 + shape * uFlood * .3; vWp = (modelMatrix * vec4(transformed, 1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n varying float vSh; varying vec3 vWp; uniform float uFlood;\n${WATER_GLSL}`).replace('#include <map_fragment>', 'float dep = vSh * uFlood; if (dep < .015) discard; diffuseColor.a = smoothstep(.015, .3, dep) * .93; diffuseColor.rgb *= .75 + .4 * wns(vWp.xz * .4 + uTime * .1);').replace('#include <normal_fragment_maps>', 'vec2 sl = rings(vWp.xz) * .5 + vec2(wns(vWp.xz * 1.7 + uTime * .8) - .5, wns(vWp.zx * 1.9 - uTime * .7) - .5) * .11; normal = normalize((viewMatrix * vec4(normalize(vec3(sl.x, 1., sl.y)), 0.)).xyz);').replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.indirectSpecular *= .36;'); };
    this.sheet = new THREE.Mesh(g, m); this.sheet.receiveShadow = true; this.sheet.renderOrder = 3; this.sheet.visible = false; this.group.add(this.sheet);
  }
  _shape(t, l) { return smooth(0, 0.28, t) * smooth(1, 0.72, t) * (1 - Math.abs(l) ** 5); }
  /** Depth of standing water in metres at a point. */
  depth(x, z, q = (this._q ??= {})) { if (this.flood < 0.04 || !this.pools.size) return 0; const n = this.net.query(x, z, false, null, q), p = n.road && this.pools.get(n.road); if (!p || n.s < p.s0 || n.s > p.s1) return 0; const c = this.net.at(n.road, n.s, 0, (this._c ??= {})), l = Math.hypot(x - c.x, z - c.z) / p.half; return l > 1 ? 0 : 0.3 * this.flood * this._shape((n.s - p.s0) / (p.s1 - p.s0), l); }
  set(k, now) { this.key = k; this.w = WEATHER[k]; if (now) { this.rain = this.w.rain; this.wet = this.w.wet; this.flood = this.w.flood; this.dust = this.w.dust ?? 0; } }
  update(dt, cam, car, tint, onThunder) {
    const w = this.w; this.rain = damp(this.rain, w.rain, 0.7, dt); this.dust = damp(this.dust, w.dust ?? 0, 0.7, dt); this.wet = w.wet > this.wet ? Math.min(w.wet, this.wet + dt / 14) : Math.max(w.wet, this.wet - dt / 45); this.flood = w.flood > this.flood ? Math.min(w.flood, this.flood + dt / 32) : Math.max(w.flood, this.flood - dt / 40); U.rain.value = this.rain; U.wet.value = this.wet; U.flood.value = this.flood; this.sheet.visible = this.flood > 0.03;
    const u = this.u, dusty = this.dust > this.rain, k = Math.max(this.rain, this.dust * 0.5); this.streaks.visible = k > 0.02; if (this.streaks.visible) { this.streaks.geometry.instanceCount = Math.round(this.N * clamp(dusty ? this.dust * 0.45 : 0.15 + this.rain * 0.85, 0, 1)); const f = (this._f ??= new THREE.Vector3()); if (dusty) f.set(11, -0.7 + Math.sin(U.time.value * 0.9), 4); else f.set(1.6 + this.rain * 2.4, -11 - this.rain * 5, 1); u.uFall.value.addScaledVector(f, dt); u.uVel.value.copy(f).x -= (car.vx ?? 0) * 0.55; u.uVel.value.z -= (car.vz ?? 0) * 0.55; u.uCam.value.copy(cam); u.uLen.value = dusty ? 0.5 : 0.42 + this.rain * 0.4; u.uA.value = dusty ? this.dust * 0.22 : 0.2 + this.rain * 0.22; u.uCol.value.copy(tint).multiplyScalar(dusty ? 0.95 : 1.25); }
    this.flash *= Math.exp(-dt * 7); if (this.rain > 0.8) { this.next -= dt; if (this.next < 0) { this.next = 6 + Math.random() * 15; this.flash = 1; this.again = Math.random() < 0.6 ? 0.13 : 0; onThunder?.(0.4 + Math.random() * 2.4); } } if (this.again > 0) { this.again -= dt; if (this.again <= 0) this.flash = 0.8; }
  }
}
/** Shared by wet roads and flood water: value noise and spreading raindrop rings. */
export const WATER_GLSL = `uniform float uTime, uRain;
  float wh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float wns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(wh(i), wh(i + vec2(1, 0)), f.x), mix(wh(i + vec2(0, 1)), wh(i + vec2(1, 1)), f.x), f.y); }
  vec2 rings(vec2 p){ vec2 s = vec2(0.); if (uRain < .02) return s; for (int i = 0; i < 2; i++) { vec2 q = p * (2.4 + float(i) * 1.7) + float(i) * 5.3, id = floor(q), f = fract(q) - .5; float h = wh(id), t = fract(uTime * (1. + h * .5) + h * 7.); vec2 d = f - (vec2(wh(id + 3.1), wh(id + 8.7)) - .5) * .5; float l = length(d) + .0001, w = sin((l - t * .42) * 48.) * smoothstep(.075, 0., abs(l - t * .42)) * (1. - t); s += d / l * w; } return s * min(1., uRain * 1.6); }`;
