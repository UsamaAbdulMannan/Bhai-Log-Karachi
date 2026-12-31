import * as THREE from 'three';
import { SEA, HALF } from '../city.js';
import { U } from './materials.js';

const C = (h) => new THREE.Color(h);
const dir = (az, el) => { const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180; return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); };

// az is a compass bearing: 90 east, 180 south (the sea), 270 west.
export const TIMES = {
  morning: { label: 'Morning', dir: dir(112, 27), sun: C('#ffe9c8'), power: 3.1, top: C('#3d7cc0'), mid: C('#9cc3dd'), low: C('#eadcc4'), fog: C('#d6d2c4'), dens: 0.00072, hemi: 0.7, env: 0.8, cloud: 0.55, night: 0, exp: 0.94, sea: C('#1f7f8a') },
  noon: { label: 'Afternoon', dir: dir(222, 52), sun: C('#fff6e4'), power: 3.5, top: C('#2f74c2'), mid: C('#86b7dc'), low: C('#dbe0da'), fog: C('#ccd5d6'), dens: 0.0006, hemi: 0.7, env: 0.8, cloud: 0.62, night: 0, exp: 0.88, sea: C('#168292') },
  sunset: { label: 'Sunset', dir: dir(236, 9.5), sun: C('#ffb277'), power: 3.5, top: C('#3a5a94'), mid: C('#d99a86'), low: C('#ffb867'), fog: C('#dca27c'), dens: 0.00078, hemi: 0.6, env: 0.78, cloud: 0.7, night: 0.35, exp: 1.0, sea: C('#2a6672') },
  night: { label: 'Night', dir: dir(150, 42), sun: C('#93b4ff'), power: 0.42, top: C('#070d1f'), mid: C('#142038'), low: C('#4a3a3c'), fog: C('#1d2030'), dens: 0.00085, hemi: 1.7, env: 1.5, cloud: 0.35, night: 1, exp: 1.12, sea: C('#0b2430') },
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
    c += uSun * (pow(s, 6.) * .16 + pow(s, 48.) * .3) * mix(.25, 1., day) * (1. - .5 * smoothstep(0., .5, h));
    return c;
  }`;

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
          if (uNight > .9 && d.y > 0.) { vec2 g = d.xz / (d.y + .35) * 90.; vec2 id = floor(g); float r = hs(id); float st = step(.986, r) * smoothstep(.17, .0, length(fract(g) - .5 - (r - .993) * 30. * .2)); c += st * (.4 + .6 * sin(uTime * 2. + r * 900.) * .5 + .3) * smoothstep(.05, .35, d.y); }
          if (d.y > .012) {
            vec2 p = d.xz / (d.y + .09) * 1.15 + uTime * .0035; float n = fb(p * 1.3 + fb(p * 2.1) * .7);
            float k = smoothstep(1. - uCloud, 1.28 - uCloud * .55, n) * smoothstep(.012, .16, d.y);
            float edge = fb(p * 1.3 + uDir.xz * .16);
            vec3 lit = mix(uMid * .8, uSun * 1.02 + uLow * .18, clamp(.62 + (n - edge) * 1.8, 0., 1.)); lit = mix(lit, uTop * 1.6 + .02, uNight > .9 ? .9 : 0.);
            c = mix(c, lit + uSun * pow(max(s, 0.), 12.) * .5, k * .82);
          }
          float disc = uNight > .9 ? smoothstep(.99965, .9998, s) * 1.6 : smoothstep(.99955, .9998, s) * 22.;
          c += (uNight > .9 ? vec3(1., .97, .88) : uSun) * disc;
          gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), mat); this.dome.frustumCulled = false; this.dome.renderOrder = 10; scene.add(this.dome);

    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.35;
    const c = this.sun.shadow.camera; c.left = c.bottom = -95; c.right = c.top = 95; c.near = 1; c.far = 700;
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
          vec2 uv = vP.xz / ${(HALF * 2).toFixed(1)} + .5;
          float inb = step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.);
          float sh = mix(-80., (texture2D(uShore, uv).r * 255. - 128.) / 1.6, inb);
          float depth = smoothstep(0., -62., sh);
          vec3 R = reflect(-V, N); R.y = abs(R.y);
          float fr = .03 + .97 * pow(1. - max(dot(N, V), 0.), 5.);
          float light = mix(1., .16, step(.9, uNight));
          vec3 body = mix(uSea * vec3(1.5, 1.35, 1.1) + .05, uSea * .55, depth) * light * (.75 + .35 * a);
          vec3 col = mix(body, skyBase(R), clamp(fr, 0., .82));
          col += uSun * pow(max(dot(R, uDir), 0.), 220.) * mix(2.6, .8, step(.9, uNight));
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

  set(key) {
    const t = TIMES[key], u = this.u; this.key = key; this.t = t;
    u.uDir.value.copy(t.dir); u.uSun.value.copy(t.sun); u.uTop.value.copy(t.top); u.uMid.value.copy(t.mid); u.uLow.value.copy(t.low); u.uCloud.value = t.cloud; u.uNight.value = t.night;
    this.wu.uSea.value.copy(t.sea); this.wu.uFog.value.copy(t.fog); this.wu.uDens.value = t.dens;
    this.sun.color.copy(t.sun); this.sun.intensity = t.power; this.hemi.intensity = t.hemi; t.night > 0.9 ? this.hemi.color.set('#7284b4') : this.hemi.color.copy(t.mid); this.hemi.groundColor.set(t.night > 0.9 ? '#4a3b30' : '#a08868');
    this.scene.fog.color.copy(t.fog); this.scene.fog.density = t.dens;
    U.night.value = t.night; this.renderer.toneMappingExposure = t.exp;
    const s = new THREE.Scene(), d = new THREE.Mesh(this.dome.geometry, this.dome.material), tm = this.renderer.toneMapping; s.add(d); this.renderer.toneMapping = THREE.NoToneMapping;
    const g = new THREE.Mesh(new THREE.CircleGeometry(9, 24), new THREE.MeshBasicMaterial({ color: t.night > 0.9 ? '#2a221d' : new THREE.Color('#8d7f6c').lerp(t.low, 0.25) })); g.rotation.x = -Math.PI / 2; g.position.y = -1.2; s.add(g);
    this.rt?.dispose(); this.rt = this.pmrem.fromScene(s, 0, 0.1, 50); this.scene.environment = this.rt.texture; this.scene.environmentIntensity = t.env; this.renderer.toneMapping = tm;
  }

  follow(x, y, z) {
    // snap to texels so shadow edges stay still while driving
    const px = 190 / 2048, d = this.t.dir, l = this.sun;
    const r = this._r ?? (this._r = new THREE.Vector3()), u = this._u ?? (this._u = new THREE.Vector3()), p = this._p ?? (this._p = new THREE.Vector3());
    r.set(0, 1, 0).cross(d).normalize(); u.copy(d).cross(r); p.set(x, y, z);
    const a = p.dot(r), b = p.dot(u); p.addScaledVector(r, Math.round(a / px) * px - a).addScaledVector(u, Math.round(b / px) * px - b);
    l.target.position.copy(p); l.position.copy(p).addScaledVector(d, 330); l.target.updateMatrixWorld();
  }
}
