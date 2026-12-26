"""June's house, Milestone 1 rooms (review v1, 7 Dec 2026).

Each room view is a flat stage set seen straight on, open on your side like a
dollhouse (no doors: June leaves toward you, off the bottom of the screen).
The floor is drawn as a band: the back wall meets the floor at WALL_Y and
rows further down are nearer to you. A piece of furniture stands on its own
floor line `front` (its lowest row) and shows a top strip `depth` rows deep.
Heights are measured up from a piece's floor line, in June's pixels.

Furniture heights come from June's LOCKED poses, measured from her sprites
(see heights()): the stove top is where her pot sits, every seat is where her
seat rests in the sitting pose, the mattress is where she lies in bed.

  scene(view, colorway="A", shaded=True) -> Scene (background pieces + spots)
  compose(scene, spot=None, sprite=None)  -> 180 x 320 RGBA room (no UI chrome)

Run from src/:  PYTHONPATH=.:../../art-pipeline/tools:../../art-pipeline/src
"""
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import binary_erosion, binary_dilation

W, H = 180, 320
TOP = 22            # under the status bar
WALL_Y = 170        # back wall meets the floor
BOT = 235           # last floor row above the dialogue box (box starts at 236)
FRONT_FEET = 226    # where she stands when she's talking to you
INK = (70, 50, 44)

# ------------------------------------------------------------------ heights from her locked poses
# (lint_rooms.py re-measures these from the sprites and fails if they drift)
SEAT_H = 43         # sit/sew (v2: thighs level, was 56): her feet row - the last row of her torso (seat rests here)
POT_H = 65          # back-view stove: her feet row - the bottom row of the pot
MATTRESS_ROW = 59   # bed/sleep: row of the turned sprite where she rests on the mattress (83 - MATTRESS)
COUNTER_H = 59      # stove/counter/sink: the pot sits 3 rows back on the top (feet 2 rows in front)
TABLE_H = 68        # dining table: about 1.6x the seat, like a real 30" table over an 18" chair
BED_H = 50          # mattress top above the bed's floor line


# ------------------------------------------------------------------ colour
def mix(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


def hexc(h):
    h = h.lstrip("#"); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def shade(c, k):
    return (int(c[0] * k), int(c[1] * k * 0.98), min(255, int(c[2] * k * 1.04)))


def ramp(base):
    """4 tones: hi, base, mid (shade), dark (lines and deep shade)"""
    base = hexc(base) if isinstance(base, str) else base
    return (mix(base, (255, 252, 240), 0.42), base, shade(base, 0.85), shade(base, 0.66))


# the design doc's 1950s pastels + a few period accents
DOC = {"mint": "#A8D6C4", "pink": "#F0B0B8", "butter": "#FAE296", "turquoise": "#5AB4B4",
       "wood": "#C49668", "cream": "#F8F0DC"}

COMMON = {
    "cream": ramp(DOC["cream"]), "enamel": ramp((240, 238, 230)), "chrome": ramp((196, 198, 204)),
    "glass": ((226, 242, 250), (190, 222, 240), (160, 198, 222), (120, 160, 190)),
    "darkwood": ramp((126, 82, 56)), "wood": ramp(DOC["wood"]), "black": ramp((64, 60, 66)),
    "brass": ramp((222, 186, 100)), "leaf": ramp((120, 170, 110)), "white": ramp((250, 248, 242)),
    "red": ramp((214, 76, 80)), "pink": ramp(DOC["pink"]), "lamp": ramp((250, 236, 190)),
}

# colorways per room (review question per room; A is the recommended default unless noted)
COLORWAYS = {
    "kitchen": {
        "A": dict(wall=ramp(DOC["mint"]), accent=ramp((214, 76, 80)), counter=ramp((214, 76, 80)),
                  floor1=ramp((240, 232, 214)), floor2=ramp((206, 92, 92)), tile=ramp((250, 248, 242)),
                  curtain=ramp((214, 76, 80)), cab=ramp((250, 248, 242))),
        "B": dict(wall=ramp(DOC["butter"]), accent=ramp(DOC["turquoise"]), counter=ramp(DOC["turquoise"]),
                  floor1=ramp((246, 244, 236)), floor2=ramp((70, 66, 74)), tile=ramp((250, 248, 242)),
                  curtain=ramp(DOC["turquoise"]), cab=ramp((250, 248, 242))),
        # round 2 (7 Dec): the person picked B but wants another wall colour than yellow
        "B_pink": dict(wall=ramp((242, 196, 202)), accent=ramp(DOC["turquoise"]), counter=ramp(DOC["turquoise"]),
                       floor1=ramp((246, 244, 236)), floor2=ramp((70, 66, 74)), tile=ramp((250, 248, 242)),
                       curtain=ramp(DOC["turquoise"]), cab=ramp((250, 248, 242))),
        "B_white": dict(wall=ramp((236, 234, 226)), accent=ramp(DOC["turquoise"]), counter=ramp(DOC["turquoise"]),
                        floor1=ramp((246, 244, 236)), floor2=ramp((70, 66, 74)), tile=ramp((172, 220, 218)),
                        curtain=ramp(DOC["turquoise"]), cab=ramp((250, 248, 242))),
        "B_aqua": dict(wall=ramp((186, 226, 226)), accent=ramp(DOC["turquoise"]), counter=ramp(DOC["turquoise"]),
                       floor1=ramp((246, 244, 236)), floor2=ramp((70, 66, 74)), tile=ramp((250, 248, 242)),
                       curtain=ramp(DOC["turquoise"]), cab=ramp((250, 248, 242))),
    },
    "dining": {
        "A": dict(wall=ramp((242, 214, 206)), motif=ramp((214, 120, 132)), leafc=ramp((140, 178, 130)),
                  wains=ramp(DOC["cream"]), wood=ramp((150, 98, 66)), floor=ramp((176, 124, 86)),
                  cloth=ramp((246, 240, 228)), drape=ramp(DOC["turquoise"]), seat=ramp(DOC["turquoise"])),
    },
    "living": {
        "A": dict(wall=ramp((240, 222, 180)), stripe=ramp((226, 204, 160)), floor=ramp((170, 116, 80)),
                  couch=ramp(DOC["turquoise"]), chair=ramp((206, 120, 128)), rug=ramp((206, 120, 128)),
                  rug2=ramp(DOC["cream"]), drape=ramp((206, 120, 128)), wood=ramp((150, 98, 66))),
        "B": dict(wall=ramp((240, 208, 210)), stripe=ramp((230, 192, 196)), floor=ramp((170, 116, 80)),
                  couch=ramp((140, 196, 170)), chair=ramp((236, 200, 120)), rug=ramp((140, 196, 170)),
                  rug2=ramp(DOC["cream"]), drape=ramp((140, 196, 170)), wood=ramp((150, 98, 66))),
    },
    "bedroom": {
        "A": dict(wall=ramp((200, 218, 238)), motif=ramp((250, 248, 242)), floor=ramp((170, 116, 80)),
                  bed=ramp((248, 246, 240)), rug=ramp((222, 170, 190)), drape=ramp((236, 180, 196)),
                  wood=ramp((248, 246, 240))),
        "B": dict(wall=ramp((238, 200, 204)), motif=ramp((250, 236, 236)), floor=ramp((150, 100, 70)),
                  bed=ramp((126, 82, 56)), rug=ramp((200, 218, 238)), drape=ramp((250, 248, 242)),
                  wood=ramp((126, 82, 56))),
    },
}
# the bedspread is the same lilac as the covers in her locked bed poses
QUILT = ((206, 196, 232), (170, 154, 206), (140, 122, 180), (112, 94, 150))


# ------------------------------------------------------------------ drawing
class Piece:
    """one thing in the room, on its own layer. kind: wall | floor | walldeco | furniture
    front = its floor line (lowest row) for furniture; depth = rows of top strip / floor footprint"""

    def __init__(self, name, kind, front=None, depth=0, outline=True, **meta):
        self.name, self.kind, self.front, self.depth, self.outline = name, kind, front, depth, outline
        self.meta = meta
        self.im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.im)
        self.lines = []        # (xy list, colour) drawn after the outline pass

    def rect(self, x0, y0, x1, y1, c):
        if x1 >= x0 and y1 >= y0:
            self.d.rectangle([x0, y0, x1, y1], fill=c)

    def px(self, x, y, c):
        if 0 <= x < W and 0 <= y < H:
            self.im.putpixel((int(x), int(y)), c + (255,))

    def line(self, pts, c, after=False):
        if after:
            self.lines.append((pts, c))
        else:
            self.d.line(pts, fill=c)

    def mask(self):
        return np.array(self.im)[:, :, 3] > 0

    def finish(self):
        if self.outline:
            a = np.array(self.im); m = a[:, :, 3] > 0
            edge = m & ~binary_erosion(m, structure=[[0, 1, 0], [1, 1, 1], [0, 1, 0]], border_value=0)
            a[edge, :3] = INK
            self.im = Image.fromarray(a); self.d = ImageDraw.Draw(self.im)
        for pts, c in self.lines:
            self.d.line(pts, fill=c)
        return self


def face(p, x0, y0, x1, y1, r, S, ao=3, lit_top=1):
    """a vertical front face: base, lit top row, darker rows near the floor (shaded style)"""
    p.rect(x0, y0, x1, y1, r[1])
    if S:
        p.rect(x0, y0, x1, y0 + lit_top - 1, r[0])
        if ao:
            p.rect(x0, y1 - ao + 1, x1, y1, r[2])
            for x in range(x0, x1 + 1, 2):
                p.px(x, y1 - ao, r[2])


def topstrip(p, x0, x1, y_front, depth, r, S):
    """the top surface seen from just above: depth rows behind its front edge"""
    p.rect(x0, y_front - depth, x1, y_front, r[0] if S else r[1])
    if S:
        p.rect(x0, y_front - depth, x1, y_front - depth + 1, r[1])


def box(p, x0, x1, front, height, depth, r, S, top_r=None, ao=3):
    """a block standing on floor line `front`: top strip + front face. returns top front row"""
    yt = front - height
    topstrip(p, x0, x1, yt, depth, top_r or r, S)
    face(p, x0, yt + 1, x1, front, r, S, ao)
    return yt


def legs(p, xs, y0, y1, r, w=3):            # v4 (the person: legs a little thin): 3 px wide
    for x in xs:
        p.rect(x, y0, x + w - 1, y1, r[2])


def window(p, x0, y0, x1, y1, S, frame, bars=True, sky=None):
    g = sky or COMMON["glass"]
    p.rect(x0, y0, x1, y1, frame[0])
    p.rect(x0 + 3, y0 + 3, x1 - 3, y1 - 3, g[1])
    if S:                                   # a soft diagonal shine on the glass
        p.rect(x0 + 3, y0 + 3, x1 - 3, y0 + 6, g[0])
        for i in range(6):
            p.line([(x0 + 6 + i * 2, y1 - 4), (x0 + 12 + i * 2, y0 + 8)], g[0]) if i in (0, 1) else None
        p.rect(x0 + 3, y1 - 5, x1 - 3, y1 - 3, g[2])
    if bars:
        xm = (x0 + x1) // 2
        p.rect(xm - 1, y0 + 3, xm, y1 - 3, frame[0])
        ym = (y0 + y1) // 2
        p.rect(x0 + 3, ym - 1, x1 - 3, ym, frame[0])
    p.rect(x0 - 2, y1 + 1, x1 + 2, y1 + 3, frame[0])          # sill
    if S:
        p.rect(x0 - 2, y1 + 3, x1 + 2, y1 + 3, frame[2])


def frame_pic(p, x0, y0, x1, y1, S, frame, art):
    p.rect(x0, y0, x1, y1, frame[1])
    if S:
        p.rect(x0, y0, x1, y0, frame[0]); p.rect(x0, y1, x1, y1, frame[2])
    p.rect(x0 + 2, y0 + 2, x1 - 2, y1 - 2, art[0])
    return x0 + 2, y0 + 2, x1 - 2, y1 - 2


# ------------------------------------------------------------------ walls and floors
def wall_piece(r, pattern, S, wains=None, wains_top=None, motif=None, leaf=None):
    p = Piece("wall", "wall", outline=False)
    p.rect(0, TOP, W - 1, WALL_Y - 1, r[1])
    if pattern == "stripe":
        for x in range(4, W, 12):
            p.rect(x, TOP, x + 3, WALL_Y - 1, (motif or r)[1] if motif else r[2])
    elif pattern == "dots":                      # small diamond motif, half-drop repeat
        for j, y in enumerate(range(TOP + 6, WALL_Y, 12)):
            for x in range(4 + (6 if j % 2 else 0), W, 12):
                c = motif[1]
                p.px(x, y - 1, c); p.px(x - 1, y, c); p.px(x + 1, y, c); p.px(x, y + 1, c)
    elif pattern == "sprig":                     # rosebud sprigs: a pink bud with two leaves
        for j, y in enumerate(range(TOP + 7, WALL_Y, 14)):
            for x in range(6 + (8 if j % 2 else 0), W, 16):
                p.px(x, y, motif[1]); p.px(x + 1, y, motif[1]); p.px(x, y - 1, motif[0] if S else motif[1])
                p.px(x - 1, y + 1, leaf[1]); p.px(x + 2, y + 1, leaf[1])
    elif pattern == "tile":                      # kitchen: plain wall, tiles drawn by the backsplash
        pass
    if wains:                                    # lower wall panel + chair rail
        p.rect(0, wains_top, W - 1, WALL_Y - 1, wains[1])
        for x in range(10, W, 20):
            p.rect(x, wains_top + 5, x, WALL_Y - 6, wains[2] if S else wains[3])
        p.rect(0, wains_top - 2, W - 1, wains_top, wains[0]); p.rect(0, wains_top + 1, W - 1, wains_top + 1, wains[3])
    # crown moulding and baseboard
    p.rect(0, TOP, W - 1, TOP + 2, COMMON["white"][1]); p.rect(0, TOP + 3, W - 1, TOP + 3, r[3])
    p.rect(0, WALL_Y - 6, W - 1, WALL_Y - 1, COMMON["white"][1])
    p.rect(0, WALL_Y - 7, W - 1, WALL_Y - 7, r[3])
    if S:
        p.rect(0, WALL_Y - 6, W - 1, WALL_Y - 6, COMMON["white"][0])
        p.rect(0, WALL_Y - 1, W - 1, WALL_Y - 1, COMMON["white"][2])
        p.rect(0, TOP + 4, W - 1, TOP + 4, r[2])          # moulding shadow on the wall
    return p


def floor_piece(kind, S, r1, r2=None):
    p = Piece("floor", "floor", outline=False)
    p.rect(0, WALL_Y, W - 1, BOT, r1[1])
    if kind == "boards":                         # boards run left-right, staggered joints
        for i, y in enumerate(range(WALL_Y + 6, BOT + 1, 7)):
            p.rect(0, y, W - 1, y, r1[3] if not S else r1[2])
            off = (i * 23) % 40
            for x in range(off, W, 40):
                p.rect(x, y - 6, x, y - 1, r1[2])
        if S:
            for i, y in enumerate(range(WALL_Y + 2, BOT, 7)):     # a soft grain highlight per board
                for x in range((i * 17) % 30, W, 30):
                    p.rect(x, y, x + 5, y, r1[0])
    elif kind == "checker":                      # linoleum checkerboard, squares flattened by the view
        rows = list(range(WALL_Y, BOT + 1, 7))
        for j, y in enumerate(rows):
            for i, x in enumerate(range(-6, W, 14)):
                if (i + j) % 2:
                    p.rect(x, y, x + 13, min(y + 6, BOT), r2[1])
        if S:
            p.rect(0, WALL_Y, W - 1, WALL_Y + 1, r1[2])
    if S:                                        # the floor is a little darker against the wall
        a = np.array(p.im)
        for y in (WALL_Y, WALL_Y + 1):
            for x in range(W):
                c = tuple(a[y, x, :3])
                for rr in (r1, r2 or r1):
                    if c in (rr[0], rr[1]):
                        a[y, x, :3] = rr[2]
        p.im = Image.fromarray(a); p.d = ImageDraw.Draw(p.im)
    return p


def rug(name, x0, x1, y0, y1, r, r2, S):
    p = Piece(name, "floor", front=y1, depth=y1 - y0)
    p.rect(x0, y0, x1, y1, r[1])
    p.rect(x0 + 3, y0 + 2, x1 - 3, y1 - 2, r2[1])
    p.rect(x0 + 6, y0 + 4, x1 - 6, y1 - 4, r[1])
    if S:
        p.rect(x0 + 1, y1 - 1, x1 - 1, y1 - 1, r[2])
    return p


# ------------------------------------------------------------------ kitchen pieces
def stove(x0, x1, front, S, C):
    """a white enamel range with a back panel (clock + dials), oven door and 4 burners"""
    p = Piece("stove", "furniture", front=front, depth=12, x=(x0, x1), height=COUNTER_H, surface="stove")
    e, ch = COMMON["enamel"], COMMON["chrome"]
    yt = front - COUNTER_H
    # back panel standing up from the back edge of the top
    p.rect(x0, yt - 12 - 14, x1, yt - 12, e[1])
    if S:
        p.rect(x0, yt - 12 - 14, x1, yt - 12 - 14, e[0])
    cx = (x0 + x1) // 2
    p.d.ellipse([cx - 5, yt - 24, cx + 5, yt - 14], fill=ch[1])                     # clock
    p.d.ellipse([cx - 3, yt - 22, cx + 3, yt - 16], fill=COMMON["white"][1])
    p.px(cx, yt - 21, INK); p.px(cx, yt - 20, INK); p.px(cx + 1, yt - 19, INK)
    for x in (x0 + 5, x0 + 11, x1 - 11, x1 - 5):                                    # dials
        p.rect(x - 1, yt - 21, x + 1, yt - 19, COMMON["black"][1])
    topstrip(p, x0, x1, yt, 12, e, S)
    for bx, by in ((x0 + 10, yt - 8), (x1 - 10, yt - 8), (x0 + 12, yt - 3), (x1 - 12, yt - 3)):
        p.d.ellipse([bx - 5, by - 2, bx + 5, by + 1], fill=COMMON["black"][2])     # burner grates
        p.d.ellipse([bx - 3, by - 1, bx + 3, by], fill=COMMON["black"][1])
    face(p, x0, yt + 1, x1, front, e, S, ao=0)
    p.rect(x0, yt + 1, x1, yt + 5, ch[1])                                           # chrome band with knobs
    for x in range(x0 + 5, x1 - 2, 8):
        p.rect(x, yt + 2, x + 2, yt + 4, COMMON["black"][1])
    p.rect(x0 + 5, yt + 10, x1 - 5, front - 10, e[2] if S else e[1])                # oven door
    p.rect(x0 + 6, yt + 11, x1 - 6, yt + 11, e[0])
    p.rect(x0 + 10, yt + 17, x1 - 10, yt + 27, COMMON["black"][2])                 # oven window
    if S:
        p.rect(x0 + 11, yt + 18, x0 + 14, yt + 18, COMMON["glass"][2])
    p.rect(x0 + 9, yt + 12, x1 - 9, yt + 13, ch[1])                                 # handle
    p.rect(x0 + 2, front - 6, x1 - 2, front - 1, COMMON["black"][1])               # toe kick
    p.line([(x0 + 5, yt + 10), (x1 - 5, yt + 10)], INK, after=True)
    return p


def counter(name, x0, x1, front, S, C, sink=False, doors=None):
    p = Piece(name, "furniture", front=front, depth=12, x=(x0, x1), height=COUNTER_H, surface="counter")
    yt = front - COUNTER_H
    cab, top = C["cab"], C["counter"]
    topstrip(p, x0, x1, yt, 12, top, S)
    p.rect(x0, yt + 1, x1, yt + 3, COMMON["chrome"][1])                            # chrome edge trim
    face(p, x0, yt + 4, x1, front, cab, S, ao=0)
    p.rect(x0, front - 5, x1, front, COMMON["black"][1])                           # toe kick
    n = doors or max(1, (x1 - x0) // 26)
    w = (x1 - x0) / n
    for i in range(n):
        a, b = int(x0 + i * w) + 2, int(x0 + (i + 1) * w) - 2
        p.rect(a, yt + 6, b, yt + 9, cab[2] if S else cab[1])                       # drawer
        p.line([(a, yt + 10), (b, yt + 10)], cab[3], after=True)
        p.line([(a, yt + 12), (b, yt + 12)], cab[3], after=True)
        p.line([(a, yt + 12), (a, front - 7)], cab[3], after=True)
        p.line([(b, yt + 12), (b, front - 7)], cab[3], after=True)
        p.line([(a, front - 7), (b, front - 7)], cab[3], after=True)
        m = (a + b) // 2
        p.rect(m - 2, yt + 7, m + 2, yt + 7, COMMON["chrome"][2])
        p.rect(b - 4, yt + 16, b - 3, yt + 20, COMMON["chrome"][2])
    if sink:
        sx0, sx1 = sink
        p.rect(sx0, yt - 9, sx1, yt - 2, COMMON["chrome"][2])                       # basin
        p.rect(sx0 + 2, yt - 8, sx1 - 2, yt - 4, COMMON["chrome"][3])
        m = (sx0 + sx1) // 2
        p.rect(m - 1, yt - 22, m + 1, yt - 12, COMMON["chrome"][1])                 # faucet
        p.rect(m - 1, yt - 22, m + 6, yt - 20, COMMON["chrome"][1])
        p.rect(m - 7, yt - 13, m - 5, yt - 11, COMMON["chrome"][1]); p.rect(m + 5, yt - 13, m + 7, yt - 11, COMMON["chrome"][1])
    return p


def backsplash(x0, x1, y0, y1, S, C):
    p = Piece("backsplash", "walldeco", outline=False)
    t = C["tile"]
    p.rect(x0, y0, x1, y1, t[1])
    for y in range(y0 + 5, y1, 6):
        p.rect(x0, y, x1, y, t[2])
    for j, y in enumerate(range(y0, y1, 6)):
        for x in range(x0 + (3 if j % 2 else 0), x1, 6):
            p.rect(x, y, x, min(y + 5, y1), t[2])
    p.rect(x0, y0, x1, y0, C["accent"][1])                                           # a red trim row
    return p


def wall_cabinets(x0, x1, y0, y1, S, C, n=2):
    p = Piece("wall_cabinets", "walldeco")
    cab = C["cab"]
    face(p, x0, y0, x1, y1, cab, S, ao=0)
    p.rect(x0, y1 - 1, x1, y1, cab[2])
    w = (x1 - x0) / n
    for i in range(n):
        a, b = int(x0 + i * w) + 2, int(x0 + (i + 1) * w) - 2
        p.line([(a, y0 + 3), (b, y0 + 3), (b, y1 - 3), (a, y1 - 3), (a, y0 + 3)], cab[3], after=True)
        hx = b - 3 if i % 2 == 0 else a + 3
        p.rect(hx, y1 - 9, hx, y1 - 6, COMMON["chrome"][2])
    return p


def cafe_curtain(x0, x1, y0, y1, S, r):
    """cafe curtains: a short valance on top and a half curtain on a rod"""
    p = Piece("curtain", "walldeco")
    p.rect(x0, y0, x1, y0 + 7, r[1])                                               # valance
    for x in range(x0, x1 + 1, 4):
        p.rect(x, y0 + 8, x + 1, y0 + 9, r[1])
    p.rect(x0, y1 - 18, x1, y1, r[1])                                              # half curtain
    for x in range(x0 + 2, x1, 5):
        p.rect(x, y1 - 17, x, y1 - 1, r[2])
    if S:
        p.rect(x0, y0, x1, y0, r[0]); p.rect(x0, y1 - 18, x1, y1 - 18, r[0])
    p.rect(x0 - 1, y1 - 19, x1 + 1, y1 - 19, COMMON["brass"][1])
    for x in range(x0 + 2, x1, 5):                                                 # gingham dots
        for y in range(y1 - 15, y1, 5):
            p.px(x + 2, y, COMMON["white"][1])
    return p


def fridge(x0, x1, front, S):
    """a rounded 1950s refrigerator"""
    p = Piece("fridge", "furniture", front=front, depth=14, x=(x0, x1), height=118)
    e, ch = COMMON["enamel"], COMMON["chrome"]
    yt = front - 118
    p.d.rounded_rectangle([x0, yt - 6, x1, front], 7, fill=e[1])
    if S:
        p.rect(x0 + 3, yt - 4, x0 + 4, front - 8, e[0])
        p.rect(x1 - 4, yt, x1 - 2, front - 6, e[2])
        p.rect(x0 + 1, front - 4, x1 - 1, front, e[2])
    p.line([(x0 + 1, yt + 30), (x1 - 1, yt + 30)], e[3], after=True)              # freezer split
    p.rect(x1 - 8, yt + 8, x1 - 6, yt + 24, ch[1]); p.rect(x1 - 8, yt + 36, x1 - 6, yt + 58, ch[1])
    p.rect(x0 + 8, yt + 2, x0 + 22, yt + 4, ch[1])                                 # brand badge
    p.rect(x0 + 2, front - 7, x1 - 2, front - 1, COMMON["black"][1])
    return p


def radio_small(x, y_surface, S, r):
    """a Bakelite table radio sitting on a counter top (bottom row on the surface)"""
    p = Piece("radio", "walldeco")
    p.d.rounded_rectangle([x, y_surface - 14, x + 22, y_surface], 4, fill=r[1])
    p.rect(x + 3, y_surface - 11, x + 12, y_surface - 3, COMMON["cream"][2])
    for yy in range(y_surface - 10, y_surface - 3, 2):
        p.rect(x + 4, yy, x + 11, yy, r[2])
    p.d.ellipse([x + 14, y_surface - 11, x + 20, y_surface - 5], fill=COMMON["cream"][1])
    p.px(x + 17, y_surface - 8, INK)
    if S:
        p.rect(x + 3, y_surface - 13, x + 19, y_surface - 13, r[0])
    return p


def clock_wall(cx, cy, S, r):
    p = Piece("clock", "walldeco")
    p.d.ellipse([cx - 8, cy - 8, cx + 8, cy + 8], fill=r[1])
    p.d.ellipse([cx - 6, cy - 6, cx + 6, cy + 6], fill=COMMON["white"][1])
    p.line([(cx, cy), (cx, cy - 4)], INK); p.line([(cx, cy), (cx + 3, cy + 1)], INK)
    for a in range(12):
        t = a * np.pi / 6
        p.px(cx + round(5 * np.sin(t)), cy - round(5 * np.cos(t)), r[3]) if a % 3 == 0 else None
    return p


def phone_wall(x, y, S, r):
    p = Piece("phone", "walldeco")
    p.d.rounded_rectangle([x, y, x + 12, y + 18], 3, fill=r[1])
    p.d.ellipse([x + 2, y + 6, x + 10, y + 14], fill=COMMON["white"][1])
    p.d.ellipse([x + 4, y + 8, x + 8, y + 12], fill=r[1])
    p.d.rounded_rectangle([x - 3, y - 4, x + 15, y + 1], 2, fill=r[1])           # handset on top
    p.line([(x + 6, y + 18), (x + 4, y + 26), (x + 8, y + 32)], r[3], after=True)
    return p


def calendar(x, y, S):
    p = Piece("calendar", "walldeco")
    p.rect(x, y, x + 16, y + 22, COMMON["white"][1])
    p.rect(x + 2, y + 2, x + 14, y + 9, COMMON["pink"][1])                         # a pin-up of flowers
    p.rect(x + 5, y + 4, x + 7, y + 6, COMMON["red"][1])
    for yy in range(y + 12, y + 21, 3):
        for xx in range(x + 2, x + 15, 3):
            p.px(xx, yy, COMMON["black"][0])
    p.px(x + 8, y - 1, COMMON["black"][1])
    return p


def kitchen_stove(cw="A", S=True):
    C = COLORWAYS["kitchen"][cw]
    front = 184
    yt = front - COUNTER_H
    ps = [wall_piece(C["wall"], "tile", S), floor_piece("checker", S, C["floor1"], C["floor2"]),
          backsplash(58, W - 1, yt - 26, yt - 13, S, C),
          wall_cabinets(118, W - 1, TOP + 12, TOP + 52, S, C, n=2),
          window(p := Piece("window", "walldeco"), 72, 50, 112, 92, S, COMMON["white"]) or p,
          cafe_curtain(70, 114, 46, 92, S, C["curtain"]),
          clock_wall(36, 56, S, C["accent"]),
          stove(6, 58, front, S, C),
          counter("counter", 59, W - 1, front, S, C, doors=4),
          radio_small(150, yt - 12, S, C["accent"])]
    spots = {"stove": dict(view="back", pose="stir_A1", x=62, feet=front + 2, uses="stove"),
             "stove_B": dict(view="back", pose="stir_B1", x=32, feet=front + 2, uses="stove"),
             "stand": dict(view="front", pose="stand_B", x=112, feet=FRONT_FEET),
             "bowl": dict(view="front", pose="cook_B", x=112, feet=FRONT_FEET)}
    return ps, spots


def kitchen_sink(cw="A", S=True):
    C = COLORWAYS["kitchen"][cw]
    front = 184
    yt = front - COUNTER_H
    ps = [wall_piece(C["wall"], "tile", S), floor_piece("checker", S, C["floor1"], C["floor2"]),
          backsplash(40, 150, yt - 26, yt - 13, S, C),
          wall_cabinets(40, 66, TOP + 12, TOP + 60, S, C, n=1),
          wall_cabinets(124, 150, TOP + 12, TOP + 60, S, C, n=1),
          window(p := Piece("window", "walldeco"), 74, 50, 116, 94, S, COMMON["white"]) or p,
          cafe_curtain(72, 118, 46, 94, S, C["curtain"]),
          phone_wall(160, 84, S, C["accent"]), calendar(158, 120, S),
          fridge(4, 40, front, S),
          counter("counter", 40, 150, front, S, C, sink=(80, 110), doors=4),
          radio_small(124, yt - 12, S, C["accent"])]
    spots = {"sink": dict(view="back", pose="stand_B", x=95, feet=front + 2),
             "stand": dict(view="front", pose="stand_B", x=95, feet=FRONT_FEET)}
    return ps, spots


# ------------------------------------------------------------------ dining room
def seat_block(p, x0, x1, ys, front, r, wd, S, seat_depth, splits=(), cush=10, rail=5):
    """an upholstered seat seen from just above: the flat seat top (seat_depth rows behind
    its front edge `ys`, where she sits), the cushion's front face, a wood rail and
    tapered mid-century legs down to the floor line"""
    p.rect(x0, ys - seat_depth, x1, ys, r[0] if S else r[1])                      # seat top
    if S:
        p.rect(x0, ys - seat_depth, x1, ys - seat_depth + 2, r[1])                # shade where it meets the back
    face(p, x0, ys + 1, x1, ys + cush, r, S, ao=2)                                 # cushion front
    for sx in splits:
        p.lines.append(([(sx, ys - seat_depth + 1), (sx, ys + cush - 1)], r[3]))
    p.rect(x0 + 2, ys + cush + 1, x1 - 2, ys + cush + rail, wd[1])                # frame rail
    if S:
        p.rect(x0 + 2, ys + cush + rail, x1 - 2, ys + cush + rail, wd[2])
    y0 = ys + cush + rail + 1
    for lx in (x0 + 5, x1 - 8):                                                   # tapered legs, angled out
        out = -1 if lx < (x0 + x1) / 2 else 1
        for i, y in enumerate(range(y0, front + 1)):
            t = i / max(1, front - y0)
            x = int(round(lx + out * 2 * t))
            w = 4 if t < 0.6 else 3                                               # v4: sturdier
            p.rect(x, y, x + w - 1, y, wd[1] if not S or t < 0.7 else wd[2])
        p.rect(int(round(lx + out * 2)), front, int(round(lx + out * 2)) + 1, front, COMMON["brass"][1])   # brass foot caps


def couch(x0, x1, front, S, C):
    """a long, low mid-century couch: thin seat cushions, tapered legs, a tufted back
    just above her shoulders, low arms. Seat front edge = her seat row (SEAT_H)."""
    ys = front + 6 - SEAT_H              # her feet sit 6 rows in front of the couch
    sd = 14                              # seat depth (rows of seat top you see behind her)
    p = Piece("couch", "furniture", front=front, depth=sd + 4, x=(x0, x1), height=SEAT_H - 6, surface="seat", seat_y=ys)
    r, wd = C["couch"], C["wood"]
    yb = ys - sd                         # back edge of the seat
    bt = yb - 30                         # top of the back
    p.d.rounded_rectangle([x0 + 2, bt, x1 - 2, yb + 2], 4, fill=r[1])            # back
    if S:
        p.rect(x0 + 4, bt + 1, x1 - 4, bt + 3, r[0]); p.rect(x0 + 3, yb - 4, x1 - 3, yb + 1, r[2])
    for bx in range(x0 + 16, x1 - 12, 14):                                        # button tufting
        for by in (bt + 9, bt + 19):
            p.px(bx + (7 if by == bt + 19 else 0), by, r[3])
    n = 3; w = (x1 - x0 - 4) / n
    seat_block(p, x0 + 2, x1 - 2, ys, front, r, wd, S, sd, splits=[int(x0 + 2 + i * w) for i in range(1, n)])
    for a, b in ((x0, x0 + 9), (x1 - 9, x1)):                                    # low square arms
        at = ys - 14
        p.rect(a, at - 6, b, at, r[0] if S else r[1])                            # arm top
        face(p, a, at + 1, b, ys + 10, r, S, ao=2)
    return p


def armchair(cx, front, S, C):
    """a wingback armchair: same seat as the couch, a tall back with wings behind her head"""
    ys = front + 6 - SEAT_H
    sd = 14
    p = Piece("armchair", "furniture", front=front, depth=sd + 4, x=(cx - 30, cx + 30), height=SEAT_H - 6, surface="seat", seat_y=ys)
    r, wd = C["chair"], C["wood"]
    yb = ys - sd
    bt = yb - 50
    p.d.rounded_rectangle([cx - 22, bt, cx + 22, yb + 2], 9, fill=r[1])          # tall back
    for s in (-1, 1):                                                            # wings
        a, b = (cx - 30, cx - 18) if s < 0 else (cx + 18, cx + 30)
        p.d.rounded_rectangle([a, bt + 8, b, yb - 2], 6, fill=r[1])
        if S:
            p.rect(a + 2, bt + 12, a + 3, yb - 8, r[0] if s < 0 else r[2])
    if S:
        p.d.rounded_rectangle([cx - 18, bt + 2, cx + 18, bt + 6], 3, fill=r[0])
        p.rect(cx - 21, yb - 4, cx + 21, yb + 1, r[2])
    seat_block(p, cx - 26, cx + 26, ys, front, r, wd, S, sd)
    for a, b in ((cx - 30, cx - 22), (cx + 22, cx + 30)):                        # rolled arms
        at = ys - 14
        p.d.rounded_rectangle([a, at - 6, b, ys + 10], 3, fill=r[1])
        if S:
            p.rect(a + 1, at - 5, b - 1, at - 3, r[0]); p.rect(a + 1, ys + 8, b - 1, ys + 10, r[2])
    return p


def chair_dining(name, x, front, S, C, back_h=46, facing="you"):
    """a dining chair on the far side of the table; seat front edge at her seat row,
    a ladder back whose top rail shows just above her shoulders"""
    ys = front + 4 - SEAT_H              # her feet go 4 rows in front of the chair
    p = Piece(name, "furniture", front=front, depth=8, x=(x - 23, x + 23), height=SEAT_H - 4, surface="seat", seat_y=ys)
    wd, st = C["wood"], C["seat"]
    yb = ys - 8
    for px_ in (x - 21, x + 18):                                                 # back posts
        p.rect(px_, yb - back_h, px_ + 2, yb, wd[1])
    p.rect(x - 22, yb - back_h - 2, x + 21, yb - back_h + 3, wd[1])             # top rail
    p.rect(x - 19, yb - back_h + 12, x + 18, yb - back_h + 14, wd[1])           # second rail
    if S:
        p.rect(x - 22, yb - back_h - 2, x + 21, yb - back_h - 2, wd[0])
    p.rect(x - 22, yb, x + 22, ys, st[0] if S else st[1])                        # upholstered seat
    face(p, x - 22, ys + 1, x + 22, ys + 4, st, S, ao=1)
    p.rect(x - 22, ys + 5, x + 22, ys + 6, wd[1])
    legs(p, (x - 21, x + 18), ys + 7, front, wd)
    return p

def table(x0, x1, front, depth, S, C, place=True):
    p = Piece("table", "furniture", front=front, depth=depth, x=(x0, x1), height=TABLE_H, surface="table", open_under=True)
    cl, wd = C["cloth"], C["wood"]
    yt = front - TABLE_H
    topstrip(p, x0, x1, yt, depth, cl, S)
    p.rect(x0, yt + 1, x1, yt + 22, cl[1])                                          # tablecloth drop
    for x in range(x0 + 3, x1 - 2, 8):
        p.rect(x, yt + 21, x + 3, yt + 22, cl[2])
    for x in range(x0 + 6, x1 - 2, 16):
        p.rect(x, yt + 4, x, yt + 20, cl[2]) if S else None
    if S:
        p.rect(x0, yt + 1, x1, yt + 2, cl[2])
    legs(p, (x0 + 6, x1 - 9), yt + 23, front, wd, w=4)
    if place:
        cx = (x0 + x1) // 2
        p.d.ellipse([cx - 12, yt - 10, cx + 12, yt - 3], fill=C["motif"][1])       # her plate (across from you), rose rim
        p.d.ellipse([cx - 9, yt - 9, cx + 9, yt - 4], fill=COMMON["white"][1])
        for fx in (cx - 16, cx + 15):                                                  # fork and knife
            p.rect(fx, yt - 10, fx, yt - 3, COMMON["chrome"][2])
        p.lines.append(([(x0 + 1, yt), (x1 - 1, yt)], cl[2]))                          # the table's front edge
        p.rect(x0 + 14, yt - 18, x0 + 16, yt - 4, COMMON["white"][1])               # candle
        p.rect(x0 + 13, yt - 4, x0 + 17, yt - 3, COMMON["brass"][1])
        p.px(x0 + 15, yt - 20, (250, 226, 150)); p.px(x0 + 15, yt - 19, (250, 226, 150))
        p.d.ellipse([x1 - 22, yt - 12, x1 - 10, yt - 2], fill=COMMON["white"][1])   # flower vase
        for fx, fy in ((x1 - 19, yt - 16), (x1 - 13, yt - 17), (x1 - 16, yt - 20)):
            p.d.ellipse([fx - 2, fy - 2, fx + 2, fy + 2], fill=COMMON["red"][1])
    return p


def china_cabinet(x0, x1, front, S, C):
    p = Piece("china_cabinet", "furniture", front=front, depth=12, x=(x0, x1), height=124)
    wd = C["wood"]
    yt = front - 124
    p.rect(x0 + 2, yt - 4, x1 - 2, yt, wd[1])                                       # crown
    topstrip(p, x0, x1, yt + 4, 4, wd, S)
    p.rect(x0 + 2, yt + 5, x1 - 2, yt + 64, wd[1])                                  # glass-front hutch
    p.rect(x0 + 5, yt + 8, x1 - 5, yt + 61, COMMON["glass"][2])
    for sy in (yt + 26, yt + 44):
        p.rect(x0 + 5, sy, x1 - 5, sy + 1, wd[2])
    for i, sy in enumerate((yt + 25, yt + 43, yt + 60)):                           # plates standing up
        for k, px_ in enumerate(range(x0 + 8, x1 - 8, 9)):
            c = COMMON["white"][1] if (i + k) % 2 == 0 else C["motif"][0]
            p.d.ellipse([px_, sy - 10, px_ + 8, sy - 1], fill=c)
            p.d.ellipse([px_ + 2, sy - 8, px_ + 6, sy - 3], fill=COMMON["white"][0] if c != COMMON["white"][1] else C["motif"][1])
    p.rect((x0 + x1) // 2, yt + 8, (x0 + x1) // 2, yt + 61, wd[1])
    topstrip(p, x0, x1, yt + 68, 6, wd, S)                                          # buffet top
    face(p, x0, yt + 69, x1, front, wd, S)
    p.line([(x0 + 3, yt + 74), (x1 - 3, yt + 74)], wd[3], after=True)
    p.line([((x0 + x1) // 2, yt + 74), ((x0 + x1) // 2, front - 4)], wd[3], after=True)
    p.rect((x0 + x1) // 2 - 4, yt + 82, (x0 + x1) // 2 - 3, yt + 86, COMMON["brass"][1])
    p.rect((x0 + x1) // 2 + 3, yt + 82, (x0 + x1) // 2 + 4, yt + 86, COMMON["brass"][1])
    if S:
        p.rect(x0 + 6, yt + 9, x0 + 7, yt + 24, COMMON["glass"][0])
    return p


def drapes(x0, x1, y0, y1, S, r, name="drapes"):
    """full drapes either side of a window with a pinch-pleat valance"""
    p = Piece(name, "walldeco")
    for a, b in ((x0 - 8, x0 + 4), (x1 - 4, x1 + 8)):
        p.rect(a, y0, b, y1, r[1])
        for x in range(a + 2, b, 4):
            p.rect(x, y0 + 8, x, y1, r[2])
        if S:
            p.rect(a + 1, y0 + 8, a + 1, y1, r[0])
    p.rect(x0 - 9, y0 - 2, x1 + 9, y0 + 7, r[1])
    for x in range(x0 - 6, x1 + 8, 6):
        p.rect(x, y0 + 7, x + 2, y0 + 9, r[1])
    if S:
        p.rect(x0 - 9, y0 - 2, x1 + 9, y0 - 2, r[0]); p.rect(x0 - 9, y0 + 6, x1 + 9, y0 + 6, r[2])
    return p


def chandelier(cx, y1, S):
    p = Piece("chandelier", "walldeco")
    b = COMMON["brass"]
    p.rect(cx, TOP + 3, cx, y1 - 8, b[2])
    p.d.ellipse([cx - 14, y1 - 8, cx + 14, y1 - 2], fill=b[1])
    for x in (cx - 12, cx - 4, cx + 4, cx + 12):
        p.rect(x - 1, y1 - 14, x + 1, y1 - 8, COMMON["white"][1])
        p.px(x, y1 - 15, (250, 226, 150)); p.px(x, y1 - 16, (250, 226, 150))
    if S:
        p.rect(cx - 10, y1 - 7, cx + 4, y1 - 7, b[0])
    return p


def dining(cw="A", S=True, layout="across"):
    C = COLORWAYS["dining"]["A"]
    ps = [wall_piece(C["wall"], "sprig", S, wains=C["wains"], wains_top=118, motif=C["motif"], leaf=C["leafc"]),
          floor_piece("boards", S, C["floor"]),
          window(p := Piece("window", "walldeco"), 128, 46, 164, 104, S, COMMON["white"]) or p,
          drapes(128, 164, 40, 116, S, C["drape"]),
          china_cabinet(6, 56, 182, S, C)]
    if layout == "across":
        feet = 194
        # v4 (7 Dec, the person): table, chair and chandelier nudged toward the window, clear of the cabinet
        ps += [chandelier(112, 62, S),
               chair_dining("chair", 112, feet - 4, S, C),
               table(64, 162, feet + 10, 16, S, C)]
        spots = {"sit": dict(view="front", pose="sit_A", x=112, feet=feet, uses="chair", behind="table"),
                 "stand": dict(view="front", pose="stand_B", x=112, feet=229)}
    else:   # the table to one side, June on a chair beside it, all of her in view
        feet = 206
        ps += [chandelier(130, 62, S),
               table(104, 176, 200, 16, S, C),
               chair_dining("chair", 70, feet - 4, S, C)]
        spots = {"sit": dict(view="front", pose="sit_A", x=70, feet=feet, uses="chair"),
                 "stand": dict(view="front", pose="stand_B", x=70, feet=FRONT_FEET)}
    return ps, spots


# ------------------------------------------------------------------ living room
def end_table_lamp(x0, x1, front, S, C, name="end_table"):
    p = Piece(name, "furniture", front=front, depth=8, x=(x0, x1), height=48)
    wd = C["wood"]
    yt = front - 48
    topstrip(p, x0, x1, yt, 8, wd, S)
    face(p, x0, yt + 1, x1, yt + 6, wd, S, ao=0)
    p.rect(x0 + 2, yt + 22, x1 - 2, yt + 24, wd[1])
    legs(p, (x0 + 1, x1 - 3), yt + 7, front, wd)
    cx = (x0 + x1) // 2                                                              # lamp
    p.d.ellipse([cx - 5, yt - 18, cx + 5, yt - 4], fill=COMMON["pink"][1])
    if S:
        p.d.ellipse([cx - 3, yt - 16, cx, yt - 10], fill=COMMON["pink"][0])
    p.rect(cx - 1, yt - 26, cx + 1, yt - 17, COMMON["brass"][1])
    p.d.polygon([(cx - 10, yt - 26), (cx + 10, yt - 26), (cx + 7, yt - 40), (cx - 7, yt - 40)], fill=COMMON["lamp"][1])
    if S:
        p.rect(cx - 9, yt - 28, cx + 9, yt - 26, COMMON["lamp"][2])
    return p


def console_radio(x0, x1, front, S, C):
    """a floor-standing console radio: wood cabinet, cloth grille, glowing dial"""
    p = Piece("radio", "furniture", front=front, depth=12, x=(x0, x1), height=80)
    wd = C["wood"]
    yt = front - 80
    p.d.rounded_rectangle([x0, yt - 10, x1, front - 4], 8, fill=wd[1])
    if S:
        p.d.rounded_rectangle([x0 + 2, yt - 8, x1 - 2, yt - 4], 4, fill=wd[0])
        p.rect(x1 - 4, yt, x1 - 2, front - 8, wd[2])
    p.rect(x0 + 6, yt + 2, x1 - 6, yt + 10, COMMON["lamp"][1])                     # dial
    for x in range(x0 + 8, x1 - 6, 3):
        p.rect(x, yt + 5, x, yt + 7, wd[3])
    p.rect((x0 + x1) // 2 + 3, yt + 3, (x0 + x1) // 2 + 3, yt + 9, COMMON["red"][1])
    p.d.rounded_rectangle([x0 + 6, yt + 14, x1 - 6, front - 18], 4, fill=COMMON["cream"][2])   # grille
    for y in range(yt + 16, front - 18, 2):
        p.rect(x0 + 8, y, x1 - 8, y, COMMON["cream"][3] if S else COMMON["cream"][1])
    for x in (x0 + 10, x1 - 12):
        p.d.ellipse([x - 1, front - 15, x + 3, front - 11], fill=COMMON["brass"][1])
    legs(p, (x0 + 4, x1 - 6), front - 4, front, wd, w=3)
    return p


def floor_lamp(x, front, S):
    p = Piece("floor_lamp", "furniture", front=front, depth=4, x=(x - 10, x + 10), height=120)
    b = COMMON["brass"]
    p.rect(x - 1, front - 112, x + 1, front - 3, b[1])
    p.d.ellipse([x - 7, front - 4, x + 7, front], fill=b[1])
    p.d.polygon([(x - 12, front - 110), (x + 12, front - 110), (x + 7, front - 128), (x - 7, front - 128)], fill=COMMON["lamp"][1])
    if S:
        p.rect(x - 11, front - 112, x + 11, front - 110, COMMON["lamp"][2])
        p.rect(x, front - 108, x, front - 6, b[0])
    return p


def plant(x, front, S, C):
    p = Piece("plant", "furniture", front=front, depth=6, x=(x - 14, x + 14), height=56)
    pot = C["wood"] if "wood" in C else COMMON["wood"]
    p.d.polygon([(x - 8, front - 18), (x + 8, front - 18), (x + 6, front), (x - 6, front)], fill=COMMON["red"][2])
    lf = COMMON["leaf"]
    for dx, dy, rr in ((-8, -30, 7), (6, -34, 7), (-2, -44, 8), (9, -24, 6), (-11, -22, 6)):
        p.d.ellipse([x + dx - rr, front + dy - rr, x + dx + rr, front + dy + rr // 2], fill=lf[1])
        if S:
            p.d.ellipse([x + dx - rr + 2, front + dy - rr + 1, x + dx, front + dy - 2], fill=lf[0])
    return p


def bookshelf(x0, x1, front, S, C):
    p = Piece("bookshelf", "furniture", front=front, depth=10, x=(x0, x1), height=70)
    wd = C["wood"]
    yt = front - 70
    topstrip(p, x0, x1, yt, 6, wd, S)
    face(p, x0, yt + 1, x1, front, wd, S)
    cols = [COMMON["red"], C["couch"], COMMON["brass"], C["chair"], COMMON["cream"], COMMON["leaf"]]
    for k, sy in enumerate((yt + 24, yt + 46, front - 4)):
        p.rect(x0 + 3, sy - 19, x1 - 3, sy, wd[3])
        x = x0 + 4; i = k
        while x < x1 - 6:
            w = 3 + (i * 7) % 3; h = 13 + (i * 5) % 5
            p.rect(x, sy - h, x + w - 1, sy - 1, cols[i % len(cols)][1 if i % 3 else 2])
            x += w + (1 if i % 4 == 0 else 0); i += 1
    return p


def living_couch(cw="A", S=True):
    C = COLORWAYS["living"][cw]
    ps = [wall_piece(C["wall"], "stripe", S, motif=C["stripe"]), floor_piece("boards", S, C["floor"]),
          rug("rug", 14, 166, 196, 232, C["rug"], C["rug2"], S),
          window(p := Piece("window", "walldeco"), 136, 40, 168, 98, S, COMMON["white"]) or p,
          drapes(136, 168, 34, 112, S, C["drape"]),
          frame_pic(p := Piece("picture", "walldeco"), 56, 50, 104, 80, S, COMMON["brass"], COMMON["glass"]) and p,
          couch(18, 132, 196, S, C),
          end_table_lamp(140, 164, 188, S, C)]
    for q in ps:
        if q.name == "picture":                      # a little landscape in the frame
            q.rect(58, 66, 102, 78, COMMON["leaf"][1]); q.rect(58, 72, 102, 78, COMMON["leaf"][2])
            q.d.ellipse([84, 56, 92, 64], fill=(250, 226, 150))
    spots = {"sit": dict(view="front", pose="sit_A", x=75, feet=202, uses="couch"),
             "sit_B": dict(view="front", pose="sit_B", x=75, feet=202, uses="couch"),
             "stand": dict(view="front", pose="stand_B", x=90, feet=FRONT_FEET),
             "kiss": dict(view="front", pose="kiss_A", x=90, feet=FRONT_FEET)}
    return ps, spots


def living_radio(cw="A", S=True):
    C = COLORWAYS["living"][cw]
    ps = [wall_piece(C["wall"], "stripe", S, motif=C["stripe"]), floor_piece("boards", S, C["floor"]),
          rug("rug", 22, 120, 200, 232, C["rug"], C["rug2"], S),
          frame_pic(p := Piece("mirror", "walldeco"), 120, 52, 160, 92, S, COMMON["brass"], COMMON["glass"]) and p,
          bookshelf(4, 34, 180, S, C),
          floor_lamp(30, 186, S),
          armchair(72, 198, S, C),
          console_radio(118, 166, 184, S, C),
          plant(170, 192, S, C)]
    spots = {"sew": dict(view="front", pose="sew_A", x=72, feet=204, uses="armchair"),
             "sew_B": dict(view="front", pose="sew_B", x=72, feet=204, uses="armchair"),
             "stand": dict(view="front", pose="stand_B", x=96, feet=FRONT_FEET)}
    return ps, spots


# ------------------------------------------------------------------ bedroom
def bed(x0, x1, front, S, C):
    """double bed, long side facing you, headboard on the left; the bedspread is
    the lilac of the covers in her locked bed poses"""
    depth = 30
    p = Piece("bed", "furniture", front=front, depth=depth, x=(x0, x1), height=BED_H, surface="mattress")
    wd = C["bed"]
    ym = front - BED_H                                                               # mattress top, front edge
    p.d.rounded_rectangle([x0, ym - depth - 34, x0 + 12, front], 4, fill=wd[1])     # headboard
    if S:
        p.rect(x0 + 2, ym - depth - 32, x0 + 3, front - 4, wd[0]); p.rect(x0 + 9, ym - depth - 30, x0 + 10, front - 2, wd[2])
    p.d.rounded_rectangle([x1 - 10, ym - 22, x1, front], 3, fill=wd[1])            # footboard
    if S:
        p.rect(x1 - 8, ym - 20, x1 - 7, front - 4, wd[0])
    q = QUILT
    p.rect(x0 + 13, ym - depth, x1 - 11, ym, q[0] if S else q[1])                   # bedspread top
    p.rect(x0 + 13, ym + 1, x1 - 11, ym + 22, q[1])                                 # drop over the front
    for i, x in enumerate(range(x0 + 20, x1 - 14, 14)):                             # the same soft wave quilting
        for k in range(3):
            y = ym + 5 + k * 6
            p.line([(x, y), (x + 3, y - 2), (x + 7, y), (x + 10, y - 2)], q[2])
    if S:
        p.rect(x0 + 13, ym + 19, x1 - 11, ym + 22, q[2])
        p.rect(x0 + 13, ym - depth, x1 - 11, ym - depth + 2, q[1])
    p.d.rounded_rectangle([x0 + 14, ym - depth + 2, x0 + 40, ym - 12], 4, fill=COMMON["white"][1])   # far pillow
    p.rect(x0 + 13, ym + 23, x1 - 11, front - 4, wd[2])                             # bed frame rail
    p.rect(x0 + 13, front - 3, x1 - 11, front, (0, 0, 0)) if False else None
    p.lines.append(([(x0 + 13, ym), (x1 - 11, ym)], q[3]))
    return p


def nightlamp_wall(x, y, S):
    p = Piece("sconce", "walldeco")
    p.rect(x - 1, y, x + 1, y + 8, COMMON["brass"][1])
    p.d.polygon([(x - 7, y), (x + 7, y), (x + 4, y - 10), (x - 4, y - 10)], fill=COMMON["lamp"][1])
    return p


def dresser(x0, x1, front, S, C):
    p = Piece("dresser", "furniture", front=front, depth=12, x=(x0, x1), height=58)
    wd = C["wood"]
    yt = front - 58
    cx = (x0 + x1) // 2
    p.d.rounded_rectangle([cx - 20, yt - 64, cx + 20, yt - 10], 10, fill=wd[1])    # mirror
    p.d.rounded_rectangle([cx - 17, yt - 61, cx + 17, yt - 13], 8, fill=COMMON["glass"][1])
    if S:
        p.rect(cx - 12, yt - 56, cx - 10, yt - 30, COMMON["glass"][0])
    p.rect(cx - 2, yt - 12, cx + 2, yt - 10, wd[2])
    topstrip(p, x0, x1, yt, 10, wd, S)
    face(p, x0, yt + 1, x1, front - 4, wd, S)
    for k in range(3):
        y0 = yt + 4 + k * 16
        p.line([(x0 + 3, y0), (x1 - 3, y0), (x1 - 3, y0 + 13), (x0 + 3, y0 + 13), (x0 + 3, y0)], wd[3], after=True)
        for hx in (x0 + 14, x1 - 16):
            p.rect(hx, y0 + 6, hx + 3, y0 + 7, COMMON["brass"][1])
    legs(p, (x0 + 2, x1 - 4), front - 3, front, wd)
    p.rect(x0 + 6, yt - 9, x0 + 9, yt - 2, COMMON["pink"][1])                       # perfume bottles
    p.rect(x0 + 7, yt - 11, x0 + 8, yt - 10, COMMON["brass"][1])
    p.rect(x0 + 12, yt - 6, x0 + 15, yt - 2, COMMON["glass"][2])
    p.rect(x1 - 18, yt - 7, x1 - 6, yt - 2, COMMON["red"][2])                       # jewelry box
    p.rect(x1 - 18, yt - 8, x1 - 6, yt - 7, COMMON["brass"][1])
    return p


def wardrobe(x0, x1, front, S, C):
    p = Piece("wardrobe", "furniture", front=front, depth=14, x=(x0, x1), height=132)
    wd = C["wood"]
    yt = front - 132
    p.rect(x0 - 1, yt - 4, x1 + 1, yt, wd[1])
    face(p, x0, yt + 1, x1, front - 4, wd, S)
    m = (x0 + x1) // 2
    p.line([(m, yt + 4), (m, front - 8)], wd[3], after=True)
    for a, b in ((x0 + 3, m - 3), (m + 3, x1 - 3)):
        p.line([(a, yt + 6), (b, yt + 6), (b, front - 10), (a, front - 10), (a, yt + 6)], wd[3], after=True)
    p.rect(m - 4, yt + 58, m - 3, yt + 66, COMMON["brass"][1]); p.rect(m + 3, yt + 58, m + 4, yt + 66, COMMON["brass"][1])
    legs(p, (x0 + 2, x1 - 4), front - 3, front, wd)
    p.d.rounded_rectangle([x0 + 6, yt - 14, x0 + 26, yt - 1], 3, fill=COMMON["cream"][2])   # hat box
    p.rect(x0 + 6, yt - 11, x0 + 26, yt - 10, COMMON["pink"][1])
    return p


def bedroom_bed(cw="A", S=True):
    C = COLORWAYS["bedroom"][cw]
    front = 212
    ps = [wall_piece(C["wall"], "dots", S, motif=C["motif"]), floor_piece("boards", S, C["floor"]),
          window(p := Piece("window", "walldeco"), 72, 40, 112, 92, S, COMMON["white"]) or p,
          drapes(72, 112, 34, 104, S, C["drape"]),
          nightlamp_wall(26, 70, S), nightlamp_wall(154, 70, S),
          bed(2, 178, front, S, C)]
    ym = front - BED_H
    spots = {"bed": dict(view="front", pose="bed_B", x=16, mattress=ym - 6, uses="bed", outfit="nightgown"),
             "sleep": dict(view="front", pose="sleep_B", x=16, mattress=ym - 6, uses="bed", outfit="nightgown")}
    return ps, spots


def bedroom_dresser(cw="A", S=True):
    C = COLORWAYS["bedroom"][cw]
    ps = [wall_piece(C["wall"], "dots", S, motif=C["motif"]), floor_piece("boards", S, C["floor"]),
          rug("rug", 24, 124, 204, 232, C["rug"], COMMON["cream"], S),
          window(p := Piece("window", "walldeco"), 62, 42, 92, 96, S, COMMON["white"]) or p,
          drapes(62, 92, 36, 108, S, C["drape"]),
          wardrobe(4, 46, 184, S, C),
          dresser(112, 170, 182, S, C)]
    spots = {"model": dict(view="front", pose="model_A", x=74, feet=FRONT_FEET),
             "stand": dict(view="front", pose="stand_B", x=74, feet=FRONT_FEET),
             "mirror": dict(view="back", pose="stand_A", x=141, feet=186)}
    return ps, spots


VIEWS = {"kitchen_stove": ("Kitchen", "kitchen", kitchen_stove), "kitchen_sink": ("Kitchen", "kitchen", kitchen_sink),
         "dining": ("Dining room", "dining", dining),
         "living_couch": ("Living room", "living", living_couch), "living_radio": ("Living room", "living", living_radio),
         "bedroom_bed": ("Bedroom", "bedroom", bedroom_bed), "bedroom_dresser": ("Bedroom", "bedroom", bedroom_dresser)}
ORDER = list(VIEWS)
# the person's picks, round 1 (7 Dec): kitchen B (wall colour re-asked in round 2), dining A, living B, bedroom A
CHOSEN = {"kitchen": "B_white", "dining": "A", "living": "B", "bedroom": "A"}
DINING_LAYOUT = "across"          # the arrows step through views and rooms in this order


class Scene:
    def __init__(self, view, cw="A", shaded=True, **kw):
        self.view, self.cw, self.shaded = view, cw, shaded
        self.title, self.room, fn = VIEWS[view]
        self.pieces, self.spots = fn(cw, shaded, **kw)
        for p in self.pieces:
            p.finish()

    def piece(self, name):
        return next(p for p in self.pieces if p.name == name)


def scene(view, colorway="A", shaded=True, **kw):
    return Scene(view, colorway, shaded, **kw)


# ------------------------------------------------------------------ compositing
def shadow_on(base, mask, dx, dy, S):
    """a soft drop shadow on what's behind (wall/floor): the next darker tone of the same ramp"""
    if not S:
        return
    a = np.array(base)
    sh = np.zeros_like(mask); sh[max(dy, 0):, max(dx, 0):] = mask[:H - max(dy, 0), :W - max(dx, 0)]
    sh &= ~mask
    ys, xs = np.nonzero(sh)
    for y, x in zip(ys, xs):
        a[y, x, :3] = darker(tuple(a[y, x, :3]))
    base.paste(Image.fromarray(a))


_DARK = {}


def darker(c):
    if not _DARK:
        for rs in [COMMON] + [cw for room in COLORWAYS.values() for cw in room.values()]:
            for r in rs.values():
                for i in range(3):
                    _DARK.setdefault(r[i], r[i + 1])
        for i in range(3):
            _DARK.setdefault(QUILT[i], QUILT[i + 1])
    return _DARK.get(c, c)


def place(spot, sprite):
    """top-left for a sprite at a spot: feet (lowest opaque row) on the spot's floor row,
    or for bed poses the mattress row on the spot's mattress line"""
    a = np.array(sprite)[:, :, 3]
    if "mattress" in spot:
        return spot["x"] - 2, spot["mattress"] - MATTRESS_ROW
    rows = np.nonzero(a.any(axis=1))[0]
    return int(spot["x"] - sprite.width // 2), int(spot["feet"] - rows.max())


def foot_shadow(im, spot, sprite, top_left, S):
    """a small soft oval on the floor under her feet (shaded style)"""
    if not S or "mattress" in spot:
        return
    a = np.array(sprite)[:, :, 3] > 0
    rows = np.nonzero(a.any(axis=1))[0]
    cols = np.nonzero(a[rows.max() - 4:rows.max() + 1].any(axis=0))[0]
    x0, x1 = top_left[0] + cols.min() - 3, top_left[0] + cols.max() + 3
    y = spot["feet"]
    m = np.zeros((H, W), bool)
    yy, xx = np.mgrid[0:H, 0:W]
    cx, rx = (x0 + x1) / 2, (x1 - x0) / 2
    m |= (((xx - cx) / rx) ** 2 + ((yy - y + 0.5) / 2.2) ** 2) < 1
    m &= yy >= WALL_Y
    arr = np.array(im)
    for yv, xv in zip(*np.nonzero(m)):
        arr[yv, xv, :3] = darker(tuple(arr[yv, xv, :3]))
    im.paste(Image.fromarray(arr))


def compose(sc, spot=None, sprite=None, june_layer=None):
    """room + June. Painter's order: wall, floor, wall decor, then furniture and June
    sorted by floor line (nearer = later). A piece named in spot['behind'] goes in front of her."""
    S = sc.shaded
    im = Image.new("RGBA", (W, H), (248, 240, 220, 255))
    order = [p for p in sc.pieces if p.kind == "wall"] + [p for p in sc.pieces if p.kind == "floor"] + \
            [p for p in sc.pieces if p.kind == "walldeco"]
    for p in order:
        if p.kind == "walldeco" and p.outline:
            shadow_on(im, p.mask(), 1, 1, S)
        im.alpha_composite(p.im)
    furn = [p for p in sc.pieces if p.kind == "furniture"]
    items = [(p.front, 0, p) for p in furn]
    if spot is not None and sprite is not None:
        tl = place(spot, sprite)
        if "mattress" in spot:
            key = sc.piece(spot["uses"]).front + 0.5
        else:
            key = spot["feet"] - 0.5
        if spot.get("behind"):
            key = min(key, sc.piece(spot["behind"]).front - 0.5)
        items.append((key, 1, ("june", tl)))
    for key, kind, it in sorted(items, key=lambda t: (t[0], t[1])):
        if kind == 0:
            shadow_on(im, it.mask(), 2, 0, S)
            im.alpha_composite(it.im)
        else:
            foot_shadow(im, spot, sprite, it[1], S)
            im.alpha_composite(sprite, it[1])
    ImageDraw.Draw(im).rectangle([0, BOT + 1, W - 1, H - 1], fill=(248, 240, 220, 255))   # the UI band: she walks in from under it
    return im


def palette_of(sc):
    """every colour the room's art may use"""
    cols = {INK, (248, 240, 220)}
    for rs in [COMMON, COLORWAYS[sc.room][sc.cw if sc.cw in COLORWAYS[sc.room] else "A"]]:
        for r in rs.values():
            cols |= set(r)
    cols |= set(QUILT) | {(250, 226, 150)}
    return cols
