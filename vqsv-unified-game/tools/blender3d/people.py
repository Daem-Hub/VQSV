"""Kael và dân làng, kiểu chibi: đầu to, má phính, mắt to vẽ trên mặt, tay chân ngắn. Cùng một bộ xương, khác tóc, áo và một nét vui riêng.
Kael theo prototype/assets/characters/kael_pixel_v2.png (tóc đen rối, khăn đỏ, áo xanh viền kem, la bàn bên hông trái); Elden, Mae, Bran và dân làng lấy
màu tóc, màu áo từ npc_*_sheet.webp của bản 2D. Dáng chibi, băng cá nhân, kính tròn, nón rơm, nơ, lông vũ là thêm mới (TRIAL)."""
import math

import numpy as np

from kit import (Model, Piece, few, block, box, chain, cone, cut, decal, ell, ellipse2, front_of, grid_piece, hexc, lathe, lock, loft, ring, rod, rot, smooth_path, soft, stroke2, tint, union)

SKIN, INK = "#ffe1c8", "#3a2a3c"
SKINS = ("#ffcfa8", "#ffd8be", "#ffe1c8", "#ffe2cc", "#ffe6d4")


# name: (parent, head, tail); .L is the character's left (+x)
def skeleton(h=1.0, w=1.0):
    b = {
        "root": (None, (0, 0, 0), (0, 0, .1)),
        "hips": ("root", (0, 0, .345), (0, 0, .42)),
        "spine": ("hips", (0, 0, .42), (0, 0, .54)),
        "chest": ("spine", (0, 0, .54), (0, 0, .67)),
        "head": ("chest", (0, 0, .715), (0, 0, 1.2)),
        "eyes": ("head", (0, -.24, .945), (0, -.30, .945)),
        "scarf1": ("chest", (.09, .10, .70), (.18, .17, .64)),
        "scarf2": ("scarf1", (.18, .17, .64), (.26, .22, .54)),
        "scarf3": ("scarf2", (.26, .22, .54), (.31, .25, .42)),
    }
    for s, x in ((".L", 1), (".R", -1)):
        b["arm" + s] = ("chest", (x * .118 * w, 0, .645), (x * .196 * w, .005, .530))
        b["fore" + s] = ("arm" + s, (x * .196 * w, .005, .530), (x * .250 * w, -.020, .420))
        b["hand" + s] = ("fore" + s, (x * .250 * w, -.020, .420), (x * .268 * w, -.028, .355))
        b["leg" + s] = ("hips", (x * .072 * w, 0, .335), (x * .076 * w, -.005, .200))
        b["shin" + s] = ("leg" + s, (x * .076 * w, -.005, .200), (x * .078 * w, .005, .062))
        b["foot" + s] = ("shin" + s, (x * .078 * w, .005, .062), (x * .084 * w, -.10, .03))
    return b


# ---------------------------------------------------------------- the head
C, RAD = np.array([0, .005, 1.0]), np.array([.288, .264, .262])
HEAD = [ell(C, RAD), ell((0, -.028, .892), (.236, .212, .152))]
HK = .12
front = front_of(HEAD, HK)
EYE = (.112, .938)


def mix(a, b, k):
    return hexc(a) * (1 - k) + hexc(b) * k


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def fade(a, b, lo=-.7, hi=.7):
    """bottom colour a -> top colour b."""
    return lambda u, v: mix(a, b, smooth(lo, hi, v)[:, None])


def paint(outline, x, z, lift, color, bones="head", rings=4, **kw):
    return decal(outline, (x, z), front, lift, color, rings=rings, bones=bones, **kw)


def flip(o, s):
    return np.asarray(o) * np.array([s, 1.0])


def eyes(iris=("#7a5cff", "#2c1f5c"), w=1.0, h=1.0, look=0.0, lash=0, lid=0.0, white="#ffffff"):
    out = []
    for s in (-1, 1):
        x, z = s * EYE[0], EYE[1]
        P = lambda o, dx, dz, lift, c, r=4, **k: out.append(paint(flip(o, s), x + s * dx, z + dz, lift, c, bones="eyes", rings=r, **k))
        P(ellipse2(.052 * w, .070 * h, 32, 2.35, 1 - lid), 0, 0, .0020, fade(white, "#cfd3ea", .15, 1.0), 6)
        P(ellipse2(.0405 * w, .0610 * h, 30, 2.15, 1 - lid), -.004 + look, -.002, .0034, iris[1], 5)
        P(ellipse2(.0365 * w, .0570 * h, 30, 2.15, 1 - lid), -.004 + look, -.002, .0046, fade(iris[0], iris[1], -.75, .55), 6)
        P(ellipse2(.0185 * w, .0300 * h, 22), -.004 + look, .004, .0058, "#1c1426", 3)
        P(ellipse2(.0220 * w, .0125 * h, 20, 2, .5), -.004 + look, -.040 * h, .0058, lambda u, v: mix(iris[0], "#ffffff", .42)[None].repeat(len(u), 0), 2)
        P(ellipse2(.0145 * w, .0190 * h, 20, turn=-12), -.018 * w + look, .024 * h * (1 - lid), .0074, "#c4c4c4", 2, glow=True)
        P(ellipse2(.0072 * w, .0090 * h, 14), .014 * w + look, -.022 * h, .0074, "#a8a8a8", 2, glow=True)
        top = .070 * h * (1 - lid)
        P(stroke2([(-.052 * w, top * .42), (-.030 * w, top * .93), (.008 * w, top * 1.06), (.040 * w, top * .82), (.057 * w, top * .40)], [.0022, .0056, .0074, .0074, .0026], 18), 0, 0, .0066, INK, 2)
        for i in range(lash):
            P(stroke2([(.044 * w, top * (.72 - .30 * i)), (.062 * w, top * (.86 - .34 * i)), (.074 * w, top * (1.06 - .36 * i))], [.0046, .0034, .0008], 8), 0, 0, .0070, INK, 2)
    return out


def brows(color, tilt=0.0, thick=1.0, z=1.058, up=.012):
    return [paint(flip(stroke2([(-.036, -tilt * .5), (.002, up), (.040, tilt * .5)], [.0050 * thick, .0088 * thick, .0036 * thick], 12), s), s * .112, z, .0030, color, rings=2) for s in (-1, 1)]


def mouth(kind="smile", z=.848, size=1.0):
    k = size
    if kind == "smile":
        return [paint(stroke2([(-.034 * k, .010 * k), (-.016 * k, -.005 * k), (.016 * k, -.005 * k), (.034 * k, .010 * k)], [.0028, .0050, .0050, .0028], 16), 0, z, .0026, "#a34a45", rings=2)]
    if kind == "cat":
        return [paint(stroke2([(-.036, .009), (-.024, -.007), (-.007, -.006), (0, .007), (.007, -.006), (.024, -.007), (.036, .009)], [.0022, .0030, .0030, .0026, .0030, .0030, .0022], 26) * 1.15, 0, z, .0026, "#a34a45", rings=2)]
    if kind == "o":
        return [paint(ellipse2(.014 * k, .017 * k, 18), 0, z, .0026, fade("#ff8f86", "#8f3038"), rings=3)]
    # an open grin: a D on its side, tongue, upper teeth, maybe one funny tooth
    o = np.array([(-.050 * k, .014 * k), (-.024 * k, .009 * k), (.024 * k, .009 * k), (.050 * k, .014 * k), (.044 * k, -.012 * k), (.026 * k, -.031 * k), (0, -.037 * k), (-.026 * k, -.031 * k), (-.044 * k, -.012 * k)])
    out = [paint(o, 0, z, .0026, "#8a2f3c", rings=4), paint(ellipse2(.026 * k, .014 * k, 18), 0, z - .025 * k, .0040, "#ff8b8f", rings=2)]
    if kind == "fang":
        out.append(paint(np.array([(-.034, .0125), (-.016, .0095), (-.026, -.010)]) * k, 0, z, .0044, "#ffffff", rings=2))
    elif kind == "gap":
        out += [paint(np.array([(-.022, .010), (-.002, .009), (-.003, -.007), (-.020, -.006)]) * k, 0, z, .0044, "#ffffff", rings=2), paint(np.array([(.005, .009), (.022, .010), (.020, -.006), (.006, -.007)]) * k, 0, z, .0044, "#ffffff", rings=2)]
    else:
        out.append(paint(np.array([(-.040, .0130), (-.022, .0092), (.022, .0092), (.040, .0130), (.032, .0010), (-.032, .0010)]) * k, 0, z, .0044, "#ffffff", rings=2))
    return out


def blush(skin, color="#ff8f8a", size=1.0, marks=True):
    out = []
    for s in (-1, 1):
        out.append(paint(ellipse2(.043 * size, .026 * size, 24), s * .176, .862, .0012, lambda u, v: mix(skin, color, (.62 * np.clip(1 - np.hypot(u, v), 0, 1) ** .8)[:, None]), rings=6))
        if marks:
            out += [paint(stroke2([(-.004, -.010), (.004, .010)], [.0018, .0018], 5), s * (.164 + .015 * i), .864, .0026, "#e8706c", rings=2) for i in range(2)]
    return out


def freckles():
    return [paint(ellipse2(.0050, .0044, 10), s * x, z, .0026, "#d98a5c", rings=2) for s in (-1, 1) for x, z in ((.125, .876), (.146, .866), (.160, .884))]


def skull(skin=SKIN, ears=True):
    nose = [ell((0, float(front(0, .895)[0]) - .001, .895), (.016, .013, .012))]
    out = [soft(HEAD + nose + [cone((0, .012, .70), (0, .005, .78), .066, .080)], skin, k=.05, res=.0115, tris=2400, bones="head", shade=.04)]
    if ears:
        for s in (-1, 1):
            out.append(soft([ell((s * .286, .022, .925), (.030, .042, .054), rot(0, s * 10, 0))], skin, res=.0095, tris=240, bones="head", shade=.1))
            out.append(soft([ell((s * .304, .006, .926), (.012, .024, .034), rot(0, s * 10, 0))], "#f7a58a", res=.007, tris=120, bones="head", shade=.4))
    return out


# ---------------------------------------------------------------- hair: a smooth cap and big, clean locks
def hp(az, el, r=1.0):
    """Point on the head: az 0 = front, 90 = the character's left; el up from the ear line."""
    a, e = math.radians(az), math.radians(el)
    return C + np.array([math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)]) * (RAD + .012) * r


def swoop(az0, el0, az1, el1, r0=1.0, r1=1.12, flick=1.6, n=6):
    """A path that hugs the skull and then lifts off it."""
    return [hp(az0 + (az1 - az0) * t, el0 + (el1 - el0) * t, r0 + (r1 - r0) * t ** flick) for t in np.linspace(0, 1, n)]


def hair_colors(c, dark=.70, light=.30):
    b = hexc(c)
    k = light * .55 * (.22 + .78 * b.max() ** .5)      # dark hair keeps its depth
    return tuple(np.clip(q, 0, 1) for q in (b * dark, b + (1 - b) * k + b * light * .6, b * 1.04))


def locks(rows, color, thick=.030):
    cols = hair_colors(color)
    out = []
    for r in rows:
        a0, e0, a1, e1, r0, r1, w = r[:7]
        out.append(lock(swoop(a0, e0, a1, e1, r0, r1, *(r[8:9] or [])), w, r[7] if len(r) > 7 and r[7] else thick, cols, ("from", C), bones="head", shade=.55))
    return out


def cap(color, cuts=(), grow=1.035, low=.78):
    base = hexc(color)

    def col(v):                        # a soft band of light round the crown, as in the 2D sheet
        q = (v - C) / RAD
        el = np.degrees(np.arcsin(np.clip(q[:, 2] / np.maximum(np.linalg.norm(q, axis=1), 1e-6), -1, 1)))
        az = np.arctan2(q[:, 0], -q[:, 1])
        k = np.exp(-((el - 47 - 4 * np.sin(az * 9)) / 7.5) ** 2)[:, None] * .5
        d = smooth(-35, 30, el)[:, None]
        return (base * (.86 + .14 * d)) * (1 - k) + np.clip(base * 1.5 + .16, 0, 1) * k
    s = cut(ell(C + (0, .010, .012), RAD * grow + .010), ell((0, -.30, .915), (.270, .215, .172)), ell((0, -.215, .80), (.40, .200, .215)), ell((0, -.02, low - .12), (.36, .30, .14)), *cuts)
    return soft([s], col, res=.0115, tris=2600, bones="head", shade=.6, kind="hair")


def mop(color, tufts, cuts=(), grow=1.03, k=.022, tris=5200, tip=.30):
    """Hair as one soft shape, like a vinyl toy: a cap with thick tufts melted into it. tufts: (az, el, az, el, r0, r1, width, flick); cuts = shapes taken away."""
    base = hexc(color)
    parts = [ell(C + (0, .012, .012), RAD * grow + .010)]
    for a0, e0, a1, e1, r0, r1, w, *fl in tufts:
        q = np.array(swoop(a0, e0, a1, e1, r0, r1, *(fl or [1.7]), n=7))
        parts += chain(q, w * np.array([.70, .96, 1, .90, .70, .45, .19]))
    whole = cut(union(parts, k), ell((0, -.30, .915), (.270, .215, .172)), ell((0, -.215, .80), (.40, .200, .215)), ell((0, -.02, .66), (.36, .30, .14)), *cuts)

    def col(v):
        q = (v - C) / RAD
        r = np.linalg.norm(q, axis=1)
        el = np.degrees(np.arcsin(np.clip(q[:, 2] / np.maximum(r, 1e-6), -1, 1)))
        az = np.arctan2(q[:, 0], -q[:, 1])
        band = np.exp(-((el - 44 - 5 * np.sin(az * 5)) / 9) ** 2)[:, None] * .42
        out = smooth(1.05, 1.36, r)[:, None] * tip
        low = smooth(-45, 25, el)[:, None]
        c = base * (.84 + .16 * low)
        return np.clip((c * (1 - band) + (base * 1.5 + .13) * band) * (1 - out) + (base * 1.35 + .10) * out, 0, 1)
    return soft([whole], col, res=.0105, tris=tris, bones="head", shade=.5, kind="hair")


def spiky(color, seed=5, ahoge=True):
    """The tousled mop of kael_pixel_v2.png: a fringe of clean locks in front, big soft tufts behind."""
    rng = np.random.default_rng(seed)
    T = []
    for el0, el1, n, r1, w, ph in ((16, -44, 9, 1.16, .058, .0), (44, -14, 8, 1.36, .062, .5), (70, 20, 6, 1.48, .062, .1)):
        for i in range(n):
            a = 92 + (i + ph) * 180 / (n - 1 + ph)
            T.append((a, el0, a + rng.uniform(-9, 9), el1 + rng.uniform(-5, 5), .95, r1 + rng.uniform(-.04, .05), w, 1.8))
    T += [(-40, 66, -86, 34, .98, 1.36, .050), (62, 66, 98, 36, .98, 1.38, .050), (150, 84, 200, 50, 1.0, 1.52, .052, 1.9), (-150, 84, -112, 52, 1.0, 1.48, .050, 1.9)]
    P = [mop(color, T)]
    # fringe, swept from a parting a little to one side; then the locks in front of the ears
    P += locks([(-10, 76, -80, -6, 1.0, 1.10, .066), (-6, 78, -56, 2, 1.02, 1.12, .066), (0, 78, -32, 6, 1.04, 1.13, .064), (6, 78, -9, 3, 1.05, 1.14, .058), (14, 78, 14, 9, 1.05, 1.12, .054), (22, 78, 38, 4, 1.03, 1.13, .064), (30, 78, 60, 1, 1.02, 1.12, .066), (34, 76, 82, -6, 1.0, 1.10, .066)], color)
    P += locks([(s * 84, 24, s * 78, -30, 1.0, 1.05, .044, .028, 1.3) for s in (-1, 1)], color)
    if ahoge:                           # the lock that never lies down
        P.append(lock([hp(10, 82, .98), hp(20, 84, 1.22), hp(-30, 80, 1.42), hp(-52, 66, 1.46)], .030, .018, hair_colors(color), ("from", C), n=11, bones="head"))
        P.append(lock([hp(170, 80, .98), hp(165, 80, 1.20), hp(140, 72, 1.36)], .032, .018, hair_colors(color), ("from", C), bones="head"))
    return P


# ---------------------------------------------------------------- clothes
def skirt(z1, z0, r1, r0, color, slit=0, fold=.05, folds=8, wall=.012, t0=0.0, t1=1.0, grow=0.0, S=56, R=7, oval=.88, bones=("hips", "leg.L", "leg.R"), ph=0.0, scallop=0.0, **kw):
    """Hanging cloth from the waist (z1, radius r1) to the hem (z0, r0), with ripples; slit = half angle in degrees open at the front;
    t0..t1 = the part of it to build (a trim is a thin strip with grow > 0)."""
    S, R = few(S, 20), max(3, few(R, 3))
    t = np.linspace(t0, t1, R)[:, None]
    s = math.radians(slit) * (.25 + .75 * t)
    u = np.linspace(0, 1, S if slit else S + 1)[None]
    if not slit:
        u = u[:, :-1]
    th = s + (2 * math.pi - 2 * s) * u
    rad = (r1 + (r0 - r1) * (t * .55 + .45 * t ** 1.8)) * (1 + fold * t ** 1.4 * np.cos(folds * th + ph)) + grow
    z = z1 + (z0 - z1) * t + scallop * t ** 6 * np.cos(folds * th + ph)
    mk = lambda r: np.stack([np.sin(th) * r, -np.cos(th) * r * oval, np.broadcast_to(z, th.shape)], -1)
    O, I = mk(rad), mk(rad - wall - grow)
    n = th.shape[1]
    v, F = np.vstack([O.reshape(-1, 3), I.reshape(-1, 3)]), []
    N, last = R * n, n if not slit else n - 1
    for j in range(R - 1):
        for i in range(last):
            k = (i + 1) % n
            a, b, c, d = j * n + i, j * n + k, (j + 1) * n + k, (j + 1) * n + i
            F += [[d, c, b, a], [N + a, N + b, N + c, N + d]]
        if slit:
            F += [[j * n, N + j * n, N + (j + 1) * n, (j + 1) * n], [(j + 1) * n + n - 1, N + (j + 1) * n + n - 1, N + j * n + n - 1, j * n + n - 1]]
    for i in range(last):
        k = (i + 1) % n
        a, b = (R - 1) * n + i, (R - 1) * n + k
        F.append([b, a, N + a, N + b][::-1])
        if t0 > 0:
            F.append([i, k, N + k, N + i][::-1])
    # outward check on the first quad
    p = [v[q] for q in F[0]]
    if np.dot(np.cross(p[1] - p[0], p[2] - p[0]), [p[0][0], p[0][1], 0]) < 0:
        F = [f[::-1] for f in F]
    return Piece(v, F, color, bones=list(bones), **kw)


def hem(share, color, *a, **kw):
    kw = {**kw, "t0": 1 - share, "t1": 1.015, "grow": kw.get("grow", .006), "R": 3}
    return skirt(*a, color, **kw)


def torso(color, w=1.0, belly=0.0, collar=None):
    z = [.335, .40, .47, .54, .60, .655, .70]
    r = [(.140 * w + belly * .8, .122 + belly), (.142 * w + belly, .124 + belly * 1.2), (.136 * w + belly * .8, .118 + belly), (.130 * w, .110), (.128 * w, .104), (.112 * w, .092), (.070, .066)]
    out = [loft([(0, 0, q) for q in z], r, color, 28, 13, bones=["hips", "spine", "chest"])]
    if collar:
        out.append(loft([(0, -.004, .672), (0, -.006, .700), (0, -.004, .716)], [(.100, .088), (.092, .084), (.078, .072)], collar, 24, 5, bones="chest"))
    return out


def belt(z, r, color, h=.024, buckle="#ffd257", front_y=None, bones="hips", oval=.88):
    out = [loft([(0, 0, z - h), (0, 0, z - h * .7), (0, 0, z + h * .7), (0, 0, z + h)], [(r - .008, (r - .008) * oval), (r + .007, (r + .007) * oval), (r + .007, (r + .007) * oval), (r - .008, (r - .008) * oval)], color, 30, bones=bones)]
    if buckle:
        y = -(r + .010) * oval
        out += [block((0, y, z), (.058, .014, .050), buckle, .010, seg=2, bones=bones), block((0, y - .006, z), (.030, .010, .024), color, .004, bones=bones)]
    return out


def sleeve(s, a, b, r0, r1, color, bones, fold=.03, puff=0.0, sides=18):
    """Cloth from a to b (fractions along shoulder - elbow - wrist, 0..2)."""
    sk = skeleton(1, WIDTH[0])
    S, E, H = (np.array(sk[n + s][1]) for n in ("arm", "fore", "hand"))
    q = lambda t: S + (E - S) * t if t <= 1 else E + (H - E) * (t - 1)
    ts = np.linspace(a, b, 7)
    rs = [r0 + (r1 - r0) * i / 6 + puff * math.sin(math.pi * min(1, i / 6 * 1.08)) for i in range(7)]
    pts = [q(t) for t in ts]
    if a < 0:                           # a rounded shoulder
        pts, rs = [pts[0] - (pts[1] - pts[0]) * .16] + pts, [rs[0] * .55] + rs
    return loft(pts, rs, color, sides, 12, fold=fold, folds=6, bones=bones)


WIDTH = [1.0]


def arms(sleeve_c, cuff=None, glove=None, skin=SKIN, long=False, bulk=1.0, puff=.012):
    out = []
    sk = skeleton(1, WIDTH[0])
    for s, x in ((".L", 1), (".R", -1)):
        up, both, low = ["chest", "arm" + s], ["arm" + s, "fore" + s], "fore" + s
        k = bulk
        if long:
            out.append(sleeve(s, -.10, 1.82, .056 * k, .082 * k, sleeve_c, ["chest", "arm" + s, "fore" + s], puff=puff * .4))
            if cuff:
                out.append(sleeve(s, 1.72, 1.90, .083 * k, .088 * k, cuff, low, 0))
        else:
            out.append(sleeve(s, -.10, 1.02, .056 * k, .062 * k, sleeve_c, up + [low], puff=puff))
            if cuff:
                out.append(sleeve(s, .94, 1.20, .066 * k, .064 * k, cuff, both, 0, puff=.010))
            if not glove:
                out.append(sleeve(s, .96, 2.12, .046 * k, .036 * k, skin, [low, "hand" + s], 0))
            else:
                out.append(sleeve(s, 1.10, 1.96, .048 * k, .046 * k, glove, low, 0, puff=.004))
                out.append(sleeve(s, 1.80, 1.98, .052 * k, .054 * k, glove, low, 0, puff=.004))
        H, T = np.array(sk["hand" + s][1]), np.array(sk["hand" + s][2])
        d = (T - H) / np.linalg.norm(T - H)
        palm = H + d * .038
        out.append(soft([ell(palm, (.044, .040, .046)), cone(palm + d * .010, palm + d * .040, .036, .026), cone(palm + (x * -.018, -.030, .006), palm + (x * -.030, -.046, -.020), .017, .015)], skin, k=.022, res=.0085, tris=420, bones="hand" + s, shade=.6))
    return out


def legs(trouser, boot, trim, sole="#7a4a30", bare=None, lace=None):
    sk = skeleton(1, WIDTH[0])
    out = []
    for s, x in ((".L", 1), (".R", -1)):
        L, K, A = (np.array(sk[n + s][1]) for n in ("leg", "shin", "foot"))
        ax = A[0]
        out.append(loft([L + (0, 0, .03), L * .5 + K * .5, K, K * .45 + A * .55], [.078, .076, .066, .060], trouser, 18, 9, bones=["hips", "leg" + s, "shin" + s]))
        out.append(loft([K + (0, 0, -.022), K * .5 + A * .5, A + (0, .004, .02)], [.070, .067, .064], boot, 18, 7, bones="shin" + s))
        out.append(soft([ell((ax * 1.05, -.036, .060), (.070, .108, .058)), ell((ax * 1.03, .030, .062), (.062, .062, .060))], boot, k=.05, res=.0115, tris=700, bones="foot" + s))
        out.append(loft([(ax * 1.05, -.030, -.002), (ax * 1.05, -.030, .008), (ax * 1.05, -.030, .024), (ax * 1.05, -.030, .030)], [(.066, .104), (.075, .114), (.075, .114), (.068, .106)], sole, 26, bones="foot" + s))
        if trim:
            out.append(loft([K + (0, 0, -.050), K + (0, 0, -.040), K + (0, 0, -.012), K + (0, 0, -.002)], [.068, .080, .082, .068], trim, 20, bones="shin" + s))
        if lace:
            out += [block((ax * 1.05, -.100 + .030 * i, .104 + .012 * i), (.048, .012, .010), lace, .004, R=rot(35, 0, 0), bones="foot" + s) for i in range(2)]
    return out


def scarf(color, tails=True, tip=None):
    out = []
    a = np.linspace(0, 2 * math.pi, 33)[:-1]
    for z, r, w, tilt, k in ((.722, .128, .036, .012, 1.0), (.694, .140, .038, -.014, .93)):
        rows = []
        for t in a:                    # a rolled ring with soft creases, thicker in front
            c = np.array([math.sin(t) * r * 1.02, -math.cos(t) * r * .92, z - tilt * math.cos(t)])
            o = np.array([math.sin(t), -math.cos(t), 0])
            q = np.arange(12) * 2 * math.pi / 12
            m = w * (1 + .16 * max(0, math.cos(t))) * (1 + .07 * np.cos(3 * q + 5 * t))
            rows.append(c + np.outer(np.cos(q) * m, o) + np.outer(np.sin(q) * m * .80, (0, 0, 1)))
        rows.append(rows[0])
        out.append(grid_piece(rows, mix(color, "#000000", 1 - k) if k < 1 else color, caps=(False, False), bones="chest"))
    if tails:
        out.append(soft([ell((.078, .112, .706), (.038, .034, .036))], color, res=.0095, tris=240, bones="chest"))
        for dx, dz, l in ((0, 0, 1.0), (-.040, -.022, .82)):
            p = [np.array(q) + (dx, 0, dz) for q in [(.085, .115, .702), (.145, .160, .672), (.205, .195, .610), (.255, .222, .535), (.255 + .05 * l, .245, .535 - .10 * l)]]
            out.append(loft(p, [(.022, .014), (.036, .012), (.044, .011), (.050, .010), (.052, .008)], color, 12, 15, up=(-.5, -.6, .6), bones=["scarf1", "scarf2", "scarf3"]))
            if tip:
                out.append(loft([p[3] * .25 + p[4] * .75, p[4] * 1.0 + (p[4] - p[3]) * .04], [(.054, .013), (.054, .011)], tip, 12, 4, up=(-.5, -.6, .6), bones="scarf3"))
    return out


def strap(color, side=1, k=1.0, w=.020, bones=("hips", "spine", "chest")):
    """A band over one shoulder and under the other arm."""
    a = np.linspace(0, 2 * math.pi, 31)
    rows = []
    for t in a:
        z = .53 + side * .135 * math.sin(t)
        rr = np.interp(z, [.34, .40, .54, .60, .655, .70], [.146, .146, .134, .133, .116, .082]) * k + .004
        c = np.array([math.sin(t) * rr, -math.cos(t) * rr * .86, z])
        o = np.array([math.sin(t), -math.cos(t), 0])
        up = np.array([-side * .55 * math.cos(t), -side * .55 * math.sin(t) * .3, 1.0]); up /= np.linalg.norm(up)
        rows.append([c + o * .008 - up * w * .8, c + o * .012, c + o * .008 + up * w * .8, c - o * .010 + up * w, c - o * .010 - up * w])
    return grid_piece(rows, color, caps=(False, False), bones=list(bones))


def compass_at(c, turn, s=1.25):
    R = rot(90, 0, turn)
    out = [lathe([(0, -.012), (.036, -.012), (.043, -.004), (.043, .008), (.036, .014), (.033, .012)], "#ffc63d", 22).moved(R, c, s), lathe([(0, .0105), (.033, .0105)], "#fff6dc", 22).moved(R, c, s),
           block((0, 0, .0125), (.009, .046, .003), "#ff4d43", .001).moved(R, c, s), soft([ring((0, .052, .0), .010, .004)], "#ffc63d", res=.003, tris=160).moved(R, c, s)]
    for p in out:
        p.bones = "hips"
    return out


def star2(r=1.0, n=5, inner=.48):
    return np.array([(math.sin(i * math.pi / n) * r * (1 if i % 2 == 0 else inner), math.cos(i * math.pi / n) * r * (1 if i % 2 == 0 else inner)) for i in range(n * 2)])


def flower(c, r, petals, eye, R=None, n=5, bones="head"):
    R = np.eye(3) if R is None else R
    P = [soft([ell(np.array(c) + R @ np.array([math.sin(a) * r * .62, 0, math.cos(a) * r * .62]), (r * .46, r * .24, r * .46), R) for a in np.arange(n) * 2 * math.pi / n], petals, k=r * .12, res=r * .15, tris=420, bones=bones),
         soft([ell(np.array(c) + R @ np.array([0, -r * .16, 0]), (r * .34, r * .26, r * .34), R)], eye, res=r * .14, tris=120, bones=bones)]
    return P


# ---------------------------------------------------------------- the cast
def kael():
    teal, cream, leather, red, hair = "#1fa8a0", "#fff2d2", "#b8703c", "#f2453d", "#4b4470"
    P = skull() + eyes(("#a58bff", "#35246e")) + brows("#3b3358", .006, 1.1) + mouth("fang", size=.86) + blush(SKIN)
    # a sticking plaster over yesterday's scratch
    P += [paint(ellipse2(.030, .0125, 24, 3.4, turn=24), .150, .912 - .075, .0034, "#ffe0a8", rings=3), paint(ellipse2(.0105, .0105, 14, 3, turn=24), .150, .837, .0046, "#f7bd7c", rings=2)]
    P += spiky(hair)
    P += torso(teal, collar=cream)
    a = dict(slit=20, fold=.045, folds=7, ph=3.1)
    P += [skirt(.425, .255, .140, .212, teal, **a), hem(.17, cream, .425, .255, .140, .212, **a)]
    P += arms(teal, cream, leather)
    P += legs("#4a5590", leather, "#e0a05c")
    P += belt(.415, .146, leather) + [strap("#c98148", 1)]
    P += scarf(red, tip="#fff2d2")
    P += compass_at((.158, -.098, .345), 50)
    # a small bag at the other hip
    P += [block((-.168, .010, .335), (.050, .110, .088), "#d9955a", .020, seg=3, bones="hips"), block((-.180, .010, .358), (.040, .116, .050), "#b8703c", .016, seg=2, bones="hips"), block((-.202, .010, .338), (.010, .026, .022), "#ffd257", .005, bones="hips")]
    return P, skeleton()


def elden():
    robe, wine, cream, white, skin = "#a8683c", "#b8405a", "#fff0cc", "#f4f1fb", "#ffd8be"
    P = skull(skin) + eyes(("#7fc4e8", "#2c4a72"), .80, .74, lid=.12) + blush(skin, marks=False)
    # hair: thin on top, clouds at the sides; big brows; a beard like a cloud
    bald = [ell((0, -.14, 1.20), (.225, .245, .165)), ell((0, -.26, 1.09), (.262, .200, .130))]
    P.append(mop(white, [(s * a, 26, s * (a + 6), -22, .97, r, .056, 1.8) for s in (-1, 1) for a, r in ((84, 1.24), (112, 1.32), (142, 1.34))] + [(178, 26, 178, -26, .97, 1.32, .058, 1.8)] +
                 [(s * a, 60, s * (a + 6), 16, .97, r, .054, 1.9) for s in (-1, 1) for a, r in ((98, 1.36), (128, 1.44), (160, 1.42))], cuts=bald, tip=.10))
    P.append(lock([hp(0, 78, .99), hp(8, 82, 1.16), hp(-26, 84, 1.30), hp(-44, 70, 1.30)], .026, .016, hair_colors(white), ("from", C), bones="head"))
    for s in (-1, 1):
        P.append(soft([cone((s * .062, float(front(.062, 1.040)[0]) - .006, 1.040), (s * .150, float(front(.150, 1.052)[0]) - .008, 1.052), .021, .019), cone((s * .150, float(front(.150, 1.052)[0]) - .008, 1.052), (s * .196, -.205, 1.018), .018, .006)], white, k=.012, res=.008, tris=300, bones="head"))
    y = lambda x, z: float(front(abs(x), z)[0])
    puff = [ell((x, y(x, z) + .006, z), r) for x, z, r in [(0, .800, .070), (.075, .812, .064), (-.075, .812, .064), (.142, .845, .056), (-.142, .845, .056), (.196, .890, .044), (-.196, .890, .044)]] + [ell((x, -.182, z), r) for x, z, r in [(0, .725, .078), (.066, .742, .066), (-.066, .742, .066), (.030, .655, .060), (-.034, .650, .056), (0, .590, .046), (.006, .545, .030)]]
    P.append(soft(puff, tint(white, .03, 12, 1, bottom="#d9d4ea", top="#ffffff", z0=.52, z1=.84), k=.030, res=.0115, tris=2600, bones=["head", "head", "chest"]))
    P += [lock([(s * .006, -.246, .868), (s * .050, -.262, .862), (s * .104, -.248, .850), (s * .150, -.226, .872)], .026, .020, hair_colors(white, .92), (0, -1, .2), bones="head") for s in (-1, 1)]
    P.append(soft([ell((0, -.252, .897), (.028, .024, .023))], "#ffb08c", res=.0075, tris=200, bones="head"))
    # round glasses
    for s in (-1, 1):
        yy = y(.112, .938) - .024
        P.append(soft([ring((s * .108, yy, .938), .066, .0058, R=rot(90, 0, s * 14))], "#ffc63d", res=.0046, tris=620, bones="head"))
        P.append(rod((s * .176, yy + .018, .945), (s * .284, .0, .945), .0045, "#ffc63d", sides=6, bones="head"))
    P.append(rod((-.044, y(0, .94) - .026, .944), (.044, y(0, .94) - .026, .944), .0048, "#ffc63d", sides=6, bones="head"))
    P += torso(robe, 1.03, .012)
    P += [skirt(.44, .060, .146, .215, wine, fold=.05, folds=9)]
    a = dict(slit=26, fold=.045, folds=8, ph=3.1)
    P += [skirt(.445, .105, .152, .238, robe, **a), hem(.09, cream, .445, .105, .152, .238, **a)]
    P += arms(robe, cream, None, skin, long=True, bulk=1.06)
    P += legs(wine, "#8a5a3a", None)
    P += belt(.432, .156, "#7a4630", buckle="#ffd257")
    P += scarf(cream, tails=False)
    # the staff: a crook with a small round lamp
    H = np.array(skeleton()["hand.R"][2])
    x, yy = H[0] - .010, H[1] - .030
    P.append(loft([(x, yy, .02), (x - .008, yy, .40), (x + .006, yy, .80), (x - .012, yy, 1.04), (x + .010, yy, 1.17), (x + .062, yy, 1.20), (x + .094, yy, 1.14)], [.018, .019, .019, .022, .020, .016, .012], tint("#b5794a", .08, 18), 10, 26, up=(0, 1, 0), bones="hand.R"))
    P += [soft([ell((x + .096, yy, 1.070), (.042, .042, .046))], "#ffc85a", res=.0095, tris=300, glow=True, bones="hand.R"), lathe([(.030, .036), (.034, .046), (.012, .062), (0, .064)], "#8a5a3a", 14, (x + .096, yy, 1.070), bones="hand.R")]
    P += [lock([(x + .002, yy - .010, 1.0), (x + .030, yy - .030, .965), (x + .050, yy - .030, .92)], .020, .006, "#7ccf5a", (0, -1, 0), bones="hand.R")]
    return P, skeleton()


def mae():
    dress, apron, hair, skin = "#ffc53d", "#fffaf0", "#ff86b0", "#ffe6d4"
    P = skull(skin) + eyes(("#ff9a62", "#8a3040"), 1.02, 1.0, lash=2) + brows("#d85a86", -.004, .8) + mouth("open", size=.80) + blush(skin, "#ff7f92", 1.1)
    P.append(mop(hair, [(a, 12, a, -40, .97, 1.07, .058, 1.5) for a in range(92, 272, 22)] + [(a, 52, a, 0, .98, 1.10, .062, 1.6) for a in range(103, 262, 26)], k=.030, tip=.16))
    P += locks([(-4, 76, -72, -4, .99, 1.07, .070), (-2, 74, -44, 14, 1.0, 1.09, .066), (2, 72, -16, 17, 1.01, 1.09, .062), (8, 72, 14, 16, 1.01, 1.09, .062), (12, 74, 44, 13, 1.0, 1.09, .066), (14, 76, 72, -4, .99, 1.07, .070)], hair, .026)
    P += locks([(s * 82, 18, s * 74, -62, .97, 1.04, .046, .030, 1.2) for s in (-1, 1)], hair)
    for s in (-1, 1):                    # two buns like steamed buns, each tied with a ribbon
        c = C + np.array([s * .205, .035, .215])
        q = np.array([s * .62, .06, .78])
        P.append(soft([ell(c + q * .075, .098)], tint(hair, .03, 9, 1, top="#ffb3cc", z0=c[2] + .02, z1=c[2] + .20), res=.0115, tris=900, bones="head"))
        P += [lock([c + q * .045 + np.array(p) for p in pts], .024, .014, hair_colors(hair, .8, .5), ("from", c + q * .05), bones="head") for pts in ([(s * .075, -.050, .02), (s * .04, -.088, .055), (-s * .03, -.070, .09)], [(-s * .055, -.060, .0), (-s * .01, -.095, .03), (s * .055, -.070, .06)])]
        P.append(soft([ring(c + q * .010, .062, .015, R=rot(0, s * 38, 0))], "#5cc9a7", res=.0085, tris=420, bones="head"))
    P += flower((-.170, float(front(.17, 1.115)[0]) - .012, 1.125), .052, "#ffffff", "#ffc53d", rot(-20, 0, -34))
    P += [lock([(-.150, -.222, 1.10), (-.110, -.258, 1.095), (-.075, -.262, 1.115)], .020, .006, "#6fce62", (0, -1, .3), bones="head")]
    P += torso(dress, .94, collar="#fffaf0")
    P += [skirt(.43, .135, .134, .238, dress, fold=.06, folds=9), hem(.10, "#ff9f3d", .43, .135, .134, .238, fold=.06, folds=9)]
    # apron: a strip of the same skirt, open at the back
    a = skirt(.43, .175, .140, .240, apron, fold=.06, folds=9, grow=.007)
    keep = np.abs(np.arctan2(a.v[:, 0], -a.v[:, 1])) < 1.02
    a.faces = [f for f in a.faces if all(keep[i] for i in f)]
    P.append(a)
    P += [paint2(o, c) for o, c in ((star2(.030, 5, .60), "#ff86b0"),)]
    P += arms(dress, apron, None, skin, puff=.022, bulk=.95)
    P += legs("#fffaf0", "#d9683f", "#ff9f6a")
    P += belt(.425, .142, "#ff8a3d", .018, None)
    bow = [lock([(0, .128, .425), (s * .07, .172, .470), (s * .125, .168, .430), (s * .040, .140, .415)], .036, .014, "#ff8a3d", (0, 1, .2), bones="hips") for s in (-1, 1)] + [lock([(s * .008, .134, .42), (s * .035, .180, .34), (s * .060, .200, .25)], .026, .008, "#ff8a3d", (0, 1, .2), bones="hips") for s in (-1, 1)]
    P += bow
    # herb basket on the left arm
    c = np.array([.300, -.075, .375])
    P.append(lathe([(.070, -.055), (.092, -.01), (.100, .035), (.108, .042), (.100, .050), (.088, .036)], tint("#dba05c", .08, 30), 20, c, bones="fore.L"))
    P.append(soft([ring(c + (0, 0, .035), .090, .0095, R=rot(90, 0, 70), squash=1)], "#c98a48", res=.0085, tris=420, bones="fore.L"))
    P.append(soft([ell(c + (dx, dy, .05), r) for dx, dy, r in [(.03, .02, .045), (-.03, .025, .042), (0, -.035, .044), (.045, -.03, .034)]], tint("#7fdc6a", .1, 40), k=.01, res=.0115, tris=600, bones="fore.L"))
    P += flower(c + (.02, -.045, .10), .026, "#ff9ec0", "#fff0a0", rot(-60, 0, 0), bones="fore.L") + flower(c + (-.045, -.01, .098), .024, "#9fd8ff", "#fff0a0", rot(-70, 0, 0), bones="fore.L")
    return P, skeleton()


def _axes(q):
    a = np.cross((0, 0, 1), q)
    a = a / max(np.linalg.norm(a), 1e-6)
    return q, a, np.cross(q, a)


def paint2(o, color):                    # a badge on the apron
    y = lambda x, z: -(.140 + (.240 - .140) * ((.43 - z) / .255 * .55 + .45 * ((.43 - z) / .255) ** 1.8) + .012) * .88 * np.cos(np.asarray(x) / .19) ** .9
    return decal(o, (.0, .315), y, .010, color, rings=2, bones="hips")


def bran():
    coat, cream, hair, skin = "#3f7fe0", "#fff0d0", "#a8602f", "#ffcfa8"
    WIDTH[0] = 1.10
    P = skull(skin) + eyes(("#8fce5a", "#2f5a34"), .94, .92) + brows("#8a4a22", .004, 2.1, 1.046) + mouth("gap", size=1.06) + blush(skin, "#ff8560", 1.0, marks=False) + freckles()
    P += spiky(hair, 9, False)
    # stubble-free chin, a short tuft of beard
    P.append(soft([ell((0, -.186, .775), (.050, .040, .034)), cone((0, -.200, .772), (.006, -.222, .728), .030, .006)], hair, k=.02, res=.0085, tris=420, bones="head"))
    band = []
    for t in np.linspace(-1.75, 1.75, 23):                # it goes under the hair at the back
        c = C + np.array([math.sin(t) * .306, -math.cos(t) * .284 + .004, .090 + .030 * math.cos(t)])
        o = np.array([math.sin(t), -math.cos(t), .25])
        band.append([c + o * .022 + (0, 0, z) if i < 3 else c - o * .02 + (0, 0, z) for i, z in enumerate((-.030, 0, .030, .028, -.028))])
    P.append(grid_piece(band, "#ff8a2c", bones="head"))
    P += [lock([(.02 * s, .330, 1.060), (.060 * s, .410, 1.00), (.095 * s, .425, .90)], .036, .012, "#ff8a2c", (0, 1, .2), bones="head") for s in (-1, 1)]
    P += [lock([(-.246, -.110, 1.115), (-.325, -.070, 1.240), (-.360, .010, 1.370)], .036, .010, ("#ffffff", "#fff6e0", "#ff5a4a"), (-.6, -.7, .2), bones="head"), lock([(-.250, -.085, 1.105), (-.345, -.030, 1.180), (-.400, .050, 1.265)], .030, .010, ("#ffffff", "#e8f4ff", "#3f7fe0"), (-.6, -.7, .2), bones="head")]
    P += torso(coat, 1.10, .020, collar=cream)
    a = dict(slit=18, fold=.04, folds=7, ph=3.1)
    P += [skirt(.425, .240, .160, .226, coat, **a), hem(.18, cream, .425, .240, .160, .226, **a)]
    P += arms(coat, cream, "#c9803f", skin, bulk=1.10)
    P += legs("#8a6248", "#a8623a", "#fff0d0")
    P += belt(.415, .168, "#c9803f") + [strap("#a8623a", -1, 1.19)]
    P += scarf("#ff8a2c", tails=False)
    # bow and quiver on the back
    P.append(loft([(-.27, .20, .25), (-.255, .225, .40), (-.16, .235, .55), (-.05, .235, .66), (.08, .235, .76), (.21, .225, .83), (.33, .20, .84)], [.010, .017, .020, .024, .020, .017, .010], "#b5713c", 10, 26, up=(0, 1, 0), bones="chest"))
    P.append(rod((-.27, .20, .25), (.33, .20, .84), .004, "#fff6e0", sides=5, bones="chest"))
    P.append(rod((.02, .19, .40), (.135, .20, .66), .046, "#d9683f", .054, 14, bones="chest"))
    for i, (dx, dy) in enumerate([(0, 0), (.024, .014), (-.020, .016)]):
        P.append(rod((.125 + dx, .20 + dy, .62), (.182 + dx, .208 + dy, .76), .006, "#e8d0a0", sides=5, bones="chest"))
        P.append(block((.176 + dx, .207 + dy, .748), (.030, .007, .056), ("#ff5a4a", "#5cc9a7", "#ffd257")[i], .003, R=rot(0, 24, 0), bones="chest"))
    b = skeleton(1, 1.10)
    WIDTH[0] = 1.0
    return P, b


def villager(kind):
    """Cô Lan (khăn trùm vàng, nơ to) and Anh Tùng (tóc xanh lá, nón rơm)."""
    if kind == "a":
        skin, dress, cream, hair = "#ffe2cc", "#c86ad0", "#fff2dc", "#7a4a3a"
        P = skull(skin, ears=False) + eyes(("#c98a5c", "#5a2e2a"), 1.0, .96, lash=1) + brows("#7a4a3a", -.004, .85) + mouth("open", size=.72) + blush(skin, "#ff8a96", 1.15)
        P.append(cap(hair, grow=1.02))
        P += locks([(-16, 36, -62, 3, 1.0, 1.05, .056), (-4, 36, -30, 12, 1.0, 1.06, .056), (4, 36, 8, 13, 1.0, 1.06, .050), (10, 36, 36, 11, 1.0, 1.06, .056), (18, 36, 64, 2, 1.0, 1.05, .056)], hair, .018)
        k = cut(ell(C + (0, .022, .020), RAD * 1.10 + .012), ell((0, -.330, .930), (.300, .270, .225)), ell((0, -.05, .66), (.4, .30, .14)))
        P.append(soft([k], "#ffcf4a", res=.0105, tris=3600, bones="head", shade=.6))
        for i in range(70):              # white dots sitting on the cloth
            u, a = 1 - 2 * (i + .5) / 70, i * 2.39996
            q = np.array([math.cos(a) * math.sqrt(1 - u * u), math.sin(a) * math.sqrt(1 - u * u), u])
            c = C + (0, .022, .020) + q * (RAD * 1.10 + .012)
            if k[0](c[None] - q * .006)[0] < -.003 and c[2] > .84:
                _, side, up = [np.array(m) for m in _axes(q)]
                a2 = np.arange(12) * math.pi / 6
                P.append(Piece(np.vstack([c + q * .004 + np.outer(np.cos(a2) * .021, side) + np.outer(np.sin(a2) * .021, up), c + q * .0055]), [[m, (m + 1) % 12, 12] for m in range(12)], "#ffffff", bones="head", shade=.3))
        P += [lock([(s * .010, .240, .800), (s * .085, .290, .850), (s * .150, .285, .800), (s * .050, .250, .770)], .046, .020, "#ffcf4a", (0, 1, .1), bones="head") for s in (-1, 1)] + [lock([(s * .012, .245, .79), (s * .05, .29, .70), (s * .07, .30, .61)], .036, .012, "#ffcf4a", (0, 1, .1), bones="head") for s in (-1, 1)]
        P += torso(dress, .95, collar=cream)
        P += [skirt(.43, .120, .136, .246, dress, fold=.06, folds=9), hem(.11, cream, .43, .120, .136, .246, fold=.06, folds=9)]
        P += arms(dress, cream, None, skin, puff=.020, bulk=.96) + legs(cream, "#8a5a9a", None) + belt(.425, .143, "#ffcf4a", .018, None)
        return P, skeleton()
    skin, shirt, cream, hair = "#f5be92", "#e2574c", "#fff0cc", "#6cc43c"
    P = skull(skin) + eyes(("#e0a04a", "#6a3a22"), .92, .90) + brows("#3f8a2a", .0, 1.5) + mouth("open", size=1.0) + blush(skin, "#ff8a70", 1.0, marks=False) + freckles()
    P.append(mop(hair, [(a, 24, a + 5, -26, .97, 1.24, .056, 1.8) for a in range(84, 280, 24)], tip=.20))
    P += locks([(-6, 60, -70, 0, .95, 1.08, .062), (-2, 58, -42, 10, .95, 1.10, .060), (4, 58, -14, 14, .95, 1.10, .056), (12, 58, 14, 12, .95, 1.10, .056), (22, 60, 42, 10, .95, 1.10, .060), (26, 60, 70, 0, .95, 1.08, .062)], hair, .026)
    # straw hat, a little too big, pushed back
    H = rot(-13, 4, 0)
    hc = C + np.array([0, .030, .110])
    straw = lambda v: hexc("#ffdf8a") * (.90 + .12 * (np.sin(np.arctan2(v[:, 0], v[:, 1]) * 46) > 0) * 1.0 + .06 * np.sin(np.linalg.norm(v - hc, axis=1) * 230))[:, None]
    prof = [(.300, -.004), (.400, -.012), (.470, .004), (.480, .014), (.470, .020), (.395, .008), (.302, .018), (.290, .060), (.262, .150), (.200, .200), (.100, .222), (0, .226)]
    P.append(lathe(prof, "#ffdf8a", 40, angle=60).moved(H, hc)); P[-1].color = straw(P[-1].v); P[-1].bones = "head"
    P.append(lathe([(.300, .016), (.311, .020), (.300, .066), (.288, .064)], "#e2574c", 40, angle=60).moved(H, hc)); P[-1].bones = "head"
    P += [lock([hc + H @ np.array(q) for q in ((.300, .02, .05), (.36, .04, .13), (.40, .05, .22))], .026, .006, "#6cc43c", (.5, -.8, 0), bones="head")]
    P += torso(cream, 1.03, .010)
    # dungarees
    blue = "#4f86d8"
    P += [loft([(0, 0, .285), (0, 0, .30), (0, 0, .36), (0, 0, .44), (0, 0, .505), (0, 0, .512)], [(.140, .122), (.160, .142), (.168, .150), (.164, .147), (.152, .136), (.136, .120)], blue, 30, 12, bones=["hips", "spine"])]
    P += [block((0, -.130, .548), (.150, .020, .120), blue, .016, seg=2, R=rot(8, 0, 0), bones="chest"), block((0, -.143, .540), (.070, .012, .050), "#3f70bd", .012, seg=2, R=rot(8, 0, 0), bones="chest")]
    for s in (-1, 1):
        P.append(loft([(s * .058, -.118, .600), (s * .066, -.082, .680), (s * .066, .010, .712), (s * .058, .080, .670), (s * .044, .110, .56), (s * .030, .124, .46)], [(.018, .010)] * 6, blue, 8, 20, up=[(0, -1, .5)] * 6 + [(0, -.6, 1)] * 5 + [(0, 1, .6)] * 9, bones="chest"))
        P.append(soft([ell((s * .058, -.136, .596), (.014, .008, .014))], "#ffd257", res=.006, tris=90, bones="chest"))
    P += arms(cream, "#f0dcae", None, skin, bulk=1.03) + legs(blue, "#8a5a3a", "#cfe0ff")
    P += scarf(shirt, tails=False)
    return P, skeleton()


def cloaked():
    """Kẻ trùm áo choàng (MQ005): chỉ thấy hai đốm mắt dưới mũ trùm. Dáng lùn tịt nên vừa bí ẩn vừa hơi buồn cười."""
    dark, mid, trim = "#4a3a78", "#6a55a8", "#ffca4a"
    P = [soft([ell((0, .004, .965), (.268, .238, .245))], "#130c22", res=.018, tris=700, bones="head")]
    hood = cut(union([ell((0, .015, 1.005), (.325, .305, .300)), cone((0, .13, 1.20), (0, .33, 1.40), .165, .055), cone((0, .33, 1.40), (.03, .47, 1.30), .055, .016), ell((0, .02, .77), (.262, .230, .10))], .09), ell((0, -.300, .955), (.226, .200, .212)), ell((0, .004, .965), (.274, .246, .252)))
    P.append(soft([hood], tint(dark, .04, 6, 2, top=mid, bottom=dark, z0=.75, z1=1.35), res=.0125, tris=4200, bones=["head", "head", "chest"]))
    face = front_of([ell((0, .004, .965), (.268, .238, .245))], .01)
    for s in (-1, 1):
        o = np.array([(-.052, -.016), (-.030, -.034), (.012, -.036), (.044, -.014), (.056, .026), (.018, .014), (-.024, -.002)]) * [s, 1]
        P.append(decal(o, (s * .098, .965), face, .004, "#e08aff", rings=3, glow=True, bones="eyes"))
        P.append(decal(ellipse2(.011, .015, 14), (s * .094, .946), face, .008, "#ffffff", rings=2, glow=True, bones="eyes"))
    P += torso(dark)
    a = dict(slit=9, fold=.055, folds=9, ph=3.1, bones=("chest", "spine", "hips", "leg.L", "leg.R"), scallop=.012)
    P += [skirt(.735, .035, .120, .300, tint(dark, .03, 6, 2, top=mid, z0=.1, z1=.8), R=12, S=72, **a), hem(.055, trim, .735, .035, .120, .300, S=72, **a)]
    P += arms(dark, trim, None, "#2a2046", long=True, bulk=1.1) + legs(dark, "#332858", None)
    P += [soft([ell((0, -.150, .725), (.032, .022, .032))], trim, res=.008, tris=260, bones="chest"), decal(star2(.016, 4, .4), (0, .725), lambda x, z: np.full(len(np.atleast_1d(x)), -.172), .001, "#b8405a", rings=2, bones="chest")]
    return P, skeleton()


PEOPLE = {"cloaked": cloaked, "kael": kael, "elden": elden, "mae": mae, "bran": bran, "villager_a": lambda: villager("a"), "villager_b": lambda: villager("b")}


def build(name):
    pieces, bones = PEOPLE[name]()
    for p in pieces:
        p.kind = p.kind or ("skin" if isinstance(p.color, str) and p.color in SKINS else "cloth")
    return Model(name, pieces, bones, ao=.62, reach=.16)
