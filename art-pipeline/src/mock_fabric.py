"""Fabric family, Stone tier ("Rugged Fabric"): front mockups of two directions
from the brief (the user asked for B and C, 4 Dec; A, the hedge witch, is kept
for a higher fabric tier).

B "the unravelling wraps": strips of rough grey-green gauze wound round her over
the linen base, skin showing between the turns, loose ends hanging, a gauze
headwrap with long tails. The tease: one tug and it all comes undone.

C "the threadbare robe": a heavy moss-green wool robe and a crumpled pointed hat,
worn through at the sides and hips and torn up one thigh; the holes are patched
with sheer gauze (her skin shows through). The tease: the least skin of any set,
with the holes in exactly the wrong places.

Mockup only (front view). New here: Sheer, a garment that tints whatever is
under it instead of hiding it.
B and C are dicts slot -> [Garment]; render with tools/review/mock_fabric.py.
"""
import numpy as np
from garment import Garment, Cover, Shape
from forms import slices, ellipse, capsule, union

CX = 24.0
def d(x): return abs(x - CX)
def h(i, j, k=0):                                           # fixed pixel hash, 0..1
    return ((int(i) * 73856093) ^ (int(j) * 19349663) ^ (k * 83492791)) % 1000 / 1000.0

# ramps live in front.RAMPS (gauze, wool, felt, twine, wood, sheer_skin, sheer_bikini)
def register(front):
    """kept for the mockup scripts; the ramps are in front.RAMPS"""

def _hex(c): c = c.lstrip("#"); return np.array([int(c[i:i + 2], 16) for i in (0, 2, 4)], float)
def _mix(a, b, t):
    v = _hex(a) * (1 - t) + _hex(b) * t
    return "#%02x%02x%02x" % tuple(int(round(x)) for x in v)

class Sheer(Garment):
    """See-through cloth: each covered pixel keeps what's under it, tinted toward
    the gauze (front.RAMPS["sheer_<ramp>"], the same tone), so her shape shows
    through. Over anything without a sheer ramp it paints solid gauze."""
    def paint(self, cv, tone, img, ramps):
        R = ramps[self.material]
        tests = [p for p in self.pieces if isinstance(p, Cover)]
        for y in range(cv.h):
            for x in range(cv.w):
                o = cv.owner[y, x]
                if o < 0: continue
                name = cv.parts[o][0]; lx, ly = cv.local[y, x]
                if not any(c.parts(name) and c.test(lx, ly, name) for c in tests): continue
                under = img.get((x, y))
                for k in ("skin", "bikini"):
                    if under in ramps[k]:
                        img[(x, y)] = ramps["sheer_" + k][ramps[k].index(under)]; break
                else:
                    img[(x, y)] = R[min(max(tone[y, x], 1), len(R) - 1)]

TORSO = lambda n: n == "torso"
BREAST = lambda n: n.startswith("breast")
CHEST = lambda n: n == "torso" or n.startswith("breast")
ARM = lambda n: n.startswith("upperarm") or n.startswith("forearm")
FORE = lambda n: n.startswith("forearm") or n.startswith("hand")
THIGH = lambda n: n.startswith("thigh")
LEG = lambda n: n.startswith("thigh") or n.startswith("knee") or n.startswith("calf")
LOWER = lambda n: n.startswith("knee") or n.startswith("calf")
FOOT = lambda n: n.startswith("foot")

# =========================================================== B: unravelling wraps
def band(v, period, width):
    """wound bands: true on a band (width px), skin in the gap between turns"""
    return (v % period) < width

# head: a gauze band wound round the crown, knotted over her right ear (screen-left);
# two narrow tails hang from the knot down past her shoulder (a Shape: past her body)
def headwrap(x, y, p):
    if p not in ("fringe", "hair_back"): return False
    v = y + 0.12 * (x - CX)
    return 3.6 < v < 6.6 and not (5.0 < v < 5.5 and h(x, y, 3) > 0.4)
def headwrap_knot(x, y, p): return (x - (CX - 6.0)) ** 2 + (y - 6.8) ** 2 < 2.0
KNOT = (CX - 6.0, 6.8)
def _tail(X, Y, x0, drift, sway, ph, w, y1):
    t = np.clip((Y - KNOT[1]) / (y1 - KNOT[1]), 0, 1)
    c = x0 + drift * t + sway * np.sin(Y * 0.42 + ph) * t
    u = (X - c) / w
    return (np.abs(u) < 1) & (Y > KNOT[1]) & (Y < y1), u
def tails_form(X, Y):
    a, ua = _tail(X, Y, CX - 6.4, -2.0, 0.6, 0.0, 0.7, 30.0)
    b, ub = _tail(X, Y, CX - 7.0, -3.4, 0.7, 1.4, 0.6, 22.5)
    inside = a | b
    u = np.where(a, ua, ub)
    nx = u * 0.6 - 0.3; ny = np.zeros_like(X); nz = np.sqrt(np.clip(1 - nx * nx, 0.05, 1))
    return inside, nx, ny, nz

# top: one strip wound round the bust in overlapping turns (fully over the cups),
# then two looser turns round the ribs with skin between them, a strip over her
# left shoulder, and its loose end hanging from the lowest turn
def tv(x, y): return y - 0.30 * (x - CX)                 # turns slant down to screen-left
def chest_wrap(x, y, p):
    if BREAST(p): return True
    if p == "torso": return 21.4 < tv(x, y) < 27.6
    return False
def chest_seams(x, y, p):                                   # a darker line where one turn overlaps the next
    return 1 if CHEST(p) and 21.4 < tv(x, y) < 27.6 and abs(tv(x, y) % 2.1 - 2.0) < 0.5 else 0
def rib_turns(x, y, p):
    return p == "torso" and (band(tv(x, y) - 28.6, 3.2, 1.8) and 28.6 < tv(x, y) < 34.0)
def shoulder_strip(x, y, p):                                # over her left shoulder (screen-right) down to the bust
    if p not in ("torso", "neck", "upperarm1"): return False
    c = CX + 4.0 - (y - 18) * 0.18
    return abs(x - c) < 0.9 and 17.4 < y < 22.0
def chest_end_form(X, Y):                                   # the strip's loose end, hanging from the lowest turn
    c = CX + 3.0 + 0.10 * (Y - 33) + 0.4 * np.sin(Y * 0.8)
    inside = (np.abs(X - c) < 0.8) & (Y > 32.0) & (Y < 37.6 + 0.6 * np.sin(X * 2.6))
    return inside, (X - c) * 0.5, np.zeros_like(X), np.full_like(X, 0.85)

# gloves: wraps from the knuckles to mid-forearm, fingers bare, a short loose end at the wrist
def arm_wrap(x, y, p):
    if p.startswith("hand"): return y < 40.2
    if p.startswith("forearm"):
        s = -1 if x < CX else 1
        return y > 33.0 and band(y + 0.45 * s * (x - CX), 2.6, 1.7)
    return False
def wrist_end_form(X, Y):                                   # a loose end from her right wrist (screen-left)
    c = CX - 9.6 - 0.22 * (Y - 38)
    inside = (np.abs(X - c) < 0.55) & (Y > 37.6) & (Y < 42.6)
    return inside, np.full_like(X, -0.5), np.zeros_like(X), np.full_like(X, 0.85)

# bottom: a broad strip wound low round her hips over the linen in two turns,
# crossing in front, its end tucked through and hanging down the front as a narrow flap
def hv(x, y): return y + 0.40 * max(0.0, d(x) - 1.0)
def hip_wrap(x, y, p):
    if not (p == "torso" or THIGH(p)): return False
    return 36.4 < hv(x, y) < 38.2 or (38.9 < hv(x, y) < 40.0 and d(x) > 2.6)
def hip_seams(x, y, p): return 1 if abs(hv(x, y) - 37.3) < 0.45 else 0
def flap(x, y, p):
    if not (p == "torso" or THIGH(p)): return False
    return d(x + 0.4) < 1.5 - (y - 38) * 0.05 and 37.0 < y < 43.6 + 0.6 * np.sin(x * 2.1)

# legwear: her right leg (screen-left) wound from the ankle up to mid-thigh, her left
# only to below the knee; skin between the turns, the high wrap's end tucked under
def leg_wrap(x, y, p):
    if not LEG(p): return False
    left = x < CX
    top = 45.5 if left else 54.0
    if y < top: return False
    s = -1 if left else 1
    return band(y + 0.45 * s * (x - CX) + (0.7 if left else 0), 3.0, 2.0) or (y < top + 1.1)

# boots: foot wraps over the instep and ankle; bare toes
def foot_wrap(x, y, p):
    if FOOT(p): return y < 69.2
    return LOWER(p) and y > 65.2

B = {
    "accessory": [Garment("wrap tails", "gauze", layer=0, texture=lambda x, y, p: 1, pieces=[], shapes=[Shape("wrap_tails", tails_form, behind=("hair_back",))]),
                  Garment("headwrap", "gauze", layer=3, pieces=[Cover({"fringe", "hair_back"}, headwrap),
                                                                Cover({"fringe", "hair_back", "wrap_tails", "face"}, headwrap_knot)])],
    "top": [Garment("chest wrap", "gauze", layer=1, texture=chest_seams, pieces=[
                Cover(CHEST, chest_wrap), Cover({"torso"}, rib_turns), Cover({"torso", "neck", "upperarm1"}, shoulder_strip)]),
            Garment("chest end", "gauze", layer=1, pieces=[], shapes=[Shape("chest_end", chest_end_form)])],
    "gloves": [Garment("arm wraps", "gauze", layer=1, pieces=[Cover(FORE, arm_wrap)]),
               Garment("wrist end", "gauze", layer=1, pieces=[], shapes=[Shape("wrist_end", wrist_end_form, edge=False)])],
    "bottom": [Garment("hip wrap", "gauze", layer=1, texture=hip_seams, pieces=[
                   Cover(lambda n: n == "torso" or THIGH(n), hip_wrap), Cover(lambda n: n == "torso" or THIGH(n), flap)])],
    "legwear": [Garment("leg wraps", "gauze", layer=1, pieces=[Cover(LEG, leg_wrap)])],
    "boots": [Garment("foot wraps", "gauze", layer=1, pieces=[Cover(lambda n: FOOT(n) or LOWER(n), foot_wrap)])],
}

# =========================================================== C: threadbare robe
# (kept for a later fabric tier) head: a crumpled pointed hat, the tip bent over to her left, a gauze patch on the crown
def hat_form(X, Y):
    brim = (((X - CX - 0.3) / 10.2) ** 2 + ((Y - 6.4) / 1.55) ** 2 < 1)
    # cone from the brim up; the tip bends toward screen-right
    t = np.clip((6.0 - Y) / 6.0, 0, 1)                      # 0 at the brim, 1 at the top row
    cx = CX + 0.4 + 5.2 * t ** 2.2
    hw = 5.0 * (1 - t) ** 0.9 + 0.6
    cone = (np.abs(X - cx) < hw) & (Y < 6.4) & (Y > 0.2)
    dent = (np.abs(X - (CX + 2.0)) < 0.8) & (Y > 2.6) & (Y < 3.6)     # a crumple in the cone
    inside = (brim | cone)
    nx = np.where(cone & ~brim, (X - cx) / np.maximum(hw, 0.5), (X - CX) / 10.2)
    ny = np.where(brim, -0.6, -0.2) + 0.5 * dent
    nz = np.sqrt(np.clip(1 - nx * nx - ny * ny, 0.05, 1))
    return inside, nx, ny, nz
def hat_band(x, y, p): return p == "hat" and 4.5 < y < 5.5 and d(x - 0.3) < 4.8
def hat_patch(x, y, p): return p == "hat" and (x - (CX - 1.6)) ** 2 / 2.4 + (y - 3.2) ** 2 / 1.1 < 1
def hat_creases(x, y, p):
    return 1 if p == "hat" and y < 4.4 and np.sin((x - CX) * 1.6 + y * 0.9) > 0.8 else 0
def brim_shadow(x, y, p): return y < 9.6

# top: the bodice and long sleeves, a deep V to the sternum laced across with twine,
# worn through under both arms (a ragged hole at the side of each breast) and over
# her right hip; every hole patched with gauze, the stitches showing round it
def _belly_r(x, y):                                       # a ragged hole worn through over her navel
    return ((x - (CX + 0.4)) / 2.3) ** 2 + ((y - 32.2) / 2.0) ** 2 - 0.22 * np.sin(x * 2.7 + y * 1.3)
def side_hole(x, y, p): return p == "torso" and _belly_r(x, y) < 1
def side_hole_rim(x, y, p): return p == "torso" and 1 <= _belly_r(x, y) < 1.7 and int(x + y) % 2 == 0
V_END = 23.9      # (was 28.0) the V stops at the top of her cups, so no linen shows in it (user, 4 Dec)
def v_open(y): return 0.6 + (y - 17.4) * 0.36
def bodice(x, y, p):
    if p == "neck": return y > 16.9 and d(x) > v_open(y) - 0.2
    if ARM(p): return True
    if CHEST(p):
        return y > 16.8 and not (y < V_END and d(x) < v_open(y))
    return False
def bodice_holes(x, y, p): return side_hole(x, y, p) or (p == "torso" and _hip_r(x, y) < 1)   # the robe is worn through at the hip too (no wool, so her skin shows in the patch)
def v_lacing(x, y, p):                                     # twine laced across the V
    if not CHEST(p) or not (18.5 < y < 28.5): return False
    o = v_open(y)
    k = int(y) - 19
    return k >= 0 and k % 3 == 0 and d(x) < o + 0.4 and y < 24
def sleeve_folds(x, y, p):
    return 1 if ARM(p) and np.sin(y * 1.3 + (x - CX) * 0.4) > 0.75 else 0
def sleeve_cuff(x, y, p): return p.startswith("forearm") and y > 37.4


# head (v2, user 4 Dec: the hat is saved for a later tier): a twisted band of the
# robe's wool worn low across her brow, over the fringe, wound with twine and
# set with one small plain stone at the centre of her forehead (user: green band, a simple inlaid stone, nothing fancy). Stone's
# headband rides high on the crown in hide with a rough grey stone; this one sits
# low, is cloth, and its stone is smooth and glassy.
def cb_y(x): return 7.7 + 0.03 * (x - CX) ** 2 - 0.1 * (x - CX) * 0
def circlet(x, y, p):
    if p not in ("fringe", "hair_back", "face"): return False
    return abs(y - cb_y(x)) < 0.75
def circlet_twist(x, y, p): return 1 if int(x + 0.0) % 3 == 0 else 0
def circlet_twine(x, y, p): return abs(y - cb_y(x)) < 0.75 and abs(x - CX) in (2.5, 3.5) or (2.0 < abs(x - CX) < 3.0 and abs(y - cb_y(x)) < 0.75)
def pebble(x, y, p): return ((x - CX) / 1.1) ** 2 + ((y - 7.9) / 1.2) ** 2 < 1
def pebble_glint(x, y, p): return 0 if (int(x) == int(CX) - 1 and int(y) == 7) else 1

# bottom: the skirt, ankle length, flaring past her legs (a Shape), rope belt tied
# low with a hanging end; torn up the front of her left thigh (screen-right) to the
# hip, the tear left open; a patched hole over her right hip (screen-left)
SKIRT_W = [(33.6, 5.3), (36.0, 6.8), (38.0, 7.6), (41.0, 8.0), (46.0, 8.2), (52.0, 8.4), (58.0, 8.6), (63.0, 8.8), (66.5, 9.0)]
def skirt_hem(X): return 66.6 - 1.0 * (((np.floor(X) % 5) == 2) | (np.abs(X - CX) > 6.6))           # worn hem: a notch every few pixels
def tear(X, Y):                                             # open slit: from the hem to the hip, slanting
    c = CX + 4.6 - (66.0 - Y) * 0.04
    w = np.clip((Y - 38.0) / 28.0, 0, 1) * 2.6 + 0.25 * np.sin(Y * 1.3) * (Y > 40)
    return (np.abs(X - c) < w) & (Y > 38.0)
_skirt = slices(CX, SKIRT_W, top=lambda X: 33.6 + 0 * X, bottom=skirt_hem)
def skirt_form(X, Y):
    inside, nx, ny, nz = _skirt(X, Y)
    inside = inside & ~tear(X, Y) & ~(_hip_r(X, Y) < 1)
    return inside, nx, ny * 0.4, nz
def skirt_folds(x, y, p):
    return 1 if p == "skirt" and y > 41 and np.sin((x - CX) * 1.45 + 0.4 + 0.08 * (y - 40)) > 0.7 else 0
def _hip_r(x, y): return ((x - (CX - 3.6)) / 1.6) ** 2 + ((y - 40.2) / 2.0) ** 2 - 0.2 * np.sin(x * 2.3 + y)
def hip_hole(x, y, p): return _hip_r(x, y) < 1
def hip_hole_rim(x, y, p):
    return p == "skirt" and 1 <= _hip_r(x, y) < 1.8 and int(x + y) % 2 == 0
def tear_frays(x, y, p):                                    # threads hanging across the tear's edges
    if p != "skirt": return False
    c = CX + 4.6 - (66.0 - y) * 0.04
    w = np.clip((y - 38.0) / 28.0, 0, 1) * 2.6
    return False                                           # (tried: loose threads; read as stray pixels)
def rope_y(x): return 34.6 + 0.30 * max(0.0, d(x) - 1.0) * (-1) + 0.03 * d(x) ** 2
def rope(x, y, p): return p in ("skirt", "torso") and abs(y - rope_y(x)) < 0.65
def rope_knot(x, y, p): return p in ("skirt", "torso") and (x - (CX - 2.4)) ** 2 + (y - 35.0) ** 2 < 1.3
def rope_end(x, y, p):
    c = CX - 2.6 - 0.12 * (y - 35)
    return p == "skirt" and abs(x - c) < 0.55 and 35.5 < y < 42.5

# gloves: twine bracelets strung with wooden beads, a ring
def bead_cord(x, y, p): return p.startswith("forearm") and 36.0 < y < 37.0 and h(x, y, 13) < 0.6
def beads(x, y, p): return p.startswith("forearm") and 36.0 < y < 37.0 and h(x, y, 13) >= 0.6

# legwear: slouched knee socks of the same wool, darned at the knee
def socks(x, y, p): return LOWER(p) and y > 57.0 + 0.6 * np.sin(x * 2.0)
def sock_ribs(x, y, p): return 1 if LOWER(p) and 56.6 < y < 59.4 and int(x) % 2 == 0 else 0

# boots: soft felt slippers, the toe turned up a little
def slipper(x, y, p): return FOOT(p) or (LOWER(p) and y > 66.6)

def _patch(test):  # a gauze patch over a hole (Sheer: her skin shows through)
    return test

C = {
    "accessory": [Garment("circlet", "wool", layer=4, pieces=[Cover({"fringe", "hair_back", "face"}, circlet)]),
                  Garment("inlaid stone", "stone", layer=6, pieces=[Cover({"fringe", "hair_back", "face"}, pebble)])],
    "top": [Garment("bodice", "wool", layer=1, texture=sleeve_folds, pieces=[
                Cover(lambda n: n == "neck" or CHEST(n) or ARM(n), lambda x, y, p: bodice(x, y, p) and not bodice_holes(x, y, p))]),
            Sheer("bodice patches", "gauze", layer=2, pieces=[Cover(CHEST, side_hole)]),
            Garment("patch stitches", "twine", layer=2, pieces=[Cover(CHEST, side_hole_rim)]),
            Garment("v lacing", "twine", layer=2, texture=lambda x, y, p: 2, pieces=[Cover(CHEST, v_lacing)]),
            Garment("cuffs", "wool", layer=2, texture=lambda x, y, p: 1, pieces=[Cover(lambda n: n.startswith("forearm"), sleeve_cuff)])],
    "gloves": [Garment("bead cord", "twine", layer=3, pieces=[Cover(lambda n: n.startswith("forearm"), bead_cord)]),
               Garment("beads", "wood", layer=3, pieces=[Cover(lambda n: n.startswith("forearm"), beads)])],
    "bottom": [Garment("skirt", "wool", layer=1, texture=skirt_folds, pieces=[], shapes=[
                   Shape("skirt", skirt_form, behind=("hand-1", "hand1", "forearm-1", "forearm1"))]),
               Sheer("hip patch", "gauze", layer=2, pieces=[Cover(lambda n: n == "torso" or THIGH(n), hip_hole)]),
               Garment("hip stitches", "twine", layer=2, pieces=[Cover({"skirt"}, hip_hole_rim)]),
               Garment("tear frays", "wool", layer=2, pieces=[Cover({"skirt"}, tear_frays)]),
               Garment("rope belt", "twine", layer=3, pieces=[Cover({"skirt", "torso"}, rope), Cover({"skirt", "torso"}, rope_knot), Cover({"skirt"}, rope_end)])],
    "legwear": [Garment("socks", "felt", layer=1, texture=sock_ribs, pieces=[Cover(LOWER, socks)])],
    "boots": [Garment("slippers", "felt", layer=2, pieces=[Cover(lambda n: FOOT(n) or LOWER(n), slipper)])],
}
