"""Holiday decorations (22 Dec): New Year's, Valentine's Day, June's birthday, the anniversary, Easter, the Fourth of July,
Halloween, Thanksgiving, and small touches for St. Patrick's and the flag days. Drawn with the rooms.py tools: flat colours in
four tones, one dark outline, in room coordinates.  decor(day, view, relaid) -> [(layer, Piece)], layer "back" or "front"
(front = nearer to you than June when she sits at the table)."""
import math
from rooms import *
import rooms as R

RED, PINK, WHITE, GOLD = ramp((206, 62, 74)), ramp((240, 150, 168)), ramp((250, 246, 236)), ramp((236, 196, 96))
BLUE, MINT, LILAC = ramp((74, 106, 168)), ramp((132, 200, 176)), ramp((190, 170, 220))
ORANGE, BLACK, GREEN = ramp((232, 136, 58)), ramp((66, 58, 68)), ramp((104, 160, 96))
BROWN, TAN, BUTTER = ramp((150, 98, 60)), ramp((216, 170, 110)), ramp((250, 226, 150))
STRING = (150, 124, 110)
PARTY = [PINK, BUTTER, MINT, LILAC]

FONT = {"H": "101 101 111 101 101", "A": "010 101 111 101 101", "P": "110 101 110 100 100", "Y": "101 101 010 010 010",
        "N": "1001 1101 1011 1001 1001", "E": "111 100 110 100 111", "W": "10001 10001 10101 10101 01010", "R": "110 101 110 101 101",
        "B": "110 101 110 101 110", "I": "1 1 1 1 1", "T": "111 010 010 010 010", "D": "110 101 101 101 110"}


def deco(name, outline=True):
    return Piece(name, "walldeco", outline=outline)


def blob(p, rows, x, y, cols):
    """a little drawn picture: one letter per pixel"""
    for j, r in enumerate(rows):
        for i, c in enumerate(r):
            if c in cols: p.px(x + i, y + j, cols[c])


def sagline(x0, x1, y, sag):
    c, h = (x0 + x1) / 2, (x1 - x0) / 2
    return lambda x: int(round(y + sag * (1 - ((x - c) / h) ** 2)))


def string(p, x0, x1, y, sag, c=STRING):
    f = sagline(x0, x1, y, sag)
    for x in range(x0, x1 + 1): p.px(x, f(x), c)
    return f


def swags(p, x0, x1, y, sag, n):
    w = (x1 - x0) / n
    fs = []
    for i in range(n):
        a, b = int(round(x0 + i * w)), int(round(x0 + (i + 1) * w)); fs.append((a, b, string(p, a, b, y, sag)))
    return fs


def crepe(x0, x1, y, sag, n, a, b):
    """twisted crepe-paper streamer in two colours, pinned up in swags"""
    p = deco("crepe", False)
    for i in range(n):
        xa, xb = int(round(x0 + (x1 - x0) * i / n)), int(round(x0 + (x1 - x0) * (i + 1) / n)); f = sagline(xa, xb, y, sag)
        for x in range(xa, xb + 1):
            t = (x - x0) % 8; c = a if t < 4 else b; yy = f(x)
            wide = t % 4 in (1, 2)
            p.px(x, yy - 1, c[0] if wide else c[1]); p.px(x, yy, c[1]); p.px(x, yy + 1, c[2])
            if wide: p.px(x, yy + 2, c[2]); p.px(x, yy - 2, c[3]); p.px(x, yy + 3, c[3])
            else: p.px(x, yy - 2, c[3]); p.px(x, yy + 2, c[3])
    return p


def banner(text, x0, x1, y, sag, cols, ink=INK):
    """cardboard letters on a string, one little flag each"""
    ws = [len(FONT[c].split()[0]) + 4 if c != " " else 4 for c in text]; gap = (x1 - x0 - sum(ws)) / (len(text) - 1)
    p = deco("banner"); q = deco("letters", False); f = string(q, x0 - 5, x1 + 5, y, sag); x = x0; k = 0
    for c, w in zip(text, ws):
        if c != " ":
            xi = int(round(x)); yy = f(xi + w // 2); r = cols[k % len(cols)]; k += 1
            p.rect(xi, yy - 1, xi + w - 1, yy + 9, r[1]); q.rect(xi + 1, yy, xi + w - 2, yy, r[0])
            for j, row in enumerate(FONT[c].split()):
                for i, b in enumerate(row):
                    if b == "1": q.px(xi + 2 + i, yy + 2 + j, ink)
        x += w + gap
    return [p, q]


def balloon(p, q, x, y, r, yb, xb):
    """a round balloon on a string down to (xb, yb)"""
    p.d.ellipse([x - 7, y - 8, x + 7, y + 7], fill=r[1]); p.rect(x - 1, y + 8, x + 1, y + 9, r[2])
    q.d.arc([x - 6, y - 7, x + 6, y + 6], 20, 110, fill=r[2], width=2)
    q.px(x - 4, y - 4, WHITE[0]); q.px(x - 3, y - 5, WHITE[0]); q.px(x - 4, y - 3, r[0]); q.px(x - 2, y - 5, r[0])


def balloons(at, tie, cols):
    s = deco("strings", False); out = [s]
    for i, (x, y) in enumerate(at):
        p, q = deco("balloon"), deco("shine", False); balloon(p, q, x, y, cols[i % len(cols)], *tie[::-1]); out += [p, q]
        for k in range(y + 10, tie[1]):
            t = (k - y - 10) / max(1, tie[1] - y - 10); s.px(round(x + (tie[0] - x) * t ** 1.4), k, STRING)
    return out


HEART7 = [".aa.aa.", "ahaaaab", "aaaaaab", ".aaaab.", "..aab..", "...b..."]
def heart_px(p, x, y, r): blob(p, HEART7, x, y, dict(a=r[1], h=r[0], b=r[2]))
HEART11 = ["..aaa.aaa..", ".ahhaaaaaa.", "ahhaaaaaaab", "ahaaaaaaaab", "aaaaaaaaaab", ".aaaaaaaab.", "..aaaaaab..", "...aaaab...", "....aab....", ".....b....."]


def heart_garland(x0, x1, y, sag, n, big=True, cols=(RED, PINK, WHITE)):
    s, p = deco("string", False), deco("hearts"); f = string(s, x0, x1, y, sag); g = HEART11 if big else HEART7; w = len(g[0])
    for i in range(n):
        x = int(round(x0 + (x1 - x0) * (i + .5) / n)); r = cols[i % len(cols)]
        q = deco("h"); blob(q, g, x - w // 2, f(x) + 1, dict(a=r[1], h=r[0], b=r[2])); q.finish(); p.im.alpha_composite(q.im)
    p.outline = False
    return [s, p]


def pennants(x0, x1, y, sag, n, cols, h=9):
    s, p = deco("string", False), deco("pennants", False); f = string(s, x0, x1, y, sag); w = (x1 - x0) / n
    for i in range(n):
        q = deco("f"); a, b = int(x0 + i * w) + 1, int(x0 + (i + 1) * w) - 1; r = cols[i % len(cols)]; m = (a + b) // 2
        q.d.polygon([(a, f(a) + 1), (b, f(b) + 1), (m, f(m) + h)], fill=r[1]); q.finish(); q.d.line([(a + 1, f(a) + 2), (b - 1, f(b) + 2)], fill=r[0]); p.im.alpha_composite(q.im)
    return [s, p]


# ------------------------------------------------------------------ the dining table (its top: rows 120-136, x 65-161)
def candle(p, q, x, base, h, r=WHITE, holder=True):
    p.rect(x - 1, base - h, x + 1, base - 2, r[1]); q.rect(x + 1, base - h + 1, x + 1, base - 3, r[2]); q.px(x, base - h - 1, INK)
    if holder: p.rect(x - 3, base - 2, x + 3, base, COMMON["brass"][1]); q.rect(x - 2, base - 1, x + 1, base - 1, COMMON["brass"][0])


def plate(p, q, cx, base, w, r=WHITE):
    p.d.ellipse([cx - w, base - 5, cx + w, base], fill=r[1]); q.d.arc([cx - w + 2, base - 4, cx + w - 2, base - 1], 0, 180, fill=r[2])


def coupe(p, q, x, base, full=True):
    g = COMMON["glass"]
    p.rect(x - 4, base - 13, x + 4, base - 10, BUTTER[1] if full else g[0]); p.rect(x - 2, base - 9, x + 2, base - 9, BUTTER[2] if full else g[1])
    p.rect(x, base - 8, x, base - 2, g[2]); p.rect(x - 3, base - 1, x + 3, base, g[1])
    q.px(x - 3, base - 12, WHITE[0]); q.px(x + 1, base - 11, WHITE[0]); q.rect(x - 3, base - 13, x + 3, base - 13, g[0])


def ice_bucket(p, q, x0, x1, base):
    ch = COMMON["chrome"]; m = (x0 + x1) // 2
    b = deco("bottle"); b.d.polygon([(m + 1, base - 14), (m + 7, base - 14), (m + 9, base - 24), (m + 4, base - 25)], fill=GREEN[2]); b.d.polygon([(m + 5, base - 24), (m + 8, base - 23), (m + 11, base - 33), (m + 8, base - 34)], fill=GOLD[1]); b.finish()
    b.d.line([(m + 7, base - 25), (m + 9, base - 32)], fill=GOLD[0]); b.d.line([(m + 4, base - 16), (m + 6, base - 22)], fill=GREEN[0])
    p.d.polygon([(x0, base - 15), (x1, base - 15), (x1 - 2, base), (x0 + 2, base)], fill=ch[1])
    for i, x in enumerate(range(x0 + 1, x1, 3)): q.rect(x, base - 16 - i % 2, x + 1, base - 15, COMMON["glass"][i % 2])
    q.rect(x0 + 3, base - 12, x0 + 4, base - 3, ch[0]); q.rect(x1 - 4, base - 12, x1 - 3, base - 2, ch[2]); q.rect(x0 + 1, base - 14, x1 - 1, base - 14, ch[0])
    return b


def layer_cake(cx, base, tiers, ice, trim, candles=0, lit=0, lean=0):
    """an iced cake on a glass stand; tiers = [(half width, height), ...] from the bottom up"""
    s, st = deco("stand"), deco("standl", False); g = COMMON["glass"]
    w0 = tiers[0][0] + 3; s.rect(cx - 2, base - 5, cx + 2, base - 1, g[1]); s.rect(cx - 6, base - 2, cx + 6, base, g[1]); s.rect(cx - w0, base - 7, cx + w0, base - 4, g[0]); s.finish(); s.rect(cx - w0 + 1, base - 5, cx + w0 - 1, base - 5, g[1])
    out = [s]; y = base - 6
    for k, (w, h) in enumerate(tiers):
        c = cx + round(lean * k); p, q = deco("tier"), deco("ice", False)
        p.rect(c - w, y - h, c + w, y - 1, ice[1]); p.d.ellipse([c - w, y - h - 3, c + w, y - h + 2], fill=ice[0]); p.d.ellipse([c - w, y - 3, c + w, y + 1], fill=ice[1])
        q.rect(c + w - 2, y - h + 2, c + w - 1, y - 2, ice[2])
        for i, x in enumerate(range(c - w + 1, c + w - 1, 3)): q.rect(x, y - h + 2, x + 1, y - h + 3 + (i % 2), trim[1]); q.px(x, y - h + 4 + (i % 2), trim[2])
        for x in range(c - w + 1, c + w, 2): q.px(x, y - 1, trim[1])
        out += [p, q]; y -= h
    c = cx + round(lean * (len(tiers) - 1))
    if candles:
        q = deco("candles", False); w = tiers[-1][0] - 2
        for i in range(candles):
            x = round(c - w + 2 * w * i / (candles - 1)); yy = y - (1 if i % 2 else 0); r = PARTY[i % 4]
            for j in range(6): q.px(x, yy - j, r[1] if j % 2 else WHITE[0]); q.px(x + 1, yy - j, r[2])
        out.append(q)
    return out, (c, y)


def gift(x0, x1, base, h, r, bow):
    p, q = deco("gift"), deco("gl", False); m = (x0 + x1) // 2; y = base - h
    p.rect(x0, y, x1, base, r[1]); p.rect(x0 - 1, y, x1 + 1, y + 3, r[1]); q.rect(x0, y + 1, x1, y + 1, r[0]); q.rect(x0 + 1, y + 4, x1 - 1, y + 4, r[2]); q.rect(x1 - 2, y + 5, x1 - 1, base - 1, r[2])
    q.rect(m - 1, y + 1, m, base - 1, bow[1]); q.px(m, y + 4, bow[2])
    b = deco("bow"); b.d.ellipse([m - 6, y - 5, m - 1, y - 1], fill=bow[1]); b.d.ellipse([m, y - 5, m + 5, y - 1], fill=bow[1]); b.finish(); b.rect(m - 1, y - 3, m, y - 1, bow[2]); b.px(m - 4, y - 3, bow[0]); b.px(m + 2, y - 3, bow[0])
    return [p, q, b]


def wreath(cx, cy, leaf, dots, bow=None):
    p, q = deco("wreath"), deco("wl", False)
    p.d.ellipse([cx - 11, cy - 11, cx + 11, cy + 11], fill=leaf[1]); p.d.ellipse([cx - 5, cy - 5, cx + 5, cy + 5], fill=(0, 0, 0, 0))
    for i in range(26):
        t = i * 2 * math.pi / 26; rr = 7 + (i % 3); x, y = cx + rr * math.cos(t), cy + rr * math.sin(t); c = leaf[2] if i % 2 else leaf[0]
        q.px(round(x), round(y), c); q.px(round(x) + 1, round(y), c)
    for i in range(9):
        t = i * 2 * math.pi / 9 + .3; x, y = round(cx + 8 * math.cos(t)), round(cy + 8 * math.sin(t)); r = dots[i % len(dots)]
        q.rect(x - 1, y - 1, x, y, r[1]); q.px(x - 1, y - 1, r[0])
    out = [p, q]
    if bow:
        b = deco("wb", False)
        blob(b, ["..kkk.....kkk..", ".kahak...kahak.", "kahaaakkkahaaak", "kaaaabkbkaaaabk", "kaabbkkbkkabbbk", ".kkkkkabakkkkk.", "...kaakkkaak...", "..kaabk.kaabk..", "..kabbk.kabbk..", "..kkkk...kkkk.."], cx - 7, cy + 6, dict(k=INK, a=bow[1], h=bow[0], b=bow[2]))
        out.append(b)
    return out


def tulips(x, base, cols):
    v, q, t = deco("vase"), deco("stems", False), deco("heads"); w = COMMON["white"]
    v.d.polygon([(x - 5, base - 10), (x + 5, base - 10), (x + 4, base), (x - 4, base)], fill=MINT[1]); v.rect(x - 4, base - 9, x - 3, base - 2, MINT[0])
    for i, (dx, dy) in enumerate(((-9, -22), (-4, -26), (1, -23), (6, -27), (10, -21))):
        q.d.line([(x + dx // 3, base - 10), (x + dx, base + dy + 4)], fill=GREEN[2]); r = cols[i % len(cols)]
        t.d.polygon([(x + dx - 3, base + dy - 1), (x + dx - 1, base + dy + 1), (x + dx, base + dy - 2), (x + dx + 1, base + dy + 1), (x + dx + 3, base + dy - 1), (x + dx + 2, base + dy + 5), (x + dx - 2, base + dy + 5)], fill=r[1]); 
    q.d.line([(x - 3, base - 10), (x - 10, base - 15)], fill=GREEN[1], width=2); q.d.line([(x + 3, base - 10), (x + 11, base - 14)], fill=GREEN[1], width=2)
    return [q, t, v]


def egg(p, x, y, r, stripe=None):
    e = deco("egg"); e.d.ellipse([x - 3, y - 7, x + 3, y], fill=r[1]); e.rect(x - 2, y - 4, x + 2, y - 1, r[1]); e.finish(); e.px(x - 1, y - 5, r[0])
    if stripe: e.rect(x - 2, y - 3, x + 2, y - 3, stripe[1])
    p.im.alpha_composite(e.im)


def basket(cx, base):
    h, p, q, e = deco("handle", False), deco("basket"), deco("weave", False), deco("eggs", False)
    h.d.arc([cx - 13, base - 32, cx + 13, base - 2], 180, 360, fill=INK, width=4); h.d.arc([cx - 12, base - 31, cx + 12, base - 1], 180, 360, fill=TAN[1], width=2)
    for x in range(cx - 11, cx + 12): e.rect(x, base - 14 - (x * 7) % 4, x, base - 11, GREEN[(x * 3) % 3])
    for i, (dx, r, s) in enumerate(((-8, PINK, WHITE), (-1, BUTTER, LILAC), (7, MINT, PINK), (3, LILAC, WHITE))): egg(e, cx + dx, base - 10 - (4 if i == 3 else i % 2), r, s)
    p.d.polygon([(cx - 14, base - 12), (cx + 14, base - 12), (cx + 10, base), (cx - 10, base)], fill=TAN[1])
    for j, y in enumerate(range(base - 11, base, 3)):
        for x in range(cx - 12 + j, cx + 12 - j, 4): q.rect(x + (2 if j % 2 else 0), y, x + 1 + (2 if j % 2 else 0), y + 1, TAN[2] if j % 2 else TAN[0])
    return [h, e, p, q]


def pumpkin(cx, base, w, h, face=False, lit=False):
    p, q = deco("pumpkin"), deco("pk", False); y0 = base - h
    p.rect(cx - 1, y0 - 4, cx + 1, y0 + 1, GREEN[2])
    p.d.ellipse([cx - w, y0, cx + w, base], fill=ORANGE[1])
    q.d.arc([cx - w + 1, y0 + 1, cx + w - 1, base - 1], 30, 100, fill=ORANGE[2], width=2)
    for k in (.45, .82): q.d.arc([cx - round(w * k), y0 + 1, cx + round(w * k), base - 1], 100, 260, fill=ORANGE[2]); q.d.arc([cx - round(w * k), y0 + 1, cx + round(w * k), base - 1], -80, 80, fill=ORANGE[2])
    q.d.line([(cx - w + 4, y0 + h // 3), (cx - w + 6, y0 + 3)], fill=ORANGE[0])
    if face:
        c = (255, 226, 120) if lit else (92, 48, 34); m = y0 + h // 2
        if w < 10:                                  # a little one: a face that fits inside it
            for s in (-1, 1): q.rect(cx + s * 4 - 1, m, cx + s * 4 + 1, m, c); q.px(cx + s * 4, m - 1, c)
            q.rect(cx - 4, m + 2, cx + 4, m + 2, c); q.rect(cx - 3, m + 3, cx + 3, m + 3, c); q.px(cx - 2, m + 2, ORANGE[1]); q.px(cx + 1, m + 3, ORANGE[1])
            return [p, q]
        for s in (-1, 1): q.d.polygon([(cx + s * 5 - 2, m), (cx + s * 5 + 2, m), (cx + s * 5, m - 4)], fill=c)
        q.px(cx, m + 1, c); q.rect(cx - 6, m + 4, cx + 6, m + 5, c); q.rect(cx - 4, m + 6, cx + 4, m + 7, c); q.rect(cx - 3, m + 4, cx - 2, m + 5, ORANGE[1]); q.rect(cx + 2, m + 6, cx + 3, m + 7, ORANGE[1])
    return [p, q]


BAT = ["a...........a", "aa...a.a...aa", "aaaa.aaa.aaaa", "aaaaaaaaaaaaa", ".aaaaaaaaaaa.", "..a.aaaaa.a..", ".....aaa.....", "......a......"]
def bats(at):
    p = deco("bats", False)
    for x, y in at: blob(p, BAT, x, y, dict(a=BLACK[1])); p.px(x + 5, y + 3, GOLD[1]); p.px(x + 7, y + 3, GOLD[1])
    return [p]


def turkey(cx, base):
    pl, q = deco("platter"), deco("pl", False); plate(pl, q, cx, base, 20, COMMON["white"])
    for i in range(12): q.rect(cx - 17 + i * 3, base - 4 - i % 2, cx - 16 + i * 3, base - 3, GREEN[i % 3])
    p, r = deco("turkey"), deco("tl", False); b = BROWN
    p.d.ellipse([cx - 13, base - 18, cx + 11, base - 3], fill=TAN[2]); p.d.ellipse([cx + 4, base - 14, cx + 14, base - 5], fill=TAN[2]); p.rect(cx + 13, base - 15, cx + 17, base - 12, TAN[2]); p.rect(cx + 17, base - 17, cx + 20, base - 11, WHITE[1])
    r.d.arc([cx - 12, base - 17, cx + 10, base - 4], 20, 140, fill=b[1], width=2); r.d.line([(cx - 8, base - 14), (cx - 3, base - 16)], fill=TAN[0]); r.d.line([(cx - 9, base - 12), (cx - 8, base - 13)], fill=TAN[0]); r.d.arc([cx + 4, base - 14, cx + 13, base - 6], 180, 300, fill=b[1]); r.d.arc([cx - 9, base - 13, cx + 3, base - 6], 20, 160, fill=b[1])
    return [pl, q, p, r]


def pie(cx, base):
    p, q = deco("pie"), deco("pi", False); p.d.polygon([(cx - 11, base - 5), (cx + 11, base - 5), (cx + 8, base), (cx - 8, base)], fill=COMMON["chrome"][1]); p.d.ellipse([cx - 12, base - 9, cx + 12, base - 3], fill=TAN[1]); q.d.ellipse([cx - 9, base - 8, cx + 9, base - 4], fill=ORANGE[2]); q.d.ellipse([cx - 3, base - 8, cx + 3, base - 6], fill=WHITE[0]); q.d.line([(cx - 7, base - 6), (cx - 5, base - 7)], fill=ORANGE[1])
    for x in range(cx - 11, cx + 12, 3): q.px(x, base - 4 - (1 if abs(x - cx) > 8 else 0), TAN[2])
    return [p, q]


def horn(cx, base):
    """a horn of plenty: apples, grapes and a gourd tumbling out"""
    p, q, f = deco("horn"), deco("hw", False), deco("fruit", False)
    p.d.polygon([(cx - 4, base - 14), (cx - 4, base), (cx - 14, base - 5), (cx - 19, base - 13), (cx - 16, base - 14), (cx - 12, base - 11)], fill=TAN[1])
    for x in range(cx - 13, cx - 3, 3): q.d.line([(x, base - 12 + (cx - x) // 5), (x, base - 2 - (cx - 4 - x) // 3)], fill=TAN[2])
    def ball(x, y, w, r):
        e = deco("b"); e.d.ellipse([x - w, y - 2 * w, x + w, y], fill=r[1]); e.finish(); e.px(x - 1, y - 2 * w + 2, r[0]); f.im.alpha_composite(e.im)
    ball(cx, base - 6, 4, ORANGE); ball(cx + 7, base - 5, 3, GOLD); ball(cx - 2, base, 3, RED); ball(cx + 5, base, 3, GREEN)
    for dx, dy in ((10, 0), (13, 0), (11, -3)): ball(cx + dx, base + dy, 2, LILAC)
    return [p, q, f]


def flag(x, y, pole_x, pole_y):
    """a small flag on a stick, hanging out from the wall: drawn plainly, 1956 (48 stars are just a few dots at this size)"""
    s, p, q = deco("pole"), deco("flag"), deco("fl", False); w, h = 26, 17
    s.outline = False
    for k in range(y - 3, pole_y + 1):
        xx = round(pole_x + (x - 2 - pole_x) * (pole_y - k) / (pole_y - y)); s.rect(xx - 1, k, xx + 2, k, INK); s.rect(xx, k, xx + 1, k, TAN[1]); 
    s.rect(x - 4, y - 6, x + 1, y - 2, INK); s.rect(x - 3, y - 5, x, y - 3, GOLD[1]); s.rect(pole_x - 2, pole_y - 1, pole_x + 3, pole_y + 1, INK)
    for i in range(w):
        dy = round(1.4 * math.sin(i / 4.2)) + i // 9
        for j in range(h):
            r = RED if (j // 2) % 2 == 0 else WHITE; k = 2 if math.cos(i / 4.2) < -.4 else 1
            if i < 11 and j < 9: r = BLUE
            p.px(x + i, y + dy + j, r[k])
        if i < 10 and i % 3 == 1:
            for j in (2, 5): q.px(x + i + (j // 5), y + dy + j, WHITE[0])
    return [s, p, q]


def fan(cx, y, r):
    """a half-round pleated bunting: red, white and blue"""
    p, q = deco("fan"), deco("pleat", False)
    for rr, c in ((r, RED), (round(r * .7), WHITE), (round(r * .38), BLUE)): p.d.pieslice([cx - rr, y - rr, cx + rr, y + rr], 0, 180, fill=c[1])
    for a in range(18, 180, 18):
        for k in range(3, r): 
            c = BLUE if k <= r * .38 else WHITE if k <= r * .7 else RED; q.px(round(cx + k * math.cos(math.radians(a))), round(y + k * math.sin(math.radians(a))), c[2])
    return [p, q]


def bells(cx, y):
    """two honeycomb-paper wedding bells and a white bow"""
    p, q = deco("bells"), deco("bl", False)
    for s in (-1, 1):
        x = cx + s * 7
        p.d.polygon([(x - 2, y), (x + 2, y), (x + 4, y + 7), (x + 7, y + 12), (x - 7, y + 12), (x - 4, y + 7)], fill=WHITE[1]); p.rect(x - 1, y + 13, x + 1, y + 14, GOLD[1])
        for d in (-3, 0, 3): q.d.line([(x + d // 3, y + 1), (x + d, y + 11)], fill=WHITE[2])
        q.px(x - 4, y + 9, WHITE[0])
    b = deco("bb"); b.d.polygon([(cx, y), (cx - 8, y - 4), (cx - 8, y + 3)], fill=PINK[1]); b.d.polygon([(cx, y), (cx + 8, y - 4), (cx + 8, y + 3)], fill=PINK[1]); b.rect(cx - 1, y - 2, cx + 1, y + 1, PINK[2])
    return [p, q, b]


def bowl_candy(cx, base):
    g, q = deco("bowl"), deco("cb", False)
    for i, (dx, dy) in enumerate(((-7, -8), (-3, -9), (1, -10), (5, -9), (8, -8), (-5, -7), (3, -7))): q.rect(cx + dx - 1, base + dy, cx + dx + 1, base + dy + 1, [ORANGE, BUTTER, BLACK, WHITE, RED][i % 5][1])
    g.d.polygon([(cx - 11, base - 7), (cx + 11, base - 7), (cx + 6, base), (cx - 6, base)], fill=ORANGE[1]); k = deco("ck", False); k.rect(cx - 8, base - 5, cx - 7, base - 3, ORANGE[0]); k.d.line([(cx + 7, base - 5), (cx + 4, base - 1)], fill=ORANGE[2])
    e = deco("e"); e.im = q.im.copy(); e.d = ImageDraw.Draw(e.im); return [e, g, k]


# ------------------------------------------------------------------ what goes where
def no_candle():
    """the table's everyday candle steps aside: the same wall and cloth, copied from just beside it"""
    p = deco("bare", False); a = np.array(R.compose(R.scene("dining", R.CHOSEN["dining"])))
    b = np.array(p.im); b[108:119, 74:84] = a[108:119, 66:76]; b[119:136, 74:84] = a[119:136, 84:94]; b[..., 3][b[..., 3] > 0] = 255; p.im = Image.fromarray(b); p.d = ImageDraw.Draw(p.im); return p


def decor(day, view, relaid=False):
    B, F = [], []; tv = view == "living_couch" and relaid; T = 135          # T: the row things stand on, near the table's front edge
    lines = [deco("a"), deco("b", False)]
    if day == "newyear":
        if view == "living_couch": B += [crepe(-2, 181, 28, 5, 3, GOLD, WHITE)] + banner("HAPPY NEW YEAR", 6 if tv else 10, 124, 39, 1, [GOLD, WHITE])
        if view == "living_radio": B += [crepe(-2, 181, 28, 5, 3, GOLD, WHITE)] + balloons([(58, 52), (74, 46), (89, 55)], (73, 99), [GOLD, WHITE, LILAC])
        if view == "dining":
            p, q = lines; b = ice_bucket(p, q, 66, 84, T); F += [b, p, q]
            for x in (94, 134): u, v = deco("c"), deco("d", False); coupe(u, v, x, T); F += [u, v]
            B += [crepe(-2, 94, 42, 5, 2, GOLD, WHITE)]
    if day == "valentine":
        if view == "living_couch": B += heart_garland(4, 126, 28, 7, 8)
        if view == "living_radio": B += heart_garland(4, 176, 27, 8, 11)
        if view == "dining":
            c, top = layer_cake(82, T, [(12, 10)], PINK, RED); h = deco("ch", False); heart_px(h, 79, top[1] - 7, RED); F += c + [h]
            p, q = lines; candle(p, q, 132, T, 15, RED); F += [p, q]; B += heart_garland(2, 92, 41, 4, 7, False)
        if view == "bedroom_dresser": B += heart_garland(48, 178, 26, 5, 10, False)
        if view == "porch": B += wreath(44, 46 + 27, PINK, [RED, WHITE], RED)
    if day == "birthday":
        if view == "living_couch": B += banner("HAPPY BIRTHDAY", 6 if tv else 10, 124, 39, 1, PARTY) + balloons([(15, 78), (29, 71), (40, 85)] if not tv else [(11, 74), (22, 84)], (26 if not tv else 22, 117), PARTY)
        if view == "living_radio": B += [crepe(-2, 181, 28, 6, 3, PINK, BUTTER)] + balloons([(58, 54), (73, 48), (88, 57)], (73, 99), PARTY)
        if view == "dining":
            c, top = layer_cake(82, T, [(13, 9), (10, 7)], PINK, WHITE, 5); F += c; F += gift(123, 135, T, 10, MINT, PINK); B += [crepe(-2, 94, 42, 5, 2, PINK, BUTTER)]
    if day == "anniversary":
        if view == "living_couch": B += [crepe(-2, 130, 27, 6, 2, WHITE, PINK)] + bells(106, 32)
        if view == "living_radio": B += [crepe(-2, 181, 27, 6, 3, WHITE, PINK)] + bells(118, 31)
        if view == "dining":
            c, top = layer_cake(82, T, [(13, 8), (10, 7), (6, 6)], WHITE, PINK, lean=1.4); h = deco("ch", False); heart_px(h, top[0] - 3, top[1] - 8, RED); F += c + [h]
            p, q = lines; candle(p, q, 103, T, 18, PINK); candle(p, q, 132, T, 18, PINK); F += [p, q]
        if view == "bedroom_dresser": B += [crepe(48, 181, 27, 5, 2, WHITE, PINK)]
    if day == "easter":
        if view == "dining": F += basket(82, T); B += pennants(2, 92, 41, 3, 8, PARTY)
        if view == "living_couch": B += pennants(4, 126, 27, 6, 10, PARTY)
        if view == "kitchen_stove": F += tulips(136, 116, [PINK, BUTTER, RED])
        if view == "porch": B += wreath(44, 73, GREEN, [PINK, BUTTER, LILAC], PINK)
    if day == "july4":
        if view == "porch": B += fan(42, 27, 13) + fan(143, 27, 13) + flag(96, 55 - 27, 92, 74)
        if view == "backyard":
            for x in (29, 55, 81): B += fan(x, 130, 11)
        if view == "living_couch": B += pennants(4, 126, 27, 6, 10, [RED, WHITE, BLUE])
        if view == "dining": F += pie(82, T); B += pennants(2, 92, 41, 3, 8, [RED, WHITE, BLUE])
    if day == "halloween":
        if view == "porch": B += pumpkin(60, 183, 11, 17, True) + pumpkin(27, 194, 13, 20, True) + bats([(78, 33), (111, 31), (143, 36)])
        if view == "living_couch": B += pennants(4, 126, 27, 6, 10, [ORANGE, BLACK]) + bats([(12, 52), (30, 64), (110, 54)] if not tv else [(8, 52), (14, 68), (86, 50)])
        if view == "living_radio": B += [crepe(-2, 181, 27, 6, 3, ORANGE, BLACK)] + bats([(56, 48), (84, 56), (72, 72)])
        if view == "dining": F += bowl_candy(82, T) + pumpkin(130, T, 7, 11, True); B += [crepe(-2, 94, 42, 5, 2, ORANGE, BLACK)]
    if day == "thanksgiving":
        if view == "dining": F += horn(80, T - 2) + turkey(116, T + 1); B += pennants(2, 92, 41, 3, 8, [ORANGE, GOLD, BROWN])
        if view == "porch": B += wreath(44, 73, TAN, [ORANGE, RED, GOLD], ORANGE) + pumpkin(28, 190, 9, 14) + pumpkin(64, 184, 7, 11)
        if view == "living_couch": B += pennants(4, 126, 27, 6, 10, [ORANGE, GOLD, BROWN])
    if day == "patrick" and view == "kitchen_stove":
        x0, x1 = 4, 116; s, p = deco("string", False), deco("sh", False); f = string(s, x0, x1, 27, 4)
        for i in range(6):
            x = round(x0 + (x1 - x0) * (i + .5) / 6); q = deco("s"); yy = f(x) + 2; q.d.ellipse([x - 5, yy + 3, x - 1, yy + 7], fill=GREEN[1]); q.d.ellipse([x + 1, yy + 3, x + 5, yy + 7], fill=GREEN[1]); q.d.ellipse([x - 2, yy, x + 2, yy + 4], fill=GREEN[1]); q.rect(x - 1, yy + 4, x + 1, yy + 6, GREEN[1]); q.rect(x, yy + 7, x, yy + 10, GREEN[2]); q.finish(); p.im.alpha_composite(q.im)
        B += [s, p]
    if day == "flagday" and view == "porch": B += flag(96, 28, 92, 74)
    if view == "dining" and F: F = [no_candle()] + F
    return B, F
PORCH_PUMPKINS = [(60, 183, 11, 17), (27, 194, 13, 20)]; TABLE_PUMPKIN = (131, 136, 9, 14)
# where candles burn on the table: [x, row of the wick]
FLAMES = {"valentine": [[132, 118]], "anniversary": [[103, 115], [132, 115]], "birthday": [[74, 106], [78, 105], [82, 106], [86, 105], [90, 106]]}
DAYS = ["newyear", "valentine", "birthday", "anniversary", "easter", "july4", "halloween", "thanksgiving", "patrick", "flagday"]
VIEWS_ALL = ["kitchen_stove", "kitchen_sink", "dining", "living_couch", "living_radio", "bedroom_dresser", "porch", "backyard"]


def flatten(ps):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    for p in ps: p.finish(); im.alpha_composite(p.im)
    return im


# ---- the keepsake case (22 Dec): a little wooden wall case in the sewing room, one compartment for each big day.
# Each keepsake is drawn by hand, one letter per pixel; "#" is the outline.  KEEPS order = the compartments, left to right, top to bottom.
CASE = (68, 29); CELL_W, CELL_H = 11, 12
KEEP_ART = {
    "newyear": ({"#": INK, "y": GOLD[0], "g": GOLD[1], "G": GOLD[2], "t": TAN[0], "T": TAN[1], "D": TAN[2]}, [
        "  #####  ", " #ygggG# ", "#ytTTTTG#", "#tTTDTTD#", " #tTTTD# ", " #gygyG# ", "  #tTD#  ", "  #tTD#  ", "  #tTD#  ", "  #####  "]),
    "valentine": ({"#": INK, "w": WHITE[0], "W": WHITE[2], "r": RED[1], "R": RED[2], "p": PINK[0]}, [
        " ### ### ", "#www#www#", "#wrrwrrw#", "#wprrrrw#", "#wrrrrRw#", " #wrrRw# ", "  #wRw#  ", "   #w#   ", "    #    "]),
    "easter": ({"#": INK, "p": PINK[0], "P": PINK[1], "D": PINK[2], "w": WHITE[0], "b": BLUE[0], "B": BLUE[1]}, [
        "  ###  ", " #pPP# ", "#pPPPD#", "#wwwww#", "#PPPPD#", "#bbbbB#", " #bbB# ", "  #B#  ", " #bbB# ", " ##### "]),
    "birthday": ({"#": INK, "p": PINK[1], "w": WHITE[0], "y": GOLD[0], "g": GOLD[1], "G": GOLD[2], "k": BROWN[2]}, [
        "    k     ", "   ###    ", "   #w#    ", "   #p#    ", "   #w#    ", "   #p#### ", " ###w##g# ", "#yggggg## ", " #ggggG#  ", "  #####   "]),
    "july4": ({"#": INK, "r": RED[1], "w": WHITE[0], "b": BLUE[1], "k": BROWN[1], "t": TAN[1], "T": TAN[2], "l": BLUE[0]}, [
        " #########", " kbwbrrrr#", " kwbwwwww#", " kbwbrrrr#", " kwwwwwww#", " krrrrrrr#", " k########", "#k###     ", "#tttT#    ", "#llll#    ", "######    "]),
    "halloween": ({"#": INK, "o": ORANGE[0], "O": ORANGE[1], "D": ORANGE[2], "k": INK, "g": GREEN[2], "y": GOLD[0]}, [
        "    #    ", "   #g#   ", " ###g### ", "#oOODOOD#", "#okOOOkD#", "#OOOOOOD#", "#OkOkOkD#", "#OOkOkOD#", " #OODOD# ", "  #####  "]),
    "anniversary": ({"#": INK, "h": BROWN[1], "s": (246, 206, 178), "k": BLACK[1], "w": WHITE[0], "W": WHITE[2], "v": PINK[0], "r": RED[1]}, [
        "  ## ##  ", " #kk#ww# ", " #ss#sw# ", " #kw#sww#", " #kkrwww#", " #kk#www#", " #kk#wwW#", " #kkwwwW#", "##########"[:9], "#wwwwwwW#", "#########"]),
    "thanksgiving": ({"#": INK, "w": WHITE[1], "W": WHITE[2], "o": ORANGE[1], "O": ORANGE[2]}, [
        "   ###   ", " ###w### ", "#oo#O#oo#", " ##oOo## ", "  #www#  ", " #ww#wW# ", " #w# #W# ", "#ww# #wW#", "#w#   #W#", "#w#   #W#", " #     # "]),
    "christmas": ({"#": INK, "g": GOLD[1], "r": RED[0], "R": RED[1], "D": RED[2], "w": WHITE[0]}, [
        "   ###   ", "   #g#   ", "  #####  ", " #rrRRD# ", "#rwRRRRD#", "#wwwwwww#", "#RRRRRRD#", "#RRRRRDD#", " #RRRDD# ", "  #####  "]),
}
KEEPS = ["newyear", "valentine", "easter", "birthday", "july4", "halloween", "anniversary", "thanksgiving", "christmas"]


def keep_cell(i): return CASE[0] + 2 + (i % 3) * (CELL_W + 1), CASE[1] + 2 + (i // 3) * (CELL_H + 2)


def keep_case():
    """the empty case: a frame of dark wood, cream paper at the back, two shelves"""
    wd = ramp((150, 98, 64)); back = ramp((244, 232, 206)); x0, y0 = CASE; w, h = 3 * CELL_W + 2 + 4, 3 * CELL_H + 4 + 4; p = deco("case", False)
    p.rect(x0, y0, x0 + w - 1, y0 + h - 1, INK); p.rect(x0 + 1, y0 + 1, x0 + w - 2, y0 + h - 2, wd[1]); p.rect(x0 + 1, y0 + 1, x0 + w - 2, y0 + 1, wd[0])
    for i in range(9):
        x, y = keep_cell(i); p.rect(x, y, x + CELL_W - 1, y + CELL_H - 1, back[1]); p.rect(x, y, x + CELL_W - 1, y, back[3]); p.rect(x, y, x, y + CELL_H - 1, back[2])
        if i < 6: p.rect(x, y + CELL_H, x + CELL_W - 1, y + CELL_H, wd[0]); p.rect(x, y + CELL_H + 1, x + CELL_W - 1, y + CELL_H + 1, wd[2])
    return p


def keepsake(k):
    """one keepsake standing on the floor of its compartment"""
    cols, rows = KEEP_ART[k]; i = KEEPS.index(k); x, y = keep_cell(i); w = max(len(r) for r in rows); assert w <= CELL_W and len(rows) <= CELL_H, (k, w, len(rows))
    p = deco("k_" + k, False); blob(p, rows, x + (CELL_W - w + 1) // 2, y + CELL_H - len(rows), cols); return p
