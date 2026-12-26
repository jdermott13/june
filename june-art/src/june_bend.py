"""june_bend.py: v3 bend (replaces june_scene.bend for the game), redrawn from the person's references (8 Dec): hinge ~45 deg at the hips. Cues:
head drops so her hair rests on her shoulders; upper back short and wide, lit from above, tucked
BEHIND the seat; waist pinched; seat pushed out = widest, roundest shape, with cheek shading and a
centre crease in the cloth; skirt hem lifted at the back; arms down-forward, hands flat on the top."""
import sys
import numpy as np
from PIL import Image
import june_scene as SC, june_fit as FT, june_back as BK, june_pose as P, poses_june as PJ, rooms as RM
from june_scene import _part, _shade, round_top

HEADP = ("hair_back", "locks", "rolls", "face", "fringe")
ARMS = ("upperarm", "forearm", "hand")
FEET = 153

def seat_f(y, w0=64, peak=82, end=97, pinch=0.86, bulge=1.08):
    if y < w0: return pinch
    if y < peak: t = (y - w0) / (peak - w0); return pinch + (bulge - pinch) * np.sin(t * np.pi / 2)
    if y < end: t = (y - peak) / (end - peak); return 1 + (bulge - 1) * np.cos(t * np.pi / 2)
    return 1.0

def bend(oid, hike=None, surface_h=RM.COUNTER_H, sh_drop=8, head_drop=12, hand_x=29.0, stance=3, rise=12.0, dbg=False):
    o = FT.recipe(oid, "stand_A", "back")
    o0 = dict(o)
    kind = o["skirt"]["kind"]
    if o["skirt"].get("straight"): kind = "straight"          # the short nightgown hangs straight, no flare
    if hike and kind == "gathered":       # hiked right up: the skirt is all in the bunched band, so render it tiny
        o = dict(o, skirt={"kind": "pencil", "hem": 115}, back_rise=39.0, rise_flat=True)
    elif hike:
        o = dict(o, back_rise={"gathered": 36.0, "pencil": 27.0}.get(kind, 22.0), rise_flat=True)
    else:
        o = dict(o, back_rise={"gathered": 14.0, "pencil": 6.0, "straight": 2.0}.get(kind, 8.0), rise_flat=False)
    legs = {"leg": {-1: (-stance, stance, 0), 1: (-stance, stance, 0)}}
    # the lower half comes from a render with her arms raised out of the way, so no outline of an
    # upright arm is left behind over her hips (person, 8 Dec: "circular outline glitching through her arms")
    a_img, a_cv = FT.render(o, BK.back(dict(legs, arm={-1: (-175, 0, 0, 1.0), 1: (-175, 0, 0, 1.0)})), "back", "b4_low")
    cloth = P.RAMPS[o["cloth"]]
    hand_y = FEET - surface_h - 1 - sh_drop
    up = dict(legs)
    arm = {s: PJ.reach(up, s, (P.CX + s * hand_x, hand_y), 0.85, up_range=(-30, 30)) for s in (-1, 1)}
    b_img, b_cv = FT.render(o, BK.back(dict(up, arm=arm)), "back", "b4_arm")
    cx = P.CX
    out = {}
    # 1 arms, behind everything
    for (x, y), c in b_img.items():
        n = _part(b_cv, x, y)
        if n and n.startswith(ARMS): out[(x, y + sh_drop)] = c
    # 2 upper back: upright torso rows 42..66 squeezed into sh rows, lit from above
    tor = {(x, y): c for (x, y), c in a_img.items() if _part(a_cv, x, y) in ("torso", "neck")}
    t0, t1 = 42 + sh_drop, 74             # shoulders .. where it vanishes behind the seat
    src0, src1 = 42, 66
    back = {}
    for yy in range(t0, t1 + 1):
        sy = int(round(src0 + (yy - t0) * (src1 - src0) / (t1 - t0)))
        for (x, y), c in tor.items():
            if y == sy:
                k = 1 if yy < t0 + 5 else (-1 if yy > t1 - 6 else 0)
                for uk in ("under_white", "under_blush", "under_ivory"):
                    if c in P.RAMPS[uk]:             # her briefs never show through a low back (person, 8 Dec)
                        c = P.RAMPS["skin"][P.RAMPS[uk].index(c)]
                back[(x, yy)] = _shade(c, cloth, k) if c in cloth else c
    # 3 head: her hair hangs forward, so the curls disappear behind her shoulders
    for (x, y), c in a_img.items():
        if _part(a_cv, x, y) in HEADP: out[(x, y + head_drop)] = c
    out.update(round_top(back, r=5))
    # 4 hips/seat/skirt/legs, warped: pinched waist, seat pushed out wide
    low = {(x, y): (c, _part(a_cv, x, y)) for (x, y), c in a_img.items()
           if (n := _part(a_cv, x, y)) is not None and not n.startswith(ARMS) and n not in HEADP and n not in ("torso", "neck")}
    # outline pixels with no part (None) in the low region too
    for (x, y), c in a_img.items():
        if _part(a_cv, x, y) is None and y >= 62: low[(x, y)] = (c, None)
    ys = sorted({y for _, y in low})
    xs_all = [x for x, _ in low]
    warped = {}
    for y in ys:
        f = seat_f(y)
        for x in range(min(xs_all) - 12, max(xs_all) + 13):
            sx = int(round(cx + (x - cx) / f))
            if (sx, y) in low: warped[(x, y)] = low[(sx, y)]
    # seat shading on cloth: two cheeks lit from the upper left, crease between, shadow under
    cyc = 84
    RAMPS_ALL = [cloth] + [P.RAMPS[k] for k in ("under_white", "under_blush", "under_ivory", "skin") if k in P.RAMPS]
    for (x, y), (c, n) in list(warped.items()):
        ramp = next((r for r in RAMPS_ALL if c in r), None)
        if ramp is None or y > 100: continue
        k = 0
        for s in (-1, 1):
            ex, ey = cx + s * 8.0, cyc
            dx, dy = (x - ex) / 10.0, (y - ey) / 12.0
            r2 = dx * dx + dy * dy
            if r2 < 1.0:
                lit = -(dx * 0.6 + dy * 0.8)
                if lit > 0.5 and r2 < 0.25 and ramp is cloth: k = max(k, 1)
                if dy > 0.55: k = min(k, -1)
        if abs(x - cx) < 1.0 and y > cyc - 4: k = -2
        elif abs(x - cx) < 2.0 and y > cyc: k = min(k, -1)
        warped[(x, y)] = (_shade(c, ramp, k), n)
    if hike:
        sk = {(x, y) for (x, y), (c, n) in warped.items() if n == "skirt"}
        hem = {}
        for (x, y) in sk: hem[x] = max(hem.get(x, -1), y)
        for x, hy in hem.items():
            for d in range(0, 3):
                q = (x, hy - d)
                if q in warped and warped[q][1] == "skirt" and warped[q][0] in cloth:
                    warped[q] = (_shade(warped[q][0], cloth, -2 if d < 2 else -1), "skirt")   # turned-up inside
            if kind == "gathered" and np.sin(x * 0.9) > 0.6:                           # folds from the waist
                for yy in range(hy - 12, hy - 2):
                    q = (x, yy)
                    if q in warped and warped[q][0] in cloth:
                        warped[q] = (_shade(warped[q][0], cloth, -1), "skirt")
            if kind != "gathered":                                                     # tension wrinkles
                for yy, w in ((hy - 4, 6), (hy - 7, 4)):
                    q = (x, yy)
                    if abs(x - cx) < 14 and abs(x - cx) > 2 and q in warped and warped[q][0] in cloth and (x + yy) % 5:
                        warped[q] = (_shade(warped[q][0], cloth, -1), "skirt")
    for q, (c, n) in warped.items():
        if hike and q[1] < 100:
            continue                              # hiked: hips are hand-painted (paint_hips)
        out[q] = c
    if hike:
        out.update(paint_hips(o0, kind, tor))
    # 4b (v3, retired: person wanted it hand-drawn and flipped up, see paint_hips)
    if False and hike and kind == "gathered":
        line = P.LINES.get(o["cloth"], cloth[0])
        rows80 = [x for (x, y) in warped if y == 80]
        hw = (max(rows80) - min(rows80)) / 2 + 1
        tex = {(x % 200, y): c for (x, y), c in tor.items() if c in cloth or True}
        band = {}
        top = 62
        for x in range(int(cx - hw - 2), int(cx + hw) + 3):
            for y in range(top, 92):
                t = (y - top) / 14.0
                w = hw * (0.9 + 0.14 * np.sin(np.pi * min(t, 1.0)))        # puffs out at the sides
                e = abs(x - cx) / w
                if e > 1: continue
                bot = 76 + 8 * e ** 2.5 + 1.0 * np.sin(x * 0.75)          # scalloped, sides hang lower
                if y > bot: continue
                src = tor.get((x, 52 + (y - top) % 8)) or tor.get((int(cx) + (x - int(cx)) % 6, 52 + (y - top) % 8)) or cloth[3]
                fold = np.sin(x * 0.8 + 0.12 * (y - top))
                k = 1 if fold > 0.5 else (-1 if fold < -0.55 else 0)
                if y >= bot - 1.6: k = -2                                  # the lining, turned out
                band[(x, y)] = _shade(src, cloth, k)
        for (x, y) in list(band):
            if y > top and any((x + dx, y + dy) not in band for dx, dy in ((1, 0), (-1, 0), (0, 1))):
                band[(x, y)] = line
        for (x, y) in band:                                               # soft shadow on what's below
            q = (x, y + 1)
            if q not in band and q in out:
                c = out[q]
                rr = next((r for r in [P.RAMPS[k] for k in ("under_white", "under_blush", "under_ivory", "skin")] if c in r), None)
                if rr: out[q] = rr[max(0, rr.index(c) - 1)]
        out.update(band)
        # tidy: outline pixels that no longer border anything coloured are strays, remove them
        LN = set(P.LINES.values())
        for _ in range(2):
            for (x, y) in [q for q, c in out.items() if 62 <= q[1] < 112 and c in LN]:
                nb = [out.get((x + dx, y + dy)) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))]
                if sum(1 for c in nb if c is not None and c not in LN) == 0:
                    del out[(x, y)]
    # 5 hands on top of the counter edge, over the skirt where they stick out
    for (x, y), c in b_img.items():
        n = _part(b_cv, x, y)
        if n and n.startswith("hand"): out[(x, y + sh_drop)] = c
    if dbg:
        hs = [(x, y + sh_drop) for (x, y) in b_img if (_part(b_cv, x, y) or "").startswith("hand")]
        print("hands rows", min(y for _, y in hs), max(y for _, y in hs), "counter row", FEET - surface_h, arm)
    return out



# ------------------------------------------------------------------ v4 (person, 8 Dec): HAND-DRAWN hiked hips
# The hiked state is painted from scratch here (shapes placed by hand, from the person's references),
# not made by lifting or warping the standing render: her seat in briefs, the tops of her thighs, and
#   gathered skirts: FLIPPED UP (refs 1-2): flared out from the waist, the back hem lifted over her seat
#                    in an arch, the sides still hanging, the darker inside of the skirt showing under it;
#   fitted / nightwear: ridden up to the top of her seat, hem following its curve, tension wrinkles.
HIP_TOP, HIP_BOT = 62, 100
# v4.1 (person, 12 Dec: lifted "like the dresses"): fitted / nightwear skirts ride up to the waist when hiked, so her
# seat and whatever she wears under it show (was 74.0: half her seat covered, which hid her sets' waistbands)
HIKE_HEM = 65.0


def _ramp_i(r, i):
    return r[int(max(0, min(len(r) - 1, round(i))))]


def paint_hips(o, kind, tor, cx=P.CX):
    UR = P.RAMPS["under_" + o.get("under", "blush")] if ("under_" + str(o.get("under", ""))) in P.RAMPS else P.RAMPS["under_blush"]
    SK = P.RAMPS["skin"]
    cloth = P.RAMPS[o["cloth"]]
    cline = P.LINES.get(o["cloth"], cloth[0])
    px, mat = {}, {}
    skinset = set(P.RAMPS["skin"]) | {P.LINES["skin"]} | set(P.RAMPS["under_white"]) | set(P.RAMPS["under_blush"]) | set(P.RAMPS["under_ivory"])
    tor0 = {q: c for q, c in tor.items() if c not in skinset}

    class _Tex(dict):                            # the dress print, tiled sideways past the bodice's edges
        def get(self, q, d=None):
            x, y = q
            c = tor0.get(q)
            if c is None:
                c = tor0.get((int(cx) - 4 + (x - int(cx)) % 8, y))
            return d if c is None else c
    tor = _Tex()

    def put(q, c, m):
        px[q] = c; mat[q] = m

    def bw(y):                                   # half-width of her hips/seat in briefs
        pts = [(62, 11.5), (66, 12.5), (70, 14.5), (74, 16.0), (78, 17.0), (82, 17.3), (86, 16.6), (90, 15.6)]
        for (y0, w0), (y1, w1) in zip(pts, pts[1:]):
            if y0 <= y <= y1:
                return w0 + (w1 - w0) * (y - y0) / (y1 - y0)
        return pts[-1][1]

    def cheek_bot(x):                            # lower edge of each cheek, rounded, crease at cx
        s = -1 if x < cx else 1
        xc = cx + s * 8.5
        t = min(1.0, abs(x - xc) / 9.0)
        return 87.5 + 3.0 * np.sqrt(1 - t * t)

    # 1 the inside of a flipped-up skirt (furthest back of the hip pieces)
    if kind == "gathered":
        # v5 (person): not a triangle; the skirt drapes down over the sides of her seat like a curtain
        def sw(y): return bw(y) + 3.5 + max(0.0, y - 82) * 0.3
        def hem(x): return min(96.0 + 1.2 * np.sin(x * 0.9), 68.0 + 30.0 * (abs(x - cx) / 22.0) ** 3)
        for y in range(63, 99):
            for x in range(int(cx - sw(y)) - 1, int(cx + sw(y)) + 2):
                if abs(x + 0.5 - cx) > sw(y) or y <= hem(x + 0.5):
                    continue
                d = abs(x + 0.5 - cx) / max(sw(y), 1)
                streak = -0.6 if np.sin((x - cx) * 1.1 + y * 0.15) < -0.55 else 0.0     # folds on the inside too
                kk = 1.2 + 1.3 * d + streak + (1 if y - hem(x + 0.5) < 1.5 else 0)
                src = tor.get((x, 50 + (y - 63) % 8))
                put((x, y), _shade(src, cloth, int(round(kk - 3.4))) if src is not None else _ramp_i(cloth, kk), "inside")
    # 2 thighs, then the seat over them
    for y in range(84, HIP_BOT):
        t = (y - 84) / (HIP_BOT - 84)
        wo = 16.6 + (16.0 - 16.6) * t
        for x in range(int(cx - wo), int(cx + wo) + 1):
            xx = x + 0.5 - cx
            if abs(xx) < 0.6:
                continue                         # the gap between her thighs
            s = -1 if xx < 0 else 1
            u = (abs(xx) - 0.5) / (wo - 0.5)     # 0 inner .. 1 outer
            lit = 0.6 - 1.2 * abs(u - (0.4 if s < 0 else 0.3)) - (0.25 if s > 0 else 0)
            put((x, y), _ramp_i(SK, 4 + 1.6 * lit), "skin")
    for y in range(HIP_TOP, 92):
        w = bw(y)
        for x in range(int(cx - w), int(cx + w) + 1):
            xx = x + 0.5 - cx
            if abs(xx) > w or y > cheek_bot(x + 0.5):
                continue
            s = -1 if xx < 0 else 1
            nx = (x + 0.5 - (cx + s * 8.5)) / 9.5
            ny = (y - 80.0) / 11.0
            r2 = min(1.0, nx * nx + ny * ny)
            lit = -(0.55 * nx + 0.75 * ny) * 0.9 + 0.5 * np.sqrt(1 - r2) - 0.35
            i = 4 + 2.2 * lit
            if abs(xx) < 0.6 and y > 74:
                i = 1.5                          # the crease between her cheeks
            if y <= HIP_TOP + 1:
                i = 4.5                          # waistband
            put((x, y), _ramp_i(UR, i), "under")
    for x in range(int(cx - 17), int(cx + 18)):  # soft fold under each cheek, on her thighs
        yb = int(np.floor(cheek_bot(x + 0.5))) + 1
        if mat.get((x, yb)) == "skin":
            put((x, yb), SK[2], "skin")
            if mat.get((x, yb + 1)) == "skin":
                put((x, yb + 1), SK[3], "skin")
    # 3 the outside of the skirt
    if kind == "gathered":
        for y in range(HIP_TOP, 99):
            for x in range(int(cx - sw(y)) - 1, int(cx + sw(y)) + 2):
                xx = x + 0.5 - cx
                if abs(xx) > sw(y) or y > hem(x + 0.5):
                    continue
                f = np.sin(xx * 0.85 + (y - 60) * 0.04) if abs(xx) > 15 else np.sin(np.arctan2(xx, y - 52.0) * 16.0)
                k = 3 + (1 if f > 0.45 else (-1 if f < -0.5 else 0)) + (1 if y < HIP_TOP + 3 else 0) - (1 if xx > sw(y) * 0.6 else 0)
                src = tor.get((x, 50 + (y - HIP_TOP) % 8))
                c = _shade(src, cloth, k - 3) if src is not None else _ramp_i(cloth, k)
                if y >= hem(x + 0.5) - 1:
                    c = _ramp_i(cloth, 4)        # the hem edge catching the light as it turns over
                put((x, y), c, "cloth")
    elif kind != "none":                         # v4 (12 Dec): "none" = no skirt at all (just her lingerie)
        def hemf(x):
            if HIKE_HEM > 70:
                return HIKE_HEM + 3.5 * min(1.0, ((x - cx) / 16.0) ** 2)
            # v4.2 (person, 12 Dec): a little drape over the top of her seat, not a hard line: the bunched cloth
            # sags down over the crest of each cheek and rises at her sides, with a soft wave from the folds
            u = min(1.0, abs(x - cx) / 16.0)
            lobe = np.exp(-((abs(x - cx) - 8.0) / 5.0) ** 2)          # it sags over the crest of each cheek
            return HIKE_HEM + 2.0 * (1 - u * u) + 3.0 * lobe + 0.5 * np.sin(x * 0.8)
        for y in range(HIP_TOP, 80):
            w = bw(y) + 0.8
            for x in range(int(cx - w), int(cx + w) + 1):
                xx = x + 0.5 - cx
                if abs(xx) > w or y > hemf(x + 0.5):
                    continue
                src = tor.get((x, 50 + (y - HIP_TOP) % 8))
                k = 0
                if y in (67, 71) and 3 < abs(xx) < 13 and (x + y) % 4:
                    k = -1                       # tension wrinkles across her seat
                if y >= hemf(x + 0.5) - 1:
                    k = -2                       # the hem turned under
                if xx > w * 0.65:
                    k -= 1
                c = _shade(src, cloth, k) if src is not None else _ramp_i(cloth, 3 + k)
                put((x, y), c, "cloth")
    # 4 outlines: every painted edge against nothing, and where cloth meets body
    lines = {"skin": P.LINES["skin"], "under": P.LINES.get("under_blush", P.LINES["skin"]), "inside": cline, "cloth": cline}
    out = dict(px)
    for (x, y), m in mat.items():
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            n = (x + dx, y + dy)
            if n not in px:
                if not (dy == -1 and y == HIP_TOP) and not (dy == 1 and y == HIP_BOT - 1):
                    out[(x, y)] = lines[m]
            elif m == "cloth" and mat[n] in ("under", "skin", "inside") and dy == 1:
                if kind != "gathered" and HIKE_HEM <= 70:
                    out[(x, y)] = _ramp_i(cloth, 1)      # v4.2: the drape's edge is a soft fold shade, not an outline
                    if mat[n] in ("under", "skin") and n in px:
                        out[n] = _shade(px[n], P.RAMPS["skin"] if mat[n] == "skin" else UR, -1)   # its shadow on her
                else:
                    out[(x, y)] = lines[m]               # the hem line
    return out
