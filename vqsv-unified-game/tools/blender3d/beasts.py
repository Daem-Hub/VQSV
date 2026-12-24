"""Bầy thú, kiểu chibi: đầu to, thân tròn, chân ngắn, mắt to vẽ trên mặt. Lôi Miêu (mèo sấm nhỏ, tai phải có sẹo), Hắc Vân Khuyển (chó mây đen bị Ma Khống
Cầu điều khiển), Dã Lang Bão Tố (sói xám cau có) và Nham Cự Tượng (voi đá gác cổng). Thiết kế mới theo mô tả của truyện, không dựa trên hình pet của
VQSV5/VQSV6 (TRIAL). Mọi con dùng chung tên xương."""
import math

import numpy as np

from kit import Model, Piece, block, box, chain, cone, cut, decal, ell, ellipse2, front_of, hexc, lathe, lock, loft, ring, rot, soft, stroke2, tint, union
from people import INK, fade, flower, hair_colors, mix, smooth


def four(length, height, width, neck, head, tail, eye):
    """Quadruped bones: body along y (head at -y). length = shoulder to hip, height = shoulder, eye = (y, z) of the eyes."""
    f, r = -length / 2, length / 2
    b = {
        "root": (None, (0, 0, 0), (0, 0, .1)),
        "body": ("root", (0, r, height), (0, 0, height)),
        "chest": ("body", (0, 0, height), (0, f, height)),
        "neck": ("chest", (0, f, height), neck),
        "head": ("neck", neck, head),
        "eyes": ("head", (0, eye[0], eye[1]), (0, eye[0] - .06, eye[1])),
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


def bezier(a, b, c, n=5):
    a, b, c = (np.array(q, float) for q in (a, b, c))
    return [a * (1 - t) ** 2 + 2 * b * t * (1 - t) + c * t * t for t in np.linspace(0, 1, n)]


def round_eyes(front, x, z, w, h, iris, turn=0, angry=0.0, lift=1.0, white="#ffffff", glow=False, rim=INK):
    """Big glossy eyes; angry > 0 cuts the top off at a slant (toward the nose)."""
    out, L = [], lift * .0014

    def add(o, s, dx, dz, k, c, r=4, **kw):
        out.append(decal(np.asarray(o) * [s, 1], (s * (x + dx), z + dz), front, L * k, c, rings=r, bones="eyes", **kw))

    def shut(o):                         # everything above a slanted lid is pushed down to it
        o = np.array(o, float)
        if angry:
            lid = h * (.62 - angry * .55) + o[:, 0] / w * h * angry * .62
            o[:, 1] = np.minimum(o[:, 1], lid)
        return o
    for s in (-1, 1):
        add(shut(ellipse2(w * 1.10, h * 1.09, 34, 2.2, turn=turn)), s, 0, 0, 1.4, rim, 5)
        add(shut(ellipse2(w, h, 34, 2.2, turn=turn)), s, 0, 0, 2.6, fade(white, mix(white, "#8f86b8", .35), .2, 1.0), 6)
        add(shut(ellipse2(w * .86, h * .90, 30, turn=turn)), s, -w * .06, -h * .02, 3.8, fade(iris[0], iris[1], -.75, .6), 6, glow=glow)
        add(shut(ellipse2(w * .46, h * .56, 24, turn=turn)), s, -w * .06, h * .02, 5.0, "#1a1228", 3)
        if not angry:
            add(ellipse2(w * .30, h * .29, 20), s, -w * .30, h * .42, 6.4, "#c4c4c4", 2, glow=True)
            add(ellipse2(w * .15, h * .14, 14), s, w * .30, -h * .34, 6.4, "#a8a8a8", 2, glow=True)
        else:
            add(ellipse2(w * .17, h * .15, 14), s, -w * .26, h * .10, 6.4, "#c4c4c4", 2, glow=True)
    return out


def flank(shape, outline, y, z, color, bones, x0, x1, lift):
    """A glowing mark on both flanks: the outline (y, z) projected sideways onto a blend of shapes."""
    f, xs, out = shape[0], np.linspace(x0, x1, 600), []
    o = np.asarray(outline, float)
    o = np.vstack([a + (b - a) * t for a, b in zip(o, np.roll(o, -1, axis=0)) for t in (0, 1 / 3, 2 / 3)])
    m = o.mean(axis=0)
    pts = np.vstack([m + (o - m) * k for k in (1, .6, .25)] + [m[None]])
    x = np.array([xs[np.argmax(f(np.c_[xs, np.full(600, y + u), np.full(600, z + w)]) > 0)] for u, w in pts]) + lift
    n = len(o)
    F = [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for j in range(2) for i in range(n)] + [[2 * n + i, 2 * n + (i + 1) % n, 3 * n] for i in range(n)]
    for s in (-1, 1):
        v = np.c_[s * x, y + pts[:, 0], z + pts[:, 1]]
        area = sum(v[a][1] * v[b][2] - v[b][1] * v[a][2] for a, b in zip(range(n), [*range(1, n), 0]))
        out.append(Piece(v, F if area * s > 0 else [q[::-1] for q in F], color, glow=True, bones=bones, shade=0))
    return out


BOLT = np.array([(.30, 1.0), (-.52, -.04), (-.10, .0), (-.32, -.96), (.52, .23), (.12, .20), (.48, 1.0)])


def cheeks(front, x, z, r, skin, color="#ff9fae"):
    return [decal(ellipse2(r, r * .62, 22), (s * x, z), front, .0016, lambda u, v: mix(skin, color, (.75 * np.clip(1 - np.hypot(u, v), 0, 1) ** .7)[:, None]), rings=5, bones="head") for s in (-1, 1)]


def paw(c, r, color, bones, toes=None, pad=None):
    """A bun of a foot with three toes."""
    c = np.array(c, float)
    P = [soft([ell(c + (0, -.18 * r, r * .62), (r * .98, r * 1.18, r * .74))] + [ell(c + (dx * r, -r * 1.02, r * .44), (r * .36, r * .42, r * .42)) for dx in (-.56, 0, .56)], color, k=r * .16, res=r * .16, tris=520, bones=bones)]
    if toes:
        P += [soft([cone(c + (dx * r, -r * 1.36, r * .38), c + (dx * r, -r * 1.62, r * .18), r * .13, r * .02)], toes, res=r * .10, tris=60, bones=bones) for dx in (-.56, 0, .56)]
    return P


def coat(top, belly, z, soften=.02, wave=.018, freq=26, low=None):
    """Two-tone fur: `top` above height z(v), `belly` under it, with a zigzag border."""
    def f(v):
        a = np.arctan2(v[:, 0], v[:, 1] + 1e-6) if low is None else v[:, 1] * freq
        line = (z(v) if callable(z) else z) + wave * (np.abs(((v[:, 1] + np.abs(v[:, 0]) * .5) * freq / 3.2) % 1 - .5) * 4 - 1)
        k = smooth(-soften, soften, v[:, 2] - line)[:, None]
        t = hexc(top) * (.92 + .16 * smooth(z0(v), z0(v) + .3, v[:, 2]))[:, None]
        return hexc(belly) * (1 - k) + t * k
    z0 = lambda v: np.full(len(v), v[:, 2].min())
    return f


def loi_mieu():
    """Mèo sấm: lông kem, mặt nạ và lưng xanh da trời, chỏm tóc như tia chớp, đuôi bông phát sáng; tai phải mẻ một miếng, dán băng."""
    blue, deep, cream, glow, pink = "#58a6ff", "#3566d6", "#fff6e6", "#9df2ff", "#ff9db4"
    tail = [(0, .115, .185), (0, .195, .235), (0, .250, .325), (0, .235, .430), (0, .170, .510)]
    HC, HR = np.array([0, -.150, .400]), np.array([.196, .168, .160])
    B = four(.17, .150, .062, (0, -.105, .235), (0, -.150, .37), tail, (-.31, .375))
    B["earL"] = ("head", (.105, -.140, .510), (.175, -.120, .70))
    B["earR"] = ("head", (-.105, -.140, .510), (-.175, -.120, .70))
    head = [ell(HC, HR), ell((.095, -.185, .345), (.098, .098, .080)), ell((-.095, -.185, .345), (.098, .098, .080)), ell((0, -.292, .336), (.050, .034, .034))]
    front = front_of(head, .06)
    P = []
    body = [ell((0, .055, .170), (.112, .125, .108)), ell((0, -.060, .175), (.098, .090, .105)), cone((0, -.07, .20), (0, -.12, .28), .080, .075)]
    P.append(soft(body, coat(blue, cream, .165, .010, .016, 60), k=.06, res=.0090, tris=3600, bones=["body", "chest", "neck"], shade=.7))

    def face(v):                         # blue cap that comes down between the eyes in a bolt, cream muzzle and cheeks
        x, z = np.abs(v[:, 0]), v[:, 2]
        line = .398 + .050 * smooth(.030, .075, x) - .050 * smooth(.10, .19, x) - np.maximum(0, .030 - x) * 1.6
        back = smooth(-.006, .006, v[:, 1] + .105 + .022 * (np.abs((z * 14) % 1 - .5) * 4 - 1))
        k = np.maximum(smooth(-.005, .005, z - line), back)[:, None]
        t = mix(blue, "#86c3ff", smooth(.42, .58, z)[:, None])
        return hexc(cream) * (1 - k) + t * k
    P.append(soft(head, face, k=.06, res=.0074, tris=9000, bones="head", shade=.25))
    P += round_eyes(front, .084, .385, .044, .057, ("#7ff0e0", "#1f6fd0"))
    P += cheeks(front, .142, .322, .030, cream)
    P.append(soft([ell((0, float(front(0, .352)[0]) - .002, .353), (.0155, .010, .0105))], "#ff7f98", res=.0040, tris=160, bones="head"))
    P.append(decal(stroke2([(-.030, .006), (-.018, -.007), (-.004, -.004), (0, .008), (.004, -.004), (.018, -.007), (.030, .006)], [.0020, .0032, .0030, .0026, .0030, .0032, .0020], 24), (0, .331), front, .0022, "#7a4458", rings=2, bones="head"))
    P.append(decal([(-.0225, .004), (-.0125, .0035), (-.0180, -.0105)], (0, .324), front, .0036, "#ffffff", rings=2, bones="head"))        # snaggletooth
    # whisker tufts, forelock, ruff
    fur, pale, tip = hair_colors(blue, .80, .35), hair_colors(cream, .90, .4), (blue, "#7fd6ff", "#c4faff")
    for s in (-1, 1):
        P += [lock(bezier((s * .150, -.170, z), (s * .205, -.165, z + d * .3), (s * l, -.130, z + d)), .036, .024, pale if d < 0 else fur, ("from", HC), n=7, bones="head", shade=.4) for z, d, l in ((.335, -.045, .235), (.375, -.008, .262), (.415, .030, .246))]
    P += [lock(bezier(a, b, c), w, .022, tip, ("from", HC), n=8, bones="head", shade=.4) for a, b, c, w in
          [((.0, -.190, .545), (.020, -.250, .640), (.085, -.255, .665), .040), ((-.018, -.170, .548), (-.050, -.225, .640), (-.020, -.265, .700), .040), ((.022, -.135, .550), (.060, -.120, .640), (.130, -.150, .690), .034), ((-.030, -.120, .548), (-.090, -.110, .620), (-.120, -.140, .672), .032)]]
    for i, a in enumerate(np.linspace(-150, 150, 11)):
        q = math.radians(a)
        c = np.array([math.sin(q), -math.cos(q), 0])
        P.append(lock(bezier(np.array([0, -.105, .265]) + c * .066, np.array([0, -.110, .235]) + c * .118, np.array([0, -.110, .150 - .012 * (i % 2)]) + c * .118), .046, .026, pale, ("from", (0, -.10, .22)), n=7, bones=["neck", "chest"], shade=.5))
    # ears: big soft leaves; the right one has a bite out of it, a pink scar and a plaster
    for s, bone in ((1, "earL"), (-1, "earR")):
        a, t = np.array([s * .108, -.140, .500]), np.array([s * .182, -.118, .712])
        shell = union([ell(a * .62 + t * .38, (.066, .034, .100), rot(0, s * 20, 0)), cone(a * .45 + t * .55, t, .050, .008)], .03)
        cuts = [ell(a * .60 + t * .40 + (0, -.036, 0), (.044, .028, .088), rot(0, s * 20, 0))]
        if s < 0:
            cuts += [ell((-.205, -.120, .628), (.030, .06, .022), rot(0, 20, 0))]
        P.append(soft([cut(shell, *cuts)], lambda v: mix(blue, deep, smooth(.60, .72, v[:, 2])[:, None]), res=.0066, tris=1700, bones=bone, shade=.5))
        P.append(soft([cut(ell(a * .60 + t * .40 + (0, -.010, 0), (.045, .016, .088), rot(0, s * 20, 0)), *cuts[1:])], lambda v: mix("#ffb3c4", "#ff8fa8", smooth(.50, .62, v[:, 2])[:, None]), res=.0066, tris=500, bones=bone, shade=.5))
        P += [lock(bezier(a + (s * dx, -.018, .0), a + (s * (dx + .012), -.050, .045), a + (s * (dx + .020), -.034, h)), .017, .010, pale, (0, -1, 0), n=6, bones=bone, shade=.3) for dx, h in ((-.016, .085), (.010, .100), (.034, .070))]
    P.append(soft(chain([(-.128, -.160, .600), (-.143, -.160, .622), (-.136, -.156, .643), (-.152, -.150, .664)], [.004, .0055, .005, .003]), "#ff6f7f", k=.004, res=.0034, tris=280, bones="earR"))
    # bolts that light up
    P.append(decal([(.010, .040), (-.020, -.002), (-.003, .000), (-.013, -.038), (.021, .009), (.004, .008), (.018, .040)], (0, .476), front, .0040, glow, rings=2, glow=True, bones="head"))
    for y, z, k in ((.085, .212, .046), (.020, .216, .036)):
        P += flank(union(body, .06), BOLT * k, y, z, glow, ["body", "chest"], .02, .20, .0055)
    for s in (".L", ".R"):
        for n in ("fore", "hind"):
            T, K, F = np.array(B[n + s][1]), np.array(B[n + "2" + s][1]), np.array(B[n + "2" + s][2])
            up = .046 if n == "fore" else .058
            P.append(soft([ell(T + (0, 0, -.004), (up, up * 1.1, up * 1.15)), cone(T, K, up * .86, .042), cone(K, F * [1, 1, 0] + (0, 0, .040), .042, .040)], blue if n == "hind" else cream, k=.03, res=.0084, tris=700, bones=["chest" if n == "fore" else "body", n + s, n + "2" + s], shade=.6))
            P += paw(F * [1, 1, 0] + (0, -.004, 0), .044, deep if n == "hind" else blue, n + "2" + s)
    t = [np.array(p) for p in tail]
    P.append(loft([t[0] - (0, .03, 0), *t[1:4]], [.030, .040, .050, .052], blue, 16, 14, up=(1, 0, 0), bones=["tail1", "tail2", "tail3"]))
    c = t[4] * .75 + t[3] * .25
    P.append(soft([ell(c, (.062, .062, .066))], "#d8fbff", res=.010, tris=420, bones="tail4", glow=False))
    P += [lock(bezier(c + np.array(a) * .035, c + np.array(a) * .085 + (0, 0, .02), c + np.array(a) * .11 + (0, -.02, l)), .046, .028, ("#7fdcff", "#c9f8ff", "#ffffff"), ("from", c), n=7, bones="tail4", shade=.2) for a, l in
          (((0, 1, .2), .070), ((.8, .5, 0), .062), ((-.8, .5, 0), .062), ((.8, -.5, .1), .070), ((-.8, -.5, .1), .070), ((0, -1, .1), .095), ((.3, 0, 1), .10), ((-.3, 0, 1), .11))]
    P += [lock(bezier(c + np.array(a) * .03, c + np.array(a) * .07, c + np.array(a) * .085 + (0, -.01, l)), .020, .010, glow, ("from", c), n=6, glow=True, bones="tail4") for a, l in (((0, -1.05, .55), .055), ((.95, 0, .5), .05), ((-.95, 0, .5), .05), ((0, 1.05, .5), .045))]
    return P, B


def hound(corrupt=True):
    """Hắc Vân Khuyển (corrupt): chó mây, mình là một cụm mây tím; or a Dã Lang Bão Tố: sói xám cau có, bờm như gió cuốn."""
    c = dict(fur="#6a55b0", deep="#4a3a8a", belly="#cbb8f4", mane="#a58be8", mane2="#efe2ff", glow="#ff4a5e", bone="#fff6e6", iris=("#ffb03a", "#ff2f4a"), horn="#ff7a8c") if corrupt else \
        dict(fur="#7f97c4", deep="#566ca0", belly="#f3f1fb", mane="#4f74c8", mane2="#b9d4ff", glow="#a8f0ff", bone="#fff6e6", iris=("#ffe36a", "#f08a1f"), horn="#ffffff")
    tail = [(0, .34, .56), (0, .50, .62), (0, .62, .76), (0, .66, .94), (0, .58, 1.10)]
    HC, HR = np.array([0, -.52, 1.02]), np.array([.355, .315, .300])
    B = four(.60, .50, .19, (0, -.36, .74), (0, -.50, .96), tail, (-.82, 1.00))
    B["jaw"] = ("head", (0, -.62, .86), (0, -.92, .80))
    B["earL"] = ("head", (.20, -.48, 1.24), (.33, -.42, 1.56))
    B["earR"] = ("head", (-.20, -.48, 1.24), (-.33, -.42, 1.56))
    head = [ell(HC, HR), ell((.17, -.60, .90), (.17, .17, .14)), ell((-.17, -.60, .90), (.17, .17, .14)), ell((0, -.82, .905), (.135, .115, .090))]
    front = front_of(head, .10, -1.3, -.2)
    body = [ell((0, .17, .50), (.245, .27, .24)), ell((0, -.17, .54), (.245, .24, .26)), cone((0, -.22, .62), (0, -.40, .82), .20, .20)]
    P = [soft(body, coat(c["fur"], c["belly"], .47, .02, .035, 22), k=.14, res=.021, tris=3000, bones=["body", "chest", "neck"], shade=.7)]

    def face(v):
        x, z = np.abs(v[:, 0]), v[:, 2]
        line = .955 + .11 * smooth(.05, .16, x) - .16 * smooth(.22, .36, x)
        k = np.maximum(smooth(-.012, .012, z - line), smooth(-.50, -.38, v[:, 1]))[:, None]
        return hexc(c["belly"]) * (1 - k) + mix(c["fur"], c["deep"], .35 * smooth(1.05, 1.32, z)[:, None]) * k
    P.append(soft(head, face, k=.10, res=.0155, tris=8000, bones="head", shade=.3))
    P.append(soft([cone((0, -.62, .845), (0, -.84, .825), .110, .078)], c["belly"], res=.015, tris=600, bones="jaw", shade=.4))
    P.append(soft([cone((0, -.64, .862), (0, -.83, .846), .092, .060)], "#a8324a", res=.013, tris=300, bones="jaw", shade=.2))
    P.append(soft([ell((0, -.80, .862), (.045, .085, .014))], "#ff8b9c", res=.009, tris=200, bones="jaw", shade=.1))
    P.append(soft([ell((0, float(front(0, .945)[0]) - .004, .948), (.046, .030, .032))], "#2c2140", res=.0095, tris=260, bones="head", shade=.2))
    P.append(decal(ellipse2(.012, .008, 12), (-.012, .958), lambda x, z: np.full(len(np.atleast_1d(x)), float(front(0, .945)[0]) - .034), .001, "#c4c4c4", rings=2, glow=True, bones="head"))
    for s in (-1, 1):
        P.append(soft([cone((s * .088, -.845, .825), (s * .098, -.862, .935), .024, .004)], c["bone"], res=.008, tris=120, bones="jaw", shade=.2))      # funny under-bite
        P.append(soft([cone((s * .050, -.905, .862), (s * .050, -.912, .812), .016, .003)], c["bone"], res=.007, tris=90, bones="head", shade=.2))
        # brows that make it cross
        x0, x1 = s * .055, s * .235
        y0, y1 = float(front(.055, 1.075)[0]), float(front(.235, 1.150)[0])
        P.append(soft([cone((x0, y0 - .004, 1.075), (x1, y1 - .002, 1.150), .034, .022)], c["deep"], k=.02, res=.0125, tris=260, bones="eyes" if False else "head", shade=.2))
    P += round_eyes(front, .150, 1.015, .066, .078, c["iris"], angry=.62, lift=2.4, glow=corrupt, white="#fff0f2" if corrupt else "#ffffff")
    P += cheeks(front, .245, .905, .045, c["belly"], "#ff9fae")
    # ears
    for s, bone in ((1, "earL"), (-1, "earR")):
        a, t = np.array([s * .205, -.470, 1.215]), np.array([s * .335, -.415, 1.555])
        shell = union([ell(a * .62 + t * .38, (.112, .060, .165), rot(0, s * 20, 0)), cone(a * .45 + t * .55, t, .085, .018)], .04)
        P.append(soft([cut(shell, ell(a * .60 + t * .40 + (0, -.062, 0), (.076, .050, .140), rot(0, s * 20, 0)))], lambda v: mix(c["fur"], c["deep"], smooth(1.38, 1.55, v[:, 2])[:, None]), res=.0130, tris=1100, bones=bone, shade=.5))
        P.append(soft([ell(a * .60 + t * .40 + (0, -.020, 0), (.076, .024, .140), rot(0, s * 20, 0))], "#ffb3c4", res=.0130, tris=360, bones=bone, shade=.4))
        if corrupt:                      # little coral horns
            P.append(loft([(s * .10, -.60, 1.26), (s * .135, -.62, 1.37), (s * .125, -.68, 1.47), (s * .085, -.75, 1.52)], [.046, .038, .026, .006], lambda v: mix(c["horn"], "#ffd9a0", smooth(1.30, 1.52, v[:, 2])[:, None]), 12, 12, up=(1, 0, 0), bones="head"))
    rng = np.random.default_rng(8)
    if corrupt:
        # the cloud: big puffs round the neck, a pompom on the head, puffs on the ankles, a cloud tail
        def puffs(n, center, rad, size, lo, bones, tris, res=.0235, k=.035, skip=None):
            out = []
            for i in range(n):
                u, a = 1 - 2 * (i + .5) / n, i * 2.39996
                q = np.array([math.cos(a) * math.sqrt(1 - u * u), math.sin(a) * math.sqrt(1 - u * u), u])
                p = np.array(center) + q * rad
                if skip is None or not skip(p, q):
                    out.append(ell(p, rng.uniform(*size)))
            z = [s[1][2] for s in out]
            return soft(out + [ell(center, np.array(rad) * .96)], tint(c["mane"], .04, 6, 5, top=c["mane2"], z0=min(z) + .06, z1=max(z) + .22), k=k, res=res, tris=tris, bones=bones, shade=.75)
        P.append(puffs(44, (0, -.27, .72), (.31, .22, .26), (.095, .135), 0, ["neck", "chest"], 5200, skip=lambda p, q: q[1] < -.55 and q[2] > -.2))
        P.append(puffs(15, (0, -.44, 1.335), (.150, .130, .085), (.070, .095), 0, "head", 1900, .0195, .03))
        t = [np.array(p) for p in tail]
        P.append(soft([ell(t[i] * (1 - f) + t[i + 1] * f + rng.normal(size=3) * .022, .082 + .030 * i) for i in range(4) for f in (.15, .6)] + [ell(t[4] + rng.normal(size=3) * .07, rng.uniform(.085, .115)) for _ in range(7)], tint(c["mane"], .04, 6, 6, top=c["mane2"], z0=.55, z1=1.18), k=.035, res=.0215, tris=2600, bones=["tail1", "tail2", "tail3", "tail4"], shade=.7))
    else:
        fur, wind = ("#5f86d8", "#8fb2f4", "#cfe2ff"), ("#9fc0fa", "#e4efff", "#ffffff")
        P.append(soft([ell((0, -.27, .72), (.275, .20, .25))], tint(c["mane2"], .03, 6, 2, bottom="#dbe6ff", top="#ffffff", z0=.5, z1=.95), res=.021, tris=700, bones=["neck", "chest"], shade=.6))
        for j, (y, z, r, n, long) in enumerate(((-.16, .66, .225, 9, .26), (-.30, .76, .235, 9, .20))):
            for i, a in enumerate(np.linspace(-150, 150, n) + 9 * j):
                q = math.radians(a)
                d = np.array([math.sin(q), 0, math.cos(q)])
                P.append(lock(bezier(np.array([0, y - .10, z]) + d * r * .86, np.array([0, y + .02, z]) + d * (r + .15), np.array([0, y + long, z + .03]) + d * (r + .16)), .120, .058, wind if (i + j) % 2 == 0 else fur, ("from", (0, y + .1, z)), n=9, bones=["neck", "chest"], shade=.35))
        P += [lock(bezier((x * .5, -.56, 1.29), (x, -.50, 1.47), (x * 1.5 + .05, -.30, 1.52 - abs(x))), .062, .034, wind if i % 2 else fur, ("from", HC), n=7, bones="head", shade=.4) for i, x in enumerate((0, .075, -.075, .13, -.13))]
        t = [np.array(p) for p in tail]
        P.append(loft(t[:4], [.060, .095, .115, .110], c["fur"], 16, 13, up=(1, 0, 0), bones=["tail1", "tail2", "tail3"]))
        cc = t[3] * .6 + t[4] * .4
        P += [lock(bezier(cc + np.array(a) * .05 - (0, 0, .05), cc + np.array(a) * .17 + (0, .02, .06), cc + np.array(a) * .13 + (0, -.05, l)), .092, .052, wind if i % 2 else fur, ("from", cc), n=7, bones=["tail3", "tail4"], shade=.4) for i, (a, l) in
              enumerate((((0, 1, 0), .20), ((.9, .4, 0), .21), ((-.9, .4, 0), .21), ((.8, -.6, 0), .25), ((-.8, -.6, 0), .25), ((0, -1, 0), .30), ((0, 0, .6), .32)))]
    for y, z, k in ((.22, .56, .100), (.09, .58, .080)):
        P += flank(union(body, .14), BOLT * k, y, z, c["glow"], ["body", "chest"], .05, .45, .012)
    for s in (".L", ".R"):
        for n in ("fore", "hind"):
            T, K, F = np.array(B[n + s][1]), np.array(B[n + "2" + s][1]), np.array(B[n + "2" + s][2])
            x = 1 if s == ".L" else -1
            up = .115 if n == "fore" else .145
            P.append(soft([ell(T + (x * .008, 0, -.01), (up, up * 1.12, up * 1.15)), cone(T, K, up * .82, .092), cone(K, F * [1, 1, 0] + (0, 0, .09), .092, .084)], c["fur"], k=.07, res=.019, tris=800, bones=["chest" if n == "fore" else "body", n + s, n + "2" + s], shade=.65))
            P += paw(F * [1, 1, 0], .098, c["belly"] if not corrupt else c["deep"], n + "2" + s, toes=c["bone"])
            if corrupt:
                P.append(soft([ell(F * [1, 1, 0] + (math.sin(a) * .075, math.cos(a) * .075, .165), .052) for a in np.arange(7) * .8976], tint(c["mane"], .03, 6, 5, top=c["mane2"], z0=.12, z1=.24), k=.03, res=.0165, tris=520, bones=n + "2" + s, shade=.6))
    return P, B


def nham_tuong():
    """Nham Cự Tượng: voi đá gác cổng làng, tròn như hòn cuội, đội một thảm rêu có hoa và một chồi non, cổ quấn dây thừng bùa. Mẫu mới theo tên trong truyện (TRIAL)."""
    rock, light, low, rune, moss = "#b9b2c4", "#ddd6e2", "#8d86a0", "#bff4ff", "#8fd45a"
    HC = np.array([0, -1.02, 1.56])
    B = four(1.02, 1.10, .40, (0, -.62, 1.36), (0, -1.0, 1.52), [(0, .72, 1.30), (0, .90, 1.18), (0, .98, 1.00), (0, 1.00, .82), (0, .98, .66)], (-1.60, 1.60))
    trunk = [(0, -1.62, 1.40), (0, -1.86, 1.12), (0, -1.92, .80), (0, -1.86, .50), (0, -2.02, .30)]
    for i in range(4):
        B[f"trunk{i + 1}"] = ("head" if i == 0 else f"trunk{i}", trunk[i], trunk[i + 1])
    B["earL"] = ("head", (.46, -.92, 1.74), (1.04, -.70, 1.62))
    B["earR"] = ("head", (-.46, -.92, 1.74), (-1.04, -.70, 1.62))

    def stone(v):                        # chalky rock, lighter on top, with a few speckles
        t = smooth(.1, 2.0, v[:, 2])[:, None]
        n = (np.sin(v @ [9.1, 3.3, 5.7]) * np.sin(v @ [-4.7, 8.3, 6.1] + 1.7))[:, None]
        return mix(low, rock, np.minimum(1, t * 2)) * (1 - t * .6) + hexc(light) * t * .6 + n * .025
    bshape = [ell((0, .06, 1.12), (.66, .78, .62)), ell((0, -.36, 1.20), (.56, .50, .54))]
    P = [soft(bshape, stone, k=.22, res=.045, tris=2600, bones=["body", "chest"], shade=.7)]
    hd = [ell(HC, (.60, .53, .54)), ell((.27, -1.28, 1.38), (.25, .24, .22)), ell((-.27, -1.28, 1.38), (.25, .24, .22)), ell((0, -1.50, 1.44), (.24, .20, .23))]
    front = front_of(hd, .16, -2.4, -.6)
    P.append(soft(hd, stone, k=.16, res=.034, tris=3800, bones="head", shade=.35))
    # moss: thick rugs with a scalloped edge on the head and the back
    def rug(shape, c, r, bones, drop, seed, tris):
        g = np.random.default_rng(seed)
        f = shape[0]
        blobs = []
        for i in range(60):
            a, q = i * 2.39996, math.sqrt((i + .5) / 60)
            x, y = c[0] + math.cos(a) * q * r[0], c[1] + math.sin(a) * q * r[1]
            zs = np.linspace(2.5, .6, 500)
            hit = np.argmax(f(np.c_[np.full(500, x), np.full(500, y), zs]) < 0)
            if hit:
                blobs.append(ell((x, y, zs[hit] - .005), (g.uniform(.10, .15), g.uniform(.10, .15), .045 + .030 * q)))
        return soft(blobs, tint(moss, .05, 9, seed, bottom="#5fb04a", top="#c4ee7a", z0=drop, z1=drop + .42), k=.05, res=.030, tris=tris, bones=bones, shade=.5)
    P += [rug(union(hd, .16), (0, -1.0), (.40, .36), "head", 1.86, 3, 1700), rug(union(bshape, .22), (0, .10), (.50, .62), ["body", "chest"], 1.45, 4, 2400)]
    sprout = np.array([0, -.98, 2.12])
    P += [loft([sprout - (0, 0, .06), sprout + (.01, 0, .10), sprout + (-.01, 0, .20)], [.022, .018, .014], "#6cc04a", 8, bones="head")] + [lock(bezier(sprout + (0, 0, .19), sprout + (s * .10, -.02, .34), sprout + (s * .27, -.03, .27)), .070, .016, ("#6cc04a", "#a8e85a", "#c8f47a"), (0, -.25, 1), n=9, bones="head") for s in (-1, 1)]
    for x, y, z, col, b in ((.24, -1.20, 2.02, "#ff9ec0", "head"), (-.27, -.94, 2.045, "#ffffff", "head"), (-.20, .28, 1.79, "#ffe06a", "body"), (.25, .02, 1.78, "#ff9ec0", "body"), (.05, .52, 1.66, "#ffffff", "body")):
        P += flower((x, y, z), .085, col, "#ffb83a" if col != "#ffe06a" else "#ff8a3a", rot(-72, 0, 20), bones=b)
    P += round_eyes(front, .245, 1.620, .078, .100, ("#9ff4ff", "#2f6fc0"), lift=5)
    P += cheeks(front, .390, 1.440, .075, mix(rock, light, .4), "#ff9fae")
    for s in (-1, 1):
        x0, x1 = .13, .36
        P.append(soft([cone((s * x0, float(front(x0, 1.80)[0]) - .01, 1.80), (s * x1, float(front(x1, 1.80)[0]) - .005, 1.79), .040, .030)], low, res=.021, tris=240, bones="head", shade=.2))
        # ears like big leaves of slate
        c = np.array([s * .78, -.80, 1.60])
        ear = ell(c, (.40, .085, .44), rot(0, s * 14, s * 26))
        P.append(soft([cut(ear, ell(c + (s * .42, .05, -.26), (.12, .3, .12)))], stone, res=.030, tris=1100, bones="earL" if s > 0 else "earR", shade=.6))
        P.append(soft([ell(c + (0, -.050, -.01), (.28, .070, .31), rot(0, s * 14, s * 26))], "#e8b8cc", res=.028, tris=500, bones="earL" if s > 0 else "earR", shade=.4))
        P.append(loft([(s * .20, -1.60, 1.30), (s * .27, -1.80, 1.16), (s * .29, -1.98, 1.18), (s * .26, -2.08, 1.29)], [.075, .070, .054, .018], lambda v: mix("#fff6e0", "#ffe2b0", smooth(1.15, 1.32, v[:, 2])[:, None]), 14, 12, up=(1, 0, 0), bones="head"))
        P.append(soft([ring((s * .215, -1.66, 1.255), .080, .022, R=rot(52, 0, 0))], "#ffc63d", res=.0145, tris=360, bones="head"))
    T = [np.array(p) for p in trunk]
    P.append(loft([T[0] + (0, .14, .06), *T], [.225, .200, .172, .148, .128, .118], stone, 20, 24, up=(1, 0, 0), bones=[f"trunk{i}" for i in (1, 2, 3, 4)] + ["head"], shade=.5))
    P += [soft([ring(T[i] * (1 - q) + T[i + 1] * q, .198 - .023 * (i + q), .017, R=rot([58, 80, 96, 66][i] - 90 + 0, 0, 0))], low, res=.016, tris=360, bones=f"trunk{i + 1}", shade=.2) for i in range(4) for q in (.30, .75)]
    P.append(soft([ell(T[4], (.120, .095, .060), rot(35, 0, 0))], "#e8b8cc", res=.020, tris=200, bones="trunk4", shade=.2))
    for s, x in ((".L", 1), (".R", -1)):
        for n in ("fore", "hind"):
            top, K, F = np.array(B[n + s][1]), np.array(B[n + "2" + s][1]), np.array(B[n + "2" + s][2])
            P.append(soft([cone(top + (0, 0, .02), K, .290, .245), cone(K, F * [1, 1, 0] + (0, 0, .20), .245, .235), ell(F * [1, 1, 0] + (0, -.03, .135), (.275, .290, .140))], stone, k=.10, res=.034, tris=1100, bones=["chest" if n == "fore" else "body", n + s, n + "2" + s], shade=.65))
            P += [soft([ell(F * [1, 1, 0] + (dx, -.295 + abs(dx) * .28, .085), (.066, .040, .062))], "#fff2dc", res=.017, tris=140, bones=n + "2" + s, shade=.2) for dx in (-.150, 0, .150)]
    P.append(loft([np.array(p) for p in [(0, .76, 1.32), (0, .90, 1.18), (0, .98, 1.00), (0, 1.00, .82)]], [.080, .060, .048, .040], stone, 12, 12, up=(1, 0, 0), bones=["tail1", "tail2", "tail3"]))
    P += [lock(bezier((s * .02, 1.0, .84), (s * .10, 1.04, .74), (s * .03, 1.0, .58)), .060, .034, hair_colors(moss), ("from", (0, 1.0, .74)), n=7, bones="tail4") for s in (-1, 1, 0)]
    # storm runes on the flanks and the brow
    for y, z, k in ((.34, 1.16, .175), (-.02, 1.20, .175), (-.36, 1.24, .150)):
        P += flank(union(bshape, .22), BOLT * k, y, z, rune, ["chest", "body"], .3, 1.0, .022)
    P.append(decal(np.array([(.028, .090), (-.046, -.004), (-.008, .0), (-.028, -.086), (.046, .022), (.011, .020), (.040, .090)]), (0, 1.86), front, .012, rune, rings=2, glow=True, bones="head"))
    # a rope with paper charms
    R = rot(66, 0, 0)
    P.append(soft([ring((0, -.60, 1.32), .575, .062, R=R, sy=1.02)], tint("#ffdf9a", .10, 30, 4, bottom="#e0b060", z0=.75, z1=1.8), res=.024, tris=1500, bones=["chest", "neck"], shade=.4))
    for i, a in enumerate(np.linspace(-1.25, 1.25, 7)):
        q = np.array([0, -.60, 1.32]) + R @ np.array([math.sin(a) * .585, -math.cos(a) * .595, 0])
        P += [block(q + (0, -.065, -.105), (.095, .014, .115), "#ffffff", .004, R=rot(10, 0, math.degrees(a) * .5), bones="chest"), block(q + (.030, -.080, -.205), (.090, .014, .110), "#ff8fa0" if i % 2 else "#ffffff", .004, R=rot(10, 0, math.degrees(a) * .5), bones="chest")]
    return P, B


BEASTS = {"nham_tuong": (nham_tuong, .6), "loi_mieu": (loi_mieu, .13), "khuyen_than": (lambda: hound(True), .30), "da_lang": (lambda: hound(False), .30)}


def build(name):
    fn, reach = BEASTS[name]
    pieces, bones = fn()
    for p in pieces:
        p.kind = "stone" if name == "nham_tuong" and p.kind != "paint" else "fur" if p.kind in (None, "hair") else p.kind
    return Model(name, pieces, bones, ao=.60, reach=reach)
