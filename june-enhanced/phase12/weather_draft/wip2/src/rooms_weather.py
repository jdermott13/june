"""Weather and seasons (June Enhanced, 22 Dec 2026): the backyard and the front porch in every season.
Summer is the approved art, untouched. The other looks are the same views (same shapes, same places) with the growing
things redrawn: spring (blossom, tulips), autumn (turned leaves, leaves on the ground), winter (bare), snow (winter with
snow lying). look(view, name) -> a Scene like rooms.scene(). Exported by tools/export_weather.py."""
import math, random
import rooms as R, rooms_m2 as M
from rooms import Piece, COMMON, ramp, INK, W, TOP, WALL_Y, BOT

LOOKS = ("spring", "autumn", "winter", "snow")
SNOW = ((255, 255, 255), (238, 243, 250), (208, 219, 236), (168, 184, 212))
BARK = ramp((134, 112, 104))
TWIG = ramp((166, 146, 138))
P = {   # ground, the two tree colours, hedge, small ground marks
  "spring": dict(grass=ramp((150, 200, 116)), trees=(ramp((244, 184, 200)), ramp((150, 200, 128)), ramp((250, 222, 228))), hedge=(116, 166, 100)),
  "autumn": dict(grass=ramp((168, 172, 100)), trees=(ramp((224, 142, 72)), ramp((206, 96, 74)), ramp((232, 186, 92))), hedge=(116, 122, 74)),
  "winter": dict(grass=ramp((178, 172, 132)), trees=(BARK, TWIG, BARK), hedge=(98, 124, 100)),
  "snow": dict(grass=SNOW, trees=(BARK, TWIG, BARK), hedge=(92, 120, 104)),
}
LEAF_COLS = [(214, 120, 60), (196, 82, 66), (228, 176, 78), (170, 104, 66)]
TREES = ((6, 104, 20), (34, 116, 15), (62, 110, 18), (92, 118, 14), (118, 108, 19), (146, 114, 16), (174, 102, 22))      # as in rooms_m2.yard_sky


def bare_tree(p, x, y, r, c, snow, seed):
    """trunk and forking branches filling the same round crown the tree has in summer; snow lies along the upper sides"""
    rnd = random.Random(seed); base = y + r + 8; tops = []
    def limb(x0, y0, a, n, w):
        L = r * (1.05 if n == 4 else .62 if n == 3 else .50 if n == 2 else .38)
        x1, y1 = x0 + math.cos(a) * L, y0 - math.sin(a) * L
        for k in range(w):
            p.d.line([(x0 + k, y0), (x1 + k, y1)], fill=c[2] if k else c[1])
        if abs(math.cos(a)) > .35 and n < 4:
            tops.append((x0, y0 - 1, x1, y1 - 1))
        if n > 1:
            for s in (-1, 0, 1) if n == 4 else (-1, 1):
                limb(x1, y1, a + s * (.55 + rnd.random() * .25) + (rnd.random() - .5) * .2, n - 1, max(1, w - 1))
    limb(x - 1, base, math.pi / 2, 4, 3)
    if snow:
        for a, b, d, e in tops:
            p.d.line([(a, b), (d, e)], fill=SNOW[0])


def yard_sky(name, S):
    q = P[name]; w = COMMON["white"]
    p = Piece("wall", "wall", outline=False)
    p.rect(0, TOP, W - 1, WALL_Y - 1, M.SKY)
    for (x, y, k) in ((26, 42, 1), (104, 36, .8), (152, 58, .9)):
        for dx, dy, rx, ry in ((-10, 2, 8, 4), (0, -2, 10, 7), (11, 2, 9, 4)):
            p.d.ellipse([x + (dx - rx) * k, y + (dy - ry) * k, x + (dx + rx) * k, y + (dy + ry) * k], fill=M.CLOUD)
        p.rect(x - 17 * k, y + 5 * k, x + 19 * k, y + 6 * k, M.SKY_LO)
    cold = name in ("winter", "snow")
    if cold:                                                                            # far-off woods, so the bare trees have something behind them
        far = (186, 196, 212) if name == "snow" else (176, 178, 184)
        for i in range(-1, 13):
            x = i * 15 + 4; r = 9 + (i * 5) % 6
            p.d.ellipse([x - r, 112 - r // 2, x + r, 130], fill=far)
        p.rect(0, 118, W - 1, 126, far)
    for i, (x, y, r) in enumerate(TREES):
        t = q["trees"][i % 3]
        if cold:
            bare_tree(p, x, y, r, t, name == "snow", 7 + i); continue
        p.d.ellipse([x - r, y - r, x + r, y + r + 8], fill=t[1])
        p.d.ellipse([x - r + 4, y - r + 3, x + r // 4, y - 2], fill=t[0])
        for k in range(7):
            a = x - r + 5 + (k * 11) % (2 * r - 8); b = y + 1 + (k * 7) % 12
            p.rect(a, b, a + 2, b, t[2])
        for k in range(12):                                                             # blossom, or leaves of another colour
            a = x - r + 4 + (k * 13 + i * 5) % (2 * r - 7); b = y - r + 6 + (k * 9 + i * 3) % (r + 6)
            if (a - x) ** 2 + (b - y) ** 2 < (r - 3) ** 2:
                p.rect(a, b, a + 1, b, (t[0] if name == "spring" else q["trees"][(i + 1) % 3][1]))
    p.rect(0, 122, W - 1, WALL_Y - 1, q["hedge"])
    if name == "snow":                                                                  # snow lying along the hedge
        for x in range(0, W):
            p.rect(x, 119 - (1 if (x // 5) % 3 else 0), x, 121 + (x * 7 // 11) % 2, SNOW[0]); p.px(x, 122 + (x * 7 // 11) % 2, SNOW[2])
    for y in (136, 156):
        p.rect(0, y, W - 1, y + 3, w[2])
        if name == "snow": p.rect(0, y - 1, W - 1, y, SNOW[0])
    for x in range(-2, W, 9):
        p.d.polygon([(x, 130), (x + 3, 126), (x + 6, 130), (x + 6, WALL_Y - 1), (x, WALL_Y - 1)], fill=w[1])
        p.rect(x + 6, 130, x + 6, WALL_Y - 1, w[3]); p.rect(x, 130, x, WALL_Y - 1, w[0])
        if name == "snow":                                                              # a little cap on every picket
            p.rect(x + 1, 126, x + 5, 128, SNOW[0]); p.rect(x + 2, 125, x + 4, 125, SNOW[0]); p.rect(x, 129, x + 6, 129, SNOW[0]); p.rect(x + 1, 130, x + 5, 130, SNOW[3])
    return p


def leaf(p, x, y, c, flip=0):
    p.rect(x, y, x + 1, y, c); p.px(x + (2 if flip else -1), y + (1 if flip else -1), c); p.px(x + (0 if flip else 1), y + 1, R.shade(c, .8))


def yard_grass(name, S):
    p = Piece("floor", "floor", outline=False); g = P[name]["grass"]
    p.rect(0, WALL_Y, W - 1, BOT, g[1])
    if name == "snow":
        p.rect(0, WALL_Y, W - 1, WALL_Y + 1, g[2])
        for i, (x, y, n) in enumerate(((12, 181, 34), (92, 178, 26), (58, 193, 44), (132, 190, 38), (4, 206, 40), (96, 212, 52), (30, 222, 46), (140, 226, 34))):       # soft drifts: a lit top, a shaded foot
            p.rect(x + 3, y - 1, x + n - 5, y - 1, g[0]); p.rect(x, y, x + n, y, g[0]); p.rect(x + 5, y + 2, x + n + 3, y + 2, g[2]); p.rect(x + 9, y + 3, x + n - 6, y + 3, g[2])
        for i in range(16):                                                            # a few blades still showing
            x, y = (i * 53 + 9) % W, 176 + (i * 31) % 54
            p.rect(x, y - 2, x, y, (160, 160, 124)); p.rect(x + 2, y - 1, x + 2, y, (184, 180, 146))
        return p
    for i in range(150):
        x, y = (i * 73) % W, WALL_Y + 3 + (i * 37) % (BOT - WALL_Y - 5)
        c = g[2] if i % 3 else g[0]
        p.rect(x, y, x, y + 1, c); p.rect(x + 2, y - 1, x + 2, y + 1, c)
    p.rect(0, WALL_Y, W - 1, WALL_Y + 2, g[2])
    if name == "spring":
        for i in range(17):
            x, y = 6 + (i * 47) % 170, 177 + (i * 29) % 54; w = COMMON["white"][0] if i % 3 else (250, 226, 120)
            p.rect(x - 1, y, x + 1, y, w); p.rect(x, y - 1, x, y + 1, w); p.px(x, y, COMMON["brass"][1])
        for i in range(26):                                                            # fallen petals under the trees
            p.rect((i * 61 + 3) % W, 173 + (i * 23) % 20, (i * 61 + 3) % W + 1, 173 + (i * 23) % 20, (246, 200, 212))
    if name == "autumn":
        for i in range(54):
            leaf(p, 2 + (i * 67) % 175, 174 + (i * 41) % 58, LEAF_COLS[i % 4], i % 2)
        for i in range(60):                                                            # and a raked heap by the fence
            a = i * 2.399; r = math.sqrt(i / 60)
            x, y = 118 + math.cos(a) * r * 11, 180 - abs(math.sin(a)) * (1 - (math.cos(a) * r) ** 2) * r * 10
            leaf(p, int(x), int(y), LEAF_COLS[i % 4], i % 2)
    return p


def flower_bed(name, S):
    p = Piece("flowers", "walldeco", outline=False); lf = COMMON["leaf"]
    for i, x in enumerate(range(108, W, 7)):
        h = 14 + (i * 5) % 9
        if name == "spring":                                                            # tulips
            h -= 3; c = (COMMON["red"], COMMON["pink"], ramp((250, 214, 110)))[i % 3]
            p.rect(x, WALL_Y - h, x, WALL_Y - 1, lf[2]); p.d.line([(x - 1, WALL_Y - 1), (x - 3, WALL_Y - 8)], fill=lf[1]); p.d.line([(x + 1, WALL_Y - 1), (x + 3, WALL_Y - 7)], fill=lf[1])
            p.rect(x - 1, WALL_Y - h - 4, x + 1, WALL_Y - h, c[1]); p.rect(x - 2, WALL_Y - h - 3, x + 2, WALL_Y - h - 1, c[1]); p.px(x - 2, WALL_Y - h - 4, c[1]); p.px(x + 2, WALL_Y - h - 4, c[1]); p.rect(x + 1, WALL_Y - h - 2, x + 1, WALL_Y - h, c[2])
        elif name == "autumn":                                                          # chrysanthemums, low and round
            c = (ramp((226, 150, 72)), ramp((204, 96, 88)), ramp((236, 190, 96)))[i % 3]
            p.d.ellipse([x - 4, WALL_Y - 9, x + 4, WALL_Y], fill=lf[2])
            for dx, dy in ((-2, -8), (1, -9), (3, -6), (-4, -5), (0, -5)): p.rect(x + dx, WALL_Y + dy, x + dx + 1, WALL_Y + dy + 1, c[1]); p.px(x + dx, WALL_Y + dy, c[0])
        else:                                                                           # last year's stems
            h -= 5; p.rect(x, WALL_Y - h, x, WALL_Y - 1, TWIG[2]); p.d.line([(x, WALL_Y - h + 3), (x + 2, WALL_Y - h)], fill=TWIG[1]); p.rect(x - 1, WALL_Y - h - 1, x, WALL_Y - h, BARK[2])
            if name == "snow": p.rect(x - 1, WALL_Y - h - 2, x + 1, WALL_Y - h - 2, SNOW[0])
    if name == "snow":
        for x in range(104, W): p.rect(x, WALL_Y - 4 - (x * 5 // 9) % 2, x, WALL_Y - 1, SNOW[0 if (x // 9) % 3 else 1])
    return p


def capped(p, spots):
    """snow lying on top of a finished piece: (x0, x1, y of its top row, thickness)"""
    p.finish(); p.outline = False; p.lines = []
    for x0, x1, y, h in spots:
        p.rect(x0 + 1, y - h, x1 - 1, y - h, SNOW[0]); p.rect(x0, y - h + 1, x1, y, SNOW[0])
        p.rect(x0 + 1, y, x1 - 1, y, SNOW[2])
    return p


def backyard(name, S=True):
    C = dict(R.COLORWAYS["backyard"]["A"])
    line = M.clothesline(8, 101, 182, M.LINE_Y, S, C); chair = M.shell_chair("chair", 142, 202, S, C["chair"])
    if name == "snow":
        y = M.LINE_Y - 4; capped(line, [(2, 15, y, 2), (95, 108, y, 2)])
        ys = 202 + 4 - R.SEAT_H
        capped(chair, [(126, 158, ys - 5, 4), (133, 151, ys - 49, 3), (121, 126, ys - 21, 2), (158, 163, ys - 21, 2)])
    ps = [yard_sky(name, S), yard_grass(name, S), flower_bed(name, S), line,
          *[M.wash_piece(i, S, C) for i in range(3)], M.wash_basket(105, 200, S, C, 0), chair]
    return ps


# ------------------------------------------------------------------ the porch
def porch_floor(name, S, C):
    f = M.porch_floor(S, C); g = P[name]["grass"]
    f.rect(0, 230, 46, BOT, g[1]); f.rect(134, 230, W - 1, BOT, g[1])
    if name != "snow":
        for i, x in enumerate(range(3, W, 7)):
            if x < 46 or x > 134: f.rect(x, 230 + (i * 5) % 5, x, 232 + (i * 5) % 3, g[2])
    if name == "autumn":
        for x, y in ((9, 219), (15, 212), (40, 221), (70, 216), (101, 221), (118, 209), (150, 218), (163, 211), (168, 220), (52, 204), (6, 232), (22, 231), (36, 233), (60, 229), (118, 233), (142, 232), (158, 231), (171, 233)):
            leaf(f, x, y, LEAF_COLS[(x + y) % 4], x % 2)
    if name == "spring":
        for i, x in enumerate((12, 27, 40, 141, 156, 170)): f.rect(x - 1, 232, x + 1, 232, COMMON["white"][0]); f.rect(x, 231, x, 233, COMMON["white"][0]); f.px(x, 232, COMMON["brass"][1])
    if name == "snow":
        for x in range(W):                                                              # blown in over the edge of the boards
            h = 2 + (x * 5 // 13) % 2 + (1 if x < 30 or x > 150 else 0)
            f.rect(x, 224 - h, x, 226, SNOW[0])
            if (x // 7) % 3: f.px(x, 224 - h - 1, SNOW[1])
        f.rect(0, 227, W - 1, 227, SNOW[2])
        f.rect(49, 228, 131, 231, SNOW[0]); f.rect(49, 231, 131, 231, SNOW[2]); f.rect(48, 232, 132, 233, SNOW[1])
        for a, b in ((0, 46), (134, W - 1)):
            f.rect(a, 229, b, 230, SNOW[0]); f.rect(a + 6, 233, b - 12, 233, SNOW[2])
    return f


def shutter_window(name, S, C):
    x0, x1, y0, y1 = 112, 150, 56, 106
    p = M.shutter_window(x0, x1, y0, y1, S, C)
    keep = [l for l in p.lines if not any(y1 + 1 < q[1] < y1 + 9 for q in l[0])]; p.lines = keep                 # its summer flowers go
    p.d.rectangle([x0 - 8, y1 + 4, x1 + 9, y1 + 8], fill=(0, 0, 0, 0))
    p.rect(x0 - 3, y1 + 1, x1 + 3, y1 + 3, COMMON["white"][1])
    lf = COMMON["leaf"]
    for i, x in enumerate(range(x0 - 5, x1 + 5, 4)):
        if name == "spring":
            c = (COMMON["pink"], ramp((250, 214, 110)), ramp((190, 160, 220)))[i % 3]
            p.d.ellipse([x - 2, y1 + 5, x + 3, y1 + 9], fill=lf[1]); p.lines += [([(x, y1 + 2), (x, y1 + 6)], lf[2]), ([(x - 1, y1 + 2 + i % 2), (x + 1, y1 + 2 + i % 2)], c[1]), ([(x - 1, y1 + 3 + i % 2), (x + 1, y1 + 3 + i % 2)], c[2])]
        elif name == "autumn":
            c = (ramp((226, 150, 72)), ramp((204, 96, 88)), ramp((236, 190, 96)))[i % 3]
            p.d.ellipse([x - 2, y1 + 3, x + 3, y1 + 9], fill=lf[2]); p.lines += [([(x - 1, y1 + 4 + i % 2), (x + 1, y1 + 4 + i % 2)], c[1]), ([(x, y1 + 5 + i % 2), (x + 1, y1 + 5 + i % 2)], c[0])]
        else:                                                                           # sprigs of evergreen
            g = ramp((86, 124, 100)); p.d.ellipse([x - 2, y1 + 4, x + 3, y1 + 9], fill=g[1]); p.lines.append(([(x, y1 + 5), (x + 1, y1 + 7)], g[2]))
            if name == "snow": p.lines.append(([(x - 1, y1 + 4), (x + 2, y1 + 4)], SNOW[0]))
    if name == "snow": p.lines += [([(x0 - 2, y1 + 1), (x1 + 2, y1 + 1)], SNOW[0]), ([(x0 - 2, y1 + 2), (x1 + 2, y1 + 2)], SNOW[0]), ([(x0 - 14, y0 - 3), (x0 - 4, y0 - 3)], SNOW[0]), ([(x1 + 4, y0 - 3), (x1 + 14, y0 - 3)], SNOW[0])]
    return p


def pot(name, x, front, S, C):
    """the pot by the door: tulips, chrysanthemums, or a small clipped evergreen for the winter"""
    lf = COMMON["leaf"]
    p = Piece("plant", "furniture", front=front, depth=5, x=(x - 8, x + 8), height=34)
    p.d.polygon([(x - 7, front - 13), (x + 7, front - 13), (x + 5, front), (x - 5, front)], fill=C["door"][2]); p.rect(x - 8, front - 15, x + 8, front - 12, C["door"][1])
    if name == "spring":                                                                # tulips: long leaves out of the soil, cupped flowers on bare stems
        for dx, w, h, c in ((-9, 3, 21, 2), (8, 3, 22, 2), (-6, 4, 25, 1), (5, 4, 26, 1), (0, 4, 23, 2), (-3, 3, 20, 1), (3, 3, 19, 1)):
            p.d.polygon([(x + dx * 2 // 3 - w // 2 - 1, front - 14), (x + dx * 2 // 3 + w // 2, front - 14), (x + dx + w // 2, front - h + 4), (x + dx, front - h), (x + dx - w // 2, front - h + 4)], fill=lf[c])
        for dx, h, c in ((-7, 32, COMMON["pink"]), (6, 33, COMMON["red"]), (0, 37, ramp((250, 214, 110)))):
            p.lines.append(([(x + dx, front - h + 2), (x + dx, front - 21)], lf[2]))
            p.rect(x + dx - 2, front - h - 3, x + dx + 2, front - h, c[1]); p.rect(x + dx - 1, front - h + 1, x + dx + 1, front - h + 1, c[2])
            for k in (-2, 0, 2): p.px(x + dx + k, front - h - 4, c[1])
            p.px(x + dx - 1, front - h - 2, c[0]); p.rect(x + dx + 2, front - h - 2, x + dx + 2, front - h, c[2])
    elif name == "autumn":                                                              # chrysanthemums: a bushy mound of separate flowers with leaves between
        c = ramp((226, 150, 72)); d = ramp((204, 104, 72))
        for dx, y, r in ((-6, 19, 5), (6, 19, 5), (0, 22, 7), (-4, 25, 4), (5, 25, 4)): p.d.ellipse([x + dx - r, front - y - r, x + dx + r, front - y + r], fill=lf[2])
        for dx, y in ((-11, 17), (11, 18), (-9, 15), (9, 15)): p.rect(x + dx - 1, front - y, x + dx + 1, front - y + 1, lf[1])
        for k, (dx, y) in enumerate(((-3, 30), (3, 31), (-8, 26), (0, 26), (7, 27), (-10, 21), (-4, 21), (3, 22), (10, 22), (-7, 17), (0, 17), (7, 17))):
            q = d if k % 5 == 2 else c
            p.rect(x + dx - 1, front - y - 2, x + dx + 1, front - y + 2, q[1]); p.rect(x + dx - 2, front - y - 1, x + dx + 2, front - y + 1, q[1])
            p.rect(x + dx - 1, front - y + 2, x + dx + 1, front - y + 2, q[2]); p.px(x + dx + 2, front - y + 1, q[2]); p.rect(x + dx - 1, front - y - 1, x + dx, front - y - 1, q[0]); p.px(x + dx, front - y, COMMON["brass"][2])
    else:
        g = ramp((86, 124, 100))
        for k, (w, y) in enumerate(((10, 14), (8, 21), (6, 28))): p.d.polygon([(x - w, front - y), (x + w, front - y), (x + 1, front - y - 11), (x - 1, front - y - 11)], fill=g[1])
        for k in range(9): p.lines.append(([(x - 5 + (k * 4) % 11, front - 16 - (k * 5) % 15), (x - 4 + (k * 4) % 11, front - 16 - (k * 5) % 15)], g[2]))
        if name == "snow":
            for w, y in ((5, 24), (4, 31), (2, 37)): p.lines += [([(x - w, front - y + 2), (x - 1, front - y)], SNOW[0]), ([(x, front - y), (x + w - 2, front - y + 1)], SNOW[0])]
    return p


def pumpkin(x, front, r=9):
    """a plain garden pumpkin by the door (no face)"""
    o = ramp((230, 140, 64)); p = Piece("pumpkin", "furniture", front=front, depth=4, x=(x - r, x + r), height=16)
    for dx in (-5, 5, 0): p.d.ellipse([x + dx - r + 4, front - 13, x + dx + r - 4, front], fill=o[1])
    p.rect(x, front - 17, x + 1, front - 12, COMMON["leaf"][2])
    p.lines += [([(x - 4, front - 11), (x - 5, front - 6), (x - 4, front - 2)], o[2]), ([(x + 4, front - 11), (x + 5, front - 6), (x + 4, front - 2)], o[2]), ([(x - 1, front - 11), (x - 1, front - 7)], o[0])]
    return p


def eaves(S):
    """icicles and a line of snow at the roof's edge"""
    p = Piece("eaves", "walldeco", outline=False)
    for i, x in enumerate(range(10, W - 9, 6)):
        h = (3, 6, 2, 8, 4, 5)[(i * 5) % 6]
        p.rect(x, 34, x + 1, 35 + h // 2, (214, 232, 246)); p.rect(x, 34, x, 35 + h, (190, 214, 236)); p.px(x, 35, SNOW[0])
    return p


def porch(name, S=True):
    C = R.COLORWAYS["porch"]["A"]; lamp = M.porch_lamp(80, 66, S)
    if name == "snow": capped(lamp, [(76, 84, 64, 1)])
    ps = [M.porch_wall(S, C), porch_floor(name, S, C), R.rug("mat", 20, 68, 173, 182, COMMON["leaf"], COMMON["leaf"], S),
          M.front_door(24, 64, 44, S, C), lamp, M.mailbox(74, 100, S, C), shutter_window(name, S, C),
          pot(name, 84, 182, S, C), M.rocking_chair(134, 198, S, C), M.porch_post(-3, S), M.porch_post(174, S)]
    if name == "autumn": ps.insert(8, pumpkin(12, 184))
    if name == "snow": ps.insert(5, eaves(S))
    return ps


def look(view, name):
    sc = R.scene(view, "A"); finished = {"backyard": backyard, "porch": porch}[view](name)
    sc.pieces = [p.finish() for p in finished]
    return sc


def cloud_tones():
    """a grey sky's cloud banks: a tone 0..3 for every pixel of the picture (0 = the palest)"""
    from PIL import Image, ImageDraw
    im = Image.new("L", (W, 236), 1); d = ImageDraw.Draw(im); rnd = random.Random(5)
    for y, tone in ((34, 2), (52, 1), (66, 2), (84, 0), (98, 1), (114, 0)):              # rows of rolling cloud, each in front of the one above
        x = -10
        while x < W + 10:
            r = rnd.randint(9, 19); d.ellipse([x - r, y - r // 2, x + r, y + r + 10], fill=tone); x += rnd.randint(11, 22)
        d.rectangle([0, y + 9, W, 236], fill=tone)
    return im


if __name__ == "__main__":
    import sys
    from PIL import Image
    o = Image.new("RGB", (180 * 4, 214 * 2))
    for i, n in enumerate(LOOKS):
        for j, v in enumerate(("backyard", "porch")):
            sc = look(v, n); sc.pieces = [p for p in sc.pieces if not p.name.startswith("wash") and p.name != "basket"]
            o.paste(R.compose(sc).convert("RGB").crop((0, 22, 180, 236)), (i * 180, j * 214))
    o.resize((o.width * 3, o.height * 3), 0).save(sys.argv[1])
