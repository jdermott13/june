"""The rest of the house (June Enhanced, Dec 2026). Adds views to rooms.py: import this after rooms.
Bathroom: built-in tub with shower on the left, pedestal sink + medicine cabinet, toilet, small high window."""
import rooms as R
from rooms import Piece, legs, COMMON, ramp, face, topstrip, INK, W, TOP, WALL_Y, BOT, DOC
import numpy as np

TUB_H = 40      # rim above its floor line (~16 in, a touch lower than a seat)
SINK_H = 58     # like the counters

R.COLORWAYS["bathroom"] = {
    "A": dict(wall=ramp((250, 240, 232)), tile=ramp((240, 178, 188)), trim=ramp((150, 62, 84)), fix=ramp((246, 204, 208)),
              floor1=ramp((246, 240, 232)), floor2=ramp((226, 150, 164)), curtain=ramp((250, 248, 242)),
              motif=ramp((226, 120, 140)), towel=ramp((168, 214, 196)), mat=ramp((168, 214, 196))),
    "B": dict(wall=ramp((250, 244, 226)), tile=ramp((168, 214, 196)), trim=ramp((64, 60, 66)), fix=ramp((250, 248, 242)),
              floor1=ramp((246, 244, 236)), floor2=ramp((64, 60, 66)), curtain=ramp((250, 248, 242)),
              motif=ramp((236, 150, 160)), towel=ramp((240, 176, 184)), mat=ramp((240, 176, 184))),
    "C": dict(wall=ramp((206, 200, 230)), tile=ramp((250, 248, 242)), trim=ramp((140, 122, 180)), fix=ramp((250, 248, 242)),
              floor1=ramp((246, 244, 236)), floor2=ramp((170, 154, 206)), curtain=ramp((250, 244, 226)),
              motif=ramp((170, 154, 206)), towel=ramp((250, 226, 150)), mat=ramp((250, 226, 150))),
}


def tiles(p, x0, x1, y0, y1, t, s=7):
    """square wall tiles: a light face, a darker joint, a lit top-left corner now and then"""
    p.rect(x0, y0, x1, y1, t[1])
    for y in range(y1 - s + 1, y0 - 1, -s):
        p.rect(x0, y, x1, y, t[2])
    for x in range(x0 + (s - 1), x1 + 1, s):
        p.rect(x, y0, x, y1, t[2])
    for j, y in enumerate(range(y1 - s + 1, y0 - 1, -s)):
        for i, x in enumerate(range(x0, x1 - 2, s)):
            if (i * 5 + j * 3) % 11 == 0:
                p.rect(x + 1, y + 2, x + 2, y + 2, t[0])


def bath_wall(S, C, surround):
    p = Piece("wall", "wall", outline=False)
    r, t, k = C["wall"], C["tile"], C["trim"]
    p.rect(0, TOP, W - 1, WALL_Y - 1, r[1])
    tiles(p, surround + 1, W - 1, 104, WALL_Y - 1, t)
    p.rect(surround + 1, 100, W - 1, 103, k[1]); p.rect(surround + 1, 100, W - 1, 100, k[0]); p.rect(surround + 1, 103, W - 1, 103, k[3])
    tiles(p, 0, surround, TOP + 4, WALL_Y - 1, t)                       # tiled to the ceiling round the tub
    p.rect(surround - 3, TOP + 4, surround, WALL_Y - 1, k[1])
    p.rect(surround - 3, TOP + 4, surround - 3, WALL_Y - 1, k[0]); p.rect(surround, TOP + 4, surround, WALL_Y - 1, k[3])
    p.rect(0, TOP, W - 1, TOP + 2, COMMON["white"][1]); p.rect(0, TOP + 3, W - 1, TOP + 3, r[3])
    p.rect(surround + 1, WALL_Y - 5, W - 1, WALL_Y - 1, k[1]); p.rect(surround + 1, WALL_Y - 5, W - 1, WALL_Y - 5, k[0])
    if S:
        p.rect(surround + 1, TOP + 4, W - 1, TOP + 4, r[2])
        p.rect(surround + 1, 104, W - 1, 104, t[3])                     # shadow under the trim
    return p


def bath_floor(S, C):
    """little white tiles with a coloured diamond at every other corner"""
    p = Piece("floor", "floor", outline=False)
    a, b = C["floor1"], C["floor2"]
    p.rect(0, WALL_Y, W - 1, BOT, a[1])
    for j, y in enumerate(range(WALL_Y + 5, BOT + 1, 8)):
        p.rect(0, y, W - 1, y, a[2])
        for x in range(3 + (8 if j % 2 else 0), W + 4, 16):          # (seen from a low angle, so wider than tall)
            p.rect(x - 1, y - 1, x + 1, y + 1, b[1]); p.rect(x - 2, y, x + 2, y, b[1])
            p.px(x, y - 1, b[0])
    for x in range(3, W, 8):
        for y in range(WALL_Y, BOT + 1):
            if (p.im.getpixel((x, y))[:3]) == a[1]:
                p.px(x, y, a[2])
    if S:
        p.rect(0, WALL_Y, W - 1, WALL_Y + 1, a[2])
    return p


def shower_pipe(cx, y, S):
    p = Piece("shower", "walldeco")
    c = COMMON["chrome"]
    p.rect(cx - 1, y, cx + 1, 132, c[1])                                # riser
    p.rect(cx - 12, y, cx + 1, y + 2, c[1])                             # arm
    p.d.polygon([(cx - 13, y + 3), (cx - 10, y + 3), (cx - 6, y + 9), (cx - 17, y + 9)], fill=c[1])
    p.rect(cx - 17, y + 10, cx - 6, y + 11, c[2])
    for x in (cx - 8, cx + 8):                                          # hot and cold
        p.d.ellipse([x - 3, 115, x + 3, 121], fill=c[1]); p.lines.append(([(x, 118), (x, 118)], c[3]))
    p.rect(cx - 8, 117, cx + 8, 119, c[1])
    p.rect(cx - 3, 128, cx + 3, 133, c[1])                              # tub spout
    return p


def soap_dish(x, y, S, C):
    p = Piece("soap", "walldeco")
    p.rect(x, y, x + 13, y + 4, C["fix"][1])
    p.rect(x + 3, y - 3, x + 10, y, COMMON["pink"][0])
    return p


def tub(x0, x1, front, S, C):
    """built-in tub, long side to you: rolled rim, the inside seen from just above, a stepped apron"""
    f = C["fix"]
    p = Piece("tub", "furniture", front=front, depth=22, x=(x0, x1), height=TUB_H, surface="tub")
    yt = front - TUB_H
    p.d.rounded_rectangle([x0, yt - 22, x1, yt + 5], 4, fill=f[1])
    p.rect(x0, yt + 2, x1, front, f[1])
    p.d.rounded_rectangle([x0 + 6, yt - 18, x1 - 6, yt - 3], 6, fill=f[3])       # the hollow
    p.d.rounded_rectangle([x0 + 8, yt - 15, x1 - 8, yt - 3], 5, fill=f[2])
    if S:
        p.rect(x0 + 2, yt - 1, x1 - 2, yt, f[0])                                  # light on the rolled rim
        p.rect(x0 + 1, yt + 5, x1 - 1, yt + 6, f[2])                             # shadow under it
        p.rect(x0 + 1, front - 3, x1 - 1, front, f[2])
    q = [(x0 + 7, yt + 13), (x1 - 7, yt + 13), (x1 - 7, front - 8), (x0 + 7, front - 8), (x0 + 7, yt + 13)]
    p.line(q, f[2], after=True); p.line([q[0], q[1]], f[3], after=True); p.line([q[2], q[3]], f[0], after=True)
    p.line([(x0 + 1, yt + 5), (x1 - 1, yt + 5)], f[3], after=True)
    return p


def shower_curtain(x0, x1, rail_x1, y0, y1, S, C):
    """drawn back to one side, hanging outside the tub, on a chrome rail"""
    c, m = C["curtain"], C["motif"]
    p = Piece("shower_curtain", "furniture", front=y1, depth=1, x=(x0, x1))
    p.rect(0, y0, rail_x1, y0 + 2, COMMON["chrome"][1])
    p.d.polygon([(x0 + 1, y0 + 5), (x1 - 2, y0 + 5), (x1 + 3, y1), (x0, y1)], fill=c[1])
    for i, x in enumerate(range(x0 + 4, x1 - 4, 5)):
        p.lines.append(([(x, y0 + 7), (x + i, y1 - 1)], c[2]))
        if i % 2:
            p.lines.append(([(x + 1, y0 + 12), (x + 1 + i, y1 - 1)], c[3]))
        p.rect(x - 1, y0 - 2, x, y0 + 5, COMMON["chrome"][2])
    for j, y in enumerate(range(y0 + 14, y1 - 6, 13)):                              # little flowers, in the drawn-back folds
        for x in range(x0 + 6 + (5 if j % 2 else 0), x1 - 3, 10):
            for d in ((0, -1), (-1, 0), (1, 0), (0, 1)):
                p.lines.append(([(x + d[0], y + d[1])] * 2, m[1]))
            p.lines.append(([(x, y)] * 2, COMMON["brass"][1]))
    p.lines.append(([(x0 + 1, y1 - 3), (x1 + 2, y1 - 3)], m[1]))
    return p


def medicine_cabinet(x0, x1, y0, y1, S, C):
    p = Piece("mirror", "walldeco")
    c, g = COMMON["chrome"], COMMON["glass"]
    p.d.rounded_rectangle([x0, y0, x1, y1], 3, fill=c[0])
    p.rect(x0 + 3, y0 + 3, x1 - 3, y1 - 3, g[1])
    if S:
        for i in (0, 1, 2, 6):
            p.line([(x0 + 6 + i, y1 - 12), (x0 + 16 + i, y0 + 6)], g[0])
        p.rect(x0 + 3, y1 - 4, x1 - 3, y1 - 3, g[2])
    p.rect(x1 - 2, (y0 + y1) // 2 - 2, x1 - 1, (y0 + y1) // 2 + 2, c[2])
    return p


def bath_light(cx, y, S):
    p = Piece("sconce", "walldeco")
    p.rect(cx - 13, y + 7, cx + 13, y + 9, COMMON["chrome"][1])
    p.d.rounded_rectangle([cx - 11, y, cx + 11, y + 7], 3, fill=COMMON["lamp"][1])
    return p


def pedestal_sink(cx, front, S, C):
    f, c = C["fix"], COMMON["chrome"]
    p = Piece("sink", "furniture", front=front, depth=12, x=(cx - 20, cx + 20), height=SINK_H, surface="sink")
    yt = front - SINK_H
    p.d.polygon([(cx - 7, yt + 10), (cx + 7, yt + 10), (cx + 5, front - 6), (cx - 5, front - 6)], fill=f[1])      # pedestal
    p.rect(cx - 10, front - 5, cx + 10, front, f[1])
    if S:
        p.rect(cx + 2, yt + 14, cx + 4, front - 7, f[2]); p.rect(cx - 9, front - 2, cx + 9, front, f[2])
    p.d.polygon([(cx - 20, yt), (cx + 20, yt), (cx + 13, yt + 13), (cx - 13, yt + 13)], fill=f[1])                # bowl
    if S:
        p.d.polygon([(cx - 16, yt + 8), (cx + 16, yt + 8), (cx + 13, yt + 13), (cx - 13, yt + 13)], fill=f[2])
    p.d.rounded_rectangle([cx - 21, yt - 12, cx + 21, yt + 3], 3, fill=f[0] if S else f[1])                       # top
    p.d.ellipse([cx - 14, yt - 8, cx + 14, yt], fill=f[3]); p.d.ellipse([cx - 12, yt - 6, cx + 12, yt], fill=f[2])
    p.rect(cx - 1, yt - 13, cx + 1, yt - 6, c[2]); p.rect(cx - 9, yt - 12, cx - 6, yt - 9, c[1]); p.rect(cx + 6, yt - 12, cx + 9, yt - 9, c[1])
    p.line([(cx - 19, yt + 3), (cx + 19, yt + 3)], f[3], after=True)
    # tumbler with two toothbrushes
    p.rect(cx + 14, yt - 17, cx + 18, yt - 10, COMMON["glass"][1])
    p.rect(cx + 14, yt - 21, cx + 14, yt - 17, COMMON["red"][1]); p.rect(cx + 18, yt - 22, cx + 18, yt - 17, COMMON["leaf"][1])
    return p


def toilet(cx, front, S, C):
    f = C["fix"]
    p = Piece("toilet", "furniture", front=front, depth=14, x=(cx - 13, cx + 13), height=36)
    yt = front - 34                                                                # the seat
    p.d.rounded_rectangle([cx - 14, yt - 30, cx + 14, yt], 2, fill=f[1])            # tank
    p.d.rounded_rectangle([cx - 16, yt - 34, cx + 16, yt - 29], 2, fill=f[0] if S else f[1])
    p.d.polygon([(cx - 13, yt), (cx + 13, yt), (cx + 10, yt + 11), (cx + 6, yt + 18), (cx - 6, yt + 18), (cx - 10, yt + 11)], fill=f[1])
    p.d.polygon([(cx - 6, yt + 16), (cx + 6, yt + 16), (cx + 9, front), (cx - 9, front)], fill=f[1])
    if S:
        p.rect(cx + 10, yt - 27, cx + 12, yt - 9, f[2])
        p.d.polygon([(cx + 4, yt + 6), (cx + 11, yt + 6), (cx + 6, yt + 17), (cx + 3, yt + 17)], fill=f[2])
        p.rect(cx + 3, yt + 18, cx + 5, front - 1, f[2]); p.rect(cx - 8, front - 2, cx + 8, front, f[2])
    p.d.ellipse([cx - 14, yt - 9, cx + 14, yt + 4], fill=INK)                       # lid, closed
    p.d.ellipse([cx - 13, yt - 8, cx + 13, yt + 2], fill=f[1])
    p.d.ellipse([cx - 9, yt - 6, cx + 7, yt - 1], fill=f[0] if S else f[1])
    p.line([(cx - 13, yt - 28), (cx + 13, yt - 28)], f[3], after=True)
    p.line([(cx - 10, yt - 23), (cx - 6, yt - 23)], COMMON["chrome"][3], after=True)
    p.line([(cx - 10, yt - 22), (cx - 6, yt - 22)], COMMON["chrome"][1], after=True)
    return p


def towel_bar(x0, x1, y, S, C):
    p = Piece("towels", "walldeco")
    t = C["towel"]
    p.rect(x0, y, x1, y + 1, COMMON["chrome"][1])
    p.rect(x0 + 2, y - 1, x1 - 2, y + 26, t[1])
    if S:
        p.rect(x0 + 2, y, x1 - 2, y, t[0]); p.rect(x1 - 5, y + 2, x1 - 3, y + 25, t[2])
    p.rect(x0 + 2, y + 20, x1 - 2, y + 21, COMMON["white"][1])
    return p


def bathroom(cw="A", S=True):
    C = R.COLORWAYS["bathroom"][cw]
    win = Piece("window", "walldeco")
    R.window(win, 148, 46, 174, 78, S, COMMON["white"])
    ps = [bath_wall(S, C, 95), bath_floor(S, C),
          shower_pipe(74, 62, S), soap_dish(40, 108, S, C),
          win, bath_light(121, 40, S), medicine_cabinet(105, 137, 54, 98, S, C),
          tub(-2, 94, 196, S, C),
          pedestal_sink(121, 184, S, C), toilet(162, 186, S, C),
          R.rug("mat", 24, 84, 206, 222, C["mat"], COMMON["cream"], S)]
    ps.append(shower_curtain(-2, 24, 95, 40, 197, S, C))       # reaches nearly to the floor, just outside the tub
    spots = {"stand": dict(view="front", pose="stand_B", x=108, feet=R.FRONT_FEET),
             "bathmirror": dict(view="back", pose="stand_A", x=121, feet=190)}
    return ps, spots


R.VIEWS["bathroom"] = ("Bathroom", "bathroom", bathroom)


# ------------------------------------------------------------------ study and sewing room
R.COLORWAYS["study"] = {
    "A": dict(wall=ramp((204, 218, 190)), motif=ramp((240, 244, 226)), floor=ramp((170, 116, 80)), wood=ramp((150, 98, 66)),
              drape=ramp((232, 150, 128)), seat=ramp((232, 150, 128)), rug=ramp((232, 150, 128)), form=ramp((236, 220, 196)),
              cloth=ramp((150, 190, 224)), steel=ramp((120, 134, 140))),
}


def desk(x0, x1, front, S, C):
    """his writing desk: a drawer pedestal each side of the knee hole; typewriter, papers and a lamp on top"""
    wd, br = C["wood"], COMMON["brass"]
    p = Piece("desk", "furniture", front=front, depth=12, x=(x0, x1), height=60)
    yt = front - 60
    topstrip(p, x0, x1, yt, 11, wd, S)
    p.rect(x0, yt + 1, x1, yt + 4, wd[1])
    p.rect(x0 + 24, yt + 5, x1 - 24, front - 8, wd[3])                                # knee hole
    for a, b in ((x0 + 1, x0 + 23), (x1 - 23, x1 - 1)):
        face(p, a, yt + 5, b, front - 4, wd, S)
        for k in range(3):
            y = yt + 7 + k * 16
            p.line([(a + 2, y), (b - 2, y), (b - 2, y + 13), (a + 2, y + 13), (a + 2, y)], wd[3], after=True)
            p.rect((a + b) // 2 - 2, y + 6, (a + b) // 2 + 2, y + 7, br[1])
        legs(p, (a, b - 3), front - 4, front, wd, w=4)
    p.line([(x0 + 1, yt + 1), (x1 - 1, yt + 1)], wd[3], after=True)
    cx = x0 + 37                                                                       # typewriter
    st = C["steel"]
    p.rect(cx - 8, yt - 23, cx + 8, yt - 13, COMMON["white"][1])                      # the sheet in it
    for y, w in ((yt - 21, 10), (yt - 19, 12), (yt - 17, 7)):
        p.lines.append(([(cx - 6, y), (cx - 6 + w, y)], st[1]))
    p.rect(cx - 13, yt - 14, cx + 13, yt - 12, COMMON["black"][1])
    p.d.polygon([(cx - 11, yt - 12), (cx + 11, yt - 12), (cx + 13, yt - 2), (cx - 13, yt - 2)], fill=st[1])
    for j in range(2):
        for x in range(cx - 9, cx + 10, 3):
            p.lines.append(([(x + j, yt - 7 + j * 3)] * 2, COMMON["white"][1]))
    lx = x0 + 11                                                                       # desk lamp
    p.d.ellipse([lx - 6, yt - 6, lx + 6, yt - 2], fill=br[1]); p.rect(lx - 1, yt - 22, lx + 1, yt - 4, br[1])
    p.d.polygon([(lx - 10, yt - 20), (lx + 10, yt - 20), (lx + 6, yt - 32), (lx - 6, yt - 32)], fill=COMMON["lamp"][1])
    p.rect(x1 - 17, yt - 6, x1 - 4, yt - 3, COMMON["cream"][1]); p.rect(x1 - 16, yt - 9, x1 - 5, yt - 6, COMMON["red"][2])   # ledger
    return p


def keepsake_shelf(x0, x1, y, S, C):
    """a wall shelf: his books, a photo of the two of them, and June's keepsake box (your letters)"""
    p = Piece("shelf", "walldeco")
    wd = C["wood"]
    p.rect(x0, y, x1, y + 3, wd[1]); p.rect(x0, y, x1, y, wd[0])
    for x in (x0 + 6, x1 - 8):
        p.rect(x, y + 3, x + 2, y + 8, wd[2])
    cols = [COMMON["red"], C["steel"], COMMON["brass"], COMMON["leaf"], COMMON["cream"], C["cloth"]]
    x = x0 + 2
    for i in range(6):
        w, h = 3 + (i * 7) % 3, 14 + (i * 5) % 6
        p.rect(x, y - h, x + w - 1, y - 1, cols[i][1]); p.lines.append(([(x + w, y - h + 2), (x + w, y - 2)], INK)); x += w + 1
    bx = x1 - 21                                                                       # the keepsake box
    pk = COMMON["pink"]
    p.rect(bx, y - 11, bx + 19, y - 1, pk[1]); p.rect(bx - 1, y - 13, bx + 20, y - 9, pk[0])
    p.lines.append(([(bx, y - 8), (bx + 19, y - 8)], pk[3]))
    p.lines.append(([(bx + 9, y - 12), (bx + 9, y - 2)], COMMON["red"][1])); p.lines.append(([(bx + 10, y - 12), (bx + 10, y - 2)], COMMON["red"][1]))
    return p


def dress_form(cx, front, S, C):
    f, br = C["form"], C["wood"]
    p = Piece("dress_form", "furniture", front=front, depth=6, x=(cx - 9, cx + 9), height=104)
    t = front - 106
    p.rect(cx - 1, front - 42, cx + 1, front - 5, br[1])
    p.d.polygon([(cx - 1, front - 8), (cx + 1, front - 8), (cx + 9, front), (cx - 9, front)], fill=br[1])
    p.d.polygon([(cx - 3, t + 4), (cx + 3, t + 4), (cx + 11, t + 10), (cx + 11, t + 24), (cx + 7, t + 36), (cx + 13, t + 50), (cx + 13, t + 58), (cx - 13, t + 58), (cx - 13, t + 50), (cx - 7, t + 36), (cx - 11, t + 24), (cx - 11, t + 10)], fill=f[1])
    p.rect(cx - 3, t, cx + 3, t + 5, br[1])
    if S:
        p.rect(cx + 6, t + 12, cx + 8, t + 28, f[2]); p.rect(cx + 8, t + 48, cx + 10, t + 56, f[2])
    c = C["cloth"]                                                                     # a skirt being pinned
    p.d.polygon([(cx - 8, t + 36), (cx + 8, t + 36), (cx + 17, t + 78), (cx - 17, t + 78)], fill=c[1])
    p.rect(cx - 8, t + 35, cx + 8, t + 38, c[0])
    for a, b in ((-4, -9), (0, 0), (4, 9)):
        p.lines.append(([(cx + a, t + 41), (cx + b, t + 76)], c[2]))
    p.lines.append(([(cx, t + 8), (cx, t + 33)], f[2]))
    return p


def sewing_table(x0, x1, front, S, C):
    """her sewing machine on its own table; June sits behind it, facing you"""
    wd, bk, br = C["wood"], COMMON["black"], COMMON["brass"]
    p = Piece("table", "furniture", front=front, depth=14, x=(x0, x1), height=64, surface="table", open_under=True)
    yt = front - 64
    topstrip(p, x0, x1, yt, 13, wd, S)
    face(p, x0, yt + 1, x1, yt + 13, wd, S, ao=0)
    p.line([((x0 + x1) // 2 - 12, yt + 4), ((x0 + x1) // 2 + 12, yt + 4), ((x0 + x1) // 2 + 12, yt + 11), ((x0 + x1) // 2 - 12, yt + 11), ((x0 + x1) // 2 - 12, yt + 4)], wd[3], after=True)
    p.rect((x0 + x1) // 2 - 1, yt + 7, (x0 + x1) // 2 + 1, yt + 8, br[1])
    p.line([(x0 + 1, yt + 1), (x1 - 1, yt + 1)], wd[3], after=True)
    legs(p, (x0 + 3, x1 - 6), yt + 14, front, wd, w=4)
    # (the machine is its own piece: it runs while she sews)
    p.d.ellipse([x1 - 11, yt - 9, x1 - 3, yt - 3], fill=COMMON["red"][1]); p.rect(x1 - 8, yt - 11, x1 - 7, yt - 9, COMMON["leaf"][2])
    return p


def sewing_machine(x0, front, S, C, f=0):
    """the machine as you see it from across the table: wheel and pillar on your left (her right), the needle in front of
    her; f = 0..3, the wheel's turn and the needle's height"""
    bk, br, ch = COMMON["black"], COMMON["brass"], COMMON["chrome"]
    p = Piece("machine", "furniture", front=front, depth=8, x=(x0, x0 + 38), height=90)
    yt = front - 64; mx = x0 + 5
    p.rect(mx, yt - 5, mx + 32, yt - 2, bk[1])                                          # base
    p.rect(mx + 2, yt - 21, mx + 8, yt - 5, bk[1])                                      # pillar
    p.d.rounded_rectangle([mx + 1, yt - 25, mx + 30, yt - 18], 3, fill=bk[1])          # arm
    p.rect(mx + 24, yt - 22, mx + 30, yt - 12, bk[1])                                   # head
    p.d.ellipse([mx - 5, yt - 24, mx + 1, yt - 14], fill=ch[1])                         # wheel
    c = (mx - 2, yt - 19)
    p.lines.append(([(c[0], c[1] - 4), (c[0], c[1] + 4)] if f == 0 else [(c[0] - 1, c[1] - 3), (c[0] + 1, c[1] + 3)] if f == 1 else [(c[0] - 2, c[1]), (c[0] + 2, c[1])] if f == 2 else [(c[0] + 1, c[1] - 3), (c[0] - 1, c[1] + 3)], ch[3]))
    n = (0, 2, 3, 1)[f]
    p.lines.append(([(mx + 27, yt - 11), (mx + 27, yt - 9 + n)], ch[1]))                 # needle
    p.lines.append(([(mx + 25, yt - 5), (mx + 29, yt - 5)], ch[1]))                      # foot plate
    p.lines.append(([(mx + 10, yt - 22), (mx + 21, yt - 22)], br[1])); p.lines.append(([(mx + 3, yt - 3), (mx + 28, yt - 3)], br[1]))
    p.rect(mx + 14, yt - 30, mx + 17, yt - 26, COMMON["red"][1])                        # spool, its thread to the needle
    p.lines.append(([(mx + 18, yt - 27), (mx + 27, yt - 24 + n // 2)], COMMON["red"][1]))
    return p


CLOTH = ramp((126, 160, 188))
def sewing_drape(x0, x1, front, S, f=0):
    """what she's sewing, down over the table's front edge (striped along its length); f = 0..3 as the hem sways"""
    p = Piece("drape", "furniture", front=front, depth=2, x=(x0, x1), height=64)
    yt = front - 64; h = (0, 1, 2, 1)[f]
    p.d.polygon([(x0, yt - 9), (x1, yt - 9), (x1, yt), (x1 + 1, yt + 17 + h), (x0 + (x1 - x0) // 2, yt + 19 + (h + 1) // 2), (x0 - 1, yt + 16 + h), (x0, yt)], fill=CLOTH[1])
    for x in range(x0 + 4, x1, 6):
        p.lines.append(([(x, yt - 8), (x, yt + 15 + h)], CLOTH[2])); p.lines.append(([(x + 1, yt - 8), (x + 1, yt + 15 + h)], CLOTH[0]))
    return p


def study(cw="A", S=True):
    C = R.COLORWAYS["study"][cw]
    win = Piece("window", "walldeco"); R.window(win, 120, 44, 156, 100, S, COMMON["white"])
    feet = 196
    ps = [R.wall_piece(C["wall"], "dots", S, motif=C["motif"]), R.floor_piece("boards", S, C["floor"]),
          R.rug("rug", 18, 162, 200, 232, C["rug"], COMMON["cream"], S),
          win, R.drapes(120, 156, 38, 112, S, C["drape"]),
          keepsake_shelf(5, 65, 72, S, C),
          desk(3, 73, 183, S, C), dress_form(90, 181, S, C),
          R.chair_dining("chair", 142, feet - 4, S, C), sewing_table(102, 176, feet + 10, S, C),
          sewing_drape(122, 160, feet + 10, S), sewing_machine(102, feet + 10, S, C)]
    spots = {"sit": dict(view="front", pose="sit_A", x=142, feet=feet, uses="chair", behind="table"),
             "stand": dict(view="front", pose="stand_B", x=74, feet=R.FRONT_FEET),
             "shelf": dict(view="back", pose="stand_A", x=54, feet=189)}
    return ps, spots


# ------------------------------------------------------------------ front porch
R.COLORWAYS["porch"] = {
    "A": dict(wall=ramp((244, 240, 228)), ceil=ramp((190, 222, 226)), door=ramp((206, 84, 80)), shut=ramp((90, 164, 164)),
              floor=ramp((164, 172, 180)), wood=ramp((248, 246, 240)), grass=ramp((138, 186, 112)), path=ramp((214, 206, 194)),
              seat=ramp((168, 214, 196))),
}


def porch_wall(S, C):
    """clapboard siding under a painted porch ceiling"""
    p = Piece("wall", "wall", outline=False)
    r, c = C["wall"], C["ceil"]
    p.rect(0, TOP, W - 1, WALL_Y - 1, r[1])
    for y in range(38, WALL_Y, 8):
        p.rect(0, y, W - 1, y, r[3] if not S else r[2])
        if S:
            p.rect(0, y + 1, W - 1, y + 1, r[0])
    p.rect(0, TOP, W - 1, 31, c[1])
    for x in range(8, W, 14):
        p.rect(x, TOP, x, 31, c[2])
    p.rect(0, 31, W - 1, 34, COMMON["white"][1]); p.rect(0, 34, W - 1, 34, r[3])
    if S:
        p.rect(0, 35, W - 1, 36, r[2]); p.rect(0, WALL_Y - 3, W - 1, WALL_Y - 1, r[2])
    return p


def porch_floor(S, C):
    """painted boards out to the edge, then the first step down to the garden path"""
    f = R.floor_piece("boards", S, C["floor"])
    g, k, w = C["grass"], C["path"], COMMON["white"]
    f.rect(0, 224, W - 1, BOT, g[1])
    for i, x in enumerate(range(3, W, 7)):
        f.rect(x, 230 + (i * 5) % 5, x, 232 + (i * 5) % 3, g[2])
    f.rect(0, 224, W - 1, 229, w[1]); f.rect(0, 224, W - 1, 224, w[0]); f.rect(0, 229, W - 1, 229, w[3])
    f.rect(48, 225, 132, BOT, C["floor"][1]); f.rect(48, 225, 132, 226, C["floor"][3])                   # step
    f.rect(48, 232, 132, BOT, w[1]); f.rect(48, 232, 132, 232, w[3])
    f.rect(47, 225, 47, BOT, INK); f.rect(133, 225, 133, BOT, INK)
    return f


def front_door(x0, x1, y0, S, C):
    d, w, br = C["door"], COMMON["white"], COMMON["brass"]
    p = Piece("door", "walldeco")
    p.rect(x0 - 5, y0 - 6, x1 + 5, WALL_Y - 1, w[1])                                   # frame
    p.rect(x0, y0, x1, WALL_Y - 3, d[1])
    if S:
        p.rect(x0 + 1, y0 + 1, x0 + 1, WALL_Y - 4, d[0]); p.rect(x1 - 2, y0 + 1, x1 - 1, WALL_Y - 4, d[2])
    p.rect(x0 - 5, WALL_Y - 3, x1 + 5, WALL_Y - 1, br[2])                              # sill
    p.line([(x0 - 1, y0 - 1), (x1 + 1, y0 - 1), (x1 + 1, WALL_Y - 4)], INK, after=True); p.line([(x0 - 1, y0 - 1), (x0 - 1, WALL_Y - 4)], INK, after=True)
    m = (x0 + x1) // 2
    for a, b in ((x0 + 6, m - 2), (m + 2, x1 - 6)):                                    # two panes and two panels
        p.rect(a, y0 + 8, b, y0 + 30, COMMON["glass"][1]); p.rect(a, y0 + 8, b, y0 + 11, COMMON["glass"][0])
        p.line([(a - 1, y0 + 7), (b + 1, y0 + 7), (b + 1, y0 + 31), (a - 1, y0 + 31), (a - 1, y0 + 7)], d[3], after=True)
        p.line([(a, y0 + 76), (b, y0 + 76), (b, y0 + 118), (a, y0 + 118), (a, y0 + 76)], d[3], after=True)
        p.line([(a + 1, y0 + 119), (b + 1, y0 + 119)], d[0], after=True)
    p.rect(m - 7, y0 + 60, m + 7, y0 + 64, br[1]); p.line([(m - 5, y0 + 62), (m + 5, y0 + 62)], br[3], after=True)      # mail slot
    p.d.ellipse([x1 - 7, y0 + 66, x1 - 2, y0 + 71], fill=br[1])
    return p


def shutter_window(x0, x1, y0, y1, S, C):
    """the living room window from outside: lace curtains, shutters and a flower box"""
    w, s, l = COMMON["white"], C["shut"], COMMON["glass"]
    p = Piece("house_window", "walldeco")
    for a, b in ((x0 - 14, x0 - 4), (x1 + 4, x1 + 14)):
        p.rect(a, y0 - 2, b, y1 + 2, s[1])
        for y in range(y0 + 2, y1, 3):
            p.lines.append(([(a + 2, y), (b - 2, y)], s[2]))
    p.rect(x0 - 3, y0 - 3, x1 + 3, y1 + 3, w[1])
    p.rect(x0, y0, x1, y1, l[1]); p.rect(x0, y0, x1, y0 + 5, l[0])
    for y in range(y0, y1 + 1):                                                        # tied-back curtains
        k = max(4, 14 - (y - y0) // 4) if (y - y0) < (y1 - y0) * .65 else 5 + (y - y0) % 40 // 12
        p.rect(x0, y, x0 + k, y, w[1]); p.rect(x1 - k, y, x1, y, w[1])
    m = (x0 + x1) // 2
    p.rect(m - 1, y0, m, y1, w[0]); p.rect(x0, (y0 + y1) // 2, x1, (y0 + y1) // 2 + 1, w[0])
    p.line([(x0 - 1, y0 - 1), (x1 + 1, y0 - 1), (x1 + 1, y1 + 1), (x0 - 1, y1 + 1), (x0 - 1, y0 - 1)], w[3], after=True)
    p.rect(x0 - 6, y1 + 9, x1 + 6, y1 + 17, C["door"][1]); p.rect(x0 - 5, y1 + 10, x1 + 5, y1 + 10, C["door"][0])
    for i, x in enumerate(range(x0 - 5, x1 + 5, 4)):
        p.d.ellipse([x - 2, y1 + 3, x + 3, y1 + 9], fill=COMMON["leaf"][1 + i % 2])
        f = (COMMON["red"], COMMON["pink"], COMMON["white"])[i % 3]
        p.lines.append(([(x, y1 + 3 + i % 2), (x + 1, y1 + 3 + i % 2)], f[1])); p.lines.append(([(x, y1 + 4 + i % 2), (x + 1, y1 + 4 + i % 2)], f[2]))
    return p


def porch_lamp(cx, y, S):
    p = Piece("sconce", "walldeco")
    b, l = COMMON["black"], COMMON["lamp"]
    p.d.polygon([(cx, y - 4), (cx + 6, y + 1), (cx - 6, y + 1)], fill=b[1])
    p.rect(cx - 5, y + 2, cx + 5, y + 14, l[1]); p.rect(cx - 5, y + 14, cx + 5, y + 15, b[1])
    p.lines.append(([(cx, y + 3), (cx, y + 13)], b[1]))
    return p


def mailbox(x, y, S, C):
    p = Piece("mailbox", "walldeco")
    k = COMMON["black"]
    p.d.polygon([(x + 5, y - 5), (x + 14, y - 3), (x + 13, y + 4), (x + 4, y + 2)], fill=COMMON["white"][1])   # a letter sticking out
    p.rect(x, y, x + 17, y + 11, k[1]); p.rect(x - 1, y, x + 18, y + 3, k[0])
    p.lines.append(([(x + 4, y + 7), (x + 13, y + 7)], COMMON["brass"][1]))
    return p


def rocking_chair(cx, front, S, C):
    """white slat-back rocker; the seat is where she sits (like the armchair)"""
    w, st = C["wood"], C["seat"]
    ys = front + 4 - R.SEAT_H
    p = Piece("chair", "furniture", front=front, depth=8, x=(cx - 26, cx + 26), height=R.SEAT_H - 4, surface="seat", seat_y=ys)
    for x in range(cx - 18, cx + 17, 7):                                               # slats
        p.rect(x, ys - 56, x + 3, ys - 6, w[1])
    p.d.rounded_rectangle([cx - 22, ys - 64, cx + 22, ys - 55], 4, fill=w[1])
    for x in (cx - 22, cx + 19):
        p.rect(x, ys - 60, x + 3, ys - 4, w[1])
    p.rect(cx - 21, ys - 9, cx + 21, ys, st[0] if S else st[1]); p.rect(cx - 21, ys + 1, cx + 21, ys + 4, st[1])
    for s in (-1, 1):                                                                  # arms, legs, rockers
        a = cx + s * 24
        p.rect(a - 3, ys - 22, a + 3, ys - 19, w[1]); p.rect(a - 1, ys - 19, a + 1, front - 4, w[1])
    p.rect(cx - 22, ys + 5, cx + 22, ys + 8, w[1]); p.rect(cx - 22, ys + 18, cx + 22, ys + 20, w[1])
    p.rect(cx - 28, front - 3, cx - 19, front, w[2]); p.rect(cx + 19, front - 3, cx + 28, front, w[2])
    return p


def geranium(x, front, S, C):
    p = Piece("plant", "furniture", front=front, depth=5, x=(x - 8, x + 8), height=34)
    p.d.polygon([(x - 7, front - 13), (x + 7, front - 13), (x + 5, front), (x - 5, front)], fill=C["door"][2])
    p.rect(x - 8, front - 15, x + 8, front - 12, C["door"][1])
    for dx, dy, rr in ((-6, -20, 6), (5, -21, 6), (0, -27, 6)):
        p.d.ellipse([x + dx - rr, front + dy - rr, x + dx + rr, front + dy + rr], fill=COMMON["leaf"][1])
    for dx, dy in ((-7, -24), (-1, -31), (6, -26), (1, -22)):
        p.lines += [([(x + dx - 1, front + dy), (x + dx + 1, front + dy)], COMMON["red"][1]), ([(x + dx, front + dy - 1), (x + dx, front + dy + 1)], COMMON["red"][0])]
    return p


def porch_post(x, S):
    p = Piece("post%d" % x, "furniture", front=223, depth=4, x=(x, x + 7), height=190)
    w = COMMON["white"]
    p.rect(x, 32, x + 8, 223, w[1]); p.rect(x - 2, 32, x + 10, 38, w[1]); p.rect(x - 2, 214, x + 10, 223, w[1])
    if S:
        p.rect(x + 6, 40, x + 7, 212, w[2])
    return p


def porch(cw="A", S=True):
    C = R.COLORWAYS["porch"][cw]
    mat = R.rug("mat", 20, 68, 173, 182, COMMON["leaf"], COMMON["leaf"], S)
    ps = [porch_wall(S, C), porch_floor(S, C), mat,
          front_door(24, 64, 44, S, C), porch_lamp(80, 66, S), mailbox(74, 100, S, C),
          shutter_window(112, 150, 56, 106, S, C),
          geranium(84, 182, S, C), rocking_chair(134, 198, S, C), porch_post(-3, S), porch_post(174, S)]
    spots = {"sit": dict(view="front", pose="sit_A", x=134, feet=202, uses="chair"),
             "stand": dict(view="front", pose="stand_B", x=82, feet=218)}
    return ps, spots


# ------------------------------------------------------------------ backyard
R.COLORWAYS["backyard"] = {
    "A": dict(grass=ramp((138, 186, 112)), tree=ramp((104, 158, 104)), tree2=ramp((132, 180, 122)), chair=ramp((130, 200, 184)),
              shirt=ramp((168, 200, 232)), basket=ramp((206, 164, 104))),
}


SKY, SKY_LO, CLOUD = (188, 221, 241), (214, 234, 244), (255, 253, 247)       # (own colours: nothing casts a shadow on the sky)
R.COLORWAYS["backyard"]["A"].update(sky=(SKY,) * 4, skylo=(SKY_LO,) * 4, cloud=(CLOUD,) * 4)


def yard_sky(S, C):
    """sky, the neighbours' trees and a white picket fence"""
    p = Piece("wall", "wall", outline=False)
    w = COMMON["white"]
    p.rect(0, TOP, W - 1, WALL_Y - 1, SKY)
    for (x, y, k) in ((26, 42, 1), (104, 36, .8), (152, 58, .9)):                       # clouds
        for dx, dy, rx, ry in ((-10, 2, 8, 4), (0, -2, 10, 7), (11, 2, 9, 4)):
            p.d.ellipse([x + (dx - rx) * k, y + (dy - ry) * k, x + (dx + rx) * k, y + (dy + ry) * k], fill=CLOUD)
        p.rect(x - 17 * k, y + 5 * k, x + 19 * k, y + 6 * k, SKY_LO)
    for i, (x, y, r) in enumerate(((6, 104, 20), (34, 116, 15), (62, 110, 18), (92, 118, 14), (118, 108, 19), (146, 114, 16), (174, 102, 22))):
        t = C["tree" if i % 2 else "tree2"]
        p.d.ellipse([x - r, y - r, x + r, y + r + 8], fill=t[1])
        if S:
            p.d.ellipse([x - r + 4, y - r + 3, x + r // 4, y - 2], fill=t[0])
            for k in range(7):
                a = x - r + 5 + (k * 11) % (2 * r - 8); b = y + 1 + (k * 7) % 12
                p.rect(a, b, a + 2, b, t[2])
    p.rect(0, 122, W - 1, WALL_Y - 1, C["tree"][2])                                  # a hedge closes the gaps
    for y in (136, 156):                                                              # fence rails, then pickets
        p.rect(0, y, W - 1, y + 3, w[2])
    for x in range(-2, W, 9):
        p.d.polygon([(x, 130), (x + 3, 126), (x + 6, 130), (x + 6, WALL_Y - 1), (x, WALL_Y - 1)], fill=w[1])
        p.rect(x + 6, 130, x + 6, WALL_Y - 1, w[3]); p.rect(x, 130, x, WALL_Y - 1, w[0])
    return p


def yard_grass(S, C):
    p = Piece("floor", "floor", outline=False)
    g = C["grass"]
    p.rect(0, WALL_Y, W - 1, BOT, g[1])
    for i in range(150):
        x, y = (i * 73) % W, WALL_Y + 3 + (i * 37) % (BOT - WALL_Y - 5)
        c = g[2] if i % 3 else g[0]
        p.rect(x, y, x, y + 1, c); p.rect(x + 2, y - 1, x + 2, y + 1, c)
    if S:
        p.rect(0, WALL_Y, W - 1, WALL_Y + 2, g[2])
    for i in range(9):                                                                # daisies
        x, y = 8 + (i * 47) % 168, 178 + (i * 29) % 52
        p.rect(x - 1, y, x + 1, y, COMMON["white"][0]); p.rect(x, y - 1, x, y + 1, COMMON["white"][0]); p.px(x, y, COMMON["brass"][1])
    return p


def flower_bed(S, C):
    p = Piece("flowers", "walldeco", outline=False)
    lf = COMMON["leaf"]
    for i, x in enumerate(range(108, W, 7)):
        h = 14 + (i * 5) % 9
        p.rect(x, WALL_Y - h, x, WALL_Y - 1, lf[3]); p.rect(x - 2, WALL_Y - 6, x + 2, WALL_Y - 1, lf[2]); p.rect(x - 3, WALL_Y - 3, x + 3, WALL_Y - 1, lf[1])
        c = (COMMON["red"], COMMON["brass"], COMMON["pink"])[i % 3]
        p.rect(x - 1, WALL_Y - h - 3, x + 1, WALL_Y - h, c[1]); p.rect(x - 2, WALL_Y - h - 2, x + 2, WALL_Y - h - 1, c[1]); p.px(x, WALL_Y - h - 2, c[3])
    return p


LINE_Y = 44               # high enough that her hands are on it when she reaches up on her toes
WASH_AT = (21, 44, 66)    # where each piece hangs (its middle); she stands 13 px to the right of it, hands 10 px either side
def sag(x, xa=8, xb=101, y=LINE_Y):
    return y + int(round(3 * (1 - ((2 * x - xa - xb) / (xb - xa)) ** 2)))                # the line sags a little


def clothesline(xa, xb, front, y, S, C):
    """two T posts and the line; the wash on it is separate pieces (wash_piece), so June can hang it up and take it down"""
    st = COMMON["chrome"]
    p = Piece("clothesline", "furniture", front=front, depth=4, x=(xa, xb), height=front - y, open_under=True)
    for x in (xa, xb):
        p.rect(x - 1, y - 2, x + 2, front, st[1]); p.rect(x - 6, y - 4, x + 7, y - 1, st[1])
    p.lines.append(([(xa, y)] + [(x, sag(x)) for x in range(xa + 1, xb)] + [(xb, y)], INK))
    return p


def wash_piece(i, S, C):
    """0 = a sheet, 1 = his shirt, 2 = her apron, hanging on the line (its pegs are wash_peg: she puts them on one by one)"""
    w, L, c = COMMON["white"], sag, WASH_AT[i]
    p = Piece("wash%d" % i, "furniture", front=183, depth=2, x=(10, 100), height=140)
    if i == 0:
        a, b = c - 10, c + 11
        p.d.polygon([(a, L(a)), (b, L(b)), (b + 1, L(b) + 62), (a - 1, L(a) + 60)], fill=w[1])
        for x in (a + 5, a + 11, a + 16):
            p.lines.append(([(x, L(x) + 6), (x + 1, L(x) + 58)], w[2]))
        p.lines.append(([(a, L(a) + 54), (b, L(b) + 56)], COMMON["pink"][1]))
    elif i == 1:
        s, t = C["shirt"], L(c)                                                         # held and pegged at the shoulders
        p.rect(c - 9, t, c + 9, t + 40, s[1])
        for k in (-1, 1):
            p.d.polygon([(c + k * 8, t), (c + k * 10, t), (c + k * 13, t + 14), (c + k * 9, t + 17)], fill=s[1]); p.lines.append(([(c + k * 9, t + 7), (c + k * 9, t + 16)], s[3]))
        p.lines += [([(c, t + 5), (c, t + 38)], s[2]), ([(c - 4, t + 1), (c, t + 5), (c + 4, t + 1)], s[3]), ([(c - 3, t + 1), (c, t + 4), (c + 3, t + 1)], s[0])]
        p.lines += [([(c, t + k)] * 2, w[0]) for k in (9, 16, 23, 30)]
        p.lines.append(([(c + 3, t + 12), (c + 6, t + 12)], s[3]))                      # pocket
    else:
        pk, t = COMMON["pink"], L(c)                                                    # hung by its waistband
        p.d.polygon([(c - 9, t + 3), (c + 9, t + 3), (c + 10, t + 30), (c - 10, t + 30)], fill=pk[1]); p.rect(c - 10, t, c + 10, t + 3, w[1])
        p.rect(c - 4, t + 12, c + 4, t + 20, pk[0]); p.lines.append(([(c - 9, t + 27), (c + 9, t + 27)], w[1]))
    return p


def wash_pegs(i):
    """where this piece's two pegs go (the one by her left hand, the one by her right): the peg picture's middle and top"""
    c = WASH_AT[i]
    return [[x, sag(x) - 3] for x in (c - 7, c + 7)]


def wash_peg():
    p = Piece("peg", "furniture", front=183, depth=2, x=(10, 100), height=140, outline=False)
    p.rect(26, 40, 27, 46, COMMON["wood"][1]); p.rect(26, 43, 27, 43, COMMON["wood"][3])
    return p


def wash_basket(cx, front, S, C, heap=3):
    """the wicker basket; heap = 0..3 pieces of wash still in it"""
    b, w = C["basket"], COMMON["white"]
    p = Piece("basket", "furniture", front=front, depth=8, x=(cx - 15, cx + 15), height=20)
    if heap:
        p.d.ellipse([cx - 13, front - 21 - 3 * heap, cx + 12, front - 10], fill=w[1])
        for dx, dy in ((-5, 2), (4, 4), (-1, 6))[:heap]:
            p.lines.append(([(cx + dx - 3, front - 20 - 3 * heap + dy + 1), (cx + dx + 3, front - 20 - 3 * heap + dy)], w[2]))
    else:
        p.rect(cx - 14, front - 21, cx + 14, front - 18, b[3])                          # empty: its shaded inside
    p.d.polygon([(cx - 16, front - 18), (cx + 16, front - 18), (cx + 12, front), (cx - 12, front)], fill=b[1])
    for y in range(front - 15, front - 1, 3):
        for x in range(cx - 13 + (y % 2) * 3, cx + 12, 6):
            p.lines.append(([(x, y), (x + 2, y)], b[2]))
    p.rect(cx - 17, front - 20, cx + 17, front - 17, b[0])
    return p


def shell_chair(name, cx, front, S, r):
    """a pressed-metal lawn chair with a scalloped shell back on a bent tube frame"""
    ys = front + 4 - R.SEAT_H
    w = COMMON["white"]
    p = Piece(name, "furniture", front=front, depth=8, x=(cx - 21, cx + 21), height=R.SEAT_H - 4, surface="seat", seat_y=ys)
    for i, dx in enumerate((-13, -5, 5, 13)):
        p.d.ellipse([cx + dx - 7, ys - (50 if i in (1, 2) else 45), cx + dx + 7, ys - 30], fill=r[1])
    p.d.polygon([(cx - 20, ys - 38), (cx + 20, ys - 38), (cx + 16, ys - 5), (cx - 16, ys - 5)], fill=r[1])
    for a, b in ((-9, -5), (0, 0), (9, 5)):
        p.lines.append(([(cx + a, ys - 43), (cx + b, ys - 10)], r[2]))
    if S:
        p.lines.append(([(cx - 15, ys - 42), (cx - 11, ys - 12)], r[0]))
    p.d.rounded_rectangle([cx - 19, ys - 9, cx + 19, ys + 3], 3, fill=r[1]); p.rect(cx - 17, ys - 8, cx + 17, ys - 1, r[0])
    for s in (-1, 1):
        a = cx + s * 20
        p.rect(a - 1, ys - 21, a + 1, front - 3, w[1]); p.rect(min(a, a - s * 4) - 1, ys - 22, max(a, a - s * 4) + 1, ys - 19, w[1])
    p.rect(cx - 21, front - 3, cx + 21, front, w[1])
    return p


def backyard(cw="A", S=True):
    C = R.COLORWAYS["backyard"][cw]
    ps = [yard_sky(S, C), yard_grass(S, C), flower_bed(S, C),
          clothesline(8, 101, 182, LINE_Y, S, C), *[wash_piece(i, S, C) for i in range(3)], wash_basket(105, 200, S, C, 0),
          shell_chair("chair", 142, 202, S, C["chair"])]
    spots = {"sit": dict(view="front", pose="sit_A", x=142, feet=206, uses="chair"),
             "stand": dict(view="front", pose="stand_B", x=84, feet=R.FRONT_FEET),
             "line": dict(view="back", pose="stand_A", x=79, feet=191)}
    return ps, spots


R.VIEWS["study"] = ("Sewing room", "study", study)
R.VIEWS["porch"] = ("Front porch", "porch", porch)
R.VIEWS["backyard"] = ("Backyard", "backyard", backyard)
