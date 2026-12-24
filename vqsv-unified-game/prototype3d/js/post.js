// Hậu kỳ: vẽ cảnh vào ảnh nhiều mức sáng, rồi thêm bóng khuất nhẹ, loé sáng mềm, xoá phông xa và chỉnh màu. Máy yếu dùng bản rút gọn. Mức độ là chọn bằng mắt (TRIAL).
import * as THREE from "../vendor/three.js";

const VERT = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }";
const pass = (fragmentShader, uniforms, defines = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false, toneMapped: false });
const un = value => ({ value });
const DEPTH = `uniform sampler2D tDepth; uniform vec2 uClip; float metres(vec2 p){ float d = texture2D(tDepth, p).r; return uClip.x * uClip.y / (uClip.y - d * (uClip.y - uClip.x)); }`;

// Corners and creases, half size: R = open share, G = distance / 64.
const AO = `varying vec2 vUv; uniform vec2 uTan, uPx; ${DEPTH}
vec3 at(vec2 p){ float z = metres(p); return vec3((p * 2. - 1.) * uTan * z, -z); }
void main(){ vec3 P = at(vUv); float far = -P.z; if (far > 46.) { gl_FragColor = vec4(1., 1., 0., 1.); return; }
  vec3 l = P - at(vUv - vec2(uPx.x, 0.)), r = at(vUv + vec2(uPx.x, 0.)) - P, d = P - at(vUv - vec2(0., uPx.y)), u = at(vUv + vec2(0., uPx.y)) - P;
  vec3 n = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(d.z) < abs(u.z) ? d : u));
  float reach = .55, turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832, sum = 0.; vec2 size = min(reach / (uTan * far) * .5, vec2(.09));
  for (int i = 0; i < 11; i++) { float k = (float(i) + .6) / 11., a = turn + float(i) * 2.39996; vec3 v = at(vUv + vec2(cos(a), sin(a)) * k * size) - P; float q = dot(v, v); sum += max(dot(v, n) - .018 - .0016 * far, 0.) / (q + .012) * pow(max(1. - q / (reach * reach), 0.), 2.); }
  float open = clamp(1. - sum * .115, 0., 1.); gl_FragColor = vec4(mix(open, 1., smoothstep(26., 46., far)), min(far / 64., 1.), 0., 1.); }`;
const SMOOTH = `varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uDir; void main(){ vec2 c = texture2D(tMap, vUv).rg; float s = c.r, w = 1.; for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec2 q = texture2D(tMap, vUv + uDir * float(i)).rg; float k = exp(-abs(q.g - c.g) * 64. * 5. / (1. + c.g * 24.)) * (1. - abs(float(i)) * .2); s += q.r * k; w += k; } gl_FragColor = vec4(s / w, c.g, 0., 1.); }`;
// Halving with a soft 13-tap kernel; the first step also keeps only what is bright.
const DOWN = `varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uPx; uniform float uFirst; vec3 t(float x, float y){ return min(texture2D(tMap, vUv + uPx * vec2(x, y)).rgb, vec3(6.)); }
void main(){ vec3 c = t(0., 0.) * .125 + (t(-1., -1.) + t(1., -1.) + t(-1., 1.) + t(1., 1.)) * .125 + (t(-2., 0.) + t(2., 0.) + t(0., -2.) + t(0., 2.)) * .0625 + (t(-2., -2.) + t(2., -2.) + t(-2., 2.) + t(2., 2.)) * .03125;
  if (uFirst > .5) { float l = max(c.r, max(c.g, c.b)); c *= .10 + smoothstep(.80, 1.7, l); } gl_FragColor = vec4(c, 1.); }`;
const UP = `varying vec2 vUv; uniform sampler2D tMap, tBase; uniform vec2 uPx; uniform float uMix; vec3 t(float x, float y){ return texture2D(tMap, vUv + uPx * vec2(x, y)).rgb; }
void main(){ vec3 c = t(0., 0.) * 4. + (t(-1., 0.) + t(1., 0.) + t(0., -1.) + t(0., 1.)) * 2. + t(-1., -1.) + t(1., -1.) + t(-1., 1.) + t(1., 1.); gl_FragColor = vec4(mix(texture2D(tBase, vUv).rgb, c / 16., uMix), 1.); }`;
// Far things go soft. A = how soft; the sharp foreground never bleeds into the blur.
const BLUR = `varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uPx, uFocus; ${DEPTH}
float soft(float z){ return smoothstep(uFocus.x, uFocus.y, z); }
void main(){ float z = metres(vUv), k = soft(z); vec3 c = min(texture2D(tMap, vUv).rgb, vec3(4.)); float w = 1.; if (k > .01) for (int i = 0; i < 18; i++) { float a = float(i) * 2.39996, r = sqrt((float(i) + .5) / 18.); vec2 p = vUv + vec2(cos(a), sin(a)) * r * k * uPx; float q = soft(metres(p)); q = q < k * .6 ? q * q : 1.; q += .001; c += min(texture2D(tMap, p).rgb, vec3(4.)) * q; w += q; } gl_FragColor = vec4(c / w, k); }`;
const FINAL = `varying vec2 vUv; uniform sampler2D tMap, tGlow, tShade, tSoft; uniform vec3 uTint; uniform float uFade;
vec3 neutral(vec3 c){ float x = min(c.r, min(c.g, c.b)), o = x < .08 ? x - 6.25 * x * x : .04; c -= o; float p = max(c.r, max(c.g, c.b)), s = .76 - .04; if (p < s) return c; float d = 1. - s, n = 1. - d * d / (p + d - s); c *= n / p; float g = 1. - 1. / (.15 * (p - n) + 1.); return mix(c, vec3(n), g); }
void main(){ vec3 c = texture2D(tMap, vUv).rgb;
#ifdef FULL
  vec4 b = texture2D(tSoft, vUv); float open = texture2D(tShade, vUv).r; c = mix(c, b.rgb, smoothstep(.02, .30, b.a)); c *= mix(vec3(.42, .38, .56), vec3(1.), open);
#endif
  vec3 g = texture2D(tGlow, vUv).rgb; c = c * .965 + g * .30;
  c = neutral(c * uTint); float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, 1.07); c = mix(c, c * c * (3. - 2. * c), .10); c += vec3(.010, .004, .018) * (1. - l) * (1. - l);
  vec2 v = vUv - .5; c *= 1. - dot(v, v) * .20; c = pow(max(c, 0.), vec3(1. / 2.2)) ;
  c += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.; gl_FragColor = vec4(c, 1.); }`;

export class Post {
  constructor(renderer, full) {
    this.r = renderer; this.full = full; this.scene = new THREE.Scene(); this.cam = new THREE.Camera(); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
    this.quad = new THREE.Mesh(g); this.quad.frustumCulled = false; this.scene.add(this.quad); this.focus = [16, 62]; this.w = this.h = 0; const clip = un(new THREE.Vector2()), depth = un(null);
    this.m = { ao: pass(AO, { tDepth: depth, uClip: clip, uTan: un(new THREE.Vector2()), uPx: un(new THREE.Vector2()) }), smooth: pass(SMOOTH, { tMap: un(null), uDir: un(new THREE.Vector2()) }), down: pass(DOWN, { tMap: un(null), uPx: un(new THREE.Vector2()), uFirst: un(0) }), up: pass(UP, { tMap: un(null), tBase: un(null), uPx: un(new THREE.Vector2()), uMix: un(.6) }),
      blur: pass(BLUR, { tMap: un(null), tDepth: depth, uClip: clip, uPx: un(new THREE.Vector2()), uFocus: un(new THREE.Vector2()) }), final: pass(FINAL, { tMap: un(null), tGlow: un(null), tShade: un(null), tSoft: un(null), uTint: un(new THREE.Color(1, 1, 1)), uFade: un(0) }, full ? { FULL: 1 } : {}) };
  }
  size(w, h) {
    if (w === this.w && h === this.h) return; this.w = w; this.h = h; for (const t of this.all || []) t.dispose(); this.main?.depthTexture?.dispose();
    const make = (a, b, opt) => new THREE.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...opt }), half = [w / 2, h / 2];
    this.main = make(w, h, { samples: 4, depthBuffer: true, ...(this.full ? { depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) } : { resolveDepthBuffer: false }) }); this.downs = []; this.ups = [];
    for (let i = 0, k = this.full ? 2 : 4; i < (this.full ? 5 : 4); i++, k *= 2) { this.downs.push(make(w / k, h / k)); this.ups.push(make(w / k, h / k)); }
    this.all = [this.main, ...this.downs, ...this.ups]; if (this.full) { this.shade = make(...half); this.shade2 = make(...half); this.soft = make(...half); this.all.push(this.shade, this.shade2, this.soft); }
  }
  plain() {      // from now on without the soft corners and the soft distance
    this.full = false; delete this.m.final.defines.FULL; this.m.final.needsUpdate = true; this.shade = this.shade2 = this.soft = null; const [w, h] = [this.w, this.h]; this.w = 0; this.size(w, h);
  }
  draw(material, target, set) { for (const [k, v] of Object.entries(set)) { const u = material.uniforms[k]; if (v?.length === 2) u.value.set(...v); else u.value = v; } this.quad.material = material; this.r.setRenderTarget(target); this.r.render(this.scene, this.cam); }
  render(scene, camera) {
    const r = this.r, m = this.m, auto = r.info.autoReset; r.setRenderTarget(this.main); r.render(scene, camera); r.info.autoReset = false; const map = this.main.texture;
    let src = map, px = [1 / this.w, 1 / this.h]; this.downs.forEach((t, i) => { this.draw(m.down, t, { tMap: src, uPx: this.full || i ? px : [px[0] * 1.6, px[1] * 1.6], uFirst: i ? 0 : 1 }); src = t.texture; px = [1 / t.width, 1 / t.height]; });
    let top = this.downs.at(-1); for (let i = this.downs.length - 2; i >= 0; i--) { this.draw(m.up, this.ups[i], { tMap: top.texture, tBase: this.downs[i].texture, uPx: [1 / top.width, 1 / top.height], uMix: .62 }); top = this.ups[i]; }
    if (this.full) {
      const tan = Math.tan(camera.fov * Math.PI / 360), d = this.main.depthTexture; m.ao.uniforms.uClip.value.set(camera.near, camera.far); m.ao.uniforms.tDepth.value = d; const h = [1 / this.shade.width, 1 / this.shade.height];
      this.draw(m.ao, this.shade, { uTan: [tan * camera.aspect, tan], uPx: h }); this.draw(m.smooth, this.shade2, { tMap: this.shade.texture, uDir: [h[0], 0] }); this.draw(m.smooth, this.shade, { tMap: this.shade2.texture, uDir: [0, h[1]] });
      const R = .0052; this.draw(m.blur, this.soft, { tMap: map, uPx: [R / camera.aspect, R], uFocus: this.focus });
    }
    this.draw(m.final, null, { tMap: map, tGlow: top.texture, tShade: this.shade?.texture || null, tSoft: this.soft?.texture || null }); r.info.autoReset = auto;
  }
}
