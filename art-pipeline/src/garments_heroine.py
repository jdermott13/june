"""The heroine's garments as data. The base bikini is the always-on layer
(content rule R-COVER); armor sets are added here later with the same pieces.

Coordinates are rest-pose pixels: front view (S) is 48x72 with the centre line
at x = 24; side view (E) uses the side rig's rest pose."""
from garment import Garment, Cover, Strap

CX = 24.0

def _weave(px, py, part):
    """linen: a faint darker thread every other row, offset row to row"""
    i, j = int(px // 1), int(py // 1)
    return 1 if j % 2 == 0 and (i + j // 2) % 3 == 0 else 0

# knots where the ties end at the hips: rest-pose pixels, two tones darker
KNOTS_FRONT = {(18, 35), (30, 35), (17, 36), (31, 36)}
KNOTS_SIDE = {(19, 36), (19, 37)}
def _tex(knots):
    return lambda px, py, part: 2 if (int(px // 1), int(py // 1)) in knots else _weave(px, py, part)
def _knot(knots):
    return lambda px, py, part: (int(px // 1), int(py // 1)) in knots

# ------------------------------------------------------------------ front (S)
def _cup_front(px, py, part):
    bx = CX + (3.6 if px > CX else -3.6)
    u = (px - bx) / 3.05; v = (py - 24.4) / 2.85
    inward = (CX - bx) * (px - bx) > 0        # cleavage side of the breast
    a = abs(u)
    edge = -0.85 + (1.2 * a if inward else 0.3 * max(0, a - 0.35))   # triangle cup
    return v > edge

def _thong_front(px, py, part):
    d = abs(px - CX)
    half = 2.4 - (py - 36.2) * 0.36              # front triangle narrows to the crotch
    if 36.2 < py < 41.4 and d < max(half, 0.6):
        return True
    return d >= 2.0 and abs(py - (36.4 - (d - 2.2) * 0.42)) < 0.55   # side strings rise to the hip

BIKINI_FRONT = Garment("bikini", "bikini", layer=0, covers=("breasts", "groin"), texture=_tex(KNOTS_FRONT), pieces=[
    Cover({"torso"}, _knot(KNOTS_FRONT)),
    Cover(lambda n: n.startswith("breast"), _cup_front),
    Cover({"torso"}, lambda x, y, p: 26.9 < y < 27.9),                          # under-bust string
    Cover({"torso"}, lambda x, y, p: abs(x - CX) < 0.9 and 23.5 < y < 26.5),    # centre gore
    Cover({"torso", "thigh-1", "thigh1"}, _thong_front),
    # halter straps from each cup's top point to the side of the neck
    Strap((CX - 3.3, 22.5), (CX - 2.1, 17.0), bow=-0.45, sample_rows=(22, 23, 24), sample_cols=(19, 20, 21)),
    Strap((CX + 3.3, 22.5), (CX + 2.1, 17.0), bow=0.45, sample_rows=(22, 23, 24), sample_cols=(26, 27, 28)),
])

# ------------------------------------------------------------------ side (E)
def _cup_side(px, py, part):
    u = (px - 26.1) / 2.95; v = (py - 24.4) / 2.85
    return v > -0.8 + 0.25 * max(0, -u)

def _torso_side(px, py, part):
    if 26.7 < py < 27.7 and px > 19.0:                        # under-bust string, round to the back
        return True
    if abs(py - (36.7 - (25.4 - px) * 0.24)) < 0.55:          # thong side string
        return True
    return 36.6 < py < 41.0 and px > 23.3 + (py - 36.6) * 0.25   # front triangle

BIKINI_SIDE = Garment("bikini", "bikini", layer=0, covers=("breasts", "groin"), texture=_tex(KNOTS_SIDE), pieces=[
    Cover({"torso"}, _knot(KNOTS_SIDE)),
    Cover({"breast"}, _cup_side),
    Cover({"torso"}, _torso_side),
    Strap((25.6, 22.2), (22.6, 17.2), bone="body", bone_a="breast", sample_rows=(22, 23),
          sample_cols=(25, 26, 27), hosts={"torso", "neck", "breast"}),
])


# the base split in halves, for pieces that replace only one (Garment.replaces):
# the same pieces as above, so either half paints exactly as in the whole base
def _half(name, base, keep):
    g = Garment(name, "bikini", layer=0, covers=(name,), texture=base.texture, pieces=[base.pieces[i] for i in keep])
    return g
BASE_FRONT = {"breasts": _half("breasts", BIKINI_FRONT, (1, 2, 3, 5, 6)), "groin": _half("groin", BIKINI_FRONT, (0, 4))}
# side: the torso cover mixes both halves (under-bust string; thong string and front), so split it
def _ub_side(px, py, part): return 26.7 < py < 27.7 and px > 19.0
def _thong_side(px, py, part): return _torso_side(px, py, part) and not _ub_side(px, py, part)
BASE_SIDE = {"breasts": Garment("breasts", "bikini", layer=0, covers=("breasts",), texture=BIKINI_SIDE.texture,
                                pieces=[BIKINI_SIDE.pieces[1], Cover({"torso"}, _ub_side), BIKINI_SIDE.pieces[3]]),
             "groin": Garment("groin", "bikini", layer=0, covers=("groin",), texture=BIKINI_SIDE.texture,
                              pieces=[BIKINI_SIDE.pieces[0], Cover({"torso"}, _thong_side)])}

def base_for(outfit, view="front"):
    """the base garments to paint under this outfit: all of it, half, or none"""
    from garment import replaced_halves
    gone = replaced_halves(outfit)
    if not gone: return [BIKINI_FRONT if view == "front" else BIKINI_SIDE]
    halves = BASE_FRONT if view == "front" else BASE_SIDE
    return [g for k, g in halves.items() if k not in gone]
