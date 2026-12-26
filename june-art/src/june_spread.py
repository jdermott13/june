"""Counter sit, knees parted: the person's method (review counter_v4..v7, 8-9 Dec 2026), for every outfit.

  * her legs = the screen-left leg of the legs-crossed sitting sprite (sit_B, thigh-1 + calf-1 + foot-1 and the bulge
    under that thigh), taken EXACTLY as drawn on the approved rummy lap (june_rummy.fix_lap "sit_B"), mirrored so the
    knee points out, moved S px out; the other leg is the mirror image of it                          (v4)
  * a new outline down the outside of each thigh (EDGE)                                               (v4)
  * then each leg moved up 5 and in 4 so the underside of the thigh lines up with the crotch (DX, DY);
    the briefs show as a V between the thighs (VEDGE), outer outline where thigh meets hip            (v5)
  * hands follow the knees (HANDS), thigh pixels touching a hand / forearm become outline (separation),
    a soft crease down the middle of the gusset (CREASE)                                              (v6)
  * the inner notch line above each thigh's underside is plain skin                                   (v7)
Above the roll her dress (june_counter's ROLL grid, approved v2) as drawn; stockings / garters, her set and her
shoes come with her legs. Honours june_fit.LINGERIE / GARTER like every fit."""
import june_fit as JF, june_pose as P, poses_june as PJ

SKL = JF.LINES["skin"]
SK = JF.RAMPS["skin"]
ARMS = ("upperarm-1", "upperarm1", "forearm-1", "forearm1", "hand-1", "hand1")
LEG2 = ("thigh1", "calf1", "foot1")
S = 5                       # v4: the mirrored leg moved this many px out
DX, DY = 4, -5              # v5: then up 5, in 4
HANDS = {-1: (26.0, 96.0), 1: (58.0, 96.0)}      # v6: her hands on her knees
EDGE = {**{y: 18 for y in range(97, 107)}, **{y: 19 for y in range(107, 113)}}   # v4 coords (before DX/DY)
X0 = 28                     # v4 gusset grid, left half (right half mirrored x -> 83 - x); only row 95 survives v5
GUSSET95 = "=fffffeeeeeeee"
VEDGE = {92: 36, 93: 37, 94: 37, 95: 38, 96: 38, 97: 38, 98: 38, 99: 38, 100: 38}
CREASE = {(41, 97): 2, (41, 98): 2, (41, 99): 2, (41, 100): 2, (42, 99): 3, (42, 100): 3,
          (40, 97): 5, (40, 98): 5, (40, 99): 5, (43, 98): 4, (43, 99): 4}
M = lambda x: 83 - x
BBOX = (23, 42)


def _part(cv, q):
    o = cv.owner[q[1], q[0]]
    return cv.parts[o][0] if o >= 0 else None


def _ramp(sid):
    """her briefs' ramp + line: the set worn, else the everyday blush pink"""
    if sid:
        import june_lingerie as LG
        m = "under_lg_" + LG.SETS[sid][LG.CHOSEN[sid]]["ramp"]
        return JF.RAMPS[m], JF.LINES.get(m, "#2e2622")
    return JF.RAMPS["under_blush"], JF.LINES.get("under_blush", "#2e2622")


def _bare_pose(pose, sid, garter):
    import june_lingerie as LG
    if sid:
        pose = LG._pose(pose, sid, LG.CHOSEN[sid], "front")
    if garter:
        lp = pose.get("paint"); gp = LG.garter_painter(garter, "front")
        pose = dict(pose, paint=(lambda cv, t, i: (lp(cv, t, i) if lp else None, gp(cv, t, i)) and None))
    return pose


def _src(sid, garter):
    """the crossed-leg sprite on the approved rummy lap, her arms where the counter pose has them"""
    import june_lingerie as LG, june_rummy as RU
    pose = dict(PJ.POSES["sit_B"], arm=PJ.POSES["counter_part"]["arm"], front_arms=(), face="neutral")
    img, cv = P.render(_bare_pose(pose, sid, garter), P.W, P.H)
    ramp = LG.SETS[sid][LG.CHOSEN[sid]]["ramp"] if sid else None
    return RU.fix_lap(img, "sit_B", garter, None, ramp), cv


def _leg(sid, garter):
    """(the circled leg, mirrored + moved S out, in v4 coords), the crossed-leg sprite, its canvas"""
    img, cv = _src(sid, garter)
    plain = _src(sid, None)[0] if garter else img
    L0 = {q: c for q, c in img.items() if q[1] >= 96 and q[0] <= 42 and _part(cv, q) not in ARMS + LEG2}
    body = {q for q in L0 if _part(cv, q) is not None}
    L = {q: c for q, c in L0.items() if q in body or any((q[0] + dx, q[1] + dy) in body for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))}
    for q in list(L):              # no briefs left on her thigh below the leg opening (stockings / garter stay)
        c = plain.get(q)
        if q[1] >= 97 and c not in SK and c != SKL and L[q] == c:
            n = [L.get((q[0] + dx, q[1])) for dx in (1, -1, 2, -2)]
            L[q] = next((v for v in n if v in SK), SK[3])
    x0, x1 = BBOX                  # the circled leg's columns in the everyday render (fixed: sets must not move it)
    left = {(x0 + x1 - x - S, y): c for (x, y), c in L.items()}
    return left, (x0, x1), img, cv


def _shoes(oid, x0, x1):
    """her shoes from the crossed-leg sprite, mirrored + moved with the leg (v4 coords, left side)"""
    if not oid:
        return {}
    rec = JF.recipe(oid, "sit_B")
    PJ.POSES["_spread_src"] = dict(PJ.POSES["sit_B"], arm=PJ.POSES["counter_part"]["arm"], front_arms=(), face="neutral")
    img, cv = JF.render(rec, JF.pose_dict("_spread_src"), "front", "_spread_src")
    feet = {q: c for q, c in img.items() if q[0] <= 42 and _part(cv, q) in ("foot-1", "shoe-1")}
    for q, c in img.items():
        if q[0] <= 42 and q not in feet and _part(cv, q) is None and q[1] >= 128 and \
                any((q[0] + dx, q[1] + dy) in feet for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            feet[q] = c
    return {(x0 + x1 - x - S, y): c for (x, y), c in feet.items() if x0 + x1 - x - S <= 41}


STOCK_X, STOCK_TOP, UNDER_Y = 31, 96, 101   # person 9 Dec (green): stocking top across the thigh at row 96 out to x 31,
STRAP_X = 30                                 # then down its inner side to the thigh's underside; (purple) one garter
                                             # strap per thigh from the welt up under her hem / to her belt


def _stockings(out, left, garter, U, UL):
    import june_lingerie as LG
    rec = LG.GARTER[garter]
    H, Wt, B = JF.RAMPS[rec["hose"]], JF.RAMPS["under_lg_" + rec["welt"]], JF.RAMPS["under_lg_" + rec["belt"]]
    legpix = set(left) | {(M(x), y) for (x, y) in left}
    for (x, y) in legpix:
        c = out.get((x, y))
        xl = x if x <= 41 else M(x)
        if c not in SK or not (y >= UNDER_Y or (y >= STOCK_TOP and xl <= STOCK_X)):
            continue
        i = SK.index(c)
        welt = y < UNDER_Y and (y <= STOCK_TOP + 1 or xl >= STOCK_X - 1)
        out[(x, y)] = Wt[max(1, min(5, i - (1 if (x + y) % 3 == 0 else 0)))] if welt else H[i]
    ok = set(SK) | set(U) | set(B) | {UL, SKL}       # skin, her set (sheer panels too), the belt: not her dress
    for k, r in JF.RAMPS.items():
        if k.startswith(("under_lg_", "under_acc_", "under_blush")):
            ok |= set(r)
    for sd in (-1, 1):
        for y in range(STOCK_TOP - 1, 83, -1):     # up from the welt until her dress (the roll) or her belt
            x = STRAP_X + round((STOCK_TOP - 1 - y) / 3)  # v3 (person 9 Dec): on the diagonal, out along her thigh
            q = (x if sd < 0 else M(x), y)
            if out.get(q) not in ok:
                break
            out[q] = B[2]


def spread(oid, cut=None, roll=None):
    """oid = outfit id, or None for just her underthings. cut(q) -> True from the roll down; roll(out, img) paints the
    rolled cloth. Returns (sprite dict, canvas of the counter pose)"""
    sid, garter = JF.LINGERIE, JF.GARTER
    U, UL = _ramp(sid)
    if oid:
        img, cv = JF.render(JF.recipe(oid, "sit_A"), JF.pose_dict("counter_part"), "front", "counter_part")
    else:
        img, cv = P.render(_bare_pose(dict(PJ.POSES["counter_part"]), sid, garter), P.W, P.H)
    left, (x0, x1), _, _ = _leg(sid, None)          # her legs bare; stockings painted below (welt across the thigh)
    simg, scv = _src(sid, None)
    if garter:                                        # her belt from the crossed-leg sprite, without its own straps
        import june_lingerie as LG
        gimg = _src(sid, garter)[0]
        Bs = set(JF.RAMPS["under_lg_" + LG.GARTER[garter]["belt"]])
        strap = lambda q: (gimg[q] in Bs and 84 <= q[1] <= 95 and (q[0] - 1, q[1]) not in Bs_px and (q[0] + 1, q[1]) not in Bs_px)
        Bs_px = {q for q, c in gimg.items() if c in Bs}
        simg = {q: (simg.get(q, c) if c != simg.get(q) and strap(q) else c) for q, c in gimg.items()}
    # --- hips: the crossed-leg sprite's own lap above row 96, below the roll (v4 / v5)
    out = {q: c for q, c in img.items() if not cut(q)}
    base = {q: c for q, c in simg.items() if q[1] < 96 or _part(scv, q) in ARMS}
    for q, c in base.items():
        if cut(q) and q[1] < 96:
            out[q] = c
    if roll:
        roll(out, img)
    for i, ch in enumerate(GUSSET95):                      # v4 gusset, row 95
        if ch != "=":
            v = "abcdefg".index(ch)
            out[(X0 + i, 95)] = U[v]
            out[(M(X0 + i), 95)] = U[3 if ch == "f" else v]
    out = {q: c for q, c in out.items() if q[1] < 96 or (_part(cv, q) in ARMS and q in img and img[q] == c)}
    # --- her legs (v4 edge, v5 move)
    for y, x in EDGE.items():
        left[(x, y)] = SKL; left.pop((x - 1, y), None)
    left[(18, 96)] = SKL; left[(19, 96)] = left.get((19, 97))
    left[(29, 107)] = SKL
    left.pop((22, 144), None); left[(23, 144)] = SKL      # bare heel: one outline step, no lone pixel
    left.update(_shoes(oid, x0, x1))
    left = {(x + DX, y + DY): c for (x, y), c in left.items()}
    out.update(left)
    out.update({(M(x), y): c for (x, y), c in left.items()})
    if garter:
        _stockings(out, left, garter, U, UL)
    for q, c in img.items():
        if _part(cv, q) in ARMS and cut(q):
            out[q] = c
    # --- v5: the briefs' V between her thighs, outer outline where thigh meets hip
    for sd in (-1, 1):
        X = (lambda x: x) if sd < 0 else M
        for y, e in VEDGE.items():
            out[(X(e), y)] = UL
            for x in range(e + 1, 42):
                out[(X(x), y)] = U[4 if sd < 0 else 3] if x > e + 1 or sd > 0 else U[5]
        for x in range(39, 42):
            out[(X(x), 101)] = UL
    for y in (96, 97, 98):
        xs = [x for x, yy in out if yy == y]
        out[(min(xs), y)] = SKL; out[(max(xs), y)] = SKL
    for X in (lambda x: x, M):
        out.pop((X(19), 95), None); out[(X(20), 95)] = SKL; out[(X(38), 101)] = UL
    # --- v6: separation outline on the thigh behind her hands / forearms, crease, no double edge
    dark = lambda c: c is not None and sum(int(c[i:i + 2], 16) for i in (1, 3, 5)) < 200
    legpix = set(left) | {(M(x), y) for (x, y) in left}
    arm = {q for q in img if _part(cv, q) in ARMS and q[1] >= 88}
    for (x, y) in arm:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (x + dx, y + dy)          # her thigh / stocking behind the hand gets the line
            if q not in arm and q[1] >= 91 and (out.get(q) in SK or (q in legpix and q in out and not dark(out[q]))):
                out[q] = SKL
    for q in [q for q in out if not any((q[0] + dx, q[1] + dy) in out for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]:
        del out[q]
    for q, v in CREASE.items():
        out[q] = U[v]
    dark = lambda c: c is not None and sum(int(c[i:i + 2], 16) for i in (1, 3, 5)) < 200
    for y in range(88, 99):
        for x, inner, outer in ((22, 23, 21), (61, 60, 62)):
            if dark(out.get((x, y))) and dark(out.get((inner, y))) and (outer, y) not in out:
                del out[(x, y)]
    for y in range(88, 100):                        # a lone edge pixel beside her forearm: the forearm's line instead
        for x, inner in ((22, 23), (61, 60)):
            q = (x, y)
            if q in out and (x, y - 1) not in out and (x, y + 1) not in out and (2 * x - inner, y) not in out:
                del out[q]
                if out.get((inner, y)) in SK:
                    out[(inner, y)] = SKL
    for x, ins in ((28, 29), (55, 54)):            # bare ankle: close the outline step
        if (x, 132) not in out and (x, 131) in out and (x, 133) in out:
            out[(x, 132)] = SKL; out[(ins, 132)] = out.get((ins, 131), SK[3])
    # --- v7: the notch line above each thigh's underside -> plain skin
    for x, y in [(x, 100) for x in range(32, 37)] + [(37, 99)]:
        for X in (x, M(x)):
            up = out.get((X, y - 1))
            out[(X, y)] = up if up in SK else SK[4]
    return out, cv
