"""Lôi Miêu (mèo sấm nhỏ, tai phải có sẹo) và Hắc Vân Khuyển (chó thần mây bị Ma Khống Cầu điều khiển), cùng Dã Lang Bão Tố.
Thiết kế mới theo mô tả của truyện, không dựa trên hình pet của VQSV5/VQSV6 (TRIAL). Mọi con dùng chung tên xương."""
import math

import numpy as np

from kit import Model, box, chain, cone, cut, ell, hexc, lathe, ring, rot, soft, tint, union


def four(length, height, width, neck, head, tail, front=None):
    """Quadruped bones: body along y (head at -y). length = shoulder to hip, height = shoulder."""
    f, r = -length / 2, length / 2
    b = {
        "root": (None, (0, 0, 0), (0, 0, .1)),
        "body": ("root", (0, r, height), (0, 0, height)),
        "chest": ("body", (0, 0, height), (0, f, height)),
        "neck": ("chest", (0, f, height), neck),
        "head": ("neck", neck, head),
        "eyes": ("head", (0, head[1] - .02, head[2]), (0, head[1] - .08, head[2])),
    }
    prev, a = "body", tail[0]
    for i, p in enumerate(tail[1:]):
        b[f"tail{i + 1}"] = (prev, a, p)
        prev, a = f"tail{i + 1}", p
    for s, x in ((".L", 1), (".R", -1)):
        for n, y, p in (("fore", f, "chest"), ("hind", r, "body")):
            top, k = (x * width, y, height * .92), (x * width * 1.05, y + (.02 if n == "fore" else -.03) * height / .3, height * .46)
            b[n + s] = (p, top, k)
            b[n + "2" + s] = (n + s, k, (x * width * 1.05, y + (0 if n == "fore" else .03) * height / .3, .03))
    return b


def loi_mieu():
    fur, pale, glow, dark = "#3c4a86", "#d9def0", "#8fe8ff", "#232b58"
    tail = [(0, .15, .235), (0, .245, .275), (0, .315, .36), (0, .33, .47), (0, .28, .57)]
    B = four(.24, .20, .062, (0, -.165, .275), (0, -.205, .40), tail)
    B["earL"] = ("head", (.095, -.175, .515), (.15, -.16, .68))
    B["earR"] = ("head", (-.095, -.175, .515), (-.15, -.16, .68))
    coat = tint(fur, .10, 11, 2, top="#5564a8", bottom="#2c3668", z0=.05, z1=.6)
    P = []
    P.append(soft([cone((0, .12, .205), (0, -.10, .215), .095, .098), ell((0, .13, .195), (.092, .10, .098)), ell((0, -.115, .21), (.092, .08, .10)), cone((0, -.13, .25), (0, -.18, .31), .072, .07)],
                  coat, k=.05, res=.0095, tris=2600, bones=["body", "chest", "neck"]))
    P.append(soft([ell((0, -.155, .195), (.066, .058, .088)), ell((0, -.02, .135), (.062, .13, .045))], tint(pale, .06, 20), k=.05, res=.0095, tris=900, bones=["chest", "body"]))
    # ruff
    ruff = [cone((.075 * math.sin(a), -.155 - .055 * math.cos(a), .285), (.125 * math.sin(a), -.155 - .095 * math.cos(a), .215 - .012 * math.cos(3 * a)), .042, .006) for a in np.linspace(0, 2 * math.pi, 12)[:-1]]
    P.append(soft([ring((0, -.155, .29), .068, .036)] + ruff, tint(pale, .10, 24, 3), k=.022, res=.0085, tris=2200, bones=["neck", "chest"]))
    # head
    hd = [ell((0, -.20, .425), (.152, .135, .132)), ell((.075, -.225, .385), (.075, .08, .062)), ell((-.075, -.225, .385), (.075, .08, .062)), ell((0, -.305, .385), (.055, .045, .042))]
    P.append(soft(hd, coat, k=.05, res=.0095, tris=2800, bones="head"))
    P.append(soft([ell((.027, -.330, .372), (.040, .030, .030)), ell((-.027, -.330, .372), (.040, .030, .030)), ell((0, -.318, .352), (.030, .024, .020))], tint(pale, .04, 20), k=.015, res=.0065, tris=800, bones="head"))
    P.append(soft([ell((0, -.359, .390), (.014, .010, .010))], "#d98a94", res=.004, tris=120, bones="head"))
    P.append(soft(chain([(-.026, -.354, .366), (-.010, -.360, .362), (0, -.360, .372), (.010, -.360, .362), (.026, -.354, .366)], [.0026] * 5), "#1b2044", k=.002, res=.0028, tris=200, bones="head"))
    for s in (-1, 1):
        P.append(soft([cone((s * .125, -.235, .385), (s * .215, -.195, .350), .034, .004), cone((s * .130, -.225, .415), (s * .222, -.175, .405), .032, .004)], coat, k=.02, res=.0085, tris=400, bones="head"))
        # eyes
        x, y, z = s * .072, -.3135, .432
        R = rot(8, 0, -s * 26)
        P += [soft([ell((x, y + .006, z), (.036, .018, .040), R)], "#141833", res=.005, tris=260, bones="eyes"),
              soft([ell((x - s * .001, y + .001, z), (.031, .0168, .035), R)], "#ffc53d", res=.005, tris=260, bones="eyes", glow=False),
              soft([ell((x - s * .003, y - .0045, z), (.0155, .0140, .028), R)], "#0d0c18", res=.004, tris=220, bones="eyes"),
              soft([ell((x - s * .010, y - .0165, z + .014), (.0085, .006, .0095))], "#ffffff", res=.003, tris=60, bones="eyes")]
        P.append(soft([cone((s * .030, -.330, .378), (s * .030, -.336, .376), .002)], dark, res=.002, tris=40, bones="head"))
    # ears: big, tufted; the right one is notched and scarred
    for s, bone in ((1, "earL"), (-1, "earR")):
        a, t = np.array([s * .092, -.170, .495]), np.array([s * .158, -.155, .700])
        ear = [cone(a, a * .45 + t * .55, .062, .040), cone(a * .45 + t * .55, t, .040, .005)]
        shell = union(ear, .02)
        hollow = cone(a + (s * .004, -.052, .012), t * .86 + a * .14 + (0, -.030, 0), .046, .006)
        cuts = [hollow]
        if s < 0:
            cuts += [ell((-.186, -.155, .600), (.030, .06, .018), rot(0, 28, 0)), ell((-.166, -.155, .672), (.018, .05, .010), rot(0, 40, 0))]
        P.append(soft([cut(shell, *cuts)], tint(fur, .10, 11, 2, top="#2c3668", z0=.55, z1=.70), res=.0068, tris=1500, bones=bone))
        inner = cone(a + (s * .004, -.018, .012), t * .80 + a * .20 + (0, -.006, 0), .037, .005)
        P.append(soft([inner if s > 0 else cut(inner, *cuts[1:])], "#c98aa6", res=.0068, tris=500, bones=bone))
        P.append(soft([cone(a + (s * dx, -.045, .01), a + (s * (dx + .012), -.078, h), .012, .002) for dx, h in ((-.012, .075), (.008, .095), (.026, .065))], pale, k=.006, res=.0058, tris=360, bones=bone))
    P.append(soft(chain([(-.112, -.232, .528), (-.128, -.224, .566), (-.118, -.216, .600), (-.138, -.204, .640)], [.006, .008, .007, .004]), "#f0a7a0", k=.005, res=.0042, tris=320, bones="earR"))
    # storm marks that light up: brow, cheeks, flanks, tail tip
    P.append(soft(chain([(0, -.300, .520), (.014, -.311, .500), (-.010, -.323, .488), (.004, -.332, .464)], [.004, .009, .009, .003]), glow, k=.004, res=.0042, tris=360, glow=True, bones="head"))
    for s in (-1, 1):
        for y, h in ((-.03, .0), (.055, .006), (.13, -.004)):
            P.append(soft(chain([(s * .050, y, .295 + h), (s * .079, y + .022, .268 + h), (s * .083, y - .006, .243 + h), (s * .097, y + .014, .205 + h)], [.003, .0085, .0085, .002]), glow, k=.004, res=.0045, tris=300, glow=True, bones=["body", "chest"]))
    # legs
    for s in (".L", ".R"):
        for n in ("fore", "hind"):
            T, K, F = np.array(B[n + s][1]), np.array(B[n + "2" + s][1]), np.array(B[n + "2" + s][2])
            up = .045 if n == "fore" else .060
            P.append(soft([cone(T, K, up, .036), cone(K, F + (0, 0, .025), .036, .032)], coat, k=.03, res=.0088, tris=700, bones=["chest" if n == "fore" else "body", n + s, n + "2" + s]))
            P.append(soft([ell(F + (0, -.016, .004), (.039, .050, .030)), cone(F + (0, 0, .03), F + (0, 0, .055), .035, .034)], tint(pale, .05, 20), k=.02, res=.0078, tris=460, bones=n + "2" + s))
    t = [np.array(p) for p in tail]
    P.append(soft(chain([t[0] - (0, .03, 0), *t[1:4], t[3] * .4 + t[4] * .6], [.034, .044, .054, .058, .040]), coat, k=.03, res=.0095, tris=1300, bones=["tail1", "tail2", "tail3", "tail4"]))
    P.append(soft([ell(t[4] + (0, .012, -.030), (.052, .052, .060)), cone(t[4] + (0, .01, -.01), t[4] + (0, -.035, .085), .045, .004), cone(t[4] + (.02, .01, -.02), t[4] + (.050, -.005, .050), .03, .004), cone(t[4] + (-.02, .01, -.02), t[4] + (-.050, -.005, .050), .03, .004)],
                  glow, k=.03, res=.0095, tris=800, glow=True, bones="tail4"))
    return P, B


def hound(corrupt=True):
    """Hắc Vân Khuyển (corrupt) or a Dã Lang Bão Tố."""
    c = dict(fur="#2a2036", top="#3e2c52", low="#17121f", mane="#5a3f7c", mane2="#8c6ab4", glow="#ff3b2f", eye="#ff4a30", bone="#d8cfc0") if corrupt else \
        dict(fur="#5a6672", top="#7a8894", low="#343c46", mane="#8d9aa6", mane2="#c4ced6", glow="#a8f0ff", eye="#f2d24a", bone="#e8e2d4")
    tail = [(0, .50, .86), (0, .72, .88), (0, .92, .98), (0, 1.08, 1.14), (0, 1.16, 1.34)]
    B = four(.86, .86, .17, (0, -.66, 1.10), (0, -.86, 1.26), tail)
    B["jaw"] = ("head", (0, -.90, 1.16), (0, -1.20, 1.10))
    coat = tint(c["fur"], .14, 5, 2, top=c["top"], bottom=c["low"], z0=.1, z1=1.4)
    P = [soft([ell((0, -.32, .88), (.25, .34, .29)), ell((0, .06, .88), (.19, .36, .20)), ell((0, .42, .86), (.20, .21, .22)), cone((0, -.50, .98), (0, -.74, 1.18), .20, .15)], coat, k=.14, res=.026, tris=2600, bones=["body", "chest", "neck"])]
    hd = [ell((0, -.86, 1.27), (.165, .18, .15)), cone((0, -.95, 1.23), (0, -1.21, 1.185), .105, .062), ell((.09, -.88, 1.20), (.09, .11, .09)), ell((-.09, -.88, 1.20), (.09, .11, .09)), cone((0, -.94, 1.33), (0, -1.10, 1.25), .06, .05)]
    P.append(soft(hd, coat, k=.07, res=.0175, tris=2600, bones="head"))
    P.append(soft([cone((0, -.93, 1.13), (0, -1.165, 1.105), .070, .040)], coat, k=.03, res=.016, tris=700, bones="jaw"))
    P.append(soft([cone((0, -.95, 1.150), (0, -1.15, 1.135), .050, .030)], "#5a1620", res=.013, tris=300, bones="jaw"))
    P.append(soft([ell((0, -1.265, 1.205), (.036, .026, .026))], "#0c0a10", res=.009, tris=160, bones="head"))
    for s in (-1, 1):
        for y, l, b, up in ((-1.205, .075, "head", -1), (-1.13, .05, "head", -1), (-1.06, .045, "head", -1), (-1.14, .06, "jaw", 1), (-1.07, .04, "jaw", 1)):
            z = 1.165 if up < 0 else 1.125
            P.append(soft([cone((s * (.040 + (-1.13 - y) * -.18 + .02), y, z), (s * (.044 + (-1.13 - y) * -.18 + .018), y - .006, z + up * l), .014, .002)], c["bone"], res=.007, tris=90, bones=b))
        R = rot(0, s * -24, -s * 34)
        P.append(soft([ell((s * .098, -1.004, 1.300), (.045, .026, .022), R)], "#0a0810", res=.0085, tris=220, bones="eyes"))
        P.append(soft([ell((s * .100, -1.013, 1.300), (.036, .024, .0145), R)], c["eye"], res=.0065, tris=220, bones="eyes", glow=True))
        P.append(soft([cone((s * .030, -1.03, 1.335), (s * .150, -.965, 1.375), .024, .016)], coat, res=.0125, tris=200, bones="head"))
        a, t = np.array([s * .095, -.82, 1.38]), np.array([s * .175, -.70, 1.66])
        P.append(soft([cut(cone(a, t, .075, .008), cone(a + (0, -.06, .02), t * .85 + a * .15 + (0, -.03, 0), .052, .006))], coat, res=.0145, tris=500, bones="earL" if s > 0 else "earR"))
        if corrupt:
            P.append(soft(chain([(s * .06, -.90, 1.40), (s * .12, -.86, 1.54), (s * .15, -.96, 1.70), (s * .12, -1.08, 1.78)], [.042, .034, .022, .005]), tint("#15101c", .2, 9, top="#c23a2c", z0=1.45, z1=1.85), k=.02, res=.0145, tris=600, bones="head"))
    B["earL"] = ("head", (.095, -.82, 1.38), (.175, -.70, 1.66))
    B["earR"] = ("head", (-.095, -.82, 1.38), (-.175, -.70, 1.66))
    # mane: cloud lobes on the possessed god-hound, spiky fur on the wolf
    rng = np.random.default_rng(8)
    if corrupt:
        lobes = []
        for i in range(34):
            u, a = rng.uniform(0, 1), rng.uniform(-2.0, 2.0)
            y, zc, r = -.72 + u * .74, 1.12 - u * .20, .25 - u * .03
            lobes.append(ell((math.sin(a) * r, y + rng.uniform(-.04, .04), zc + math.cos(a) * r), rng.uniform(.085, .145)))
        P.append(soft(lobes, tint(c["mane"], .20, 6, 5, top=c["mane2"], z0=.95, z1=1.5), k=.05, res=.0235, tris=4200, bones=["neck", "chest"]))
        P.append(soft([ell(np.array(tail[i]) * (1 - f) + np.array(tail[i + 1]) * f + rng.normal(size=3) * .035, .085 + .035 * i) for i in range(4) for f in (.1, .5, .9)], tint(c["mane"], .2, 6, 6, top=c["mane2"], z0=.9, z1=1.5), k=.06, res=.024, tris=2200, bones=["tail1", "tail2", "tail3", "tail4"]))
        for s in (-1, 1):   # glowing cracks
            for pts in ([(.19, .30, 1.00), (.215, .20, .93), (.200, .13, .95), (.205, .04, .84)], [(.215, .47, .92), (.222, .42, .82), (.205, .45, .72)], [(.185, -.03, 1.0), (.205, -.06, .90), (.200, -.01, .82)], [(.10, -1.06, 1.255), (.085, -1.12, 1.23), (.075, -1.17, 1.235)]):
                P.append(soft(chain([(s * x, y, z) for x, y, z in pts], [.006] + [.015] * (len(pts) - 2) + [.004]), c["glow"], k=.01, res=.0095, tris=260, glow=True, bones="head" if pts[0][1] < -1 else ["body", "chest"]))
    else:
        locks = [cone((math.sin(a) * .20, -.70 + u * .62, 1.10 - u * .16 + math.cos(a) * .17), (math.sin(a) * .245, -.34 + u * .62, 1.09 - u * .18 + math.cos(a) * .235), .095, .010) for u in (0, .33, .66, 1) for a in np.linspace(-1.9, 1.9, 9) + (u * 1.3 % .4)]
        P.append(soft(locks, tint(c["mane"], .18, 7, 5, top=c["mane2"], z0=.95, z1=1.45), k=.04, res=.0225, tris=3600, bones=["neck", "chest"]))
        t = [np.array(p) for p in tail]
        P.append(soft(chain(t, [.07, .10, .12, .10, .012]), tint(c["mane"], .15, 7, 3, top=c["mane2"], z0=.9, z1=1.4), k=.06, res=.022, tris=900, bones=["tail1", "tail2", "tail3", "tail4"]))
        for s in (-1, 1):
            P.append(soft(chain([(s * .135, .05, 1.045), (s * .180, .12, .98), (s * .186, .05, .92), (s * .195, .11, .84)], [.006, .017, .017, .004]), c["glow"], k=.01, res=.0095, tris=260, glow=True, bones=["body", "chest"]))
    for s in (".L", ".R"):
        for n in ("fore", "hind"):
            T, K, F = np.array(B[n + s][1]), np.array(B[n + "2" + s][1]), np.array(B[n + "2" + s][2])
            x = 1 if s == ".L" else -1
            up = [ell(T + (x * .01, 0, -.05), (.105, .15, .19))] if n == "fore" else [ell(T + (x * .01, .0, -.07), (.115, .19, .23))]
            hock = K if n == "fore" else K + (0, .10, -.10)
            P.append(soft(up + [cone(T + (0, 0, -.12), K, .10, .064), cone(K, hock, .064, .054), cone(hock, F + (0, 0, .07), .054, .046)], coat, k=.08, res=.021, tris=1000, bones=["chest" if n == "fore" else "body", n + s, n + "2" + s]))
            P.append(soft([ell(F + (0, -.035, .018), (.078, .108, .052))] + [ell(F + (dx, -.115, .008), (.028, .042, .034)) for dx in (-.045, 0, .045)], tint(c["low"], .1, 8), k=.03, res=.0165, tris=600, bones=n + "2" + s))
            P += [soft([cone(F + (dx, -.145, .012), F + (dx, -.195, -.018), .014, .002)], c["bone"], res=.0075, tris=70, bones=n + "2" + s) for dx in (-.045, 0, .045)]
    return P, B


def nham_tuong():
    """Nham Cự Tượng: voi đá gác cổng làng, đẽo từ đá núi, phủ rêu, cổ quấn dây thừng bùa. Mẫu mới theo tên trong truyện (TRIAL)."""
    rock, light, low, rune = "#77736c", "#9a958a", "#4a4744", "#e8f4ff"
    B = four(1.30, 1.42, .42, (0, -.95, 1.72), (0, -1.38, 1.80), [(0, .72, 1.62), (0, .90, 1.46), (0, .96, 1.24), (0, .97, 1.02), (0, .96, .84)])
    trunk = [(0, -1.62, 1.66), (0, -1.86, 1.30), (0, -1.90, .90), (0, -1.84, .54), (0, -1.98, .34)]
    for i in range(4):
        B[f"trunk{i + 1}"] = ("head" if i == 0 else f"trunk{i}", trunk[i], trunk[i + 1])
    B["earL"] = ("head", (.34, -1.24, 1.98), (.86, -1.02, 1.86))
    B["earR"] = ("head", (-.34, -1.24, 1.98), (-.86, -1.02, 1.86))
    grain = tint(rock, .22, 3.2, 3, top=light, bottom=low, z0=.1, z1=2.3)

    def stone(v):          # moss settles on whatever is high
        c = np.asarray(grain(v))
        n = .5 + .5 * np.sin(v[:, 0] * 6.1 + 1.3) * np.sin(v[:, 1] * 4.3) * np.cos(v[:, 2] * 3.7)
        m = np.clip((v[:, 2] - 2.02 + n * .40) / .14, 0, 1)[:, None] * .85
        return c * (1 - m) + np.asarray(hexc("#5d7a3a")) * (.8 + .4 * n[:, None]) * m
    P = []
    # cut blocks, slightly turned, with dark seams between them
    slab = lambda c, h, r=.07, *a: box(c, h, r, rot(*(a or (0, 0, 0))))
    P.append(soft([ell((0, .05, 1.42), (.50, .86, .46))], low, res=.03, tris=1200, bones=["body", "chest"]))
    for c, h, a, b in [((0, -.48, 1.52), (.56, .33, .50), (4, 0, 2), ["chest"]), ((0, .10, 1.56), (.60, .23, .53), (0, 2, -1), ["chest", "body"]), ((0, .58, 1.46), (.55, .24, .50), (-6, 0, 1), ["body"]), ((0, -.42, 2.02), (.36, .30, .12), (8, 0, -3), ["chest"]), ((0, .20, 2.08), (.40, .28, .10), (-3, 2, 4), ["chest", "body"])]:
        P.append(soft([cut(slab(c, h, .13, *a), *[ell((c[0] + dx, c[1] + dy, c[2] + dz), .05) for dx, dy, dz in ((h[0] * .9, h[1] * .8, h[2] * .7), (-h[0] * .85, -h[1] * .7, h[2] * .8))])], stone, res=.026, tris=1500, bones=b))
    P.append(soft([cone((0, -.78, 1.66), (0, -1.14, 1.82), .36, .33)], low, res=.026, tris=500, bones=["chest", "neck"]))
    # head: brow slab, skull, cheeks
    P.append(soft([ell((0, -1.32, 1.86), (.38, .36, .38)), box((0, -1.42, 1.94), (.31, .25, .24), .12), ell((0, -1.56, 1.68), (.24, .20, .22))], stone, k=.10, res=.023, tris=3000, bones="head"))
    P.append(soft([box((0, -1.63, 2.02), (.29, .07, .060), .035, rot(-12, 0, 0))], stone, res=.019, tris=500, bones="head"))
    P.append(soft([box((0, -1.40, 2.25), (.20, .19, .06), .04, rot(4, 0, 5))], stone, res=.022, tris=400, bones="head"))
    for x in (-1, 1):
        R = rot(0, 0, -x * 26)
        P.append(soft([ell((x * .235, -1.615, 1.885), (.095, .055, .072), R)], "#15151a", res=.012, tris=260, bones="eyes"))
        P.append(soft([ell((x * .244, -1.648, 1.885), (.066, .040, .044), R)], rune, res=.009, tris=260, bones="eyes", glow=True))
        # ears: broad slabs with a broken edge
        c = np.array([x * .64, -1.08, 1.76])
        ear = box(c, (.33, .055, .40), .05, rot(0, x * 10, x * 24))
        P.append(soft([cut(ear, ell(c + (x * .33, .05, -.20), .11), ell(c + (x * .30, .10, .33), .09), ell(c + (x * .05, .0, -.45), .10))], stone, res=.021, tris=1100, bones="earL" if x > 0 else "earR"))
        # tusks
        P.append(soft(chain([(x * .19, -1.60, 1.62), (x * .27, -1.84, 1.42), (x * .29, -2.10, 1.40), (x * .24, -2.30, 1.54)], [.078, .066, .048, .012]), tint("#d9ceb4", .10, 5, bottom="#a8987a", z0=1.3, z1=1.6), k=.04, res=.017, tris=700, bones="head"))
        P.append(soft([ring((x * .215, -1.68, 1.555), .075, .020, R=rot(48, 0, 0))], "#a87a34", res=.011, tris=360, bones="head"))
    # trunk: stacked drums
    T = [np.array(p) for p in trunk]
    for i in range(4):
        a, b = T[i], T[i + 1]
        for f in (0, .5):
            r = .185 - .022 * (i + f)
            P.append(soft([cone(a * (1 - f) + b * f + (b - a) * .10, a * (.5 - f) + b * (.5 + f) - (b - a) * .02, r, r - .010)], stone, res=.019, tris=420, bones=f"trunk{i + 1}"))
    # legs: three drums and a foot block
    for s, x in ((".L", 1), (".R", -1)):
        for n in ("fore", "hind"):
            top, K, F = np.array(B[n + s][1]), np.array(B[n + "2" + s][1]), np.array(B[n + "2" + s][2])
            P.append(soft([box((top + K) / 2 + (0, 0, .06), (.215, .225, .33), .10, rot(0, x * 2, x * 5))], stone, res=.024, tris=900, bones=n + s))
            P.append(soft([box(K * .52 + F * .48 + (0, 0, .03), (.195, .200, .235), .09, rot(0, -x * 2, -x * 4))], stone, res=.023, tris=800, bones=n + "2" + s))
            P.append(soft([box(F + (0, -.02, .075), (.235, .255, .100), .055)], stone, res=.023, tris=600, bones=n + "2" + s))
            P.append(soft([cone(top + (0, 0, .05), F + (0, 0, .2), .15, .14)], low, res=.026, tris=300, bones=[n + s, n + "2" + s]))
            P += [soft([ell(F + (dx, -.265, .052), (.052, .032, .045))], "#c2b79c", res=.014, tris=120, bones=n + "2" + s) for dx in (-.13, 0, .13)]
    P.append(soft(chain([np.array(p) for p in [(0, .76, 1.62), (0, .90, 1.46), (0, .96, 1.24), (0, .97, 1.02), (0, .96, .84)]], [.075, .06, .05, .045, .07]), stone, k=.03, res=.019, tris=500, bones=["tail1", "tail2", "tail3", "tail4"]))
    # carved storm marks, a rope of paper charms
    for x in (-1, 1):
        for pts in ([(.575, -.55, 1.80), (.600, -.38, 1.62), (.600, -.56, 1.50), (.590, -.40, 1.28)], [(.600, .02, 1.78), (.625, .18, 1.62), (.625, .02, 1.52), (.610, .16, 1.34)], [(.565, .50, 1.70), (.580, .66, 1.54), (.575, .52, 1.42)]):
            P.append(soft(chain([(x * a, b, c) for a, b, c in pts], [.012] + [.034] * (len(pts) - 2) + [.010]), rune, k=.012, res=.013, tris=300, glow=True, bones=["chest", "body"]))
    P.append(soft(chain([(0, -1.545, 2.17), (.045, -1.60, 2.12), (-.035, -1.655, 2.10), (.010, -1.71, 2.05)], [.010, .022, .022, .008]), rune, k=.01, res=.011, tris=240, glow=True, bones="head"))
    R = rot(68, 0, 0)
    P.append(soft([ring((0, -.86, 1.64), .455, .062, R=R, sy=1.12)], tint("#cdb67e", .22, 22, 4, bottom="#9a8250", z0=1.1, z1=2.1), res=.019, tris=1800, bones=["chest", "neck"]))
    for i, a in enumerate(np.linspace(-1.15, 1.15, 6)):
        c = np.array([math.sin(a) * .49, -1.02 - .06 * math.cos(a), 1.64 - math.cos(a) * .47])
        P.append(soft([box(c + (0, -.055, -.10), (.045, .008, .070), .006, rot(8, 0, math.degrees(a) * .5)), box(c + (.022, -.062, -.215), (.045, .008, .065), .006, rot(8, 0, math.degrees(a) * .5))], "#f1ead8", res=.012, tris=200, bones="chest"))
    return P, B


BEASTS = {"nham_tuong": (nham_tuong, .6), "loi_mieu": (loi_mieu, .15), "khuyen_than": (lambda: hound(True), .5), "da_lang": (lambda: hound(False), .5)}


def build(name):
    fn, reach = BEASTS[name]
    pieces, bones = fn()
    return Model(name, pieces, bones, ao=.7, reach=reach)
