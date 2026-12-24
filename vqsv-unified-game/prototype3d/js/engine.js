// Trời, nắng, sương và chất liệu dùng chung. Mọi con số màu/độ dày sương là chọn bằng mắt (TRIAL).
import * as THREE from "../vendor/three.js";
import { noiseTexture, leafTexture } from "./paint.js";

export const MAX_LAMPS = 14;
export const MOON = new THREE.Vector3(.55, .72, .42).normalize();      // toward whatever lights the scene: the sun, or the red moon; moved by breathe()
const C = h => new THREE.Color(h), D = (x, y, z) => new THREE.Vector3(x, y, z).normalize();

// The day as the story goes on: bright morning, golden hour, violet dusk, the Blood Moon, a peach dawn. Soft, clean colours; shade is blue or violet, never black.
export const AIR = {
  day: { dir: D(.55, .72, .42), sun: C("#fff0d8"), sunI: 2.95, sky: C("#e6f0ff"), earth: C("#eee6c8"), hemiI: 2.55, fog: C("#c8eaf6"), glow: C("#fff6dc"), density: .0112, mist: .10,
    top: C("#3f9cf0"), mid: C("#8fd0fb"), low: C("#dcf4fb"), cloud: C("#ffffff"), shade: C("#b9d3f0"), disc: C("#fff8dc"), hill: C("#86c79a"), far: C("#9fd0dc"), stars: 0, lamp: 0, rim: C("#fffbe8"), rimI: .30, deep: C("#1fa6cf"), shore: C("#8ff0de"), fly: C("#fffbe0"), flyI: .55 },
  gold: { dir: D(-.60, .50, .62), sun: C("#ffe0b0"), sunI: 3.0, sky: C("#ffece4"), earth: C("#efdcb8"), hemiI: 2.30, fog: C("#ffe2c6"), glow: C("#fff0bc"), density: .0092, mist: .20,
    top: C("#5f9fe8"), mid: C("#ffcfa6"), low: C("#fff0c4"), cloud: C("#fff4dc"), shade: C("#f3b0a4"), disc: C("#fff2b8"), hill: C("#c4b886"), far: C("#eac4ae"), stars: 0, lamp: .22, rim: C("#ffe2a8"), rimI: .42, deep: C("#3a9cc4"), shore: C("#ffe2b4"), fly: C("#ffe7a0"), flyI: .8 },
  dusk: { dir: D(-.66, .42, .62), sun: C("#ffe2ea"), sunI: 2.7, sky: C("#dedcff"), earth: C("#d0c8ea"), hemiI: 2.5, fog: C("#c4a6e4"), glow: C("#ffc6cc"), density: .0110, mist: .32,
    top: C("#4f56c4"), mid: C("#b48ce4"), low: C("#ffc4cc"), cloud: C("#ffd2e2"), shade: C("#9a82d8"), disc: C("#fff4e4"), hill: C("#8a78c4"), far: C("#b094dc"), stars: .75, lamp: .8, rim: C("#ffc8e8"), rimI: .42, deep: C("#5a64c4"), shore: C("#ffc0dc"), fly: C("#e8ff8a"), flyI: 1 },
  dawn: { dir: D(.80, .42, .42), sun: C("#ffe6c4"), sunI: 2.9, sky: C("#ffeaf0"), earth: C("#e8dcc0"), hemiI: 2.35, fog: C("#ffe0d6"), glow: C("#fff3c8"), density: .0088, mist: .30,
    top: C("#6fb4f4"), mid: C("#ffd4d0"), low: C("#fff0d0"), cloud: C("#fffaf0"), shade: C("#f4bccc"), disc: C("#fff6cc"), hill: C("#a8c49a"), far: C("#e0c0c8"), stars: .1, lamp: .2, rim: C("#fff0d0"), rimI: .40, deep: C("#46aecb"), shore: C("#ffe6d0"), fly: C("#fff3c0"), flyI: .8 },
  blood: { dir: D(.78, .52, .42), sun: C("#ffd2cc"), sunI: 2.55, sky: C("#dccaf8"), earth: C("#c8b0dc"), hemiI: 2.45, fog: C("#b0588c"), glow: C("#ff9c8c"), density: .0118, mist: .38,
    top: C("#43205e"), mid: C("#a03a70"), low: C("#f0887e"), cloud: C("#f08a98"), shade: C("#7c3068"), disc: C("#ff7262"), hill: C("#6e3066"), far: C("#96406e"), stars: .55, lamp: .8, rim: C("#ff9ab0"), rimI: .50, deep: C("#6a2c68"), shore: C("#ff9ea4"), fly: C("#ff8a6a"), flyI: 1 },
};
const mixAir = (a, b, k) => { const o = {}; for (const n in a) { const u = a[n], v = b[n]; o[n] = typeof u === "number" ? u + (v - u) * k : n === "dir" ? u.clone().lerp(v, k).normalize() : u.clone().lerp(v, k); } return o; };
let air = null;
// Eases toward the air of the current part of the story; blood 0..1 lays the Blood Moon over it. first = no easing.
export function breathe(name, blood, dt, first) {
  air = first || !air ? mixAir(AIR[name], AIR[name], 0) : mixAir(air, AIR[name], 1 - Math.exp(-dt * .75));
  const a = blood > .001 ? mixAir(air, AIR.blood, blood) : air;
  MOON.copy(a.dir); U.uDensity.value = a.density; U.uMist.value = a.mist; U.uBlood.value = blood; U.uStars.value = a.stars; U.uRimI.value = a.rimI; U.uFlyI.value = a.flyI;
  for (const [u, n] of [["uFog", "fog"], ["uFogGlow", "glow"], ["uTop", "top"], ["uMid", "mid"], ["uLow", "low"], ["uCloud", "cloud"], ["uShade", "shade"], ["uDisc", "disc"], ["uHill", "hill"], ["uFar", "far"], ["uRim", "rim"], ["uDeep", "deep"], ["uShore", "shore"], ["uFly", "fly"]]) U[u].value.copy(a[n]);
  return a;
}
const uc = () => ({ value: new THREE.Color() }), un = v => ({ value: v });
export const U = {
  uHero: { value: new THREE.Vector3(0, -99, 0) }, uTime: un(0), uDensity: un(.008), uMist: un(.1), uMoon: { value: MOON }, uBlood: un(0), uStars: un(0), uRimI: un(.3), uFlyI: un(1),
  uLamps: { value: Array.from({ length: MAX_LAMPS }, () => new THREE.Vector4(0, -99, 0, 0)) },   // xyz, strength
  uLampColor: { value: new THREE.Color("#ffb060") },
  uNoise: un(noiseTexture()), uLeaf: un(leafTexture()), uGround: un(null), uGroundBox: un(new THREE.Vector4()), uHeight: un(null), uHeightBox: un(new THREE.Vector4()),
  uPush: un(Array.from({ length: 4 }, () => new THREE.Vector4(0, -99, 0, 1))),      // whoever parts the grass: xyz, reach
  uFog: uc(), uFogGlow: uc(), uTop: uc(), uMid: uc(), uLow: uc(), uCloud: uc(), uShade: uc(), uDisc: uc(), uHill: uc(), uFar: uc(), uRim: uc(), uDeep: uc(), uShore: uc(), uFly: uc(),
};

const NOISE = `
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }`;
const FOG = `
  { vec3 toP = vWP - cameraPosition; float fd = length(toP); vec3 fv = toP / max(fd, .001);
    float far = 1. - exp(-pow(fd * uDensity, 1.45));
    float roll = .55 + 1.2 * texture2D(uNoise, vWP.xz * .014 + vec2(uTime * .008, uTime * .003)).r * (.6 + .6 * texture2D(uNoise, vWP.xz * .005 - uTime * .002).g);
    float mist = exp(-max(vWP.y + .1, 0.) * .95) * smoothstep(5., 34., fd) * uMist * roll;
    vec3 fogc = mix(uFog, uFogGlow, pow(max(dot(fv, uMoon), 0.), 4.) * .55 + mist * .30);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, fogc, clamp(far + mist * (1. - far), 0., 1.)); }`;
const HEAD = `
varying vec3 vWP; uniform float uTime, uDensity, uMist, uBlood; uniform float uRimI; uniform vec3 uFog, uFogGlow, uMoon, uLampColor, uRim, uMid;
uniform vec4 uLamps[${MAX_LAMPS}]; uniform sampler2D uNoise;${NOISE}`;
const LAMPS = `
  { vec3 wn = normalize(normal * mat3(viewMatrix)); float sum = 0.;
    for (int i = 0; i < ${MAX_LAMPS}; i++) { vec3 d = uLamps[i].xyz - vWP; float q = dot(d, d);
      sum += uLamps[i].w * max(.25 + .75 * dot(wn, d * inversesqrt(q + .01)), 0.) / (1. + q * .55) * smoothstep(110., 20., q); }
    reflectedLight.directDiffuse += diffuseColor.rgb * uLampColor * sum; }`;

// The lie of the land, shared by the ground and the grass that grows on it: how far a spot is inside the lawn (metres), and the lawn's colour there.
const LAND = `
uniform sampler2D uGround, uHeight; uniform vec4 uGroundBox, uHeightBox;
vec4 landAt(vec2 p){ return texture2D(uGround, (p - uGroundBox.xy) * uGroundBox.zw); }
float inLawn(vec2 p, vec4 g){ float edge = (texture2D(uNoise, p * .055).r - .5) * .85 + (texture2D(uNoise, p * .16 + .37).g - .5) * .34;
  return min((g.r - .5) * 4. + edge, g.g * 10. - 3.25 + edge * .8); }
vec3 lawn(vec2 p){ vec4 a = texture2D(uNoise, p * .017), b = texture2D(uNoise, p * .06 + .31); float r = length(p);
  vec3 c = mix(vec3(.205, .600, .155), vec3(.370, .740, .165), smoothstep(.25, .75, a.r));
  c = mix(c, vec3(.560, .810, .190), smoothstep(.48, .85, b.r) * .55);
  c = mix(c, vec3(.140, .520, .260), smoothstep(.50, .85, a.g) * .40);
  return mix(c, c * vec3(.72, .90, .96), smoothstep(23., 34., r) * .40); }`;

// Light that wraps a little round a form, so that nothing turns hard at the edge of the shade. gWrap and gSpec are set by the surface.
const SOFT_LAMBERT = THREE.ShaderChunk.lights_lambert_pars_fragment.replace("void RE_Direct_Lambert", "float gWrap = .18, gSpec = 0., gThrough = 0.; vec3 gBleed = vec3(1.);\nvoid RE_Direct_Lambert")
  .replace(/float dotNL[\s\S]*?BRDF_Lambert\( material\.diffuseColor \);/, `float nl = dot(geometryNormal, directLight.direction), lit = saturate((nl + gWrap) / (1. + gWrap));
	vec3 soft = mix(gBleed, vec3(1.), smoothstep(0., .55, lit)) * lit + gThrough * pow(saturate(dot(-geometryViewDir, directLight.direction)), 2.);
	reflectedLight.directDiffuse += directLight.color * (soft * BRDF_Lambert(material.diffuseColor) + gSpec * .3 * pow(saturate(dot(geometryNormal, normalize(directLight.direction + geometryViewDir))), 26.));`);

// Even, wide shadow edges: a fixed disc of samples instead of a noisy one.
export function softShadows(taps) {
  THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace(/float phi = interleavedGradientNoise[\s\S]*?\) \* 0\.2;/, `shadow = 0.; for (int i = 0; i < ${taps}; i ++) shadow += texture(shadowMap, vec3(shadowCoord.xy + vogelDiskSample(i, ${taps}, 0.) * radius, shadowCoord.z)); shadow /= ${taps}.;
				vec2 rim = abs(shadowCoord.xy * 2. - 1.); shadow = mix(shadow, 1., smoothstep(.82, 1., max(rim.x, rim.y)));`);
}

// What a thing is made of travels in the alpha of its vertex colour (kit.py: KINDS); 15 or 0 = plain paint.
// 1 2 3 wood with the grain along x, z, y; 4 stone; 5 plaster; 6 glazed tile; 7 metal; 8 leaves; 9 straw; 10 cloth; 11 skin; 12 hair; 13 fur; 14 horn
const SURFACE = `
  { vec3 q = vRest, m = abs(vRestN); float near = 1. - smoothstep(9., 30., distance(vWP, cameraPosition));
    if (kind > .5 && kind < 3.5) { if (kind < 1.5) { q = q.xyz; m = m.xyz; } else if (kind < 2.5) { q = q.zxy; m = m.zxy; } else { q = q.yxz; m = m.yxz; }
      vec2 off = vec2(vShift * 3.1, vShift); float a = mix(texture2D(uNoise, vec2(q.x * .16, q.y * 1.1) + off).a, texture2D(uNoise, vec2(q.x * .16, q.z * 1.1) + off.yx).a, smoothstep(.35, .65, m.y / max(m.y + m.z, .001)));
      float b = texture2D(uNoise, vec2(q.x * .21, (q.y + q.z) * .23) + off).r; diffuseColor.rgb *= (1. - near * .20 * smoothstep(.50, .78, a)) * (1. + near * .12 * (1. - smoothstep(.18, .42, a))) * mix(vec3(.92, .90, .93), vec3(1.07, 1.05, 1.0), b); }
    else if (kind > 3.5 && kind < 5.5) { vec2 u = m.y > max(m.x, m.z) ? q.xz : m.x > m.z ? q.zy : q.xy; vec4 a = texture2D(uNoise, u * .33 + vShift), b = texture2D(uNoise, u * 1.3 + vShift);
      diffuseColor.rgb *= kind < 4.5 ? mix(vec3(.86, .88, .95), vec3(1.10, 1.07, 1.03), a.r) * (1. + near * .16 * (b.g - .5)) : mix(vec3(.95, .945, .955), vec3(1.025, 1.015, .99), a.r) * (1. + near * .045 * (b.b - .5)); }
    else if (kind > 5.5 && kind < 6.5) { gSpec = .55; diffuseColor.rgb *= .94 + .12 * texture2D(uNoise, q.xz * .7 + vShift).r; }
    else if (kind > 6.5 && kind < 7.5) gSpec = 1.1;
    else if (kind > 8.5 && kind < 9.5) diffuseColor.rgb *= 1. + near * .34 * (texture2D(uNoise, vec2(q.x + q.z, q.y * 2.) * .9).b - .5);
    else if (kind > 9.5 && kind < 10.5) { gWrap = .30; vec2 u = m.y > max(m.x, m.z) ? q.xz : m.x > m.z ? q.zy : q.xy; diffuseColor.rgb *= 1. + near * .10 * (texture2D(uNoise, u * 2.6).g - .5); }
    else if (kind > 10.5 && kind < 11.5) { gWrap = .45; gBleed = vec3(1., .74, .66); }
    else if (kind > 11.5 && kind < 12.5) { gWrap = .30; gSpec = .10; }
    else if (kind > 12.5 && kind < 13.5) { gWrap = .42; gBleed = vec3(1., .90, .92); diffuseColor.rgb *= 1. + near * .13 * (texture2D(uNoise, vec2(q.x + q.z * .7, q.y * .8 + q.z * .3) * 3.2).b - .5); }
    else if (kind > 13.5 && kind < 14.5) { gWrap = .3; gSpec = .5; }
  }`;
// Cloth, skin and fur catch the light of the sky at their edges; plastic does not.
const VELVET = `
  { vec3 vn = normalize(normal), ve = normalize(vViewPosition); float edge = 1. - max(dot(vn, ve), 0.);
    float sunny = .55 + .45 * dot(normalize(vn * mat3(viewMatrix)), uMoon);
    reflectedLight.directDiffuse += (diffuseColor.rgb * .75 + .06) * uRim * uRimI * (pow(edge, 2.4) * 1.25 * sunny) + diffuseColor.rgb * .12; }`;
// Shade keeps its colour: what lies in shadow is lit by the sky and by its own surroundings, never grey.
const RICH = `
  { vec3 own = diffuseColor.rgb / max(max(diffuseColor.r, diffuseColor.g), max(diffuseColor.b, .02)); reflectedLight.indirectDiffuse *= mix(vec3(1.), own, .22) * 1.06; }`;

// Adds the shared fog, the lamp light and (optionally) wind, leaves, grass or ground detail to one of three.js's own materials.
export function patch(material, { wind = 0, ground = false, blades = false, leaf = false, inflate = 0, peek = false, figure = false, depth = false } = {}) {
  material.fog = false;
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, U);
    let v = shader.vertexShader, f = shader.fragmentShader;
    const put = (at, code, before) => { v = v.replace(at, before ? code + "\n" + at : at + "\n" + code); }, dye = (at, code, before) => { f = f.replace(at, before ? code + "\n" + at : at + "\n" + code); };
    if (blades) {
      put("#include <common>", `attribute vec4 seed; uniform vec4 uPatch, uBlade; uniform vec3 uHero, uHole; uniform vec4 uPush[4]; varying vec3 vTint; vec3 vBladeP; varying float vUp; ${LAND}`);
      v = v.replace("#include <beginnormal_vertex>", `
        vec2 home = uPatch.xy + uPatch.z * (fract(seed.xy - uPatch.xy / uPatch.z + .5) - .5), away = abs(home - uPatch.xy) / uPatch.z; vec4 g = landAt(home);
        float lawnIn = inLawn(home, g), wave = texture2D(uNoise, home * .035 + .2).r, tall = uBlade.x * (.62 + .62 * seed.z) * mix(.62, 1.30, wave) * mix(.55, 1.35, g.a) * smoothstep(-.02, .26, lawnIn);
        tall *= 1. - smoothstep(.34, .5, max(away.x, away.y)); { vec2 a = abs(home - uHole.xy); if (uHole.z > 0.) tall *= smoothstep(uHole.z * .70, uHole.z * .92, max(a.x, a.y)); }
        float ty = texture2D(uHeight, (vec2(home.x, -home.y) - uHeightBox.xy) * uHeightBox.zw).r; vec3 foot = vec3(home.x, ty, home.y);
        { vec3 a = foot - cameraPosition, h = uHero - cameraPosition; float n = length(h), s = dot(a, h) / max(n, .01); tall *= smoothstep(.45, 1.1, length(a)); if (uHero.y > -50. && s > 0. && s < n - .45) tall *= .25 + .75 * smoothstep(.25, .9, length(a - h * (s / n))); }
        float t = position.y, turn = seed.w * 6.2832; vec3 side = normalize(mix(vec3(cos(turn), 0., sin(turn)), vec3(viewMatrix[0][0], 0., viewMatrix[2][0]), .55)), lean = vec3(-side.z, 0., side.x) * (seed.z > .5 ? 1. : -1.);
        float gust = texture2D(uNoise, home * .021 + vec2(uTime * .035, uTime * .012)).r - .42, puff = sin(uTime * 2.1 + seed.w * 20. + home.x) * .05; vec3 bend = lean * (.16 + .34 * seed.w) + vec3(.9, 0., .45) * (gust * .75 + puff);
        float down = 0.; for (int i = 0; i < 4; i++) { vec2 d = home - uPush[i].xz; float q = (1. - smoothstep(uPush[i].w * .25, uPush[i].w, length(d))) * step(abs(uPush[i].y - ty), 1.); bend += vec3(d.x, 0., d.y) / (length(d) + .05) * q * 1.5; down = max(down, q); }
        tall *= 1. - .62 * down; float wide = uBlade.y * (.75 + .5 * seed.z) * (1. - t * t * .55) * step(t, .99) * smoothstep(0., .06, tall);
        vBladeP = foot + side * position.x * wide + (bend * t * t + vec3(0., t * (1. - .16 * dot(bend, bend) * t), 0.)) * tall - vec3(0., .012, 0.);
        if (tall < .012) vBladeP = vec3(0., -900., 0.);
        vec3 objectNormal = normalize(vec3(0., 1., 0.) + side * position.x * .30 + lean * .10); vUp = t;
        vec3 base = lawn(home); vTint = base * mix(.80 + .16 * g.b, 1.10 + .14 * seed.w, t) * mix(vec3(1.), vec3(1.16, 1.05, .82), t * wave * .8) * mix(.82, 1., g.b);`);
      v = v.replace("#include <begin_vertex>", "vec3 transformed = vBladeP;");
    }
    put("#include <common>", `varying vec3 vWP, vRest, vRestN; varying float vShift; uniform float uTime; uniform vec3 uMoon; uniform sampler2D uNoise;${leaf ? "varying vec2 vLeaf;" : ""}`);
    if (wind) v = v.replace("#include <begin_vertex>", `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 org = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz;
        float bend = ${wind.toFixed(4)} * position.y * position.y;
        float gust = sin(uTime * 1.3 + org.x * .35 + org.z * .22) + .5 * sin(uTime * 2.9 + org.x * 1.7 + position.x * 2.);
        transformed.x += bend * gust; transformed.z += bend * gust * .6;
        ${leaf ? "if (uv.x >= 0.) { vec3 w = position * 1.7 + org; transformed += vec3(sin(uTime * 1.9 + w.y + w.z), sin(uTime * 2.3 + w.x + w.z) * .6, cos(uTime * 1.7 + w.x + w.y)) * .030; }" : ""}
      #endif`);
    if (inflate) put("#include <begin_vertex>", `transformed += objectNormal * ${inflate.toFixed(5)};`);
    if (leaf) put("#include <begin_vertex>", "vLeaf = uv;");
    put("#include <begin_vertex>", `vRest = position; vShift = 0.;
      #ifdef USE_INSTANCING
        vShift = fract(dot(instanceMatrix[3].xz, vec2(.371, .617)));
      #endif`);
    if (depth) {      // only the outline matters: leaves cast the shadow of leaves
      dye("#include <common>", "varying vec2 vLeaf; uniform sampler2D uLeaf;"); dye("#include <clipping_planes_fragment>", "if (vLeaf.x >= 0. && texture2D(uLeaf, vLeaf).a < .45) discard;");
      shader.vertexShader = v; shader.fragmentShader = f; return;
    }
    if (!blades) put("#include <beginnormal_vertex>", "vRestN = objectNormal;");
    put("#include <project_vertex>", "vWP = cameraPosition + mvPosition.xyz * mat3(viewMatrix);");
    if (leaf || blades) v = v.replace("#include <shadowmap_vertex>", `#ifdef USE_SHADOWMAP\n worldPosition.xyz += uMoon * ${blades ? ".05" : "(uv.x >= 0. || vColor.a * 15. > 7.5 && vColor.a * 15. < 8.5 ? 1.5 : 0.)"};\n#endif\n#include <shadowmap_vertex>`);
    dye("#include <common>", HEAD + `varying vec3 vRest, vRestN; varying float vShift; ${leaf ? "varying vec2 vLeaf; uniform sampler2D uLeaf;" : ""}${ground ? "uniform vec4 uPush[4];" + LAND : ""}${blades ? "varying vec3 vTint; varying float vUp;" : ""}`);
    f = f.replace("#include <lights_lambert_pars_fragment>", SOFT_LAMBERT);
    f = f.replace("#include <color_fragment>", blades ? "float kind = 0.; diffuseColor.rgb = vTint; gWrap = .35; gThrough = .20 * vUp;" : `
      float kind = 0.;
      #ifdef USE_COLOR_ALPHA
        kind = floor(vColor.a * 15. + .5); if (kind > 14.5) kind = 0.; diffuseColor.rgb *= vColor.rgb;
      #elif defined(USE_COLOR)
        diffuseColor.rgb *= vColor.rgb;
      #endif
      ${ground || material.isMeshBasicMaterial ? "" : SURFACE}`);
    // leaves cut from their picture; the edge is as wide as one pixel at any distance
    if (leaf) { dye("#include <specularmap_fragment>", `
      { vec2 d = vLeaf * 512.; float lod = .5 * log2(max(max(dot(dFdx(d), dFdx(d)), dot(dFdy(d), dFdy(d))), 1e-6)); vec4 t = texture2D(uLeaf, max(vLeaf, 0.)); float a = t.a * (1. + clamp(lod, 0., 4.) * .20), w = max(fwidth(a), .02);
        if (vLeaf.x >= 0.) { a = clamp((a - .5) / w + .5, 0., 1.); if (a < .04) discard; diffuseColor.a = a; diffuseColor.rgb *= mix(vec3(.80, .88, .92), vec3(1.30, 1.22, 1.06), t.r); gWrap = .62; gThrough = .30; } else if (kind > 7.5 && kind < 8.5) { gWrap = .62; diffuseColor.rgb *= .92; } }`, true);
      f = f.replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal), nonPerturbedNormal = normal;"); }
    // whatever comes between the camera and the hero is thinned out
    if (peek) { dye("#include <common>", "uniform vec3 uHero;"); dye("#include <specularmap_fragment>", `
      { vec3 a = vWP - cameraPosition, h = uHero - cameraPosition; float n = length(h), t = dot(a, h) / n, off = length(a - h * (t / n));
        float keep = uHero.y < -500. ? 1. : smoothstep(${leaf ? "1.6, 3.6" : ".9, 1.9"}, length(a)); if (uHero.y > -50. && t > 0. && t < n - .7) keep = min(keep, smoothstep(${leaf ? ".5, 1.5" : ".35, .85"}, off));
        if (keep < .995) { ${material.alphaToCoverage ? "if (keep < .03) discard; diffuseColor.a *= keep;" : "if (keep <= fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))))) discard;"} } }`, true); }
    if (ground) f = f.replace("#include <specularmap_fragment>", `#include <specularmap_fragment>
      { vec2 p = vWP.xz; vec4 g = landAt(p); float dist = distance(vWP, cameraPosition), near = 1. - smoothstep(10., 40., dist), d = inLawn(p, g), aa = max(fwidth(d), .035), grass = smoothstep(-aa, aa, d);
        vec4 a = texture2D(uNoise, p * .045), b = texture2D(uNoise, p * .27), c = texture2D(uNoise, p * .62 + .4); float river = g.g * 10.;
        vec3 green = lawn(p) * (1. + (.35 * near + .10) * (b.b - .5) + near * .22 * (c.b - .5)) * mix(.90, 1., smoothstep(0., .5, d));
        vec3 earth = mix(vec3(.780, .555, .330), vec3(.880, .690, .450), a.r); earth *= 1. + near * (.05 * (b.g - .5) + .05 * (c.r - .5));
        float grit = smoothstep(.72, .82, texture2D(uNoise, p * .9).g) * near; earth = mix(earth, earth * vec3(1.10, 1.09, 1.07), grit * .6);
        earth = mix(earth, vec3(.930, .800, .560) * (.97 + .06 * b.r), 1. - smoothstep(3.0, 3.9, river));                               // the beach
        earth *= 1. - .26 * (1. - smoothstep(.0, .30, -d)) - .10 * (1. - smoothstep(0., .9, -d));                                        // the lawn stands a little higher than the path
        earth = mix(earth * vec3(.72, .74, .80), earth, smoothstep(2.35, 2.75, river + (a.g - .5) * .5));                                // wet sand
        diffuseColor.rgb = mix(earth, green, grass) * mix(vec3(.60, .57, .72), vec3(1.), g.b); gWrap = .12;
        for (int i = 0; i < 4; i++) { vec3 q = (vWP - uPush[i].xyz) / (uPush[i].w * .62); diffuseColor.rgb *= 1. - vec3(.34, .36, .26) * exp(-dot(q.xz, q.xz) * 1.6) * smoothstep(1.6, .0, abs(q.y)); } }`);   // the soft dark spot under whoever stands here
    dye("#include <lights_fragment_end>", LAMPS + (figure ? VELVET : "") + RICH);
    dye("#include <tonemapping_fragment>", FOG, true);
    shader.vertexShader = v; shader.fragmentShader = f;
  };
  const key = `vq4-${material.type}-${wind}-${ground}-${blades}-${leaf}-${inflate}-${peek}-${figure}-${depth}-${material.alphaToCoverage}`; material.customProgramCacheKey = () => key;
  return material;
}

const paint = (opt, more) => patch(new THREE.MeshLambertMaterial({ vertexColors: true, ...opt }), more);
export const solidMaterial = () => paint({ alphaToCoverage: true }, { peek: true });
export const windMaterial = (wind, side = THREE.FrontSide) => paint({ side, alphaToCoverage: true }, { wind, peek: true });
export const leafMaterial = wind => paint({ side: THREE.DoubleSide, alphaToCoverage: true }, { wind, peek: true, leaf: true });
export const leafShadow = wind => patch(new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }), { wind, leaf: true, depth: true });
export const groundMaterial = () => paint({}, { ground: true });
export const bladeMaterial = () => patch(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), { blades: true });
export const toonMaterial = () => paint({}, { figure: true });
export const glowMaterial = (power = 1.7) => patch(new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(power, power, power) }));

// Soft round sprite, drawn once.
let dotTexture;
export function softDot() {
  if (dotTexture) return dotTexture;
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(.12, "rgba(255,255,255,.55)"); r.addColorStop(.4, "rgba(255,255,255,.14)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  dotTexture = new THREE.CanvasTexture(c);
  return dotTexture;
}
export function halo(color, size, opacity = .8) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  s.scale.setScalar(size);
  return s;
}

export function makeSky() {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { ...U, uRift: { value: 0 } },
    vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }`,
    fragmentShader: `varying vec3 vD; uniform float uTime, uBlood, uRift, uStars; uniform vec3 uFog, uFogGlow, uMoon, uTop, uMid, uLow, uCloud, uShade, uDisc, uHill, uFar; ${NOISE}
    float fbm(vec2 p){ return vnoise(p) * .5 + vnoise(p * 2.1 + 3.) * .27 + vnoise(p * 4.3 + 7.) * .15 + vnoise(p * 9.1) * .08; }
    float puff(vec2 r, float k){ return .5 * abs(sin(k + 6. * vnoise(r * 2.3 + k))) + .32 * abs(sin(k * 2. + 13. * vnoise(r * 3.1 + 5. + k))) + .18 * abs(sin(31. * vnoise(r * 4.7 + k))); }
    void main(){ vec3 d = normalize(vD); float h = d.y, sunward = max(dot(d, uMoon), 0.);
      vec3 c = mix(uLow, uMid, smoothstep(.0, .24, h)); c = mix(c, uTop, smoothstep(.16, .85, h));
      c = mix(c, uFogGlow, pow(sunward, 6.) * .38);
      // stars
      vec2 g = d.xz / (h + .55) * 58.; vec2 id = floor(g); float s = h21(id);
      vec2 o = fract(g) - .5 - (vec2(h21(id + 7.), h21(id + 13.)) - .5) * .7;
      c += vec3(1., .96, .9) * uStars * step(.955, s) * smoothstep(.11, .0, length(o)) * (.5 + .5 * sin(uTime * (1. + s * 3.) + s * 90.)) * smoothstep(.12, .5, h);
      // sun or red moon
      float a = acos(clamp(dot(d, uMoon), -1., 1.)), R = mix(.058, .105, uBlood);
      vec3 mx = normalize(cross(vec3(0, 1, 0), uMoon)), my = cross(uMoon, mx); vec2 m = vec2(dot(d, mx), dot(d, my)) / R;
      float face = mix(1.25, .92 + .22 * vnoise(m * 2.4 + 5.) - .20 * smoothstep(.52, .70, vnoise(m * 1.7 + 11.)), uBlood);
      c = mix(c, uDisc * face, smoothstep(R, R * .95, a)); c += uDisc * (.22 * exp(-a * 8.) + .06 * exp(-a * 2.4));
      // cotton clouds: a crisp top, a tinted belly
      vec2 sp = d.xz / (abs(h) + .30) * 2.1 + vec2(uTime * .008, uTime * .003), toSun = normalize(uMoon.xz + .001) * .16;
      float n = fbm(sp), cl = smoothstep(.535, .615, n) * smoothstep(.05, .20, h), lit = smoothstep(-.05, .09, n - fbm(sp + toSun));
      c = mix(c, mix(uShade, uCloud, .25 + .75 * lit), cl * .94);
      // a bank of round clouds resting on the horizon
      float az = atan(d.z, d.x); vec2 ring = vec2(cos(az), sin(az));
      for (int i = 0; i < 2; i++) { float k = float(i), top = (.235 - .075 * k) * smoothstep(.30, .72, vnoise(ring * 1.9 + 3. + k * 7.)) + .075 * puff(ring, 1.7 + k * 2.6 + uTime * .002) + .03 - .02 * k;
        float in_ = smoothstep(top + .004, top - .004, h); c = mix(c, mix(mix(uShade, uLow, .35), uCloud, smoothstep(top - .11, top - .01, h)), in_ * smoothstep(-.02, .10, h) * .92); }
      // the rift of the Blood Moon night
      if (uRift > .001) { vec3 rd = normalize(vec3(.35, .75, -.55)); vec3 rx = normalize(cross(vec3(0, 1, 0), rd)), ry = cross(rd, rx);
        vec2 q = vec2(dot(d, rx), dot(d, ry)); q.x += (vnoise(vec2(q.y * 9., 3.)) - .5) * .20 + (vnoise(vec2(q.y * 31., uTime * .4)) - .5) * .05;
        float w = .040 * uRift * smoothstep(.62, .0, abs(q.y)); float e = abs(q.x) - w; float front = step(0., dot(d, rd));
        c += front * vec3(1., .30, .45) * exp(-max(e, 0.) * 16.) * .75 * uRift * smoothstep(.7, .1, abs(q.y));
        c = mix(c, vec3(.10, .01, .14) + vec3(1., .35, .75) * pow(vnoise(q * 40. + uTime), 4.), front * smoothstep(.006, -.006, e) * uRift); }
      // round hills
      float r2 = .075 + .085 * vnoise(ring * 3.1 + 9.) + .020 * vnoise(ring * 9.), r1 = .030 + .060 * vnoise(ring * 4.7 + 2.) + .012 * vnoise(ring * 15.);
      c = mix(c, mix(uFar, uFog, .35), smoothstep(r2 + .003, r2 - .003, h));
      c = mix(c, mix(uHill, uFog, .30) * (.92 + .16 * smoothstep(r1 - .06, r1, h)), smoothstep(r1 + .003, r1 - .003, h));
      c = mix(c, mix(uFog, uFogGlow, pow(sunward, 4.) * .5), smoothstep(.055, -.03, h));
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), material);
  mesh.frustumCulled = false; mesh.renderOrder = -10;
  return mesh;
}

// The river knows its bed: pale and foamy at the banks, deeper blue in the middle. grid/height = the terrain's height table.
export function makeWater(level, grid, height) {
  const depth = new Uint8Array(height.length); height.forEach((h, i) => { depth[i] = Math.max(0, Math.min(1, (level - h) / 1.2)) * 255; });
  const bed = new THREE.DataTexture(depth, grid.nx, grid.ny, THREE.RedFormat); bed.minFilter = bed.magFilter = THREE.LinearFilter; bed.unpackAlignment = 1; bed.needsUpdate = true;
  const material = new THREE.ShaderMaterial({
    transparent: true, uniforms: { ...U, uBed: { value: bed }, uBox: { value: new THREE.Vector4(grid.x0, grid.y0, 1 / (grid.step * grid.nx), 1 / (grid.step * grid.ny)) } },
    vertexShader: `varying vec3 vWP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vWP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${HEAD} uniform sampler2D uBed; uniform vec4 uBox; uniform vec3 uDeep, uShore, uDisc;
    float cell(vec2 p){ vec2 i = floor(p), f = fract(p); float a = 9., b = 9.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(x, y), o = vec2(h21(i + g), h21(i + g + 17.)); o = .5 + .42 * sin(uTime * .9 + 6.28 * o); float q = length(g + o - f); if (q < a) { b = a; a = q; } else b = min(b, q); } return b - a; }
    void main(){ vec3 V = normalize(cameraPosition - vWP); vec2 p = vWP.xz; float t = uTime;
      float dep = texture2D(uBed, vec2(vWP.x - uBox.x, -vWP.z - uBox.y) * uBox.zw).r, wob = vnoise(p * 1.7 + vec2(t * .35, -t * .2)) - .5;
      #define W(q) (vnoise((q) * vec2(1.1, 2.2) + vec2(t * .9, t * .12)) * .6 + vnoise((q) * vec2(3.1, 5.3) + vec2(t * 1.5, -t * .2)) * .4)
      vec2 e = vec2(.08, 0.); float w0 = W(p); vec3 n = normalize(vec3((w0 - W(p + e.xy)) * 1.1, 1., (w0 - W(p + e.yx)) * 1.1)); float fr = pow(1. - max(dot(n, V), 0.), 3.);
      vec3 c = mix(uShore, uDeep, smoothstep(.02, .62, dep + wob * .08)); c = mix(c, uMid * 1.05, .12 + .55 * fr);
      float near = smoothstep(34., 5., distance(vWP, cameraPosition)), patchy = smoothstep(.38, .70, texture2D(uNoise, p * .03 + t * .004).r);
      float net = 1. - smoothstep(.0, .30, cell(p * vec2(.62, .95) + vec2(t * .16, 0.) + wob * .7)); c += vec3(.75, 1., .92) * net * net * .17 * (.25 + .75 * near) * (.35 + .65 * patchy);      // sunlight on the bed
      float edge = dep + wob * .05 + (texture2D(uNoise, p * .12 + t * .01).g - .5) * .035, lap = .5 + .5 * sin(t * .9 + p.x * .55), foam = smoothstep(.075, .045, edge) + .45 * smoothstep(.022, .0, abs(edge - .115 - .035 * lap)) * (1. - lap * .6);
      c = mix(c, vec3(1.02), min(foam, 1.) * .86); c += uDisc * pow(max(dot(reflect(-V, n), uMoon), 0.), 90.) * .8; c += vec3(1.) * smoothstep(.93, .97, vnoise(p * vec2(9., 16.) + t * vec2(1.4, .5))) * near * .5 * smoothstep(.1, .3, dep);
      gl_FragColor = vec4(c, mix(.72, .93, smoothstep(.0, .35, dep)));
      ${FOG}
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(110, 11, 1, 1).rotateX(-Math.PI / 2), material);
  mesh.position.set(13, level, 30);
  mesh.renderOrder = 2;
  return mesh;
}
export { THREE };
