"""Christmas at home (22 Dec): the decorations, drawn with the rooms.py tools in the rooms' own flat style (3-4 tones, crisp
1 px lines). tools/export_decor.py cuts them out for the game (game/decor.js draws them).
No fireplace in this house, so the stockings hang from the bookshelf (or the record cabinet).
The tree stands in the living room window. With the television there, the tree goes in the corner behind the couch.
Each function returns a list of Pieces for one view; layout "" = the first layout, else the shop's re-laid one."""
import math, random
from rooms import *
import rooms as R, rooms_m2 as M, rooms_shop as Q

PINE = ((132, 176, 112), (84, 138, 84), (58, 106, 68), (36, 72, 52))
RED, BR, CR, WH = COMMON["red"], COMMON["brass"], COMMON["cream"], COMMON["white"]
TURQ, PK = ramp(DOC["turquoise"]), COMMON["pink"]
BULBS = ["#f0525a", "#f8c84c", "#58b4e8", "#66c878", "#f79a48"]          # (the game lights them: decor.js)


def put(p, x, y, c):
    if 0 <= x < W and 0 <= y < H: p.im.putpixel((int(x), int(y)), tuple(c) + (255,))


def tuft(p, x, y, ang, L, wide, tones, rng):
    """the end of one bough: a soft pointed fan of needles, lit along its top, dark underneath, with a few needle marks"""
    ca, sa = math.cos(ang), math.sin(ang); R_ = int(L + wide) + 2
    for Y in range(int(y) - R_, int(y) + R_ + 1):
        for X in range(int(x) - R_, int(x) + R_ + 1):
            i = (X - x) * ca + (Y - y) * sa; j = -(X - x) * sa + (Y - y) * ca
            if i < -2 or i > L: continue
            t = max(0, i / L); half = wide * (1 - t ** 2.2) + .3
            if abs(j) > half: continue
            v = (Y - y) - (L * sa * t * .9) ; e = j * (1 if ca >= 0 else -1)          # e < 0: the upper side of the bough
            if abs(ca) < .3: e = -abs(j) * .4 + (t - .35) * wide
            k = 3 if e > half * .62 or t > .93 else 2 if e > half * .05 else 1
            if e < -half * .45 and .1 < t < .8 and (round(i) + round(j)) % 3 != 0: k = 0
            put(p, X, Y, tones[k])


def cone(cx, base, top, half, y):
    """half width of the tree at row y: a full, slightly rounded shape"""
    t = (y - top) / (base - top); return half * (t ** .86)


def tree(cx, base, top, half, seed=5, name="tree"):
    """a full balsam fir: rows of boughs, the upper ones hanging over the lower ones"""
    rng = random.Random(seed); p = Piece(name, "furniture", front=base + 12, depth=10, outline=False)
    p.rect(cx - 3, base - 6, cx + 3, base + 7, COMMON["darkwood"][2])
    for y in range(top + 6, base - 1):                                           # the dark inside of the tree
        h = max(0, cone(cx, base, top, half, y) - 4); p.rect(round(cx - h), y, round(cx + h), y, PINE[3])
    y = base - 5; r = 0
    while y > top + 4:
        hw = cone(cx, base, top, half, y + 4); big = hw > 11; L = 10 if hw > 18 else 8.5 if big else 6.5 if hw > 5 else 4.5; n = max(2, round(hw * 2 / (7.5 if big else 6)))
        us = [(-1 + 2 * (i + (.5 if r % 2 else 0)) / n) for i in range(n + (0 if r % 2 else 1))]
        for u in sorted(us, key=lambda u: -abs(u)):
            ang = math.pi / 2 - u * 1.0 + rng.uniform(-.1, .1)
            x = cx + u * max(0, hw - L * .5) + rng.uniform(-.7, .7); yy = y - L * .5 + (1 - abs(u)) * 1.5 + rng.uniform(-1, 1)
            tuft(p, x, yy, ang, L + rng.uniform(-.8, 1), 3.9 if big else 2.9 if hw > 5 else 1.9, PINE, rng)
        y -= 7 if big else 6; r += 1
    for i in range(8): p.rect(cx - i // 5, top + i - 1, cx + i // 5, top + i - 1, PINE[1])
    a = np.array(p.im); m = a[..., 3] > 0; edge = m & ~binary_erosion(m, structure=[[0, 1, 0], [1, 1, 1], [0, 1, 0]], border_value=1)
    a[edge, :3] = (32, 52, 44); p.im = Image.fromarray(a); p.d = ImageDraw.Draw(p.im)          # (a very dark green rim: the brown ink made it look bare)
    return p


def swags(cx, base, top, half, n=6, start=.14):
    """the strings going round the tree: lists of points, each a sagging curve from edge to edge"""
    out = []
    for k in range(n):
        t = start + (1 - start) * (k + .35) / n; y0 = top + (base - top) * t; hw = cone(cx, base, top, half, y0) - 2; s = 1 if k % 2 else -1; pts = []
        for i in range(int(hw * 2) + 1):
            u = i / (hw * 2) * 2 - 1; pts.append((round(cx + u * hw), round(y0 + s * u * hw * .16 + (1 - u * u) * hw * .24 - 2)))
        out.append(pts)
    return out


def tree_lights(cx, base, top, half):
    """the string of big bulbs: (dark wire piece with unlit bulbs, bulb places)"""
    p = Piece("lights", "walldeco", outline=False); at = []; c = 0
    for k, pts in enumerate(swags(cx, base, top, half)):
        for x, y in pts[1:-1]:
            if (x + k) % 2: put(p, x, y, PINE[3])
        step = 7; off = 2 + (k * 3) % 5
        for i in range(off, len(pts) - 1, step):
            x, y = pts[i]; at.append((x, y + 1, c % 5)); c += 1
    return p, at


def ball(p, x, y, r):
    """a glass ball with a cap, a dark rim and a glint"""
    for dx, row in enumerate(("01110", "11111", "11111", "11111", "01110")):
        for j, b in enumerate(row):
            if b == "1": put(p, x - 2 + j, y - 2 + dx, r[1] if j + dx < 5 else r[2])
    for dx, dy in ((-1, 2), (0, 2), (1, 2), (2, 1), (2, 0)): put(p, x + dx, y + dy, r[3])
    put(p, x - 1, y - 1, WH[1]); put(p, x, y - 3, BR[1])


def tree_trim(cx, base, top, half):
    """popcorn strings, glass balls, candy canes, a few strands of tinsel"""
    p = Piece("trim", "walldeco", outline=False)
    for k, pts in enumerate(swags(cx, base, top, half, n=5, start=.25)[:-1]):
        for i, (x, y) in enumerate(pts[1:-1]): put(p, x, y + 2, CR[0] if i % 3 else RED[1])
        for i, (x, y) in enumerate(pts[2:-2]):
            if i % 3 == 0: put(p, x, y + 3, CR[2])
    H_ = base - top; cols = [RED, TURQ, BR, PK, RED, BR, TURQ, PK, RED]
    spots = [(0, .27), (-.5, .4), (.46, .47), (-.04, .5), (-.62, .63), (.12, .68), (.66, .7), (-.3, .78), (-.78, .86), (.4, .87), (.02, .92), (.82, .9)]
    for i, (u, t) in enumerate(spots): ball(p, round(cx + u * cone(cx, base, top, half, top + H_ * t)), round(top + H_ * t), cols[i % len(cols)])
    for u, t in ((.36, .33), (-.34, .58), (.4, .6), (-.52, .75), (.24, .8)):               # candy canes
        x, y = round(cx + u * cone(cx, base, top, half, top + H_ * t)), round(top + H_ * t)
        for i, (dx, dy) in enumerate(((0, 0), (1, -1), (2, -1), (3, 0), (3, 1), (3, 2), (3, 3), (3, 4))): put(p, x + dx, y + dy, WH[1] if i % 3 else RED[1])
    for u, t in ((-.75, .5), (.72, .56), (-.2, .36), (.56, .8), (-.6, .93), (.2, .97), (-.05, .62)):
        x, y = round(cx + u * cone(cx, base, top, half, top + H_ * t)), round(top + H_ * t)
        for d in range(6): put(p, x, y + d, COMMON["chrome"][0] if d % 2 else COMMON["chrome"][1])
    return p


STAR = ["......o......", ".....oho.....", ".....oho.....", "....ohyyo....", "ooooohyyooooo", "ohhhyyyyyymmo", ".ohyyyyyymmo.", "..oyyyyymmo..", "..oyyyyymmo..", ".oyyymmmymmo.", ".oyymoooommo.", ".omoo...oomo.", ".oo.......oo."]
ANGEL = ["....yyyyy....", "...y.....y...", "....yyyyy....", "...bbbbbbb...", "...bbsssbb...", "...bsssssb...", ".ww.bsssb.ww.", "wwww.ccc.wwww", "wwwwcccccwwww", "wwwcsccscwwww", ".wwccsscccww.", "..wccccccvw..", "...cccccvv...", "...cpcpcpv...", "..cccccccvv..", "..cpcpcpcpv..", ".ccccccccvvv."]
def topper(cx, top, kind):
    p = Piece("topper", "walldeco", outline=kind == "angel"); g = STAR if kind == "star" else ANGEL
    cols = dict(o=(150, 104, 40), h=(255, 244, 190), y=(250, 212, 96), m=BR[1], b=(232, 184, 96), s=(248, 214, 188), w=(236, 240, 246), c=WH[1], v=WH[2], p=PK[1])
    for j, row in enumerate(g):
        for i, ch in enumerate(row):
            if ch != ".": put(p, cx - 6 + i, top + 6 - len(g) + j, cols[ch])
    return p


def tree_skirt(cx, y, half):
    """a red felt skirt with a white edge, laid round the foot of the tree"""
    p = Piece("skirt", "furniture", front=y + 5)
    p.d.ellipse([cx - half, y - 6, cx + half, y + 6], fill=RED[1]); p.d.ellipse([cx - half + 5, y - 6, cx + half - 8, y], fill=RED[2])
    for i in range(-half + 1, half, 1):
        h = 6 * math.sqrt(max(0, 1 - (i / half) ** 2)); put(p, cx + i, y + int(h) - 1, WH[1]); put(p, cx + i, y + int(h) - 2, WH[2 if i % 5 == 0 else 1])
    return p


GBOW = [".oo.....oo.", "ohro...orho", "orrro.orrmo", "ommrrhrrmmo", ".ooormrooo.", "...oddo...."]
def gift(name, x, y, w, h, r, rb, style=0, front=None):
    """a wrapped box standing on row y: a strip of its top, its front, ribbon and a bow with loops"""
    p = Piece(name, "furniture", front=front or y); d = max(3, min(5, h // 3))
    p.rect(x, y - h, x + w - 1, y, r[1]); p.rect(x + 1, y - h - d, x + w - 2, y - h - 1, r[0]); p.rect(x, y - 1, x + w - 1, y, r[2]); p.rect(x + w - 2, y - h, x + w - 1, y, r[2])
    m = x + w // 2
    if style == 1:
        for yy in range(y - h + 2, y - 1, 4):
            for xx in range(x + 2 + (yy // 4 % 2) * 2, x + w - 2, 5): put(p, xx, yy, WH[1])
    if style == 2:
        for xx in range(x + 3, x + w - 2, 5): p.rect(xx, y - h + 1, xx + 1, y - 2, r[0])
    p.lines.append(([(x + 1, y - h), (x + w - 2, y - h)], r[3]))
    for dx in (0, 1): p.lines.append(([(m - 1 + dx, y - h - d + 1), (m - 1 + dx, y - 1)], rb[1 + dx]))
    if h > 9: p.lines.append(([(x + 1, y - h // 2), (x + w - 2, y - h // 2)], rb[1]))
    by = y - h - d
    for j, row in enumerate(GBOW):
        for i, ch in enumerate(row):
            if ch != ".": p.lines.append(([(m - 5 + i, by - 5 + j)] * 2, INK if ch == "o" else rb["hrmd".index(ch)]))
    return p


def stocking(x, y, r, name, seed=0):
    """a knitted stocking on a hook: white cuff, darker heel and toe"""
    p = Piece(name, "furniture", front=400)
    p.rect(x, y, x + 9, y + 4, WH[1]); p.rect(x, y + 4, x + 9, y + 4, WH[2])
    p.rect(x + 1, y + 5, x + 8, y + 17, r[1]); p.d.polygon([(x + 1, y + 15), (x + 8, y + 14), (x + 13, y + 18), (x + 13, y + 22), (x + 11, y + 23), (x + 3, y + 23), (x + 1, y + 20)], fill=r[1])
    p.rect(x + 7, y + 5, x + 8, y + 15, r[2]); p.d.polygon([(x + 11, y + 18), (x + 13, y + 18), (x + 13, y + 22), (x + 11, y + 23)], fill=WH[2]); p.rect(x + 1, y + 18, x + 3, y + 21, WH[2])
    for i in range(3): put(p, x + 2 + i * 2, y + 9, WH[1]); put(p, x + 3 + i * 2, y + 10, WH[1]) if i < 2 else None
    for i in range(3): put(p, x + 2 + i * 2, y + 13, r[0])
    p.lines.append(([(x + 4, y - 2), (x + 4, y - 1)], BR[1])); p.lines.append(([(x + 5, y - 2), (x + 5, y - 1)], BR[2]))
    return p


def garland(pts, name="garland", kind="walldeco", front=None, thick=3, seed=2, berries=True):
    """a rope of fir along a line of points, with red berries"""
    rng = random.Random(seed); p = Piece(name, kind, front=front); path = []
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(abs(x1 - x0), abs(y1 - y0), 1)
        for i in range(n): path.append((x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n))
    for i, (x, y) in enumerate(path):
        for _ in range(3):
            dx, dy = rng.uniform(-1.2, 1.2), rng.uniform(-thick * .62, thick * .62); c = PINE[1 if dy < 0 else 2]
            put(p, round(x + dx), round(y + dy), c)
        put(p, round(x), round(y), PINE[2]); put(p, round(x), round(y) - 1, PINE[1]); put(p, round(x), round(y) + 1, PINE[2])
        if i % 4 == 1: put(p, round(x), round(y - thick * .5), PINE[0]); 
    for i in range(6, len(path) - 4, 11):
        x, y = path[i]
        if berries: p.lines.append(([(round(x), round(y)), (round(x) + 1, round(y))], RED[1])); p.lines.append(([(round(x) + 1, round(y) + 1)] * 2, RED[2]))
    return p


def sagline(x0, y0, x1, y1, sag, n=10):
    return [(round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n + sag * (1 - (2 * i / n - 1) ** 2))) for i in range(n + 1)]


BOW = [".rr...rr.", "rhhr.rhhr", "rhrrrrrhr", "rrrmdmrrr", ".rrmdmrr.", "..rr.rr..", ".rrd.drr.", ".rd...dr.", ".r.....r."]
def bow(cx, y, name="bow", kind="walldeco", front=None, r=RED):
    p = Piece(name, kind, front=front); cols = dict(r=r[1], h=r[0], m=r[2], d=r[3])
    for j, row in enumerate(BOW):
        for i, ch in enumerate(row):
            if ch != ".": put(p, cx - 4 + i, y + j, cols[ch])
    return p


def wreath(cx, cy, rr, name="wreath", bow_at="bottom", bowr=RED, kind="walldeco", front=None):
    rng = random.Random(9); p = Piece(name, kind, front=front)
    n = int(rr * 7)
    for i in range(n * 2):
        a = i / n * math.pi; r = rr + rng.uniform(-2.1, 2.1); x, y = cx + math.cos(a) * r, cy + math.sin(a) * r
        lit = -(math.cos(a) * (r - rr) * .5 + math.sin(a) * (r - rr)) ; k = 0 if lit > 1.2 else 1 if lit > -.3 else 2
        for dx, dy in ((0, 0), (1, 0), (0, 1)): put(p, round(x + dx), round(y + dy), PINE[k])
    for i in range(7):
        a = -math.pi / 2 + (i - 3) * .75
        if abs(i - 3) < 3.1: x, y = round(cx + math.cos(a) * rr), round(cy + math.sin(a) * rr); p.lines += [([(x, y), (x + 1, y)], RED[1]), ([(x + 1, y + 1)] * 2, RED[3])]
    return [p, bow(cx, cy + int(rr) - 3, name + "_bow", kind=kind, front=front and front + 1, r=bowr)]


def cards(x0, y0, x1, y1, sag, n, name="cards"):
    """Christmas cards pegged along a string"""
    p = Piece(name, "walldeco"); path = sagline(x0, y0, x1, y1, sag, x1 - x0); cols = [WH, RED, TURQ, CR, PINE, PK]
    q = Piece(name + "_string", "walldeco", outline=False)
    for x, y in path: put(q, x, y, COMMON["darkwood"][2])
    for i in range(n):
        x, y = path[int((i + .5) * len(path) / n)]; c = cols[i % 6]; w = 8 if i % 2 else 7; h = 9 if i % 3 else 11
        p.rect(x - w // 2, y + 1, x - w // 2 + w - 1, y + h, c[1]); mx = x - w // 2 + w // 2
        if i % 6 == 0:   # a little tree
            for k in range(4): p.lines.append(([(mx - k // 1 if k < 3 else mx, y + 3 + k), (mx + k if k < 3 else mx, y + 3 + k)], PINE[2]))
        elif i % 6 == 1: p.lines += [([(mx - 1, y + 4), (mx + 1, y + 4)], WH[1]), ([(mx, y + 3), (mx, y + 6)], WH[1])]
        elif i % 6 == 2: p.lines += [([(mx - 1, y + 3), (mx, y + 3)], WH[1]), ([(mx - 1, y + 4), (mx + 1, y + 4)], WH[1]), ([(mx - 2, y + 6), (mx + 1, y + 6)], WH[1])]
        elif i % 6 == 3: p.lines += [([(mx - 1, y + 4), (mx + 1, y + 4)], RED[1]), ([(mx - 1, y + 5), (mx + 1, y + 5)], RED[2]), ([(mx, y + 6)] * 2, RED[1])]
        elif i % 6 == 4: p.lines += [([(mx, y + 3), (mx, y + 6)], BR[0]), ([(mx - 1, y + 4), (mx + 1, y + 4)], BR[0])]
        else: p.lines += [([(mx - 1, y + 4), (mx + 1, y + 4)], WH[1]), ([(mx - 1, y + 6), (mx + 1, y + 6)], WH[1])]
    return [q, p]


def candle(p, x, y, h):
    p.rect(x - 1, y - h, x + 1, y, RED[1]); p.rect(x + 1, y - h, x + 1, y, RED[2]); p.lines.append(([(x, y - h - 1)] * 2, INK))


def poinsettia(cx, y, name="poinsettia", front=400):
    """a red poinsettia in a foil-wrapped pot"""
    p = Piece(name, "furniture", front=front)
    p.d.polygon([(cx - 6, y - 8), (cx + 6, y - 8), (cx + 4, y), (cx - 4, y)], fill=BR[1]); p.rect(cx + 2, y - 7, cx + 4, y - 1, BR[2])
    for dx, dy in ((-8, -9), (7, -9), (-4, -8), (4, -7), (0, -8)): 
        for k in range(4): p.rect(cx + dx - 2 + k // 2, y + dy - 1 + k, cx + dx + 2 - k // 2, y + dy - 1 + k, PINE[1 if k < 2 else 2])
    PET = [".r..r..r.", ".rr.r.rr.", "..rrrrr..", "rrrryrrrr", "..rrymr..", ".rmrrrmr.", ".r..m..r."]
    for i, (dx, dy) in enumerate(((-6, -14), (6, -14), (0, -19), (0, -12))):
        for j, row in enumerate(PET):
            for q, ch in enumerate(row):
                if ch != ".": put(p, cx + dx - 4 + q, y + dy - 3 + j, dict(r=RED[1] if j > 1 or i != 3 else RED[0], m=RED[2], y=(250, 212, 96))[ch])
    return p


def cookies(x, y, name="cookies", front=400):
    """a plate of iced cookies: stars, trees, a gingerbread man"""
    p = Piece(name, "furniture", front=front); gb = ramp((198, 138, 82))
    p.d.ellipse([x, y - 4, x + 24, y], fill=WH[1]); p.rect(x + 3, y - 1, x + 21, y, WH[2])
    for cx, cy, r in ((x + 5, y - 5, CR), (x + 19, y - 5, gb), (x + 9, y - 8, gb), (x + 15, y - 8, CR)): p.d.ellipse([cx - 3, cy - 2, cx + 3, cy + 2], fill=r[1])
    p.d.ellipse([x + 10, y - 18, x + 14, y - 14], fill=gb[1]); p.rect(x + 11, y - 14, x + 13, y - 7, gb[1]); p.rect(x + 8, y - 13, x + 16, y - 12, gb[1])
    for a, c in (((x + 11, y - 16), INK), ((x + 13, y - 16), INK), ((x + 12, y - 11), RED[1]), ((x + 12, y - 9), RED[1]), ((x + 4, y - 6), RED[1]), ((x + 6, y - 5), PINE[1]), ((x + 18, y - 6), WH[1]), ((x + 20, y - 5), WH[1])): p.lines.append(([a, a], c))
    return p


# ---------------------------------------------------------------- the rooms
T0 = dict(cx=151, base=186, top=58, half=29)            # in the window
T1 = dict(cx=34, base=178, top=47, half=40)             # behind the couch, with the television


def living_couch(lay):
    """returns dict: whole room pieces (re-laid), tree layers and where its bulbs are"""
    cw = R.CHOSEN["living"]; C = COLORWAYS["living"][cw]
    if lay == "tv":
        ps, spots = Q.couch_tv(cw)
        for p in ps:
            if p.name == "picture": Q.shifted(p, 19)                                    # (the picture makes way for the tree)
        T = T1; back = 178
    else:
        ps, spots = R.living_couch(cw, True); ps = [p for p in ps if p.name != "end_table"]
        for p in ps:
            if p.name == "couch": Q.shifted(p, -14)
            if p.name == "picture": Q.shifted(p, -16)
        ps += [floor_lamp(111, 180, True)]
        for k in ("sit", "sit_B"): spots[k]["x"] -= 14
        T = T0; back = 192
    return ps, spots, T, back


def tree_layers(T, back):
    t = tree(**T); t.front = back; li, at = tree_lights(**T); tr = tree_trim(**T)
    return t, li, at, tr


SCARF = ("green", PINE, BR); 
def forhim(x, y): return gift("forhim", x, y, 15, 9, PINE, BR, 0)
def forher(x, y): return gift("forher", x, y, 14, 10, RED, WH, 1)


def snow_globe(x, y):
    p = Piece("snow_globe", "furniture", front=400)
    p.d.ellipse([x, y - 14, x + 11, y - 3], fill=COMMON["glass"][1]); p.d.polygon([(x + 1, y - 3), (x + 10, y - 3), (x + 11, y), (x, y)], fill=COMMON["darkwood"][1])
    p.lines += [([(x + 3, y - 4), (x + 8, y - 4)], WH[1]), ([(x + 2, y - 5), (x + 9, y - 5)], WH[1]), ([(x + 4, y - 8), (x + 4, y - 6)], RED[1]), ([(x + 5, y - 8), (x + 5, y - 6)], RED[1]), ([(x + 4, y - 9), (x + 5, y - 9)], WH[1]),
                ([(x + 7, y - 9), (x + 7, y - 6)], PINE[2]), ([(x + 8, y - 7), (x + 8, y - 6)], PINE[2]), ([(x + 6, y - 7)] * 2, PINE[2]), ([(x + 3, y - 11), (x + 4, y - 12)], WH[0]), ([(x + 7, y - 11)] * 2, WH[1]), ([(x + 2, y - 8)] * 2, WH[1]), ([(x + 9, y - 10)] * 2, WH[1])]
    return p


def music_box(x, y):
    p = Piece("music_box", "furniture", front=400); wd = COMMON["darkwood"]
    p.rect(x, y - 13, x + 12, y - 7, wd[2]); p.rect(x + 1, y - 12, x + 11, y - 8, PK[1]); p.rect(x, y - 7, x + 12, y, wd[1]); p.rect(x, y - 1, x + 12, y, wd[2])
    p.lines += [([(x + 1, y - 7), (x + 11, y - 7)], BR[1]), ([(x + 5, y - 4), (x + 7, y - 4)], BR[1]), ([(x + 6, y - 5), (x + 6, y - 3)], BR[1]), ([(x + 6, y - 11)] * 2, (248, 214, 188)), ([(x + 6, y - 10), (x + 6, y - 9)], WH[1]), ([(x + 5, y - 8), (x + 7, y - 8)], WH[1])]
    return p


def photo_frame(x, y):
    p = Piece("photo_frame", "furniture", front=400); ch = BR
    p.rect(x, y - 15, x + 11, y, ch[1]); p.rect(x + 1, y - 14, x + 10, y - 14, ch[0]); p.rect(x + 2, y - 13, x + 9, y - 2, (222, 212, 196))
    g, k = (92, 84, 80), (246, 240, 228)
    p.lines += [([(x + 4, y - 11), (x + 5, y - 11)], g), ([(x + 4, y - 10), (x + 5, y - 9)], (206, 186, 166)), ([(x + 3, y - 8), (x + 5, y - 8)], g), ([(x + 3, y - 7), (x + 5, y - 7)], g), ([(x + 3, y - 6), (x + 5, y - 6)], g), ([(x + 3, y - 5), (x + 5, y - 5)], g), ([(x + 3, y - 4), (x + 5, y - 4)], g), ([(x + 3, y - 3), (x + 5, y - 3)], g),
                ([(x + 7, y - 10), (x + 8, y - 10)], (150, 120, 92)), ([(x + 7, y - 9), (x + 8, y - 9)], (206, 186, 166)), ([(x + 7, y - 8), (x + 8, y - 8)], k), ([(x + 7, y - 7), (x + 8, y - 7)], k), ([(x + 6, y - 6), (x + 8, y - 6)], k), ([(x + 6, y - 5), (x + 9, y - 5)], k), ([(x + 6, y - 4), (x + 9, y - 4)], k), ([(x + 6, y - 3), (x + 9, y - 3)], k)]
    return p


def ornament_box(x, y):
    """the box of ornaments from the attic, open on the floor"""
    p = Piece("ornbox", "furniture", front=y); bx = ramp((190, 146, 100))
    p.rect(x, y - 10, x + 22, y, bx[1]); p.rect(x, y - 1, x + 22, y, bx[2]); p.d.polygon([(x, y - 10), (x + 22, y - 10), (x + 20, y - 15), (x + 2, y - 15)], fill=bx[3]); p.d.polygon([(x - 4, y - 7), (x - 1, y - 7), (x + 1, y - 11), (x - 1, y - 11)], fill=bx[0]); p.d.polygon([(x + 23, y - 7), (x + 26, y - 7), (x + 23, y - 11), (x + 21, y - 11)], fill=bx[0])
    p.lines += [([(x + 6, y - 5), (x + 16, y - 5)], bx[3]), ([(x + 8, y - 3), (x + 14, y - 3)], bx[3])]
    q = Piece("ornballs", "furniture", front=y, outline=False)
    for dx, dy, c in ((5, -13, RED), (11, -14, BR), (17, -13, TURQ)): ball(q, x + dx, y + dy, c)
    return [p, q]


def rooms_plain():
    """(view, layout) -> pieces on top of the room as it is. Layout "" and, where the shop has its own, "shop"."""
    G = lambda x0, y0, x1, y1, sag, **k: garland(sagline(x0, y0, x1, y1, sag), **k)
    out = {}
    out["living_radio", ""] = [stocking(3, 115, RED, "stock1"), stocking(16, 115, PINE, "stock2"), *cards(44, 42, 114, 42, 7, 7), G(117, 51, 163, 51, 4), bow(140, 52)]
    out["living_radio", "shop"] = [stocking(8, 113, RED, "stock1"), stocking(28, 113, PINE, "stock2"), *cards(8, 40, 90, 40, 7, 8), G(117, 51, 163, 51, 4), bow(140, 52)]
    out["bedroom_bed", ""] = [G(61, 35, 123, 35, 5), bow(92, 37)]
    out["bedroom_dresser", ""] = [G(51, 37, 103, 37, 5), bow(77, 39), bow(25, 88, kind="furniture", front=390)]
    out["bedroom_dresser", "shop"] = [G(51, 37, 103, 37, 5), bow(77, 39), bow(22, 88, kind="furniture", front=390)]
    out["kitchen_stove", ""] = [G(68, 45, 116, 45, 4), bow(92, 46), bow(133, 47), bow(164, 47), cookies(62, 122)]
    out["kitchen_sink", ""] = [G(70, 45, 120, 45, 4), bow(95, 46), *wreath(21, 100, 8, bow_at="bottom", kind="furniture", front=390), cookies(52, 122)]
    out["study", ""] = [G(4, 77, 66, 77, 4), bow(35, 79)]
    out["dining", ""] = [G(7, 57, 56, 57, 3, kind="furniture", front=390), bow(31, 57, kind="furniture", front=391), bow(112, 61)]
    out["porch", ""] = [*wreath(44, 88, 9), bow(80, 83), G(4, 39, 60, 39, 6), G(60, 39, 120, 39, 6), G(120, 39, 176, 39, 6)]
    return out


FRONT = {"dining": [poinsettia(146, 134)]}                       # on the table, which is nearer to you than she is when she sits
# strings of bulbs away from the tree
def bulbs_plain():
    out = {}; pts = [p for a, b in ((4, 60), (60, 120), (120, 176)) for p in sagline(a, 39, b, 39, 6, (b - a) // 8)[:-1]]
    out["porch"] = [(x, y + 3, i % 5) for i, (x, y) in enumerate(pts[1:])]
    out["study"] = []; return out
