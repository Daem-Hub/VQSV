// Lá và cỏ: chùm lá phẳng phủ quanh tán cây (tán dựng trong Blender chỉ là lõi), và thảm cỏ mọc quanh chỗ máy quay đang nhìn. Số lượng, cỡ lá là chọn bằng mắt (TRIAL).
import * as THREE from "../vendor/three.js";
import { bladeMaterial } from "./engine.js";
import { seeded } from "./paint.js";

const LEAF = 8, isLeaf = a => Math.round(a * 15) === LEAF;

// Covers the leafy part of a model with sprays of leaves. Each spray is one square with a picture of leaves on it; all its corners share the soft
// normal of the crown, so that the whole tree is shaded as one round thing. cell = which picture (paint.js); hang = how much the sprays point down.
export function fluff(geometry, { every = 9, size = .4, cell = 0, hang = 0, seed = 1, out = .22, tilt = .75, least = 8, vary = .22 } = {}) {
  const P = geometry.attributes.position, N = geometry.attributes.normal, C = geometry.attributes.color, I = geometry.index, rnd = seeded(seed), tris = []; let area = 0;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), p = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Vector3();
  if (C.itemSize === 4) for (let i = 0; i < I.count; i += 3) { const [x, y, z] = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; if (!isLeaf(C.getW(x))) continue; a.fromBufferAttribute(P, x); b.fromBufferAttribute(P, y); c.fromBufferAttribute(P, z); area += b.sub(a).cross(c.sub(a)).length() / 2; tris.push([area, x, y, z]); }
  const count = tris.length ? Math.max(least, Math.round(area * every)) : 0, old = P.count, total = old + count * 4;
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), col = new Float32Array(total * 4), uv = new Float32Array(total * 2).fill(-1), index = new Uint32Array(I.count + count * 6);
  pos.set(P.array); nor.set(N.array); col.set(C.array); index.set(I.array);
  for (let k = 0; k < count; k++) {
    const at = (k + rnd()) / count * area; let lo = 0, hi = tris.length - 1; while (lo < hi) { const m = lo + hi >> 1; if (tris[m][0] < at) lo = m + 1; else hi = m; }
    const [, x, y, z] = tris[lo]; let r = rnd(), s = rnd(); if (r + s > 1) { r = 1 - r; s = 1 - s; } const t = 1 - r - s, mix = (A, o) => o.set(A.getX(x) * t + A.getX(y) * r + A.getX(z) * s, A.getY(x) * t + A.getY(y) * r + A.getY(z) * s, A.getZ(x) * t + A.getZ(y) * r + A.getZ(z) * s);
    mix(P, p); mix(N, n).normalize(); mix(C, q); const S = size * (.72 + .56 * rnd()), tone = 1 - vary / 2 + vary * rnd();
    d.copy(n).add(w.set(rnd() - .5, rnd() - .5, rnd() - .5).multiplyScalar(tilt * 2)).normalize();                       // which way the square faces
    u.set(rnd() - .5, rnd() - .5, rnd() - .5).multiplyScalar(1.4 * (1 - hang)).add(w.set(0, -hang, 0)); u.addScaledVector(d, -u.dot(d)); if (u.lengthSq() < 1e-4) u.set(d.y, d.z, d.x).cross(d); u.normalize(); w.crossVectors(d, u);
    p.addScaledVector(n, S * out);
    for (let j = 0; j < 4; j++) {
      const e = j & 1 ? 1 : -1, f = j & 2 ? 1 : -1, v = old + k * 4 + j, i3 = v * 3;
      a.copy(p).addScaledVector(w, e * S).addScaledVector(u, f * S); a.toArray(pos, i3); b.copy(n).multiplyScalar(1.5).addScaledVector(w, e * .35).addScaledVector(u, f * .35).normalize().toArray(nor, i3);
      col[v * 4] = q.x * tone; col[v * 4 + 1] = q.y * tone; col[v * 4 + 2] = q.z * tone; col[v * 4 + 3] = LEAF / 15;
      uv[v * 2] = ((cell & 1) + (e * .985 + 1) / 2) / 2; uv[v * 2 + 1] = ((cell >> 1) + (f * .985 + 1) / 2) / 2;
    }
    index.set([0, 1, 2, 1, 3, 2].map(j => old + k * 4 + j), I.count + k * 6);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 4)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(total > 65535 ? index : new Uint16Array(index), 1)); return g;
}

// How each plant is dressed. near / far: the far copies use fewer, bigger sprays.
export function dress(name) {
  if (/^pine.*far$/.test(name)) return { every: 2.6, size: .62, cell: 1, hang: .75, out: .10, tilt: .40, seed: 3 };
  if (/^pine/.test(name)) return { every: 8.5, size: .37, cell: 1, hang: .75, out: .14, tilt: .42, seed: 3 };
  if (/^oak_b/.test(name)) return { every: 9, size: .34, cell: 2, out: .20, seed: 5, vary: .16 };
  if (/^oak/.test(name)) return { every: 8, size: .38, cell: 0, out: .20, seed: 4 };
  if (/^bush/.test(name)) return { every: 42, size: .17, cell: 0, out: .22, seed: 6 };
  if (/^house/.test(name)) return { every: 95, size: .115, cell: 3, out: .22, seed: 7, tilt: .5 };
  return null;
}

// A square of lawn that travels with the view. Every blade has a fixed place in the world: the square only decides which ones are drawn.
class Patch {
  constructor(scene, count, side, blade, rows) {
    const g = new THREE.InstancedBufferGeometry(), pos = [], idx = []; rows.forEach((t, i) => { pos.push(-1, t, 0, 1, t, 0); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } }); pos.push(0, 1, 0); const k = rows.length * 2; idx.push(k - 2, k - 1, k);
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(pos.length).fill(0), 3)); g.setIndex(idx);
    const seed = new Float32Array(count * 4), rnd = seeded(count); let x = 0, y = 0;      // evenly strewn: a low-discrepancy sequence plus a little chance
    for (let i = 0; i < count; i++) { x = (x + .7548776662466927) % 1; y = (y + .5698402909980532) % 1; const j = .7 / Math.sqrt(count); seed.set([(x + (rnd() - .5) * j + 1) % 1, (y + (rnd() - .5) * j + 1) % 1, rnd(), rnd()], i * 4); }
    g.setAttribute("seed", new THREE.InstancedBufferAttribute(seed, 4)); g.instanceCount = this.count = count;
    const m = this.material = bladeMaterial(), base = m.onBeforeCompile; this.patch = { value: new THREE.Vector4(0, 0, side, 0) }; this.hole = { value: new THREE.Vector3() }; const own = { uPatch: this.patch, uHole: this.hole, uBlade: { value: new THREE.Vector4(blade[0], blade[1], 0, 0) } };
    m.onBeforeCompile = s => { base(s); Object.assign(s.uniforms, own); };
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.side = side; scene.add(this.mesh);
  }
}
export class Lawn {
  constructor(scene, level) {      // level: 0 light .. 2 full
    const near = [0, 15000, 30000][level] || 5000, wide = [5000, 9000, 22000][level] ?? 5000;
    this.parts = [near && level ? new Patch(scene, near, level > 1 ? 15 : 11, [.19, .021], level > 1 ? [0, .38, .74] : [0, .52]) : null, new Patch(scene, wide, level > 1 ? 44 : level ? 30 : 20, [.22, level > 1 ? .040 : .046], [0, .55])].filter(Boolean);
    this.ahead = new THREE.Vector3();
  }
  set share(k) { for (const p of this.parts) p.mesh.geometry.instanceCount = Math.round(p.count * k); }
  update(camera) {      // most of each square lies in front of the camera; the wide one leaves room for the dense one
    camera.getWorldDirection(this.ahead); this.ahead.y = 0; this.ahead.normalize();
    for (const p of this.parts) { p.patch.value.x = camera.position.x + this.ahead.x * p.side * .40; p.patch.value.y = camera.position.z + this.ahead.z * p.side * .40; }
    if (this.parts.length > 1) { const [n, w] = this.parts; w.hole.value.set(n.patch.value.x, n.patch.value.y, n.side / 2); }
  }
}
