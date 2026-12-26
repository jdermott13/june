"""June's poses (review v1). Each entry is a pose for june_pose.render.
Angle convention (june_pose): positive swings a limb IN toward her middle."""
import numpy as np
import june_pose as P
from forms import ellipse, capsule, union

CX = P.CX

POSES = {}

# ------------------------------------------------------------------ 1 standing
POSES["stand_A"] = {}                                   # the locked stance
POSES["stand_B"] = {                                    # hands clasped in front
    "arm": {-1: (8, 58, 14, 0.8), 1: (8, 60, 14, 0.8)},
    "front_arms": (-1, 1), "front_order": (1, -1),
}

# ------------------------------------------------------------------ kiss
POSES["kiss_A"] = {                                     # tiptoe, hands behind her back
    "root": (0, -4), "foot_k": 1.6, "face": "kiss",
    "arm": {-1: (6, 50, 0, 0.6), 1: (6, 50, 0, 0.6)},
    "arm_layer": {-1: "mid/back", 1: "mid/back"},
}
POSES["kiss_B"] = {                                     # hands up on your chest
    "root": (0, -4), "foot_k": 1.6, "face": "kiss",
    "arm": {-1: (-18, 195, 0, 0.4), 1: (-18, 195, 0, 0.4)},
}

# ------------------------------------------------------------------ modeling
POSES["model_A"] = {                                    # hand on hip, hand behind head
    "face": "flirty",
    "arm": {-1: (-130, -80, 0, 0.8), 1: (-28, 105, 20, 0.62)},
    "arm_layer": {-1: "behind_head"},
    "leg": {-1: (6, -4, 0), 1: (-4, 3, 0)},
}
POSES["model_B"] = {                                    # both hands on hips
    "face": "happy",
    "arm": {-1: (-28, 105, 20, 0.62), 1: (-28, 105, 20, 0.62)},
    "leg": {-1: (-2, 0, 0), 1: (9, -14, 4)},
}


# ------------------------------------------------------------------ sitting (chair, couch: same pose, seat height differs)
SIT = dict(body=(0, 14), front_legs=True, thigh_briefs=False)
# v4 (7 Dec, the person: seats looked far too tall): thighs level, pointing at you, so her
# knees sit at seat height. Only the thighs change (k 0.5 -> 0.08); her upper body, hands and
# props are where they were, her calves and feet come up 12 rows. Seat 56 -> 43 px above her feet.
SIT_K, CROSS_K = 0.08, 0.18
POSES["sit_A"] = dict(SIT, **{                          # knees together, hands folded in her lap
    "leg": {-1: (3, -3, 0, SIT_K), 1: (3, -3, 0, SIT_K)},
    "arm": {-1: (6, 40, 20, 0.62), 1: (6, 42, 20, 0.62)},
    "front_arms": (-1, 1), "front_order": (1, -1),
})
POSES["sit_B"] = dict(SIT, **{                          # legs crossed, hands on her knee
    "leg": {-1: (24, -34, 6, CROSS_K), 1: (4, -4, 0, SIT_K)},
    "thigh_order": (1, -1), "cross": True, "separate": ("thigh-1", "calf-1", "foot-1"),
    "arm": {-1: (4, 30, 10, 0.75), 1: (6, 48, 10, 0.75)},
    "front_arms": (-1, 1),
})


# ------------------------------------------------------------------ prop shapes
def box(x0, y0, x1, y1, r=1.5):
    """a rounded block, lit like a soft cylinder across x"""
    def f(X, Y):
        inside = (X > x0) & (X < x1) & (Y > y0) & (Y < y1)
        cxx, w = (x0 + x1) / 2, (x1 - x0) / 2
        u = np.clip((X - cxx) / w, -0.97, 0.97)
        ny = np.where(Y < y0 + r, -0.6, 0.0)
        return inside, u * 0.8, ny * np.ones_like(X), np.sqrt(np.clip(1 - 0.64 * u * u - ny * ny, 0.05, 1))
    return f


def bowl(cx, cy, rx, ry):
    """a mixing bowl seen from just above: rim ellipse + rounded bottom half"""
    def f(X, Y):
        u, v = (X - cx) / rx, (Y - cy) / ry
        rim = u * u + ((Y - cy) / 2.6) ** 2 < 1
        body = (u * u + v * v < 1) & (Y > cy)
        return rim | body, u * 0.8, np.clip(v, -1, 1) * 0.5, np.sqrt(np.clip(1 - 0.64 * u * u - 0.25 * v * v, 0.05, 1))
    return f


def ring(cx, cy, rx, ry, t):
    def f(X, Y):
        r = np.hypot((X - cx) / rx, (Y - cy) / ry)
        inside = (r < 1) & (r > 1 - t / min(rx, ry))
        u, v = (X - cx) / rx, (Y - cy) / ry
        return inside, u * 0.7, v * 0.7, np.sqrt(np.clip(1 - 0.49 * (u * u + v * v), 0.05, 1))
    return f


def stick(x0, y0, x1, y1, r):
    return capsule(x0, y0, x1, y1, r, r)


def props(fn_list):
    """pose["props"] from [(name, material, shape_fn(rig) -> shape)]; names in pose["behind"]
    are drawn before her body, the rest in front of everything"""
    def add(cv, rig, only=(), skip=()):
        for name, mat, mk in fn_list:
            if (only and name not in only) or name in skip:
                continue
            cv.add(name, mat, mk(rig))
    return add


def hand_at(rig, s):
    """where hand s ends up (centre of the hand form)"""
    return P.apply(rig.T[f"hand{s}"], CX + s * (P.AX + 3.5), 86.0)


def reach(pose, s, target, fk=0.7, up_range=(-70, 40), hand=0):
    """pick upper-arm / forearm angles so hand s lands on `target` (brute force over
    whole degrees; the elbow stays down and out, the way a relaxed arm bends)"""
    best = None
    for up in range(up_range[0], up_range[1] + 1, 2):
        for fo in range(-60, 181, 2):
            arm = dict(pose.get("arm", {})); arm[s] = (up, fo, hand, fk)
            q = dict(pose, arm=arm)
            hx, hy = hand_at(P.Rig(q), s)
            d = (hx - target[0]) ** 2 + (hy - target[1]) ** 2 + 0.002 * (up * up)
            if best is None or d < best[0]:
                best = (d, up, fo)
    return (best[1], best[2], hand, fk)


def with_arms(pose, targets):
    """pose with each arm solved to reach its target: {s: (target, fk[, hand])}"""
    for s, spec in targets.items():
        arm = dict(pose.get("arm", {})); arm[s] = reach(pose, s, spec[0], spec[1], hand=spec[2] if len(spec) > 2 else 0)
        pose = dict(pose, arm=arm)
    return pose


def grip(hand_pt, toward, back=3.0, r=0.8):
    """a handle held in a fist: from `back` px behind the hand centre, through it,
    to `toward` (so the end pokes out of the top of the fist)"""
    hx, hy = hand_pt
    dx, dy = toward[0] - hx, toward[1] - hy
    L = max(1e-3, (dx * dx + dy * dy) ** 0.5)
    return stick(hx - dx / L * back, hy - dy / L * back, toward[0], toward[1], r)


# ------------------------------------------------------------------ cooking
# props in "props" are drawn over her; sides in "grip" get their hand drawn again on
# top, so the fingers close over the handle instead of the handle crossing the hand

POSES["cook_A"] = with_arms({                           # at the stove, stirring a pot (stove is room art, screen left)
    "face": "happy",
    "arm": {1: (6, 0, 0)},
    "arm_layer": {-1: "mid/front"},                     # shoulder behind her bust, forearm in front (v3 note)
    "behind": ("pot",),
    "grip": (-1,),
    "props": props([
        ("pot", "pot", lambda rig: union(ellipse(14.5, 77.5, 10, 2.4), box(4.5, 77.5, 24.5, 87.5))),
        ("stew", "stew", lambda rig: ellipse(14.5, 77.6, 8.2, 1.5)),
        ("spoon", "wood", lambda rig: grip(hand_at(rig, -1), (16.5, 78.0), back=2.5)),
    ]),
}, {-1: ((22.0, 71.0), 0.65)})                          # stove top at her hip (v3 note: lower), pot on it
STOVE_TOP = 88

POSES["cook_B"] = with_arms({                           # stirring a mixing bowl cradled in her arm
    "face": "happy",
    "front_arms": (1, -1), "front_order": (1, -1),
    "grip": (-1, 1),
    "props_mid": lambda cv, rig: (cv.add("bowl", "pot", bowl(45, 73, 10.5, 8)),
                                  cv.add("batter", "batter", ellipse(45, 73, 8.8, 2.2))),
    "props": props([
        ("spoon", "wood", lambda rig: grip(hand_at(rig, -1), (45.5, 73.5))),
    ]),
}, {1: ((54.0, 75.5), 0.7, 10), -1: ((39.0, 64.5), 0.6)})

# ------------------------------------------------------------------ sewing (sitting)
DOWN = dict(eyes="down", brows="rest", mouth="small", blush=1)       # eyes on her work
SEW = dict(SIT, face=DOWN, leg={-1: (3, -3, 0, SIT_K), 1: (3, -3, 0, SIT_K)}, front_arms=(-1, 1))
HOOP = (42.0, 80.0)
POSES["sew_A"] = with_arms(dict(SEW, **{               # embroidery hoop: left hand holds the rim, right hand sews
    "grip": (-1, 1),
    "props_mid": lambda cv, rig: (cv.add("hoop_cloth", "linen", ellipse(*HOOP, 9.5, 6.5)),
                                  cv.add("hoop", "wood", ring(*HOOP, 10.5, 7.2, 1.6))),
    "props": props([("needle", "steel", lambda rig: stick(hand_at(rig, 1)[0] - 0.5, hand_at(rig, 1)[1] + 1.0,
                                                          hand_at(rig, 1)[0] - 2.0, hand_at(rig, 1)[1] + 5.0, 0.5))]),
    "details": lambda cv, img: hoop_details(cv, img),
}), {-1: ((32.5, 80.5), 0.6), 1: ((46.0, 75.5), 0.55)})


def hoop_details(cv, img):
    """stitches on the cloth, and the needle pinched in her right hand: a bright
    steel point below her fingertips with the thread running back to the cloth"""
    for q in ((40, 79), (41, 78), (43, 79), (42, 81), (39, 81), (38, 80)):
        if img.get(q) in P.RAMPS["linen"]:
            img[q] = P.RAMPS["thread"][3]
    hx, hy = hand_at(cv.rig, 1)
    hx, hy = int(round(hx)), int(round(hy))
    st = P.RAMPS["steel"]
    # the needle: dark steel so it shows against the white cloth, one glint
    for i, (dx, dy) in enumerate(((-1, 3), (-2, 4), (-2, 5), (-3, 6))):
        img[(hx + dx, hy + dy)] = st[1] if i != 1 else st[5]
    img[(hx, hy - 3)] = st[1]; img[(hx, hy - 4)] = st[2]                # its eye end poking above her fingers
    for q in ((hx + 1, hy - 4), (hx + 2, hy - 3), (hx + 3, hy - 1)):    # thread looping back
        if q in img:
            img[q] = P.RAMPS["thread"][3]


def knitting(cv, rig):
    """two needles held in her fists, crossing over a piece of knitting that hangs
    from them; the yarn runs to a ball on the seat beside her"""
    l, r = hand_at(rig, -1), hand_at(rig, 1)
    cx, cy = (l[0] + r[0]) / 2, min(l[1], r[1]) - 7
    cv.add("knit", "yarn", box(cx - 5.5, cy + 1.5, cx + 5.5, cy + 11.5, r=0))
    cv.add("needle_l", "steel", grip(l, (cx + 4.5, cy - 2.5), back=2.0, r=0.55))
    cv.add("needle_r", "steel", grip(r, (cx - 4.5, cy - 2.5), back=2.0, r=0.55))
    cv.add("yarn_ball", "yarn", ellipse(64, 101, 4.2, 3.8))


POSES["sew_B"] = with_arms(dict(SEW, **{               # knitting
    "grip": (-1, 1),
}), {-1: ((35.5, 84.0), 0.6), 1: ((48.5, 84.0), 0.6)})
POSES["sew_B"]["props"] = lambda cv, rig, only=(), skip=(): None if only else knitting(cv, rig)


def yarn_strand(cv, img):
    """a thin strand from the knitting down to the ball"""
    for t in range(0, 15):
        x = int(round(50 + t * 0.95)); y = int(round(92 + t * 0.55 + 0.04 * t * t))
        if (x, y) in img and P.RAMPS["yarn"][0] != img[(x, y)]:
            img[(x, y)] = P.RAMPS["yarn"][2]


POSES["sew_B"]["details"] = yarn_strand


# ------------------------------------------------------------------ in bed
def blanket(y0, y1, x0=4, x1=80):
    """the covers: a quilt with a turned-down sheet band along the top"""
    def add(cv, rig):
        cv.add("blanket", "blanket", box(x0, y0 + 3, x1, y1, r=0))
        cv.add("sheet", "linen", box(x0, y0, x1, y0 + 3.5, r=0))
    return add


def quilt_mods(cv, mods):
    m = cv.mask("blanket")
    mods[m] += (0.10 * np.sin((cv.Xc - 6) * 0.45 + 0.3 * np.sin(cv.Yc * 0.2)))[m]   # soft folds


def cushion(cx, cy, rx, ry):
    """a plump pillow: a squarish ellipse"""
    def f(X, Y):
        u, v = (X - cx) / rx, (Y - cy) / ry
        inside = np.abs(u) ** 3 + np.abs(v) ** 3 < 1
        return inside, u * 0.7, v * 0.7, np.sqrt(np.clip(1 - 0.49 * (u * u + v * v), 0.05, 1))
    return f


PILLOW = ("pillow", "pillow", lambda rig: cushion(42, 26 + rig.head_off[1], 28, 19))
CLOSED = dict(eyes="closed", brows="relaxed", mouth="soft", blush=1)
BED_A = {"torso_k": 0.6, "no_legs": True, "behind": ("pillow",), "extra_mods": quilt_mods,
         "props": props([PILLOW]), "size": (84, 104), "root": (0, 6)}
# (foot-of-the-bed view dropped 7 Dec: the bed's long side faces you; BED_A kept for reference)


# side of the bed: she lies on her side facing you. Drawn upright and turned a
# quarter turn, so here "left" (low x) is DOWN toward the mattress and her
# screen-left arm is the one underneath.
MATTRESS = 24.0          # upright column of the mattress top (her hip rests on it)


def draped(cv, rig, y0=60):
    """covers draped over her from the chest down: the top edge follows her body's
    outline (shoulder, waist, hip, legs), the rest falls to the mattress"""
    body = np.isin(cv.owner, [i for i, (n, _) in enumerate(cv.parts)
                              if n.rstrip("-0123456789") in ("torso", "thigh", "calf", "foot", "breast", "upperarm", "forearm", "hand")])
    right = np.full(cv.h, np.nan)
    for y in range(y0, cv.h):
        xs = np.nonzero(body[y])[0]
        if len(xs):
            right[y] = xs.max() + 2.5
    ok = ~np.isnan(right)
    yy = np.arange(cv.h)
    right = np.interp(yy, yy[ok], right[ok])
    right = P.gaussian_filter1d(right, 2.0)
    last = yy[ok].max() + 3

    def f(X, Y):
        r = np.interp(Y, yy + 0.5, right)
        inside = (X > MATTRESS - 1) & (X < r) & (Y > y0) & (Y < last)
        u = np.clip((X - MATTRESS) / np.maximum(r - MATTRESS, 1), 0, 1)
        nx = np.clip(1.6 * u - 0.7, -0.6, 0.9)               # the top of the drape faces up (upright +x)
        ny = np.where(Y < y0 + 4, -0.3, 0.0) + np.where(Y > last - 4, 0.5, 0.0)
        return inside, nx, ny * np.ones_like(X), np.sqrt(np.clip(1 - nx * nx - ny * ny, 0.05, 1))
    cv.add("blanket", "blanket", f)
    cv.add("sheet", "linen", lambda X, Y: (lambda ins: (ins[0] & (Y < y0 + 3.5),) + ins[1:])(f(X, Y)))


def side_quilt(cv, mods):
    m = cv.mask("blanket")
    mods[m] += (0.05 * np.sin(cv.Yc * 0.35 + 0.3 * np.sin(cv.Xc * 0.25)))[m]


POSES["bed_B"] = {                                       # side of the bed: lying on her side, facing you
    "face": "flirty", "turn": "ccw", "size": (84, 160), "root": (0, 2),
    "light": (0.55, -0.45, 0.70), "extra_mods": side_quilt,
    "hair_fall": (-0.18, 24),                            # hair falls toward the pillow
    "leg": {-1: (2, -2, 0), 1: (-3, 4, 0, 0.96, 0.96)},
    "arm": {-1: (-150, -40, 0, 0.85), 1: (-6, 14, 0)},  # under arm up by the pillow, top arm along her hip
    "arm_layer": {-1: "behind_head", 1: "front"},
    "behind": ("pillow",),
    "props": props([("pillow", "pillow", lambda rig: cushion(MATTRESS + 6, 22 + rig.head_off[1], 7, 21))]),
    "props_mid": draped,
}
# sleeping, side of the bed (v3: the bed's long side faces you)
POSES["sleep_A"] = dict(POSES["bed_B"], face=CLOSED)                 # as in bed, eyes closed
POSES["sleep_B"] = dict(POSES["bed_B"], **{                           # snuggled in: covers up to her shoulder
    "face": CLOSED,
    "arm": {-1: (-150, -40, 0, 0.85), 1: (4, 60, 0, 0.75)},           # top arm tucked under the covers
    "arm_layer": {-1: "behind_head", 1: "mid"},
    "props_mid": lambda cv, rig: draped(cv, rig, y0=45),
})
# ------------------------------------------------------------------ walking (front view, 4 frames)
def walk(lead, down):
    s = lead
    return {"root": (0, -1 if not down else 0),
            "leg": {s: (1, -1, 0, 1.0, 1.0), -s: (-1, 1, 0, 0.98, 0.9 if down else 0.82, 1.35 if down else 1.5)},
            "arm": {-s: (2, 8, 0, 0.84), s: (0, -2, 0, 1.0)}, "face": "happy"}
POSES["walk_1"] = walk(-1, True)
POSES["walk_2"] = walk(-1, False)
POSES["walk_3"] = walk(1, True)
POSES["walk_4"] = walk(1, False)


# APPROVED 7 Dec 2026 (v3): the poses in the game. Defaults first where she has two.
CHOSEN = {"stand": ["stand_B", "stand_A"], "walk": ["walk_1", "walk_2", "walk_3", "walk_4"],
          "cook": ["cook_B"],   # cook_A (front view, pot on the stove) removed 7 Dec: the stove is back-view only
          "sit": ["sit_A", "sit_B"], "sew": ["sew_A", "sew_B"],
          "kiss": ["kiss_A"], "model": ["model_A", "model_B"], "bed": ["bed_B"],
          "sleep": ["sleep_A", "sleep_B"]}


def size(n):
    return POSES[n].get("size", (P.W, P.H))


def size_turned(n):
    w, h = size(n)
    return (h, w) if POSES[n].get("turn") else (w, h)
