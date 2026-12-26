"""Fabric family, Stone tier ("Rugged Fabric"): "the threadbare robe" (direction
C picked 4 Dec; front mockup v2 approved with a green wool band and one plain
stone in place of the hat, which is saved for a later fabric tier).

A heavy moss-wool robe worn so thin it has gone through over her navel and
inner hip (the holes patched with see-through gauze, her skin showing through)
and torn open up her left thigh to the hip. Laced V neck, long sleeves, rope
belt; wooden-bead bracelets; slouched knee socks; felt slippers.

PIECES is the front view (wardrobe), from mock_fabric.C; SIDE is the side view
(every animation frame). In the side view the near leg is her left, so the tear
is on the near side: from mid-thigh down her near leg is drawn over the skirt.
The skirt is a per-frame Shape: the hull of her hips and both legs down to the
ankles, so it spans her stride like a long robe and follows every pose.
"""
import numpy as np
from scipy.spatial import ConvexHull
from garment import Garment, Cover, Shape
from forms import apply, to_rest, rot_about, compose, translate
import mock_fabric as M
from mock_fabric import Sheer, h

def register(front):
    M.register(front)

PIECES = M.C

# ======================================================== SIDE (gameplay)
# side rest coordinates (rig_side.py): facing right, x grows forward.
FAR_DX = -1.3
def _fx(x, part): return x - FAR_DX if part.endswith("F") else x
ARMS = {"upperarm", "forearm", "upperarmF", "forearmF"}
CHEST = {"torso", "breast"}

# ---- head: a green wool band low across the brow, one plain stone at the forehead
def s_band_y(x): return 7.4 - 0.10 * (x - 22.0)            # dips a little toward the front
def s_band(x, y, p): return abs(y - s_band_y(x)) < 0.75
def s_stone(x, y, p): return ((x - 26.2) / 1.2) ** 2 + ((y - 7.4) / 1.1) ** 2 < 1

# ---- top: bodice and long sleeves; the V shows a sliver of her chest at the front,
# laced across with twine; the hole over her navel, patched with gauze
def s_v(y): return 23.0 + (y - 17.0) * 0.45                # skin in front of this x, high on her chest
def s_bodice(x, y, p):
    if p in ARMS: return True
    if p == "neck": return y > 16.9 and x < s_v(y) - 0.6
    if p in CHEST: return y > 16.8 and not (y < 21.6 and x > s_v(y)) and not s_belly(x, y, p)
    return False
def s_lacing(x, y, p): return p in CHEST and int(y) == 19 and x > s_v(y) - 0.5
def _belly_r(x, y): return ((x - 23.3) / 1.3) ** 2 + ((y - 31.8) / 1.8) ** 2 - 0.2 * np.sin(x * 2.7 + y * 1.3)
def s_belly(x, y, p): return p == "torso" and _belly_r(x, y) < 1
def s_belly_rim(x, y, p): return p == "torso" and 1 <= _belly_r(x, y) < 1.8 and int(x + y) % 2 == 0
def s_folds(x, y, p): return 1 if p in ARMS and np.sin(y * 1.3 + x * 0.4) > 0.75 else 0
def s_cuff(x, y, p): return p.startswith("forearm") and y > 37.4

# ---- gloves: twine bracelets strung with wooden beads
def s_cord(x, y, p): return 36.0 < y < 37.0 and h(x, y, 13) < 0.6
def s_beads(x, y, p): return 36.0 < y < 37.0 and h(x, y, 13) >= 0.6

# ---- bottom: the skirt (per frame), a rope belt with its end hanging in front
SLIT_Y = 42.6          # rest y on her near thigh where the tear begins (mid-thigh)
HEM_Y = 65.6           # rest y of the hem on the shin
# Three pieces, all named "skirt" (no seams between them), each riding her bones,
# so the cloth visibly moves with her legs (user, 4 Dec: the first try read as a
# rigid skirt her legs glitched through):
#   yoke      waist to mid-thigh, over both thighs (hull of hips and thighs)
#   near leg  a panel hanging around her near leg (thigh, then shin bone), cut open
#             down the front: the tear. Her leg shows in the slit and the cut
#             edges outline it, and the panel swings with the leg.
#   drape     the cloth between: from the yoke down to the far leg's hem and the
#             near panel's back edge, behind the near leg. Its folds lean toward
#             the legs, so they shift as she strides.
def _axis(y, a, b, ya, yb):
    t = np.clip((y - ya) / (yb - ya), 0, 1); return a + (b - a) * t, t
def _thigh_pan(x, y, near):
    c, t = _axis(y, 21.4, 22.7, 38.8, 52.0)
    half = 3.75 - 1.65 * t + 1.4 + 0.9 * t                       # the leg plus the cloth hanging round it
    m = (np.abs(x - c) < half) & (y > 38.0) & (y < 53.2)
    if near:                                                     # the tear: open from SLIT_Y, wider toward the knee
        edge = np.where(y < SLIT_Y, half, half - (y - SLIT_Y) * 1.5)
        m &= (x - c) < np.maximum(edge, -1.2)
    return m
def _shin_pan(x, y, near):
    c, t = _axis(y, 22.9, 21.9, 52.4, 66.4)
    half = 2.0 - 0.9 * t + 2.3 + 1.6 * t                          # flares toward the hem
    m = (np.abs(x - c) < half) & (y > 51.4) & (y < HEM_Y + 0.4 * np.sin(x * 2.1))
    if near:
        m &= (x - c) < -1.0 - (y - 52.4) * 0.04
    return m
HANG = 0.45           # below the knee the cloth only follows the shin part-way, the rest hangs straight down
DRAG = 0.65          # the drape reaches only part-way toward the far leg: a leg kicked far back steps out of it
TRAIL = 0.8           # and trails behind her motion like the hair (the cape bone's sway)
def _trail(T, y=62.0):
    """how far the hair/cape springs pull cloth back at rest height y this frame (world px)"""
    cx, cy = apply(T["cape"], 21.0, y); bx, by = apply(T["body"], 21.0, y)
    return (cx - bx) * TRAIL, 0.0
HEM_SWING = 1.0      # how much of the hem spring's lag the cloth below the knee takes
def _hung(T, sfx, dx):
    """the shin's transform turned part-way back to hanging straight, about the knee,
    then swung about the knee by the hem spring (so the hem keeps moving a beat after
    the leg changes direction), plus the trail"""
    Ts = T["shin" + sfx]; a, b, c, d, _, _ = Ts
    ang = np.degrees(np.arctan2(c, a))
    kx, ky = apply(Ts, 22.9 + dx, 52.4)
    Th = compose(rot_about(kx, ky, -HANG * ang), Ts)
    lag = T.get("hem" + sfx)
    if lag is not None and HEM_SWING:
        hx, hy = apply(Th, 21.9 + dx, 66.4); vx, vy = hx - kx, hy - ky
        lx, ly = lag[4] * HEM_SWING, lag[5] * HEM_SWING
        sw = np.degrees(np.arctan2(vy + ly, vx + lx) - np.arctan2(vy, vx))
        Th = compose(rot_about(kx, ky, sw), Th)
    tx, ty = _trail(T)
    return compose(translate(tx, ty), Th)
def _leg_panel(T, sfx, near):
    dx = FAR_DX if sfx else 0.0
    Tt, Ts = T["thigh" + sfx], _hung(T, sfx, dx)
    def f(X, Y):
        tx, ty = to_rest(Tt, X, Y); sx, sy = to_rest(Ts, X, Y)
        return _thigh_pan(tx - dx, ty, near) | _shin_pan(sx - dx, sy, near)
    return f
def _hull(pts):
    eq = ConvexHull(np.array(pts, float)).equations
    def inside(X, Y):
        m = np.ones(np.shape(X), bool)
        for a, b, c in eq: m &= a * X + b * Y + c <= 1e-6
        return m
    return inside
def _norm(X, rx, k=0.9):
    nx = np.clip(rx, -1, 1) * k
    return nx, np.zeros_like(X) + 0.1, np.sqrt(np.clip(1 - nx * nx - 0.01, 0.05, 1))
def _yoke(cv):
    T = cv.pose_T
    P = lambda b, x, y: apply(T[b], x, y)
    pts = [P("body", 16.9, 33.4), P("body", 25.2, 33.2), P("root", 16.2, 38.4), P("root", 25.6, 38.0)]
    for sfx, dx in (("", 0.0), ("F", FAR_DX)):
        for y in (41.0, SLIT_Y + 0.6):
            c, t = _axis(y, 21.4, 22.7, 38.8, 52.0); half = 3.75 - 1.65 * t + 1.4 + 0.9 * t
            pts += [P("thigh" + sfx, c + dx - half, y), P("thigh" + sfx, c + dx + half, y)]
    ins = _hull(pts)
    def f(X, Y):
        rx, _ = to_rest(T["root"], X, Y)
        return (ins(X, Y),) + _norm(X, (rx - 21.0) / 5.0)
    return f
def _near(cv):
    T = cv.pose_T; pan = _leg_panel(T, "", True)
    def f(X, Y):
        tx, _ = to_rest(T["thigh"], X, Y)
        return (pan(X, Y),) + _norm(X, (tx - 21.0) / 4.0)
    return f
def _drape(cv):
    T = cv.pose_T
    P = lambda b, x, y: apply(T[b], x, y)
    HF, HN = _hung(T, "F", FAR_DX), _hung(T, "", 0.0)
    hip = P("root", 20.8, 39.0)
    pts = [P("root", 16.4, SLIT_Y), P("root", 25.4, SLIT_Y), P("thigh", 21.4 - 4.0, SLIT_Y)]
    for y in (52.4, HEM_Y - 0.3):
        c, t = _axis(y, 22.9, 21.9, 52.4, 66.4); half = 2.0 - 0.9 * t + 2.3 + 1.6 * t
        for q in (apply(HF, c + FAR_DX - half, y), apply(HF, c + FAR_DX + half, y)):   # round the far leg (hung),
            pts.append((hip[0] + (q[0] - hip[0]) * DRAG, q[1]))                          # and only part-way out to it
        pts += [apply(HN, c - half, y)]                                           # the near panel's back edge
    ins = _hull(pts)
    a0, a1 = apply(HF, 22.9 + FAR_DX, 52.4), apply(HF, 21.9 + FAR_DX, 66.4)
    b0, b1 = apply(HN, 22.9, 52.4), apply(HN, 21.9, 66.4)
    def f(X, Y):
        m = ins(X, Y + 0.4 * np.sin(X * 1.9))
        # folds run from the hips toward each hem, so they swing with the legs
        t = np.clip((Y - a0[1]) / max(a1[1] - a0[1], 1), 0, 1)
        cF = a0[0] + (a1[0] - a0[0]) * t; cN = b0[0] + (b1[0] - b0[0]) * t
        mid = (cF + cN) / 2
        nx = 0.45 * np.sin((X - mid) * 1.5) + 0.25 * np.clip((X - mid) / 6.0, -1, 1)
        return (m,) + _norm(X, nx, 1.0)
    return f
NEAR_ARM = ("upperarm", "forearm", "hand")
NEAR_LEG = ("thighN", "kneeN", "calfN", "footN")
SKIRT = {"skirt"}          # yoke, near panel and drape share the name, so no seams between them
def s_skirt_folds(x, y, p): return 0          # folds come from the pieces' normals (they move with her legs)
def s_rope_y(x): return 34.6 + (24.0 - x) * 0.10
def s_rope(x, y, p): return abs(y - s_rope_y(x)) < 0.65
def s_knot(x, y, p): return (x - 24.6) ** 2 + (y - 35.0) ** 2 < 1.3
def s_rope_end(x, y, p): return abs(x - (24.9 + 0.1 * (y - 35))) < 0.55 and 35.5 < y < 42.0

# ---- legwear: slouched wool knee socks, ribbed at the top
def s_sock(x, y, p): return y > 57.0 + 0.6 * np.sin(x * 2.0)
def s_sock_ribs(x, y, p): return 1 if 56.6 < y < 59.4 and int(x) % 2 == 0 else 0

# ---- boots: felt slippers
def s_slipper(x, y, p): return p.startswith("foot") or y > 66.6

LOWER = {"kneeN", "kneeF", "calfN", "calfF"}
SIDE = {
    "accessory": [Garment("band", "wool", layer=4, texture=lambda x, y, p: 1, pieces=[Cover({"head", "hair", "hair_back"}, s_band)]),
                  Garment("inlaid stone", "stone", layer=6, pieces=[Cover({"head", "hair"}, s_stone)])],
    "top": [Garment("bodice", "wool", layer=1, texture=s_folds, pieces=[
                Cover(CHEST | ARMS | {"neck"}, s_bodice)]),
            Sheer("belly patch", "gauze", layer=2, pieces=[Cover({"torso"}, s_belly)]),
            Garment("patch stitches", "twine", layer=2, pieces=[Cover({"torso"}, s_belly_rim)]),
            Garment("v lacing", "twine", layer=2, texture=lambda x, y, p: 2, pieces=[Cover(CHEST, s_lacing)]),
            Garment("cuffs", "wool", layer=2, texture=lambda x, y, p: 1, pieces=[Cover({"forearm", "forearmF"}, s_cuff)])],
    "gloves": [Garment("bead cord", "twine", layer=3, pieces=[Cover({"forearm", "forearmF"}, s_cord)]),
               Garment("beads", "wood", layer=3, pieces=[Cover({"forearm", "forearmF"}, s_beads)])],
    "bottom": [Garment("skirt", "wool", layer=1, texture=s_skirt_folds, pieces=[], shapes=[
                   Shape("skirt", _drape, behind=NEAR_ARM + NEAR_LEG, per_frame=True, edge=False),
                   Shape("skirt", _near, behind=NEAR_ARM, per_frame=True),
                   Shape("skirt", _yoke, behind=NEAR_ARM, per_frame=True, edge=False)]),
               Garment("rope belt", "twine", layer=3, pieces=[
                   Cover(SKIRT | {"torso"}, s_rope, frame="root"), Cover(SKIRT | {"torso"}, s_knot, frame="root"),
                   Cover(SKIRT | {"torso", "thighN"}, s_rope_end, frame="root")])],
    "legwear": [Garment("socks", "felt", layer=1, texture=s_sock_ribs, pieces=[Cover(LOWER, s_sock)])],
    "boots": [Garment("slippers", "felt", layer=2, pieces=[Cover(LOWER | {"footN", "footF"}, s_slipper)])],
}
