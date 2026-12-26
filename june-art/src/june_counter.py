"""June sits on the kitchen counter (review v1, 8 Dec 2026).

Lead-up to "Sit her on the counter" (kitchen, Head over heels, fade to black):
  perch   her LOCKED sitting pose sit_A, placed on the counter top (knees together, hands in her lap)
  part    NEW: knees parted, hands braced on the counter edge beside her hips, whatever she wears
          rolled up to her waist so her underwear shows; embarrassed (bashful) face.
Body and arms: her LOCKED forms on the rig (june_pose), like every approved reaction pose.
The rolled-up cloth is NEW clothing placement, so it is HAND-DRAWN (person's rule, 8 Dec): the
pixel grid ROLL says, pixel by pixel, where the bunched roll of cloth sits at her waist, its folds
and its shadowed underside. Colours come from the outfit's own cloth at that column (its print stays),
her skin / underwear / stockings below it come from the same pose rendered without the dress (so every
lingerie set and garter follows: june_fit.LINGERIE / GARTER are honoured).
Hands: her usual fingerless mitts, no wrist line (person's standing rule).
Content: nothing explicit. Her underwear stays fully on (lint C-COVER).
"""
import numpy as np
import june_fit as JF
import june_pose as P
import poses_june as PJ

CX = P.CX
SKL = JF.LINES["skin"]
ARMS_OUT = ("upperarm-1", "upperarm1", "forearm-1", "forearm1", "hand-1", "hand1")
FEET = ("foot-1", "foot1", "shoe-1", "shoe1")

_P = dict(PJ.POSES["sit_A"]); _P.pop("front_order", None); _P["front_arms"] = ()
_P = PJ.with_arms(_P, {-1: ((26.0, 96.0), 0.8), 1: ((58.0, 96.0), 0.8)})   # v6 (person 9 Dec): hands on her knees
# v3 (person, 8 Dec): start from the APPROVED strip-rummy lap (sit_A legs + june_rummy.fix_lap), flip each leg so its
# knee points outward instead of in (the shape mirrored about the leg's own middle, its shading order kept so the
# light still comes from the left), move the legs out to sit under her hips (PART_S), then redraw by hand the top
# line of each thigh (the briefs' leg opening running down across it) and the hip line meeting the thigh (TOP grid).
# The area between her legs is left as it is for now (person).
PJ.POSES["counter_part"] = dict(_P, face="bashful")          # sit_A legs (knees together), arms braced at her sides
PART_S = 5
THIGH_X = (31, 52)                # the rummy lap's thigh outer outlines; GAP_X 41 = the line between them
HIP_END = 106                     # below this row there are only her legs
ORDER = ["counter_part"]
CUT_SIDE = 88                     # columns the roll doesn't reach (under her arms): dress above, body below

# ------------------------------------------------------------------ the rolled-up cloth (drawn by hand)
# columns x = GX .. GX+31, rows by key. Legend:
#   .  nothing from the roll (bodice above / her body below)   L  the roll's outline
#   h  lit cloth (one shade lighter)   0  the cloth as it is   1 / 2  one / two shades darker (folds, underside)
GX = 25
ROLL = {
 74: "...........LLLLLLLLLLLL...........",
 75: ".......LLLLhhhhhhhhhhhhLLLL.......",
 76: ".....LLhhhhhhhhhhhhhhhhhh000LL....",
 77: "....Lhhhhhh1hhhhhhhh1hhhhhh0000L..",
 78: "...Lhhhhhh10hhhhhhh10hhhhhh00100L.",
 79: "...Lhh0hh10hhhhhhh10hhhhhh001001L.",
 80: "..L0hh0h10hhhhhhh10hhhhhh0011001L.",
 81: "..L0h00010hhhhh0010hhhh00111010L..",
 82: "..L000010hhhh00010hhh000110110L...",
 83: ".L1000110000000110000001110111L...",
 84: ".L11001110000011100000111111211L..",
 85: "L1111112111111112111111122222211L.",
 86: "L1122222L1111122L111122L22222221L.",
 87: "L222222LL2222222LL22222LL2222222L.",
 88: ".LLL222L.LLL2222L.LL22L..LL2222LL.",
 89: "....LLL.....LLLL...LL......LLLL...",
}


def _hex(c):
    return tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))


def _col(t):
    return "#%02x%02x%02x" % tuple(int(round(v)) for v in t)


def _shade(c, ramp, steps):
    """c moved `steps` shades along the cloth's own ramp (negative = lighter); print colours blend toward it"""
    if c in ramp:
        return ramp[max(0, min(len(ramp) - 1, ramp.index(c) - steps))]
    a, b = np.array(_hex(c), float), np.array(_hex(ramp[max(0, min(len(ramp) - 1, 3 - steps))]), float)
    return _col(a * 0.45 + b * 0.55)


def _lap(pn, garter=None):
    """the pose with knees together and the approved rummy lap (her set / base underwear, stockings)"""
    import june_lingerie as LG, june_rummy as RU
    pose = dict(PJ.POSES[pn])
    sid = JF.LINGERIE
    if sid:
        pose = LG._pose(pose, sid, LG.CHOSEN[sid], "front")
    if garter:
        lp = pose.get("paint")
        gp = LG.garter_painter(garter, "front")
        pose = dict(pose, paint=(lambda cv, tone, img: (lp(cv, tone, img) if lp else None, gp(cv, tone, img)) and None))
    img, cv = P.render(pose, P.W, P.H)
    return RU.fix_lap(img, "sit_A", garter, None, LG.SETS[sid][LG.CHOSEN[sid]]["ramp"] if sid else None), cv


def leg_side(q):
    """-1 / 1 if pixel q belongs to her left / right leg in the knees-together lap, else 0"""
    x, y = q
    if y < 96 or (y <= HIP_END and not THIGH_X[0] <= x <= THIGH_X[1]):
        return 0
    return -1 if x <= 41 else 1


LEG = {-1: (31, 41), 1: (42, 52)}       # the knees-together legs' columns (outer outline .. middle)


def flip_legs(img, S=None):
    """each leg's shape mirrored about its own middle (knee out), moved S px out; outlines mirrored, the colours
    inside each row kept in their order (light stays on the left)"""
    S = PART_S if S is None else S
    out = {q: c for q, c in img.items() if not leg_side(q)}
    for sd, (a, b) in LEG.items():
        rows = {}
        for (x, y), c in img.items():
            if leg_side((x, y)) == sd:
                rows.setdefault(y, {})[x] = c
        for y, r in rows.items():
            xs = sorted(r)
            new = sorted(a + b - x for x in xs)
            inner = [r[x] for x in xs if r[x] != SKL]
            edges = {a + b - x for x in xs if r[x] == SKL}
            if y >= 99:
                edges |= {new[0], new[-1]}
            k = 0
            for nx in new:
                if nx in edges or not inner:
                    out[(nx + sd * S, y)] = SKL
                else:
                    out[(nx + sd * S, y)] = inner[min(k, len(inner) - 1)]; k += 1
    return out


# her left side, x 19..37 (the right side is its mirror, x -> 83 - x), drawn by hand:
#   H  the briefs' leg-opening edge running down across her spread thigh   b  her briefs   t  her thigh
#   h  her hip   k  outline   _  nothing   .  as it is
TX0 = 19
TOP = {
    94: "......hHbbbbbbbbbbb",
    95: "......hkHHHbbbbbbbb",
    96: "......hktttHHHbbbbb",
    97: "......hkttttttHHHk.",
    98: "......hktttttttttk.",
    99: "..khhhhk",
    100: "...khhhk",
    101: "....khhk",
    102: ".....khk",
    103: "......kk",
    104: "......_k",
}


def BRIEFS_FILL(orig):
    """her briefs' own colours (not the hem line): what the middle of her briefs is made of"""
    return {orig.get((x, y)) for x in range(30, 54) for y in range(88, 94)} - {SKL, None}


def thigh_lines(out, orig):
    sk = JF.RAMPS["skin"]
    hem = orig[(33, 95)]
    under = orig.get((33, 93))
    res = dict(out)
    for sd in (-1, 1):
        X = (lambda x: x) if sd < 0 else (lambda x: 83 - x)
        for y, row in TOP.items():
            for i, ch in enumerate(row):
                x = X(TX0 + i); q = (x, y)
                if ch == ".":
                    continue
                if ch == "_":
                    res.pop(q, None)
                elif ch == "k":
                    res[q] = SKL
                elif ch == "H":
                    res[q] = hem
                elif ch == "t":
                    c = out.get((x, 99)); res[q] = c if c in sk else sk[3]
                elif ch == "h":
                    c = orig.get(q)
                    if c not in sk:
                        c = orig.get((X(TX0 + i - 1), y))
                    res[q] = c if c in sk else sk[3]
                elif ch == "b":                 # briefs fill (the old straight hem under it goes)
                    c = orig.get(q)
                    res[q] = c if c in BRIEFS_FILL(orig) else orig.get((x, 93), under)
    for sd in (-1, 1):                     # no briefs colour left on her hip skin below the leg opening
        for x0 in range(20, 26):
            x = x0 if sd < 0 else 83 - x0
            for y in range(94, 105):
                c = res.get((x, y))
                if c is not None and c not in sk and c != SKL:
                    res[(x, y)] = sk[3] if sd < 0 else sk[2]
    return res


def parted(img, plain=None):
    """the knees-together approved lap -> knees out, legs apart, thigh lines redrawn"""
    return thigh_lines(flip_legs(img), img)


def _bare(pn, size=None):
    """her body without the dress, knees parted the person's way (june_spread, review counter_v4-v7, 9 Dec);
    honours june_fit.LINGERIE / GARTER"""
    import june_spread as SP
    return SP.spread(None, _cut())


def part(img, cv, o, pn="counter_part"):
    """the dressed render -> the cloth rolled up to her waist, her body below it"""
    bare, bcv = _bare(pn, (cv.w, cv.h))
    ramp = JF.RAMPS[o["cloth"]]
    line = JF.LINES.get(o["cloth"], "#2a1a1e")
    top = min(ROLL)
    def part_of(c, q):
        own = c.owner[q[1], q[0]]
        return c.parts[own][0] if own >= 0 else None
    below = _cut()                    # per column: above the roll her dress as it was, from the roll down her body
    out = {}
    for q, c in img.items():
        if not below(q):
            out[q] = c
    for q, c in bare.items():
        if below(q):
            out[q] = c
    # her arms (gloves too) stay as dressed; her shoes too, moved with her feet
    for q, c in img.items():
        if below(q) and part_of(cv, q) in ARMS_OUT:
            out[q] = c
    feet = {q: c for q, c in img.items() if part_of(cv, q) in FEET or (q[1] >= 134 and part_of(cv, q) is None)}
    dark = lambda c: sum(int(c[i:i + 2], 16) for i in (1, 3, 5)) < 150
    rows = {}
    for (x, y), c in feet.items():                 # her shoes mirrored and moved with her feet (shading kept left-lit)
        sd = leg_side((x, y))
        if y >= 134 and sd:
            rows.setdefault((sd, y), {})[x] = c
    for (sd, y), r in rows.items():
        a, b = LEG[sd]
        xs = sorted(r); new = sorted(a + b - x for x in xs)
        inner = [r[x] for x in xs if not dark(r[x])]
        edges = {a + b - x for x in xs if dark(r[x])}
        k = 0
        for nx in new:
            if nx in edges or not inner:
                out[(nx + sd * PART_S, y)] = r[a + b - nx] if dark(r[a + b - nx]) else SKL
            else:
                out[(nx + sd * PART_S, y)] = inner[min(k, len(inner) - 1)]; k += 1
    apron = set()
    if o.get("apron"):
        white = JF.RAMPS["cl_white"]
        for x in range(GX, GX + 34):
            if any(img.get((x, y)) in white for y in (92, 96, 100)):
                apron.add(x)
    paint_roll(out, ramp, line, o.get("print"), apron)
    # her arms on top of the roll
    for q, c in img.items():
        if below(q) and part_of(cv, q) in ARMS_OUT:
            out[q] = c
    return out


SHEER, SHEER_LINE = 0.4, 0.6      # rolled chemise: cloth / its fold lines over what's under
STEP = {"h": 5, "0": 4, "1": 3, "2": 2}


def paint_roll(out, ramp, line, pr=None, apron=()):
    """the hand-drawn roll: the cloth's own ramp + print (the apron's white where the apron hangs), shaded by the grid"""
    white = JF.RAMPS["cl_white"]
    for y, row in ROLL.items():
        for i, ch in enumerate(row):
            x = GX + i; q = (x, y)
            if ch == ".":
                continue
            if ch == "L":
                out[q] = line
                continue
            r, k = (white, STEP[ch]) if x in apron else (ramp, STEP[ch])
            if pr and x not in apron:
                v = pr(x, y)
                if isinstance(v, tuple):
                    r, k = JF.RAMPS[v[0]], k + v[1]
                else:
                    k += v
            out[q] = r[max(0, min(len(r) - 1, k))]


def _cut():
    cut = {}
    for y, row in sorted(ROLL.items()):
        for i, ch in enumerate(row):
            if ch != "." and GX + i not in cut:
                cut[GX + i] = y
    return lambda q: q[1] >= cut.get(q[0], CUT_SIDE)


# person 9 Dec: the open robe falls down her sides behind her arms, past her hips, and pools on the counter either side
# of her. Hand-picked: POOL_EDGE = the drape's outer edge per row (left side; right side mirrored x -> 83 - x, a shade
# darker), FOLDS = the shade of each column (soft vertical folds), the pool's last rows darker, an outline round it.
# Drawn only where nothing of her is (it hangs behind her).
POOL_EDGE = {**{y: 20 for y in range(80, 88)}, **{y: 19 for y in range(88, 93)}, 93: 18, 94: 18, 95: 18, 96: 17,
             97: 17, 98: 17, 99: 16, 100: 16}   # v3 (person 9 Dec): starts below her sleeve, cinched in
# v3 (person 9 Dec): the robe's front edge carries on over her thighs, curving out toward her knees (under her hands)
ROBE_EDGE = {91: 32, 92: 31, 93: 30, 94: 29, 95: 28}
POOL_BOT = 101
FOLDS = {6: 4, 7: 4, 8: 5, 9: 5, 10: 4, 11: 3, 12: 3, 13: 4, 14: 5, 15: 5, 16: 4, 17: 3, 18: 4, 19: 5, 20: 4, 21: 3, 22: 3}
ROBE_TO = 91                      # the robe as drawn over her shoulders, arms and sides down to this row


def robe_pool(under, over, base):
    import june_lingerie as LG
    plain, _ = P.render(base, P.W, P.H)
    R = JF.RAMPS["under_lg_" + LG.NEGLIGEE["B"]["ramp"]]
    line = JF.LINES.get("under_lg_" + LG.NEGLIGEE["B"]["ramp"], "#1a1218")
    out = dict(under)
    for q, c in over.items():                 # the robe over her upper body, as drawn
        if q[1] <= ROBE_TO and c != plain.get(q) and q in under:
            out[q] = c
    RS = JF.RAMPS["under_lg_" + LG.NEGLIGEE["B"]["ramp"] + "_sheer"]
    _, pcv = P.render(base, P.W, P.H)
    arm = lambda q: pcv.owner[q[1], q[0]] >= 0 and pcv.parts[pcv.owner[q[1], q[0]]][0] in ARMS_OUT
    SKN = JF.RAMPS["skin"]
    for sd in (-1, 1):
        X = (lambda x: x) if sd < 0 else (lambda x: 83 - x)
        for y, e in ROBE_EDGE.items():
            for x in range(10, e + 1):
                q = (X(x), y)
                if q not in under or arm(q):
                    continue
                c = under[q]
                if x >= e - 1:
                    out[q] = R[6]
                elif c in SKN:
                    out[q] = RS[SKN.index(c)]
    for sd in (-1, 1):
        X = (lambda x: x) if sd < 0 else (lambda x: 83 - x)
        put = lambda x, y, c: (X(x), y) not in under and out.__setitem__((X(x), y), c)
        for y, e in POOL_EDGE.items():
            put(e, y, line)
            for x in range(e + 1, 23):
                v = FOLDS[x] - (1 if y >= 99 else 0) - (1 if sd > 0 else 0) + (1 if x == e + 1 else 0)
                put(x, y, RS[max(1, min(5, v))])
        top = min(POOL_EDGE)
        for x in range(POOL_EDGE[top], 23):
            put(x, top - 1, line)
        for x in range(POOL_EDGE[POOL_BOT - 1], 23):
            put(x, POOL_BOT, line)
    return out


def lingerie_neg(sid, nid, pn="counter_part"):
    """just her set + the chemise / robe rolled up to her waist (the "lingerie" outfits): (set only, rolled), RGBA arrays.
    Above the roll the negligee as drawn; from the roll down her set (the garter patch is laid separately)"""
    import june_lingerie as LG
    base = LG._pose(dict(PJ.POSES[pn], face="neutral"), sid, LG.CHOSEN[sid], "front")
    old = (JF.LINGERIE, JF.GARTER, PJ.POSES[pn]); JF.LINGERIE, JF.GARTER = sid, None
    PJ.POSES[pn] = dict(PJ.POSES[pn], face="neutral")
    try:
        under, cv = _bare(pn)
    finally:
        JF.LINGERIE, JF.GARTER, PJ.POSES[pn] = old
    lp = base["paint"]; neg = LG.negligee_painter(nid, "front", LG.SETS[sid][LG.CHOSEN[sid]]["ramp"])
    over, _ = P.render(dict(base, paint=lambda c, t, i: [f(c, t, i) for f in (lp, neg)] and None), P.W, P.H)
    below = _cut()
    rec = LG.NEGLIGEE[nid]
    rgba = lambda d: __import__("numpy").array(JF.to_image(d, P.W, P.H))
    if rec["kind"] == "robe":                  # person 9 Dec: the robe isn't rolled; it falls past her hips onto the counter
        return rgba(under), rgba(robe_pool(under, over, base))
    out = {q: c for q, c in over.items() if not below(q)}
    out.update({q: c for q, c in under.items() if below(q)})
    m = "under_lg_" + (LG.SETS[sid][LG.CHOSEN[sid]]["ramp"] if rec["kind"] == "chemise" else rec["ramp"])
    paint_roll(out, P.RAMPS[m], P.LINES.get(m, "#2a1a1e"))
    if rec["kind"] == "chemise":              # person 9 Dec: the rolled chemise stays see-through
        for y, row in ROLL.items():
            for i, ch in enumerate(row):
                q = (GX + i, y)
                if ch != "." and q in under:
                    w = SHEER_LINE if ch == "L" else SHEER
                    out[q] = _col(np.array(_hex(out[q]), float) * w + np.array(_hex(under[q]), float) * (1 - w))
    for q, c in under.items():                 # her arms on top of the roll (the robe's sheer sleeves stay above it)
        own = cv.owner[q[1], q[0]]
        if below(q) and own >= 0 and cv.parts[own][0] in ARMS_OUT:
            out[q] = c
    return rgba(under), rgba(out)


def lingerie(pn="counter_part", sid=None, garter=None, face="neutral"):
    """the "lingerie" pseudo-outfit (no dress): RGBA array"""
    old = (JF.LINGERIE, JF.GARTER, PJ.POSES[pn]); JF.LINGERIE, JF.GARTER = sid, garter
    PJ.POSES[pn] = dict(PJ.POSES[pn], face=face)
    try:
        img, cv = _bare(pn)
    finally:
        JF.LINGERIE, JF.GARTER, PJ.POSES[pn] = old
    return __import__("numpy").array(JF.to_image(img, P.W, P.H)), tuple(int(v) for v in cv.rig.head_off)


def fit(oid, pn="counter_part"):
    """v4-v7 (person 9 Dec): her legs from the crossed-leg sprite (june_spread), the cloth rolled up to her waist"""
    import june_spread as SP
    o = JF.recipe(oid, "sit_A")

    def roll(out, img):
        apron = set()
        if o.get("apron"):
            white = JF.RAMPS["cl_white"]
            for x in range(GX, GX + 34):
                if any(img.get((x, y)) in white for y in (92, 96, 100)):
                    apron.add(x)
        paint_roll(out, JF.RAMPS[o["cloth"]], JF.LINES.get(o["cloth"], "#2a1a1e"), o.get("print"), apron)
    return SP.spread(oid, _cut(), roll)
