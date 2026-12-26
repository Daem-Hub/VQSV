// Làng Sương Mù: nạp mô hình Blender, đặt vật theo world.json, độ cao và va chạm.
// world.json dùng trục Blender (x đông, y bắc); trong trang z = -y.
import { THREE, U, MAX_LAMPS, solidMaterial, leafMaterial, leafShadow, groundMaterial, glowMaterial, halo, makeWater, softDot } from "./engine.js";
import { groundMap, heightMap } from "./paint.js";
import { shingle, dress, Lawn } from "./foliage.js";

const RAD = Math.PI / 180, CELL = 3;
export const heading = deg => deg * RAD;

// Quantised, interleaved attributes -> plain floats with the node's own transform applied.
// Thin leaves near the ground take most of their light from above, whichever way they face.
function soften(g) { const n = g.attributes.normal, v = new THREE.Vector3(); for (let i = 0; i < n.count; i++) { v.fromBufferAttribute(n, i); if (v.y < 0) v.negate(); v.multiplyScalar(.55); v.y += .75; v.normalize(); n.setXYZ(i, v.x, v.y, v.z); } }
function bake(mesh, root) {
  mesh.updateWorldMatrix(true, false); root.updateWorldMatrix(true, false);
  const m = new THREE.Matrix4().copy(root.matrixWorld).invert().multiply(mesh.matrixWorld), n = new THREE.Matrix3().getNormalMatrix(m);
  const src = mesh.geometry, count = src.attributes.position.count, v = new THREE.Vector3();
  const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), col = new Float32Array(count * 4).fill(1), c = src.attributes.color;
  for (let i = 0; i < count; i++) {
    v.fromBufferAttribute(src.attributes.position, i).applyMatrix4(m).toArray(pos, i * 3);
    v.fromBufferAttribute(src.attributes.normal, i).applyMatrix3(n).normalize().toArray(nor, i * 3);
    if (c) { col[i * 4] = c.getX(i); col[i * 4 + 1] = c.getY(i); col[i * 4 + 2] = c.getZ(i); if (c.itemSize > 3) col[i * 4 + 3] = c.getW(i); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.BufferAttribute(col, 4));
  g.setIndex(src.index ? new THREE.BufferAttribute(count > 65535 ? new Uint32Array(src.index.array) : new Uint16Array(src.index.array), 1) : null);
  return g;
}

export class World {
  constructor(scene, data, gltf, terrain, quality) {
    this.scene = scene; this.data = data; this.group = new THREE.Group(); scene.add(this.group);
    const g = data.grid;
    this.h = Float32Array.from(data.height_cm, v => v / 100);
    this.mask = new Uint8Array(g.nx * g.ny);
    let at = 0, wall = 0;
    for (const n of data.blocked) { this.mask.fill(wall, at, at + n); at += n; wall ^= 1; }
    this.buckets = new Map(); this.movers = new Set();
    for (const [x, y, r] of data.circles) this.solid({ x, z: -y, r });
    for (const [x, y, hw, hd, t] of data.boxes) this.solid({ x, z: -y, hw, hd, c: Math.cos(t * RAD), s: Math.sin(t * RAD), r: Math.hypot(hw, hd) });
    this.mat = {
      solid: solidMaterial(), glow: glowMaterial(1.8, true), tree: leafMaterial(.0022), bush: leafMaterial(.05), ivy: leafMaterial(0), leaf: leafMaterial(.55), ground: groundMaterial(),
      dim: glowMaterial(.85, true),
    };
    this.shadowOf = new Map([[this.mat.tree, leafShadow(.0022)], [this.mat.bush, leafShadow(.05)]]);
    const land = this.map = groundMap(data), rise = heightMap(data); U.uGround.value = land.texture; U.uGroundBox.value.copy(land.box); U.uHeight.value = rise.texture; U.uHeightBox.value.copy(rise.box);
    // models by name
    this.models = new Map();
    const names = new Map([...gltf.parser.associations].filter(([o, a]) => a.nodes != null && o.isObject3D).map(([o, a]) => [gltf.parser.json.nodes[a.nodes].name, o]));
    for (const [name, node] of names) {
      const parts = [];
      node.traverse(o => { if (o.isMesh) parts.push({ geometry: bake(o, gltf.scene), glow: o.material.name === "glow" }); });
      const how = dress(name, quality.level ?? 2); if (how) for (const p of parts) if (!p.glow) p.geometry = shingle(p.geometry, how);
      if (/^(tuft|flower|reeds)/.test(name)) for (const p of parts) soften(p.geometry);
      if (parts.length) this.models.set(name, parts);
    }
    terrain.scene.traverse(o => {
      if (!o.isMesh) return;
      const mesh = new THREE.Mesh(bake(o, terrain.scene), this.mat.ground);
      mesh.receiveShadow = true; this.group.add(mesh); this.land = mesh;
    });
    this.place(quality);
    this.group.add(this.water = makeWater(data.water, g, this.h));
    this.lights();
    this.air();
  }

  matFor(name, glow) {
    if (glow) return name === "mushrooms" ? this.mat.dim : this.mat.glow;
    if (/^(pine|oak)/.test(name)) return this.mat.tree;
    if (/^bush/.test(name)) return this.mat.bush;
    if (/^house/.test(name)) return this.mat.ivy;
    if (/^(tuft|flower|reeds)/.test(name)) return this.mat.leaf;
    return this.mat.solid;
  }

  place(quality) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3();
    const put = (name, list, cell, cast, far, from) => {
      const groups = new Map();
      for (const it of list) { const k = `${Math.floor(it.x / cell)},${Math.floor(it.z / cell)}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(it); }
      for (const items of groups.values()) for (const part of this.models.get(name)) {
        const mesh = new THREE.InstancedMesh(part.geometry, this.matFor(name, part.glow), items.length);
        items.forEach((it, i) => mesh.setMatrixAt(i, m.compose(p.set(it.x, it.y, it.z), q.setFromAxisAngle(up, it.t), s.setScalar(it.s))));
        mesh.computeBoundingSphere(); mesh.castShadow = cast && !part.glow; mesh.receiveShadow = !part.glow; if (this.shadowOf.has(mesh.material)) mesh.customDepthMaterial = this.shadowOf.get(mesh.material);
        if (part.geometry.userData.shade) { mesh.onBeforeShadow = (a, b, c, d, g) => g.setDrawRange(0, g.userData.shade); mesh.onAfterShadow = (a, b, c, d, g) => g.setDrawRange(0, Infinity); }
        mesh.userData = { far, from, name, at: { center: new THREE.Vector3(items.reduce((a, b) => a + b.x, 0) / items.length, 0, items.reduce((a, b) => a + b.z, 0) / items.length), radius: mesh.boundingSphere.radius } }; this.group.add(mesh); this.chunks.push(mesh);
      }
    };
    this.chunks = []; this.lit = 0;      // lit: how strongly the lamps burn, 0 by day
    const full = (quality.level ?? 2) > 1, near = full ? 21 : 14, tiny = full ? 32 : 22;      // metres: where the plain pines take over, where the small things stop
    for (const [name, list] of Object.entries(this.data.props)) {
      const small = /^(tuft|flower|mushrooms|rock_c|reeds|slab)/.test(name);
      put(name, list.map(([x, y, t, s, z]) => ({ x, y: z, z: -y, t: t * RAD, s })), small ? 14 : /^(pine|oak|bush|rock)/.test(name) ? 20 : 400, !/^(tuft|flower|slab|reeds|cellar$)/.test(name), small ? tiny : /^pine/.test(name) ? near : 0);
      if (/^pine/.test(name)) put(name + "_far", list.map(([x, y, t, s, z]) => ({ x, y: z, z: -y, t: t * RAD, s })), 20, false, 0, near);
    }
    this.lawn = new Lawn(this.group, quality.level ?? 2);
  }

  model(name, { toon } = {}) {      // a free copy of a prop, for things that move
    const g = new THREE.Group();
    for (const part of this.models.get(name)) {
      const mesh = new THREE.Mesh(part.geometry, part.glow ? this.mat.glow : toon || this.mat.solid);
      mesh.castShadow = !part.glow; mesh.receiveShadow = true; g.add(mesh);
    }
    return g;
  }

  lights() {
    const lamps = [], front = (x, y, t, dx, dy) => { const c = Math.cos(t * RAD), s = Math.sin(t * RAD); return [x + dx * c - dy * s, y + dx * s + dy * c]; };
    for (const [x, y, t] of this.data.props.lamp) { const [a, b] = front(x, y, t, 0, -.42); lamps.push([a, b, 2.02, 1]); }
    for (const [, x, y, t, w, d] of this.data.houses) { const [a, b] = front(x, y, t, -w * .2 + .86, -d / 2 - .34); lamps.push([a, b, 1.94, .62]); }
    for (const [x, y] of this.data.props.brazier) lamps.push([x, y, 1.0, .9]);
    for (const [x, y, t] of this.data.props.gate) for (const s of [-1, 1]) { const [a, b] = front(x, y, t, s * 1.55, -.32); lamps.push([a, b, 2.75, .45]); }
    this.lamps = lamps.map(([x, y, dy, k]) => {
      const pos = new THREE.Vector3(x, this.ground(x, -y) + dy, -y), h = halo("#ffc070", 1.5 + k, .55);
      h.position.copy(pos); this.group.add(h);
      return { pos, k, h, seed: x * 3.1 + y };
    });
  }

  air() {
    // fireflies, and slow sheets of mist
    const n = 130, pos = new Float32Array(n * 3), seed = new Float32Array(n);
    for (let i = 0; i < n; i++) { const a = i * 2.399, r = 5 + 17 * ((i * 37) % 101) / 101, south = i % 2; const x = Math.cos(a) * r, z = south ? 45 + Math.sin(a) * r * .55 : Math.sin(a) * r; pos.set([x, this.ground(x, z) + .5 + (i % 7) * .22, z], i * 3); seed[i] = i * 1.7; }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("seed", new THREE.BufferAttribute(seed, 1));
    this.flies = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uFly: U.uFly, uFlyI: U.uFlyI, uPx: { value: 1 } },
      vertexShader: `attribute float seed; uniform float uTime, uPx; varying float vA; void main(){ vec3 p = position; p += vec3(sin(uTime * .5 + seed), sin(uTime * .9 + seed * 2.) * .5, cos(uTime * .4 + seed * 1.3)) * .9;
        vec4 mv = viewMatrix * vec4(p, 1.); vA = pow(.5 + .5 * sin(uTime * 1.1 + seed * 5.), 2.); gl_PointSize = uPx * 26. / -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying float vA; uniform float uFlyI; uniform vec3 uFly; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = pow(max(1. - d, 0.), 2.2) * vA; gl_FragColor = vec4(uFly * a * uFlyI, a); }` }));
    this.flies.frustumCulled = false; this.group.add(this.flies);
    this.sheets = [];
    for (let i = 0; i < 16; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: "#7f9cc8", transparent: true, opacity: .05, depthWrite: false, fog: false }));
      const a = i * 2.4, r = 9 + (i * 5 % 17); s.userData = { x: Math.cos(a) * r + (i % 3 === 0 ? 24 : 0), z: Math.sin(a) * r + (i % 3 === 1 ? 26 : 0), p: i * 1.9 };
      s.scale.set(15, 3.4, 1); this.sheets.push(s); this.group.add(s);
    }
  }

  // ---- ground
  cell(x, z) { const g = this.data.grid; return [(x - g.x0) / g.step, (-z - g.y0) / g.step]; }
  terrainY(x, z) {
    const g = this.data.grid; let [u, v] = this.cell(x, z);
    u = Math.min(Math.max(u, 0), g.nx - 1.001); v = Math.min(Math.max(v, 0), g.ny - 1.001);
    const i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * g.nx + i, h = this.h;
    return (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + g.nx] * (1 - a) + h[k + g.nx + 1] * a) * b;
  }
  onBridge(x, z) { return Math.abs(x) < 1.3 && Math.abs(z - 30) < 4.85; }
  ground(x, z) {
    const y = this.terrainY(x, z);
    if (!this.onBridge(x, z)) return y;
    return Math.max(y, .15 + .62 * Math.sin(Math.PI * (z - 30 + 4.8) / 9.6) ** .8 || 0);
  }
  blocked(x, z) {
    const g = this.data.grid, [u, v] = this.cell(x, z), i = Math.round(u), j = Math.round(v);
    if (i < 0 || j < 0 || i >= g.nx || j >= g.ny) return true;
    if (this.onBridge(x, z)) return Math.abs(x) > 1.0;
    return !!this.mask[j * g.nx + i];
  }
  solid(o) {
    for (let i = Math.floor((o.x - o.r - 1) / CELL); i <= Math.floor((o.x + o.r + 1) / CELL); i++) for (let j = Math.floor((o.z - o.r - 1) / CELL); j <= Math.floor((o.z + o.r + 1) / CELL); j++) {
      const k = i + "," + j; if (!this.buckets.has(k)) this.buckets.set(k, []); this.buckets.get(k).push(o);
    }
    return o;
  }
  // Moves a circle of radius r, sliding along whatever is in the way. p is changed in place.
  slide(p, dx, dz, r, self) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .12));
    for (let k = 0; k < n; k++) {
      const ox = p.x, oz = p.z;
      p.x += dx / n; p.z += dz / n;
      if (this.blocked(p.x, p.z)) { if (!this.blocked(p.x, oz)) p.z = oz; else if (!this.blocked(ox, p.z)) p.x = ox; else { p.x = ox; p.z = oz; } }
      for (const o of this.buckets.get(Math.floor(p.x / CELL) + "," + Math.floor(p.z / CELL)) || []) this.push(p, o, r);
      for (const o of this.movers) if (o !== self) this.push(p, o, r);
      if (this.blocked(p.x, p.z)) { p.x = ox; p.z = oz; }
    }
    return p;
  }
  push(p, o, r) {
    const dx = p.x - o.x, dz = p.z - o.z;
    if (o.hw == null) {
      const d = Math.hypot(dx, dz), m = o.r + r;
      if (d < m) { const k = d > 1e-4 ? m / d : 0; p.x = o.x + (k ? dx * k : m); p.z = o.z + dz * k; }
      return;
    }
    // box turned by t (Blender) -> local axes
    let u = dx * o.c - dz * o.s, v = -dx * o.s - dz * o.c;
    const cu = Math.min(Math.max(u, -o.hw), o.hw), cv = Math.min(Math.max(v, -o.hd), o.hd), du = u - cu, dv = v - cv, d = Math.hypot(du, dv);
    if (d >= r) return;
    if (d > 1e-5) { u = cu + du / d * r; v = cv + dv / d * r; }
    else if (o.hw - Math.abs(u) < o.hd - Math.abs(v)) u = Math.sign(u || 1) * (o.hw + r); else v = Math.sign(v || 1) * (o.hd + r);
    p.x = o.x + u * o.c - v * o.s; p.z = o.z - u * o.s - v * o.c;
  }
  // How far the camera can go from a along direction d before a house, a hill or the palisade hides the hero.
  clear(a, d, far) {
    for (let t = .5; t < far; t += .22) {
      const x = a.x + d.x * t, y = a.y + d.y * t, z = a.z + d.z * t;
      if (y < this.terrainY(x, z) + .28) return Math.max(t - .3, .8);
      const r0 = Math.hypot(a.x, a.z), r1 = Math.hypot(x, z), W = this.data.wall;
      if (y < 3 && (r0 - W) * (r1 - W) < 0 && Math.min(Math.hypot(x - W, z), Math.hypot(x, z - W)) > 2.2) return Math.max(t - .35, .8);
      for (const o of this.buckets.get(Math.floor(x / CELL) + "," + Math.floor(z / CELL)) || []) {
        if (!(o.hw > 1.5)) continue;
        const dx = x - o.x, dz = z - o.z, u = dx * o.c - dz * o.s, v = -dx * o.s - dz * o.c, top = 2.7, over = Math.max(0, (y - top) * .75);
        const grow = y > top ? .75 - over : y > 2.2 ? .75 : .22;
        if (Math.abs(u) < o.hw + grow && Math.abs(v) < o.hd + grow && y < 5.4) return Math.max(t - .3, .8);
      }
    }
    return far;
  }

  update(t, camera, px) {
    this.lawn.update(camera);
    this.flies.material.uniforms.uPx.value = px;
    const near = this.lamps.map(l => [l, l.pos.distanceToSquared(this.focus || camera.position)]).sort((a, b) => a[1] - b[1]);
    U.uLamps.value.forEach((v, i) => {
      const l = near[i]?.[0]; if (!l) return v.set(0, -99, 0, 0);
      const flick = 1 + .07 * Math.sin(t * 9 + l.seed) + .05 * Math.sin(t * 23 + l.seed * 2);
      v.set(l.pos.x, l.pos.y, l.pos.z, 2.4 * l.k * flick * this.lit);
    });
    for (const l of this.lamps) { l.h.material.opacity = (.5 + .06 * Math.sin(t * 9 + l.seed)) * this.lit; l.h.visible = this.lit > .02; } this.mat.glow.color.setScalar(1.0 + .75 * this.lit);
    for (const s of this.sheets) { const u = s.userData, x = u.x + Math.sin(t * .05 + u.p) * 6, z = u.z + Math.cos(t * .04 + u.p) * 5; s.position.set(x, this.terrainY(x, z) + 1.0, z); s.material.color.copy(U.uFogGlow.value); s.material.opacity = U.uMist.value * .16; }
    for (const c of this.chunks) { const u = c.userData; if (!u.far && !u.from) continue; const d = u.at.center.distanceTo(camera.position), k = u.from ? 14 : u.at.radius; c.visible = u.from ? d >= u.from + k : d < u.far + (/^pine/.test(u.name) ? 14 : k); }
  }
}
