// Clothes, drawn in the shader on the body at rest: folds where cloth gathers, weave, collars, buttons, pockets, belts and seams.
// Kinds: 0 shalwar kameez, 1 shirt and trousers, 2 kameez with a waistcoat, 3 shalwar suit with a dupatta, 4 abaya, 5 the rider's shirt and trousers.
export const KIND = { kameez: 0, shirt: 1, uncle: 2, lady: 3, abaya: 4, rider: 5 };
export const CLOTH = (low) => `
  uniform float uKind; varying float vSeed;
  float ch(vec3 p){ return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.55); }
  float cn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(ch(i), ch(i + vec3(1,0,0)), f.x), mix(ch(i + vec3(0,1,0)), ch(i + vec3(1,1,0)), f.x), f.y), mix(mix(ch(i + vec3(0,0,1)), ch(i + vec3(1,0,1)), f.x), mix(ch(i + vec3(0,1,1)), ch(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float ln(float d, float w){ return 1. - smoothstep(w * .5, w * .5 + max(fwidth(d), .0006) * 1.3, abs(d)); }
  float boxl(vec2 p, vec2 c, vec2 h, float w){ vec2 d = abs(p - c) - h; return ln(max(d.x, d.y), w); }
  float gs(float v, float s){ return exp(-v * v / (s * s)); }
  ${low ? '' : `/** How far the cloth stands off the body, in metres. */
  float folds(vec3 q, float tn){
    float ax = abs(q.x), loose = uKind == 1. || uKind == 5. ? 0. : uKind == 4. ? 1.15 : 1., trunk = smoothstep(.27, .2, ax), arm = 1. - trunk, a = atan(q.x, q.z + .01), s = vSeed * 17.;
    float drape = cn(vec3(sin(a) * 5.2 + s, q.y * 1.25, cos(a) * 5.2)) * .7 + cn(vec3(sin(a) * 11. + s, q.y * 2.1, cos(a) * 11.)) * .3; drape = pow(1. - abs(drape * 2. - 1.), 2.);
    float h = drape * trunk * (loose * mix(.003, .0095, smoothstep(1.15, .6, q.y)) + (1. - loose) * .0026);
    float tug = cn(vec3((ax * 1.5 + q.y) * 13. + s, (ax - q.y * 1.4) * 4.5, q.z * 7.)); h += pow(1. - abs(tug * 2. - 1.), 3.) * trunk * .0062 * smoothstep(.95, 1.1, q.y) * smoothstep(1.43, 1.3, q.y);
    float bunch = cn(vec3(sin(a) * 7., q.y * 30. + s, cos(a) * 7.)); h += bunch * trunk * .0085 * (1. - loose) * gs(q.y - .965, .055);
    float along = length(vec2(ax - .18, q.y - 1.34)), cr = cn(vec3(along * 33. + s, q.z * 16., q.x * 5.)); h += pow(cr, 1.5) * arm * step(tn, 1.5) * (.0045 + .0085 * gs(ax - .335, .06) + .006 * smoothstep(.38, .43, ax));
    if (q.y < .9 && ax < .3) { float leg = cn(vec3(q.x * 13. + s, q.y * 34., q.z * 11.)); h += pow(leg, 1.4) * ((1. - loose) * (.0035 + .0085 * gs(q.y - .49, .07) + .0125 * smoothstep(.24, .1, q.y) + .007 * gs(q.y - .8, .05)) + loose * .009 * smoothstep(.34, .12, q.y)); }
    return h; }`}
  /** Sewing and buttons, over the dyed cloth. tn: 1 upper garment, 2 lower one or the piece worn on top. */
  vec3 sewn(vec3 c, vec3 q, float tn, float near){
    float ax = abs(q.x), fr = step(0., q.z), seam = 0.; vec3 lo = c * .55, hi = min(c * 1.28 + .02, vec3(1.)); bool up = tn < 1.5, man = uKind < 2.5 || uKind == 5.;
    if ((uKind == 1. || uKind == 5.) && up) {
      if (uKind == 1.) { if (vSeed > .36 && vSeed < .6) { vec2 g = vec2(q.x + step(.25, ax) * q.y * .7, q.y - step(.25, ax) * q.x * .7) * 24.; vec2 b = smoothstep(.62, .68, abs(fract(g) * 2. - 1.)), t = smoothstep(.9, .95, abs(fract(g + .35) * 2. - 1.)); c = mix(c, c * .52, (b.x + b.y) * .36); c = mix(c, vec3(.92), max(t.x, t.y) * .28); } else if (vSeed > .74 && vSeed < .9) c = mix(c, mix(vec3(.94), c * .5, step(.3, dot(c, vec3(.33)))), smoothstep(.55, .7, abs(fract(q.x * 34.) * 2. - 1.)) * .5); lo = c * .55; hi = min(c * 1.25 + .02, vec3(1.)); }
      float e = 1.462 - .052 * smoothstep(.012, .058, ax); seam += fr * step(ax, .075) * step(1.38, q.y) * ln(q.y - e, .004); c = mix(c, hi, fr * step(ax, .075) * smoothstep(e - .002, e + .003, q.y) * .45);
      seam += fr * step(q.y, 1.44) * ln(ax - .0155, .0022) * .8; seam += fr * boxl(q.xy, vec2(.088, 1.232), vec2(.036, .044), .0026) + fr * step(abs(q.x - .088), .036) * ln(q.y - 1.258, .002) * .7;
      seam += (1. - fr) * step(ax, .2) * ln(q.y - 1.372, .0024) * .7 + ln(ax - .3, .0026) * step(1.1, q.y); { float k = fract((q.y - .93) / .078) - .5, d = length(vec2(q.x, k * .078)); float b = fr * step(q.y, 1.43) * step(.93, q.y); c = mix(c, vec3(.05), b * smoothstep(.0074, .0062, d) * .8); c = mix(c, mix(vec3(.9), hi, .3), b * smoothstep(.0056, .0046, d)); }
    }
    if ((uKind == 1. || uKind == 5.) && !up) {
      float jean = smoothstep(.02, .09, c.b - c.r); c *= 1. + jean * .55 * gs(q.y - .66, .16) * fr * smoothstep(.17, .1, abs(ax - .1)) ; c *= 1. - jean * .12 * cn(q * vec3(150., 30., 150.));
      seam += ln(q.z + .005, .0024) * step(.1, ax) * step(q.y, .87) + fr * ln(q.x, .002) * step(.78, q.y) * .9 + fr * ln(ax - .085 - (.895 - q.y) * .55, .0026) * step(.8, q.y) + (1. - fr) * boxl(vec2(ax, q.y), vec2(.088, .8), vec2(.04, .046), .003) + ln(q.y - .112, .003); vec3 th = mix(c * .55, vec3(.62, .4, .16), jean * .5); lo = th;
      float bl = smoothstep(.893, .896, q.y) * smoothstep(.934, .931, q.y); c = mix(c, vec3(.045, .028, .018) + .03 * cn(q * 90.), bl); float bk = fr * step(.893, q.y) * step(q.y, .934); c = mix(c, vec3(.62, .6, .55), bk * (ln(ax - .017, .006) + step(ax, .019) * (ln(q.y - .898, .005) + ln(q.y - .929, .005)))); seam *= 1. - bl;
    }
    if (uKind == 0. || (uKind == 2. && up)) {
      seam += ln(q.y - 1.462, .0028) * step(ax, .09) * step(0., q.z + .09); c = mix(c, hi, smoothstep(1.462, 1.466, q.y) * step(ax, .09) * .35); float pl = fr * step(1.16, q.y) * step(q.y, 1.462); seam += pl * ln(ax - .0165, .0022) + fr * step(ax, .0165) * ln(q.y - 1.16, .0026);
      { float k = fract((q.y - 1.17) / .07) - .5, d = length(vec2(q.x, k * .07)); c = mix(c, vec3(.08), pl * smoothstep(.0072, .006, d) * .7); c = mix(c, mix(vec3(.88), hi, .4), pl * smoothstep(.0054, .0044, d)); }
      if (uKind == 0.) seam += fr * (boxl(q.xy, vec2(.092, 1.225), vec2(.036, .046), .0026) + step(abs(q.x - .092), .036) * ln(q.y - 1.253, .002) * .7); seam += ln(ax - .438, .003) + ln(ax - .405, .0022) * .6 + ln(q.y - .472, .0034) * step(ax, .3) + step(q.y, .74) * step(.47, q.y) * ln(q.z + .005, .003) * step(.12, ax);
    }
    if (uKind == 2. && !up) { seam += fr * ln(q.x, .0032) + fr * (boxl(vec2(ax, q.y), vec2(.098, 1.01), vec2(.034, .006), .0028) + boxl(q.xy, vec2(.092, 1.24), vec2(.028, .005), .0026)); float k = fract((q.y - .9) / .085) - .5, d = length(vec2(q.x - .011, k * .085)); float b = fr * step(q.y, 1.24) * step(.9, q.y); c = mix(c, vec3(.05), b * smoothstep(.0095, .008, d)); c = mix(c, vec3(.3, .25, .2), b * smoothstep(.0062, .005, d)); }
    if (uKind == 3. && up) { float hem = smoothstep(.49, .485, q.y) * step(.44, q.y) + step(.395, ax) * .9; c = mix(c, mix(hi, vec3(.8, .62, .28), .55) * (.8 + .4 * step(.5, fract(atan(q.x, q.z) * 9.)) * step(.5, fract(q.y * 60.))), clamp(hem, 0., 1.) * .7); float yk = gs(length(vec2(q.x * 1.1, q.y - 1.19)) - .06, .007) * fr; c = mix(c, vec3(.8, .62, .28), yk * .6); }
    if (uKind == 4. && up) { seam += fr * ln(q.x, .0026) * .6; c = mix(c, c + vec3(.09, .08, .06), (step(.4, ax) * step(.45, fract(ax * 60.)) + fr * step(ax, .02) * step(.5, fract(q.y * 46.)) * step(q.y, 1.24)) * .5); }
    c = mix(c, lo, clamp(seam, 0., 1.) * .62 * near); return c * (1. - near * .07 * cn(q * vec3(420., 420., 420.))); }`;
/** After the colour is known, and after the normal is. */
export const DYE = `{ float tn0 = vInfo.x * 3.; if (tn0 > .5 && tn0 < 2.5) { float nr = smoothstep(26., 7., vViewPosition.z); if (nr > 0. && !(vBrand > .5 && tn0 < 1.5)) diffuseColor.rgb = sewn(diffuseColor.rgb, vRest, tn0, nr); } else if (tn0 > 2.5 && vRest.y < .1 && (uKind == 0. || uKind == 2. || uKind == 3.)) { /* chappals: a thick sole, a wide strap over the toes and one round the heel */ float z = vRest.z, sole = smoothstep(.021, .018, vRest.y), st = smoothstep(.006, .0, abs(z - .085 - .04 * vRest.y) - .026) * step(.02, vRest.y) + smoothstep(.006, .0, abs(vRest.y - .062 - z * .25) - .009) * step(z, .03); vec3 lea = uKind == 3. ? vec3(.32, .2, .09) : vec3(.085, .04, .02); diffuseColor.rgb = mix(diffuseColor.rgb, lea * (1. - sole * .45), clamp(sole + st, 0., 1.)); } }`;
export const BUMP = `{ float tn1 = vInfo.x * 3., nr = smoothstep(22., 8., vViewPosition.z); if (tn1 > .5 && tn1 < 2.5 && nr > 0.) { float h = folds(vRest, tn1) * nr; vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), r1 = cross(dy, normal), r2 = cross(normal, dx); float dt = dot(dx, r1); vec3 gr = sign(dt) * (dFdx(h) * r1 + dFdy(h) * r2); normal = normalize(abs(dt) * normal - gr * faceDirection); diffuseColor.rgb *= 1. - nr * .26 * smoothstep(.0045, .0, h) + nr * .05; } }`;
