// Hoạ tiết tự vẽ bằng công thức lúc mở trang (không tải ảnh): nhiễu mềm, chùm lá, và bản đồ mặt đất. Hình và số đều chọn bằng mắt (TRIAL).
import * as THREE from "../vendor/three.js";

const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const seeded = mulberry;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

function texture(data, w, h, repeat) {
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

// Seamless noise with mip levels, so that detail melts away with distance instead of flickering.
// R broad clouds, G finer clouds, B short brush dabs, A long streaks along u (wood, hair).
export function noiseTexture(size = 256) {
  const out = new Uint8Array(size * size * 4), rnd = mulberry(7);
  const layer = (cu, cv) => { const g = Float32Array.from({ length: cu * cv }, rnd); return (u, v) => { const x = u * cu, y = v * cv, i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const at = (p, q) => g[(q % cv) * cu + p % cu]; return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; }; };
  const sum = (parts) => { const total = parts.reduce((s, p) => s + p[1], 0); return (u, v) => { let s = 0; for (const [f, k] of parts) s += f(u, v) * k; return s / total; }; };
  const r = sum([[layer(4, 4), 1], [layer(9, 9), .5], [layer(19, 19), .22]]), g = sum([[layer(13, 13), 1], [layer(29, 29), .6], [layer(61, 61), .35]]), a = sum([[layer(3, 34), 1], [layer(5, 79), .8], [layer(9, 128), .35]]);
  const dabs = new Float32Array(size * size).fill(.5);
  for (let n = 0; n < 1500; n++) {      // overlapping strokes, each with its own tone
    const x = rnd() * size, y = rnd() * size, t = (rnd() - .5) * 1.5 + Math.PI / 2, L = 5 + rnd() * 7, W = 1.7 + rnd() * 1.6, tone = rnd(), c = Math.cos(t), s = Math.sin(t), R = Math.ceil(L + 2);
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const q = i * c + j * s, p = -i * s + j * c, w = W * (1 - (q / L) ** 2 * .8), d = clamp(1.2 - Math.hypot(Math.max(0, Math.abs(q) - L * .6) / 2, p / w) * 1.05); if (d <= 0) continue; const k = ((Math.round(y + j) + size) % size) * size + (Math.round(x + i) + size) % size; dabs[k] += (tone - dabs[k]) * Math.min(1, d * 1.6); }
  }
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const u = i / size, v = j / size, k = j * size + i, wide = x => clamp((x - .5) * 1.75 + .5) * 255;
    out[k * 4] = wide(r(u, v)); out[k * 4 + 1] = wide(g(u, v)); out[k * 4 + 2] = dabs[k] * 255; out[k * 4 + 3] = wide(a(u, v));
  }
  return texture(out, size, size, true);
}

// Four sprays in one picture (2 x 2): 0 round leaves, 1 fir sprigs, 2 blossoms, 3 ivy. R = tone of each leaf, A = soft distance to its edge (cut at .5).
export function leafTexture(cell = 256) {
  const size = cell * 2, tone = new Float32Array(size * size).fill(.45), alpha = new Float32Array(size * size), rnd = mulberry(23);
  const leaf = (c, x, y, t, L, W, shade, tip = 1) => {      // x, y, L, W in cells; t = where the tip points
    const ox = (c % 2) * cell, oy = (c >> 1) * cell, R = L * 1.15, s = Math.sin(t), k = Math.cos(t);
    for (let j = Math.max(3, Math.floor((y - R) * cell)); j < Math.min(cell - 3, (y + R) * cell); j++) for (let i = Math.max(3, Math.floor((x - R) * cell)); i < Math.min(cell - 3, (x + R) * cell); i++) {
      const dx = i / cell - x, dy = j / cell - y, q = (dx * k + dy * s) / L, p = (-dx * s + dy * k) / W; if (q < -1.1 || q > 1.1) continue;
      const w = Math.sqrt(Math.max(0, 1 - q * q)) * (1 - tip * .42 * Math.max(0, q)) * (1 - .12 * Math.max(0, -q)), d = (w - Math.abs(p)) * W * cell, a = clamp(.5 + d / 5); if (a <= 0) continue;
      const n = (oy + j) * size + ox + i; if (a > .5) tone[n] = clamp(shade + .13 * q + .10 * (1 - Math.abs(p) / Math.max(w, .1)) - .10 * Math.exp(-((p / .13) ** 2)) - (a < .8 ? .08 : 0)); alpha[n] = Math.max(alpha[n], a);
    }
  };
  for (let i = 0; i < 46; i++) { const f = i / 46, r = .36 * Math.sqrt(1 - f * .92), a = i * 2.4, L = .085 + .035 * rnd(); leaf(0, .5 + Math.cos(a) * r, .5 + Math.sin(a) * r, a + (rnd() - .5) * 1.1, L, L * .66, .22 + .52 * f + .20 * rnd(), .8); }
  for (let i = 0; i < 62; i++) { const f = i / 62, a = i * 2.4, r = .33 * Math.sqrt(1 - f * .9), L = .115 + .04 * rnd(); leaf(1, .5 + Math.cos(a) * r, .5 + Math.sin(a) * r, a * .15 + Math.atan2(Math.sin(a) - .9, Math.cos(a)) * .85 + (rnd() - .5) * .5, L, L * .30, .20 + .55 * f + .18 * rnd(), .9); }
  for (let i = 0; i < 17; i++) { const f = i / 17, a = i * 2.4, r = .345 * Math.sqrt(1 - f * .93), x = .5 + Math.cos(a) * r, y = .5 + Math.sin(a) * r, t = rnd() * 6, R = .062 + .016 * rnd(), s = .42 + .42 * f; for (let k = 0; k < 5; k++) leaf(2, x + Math.cos(t + k * 1.2566) * R, y + Math.sin(t + k * 1.2566) * R, t + k * 1.2566 + Math.PI, R * 1.05, R * .74, s + .12 * rnd(), .5); leaf(2, x, y, 0, R * .34, R * .34, .98, 0); }
  for (let i = 0; i < 15; i++) { const f = i / 15, a = i * 2.4, r = .33 * Math.sqrt(1 - f * .9), L = .125 + .03 * rnd(), x = .5 + Math.cos(a) * r, y = .5 + Math.sin(a) * r, t = a + (rnd() - .5); leaf(3, x + Math.cos(t + 1.57) * L * .28, y + Math.sin(t + 1.57) * L * .28, t + .22, L, L * .62, .25 + .55 * f, 1); leaf(3, x - Math.cos(t + 1.57) * L * .28, y - Math.sin(t + 1.57) * L * .28, t - .22, L, L * .62, .30 + .55 * f, 1); }
  const out = new Uint8Array(size * size * 4); for (let i = 0; i < size * size; i++) { out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = tone[i] * 255; out[i * 4 + 3] = alpha[i] * 255; }
  return texture(out, size, size, false);
}

// What the ground is made of, every quarter metre: R how far outside the paths (2 m each way), G how far from the middle of the stream (0..10 m),
// B soft shade where things stand, A how tall the grass may grow. Row 0 is the smallest z.
export function groundMap(data, step = .25) {
  const g = data.grid, x0 = g.x0, z0 = -(g.y0 + g.step * (g.ny - 1)), W = Math.round(g.step * (g.nx - 1) / step) + 1, H = Math.round(g.step * (g.ny - 1) / step) + 1;
  const path = new Float32Array(W * H).fill(9), shade = new Float32Array(W * H).fill(1), out = new Uint8Array(W * H * 4);
  const each = (x, z, rx, rz, fn) => { for (let j = Math.max(0, Math.floor((z - rz - z0) / step)); j <= Math.min(H - 1, Math.ceil((z + rz - z0) / step)); j++) for (let i = Math.max(0, Math.floor((x - rx - x0) / step)); i <= Math.min(W - 1, Math.ceil((x + rx - x0) / step)); i++) fn(j * W + i, x0 + i * step - x, z0 + j * step - z); };
  const join = (k, d) => { const a = path[k], h = Math.max(1.1 - Math.abs(a - d), 0) / 1.1; path[k] = Math.min(a, d) - h * h * 1.1 * .25; };      // round corners where paths meet
  for (const [w, pts] of data.paths || []) {
    const seg = new Map();
    for (let s = 0; s + 1 < pts.length; s++) { const [ax, ay] = pts[s], [bx, by] = pts[s + 1], az = -ay, bz = -by, dx = bx - ax, dz = bz - az, m = dx * dx + dz * dz; each((ax + bx) / 2, (az + bz) / 2, Math.abs(dx) / 2 + w + 2.4, Math.abs(dz) / 2 + w + 2.4, (k, x, z) => { const px = x + (ax + bx) / 2 - ax, pz = z + (az + bz) / 2 - az, t = clamp((px * dx + pz * dz) / m), d = Math.hypot(px - dx * t, pz - dz * t) - w; if (!(seg.get(k) <= d)) seg.set(k, d); }); }
    for (const [k, d] of seg) join(k, d);
  }
  for (const [x, y, r] of data.yards || []) each(x, -y, r + 2.4, r + 2.4, (k, a, b) => join(k, Math.hypot(a, b) - r));
  const box = (x, z, t, hw, hd, reach, fn) => { const c = Math.cos(t * Math.PI / 180), s = Math.sin(t * Math.PI / 180), R = Math.hypot(hw, hd) + reach; each(x, z, R, R, (k, a, b) => { const u = Math.abs(a * c - b * s) - hw, v = Math.abs(-a * s - b * c) - hd; fn(k, Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0)); }); };
  for (const [, x, y, t, w, d] of data.houses) { box(x, -y, t, w / 2, d / 2, 3, (k, q) => join(k, q - .62)); box(x, -y, t, w / 2, d / 2, 2.2, (k, q) => { shade[k] *= 1 - .62 * (1 - ease(-.2, 1.7, q)); }); }
  const under = (x, z, r, reach, dark) => each(x, z, r + reach, r + reach, (k, a, b) => { shade[k] *= 1 - dark * (1 - ease(r * .4, r + reach, Math.hypot(a, b))); });
  for (const [name, list] of Object.entries(data.props)) {
    const how = /^pine/.test(name) ? [.5, 1.5, .55] : /^oak/.test(name) ? [.6, 1.9, .45] : /^bush/.test(name) ? [.45, .55, .55] : name === "rock_a" ? [.6, .45, .6] : name === "rock_b" ? [1.05, .6, .6] : name === "rock_c" ? [.32, .25, .5] : /^(barrel|crate|stump|lamp|brazier)$/.test(name) ? [.3, .4, .55] : name === "hay" ? [.8, .5, .5] : name === "well" ? [1.05, .6, .6] : /^stone_/.test(name) ? [.45, .5, .55] : null;
    if (how) for (const [x, y, , s] of list) under(x, -y, how[0] * s, how[1] * s, how[2]);
    if (name === "palisade" || name === "fence") for (const [x, y, t] of list) box(x, -y, t, 1.05, .1, .7, (k, q) => { shade[k] *= 1 - (name === "fence" ? .22 : .5) * (1 - ease(0, .7, q)); });
  }
  const stream = data.stream || [], mid = x => { const u = clamp((x - x0) / g.step, 0, Math.max(0, stream.length - 1.001)), i = u | 0; return stream.length ? -(stream[i] + (stream[i + 1] - stream[i]) * (u - i)) : 1e3; };
  for (let i = 0; i < W; i++) { const x = x0 + i * step, m = mid(x); for (let j = 0; j < H; j++) { const k = j * W + i, z = z0 + j * step, river = Math.abs(z - m); out[k * 4] = clamp(.5 + path[k] / 4) * 255; out[k * 4 + 1] = clamp(river / 10) * 255; out[k * 4 + 2] = clamp(shade[k]) * 255; const r = Math.hypot(x, z); out[k * 4 + 3] = clamp((r < 21 ? .52 : .78) + (r > 21 && r < 23.4 ? .1 : 0) - .22 * (1 - ease(.2, 1.6, path[k]))) * 255; } }
  const t = texture(out, W, H, false); return { texture: t, box: new THREE.Vector4(x0 - step / 2, z0 - step / 2, 1 / (W * step), 1 / (H * step)), W, H, path, x0, z0, step };
}

// Heights for the grass, as a texture the graphics card can blend between.
export function heightMap(data) {
  const g = data.grid, half = new Uint16Array(g.nx * g.ny); data.height_cm.forEach((h, i) => { half[i] = THREE.DataUtils.toHalfFloat(h / 100); });
  const t = new THREE.DataTexture(half, g.nx, g.ny, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return { texture: t, box: new THREE.Vector4(g.x0 - g.step / 2, g.y0 - g.step / 2, 1 / (g.step * g.nx), 1 / (g.step * g.ny)) };
}
