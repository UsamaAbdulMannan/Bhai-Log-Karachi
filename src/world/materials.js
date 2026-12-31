import * as THREE from 'three';
import { HALF } from '../city.js';
import { cityTextureArray, roadTextures, detailTexture, canvasTex } from './textures.js';

/** Shared uniforms, animated once per frame. */
export const U = { night: { value: 0 }, time: { value: 0 } };

export function makeMaterials(groundCanvas) {
  const fac = { value: cityTextureArray() };
  const city = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, emissive: 0xffffff });
  city.onBeforeCompile = (s) => {
    s.uniforms.uFac = fac; s.uniforms.uNight = U.night;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute float layer; varying float vLayer; varying vec2 vF; varying float vWY;`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vLayer = layer; vF = uv; vWY = (modelMatrix * vec4(position, 1.)).y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; uniform sampler2DArray uFac; uniform float uNight;
      varying float vLayer; varying vec2 vF; varying float vWY;
      float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }`)
      .replace('#include <map_fragment>', `
        float seed = fract(vLayer), lay = floor(vLayer);
        vec4 tx = texture(uFac, vec3(vF.x, -vF.y, lay));
        float win = smoothstep(.72, .95, tx.a), lamp = smoothstep(.3, .45, tx.a) * (1. - smoothstep(.6, .75, tx.a));
        diffuseColor.rgb *= tx.rgb;`)
      .replace('#include <color_fragment>', `
        diffuseColor.rgb *= mix(vColor.rgb, vec3(1.), max(win * .75, lamp));
        diffuseColor.rgb *= mix(.62, 1., smoothstep(-.2, 3.4, vWY));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, .13, win); if (lay == 16.) roughnessFactor = .42;')
      .replace('#include <emissivemap_fragment>', `
        vec2 cell = floor(vF * 4.) + seed * 97.;
        float r1 = h21(cell), lit = step(.6, r1), nt = uNight * uNight;
        vec3 warm = mix(vec3(1., .72, .38), vec3(.82, .93, 1.), step(.8, h21(cell + 7.)));
        totalEmissiveRadiance = nt * (win * lit * warm * (.1 + pow((r1 - .6) * 2.5, 2.) * .75) * (.55 + tx.rgb * 1.6) + lamp * tx.rgb * .85);
        if (lay == 16. || lay == 18.) totalEmissiveRadiance += nt * diffuseColor.rgb * vec3(1., .78, .5) * (.1 + .5 * exp(-max(vWY, 0.) * .055));
        if (lay == 15.) totalEmissiveRadiance = tx.rgb * uNight * .9;`);
  };

  const detail = { value: detailTexture() };
  const ground = new THREE.MeshStandardMaterial({ roughness: 1, map: canvasTex(groundCanvas, false, 4) });
  ground.map.flipY = false;
  ground.onBeforeCompile = (s) => {
    s.uniforms.uDetail = detail;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n varying vec3 vW;')
      .replace('#include <uv_vertex>', '').replace('#include <begin_vertex>', `#include <begin_vertex>\n vW = (modelMatrix * vec4(position, 1.)).xyz; vMapUv = vW.xz / ${(HALF * 2).toFixed(1)} + .5;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n uniform sampler2D uDetail; varying vec3 vW;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 dA = texture2D(uDetail, vW.xz * .11).rgb, dB = texture2D(uDetail, vW.xz * .013).rgb;
        float sandy = smoothstep(.42, .62, diffuseColor.r) * smoothstep(-1.5, -.4, vW.y) * smoothstep(860., 960., vW.z);
        float dist = length(cameraPosition - vW), near = 1. - smoothstep(40., 260., dist);
        diffuseColor.rgb *= .8 + .4 * dB.g;
        diffuseColor.rgb *= 1. + near * ((dA.r - .5) * .34 + (dA.g - .5) * .3);
        diffuseColor.rgb *= 1. + sandy * near * (texture2D(uDetail, vW.xz * .045).b - .5) * .55;`);
  };

  const rt = roadTextures(), road = {};
  for (const [k, off] of [['minor', 1], ['second', 2], ['major', 3], ['plain', 4]]) {
    road[k] = new THREE.MeshStandardMaterial({ map: rt[k], roughness: 0.88, polygonOffset: true, polygonOffsetFactor: -off * 1.5, polygonOffsetUnits: -off * 8 });
  }
  return { city, ground, road };
}
