"""Nhà cửa, cây cối và đồ vật của Làng Sương Mù. Mỗi hàm trả về các mảnh; gốc toạ độ ở mặt đất, mặt trước nhìn về -y."""
import math

import numpy as np

from kit import Model, Piece, bell, block, box, chain, cone, cut, ell, hexc, lathe, ring, rod, rot, soft, tint

WOOD, WOOD2, STONE, PLASTER, WARM = "#7a4722", "#a8682f", "#8f8580", "#f4ecd8", "#ffb14a"
R_ = lambda seed: np.random.default_rng(seed)


def shade(c, k):
    return np.clip(hexc(c) * k, 0, 1)


def place(pieces, t=(0, 0, 0), rz=0, s=1):
    return [p.moved(rot(0, 0, rz), t, s) for p in pieces]


def lantern(c, size=1.0):
    x, y, z = c
    k = size
    return [soft([ell((x, y, z), (.055 * k, .055 * k, .075 * k))], "#ffc870", res=.012 * k, tris=160, glow=True),
            block((x, y, z + .088 * k), (.15 * k, .15 * k, .026 * k), "#33261f", .006), block((x, y, z - .088 * k), (.13 * k, .13 * k, .024 * k), "#33261f", .006),
            lathe([(.075 * k, .1 * k), (.02 * k, .16 * k), (0, .165 * k)], "#33261f", 8, c)] + \
           [rod((x + dx * k, y + dy * k, z - .085 * k), (x + dx * k, y + dy * k, z + .085 * k), .007 * k, "#33261f", sides=4) for dx in (-.055, .055) for dy in (-.055, .055)]


def window(x, y, z, w, h, turn=0, shutter=None, seed=0):
    """A lit window on a wall; turn = degrees around z (0 looks to -y)."""
    P = [Piece([(-w / 2, -.03, -h / 2), (w / 2, -.03, -h / 2), (w / 2, -.03, h / 2), (-w / 2, -.03, h / 2)], [[0, 1, 2, 3]],
               lambda v: hexc("#ff9a3a") * (1 - np.clip((v[:, 2:3] / h + .5), 0, 1)) + hexc("#ffd890") * np.clip((v[:, 2:3] / h + .5), 0, 1), glow=True)]
    P += [block((0, -.045, 0), (.035, .05, h), WOOD, .005), block((0, -.045, .02), (w, .05, .035), WOOD, .005)]
    P += [block((sx * (w / 2 + .03), -.05, 0), (.075, .11, h + .13), WOOD2, .012) for sx in (-1, 1)] + [block((0, -.05, h / 2 + .035), (w + .2, .13, .08), WOOD2, .012), block((0, -.08, -h / 2 - .04), (w + .26, .2, .07), WOOD2, .014)]
    if shutter:
        for sx in (-1, 1):
            P += [block((sx * (w / 2 + .25), -.045, -.0), (.30, .045, h + .04), shutter, .01), block((sx * (w / 2 + .25), -.075, h * .25), (.28, .025, .05), shade(shutter, .7), .005), block((sx * (w / 2 + .25), -.075, -h * .25), (.28, .025, .05), shade(shutter, .7), .005)]
        rng = R_(seed)
        P.append(block((0, -.16, -h / 2 - .02), (w + .1, .17, .13), "#5b3b26", .015))
        P += [soft([ell((dx, -.17 + rng.uniform(-.03, .03), -h / 2 + .10 + rng.uniform(-.02, .03)), rng.uniform(.05, .075)) for dx in np.linspace(-w / 2, w / 2, 7)], tint("#4f7a3e", .3, 25), k=.02, res=.022, tris=360)]
        P += [soft([ell((dx, -.215, -h / 2 + .125 + rng.uniform(0, .05)), .026)], rng.choice(["#d8566a", "#f0c65a", "#e8e2f0"]), res=.013, tris=40) for dx in np.linspace(-w / 2, w / 2, 6)]
    return place(P, (x, y, z), turn)


def door(x, y, h=1.95, w=1.0, color="#7a4a2c", turn=0):
    P = [block((0, -.02, h / 2), (w, .08, h), color, .01)]
    P += [block((dx, -.065, h / 2), (w / 5 - .015, .03, h - .06), shade(color, k), .006) for dx, k in zip(np.linspace(-w * .4, w * .4, 5), (1, .86, 1.08, .9, 1.02))]
    P += [block((0, -.09, z), (w * .92, .02, .07), "#2e2a30", .005) for z in (.35, h - .35)]
    P += [block((s * (w / 2 + .07), -.04, h / 2), (.15, .18, h + .06), WOOD, .02) for s in (-1, 1)] + [block((0, -.04, h + .09), (w + .42, .22, .17), WOOD, .025)]
    P += [soft([ring((w * .33, -.10, h * .48), .045, .011, R=rot(90, 0, 0))], "#c9a04a", res=.009, tris=160), block((0, -.38, .06), (w + .5, .62, .14), STONE, .04)]
    return place(P, (x, y, 0), turn)


def roof(w, d, z0, rise, color, seed=0, over=.42, rows=9, bend=.16):
    """Gable roof (ridge along x) laid with single shingles; flares out at the eaves and sags a little at the ridge."""
    rng, P = R_(seed), []
    half = d / 2 + over
    L = w + 2 * over * .8
    cols = max(6, int(L / .36))

    def prof(t):            # t: 0 ridge .. 1 eave -> (out, height)
        return half * t, rise * (1 - t) - bend * math.sin(math.pi * t) * rise * .5
    V, F, C, base = [], [], [], hexc(color)
    for side in (-1, 1):
        for r in range(rows):
            t0, t1 = r / rows, min(1.02, (r + 1.45) / rows)
            (o0, h0), (o1, h1) = prof(t0), prof(t1)
            for c in range(cols + (r % 2)):
                x = -L / 2 + (c + .5 - (r % 2) * .5) * L / cols
                xa, xb = max(-L / 2, x - L / cols * .5 + .008), min(L / 2, x + L / cols * .5 - .008)
                if xb - xa < .05:
                    continue
                sag = lambda q: -.09 * (1 - (2 * q / L) ** 2) * (1 - t0)
                j, up, low = rng.uniform(-.02, .035), .035 + rng.uniform(0, .022), rng.uniform(-.03, .03)
                pts = [(xa, side * o0, h0 + .045 + sag(xa)), (xb, side * o0, h0 + .045 + sag(xb)), (xb, side * (o1 + j), h1 + up + low * .5 + sag(xb)), (xa, side * (o1 + j), h1 + up - low * .5 + sag(xa))]
                b = len(V)
                n = np.array([0, side * rise, half]) / math.hypot(rise, half)
                V += pts + [tuple(np.array(p) - n * .05) for p in pts[2:]]
                q = [[b, b + 1, b + 2, b + 3], [b + 3, b + 2, b + 4, b + 5], [b + 1, b + 4, b + 2], [b, b + 3, b + 5]]
                F += [f if side < 0 else f[::-1] for f in q]
                k = rng.uniform(.72, 1.22) * (1 - .25 * (r / rows < .12))
                moss = max(0, rng.uniform(-1.6, 1)) * (r / rows)
                col = base * k * (1 - moss * .5) + hexc("#4c6a3a") * moss * .5
                C += [col] * 6
    Vz = np.array(V) + (0, 0, z0)
    C = np.array(C)
    # faces must look outwards whatever the side
    P.append(Piece(Vz, [f[::-1] for f in F], C, angle=30))
    P[-1].faces = orient(Vz, P[-1].faces, np.array([0, 0, z0 + rise * .25]))
    # underside, ridge logs, barge boards
    for side in (-1, 1):
        pts = [prof(t) for t in np.linspace(0, 1, 6)]
        for sx in (-1, 1):
            x = sx * (L / 2 - .02)
            for (a, b), (c, e) in zip(pts, pts[1:]):
                P.append(rod((x, side * a, z0 + b - .01), (x, side * c, z0 + e - .01), .062, tint(WOOD, .1, 9), sides=6))
        xs, ts = np.linspace(-L / 2 + .04, L / 2 - .04, 7), np.linspace(0, 1, 8)
        v = np.array([(x, side * prof(t)[0], z0 + prof(t)[1] - .015 - .09 * (1 - (2 * x / L) ** 2) * (1 - t) - .06 * math.sin(math.pi * min(1, t * 1.05))) for t in ts for x in xs])
        q = [[r * 7 + i, r * 7 + i + 1, r * 7 + i + 8, r * 7 + i + 7] for r in range(7) for i in range(6)]
        P.append(Piece(v, orient(v, q, np.array([0, 0, z0 + rise * 3])), "#4a3626"))
        P.append(Piece(v + (0, 0, .03), orient(v, q, np.array([0, 0, z0 - 9])), shade(color, .55)))
    P += [rod((x0, 0, z0 + rise - .09 * (1 - (2 * x0 / L) ** 2) + .05), (x1, 0, z0 + rise - .09 * (1 - (2 * x1 / L) ** 2) + .05), .085, shade(color, .75), sides=8) for x0, x1 in zip(np.linspace(-L / 2 - .1, L / 2 + .1, 7)[:-1], np.linspace(-L / 2 - .1, L / 2 + .1, 7)[1:])]
    return P


def tiled(w, d, z0, rise, color, seed=0, over=.62, flare=.30, tile=.34, rows=9):
    """Curved hip roof with rolled tiles, like prototype/assets/scenery/apothecary.png: short ridge, eaves turned up at the corners."""
    rng, base = R_(seed), hexc(color)
    X, Y, hr = w / 2 + over, d / 2 + over, w * .27
    hi, lo = np.clip(base * 1.55 + .05, 0, 1), base * .34

    def surf(front, u, t):          # u = metres along the eave, t = 0 ridge .. 1 eave
        half = hr + (X - hr) * t if front else Y * t
        u = np.clip(u, -half, half)
        c = np.abs(u) / max(X if front else Y, .01)
        z = rise * (1 - t) ** 1.0 - rise * .42 * np.sin(np.pi * np.clip(t, 0, 1)) * .62 + flare * c ** 4 * t ** 2
        return (u, -Y * t, z) if front else (hr + (X - hr) * t, u, z)
    P, sub = [], np.array([-.5, -.30, -.12, .12, .30])
    prof, glow = np.array([0, .040, .072, .072, .040]), np.array([.0, .45, .95, 1, .55])
    for side in range(4):
        front = side % 2 == 0
        E = X if front else Y
        n = max(4, round(2 * E / tile))
        us = np.concatenate([((np.arange(n)[:, None] + .5 + sub) * 2 * E / n - E).ravel(), [E]])
        pr, gl = np.concatenate([np.tile(prof, n), [0]]), np.concatenate([np.tile(glow, n), [0]])
        jit = np.append(np.repeat(rng.uniform(.82, 1.16, (rows, n)), 5, axis=1), np.ones((rows, 1)), axis=1)
        V, C, F, m = [], [], [], len(us)
        for r in range(rows):
            for t, lift, dim in ((r / rows, .0, .62), ((r + 1.0) / rows, .055, 1.12)):
                for i, u in enumerate(us):
                    x, y, z = surf(front, u, t)
                    half = hr + (X - hr) * t if front else Y * t
                    k = 1.0 if abs(u) < half - .02 else .3
                    V.append((x, y, z + z0 + pr[i] * k + lift))
                    g = gl[i] * dim
                    C.append(np.clip((lo * (1 - g) + base * g if g < .7 else base + (hi - base) * (g - .7) / .5) * jit[r][i], 0, 1))
        rowsV = rows * 2
        for r in range(rowsV - 1):
            for i in range(m - 1):
                q = [r * m + i, (r + 1) * m + i, (r + 1) * m + i + 1, r * m + i + 1]
                P4 = [V[j] for j in q]
                if np.ptp([v[0 if front else 1] for v in P4]) > .012:
                    F.append(q)
        last = (rowsV - 1) * m           # thickness of the eave
        b = len(V)
        for i in range(m):
            x, y, z = V[last + i]
            V.append((x * .995, y * .995, z - .11 - pr[i] * .6)); C.append(lo)
        F += [[last + i, b + i, b + i + 1, last + i + 1] for i in range(m - 1)]
        v = np.array(V)
        F = orient(v, F, np.array([0, 0, z0 - 3.0]))
        pc = Piece(v, F, np.array(C), angle=50)
        P.append(pc.moved(rot(0, 0, 0 if side < 2 else 180), (0, 0, 0)))
    # underside, ridge and hips with round end tiles
    trim = tint(color, .1, 8, seed)
    ts = np.linspace(0, 1, 8)
    for sx in (-1, 1):
        for sy in (-1, 1):
            pts = []
            for t in ts:
                x, y, z = surf(True, 1e9, t)
                pts.append((sx * x, sy * y, z + z0 + .09))
            P.append(soft(chain(pts, [.13] * 7 + [.15]), trim, k=.01, res=.045, tris=260))
            P.append(soft([ell(pts[-1], (.17, .17, .16))], np.clip(base * 1.3, 0, 1), res=.05, tris=90))
    P.append(soft([cone((-hr - .05, 0, z0 + rise + .10), (hr + .05, 0, z0 + rise + .10), .15)] + [ell((s * (hr + .10), 0, z0 + rise + .15), (.19, .2, .24)) for s in (-1, 1)], trim, k=.03, res=.05, tris=420))
    v = [(sx * (X - .06), sy * (Y - .06), z0 - .02) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    P.append(Piece(np.array(v), [[3, 2, 1, 0]], "#4a2c1a"))
    for t in np.linspace(-1, 1, 11):
        P += [block((t * (X - .3), sy * (d / 2 + over * .5), z0 - .07), (.10, over * .95, .11), "#8a5024", .015) for sy in (-1, 1)]
    return P


def orient(v, faces, centre, inward=False):
    out = []
    for f in faces:
        a, b, c = v[f[0]], v[f[1]], v[f[2]]
        n = np.cross(b - a, c - a)
        out.append(f if (n @ ((a + b + c) / 3 - centre) > 0) != inward else f[::-1])
    return out


def noren_door(x, y, color, h=2.0, w=1.15):
    """An open shop door with a split cloth curtain and a flask on it."""
    P = [block((0, .02, h / 2), (w, .05, h), "#2a140c", 0)]
    P += [block((s * (w / 2 + .09), -.05, h / 2), (.18, .22, h + .06), WOOD2, .025) for s in (-1, 1)] + [block((0, -.06, h + .10), (w + .5, .26, .19), WOOD2, .03)]
    P += [block((s * w * .255, -.13, h - .36), (w * .47, .025, .66), color, .008) for s in (-1, 1)] + [block((0, -.125, h - .06), (w, .03, .10), shade(color, .75), .008)]
    P += [soft([cone((0, -.155, h - .42), (0, -.155, h - .24), .085, .022), cone((0, -.155, h - .24), (0, -.155, h - .16), .024, .03)], "#eafff2", k=.01, res=.014, tris=260)]
    P += [block((0, -.38, .06), (w + .5, .62, .14), STONE, .04)]
    P += [soft([ell((0, -.0, h * .30), (w * .3, .03, h * .22))], "#c8702a", res=.04, tris=100, glow=True)]
    return place(P, (x, y, 0))


def house(w, d, h, rise, roofc, seed=0, plaster=PLASTER, shutter="#46606e", doorc="#7a4a2c", chimney=1, sign=None, porch=False, noren=None):
    rng, P = R_(seed), []
    # stone footing
    for side in range(4):
        L = w if side % 2 == 0 else d
        n = int(L / .42)
        for r in range(2):
            for i in range(n):
                u = -L / 2 + (i + .5 + (r % 2) * .3) * L / n
                if u > L / 2:
                    continue
                off = (d if side % 2 == 0 else w) / 2 + .04
                P.append(block(tuple(rot(0, 0, 90 * side) @ np.array([u, -off, .12 + r * .2])), (L / n * rng.uniform(.88, .99), .2, .21), shade(STONE, rng.uniform(.62, 1.02)), .04, R=rot(0, 0, 90 * side)))
    P.append(block((0, 0, h / 2 + .2), (w, d, h - .2), tint(plaster, .0, 2.2, seed, top=shade(plaster, .80), bottom=shade(plaster, .92), z0=.3, z1=h), .02, shade=.12))
    # timber frame
    beam = tint(WOOD, .14, 6, seed)
    for sx in (-1, 1):
        for sy in (-1, 1):
            P.append(block((sx * w / 2, sy * d / 2, h / 2 + .15), (.2, .2, h - .1), beam, .03))
    for sy in (-1, 1):
        P += [block((0, sy * (d / 2 + .01), h - .06), (w + .24, .17, .18), beam, .03), block((0, sy * (d / 2 + .01), h * .5), (w, .11, .11), beam, .02)]
        for sx in (-1, 1):
            P.append(rod((sx * (w / 2 - .1), sy * (d / 2 + .02), h * .52), (sx * (w / 2 - h * .42), sy * (d / 2 + .02), h - .12), .055, beam, sides=4))
    for sx in (-1, 1):
        P += [block((sx * (w / 2 + .01), 0, h - .06), (.17, d + .2, .18), beam, .03), block((sx * (w / 2 + .01), 0, h * .5), (.11, d, .11), beam, .02)]
    P += tiled(w, d, h + .06, rise * .80, roofc, seed)
    dx = -w * .20 if w > 4 else 0
    P += noren_door(dx, -d / 2 - .05, noren) if noren else door(dx, -d / 2 - .05, color=doorc)
    P += window(w * .24, -d / 2 - .03, h * .58, .85, .85, 0, shutter, seed)
    P += window(-w / 2 - .03, 0, h * .58, .8, .8, -90, shutter, seed + 1) + window(w / 2 + .03, 0, h * .58, .8, .8, 90, shutter, seed + 2) + window(w * .05, d / 2 + .03, h * .58, .8, .8, 180, None)
    P += [rod((dx + .86, -d / 2, 2.12), (dx + .86, -d / 2 - .34, 2.16), .022, "#2e2a30", sides=5)] + lantern((dx + .86, -d / 2 - .32, 1.94))
    if chimney:
        cx, cy, top = w * .30 * chimney, d * .16, h + rise * 1.10
        z = h + rise * .12
        while z < top:
            P.append(block((cx + rng.uniform(-.015, .015), cy + rng.uniform(-.015, .015), z + .1), (.62, .62, .2), shade(STONE, rng.uniform(.65, 1)), .045))
            z += .2
        P += [block((cx, cy, z + .03), (.78, .78, .12), shade(STONE, .8), .03), block((cx, cy, z + .1), (.4, .4, .02), "#120f12", 0)]
    if porch:
        P += [rod((x, -d / 2 - 1.15, 0), (x, -d / 2 - 1.15, 2.35), .075, beam, sides=8) for x in (dx - .95, dx + 1.25)]
        for i in range(8):
            P.append(block((dx + .15 + (i - 3.5) * .32, -d / 2 - .66, 2.47), (.30, 1.45, .06), shade(roofc, rng.uniform(.7, 1.1)), .015, R=rot(14, 0, 0)))
    if sign:
        x = dx - 1.0
        P += [rod((x, -d / 2, 2.35), (x, -d / 2 - .95, 2.35), .035, WOOD, sides=6), block((x, -d / 2 - .58, 1.98), (.05, .62, .48), "#2a8a7c", .02)] + [block((x, -d / 2 - .58, 1.98 + dz), (.062, .72 if dz else .05, .05), WOOD2, .01) for dz in (-.25, .25)]
        P += [rod((x, -d / 2 - y, 2.2), (x, -d / 2 - y, 2.35), .01, "#2e2a30", sides=4) for y in (.38, .78)]
        if sign == "herb":
            for s in (-1, 1):
                P.append(soft([ell((x + s * .035, -d / 2 - .58 + dy, 1.98 + dz), (.014, .05, .095), rot(a, 0, 0)) for dy, dz, a in ((0, .06, 0), (-.08, 0, 42), (.08, 0, -42))] + [cone((x + s * .035, -d / 2 - .58, 1.80), (x + s * .035, -d / 2 - .58, 2.05), .011)], "#e8f6d8", k=.004, res=.011, tris=260))
    # vines climbing one corner
    vx, vy = w / 2 + .06, -d / 2 - .06
    P.append(soft([ell((vx + rng.uniform(-.55, .08), vy + rng.uniform(-.05, .06), z), rng.uniform(.10, .19)) for z in np.linspace(.2, h * .92, 15)], tint("#3f5e34", .35, 9, seed), k=.05, res=.045, tris=700))
    return P


def well():
    rng, P = R_(2), []
    for r in range(4):
        for i in range(14):
            a = (i + (r % 2) * .5) * 2 * math.pi / 14
            P.append(block((math.cos(a) * .86, math.sin(a) * .86, .1 + r * .19), (.24, .37, .19), shade(STONE, rng.uniform(.62, 1.05)), .04, R=rot(0, 0, math.degrees(a))))
    P.append(lathe([(1.0, .78), (1.02, .86), (.70, .86), (.70, .3), (0, .28)], shade(STONE, .9), 20))
    P += [block((s * .98, 0, 1.15), (.14, .16, 2.3), tint(WOOD, .1, 8), .025) for s in (-1, 1)]
    P += place(roof(1.8, .95, 0, .62, "#5c4a58", 7, over=.32, rows=5), (0, 0, 2.2))
    P += [rod((-1.0, 0, 1.72), (1.0, 0, 1.72), .07, WOOD2), rod((1.0, 0, 1.72), (1.28, 0, 1.72), .025, "#2e2a30"), rod((1.27, 0, 1.72), (1.27, 0, 1.48), .025, "#2e2a30"), rod((.0, 0, 1.15), (0, 0, 1.70), .014, "#b89a6a", sides=5)]
    P += [lathe([(.13, -.14), (.17, .13), (.15, .13), (.12, -.1)], tint(WOOD2, .2, 20), 14, (0, 0, 1.02)), soft([ring((0, 0, 1.72), .075, .012, R=rot(0, 90, 0), squash=5)], "#b89a6a", res=.014, tris=260)]
    return P


def lamp_post():
    P = [block((0, 0, .12), (.36, .36, .26), shade(STONE, .8), .06), rod((0, 0, .1), (0, 0, 2.35), .065, tint(WOOD, .1, 6), .05), rod((0, 0, 2.2), (.0, -.48, 2.32), .035, WOOD), rod((0, 0, 1.85), (0, -.3, 2.26), .025, WOOD), rod((0, -.42, 2.3), (0, -.42, 2.18), .01, "#2e2a30", sides=4)]
    return P + lantern((0, -.42, 2.02), 1.35)


def fence():
    rng, P = R_(3), []
    for x in (-.95, 0, .95):
        P.append(rod((x, 0, -.2), (x + rng.uniform(-.03, .03), rng.uniform(-.03, .03), .92), .06, shade(WOOD2, rng.uniform(.75, 1)), .045, 7))
    for z in (.38, .70):
        P.append(rod((-1.12, -.05, z + .03), (1.12, -.05, z - .02), .04, shade(WOOD2, .85), .035, 6))
    return P


def palisade():
    rng, P = R_(4), []
    for i in range(6):
        x, h = (i - 2.5) * .335, rng.uniform(2.45, 2.85)
        c = tint(WOOD, .18, 5, i, bottom="#3a2c22", z0=0, z1=1.2)
        P += [rod((x, rng.uniform(-.03, .03), -.4), (x + rng.uniform(-.03, .03), 0, h), .172, c, .15, 9, caps=False), rod((x, 0, h - .005), (x, 0, h + .36), .15, shade(WOOD2, 1.05), .005, 9)]
    P += [rod((-1.02, .16, z), (1.02, .16, z), .05, WOOD2, sides=6) for z in (.8, 1.9)]
    P += [soft([ring((x, .06, z), .13, .018, squash=2, sx=.6)], "#a89068", res=.02, tris=120) for x in (-.5, .5) for z in (.8, 1.9)]
    return P


def gate():
    P = []
    for s in (-1, 1):
        P += [rod((s * 2.1, 0, -.4), (s * 2.1, 0, 4.0), .27, tint(WOOD, .15, 5, 3), .23, 12), rod((s * 2.1, 0, 3.98), (s * 2.1, 0, 4.4), .24, WOOD2, .02, 12)]
        P += [rod((s * 2.1, 0, 2.6), (s * 1.0, 0, 3.4), .09, WOOD, sides=7), soft([ring((s * 2.1, 0, 3.35), .26, .03, squash=2)], "#a89068", res=.03, tris=300)]
        # the open leaf of the gate
        for i in range(5):
            P.append(block((s * (2.05 + .02 * i), .42 + i * .34, 1.35), (.10, .32, 2.5), shade(WOOD2, .72 + .07 * (i % 3)), .02))
        P += [block((s * 1.98, 1.1, z), (.08, 1.75, .16), WOOD, .02) for z in (.6, 2.1)]
        P += lantern((s * 1.55, -.32, 2.75), 1.3) + [rod((s * 1.55, -.32, 2.93), (s * 1.55, 0, 3.4), .012, "#2e2a30", sides=4)]
    P += [rod((-2.75, 0, 3.55), (2.75, 0, 3.55), .17, tint(WOOD, .15, 5, 4), sides=10), rod((-2.45, 0, 3.02), (2.45, 0, 3.02), .10, WOOD, sides=8)]
    P += [block((0, -.17, 3.28), (1.9, .08, .46), "#8a6340", .03)]
    P += place(roof(4.6, .7, 0, .5, "#4a5a5c", 9, over=.35, rows=4), (0, 0, 3.72))
    # carved bolt on the board
    P.append(soft(chain([(.10, -.215, 3.45), (-.07, -.22, 3.29), (.06, -.22, 3.27), (-.09, -.215, 3.10)], [.018, .03, .03, .008]), "#e8c060", k=.01, res=.014, tris=260))
    return P


def bridge():
    P, n, L = [], 24, 9.6
    z = lambda t: .10 + .62 * math.sin(math.pi * (t + 4.8) / L) ** .8 if abs(t) < 4.8 else .10
    rng = R_(5)
    for i in range(n):
        t = -L / 2 + (i + .5) * L / n
        s = math.degrees(math.atan2(z(t + .15) - z(t - .15), .3))
        P.append(block((rng.uniform(-.03, .03), t, z(t)), (2.5, L / n - .03, .10), shade(WOOD2, rng.uniform(.68, 1.1)), .02, R=rot(s, 0, rng.uniform(-1, 1))))
    for s in (-1, 1):
        ts = np.linspace(-L / 2, L / 2, 9)
        P += [rod((s * 1.05, a, z(a) - .18), (s * 1.05, b, z(b) - .18), .13, WOOD, sides=7) for a, b in zip(ts, ts[1:])]
        P += [rod((s * 1.18, t, z(t) - .25), (s * 1.18, t, z(t) + .95), .065, tint(WOOD, .1, 8), .055, 7) for t in ts[::2]]
        P += [rod((s * 1.18, a, z(a) + .86), (s * 1.18, b, z(b) + .86), .05, WOOD2, sides=6) for a, b in zip(ts, ts[1:])]
        P += [rod((s * 1.0, t, -2.2), (s * 1.0, t, z(t) - .1), .12, tint("#4a3a2c", .1, 6), sides=8) for t in (-2.1, 2.1)]
    return P


def dummy():
    straw = tint("#c9a45a", .22, 24, 2)
    P = [rod((0, 0, -.2), (0, 0, 1.05), .055, WOOD), rod((-.42, 0, .92), (.42, 0, .92), .04, WOOD2)]
    P += [soft([cone((0, 0, .48), (0, 0, .96), .15, .19), cone((-.2, 0, .93), (-.38, 0, .91), .085, .065), cone((.2, 0, .93), (.38, 0, .91), .085, .065)], straw, k=.05, res=.018, tris=1300)]
    P += [soft([ell((0, 0, 1.24), (.155, .15, .165))], tint("#d9c08a", .12, 18), res=.016, tris=600), soft([ring((0, 0, 1.075), .10, .022)], "#8a4a34", res=.012, tris=260), soft([ring((0, 0, .66), .172, .018)], "#8a4a34", res=.014, tris=260)]
    P += [soft(chain([(x - .03, -.147, z + .03), (x + .03, -.152, z - .03)], [.008, .008]) + chain([(x + .03, -.147, z + .03), (x - .03, -.152, z - .03)], [.008, .008]), "#2a1f1a", k=.002, res=.006, tris=160) for x, z in ((-.055, 1.27), (.055, 1.27))]
    P += [rod((dx, dy, .50), (dx * 1.9, dy * 1.9, .26), .02, "#b8934a", .004, 5) for dx, dy in [(math.cos(a) * .1, math.sin(a) * .1) for a in np.linspace(0, 6, 9)]]
    P += [lathe([(.0, 0), (.17, .0), (.17, .012), (0, .012)], "#efe6d2", 18).moved(rot(90, 0, 0), (0, -.165, .80)), lathe([(0, 0), (.10, 0), (.10, .012), (0, .012)], "#b5281f", 18).moved(rot(90, 0, 0), (0, -.175, .80)), lathe([(0, 0), (.04, 0), (.04, .012), (0, .012)], "#efe6d2", 14).moved(rot(90, 0, 0), (0, -.185, .80))]
    return P


def barrel():
    P = [lathe([(.25, 0), (.29, .15), (.31, .36), (.29, .57), (.25, .72), (.22, .72), (.22, .67), (0, .67)], tint(WOOD2, .16, 14, 1), 16)]
    return P + [lathe([(r, z - .025), (r + .012, z - .025), (r + .012, z + .025), (r, z + .025)], "#3a3438", 16) for r, z in ((.279, .12), (.302, .30), (.302, .43), (.279, .60))]


def crate():
    P = [block((0, 0, .3), (.56, .56, .56), "#9a7348", .01)]
    for a in range(4):
        q = [block((x, -.29, .3), (.075, .04, .6), WOOD, .008) for x in (-.26, .26)] + [block((0, -.29, z), (.5, .04, .075), WOOD, .008) for z in (.05, .55)] + [rod((-.22, -.29, .08), (.22, -.29, .52), .025, WOOD, sides=4)]
        P += place(q, (0, 0, 0), 90 * a)
    return P


def hay():
    rng, c = R_(6), tint("#c8a453", .25, 9, 3)
    return [soft([ell((0, 0, .32), (.85, .75, .55)), ell((.2, .1, .75), (.45, .42, .42)), ell((-.5, -.2, .25), (.5, .45, .35))], c, k=.2, res=.06, tris=900)] + \
           [rod(p, p + d, .012, "#dcbc6c", .003, 4) for p, d in [(np.array([math.cos(a) * .7, math.sin(a) * .62, rng.uniform(.15, .7)]), np.array([math.cos(a) * .2, math.sin(a) * .2, rng.uniform(-.05, .16)])) for a in rng.uniform(0, 6.3, 34)]]


def cart():
    P = [block((0, 0, .62), (1.05, 1.7, .08), WOOD2, .015)] + [block((s * .55, 0, .82), (.06, 1.7, .36), WOOD2, .015) for s in (-1, 1)] + [block((0, .85, .82), (1.1, .06, .36), WOOD2, .015)]
    P += [rod((s * .38, -.8, .6), (s * .34, -2.1, .42), .04, WOOD, sides=6) for s in (-1, 1)] + [rod((-.72, .2, .42), (.72, .2, .42), .04, "#3a3438")]
    for s in (-1, 1):
        P.append(soft([ring((s * .68, .2, .42), .38, .042, R=rot(0, 90, 0), squash=1.0)], WOOD, res=.03, tris=700))
        P += [rod((s * .68, .2, .42), (s * .68, .2 + math.cos(a) * .37, .42 + math.sin(a) * .37), .022, WOOD2, sides=5) for a in np.linspace(0, 2 * math.pi, 9)[:-1]]
    P += [soft([ell((-.22, .3, .78), (.24, .3, .2)), ell((.24, .05, .77), (.23, .28, .18)), ell((.1, .55, .82), (.25, .2, .2))], tint("#b59a6c", .1, 9), k=.03, res=.035, tris=700)]
    return P


def board():
    P = [rod((s * .62, 0, -.2), (s * .62, 0, 1.75), .06, WOOD, sides=8) for s in (-1, 1)] + [block((0, 0, 1.2), (1.35, .08, .85), "#8a6340", .02)] + place(roof(1.35, .3, 0, .22, "#5c4a58", 4, over=.18, rows=3), (0, 0, 1.70))
    P += [block((x, -.05, z), (w, .01, h), c, .002, R=rot(0, a, 0)) for x, z, w, h, a, c in ((-.38, 1.28, .30, .40, 4, "#efe4c8"), (.02, 1.20, .28, .34, -5, "#e4d3ac"), (.40, 1.27, .28, .42, 3, "#efe4c8"))]
    P += [block((x, -.058, z), (.18, .006, .018), "#6a5a4a", 0) for x in (-.38, .02, .40) for z in (1.30, 1.24, 1.18)]
    return P


def cellar():
    P = [block((s * .82, 0, .16), (.24, 1.9, .36), shade(STONE, .8), .04) for s in (-1, 1)] + [block((0, .88, .22), (1.9, .24, .5), shade(STONE, .85), .05), block((0, -.90, .09), (1.9, .2, .22), shade(STONE, .75), .05)]
    P += [block((0, 0, .02), (1.45, 1.7, .04), "#0a0a10", 0)]
    P += [block((0, -.62 + i * .3, -.02 + .015 * i), (1.3, .26, .1), shade(STONE, .35), .02) for i in range(4)]
    return P


def cellar_door():
    """One leaf; hinge along x = 0, opens towards +x."""
    P = [block((.36, (i - 2) * .335, .045), (.70, .32, .055), shade("#7a5638", .8 + .1 * (i % 3)), .012) for i in range(5)]
    return P + [block((.36, y, .085), (.66, .10, .03), "#3a3438", .006) for y in (-.5, .5)] + [soft([ring((.6, 0, .09), .055, .012)], "#c9a04a", res=.01, tris=160)]


def pine(seed, h=5.6, tiers=6):
    rng, V, F, C = R_(seed), [], [], []
    P = [rod((0, 0, -.3), (rng.uniform(-.1, .1), rng.uniform(-.1, .1), h * .8), .17, tint("#4c382b", .15, 5, seed), .04, 7, caps=False)]
    dark, light = hexc("#0f4f46"), hexc("#5c9a2c")
    for k in range(tiers):
        u = k / (tiers - 1)
        z1 = h * (.30 + .72 * u ** .92) + .25
        rad, drop = (1.75 * (1 - u) ** .85 + .30) * rng.uniform(.93, 1.05), 1.25 * (1 - u * .45)
        n = 9 if k < 3 else 8 if k < 5 else 6
        cx, cy, turn = rng.uniform(-.06, .06), rng.uniform(-.06, .06), rng.uniform(0, 6)
        b = len(V)
        V.append((cx, cy, z1)); C.append(light * 1.05)
        for i in range(n * 2):
            a = turn + math.pi * i / n
            tip = i % 2 == 0
            r = rad * (rng.uniform(.92, 1.10) if tip else .66)
            V.append((cx + math.cos(a) * r * .52, cy + math.sin(a) * r * .52, z1 - drop * .44)); C.append(dark * .5 + light * .5)
        for i in range(n * 2):
            a = turn + math.pi * i / n
            tip = i % 2 == 0
            r = rad * (rng.uniform(.92, 1.10) if tip else .60)
            V.append((cx + math.cos(a) * r, cy + math.sin(a) * r, z1 - drop * (1.05 if tip else .80))); C.append(light * 1.15 if tip else dark)
        V.append((cx, cy, z1 - drop * .62)); C.append(dark * .35)
        m = n * 2
        for i in range(m):
            j = (i + 1) % m
            F += [[b, b + 1 + i, b + 1 + j], [b + 1 + i, b + 1 + m + i, b + 1 + m + j, b + 1 + j], [b + 1 + 2 * m, b + 1 + m + j, b + 1 + m + i]]
    P.append(Piece(np.array(V), F, np.array(C), angle=48))
    return P


def oak(seed, h=4.6, leaf="#3f8a34", top="#a8c42c"):
    rng = R_(seed)
    tr = [np.array([0, 0, -.2]), np.array([.05, .02, h * .22]), np.array([-.06, .08, h * .42]), np.array([.02, .03, h * .58])]
    P = [soft(chain(tr, [.30, .22, .19, .13]) + [cone((0, 0, .12), (math.cos(a) * .52, math.sin(a) * .52, -.08), .15, .05) for a in rng.uniform(0, .6, 5) + np.arange(5) * 1.256] +
              [cone(tr[2], tr[2] + (math.cos(a) * 1.1, math.sin(a) * 1.1, h * .20), .12, .05) for a in rng.uniform(0, .8, 4) + np.arange(4) * 1.57], tint("#5a4534", .18, 6, seed), k=.09, res=.05, tris=620)]
    def crown(v):                   # each clump is light on top and dark under
        t = np.clip((v[:, 2] - h * .52) / (h * .55), 0, 1)
        d = np.min([np.linalg.norm((v - c) / s, axis=1) + 9 * (np.linalg.norm(v - c, axis=1) > s * 1.6) for c, s in clumps], axis=0)
        up = np.max([np.where(np.linalg.norm(v - c, axis=1) < s * 1.25, (v[:, 2] - c[2]) / s, -1) for c, s in clumps], axis=0)
        k = np.clip(.5 + .55 * up, 0, 1)[:, None] * (.55 + .45 * t[:, None])
        return hexc("#0f4a3e") * (1 - k) ** 1.3 + hexc(leaf) * 2 * k * (1 - k) * 1.1 + hexc(top) * k ** 2.2
    clumps = [(np.array([math.cos(i * 2.4) * r, math.sin(i * 2.4) * r, h * z]), s) for i, (r, z, s) in enumerate([(rng.uniform(1.15, 1.45), rng.uniform(.58, .70), rng.uniform(.62, .78)) for _ in range(8)] + [(rng.uniform(.6, .95), rng.uniform(.78, .88), rng.uniform(.62, .76)) for _ in range(5)] + [(.15, .98, .70)])]
    P.append(soft([ell(c, (s, s, s * .78)) for c, s in clumps] + [ell((0, 0, h * .74), (1.1, 1.1, .8))], crown, k=.06, res=.095, tris=1500))
    n = 130
    d = np.array([v for v in (rng.normal(size=3) for _ in range(n))])
    leafy = P[-1].v[rng.integers(0, len(P[-1].v), n)]
    V, F, C = [], [], []
    for p, q in zip(leafy, d):
        q = q / np.linalg.norm(q)
        u = np.cross(q, (0, 0, 1)); u /= max(np.linalg.norm(u), .01)
        b = len(V)
        V += [p - u * .13, p + u * .13, p + q * .30 + (0, 0, .03)]
        F += [[b, b + 1, b + 2], [b + 2, b + 1, b]]
        k = np.clip((p[2] / h - .55) * 2, 0, 1); C += [hexc("#1f6a3a") * (1 - k) + hexc(leaf) * k] * 2 + [hexc(leaf) * (1 - k) + hexc(top) * k]
    P.append(Piece(np.array(V), F, np.array(C)))
    return P


def bush(seed, leaf="#3f8a30", berry=None):
    rng = R_(seed)
    blobs = [ell((rng.uniform(-.38, .38), rng.uniform(-.32, .32), rng.uniform(.16, .40)), rng.uniform(.22, .34)) for _ in range(8)]
    P = [soft(blobs, tint(leaf, .25, 6, seed, bottom="#0c4038", top="#a8b82c", z0=.05, z1=.72), k=.08, res=.055, tris=520)]
    if berry:
        v = P[0].v[P[0].v[:, 2] > .2]
        P += [soft([ell(v[i], .035)], berry, res=.02, tris=36) for i in rng.integers(0, len(v), 16)]
    return P


def mossy(seed):
    base = tint("#8f8580", .14, 4, seed, bottom="#4a4a42", z0=-.1, z1=.35)

    def paint(v):
        k = np.clip((v[:, 2:3] - v[:, 2].max() * .62) / (v[:, 2].max() * .3), 0, 1) * np.clip(.7 + .5 * np.sin(v[:, 0:1] * 7 + seed) * np.cos(v[:, 1:2] * 6), 0, 1)
        return base(v) * (1 - k) + hexc("#7f8a2c") * k
    return paint


def rock(seed, s=(.7, .55, .45)):
    rng = R_(seed)
    f, lo, hi = ell((0, 0, .1), s)
    cuts = [(n / np.linalg.norm(n), rng.uniform(.60, .86)) for n in rng.normal(size=(11, 3))]

    def g(p):
        d, q = f(p), p / np.array(s)
        for n, w in cuts:
            d = np.maximum(d, (q @ n - w) * min(s))
        return d
    p = soft([(g, lo, hi)], mossy(seed), res=min(s) / 9, tris=150)
    p.angle = 24
    return [p]


def grass(seed, n=7, h=.34):
    rng, V, F, C = R_(seed), [], [], []
    for i in range(n):
        a, r = rng.uniform(0, 6.3), rng.uniform(0, .13)
        x, y, H = math.cos(a) * r, math.sin(a) * r, h * rng.uniform(.6, 1.15)
        t, lean, w = rng.uniform(0, 6.3), rng.uniform(.03, .16), rng.uniform(.012, .020)
        dx, dy = math.cos(t) * w, math.sin(t) * w
        lx, ly = -math.sin(t) * lean, math.cos(t) * lean
        b = len(V)
        V += [(x - dx, y - dy, 0), (x + dx, y + dy, 0), (x + dx * .75 + lx * .4, y + dy * .75 + ly * .4, H * .55), (x - dx * .75 + lx * .4, y - dy * .75 + ly * .4, H * .55), (x + lx, y + ly, H)]
        F += [[b, b + 1, b + 2, b + 3], [b + 3, b + 2, b + 4]]
        C += [hexc("#1c5038")] * 2 + [hexc("#4a8a34")] * 2 + [hexc("#a8c040")]
    return [Piece(np.array(V), F, np.array(C))]


def flowers(seed, color):
    rng = R_(seed)
    P = grass(seed, 5, .22)
    for i in range(5):
        a, r, h = rng.uniform(0, 6.3), rng.uniform(.04, .22), rng.uniform(.18, .32)
        c = np.array([math.cos(a) * r, math.sin(a) * r, h])
        P.append(rod((c[0], c[1], 0), c, .006, "#4a7347", sides=3, caps=False))
        V, F = [c + (0, 0, .012)], []
        for k in range(5):
            t = k * 1.2566 + a
            V += [c + (math.cos(t - .42) * .042, math.sin(t - .42) * .042, .018), c + (math.cos(t) * .066, math.sin(t) * .066, .006), c + (math.cos(t + .42) * .042, math.sin(t + .42) * .042, .018)]
            F += [[0, 1 + 3 * k, 2 + 3 * k, 3 + 3 * k], [3 + 3 * k, 2 + 3 * k, 1 + 3 * k, 0]]
        P.append(Piece(np.array(V), F, color))
        P.append(block(c + (0, 0, .02), (.024, .024, .02), "#f2cf5a", .005))
    return P


def herb():
    """Cỏ Dạ Quang: long pale blades with glowing bells."""
    rng, P = R_(12), []
    for i in range(7):
        a, l = i * .9 + .2, rng.uniform(.34, .52)
        d = np.array([math.cos(a), math.sin(a), 0])
        p = [d * .02, d * .07 + (0, 0, l * .55), d * .17 + (0, 0, l * .95), d * .27 + (0, 0, l * .86)]
        P.append(soft(chain(p, [.013, .011, .008, .004]), tint("#3f8a78", .1, 9), k=.005, res=.0105, tris=130))
        P.append(soft([cone(p[3], p[3] + (0, 0, -.055), .015, .034)], "#7fffd8", res=.0125, tris=100, glow=True))
    P += [soft(chain([(0, 0, 0), (.01, 0, .30), (0, .01, .58)], [.016, .012, .01]), "#3f8a78", res=.0125, tris=130), soft([ell((0, .01, .63), (.05, .05, .062))], "#c8fff0", res=.016, tris=180, glow=True)]
    return P


def mushrooms():
    P = []
    for x, y, h, r in ((0, 0, .22, .13), (.17, .08, .15, .09), (-.12, .13, .12, .075), (.06, -.15, .10, .06)):
        P += [soft([cone((x, y, 0), (x, y, h), r * .32, r * .22)], "#d9d2c4", res=.02, tris=90), lathe([(r * .35, h - .02), (r * .95, h - .012), (r, h + .02), (r * .72, h + r * .5), (r * .3, h + r * .72), (0, h + r * .76)], tint("#4a78b0", .2, 20), 12, (x, y, 0), glow=True)]
    return P


def reeds():
    rng, P = R_(14), grass(14, 12, 1.0)
    for i in range(5):
        x, y, h = rng.uniform(-.2, .2), rng.uniform(-.2, .2), rng.uniform(.8, 1.2)
        P += [rod((x, y, 0), (x + .04, y, h), .008, "#5a7a4a", sides=4, caps=False), rod((x + .036, y, h - .22), (x + .04, y, h), .028, "#5a3a26", sides=7)]
    return P


def stump():
    P = [soft([cone((0, 0, 0), (0, 0, .36), .32, .27)] + [cone((0, 0, .08), (math.cos(a) * .5, math.sin(a) * .5, -.05), .12, .04) for a in np.arange(5) * 1.256], tint("#5a4534", .15, 6), k=.08, res=.045, tris=460)]
    return P + [lathe([(.265, .40), (.262, .425), (0, .43)], "#b8935e", 16), lathe([(.17, .431), (.15, .436), (.13, .431)], "#8a6a40", 16)]


def standing(seed, h):
    rng = R_(seed)
    p = soft([box((0, 0, h / 2 - .2), (.36, .24, h / 2 + .2), .12, rot(rng.uniform(-3, 3), rng.uniform(-5, 5), 0)), ell((0, 0, h * .8), (.30, .22, h * .24)), ell((0, 0, .1), (.5, .38, .3))], tint("#6d7480", .16, 3, seed, bottom="#46523f", top="#8f98a0", z0=0, z1=h), k=.15, res=.07, tris=420)
    marks = [soft(chain([(-.10, -.275, z + .10), (.06, -.285, z), (-.06, -.285, z - .02), (.09, -.275, z - .13)], [.012, .02, .02, .008]), "#8fe8ff", k=.01, res=.014, tris=150, glow=True) for z in (h * .62, h * .36)]
    return [p] + marks


def brazier():
    P = [rod((math.cos(a) * .30, math.sin(a) * .30, 0), (math.cos(a) * .17, math.sin(a) * .17, .72), .025, "#2e2a30", sides=5) for a in (0, 2.09, 4.19)] + [lathe([(.10, .66), (.27, .82), (.29, .90), (.25, .90), (.10, .74), (0, .74)], "#3a3438", 14)]
    return P + [soft([ell((.05, .0, .88), (.12, .1, .08)), ell((-.08, .06, .87), (.1, .1, .07))], "#ff7a2a", k=.03, res=.03, tris=200, glow=True)]


def slab(seed):
    """Flat paving stone, sunk into the path."""
    rng = R_(seed)
    n, V = 7, []
    a = np.sort(rng.uniform(0, .5, n) + np.arange(n) * 2 * math.pi / n)
    r = rng.uniform(.30, .42, n)
    for k, z in ((1, -.10), (1, .025), (.88, .05)):
        V += [(math.cos(t) * q * k * 1.15, math.sin(t) * q * k, z) for t, q in zip(a, r)]
    F = [[k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i] for k in (0, 1) for i in range(n)] + [[2 * n + i for i in range(n)]]
    return [Piece(np.array(V), F, tint("#9a9088", .16, 5, seed), angle=20)]


def compass():
    """Kael's father's compass, 1 unit wide, for the last scene. The needle is its own model."""
    P = [lathe([(0, -.10), (.34, -.09), (.47, -.04), (.50, .02), (.49, .08), (.44, .11), (.40, .10), (.39, .04)], tint("#b98a32", .16, 7, 3, top="#e8c060", z0=-.1, z1=.12), 40), lathe([(.395, .035), (0, .035)], "#efe4c6", 40)]
    P += [block((math.sin(a) * .34, math.cos(a) * .34, .038), (.012, .06 if i % 4 else .10, .006), "#5a3a20" if i % 4 else "#b5281f", 0, R=rot(0, 0, -math.degrees(a))) for i, a in enumerate(np.arange(16) * math.pi / 8)]
    for i in range(8):
        a, l = i * math.pi / 4, .26 if i % 2 == 0 else .15
        t, u = np.array([math.sin(a), math.cos(a), 0]), np.array([math.cos(a), -math.sin(a), 0])
        v = [np.array([0, 0, .044]), t * l + (0, 0, .040), t * .06 + u * .035 + (0, 0, .040), t * .06 - u * .035 + (0, 0, .040)]
        P += [Piece(v, [[0, 2, 1]], "#c8a050"), Piece(v, [[0, 1, 3]], "#7a5426")]
    for p in P[-16:]:
        p.faces = orient(p.v, p.faces, np.array([0, 0, -5]))
    P += [soft([ring((0, .60, .0), .10, .026)], "#c99a3c", res=.016, tris=500), block((0, .515, .0), (.10, .08, .08), "#c99a3c", .02)]
    P += [soft([ell((math.cos(a) * .455, math.sin(a) * .455, .098), (.022, .022, .016))], "#7ff0ff", res=.01, tris=80, glow=True) for a in np.arange(8) * math.pi / 4 + .39]
    return P


def needle():
    v = np.array([(0, .33, 0), (.035, 0, .0), (-.035, 0, .0), (0, 0, .028), (0, -.33, 0), (0, 0, -.004)])
    return [Piece(v[[0, 1, 3]], [[0, 1, 2], [2, 1, 0]], "#e8352a", glow=True), Piece(v[[0, 2, 3]], [[0, 1, 2], [2, 1, 0]], "#ff6a4a", glow=True), Piece(v[[4, 1, 3]], [[0, 1, 2], [2, 1, 0]], "#5a6a78"), Piece(v[[4, 2, 3]], [[0, 1, 2], [2, 1, 0]], "#8a9aa8"),
            soft([ell((0, 0, .018), .034)], "#e8c060", res=.01, tris=160)]


def orb():
    """Ma Khống Cầu, radius .3 around the origin."""
    P = [soft([ell((0, 0, 0), .24)], tint("#1a0f22", .3, 9), res=.03, tris=900)]
    P += [soft([ring((0, 0, 0), .245, .013, R=rot(a, b, 0))], "#ff2f3a", res=.018, tris=420, glow=True) for a, b in ((20, 0), (80, 30), (-50, 40))]
    P += [soft([cone(d * .2, d * .42, .05, .004)], "#3a2348", res=.022, tris=70) for d in np.array([(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1), (.58, .58, .58), (-.58, .58, -.58), (.58, -.58, -.58), (-.58, -.58, .58)], float)]
    return P + [soft([ell((0, -.215, 0), (.075, .05, .075))], "#ff5a4a", res=.018, tris=200, glow=True)]


# name: (function, ambient-occlusion reach)
PROPS = {
    "house_kael": (lambda: house(5.2, 4.4, 2.6, 2.5, "#c2481c", 1, shutter="#2f56a4"), 1.2),
    "house_elden": (lambda: house(6.8, 5.2, 2.9, 2.9, "#3f56a0", 2, shutter="#8a3038", doorc="#8a3038"), 1.3),
    "house_mae": (lambda: house(5.8, 4.6, 2.65, 2.6, "#128068", 3, shutter="#d0902a", sign="herb", noren="#1a7a6c"), 1.2),
    "house_b": (lambda: house(4.6, 4.0, 2.5, 2.3, "#8a5a2c", 4, shutter="#2a8a7c"), 1.2),
    "house_c": (lambda: house(5.0, 4.2, 2.5, 2.4, "#a83a34", 5, shutter="#4a7a3a", chimney=-1), 1.2),
    "well": (well, .6), "lamp": (lamp_post, .3), "fence": (fence, .3), "palisade": (palisade, .5), "gate": (gate, .8), "bridge": (bridge, .5),
    "dummy": (dummy, .25), "barrel": (barrel, .25), "crate": (crate, .25), "hay": (hay, .5), "cart": (cart, .4), "board": (board, .3),
    "cellar": (cellar, .4), "cellar_door": (cellar_door, .15),
    "pine_a": (lambda: pine(1), 1.6), "pine_b": (lambda: pine(2, 7.2, 7), 1.8), "pine_c": (lambda: pine(3, 4.2, 5), 1.3),
    "oak_a": (lambda: oak(1), 1.3), "oak_b": (lambda: oak(5, 5.4, "#4a8a2c", "#c4c832"), 1.4), "bush_a": (lambda: bush(1), .4), "bush_b": (lambda: bush(2, "#2f7a34", "#e0483c"), .4),
    "rock_a": (lambda: rock(1), .5), "rock_b": (lambda: rock(4, (1.2, .9, .85)), .8), "rock_c": (lambda: rock(9, (.42, .36, .26)), .3),
    "grass_a": (lambda: grass(1), 0), "grass_b": (lambda: grass(2, 6, .26), 0), "flower_a": (lambda: flowers(3, "#cfd8f0"), 0), "flower_b": (lambda: flowers(4, "#c98ad0"), 0), "flower_c": (lambda: flowers(6, "#e8a05a"), 0),
    "herb": (herb, 0), "mushrooms": (mushrooms, .15), "reeds": (reeds, 0), "stump": (stump, .3), "slab_a": (lambda: slab(1), 0), "slab_b": (lambda: slab(2), 0), "slab_c": (lambda: slab(7), 0),
    "stone_a": (lambda: standing(1, 2.6), .6), "stone_b": (lambda: standing(2, 1.9), .6), "brazier": (brazier, .25), "compass": (compass, .12), "needle": (needle, 0), "orb": (orb, .12),
}


def build(name):
    fn, reach = PROPS[name]
    low = name in ("compass", "needle", "orb", "bridge")
    return Model(name, fn(), ao=.72 if reach else 0, reach=reach or 1, ground=None if low else 0.0)
