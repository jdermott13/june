"""June's lingerie sets (gifts in the game; each becomes her underwear layer).

The person's brief (8 Dec 2026): lingerie may have modern influences and every set
looks different. Each set is drawn from scratch as new garment shapes in her body's
rest coordinates (the same way her locked base underwear and outfits are painted),
so they follow every rig pose. Nothing locked is edited.

Content rules: cups always cover the nipple points (R-NONIP); the groin is always
covered by opaque cloth; sheer panels never sit over the nipple points or groin.

SETS[name][option] is a recipe:
  ramp      cloth colour ramp (7 tones), registered as under_lg_<name>
  sheer     blend of skin and cloth for sheer panels (registered as ..._sheer)
  bra       neckline style: balconette | plunge | longline | strappy | bralette |
            mesh | polka | triangle | square | halter
  briefs    highwaist | tanga | highcut | strappy | bikini | sheerpanel | ruffle | cheeky
  trim      extra details (scallop, bow, lace, boning, dots, frill, cross)
Use: front(set, opt, pose_name) / back(set, opt, pose_name) -> (pixels, canvas)
"""
import numpy as np
import june_front as J
import june_pose as P
import poses_june as PJ
import june_back as BK

CX = J.CX
BU = J.BUILDS[J.DEFAULT["build"]]["bust"]
BX = 6.0 * BU ** 0.5
RX, RY = 6.3 * BU, 5.9 * BU
BY = 51.5
NIPPLE = [(CX + s * (BX + 0.6), 52.6) for s in (-1, 1)]


def _hex(c):
    return tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))


def _mix(a, b, t):
    A, B = _hex(a), _hex(b)
    return "#%02x%02x%02x" % tuple(int(round(A[i] * (1 - t) + B[i] * t)) for i in range(3))


RAMPS = {
    "black":   ["#08060a", "#110d14", "#1c1620", "#28202e", "#382e40", "#4c4058", "#665a74"],
    "red":     ["#3a040c", "#5e0a16", "#860f22", "#ac1c30", "#cc3044", "#e2525e", "#f2848a"],
    "ivory":   ["#4a4a58", "#74768a", "#9ea2b6", "#c4c8d8", "#e0e2ec", "#f0f2f8", "#fcfdff"],
    "blue":    ["#14204a", "#1e3270", "#2c4a96", "#4066b6", "#5c86cc", "#84a8de", "#b2cbee"],
    "emerald": ["#04201a", "#08342a", "#0e4c3c", "#186650", "#268266", "#3ca07e", "#64be9c"],
    "lilac":   ["#2c1c40", "#463064", "#644a8a", "#8468ac", "#a48ac8", "#c2aede", "#dccef0"],
}
ACCENT = {   # small trims (bows, dots, edges)
    "pinkbow": ["#5c1a2c", "#8c2a44", "#b8405e", "#d8607c", "#ec8aa0", "#f6b0c0", "#fcd4de"],
    "gold":    ["#3c2c08", "#64480e", "#8c6818", "#b48a28", "#d4aa44", "#e8c86e", "#f6e4a4"],
    "white":   J.RAMPS["white"][:1] * 2 + ["#d8d4d6", "#e8e4e6", "#f2f0f0", "#faf8f8", "#ffffff"],
}

SETS = {
    "black": {
        "A": dict(ramp="black", bra="balconette", briefs="highwaist", trim={"scallop", "lace", "bow"},
                  label="Midnight lace: balconette with scalloped lace edges, high-waisted lace briefs, a little pink bow"),
        "B": dict(ramp="black", bra="plunge", briefs="tanga", trim={"lace", "bow"},
                  label="Midnight lace: deep plunge bra, low lace tanga with high-cut legs"),
    },
    "red": {
        "A": dict(ramp="red", bra="longline", briefs="highcut", trim={"boning"},
                  label="Cherry satin: longline bustier bra down to the waist, high-cut briefs"),
        "B": dict(ramp="red", bra="strappy", briefs="strappy", trim={"cross"},
                  label="Cherry satin, modern: strappy bra with criss-cross straps over the chest, strappy-hip briefs"),
    },
    "ivory": {
        "A": dict(ramp="ivory", bra="bralette", briefs="bikini", trim={"scallop", "lace", "bow"},
                  label="Bridal ivory: soft lace bralette with scalloped edges, lace bikini briefs with a bow"),
        "B": dict(ramp="ivory", bra="mesh", briefs="sheerpanel", trim={"lace"},
                  label="Bridal ivory, sheer: sheer mesh tops on lace cups, briefs with sheer side panels"),
    },
    "blue": {
        "A": dict(ramp="blue", bra="polka", briefs="ruffle", trim={"dots", "frill"},
                  label="Blue polka dot: retro full cups with white dots, ruffle-trimmed panties"),
        "B": dict(ramp="blue", bra="triangle", briefs="cheeky", trim={"dots"},
                  label="Blue polka dot, modern: little triangle bralette, cheeky briefs"),
    },
    "emerald": {
        "A": dict(ramp="emerald", bra="square", briefs="highcut", trim={"gold"},
                  label="Emerald velvet: square-neck bralette with a wide band, high-cut briefs, gold rings"),
        "B": dict(ramp="emerald", bra="halter", briefs="highcut", trim={"gold"},
                  label="Emerald velvet: halter-neck bra tied behind her neck, high-cut briefs"),
    },
}
ORDER = ["black", "red", "ivory", "blue", "emerald"]
NAMES = {"black": "Midnight lace", "red": "Cherry satin", "ivory": "Bridal ivory",
         "blue": "Blue polka dot", "emerald": "Emerald velvet"}

SK = J.RAMPS["skin"]
for k, r in RAMPS.items():
    for reg in (J.RAMPS, P.RAMPS):
        reg["under_lg_" + k] = r
        reg["under_lg_" + k + "_sheer"] = [_mix(SK[i], r[i], 0.45) for i in range(7)]
    for reg in (J.LINES, P.LINES):
        reg["under_lg_" + k] = "#1a1218"
        reg["under_lg_" + k + "_sheer"] = J.LINES["skin"]
for k, r in ACCENT.items():
    for reg in (J.RAMPS, P.RAMPS):
        reg["under_acc_" + k] = r
    for reg in (J.LINES, P.LINES):
        reg["under_acc_" + k] = "#1a1218"


# ------------------------------------------------------------------ shapes (rest coordinates)
def _uv(x, y):
    s = 1 if x > CX else -1
    return s, (x - (CX + s * BX)) / RX, (y - BY) / RY


def _strap(x, y, top=37.0, bottom=51.0, off=2.4, w=1.0):
    sx = CX + (1 if x > CX else -1) * (BX + off + (45.5 - y) * 0.14)
    return abs(x - sx) < w and top < y < bottom


def _scallop(x, k=3.0):
    """0 .. 1 bumps along an edge, one every k px"""
    return 0.5 + 0.5 * np.cos((x - CX) * 2 * np.pi / k)


def bra_shape(style):
    """returns (cup(x, y) on the breast forms, torso(x, y) band/gore/straps, sheer(x, y))"""
    def none(x, y):
        return False
    sheer = none
    if style in ("balconette", "polka"):
        def neck(x, y):
            s, u, v = _uv(x, y)
            return v > -0.36 - 0.06 * (s * u) - (0.05 * _scallop(x) if style == "balconette" else 0)
        def cup(x, y):
            return _strap(x, y, off=3.2) or neck(x, y)
        def torso(x, y):
            d = abs(x - CX)
            return (56.0 < y < 59.6 and d < 13.5) or (d < 1.4 and 50.5 < y < 59.6) or _strap(x, y, off=3.2)
    elif style == "plunge":
        def cup(x, y):
            s, u, v = _uv(x, y)
            if _strap(x, y, off=2.0):
                return True
            # the neckline falls steeply toward her middle; still covers the nipple zone
            return v > -0.42 - 0.20 * (s * u) + 0.9 * max(0.0, -s * u - 0.55)
        def torso(x, y):
            d = abs(x - CX)
            return (56.6 < y < 59.4 and d < 13.5) or (d < 0.9 and 56.0 < y < 59.4) or _strap(x, y, off=2.0)
    elif style == "longline":
        def cup(x, y):
            s, u, v = _uv(x, y)
            return _strap(x, y, off=2.6, w=1.2) or v > -0.30 - 0.12 * (s * u) - 0.10 * (1 - abs(s * u + 0.2))
        def torso(x, y):
            d = abs(x - CX)
            return (49.5 < y < 63.5 and d < 15.0) or _strap(x, y, off=2.6, w=1.2)
    elif style == "strappy":
        def cage(x, y):
            # two straps per side fan up from the centre gore over the top of her chest
            d = abs(x - CX)
            t = np.clip((49.5 - y) / 6.0, 0, 1)
            return 43.0 < y < 49.5 and (abs(d - (1.2 + 4.5 * t)) < 0.7 or abs(d - (1.2 + 8.0 * t)) < 0.7)

        def cup(x, y):
            s, u, v = _uv(x, y)
            return v > -0.32 - 0.16 * (s * u) or _strap(x, y, off=2.4) or cage(x, y)
        def torso(x, y):
            d = abs(x - CX)
            # two straps cross over her chest from the cup tops to the opposite shoulder
            c1 = cage(x, y)
            band = 56.0 < y < 59.6 and d < 13.5
            band2 = False
            ladder = d < 1.2 and 49.0 < y < 59.6
            return c1 or band or band2 or ladder or _strap(x, y, off=2.4)
    elif style in ("bralette", "mesh"):
        def cup(x, y):
            s, u, v = _uv(x, y)
            edge = (-0.30 if style == "bralette" else -0.62) - 0.22 * (s * u) - 0.06 * _scallop(x, 2.6)
            return v > edge or _strap(x, y, off=2.2, w=0.7)
        def torso(x, y):
            d = abs(x - CX)
            return (56.0 < y < 60.4 and d < 13.5) or (d < 1.0 and 52.0 < y < 60.4) or _strap(x, y, off=2.2, w=0.7)
        if style == "mesh":
            def sheer(x, y):
                # sheer above and outside a lace panel that stays opaque round each nipple point
                return y < 55.0 and min(np.hypot(x - nx, (y - ny) * 1.2) for nx, ny in NIPPLE) > 4.2
    elif style == "triangle":
        def cup(x, y):
            s, u, v = _uv(x, y)
            # a triangle: apex up at the strap, sides falling to the band, nipples well inside
            apex = CX + s * (BX + 1.2)
            half = (y - 42.5) * 0.62
            return (abs(x - apex) < half and y > 42.5) or _strap(x, y, top=36.0, bottom=44.0, off=1.2, w=0.6)
        def torso(x, y):
            d = abs(x - CX)
            return (57.0 < y < 58.8 and d < 13.5) or _strap(x, y, top=36.0, bottom=44.0, off=1.2, w=0.6)
    elif style == "square":
        def cup(x, y):
            s, u, v = _uv(x, y)
            return y > 46.6 or _strap(x, y, off=3.6, w=1.4)
        def torso(x, y):
            d = abs(x - CX)
            return (46.6 < y < 61.5 and d < 14.5) or _strap(x, y, off=3.6, w=1.4)
    elif style == "halter":
        def cup(x, y):
            s, u, v = _uv(x, y)
            # straps rise from the inner cup tops to the back of her neck
            nx = CX + s * (2.0 + (y - 34.0) * 0.22)
            neck_strap = abs(x - nx) < 0.9 and 34.0 < y < 50.0
            return v > -0.40 + 0.12 * (s * u) or neck_strap
        def torso(x, y):
            d = abs(x - CX)
            nx = 2.0 + (y - 34.0) * 0.22
            return (56.0 < y < 59.6 and d < 13.5) or (abs(d - nx) < 0.9 and 34.0 < y < 50.0) or (d < 1.2 and 50.0 < y < 59.6)
    else:
        raise ValueError(style)
    return cup, torso, sheer


def leg_line(d, rise=95.0, slope=0.62):
    return rise - slope * max(0.0, d - 2.0)


def briefs_shape(style):
    """returns (torso(x, y), thigh(x, y), sheer(x, y))"""
    def none(x, y):
        return False
    sheer = none
    if style == "highwaist":
        def torso(x, y):
            d = abs(x - CX)
            top = 63.5 + 0.6 * _scallop(x, 3.0)
            return top < y < leg_line(d)
        def thigh(x, y):
            return y < leg_line(abs(x - CX))
    elif style == "tanga":
        def torso(x, y):
            d = abs(x - CX)
            top = 74.5 + 0.10 * d
            return top < y < leg_line(d, 93.0, 1.45) or (abs(y - (top + 0.6)) < 0.8 and d < 16)
        def thigh(x, y):
            return False
    elif style == "highcut":
        def torso(x, y):
            d = abs(x - CX)
            top = 66.0 - 0.06 * d
            return top < y < leg_line(d, 93.5, 1.75)
        def thigh(x, y):
            return False
    elif style == "strappy":
        def torso(x, y):
            d = abs(x - CX)
            front = 73.0 < y < leg_line(d, 93.5, 1.0)
            hip = any(abs(y - (yy - 0.12 * d)) < 0.6 for yy in (72.5, 75.0)) and d > 6.0    # two thin straps over each hip
            return front or hip or (73.0 < y < 74.4 and d < 16)
        def thigh(x, y):
            return False
    elif style in ("bikini", "sheerpanel"):
        def torso(x, y):
            d = abs(x - CX)
            return 69.5 + 0.05 * d < y < leg_line(d, 94.0, 0.95)
        def thigh(x, y):
            return False
        if style == "sheerpanel":
            def sheer(x, y):
                d = abs(x - CX)
                return d > 5.5 and y > 71.0
    elif style == "ruffle":
        def torso(x, y):
            d = abs(x - CX)
            return 67.0 < y < leg_line(d, 96.0, 0.62)
        def thigh(x, y):
            return y < leg_line(abs(x - CX), 96.0, 0.62)
    elif style == "cheeky":
        def torso(x, y):
            d = abs(x - CX)
            return 70.5 + 0.04 * d < y < leg_line(d, 94.0, 0.85)
        def thigh(x, y):
            return False
    else:
        raise ValueError(style)
    return torso, thigh, sheer


# back view: band + straps + seat
def back_shapes(rec):
    bra, br = rec["bra"], rec["briefs"]

    def strap(x, y):
        d = abs(x - CX)
        sx = 8.6 + (55.0 - y) * 0.10
        if bra == "halter":
            return False
        if bra == "triangle":
            return abs(d - sx) < 0.6 and 39.0 < y < 56.0
        w = 1.4 if bra in ("square", "longline") else 1.0
        return abs(d - sx) < w and 39.0 < y < 56.0

    def band(x, y):
        d = abs(x - CX)
        if bra == "longline":
            return 51.5 < y < 63.5 and d < 15.0
        if bra == "square":
            return 54.0 < y < 61.0 and d < 14.5
        if bra == "strappy":
            return 54.6 < y < 59.4 and d < 13.6
        if bra == "triangle":
            return 56.6 < y < 58.6 and d < 13.6
        if bra == "halter":
            nx = 2.0 + (y - 34.0) * 0.22
            return (54.6 < y < 59.4 and d < 13.6) or (abs(d - 2.0) < 0.9 and 32.0 < y < 36.0)
        return 54.6 < y < 59.4 and d < 13.6

    def seat_top(x):
        d = abs(x - CX)
        return {"highwaist": 64.0, "tanga": 74.5, "highcut": 66.5, "strappy": 73.0, "bikini": 70.0,
                "sheerpanel": 70.0, "ruffle": 67.0, "cheeky": 71.0}[br] + 0.05 * d

    def seat_cover(x, y):
        d = abs(x - CX)
        if br == "tanga":                  # a small triangle back: covers the centre, cheeks partly bare
            return y < 74.5 + 1.8 or d < 6.2 - (y - 74.0) * 0.30
        if br == "cheeky":                 # cut higher over each cheek: the lower curve shows
            return d < 3.0 or y < BK.seat_curve(x) - 2.6 - 0.12 * max(0.0, d - 4.0)
        if br == "strappy":
            return y < 74.6 or d < 7.0 - (y - 74.0) * 0.18
        return True

    def torso(x, y):
        hip = br == "strappy" and any(abs(y - (yy - 0.12 * abs(x - CX))) < 0.6 for yy in (72.5, 75.0))
        return strap(x, y) or band(x, y) or hip or (seat_top(x) < y < BK.seat_curve(x) and seat_cover(x, y))

    def seat(x, y):
        return y > seat_top(x) and seat_cover(x, y)
    return torso, seat


# ------------------------------------------------------------------ painting
def _paint(cv, tone, img, material, pieces, shift=0, pattern=None, seam=True):
    R = P.RAMPS[material]
    names = P._owner_names(cv)
    done = []
    for y in range(cv.h):
        for x in range(cv.w):
            n = names[y, x]
            if n is None:
                continue
            base = n.rstrip("0123456789").rstrip("-")
            lx, ly = cv.local[y, x]
            if any(base == p and t(lx, ly) for p, t in pieces):
                t = int(tone[y, x]) + shift
                RR = R
                if pattern:
                    q = pattern(lx, ly, x, y)
                    if q == "hole":
                        RR = P.RAMPS[material + "_sheer"] if material + "_sheer" in P.RAMPS else R
                    else:
                        t += q
                img[(x, y)] = RR[int(min(max(t, 1), 6))]
                done.append((x, y))
    if seam:
        sk = set(SK)
        for (x, y) in done:
            c = img[(x, y)]
            if c in R and any(img.get((x + dx, y + dy)) in sk for dx, dy in ((0, 1), (0, -1))):
                img[(x, y)] = R[max(1, R.index(c) - 1)]
    return done


def _safe(lx, ly):
    """sheer/lace holes never sit over the nipple points or the groin"""
    if any(np.hypot(lx - nx, ly - ny) < 3.5 for nx, ny in NIPPLE):
        return False
    return not (abs(lx - CX) < 4.5 and ly > 74.0)


def _lace(lx, ly, x, y):
    """a small regular lace motif: little open rosettes on a half-drop 5 px grid"""
    i, j = int(np.floor(lx)), int(np.floor(ly))
    a, b = i % 5, (j + 2 * ((i // 5) % 2)) % 5
    if (a, b) in ((1, 2), (3, 2), (2, 1), (2, 3)) and _safe(lx, ly):
        return "hole"
    return 1 if (a, b) == (2, 2) else 0


def _dots(lx, ly, x, y):
    i, j = int(np.floor(lx)), int(np.floor(ly))
    return j % 5 == 0 and (i + 3 * ((j // 5) % 2)) % 6 == 0


def painter(set_name, opt, view="front"):
    rec = SETS[set_name][opt]
    mat = "under_lg_" + rec["ramp"]
    sh = mat + "_sheer"
    tr = rec["trim"]
    pat = _lace if "lace" in tr else None

    def fn(cv, tone, img):
        R = P.RAMPS[mat]
        if view == "front":
            cup, btorso, bsheer = bra_shape(rec["bra"])
            ktorso, kthigh, ksheer = briefs_shape(rec["briefs"])

            def opaque(f, sheer):
                return lambda x, y: f(x, y) and not sheer(x, y)
            _paint(cv, tone, img, mat, [("breast", opaque(cup, bsheer)), ("torso", lambda x, y: btorso(x, y) or (ktorso(x, y) and not ksheer(x, y))),
                                       ("thigh", kthigh)], pattern=pat)
            _paint(cv, tone, img, sh, [("breast", lambda x, y: cup(x, y) and bsheer(x, y)),
                                      ("torso", lambda x, y: ktorso(x, y) and ksheer(x, y))], seam=False)
        else:
            torso, seat = back_shapes(rec)
            _paint(cv, tone, img, mat, [("torso", torso), ("seat", seat), ("thigh", lambda x, y: False)], pattern=pat)
        if "dots" in tr:
            W = P.RAMPS["under_acc_white"]
            for (x, y), c in list(img.items()):
                if c in R and _dots(*cv.local[y, x], x, y):
                    img[(x, y)] = W[min(6, max(3, R.index(c) + 1))]
        details(cv, img, rec, view)
    return fn


def details(cv, img, rec, view):
    """hand-placed small pixels: bows, gold rings, boning, frills, scallop light"""
    R = P.RAMPS["under_lg_" + rec["ramp"]]
    tr = rec["trim"]
    names = P._owner_names(cv)

    def at(lx0, ly0, part=("torso",)):
        """screen pixel whose rest coords are nearest (lx0, ly0) on a part"""
        best, bd = None, 1e9
        for y in range(cv.h):
            for x in range(cv.w):
                n = names[y, x]
                if n is None or not n.startswith(part):
                    continue
                lx, ly = cv.local[y, x]
                d = (lx - lx0) ** 2 + (ly - ly0) ** 2
                if d < bd:
                    best, bd = (x, y), d
        return best if bd < 1.5 else None

    def put(pt, col):
        if pt and pt in img:
            img[pt] = col
    if view == "front":
        if "bow" in tr:
            B = P.RAMPS["under_acc_pinkbow"] if rec["ramp"] != "ivory" else P.RAMPS["under_acc_white"]
            gy = 56.5 if rec["bra"] != "plunge" else 56.8
            for dx, dy, t in ((-1, 0, 4), (1, 0, 4), (0, 0, 2), (-1, 1, 3), (1, 1, 3), (-2, -1, 5), (2, -1, 5)):
                put(at(CX + dx, gy + dy), B[t])
            if rec["briefs"] in ("highwaist", "tanga", "bikini"):
                by = {"highwaist": 65.0, "tanga": 75.6, "bikini": 70.8}[rec["briefs"]]
                for dx, dy, t in ((-1, 0, 4), (1, 0, 4), (0, 0, 2), (-1, 1, 3), (1, 1, 3)):
                    put(at(CX + dx, by + dy), B[t])
        if "gold" in tr:
            G = P.RAMPS["under_acc_gold"]
            ring_y = 49.5 if rec["bra"] == "halter" else 47.2
            for s in (-1, 1):
                if rec["bra"] == "square":
                    p = at(CX + s * (BX + 3.6 + (45.5 - ring_y) * 0.14), ring_y, ("torso", "breast"))
                else:
                    p = at(CX + s * 1.6, 53.5, ("torso", "breast"))
                put(p, G[5])
            for s in (-1, 1):
                put(at(CX + s * 15.0, 67.0), G[5])        # rings at the hips of the high-cut briefs
                put(at(CX + s * 15.2, 68.0), G[3])
        if "boning" in tr:
            for bx in (-9.0, -4.5, 4.5, 9.0):
                for yy in range(57, 63):
                    p = at(CX + bx, yy + 0.5)
                    if p and img.get(p) in R:
                        img[p] = R[max(1, R.index(img[p]) - 1)]
        if "frill" in tr:
            # a little ruffle along the leg openings and the bra's top edge
            frill = []
            for (x, y), c in img.items():
                if c in R and img.get((x, y + 1)) in SK and x % 2 == 0 and y > 60:
                    if y + 1 < cv.h and names[y + 1, x] and names[y + 1, x].startswith(("thigh", "torso")):
                        frill.append((x, y + 1))
            for pt in frill:
                img[pt] = R[5]
        if "scallop" in tr:
            for (x, y), c in list(img.items()):           # a light lace trim row on the top edges
                if c in R and img.get((x, y - 1)) in SK:
                    img[(x, y)] = R[min(6, R.index(c) + 2)]
        if "cross" in tr:
            pass
    else:
        if rec["briefs"] in ("tanga", "cheeky", "strappy"):
            pass


def _pose(base, set_name, opt, view):
    pose = dict(base)
    pose["under_pieces"] = [("none", lambda x, y, n: False)]
    prev = pose.get("paint")

    def paint(cv, tone, img):
        if prev:
            prev(cv, tone, img)
        painter(set_name, opt, view)(cv, tone, img)
    pose["paint"] = paint
    return pose


def front(set_name, opt, pose_name="stand_A"):
    pose = _pose(PJ.POSES[pose_name], set_name, opt, "front")
    img, cv = P.render(pose, *PJ.size(pose_name))
    return img, cv


def back(set_name, opt, pose_name="stand_A"):
    bp = BK.back(dict(BK.POSES[pose_name]))
    pose = _pose(bp, set_name, opt, "back")
    img, cv = P.render(pose, *PJ.size(pose_name))
    return img, cv


# ------------------------------------------------------------------ stockings + garter belt, negligees
NUDE = ["#4a2a22", "#74463a", "#9c6656", "#bc8670", "#d4a48c", "#e6bea8", "#f2d6c4"]
for reg in (J.RAMPS, P.RAMPS):
    reg["under_lg_nude"] = NUDE
    reg["under_lg_nude_sheer"] = [_mix(SK[i], NUDE[i], 0.40) for i in range(7)]
    reg["under_lg_black_hose"] = [_mix(SK[i], RAMPS["black"][i], 0.62) for i in range(7)]
for reg in (J.LINES, P.LINES):
    reg["under_lg_nude"] = "#1a1218"; reg["under_lg_nude_sheer"] = J.LINES["skin"]
    reg["under_lg_black_hose"] = "#1a1218"

GARTER = {
    "A": dict(belt="black", hose="under_lg_black_hose", welt="black", seam=True, under=("black", "B"),
              label="Black lace garter belt, sheer black seamed stockings with lace tops"),
    "B": dict(belt="ivory", hose="under_lg_nude_sheer", welt="ivory", seam=False, bows=True, under=("ivory", "A"),
              label="White garter belt with little bows, sheer nude stockings with white lace tops"),
}
NEGLIGEE = {
    "A": dict(kind="chemise", ramp="lilac", under=("black", "B"),
              label="Sheer lilac chemise: thin straps, lace over the bust, lace hem at mid-thigh"),
    "B": dict(kind="robe", ramp="black", under=("red", "A"),
              label="Short sheer black robe worn open over her lingerie, solid trim"),
}
WELT = (100.5, 103.5)


def _thigh_cx(x):
    return CX + (1 if x > CX else -1) * 7.2


def garter_painter(g, view="front"):
    rec = GARTER[g]
    belt = "under_lg_" + rec["belt"]

    def susp(x, y):
        c = _thigh_cx(x)
        return any(abs(x - (c + o)) < 0.6 for o in ((-2.6, 2.6) if view == "front" else (-2.4, 2.4))) and 68.0 < y < WELT[0] + 0.5

    def fn(cv, tone, img):
        # stockings: sheer from the welt down, a solid lace welt band
        _paint(cv, tone, img, rec["hose"], [(p, lambda x, y: y > WELT[1]) for p in ("thigh", "knee", "calf", "foot")], seam=False)
        _paint(cv, tone, img, "under_lg_" + rec["welt"], [("thigh", lambda x, y: WELT[0] < y <= WELT[1])], pattern=_lace)
        # the belt: a band at the waist over her briefs (front) / over the top of her seat (back)
        band = lambda x, y: 64.5 < y < 69.5 + 0.04 * abs(x - CX)
        _paint(cv, tone, img, belt, [("torso", lambda x, y: band(x, y) or susp(x, y)), ("thigh", susp), ("seat", susp)])
        _paint(cv, tone, img, belt, [("torso", lambda x, y: 64.5 < y < 65.5 or 68.5 + 0.04 * abs(x - CX) < y < 69.5 + 0.04 * abs(x - CX))],
               shift=-2 if rec["belt"] == "ivory" else 2, seam=False)          # the belt's edges, so it reads over matching briefs
        H = P.RAMPS[rec["hose"]]
        if rec["seam"] and view == "back":      # the stocking seam up the back of each leg
            names = P._owner_names(cv)
            for (x, y), c in list(img.items()):
                n = names[y, x] if y < cv.h else None
                if c in H and n and n.startswith(("calf", "thigh")):
                    lx, ly = cv.local[y, x]
                    cx = CX + (1 if lx > CX else -1) * (7.2 if n.startswith("thigh") else 5.6)
                    if abs(lx - cx) < 0.5:
                        img[(x, y)] = H[1]
        if rec.get("bows") and view == "front":
            B = P.RAMPS["under_acc_pinkbow"]
            names = P._owner_names(cv)
            for (x, y), c in list(img.items()):
                n = names[y, x]
                if n and n.startswith("thigh"):
                    lx, ly = cv.local[y, x]
                    if abs(ly - WELT[0] - 0.5) < 0.6 and any(abs(lx - (_thigh_cx(lx) + o)) < 0.7 for o in (-2.6, 2.6)):
                        img[(x, y)] = B[4]
    return fn


def negligee_painter(nid, view="front"):
    """sheer cloth over whatever she wears: bare skin shows as the sheer blend,
    lingerie shows one tone darker in its own colour; trims and edges are opaque"""
    rec = NEGLIGEE[nid]
    m = "under_lg_" + rec["ramp"]
    R, RS = P.RAMPS[m], P.RAMPS[m + "_sheer"]
    hem = 106.0
    robe = rec["kind"] == "robe"

    def strap(lx, ly):
        return abs(abs(lx - CX) - (BX + 2.0 + (45.5 - ly) * 0.14)) < 0.6 and 37 < ly < 47

    def open_w(ly):
        return 3.5 + max(0.0, ly - 48) * 0.16

    def covers(base, lx, ly):
        """-> None (not covered), 'sheer' or 'edge' (opaque trim)"""
        if base == "thigh" and ly > hem:
            return None
        if robe:
            if base == "upperarm":
                return "sheer"
            if base not in ("torso", "breast", "seat", "thigh"):
                return None
            if view == "front":
                d = abs(lx - CX)
                if base == "breast":
                    s, u, v = _uv(lx, ly)
                    if s * u < 0.30:
                        return None
                    return "edge" if s * u < 0.30 + 0.25 else "sheer"
                if d < open_w(ly):
                    return None
                if d < open_w(ly) + 1.6:
                    return "edge"
            if base == "thigh" and ly > hem - 1.6:
                return "edge"
            if base == "torso" and ly < 44 and view == "front":
                return None
            return "sheer"
        # chemise
        if base in ("torso", "breast") and strap(lx, ly):
            return "edge"
        if base not in ("torso", "breast", "seat", "thigh"):
            return None
        if view == "front":
            if base == "breast":
                s, u, v = _uv(lx, ly)
                if v < -0.45 - 0.15 * s * u:
                    return None
                return "lace"
            if base == "torso" and ly < 47.5:
                return None
        elif base == "torso" and ly < 47.0:
            return None
        if base == "thigh" and ly > hem - 2.0:
            return "lace"
        return "sheer"

    def fn(cv, tone, img):
        names = P._owner_names(cv)
        SKS = set(SK)
        for y in range(cv.h):
            for x in range(cv.w):
                n = names[y, x]
                if not n:
                    continue
                base = n.rstrip("0123456789").rstrip("-")
                lx, ly = cv.local[y, x]
                kind = covers(base, lx, ly)
                if kind is None:
                    continue
                t = int(min(max(tone[y, x], 1), 6))
                c = img.get((x, y))
                if kind == "edge":
                    img[(x, y)] = R[min(6, t + 1)]
                elif kind == "lace":
                    q = _lace(lx, ly, x, y) if base != "breast" or _safe(lx, ly) else 0
                    img[(x, y)] = RS[t] if q == "hole" and c in SKS else R[int(min(max(t + (q if q != "hole" else 0), 1), 6))]
                elif c in SKS:
                    img[(x, y)] = RS[t]
                else:
                    for k, r in P.RAMPS.items():
                        if k.startswith("under_lg_") and c in r and k != m and not k.endswith("_sheer"):
                            img[(x, y)] = r[max(1, r.index(c) - 1)]
                            break
    return fn


def render_set(set_name, opt, pose_name="stand_A", view="front", garter=None, negligee=None):
    base = PJ.POSES[pose_name] if view == "front" else BK.back(dict(BK.POSES[pose_name]))
    pose = _pose(base, set_name, opt, view)
    lp = pose["paint"]
    extra = []
    if garter:
        extra.append(garter_painter(garter, view))
    if negligee:
        extra.append(negligee_painter(negligee, view))

    def paint(cv, tone, img):
        lp(cv, tone, img)
        for f in extra:
            f(cv, tone, img)
    pose["paint"] = paint
    return P.render(pose, *PJ.size(pose_name))
