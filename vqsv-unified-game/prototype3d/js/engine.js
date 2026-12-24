// Ánh sáng đêm, sương mù và chất liệu dùng chung. Mọi con số màu/độ dày sương là chọn bằng mắt (TRIAL).
import * as THREE from "../vendor/three.js";

export const MAX_LAMPS = 14;
export const MOON = new THREE.Vector3(.78, .52, .42).normalize();      // toward the moon: east, a little south
export const U = {
  uHero: { value: new THREE.Vector3(0, -99, 0) },
  uTime: { value: 0 },
  uFog: { value: new THREE.Color("#22385c") },
  uFogGlow: { value: new THREE.Color("#5f83b8") },
  uDensity: { value: .0155 },
  uMist: { value: .62 },
  uMoon: { value: MOON },
  uLamps: { value: Array.from({ length: MAX_LAMPS }, () => new THREE.Vector4(0, -99, 0, 0)) },   // xyz, strength
  uLampColor: { value: new THREE.Color("#ff9a3c") },
  uBlood: { value: 0 },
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
    vec3 fogc = mix(uFog, uFogGlow, pow(max(dot(fv, uMoon), 0.), 5.) * .55 + mist * .22);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, fogc, clamp(far + mist * (1. - far), 0., 1.)); }`;
const HEAD = `
varying vec3 vWP; uniform float uTime, uDensity, uMist, uBlood; uniform vec3 uFog, uFogGlow, uMoon, uLampColor;
uniform vec4 uLamps[${MAX_LAMPS}];${NOISE}`;
const LAMPS = `
  { vec3 wn = normalize(normal * mat3(viewMatrix)); float sum = 0.;
    for (int i = 0; i < ${MAX_LAMPS}; i++) { vec3 d = uLamps[i].xyz - vWP; float q = dot(d, d);
      sum += uLamps[i].w * max(.25 + .75 * dot(wn, d * inversesqrt(q + .01)), 0.) / (1. + q * .55) * smoothstep(110., 20., q); }
    reflectedLight.directDiffuse += diffuseColor.rgb * uLampColor * sum; }`;

// Adds the shared fog, the lamp light and (optionally) wind or ground detail to one of three.js's own materials.
export function patch(material, { wind = 0, ground = false, inflate = 0, peek = false } = {}) {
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
        float a = vnoise(vWP.xz * 3.1), b = vnoise(vWP.xz * vec2(13., 11.)), c = vnoise(vWP.xz * .5);
        diffuseColor.rgb *= mix(1., .62 + .42 * a + .36 * b, near * .85) * (.86 + .28 * c); }`);
    f = f.replace("#include <lights_fragment_end>", "#include <lights_fragment_end>" + LAMPS);
    f = f.replace("#include <tonemapping_fragment>", FOG + "\n#include <tonemapping_fragment>");
    shader.vertexShader = v; shader.fragmentShader = f;
  };
  material.customProgramCacheKey = () => `vq3-${material.type}-${wind}-${ground}-${inflate}-${peek}`;
  return material;
}

const ramp = new THREE.DataTexture(new Uint8Array([104, 122, 168, 220, 240, 255].flatMap(v => [v, v, v, 255])), 6, 1);
ramp.minFilter = ramp.magFilter = THREE.LinearFilter;
ramp.needsUpdate = true;

export const solidMaterial = () => patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { peek: true });
export const windMaterial = (wind, side = THREE.FrontSide) => patch(new THREE.MeshLambertMaterial({ vertexColors: true, side }), { wind, peek: true });
export const groundMaterial = () => patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { ground: true });
export const toonMaterial = () => patch(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp }));
export const glowMaterial = (power = 1.7) => patch(new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(power, power, power) }));
export const inkMaterial = inflate => patch(new THREE.MeshBasicMaterial({ color: "#0d0b16", side: THREE.BackSide }), { inflate });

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
    fragmentShader: `varying vec3 vD; uniform float uTime, uBlood, uRift; uniform vec3 uFog, uFogGlow, uMoon; ${NOISE}
    float fbm(vec2 p){ return vnoise(p) * .5 + vnoise(p * 2.1 + 3.) * .28 + vnoise(p * 4.3 + 7.) * .15 + vnoise(p * 8.7) * .07; }
    void main(){ vec3 d = normalize(vD); float h = d.y;
      vec3 top = mix(vec3(.010, .022, .066), vec3(.050, .006, .014), uBlood), mid = mix(vec3(.030, .072, .165), vec3(.17, .022, .030), uBlood);
      vec3 c = mix(mid, top, smoothstep(.02, .62, h));
      vec2 sp = d.xz / (abs(h) + .32) * 3.4;
      // stars
      vec2 g = d.xz / (h + .55) * 58.; vec2 id = floor(g); float s = h21(id);
      vec2 o = fract(g) - .5 - (vec2(h21(id + 7.), h21(id + 13.)) - .5) * .7;
      c += vec3(.85, .92, 1.) * step(.952, s) * smoothstep(.085, .0, length(o)) * (.45 + .55 * sin(uTime * (1. + s * 3.) + s * 90.)) * smoothstep(.02, .3, h) * (1. - uBlood * .6);
      // moon
      vec3 mc = mix(vec3(1., .97, .86), vec3(1., .20, .12), uBlood);
      float a = acos(clamp(dot(d, uMoon), -1., 1.)), R = mix(.062, .098, uBlood);
      vec3 mx = normalize(cross(vec3(0, 1, 0), uMoon)), my = cross(uMoon, mx); vec2 m = vec2(dot(d, mx), dot(d, my)) / R;
      float face = .80 + .26 * vnoise(m * 2.4 + 5.) - .30 * smoothstep(.52, .70, vnoise(m * 1.7 + 11.));
      c = mix(c, mc * face * 1.5, smoothstep(R, R * .965, a));
      c += mc * (.20 * exp(-a * 9.) + .09 * exp(-a * 2.6)) * (1. + uBlood * .8);
      // clouds, lit near the moon
      float cl = fbm(sp + vec2(uTime * .012, uTime * .004)); cl = smoothstep(.47, .80, cl) * smoothstep(-.02, .16, h);
      vec3 cc = mix(vec3(.052, .088, .17), vec3(.15, .022, .030), uBlood) + mc * .30 * exp(-a * 3.2);
      c = mix(c, cc, cl * .72);
      // the rift of the Blood Moon night
      if (uRift > .001) { vec3 rd = normalize(vec3(.35, .75, -.55)); vec3 rx = normalize(cross(vec3(0, 1, 0), rd)), ry = cross(rd, rx);
        vec2 q = vec2(dot(d, rx), dot(d, ry)); q.x += (vnoise(vec2(q.y * 9., 3.)) - .5) * .20 + (vnoise(vec2(q.y * 31., uTime * .4)) - .5) * .05;
        float w = .040 * uRift * smoothstep(.62, .0, abs(q.y)); float e = abs(q.x) - w; float front = step(0., dot(d, rd));
        c += front * vec3(1., .16, .30) * exp(-max(e, 0.) * 16.) * .75 * uRift * smoothstep(.7, .1, abs(q.y));
        c = mix(c, vec3(.02, .0, .03) + vec3(.9, .25, .55) * pow(vnoise(q * 40. + uTime), 5.), front * smoothstep(.006, -.006, e) * uRift); }
      // hills on the horizon
      float az = atan(d.z, d.x); vec2 ring = vec2(cos(az), sin(az));
      float r2 = .085 + .085 * vnoise(ring * 3.1 + 9.) + .035 * vnoise(ring * 11.), r1 = .035 + .055 * vnoise(ring * 4.7 + 2.) + .022 * vnoise(ring * 19.);
      c = mix(c, mix(uFog, vec3(.02, .04, .09), .45), smoothstep(r2 + .004, r2 - .004, h));
      c = mix(c, uFog * .80, smoothstep(r1 + .004, r1 - .004, h));
      c = mix(c, mix(uFog, uFogGlow, pow(max(dot(d, uMoon), 0.), 5.) * .5), smoothstep(.12, -.03, h));
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), material);
  mesh.frustumCulled = false; mesh.renderOrder = -10;
  return mesh;
}

export function makeWater(level) {
  const material = new THREE.ShaderMaterial({
    transparent: true, uniforms: { ...U },
    vertexShader: `varying vec3 vWP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vWP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${HEAD}
    void main(){ vec3 V = normalize(cameraPosition - vWP); vec2 p = vWP.xz; float t = uTime;
      vec2 e = vec2(.08, 0.); 
      #define W(q) (vnoise((q) * vec2(1.1, 2.2) + vec2(t * .9, t * .12)) * .6 + vnoise((q) * vec2(3.1, 5.3) + vec2(t * 1.5, -t * .2)) * .4)
      float w0 = W(p); vec3 n = normalize(vec3((w0 - W(p + e.xy)) * 1.5, 1., (w0 - W(p + e.yx)) * 1.5));
      float fr = pow(1. - max(dot(n, V), 0.), 3.);
      vec3 sky = mix(vec3(.05, .11, .22), vec3(.24, .035, .045), uBlood), deep = mix(vec3(.010, .034, .058), vec3(.045, .010, .014), uBlood);
      vec3 c = mix(deep, sky, .22 + .78 * fr);
      vec3 mc = mix(vec3(.85, .93, 1.), vec3(1., .22, .14), uBlood);
      c += mc * pow(max(dot(reflect(-V, n), uMoon), 0.), 90.) * 1.6 + mc * smoothstep(.74, .80, w0) * .07;
      gl_FragColor = vec4(c, .86);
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
