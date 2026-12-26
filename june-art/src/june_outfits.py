"""June's outfits, front standing pose (paper-doll layers over her locked body).

Her body, face and base underwear come straight from june_front.py (locked).
An outfit is a recipe (OUTFITS below): skirt shape, cloth colour + print,
neckline, sleeves, apron, collar, belt, gloves, pearls, shoes. Each review
question offers an A and a B recipe per outfit; CHOSEN holds the picks once
approved. june_front.py is not changed, so the locked goldens stay exact.

Run from src/:  PYTHONPATH=. python3 june_outfits.py OUT.png   (quick strip)
"""
import sys
import numpy as np
import june_front as J
from forms import shade, contact_shadows, outline

CX = J.CX
R = J.RAMPS

# ------------------------------------------------------------------ cloth colours (1950s pastels + two deep Sunday colours)
CLOTH = {
    "cl_pink":     J.RAMPS["dress"],                                                     # the placeholder's floral pink
    "cl_white":    J.RAMPS["apron"],                                                     # aprons, collars, gloves, gingham ground
    "cl_butter":   ["#4a3a18", "#7a6430", "#a8904c", "#d0b868", "#ecd68a", "#f8e8a8", "#fdf4cc"],
    "cl_mint":     ["#1e4a40", "#2e6e5e", "#4c9482", "#74b8a4", "#98d2c0", "#b8e4d6", "#d8f2ea"],
    "cl_cherry":   ["#3a0c12", "#6a1620", "#9a2430", "#c23c44", "#dc6464", "#ec9490", "#f8c4bc"],
    "cl_navy":     ["#0c1020", "#141c34", "#1e2a4a", "#2c3c64", "#40547e", "#5c7098", "#8296b6"],
    "cl_turq":     ["#0e3434", "#1a5252", "#2a7272", "#3e9494", "#5ab4b4", "#86cccc", "#b4e2e0"],
    "cl_rose":     ["#46202e", "#6e3446", "#985064", "#bc6e82", "#d690a0", "#e8b2be", "#f6d4da"],
    "cl_powder":   ["#1e2c44", "#34486a", "#52688e", "#7890b2", "#a0b6d0", "#c2d4e4", "#e2ecf4"],
    "cl_pearl":    ["#6e6a70", "#a29ea4", "#cecad0", "#e6e2e8", "#f4f2f6", "#fcfbfd", "#ffffff"],
    "cl_nylon":    ["#4a2a24", "#6c4236", "#8e5c4c", "#ae7862", "#c49078", "#d6aa92", "#e8c6b0"],   # sheer seamed nylons: her skin, a shade warmer and deeper
    "shoe_pink":   ["#4a1c2a", "#7a3046", "#a84c64", "#cc6e84", "#e494a6", "#f2b8c4", "#fcdce2"],
}
CLOTH_LINES = {"cl_pink": "#3a1c26", "cl_white": "#2e2a26", "cl_butter": "#3a2a10", "cl_mint": "#14302a",
               "cl_cherry": "#2a0a0e", "cl_navy": "#080a14", "cl_turq": "#0a2626", "cl_rose": "#34161f",
               "cl_powder": "#141e30", "cl_nylon": "#3a2220", "cl_pearl": "#4a464c", "shoe_pink": "#1e0e0c"}
J.RAMPS.update(CLOTH)
J.LINES.update(CLOTH_LINES)


# ------------------------------------------------------------------ prints (return a tone offset, or (material, offset))
def p_floral(x, y):
    """small regular print: light dots on a half-drop grid (the locked placeholder's)"""
    return 2 if y % 5 == 0 and (x + 3 * ((y // 5) % 2)) % 6 == 0 else 0


def p_rosebud(x, y):
    """flannel rosebuds: a darker bud with a light dot above it, sparse half-drop grid"""
    if (x + 3 * ((y // 6) % 2)) % 6 == 0:
        if y % 6 == 1:
            return 2
        if y % 6 == 2:
            return -2
    return 0


def p_dots(x, y):
    """white polka dots"""
    return ("cl_white", 0) if y % 6 == 0 and (x + 3 * ((y // 6) % 2)) % 6 == 0 else 0


def p_stripes(x, y):
    """pyjama stripes: a light pinstripe every 4 columns"""
    return 2 if x % 4 == 1 else 0


def gingham(colour):
    """woven check, 2 px bands on a 4 px repeat: crossings full colour,
    single bands a lighter tint, the rest white"""
    def p(x, y):
        a, b = (x // 2) % 2 == 0, (y // 2) % 2 == 0
        if a and b:
            return 0
        if a or b:
            return (colour, 2)
        return ("cl_white", 0)
    return p


# ------------------------------------------------------------------ the outfits
#  skirt: kind gathered|pencil, top/hem rows, flare (px added at the hem), folds
#  neck: round|collar|square|sweetheart|yoke    sleeves: short|cap|long|puff
#  apron: None|half|bib     belt: None or a material     shoes: (style, colour)
OUTFITS = {
    "housedress": {
        "label": "Floral house dress with apron", "stage": "Any",
        "A": dict(label="Pink floral, white half apron with a ruffle",
                  cloth="cl_pink", print=p_floral, neck="round", sleeves="short", apron="half", ruffle=True,
                  belt="cl_pink", skirt=dict(kind="gathered", hem=112, flare=9.5, folds=3.5), shoes=("maryjane", "white")),
        "B": dict(label="Butter-yellow floral, white bib apron",
                  cloth="cl_butter", print=p_floral, neck="round", sleeves="short", apron="bib",
                  belt="cl_butter", skirt=dict(kind="gathered", hem=112, flare=9.5, folds=3.5), shoes=("maryjane", "white")),
    },
    "gingham": {
        "label": "Gingham house dress", "stage": "Any",
        "A": dict(label="Mint gingham, Peter Pan collar",
                  cloth="cl_mint", print=gingham("cl_mint"), neck="collar", sleeves="short", buttons=True,
                  belt="cl_mint", skirt=dict(kind="gathered", hem=113, flare=10.0, folds=3.5), shoes=("maryjane", "white")),
        "B": dict(label="Cherry gingham, square neck, cap sleeves",
                  cloth="cl_cherry", print=gingham("cl_cherry"), neck="square", sleeves="cap",
                  belt="cl_white", skirt=dict(kind="gathered", hem=113, flare=10.0, folds=3.5), shoes=("maryjane", "white")),
    },
    "sunday": {
        "label": "Sunday best (fitted dress, gloves)", "stage": "Any",
        "A": dict(label="Navy, full skirt, white collar and gloves",
                  cloth="cl_navy", print=None, neck="collar", sleeves="short", gloves=True, buttons=True,
                  belt="cl_white", skirt=dict(kind="gathered", hem=114, flare=11.0, folds=4.0), shoes=("maryjane", "white")),
        "B": dict(label="Turquoise sheath, pearls and gloves",
                  cloth="cl_turq", print=None, neck="sweetheart", sleeves="cap", gloves=True, pearls=True,
                  belt="cl_turq", skirt=dict(kind="pencil", hem=115), shoes=("maryjane", "white")),
    },
    "nightgown": {
        "label": "Flannel nightgown (default sleep outfit)", "stage": "Any",
        # v3: v1's 4B (powder blue, puff sleeves) at the v2 nightie's length, neckline cut
        # lower for a little cleavage. Standing rule: every bedtime outfit is a little sexy.
        "A": dict(label="Powder-blue flannel, short, low neckline",
                  cloth="cl_powder", print=p_floral, neck="lowyoke", sleeves="puff", cleavage=True, bow=True, bow_y=49,
                  belt=None, skirt=dict(kind="gathered", hem=101, flare=2.0, folds=2.5, top=58.0, cone=0, straight=True), shoes=("slippers", "pink")),
    },
    "nightshirt": {
        "label": "Nightshirt (extra bedtime outfit)", "stage": "tbd",
        # v3: unbuttoned at the top (cleavage, a peek of her bra) and at the bottom
        # (the shirttails part over a glimpse of her briefs)
        "A": dict(label="Unbuttoned top and bottom",
                  cloth="cl_powder", print=None, stripes=True, neck="vopen", sleeves="rolled", cleavage=True,
                  buttons=(57, 62, 67, 72, 77),
                  belt=None, skirt=dict(kind="shirt", hem=106, curve=10.0, top=58.0, split=83.0), shoes=("slippers", "pink")),
    },
}
ORDER = ["housedress", "gingham", "sunday", "nightgown", "nightshirt"]
# APPROVED + LOCKED 7 Dec 2026 (outfits review v1): 1A, 2B, and both Sunday dresses.
# outfit id -> (recipe, option). The nightgown is still in review.
CHOSEN = {"housedress": ("housedress", "A"), "gingham": ("gingham", "B"),
          "sunday_navy": ("sunday", "A"), "sunday_turquoise": ("sunday", "B"),
          "nightshirt": ("nightshirt", "A"),     # locked 7 Dec (v3)
          "nightgown": ("nightgown", "A")}       # locked 7 Dec (v4, straight hem)


def outfit(oid):
    """June in an approved outfit (standing pose)."""
    return render(*CHOSEN[oid])


def spec(name, option="A"):
    return OUTFITS[name][option]


# ------------------------------------------------------------------ skirt geometry
def skirt_geom(o, look, X, Y):
    """t: 0 at the waist .. 1 at the hem; u: -1..1 across; hw: half width; ph: fold phase"""
    sk = o["skirt"]
    hip = J.BUILDS[look["build"]]["hip"]
    top = sk.get("top", 64.0); hem = sk["hem"]
    t = np.clip((Y - top) / (hem - top), 0, 1)
    if sk["kind"] == "shirt":
        # a straight shirt body: hangs from the bust over the hips, no flare
        hw = np.interp(Y, [58, 64, 72, 80, 88, 96, 106], [13.4, 13.0, 15.6, 18.7, 19.0, 18.7, 18.2])
        folds = 2.0
    elif sk["kind"] == "pencil":
        # follows the hips, then tapers a little to the knee (her locked fuller build)
        hw = np.interp(Y, [64, 70, 76, 82, 88, 96, 104, 116], [11.8, 14.6, 16.6, 18.2, 18.2, 17.0, 15.6, 14.2])
        folds = 2.0
    elif top >= 63:
        # the house-dress skirt (same formula as the locked placeholder)
        hw = 11.5 * hip + t * sk["flare"] + 3 * t * t * (sk["flare"] / 9.5)
        folds = sk["folds"]
    else:
        # high waist (nightgown): falls from under the bust, over the hips, then flares
        hips = np.interp(Y, [58, 64, 72, 80, 88, 96], [13.0, 12.2, 15.4, 18.4, 18.4, 17.6])
        if sk.get("straight"):           # hangs straight down from the widest point of the hips
            hips = np.interp(np.minimum(Y, 86), [58, 64, 72, 80, 88, 96], [13.0, 12.2, 15.4, 18.4, 18.4, 17.6])
        hw = np.maximum(hips + 0.8, 12.6 + t * (sk["flare"] + sk.get("cone", 8)))
        folds = sk["folds"]
    u = (X - CX) / np.maximum(hw, 1)
    ph = np.pi * folds * u
    return t, u, hw, ph


def _hem(o, look, X, Y):
    t, u, hw, ph = skirt_geom(o, look, X, Y)
    sk = o["skirt"]
    if o.get("back_rise"):               # back view only: the hem rides up over her seat
        if o.get("rise_flat"):           # evenly shorter all the way across
            return _hem(dict(o, back_rise=0), look, X, Y) - o["back_rise"]
        if o.get("rise_w"):              # a rounded arch (shirttails either side of it)
            r = o["back_rise"] * np.sqrt(np.clip(1 - (np.abs(X - CX) / o["rise_w"]) ** o.get("rise_e", 2), 0, 1))
        else:
            r = o["back_rise"] * np.clip(1 - (np.abs(X - CX) / 13.0) ** 2, 0, 1)
        return _hem(dict(o, back_rise=0), look, X, Y) - r
    if sk["kind"] == "pencil":
        return sk["hem"] - 0.6 * u * u
    if sk["kind"] == "shirt":            # shirttail: lowest at the centre, curving up to the side seams
        return sk["hem"] - sk["curve"] * np.abs(u) ** 2.5
    return sk["hem"] + 1.4 * np.cos(ph) - 0.8 * u * u


def _skirt(o, look):
    sk = o["skirt"]
    top = sk.get("top", 64.0)

    def f(X, Y):
        t, u, hw, ph = skirt_geom(o, look, X, Y)
        pencil = sk["kind"] in ("pencil", "shirt")
        amp = 0.05 + 0.08 * t if pencil else 0.12 + 0.5 * t
        hem = _hem(o, look, X, Y)
        edge = hw if pencil else hw * (1 + 0.025 * np.cos(ph) * t)
        inside = (np.abs(X - CX) < edge) & (Y > top) & (Y < hem)
        if sk.get("split"):              # unbuttoned at the bottom: the tails part in an upside-down V
            inside &= ~(np.abs(X - CX) < (Y - sk["split"]) * 0.5)
        nx = np.clip(0.75 * u + amp * np.sin(ph), -0.97, 0.97)
        ny = (0.02 if pencil else 0.04) + (0.05 if pencil else 0.12) * t
        nz = np.sqrt(np.clip(1 - nx * nx - ny * ny, 0.03, 1))
        return inside, nx, ny * np.ones_like(X), nz
    return f


def _slipper(s):
    """a soft round slipper, a little wider than the foot, low cut"""
    fx, fy = CX + s * 4.9, 150.6

    def f(X, Y):
        dx = X - fx
        u = dx / 3.8; v = (Y - fy) / 3.2
        inside = (np.abs(u) ** 2.2 + np.abs(v) ** 2.2 < 1) & (Y < fy + 2.6) & (Y > 147.6)
        nz = np.sqrt(np.clip(1 - u * u - v * v, 0.05, 1))
        return inside, u, v, nz
    return f


# ------------------------------------------------------------------ garment masks (canvas coords, rest pose)
def _neck_ok(o, x, y):
    """True where the bodice covers this point (below the neckline)"""
    d = abs(x - CX)
    n = o["neck"]
    if n in ("round", "collar"):
        return y > 43.5 or (y > 40.5 and d > 7.5)
    if n == "square":
        return y > 45.5 if d < 7.5 else y > 40.0
    if n == "sweetheart":
        # dips at the centre, two soft curves over the bust
        if d < 1.2:
            return y > 47.0
        return y > 44.0 + 1.2 * np.cos(min(d, 8.5) / 8.5 * np.pi * 0.9) if d < 8.5 else y > 41.0
    if n == "vshirt":                  # open collar: a V to the top button
        return y > 40.5 + max(0.0, 5.5 - d) * 1.25 if d < 5.5 else y > 40.0
    if n == "lowyoke":                 # rounded neck dipping to a little cleavage, gathered below
        return y > 41.0 + 9.5 * max(0.0, 1 - (d / 8.5) ** 2) if d < 8.5 else y > 40.0
    if n == "vopen":                   # shirt unbuttoned to below the bust line
        return y > 40.5 + 12.5 * max(0.0, 1 - (d / 8.0) ** 1.3) if d < 8.0 else y > 40.0
    if n == "scoop":                   # low rounded scoop
        return y > 41.0 + 5.0 * max(0.0, 1 - (d / 8.0) ** 2) if d < 8.0 else y > 40.5
    if n == "yoke":
        return y > 42.0 - 2.5 * min(1.0, max(0.0, d - 3.5) / 3.5)   # small round neck, gathered below
    return True


def _sleeve_ok(o, x, y, part):
    s = o["sleeves"]
    if part.startswith("upperarm"):
        return {"short": y < 54, "cap": y < 48.5, "long": True, "puff": y < 53, "rolled": y < 55, "flutter": y < 50.5}[s]
    if part.startswith("forearm"):
        return s == "long" and y < 81.5
    return False


def _collar(x, y):
    """Peter Pan collar: two rounded flaps meeting at the centre front"""
    d = abs(x - CX)
    return 43.5 <= y and ((d - 3.8) / 4.2) ** 2 + ((y - 43.5) / 3.4) ** 2 < 1 and d > 0.4


def _apron(o, part, x, y):
    d = abs(x - CX)
    if o.get("apron") == "half":
        if part.startswith("torso"):
            return d < 7.5 - (68 - y) * 0.05 and y > 61
        if part.startswith("skirt"):
            return d < 8.5 + (y - 64) * 0.08 and y < 104
    if o.get("apron") == "bib":
        if part.startswith(("torso", "breast")):
            bib = d < 6.0 and y > 46.5
            halter = 37.5 < y <= 47 and abs(d - (6.0 - (47 - y) * 0.42)) < 0.9   # ties behind the neck
            return bib or halter
        if part.startswith("skirt"):
            return d < 10.0 + (y - 64) * 0.12 and y < 106
    return False


# ------------------------------------------------------------------ render
LEGWEAR = {None: "Bare legs", "nylons": "Sheer seamed nylons", "socks": "White ankle socks"}


def render(name, option="A", look=None, o=None, legwear=None, view="front", back=None):
    """June (locked body + face + base underwear) in outfit `name`, option A/B,
    with optional legwear (an add-on layer: "nylons" or "socks").
    view="back": seen from behind (june_back.py); `back` = the back-detail recipe
    (june_back.OUTFIT_BACKS) and the back-view look picks.
    Returns {(x, y): '#rrggbb'} like june_front.render."""
    o = o or spec(name, option)
    if legwear:
        o = dict(o, legwear=legwear)
    BACK = view == "back"
    if BACK:
        import june_back as BK
        import june_pose as JP
        back = dict(back or {})
        bpose = BK.back({}, hair=back.pop("hair", None), body=back.pop("body", None))
        o = dict(o, **back)
        if o["skirt"].get("split"):      # the unbuttoned shirttails part at the front only
            o["skirt"] = {k: v for k, v in o["skirt"].items() if k != "split"}
        cv = JP.build(bpose)
    else:
        cv = J.build(look)
    look = cv.look
    # skirt and shoes are forms of their own, behind the arms and hands
    # (from behind her arms are behind her skirt too: the universal back rule)
    keep_ids = [i for i, (n, _) in enumerate(cv.parts) if n.startswith(("rolls", "locks") if BACK else ("forearm", "hand", "rolls", "locks"))]
    keep = np.isin(cv.owner, keep_ids)
    old = (cv.owner.copy(), cv.local.copy(), cv.normal.copy())
    cv.add("skirt", o["cloth"], _skirt(o, look))
    style, colour = o["shoes"]
    for s in (-1, 1):
        if style == "slippers":
            cv.add(f"shoe{s}", "shoe_" + colour, _slipper(s))
        else:
            cv.add(f"shoe{s}", "shoe_" + colour, J._shoe(dict(look, shoes=style), s))
    cv.owner[keep], cv.local[keep], cv.normal[keep] = old[0][keep], old[1][keep], old[2][keep]
    xs, ys = cv.Xc, cv.Yc
    hys = ys - J.HY
    mods = np.zeros(cv.owner.shape)
    # --- hair texture, exactly as june_front.render (swept hair)
    hair = cv.mask("hair_back", "fringe", "locks", "rolls")
    wave = np.sin((xs - CX) * 0.9 + hys * 0.55) + 0.6 * np.sin(np.hypot(xs - CX, hys - 14) * 1.1)
    mods[hair] += 0.10 * wave[hair]
    ring = hair & (np.abs(np.hypot((xs - CX) / 12.5, (hys - 19) / 13) - 0.78) < 0.07) & (hys < 15) & (wave > -0.4)
    mods[ring] += 0.30
    for s in (-1, 1):
        for ox, oy in ((12.8, 38.0), (12.6, 31.0)):
            r = np.hypot(xs - (CX + s * ox), hys - oy)
            ang = np.arctan2(hys - oy, s * (xs - (CX + s * ox)))
            sp = np.sin(ang * 1 + r * 1.6)
            m = cv.mask("rolls") & (r < 5)
            mods[m] += 0.14 * sp[m]
    fr = cv.mask("fringe")
    if look["hair"] != "swept":
        raise ValueError("outfits are drawn on the locked look (swept hair)")
    sw = fr & (np.abs(((xs - CX) * 0.35 + hys * 0.9) % 3.2 - 1.6) < 0.4)
    mods[sw] -= 0.25
    mods[hair] -= 0.22
    if BACK:                             # the back of her head and her back's light (june_back)
        bpose["extra_mods"](cv, mods)
    # --- skirt folds: crest light / valley shade, turned-under hem, gathers at the waist
    sm = cv.mask("skirt")
    t, u, hw, ph = skirt_geom(o, look, xs, ys)
    pencil = o["skirt"]["kind"] in ("pencil", "shirt")
    top = o["skirt"].get("top", 64.0)
    mods[sm] += (0.06 + (0.04 if pencil else 0.10) * np.cos(ph) * (0.3 + t))[sm]
    hem = _hem(o, look, xs, ys)
    if not pencil:
        mods[sm & (ys > hem - 1.6) & (np.cos(ph) < 0.2)] -= 0.18
        mods[sm & (ys < top + 3)] -= 0.08
    face = cv.mask("face", "neck")
    fn = cv.normal[face]; fn[:, :2] *= 0.45; fn[:, 2] = np.sqrt(1 - (fn[:, :2] ** 2).sum(-1))
    cv.normal[face] = fn
    mods[face] += 0.14
    legs = cv.mask("torso", "thigh-1", "thigh1") & (ys > 70)
    arms = cv.mask("torso", "upperarm-1", "upperarm1") & (ys < 52) & (np.abs(xs - CX) > 7)
    # bust under cloth = one soft drape (standing rule)
    br = cv.mask("breast-1", "breast1")
    n = cv.normal[br]
    n[:, 0] *= 0.6; n[:, 1] = np.where(n[:, 1] < 0, n[:, 1] * 0.3, n[:, 1] * 0.8)
    n[:, 2] = np.sqrt(np.clip(1 - n[:, 0] ** 2 - n[:, 1] ** 2, 0, 1))
    cv.normal[br] = n
    cloth_smooth = [(cv.mask("torso", "breast-1", "breast1") & (ys < 62), 1.8), (sm, 0.7)]
    if o["skirt"]["kind"] == "shirt":     # one piece of cloth: no waist seam where the shirt body starts
        cloth_smooth = [((cv.mask("torso", "breast-1", "breast1") & (ys < 62)) | (sm & (ys < 72)), 1.8), (sm, 0.9)]
    tone, mat = shade(cv, J.RAMPS, mods=mods, ambient=0.10, gamma=1.25,
                      smooth=cloth_smooth + [(legs, 2.0), (arms, 1.6), (cv.mask("face", "neck"), 1.0),
                              (cv.mask(*[f"{p}{q}" for p in ("thigh", "knee", "calf", "foot") for q in (-1, 1)]), 1.8),
                              (cv.mask(*[f"{p}{q}" for p in ("upperarm", "forearm", "hand") for q in (-1, 1)]), 1.5),
                              (cv.mask("torso", "neck") & (ys < 46), 1.6)])
    nk = cv.mask("neck"); tone[nk & (ys < 32 + J.HY)] -= 2
    tone = contact_shadows(cv, tone, [
        (["torso"], ["breast-1", "breast1"], ys > 51.5),
        (["torso"], ["upperarm-1", "upperarm1", "forearm-1", "forearm1", "hand-1", "hand1"], ys > 50),
        (["upperarm-1", "upperarm1"], ["breast-1", "breast1"]),
        (["thigh-1"], ["thigh1"], ys > 92),
        (["breast-1"], ["breast1"], (ys > 49) & (ys < 54)),
        (["face"], ["fringe", "locks"]),
        (["hair_back", "locks"], ["face"]),
        (["neck"], ["face"]),
        (["hair_back"], ["rolls"]),
        (["skirt"], ["forearm-1", "forearm1", "hand-1", "hand1"]),
    ])
    tone = np.maximum(tone, 1)
    img = {}
    for y in range(J.H):
        for x in range(J.W):
            if cv.owner[y, x] >= 0:
                Rm = J.RAMPS[mat[y, x]]
                img[(x, y)] = Rm[min(tone[y, x], len(Rm) - 1)]
    # base underwear: always painted first (standing rule), the outfit goes over it
    paint(cv, tone, img, "under_" + look["under"], BK.under_pieces() if BACK else J._under_pieces(look), seam=True)
    c = o["cloth"]; pr = o.get("print") or (p_stripes if o.get("stripes") else None)
    bod = lambda x, y, p: _neck_ok(o, x, y)
    if BACK:
        _neck_ok_ = lambda o_, x, y: BK.back_neck_ok(o_, x, y)
    else:
        _neck_ok_ = _neck_ok
    sp = o["skirt"].get("split") if not BACK else None
    gap = (lambda x, y: abs(x - CX) < (y - sp) * 0.5) if sp else (lambda x, y: False)   # the parted shirttails
    if BACK and o.get("back_rise"):      # the hem rides up over her seat: no cloth below it
        gap = lambda x, y: y >= float(_hem(o, look, np.array(x), np.array(y)))
    paint(cv, tone, img, c, [("torso", lambda x, y, p: _neck_ok_(o, x, y) and not gap(x, y)),
                             ("breast", bod), ("neck", lambda x, y, p: False),
                             ("upperarm", lambda x, y, p: _sleeve_ok(o, x, y, p)),
                             ("forearm", lambda x, y, p: _sleeve_ok(o, x, y, p)),
                             ("thigh", lambda x, y, p: y < 100 and not gap(x, y)),
                             ("skirt", lambda x, y, p: True)], pattern=pr)
    if o["sleeves"] == "puff":          # a lighter gathered band at the puff's edge
        paint(cv, tone, img, c, [("upperarm", lambda x, y, p: 51.5 < y < 53)], shift=+1)
    if o["sleeves"] == "rolled":        # rolled-up cuffs
        paint(cv, tone, img, c, [("upperarm", lambda x, y, p: 52.5 < y < 55)], shift=+1)
    if o["sleeves"] == "flutter":       # flutter sleeve: light frilled edge
        paint(cv, tone, img, c, [("upperarm", lambda x, y, p: 49 < y < 50.5)], shift_fn=lambda x, y: 2 if x % 2 else 1)
    if o["neck"] in ("vshirt", "vopen") and not BACK:  # collar: lighter lapels along the V
        paint(cv, tone, img, c, [(pp, lambda x, y, p: _neck_ok(o, x, y) and not _neck_ok(o, x, y - 1.6) and y < 48)
                                 for pp in ("torso", "breast")], shift=+2)
    if o.get("lace"):                   # white lace trim along the hem, scalloped
        paint(cv, tone, img, "cl_white", [("skirt", lambda x, y, p: y > float(_hem(o, look, np.array(x), np.array(y))) - (2.2 if int(x) % 3 else 1.2))])
    if o["sleeves"] == "long":          # cuffs
        paint(cv, tone, img, c, [("forearm", lambda x, y, p: 79.5 < y < 81.5)], shift=-1)
    if o.get("apron") and not BACK:
        paint(cv, tone, img, "cl_white", [(pp, lambda x, y, p, pp=pp: _apron(o, pp, x, y)) for pp in ("torso", "breast", "skirt")])
        if o.get("ruffle"):         # ruffled hem on the half apron: a scalloped light band
            paint(cv, tone, img, "cl_white", [("skirt", lambda x, y, p: abs(x - CX) < 8.5 + (y - 64) * 0.08 and 101 < y < 104)],
                  shift_fn=lambda x, y: 1 if x % 3 else -1)
    if o.get("belt"):
        paint(cv, tone, img, o["belt"], [("torso", lambda x, y, p: 61.5 < y < 64.5)], shift=-1 if o["belt"] != c else 0)
    if o["neck"] == "collar" and not BACK:
        paint(cv, tone, img, "cl_white", [("torso", lambda x, y, p: _collar(x, y)), ("breast", lambda x, y, p: _collar(x, y))], shift=+1)
    if o["neck"] == "yoke" and not BACK:        # gathered yoke line with a little ruffle below it
        paint(cv, tone, img, c, [("torso", lambda x, y, p: 47 < y < 48.6), ("breast", lambda x, y, p: 47 < y < 48.6)],
              shift_fn=lambda x, y: 2 if x % 2 else 1)
    if o.get("gloves"):
        paint(cv, tone, img, "cl_white", [("hand", lambda x, y, p: True), ("forearm", lambda x, y, p: y > 78.5)])
    lw = o.get("legwear")
    if lw == "nylons":                   # stockings to mid-thigh; the welt shows only under a short hem
        paint(cv, tone, img, "cl_nylon", [(pp, lambda x, y, p: y > 97.5) for pp in ("thigh", "calf", "foot")])
        paint(cv, tone, img, "cl_nylon", [("thigh", lambda x, y, p: 97.5 < y < 100)], shift=-1)
        for (x, y), col in list(img.items()):     # nylon sheen down the front of each shin
            if col in J.RAMPS["cl_nylon"] and 116 < y < 140 and int(abs(x + 0.5 - CX)) in (5,):
                img[(x, y)] = J.RAMPS["cl_nylon"][min(6, J.RAMPS["cl_nylon"].index(col) + 1)]
    elif lw == "socks":                  # white ankle socks with a turned-down cuff
        paint(cv, tone, img, "cl_white", [("calf", lambda x, y, p: y > 142.5), ("foot", lambda x, y, p: True)], shift=+1)
        paint(cv, tone, img, "cl_white", [("calf", lambda x, y, p: 142.5 < y < 144.5)], shift=+2)
    mt = np.where(cv.owner >= 0, mat, None)
    for (x, y), col in img.items():      # outline colour follows what is painted at the edge
        for k, Rm in J.RAMPS.items():
            if col in Rm and k.startswith(("under_", "cl_")):
                mt[y, x] = k
                break
    img.update(outline(cv, mt, J.LINES))
    # neckline shadow: the cloth edge stands a little off her chest, so the skin
    # row just above it sits one tone darker (keeps the face the brightest skin)
    SK = J.RAMPS["skin"]; cloth_cols = set(J.RAMPS[c]) | set(J.RAMPS["cl_white"])
    for (x, y), col in list(img.items()):
        if col in SK and 36 < y < 50 and img.get((x, y + 1)) in cloth_cols:
            img[(x, y)] = SK[max(1, SK.index(col) - 1)]
    if BACK:
        BK.outfit_paint(cv, tone, img, o, paint)
    if o.get("cleavage") and not BACK:  # bare bust in a low neckline: soft cleft shadow, lit tops
        SKs = J.RAMPS["skin"]
        for (x, y), col in list(img.items()):
            ow = cv.owner[y, x]
            if col in SKs and ow >= 0 and cv.parts[ow][0].startswith("breast") and y > 44:
                d = abs(x + 0.5 - CX)
                t = 2 if d < 1 else (3 if d < 2 else min(6, SKs.index(col) + (1 if y < 48 else 0)))
                img[(x, y)] = SKs[t]
    if BACK:
        bpose["back_details"](cv, img)
        BK.shoe_backs(img, style, colour)
    elif style == "slippers":
        J.face_details(img, look)
        J.collarbones(img)
        slipper_details(img, colour)
    else:
        J.face_details(img, look)
        J.collarbones(img)
        J.shoe_details(img, dict(look, shoes=style, shoe_color=colour))
        if lw and style == "maryjane":   # the strap goes over legwear too (shoe_details only straps bare skin)
            SR = J.RAMPS["shoe_" + colour]; LW = set(J.RAMPS["cl_nylon"]) | set(J.RAMPS["cl_white"])
            for s_ in (-1, 1):
                fx = int(CX + s_ * 4.9) - (1 if s_ < 0 else 0)
                for x in range(fx - 3, fx + 4):
                    if img.get((x, 147)) in LW:
                        img[(x, 147)] = SR[3] if colour != "white" or lw != "socks" else SR[2]
    if BACK:
        BK.outfit_details(img, o)
    else:
        details(img, o)
    changed = True
    while changed:                       # close pinholes (R-PIN)
        changed = False
        for y in range(J.H):
            for x in range(J.W):
                if (x, y) not in img and sum((x + dx, y + dy) in img for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))) >= 3:
                    img[(x, y)] = J.LINES["hair"] if y < 45 else J.LINES["skin"]; changed = True
    changed = True
    while changed:                       # trim lone tips off the hem corners (R-SPECK)
        changed = False
        for q in [q for q in img if sum((q[0] + dx, q[1] + dy) in img for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))) <= 1]:
            del img[q]; changed = True
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):     # the pixel it hung from becomes edge: outline it
                r = (q[0] + dx, q[1] + dy)
                if r in img and img[r] not in J.LINES.values():
                    img[r] = J.LINES[o["cloth"]]
    render.last_cv = cv                  # for the linters (which form owns each pixel)
    return img


def paint(cv, tone, img, material, pieces, seam=False, pattern=None, shift=0, shift_fn=None):
    Rm = J.RAMPS[material]
    for y in range(J.H):
        for x in range(J.W):
            o = cv.owner[y, x]
            if o < 0:
                continue
            name = cv.parts[o][0]
            base = name.rstrip("0123456789").rstrip("-")
            lx, ly = cv.local[y, x]
            if any(base == p and t(lx + 0.0, ly + 0.0, name) for p, t in pieces):
                t = int(min(max(tone[y, x], 1), len(Rm) - 1)) + shift + (shift_fn(x, y) if shift_fn else 0)
                RR = Rm
                if pattern:
                    pv = pattern(x, y)
                    if isinstance(pv, tuple):
                        RR = J.RAMPS[pv[0]]; t += pv[1]
                    else:
                        t += pv
                img[(x, y)] = RR[int(np.clip(t, 1, len(RR) - 1))]
    if seam:
        sk = set(J.RAMPS["skin"])
        for (x, y), c in list(img.items()):
            if c in Rm and any(img.get((x + dx, y + dy)) in sk for dx, dy in ((0, 1), (0, -1))):
                img[(x, y)] = Rm[max(1, Rm.index(c) - 1)]


def slipper_details(img, colour):
    Rm = J.RAMPS["shoe_" + colour]
    for s in (-1, 1):
        fx = int(CX + s * 4.9) - (1 if s < 0 else 0)
        for x in range(fx - 3, fx + 4):          # fluffy pom-pom band across the top: alternating light tones
            for y in range(146, 152):
                if img.get((x, y)) in Rm:
                    img[(x, y)] = Rm[6] if (x + y) % 2 else Rm[5]
                    if img.get((x, y + 1)) in Rm:
                        img[(x, y + 1)] = Rm[5]
                    break
        for x in range(fx - 3, fx + 4):          # sole
            for y in range(158, 140, -1):
                if img.get((x, y)) in Rm:
                    img[(x, y)] = Rm[2]; break


def details(img, o):
    """buttons, bow, pearls: a few hand-placed pixels"""
    W_ = J.RAMPS["cl_white"]; PE = J.RAMPS["cl_pearl"]
    cx = int(CX)
    if o.get("buttons"):
        ys_ = o["buttons"] if isinstance(o["buttons"], tuple) else (49, 54, 59)
        for y in ys_:
            if y >= _hem(o, J.DEFAULT, np.array(float(cx)), np.array(float(y))) - 1:
                continue
            for x in (cx - 1, cx):
                if (x, y) in img:
                    img[(x, y)] = W_[5] if x == cx - 1 else W_[4]
    if o.get("bow"):                     # small bow at the neckline
        c = J.RAMPS[o["cloth"]]
        by = o.get("bow_y", 42)
        for q, t in (((cx - 2, by), 5), ((cx + 1, by), 4), ((cx - 1, by + 1), 2), ((cx, by + 1), 2), ((cx - 2, by + 1), 4), ((cx + 1, by + 1), 3)):
            img[q] = c[t]
    if o.get("pearls"):                  # a single strand resting on the collarbones
        for k in range(-7, 7):
            x = cx + k
            y = int(round(41.6 + 0.045 * (k + 0.5) ** 2))
            if img.get((x, y)) in J.RAMPS["skin"]:
                img[(x, y)] = PE[6] if k % 2 == 0 else PE[3]


def to_image(img):
    return J.to_image(img)


if __name__ == "__main__":
    from PIL import Image
    ims = [to_image(render(n, op)) for n in ORDER for op in ("A", "B")]
    out = Image.new("RGBA", ((J.W + 4) * len(ims) * 3, J.H * 3), (90, 90, 96, 255))
    for i, im in enumerate(ims):
        out.alpha_composite(im.resize((J.W * 3, J.H * 3), Image.NEAREST), (i * (J.W + 4) * 3, 0))
    out.save(sys.argv[1] if len(sys.argv) > 1 else "/tmp/outfits.png")
