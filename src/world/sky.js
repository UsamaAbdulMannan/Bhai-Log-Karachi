import * as THREE from 'three';
import { SEA, SPAN, X0, Z0 } from '../city.js';
import { U } from './materials.js';

const C = (h) => new THREE.Color(h);
const dir = (az, el) => { const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180; return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); };

// az is a compass bearing: 90 east, 180 south (the sea), 270 west.
export const TIMES = {
  morning: { label: 'Morning', dir: dir(112, 34), sun: C('#ffeed6'), power: 2.75, top: C('#3d7cc0'), mid: C('#9cc3dd'), low: C('#eadcc4'), fog: C('#d6d2c4'), dens: 0.00072, hemi: 1.15, env: 0.9, cloud: 0.55, night: 0, exp: 1.06, sea: C('#1f7f8a') },
  noon: { label: 'Afternoon', dir: dir(222, 52), sun: C('#fff8ec'), power: 3.05, top: C('#2f74c2'), mid: C('#86b7dc'), low: C('#dbe0da'), fog: C('#ccd5d6'), dens: 0.0006, hemi: 1.1, env: 0.9, cloud: 0.62, night: 0, exp: 1.0, sea: C('#168292') },
  sunset: { label: 'Sunset', dir: dir(250, 25), sun: C('#ffcfa6'), power: 3.0, top: C('#446a9f'), mid: C('#c3a19b'), low: C('#eab98c'), fog: C('#c4a995'), dens: 0.0006, hemi: 1.5, env: 0.95, cloud: 0.7, night: 0.35, exp: 1.32, sea: C('#2a6672') },
  night: { label: 'Night', dir: dir(150, 42), sun: C('#93b4ff'), power: 0.42, top: C('#070d1f'), mid: C('#142038'), low: C('#4a3a3c'), fog: C('#1d2030'), dens: 0.00085, hemi: 2.3, env: 1.4, cloud: 0.35, night: 1, exp: 1.3, sea: C('#0b2430') },
};
export const TIME_ORDER = ['morning', 'noon', 'sunset', 'night'];

const SKY_GLSL = `
  uniform vec3 uDir, uSun, uTop, uMid, uLow; uniform float uCloud, uTime, uNight;
  float hs(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hs(i), hs(i+vec2(1,0)), f.x), mix(hs(i+vec2(0,1)), hs(i+vec2(1,1)), f.x), f.y); }
  float fb(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a * ns(p); p = p * 2.03 + 11.; a *= .5; } return s; }
  vec3 skyBase(vec3 d){
    float h = max(d.y, 0.), s = max(dot(d, uDir), 0.);
    vec3 c = mix(uLow, uMid, smoothstep(0., .16, h)); c = mix(c, uTop, smoothstep(.08, .62, h));
    float day = 1. - step(.9, uNight);
    c += uSun * (pow(s, 8.) * .06 + pow(s, 60.) * .1) * mix(.25, 1., day) * (1. - .5 * smoothstep(0., .5, h));
    return c;
  }`;

/** Flat boards standing in a ring, for the reflections only. */
class Geo2 { constructor() { this.p = []; this.c = []; this.i = []; } quad(a, r, hw, y0, y1, col) { const b = this.p.length / 3, s = Math.sin(a), k = Math.cos(a); for (const [u, y] of [[-hw, y0], [hw, y0], [hw, y1], [-hw, y1]]) { this.p.push(s * r + k * u, y, k * r - s * u); this.c.push(...col); } this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); } build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; } }
export class Sky {
  constructor(scene, renderer, terrain) {
    this.scene = scene; this.renderer = renderer;
    this.u = { uDir: { value: new THREE.Vector3(0, 1, 0) }, uSun: { value: C('#fff') }, uTop: { value: C('#fff') }, uMid: { value: C('#fff') }, uLow: { value: C('#fff') }, uCloud: { value: 0.5 }, uTime: U.time, uNight: { value: 0 } };
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.u,
      vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 vD; ${SKY_GLSL}
        void main(){
          vec3 d = normalize(vD), c = skyBase(d); float s = dot(d, uDir);
          if (uNight > .9 && d.y > 0. && uCloud < .8) { vec2 g = d.xz / (d.y + .35) * 90.; vec2 id = floor(g); float r = hs(id); float st = step(.986, r) * smoothstep(.17, .0, length(fract(g) - .5 - (r - .993) * 30. * .2)); c += st * (.4 + .6 * sin(uTime * 2. + r * 900.) * .5 + .3) * smoothstep(.05, .35, d.y); }
          if (d.y > .012) {
            vec2 p = d.xz / (d.y + .09) * 1.15 + uTime * .0035; float n = fb(p * 1.3 + fb(p * 2.1) * .7);
            float k = smoothstep(1. - uCloud, 1.28 - uCloud * .55, n) * smoothstep(.012, .16, d.y);
            float edge = fb(p * 1.3 + uDir.xz * .16);
            vec3 lit = mix(uMid * .8, uSun * 1.02 + uLow * .18, clamp(.62 + (n - edge) * 1.8, 0., 1.)); lit = mix(lit, uTop * 1.6 + .02, uNight > .9 ? .9 : 0.);
            c = mix(c, lit + uSun * pow(max(s, 0.), 12.) * .12, k * .82);
          }
          float disc = uCloud > .97 ? 0. : uNight > .9 ? smoothstep(.99965, .9998, s) * 1.6 : smoothstep(.9996, .99984, s) * 1.7;
          c += (uNight > .9 ? vec3(1., .97, .88) : uSun) * disc;
          gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), mat); this.dome.frustumCulled = false; this.dome.renderOrder = 10; scene.add(this.dome);

    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.35;
    const c = this.sun.shadow.camera; c.left = c.bottom = -78; c.right = c.top = 78; c.near = 1; c.far = 700;
    scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0xb49a78, 0.5); scene.add(this.hemi);
    scene.fog = new THREE.FogExp2(0xffffff, 0.0008);
    this.pmrem = new THREE.PMREMGenerator(renderer);

    // sea
    this.wu = { ...this.u, uSea: { value: C('#fff') }, uFog: { value: C('#fff') }, uDens: { value: 0.001 }, uShore: { value: terrain.shoreTexture() } };
    const water = new THREE.ShaderMaterial({
      uniforms: this.wu, fog: false, transparent: true,
      vertexShader: '#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec3 vP; void main(){ vP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }',
      fragmentShader: `varying vec3 vP; uniform vec3 uSea, uFog; uniform float uDens; uniform sampler2D uShore; ${SKY_GLSL}
        float wv(vec2 p){ float t = uTime; return ns(p * .09 + vec2(t * .22, t * .3)) * 1.6 + ns(p * .31 - vec2(t * .5, t * .21)) * .62 + ns(p * .9 + vec2(-t * .7, t * .8)) * .22; }
        void main(){
          vec3 V = cameraPosition - vP; float dist = length(V); V /= dist;
          float e = .35 + dist * .004, f = 1. / (1. + dist * .006);
          float a = wv(vP.xz), b = wv(vP.xz + vec2(e, 0.)), c0 = wv(vP.xz + vec2(0., e));
          vec3 N = normalize(vec3((a - b) / e * .5 * f, 1., (a - c0) / e * .5 * f));
          vec2 uv = (vP.xz - vec2(${X0.toFixed(1)}, ${Z0.toFixed(1)})) / ${SPAN.toFixed(1)};
          float inb = step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.);
          float sh = mix(-80., (texture2D(uShore, uv).r * 255. - 128.) / 1.6, inb);
          float depth = smoothstep(0., -62., sh);
          vec3 R = reflect(-V, N); R.y = abs(R.y);
          float fr = .03 + .97 * pow(1. - max(dot(N, V), 0.), 5.);
          float light = mix(1., .16, step(.9, uNight));
          vec3 body = mix(uSea * vec3(1.5, 1.35, 1.1) + .05, uSea * .55, depth) * light * (.75 + .35 * a);
          vec3 col = mix(body, skyBase(R), clamp(fr, 0., .82));
          col += uSun * pow(max(dot(R, uDir), 0.), 220.) * mix(.9, .5, step(.9, uNight));
          float swash = sin(uTime * .55 + ns(vP.xz * .03) * 5.) * 3.2;
          float ph = sh * .24 + uTime * .7 + ns(vP.xz * .045) * 3.4;
          float brk = smoothstep(.72, 1., sin(ph)) * smoothstep(-46., -6., sh) * ns(vP.xz * .35 + uTime * .3);
          float foam = smoothstep(-5.5, -1., sh + swash * .5) * (.45 + .55 * ns(vP.xz * .8 + uTime * .5)) + brk * 1.1;
          foam *= smoothstep(780., 940., vP.z) * .85 + .15;
          col = mix(col, vec3(.95, .96, .93) * mix(1., .2, step(.9, uNight)) * mix(vec3(1.), uSun, .4), clamp(foam, 0., .92));
          float fg = 1. - exp(-uDens * uDens * dist * dist);
          gl_FragColor = vec4(mix(col, uFog, fg), mix(.8, 1., clamp(depth * 3. + foam, 0., 1.)));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const w = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), water); w.rotation.x = -Math.PI / 2; w.position.y = SEA; w.renderOrder = 5; scene.add(w);
  }

  /** Sky, light and fog for a time of day under a kind of weather. */
  _mix(key, w) {
    const t = TIMES[key], k = w.grey, lum = { morning: 0.9, noon: 1, sunset: 0.62, night: 0.075 }[key], G = C(w.tint ?? '#fff').multiplyScalar(lum), m = (c, f, s = 1) => c.clone().lerp(G.clone().multiplyScalar(s), f), warm = key === 'sunset' ? 0.8 : 1;
    return { dir: t.dir, night: t.night, sun: t.sun.clone(), power: t.power * w.sun, glow: 1 - k * 0.93, top: m(t.top, k * warm, 0.78), mid: m(t.mid, k * warm, 0.92), low: m(t.low, k * warm, 1.04), fog: m(t.fog, k * warm, 1), dens: Math.max(t.dens, w.dens ?? 0), hemi: t.hemi * (1 + k * 0.75), env: t.env, cloud: Math.max(t.cloud, w.cloud ?? 0), exp: t.exp, sea: m(t.sea, k * 0.55, 0.42) };
  }
  _apply(p) {
    const u = this.u, night = p.night > 0.9; u.uDir.value.copy(p.dir); u.uSun.value.copy(p.sun).multiplyScalar(p.glow); u.uTop.value.copy(p.top); u.uMid.value.copy(p.mid); u.uLow.value.copy(p.low); u.uCloud.value = p.cloud; u.uNight.value = p.night;
    this.wu.uSea.value.copy(p.sea); this.wu.uFog.value.copy(p.fog); this.wu.uDens.value = p.dens; this.sun.color.copy(p.sun); this.sun.intensity = p.power; this.hemi.intensity = this.hemi0 = p.hemi; night ? this.hemi.color.set('#7284b4') : this.hemi.color.copy(p.mid).lerp(C('#fff2e2').multiplyScalar(Math.max(p.mid.r, p.mid.g, p.mid.b)), 0.42); this.hemi.groundColor.set(night ? '#4a3b30' : '#a08868'); this.scene.fog.color.copy(p.fog); this.scene.fog.density = this.dens = p.dens; this.renderer.toneMappingExposure = p.exp; this.scene.environmentIntensity = p.env; this.now = p;
  }
  _env(p) {
    const s = new THREE.Scene(), d = new THREE.Mesh(this.dome.geometry, this.dome.material), tm = this.renderer.toneMapping; s.add(d); this.renderer.toneMapping = THREE.NoToneMapping;
    const g = new THREE.Mesh(new THREE.CircleGeometry(9, 24), new THREE.MeshBasicMaterial({ color: p.night > 0.9 ? '#2a221d' : new THREE.Color('#8d7f6c').lerp(p.low, 0.25) })); g.rotation.x = -Math.PI / 2; g.position.y = -1.2; s.add(g);
    { // a street for paint and glass to reflect: dark tarmac close by, and a row of house fronts all round, sunlit on one side
      const q = new Geo2(), dark = p.night > 0.9 ? 0.05 : 1, side = (a) => 0.5 + 0.5 * Math.max(0, Math.cos(a - Math.atan2(p.dir.x, p.dir.z) + Math.PI)), low = p.low, n = 46; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, r = 8.2, w = (Math.PI * 2 * r) / n, k = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1, k2 = Math.abs(Math.sin(i * 78.233) * 12543.123) % 1, h = 0.55 + k * k * 2.1, tone = (0.3 + 0.36 * k2) * dark * side(a); q.quad(a, r, w * 0.52, -1.2, -1.2 + 1.0 + h, [low.r * tone * 1.02, low.g * tone * 0.97, low.b * tone * 0.9]); if (p.night <= 0.9) for (let f = 0; f < Math.floor(h / 0.42); f++) q.quad(a, r - 0.03, w * 0.34, -0.1 + f * 0.42, 0.1 + f * 0.42, [low.r * 0.1, low.g * 0.11, low.b * 0.13]); } const m = new THREE.Mesh(q.build(), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false })); s.add(m);
      const t = new THREE.Mesh(new THREE.CircleGeometry(3.6, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(p.night > 0.9 ? '#17130f' : '#4a4540').lerp(low, 0.08), fog: false })); t.rotation.x = -Math.PI / 2; t.position.y = -1.19; s.add(t);
    } const old = this.rt; this.rt = this.pmrem.fromScene(s, 0, 0.1, 50); this.scene.environment = this.rt.texture; old?.dispose(); this.renderer.toneMapping = tm;
  }
  /** Change the time (at once) or the weather (over a few seconds). */
  set(key, w = this.w ?? { grey: 0, sun: 1 }, slow = false) { const p = this._mix(key, w); this.t = TIMES[key]; this.w = w; if (slow && this.now && key === this.key) { this.a = this.now; this.b = p; this.k = 0; this.half = false; } else { this.b = null; this._apply(p); this._env(p); } this.key = key; U.night.value = TIMES[key].night; }
  /** Shop light while you are inside. */
  inside(on) { this.indoor = on; if (!on) this._apply(this.now); }
  update(dt, flash = 0) {
    if (this.b) { this.k = Math.min(1, this.k + dt / 4.5); const { a, b } = this, k = this.k * this.k * (3 - 2 * this.k), p = { ...b }; for (const n of ['sun', 'top', 'mid', 'low', 'fog', 'sea']) p[n] = a[n].clone().lerp(b[n], k); for (const n of ['power', 'glow', 'dens', 'hemi', 'env', 'cloud', 'exp']) p[n] = a[n] + (b[n] - a[n]) * k; this._apply(p); if (!this.half && this.k > 0.5) { this.half = true; this._env(p); } if (this.k === 1) { this.b = null; this._env(p); } }
    if (this.indoor) { this.hemi.intensity = 2.5 * (this.dim ?? 1); this.hemi.color.set('#fff3dc'); this.hemi.groundColor.set('#a88a68'); return; } this.hemi.intensity = this.hemi0 * (1 + flash * (this.now.night > 0.9 ? 9 : 3)); this.wu.uDens.value = this.scene.fog.density;
  }

  /** Cheaper, tighter shadows for phones. */
  low() { this.sun.shadow.mapSize.set(1024, 1024); const c = this.sun.shadow.camera; c.left = c.bottom = -55; c.right = c.top = 55; c.updateProjectionMatrix(); this.span = 110; }
  follow(x, y, z) {
    // snap to texels so shadow edges stay still while driving
    const px = (this.span ?? 156) / this.sun.shadow.mapSize.x, d = this.t.dir, l = this.sun;
    const r = this._r ?? (this._r = new THREE.Vector3()), u = this._u ?? (this._u = new THREE.Vector3()), p = this._p ?? (this._p = new THREE.Vector3());
    r.set(0, 1, 0).cross(d).normalize(); u.copy(d).cross(r); p.set(x, y, z);
    const a = p.dot(r), b = p.dot(u); p.addScaledVector(r, Math.round(a / px) * px - a).addScaledVector(u, Math.round(b / px) * px - b);
    l.target.position.copy(p); l.position.copy(p).addScaledVector(d, 330); l.target.updateMatrixWorld();
  }
}
