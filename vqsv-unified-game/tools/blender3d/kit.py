"""Bộ đồ nghề dựng mô hình cho bản 3D (prototype3d/), chạy trong Blender (python với gói bpy, hoặc blender --background --python).

Hai cách tạo hình:
  - khối mềm (nhân vật, pet, tán cây): trường khoảng cách (SDF) của các khối elip, ống, hộp trộn mượt vào nhau, đổi thành lưới;
  - khối cứng (nhà, hàng rào): hộp, trụ, tấm có vát cạnh từ bmesh.
Mỗi mảnh có màu theo đỉnh và xương; Model gộp các mảnh thành một lưới, tính bóng khuất (AO) vào màu đỉnh rồi đưa ra glTF.
Hệ trục Blender: x sang phải, y ra xa, z lên; nhân vật quay mặt về -y (trong three.js là +z).
"""
import math

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from skimage.measure import marching_cubes

DETAIL = 1.0        # triangle budget of the soft pieces; build.py lowers it for phones


def hexc(h):
    if not isinstance(h, str):
        return np.asarray(h, float)
    """'#rrggbb' (sRGB) -> linear rgb, the space of Blender's vertex colours."""
    c = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


def rot(rx=0, ry=0, rz=0):
    """Rotation matrix from degrees, applied x then y then z."""
    m = Matrix.Rotation(math.radians(rz), 3, "Z") @ Matrix.Rotation(math.radians(ry), 3, "Y") @ Matrix.Rotation(math.radians(rx), 3, "X")
    return np.array(m)


# ---------------------------------------------------------------- distance fields
# A shape is (function of an (n, 3) array -> distances, lower corner, upper corner).

def ell(c, r, R=None):
    c, r = np.array(c, float), np.array([r] * 3 if np.isscalar(r) else r, float)
    R = np.eye(3) if R is None else R

    def f(p):
        q = (p - c) @ R
        k0 = np.linalg.norm(q / r, axis=1)
        k1 = np.linalg.norm(q / (r * r), axis=1)
        return k0 * (k0 - 1) / np.maximum(k1, 1e-9)
    m = r.max()
    return f, c - m, c + m


def cone(a, b, ra, rb=None):
    """Round cone from a to b."""
    a, b = np.array(a, float), np.array(b, float)
    rb = ra if rb is None else rb
    d = b - a
    dd = max(d @ d, 1e-12)

    def f(p):
        t = np.clip((p - a) @ d / dd, 0, 1)
        return np.linalg.norm(p - a - t[:, None] * d, axis=1) - (ra + (rb - ra) * t)
    m = max(ra, rb)
    return f, np.minimum(a, b) - m, np.maximum(a, b) + m


def chain(points, radii):
    return [cone(points[i], points[i + 1], radii[i], radii[i + 1]) for i in range(len(points) - 1)]


def box(c, h, r=.01, R=None):
    c, h = np.array(c, float), np.array(h, float)
    R = np.eye(3) if R is None else R

    def f(p):
        q = np.abs((p - c) @ R) - (h - r)
        return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(axis=1), 0) - r
    m = np.linalg.norm(h)
    return f, c - m, c + m


def ring(c, R0, r, squash=1, R=None, sx=1, sy=1):
    """Torus around z; squash scales the tube's height, sx/sy stretch the ring."""
    c = np.array(c, float)
    R = np.eye(3) if R is None else R

    def f(p):
        q = (p - c) @ R
        d = np.hypot(q[:, 0] / sx, q[:, 1] / sy) - R0
        return np.hypot(d, q[:, 2] / squash) - r
    m = (R0 + r) * max(sx, sy, 1) + r * squash
    return f, c - m, c + m


def bell(z0, z1, r0, r1, c=(0, 0), sx=1, sy=1, r=.008, slit=None, inner=None, full=None):
    """A skirt: radius r0 at height z0 (bottom) to r1 at z1; slit = half angle in degrees cut out in front; inner = wall;
    full = the (z0, z1) of the whole skirt when this is only a strip of it."""
    def f(p):
        x, y, z = (p[:, 0] - c[0]) / sx, (p[:, 1] - c[1]) / sy, p[:, 2]
        t = np.clip((z - z0) / (z1 - z0), 0, 1)
        e = t * t * (3 - 2 * t) * .35 + t * .65
        d = np.hypot(x, y)
        rad = r0 + (r1 - r0) * e
        g = np.maximum(d - rad, np.maximum(z0 - z, z - z1))
        if inner:
            g = np.maximum(g, (rad - inner) - d)
        if slit:
            ang = np.abs(np.arctan2(x, -y))
            u = np.clip((z - full[0]) / (full[1] - full[0]), 0, 1) if full else t
            g = np.maximum(g, (math.radians(slit) * (1.1 - u) - ang) * d)
        return g - r
    m = max(r0, r1) * max(sx, sy) + r
    return f, np.array([c[0] - m, c[1] - m, z0 - r]), np.array([c[0] + m, c[1] + m, z1 + r])


def cut(shape, *by, k=.01):
    """shape minus each shape in `by`."""
    f, lo, hi = shape

    def g(p):
        d = f(p)
        for b in by:
            d = np.maximum(d, -b[0](p))
        return d
    return g, lo, hi


def band(shape, n, d, w, grow=.012):
    """A strap: the skin of `shape`, `grow` thick, between two planes n·p = d ± w."""
    f, lo, hi = shape
    n = np.array(n, float)
    n = n / np.linalg.norm(n)
    return (lambda p: np.maximum(np.maximum(f(p) - grow, -f(p) - .02), np.abs(p @ n - d) - w)), lo - grow, hi + grow


def union(shapes, k):
    def f(p):
        d = shapes[0][0](p)
        for s in shapes[1:]:
            e = s[0](p)
            if k > 0:
                h = np.maximum(k - np.abs(d - e), 0) / k
                d = np.minimum(d, e) - h * h * k * .25
            else:
                d = np.minimum(d, e)
        return d
    return f, np.min([s[1] for s in shapes], axis=0), np.max([s[2] for s in shapes], axis=0)


def mirror(shape):
    f, lo, hi = shape
    s = np.array([-1, 1, 1])
    return (lambda p: f(p * s)), np.array([-hi[0], lo[1], lo[2]]), np.array([-lo[0], hi[1], hi[2]])


# ---------------------------------------------------------------- pieces and models

# What a piece is made of. The number travels to the page in the alpha of the vertex colours (engine.js: SURFACE), where the fine grain is drawn.
KINDS = {"wood": 1, "stone": 4, "plaster": 5, "tile": 6, "metal": 7, "leaf": 8, "straw": 9, "cloth": 10, "skin": 11, "hair": 12, "fur": 13, "horn": 14, "paint": 15}


class Piece:
    def __init__(self, v, faces, color, glow=False, bones=None, angle=None, wind=0, shade=1, kind=None):
        self.kind = kind
        self.v, self.faces, self.glow, self.bones, self.angle = np.asarray(v, float), faces, glow, bones, angle
        self.color = color          # '#hex', rgb array, or function(vertices) -> (n, 3)
        self.ao = None
        self.shade = shade      # how much of the baked shadow this piece takes

    def colors(self):
        c = self.color
        if callable(c):
            return np.asarray(c(self.v))
        if not isinstance(c, str) and np.ndim(c) == 2:
            return np.asarray(c)
        return np.tile(hexc(c) if isinstance(c, str) else np.asarray(c), (len(self.v), 1))

    def moved(self, M=None, t=(0, 0, 0), s=1):
        v = self.v * np.array(s if not np.isscalar(s) else [s] * 3)
        v = (v @ np.array(M).T if M is not None else v) + np.array(t)
        faces = [f[::-1] for f in self.faces] if not np.isscalar(s) and np.prod(s) < 0 else self.faces
        return Piece(v, faces, self.colors(), self.glow, self.bones, self.angle, shade=self.shade, kind=self.kind)

    def code(self):
        """The number for this piece; wood also tells which way its grain runs (x, y or up)."""
        k = KINDS.get(self.kind, 15)
        return 1 + int(np.argmax(np.ptp(self.v, axis=0))) if k == 1 else k


def soft(shapes, color, k=.03, res=.012, tris=None, **kw):
    """Shapes blended by k -> one smooth piece with about `tris` triangles."""
    shapes = [shapes] if callable(shapes[0]) else list(shapes)
    f, lo, hi = union(shapes, k)
    lo, hi = np.array(lo) - 2.5 * res, np.array(hi) + 2.5 * res
    n = np.ceil((hi - lo) / res).astype(int) + 1
    axes = [lo[i] + np.arange(n[i]) * res for i in range(3)]
    grid = np.stack(np.meshgrid(*axes, indexing="ij"), -1).reshape(-1, 3)
    d = np.concatenate([f(chunk) for chunk in np.array_split(grid, max(1, len(grid) // 400000))]).reshape(n)
    v, tri, _, _ = marching_cubes(d, 0, spacing=(res,) * 3)
    v = v + lo
    faces = tri[:, ::-1].tolist()
    # marching_cubes winding depends on the gradient sign: make the volume positive
    a, b, c = v[tri[:, 2]], v[tri[:, 1]], v[tri[:, 0]]
    if np.einsum("ij,ij->i", a, np.cross(b, c)).sum() < 0:
        faces = tri.tolist()
    tris = tris and int(tris * DETAIL)
    if tris and len(faces) > tris:
        me = bpy.data.meshes.new("tmp")
        me.from_pydata(v.tolist(), [], faces)
        ob = bpy.data.objects.new("tmp", me)
        bpy.context.scene.collection.objects.link(ob)
        m = ob.modifiers.new("d", "DECIMATE")
        m.ratio = tris / len(faces)
        ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
        out = ev.to_mesh()
        v = np.array([x.co[:] for x in out.vertices])
        faces = [list(p.vertices) for p in out.polygons]
        ev.to_mesh_clear()
        bpy.data.objects.remove(ob)
        bpy.data.meshes.remove(me)
    return Piece(v, faces, color, **kw)


def from_bm(bm, color, angle=62, **kw):
    bm.verts.ensure_lookup_table()
    bm.verts.index_update()
    p = Piece([v.co[:] for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces], color, angle=angle, **kw)
    bm.free()
    return p


def block(c, size, color, bevel=.02, R=None, taper=1, seg=1, **kw):
    """Box with bevelled edges; taper scales the top."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        t = taper if v.co.z > 0 else 1
        v.co = Vector((v.co.x * size[0] * t, v.co.y * size[1] * t, v.co.z * size[2]))
    b = min(bevel, min(size) * .45)
    if b > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=b, segments=seg, affect="EDGES", profile=.6)
    for v in bm.verts:
        v.co = (Matrix(R.tolist()) @ v.co if R is not None else v.co) + Vector(c)
    return from_bm(bm, color, **kw)


def rod(a, b, ra, color, rb=None, sides=8, caps=True, **kw):
    a, b = Vector(a), Vector(b)
    rb = ra if rb is None else rb
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=caps, segments=sides, radius1=ra, radius2=rb, depth=(b - a).length)
    q = Vector((0, 0, 1)).rotation_difference((b - a).normalized())
    for v in bm.verts:
        v.co = q @ v.co + (a + b) / 2
    return from_bm(bm, color, angle=kw.pop("angle", 75), **kw)


def lathe(profile, color, sides=16, c=(0, 0, 0), **kw):
    """profile: list of (radius, z) from bottom to top."""
    v, faces = [], []
    for r, z in profile:
        for i in range(sides):
            a = 2 * math.pi * i / sides
            v.append((c[0] + r * math.cos(a), c[1] + r * math.sin(a), c[2] + z))
    for j in range(len(profile) - 1):
        for i in range(sides):
            k = (i + 1) % sides
            faces.append([j * sides + i, j * sides + k, (j + 1) * sides + k, (j + 1) * sides + i])
    if profile[0][0] > 1e-4:
        faces.append(list(range(sides))[::-1])
    if profile[-1][0] > 1e-4:
        faces.append([(len(profile) - 1) * sides + i for i in range(sides)])
    return Piece(v, faces, color, angle=kw.pop("angle", 52), **kw)


def tint(base, amount=.12, scale=3.0, seed=0, top=None, bottom=None, z0=0, z1=1):
    """Colour function: base with soft value noise, and a gradient from bottom to top colours if given."""
    base = hexc(base)
    rng = np.random.default_rng(seed)
    w, ph = rng.normal(size=(6, 3)) * scale, rng.uniform(0, 6.28, 6)

    def f(v):
        n = np.sin(v @ w.T + ph).mean(axis=1)
        c = np.tile(base, (len(v), 1))
        t = np.clip((v[:, 2] - z0) / (z1 - z0), 0, 1)[:, None]
        if bottom is not None:
            c = hexc(bottom) * (1 - t) + c * t
        if top is not None:
            c = c * (1 - t) + hexc(top) * t
        return np.clip(c * (1 + amount * 2 * n[:, None]), 0, 1)
    return f


# ---------------------------------------------------------------- lofts, hair locks and painted decals

def _frames(c, up):
    """A frame along the points c: tangent, side, up' (parallel to `up` as far as possible; `up` may be one vector or one per point)."""
    c = np.asarray(c, float)
    t = np.gradient(c, axis=0)
    t /= np.maximum(np.linalg.norm(t, axis=1), 1e-9)[:, None]
    up = np.asarray(up, float)
    if up.ndim == 2 and len(up) != len(c):      # one direction per ring, on a line that was made with fewer rings
        up = np.stack([np.interp(np.linspace(0, 1, len(c)), np.linspace(0, 1, len(up)), up[:, i]) for i in range(3)], 1)
    up = np.broadcast_to(up, c.shape)
    n = up - np.einsum("ij,ij->i", up, t)[:, None] * t
    n /= np.maximum(np.linalg.norm(n, axis=1), 1e-9)[:, None]
    return t, np.cross(t, n), n


def few(n, least=5):
    """n, or fewer when building the light version for the page."""
    return max(least, round(n * min(1, DETAIL + .12)))


def smooth_path(points, n):
    """Catmull-Rom through the points, n samples."""
    p = np.asarray(points, float)
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for u in np.linspace(0, len(p) - 3, n):
        i = min(int(u), len(p) - 4)
        t = u - i
        a, b, c, d = p[i:i + 4]
        out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(out)


def grid_piece(rows, color, closed=True, caps=(True, True), flip=False, **kw):
    """Rows of points (R, S, 3) -> a skin; closed = the last column meets the first."""
    rows = np.asarray(rows, float)
    R, S = rows.shape[:2]
    F = []
    for j in range(R - 1):
        for i in range(S if closed else S - 1):
            k = (i + 1) % S
            F.append([j * S + i, j * S + k, (j + 1) * S + k, (j + 1) * S + i])
    v = rows.reshape(-1, 3)
    if closed:
        for on, j, turn in ((caps[0], 0, True), (caps[1], R - 1, False)):
            if on:
                v = np.vstack([v, rows[j].mean(axis=0)])
                q = len(v) - 1
                F += [[j * S + (i + 1) % S, j * S + i, q] if turn else [j * S + i, j * S + (i + 1) % S, q] for i in range(S)]
    if flip:
        F = [f[::-1] for f in F]
    if closed and not kw.pop("keep", False):          # faces outward
        vol = 0
        for f in F:
            for a in range(1, len(f) - 1):
                vol += np.dot(v[f[0]], np.cross(v[f[a]], v[f[a + 1]]))
        if vol < 0:
            F = [f[::-1] for f in F]
    kw.pop("keep", None)
    return Piece(v, F, color, **kw)


def loft(points, radii, color, sides=16, n=None, up=(0, 1, 0), fold=0, folds=9, seed=0, **kw):
    """A tube through the points; radii: r or (side, up) for each. fold = depth of cloth ripples as a share of the radius."""
    r = np.array([(q, q) if np.isscalar(q) else q for q in radii], float)
    sides, n = few(sides, 7), max(len(points), few(n)) if n else len(points)
    u = np.linspace(0, len(points) - 1, n)
    c = smooth_path(points, n)
    rs = np.stack([np.interp(u, np.arange(len(r)), r[:, i]) for i in (0, 1)], 1)
    _, side, nn = _frames(c, up)
    a = np.arange(sides) * 2 * math.pi / sides
    rip = 1 + fold * np.sin(folds * a + seed)[None] * np.linspace(.3, 1, n)[:, None]
    rows = c[:, None] + side[:, None] * (np.cos(a)[None] * rip * rs[:, :1])[..., None] + nn[:, None] * (np.sin(a)[None] * rip * rs[:, 1:])[..., None]
    return grid_piece(rows, color, **kw)


def lock(points, width, thick, color, out, n=9, root=.72, sharp=1.0, curl=0, **kw):
    """One lock of hair or fur: a leaf with a ridge, from a root to a sharp tip. out = the side that faces away from the head (vector, or a centre
    point given as ("from", c)). color = (root, middle, tip) hex colours, or one."""
    n = few(n)
    kw.setdefault("kind", "hair")
    c = smooth_path(points, n)
    if isinstance(out, tuple) and out and isinstance(out[0], str):
        up = c - np.asarray(out[1], float)
    else:
        up = np.asarray(out, float)
    _, side, nn = _frames(c, up)
    t = np.linspace(0, 1, n)
    w = width * np.interp(t, [0, .28, .55, .82, 1], [root, 1, .86, .44 * sharp + .10 * (1 - sharp), .015])
    h = thick * np.interp(t, [0, .3, .7, 1], [.8, 1, .72, .02])
    prof = np.array([(-1, 0), (-.62, .55), (-.16, .92), (.16, .92), (.62, .55), (1, 0), (.5, -.42), (-.5, -.42)])
    bow = curl * (t ** 2)
    rows = c[:, None] + side[:, None] * (prof[None, :, 0] * w[:, None] + bow[:, None])[..., None] + nn[:, None] * (prof[None, :, 1] * h[:, None])[..., None]
    if isinstance(color, (tuple, list)):
        a, b, d = [hexc(q) for q in color]
        base = np.where(t[:, None] < .5, a + (b - a) * (t[:, None] * 2), b + (d - b) * (t[:, None] * 2 - 1))
        k = np.array([.90, .98, 1.06, 1.06, .98, .90, .74, .74])
        col = (base[:, None] * k[None, :, None]).reshape(-1, 3)
        col = np.vstack([col, base[0], base[-1]])
    else:
        col = color
    return grid_piece(rows, col, **kw)


def ellipse2(w, h, n=28, p=2.0, top=1.0, turn=0):
    """Closed outline in (x, z); p > 2 squarer; top scales the upper half."""
    a = np.arange(n) * 2 * math.pi / n
    x = np.sign(np.cos(a)) * np.abs(np.cos(a)) ** (2 / p) * w
    z = np.sign(np.sin(a)) * np.abs(np.sin(a)) ** (2 / p) * h
    z = np.where(z > 0, z * top, z)
    t = math.radians(turn)
    return np.c_[x * math.cos(t) - z * math.sin(t), x * math.sin(t) + z * math.cos(t)]


def stroke2(points, widths, n=14):
    """A brush stroke as a closed outline in (x, z)."""
    p = smooth_path(np.c_[np.asarray(points, float), np.zeros(len(points))], n)[:, :2]
    w = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(widths)), widths)
    t = np.gradient(p, axis=0)
    t /= np.maximum(np.linalg.norm(t, axis=1), 1e-9)[:, None]
    q = np.c_[-t[:, 1], t[:, 0]]
    return np.vstack([p + q * w[:, None], (p - q * w[:, None])[::-1]])


def decal(outline, at, front, lift, color, rings=4, **kw):
    """Paint: a flat outline (x, z around `at`) laid on a surface. front(x, z) = y of the surface; lift = height above it.
    color = '#hex' or function (u, v) -> rgb rows, u and v being -1..1 across the outline."""
    o = np.asarray(outline, float)
    m = o.mean(axis=0)
    half = np.maximum(np.abs(o - m).max(axis=0), 1e-6)
    rings = few(rings, 2)
    ks = np.linspace(1, 0, rings + 1)[:-1]
    pts = np.vstack([m + (o - m) * k for k in ks] + [m[None]])
    y = np.asarray(front(at[0] + pts[:, 0], at[1] + pts[:, 1])) - lift
    v = np.c_[at[0] + pts[:, 0], y, at[1] + pts[:, 1]]
    S, F = len(o), []
    for j in range(rings - 1):
        for i in range(S):
            k = (i + 1) % S
            F.append([j * S + i, j * S + k, (j + 1) * S + k, (j + 1) * S + i])
    F += [[(rings - 1) * S + i, (rings - 1) * S + (i + 1) % S, len(v) - 1] for i in range(S)]
    a, b, c = v[F[0][0]], v[F[0][1]], v[F[0][2]]
    if np.cross(b - a, c - a)[1] > 0:                 # face forward (-y)
        F = [f[::-1] for f in F]
    col = color if isinstance(color, str) else np.clip(np.asarray(color((pts[:, 0] - m[0]) / half[0], (pts[:, 1] - m[1]) / half[1])), 0, 1)
    return Piece(v, F, col, shade=kw.pop("shade", 0), kind=kw.pop("kind", "paint"), **kw)


def front_of(shapes, k, y0=-.6, y1=0.0, n=700):
    """y of the front of a blend of shapes, as a function of x and z arrays."""
    f = union(shapes, k)[0]
    ys = np.linspace(y0, y1, n)

    def g(x, z):
        x, z = np.atleast_1d(np.asarray(x, float)), np.atleast_1d(np.asarray(z, float))
        p = np.stack([np.repeat(x, n), np.tile(ys, len(x)), np.repeat(z, n)], 1)
        d = f(p).reshape(len(x), n) < 0
        i = np.where(d.any(axis=1), d.argmax(axis=1), n - 1)
        return ys[i]
    return g


_mats = {}


def material(name):
    if name in _mats:
        return _mats[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes.get("Principled BSDF") or nt.nodes.new("ShaderNodeBsdfPrincipled")
    att = nt.nodes.new("ShaderNodeVertexColor")
    att.layer_name = "Col"
    nt.links.new(att.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = .85
    if name == "glow":
        nt.links.new(att.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = 3
    _mats[name] = m
    return m


def fib(n):
    i = np.arange(n) + .5
    ph, th = np.arccos(1 - 2 * i / n), math.pi * (1 + 5 ** .5) * i
    return np.stack([np.cos(th) * np.sin(ph), np.sin(th) * np.sin(ph), np.cos(ph)], 1)


def occlusion(v, n, tree, reach, rays=40, ground=None):
    """Open sky fraction 0..1 at each vertex, cosine weighted; ground = height below which rays are blocked."""
    dirs = fib(rays)
    out = np.empty(len(v))
    for i in range(len(v)):
        w = dirs @ n[i]
        o = Vector(v[i] + n[i] * reach * .012)
        total = hit = 0
        for d, c in zip(dirs, w):
            if c <= .05:
                continue
            total += c
            loc, _, _, dist = tree.ray_cast(o, Vector(d), reach)
            if loc is not None:
                hit += c * (1 - .6 * dist / reach)
            elif ground is not None and d[2] < 0 and (o.z - ground) / -d[2] < reach:
                hit += c * .7
        out[i] = 1 - hit / max(total, 1e-6)
    return out


SHADE = np.array([.46, .36, .56])       # what full contact shade multiplies a colour by: a soft violet, never black


class Model:
    """Pieces that become one mesh object (and a skinned one when `bones` is given)."""

    def __init__(self, name, pieces, bones=None, ao=.75, reach=.5, ground=0.0, rays=40):
        self.name = name
        verts, faces, cols, mats, sharp, owner = [], [], [], [], [], []
        base = 0
        for i, p in enumerate(pieces):
            verts.append(p.v)
            cols.append(p.colors())
            for f in p.faces:
                faces.append([base + k for k in f])
                mats.append(1 if p.glow else 0)
                sharp.append(p.angle)
            owner += [i] * len(p.v)
            base += len(p.v)
        v, c = np.concatenate(verts), np.concatenate(cols)
        made = np.array([p.code() / 15 for p in pieces])[owner]
        me = bpy.data.meshes.new(name)
        me.from_pydata(v.tolist(), [], faces)
        me.update()
        glow = np.array([pieces[i].glow for i in owner])
        # smooth, with hard edges where a hard piece turns by more than its angle
        me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
        me.polygons.foreach_set("material_index", mats)
        norm = np.empty(len(me.polygons) * 3)
        me.polygons.foreach_get("normal", norm)
        norm = norm.reshape(-1, 3)
        by_edge = {}
        for f, poly in enumerate(me.polygons):
            if sharp[f] is not None:
                for e in poly.edge_keys:
                    by_edge.setdefault(e, []).append(f)
        att = me.attributes.new("sharp_edge", "BOOLEAN", "EDGE")
        flags = [False] * len(me.edges)
        for e in me.edges:
            fs = by_edge.get(e.key)
            if fs and len(fs) == 2 and norm[fs[0]] @ norm[fs[1]] < math.cos(math.radians(sharp[fs[0]])):
                flags[e.index] = True
        att.data.foreach_set("value", flags)
        if ao:
            vn = np.empty(len(me.vertices) * 3)
            me.vertices.foreach_get("normal", vn)
            tree = BVHTree.FromPolygons(v.tolist(), faces)
            sky = occlusion(v, vn.reshape(-1, 3), tree, reach, rays, ground)
            k = (1 - ao) + ao * np.clip(sky * 1.25, 0, 1)
            k = 1 - (1 - k) * np.array([pieces[i].shade for i in owner])
            k = np.where(glow, 1, k)[:, None]
            c = c * (k + (1 - k) * SHADE)
        ca = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
        ca.data.foreach_set("color", np.c_[np.clip(c, 0, 1), made].astype(np.float32).ravel())
        me.color_attributes.active_color = ca
        for m in ("vc", "glow"):
            me.materials.append(material(m))
        self.round_edges(me, faces, sharp, norm)
        self.ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(self.ob)
        self.tris = sum(len(f) - 2 for f in faces)
        self.arm = None
        if bones:
            self.rig(bones, pieces, v, np.array(owner))

    @staticmethod
    def round_edges(me, faces, sharp, norm):
        """Normals of the hard pieces, weighted by area: a flat side stays flat and a thin bevel turns from one side to the next like a rounded edge."""
        area = np.empty(len(me.polygons))
        me.polygons.foreach_get("area", area)
        vn = np.empty(len(me.vertices) * 3)
        me.vertices.foreach_get("normal", vn)
        vn = vn.reshape(-1, 3)
        around = {}
        for f, face in enumerate(faces):
            if sharp[f] is not None:
                for k in face:
                    around.setdefault(k, []).append(f)
        out = []
        for f, face in enumerate(faces):
            if sharp[f] is None:
                out += [tuple(vn[k]) for k in face]
                continue
            lim = math.cos(math.radians(sharp[f]))
            for k in face:
                g = np.array(around[k])
                g = g[norm[g] @ norm[f] >= lim - 1e-6]
                n = (norm[g] * area[g, None]).sum(axis=0)
                m = np.linalg.norm(n)
                out.append(tuple(n / m if m > 1e-12 else norm[f]))
        me.normals_split_custom_set(out)

    def rig(self, bones, pieces, v, owner):
        """bones: {name: (parent, head, tail)}; a piece's bones: one name, or a list weighted by distance to each bone."""
        arm = bpy.data.armatures.new(self.name + "_rig")
        ao = bpy.data.objects.new(self.name + "_rig", arm)
        bpy.context.scene.collection.objects.link(ao)
        bpy.context.view_layer.objects.active = ao
        bpy.ops.object.mode_set(mode="EDIT")
        for name, (parent, head, tail) in bones.items():
            b = arm.edit_bones.new(name)
            b.head, b.tail = head, tail
            if parent:
                b.parent = arm.edit_bones[parent]
        bpy.ops.object.mode_set(mode="OBJECT")
        groups = {n: self.ob.vertex_groups.new(name=n) for n in bones}
        for i, p in enumerate(pieces):
            idx = np.nonzero(owner == i)[0]
            names = p.bones if isinstance(p.bones, (list, tuple)) else [p.bones or next(iter(bones))]
            if len(names) == 1:
                groups[names[0]].add(idx.tolist(), 1, "REPLACE")
                continue
            w = []
            for n in names:
                a, b = np.array(bones[n][1], float), np.array(bones[n][2], float)
                t = np.clip((v[idx] - a) @ (b - a) / max((b - a) @ (b - a), 1e-9), 0, 1)
                w.append(1 / (np.linalg.norm(v[idx] - a - t[:, None] * (b - a), axis=1) + .012) ** 4)
            w = np.array(w)
            w /= w.sum(axis=0)
            for n, row in zip(names, w):
                for j, x in zip(idx.tolist(), row.tolist()):
                    if x > .02:
                        groups[n].add([j], x, "REPLACE")
        self.ob.parent = ao
        m = self.ob.modifiers.new("rig", "ARMATURE")
        m.object = ao
        self.arm = ao


def export(path, objects):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.export_scene.gltf(filepath=str(path), export_format="GLB", use_selection=True, export_yup=True, export_apply=False,
                              export_animations=False, export_vertex_color="ACTIVE", export_all_vertex_colors=False,
                              export_texcoords=False, export_tangents=False, export_materials="EXPORT", export_skins=True,
                              export_def_bones=False, export_rest_position_armature=True)
