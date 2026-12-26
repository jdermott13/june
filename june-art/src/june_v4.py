"""june_v4.py (12 Dec 2026, playtest fixes): the sheer robe hangs like a robe; lingerie seat designs for the
bent-over scenes (hand-drawn per set, mirrored half-grids); bend-over in just her lingerie; garter straps
on the bent-over seat; the charm bracelet; little props for the gifts around the house.
Nothing here edits a locked renderer: these run after them."""
import numpy as np
import june_pose as P, june_lingerie as LG

CX = P.CX


def _rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


# ------------------------------------------------------------------ 1 the sheer robe hangs off her body (person, 12 Dec)
# The robe falls from under her arms straight past her waist to the widest point of her hips, then hangs loose
# to the hem with a little flare (FLARE, px out per row below the hips, drawn by hand), instead of clinging
# to her waist, seat and thighs. Back: it closes behind her (the gap between her thighs is robe too) and gets
# a few soft vertical folds; front: it's worn open, so only the side panels hang past her hips.
FLARE = [0, 0, 0, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]
HEM = 106.0


def robe_hang(a, cv, view):
    """a: RGBA array of a sprite rendered in the robe (full canvas, same coords as cv). Returns a new array."""
    a = a.copy()
    names = P._owner_names(cv)
    H, W = a.shape[:2]
    R = [_rgb(c) for c in P.RAMPS["under_lg_black"]]
    body = {}
    hem_y, arm_y, hip = None, None, (None, -1)
    for y in range(min(H, cv.h)):
        xs = []
        for x in range(min(W, cv.w)):
            n = names[y, x]
            if not n:
                continue
            b = n.rstrip("0123456789").rstrip("-")
            if b in ("torso", "seat", "thigh", "breast"):
                xs.append(x)
                ly = cv.local[y, x][1]
                if b == "thigh" and ly <= HEM:
                    hem_y = y if hem_y is None else max(hem_y, y)
                if b == "torso" and arm_y is None and ly >= 50:
                    arm_y = y
        if xs:
            body[y] = (min(xs), max(xs))
    if hem_y is None or arm_y is None:
        return a
    for y in range(arm_y, hem_y):
        if y in body and 70 <= y and body[y][1] - body[y][0] > hip[1]:
            hip = (y, body[y][1] - body[y][0])
    hy = hip[0]
    if hy is None:
        return a
    (al, ar), (hl, hr) = body[arm_y], body[hy]

    def bounds(y):
        if y <= hy:
            t = (y - arm_y) / max(1, hy - arm_y)
            return al + (hl - al) * t, ar + (hr - ar) * t
        f = FLARE[min(len(FLARE) - 1, y - hy)]
        return hl - f, hr + f

    for y in range(arm_y, hem_y + 1):
        l, r = bounds(y)
        l, r = int(round(l)), int(round(r))
        bl, br = body.get(y, (l, r))
        for x in range(l, r + 1):
            if a[y, x, 3] > 0 and not (view == "back" and y >= hem_y - 1):
                if view == "back" and y > hy + 1 and (x - CX) % 5 == 2 and bl < x < br:
                    a[y, x, :3] = (a[y, x, :3] * 0.86).astype(np.uint8)        # the folds run over her too
                continue
            if view == "front" and bl < x < br:
                continue                        # worn open: nothing hangs between her legs in front
            edge = x in (l, r)
            if y >= hem_y - 1:
                c, al_ = R[3 if y == hem_y - 1 else 2], 255            # the solid trim along the hem
                if a[y, x, 3] > 0 and view == "back":
                    a[y, x] = (*c, 255); continue
            elif edge:
                c, al_ = R[2], 220
            else:
                fold = (x - CX) % 5 == 2 and y > hy
                c, al_ = R[4 if fold else 6], 150 if fold else 120
            a[y, x] = (*c, al_)
    return a


# ------------------------------------------------------------------ 2 her lingerie on the bent-over seat (person, 12 Dec)
# Hand-drawn per set, on june_bend's hand-painted seat (rows 62..91, centre crease at CX). Each design is a
# table of how far the cloth reaches out from the centre crease on each row (half-width in px, mirrored),
# copied from how the set looks from behind standing (june_lingerie), redrawn for the seat pushed out:
#   black   B: lace tanga: thin lace string round the hips (rows 62-63) + a small lace V down into the crease
#   red     A: high-cut, full seat: covers the cheeks, the leg line rising steeply to the hips
#   ivory   B: tanga in white lace with SHEER sides: a solid V, sheer mesh out to the hip band
#   blue    A: string bikini: one-row string round the hips, white bows at the hip, small triangle back
#   emerald B: high-cut tanga: wide at the hip band, narrowing to the crease
SEAT_ROWS = list(range(62, 92))
_V = lambda rows: {62 + i: w for i, w in enumerate(rows)}
SEAT = {
    "black": dict(band=(62, 63), band_kind="lace", v=_V([6, 6, 6, 5, 5, 5, 4, 4, 4, 3, 3, 3, 2, 2, 2, 1, 1, 1, 1]), v_kind="lace"),
    "red": dict(band=(62, 64), leg=[90, 90, 89, 89, 88, 87, 86, 85, 83, 81, 79, 77, 75, 73, 71, 69, 67, 65, 64], v_kind="solid"),
    "ivory": dict(band=(62, 63), band_kind="solid", v=_V([7, 7, 6, 6, 5, 5, 5, 4, 4, 3, 3, 3, 2, 2, 2, 1, 1, 1]), v_kind="lace",
                  sheer=_V([18, 18, 17, 16, 15, 13, 11, 9, 8])),
    "blue": dict(band=(62, 62), band_kind="solid", v=_V([0, 7, 7, 7, 6, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1]), v_kind="solid", bows=True),
    "emerald": dict(band=(62, 64), band_kind="solid", v=_V([18, 17, 15, 13, 11, 10, 9, 8, 7, 6, 5, 4, 4, 3, 3, 2, 2, 1, 1, 1]), v_kind="solid"),
}


def set_ramp(sid):
    return "under_lg_" + LG.SETS[sid][LG.CHOSEN[sid]]["ramp"]


def seat_cover(sid, dx, y):
    """what covers her seat at (|dx| from the crease, row y): None (bare), 'solid', 'lace', 'sheer'"""
    d = SEAT[sid]
    if d["band"][0] <= y <= d["band"][1]:
        return d.get("band_kind", "solid")
    if "leg" in d:
        i = int(min(len(d["leg"]) - 1, dx))
        return d["v_kind"] if y <= d["leg"][i] else None
    w = d["v"].get(y, 0)
    if dx < w:
        return d["v_kind"]
    if "sheer" in d and dx < d["sheer"].get(y, 0):
        return "sheer"
    return None


def seat_in_set(px, sid, cx=CX, garter=None):
    """px: june_bend.paint_hips / bend output (dict (x,y)->hex). Her base briefs on the seat are repainted as
    set `sid` (None = keep her everyday briefs); bare skin where the set leaves it; the set's own edge line.
    garter: the belt's back straps over her seat down to the stocking tops."""
    UB = P.RAMPS["under_blush"]
    SK = P.RAMPS["skin"]
    out = dict(px)
    lineU = P.LINES.get("under_blush", P.LINES["skin"])
    if sid:
        R, RS = P.RAMPS[set_ramp(sid)], P.RAMPS.get(set_ramp(sid) + "_sheer", P.RAMPS["skin"])
        lineR = R[0]
        cov = {}
        for (x, y), c in px.items():
            if 62 <= y <= 92 and (c in UB or c == lineU):
                dx = abs(x + 0.5 - cx)
                k = seat_cover(sid, dx, y)
                i = UB.index(c) if c in UB else None
                cov[(x, y)] = k
                if c == lineU:                       # the seat's own outline: skin line where it's bare
                    out[(x, y)] = P.LINES["skin"] if k is None else lineR
                    continue
                if k is None:
                    out[(x, y)] = SK[i]
                elif k == "sheer":
                    out[(x, y)] = RS[i]
                elif k == "lace":
                    q = LG._lace(x - cx + 42, y, x, y)
                    out[(x, y)] = RS[i] if q == "hole" else R[int(min(max(i + (q or 0), 1), 6))]
                else:
                    out[(x, y)] = R[i]
        # the set's edges: one tone darker where cloth meets bare skin (leg openings, the V)
        for (x, y), k in cov.items():
            if k in ("solid", "lace") and out[(x, y)] in R:
                if any(cov.get((x + ddx, y + ddy), "x") in (None, "sheer") for ddx, ddy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    out[(x, y)] = R[max(0, R.index(out[(x, y)]) - 2)]
        if SEAT[sid].get("bows"):                   # her white hip bows
            W = P.RAMPS["under_lg_ivory"]
            for s in (-1, 1):
                bx = int(round(cx + s * 12.5))
                for q, j in (((bx, 61), 4), ((bx - 1, 62), 5), ((bx + 1, 62), 5), ((bx, 62), 3), ((bx, 63), 4), ((bx + s, 64), 3)):
                    if q in out:
                        out[q] = W[min(j, len(W) - 1)]
    if garter:
        rec = LG.GARTER[garter]
        B = P.RAMPS["under_lg_" + rec["belt"]]
        for (x, y), c in list(out.items()):
            if not (63 <= y < 100):
                continue
            if c in SK or c in UB or (sid and c in P.RAMPS[set_ramp(sid)]) or (sid and c in P.RAMPS.get(set_ramp(sid) + "_sheer", [])):
                if abs(abs(x + 0.5 - cx) - 8.5) < 0.6:
                    out[(x, y)] = B[3 if y < 90 else 2]
    return out


# ------------------------------------------------------------------ 3 bent over in just her lingerie (+ stockings, chemise, robe)
# Same build as june_bend.bend (the approved hinge): arms reaching to the top, upper back squeezed short and
# lit from above, head dropped, seat hand-painted (paint_hips' seat + thighs, no skirt) in her set, legs from
# the upright back view (stockings and all). The chemise rides up to just under her seat; the robe hangs
# over her hips with its hem at the tops of her thighs, both sheer.
def bend_lg(sid=None, garter=None, neg=None, surface_h=None, sh_drop=8, head_drop=12, hand_x=29.0, stance=3, up=False):
    import june_bend as JB, june_back as BK, poses_june as PJ, rooms as RM
    from june_scene import _part, _shade, round_top
    surface_h = RM.COUNTER_H if surface_h is None else surface_h
    legs = {"leg": {-1: (-stance, stance, 0), 1: (-stance, stance, 0)}}

    def rend(extra):
        base = BK.back(dict(legs, **extra))
        pose = LG._pose(base, sid, LG.CHOSEN[sid], "back") if sid else dict(base)
        fns = []
        if garter:
            fns.append(LG.garter_painter(garter, "back"))
        if fns:
            lp = pose.get("paint")
            pose = dict(pose, paint=lambda cv, tone, img: [f(cv, tone, img) for f in ([lp] if lp else []) + fns] and None)
        return P.render(pose, 84, 160)
    a_img, a_cv = rend({"arm": {-1: (-175, 0, 0, 1.0), 1: (-175, 0, 0, 1.0)}})
    hand_y = JB.FEET - surface_h - 1 - sh_drop
    arm = {s: PJ.reach(dict(legs), s, (CX + s * hand_x, hand_y), 0.85, up_range=(-30, 30)) for s in (-1, 1)}
    b_img, b_cv = rend({"arm": arm})
    SK = P.RAMPS["skin"]
    out = {}
    armpx, armc = {}, {}
    for (x, y), c in b_img.items():
        n = _part(b_cv, x, y)
        if n and n.startswith(JB.ARMS):
            out[(x, y + sh_drop)] = c
            armpx[(x, y + sh_drop)] = n.rstrip("0123456789").rstrip("-")
            armc[(x, y + sh_drop)] = c
    tor = {(x, y): c for (x, y), c in a_img.items() if _part(a_cv, x, y) in ("torso", "neck")}
    t0, t1, s0, s1 = 42 + sh_drop, 74, 42, 66
    back = {}
    for yy in range(t0, t1 + 1):
        sy = int(round(s0 + (yy - t0) * (s1 - s0) / (t1 - t0)))
        for (x, y), c in tor.items():
            if y == sy:
                k = 1 if yy < t0 + 5 else (-1 if yy > t1 - 6 else 0)
                back[(x, yy)] = _shade(c, SK, k) if c in SK else c
    headpx = {}
    for (x, y), c in a_img.items():
        if _part(a_cv, x, y) in JB.HEADP:
            headpx[(x, y + head_drop)] = c
    out.update(headpx)
    out.update(round_top(back, r=5))
    out.update(headpx)                             # v4.2 (person, 12 Dec): her hair lies OVER her set's / chemise's top
    # the seat: june_bend's hand-painted hips with no skirt (her everyday briefs), then her set over it
    o = {"cloth": "skin", "under": "blush"}
    hips = JB.paint_hips(o, "none", {})
    hips = seat_in_set(hips, sid, garter=garter)
    if garter:                                     # the belt round her waist, above the seat
        B = P.RAMPS["under_lg_" + LG.GARTER[garter]["belt"]]
        for (x, y) in list(hips):
            if y in (62, 63) and hips[(x, y)] != P.LINES["skin"]:
                hips[(x, y)] = B[4 if y == 62 else 3]
    for (x, y), c in a_img.items():                # legs: from the upright view, below the seat
        n = _part(a_cv, x, y)
        if y >= JB.HIP_BOT and (n is None or not (n.startswith(JB.ARMS) or n in JB.HEADP or n in ("torso", "neck"))):
            out[(x, y)] = c
    out.update(hips)
    # v4.3 (person, 12 Dec): arm pixels later covered by her back / seat are body now, so the chemise covers them
    armpx = {q: n for q, n in armpx.items() if out.get(q) == armc[q]}
    if neg:
        out = (_neg_up if up else _neg_bent)(out, sid, neg, armpx)
        out.update(headpx)                         # ...and over the chemise / robe
    for (x, y), c in b_img.items():
        n = _part(b_cv, x, y)
        if n and n.startswith("hand"):
            out[(x, y + sh_drop)] = c
    return out


JB_HIP_BOT = 100


def _neg_ramp(sid, neg):
    m = "under_lg_" + (LG.SETS[sid][LG.CHOSEN[sid]]["ramp"] if (neg == "A" and sid) else ("lilac" if neg == "A" else "black"))
    return m, P.RAMPS[m]


def _neg_bent(out, sid, neg, armpx):
    """v4.1 (person, 12 Dec: it clung like shorts and her skin showed through on her hips): leaning over, the
    chemise (A) / robe (B) falls loose from her back and seat. Over her body it reads as cloth (60% cloth, so her
    set and straps show faintly); below her seat it hangs FREE in a bell, away from her thighs, with folds, and
    the hem is a level line (gravity), not a curve hugging her legs."""
    m, R = _neg_ramp(sid, neg)
    LN = set(P.LINES.values())
    line = P.LINES.get(m, R[0])
    hem = 95 if neg == "A" else 99
    top = 50
    res = dict(out)
    rows = {}
    for (x, y) in out:
        if top <= y <= JB_HIP_BOT and (x, y) not in armpx:
            rows.setdefault(y, []).append(x)
    def fold(x, y):
        return np.sin((x - CX) * 1.3 + 0.2) < -0.85
    def inside(x, y):                            # v4.5 (person, 12 Dec): arm pixels within her body's outline are
        xs = rows.get(y)                         # under the chemise, so it covers them (no skin peeking through)
        return bool(xs) and min(xs) < x < max(xs)
    for (x, y), c in out.items():
        if not (top <= y <= hem) or ((x, y) in armpx and not inside(x, y)):
            part = armpx.get((x, y))
            if neg == "B" and part == "upperarm" and top <= y <= hem and c not in LN:
                res[(x, y)] = _mixc(c, R[3], 0.6)       # the robe's sleeves
            continue
        if c in LN:
            res[(x, y)] = line if y > 66 else c
            continue
        k = 3 + (-1 if (y > 84 and fold(x, y)) else 0) + (1 if y < 56 else 0)
        res[(x, y)] = _mixc(c, R[k], 0.6 if y < 88 else 0.8)
    # below her seat: the free-hanging part of the skirt, a little wider than her hips, level hem
    l88 = min(rows.get(86, [CX - 16])); r88 = max(rows.get(86, [CX + 16]))
    for y in range(86, hem + 1):
        f = 1 + (y - 86) // 4
        for x in range(l88 - f, r88 + f + 1):
            q = (x, y)
            edge = x in (l88 - f, r88 + f)
            if y == hem or edge:
                res[q] = line
            elif y == hem - 1:
                res[q] = R[4]                            # the lace / trim along the hem
            elif q not in out or out[q] in LN or q not in res or res[q] == out.get(q):
                k = 3 + (-1 if fold(x, y) else 0) + (1 if x - l88 < 3 else 0)
                base = out.get(q)
                res[q] = _mixc(base, R[k], 0.8) if (base and base not in LN) else R[k + 1]
    # v4.5 (person, 12 Dec, circled): from under her arms down to the bell, the loose chemise / robe falls in a
    # straight line out to the hem's width, OVER her elbows (her arms reach forward, behind it). Doubled-up loose
    # cloth there is denser (85%), so no skin shows through; its edge gets the cloth's outline.
    y0 = 58
    if rows.get(y0):
        for side in (-1, 1):
            e0 = min(rows[y0]) if side < 0 else max(rows[y0])
            e1 = (l88 - 1) if side < 0 else (r88 + 1)
            for y in range(y0, 86):
                if not rows.get(y):
                    continue
                be = min(rows[y]) if side < 0 else max(rows[y])
                xe = int(round(e0 + (e1 - e0) * (y - y0) / (86 - y0)))
                if (xe - be) * side <= 0:
                    continue                             # the body is already as wide as the drape here
                for x in range(be, xe + side, side):
                    q = (x, y)
                    if x == xe:
                        res[q] = line
                        continue
                    base = out.get(q)
                    k = 3 + (1 if abs(x - xe) < 2 else 0)
                    res[q] = _mixc(base, R[k], 0.85) if (base and base not in LN) else R[k]
    return res


def _arms_behind(res, armpx, neg, sid):
    """v4.3 (person, 12 Dec): leaning forward, her arms reach ahead of her body, so they sit BEHIND her hips and the
    chemise / robe: where an arm meets the cloth's side, the cloth gets its own outline (universal back rule), and
    the loose cloth laps 1 px over the arm."""
    m, R = _neg_ramp(sid, neg)
    line = P.LINES.get(m, R[0])
    out = dict(res)
    rows = {}
    for (x, y) in res:
        if 50 <= y <= 99 and (x, y) not in armpx:
            rows.setdefault(y, []).append(x)
    for y, xs in rows.items():
        for edge, step in ((min(xs), -1), (max(xs), 1)):
            a, b = (edge + step, y), (edge + 2 * step, y)
            if a in armpx and a in res:
                if b in armpx and b in res:
                    out[a] = _mixc(res[a], R[3], 0.6)       # the cloth laps over the arm...
                    out[b] = line                           # ...and its edge is outlined against it
                else:
                    out[a] = line
    return out


def _neg_up(out, sid, neg, armpx):
    """v4.1 (person, 12 Dec): lifted out of the way like the dresses: june_bend's flipped-up skirt drape, drawn in
    the chemise / robe cloth, over her seat in her set (which stays plainly visible), with the rest of it bunched on
    her lower back. Over the bunched band the cloth is doubled up, so it is denser (80%)."""
    import june_bend as JB
    m, R = _neg_ramp(sid, neg)
    o = {"cloth": m, "under": "blush"}
    g = JB.paint_hips(o, "gathered", {})
    BODY = set(P.RAMPS["skin"]) | set(P.RAMPS["under_blush"]) | {P.LINES["skin"], P.LINES.get("under_blush")}
    n = JB.paint_hips(o, "none", {})
    res = dict(out)
    LN = set(P.LINES.values())
    for q, c in g.items():
        if n.get(q) == c or c in BODY or (q not in out and q[1] >= 86 and abs(q[0] + 0.5 - CX) < 2):
            continue                                    # (nor a dark strip of skirt lining in the gap between her thighs)                                    # her seat / thighs: keep the set as painted
        under = out.get(q)
        res[q] = _mixc(under, c, 0.8) if (under and under not in LN and c not in LN) else c
    for (x, y), c in out.items():                       # the rest bunched up on her lower back + sheer over her back
        if (x, y) in armpx or c in LN or not (46 <= y <= 63):
            continue
        if y >= 55:
            k = 3 + (1 if y in (56, 60) else 0) - (1 if y in (58, 62) or np.sin(x * 0.9) > 0.7 else 0)
            res[(x, y)] = _mixc(c, R[k], 0.85)
        else:
            res[(x, y)] = _mixc(c, R[4], 0.55)
    return res


def _mixc(a, b, t):
    A, B = _rgb(a), _rgb(b)
    return "#%02x%02x%02x" % tuple(int(round(A[i] * (1 - t) + B[i] * t)) for i in range(3))


# ------------------------------------------------------------------ 4 the charm bracelet (a gift she wears some days)
# A thin gold band on her left forearm right where it meets her (mitt) hand, with one charm catching the light.
# Placed per sprite from the rig's own parts (forearm1 pixels touching hand1), so it rides along in every pose.
GOLD = [(0x6a, 0x4a, 0x10), (0xa0, 0x7a, 0x20), (0xd4, 0xaa, 0x3a), (0xf2, 0xd4, 0x70)]


def bracelet_patch(a, cv):
    """a: RGBA sprite (same coords as cv). Returns an RGBA patch (or None) with the bracelet."""
    names = P._owner_names(cv)
    H, W = min(a.shape[0], cv.h), min(a.shape[1], cv.w)
    hand = [(x, y) for y in range(H) for x in range(W) if names[y, x] == "hand1" and a[y, x, 3] > 0]
    if len(hand) < 3:
        return None
    hs = np.array(hand)
    out = np.zeros_like(a)
    band = []
    for y in range(H):
        for x in range(W):
            if names[y, x] == "forearm1" and a[y, x, 3] > 0:
                d = np.min(np.abs(hs - (x, y)).sum(axis=1))
                if d <= 2:
                    band.append((x, y, d))
    if not band:
        return None
    for x, y, d in band:
        out[y, x] = (*GOLD[2 if (x + y) % 2 else 1 if d == 2 else 3], 255)
    x, y, _ = max(band, key=lambda t: (t[1], -t[0]))           # the charm: the lowest band pixel
    out[y, x] = (*GOLD[3], 255)
    return out


# ------------------------------------------------------------------ 5 the gifts around the house (hand-drawn props, pixel grids)
# letters -> colours per prop; '.' = clear. Drawn at 1x like the rooms.
OL = (0x46, 0x32, 0x2c)
FLOWER_COL = {"roses": [(0x8a, 0x1a, 0x2a), (0xc8, 0x32, 0x4a), (0xe8, 0x6a, 0x7a), (0x8a, 0x1a, 0x2a)],
              "daisies": [(0xb8, 0xb0, 0xa4), (0xf4, 0xf0, 0xe6), (0xff, 0xff, 0xfa), (0xe8, 0xb8, 0x30)],
              "tulips": [(0xb0, 0x3a, 0x50), (0xec, 0x70, 0x88), (0xf8, 0xa8, 0xb8), (0xb0, 0x3a, 0x50)],
              "violets": [(0x4a, 0x2a, 0x78), (0x7a, 0x5a, 0xb0), (0xa8, 0x8a, 0xd8), (0xe8, 0xc8, 0x40)]}
VASE = ["...Bb.bB....",
        "..bBCb.bBb..",
        ".bBBbgBBCBb.",
        ".BCbgBbBBb..",
        "..bBGgbCBb..",
        "...gsGgsg...",
        "....sGss....",
        "...ovvvvo...",
        "..ovhvvwvo..",
        "..ovhwwwvo..",
        "..ovhwwwvo..",
        "...ovwwvo...",
        "...oooooo..."]
CHOC = ["..ooo.ooo..",
        ".oRRRoRRRo.",
        "oRrRRRRRRro",
        "oRrRRyRRRRo",
        "oRRRyYyRRRo",
        ".oRRRyRRRo.",
        "..oRRRRRo..",
        "...oRRRo...",
        "....oRo....",
        ".....o....."]
RECORD = ["oooooooooooooo",
          "oAAAAAAAAAAAAo",
          "oooooooooooooo"]
PERFUME = ["..Yy....",
           "..oo.pp.",
           ".oPPo.p.",
           "oPhPPo..",
           "oPhPPo..",
           "oPPPPo..",
           ".oooo..."]
RIBBON = [".rr.rr.",
          "rRRoRRr",
          ".rroRr.",
          "..r.r..",
          ".r...r."]
NOTE = ["owwwo",
        "owHwo",
        "owwwo",
        "ooooo"]


def _grid(rows, pal):
    h, w = len(rows), max(len(r) for r in rows)
    a = np.zeros((h, w, 4), np.uint8)
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch in pal:
                c = pal[ch]
                a[y, x] = (*c[:3], c[3] if len(c) > 3 else 255)
    return a


def props():
    """name -> RGBA array"""
    out = {}
    G = {"g": (0x5a, 0x9a, 0x5a), "G": (0x3a, 0x6a, 0x3a), "s": (0x4a, 0x7a, 0x3a), "o": (0x6a, 0x88, 0x98),
         "v": (0xc8, 0xe4, 0xf0, 200), "h": (0xf0, 0xfa, 0xff, 230), "w": (0x9c, 0xc8, 0xdc, 220)}
    for k, (d, m, l, c) in FLOWER_COL.items():
        out["vase_" + k] = _grid(VASE, dict(G, b=d, B=m, C=c if k in ("daisies", "violets") else l))
    out["chocbox"] = _grid(CHOC, {"o": OL, "R": (0xc8, 0x32, 0x4a), "r": (0xe8, 0x6a, 0x7a), "y": (0xd4, 0xaa, 0x3a), "Y": (0xf2, 0xd4, 0x70)})
    sleeves = [(0x4a, 0x7a, 0xc0), (0xe8, 0xb8, 0x30), (0xc8, 0x32, 0x4a)]
    for n in (1, 2, 3):
        rows = []
        for i in range(n):
            rows += [r.replace("A", "ABC"[i]) for r in (RECORD if i == 0 else RECORD[1:])]
        rows = rows[::-1] if False else rows
        out[f"records{n}"] = _grid(rows, {"o": OL, "A": sleeves[0], "B": sleeves[1], "C": sleeves[2]})
    out["perfume"] = _grid(PERFUME, {"o": OL, "P": (0xf0, 0xa8, 0xc0, 230), "h": (0xff, 0xe8, 0xf0), "Y": (0xd4, 0xaa, 0x3a), "y": (0xf2, 0xd4, 0x70), "p": (0xe0, 0x78, 0x98)})
    out["ribbon"] = _grid(RIBBON, {"o": (0x9a, 0x2a, 0x4a), "r": (0xd8, 0x58, 0x80), "R": (0xf0, 0x88, 0xa8)})
    for n in (1, 2, 3):
        a = np.zeros((4 + 2 * (n - 1), 5 + 2 * (n - 1), 4), np.uint8)
        note = _grid(NOTE, {"o": (0xb8, 0xa8, 0x98), "w": (0xfc, 0xf8, 0xf0), "H": (0xd6, 0x48, 0x6e)})
        for i in range(n):
            y, x = 2 * (n - 1 - i), 2 * i
            m = note[:, :, 3] > 0
            a[y:y + 4, x:x + 5][m] = note[m]
        out[f"notes{n}"] = a
    return out
