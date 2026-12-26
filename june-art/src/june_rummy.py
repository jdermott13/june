"""Strip rummy art (review v1, 8 Dec 2026).

New, hand-drawn pieces laid over her LOCKED sitting pose (sit_A, couch):
  * a fan of five playing cards held in her lap (a new prop, drawn card by card),
    with her two hands redrawn gripping its base (pixel grids below, drawn by hand);
  * strip stages: shoes / slippers off (her locked bare or stockinged feet), apron off,
    gloves off; the dress itself comes off to the "lingerie" sitting sprite;
  * clothes she has taken off: shoes on the rug, the rest folded on the couch beside her;
  * the last hand (the person's pick 8 Dec, option A + their note): bra off with her
    forearm across her chest (never nipples, R-NONIP), the other hand pushing her briefs
    a little way down her hips (top of the pelvis just below her tummy; briefs stay on).
Nothing locked is edited: june_fit / june_lingerie render the body and clothes, then this
module paints the new pieces on top.

Run from src/:  PYTHONPATH=.:../../art-pipeline/src python3 review_rummy.py OUTDIR
"""
import numpy as np
import june_fit as JF
import june_front as J
import june_pose as P
import poses_june as PJ

CX = P.CX
SK = JF.RAMPS["skin"]
SKL = JF.LINES["skin"]
CARD_W = JF.RAMPS["cl_white"]
CARD_R = JF.RAMPS["cl_cherry"]
CARD_LINE = "#2e2026"

# ------------------------------------------------------------------ the card fan (drawn by hand)
# Seen from your side: the backs of her cards, fanned from her hands. k outline / card edge,
# w the white border, r cherry back, d its darker weave.
FAN = ["......kkkkkkk......",
       "....kkwwwwwwwkk....",
       "..kkwkwrrrrrwkwkk..",
       ".kwwrkwrdrdrwkrwwk.",
       "kwrrrkwrrdrrwkrrrwk",
       "kwrdrrkwrrrwkrrdrwk",
       ".kwrrrkwrdrwkrrrwk.",
       ".kwrrdrkwrrwkrdrwk.",
       "..kwrrrkwrwkrrrwk..",
       "...kwrrkwrwkrrwk...",
       "....kkkkkkkkkkk...."]
FAN_AT = (32, 77)                 # top-left of the grid in sprite pixels (centre column on her middle)
FAN_COL = {"k": CARD_LINE, "w": CARD_W[5], "r": CARD_R[3], "d": CARD_R[2]}


def fan_pixels():
    x0, y0 = FAN_AT
    return {(x0 + q, y0 + r): FAN_COL[ch] for r, row in enumerate(FAN) for q, ch in enumerate(row) if ch != "."}


# ------------------------------------------------------------------ her hands on the fan (drawn by hand)
# L = outline, 1..6 = skin ramp. Screen-left = her right hand: fingers curled round the front of the fan.
HAND_L = ["..LLL..",
          ".L4554L",
          "L45554L",
          "L34443L",
          "L33L33L",
          ".L22LL.",
          "..LL..."]
# screen-right = her left hand: thumb across the cards' face, fingers behind
HAND_R = ["..LLL..",
          ".L455L.",
          "L45554L",
          "L44543L",
          "L3L333L",
          ".LL22L.",
          "...LL.."]
HANDS_AT = {"L": (35, 85), "R": (43, 85)}


def hand_pixels(ramp="skin"):
    R, line = JF.RAMPS[ramp], JF.LINES.get(ramp, SKL)
    px = {}
    for key, grid in (("L", HAND_L), ("R", HAND_R)):
        x0, y0 = HANDS_AT[key]
        for r, row in enumerate(grid):
            for q, ch in enumerate(row):
                if ch == ".":
                    continue
                px[(x0 + q, y0 + r)] = line if ch == "L" else R[min(6, int(ch) + (1 if ramp != "skin" else 0))]
    return px


def with_cards(img, cv=None, gloves=False):
    """the fan in her lap, held in her own hands: v2 (person, 8 Dec) her locked fingerless mitts and forearms
    are drawn back over the fan, so arm and hand stay one smooth form (no drawn fingers, no wrist line)"""
    out = dict(img)
    fan = fan_pixels()
    out.update(fan)
    if cv is None:                                  # v1 hand grids (kept for the before/after)
        out.update(hand_pixels("cl_white" if gloves else "skin"))
        return out
    arm = {}
    for (x, y), c in img.items():
        o = cv.owner[y, x]
        if o >= 0 and cv.parts[o][0].startswith(("hand", "forearm")):
            arm[(x, y)] = c
    out.update(arm)
    line = JF.LINES["skin"] if not gloves else JF.LINES.get("cl_white", JF.LINES["skin"])
    for (x, y) in arm:                              # her hand's edge where it lies over the cards (R-SEP)
        for dx, dy in ((1, 0), (-1, 0), (0, -1)):
            q = (x + dx, y + dy)
            if q in fan and q not in arm:
                out[q] = line if fan[q] != CARD_LINE else fan[q]
    return out


# ------------------------------------------------------------------ v3 (person, 8 Dec): her lap, sitting in her underwear
# Redrawn by hand row by row (rows LAP_TOP..103): taller thighs (their tops come up to LAP_TOP, so her everyday
# briefs end higher), one line where the briefs end, the gap between her thighs and each thigh's outer edge drawn
# up to it, plain skin on her hips (no lines, no stocking colour), stockings only on her thighs (welt, then hose),
# one garter strap per thigh, and the chemise / robe as one even sheer layer over skin (no stray edge lines).
LAP_TOP, LAP_BOT, HIP_BOT = 96, 103, 106
THIGH_X = (32, 51)                # between her thighs' outer edges (x 31 and 52)
GAP_X = 41                        # v5: centred over the gap between her knees (x 41-42)
_REF = {}


def _lap_ref():
    if not _REF:
        img, cv = P.render(sit_pose(), *PJ.size(SIT))
        _REF.update(smooth_hips(img))
    return _REF


_NUDE = {}


def _nude_ref(pn):
    """her skin's own shading in pose pn: an internal colour lookup for repainting skin only (never shown)"""
    if pn not in _NUDE:
        pose = dict(PJ.POSES[pn]); pose["under_pieces"] = [("none", lambda x, y, n: False)]
        img, cv = P.render(pose, *PJ.size(pn))
        _NUDE[pn] = img
    return _NUDE[pn]


def fix_lap(img, pn, garter=None, neg=None, set_ramp=None):
    """the approved rummy lap (v3-v6) for her other sitting sprites in underwear: sit_A (hands rest above it) and
    sit_B (legs crossed)"""
    if pn not in ("sit_A", "sit_B"):
        return img
    return rebuild_lap(smooth_hips(img), garter, neg, set_ramp, pn=pn)


# v5 (person, 8 Dec): where her thighs begin, per column, taken from her right leg in the last hand and mirrored
_HEM_R = {42: 96, **{x: 95 for x in range(43, 51)}, **{x: 96 for x in range(51, 55)}, **{x: 97 for x in range(55, 59)}}
HEM = {**_HEM_R, **{83 - x: y for x, y in _HEM_R.items()}}
LIFT = 3                          # v4 (person): her thighs' curved tops (everyday briefs) come up this many rows


def rebuild_lap(img, garter=None, neg=None, set_ramp=None, lift=LIFT, pn="sit_A"):
    import june_lingerie as LG
    crossed = pn == "sit_B"       # legs crossed: her hips + where her thighs begin get the same fix; the crossing
    ref = _lap_ref() if not crossed else _nude_ref(pn)   # thigh's own contour, stockings and negligee stay as drawn
    skin = set(SK)
    blush = set(JF.RAMPS["under_blush"])
    keep = set()                  # a lingerie set's own briefs (and their hem line) stay as drawn
    for k, r in JF.RAMPS.items():
        if k.startswith("under_lg_") and not k.endswith(("_hose", "_sheer")) and k not in ("under_lg_nude",):
            keep |= set(r)
    for k in ("under_acc_white", "under_acc_pinkbow"):
        keep |= set(JF.RAMPS.get(k, ()))
    if neg:                       # the robe / chemise's own edge pixels on her lap are redrawn too
        nrec = LG.NEGLIGEE[neg]
        keep -= set(JF.RAMPS["under_lg_" + (set_ramp if set_ramp and nrec["kind"] == "chemise" else nrec["ramp"])])
    if crossed:
        for k, r in JF.RAMPS.items():
            if k.startswith(("under_lg_", "hose", "under_hose")) or (garter and k == LG.GARTER[garter]["hose"]):
                keep |= set(r)
        keep -= set(JF.RAMPS["under_blush"])
        if garter:
            keep -= set(JF.RAMPS[LG.GARTER[garter]["hose"]]) | set(JF.RAMPS["under_lg_" + LG.GARTER[garter]["welt"]])
        if neg:
            nrec = LG.NEGLIGEE[neg]
            nr = "under_lg_" + (set_ramp if set_ramp and nrec["kind"] == "chemise" else nrec["ramp"])
            keep -= set(JF.RAMPS[nr]) | set(JF.RAMPS[nr + "_sheer"])
        # the crossing thigh's lower contour (from her hip down to her other knee): below it is that thigh
        contour = {x: next((y for y in range(101, 110) if img.get((x, y)) in set(JF.LINES.values())), 110) for x in range(20, 33)}
    out = dict(img)
    lines = set(JF.LINES.values())

    def skin_at(x, y):
        if crossed:
            c = ref.get((x, y))
            return c if c in skin else SK[4]
        if THIGH_X[0] <= x <= THIGH_X[1]:
            c = ref.get((x, y)) if y >= 104 else ref.get((x, 104))
        else:
            c = ref.get((x, y)) if ref.get((x, y)) in skin else ref.get((x, 102))
        return c if c in skin else SK[4]
    # v5 (person): every lap is drawn like her right leg in the last hand: one line where her briefs end, stepping
    # down and out to the side of her hip (HEM), plain skin on her hip below it, her thigh's outer edge from row 99,
    # the gap between her thighs from just under the briefs; the same on both sides (mirrored about the gap)
    lap = []
    for y in range(min(HEM.values()), HIP_BOT + 1):
        for x in range(20, 64):
            if (x, y) not in out:
                continue
            if y > LAP_BOT and THIGH_X[0] - 1 <= x <= THIGH_X[1] + 1:
                continue                              # below LAP_BOT only her hips (her thighs are clean there)
            if (x - 1, y) not in out or (x + 1, y) not in out or (x, y + 1) not in out:
                continue                              # her outer silhouette
            if y < HEM.get(x, 99):
                continue                              # above where her thighs begin: briefs / hips as drawn
            c = out[(x, y)]
            if crossed and x < 32 and y >= contour[x]:
                continue
            if crossed and c in lines and (y >= 103 and x <= 50 or y >= 101 and x <= 32 or y >= 99 and 33 <= x <= 46):
                continue                              # the crossing thigh's contour and the gap between her thighs
            if c in keep and not (not crossed and THIGH_X[0] <= x <= THIGH_X[1] and garter and c in set(JF.RAMPS["under_lg_" + LG.GARTER[garter]["welt"]])):
                continue                              # a lingerie set's own briefs
            if c in lines and out.get((x, y - 1)) in keep:
                continue                              # the set's own hem line
            out[(x, y)] = skin_at(x, y); lap.append((x, y))
    lapset = set(lap)
    line = JF.LINES["skin"]
    for x, y in HEM.items():
        if (x, y) in lapset or out.get((x, y)) in blush:
            out[(x, y)] = JF.LINES.get("under_blush", line) if out.get((x, y - 1)) in blush else line
            lapset.add((x, y))
    # v6 (person): no divots where a set's leg opening meets the line: lone corner pixels of the set below the
    # line become skin, and the line runs on to meet the set
    for y in range(min(HEM.values()), 100):
        for x in range(22, 62):
            c = out.get((x, y))
            if c in keep and y > HEM.get(x, 99) - 1 and out.get((x - 1, y)) not in keep and out.get((x + 1, y)) not in keep:
                out[(x, y)] = skin_at(x, y); lapset.add((x, y))
    for x, y in HEM.items():
        d = 1 if x < GAP_X else -1
        if out.get((x, y)) == line and out.get((x + d, y)) in skin and \
                (out.get((x + 2 * d, y)) in keep or out.get((x + d, y - 1)) in keep):
            out[(x + d, y)] = line
    if crossed:                                   # the gap runs on up to the briefs; her right thigh's outer edge
        gx = next((x for x in range(33, 47) if out.get((x, 99)) in lines), None)
        for y in range(HEM.get(gx, 96) + 1 if gx else 99, 99):
            if gx and out.get((gx, y)) in skin:
                out[(gx, y)] = line
        for y in range(99, LAP_BOT + 1):
            if out.get((THIGH_X[1] + 1, y)) in skin:
                out[(THIGH_X[1] + 1, y)] = line
    top = None if crossed else next((y for y in range(HEM[GAP_X], 102) if (GAP_X, y) in lapset and out.get((GAP_X, y)) in skin), None)
    if top is not None:
        for y in range(top, 102):
            if out.get((GAP_X, y)) in skin:
                out[(GAP_X, y)] = line
    for ex in (() if crossed else (THIGH_X[0] - 1, THIGH_X[1] + 1)):
        for y in range(99, LAP_BOT + 1):
            if (ex, y) in out:
                out[(ex, y)] = line
    # stockings: on her thighs only, the lace welt, then sheer hose; one strap per thigh up to her belt
    if garter:
        rec = LG.GARTER[garter]
        H, Wt, B = JF.RAMPS[rec["hose"]], JF.RAMPS["under_lg_" + rec["welt"]], JF.RAMPS["under_lg_" + rec["belt"]]
        for (x, y) in lap:
            if not (THIGH_X[0] <= x <= THIGH_X[1]) or out[(x, y)] not in skin:
                continue
            i = SK.index(out[(x, y)])
            if y in (98, 99):
                out[(x, y)] = Wt[max(1, min(5, i - (1 if (x + y) % 3 == 0 else 0)))]
            elif y >= 100:
                out[(x, y)] = H[i]
        for sx in (35, 46):
            for y in (LAP_TOP, LAP_TOP + 1):
                if (sx, y) in lapset:
                    out[(sx, y)] = B[2]
    # the chemise / robe: one sheer layer over skin; the robe hangs at her hips, the chemise over her lap too
    if neg:
        rec = LG.NEGLIGEE[neg]
        m = "under_lg_" + (set_ramp if set_ramp and rec["kind"] == "chemise" else rec["ramp"])
        R, RS = JF.RAMPS[m], JF.RAMPS[m + "_sheer"]
        robe = rec["kind"] == "robe"
        for (x, y) in lap:
            thigh = THIGH_X[0] <= x <= THIGH_X[1]
            if robe and thigh:
                continue
            c = out[(x, y)]
            if c not in skin:
                continue
            if not robe and thigh and y > 101:
                continue                              # the chemise's hem rests across her thighs
            out[(x, y)] = R[3] if (not robe and thigh and y == 101) else RS[SK.index(c)]
    return out


def smooth_hips(img):
    """v2 (person, 8 Dec): sitting in her underwear, no short outline across her hip where the thigh begins
    (rows 101-103, just inside her outer edge on each side); those pixels take the skin below them"""
    skin = set(SK)
    out = dict(img)
    for y in (101, 102, 103):
        for xs, outer in ((range(24, 33), -1), (range(51, 60), 1)):
            for x in xs:
                c = out.get((x, y))
                if c is None or c in skin:
                    continue
                if (x + outer, y) not in out:           # her outer silhouette stays
                    continue
                for dy in (1, 2, -1, 3):
                    b = out.get((x, y + dy))
                    if b in skin:
                        out[(x, y)] = b; break
    return out


# ------------------------------------------------------------------ strip stages (dressed, on the couch)
# what comes off, in order, per outfit (stockings, when she wears them, go just before the dress: a game patch)
STRIP = {"housedress": ["shoes", "apron", "dress"],
         "gingham": ["shoes", "dress"],
         "sunday_navy": ["gloves", "shoes", "dress"],
         "sunday_turquoise": ["gloves", "shoes", "dress"],
         "nightgown": ["slippers", "nightie"],
         "nightshirt": ["slippers", "nightie"]}
SIT = "sit_A"


def stage_recipe(oid, k):
    """the outfit recipe with the first k pieces of STRIP[oid] taken off (never the dress: that's the lingerie sprite)"""
    o = JF.recipe(oid, SIT)
    off = STRIP[oid][:k]
    if "shoes" in off or "slippers" in off:
        o["barefoot"] = True
    if "apron" in off:
        o["apron"] = None
    if "gloves" in off:
        o["gloves"] = False
    return o


def cards(oid, k=0, face=None):
    """(img, cv): her sitting on the couch, cards in her hands, k pieces off"""
    pose = JF.pose_dict(SIT)
    if face is not None:
        pose = dict(pose, face=face)
    o = stage_recipe(oid, k)
    img, cv = JF.render(o, pose, "front", SIT)
    return with_cards(img, cv, gloves=bool(o.get("gloves"))), cv


def sit_pose(face=None):
    p = dict(PJ.POSES[SIT])
    if face is not None:
        p["face"] = face
    return p


def lingerie_cards(sid=None, garter=None, neg=None, face=None):
    """in just her underwear (sid = a lingerie set, None = her everyday blush set), cards in hand"""
    import june_lingerie as LG
    pose = sit_pose(face)
    if sid:
        pose = LG._pose(pose, sid, LG.CHOSEN[sid], "front")
    extra = []
    if garter:
        extra.append(LG.garter_painter(garter, "front"))
    if neg:
        extra.append(LG.negligee_painter(neg, "front", LG.SETS[sid][LG.CHOSEN[sid]]["ramp"] if sid else None))
    if extra:
        lp = pose.get("paint")
        pose = dict(pose, paint=lambda cv, tone, img: [f(cv, tone, img) for f in ([lp] if lp else []) + extra] and None)
    img, cv = P.render(pose, *PJ.size(SIT))
    ramp = LG.SETS[sid][LG.CHOSEN[sid]]["ramp"] if sid else None
    return with_cards(rebuild_lap(smooth_hips(img), garter, neg, ramp), cv), cv


# ------------------------------------------------------------------ the last hand: bra off, arm across, briefs pushed down a little
# Her arms are drawn new (not the rig's posed arms): the body is rendered with her arms out of the way,
# they are wiped, and these limbs + hand grids are painted in.
LIGHT = np.array([-0.45, -0.55, 0.70]); LIGHT = LIGHT / np.linalg.norm(LIGHT)
# limb = (A, rA, B, rB): from A to B, radius tapering rA -> rB. Painted in this order (later = in front).
ARM_ACROSS = [((55.2, 58.6), 4.0, (55.6, 68.8), 3.6),        # her left upper arm, elbow forward at her side
              ((55.0, 68.4), 4.3, (34.5, 65.8), 3.4),        # forearm across her chest, over both breasts
              ((34.8, 65.8), 3.4, (29.6, 64.4), 3.3)]        # v2: her mitt, round the far side (no fingers, no wrist line)        # forearm across her chest, over both breasts
ARM_DOWN = [((28.0, 58.6), 4.1, (26.4, 72.5), 3.5),          # her right upper arm
            ((26.6, 72.6), 3.4, (30.6, 86.8), 2.6),          # forearm down to her hip
            ((30.5, 86.6), 2.7, (32.2, 91.2), 2.9)]          # v2: her mitt on her hip, easing the waistband down
# her left hand cupped round her far side (screen-left), fingers along her ribs
HAND_CUP = (["...LLLL..",
             "..L45554L",
             ".L4555544",
             "L45555444",
             "L4L44L444",
             "L3L43L344",
             "L33L3L33L",
             ".L2L2LLL.",
             "..L.L...."], (26, 60))     # open on the right: it runs on into her wrist
# her right hand at her hip: two fingers hooked over the waistband, pushing it down
HAND_HIP = ([".LLL...",
             "L4554L.",
             "L45543L",
             "L34443L",
             "L3L333L",
             ".L2L2L.",
             "..L.L.."], (28, 84))
PUSH = lambda x: 9.0 + 2.0 * max(0.0, min(1.0, (38.0 - x) / 7.0)) - 0.6 * max(0.0, (x - 47.0) / 6.0)   # rows pushed down
WAIST_MAX = 92.0                  # v3 (person: 5 px lower): never lower than this; her thighs start at row 96   # new top of her briefs: lower on the pushed side


def _limb_pixels(limbs):
    """one arm: its limbs shaded as soft cylinders, then ONE outline round the whole arm (no seam at the elbow)"""
    px, mine = {}, set()
    for (ax, ay), ra, (bx, by), rb in limbs:
        d = np.array([bx - ax, by - ay]); L = np.linalg.norm(d); d = d / L
        nrm = np.array([-d[1], d[0]])
        x0, x1 = int(min(ax, bx) - max(ra, rb)) - 1, int(max(ax, bx) + max(ra, rb)) + 2
        y0, y1 = int(min(ay, by) - max(ra, rb)) - 1, int(max(ay, by) + max(ra, rb)) + 2
        for y in range(y0, y1):
            for x in range(x0, x1):
                p = np.array([x + 0.5 - ax, y + 0.5 - ay])
                t = float(np.clip(p @ d / L, 0, 1))
                r = ra + (rb - ra) * t
                off = p - d * t * L
                if np.linalg.norm(off) <= r:
                    u = float(off @ nrm) / r                         # -1..1 across the limb
                    n3 = np.array([nrm[0] * u, nrm[1] * u, np.sqrt(max(0.0, 1 - u * u))])
                    lit = float(n3 @ LIGHT)
                    px[(x, y)] = SK[int(np.clip(round(1.6 + 3.4 * lit), 2, 5))]
                    mine.add((x, y))
    for (x, y) in list(mine):                        # the arm's outline, over whatever is behind it (R-SEP)
        if any((x + dx, y + dy) not in mine for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            px[(x, y)] = SKL
    return px


BODY = ("torso", "thigh-1", "thigh1", "seat-1", "seat1")    # where her briefs are painted (not her arms)


def native_tops(img, names):
    """per column: the top row of her briefs as painted (before pushing them down)"""
    skin, lines = set(SK), set(JF.LINES.values())
    out = {}
    for x in range(20, 64):
        for y in range(74, 96):
            c = img.get((x, y))
            if c is not None and c not in skin and c not in lines and names[y, x] in BODY:
                out[x] = y; break
    return out


def waist_tops(img, names):
    return {x: min(WAIST_MAX, t + PUSH(x)) for x, t in native_tops(img, names).items()}


def _grid(grid, at):
    rows, (x0, y0) = grid, at
    return {(x0 + q, y0 + r): (SKL if ch == "L" else SK[int(ch)]) for r, row in enumerate(rows) for q, ch in enumerate(row) if ch != "."}


_TUMMY = {}


def _tummy_ref():
    """her body's own shading for the skin the pushed-down waistband uncovers (v4, person 8 Dec: the midsection
    should look like her real torso, navel and hip curves, in every set). An internal colour lookup only: it is
    never shown; every sprite keeps her briefs on."""
    if not _TUMMY:
        pose = sit_pose()
        pose.update(arm={-1: (-75, 0, 0), 1: (-75, 0, 0)}, front_arms=(), arm_layer={-1: "back", 1: "back"},
                    under_pieces=[("none", lambda x, y, n: False)])
        img, cv = P.render(pose, *PJ.size(SIT))
        _TUMMY.update({q: c for q, c in img.items() if 74 <= q[1] <= 95})
    return _TUMMY


def bare(sid=None, face=None):
    """(img, cv): the last hand lost. Bra off, forearm across her chest, right hand easing her briefs down"""
    import june_lingerie as LG, june_react as RX
    pose = sit_pose(face)
    pose.update(arm={-1: (-75, 0, 0), 1: (-75, 0, 0)}, front_arms=(), arm_layer={-1: "back", 1: "back"})
    if sid:
        pose["under_pieces"] = [("none", lambda x, y, n: False)]
        pose["paint"] = lambda cv, tone, img: LG.painter(sid, LG.CHOSEN[sid], "front", parts=("briefs",))(cv, tone, img)
    else:
        pose["under_pieces"] = RX.briefs_only(J.DEFAULT)
    img, cv = P.render(pose, *PJ.size(SIT))
    names = np.full((cv.h, cv.w), "", object)
    for y in range(cv.h):
        for x in range(cv.w):
            if cv.owner[y, x] >= 0:
                names[y, x] = cv.parts[cv.owner[y, x]][0]
    arm = {q for q in img if names[q[1], q[0]].startswith(("upperarm", "forearm", "hand"))}
    out = {q: c for q, c in img.items() if q not in arm}
    # the arms' outlines left floating: keep an outline pixel only if it touches her (a non-outline pixel)
    lines = set(JF.LINES.values()) | {"#2a1a20"}
    for q, c in list(out.items()):
        if c in lines and q[0] not in range(24, 60) or (c in lines and names[q[1], q[0]] == "" and
                not any((q[0] + dx, q[1] + dy) in out and out[(q[0] + dx, q[1] + dy)] not in lines
                        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))):
            if names[q[1], q[0]] == "" and q[1] in range(48, 72):
                del out[q]
    # her briefs pushed a little way down: the band above the new top turns to her tummy's skin
    skin = set(SK)
    top0 = native_tops(out, names)
    tops = waist_tops(out, names)
    tref = _tummy_ref()
    orig = dict(out)
    refs = {}
    for x in tops:
        for y in range(70, top0[x]):
            if out.get((x, y)) in skin:
                refs[x] = out[(x, y)]
    for x, top in tops.items():
        ref = refs.get(x)
        if ref is None:                              # her hip's edge (no tummy above it): the nearest column's shade
            near = sorted(refs, key=lambda k: abs(k - x))
            if not near:
                continue
            ref = refs[near[0]]
        for y in range(76, int(np.ceil(top))):
            c = out.get((x, y))
            if c is None or c in skin or c in lines or names[y, x] not in BODY:
                continue
            t = tref.get((x, y))
            out[(x, y)] = t if t in skin else ref
        yt = int(np.ceil(top))                       # a soft shadow just above the waistband's elastic
        if out.get((x, yt - 1)) in skin and names[yt - 1, x] in BODY and out.get((x, yt)) not in skin | lines:
            out[(x, yt - 1)] = SK[max(2, SK.index(out[(x, yt - 1)]) - 1)]
    # v6 (person): the waistband / strings come down with her briefs and still run out to the sides of her hips:
    # from each top corner of the pushed-down briefs, one row of the band's own colour with its darker edge below,
    # curving up a little toward her hip
    if sid:
        band = {q for q, c in out.items() if c not in skin | lines and names[q[1], q[0]] in BODY and 84 <= q[1] <= 97}
        yt = min(y for _, y in band)
        rows = {}
        for (x, y) in band:
            rows.setdefault(y, []).append(x)
        ytop = min(y for y in rows if len(rows[y]) >= 6)
        for side in (-1, 1):
            xe = (min if side < 0 else max)(rows[ytop])
            c1, c2 = out[(xe, ytop)], out.get((xe, ytop + 1))
            if c2 is None or c2 in skin:
                c2 = c1
            x, k = xe + side, 0
            while (x + side, ytop) in out and (x, ytop) in out:
                y = ytop - (k // 4)
                if out.get((x, y)) in skin and names[y, x] in BODY:
                    out[(x, y)] = c1
                    if out.get((x, y + 1)) in skin:
                        out[(x, y + 1)] = c2
                x += side; k += 1
    # the top of her pelvis: a soft hip-bone line on each side running in toward the waistband
    for (x, dy) in [(34, -4), (35, -3), (49, -4), (48, -3)]:
        if x not in tops:
            continue
        y = int(np.ceil(tops[x])) + dy
        c = out.get((x, y))
        if c in skin and names[y, x] == "torso" and x in tops and y < tops[x] - 1:
            out[(x, y)] = SK[max(2, SK.index(c) - 1)]
    out = rebuild_lap(smooth_hips(out))
    out.update(_limb_pixels(ARM_DOWN))
    out.update(_limb_pixels(ARM_ACROSS))
    return out, cv


# ------------------------------------------------------------------ checks (lint_rummy.py runs these)
def nonip_bare(img, cv, body_dy=14):
    """R-NONIP: every pixel within 2.5 px of a nipple point is her arm or hand (never her breast)"""
    import june_react as RX
    arm = set(_limb_pixels(ARM_ACROSS))
    bad = []
    for (nx, ny) in RX.NIPPLE:
        ny += body_dy
        for y in range(int(ny - 3), int(ny + 4)):
            for x in range(int(nx - 3), int(nx + 4)):
                if (x + 0.5 - nx) ** 2 + (y + 0.5 - ny) ** 2 <= 2.5 ** 2 and (x, y) not in arm:
                    bad.append((x, y))
    return bad


def briefs_cover(img, cv, sid=None):
    """R-BRIEFS: her briefs still cover her below the pushed-down waistband: the middle column
    from the new top down to her lap is underwear-coloured, never skin"""
    skin = set(SK) | {SKL}
    bad = []
    for x in range(38, 46):
        for y in range(int(np.ceil(WAIST_MAX)) + 1, 96):
            if img.get((x, y)) in skin:
                bad.append((x, y))
    return bad


# ------------------------------------------------------------------ what she's taken off (props, drawn by hand)
# L outline, 2..6 ramp tones. Shoes kicked off on the rug by her feet; the rest folded on the couch beside her.
SHOES = [".LLL....LLL..",
         "L656L..L656L.",
         "L5LL5L.L5LL5L",
         "L4444L.L4444L",
         ".LLLL...LLLL."]
FOLD = ["..LLLLLLLLLLL..",               # a dress, folded: two layers, the fold's shadow between
        ".L66555555544L.",
        "L6555555555443L",
        "L3333333333332L",
        "L5555555555443L",
        "L4444444444332L",
        ".LLLLLLLLLLLLL."]
FOLD_SMALL = ["..LLLLLLL..",                # the apron
              ".L6655554L.",
              "L655555443L",
              "L333333332L",
              ".LLLLLLLLL."]
GLOVES = [".LL.LL.",
          "L66L65L",
          "L54L43L",
          ".LL.LL."]


def prop(grid, ramp):
    """an RGBA image of a hand-drawn prop in a colour ramp"""
    from PIL import Image
    R, line = JF.RAMPS[ramp], JF.LINES.get(ramp, "#2e2026")
    im = Image.new("RGBA", (len(grid[0]), len(grid)), (0, 0, 0, 0))
    for r, row in enumerate(grid):
        for q, ch in enumerate(row):
            if ch == ".":
                continue
            c = line if ch == "L" else R[int(ch)]
            im.putpixel((q, r), tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) + (255,))
    return im


def props_for(oid):
    """{piece: (image, where)}: where = 'floor' (by her feet) or 'couch' (stacked on the cushion beside her)"""
    o = JF.recipe(oid, SIT)
    style, colour = o["shoes"]
    out = {}
    for piece in STRIP[oid]:
        if piece in ("shoes", "slippers"):
            out[piece] = (prop(SHOES, "shoe_" + colour), "floor")
        elif piece == "apron":
            out[piece] = (prop(FOLD_SMALL, "cl_white"), "couch")
        elif piece == "gloves":
            out[piece] = (prop(GLOVES, "cl_white"), "couch")
        else:
            out[piece] = (prop(FOLD, o["cloth"]), "couch")
    return out
