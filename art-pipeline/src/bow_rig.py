"""A held bow drawn onto a posed side-view frame, for reviewing the shoot poses.

The bow is placed from the pose itself: its riser sits in the bow hand's grip,
its limbs run at right angles to the arrow line (draw hand -> bow hand), and
they bend further back as the string is drawn. The string runs from both tips
to the nock point (the draw hand's grip while drawing, otherwise the braced
string), and a nocked arrow lies along the arrow line.

Layering, per pixel, from the canvas's part owners:
  - the string and arrow pass behind her body and near arm, in front of the far arm
    (they lie in a plane through her middle, beside her face);
  - the bow is in front of everything except the hand holding it (the fist wraps the
    grip), or, when the far hand holds it, behind her body but in front of that hand.
"""
import numpy as np

WOOD = [(58, 34, 22), (92, 58, 34), (133, 88, 47), (168, 122, 66), (201, 157, 94)]
LINE_WOOD = (36, 20, 12)
STRING = (222, 220, 210)
STRING_DK = (150, 146, 136)
SHAFT = [(110, 78, 44), (168, 128, 78), (200, 164, 110)]
HEAD = [(70, 72, 82), (130, 134, 146), (200, 204, 214)]
FLETCH = [(120, 40, 36), (186, 70, 58)]
GRIPWRAP = [(46, 26, 18), (78, 44, 30), (116, 70, 46)]

FAR_PARTS = {"upperarmF", "forearmF", "handF", "thighF", "kneeF", "calfF", "footF", "hair_back"}

def _unit(v):
    v = np.asarray(v, float); n = np.hypot(*v); return v / (n or 1)

def _line(p0, p1):
    x0, y0 = p0; x1, y1 = p1
    n = int(max(abs(x1 - x0), abs(y1 - y0))) + 1
    return {(int(round(x0 + (x1 - x0) * i / n)), int(round(y0 + (y1 - y0) * i / n))) for i in range(n + 1)}

def geometry(G, up, nock=None, half=14.0, draw=0.0, facing=1):
    """Points of the bow. G grip (riser centre), up: unit vector along the bow
    toward its upper tip (the hand's grip direction), draw 0..1."""
    up = _unit(up); d = np.array([-up[1], up[0]])        # up = screen up -> aim right
    if d[0] * facing < 0: d = -d
    G = np.asarray(G, float)
    bend = 3.2 + 3.6 * draw                                # how far the tips sit back (px)
    L = half * (1 - 0.06 * draw)
    limb = []
    for s in np.linspace(-1, 1, 41):
        back = bend * s * s
        recurve = 1.2 * max(0.0, abs(s) - 0.82) / 0.18        # the tips flip forward a little
        limb.append(G + up * s * L - d * back + d * recurve * (0.6 + 0.4 * draw))
    top, bot = limb[-1], limb[0]
    braced = G - d * (bend + 2.2)
    nk = np.asarray(nock, float) if nock is not None else braced
    return dict(limb=limb, top=top, bot=bot, nock=nk, up=up, d=d, G=G)

def draw(img, cv, G, up, nock=None, draw_amt=0.0, holder="hand", arrow=True):
    """Returns a copy of img (dict (x,y)->rgba) with the bow, string and arrow added."""
    g = geometry(G, up, nock, draw=draw_amt)
    out = dict(img)
    owner = cv.owner; names = [p[0] for p in cv.parts]
    def part(x, y):
        if 0 <= y < owner.shape[0] and 0 <= x < owner.shape[1] and owner[y, x] >= 0:
            return names[owner[y, x]]
        return None
    def behind_body(x, y):        # string / arrow: visible over empty space and the far side only
        p = part(x, y)
        return (x, y) not in img or p is None or p in FAR_PARTS
    def bow_ok(x, y):
        p = part(x, y)
        if (x, y) not in img or p is None: return True
        if holder == "hand": return p != "hand"
        return p in FAR_PARTS and p != "hair_back"
    W, H = owner.shape[1], owner.shape[0]
    def put(x, y, c, ok):
        if 0 <= x < W and 0 <= y < H and ok(x, y): out[(x, y)] = "#%02x%02x%02x" % tuple(c)
    # string (one pixel)
    s = _line(g["top"], g["nock"]) | _line(g["nock"], g["bot"])
    for x, y in s: put(x, y, STRING if draw_amt > 0.3 else STRING_DK, behind_body)
    # arrow: shaft from just behind the nock to past the riser
    if arrow:
        tail = g["nock"] - g["d"] * 1.0
        length = float(np.hypot(*(g["G"] - g["nock"]))) + 6.0   # the head stands past the riser
        tip = g["nock"] + g["d"] * length
        shaft = _line(tail, tip)
        on_arm = lambda x, y: behind_body(x, y) or part(x, y) in ("forearm", "hand", "upperarm")
        for x, y in shaft: put(x, y, SHAFT[1], on_arm)
        for k, c in ((0, HEAD[2]), (1, HEAD[1]), (2, HEAD[0])):
            q = tip - g["d"] * k; put(int(round(q[0])), int(round(q[1])), c, on_arm)
        h = tip - g["d"] * 1.5
        for side in (1, -1):
            q = h + g["up"] * side; put(int(round(q[0])), int(round(q[1])), HEAD[0], on_arm)
        for k in range(1, 4):                                   # fletching
            for side in (1, -1):
                q = g["nock"] + g["d"] * k + g["up"] * side * (0.8 if k < 3 else 0.6)
                put(int(round(q[0])), int(round(q[1])), FLETCH[k % 2], behind_body)
    # bow limbs: a 2-px core lit from the upper left, with a dark outline
    core = set()
    pts = g["limb"]
    for a, b in zip(pts, pts[1:]):
        core |= _line(a, b)
    thick = set(core)
    for x, y in core:                       # thicken toward the riser (limbs taper at the tips)
        t = abs(np.dot(np.array([x, y], float) - g["G"], g["up"])) / 14.0
        if t < 0.78: thick |= {(x + int(round(-g["d"][0])), y + int(round(-g["d"][1])))}
    grip = {p for p in thick if abs(np.dot(np.array(p, float) - g["G"], g["up"])) < 2.6}
    ring = set()
    for x, y in thick:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if (x + dx, y + dy) not in thick: ring.add((x + dx, y + dy))
    for x, y in ring: put(x, y, LINE_WOOD, bow_ok)
    for x, y in thick:
        lit = ((x, y - 1) not in thick) or ((x - 1, y) not in thick)
        c = WOOD[4] if lit else WOOD[2]
        if (x, y) in grip: c = GRIPWRAP[2] if lit else GRIPWRAP[1]
        put(x, y, c, bow_ok)
    for q in (g["top"], g["bot"]):          # horn nocks at the tips
        put(int(round(q[0])), int(round(q[1])), WOOD[0], bow_ok)
    return out

def arm_mask(cv, img, parts=("hand", "forearm")):
    """Pixels of her near hand and forearm plus their outline: these stay on top of
    a bow held in that hand (the fist wraps the grip)."""
    owner = cv.owner; names = [p[0] for p in cv.parts]
    H_, W_ = owner.shape
    own = {(x, y) for y in range(H_) for x in range(W_) if owner[y, x] >= 0 and names[owner[y, x]] in parts}
    edge = set()
    for x, y in own:
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                q = (x + dx, y + dy)
                if q in img and 0 <= q[1] < H_ and 0 <= q[0] < W_ and owner[q[1], q[0]] < 0: edge.add(q)
    return own | edge

def draw_tier(img, cv, name, G, up, nock=None, draw_amt=0.0, holder="hand", arrow=True):
    """Like draw(), with a tier's bow art (art/weapons/bows.py) for the limbs."""
    import os, sys
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "weapons"))
    import bows as BW
    up = _unit(up)
    if up[1] > 0: up = -up
    im, (ox, oy), (top, bot) = BW.held(name, draw_amt, G, up)
    d = np.array([-up[1], up[0]]);
    if d[0] < 0: d = -d
    out = dict(img)
    owner = cv.owner; names = [p[0] for p in cv.parts]
    H_, W_ = owner.shape
    def part(x, y):
        if 0 <= y < H_ and 0 <= x < W_ and owner[y, x] >= 0: return names[owner[y, x]]
        return None
    def behind_body(x, y):
        p = part(x, y); return (x, y) not in img or p in FAR_PARTS      # outlines count as her body
    on_arm = lambda x, y: behind_body(x, y) or part(x, y) in ("forearm", "hand", "upperarm")
    def put(x, y, c, ok):
        if 0 <= x < W_ and 0 <= y < H_ and ok(x, y): out[(x, y)] = "#%02x%02x%02x" % tuple(c[:3])
    braced = np.array(G) - d * 5.4
    nk = np.asarray(nock, float) if nock is not None else braced
    for x, y in _line(top, nk) | _line(nk, bot): put(x, y, STRING if draw_amt > 0.3 else STRING_DK, behind_body)
    if arrow and nock is not None:
        length = float(np.hypot(*(np.array(G) - nk))) + 6.0
        tip = nk + d * length
        for x, y in _line(nk - d, tip): put(x, y, SHAFT[1], behind_body)
        for k, c in ((0, HEAD[2]), (1, HEAD[1]), (2, HEAD[0])):
            q = tip - d * k; put(int(round(q[0])), int(round(q[1])), c, behind_body)
        for k in range(1, 4):
            for side in (1, -1):
                q = nk + d * k + up * side * (0.8 if k < 3 else 0.6)
                put(int(round(q[0])), int(round(q[1])), FLETCH[k % 2], behind_body)
    keep = arm_mask(cv, img) if holder == "hand" else set()
    def bow_ok(x, y):
        if (x, y) in keep: return False
        p = part(x, y)
        if (x, y) not in img or p is None: return True
        return True if holder == "hand" else (p in FAR_PARTS and p != "hair_back")
    h, w = im.shape[:2]
    for yy in range(h):
        for xx in range(w):
            if im[yy, xx, 3]: put(ox + xx, oy + yy, im[yy, xx], bow_ok)
    return out
