import * as THREE from 'three';
import { SPAN, X0, Z0 } from '../city.js';
import { WATER_GLSL } from './weather.js';
import { cityTextureArray, dustTexture, roadTextures, gritAtlas, detailTexture, canvasTex, photoTex, leafTexture, frondTexture, LOW } from './textures.js';

/** Shared uniforms, animated once per frame. */
export const U = { night: { value: 0 }, time: { value: 0 }, wet: { value: 0 }, rain: { value: 0 }, flood: { value: 0 } };

const FRAME = `
  vec3 arrNormal(vec3 N, vec3 eye, vec2 uv, vec3 mp, float faceDir){
    vec3 q0 = dFdx(eye), q1 = dFdy(eye); vec2 s0 = dFdx(uv), s1 = dFdy(uv); vec3 a = cross(q1, N), b = cross(N, q0);
    vec3 T = a * s0.x + b * s1.x, B = a * s0.y + b * s1.y; float d = max(dot(T, T), dot(B, B)); float k = d == 0. ? 0. : inversesqrt(d);
    return normalize(T * (mp.x * k * faceDir) + B * (mp.y * k * faceDir) + N * mp.z); }`;

export async function makeMaterials(groundCanvas, tick) {
  const [cT, nT] = await cityTextureArray(tick), fac = { value: cT }, nor = { value: nT }, plaster = { value: photoTex('plaster') };
  const city = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, emissive: 0xffffff });
  city.onBeforeCompile = (s) => {
    s.uniforms.uFac = fac; s.uniforms.uNor = nor; s.uniforms.uPla = plaster; s.uniforms.uNight = U.night; s.uniforms.uWet = U.wet;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute float layer; varying float vLayer; varying vec2 vF; varying float vWY;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vLayer = layer; vF = uv; vec4 wp0 = vec4(position, 1.);
        #ifdef USE_INSTANCING
          wp0 = instanceMatrix * wp0;
        #endif
        vWY = (modelMatrix * wp0).y;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; uniform sampler2DArray uFac, uNor; uniform sampler2D uPla; uniform float uNight, uWet;
      varying float vLayer; varying vec2 vF; varying float vWY;
      float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }${FRAME}`)
      .replace('#include <map_fragment>', `
        float seed = fract(vLayer), lay = floor(vLayer);
        vec4 tx = texture(uFac, vec3(vF.x, -vF.y, lay));
        float win = smoothstep(.72, .95, tx.a), lamp = smoothstep(.3, .45, tx.a) * (1. - smoothstep(.6, .75, tx.a));
        float eyeD = length(vViewPosition), close = 1. - smoothstep(10., 46., eyeD);
        diffuseColor.rgb *= tx.rgb;
        if (close > .01 && win < .5 && lamp < .5 && lay != 14. && lay != 17. && lay != 18.) diffuseColor.rgb *= mix(vec3(1.), texture2D(uPla, vF * 5.3 + seed).rgb * 1.72, close * .8);`)
      .replace('#include <color_fragment>', `
        diffuseColor.rgb *= mix(vColor.rgb, vec3(1.), max(win * .75, lamp));
        diffuseColor.rgb *= mix(.66, 1., smoothstep(-.2, 3., vWY)); diffuseColor.rgb *= 1. - uWet * (lay == 14. || lay == 13. ? .42 : .2) * (1. - max(win, lamp));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, .24, win); if (lay == 16.) roughnessFactor = .34; if (lay == 14. || lay == 13.) roughnessFactor = mix(roughnessFactor, .3, uWet);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (eyeD < 130.) { vec3 mn = texture(uNor, vec3(vF.x, -vF.y, lay)).xyz * 2. - 1.; mn.xy *= (1. - smoothstep(60., 130., eyeD)) * (lay == 14. || lay == 18. ? 1. : .85) * (1. - win); normal = arrNormal(normal, -vViewPosition, vF, mn, faceDirection); }
        if (win > .5) normal = normalize(normal + (vec3(h21(floor(vF * 8.) + seed), h21(floor(vF * 8.) + 3.), .5) - .5) * .035);`)
      .replace('#include <emissivemap_fragment>', `
        vec2 cell = floor(vF * 4.) + seed * 97.;
        float r1 = h21(cell), lit = step(.6, r1), nt = uNight * uNight;
        vec3 warm = mix(vec3(1., .72, .38), vec3(.82, .93, 1.), step(.8, h21(cell + 7.)));
        totalEmissiveRadiance = nt * (win * lit * warm * (.1 + pow((r1 - .6) * 2.5, 2.) * .75) * (.4 + tx.rgb * 2.6) + lamp * tx.rgb * .85);
        if (lay == 16. || lay == 18.) totalEmissiveRadiance += nt * diffuseColor.rgb * vec3(1., .78, .5) * (.1 + .5 * exp(-max(vWY, 0.) * .055));
        if (lay == 15.) totalEmissiveRadiance = tx.rgb * uNight * .9;`);
  };

  const detail = { value: detailTexture() }, gA = { value: photoTex('ground') }, gS = { value: photoTex('sand') }, gL = { value: photoTex('lawn') }, gN = { value: photoTex('sand-n', false) };
  const ground = new THREE.MeshStandardMaterial({ roughness: 1, map: canvasTex(groundCanvas, false, 4) });
  ground.map.flipY = false;
  ground.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uWet: U.wet, uDetail: detail, uGa: gA, uGs: gS, uGl: gL, uGn: gN });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n varying vec3 vW;')
      .replace('#include <uv_vertex>', '').replace('#include <begin_vertex>', `#include <begin_vertex>\n vW = (modelMatrix * vec4(position, 1.)).xyz; vMapUv = (vW.xz - vec2(${X0.toFixed(1)}, ${Z0.toFixed(1)})) / ${SPAN.toFixed(1)};`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n uniform sampler2D uDetail, uGa, uGs, uGl, uGn; uniform float uWet; varying vec3 vW; float gRip;${FRAME}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 dB = texture2D(uDetail, vW.xz * .013).rgb; vec3 base = diffuseColor.rgb;
        float beach = smoothstep(1120., 1190., vW.z) * smoothstep(.36, .52, base.r) * step(base.g, base.r);
        float lawn = smoothstep(.0, .05, base.g - base.r);
        float dist = length(cameraPosition - vW), near = 1. - smoothstep(60., 320., dist);
        vec3 pg = texture2D(uGa, vW.xz * .19).rgb / vec3(.36, .33, .24), ps = texture2D(uGs, vW.xz * .23).rgb / vec3(.35, .30, .22), pl = texture2D(uGl, vW.xz * .3).rgb / vec3(.125, .115, .02);
        pg = mix(pg, texture2D(uGa, vW.zx * .043).rgb / vec3(.36, .33, .24), .45);
        vec3 ph = mix(mix(pg, mix(vec3(1.), ps, .55), beach), mix(vec3(1.), clamp(pl, 0., 2.4), .6), lawn);
        diffuseColor.rgb = base * mix(vec3(1.), ph, mix(.35, 1., near)) * (.82 + .36 * dB.g) * (1. - .38 * uWet);
        gRip = beach * near * smoothstep(-1.45, -.5, vW.y);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float d1 = length(vViewPosition); if (d1 < 120.) { float k = 1. - smoothstep(40., 120., d1); vec3 mn = texture2D(uGn, vW.xz * .23).xyz * 2. - 1.; mn.xy *= .7 * k;
          float r0 = texture2D(uDetail, vW.xz * .045).b, rx = texture2D(uDetail, vW.xz * .045 + vec2(.004, 0.)).b, rz = texture2D(uDetail, vW.xz * .045 + vec2(0., .004)).b; mn.xy += vec2(r0 - rx, r0 - rz) * 1.5 * gRip * k; normal = arrNormal(normal, -vViewPosition, vW.xz, mn, faceDirection); } }`);
  };

  const wetRoad = (s) => { // rain darkens tar, then fills the hollows with mirrors
    Object.assign(s.uniforms, { uWet: U.wet, uRain: U.rain, uTime: U.time }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n varying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vWp = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n varying vec3 vWp; uniform float uWet; float pud;\n${WATER_GLSL}`).replace('#include <map_fragment>', '#include <map_fragment>\n { float pn = wns(vWp.xz * .13) * .62 + wns(vWp.xz * .47 + 9.) * .38; pud = uWet < .02 ? 0. : smoothstep(.74 - .2 * uWet, .8 - .2 * uWet, pn) * smoothstep(.1, .5, uWet); diffuseColor.rgb *= 1. - .5 * uWet; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .55, pud); }')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(roughness, .4, uWet * .85), .035, pud);').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n if (pud > .01) { vec2 sl = length(vViewPosition) < 45. ? rings(vWp.xz) * .5 : vec2(0.); normal = normalize(mix(normal, normalize((viewMatrix * vec4(normalize(vec3(sl.x, 1., sl.y)), 0.)).xyz), pud)); }').replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.indirectSpecular *= mix(mix(.12, .5, uWet), .34, pud); reflectedLight.directSpecular *= mix(mix(.05, .5, uWet), .6, pud); // dry tar does not shine'); };
  const road = {};
  for (const rough of [false, true]) { const rt = roadTextures(rough); for (const [k, off, rx, ry] of [['minor', 1, 2, 7], ['second', 2, 4, 7], ['major', 3, 7, 7], ['plain', 4, 7, 7]]) {
    const n = photoTex('asphalt-n', false); n.repeat.set(rx, ry); n.anisotropy = 4;
    road[k + (rough ? 'R' : '')] = new THREE.MeshStandardMaterial({ map: rt[k], normalMap: LOW ? null : n, normalScale: new THREE.Vector2(0.75, 0.75), roughness: 0.86, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -off * 8 }); road[k + (rough ? 'R' : '')].onBeforeCompile = wetRoad;
  } }
  const card = (map) => { const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, alphaTest: 0.42, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.82 }); m.onBeforeCompile = (s) => { // leaves keep the crown's soft normals on both faces, and glow a little when backlit
    s.uniforms.uTime = U.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n uniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        { float ph = instanceMatrix[3].x * .7 + instanceMatrix[3].z * .5; float sw = max(position.y - 2., 0.) * .011; transformed.x += sin(uTime * 1.3 + ph + position.y * .6) * sw; transformed.z += sin(uTime * 1.7 + ph * 1.3 + position.x) * sw; }
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);').replace('#include <alphatest_fragment>', 'diffuseColor.a = (diffuseColor.a - .42) / max(fwidth(diffuseColor.a), .0001) + .5; if (diffuseColor.a <= 0.) discard;'); }; return m; };
  const [gm, gn] = gritAtlas(), grit = new THREE.MeshStandardMaterial({ map: gm, normalMap: gn, normalScale: new THREE.Vector2(1.6, 1.6), transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -60 });
  grit.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n attribute vec4 iCell;').replace('#include <uv_vertex>', 'vec2 cu = (iCell.xy + mix(vec2(.01), vec2(.99), uv)) / 4.; vMapUv = vec2(cu.x, 1. - cu.y); vNormalMapUv = vMapUv;'); };
  const dust = new THREE.MeshStandardMaterial({ map: dustTexture(), transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -46 }); dust.onBeforeCompile = (s) => { s.uniforms.uWet = U.wet; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n uniform float uWet;').replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= 1. - .62 * uWet;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(1., .3, uWet);'); };
  return { city, ground, dust, road, grit, leaf: card(leafTexture()), frond: card(frondTexture()) };
}
