"""June's tease dance (review v1, 8 Dec 2026).

A slow, playful dance just for you (Interact > "Ask for a tease dance", Smitten+). Beats:
  1 sway      hands behind her head, hips rocking side to side (tease_sway / tease_sway2, mirrored knees)
  2 hips      her locked hands-on-hips pose (model_B), a slow sway
  3 hem       one hand draws the side of her skirt up her thigh (tease_hem_A mid-thigh / tease_hem_B
              higher, to the side of her briefs), the other hand behind her head, a wink
  4 kiss      her locked kiss pose (kiss_A)
In nightwear or just her lingerie / chemise / robe there is no skirt to lift: beat 3 is hands on hips.

Body and arms: her LOCKED forms on the rig (june_pose), like every approved reaction pose.
The lifted hem is NEW clothing placement, so it is HAND-DRAWN (person's rule, 8 Dec): the pixel
grids HEM_A / HEM_B below say, pixel by pixel, where the lifted hem runs, where her thigh shows,
where the inside of the skirt's back panel shows and where the gathered cloth bunches in her hand.
Colours come from the outfit's own cloth at that pixel (its print stays), her skin / underwear /
stockings come from the same pose rendered without the dress (so every lingerie set and garter
follows automatically: june_fit.LINGERIE / GARTER are honoured).
Hands: her usual fingerless mitts, no wrist line (person's standing rule).
Content: nothing explicit; the hem never rises past the side of her briefs (lint T-COVER).

Run from src/:  PYTHONPATH=.:../../art-pipeline/src:../../art-pipeline/tools
"""
import numpy as np
import june_fit as JF
import june_front as J
import june_pose as P
import poses_june as PJ
import june_react as RX

CX = P.CX
SKL = JF.LINES["skin"]


def _both_up(p, face="bashful"):
    return dict(p, face=face, arm={-1: (-150, -95, 0, 0.8), 1: (-150, -95, 0, 0.8)},
                arm_layer={-1: "behind_head", 1: "behind_head"},
                body_forms=lambda cv, rig, tb: (RX.raised_shoulder(-1)(cv, rig, tb), RX.raised_shoulder(1)(cv, rig, tb)))


POP = {-1: (4, -3, 0), 1: (-4, 12, 0, 0.98, 0.8)}          # weight on one leg, the other knee popped in
POP2 = {1: (4, -3, 0), -1: (-4, 12, 0, 0.98, 0.8)}

T = {}
# v2 (person, 8 Dec: "the hips don't really read as swaying"): her hips and everything above them shift
# 3 px toward the straight, weight-bearing leg, the legs lean to meet them, and her feet stay planted
SWAY_LEGS = {-1: (7, -3, 0), 1: (-7, 12, 0, 0.98, 0.8)}
T["tease_sway"] = _both_up({"leg": SWAY_LEGS, "body": (-3, 0)})
T["tease_sway2"] = _both_up({"leg": {-s: v for s, v in SWAY_LEGS.items()}, "body": (3, 0)})
_HEM = dict(face="bashful", front_arms=(1,), arm={-1: (-150, -95, 0, 0.8)}, arm_layer={-1: "behind_head"},
            body_forms=RX.raised_shoulder(-1), leg=POP)
T["tease_hem_A"] = PJ.with_arms(dict(_HEM), {1: ((58.0, 89.0), 1.0)})
T["tease_hem_B"] = PJ.with_arms(dict(_HEM), {1: ((58.5, 84.0), 0.8)})
for k, v in T.items():
    PJ.POSES[k] = v
ORDER = ["tease_sway", "tease_sway2", "tease_hem_A", "tease_hem_B"]

# ------------------------------------------------------------------ the lifted hem (drawn by hand)
# Grid columns x = GX .. GX+31, rows from the key. Legend:
#   .  keep the dressed pixel                 L  the lifted hem's edge (outline)
#   g  gathered cloth bunched under her hand  f  a fold in the cloth (one shade darker)
#   r  her body (thigh / hip / briefs / stockings) if there, else the inside of the skirt's back panel
#   o  her body if there, else nothing (below the back panel's hem)
GX = 36
HEM_A = {
    90: "..................ggfggLrrrrrrrr",
    91: "...................gfgLrrrrrrrrr",
    92: "...................Lrrrrrrrrrrrr",
    93: "...................Lrrrrrrrrrrrr",
    94: "..................Lrrrrrrrrrrrrr",
    95: "..................Lrrrrrrrrrrrrr",
    96: ".................Lrrrrrrrrrrrrrr",
    97: ".................Lrrrrrrrrrrrrrr",
    98: "................Lrrrrrrrrrrrrrrr",
    99: "................Lrrrrrrrrrrrrrrr",
    100: "...............Lrrrrrrrrrrrrrrrr",
    101: "...............Lrrrrrrrrrrrrrrrr",
    102: "..............Lrrrrrrrrrrrrrrrro",
    103: "...........LLLLrrrrrrrrrrrrrrroo",
    104: ".........LLrrrrrrrrrrrrrrrrrrooo",
    105: "........Lrrrrrrrrrrrrrrrrrrroooo",
    106: "........Lrrrrrrrrrrrrrrrrrrooooo",
    107: ".......Lrrrrrrrrrrrrrrrrrroooooo",
    108: ".......Lrrrrrrrrrrrrrrrrrooooooo",
    109: "......Lrrrrrrrrrrrrrrrrroooooooo",
    110: "......Lrrrrrrrrrrrrrrrrooooooooo",
    111: ".....Lrrrrrrrrrrrrrrrroooooooooo",
    112: "....Lrrrrrrrrrrrrrrrrooooooooooo",
    113: "...Lrrrrrrrrrrrrrrrroooooooooooo",
    114: "..Lrrrrrrrrrrrrrrrrooooooooooooo",
    115: ".Lrrrrrrrrrrrrrrrroooooooooooooo",
    116: "Lrrrrrrrrrrrrrrrrooooooooooooooo",
}
# B: her hand at her hip, the hem drawn up to the side of her briefs
HEM_B = {
    85: "................ggfgggLrrrrrrrrr",
    86: ".................gfggLrrrrrrrrrr",
    87: "................Lrrrrrrrrrrrrrrr",
    88: "................Lrrrrrrrrrrrrrrr",
    89: "................Lrrrrrrrrrrrrrrr",
    90: "................Lrrrrrrrrrrrrrrr",
    91: "...............Lrrrrrrrrrrrrrrrr",
    92: "...............Lrrrrrrrrrrrrrrrr",
    93: "...............Lrrrrrrrrrrrrrrrr",
    94: "...............Lrrrrrrrrrrrrrrrr",
    95: "...............Lrrrrrrrrrrrrrrrr",
    96: "...............Lrrrrrrrrrrrrrrrr",
    97: "...............Lrrrrrrrrrrrrrrrr",
    98: "..............Lrrrrrrrrrrrrrrrrr",
    99: "..............Lrrrrrrrrrrrrrrrro",
    100: "..............Lrrrrrrrrrrrrrrroo",
    101: ".............Lrrrrrrrrrrrrrrrooo",
    102: ".............Lrrrrrrrrrrrrrroooo",
    103: "...........LLrrrrrrrrrrrrrrooooo",
    104: ".........LLrrrrrrrrrrrrrrroooooo",
    105: "........Lrrrrrrrrrrrrrrrrooooooo",
    106: "........Lrrrrrrrrrrrrrrroooooooo",
    107: ".......Lrrrrrrrrrrrrrrrooooooooo",
    108: ".......Lrrrrrrrrrrrrrroooooooooo",
    109: "......Lrrrrrrrrrrrrrrooooooooooo",
    110: "......Lrrrrrrrrrrrrroooooooooooo",
    111: ".....Lrrrrrrrrrrrrrooooooooooooo",
    112: "....Lrrrrrrrrrrrrroooooooooooooo",
    113: "...Lrrrrrrrrrrrrrooooooooooooooo",
    114: "..Lrrrrrrrrrrrrroooooooooooooooo",
    115: ".Lrrrrrrrrrrrrrooooooooooooooooo",
    116: "Lrrrrrrrrrrrrroooooooooooooooooo",
}
HEMS = {"tease_hem_A": HEM_A, "tease_hem_B": HEM_B}
# the cloth bunched in her fist (drawn by hand): digits = shade on the cloth's own ramp (0 dark .. 6 light),
# L its outline; it pokes out below and beside her mitt (the mitt is drawn back on top afterwards)
BX = 53
BUNCH = {"tease_hem_A": {
    88: ".......L.",
    89: ".......4L",
    90: ".L45434L.",
    91: "..L3423L.",
    92: "...L32L..",
    93: "....LL...",
}}
BUNCH["tease_hem_B"] = {y - 5: r for y, r in BUNCH["tease_hem_A"].items()}


def _hex(c):
    return tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))


def _col(t):
    return "#%02x%02x%02x" % tuple(int(round(v)) for v in t)


def _shade(c, ramp, steps):
    """c a shade darker along the cloth's own ramp (its print kept: off-ramp colours blend toward it)"""
    if c in ramp:
        return ramp[max(0, ramp.index(c) - steps)]
    a, b = np.array(_hex(c), float), np.array(_hex(ramp[max(0, 3 - steps)]), float)
    return _col(a * 0.45 + b * 0.55)


def _bare(pn, size):
    """the same pose without the dress: her skin, base underwear or lingerie set, stockings"""
    import june_lingerie as LG
    pose = dict(PJ.POSES[pn])
    if JF.LINGERIE:
        pose = LG._pose(pose, JF.LINGERIE, LG.CHOSEN[JF.LINGERIE], "front")
    if JF.GARTER:
        lp = pose.get("paint")
        gp = LG.garter_painter(JF.GARTER, "front")
        pose = dict(pose, paint=(lambda cv, tone, img: (lp(cv, tone, img) if lp else None, gp(cv, tone, img)) and None))
    return P.render(pose, *size)


def lift_hem(img, cv, pn, o):
    """paint the hand-drawn lifted hem over the dressed render"""
    grid = HEMS[pn]
    bare, bcv = _bare(pn, (cv.w, cv.h))
    ramp = JF.RAMPS[o["cloth"]]
    line = JF.LINES.get(o["cloth"], "#2a1a1e")
    out = dict(img)
    skirt = {(x, y) for (x, y) in img if cv.owner[y, x] >= 0 and cv.parts[cv.owner[y, x]][0] == "skirt"}
    edge = {(x, y) for (x, y) in img if img[(x, y)] in (line,) and (x, y) not in skirt}
    lining = set()
    xmax = max(x for x, _ in img) + 1
    for y, row in grid.items():
        row = row + row[-1] * max(0, xmax - GX - len(row))     # past the grid: its last column carries on
        for i, ch in enumerate(row):
            x = GX + i
            q = (x, y)
            was = q in skirt or q in edge
            if ch == "." or (not was and ch in "Lgf"):
                continue
            if ch == "L":
                out[q] = line
            elif ch in "gf":                 # the bunch in her hand: cloth from the lit front of the skirt
                src = img.get((x - 6, y), img[q])
                out[q] = _shade(src, ramp, 2 if ch == "f" else (0 if (x + y) % 2 else 1))
            elif ch in "ri":
                if q in bare and ch == "r":
                    out[q] = bare[q]
                elif was:
                    out[q] = _shade(img[q], ramp, 2)
                    lining.add(q)
                else:
                    out.pop(q, None)
            elif ch == "o":                  # below the back panel: only her own body
                if q in bare:
                    out[q] = bare[q]
                else:
                    out.pop(q, None)
    # lone lining pixels poking out past the silhouette (scallop tips) go
    for q in list(lining):
        x, y = q
        if sum((x + dx, y + dy) in lining for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))) <= 1:
            out.pop(q, None); lining.discard(q)
    # the back panel's own outline where it meets the background or her leg
    for (x, y) in list(lining):
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            n = (x + dx, y + dy)
            if n not in out:
                out[(x, y)] = line
                break
    # her thigh's edge against the lining (R-SEP: similar colours overlapping get a line)
    for (x, y) in list(out):
        if (x, y) in bare and (x, y) not in lining and (x, y) not in skirt and out[(x, y)] == bare[(x, y)]:
            for dx in (1, -1):
                n = (x + dx, y)
                if n in lining and out[(x, y)] != SKL and bare[(x, y)] in JF.RAMPS["skin"]:
                    out[n] = SKL
    for y, row in BUNCH.get(pn, {}).items():
        for i, ch in enumerate(row):
            q = (BX + i, y)
            if ch == "L":
                out[q] = line
            elif ch.isdigit():
                out[q] = ramp[int(ch)]
    # no lone pixels left hanging off the edits (a narrow skirt leaves the bunch's tip in the air)
    rows = set(grid) | set(BUNCH.get(pn, {}))
    for q in [q for q in out if q[1] in rows and q[0] >= GX]:
        x, y = q
        if sum((x + dx, y + dy) in out for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))) <= 1:
            out.pop(q)
    # her hand stays on top of everything
    for (x, y), c in img.items():
        own = cv.owner[y, x]
        if own >= 0 and cv.parts[own][0] in ("hand1", "forearm1"):
            out[(x, y)] = c
    return out


# v3 (person, 8 Dec): the skirt swings in time with her hips: from the waist, its hem a little further the same way
SWING = {"tease_sway": -0.05, "tease_sway2": 0.05}


def fit(oid, pn):
    """the dressed sprite in one tease pose"""
    if pn in SWING and JF.recipe(oid, "stand_A")["skirt"]["kind"] == "gathered":   # a pencil skirt / shirt hangs tight
        o = dict(JF.recipe(oid, "stand_A"), swing=SWING[pn])
        return JF.render(o, JF.pose_dict(pn), "front", pn)
    if pn not in HEMS:
        return RX.fit(oid, pn, "front")
    o = JF.recipe(oid, "stand_A")
    img, cv = JF.render(o, JF.pose_dict(pn), "front", pn)
    return lift_hem(img, cv, pn, o), cv
