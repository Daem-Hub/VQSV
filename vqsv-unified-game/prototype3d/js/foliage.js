// Lá và cỏ: chùm lá phẳng phủ quanh tán cây (tán dựng trong Blender chỉ là lõi), và thảm cỏ mọc quanh chỗ máy quay đang nhìn. Số lượng, cỡ lá là chọn bằng mắt (TRIAL).
import * as THREE from "../vendor/three.js";
import { bladeMaterial } from "./engine.js";
import { seeded } from "./paint.js";

const LEAF = 8, isLeaf = a => Math.round(a * 15) === LEAF;

// Lays thick, rounded leaves over the leafy part of a model, like shingles: evenly spread, tips pointing down and away, each one in the light at
// its tip and in the shade of the leaf above at its root. every = leaves per square metre, size = length, broad = width / length, round = how blunt.
export function shingle(geometry, { every = 9, size = .4, broad = .8, round = .8, lift = .30, seed = 1, least = 8, tip = [1.22, 1.16, .92], root = [.62, .74, .84], core = 1.05 } = {}) {
  const P = geometry.attributes.position, N = geometry.attributes.normal, C = geometry.attributes.color, I = geometry.index, rnd = seeded(seed), tris = []; let area = 0;
  const V = () => new THREE.Vector3(), a = V(), b = V(), c = V(), n = V(), p = V(), u = V(), w = V(), q = V(), at = V();
  if (C.itemSize === 4) for (let i = 0; i < I.count; i += 3) { const [x, y, z] = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; if (!isLeaf(C.getW(x))) continue; a.fromBufferAttribute(P, x); b.fromBufferAttribute(P, y); c.fromBufferAttribute(P, z); area += b.sub(a).cross(c.sub(a)).length() / 2; tris.push([area, x, y, z]); }
  const count = tris.length ? Math.max(least, Math.round(area * every)) : 0, old = P.count, total = old + count * SHAPE.length;
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), col = new Float32Array(total * 4), uv = new Float32Array(total * 2), index = new Uint32Array(I.count + count * FACES.length), spots = [];
  pos.set(P.array); nor.set(N.array); col.set(C.array); index.set(I.array); for (let i = 0; i < old; i++) if (isLeaf(C.getW(i))) for (let j = 0; j < 3; j++) col[i * 4 + j] *= core;
  const pick = () => { const t = rnd() * area; let lo = 0, hi = tris.length - 1; while (lo < hi) { const m = lo + hi >> 1; if (tris[m][0] < t) lo = m + 1; else hi = m; } let r = rnd(), s = rnd(); if (r + s > 1) { r = 1 - r; s = 1 - s; } return [tris[lo], r, s]; };
  const mix = ([[, x, y, z], r, s], A, o) => { const t = 1 - r - s; return o.set(A.getX(x) * t + A.getX(y) * r + A.getX(z) * s, A.getY(x) * t + A.getY(y) * r + A.getY(z) * s, A.getZ(x) * t + A.getZ(y) * r + A.getZ(z) * s); };
  for (let k = 0; k < count; k++) {      // of a few random spots, the one farthest from every leaf already there
    let best = -1, spot = null; for (let j = 0; j < 7; j++) { const s = pick(); mix(s, P, at); let d = 1e9; for (const o of spots) { const e = (o[0] - at.x) ** 2 + (o[1] - at.y) ** 2 + (o[2] - at.z) ** 2; if (e < d) d = e; } if (d > best) { best = d; spot = s; } }
    mix(spot, P, p); spots.push([p.x, p.y, p.z]); mix(spot, N, n).normalize(); mix(spot, C, q);
    const S = size * (.84 + .32 * rnd()), tone = .94 + .12 * rnd(), out = Math.hypot(p.x, p.z) || 1; u.set(p.x / out * .75, -1, p.z / out * .75).add(at.set(rnd() - .5, rnd() - .5, rnd() - .5).multiplyScalar(.5)); u.addScaledVector(n, -u.dot(n)); if (u.lengthSq() < 1e-4) u.set(1, 0, 0).cross(n); u.normalize(); w.crossVectors(n, u);
    SHAPE.forEach(([t, e, h], j) => {
      const v = old + k * SHAPE.length + j, wide = t > .9 ? round : 1, up = lift * t * t + h; a.copy(p).addScaledVector(u, (t - .42) * S).addScaledVector(w, e * wide * broad * S * .5).addScaledVector(n, up * S * .55 + .01).toArray(pos, v * 3);
      b.copy(n).addScaledVector(w, e * .55).addScaledVector(u, t > .7 ? .42 : -.12).normalize().toArray(nor, v * 3); const f = Math.min(1, t * 1.05);
      for (let i = 0; i < 3; i++) col[v * 4 + i] = Math.min(1, q.getComponent(i) * tone * (root[i] + (tip[i] - root[i]) * f)); col[v * 4 + 3] = LEAF / 15; uv[v * 2] = t; uv[v * 2 + 1] = tone;
    });
    index.set(FACES.map(j => old + k * SHAPE.length + j), I.count + k * FACES.length);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 4)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(total > 65535 ? index : new Uint16Array(index), 1)); g.userData.shade = I.count + Math.round(count * .25) * FACES.length; return g;      // shade: the core and a quarter of the leaves are enough to cast the shadow
}
// one leaf: along, across, swell
const SHAPE = [[0, -.72, -.10], [0, .72, -.10], [.55, -1, .02], [.55, 0, .24], [.55, 1, .02], [.92, -.62, -.02], [1.06, 0, .06], [.92, .62, -.02]], FACES = [0, 1, 3, 0, 3, 2, 1, 4, 3, 2, 3, 5, 3, 6, 5, 3, 7, 6, 3, 4, 7];

// How each plant is dressed; the far copies have fewer, bigger leaves.
export function dress(name, level = 2) {
  const less = level > 1 ? 1 : .62, more = level > 1 ? 1 : 1.24, k = o => ({ ...o, every: o.every * less, size: o.size * more });
  if (/^pine.*far$/.test(name)) return { every: 3.6, size: .98, broad: .92, round: .6, seed: 3, root: [.80, .86, .90], core: 1.55 };
  if (/^pine/.test(name)) return k({ every: 7, size: .60, broad: .84, round: .6, lift: .36, seed: 3 });
  if (/^oak_b/.test(name)) return k({ every: 8.5, size: .50, broad: .95, round: 1, seed: 5, tip: [1.10, 1.14, 1.12], root: [.84, .70, .80] });
  if (/^oak/.test(name)) return k({ every: 8, size: .52, broad: .92, round: .9, seed: 4 });
  if (/^bush/.test(name)) return k({ every: 34, size: .245, broad: .88, round: .85, seed: 6 });
  if (/^house/.test(name)) return k({ every: 90, size: .15, broad: .9, round: .6, lift: .5, seed: 7 });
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
    const near = [0, 12000, 24000][level], wide = [5000, 7000, 16000][level];
    this.parts = [near ? new Patch(scene, near, level > 1 ? 16 : 12, [.115, .034], level > 1 ? [0, .45, .80] : [0, .58]) : null, new Patch(scene, wide, level > 1 ? 40 : level ? 28 : 20, [.13, .060], [0, .58])].filter(Boolean);
    this.ahead = new THREE.Vector3();
  }
  set share(k) { for (const p of this.parts) p.mesh.geometry.instanceCount = Math.round(p.count * k); }
  update(camera) {      // most of each square lies in front of the camera; the wide one leaves room for the dense one
    camera.getWorldDirection(this.ahead); this.ahead.y = 0; this.ahead.normalize();
    for (const p of this.parts) { p.patch.value.x = camera.position.x + this.ahead.x * p.side * .40; p.patch.value.y = camera.position.z + this.ahead.z * p.side * .40; }
    if (this.parts.length > 1) { const [n, w] = this.parts; w.hole.value.set(n.patch.value.x, n.patch.value.y, n.side / 2); }
  }
}
