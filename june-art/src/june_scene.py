"""June's lead-up and after poses for the fade-to-black scenes (review v1, 8 Dec 2026).

The person (8 Dec): a little animation before each fade, never explicit. E.g. bend-over: she turns
away, puts her hands on the table/counter, and a liftable skirt is hiked up to show her underwear.
Go-down-on-you: a little nervous, kneels slowly, ties her hair up. Afterwards (when it makes sense)
she fades back in a little dishevelled, partly dressed, dazed, then goes to freshen up.

Nothing locked is edited: poses are added to poses_june.POSES / june_back.POSES at import.
  SCENE           {question: {"A": name, "B": name}}  the review questions
  fit(oid, name)  the sprite (front or back view picked by the pose), with any recipe change
  GLOW            the after-scene faces (recipe dicts for june_face, not new locked expressions)

Content rules: underwear always painted under the hike (the base-layer standing rule); no nudity;
the after look reuses the planned undress_1 reveal (off the shoulders), which R-NONIP already covers.

Run from src/:  PYTHONPATH=.:../../art-pipeline/tools:../../art-pipeline/src
"""
import numpy as np
import june_pose as P
import poses_june as PJ
import june_fit as FT
import june_back as BK
import june_react as RX

# ------------------------------------------------------------------ faces
GLOW = {
    "A": dict(eyes="lidded", brows="worried", mouth="soft", blush=3, label="Dazed: half-lidded, lips parted, flushed"),
    "B": dict(eyes="closed", brows="relaxed", mouth="small", blush=3, label="Dreamy: eyes closed, little smile, flushed"),
}
GLOW["A"]["extra"] = [((49, 17), "T"), ((49, 18), "3")]       # a little glow at her temple (the sweat-drop pixels)

# ------------------------------------------------------------------ kneeling (front view)
KNEEL = {"root": (0, 33), "leg": {-1: (0, 0, 0, 1.0, 0.05), 1: (0, 0, 0, 1.0, 0.05)}, "foot_k": 0.1}
S = {}
S["kneel_A"] = dict(KNEEL, face="bashful", arm={-1: (6, 40, 20, 0.62), 1: (6, 42, 20, 0.62)},
                    front_arms=(-1, 1), front_order=(1, -1))                       # hands folded in her lap
S["kneel_B"] = dict(S["kneel_A"])                                                    # same, skirt pooled on the floor (recipe)
S["tie_A"] = dict(KNEEL, face="flirty", arm={-1: (-130, -80, 0, 0.8), 1: (-130, -80, 0, 0.8)},
                  arm_layer={-1: "behind_head", 1: "behind_head"},
                  body_forms=lambda cv, rig, tb: (RX.raised_shoulder(-1)(cv, rig, tb), RX.raised_shoulder(1)(cv, rig, tb)))
S["tie_B"] = RX.reach_fwd(dict(KNEEL, face="flirty", arm={1: (-130, -80, 0, 0.8)}, arm_layer={1: "behind_head"},
                               front_arms=(-1,), body_forms=RX.raised_shoulder(1)),
                          -1, (39.5, 61.0), 0.75, 0.6)                             # one hand gathering her hair, the other at her lips
S["nervous"] = dict(PJ.POSES["stand_B"], face="anxious")

# ------------------------------------------------------------------ turned away, hands on the table / counter (back view)
LEAN_A = {"body": (0, 3), "head": (0, 4), "arm": {-1: (-18, 6, 0, 0.75, 0.8), 1: (-18, 6, 0, 0.75, 0.8)}}
LEAN_B = {"body": (0, 5), "head": (0, 8), "arm": {-1: (-26, 14, 0, 0.6, 0.65), 1: (-26, 14, 0, 0.6, 0.65)}}
B = {"lean_A": LEAN_A, "lean_B": LEAN_B}
for o in "AB":
    for h in "AB":
        B[f"hike{h}_{o}"] = dict(B[f"lean_{o}"])
# the hike: the back hem lifted (june_outfits back_rise): A halfway (an arch over her seat), B all the way up
HIKE = {"A": dict(back_rise=20.0, rise_flat=False), "B": dict(back_rise=30.0, rise_flat=True)}
LIFTABLE = ("housedress", "gingham", "sunday_navy", "sunday_turquoise", "nightgown", "nightshirt")   # every M1 outfit has a skirt or hem

# ------------------------------------------------------------------ after (front view, dishevelled)
S["after_A"] = dict(PJ.POSES["stand_B"], face=dict(GLOW["A"]))                    # dressed again, mussed hair, dazed
S["after_B"] = dict(PJ.POSES["undress_1"], face=dict(GLOW["A"]))                  # still holding the dress up off her shoulders

for k, v in S.items():
    PJ.POSES[k] = v
for k, v in B.items():
    BK.POSES[k] = v
BACK = set(B)


def mussed(img, rig_head_off):
    """a few stray curls and a loose lock over her brow (after scenes)"""
    hx, hy = int(round(rig_head_off[0])), int(round(rig_head_off[1]))
    dark, mid = P.RAMPS["hair"][0], P.RAMPS["hair"][2]
    strays = [((27, 14), dark), ((26, 13), dark), ((57, 12), dark), ((58, 11), dark), ((33, 7), dark), ((34, 6), dark),
              ((52, 6), dark), ((39, 16), mid), ((40, 17), mid), ((40, 18), dark)]
    for (x, y), c in strays:
        q = (x + hx, y + hy)
        img[q] = c
    return img


def fit(oid, name):
    if name in BACK:
        o = FT.recipe(oid, "stand_A", "back")
        if name.startswith("hike"):
            o.update(HIKE[name[4]])
        return FT.render(o, BK.back(BK.POSES[name]), "back", name)
    if name == "after_B":
        PJ.POSES["undress_1"], keep = S["after_B"], PJ.POSES["undress_1"]
        try:
            img, cv = RX.fit(oid, "undress_1")
        finally:
            PJ.POSES["undress_1"] = keep
        return mussed(img, cv.rig.head_off), cv
    if name == "kneel_B":
        o = FT.recipe(oid, "stand_A"); o["skirt"] = dict(o["skirt"], hem=o["skirt"]["hem"] + 11, flare=o["skirt"].get("flare", 0) + 3)
        return FT.render(o, PJ.POSES[name], "front", name)
    img, cv = FT.fit(oid, name)
    if name == "after_A":
        img = mussed(img, cv.rig.head_off)
    return img, cv


SCENE = {
    "Before kneeling (go down on you)": {"A": "kneel_A", "B": "kneel_B"},
    "Tying her hair up": {"A": "tie_A", "B": "tie_B"},
    "Turned away, hands on the table / counter": {"A": "lean_A", "B": "lean_B"},
    "Skirt hiked up": {"A": "hikeA_A", "B": "hikeB_A"},
    "After: how she looks": {"A": "after_A", "B": "after_B"},
}


# ================================================================== v2 (person, 8 Dec): a real bend for 3, a bunched skirt for 4
# The rig can't bend her torso without squashing her seat, so the bend is spliced: her hips, seat
# and legs from the upright back view (unchanged, underwear and all), her upper body from a second
# render with the back foreshortened (leaning away from you) and lowered onto the hips, and her arms
# reaching down to plant her hands on the counter / table top (COUNTER_H above her feet).
import june_front as J
import rooms as RM

WAIST = 64.0                      # rest row where the upper body is cut and lowered
ARMS = ("upperarm", "forearm", "hand")
UPPER = ("torso", "neck", "hair_back", "locks", "rolls", "face", "fringe", "breast")
FEET_ROW = 153                    # her shoe soles in the back-view sprite


def _part(cv, x, y):
    i = cv.owner[y, x]
    return cv.parts[i][0] if i >= 0 else None


def bend(oid, hike=None, lean=0.5, head_drop=24, surface_h=RM.COUNTER_H, hand_x=27.0, stance=3):
    """oid's back view bent forward over a surface `surface_h` px above her feet.
    hike: None, or the HIKE option ("A"/"B"); lean: how much of her upper back still shows (0..1)."""
    o = FT.recipe(oid, "stand_A", "back")
    if hike:
        o.update(HIKE[hike])
    legs = {"leg": {-1: (-stance, stance, 0), 1: (-stance, stance, 0)}}
    a_img, a_cv = FT.render(o, BK.back(dict(legs)), "back", "bend_low")
    d = (WAIST - 45.0) * (1 - lean)                       # how far her shoulders drop
    hand_y = FEET_ROW - surface_h + 1 - d                  # hand on the top, in the upper render's rows
    up = dict(legs, torso_k=lean, head=(0, head_drop))
    for s in (-1, 1):
        if surface_h > RM.COUNTER_H + 4:                  # a higher top (the table): arms reach forward, foreshortened
            up = RX.reach_fwd(up, s, (P.CX + s * hand_x, hand_y), 0.8, 0.7, up_range=(-60, 40))
        else:
            arm = dict(up.get("arm", {})); arm[s] = PJ.reach(up, s, (P.CX + s * hand_x, hand_y), 0.95, up_range=(-60, 40))
            up = dict(up, arm=arm)
    b_img, b_cv = FT.render(o, BK.back(up), "back", "bend_up")
    di = int(round(d))
    wb = 45.0 + (WAIST - 45.0) * lean                      # the waist row in the upper render
    out = {}
    # 1 arms, behind everything (the universal back rule)
    for (x, y), c in b_img.items():
        n = _part(b_cv, x, y)
        if n and n.startswith(ARMS):
            out[(x, y + di)] = c
    # 2 hips, seat, legs and skirt from the upright render
    for (x, y), c in a_img.items():
        n = _part(a_cv, x, y)
        if not n or n.startswith(ARMS) or (n in UPPER and y < WAIST):
            continue
        out[(x, y)] = c
    # 3 the leaning upper body, lowered onto the waist. Bent forward, her head drops below her
    #   shoulder line: hair first, then her back over it, so only the crown peeks over her shoulders
    HEADP = ("hair_back", "locks", "rolls", "face", "fringe")
    for (x, y), c in b_img.items():                        # her head, dropped forward between her shoulders
        n = _part(b_cv, x, y)
        if n in HEADP and y + di < WAIST:
            out[(x, y + di)] = c
    back = {}
    for (x, y), c in b_img.items():
        n = _part(b_cv, x, y)
        if n and not n.startswith(ARMS) and n not in HEADP and y < wb:
            back[(x, y + di)] = c
    out.update(round_top(back, r=6))
    if hike == "B":
        out = bunch(out, a_img, a_cv, o)
    return out, (a_cv, b_cv, o)


def _shade(c, ramp, k):
    """move colour c k steps along the cloth ramp (other colours, e.g. a print's, darken/lighten a touch)"""
    if c in ramp:
        return ramp[max(0, min(len(ramp) - 1, ramp.index(c) + k))]
    r, g, b = (int(c[i:i + 2], 16) for i in (1, 3, 5))
    f = 1 + 0.12 * k
    return "#%02x%02x%02x" % tuple(max(0, min(255, int(v * f))) for v in (r, g, b))


def bunch(out, a_img, a_cv, o):
    """the skirt hiked all the way up and bunched at her waist: a thick gathered roll, wider than
    her hips, deep folds, a turned-under scalloped lower edge and a soft shadow on her briefs below"""
    ramp, line = P.RAMPS[o["cloth"]], P.LINES[o["cloth"]]
    cloth = {(x, y): c for (x, y), c in a_img.items() if _part(a_cv, x, y) == "skirt"}
    if not cloth:
        return out
    xs = [x for x, _ in cloth]
    x0, x1 = min(xs), max(xs)
    bot = {x: max(y for (xx, y) in cloth if xx == x) for x in range(x0, x1 + 1) if any(xx == x for xx, _ in cloth)}
    top = int(WAIST) - 2
    roll = {}
    for x in range(x0 - 3, x1 + 4):
        xc = min(max(x, x0), x1)
        b = bot.get(xc, max(bot.values()))
        edge = min(x - (x0 - 3), (x1 + 3) - x)          # 0 at the outermost columns
        b = b + 2 + int(round(1.2 * np.sin(x * 0.95))) - (2 - min(edge, 2))
        t = top + (2 - min(edge, 2))
        for y in range(t, b + 1):
            src = cloth.get((xc, y)) or cloth.get((xc, min(y, bot.get(xc, y)))) or ramp[3]
            fold = np.sin(x * 1.15 + (y - t) * 0.25)
            k = 1 if fold > 0.55 else (-2 if fold < -0.6 else 0)
            if y >= b - 1:
                k -= 2                                     # turned-under edge
            roll[(x, y)] = _shade(src, ramp, k)
    # outline round the roll
    for (x, y) in list(roll):
        if any((x + dx, y + dy) not in roll for dx, dy in ((1, 0), (-1, 0), (0, 1))) and \
                (x, y + 1) not in roll or (x - 1, y) not in roll or (x + 1, y) not in roll:
            roll[(x, y)] = line
    # a soft shadow just under the roll on whatever shows below (briefs, skin)
    for (x, y) in list(roll):
        q = (x, y + 1)
        if q not in roll and q in out:
            for rk in ("under_blush", "skin"):
                rr = P.RAMPS.get(rk)
                if rr and out[q] in rr:
                    out[q] = rr[max(0, rr.index(out[q]) - 1)]
                    break
            else:
                out[q] = _shade(out[q], [], -1)
    out.update(roll)
    return out


def round_top(px, r=6):
    """round the outer corners of her shoulders (seen from behind and above, bent over, they're a soft
    hump, not the flat top the upright torso has under her hair). Each column's top outline pixel moves
    down to the new edge."""
    cols = {}
    for (x, y) in px:
        cols.setdefault(x, []).append(y)
    x0, x1 = min(cols), max(cols)
    out = dict(px)
    for x, ys in cols.items():
        e = min(x - x0, x1 - x)
        if e >= r:
            continue
        drop = int(round(r - np.sqrt(max(0.0, r * r - (r - e) ** 2))))
        t = min(ys)
        line = px[(x, t)]
        for y in range(t, t + drop):
            out.pop((x, y), None)
        if (x, t + drop) in out:
            out[(x, t + drop)] = line
    return out


# ------------------------------------------------------------------ v2 (person): hair gathered up, off her shoulders
from contextlib import contextmanager


@contextmanager
def hair_up():
    """her hair swept back and gathered in her hands behind her head: no side locks or end rolls,
    the back mass stops at her nape, so her neck, jaw and shoulders are bare"""
    keep = J._hair_back, J._side_locks, J._rolls
    orig_back = keep[0]

    def back(look):
        f = orig_back(look)

        def g(X, Y):
            inside, a, b, c = f(X, Y)
            dx = np.abs(X - P.CX)
            return inside & (Y < 25.0 - 3.0 * np.clip((dx - 9.0) / 5.0, 0, 1)), a, b, c   # tucked in behind her ears
        return g

    def none(look):
        return lambda X, Y: (np.zeros_like(X, dtype=bool), np.zeros_like(X, dtype=float), np.zeros_like(X, dtype=float), np.ones_like(X, dtype=float))
    J._hair_back, J._side_locks, J._rolls = back, none, none
    try:
        yield
    finally:
        J._hair_back, J._side_locks, J._rolls = keep


TIE_ARM = (-145, -95, 0, 0.8)          # v2 (person): hands further back behind her head
S["tie_A"] = dict(S["tie_A"], arm={-1: TIE_ARM, 1: TIE_ARM})
PJ.POSES["tie_A"] = S["tie_A"]


def tie(oid):
    with hair_up():
        return FT.fit(oid, "tie_A")


# ------------------------------------------------------------------ v2 (person): an after look that reads
HAIRP = ("hair_back", "locks", "rolls", "fringe")


def mussed2(img, cv, seed=0):
    """tousled hair: the hair's edge pushed out in soft uneven tufts (each one a little round lump of
    hair grown out of the mass, shaded like it, outlined on its outer side) plus a couple of loose
    curls, and one lock fallen over her brow. Everything starts inside the hair, so it stays attached."""
    hair = {(x, y) for (x, y) in img if _part(cv, x, y) in HAIRP}
    if not hair:
        return img
    HR = P.RAMPS["hair"]
    dark = P.LINES["hair"]
    cx = sum(x for x, _ in hair) / len(hair)
    top = min(y for _, y in hair)
    cy = top + 13
    out = dict(img)
    grown = set(hair)

    def edge_at(ang):
        a = np.radians(ang)
        dx, dy = np.cos(a), np.sin(a)
        r, base = 0.0, None
        while r < 40:
            q = (int(round(cx + dx * r)), int(round(cy + dy * r)))
            if q in hair:
                base = q
            elif base is not None:
                break
            r += 0.5
        return base, dx, dy
    tufts = [(-170, 1.6), (-146, 2.0), (-122, 1.4), (-100, 1.8), (-78, 1.5), (-55, 2.0), (-30, 1.6), (-8, 1.4), (190, 1.5)]
    new = {}
    for k, (ang, rad) in enumerate(tufts):
        base, dx, dy = edge_at(ang + 5 * np.sin(seed + k))
        if base is None:
            continue
        ox, oy = base[0] + dx * (rad * 0.9), base[1] + dy * (rad * 0.9)
        R = int(np.ceil(rad)) + 1
        for yy in range(int(oy) - R, int(oy) + R + 1):
            for xx in range(int(ox) - R, int(ox) + R + 1):
                if (xx - ox) ** 2 + (yy - oy) ** 2 <= rad * rad and (xx, yy) not in hair:
                    lit = -((xx - ox) * 0.7 + (yy - oy) * 0.7) / max(rad, 1)        # light from the upper left
                    new[(xx, yy)] = HR[3 + (1 if lit > 0.3 else 0) - (1 if lit < -0.4 else 0)]
    # two loose curls: a short hooked strand off the side of the hair
    for k, ang in enumerate((-138, -42)):
        base, dx, dy = edge_at(ang)
        if base is None:
            continue
        px, py = -dy, dx
        for t, (f, side) in enumerate(((1, 0), (2, 0.6), (3, 1.4), (3, 2.3), (2, 2.8))):
            q = (int(round(base[0] + dx * f + px * side * (1 if k else -1))), int(round(base[1] + dy * f + py * side * (1 if k else -1))))
            if q not in hair:
                new[q] = HR[3] if t < 2 else HR[2]
    grown |= set(new)
    for q, c in new.items():
        out[q] = c
    # outline the new outer edge
    for (x, y) in new:
        for d in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            n = (x + d[0], y + d[1])
            if n not in grown and n not in img:
                out[n] = dark
    # a loose lock fallen over her brow, from the hairline on her right
    x0 = int(round(cx + 5))
    col = [y for (x, y) in hair if x == x0 and y < top + 16]
    if col:
        y0 = max(col)
        for i, (ddx, ddy) in enumerate(((0, 1), (1, 2), (1, 3), (0, 4))):
            out[(x0 + ddx, y0 + ddy)] = HR[3] if i < 2 else dark
    return out


def mussed3(img, cv, seed=0):
    """subtle tousle (person, 8 Dec: v2 tufts 'a little silly'): the hair keeps its shape; only two
    fine 1 px flyaway strands lift off the crown (grown from the hair edge, so attached), a few
    pixels of the top edge are roughened by one shade, and a single short lock slips onto her brow."""
    hair = {(x, y) for (x, y) in img if _part(cv, x, y) in HAIRP}
    if not hair:
        return img
    HR = P.RAMPS["hair"]
    dark = P.LINES["hair"]
    xs = [x for x, _ in hair]
    cx = sum(xs) / len(xs)
    top = min(y for _, y in hair)
    out = dict(img)

    def top_at(x):
        col = [y for (xx, y) in hair if xx == x]
        return min(col) if col else None
    # two fine strands: a short arc off the crown, left of centre and right of centre
    for x0, path in ((int(round(cx - 5)), ((0, -1), (-1, -2), (-2, -2))),
                     (int(round(cx + 4)), ((0, -1), (1, -2)))):
        y0 = top_at(x0)
        if y0 is None:
            continue
        for i, (dx, dy) in enumerate(path):
            q = (x0 + dx, y0 + dy)
            if q not in img:
                out[q] = dark if i == len(path) - 1 else HR[2]
    # roughen the top edge: every few px along the crown, the outline pixel goes one shade lighter
    for x in range(int(cx) - 8, int(cx) + 9, 3):
        y = top_at(x)
        if y is not None and (x + seed) % 2 == 0:
            out[(x, y)] = HR[2]
    # one short lock slipping onto her brow from the hairline on her right
    x0 = int(round(cx + 5))
    col = [y for (x, y) in hair if x == x0 and y < top + 16]
    if col:
        y0 = max(col)
        for i, (ddx, ddy) in enumerate(((0, 1), (1, 2))):
            out[(x0 + ddx, y0 + ddy)] = HR[3] if i == 0 else dark
    return out


def after(oid, look="A"):
    """the after look: A dressed again, hair mussed, dazed; B her dress still pulled down off her
    shoulders (her bra showing above it), hair mussed, dazed"""
    if look == "A":
        img, cv = FT.fit(oid, "after_A")
        return mussed3(img, cv), cv
    o = FT.recipe(oid, "stand_A")
    o = dict(o, neck="reveal", sleeves="reveal", reveal_y=51.0, cleavage=True,
             collar=False, bow=False, buttons=False, pearls=False, apron=None)
    pose = dict(PJ.POSES["stand_B"], face=dict(GLOW["A"]))
    img, cv = FT.render(o, pose, "front", "after_B")
    return mussed3(img, cv), cv
