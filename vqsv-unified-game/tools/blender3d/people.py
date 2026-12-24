"""Kael và dân làng: cùng một bộ xương, khác quần áo và khuôn mặt. Kael dựng theo prototype/assets/characters/kael_pixel_v2.png
(tóc đen rối, khăn đỏ, áo xanh rêu viền kem, la bàn vàng bên hông trái). Elden, Mae, Bran và dân làng lấy màu tóc, màu áo từ npc_*_sheet.webp của bản 2D;
râu, gậy đèn, giỏ thuốc và cung là thêm mới (TRIAL)."""
import math

import numpy as np

from kit import Model, band, bell, block, box, chain, cone, cut, ell, lathe, mirror, ring, rod, rot, soft, tint, union

SKIN, DARK = "#eab38c", "#17151c"

# name: (parent, head, tail); .L is the character's left (+x)
def skeleton(h=1.0, w=1.0):
    b = {
        "root": (None, (0, 0, 0), (0, 0, .1)),
        "hips": ("root", (0, 0, .47), (0, 0, .56)),
        "spine": ("hips", (0, 0, .56), (0, 0, .72)),
        "chest": ("spine", (0, 0, .72), (0, 0, .87)),
        "head": ("chest", (0, 0, .91), (0, 0, 1.3)),
        "eyes": ("head", (0, -.19, 1.105), (0, -.25, 1.105)),
        "scarf1": ("chest", (.1, .10, .90), (.2, .17, .82)),
        "scarf2": ("scarf1", (.2, .17, .82), (.28, .22, .70)),
        "scarf3": ("scarf2", (.28, .22, .70), (.33, .25, .56)),
    }
    for s, x in ((".L", 1), (".R", -1)):
        b["arm" + s] = ("chest", (x * .135 * w, 0, .845), (x * .225 * w, .005, .685))
        b["fore" + s] = ("arm" + s, (x * .225 * w, .005, .685), (x * .285 * w, -.025, .535))
        b["hand" + s] = ("fore" + s, (x * .285 * w, -.025, .535), (x * .305 * w, -.035, .47))
        b["leg" + s] = ("hips", (x * .075 * w, 0, .46), (x * .08 * w, -.005, .27))
        b["shin" + s] = ("leg" + s, (x * .08 * w, -.005, .27), (x * .08 * w, .005, .07))
        b["foot" + s] = ("shin" + s, (x * .08 * w, .005, .07), (x * .085 * w, -.11, .03))
    return b


def both(piece_fn):
    return [piece_fn(1, ".L"), piece_fn(-1, ".R")]


HEAD = [ell((0, 0, 1.13), (.222, .205, .212)), ell((0, -.045, 1.01), (.142, .135, .1))]


def face_y(x, z):
    """y of the front of the head at (x, z)."""
    f = union(HEAD, .08)[0]
    ys = np.linspace(-.3, 0, 600)
    d = f(np.c_[np.full(600, x), ys, np.full(600, z)])
    return ys[np.argmax(d < 0)]


def head(skin=SKIN, iris="#5b3a24", brow=DARK, eye=1.0, smile=.0, old=False, brow_tilt=0, lash=False, blush=True):
    def cheeks(v):
        c = tint(skin, .02)(v)
        if blush:
            for sx in (-1, 1):
                d = np.linalg.norm((v - np.array([sx * .125, face_y(.125, 1.045), 1.045])) / np.array([1, 1.4, .75]), axis=1)
                k = np.clip(1 - d / .055, 0, 1)[:, None] * .45
                c = c * (1 - k) + np.array([.78, .20, .14]) * k
        return c
    out = [soft(HEAD + [ell((0, face_y(0, 1.075) - .002, 1.07), (.018, .02, .016)), cone((0, .01, .86), (0, .005, .98), .06)], cheeks, k=.05, res=.0095,
                tris=2600, bones="head"),
           *both(lambda s, _: soft([ell((s * .222, .012, 1.095), (.026, .036, .046), rot(0, s * 12, 0))], skin, res=.008, tris=200, bones="head"))]
    for s in (-1, 1):
        x, z = s * .088, 1.108
        y = face_y(abs(x), z)
        tilt = rot(6, 0, -s * 24)
        out += [soft([ell((x, y + .010, z), (.040 * eye, .0145, .052 * eye), tilt)], "#f7f3ee", res=.005, tris=260, bones="eyes"),
                soft([ell((x - s * .003, y + .003, z - .003), (.030 * eye, .0135, .044 * eye), tilt)], iris, res=.005, tris=260, bones="eyes"),
                soft([ell((x - s * .003, y - .002, z - .002), (.021 * eye, .0120, .033 * eye), tilt)], "#0c0a10", res=.005, tris=200, bones="eyes"),
                soft([ell((x - s * .010, y - .0115, z + .017), (.0095, .005, .0115))], "#ffffff", res=.003, tris=60, bones="eyes"),
                soft(chain([(x - s * .042, y - .004, z + .050 * eye), (x, y - .008, z + .058 * eye), (x + s * .042, y + .008, z + .043 * eye)],
                           [.0055, .008, .0055 if not lash else .009]), DARK, k=.005, res=.004, tris=160, bones="eyes")]
        by = z + .092
        out.append(soft(chain([(x - s * .040, face_y(.048, by) - .004, by - .010 + brow_tilt), (x + s * .008, face_y(.09, by) - .006, by + .006),
                               (x + s * .046, face_y(.13, by) - .002, by - .006 - brow_tilt)], [.0085, .0105, .006] if not old else [.013, .016, .012]),
                        brow, k=.01, res=.005, tris=180, bones="head"))
    m = 1.018
    out.append(soft(chain([(-.030, face_y(.03, m) - .001, m + smile), (0, face_y(0, m - .003) - .001, m - .003), (.030, face_y(.03, m) - .001, m + smile)],
                          [.0045, .006, .0045]), "#8a3b33", k=.004, res=.0035, tris=160, bones="head"))
    return out


def spikes(rows, k=.02, bend=.16):
    """Hair locks: (base, tip, radius), bowed away from the skull, tapering to a point."""
    out = []
    for a, b, r in rows:
        a, b = np.array(a, float), np.array(b, float)
        up = (a + b) / 2 - np.array([0, .02, 1.12])
        p = [a * (1 - t) ** 2 + ((a + b) / 2 + up * bend) * 2 * t * (1 - t) + b * t * t for t in (0, .35, .7, 1)]
        out += chain(p, [r, r * .82, r * .46, .002])
    return out


def on_head(az, el, r=1.0):
    """Point on the hair cap; az 0 = front, 90 = the character's left; el up from the horizontal."""
    a, e = math.radians(az), math.radians(el)
    return np.array([math.sin(a) * math.cos(e) * .235 * r, .018 - math.cos(a) * math.cos(e) * .225 * r, 1.155 + math.sin(e) * .225 * r])


def arms(sleeve, cuff, glove, hand=SKIN, w=1.0, bulk=1.0, long=False):
    b, out = skeleton(1, w), []
    for s in (".L", ".R"):
        S, E, H = (np.array(b[n + s][1]) for n in ("arm", "fore", "hand"))
        T = np.array(b["hand" + s][2])
        ab = ["chest", "arm" + s, "fore" + s]
        if long:
            out.append(soft([cone(S, E, .066 * bulk, .058 * bulk), cone(E, H * .96 + E * .04, .058 * bulk, .074 * bulk)], sleeve, k=.03, res=.0105, tris=900, bones=ab))
            out.append(soft([ring(H * .98 + E * .02, .062 * bulk, .012, R=rot(0, (-20 if s == ".L" else 20), 0))], cuff, res=.007, tris=300, bones="fore" + s))
        else:
            out.append(soft([cone(S, E * .92 + S * .08, .066 * bulk, .062 * bulk)], sleeve, res=.0105, tris=600, bones=ab[:2]))
            m = E * .75 + H * .25
            out.append(soft([cone(E * .8 + S * .2, m, .060 * bulk, .066 * bulk), cone(E, m, .063 * bulk, .062 * bulk)], cuff, k=.02, res=.0095, tris=420, bones=["arm" + s, "fore" + s]))
            out.append(soft([cone(m, H, .050 * bulk, .058 * bulk), ], glove, k=.02, res=.009, tris=420, bones="fore" + s))
        x = 1 if s == ".L" else -1
        out.append(soft([ell(H * (.2 if long else .45) + T * (.8 if long else .55), (.042, .046, .05)), cone(T + (0, -.005, .012), T + (-x * .004, -.028, -.012), .024, .021)] + ([] if long else [cone(H + (0, -.02, -.005), H + (-x * .020, -.062, -.022), .017, .014)]),
                        hand, k=.03, res=.0085, tris=420, bones="hand" + s))
    return out


def legs(trouser, boot, trim, w=1.0, sole="#2a1a12"):
    b, out = skeleton(1, w), []
    for s in (".L", ".R"):
        L, K, A = (np.array(b[n + s][1]) for n in ("leg", "shin", "foot"))
        x = L[0]
        out.append(soft([cone(L + (0, 0, .03), K, .078, .062), cone(K, A + (0, 0, .1), .062, .055)], trouser, k=.03, res=.011, tris=700, bones=["hips", "leg" + s, "shin" + s]))
        out.append(soft([cone(K + (0, .002, -.035), A + (0, .008, .0), .066, .060), ell((x * 1.07, -.045, .052), (.064, .118, .052)), ell((x * 1.05, .03, .05), (.056, .06, .05)), box((x * 1.07, -.035, .036), (.054, .112, .034), .033)],
                        tint(boot, .10, 9), k=.05, res=.0105, tris=1000, bones=["shin" + s, "foot" + s]))
        out.append(soft([ring(K + (0, .002, -.035), .064, .017, squash=1.5)], trim, res=.0085, tris=420, bones="shin" + s))
        out.append(soft([box((x * 1.07, -.036, .011), (.057, .117, .012), .011)], sole, res=.009, tris=260, bones="foot" + s))
    return out


def torso(color, w=1.0, belly=0.0):
    core = [cone((0, 0, .53), (0, 0, .77), .135 * w, .135 * w), ell((0, 0, .80), (.165 * w, .115, .085)), ell((0, -.01, .60), (.142 * w + belly, .125 + belly, .12))]
    return union(core, .05), soft(core, color, k=.05, res=.012, tris=1600, bones=["hips", "spine", "chest"])


def messy_hair(color):
    """The spiky hair every villager of the prototype shares (kael_pixel_v2.png, npc_*_sheet.webp)."""
    # ---- hair: a cap cut open over the face, locks swept to both sides, tufts at the back
    cap = cut(ell((0, .022, 1.165), (.244, .232, .226)), ell((0, -.255, 1.045), (.205, .155, .155)), ell((0, -.05, .93), (.3, .3, .12)))
    locks = []
    for az, tip, r in [(-62, (-.205, -.165, 1.045), .062), (-40, (-.160, -.236, 1.118), .064), (-20, (-.098, -.262, 1.158), .066), (2, (-.028, -.270, 1.128), .068),
                       (22, (.066, -.264, 1.165), .064), (42, (.156, -.232, 1.122), .064), (64, (.208, -.160, 1.040), .060)]:
        locks.append((on_head(az * .8, 42, .92), tip, r))
    rng = np.random.default_rng(5)
    # rows of locks: (height, how many, thickness, reach, droop of the tip in degrees)
    for el, n, r, out, droop in [(-20, 9, .046, 1.30, -26), (4, 10, .050, 1.46, -24), (28, 9, .050, 1.52, -20), (54, 8, .048, 1.50, -14)]:
        for i in range(n):
            az = 78 + (i + .5) * 204 / n + rng.uniform(-7, 7)
            a = on_head(az, el, .90)
            t = on_head(az + rng.uniform(-20, 20), el + droop + rng.uniform(-8, 10), out + rng.uniform(-.08, .10))
            locks.append((a, t, r))
    locks += [(on_head(-25, 66, .92), on_head(-66, 44, 1.42), .052), (on_head(20, 68, .92), on_head(62, 42, 1.44), .052), (on_head(-10, 84, .92), on_head(-40, 72, 1.42), .046),
              (on_head(60, 80, .92), on_head(80, 62, 1.46), .046), (on_head(180, 80, .92), on_head(170, 58, 1.52), .048)]
    return soft([cap] + spikes(locks), color, k=.012, res=.0088, tris=6500, bones="head")


def scarf(red):
    out = []
    # ---- scarf
    out.append(soft([ring((0, .0, .905), .105, .043, squash=.85, R=rot(8, 0, 0), sx=1.12, sy=1.0), ring((0, -.012, .878), .118, .036, squash=.8, R=rot(13, 6, 0), sx=1.12, sy=1.0)],
                  tint(red, .14, 16, 2), k=.012, res=.0095, tris=2200, bones="chest"))
    tail = lambda dx, dy, dz: [np.array(p) + (dx, dy, dz) for p in [(.10, .10, .895), (.175, .155, .845), (.235, .19, .775), (.285, .225, .69), (.325, .245, .60)]]
    out.append(soft([s for i in range(4) for s in chain([p + np.array([.014, -.012, .010]) * (i - 1.5) for p in tail(0, 0, 0)], [.024, .023, .024, .026, .020])],
                  tint(red, .16, 14, 4), k=.02, res=.0095, tris=1500, bones=["scarf1", "scarf2", "scarf3"]))
    return out


def kael():
    green, hem, leather, red = "#2f5a5c", "#e9dcc0", "#6b4027", "#b5281f"
    shape, body = torso(tint(green, .06, 8))
    P = head(iris="#4a3f58", brow="#201c26", eye=1.06, brow_tilt=-.004)
    P.append(messy_hair(tint("#2b2833", .22, 14, 3, top="#4b4756", z0=1.16, z1=1.48)))
    # ---- clothes
    P.append(body)
    P += arms(green, hem, "#54301e")
    P += legs("#2c2a38", "#6e4129", "#94603b")
    skirt = bell(.375, .56, .215, .142, slit=13, inner=.02)
    P.append(soft([skirt], tint(green, .06, 8), res=.0105, tris=1900, bones=["hips", "leg.L", "leg.R"]))
    lo = bell(.366, .398, .221, .211, slit=13, inner=.030, full=(.375, .56))
    P.append(soft([lo], hem, res=.0085, tris=1100, bones=["hips", "leg.L", "leg.R"]))
    P.append(soft([lathe_ring(.555, .150, .023, .022)], leather, res=.009, tris=900, bones="hips"))
    P.append(soft([band(shape, (.62, 0, .78), .543, .020)], leather, res=.0085, tris=1200, bones=["hips", "spine", "chest"]))
    P.append(block((0, -.158, .555), (.052, .016, .046), "#c9973c", .006, bones="hips"))
    P += scarf(red)
    P += compass_at((.172, -.082, .475), 40)
    return P, skeleton()


def lathe_ring(z, r, rr, h):
    return ring((0, 0, z), r, .013, squash=h / .013)


def compass_at(c, turn):
    R = rot(90, 0, turn)
    disc = lambda prof, col, **k: lathe(prof, col, 20, **k).moved(R, c)
    out = [disc([(0, -.012), (.038, -.012), (.044, -.004), (.044, .008), (.037, .014), (.034, .012)], "#d9a536"), disc([(0, .0105), (.034, .0105)], "#f3ead2"),
           block((0, 0, .0125), (.008, .046, .002), "#c22d22", .001).moved(R, c), soft([ring((0, .052, .0), .010, .004)], "#d9a536", res=.003, tris=160).moved(R, c)]
    for p in out:
        p.bones = "hips"
    return out


def elden():
    robe, trim = "#6e4526", "#e9dcc0"
    shape, body = torso(tint(robe, .06, 7), 1.02, .012)
    P = head(skin="#e2aa84", iris="#4a5a66", brow="#d8d3cc", old=True, eye=.90, smile=.002)
    white = tint("#d9d3cb", .12, 16, 1, bottom="#aaa39e", top="#f4f1ea", z0=.75, z1=1.42)
    P.append(messy_hair(white))
    beard = [ell((0, -.115, .975), (.135, .085, .06)), cone((0, -.165, .95), (0, -.185, .70), .092, .022)]
    beard += [cone((s * x, -.15, .97), (s * x * .8, -.185 - .01 * x, z), .05, .012) for s in (-1, 1) for x, z in ((.045, .74), (.095, .83), (.13, .90))]
    P.append(soft(beard, white, k=.028, res=.0105, tris=2400, bones=["head", "chest"]))
    P.append(soft([cone((s * .008, -.232, 1.045), (s * .085, -.212, 1.015), .021, .007) for s in (-1, 1)], white, k=.012, res=.007, tris=500, bones="head"))
    P.append(body)
    P += arms(tint(robe, .06, 7), trim, robe, "#dca27e", 1.02, 1.12, long=True)
    P += legs("#7d2430", "#6e4129", "#94603b")
    P.append(soft([bell(.17, .57, .222, .15, slit=14, inner=.026)], tint(robe, .07, 7, bottom="#4a2d1a", z0=.1, z1=.5), res=.0125, tris=2600, bones=["hips", "leg.L", "leg.R"]))
    P.append(soft([bell(.16, .195, .231, .222, slit=14, inner=.036, full=(.17, .57))], trim, res=.0105, tris=1000, bones=["hips", "leg.L", "leg.R"]))
    P.append(soft([bell(.07, .54, .195, .138, inner=.024)], tint("#7d2430", .08, 8, bottom="#541a26", z0=.05, z1=.4), res=.0125, tris=1500, bones=["hips", "leg.L", "leg.R"]))
    P.append(soft([lathe_ring(.56, .158, .024, .022)], "#3f2818", res=.0095, tris=800, bones="hips"))
    P += scarf("#e6d8b8") 
    # staff with a small lamp, held in the right hand
    H = np.array(skeleton()["hand.R"][2])
    x, y = H[0] - .018, H[1] - .035
    P.append(soft(chain([(x, y, .02), (x - .01, y + .005, .5), (x + .006, y, .95), (x - .012, y, 1.22), (x + .035, y, 1.34), (x + .085, y, 1.32), (x + .095, y, 1.27)], [.017, .018, .017, .02, .018, .015, .012]),
                  tint("#7a5638", .16, 18), k=.01, res=.0095, tris=1200, bones="hand.R"))
    P.append(soft([ell((x + .095, y, 1.205), (.033, .033, .042))], "#ffc468", res=.008, tris=260, glow=True, bones="hand.R"))
    P += [block((x + .095, y, z), (.06, .06, .012), "#54402c", .004, bones="hand.R") for z in (1.158, 1.252)]
    return P, skeleton(1, 1.02)


def mae():
    dress, apron, hair = "#e0a528", "#f4ead6", "#e8668e"
    shape, body = torso(tint(dress, .06, 8), .93)
    P = head(iris="#5a3a2c", brow="#a8405e", eye=1.08, smile=.006, lash=True)
    cap = cut(ell((0, .025, 1.158), (.242, .226, .222)), ell((0, -.26, 1.04), (.20, .16, .165)), ell((0, -.05, .92), (.3, .3, .11)))
    locks = [(on_head(-8, 52, .92), (-.13, -.232, 1.165), .068), (on_head(-36, 40, .92), (-.212, -.155, 1.065), .062), (on_head(12, 52, .92), (.135, -.23, 1.17), .068),
             (on_head(40, 40, .92), (.212, -.155, 1.065), .062), (on_head(-80, 0, .92), (-.218, -.05, .93), .045), (on_head(80, 0, .92), (.218, -.05, .93), .045)]
    P.append(soft([cap] + spikes(locks) + [ell((0, .215, 1.315), (.105, .10, .10)), ell((0, .15, 1.28), (.07, .07, .06))], tint(hair, .18, 16, 4, top="#ff9cb8", z0=1.1, z1=1.4), k=.025, res=.0105, tris=4200, bones="head"))
    P.append(soft([ring((0, .185, 1.29), .062, .016, R=rot(-52, 0, 0))], "#d9b44c", res=.007, tris=400, bones="head"))
    P.append(body)
    P += arms(tint(dress, .06, 8), apron, SKIN, w=.95, bulk=.9)
    P += legs("#c8c8ac", "#a34a2a", "#c86a3c", .95)
    P.append(soft([bell(.14, .58, .235, .132, inner=.025)], tint(dress, .07, 8, bottom="#b87a1c", z0=.14, z1=.5), res=.012, tris=2400, bones=["hips", "leg.L", "leg.R"]))
    front = bell(.19, .58, .243, .146, inner=.022)
    f = front[0]
    P.append(soft([(lambda p: np.maximum(f(p), (np.abs(np.arctan2(p[:, 0], -p[:, 1])) - .72) * .2), front[1], front[2])], apron, res=.011, tris=1200, bones=["hips", "leg.L", "leg.R"]))
    P.append(soft([band(shape, (0, 0, 1), .70, .075, .010)], apron, res=.0095, tris=0 or 900, bones=["spine", "chest"]))
    P.append(soft([lathe_ring(.575, .138, .02, .018)], "#d8681e", res=.009, tris=700, bones="hips"))
    P += [block((sx * .150, face_y(.15, 1.27) * 1.0 - .03, 1.275), (.045, .018, .045), "#f4c93c", .005, R=rot(0, 45, sx * 38), bones="head") for sx in (-1, 1)]
    P += scarf("#f6f0f2")
    # herb basket on the left arm
    c = np.array([.33, -.07, .50])
    P.append(lathe([(.075, -.06), (.095, -.01), (.102, .035), (.092, .035), (.085, 0)], tint("#a87a45", .18, 30), 18, c, bones="fore.L"))
    P.append(soft([ring(c + (0, 0, .03), .09, .008, R=rot(90, 0, 70), squash=1)], "#8a6236", res=.0075, tris=500, bones="fore.L"))
    P.append(soft([ell(c + (dx, dy, .045), r) for dx, dy, r in [(.03, .02, .045), (-.03, .025, .04), (0, -.035, .042), (.045, -.03, .032)]], tint("#69b35f", .3, 40), k=.01, res=.0105, tris=600, bones="fore.L"))
    P.append(soft([ell(c + (dx, dy, .09), .014) for dx, dy in [(.03, .0), (-.02, .03), (-.01, -.03)]], "#8ff2d0", res=.007, tris=200, glow=True, bones="fore.L"))
    return P, skeleton(1, .95)


def bran():
    coat, trim, hair = "#2f56a4", "#e9dcc0", "#6b3a20"
    shape, body = torso(tint(coat, .07, 9), 1.08, .010)
    P = head(skin="#e0a074", iris="#4a3020", brow="#4a2614", eye=.94, brow_tilt=-.005, blush=False)
    P.append(messy_hair(tint(hair, .2, 14, 3, top="#94552c", z0=1.12, z1=1.42)))
    P.append(soft([ell((0, -.095, .975), (.140, .098, .060)), cone((0, -.165, .955), (0, -.185, .895), .045, .014)] + [cone((sx * .165, -.06, 1.07), (sx * .13, -.115, .985), .028, .04) for sx in (-1, 1)],
                  tint(hair, .2, 20, 2), k=.025, res=.0105, tris=1200, bones="head"))
    # the headband, tied at the back with two loose ends
    P.append(soft([ring((0, .018, 1.262), .243, .020, squash=2.0, R=rot(-7, 0, 0), sx=1.05, sy=1.02), cone((.03, .262, 1.23), (.10, .345, 1.10), .028, .02), cone((-.01, .262, 1.23), (-.03, .345, 1.06), .028, .018)],
                  tint("#3f74d8", .12, 14), k=.02, res=.0098, tris=1700, bones="head"))
    P.append(body)
    P += arms(tint(coat, .07, 9), trim, "#d8742a", "#e0a074", 1.07, 1.10)
    P += legs("#5a3c28", "#7a4a2c", "#a86a3c", 1.05)
    P.append(soft([bell(.36, .57, .228, .158, slit=13, inner=.022)], tint(coat, .08, 9), res=.0115, tris=1900, bones=["hips", "leg.L", "leg.R"]))
    P.append(soft([bell(.350, .384, .236, .225, slit=13, inner=.032, full=(.36, .57))], trim, res=.0095, tris=1000, bones=["hips", "leg.L", "leg.R"]))
    P.append(soft([lathe_ring(.555, .168, .024, .022)], "#d8742a", res=.0095, tris=900, bones="hips"))
    P.append(soft([band(shape, (-.62, 0, .78), .535, .020)], "#8a4a22", res=.009, tris=1100, bones=["hips", "spine", "chest"]))
    P += scarf("#e8842c")
    # bow across the back, quiver with arrows
    P.append(soft(chain([(-.30, .19, .42), (-.27, .215, .56), (-.17, .225, .72), (-.06, .225, .86), (.07, .225, .97), (.21, .215, 1.05), (.34, .19, 1.07)], [.008, .014, .017, .019, .017, .014, .008]), "#8a5a30", k=.008, res=.0085, tris=900, bones="chest"))
    P.append(rod((-.30, .19, .42), (.34, .19, 1.07), .0035, "#e8e0d0", sides=5, bones="chest"))
    P.append(rod((.02, .185, .60), (.15, .20, .90), .042, "#5a3a24", .05, 10, bones="chest"))
    for i, (dx, dy) in enumerate([(0, 0), (.02, .012), (-.018, .014)]):
        P.append(rod((.14 + dx, .20 + dy, .86), (.205 + dx, .208 + dy, 1.01), .005, "#d8c8a8", sides=5, bones="chest"))
        P.append(block((.200 + dx, .207 + dy, .998), (.022, .005, .05), "#b5281f", .002, R=rot(0, 24, 0), bones="chest"))
    return P, skeleton(1, 1.12)


def villager(kind):
    """Two townsfolk for the square: a woman with a headscarf, a man with green hair (npc_villager_sheet.webp)."""
    a = kind == "a"
    main, second, hair = ("#8a4b5c", "#e6d2b4", "#3a2620") if a else ("#6e2c32", "#e6d2b4", "#3a5a22")
    shape, body = torso(tint(main, .07, 8), .94 if a else 1.04, 0 if a else .015)
    P = head(skin="#e6ad86" if a else "#d69c74", iris="#3a2a22", brow=hair, eye=1.02 if a else .92, smile=.005, lash=a)
    if a:
        P.append(soft([cut(ell((0, .03, 1.16), (.25, .235, .228)), ell((0, -.27, 1.05), (.205, .17, .185)), ell((0, -.04, .93), (.2, .3, .11))), cone((0, .2, 1.06), (.02, .26, .90), .07, .02), cone((0, .2, 1.06), (-.05, .25, .92), .06, .02)],
                      tint("#d8b24e", .12, 14), k=.03, res=.0115, tris=2200, bones="head"))
        P.append(soft(spikes([(on_head(s * 4, 34, .97), (s * .165, -.196, 1.165), .040) for s in (-1, 1)] + [(on_head(s * 2, 26, .97), (s * .085, -.222, 1.185), .034) for s in (-1, 1)], bend=.02), hair, k=.02, res=.0095, tris=700, bones="head"))
    else:
        P.append(messy_hair(tint("#4f8a2a", .2, 14, 3, bottom="#2c5a26", top="#8ec83e", z0=1.05, z1=1.44)))
        P += scarf("#e8d0a0")
    P.append(body)
    P += arms(tint(main, .07, 8), second, "#e6ad86" if a else "#d69c74", "#e6ad86" if a else "#d69c74", .95 if a else 1.04, .92 if a else 1.04)
    P += legs("#5a4a3c", "#4f3626", "#6e5038", .95 if a else 1.02)
    P.append(soft([bell(.13 if a else .37, .57, .238 if a else .205, .138 if a else .152, inner=.025)], tint(main if not a else "#6e3a4a", .07, 9), res=.012, tris=2000, bones=["hips", "leg.L", "leg.R"]))
    P.append(soft([lathe_ring(.565, .142 if a else .16, .02, .02)], "#5f4028", res=.0095, tris=700, bones="hips"))
    return P, skeleton(1, .95 if a else 1.04)


def cloaked():
    """Kẻ trùm áo choàng (MQ005): không thấy mặt, chỉ hai đốm mắt tím dưới mũ trùm."""
    cloth = tint("#2b2338", .16, 8, 5, top="#43345c", bottom="#17131f", z0=.05, z1=1.4)
    shape, body = torso(cloth, 1.0)
    P = [body]
    P.append(soft([ell((0, .015, 1.10), (.215, .200, .220))], "#08060c", res=.015, tris=500, bones="head"))
    hood = cut(union([ell((0, .02, 1.125), (.262, .255, .270)), cone((0, .10, 1.30), (0, .30, 1.42), .13, .02), ell((0, .02, .93), (.235, .20, .10))], .07), ell((0, -.235, 1.09), (.172, .165, .185)), ell((0, .015, 1.10), (.222, .207, .227)))
    P.append(soft([hood], cloth, res=.0115, tris=3600, bones=["head", "head", "chest"]))
    P += [soft([ell((s * .072, -.176, 1.105), (.030, .016, .017), rot(0, s * 18, 0))], "#c87bff", res=.006, tris=160, bones="eyes", glow=True) for s in (-1, 1)]
    P += arms(cloth, "#6a4a8c", cloth, "#1a1524", 1.0, 1.18, long=True)
    P += legs("#1d1828", "#1d1828", "#2b2338")
    P.append(soft([bell(.03, .95, .335, .155, slit=5, inner=.022)], cloth, res=.0135, tris=3600, bones=["hips", "spine", "chest", "leg.L", "leg.R"]))
    P.append(soft([bell(.05, .085, .334, .330, slit=5, inner=.030, full=(.03, .95))], "#6a4a8c", res=.0115, tris=1000, bones=["hips", "leg.L", "leg.R"]))
    P.append(soft([ell((0, -.170, .905), (.036, .020, .036))], "#b98a32", res=.008, tris=260, bones="chest"))
    return P, skeleton(1, 1.02)


PEOPLE = {"cloaked": cloaked, "kael": kael, "elden": elden, "mae": mae, "bran": bran, "villager_a": lambda: villager("a"), "villager_b": lambda: villager("b")}


def build(name):
    pieces, bones = PEOPLE[name]()
    return Model(name, pieces, bones, ao=.7, reach=.22)
