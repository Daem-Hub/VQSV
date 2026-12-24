// Hiệu ứng: hạt, tia sét, vòng sóng, lửa hắc ám, rung và loé màn hình. Tất cả vẽ bằng công thức, không dùng ảnh.
import { U, THREE, softDot } from "./engine.js";

const N = 1400, C = new THREE.Color(), A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), S = new THREE.Vector3();
const rnd = (a = 1, b = -a) => b + Math.random() * (a - b);

export class Fx {
  constructor(scene, calm) {
    this.scene = scene; this.calm = calm; this.i = 0; this.things = new Set(); this.fires = []; this.shakeK = 0;
    this.p = Array.from({ length: N }, () => ({ life: 0 }));
    const g = this.g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute("look", new THREE.BufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage));   // rgb, size
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uPx: { value: 600 } },
      vertexShader: `attribute vec4 look; uniform float uPx; varying vec3 vC; void main(){ vC = look.rgb; vec4 mv = viewMatrix * vec4(position, 1.); gl_PointSize = min(look.a * uPx / max(-mv.z, .1), 220.); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = pow(max(1. - d, 0.), 1.5); gl_FragColor = vec4(vC * a * 1.15, a * .70 * max(vC.r, max(vC.g, vC.b))); }` }));
    this.points.frustumCulled = false; this.points.renderOrder = 6; scene.add(this.points);
    this.flashLight = new THREE.PointLight("#bfe8ff", 0, 26, 1.4); scene.add(this.flashLight); this.flashK = 0;
  }
  spark(x, y, z, vx, vy, vz, color, size, life, { drag = 1.5, fall = 0, grow = 0 } = {}) {
    const p = this.p[this.i = (this.i + 1) % N]; C.set(color);
    Object.assign(p, { x, y, z, vx, vy, vz, r: C.r, g: C.g, b: C.b, size, life, max: life, drag, fall, grow });
  }
  burst(pos, color, n = 26, speed = 4, size = .22, opt = {}) {
    for (let i = 0; i < n; i++) { D.set(rnd(), rnd(1, -.4), rnd()).normalize().multiplyScalar(speed * rnd(1.2, .3)); this.spark(pos.x, pos.y, pos.z, D.x, D.y, D.z, color, size * rnd(1.3, .5), rnd(.75, .3), opt); }
  }
  gather(pos, color, r = 1.6, n = 3) {      // motes drawn into a point (charging)
    for (let i = 0; i < n; i++) { D.set(rnd(), rnd(), rnd()).normalize().multiplyScalar(r); this.spark(pos.x + D.x, pos.y + D.y, pos.z + D.z, -D.x * 2.2, -D.y * 2.2, -D.z * 2.2, color, .16, .42, { drag: 0 }); }
  }
  dust(pos, n = 5) { for (let i = 0; i < n; i++) this.spark(pos.x + rnd(.15), pos.y + .06, pos.z + rnd(.15), rnd(.7), rnd(.6, .2), rnd(.7), "#b8a684", rnd(.42, .2), .55, { drag: 3, grow: .6 }); }
  add(mesh, life, step) { this.scene.add(mesh); const t = { mesh, life, max: life, step }; this.things.add(t); return t; }
  drop(t) { this.scene.remove(t.mesh); t.mesh.geometry?.dispose?.(); t.mesh.material?.dispose?.(); this.things.delete(t); }

  bolt(from, to, { color = "#9fe6ff", width = .09, life = .32, jag = .35, forks = 2, camera } = {}) {
    const seg = 16, geo = new THREE.BufferGeometry(), rows = 1 + forks, pos = new Float32Array(rows * (seg + 1) * 6), idx = [];
    for (let r = 0; r < rows; r++) for (let i = 0; i < seg; i++) { const k = r * (seg + 1) * 2 + i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.5).lerp(new THREE.Color("#fff"), .45), transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 7;
    const a = from.clone(), b = to.clone(), len = a.distanceTo(b); let hold = 0;
    const draw = () => {
      let o = 0;
      for (let r = 0; r < rows; r++) {
        const s = r ? rnd(.6, .15) : 0, start = A.lerpVectors(a, b, s).clone(), end = r ? B.lerpVectors(a, b, Math.min(1, s + .35)).add(D.set(rnd(), rnd(), rnd()).multiplyScalar(len * .16)).clone() : b, w = width * (r ? .45 : 1);
        D.subVectors(end, start); S.subVectors(this.camera.position, start).cross(D).normalize();
        for (let i = 0; i <= seg; i++) {
          const t = i / seg, env = Math.sin(Math.PI * t) * jag * (r ? .5 : 1), x = start.x + D.x * t + rnd(env), y = start.y + D.y * t + rnd(env), z = start.z + D.z * t + rnd(env), q = w * (1 - .55 * t);
          pos[o++] = x - S.x * q; pos[o++] = y - S.y * q; pos[o++] = z - S.z * q; pos[o++] = x + S.x * q; pos[o++] = y + S.y * q; pos[o++] = z + S.z * q;
        }
      }
      geo.attributes.position.needsUpdate = true;
    };
    draw();
    return this.add(mesh, life, (t, dt) => { if ((hold += dt) > .045) { hold = 0; draw(); } mat.opacity = Math.min(1, t.life / t.max * 1.8); });
  }
  sky(to, color = "#c8f2ff", width = .2) { const from = to.clone().add(new THREE.Vector3(rnd(2), 17, rnd(2))); this.bolt(from, to, { color, width, life: .42, jag: 1.1, forks: 4 }); this.light(to, color, 60); }
  light(pos, color, power) { this.flashLight.position.copy(pos).y += .8; this.flashLight.color.set(color); this.flashK = power; }
  ring(pos, color, size = 3, life = .55) {
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.1), transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(.82, 1, 56).rotateX(-Math.PI / 2), mat); mesh.position.copy(pos); mesh.renderOrder = 6;
    this.add(mesh, life, t => { const k = 1 - t.life / t.max; mesh.scale.setScalar(.15 + size * (1 - (1 - k) ** 3)); mat.opacity = (1 - k) * .9; });
  }
  claw(pos, yaw, color = "#ffffff", size = 1) {      // three curved marks
    for (let i = -1; i <= 1; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.2), transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, fog: false });
      const mesh = new THREE.Mesh(new THREE.RingGeometry(.86 * size, .93 * size, 24, 1, -.9, 1.8), mat);
      mesh.position.copy(pos).add(D.set(Math.cos(yaw) * i * .16 * size, i * .12 * size, -Math.sin(yaw) * i * .16 * size)); mesh.rotation.set(0, yaw, .8); mesh.renderOrder = 8; mesh.translateX(-.75 * size);
      this.add(mesh, .28, t => { const k = 1 - t.life / t.max; mat.opacity = 1 - k; mesh.scale.set(1 + k * .3, .3 + Math.min(1, k * 3) * .7, 1); });
    }
  }
  dome(pos, color = "#7fdcff", r = .75, life = .9) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .3, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, wireframe: true });
    const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), mat); mesh.position.copy(pos);
    this.add(mesh, life, (t, dt) => { mesh.rotation.y += dt * 1.4; mat.opacity = .38 * Math.min(1, t.life / t.max * 3); });
  }
  // Dark fire: a flame that turns to the camera, black-violet inside with a burning edge, and sparks.
  fire(pos, size = 1) {
    const mat = this.flame ||= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: U.uTime },
      vertexShader: `varying vec2 vUv; varying float vSeed; void main() { vUv = uv; vec4 o = modelMatrix * vec4(0., 0., 0., 1.); vSeed = o.x * 3.1 + o.z * 1.7; vec2 s = vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz));
        vec3 side = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0])); vec3 w = o.xyz + side * position.x * s.x + vec3(0., position.y * s.y, 0.); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
      fragmentShader: `varying vec2 vUv; varying float vSeed; uniform float uTime; float h(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1.)), f.x), f.y); }
        void main() { float t = uTime * 1.7 + vSeed; vec2 p = vec2(vUv.x * 2. - 1., vUv.y); p.x += (n(vec2(p.x * 1.5 + vSeed, p.y * 2.2 - t)) - .5) * 1.1 * p.y; float tongues = .55 + .75 * n(vec2(p.x * 2.8 + vSeed * 2., t * .8)); float w = .80 * pow(max(0., 1. - p.y / tongues), .62) * smoothstep(-.05, .16, p.y) * smoothstep(1., .72, p.y) - .10 * smoothstep(.7, 1., p.y);
          float d = w - abs(p.x) + (n(vec2(p.x * 5., p.y * 5. - t * 2.4)) - .5) * .30; if (d < .0) discard; float edge = 1. - smoothstep(.0, .26, d); vec3 c = mix(vec3(.05, .01, .10), vec3(.36, .06, .85), smoothstep(.50, .16, d)); c = mix(c, vec3(1.9, .32, .42), edge * edge); gl_FragColor = vec4(c, smoothstep(.0, .06, d) * .94); }` });
    const mesh = new THREE.Mesh(this.sheet ||= new THREE.PlaneGeometry(1, 1).translate(0, .5, 0), mat); mesh.position.copy(pos); mesh.scale.set(1.05 * size, 1.5 * size, 1); mesh.frustumCulled = false; this.scene.add(mesh);
    const f = { pos: pos.clone(), size, on: 1, mesh }; this.fires.push(f); return f;
  }
  // A little heart that floats up and pops.
  heart(x, y, z) {
    if (!this.heartMap) { const c = document.createElement("canvas"); c.width = c.height = 96; const g = c.getContext("2d"), path = () => { g.beginPath(); g.moveTo(48, 82); g.bezierCurveTo(8, 54, 6, 16, 28, 14); g.bezierCurveTo(40, 13, 47, 22, 48, 30); g.bezierCurveTo(49, 22, 56, 13, 68, 14); g.bezierCurveTo(90, 16, 88, 54, 48, 82); }; g.lineJoin = "round"; path(); g.lineWidth = 12; g.strokeStyle = "#fff"; g.stroke(); g.fillStyle = "#ff6f91"; g.fill(); g.fillStyle = "rgba(255,255,255,.75)"; g.beginPath(); g.ellipse(32, 31, 7, 10, .6, 0, 7); g.fill(); this.heartMap = new THREE.CanvasTexture(c); this.heartMap.colorSpace = THREE.SRGBColorSpace; }
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.heartMap, transparent: true, depthWrite: false, fog: false, toneMapped: false })), k = rnd(.24, .13), w = Math.random() * 6; s.position.set(x + rnd(.22), y, z + rnd(.22)); s.renderOrder = 7;
    this.add(s, 1.5, (t, dt) => { const a = 1 - t.life / t.max; s.position.y += dt * .55; s.position.x += Math.sin(a * 9 + w) * dt * .14; s.scale.setScalar(k * Math.min(1, a * 7) * (1 + .12 * Math.sin(a * 22))); s.material.opacity = Math.min(1, t.life * 3); });
  }
  douse(f) { f.on = 0; this.scene.remove(f.mesh); const i = this.fires.indexOf(f); if (i >= 0) this.fires.splice(i, 1); }
  shake(k) { if (!this.calm) this.shakeK = Math.max(this.shakeK, k); }

  update(dt, camera, px) {
    this.camera = camera; this.points.material.uniforms.uPx.value = px;
    for (const f of this.fires) if (f.on && Math.random() < dt * 46) {
      const dark = Math.random() < .45; this.spark(f.pos.x + rnd(.34) * f.size, f.pos.y + rnd(.2, 0), f.pos.z + rnd(.34) * f.size, rnd(.22), rnd(2.0, .9) * f.size, rnd(.22), dark ? "#6a1cff" : Math.random() < .4 ? "#ff9a4a" : "#ff2f3f", rnd(.75, .35) * f.size, rnd(.95, .5), { drag: .4, grow: -.4 });
    }
    const P = this.g.attributes.position.array, L = this.g.attributes.look.array;
    for (let i = 0; i < N; i++) {
      const p = this.p[i];
      if (p.life <= 0) { L[i * 4 + 3] = 0; P[i * 3 + 1] = -99; continue; }
      p.life -= dt; const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy = p.vy * k - p.fall * dt; p.vz *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const a = Math.max(0, p.life / p.max), fade = Math.min(1, a * 1.8);
      P[i * 3] = p.x; P[i * 3 + 1] = p.y; P[i * 3 + 2] = p.z; L[i * 4] = p.r * fade; L[i * 4 + 1] = p.g * fade; L[i * 4 + 2] = p.b * fade; L[i * 4 + 3] = p.size * (1 + p.grow * (1 - a));
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.look.needsUpdate = true;
    for (const t of [...this.things]) { t.life -= dt; if (t.life <= 0) this.drop(t); else t.step?.(t, dt); }
    this.flashK *= Math.exp(-7 * dt); this.flashLight.intensity = this.flashK < .05 ? 0 : this.flashK * (.8 + .4 * Math.random());
    this.shakeK *= Math.exp(-5.5 * dt);
  }
}
