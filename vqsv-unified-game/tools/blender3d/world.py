"""Làng Sương Mù: địa hình, đường đi, suối, rừng và chỗ đặt mọi thứ. Trục: x = đông, y = bắc, z = cao (mét).
Sắp đặt theo Chương 1 (nhà Kael, hầm ngầm, nhà Elden, tiệm Mae, chòi Bran, bìa rừng, đồng cỏ Dạ Quang); vị trí là thiết kế mới (TRIAL)."""
import math

import numpy as np

from kit import Piece, hexc

X0, X1, Y0, Y1, STEP = -42.0, 69.0, -63.0, 39.0, .6
R_WALL = 22.0
WATER = -.55
PATHS = [  # (half width, points)
    (1.5, [(0, 9.8), (0, 5), (0, 0), (0, -8), (.3, -16), (0, -22), (.3, -27), (0, -30), (0, -35), (-.6, -39)]),
    (1.5, [(0, 0), (8, .6), (15, .2), (22, 0), (28, .8), (34, 3), (40, 4.6), (45, 8), (50, 11)]),
    (1.1, [(-10.9, 4.9), (-7, 3), (-2, .6)]), (1.0, [(9.6, 5.7), (6, 3.6), (2, 1)]), (.9, [(-7.6, -9.2), (-4, -5), (-1, -1)]), (.9, [(8.8, -8.4), (5, -5), (1, -1)]),
    (.8, [(-14.5, -3.4), (-10, -2.6), (-6, -1.4), (-2, 0)]), (.9, [(-.6, -39), (-5, -44), (-9, -47)]), (.9, [(-.6, -39), (5, -44), (10, -47)]), (.8, [(28, 1.2), (28.6, 4.5)]),
]
YARDS = [(0, 0, 5.3)]      # round places of bare earth (x, y, r)
OPEN = [(0, 0, 6.6), (0, 11, 3.5), (28.4, 3.4, 4.2), (39.5, 4.8, 6.4), (50, 11.5, 6.6), (0, -44.5, 8.5), (-9, -47, 5.5), (10, -47, 5.5),
        (26, -4.2, 4.8), (-4.6, -25.2, 1.7), (-10.4, -24.8, 1.7), (-15.8, -24.2, 2.7), (-19.2, -22.6, 2.4), (31.4, -1.6, 7.2)]    # clearings (x, y, r)


def lattice(x, y, seed):
    a = np.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453
    return a - np.floor(a)


def noise(x, y, scale, seed=0, octaves=3):
    out, amp, total = 0, 1.0, 0
    for o in range(octaves):
        u, v = x / scale * 2 ** o, y / scale * 2 ** o
        i, j = np.floor(u), np.floor(v)
        fu, fv = u - i, v - j
        fu, fv = fu * fu * (3 - 2 * fu), fv * fv * (3 - 2 * fv)
        s = seed + o * 17
        out = out + amp * ((lattice(i, j, s) * (1 - fu) + lattice(i + 1, j, s) * fu) * (1 - fv) + (lattice(i, j + 1, s) * (1 - fu) + lattice(i + 1, j + 1, s) * fu) * fv)
        total += amp
        amp *= .5
    return out / total


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def path_dist(x, y):
    """Distance to the nearest path edge (negative inside)."""
    best = np.full(np.shape(x), 99.0)
    for w, pts in PATHS:
        for (ax, ay), (bx, by) in zip(pts, pts[1:]):
            dx, dy = bx - ax, by - ay
            t = np.clip(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1)
            best = np.minimum(best, np.hypot(x - ax - t * dx, y - ay - t * dy) - w)
    return best


def stream_y(x):
    return -30 + 1.7 * np.sin(x * .13) * smooth(2, 14, np.abs(x))


def open_dist(x, y):
    return np.min([np.hypot(x - a, y - b) - r for a, b, r in OPEN], axis=0)


def play_dist(x, y):
    """How far outside the playable valley a point is (<= 0 inside)."""
    village = np.hypot(x, y) - 27
    east = np.maximum(np.abs(y - 4.5 - .12 * (x - 40)) - 11.5, x - 58)
    east = np.maximum(east, 10 - x)
    south = np.maximum(np.maximum(np.abs(x) - 21, -54 - y), y + 20)
    return np.minimum(np.minimum(village, east), south)


def height(x, y):
    p = play_dist(x, y)
    h = (noise(x, y, 11, 3) - .5) * 1.3 * smooth(16, 30, np.hypot(x, y))
    h = h + (noise(x, y, 3.2, 8, 2) - .5) * .16
    h = h + .85 * smooth(41, 47, x) * smooth(-6, 4, y)                     # the shrine stands a little higher
    h = h + smooth(0, 13, p) * (6.5 + 7 * noise(x, y, 15, 21)) + smooth(-3, 2, p) * .5
    d = np.abs(y - stream_y(x))
    w = 2.5 + .5 * np.sin(x * .3)
    bank = smooth(w + 2.0, w - .4, d) if False else 1 - smooth(w - .4, w + 2.0, d)
    h = h * (1 - .92 * (1 - smooth(w, w + 7, d))) - bank * 1.35
    flat = 1 - smooth(-.5, 2.5, path_dist(x, y))
    flat = flat * smooth(w + .8, w + 2.4, d)
    return h * (1 - .35 * flat) - .05 * flat


# ---- what stands where: name -> [(x, y, turn, scale)]
def turn_to(x, y, tx, ty):
    """Turn (degrees) that makes a model's front (-y) look at (tx, ty)."""
    return math.degrees(math.atan2(tx - x, -(ty - y)))


HOUSES = [("house_kael", -14, 5, 90, 5.2, 4.4), ("house_elden", 0, 14.2, 0, 6.8, 5.2), ("house_mae", 12.4, 8.6, -48, 5.8, 4.6),
          ("house_b", -10.4, -12.4, turn_to(-10.4, -12.4, -1, -1), 4.6, 4.0), ("house_c", 11.6, -11.4, turn_to(11.6, -11.4, 1, -1), 5.0, 4.2)]
HERBS = [(-10.5, -48.5), (-6.4, -44.2), (-12.6, -44.6), (-2.6, -48.6), (3.4, -46.2), (8.2, -49.4), (12.4, -46.0), (9.6, -43.2)]
PRINTS = [(-4.6, -25.2), (-10.4, -24.8), (-15.8, -24.2)]      # dấu chân tà khí dọc bờ bắc Suối Sấm
PLACES = {
    "start": (-10.6, 4.2), "elden": (1.6, 9.0), "mae": (8.9, 4.6), "bran": (28.4, 3.0), "villager_a": (4.9, 5.0), "villager_b": (7.0, -7.2), "dummy": (-7.4, -4.4),
    "cellar": (-14.5, -1.6), "board": (-3.6, 9.6), "wolf": (40.5, 5.0), "boss": (0, 0), "shrine": (50, 11.5), "bridge": (0, -30), "well": (6.6, 6.4), "golem": (25.0, -4.4), "arena": (32.6, -1.8), "cloaked": (-19.2, -22.6),
}


def props():
    rng, P, solid = np.random.default_rng(42), {}, {"c": [], "b": []}

    def add(name, x, y, turn=0, s=1, r=0, dz=0):
        P.setdefault(name, []).append((x, y, turn % 360, s, dz))
        if r:
            solid["c"].append((x, y, r))
    for name, x, y, t, w, d in HOUSES:
        add(name, x, y, t)
        solid["b"].append((x, y, w / 2 + .15, d / 2 + .15, t))
    add("well", *PLACES["well"], 20, 1, 1.12)
    add("board", *PLACES["board"], 12); solid["b"].append((*PLACES["board"], .75, .12, 12))
    add("dummy", *PLACES["dummy"], turn_to(*PLACES["dummy"], 0, -2), 1.05, .34)
    cx, cy = PLACES["cellar"]
    add("cellar", cx, cy); solid["b"].append((cx, cy + .06, .98, 1.02, 0))
    add("oak_b", -6.6, 9.4, 40, 1.18, .5)
    # palisade with two gates (east and south)
    n = 68
    for i in range(n):
        a = 2 * math.pi * (i + .5) / n
        x, y = math.cos(a) * R_WALL, math.sin(a) * R_WALL
        if min(math.hypot(x - R_WALL, y), math.hypot(x, y + R_WALL)) < 3.05:
            continue
        add("palisade", x, y, math.degrees(a) + 90, 1)
        for k in (-.5, .5):
            solid["c"].append((x - math.sin(a) * k, y + math.cos(a) * k, .52))
    add("gate", R_WALL, 0, 90); add("gate", 0, -R_WALL, 0)
    for s in (-1, 1):
        solid["c"] += [(R_WALL, s * 2.15, .36), (0 + s * 2.15, -R_WALL, .36)]
        solid["c"] += [(R_WALL - q, s * 2.1, .24) for q in (.6, 1.1, 1.6, 2.0)] + [(s * 2.1, -R_WALL + q, .24) for q in (.6, 1.1, 1.6, 2.0)]
    add("bridge", 0, -30)
    lamps = [(-2.4, 6.4), (6.2, -2.0), (-5.6, -1.0), (2.2, -9.4), (14.6, 1.9), (-1.9, -17.8), (24.6, 2.3), (-2.2, -26.4), (2.0, -34.0), (35.2, 5.0)]
    for x, y in lamps:
        d = path_dist(np.array([x + .4, x - .4, x, x]), np.array([y, y, y + .4, y - .4]))
        add("lamp", x, y, [90, -90, 180, 0][int(np.argmin(d))], 1, .16)
    # yards
    for nme, x, y, t, r in [("barrel", -12.6, 8.4, 0, .33), ("barrel", -11.9, 8.7, 40, .33), ("crate", -11.4, 1.5, 12, .4), ("crate", 5.0, 12.6, 20, .4), ("barrel", 4.6, 13.5, 0, .33), ("crate", 14.4, 4.3, -30, .4),
                            ("barrel", 15.3, 4.9, 0, .33), ("cart", 6.8, -15.0, 60, 0), ("hay", -15.4, -9.4, 0, .85), ("hay", -14.0, -7.4, 80, .8), ("crate", -6.7, -13.6, 5, .4), ("barrel", -7.4, -14.6, 0, .33), ("barrel", 8.2, -13.6, 0, .33), ("crate", 26.2, 5.6, 25, .4), ("barrel", 27.0, 6.3, 0, .33),
                            ("stump", 30.4, 5.6, 0, .4), ("stump", 36.4, 8.4, 60, .4), ("stump", 13.8, -48.8, 20, .4), ("brazier", 26.5, 2.0, 0, .34), ("brazier", 50, 11.5, 0, .4)]:
        add(nme, x, y, t, 1, r)
    solid["b"].append((6.8, -15.0, .85, 1.1, 60))
    for x, y, t in [(-17.6, 9.6, 90), (-17.6, 11.9, 90), (-16.4, 13.2, 0), (-14.1, 13.2, 0), (15.6, 12.6, -45), (17.2, 11.0, -45), (-13.4, -15.4, 45), (-15.0, -13.8, 45)]:
        add("fence", x, y, t); solid["b"].append((x, y, 1.12, .1, t))
    for i in range(7):       # stone circle; the gap looks at the path
        a = math.radians(248 + (i + 1) * 45)
        x, y = 50 + math.cos(a) * 5.2, 11.5 + math.sin(a) * 5.2
        add("stone_a" if i % 2 == 0 else "stone_b", x, y, turn_to(x, y, 50, 11.5), 1, .48)
    # paving
    for w, pts in PATHS[:2] + PATHS[2:6]:
        for (ax, ay), (bx, by) in zip(pts, pts[1:]):
            L = math.hypot(bx - ax, by - ay)
            for k in range(int(L / .55)):
                t, off = rng.uniform(0, 1), rng.normal() * w * .42
                x, y = ax + (bx - ax) * t - (by - ay) / L * off, ay + (by - ay) * t + (bx - ax) / L * off
                if abs(off) > w or math.hypot(x, y) > 21 or any(math.hypot(x - q[0], y - q[1]) < .72 for m in "abc" for q in P.get("slab_" + m, [])):
                    continue
                add("slab_" + "abc"[k % 3], x, y, rng.uniform(0, 360), rng.uniform(.75, 1.15))
    # forest
    kept = []
    boxes = [(x, y, math.hypot(w, d) / 2 + 1.2) for _, x, y, _, w, d in HOUSES]
    tries = rng.uniform(0, 1, (9000, 3))
    for u, v, q in tries:
        x, y = X0 + 1.5 + u * (X1 - X0 - 3), Y0 + 1.5 + v * (Y1 - Y0 - 3)
        p, r = float(play_dist(x, y)), math.hypot(x, y)
        if r < R_WALL + 2.2 or path_dist(np.array(x), np.array(y)) < 1.7 or open_dist(x, y) < .6 or abs(y - stream_y(x)) < 4.0:
            continue
        gap = 3.1 if p < -1 else 2.5 if p < 9 else 3.3
        if p < -1 and q > .62:
            continue
        if any((x - a) ** 2 + (y - b) ** 2 < gap * gap for a, b in kept):
            continue
        kept.append((x, y))
        kind = ("oak_a" if q < .1 else "oak_b") if (q < .17 and p < 6) else ("pine_a", "pine_b", "pine_c")[int(q * 997) % 3]
        s = rng.uniform(.82, 1.25) * (1.2 if p > 5 else 1)
        add(kind, x, y, rng.uniform(0, 360), s, (.42 if kind[0] == "o" else .34) * s if p < 4 else 0)
    for x, y, t in [(-17.0, 2.4, 0), (-4.4, 17.2, 60), (16.6, -4.6, 10), (-18.0, -4.8, 100)]:
        add("pine_c", x, y, t, .9, .3)
    # undergrowth
    for name, n, gap, r in [("bush_a", 70, 1.6, .42), ("bush_b", 40, 1.6, .42), ("rock_a", 46, 1.5, .52), ("rock_b", 24, 2.2, .95), ("rock_c", 90, .8, 0), ("mushrooms", 46, 1.0, 0), ("flower_a", 120, .6, 0), ("flower_b", 90, .6, 0), ("flower_c", 90, .6, 0)]:
        k = 0
        for u, v, q in rng.uniform(0, 1, (n * 14, 3)):
            x, y = -26 + u * 84, -55 + v * 78
            if k >= n:
                break
            if play_dist(x, y) > 1.5 or path_dist(np.array(x), np.array(y)) < (.5 if r == 0 else 1.0) or abs(y - stream_y(x)) < 3.6 or abs(math.hypot(x, y) - R_WALL) < .9:
                continue
            if r and (open_dist(x, y) < .4 or math.hypot(x, y) < 16.5):
                continue
            if any(math.hypot(x - a, y - b) < c for a, b, c in boxes) or any((x - c[0]) ** 2 + (y - c[1]) ** 2 < (c[2] + .5) ** 2 for c in solid["c"]) or any(math.hypot(x - a, y - b) < 1.1 for a, b in list(PLACES.values()) + HERBS + PRINTS):
                continue
            if name == "mushrooms" and math.hypot(x, y) < R_WALL:
                continue
            s = rng.uniform(.75, 1.25)
            add(name, x, y, rng.uniform(0, 360), s, r * s)
            k += 1
    # clumps of thick leaves, in drifts of three to seven: at the edge of the paths, by walls and fences, under trees
    drift = 0
    for u, v, q in rng.uniform(0, 1, (2600, 3)):
        cx, cy = -26 + u * 84, -55 + v * 78
        if drift >= 118:
            break
        near = float(path_dist(np.array(cx), np.array(cy)))
        if play_dist(cx, cy) > .5 or near < .55 or (near > 2.2 and q > .30) or open_dist(cx, cy) < -5.4:
            continue
        n0 = 0
        for k in range(3 + int(q * 997) % 5):
            a, r = k * 2.4 + q * 9, .34 * k ** .62
            x, y = cx + math.cos(a) * r, cy + math.sin(a) * r * .8
            if float(path_dist(np.array(x), np.array(y))) < .42 or abs(y - stream_y(x)) < 3.5 or abs(math.hypot(x, y) - R_WALL) < .42 or any(math.hypot(x - a, y - b) < 1.15 for a, b in list(PLACES.values()) + HERBS + PRINTS):
                continue
            if any(math.hypot(x - a, y - b) < c - .9 for a, b, c in boxes) or any((x - c[0]) ** 2 + (y - c[1]) ** 2 < (c[2] + .12) ** 2 for c in solid["c"]):
                continue
            add("tuft_a" if k % 3 else "tuft_b", x, y, rng.uniform(0, 360), rng.uniform(.80, 1.25)); n0 += 1
        drift += n0 > 0
    for x in np.arange(-24, 25, 1.15):      # both banks
        for side in (-1, 1):
            xx = x + rng.uniform(-.5, .5)
            if abs(xx) < 2.6 or rng.uniform() < .35:
                continue
            y = float(stream_y(xx)) + side * rng.uniform(2.3, 3.0)
            it = ("reeds" if rng.uniform() < .6 else "rock_c", xx, y, rng.uniform(0, 360), rng.uniform(.7, 1.1))
            if all(math.hypot(xx - a, y - b) > 1.1 for a, b in PRINTS):      # never on a footprint
                add(*it)
    return P, solid, lamps


def terrain():
    nx, ny = round((X1 - X0) / STEP) + 1, round((Y1 - Y0) / STEP) + 1
    xs, ys = X0 + np.arange(nx) * STEP, Y0 + np.arange(ny) * STEP
    X, Y = np.meshgrid(xs, ys)            # rows go north
    H = height(X, Y)
    v = np.c_[X.ravel(), Y.ravel(), H.ravel()]
    i = (np.arange(ny - 1)[:, None] * nx + np.arange(nx - 1)).ravel()
    faces = np.c_[i, i + 1, i + nx + 1, i + nx].tolist()
    # colours
    pd = path_dist(X, Y) + (noise(X, Y, 1.3, 40, 2) - .5) * 1.1
    n1, n2 = noise(X, Y, 7, 50), noise(X, Y, 1.6, 51, 2)
    grass = hexc("#6ccb62")[None, None] * (1 - n1[..., None]) + hexc("#a2e06a")[None, None] * n1[..., None]
    grass = grass * (.92 + .16 * n2[..., None])
    forest = smooth(-6, 2, play_dist(X, Y))[..., None] * .8
    grass = grass * (1 - forest) + hexc("#4cb878") * (.92 + .16 * n2[..., None]) * forest
    dirt = hexc("#eccb94") * (.92 + .16 * noise(X, Y, .9, 60, 2)[..., None])
    k = (1 - smooth(-.35, .45, pd))[..., None]
    yard = np.max([1 - smooth(-1.4, .6, np.hypot(X - x, Y - y) - math.hypot(w, d) / 2) for _, x, y, _, w, d in HOUSES], axis=0)[..., None] * .7
    plaza = (1 - smooth(4.6, 6.6, np.hypot(X, Y) + (n2 - .5) * 1.8))[..., None]
    k = np.maximum(np.maximum(k, yard), plaza * .92)
    col = grass * (1 - k) + dirt * k
    bank = (1 - smooth(2.2, 4.3, np.abs(Y - stream_y(X))))[..., None]
    col = col * (1 - bank) + hexc("#f4dcaa") * (.94 + .12 * n2[..., None]) * bank
    gy, gx = np.gradient(H, STEP)
    slope = smooth(.75, 1.5, np.hypot(gx, gy))[..., None]
    col = col * (1 - slope) + hexc("#c8b8b4") * (.90 + .2 * n2[..., None]) * slope
    return Piece(v, faces, col.reshape(-1, 3)), H, (nx, ny)
