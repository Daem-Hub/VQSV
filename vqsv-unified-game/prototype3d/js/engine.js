// Trời, nắng, sương và chất liệu dùng chung. Mọi con số màu/độ dày sương là chọn bằng mắt (TRIAL).
import * as THREE from "../vendor/three.js";

export const MAX_LAMPS = 14;
export const MOON = new THREE.Vector3(.55, .72, .42).normalize();      // toward whatever lights the scene: the sun, or the red moon; moved by breathe()
const C = h => new THREE.Color(h), D = (x, y, z) => new THREE.Vector3(x, y, z).normalize();

// The day as the story goes on: bright morning, golden hour, violet dusk, the Blood Moon, a peach dawn. Soft, clean colours; shade is blue or violet, never black.
export const AIR = {
  day: { dir: D(.55, .72, .42), sun: C("#fff1d6"), sunI: 2.35, sky: C("#e2eeff"), earth: C("#e6e6c4"), hemiI: 2.35, fog: C("#c4e6f6"), glow: C("#fff6dc"), density: .0082, mist: .10,
    top: C("#3f9cf0"), mid: C("#8fd0fb"), low: C("#dcf4fb"), cloud: C("#ffffff"), shade: C("#b9d3f0"), disc: C("#fff8dc"), hill: C("#86c79a"), far: C("#9fd0dc"), stars: 0, lamp: 0, rim: C("#fffbe8"), rimI: .30, deep: C("#1fa6cf"), shore: C("#8ff0de"), fly: C("#fffbe0"), flyI: .55 },
  gold: { dir: D(-.60, .50, .62), sun: C("#ffe0b0"), sunI: 2.5, sky: C("#ffece4"), earth: C("#efdcb8"), hemiI: 2.15, fog: C("#ffe2c6"), glow: C("#fff0bc"), density: .0092, mist: .20,
    top: C("#5f9fe8"), mid: C("#ffcfa6"), low: C("#fff0c4"), cloud: C("#fff4dc"), shade: C("#f3b0a4"), disc: C("#fff2b8"), hill: C("#c4b886"), far: C("#eac4ae"), stars: 0, lamp: .22, rim: C("#ffe2a8"), rimI: .42, deep: C("#3a9cc4"), shore: C("#ffe2b4"), fly: C("#ffe7a0"), flyI: .8 },
  dusk: { dir: D(-.66, .42, .62), sun: C("#ffd6e4"), sunI: 2.1, sky: C("#dcd0ff"), earth: C("#c8b8e0"), hemiI: 2.2, fog: C("#c4a6e4"), glow: C("#ffc6cc"), density: .0110, mist: .32,
    top: C("#4f56c4"), mid: C("#b48ce4"), low: C("#ffc4cc"), cloud: C("#ffd2e2"), shade: C("#9a82d8"), disc: C("#fff4e4"), hill: C("#8a78c4"), far: C("#b094dc"), stars: .75, lamp: .8, rim: C("#ffc8e8"), rimI: .42, deep: C("#5a64c4"), shore: C("#ffc0dc"), fly: C("#e8ff8a"), flyI: 1 },
  dawn: { dir: D(.80, .42, .42), sun: C("#ffe6c4"), sunI: 2.4, sky: C("#ffeaf0"), earth: C("#e8dcc0"), hemiI: 2.2, fog: C("#ffe0d6"), glow: C("#fff3c8"), density: .0088, mist: .30,
    top: C("#6fb4f4"), mid: C("#ffd4d0"), low: C("#fff0d0"), cloud: C("#fffaf0"), shade: C("#f4bccc"), disc: C("#fff6cc"), hill: C("#a8c49a"), far: C("#e0c0c8"), stars: .1, lamp: .2, rim: C("#fff0d0"), rimI: .40, deep: C("#46aecb"), shore: C("#ffe6d0"), fly: C("#fff3c0"), flyI: .8 },
  blood: { dir: D(.78, .52, .42), sun: C("#ffb8ac"), sunI: 2.2, sky: C("#eab4e0"), earth: C("#bc8cb4"), hemiI: 2.1, fog: C("#a84c74"), glow: C("#ff9c8c"), density: .0118, mist: .38,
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
  uFog: uc(), uFogGlow: uc(), uTop: uc(), uMid: uc(), uLow: uc(), uCloud: uc(), uShade: uc(), uDisc: uc(), uHill: uc(), uFar: uc(), uRim: uc(), uDeep: uc(), uShore: uc(), uFly: uc(),
};

const NOISE = `
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }`;
const FOG = `
  { vec3 toP = vWP - cameraPosition; float fd = length(toP); vec3 fv = toP / max(fd, .001);
    float far = 1. - exp(-pow(fd * uDensity, 1.45));
    float roll = .55 + .6 * vnoise(vWP.xz * .11 + vec2(uTime * .10, uTime * .04)) * (.6 + .6 * vnoise(vWP.xz * .031 - uTime * .03));
    float mist = exp(-max(vWP.y + .1, 0.) * .95) * smoothstep(5., 34., fd) * uMist * roll;
    vec3 fogc = mix(uFog, uFogGlow, pow(max(dot(fv, uMoon), 0.), 4.) * .55 + mist * .30);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, fogc, clamp(far + mist * (1. - far), 0., 1.)); }`;
const HEAD = `
varying vec3 vWP; uniform float uTime, uDensity, uMist, uBlood; uniform float uRimI; uniform vec3 uFog, uFogGlow, uMoon, uLampColor, uRim;
uniform vec4 uLamps[${MAX_LAMPS}];${NOISE}`;
const LAMPS = `
  { vec3 wn = normalize(normal * mat3(viewMatrix)); float sum = 0.;
    for (int i = 0; i < ${MAX_LAMPS}; i++) { vec3 d = uLamps[i].xyz - vWP; float q = dot(d, d);
      sum += uLamps[i].w * max(.25 + .75 * dot(wn, d * inversesqrt(q + .01)), 0.) / (1. + q * .55) * smoothstep(110., 20., q); }
    reflectedLight.directDiffuse += diffuseColor.rgb * uLampColor * sum; }`;
// Cloth and fur catch the light at their edges; plastic does not.
const VELVET = `
  { vec3 vn = normalize(normal), ve = normalize(vViewPosition); float edge = 1. - max(dot(vn, ve), 0.);
    float sunny = .55 + .45 * dot(normalize(vn * mat3(viewMatrix)), uMoon);
    reflectedLight.directDiffuse += (diffuseColor.rgb * .75 + .06) * uRim * uRimI * (pow(edge, 2.2) * 1.3 * sunny) + diffuseColor.rgb * .16; }`;

// Adds the shared fog, the lamp light and (optionally) wind or ground detail to one of three.js's own materials.
export function patch(material, { wind = 0, ground = false, inflate = 0, peek = false, velvet = false } = {}) {
  material.fog = false;
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, U);
    let v = shader.vertexShader, f = shader.fragmentShader;
    v = v.replace("#include <common>", "#include <common>\nvarying vec3 vWP; uniform float uTime;");
    if (wind) v = v.replace("#include <begin_vertex>", `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 org = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz;
        float bend = ${wind.toFixed(4)} * position.y * position.y;
        float gust = sin(uTime * 1.3 + org.x * .35 + org.z * .22) + .5 * sin(uTime * 2.9 + org.x * 1.7 + position.x * 2.);
        transformed.x += bend * gust; transformed.z += bend * gust * .6;
      #endif`);
    if (velvet) {      // fine, short fibres that stay on the figure while it moves
      v = v.replace("#include <common>", "#include <common>\nvarying vec3 vRest;").replace("#include <begin_vertex>", "#include <begin_vertex>\n  vRest = position;");
      f = f.replace("#include <common>", "#include <common>\nvarying vec3 vRest;").replace("#include <color_fragment>", `#include <color_fragment>
        { float near = 1. - smoothstep(3., 11., distance(vWP, cameraPosition)); vec3 q = vRest;
          float fib = vnoise(q.xy * vec2(120., 46.)) * .5 + vnoise(q.zy * vec2(120., 46.) + 9.) * .5, weave = vnoise(q.xz * 210. + q.y * 90.);
          diffuseColor.rgb *= 1. + near * ((fib - .5) * .10 + (weave - .5) * .05); }`);
    }
    if (inflate) v = v.replace("#include <begin_vertex>", `#include <begin_vertex>\n  transformed += objectNormal * ${inflate.toFixed(5)};`);
    v = v.replace("#include <project_vertex>", "#include <project_vertex>\n  vWP = cameraPosition + mvPosition.xyz * mat3(viewMatrix);");
    f = f.replace("#include <common>", "#include <common>" + HEAD);
    // whatever comes between the camera and the hero is thinned out with a screen-door pattern
    if (peek) f = f.replace("#include <common>", "#include <common>\nuniform vec3 uHero;").replace("#include <color_fragment>", `#include <color_fragment>
      { vec3 a = vWP - cameraPosition, h = uHero - cameraPosition; float n = length(h), t = dot(a, h) / n, off = length(a - h * (t / n));
        float keep = uHero.y < -500. ? 1. : smoothstep(.9, 1.9, length(a)); if (uHero.y > -50. && t > 0. && t < n - .7) keep = min(keep, smoothstep(.35, .85, off));
        if (keep < .99) { vec2 q = floor(mod(gl_FragCoord.xy, 4.)); if (keep <= fract(dot(q, vec2(.5, .3125)) + .03) + .02) discard; } }`);
    if (ground) f = f.replace("#include <color_fragment>", `#include <color_fragment>
      { float near = 1. - smoothstep(12., 42., distance(vWP, cameraPosition));
        vec2 p = vWP.xz; float a = vnoise(p * 3.1), b = vnoise(p * vec2(17., 9.)), c = vnoise(p * .5), e = vnoise(p * .85 + 4.) + .22 * vnoise(p * 4.1);
        float lawn = smoothstep(.0, .10, diffuseColor.g - diffuseColor.r);
        diffuseColor.rgb *= (1. + near * ((a - .5) * .10 + (b - .5) * .14)) * (.94 + .12 * c);
        diffuseColor.rgb *= mix(vec3(1.), vec3(1.16, 1.09, .92), lawn * smoothstep(.60, .66, e));
        diffuseColor.rgb *= mix(vec3(1.), vec3(.86, .95, .92), lawn * smoothstep(.40, .34, e)); }`);
    f = f.replace("#include <lights_fragment_end>", "#include <lights_fragment_end>" + LAMPS + (velvet ? VELVET : wind ? "\n  reflectedLight.directDiffuse += diffuseColor.rgb * .13;" : ""));
    f = f.replace("#include <tonemapping_fragment>", FOG + "\n#include <tonemapping_fragment>");
    shader.vertexShader = v; shader.fragmentShader = f;
  };
  material.customProgramCacheKey = () => `vq3-${material.type}-${wind}-${ground}-${inflate}-${peek}-${velvet}`;
  return material;
}

const ramp = new THREE.DataTexture(new Uint8Array([150, 168, 200, 232, 248, 255].flatMap(v => [v, v, v, 255])), 6, 1);
ramp.minFilter = ramp.magFilter = THREE.LinearFilter;
ramp.needsUpdate = true;

export const solidMaterial = () => patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { peek: true });
export const windMaterial = (wind, side = THREE.FrontSide) => patch(new THREE.MeshLambertMaterial({ vertexColors: true, side }), { wind, peek: true });
export const groundMaterial = () => patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { ground: true });
export const toonMaterial = () => patch(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp }), { velvet: true });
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
    fragmentShader: `${HEAD} uniform sampler2D uBed; uniform vec4 uBox; uniform vec3 uDeep, uShore, uMid, uDisc;
    float cell(vec2 p){ vec2 i = floor(p), f = fract(p); float a = 9., b = 9.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(x, y), o = vec2(h21(i + g), h21(i + g + 17.)); o = .5 + .42 * sin(uTime * .9 + 6.28 * o); float q = length(g + o - f); if (q < a) { b = a; a = q; } else b = min(b, q); } return b - a; }
    void main(){ vec3 V = normalize(cameraPosition - vWP); vec2 p = vWP.xz; float t = uTime;
      float dep = texture2D(uBed, vec2(vWP.x - uBox.x, -vWP.z - uBox.y) * uBox.zw).r, wob = vnoise(p * 1.7 + vec2(t * .35, -t * .2)) - .5;
      #define W(q) (vnoise((q) * vec2(1.1, 2.2) + vec2(t * .9, t * .12)) * .6 + vnoise((q) * vec2(3.1, 5.3) + vec2(t * 1.5, -t * .2)) * .4)
      vec2 e = vec2(.08, 0.); float w0 = W(p); vec3 n = normalize(vec3((w0 - W(p + e.xy)) * 1.1, 1., (w0 - W(p + e.yx)) * 1.1)); float fr = pow(1. - max(dot(n, V), 0.), 3.);
      vec3 c = mix(uShore, uDeep, smoothstep(.02, .55, dep + wob * .10)); c = mix(c, uMid, .10 + .50 * fr);
      float near = smoothstep(26., 6., distance(vWP, cameraPosition)), net = smoothstep(.10, .02, cell(p * vec2(.95, 1.35) + vec2(t * .22, 0.) + wob * .5));
      c = mix(c, vec3(1.), net * .20 * (.35 + .65 * near));                                   // sunlight netted on the surface
      float ring = dep * 5. - t * .22 + wob * 1.1, foam = max(smoothstep(.055, .035, dep + wob * .035), smoothstep(.16, .09, abs(fract(ring) - .5)) * smoothstep(.22, .10, dep) * .55);
      c = mix(c, vec3(1.), foam * .85); c += uDisc * pow(max(dot(reflect(-V, n), uMoon), 0.), 120.) * .9;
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
