"""June's reaction poses (review v1, 7 Dec 2026): more life for the game's interactions.

New poses on the locked front-view rig (june_pose), A/B options each, plus the planned
undress reveal. Nothing locked is edited: the poses are added to poses_june.POSES at
import, and the reveal is an outfit recipe change applied through june_fit.

  REACT       {question: {"A": pose name, "B": pose name}}   the review questions
  reveal(oid, stage)   the outfit recipe for the undress beats (stage "shoulders", "A", "B")
  fit(oid, name)       june_fit.fit, with the reveal recipe for the undress poses

Content rule (the person, 7 Dec): a planned scene may show a tasteful partial reveal of her
breasts, never nipples. The always-on underwear stays the failsafe everywhere else.
Lint R-NONIP (lint_react.py) proves each nipple point is covered by cloth or her arm.

Run from src/:  PYTHONPATH=.:../../art-pipeline/tools:../../art-pipeline/src
"""
import numpy as np
import june_pose as P
import poses_june as PJ
import june_fit as FT
import june_outfits as O
import june_front as J
from forms import ellipse, capsule, union

CX = P.CX
BU = J.BUILDS[J.DEFAULT["build"]]["bust"]
BX = 6.0 * BU ** 0.5
NIPPLE = [(CX + s * (BX + 0.6), 52.6) for s in (-1, 1)]       # rest coords, used by R-NONIP

# ------------------------------------------------------------------ prop ramps (flowers, gift box)
NEW_PROPS = {
    "petal":   ["#4a1020", "#7a1c34", "#a8304c", "#d04a66", "#e8788c", "#f6a8b4", "#ffd6dc"],
    "petal_y": ["#4a3408", "#7a5810", "#a88020", "#d0a836", "#e8c858", "#f6e08a", "#fff4c4"],
    "stem":    ["#10240e", "#1c3a18", "#2c5626", "#447438", "#5e924e", "#82b06c", "#acd094"],
    "giftbox": ["#3a0a10", "#64121c", "#8e1c2a", "#b82c3a", "#d6505a", "#ec8086", "#fab4b6"],
    "petal_w": ["#3a3a44", "#6a6a74", "#9a9aa4", "#c4c4cc", "#e0e0e6", "#f2f2f4", "#ffffff"],
    "petal_v": ["#1e1030", "#34205a", "#4c3284", "#6a4aa8", "#8c6cc8", "#b094e0", "#d6c4f4"],
    "petal_k": ["#4a1030", "#7a1c50", "#a83070", "#d04a8c", "#e878aa", "#f6a8c8", "#ffd6e6"],
    "petal_d": ["#2a0408", "#480810", "#6a1018", "#8c1a24", "#b02c36", "#d04a52", "#e8787e"],
    "ribbon":  ["#4a3a10", "#7a6018", "#a88426", "#d0aa3a", "#e8c85a", "#f6e08e", "#fff4c8"],
}
for k, v in NEW_PROPS.items():
    P.RAMPS.setdefault(k, v); P.LINES.setdefault(k, "#1e1414")
    P.PROPS.setdefault(k, v)

box, stick = PJ.box, PJ.stick
TIPTOE = {"root": (0, -4), "foot_k": 1.6}


FLOWERS = ("roses", "daisies", "tulips", "violets")     # the kinds he can bring her (picked at random in the game)


def bouquet(cx, cy, kind="roses"):
    """a little bunch of flowers: stems down from (cx, cy), blooms on top"""
    def stems(rig):
        return union(*[capsule(cx + dx, cy, cx + dx * 0.3, cy + 13, 0.7, 0.7) for dx in (-2.5, 0, 2.5)])

    def blobs(spots, rx, ry):
        return lambda rig: union(*[ellipse(cx + dx, cy + dy, rx, ry) for dx, dy in spots])
    five = ((-4, -1), (0, -3), (4, -1), (-2, 1.5), (2.5, 1.5))
    if kind == "roses":          # deep red, a dark swirl in each
        return [("stems", "stem", stems), ("blooms", "petal", blobs(five, 2.6, 2.3)),
                ("centres", "petal_d", blobs(((0, -3), (-4, -1), (4, -1)), 1.0, 0.9))]
    if kind == "daisies":        # white petals, yellow centres
        return [("stems", "stem", stems), ("blooms", "petal_w", blobs(five, 2.7, 2.4)),
                ("centres", "petal_y", blobs(five, 1.0, 0.9))]
    if kind == "tulips":         # pink cups, taller than wide
        return [("stems", "stem", stems), ("blooms", "petal_k", blobs(((-3.5, -1.5), (0, -3.5), (3.5, -1.5), (-1.5, 1), (2, 1)), 1.9, 2.8))]
    if kind == "violets":        # lots of little purple blooms
        many = ((-4.5, -1), (-2, -3.5), (1, -4), (4, -2), (-3, 1.5), (0, -0.5), (3, 1.5), (5, 0.5), (-5, 1.5))
        return [("stems", "stem", stems), ("blooms", "petal_v", blobs(many, 1.7, 1.5)),
                ("centres", "petal_y", blobs(((-2, -3.5), (1, -4), (0, -0.5), (-4.5, -1), (4, -2)), 0.6, 0.6))]
    raise ValueError(kind)


def heart_box(cx, cy, r=6.5):
    """a heart-shaped box of chocolates with a gold ribbon across"""
    def f(X, Y):
        u, v = (X - cx) / r, -(Y - cy) / r
        inside = (u * u + v * v - 1) ** 3 - u * u * v ** 3 < 0
        return inside, u * 0.5, -v * 0.4, np.sqrt(np.clip(1 - 0.25 * (u * u + v * v), 0.1, 1))
    return [("giftbox", "giftbox", lambda rig: f),
            ("ribbon", "ribbon", lambda rig: (lambda X, Y: (lambda ins: ((ins[0] & (np.abs(Y - cy - 0.5) < 1.0)),) + ins[1:])(f(X, Y))))]


def arms_to(pose, targets, up_range=(-170, 40)):
    """like poses_june.with_arms, but arms may lift above the shoulder: {s: (target, fk)}"""
    for side, (t, fk) in targets.items():
        arm = dict(pose.get("arm", {})); arm[side] = PJ.reach(pose, side, t, fk, up_range=up_range)
        pose = dict(pose, arm=arm)
    return pose


def reach_fwd(pose, s, target, fk, uk, up_range=(-40, 40)):
    """reach with the upper arm foreshortened (uk < 1: elbow forward, toward you, still pointing down)"""
    best = None
    for up in range(up_range[0], up_range[1] + 1, 2):
        for fo in range(-60, 181, 2):
            arm = dict(pose.get("arm", {})); arm[s] = (up, fo, 0, fk, uk)
            hx, hy = PJ.hand_at(P.Rig(dict(pose, arm=arm)), s)
            d = (hx - target[0]) ** 2 + (hy - target[1]) ** 2 + 0.002 * up * up
            if best is None or d < best[0]:
                best = (d, up, fo)
    arm = dict(pose.get("arm", {})); arm[s] = (best[1], best[2], 0, fk, uk)
    return dict(pose, arm=arm)


# ------------------------------------------------------------------ the poses
R = {}

# 1 hug: arms up, reaching for you (A) or hands resting on your chest (B), on tiptoe
R["hug_A"] = dict(TIPTOE, face="beaming", arm={-1: (-95, -45, 0, 0.8, 0.7), 1: (-95, -45, 0, 0.8, 0.7)})   # arms up, reaching for you
R["hug_B"] = PJ.with_arms(dict(TIPTOE, face="happy", front_arms=(-1, 1), front_order=(1, -1)),
                          {-1: ((37.5, 55.0), 0.45), 1: ((46.5, 55.0), 0.45)})

# 2 jump: both hands up (A) or hands flying back to her bottom, one heel kicked up (B)
R["jump_A"] = {"face": "surprised", "root": (0, -6),
               "arm": {-1: (-140, -10, 0, 0.75, 0.85), 1: (-140, -10, 0, 0.75, 0.85)}, "arm_layer": {-1: "over_head", 1: "over_head"},
               "leg": {-1: (-4, 12, 0, 0.96, 0.62), 1: (-4, 12, 0, 0.96, 0.62)}}
R["jump_B"] = {"face": "surprised", "root": (0, -6),
               "arm": {-1: (8, 52, 0, 0.6), 1: (8, 52, 0, 0.6)}, "arm_layer": {-1: "mid/back", 1: "mid/back"},
               "leg": {-1: (0, 0, 0), 1: (-3, 10, 0, 0.98, 0.55)}}

# 3 surprised: hands up beside her face (A) or one hand pressed to her chest (B)
R["gasp_A"] = reach_fwd(reach_fwd(dict(face="surprised", front_arms=(-1, 1), front_order=(-1, 1)),  # v2 (person): elbows down,
                                  -1, (39.5, 28.0), 0.75, 0.6), 1, (44.5, 28.0), 0.75, 0.6)           # hands to her mouth
R["gasp_B"] = PJ.with_arms(dict(face="surprised", front_arms=(1,)),
                           {1: ((44.0, 46.0), 0.5)})

# 4 pouty: arms crossed under her bust (A) or fists at her sides, stamping a foot (B)
R["pout_A"] = PJ.with_arms(dict(face="pouty", front_arms=(-1, 1), front_order=(-1, 1)),
                           {-1: ((51.5, 63.0), 0.42), 1: ((32.5, 61.0), 0.42)})
R["pout_B"] = {"face": "pouty", "arm": {-1: (-10, 4, 0, 0.95), 1: (-10, 4, 0, 0.95)},
               "leg": {-1: (0, 0, 0), 1: (-6, 14, 0, 0.98, 0.7)}, "root": (0, -2)}

# 5 a gift: flowers held to her chest (A) or held up to smell them (B); the heart box held out (C)
FLOWER_POSE = {}
for _k in FLOWERS:
    R[f"flowers_A_{_k}"] = PJ.with_arms(dict(face="beaming", front_arms=(-1, 1), front_order=(1, -1), grip=(-1, 1),
                                             props=PJ.props(bouquet(42, 54, _k))),
                                        {-1: ((40.0, 64.0), 0.5), 1: ((44.0, 64.0), 0.5)})
    R[f"flowers_B_{_k}"] = PJ.with_arms(dict(face="happy", front_arms=(-1, 1), front_order=(1, -1), grip=(1,),
                                             props=PJ.props(bouquet(46, 33, _k))),
                                        {-1: ((47.0, 60.0), 0.5), 1: ((46.5, 44.0), 0.45)})
R["flowers_A"], R["flowers_B"] = R["flowers_A_roses"], R["flowers_B_roses"]
R["gift_A"] = PJ.with_arms(dict(face="beaming", front_arms=(-1, 1), props=PJ.props(heart_box(42, 62))),
                           {-1: ((35.0, 64.0), 0.5), 1: ((49.0, 64.0), 0.5)})
R["gift_B"] = PJ.with_arms(dict(face="happy", front_arms=(-1, 1), props=PJ.props(heart_box(42, 51))),
                           {-1: ((35.5, 53.0), 0.45), 1: ((48.5, 53.0), 0.45)})

# 6 dancing, solo (v2, person: "a solo dance by her"): a swing step that rocks side to side
#   (dance_A then its mirror dance_A2, looped), and the twirl with an arm up (dance_B)
R["dance_A"] = PJ.with_arms({"face": "beaming", "root": (0, -1),
                             "leg": {-1: (0, 0, 0), 1: (-4, 12, 0, 0.98, 0.78)}},
                            {-1: ((24.0, 36.0), 0.75), 1: ((56.0, 66.0), 0.6)})     # one hand up and out, the other on her hip
R["dance_A2"] = {k: ({-v_k: v_v for v_k, v_v in v.items()} if k in ("arm", "leg") else v) for k, v in R["dance_A"].items()}
def raised_shoulder(s, reach=0.38, r=4.3):
    """a raised arm's shoulder (v3, person: the arm looked cut off where it met her body): the
    deltoid lifts with the arm. A torso form from the shoulder joint part way to the elbow, so the
    dress's shoulder flows up into the arm and the arm's round base stays hidden behind it."""
    def add(cv, rig, tb):
        sx, sy = P.joints(s)["sh"]
        bx, by = rig.body_off
        ex, ey = rig.T[f"elbow_at{s}"]
        ex, ey = ex - bx, ey - by
        cv.add("torso", "skin", capsule(sx, sy, sx + (ex - sx) * reach, sy + (ey - sy) * reach, r, r * 0.9), T=tb)
    return add


# v2 (person): the twirl's arm up and out, so the sleeve flows into it; v3 (person): its upper arm
# tucked BEHIND her body (back/over_head), so it grows out of the shoulder instead of lying over her bust
R["dance_B"] = {"face": "beaming", "arm": {-1: (-150, 10, 0, 0.9), 1: (-28, 105, 20, 0.62)},
                "arm_layer": {-1: "back/over_head"}, "leg": {-1: (0, 0, 0), 1: (-5, 12, 0, 0.98, 0.75)}, "root": (0, -2),
                "body_forms": raised_shoulder(-1)}

# 7 undress (planned partial reveal): the dress off her shoulders (shoulders), then lower:
#   A the neckline held just above the middle of her bust, hands at the fabric
#   B lower, her forearm across her chest covering
R["undress_1"] = PJ.with_arms(dict(face="bashful", front_arms=(-1, 1)),
                              {-1: ((31.0, 56.0), 0.6), 1: ((53.0, 56.0), 0.6)})
R["undress_A"] = PJ.with_arms(dict(face="flirty", front_arms=(-1, 1)),
                              {-1: ((33.0, 52.5), 0.55), 1: ((51.0, 52.5), 0.55)})
R["undress_B"] = arms_to(dict(face="bashful", front_arms=(-1,), arm={1: (-6, 8, 0)}),
                         {-1: ((55.0, 48.0), 0.6)}, up_range=(-60, 80))

REACT = {
    "Hug": {"A": "hug_A", "B": "hug_B"},
    "Jump (butt slap, surprise)": {"A": "jump_A", "B": "jump_B"},
    "Surprised": {"A": "gasp_A", "B": "gasp_B"},
    "Pouty": {"A": "pout_A", "B": "pout_B"},
    "Flowers": {"A": "flowers_A", "B": "flowers_B"},
    "Chocolates": {"A": "gift_A", "B": "gift_B"},
    "Dancing": {"A": "dance_A", "B": "dance_B"},   # A loops with dance_A2
    "Undress": {"A": "undress_A", "B": "undress_B"},
}
UNDRESS = ("undress_1", "undress_A", "undress_B")
BENT_LEG = ("jump_A", "jump_B", "pout_B", "dance_A", "dance_A2", "dance_B")     # a knee lifted: R-ADULT is measured on her standing pose
for k, v in R.items():
    PJ.POSES[k] = v

# ------------------------------------------------------------------ the reveal (outfit recipe)
REVEAL_LINE = {"undress_1": 45.5, "undress_A": 50.2, "undress_B": 53.0}


def _neck_ok_reveal(o, x, y):
    """the bodice pulled down: covers below a soft line across her bust, straight out to her arms"""
    d = abs(x - CX)
    ln = o["reveal_y"] + 0.6 * np.cos(min(d, 9.0) / 9.0 * np.pi) - 0.6   # dips a little between the breasts
    return y > ln


def _sleeve_reveal(o, x, y, part):
    """the sleeves slid down her upper arms"""
    if part.startswith("upperarm"):
        return o["reveal_y"] + 1.0 < y < o["reveal_y"] + 7.5
    return False


_orig_neck, _orig_sleeve = O._neck_ok, O._sleeve_ok


def _neck_patch(o, x, y):
    return _neck_ok_reveal(o, x, y) if o.get("neck") == "reveal" else _orig_neck(o, x, y)


def _sleeve_patch(o, x, y, part):
    return _sleeve_reveal(o, x, y, part) if o.get("sleeves") == "reveal" else _orig_sleeve(o, x, y, part)


O._neck_ok, O._sleeve_ok = _neck_patch, _sleeve_patch


def briefs_only(look):
    """the base layer without the bra (planned reveal only)"""
    return [p for p in J._under_pieces(look) if p[0] in ("thigh",)] + \
        [("torso", lambda x, y, part: y > 67.5 and y < 95.0 - 0.62 * max(0.0, abs(x - CX) - 2.0))]


def fit(oid, name, view="front"):
    if name not in UNDRESS:
        return FT.fit(oid, name, view)
    o = FT.recipe(oid, "stand_A", view)
    o = dict(o, neck="reveal", sleeves="reveal", reveal_y=REVEAL_LINE[name], cleavage=True,
             collar=False, bow=False, buttons=False, pearls=False, apron=None)
    if o.get("neck") == "reveal" and o["skirt"].get("top", 64) < 63:
        pass
    pose = dict(PJ.POSES[name], under_pieces=briefs_only(J.DEFAULT))
    img, cv = FT.render(o, pose, view, name)
    # the reveal's cleavage shading runs after the edge pass: put the edge back where her arm crosses
    import lint_poses as LP, sprite_lint as SL
    cv.img = dict(img)
    parts = {(x, y): cv.parts[cv.owner[y, x]][0] for y in range(cv.h) for x in range(cv.w) if cv.owner[y, x] >= 0}
    spr = SL.Sprite(name, cv.w, cv.h, dict(img), parts, P.RAMPS, P.LINES)
    for i in LP.sep_ok(pose, cv, spr):
        for q in i.pixels:
            img[q] = J.LINES["skin"]
    cv.img = dict(img)
    return img, cv

# ------------------------------------------------------------------ picks (the person, 8 Dec 2026)
# 1A 2B 3A(v2: elbows down, hands to mouth)+3B 4A+4B 5A+5B (random flower kinds) 6A+6B,
# dancing solo (A swing step loops with A2; B twirl), 8A+8B
GAME = (["hug_A", "jump_B", "gasp_A", "gasp_B", "pout_A", "pout_B"]
        + [f"flowers_{o}_{k}" for o in "AB" for k in FLOWERS]
        + ["gift_A", "gift_B", "dance_A", "dance_A2", "dance_B"] + list(UNDRESS))
# locked (golden locked/june_react_v1.png)
LOCKED = GAME          # 8 Dec 2026: review v2 approved (twirl arm fixed); every game pose locked
