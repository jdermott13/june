"""June, front view (facing the player). Canvas 84 x 160, feet on row ~153.

Built with the form renderer from art-pipeline/src/forms.py: smooth 3D-ish
forms, lit from the upper left, quantized onto 1950s colour ramps, outlined in
warm dark brown. Everything a review can change is a parameter in LOOK, so
each lettered option on the review sheet is just a different LOOK.
"""
import os, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.environ.get("PIPELINE_SRC", os.path.join(HERE, "..", "..", "art-pipeline", "src")))
from forms import Canvas, ellipse, capsule, union, shade, contact_shadows, outline, translate  # noqa: E402

W, H = 84, 160
CX = 42.0

# ------------------------------------------------------------------ palette
RAMPS = {
    # fair, warm skin; darkest tone is reserved for contact shadows
    "skin":  ["#5a3030", "#8a5048", "#b27262", "#d29884", "#e9b9a2", "#f6d3bf", "#fde6d8"],
    "blush": ["#b8625e", "#d07a72", "#e2958a", "#efaa9c"],
    # dark brown hair with warm highlights
    "hair":  ["#0e0807", "#180e0b", "#231510", "#311d16", "#42281d", "#573527", "#704634"],
    "iris":  ["#1e242c", "#3e4e5c", "#62788a", "#90a6b4"],
    "lip":   ["#5e1018", "#8c1a26", "#b42634", "#d8505a"],
    "white": ["#c8bcb8", "#eee6e2", "#ffffff"],
}
LINES = {"skin": "#3a2220", "hair": "#0d0706", "blush": "#3a2220"}

# base underwear colour options (review question 4)
UNDER = {
    "white": ["#4c4854", "#77737f", "#a3a0ac", "#c6c4ce", "#e0dee6", "#f1f0f4", "#fbfafd"],
    "blush": ["#5c2a3c", "#8c4660", "#b66482", "#d384a0", "#e8a2b8", "#f4bece", "#fcdae4"],   # v3: more saturated, cooler than her skin
    "ivory": ["#4e4636", "#7a6f58", "#a69a7e", "#c8bc9e", "#e0d6ba", "#efe8d2", "#fbf7ea"],
}
for k, r in UNDER.items():
    RAMPS["under_" + k] = r
    LINES["under_" + k] = "#2e2622"

DRESS = {  # placeholder floral house dress for the in-room preview (outfits get their own review)
    "dress": ["#3a2030", "#6a3a4c", "#a65e72", "#cf8696", "#e8a8b4", "#f4c4cc", "#fbdde2"],
    "apron": ["#4e4a44", "#7c776e", "#aaa49a", "#cdc8be", "#e6e2da", "#f4f1ea", "#fffdf8"],
}
RAMPS.update(DRESS)
SHOES = {  # shoe leather colours (review v5)
    "shoe_red":   ["#3a0c12", "#621420", "#8e1e2c", "#b42c38", "#d0484e", "#e47470", "#f4a49a"],
    "shoe_white": ["#4a4440", "#78706a", "#a49c94", "#c8c0b8", "#e2dcd4", "#f2eee8", "#fdfbf7"],
    "shoe_black": ["#0a090c", "#151318", "#211e26", "#2e2a34", "#403a48", "#5a5264", "#80788a"],
}
RAMPS.update(SHOES)
LINES.update({k: "#1e0e0c" for k in SHOES})
LINES.update({"dress": "#3a1c26", "apron": "#2e2a26"})

# ------------------------------------------------------------------ the look
DEFAULT = dict(
    hair="swept",       # classic | swept | short       (review v1: 1B)
    build="curvier",    # soft | curvier | lighter      (2B)
    eyes="large",       # large | small                 (3A)
    under="blush",      # white | blush | ivory         (4B)
    smile=True,
    shoes="maryjane",   # maryjane | pumps | flats   (worn with outfits, not the base layer)
    shoe_color="white", # red | white | black   (review v5: 1A Mary Janes, 2B white)
)

BUILDS = {
    #            bust  hip   waist  limb  (multipliers on the base measurements)
    "soft":    dict(bust=1.00, hip=1.00, waist=1.00, limb=1.00),
    "curvier": dict(bust=1.20, hip=1.12, waist=1.0, limb=1.08),
    "lighter": dict(bust=0.86, hip=0.90, waist=0.90, limb=0.90),
}

FACE_CY = 20.0
HY = 2          # head sits 2 px lower than v1: shorter neck (review v1 note)
FACE_RX = 10.2


def slices(cx, table, top=None, bottom=None):
    """Torso form: half-width w(y) from [(y, w), ...] (local copy: forms.slices
    only covers rows 0-80, she is 160 tall)."""
    ys = np.array([p[0] for p in table], float); ws = np.array([p[1] for p in table], float)
    grid = np.arange(0, H, 0.25)
    slope_g = np.gradient(np.interp(grid, ys, ws, left=0, right=0), 0.25)

    def f(X, Y):
        w = np.interp(Y, ys, ws, left=0, right=0)
        slope = np.interp(Y, grid, slope_g)
        u = (X - cx) / np.maximum(w, 1e-3)
        inside = (np.abs(u) < 1) & (w > 0)
        if top is not None:
            inside &= Y > top(X)
        if bottom is not None:
            inside &= Y < bottom(X)
        nz = np.sqrt(np.clip(1 - u * u, 0, 1))
        ny = -slope * 0.6 * np.abs(u)
        return inside, u, ny, nz
    return f


# ------------------------------------------------------------------ hair forms
def _hair_back(look):
    """The mass behind her head and neck."""
    short = look["hair"] == "short"
    bottom = 33.0 if short else 40.0
    def f(X, Y):
        dx = X - CX
        dome_ry = 14.5
        u = dx / 13.6; v = (Y - 20.0) / dome_ry
        dome = (u * u + v * v < 1) & (Y < 22)
        hw = 13.6 + 1.4 * np.clip((Y - 26) / 10, 0, 1) + (1.5 if short else 0) * np.clip((Y - 22) / 8, 0, 1)
        body = (np.abs(dx) < hw) & (Y >= 20) & (Y < bottom - 2.5 * (np.abs(dx) / hw) ** 4)
        inside = dome | body
        uu = dx / 15.0; vv = (Y - 22) / 18.0
        nz = np.sqrt(np.clip(1 - uu * uu * 0.85 - vv * vv * 0.4, 0.05, 1))
        return inside, uu, vv * 0.6, nz
    return f


def _rolls(look):
    """Rolled curls at the ends (in front of the shoulders), one per side plus a
    smaller outward flip."""
    sh = look["hair"]
    if sh == "short":
        specs = [(12.6, 31.0, 4.6, 4.0), (8.4, 32.0, 3.4, 3.0)]
    else:
        specs = [(12.8, 38.0, 4.8, 4.4), (8.6, 39.5, 3.6, 3.2), (16.4, 35.0, 3.0, 3.4)]
    shapes = []
    for s in (-1, 1):
        for ox, oy, rx, ry in specs:
            shapes.append(ellipse(CX + s * ox, oy, rx, ry))
    return union(*shapes)


def _side_locks(look):
    """Hair falling past the cheeks down to the rolls."""
    end = 31.0 if look["hair"] == "short" else 37.5
    def f(X, Y):
        dx = np.abs(X - CX)
        inner = 9.2 + 0.9 * np.clip((Y - 22) / 10, 0, 1)      # stays off the cheeks
        outer = 13.8 + 1.6 * np.clip((Y - 24) / 12, 0, 1)
        inside = (dx > inner) & (dx < outer) & (Y > 14) & (Y < end)
        u = (dx - (inner + outer) / 2) / ((outer - inner) / 2) * np.sign(X - CX)
        nz = np.sqrt(np.clip(1 - 0.6 * u * u, 0.05, 1))
        return inside, np.sign(X - CX) * 0.6, np.zeros_like(X), nz
    return f


def _fringe(look):
    """Top of the head and the bangs."""
    sh = look["hair"]
    def f(X, Y):
        dx = X - CX
        u = dx / 13.4; v = (Y - 19.5) / 13.4
        cap = u * u + v * v < 1.0
        if sh == "swept":
            # deep side part on her right (screen left), one big wave swept across
            line = 11.2 + 0.20 * (dx + 10) + 1.2 * np.sin((dx + 10) / 20 * np.pi)
            line = np.where(dx < -6.5, 18.0, line)
        else:
            # short curled bangs: a row of five curls, scalloped lower edge
            k = 4.3
            ph = ((dx + 2.15) / k) % 1.0
            line = 12.0 + 2.6 * np.sin(np.pi * ph) ** 0.7
            line = np.where(np.abs(dx) > 9.0, 17.5, line)        # temples
        inside = cap & (Y < line) & (Y > 4)
        nz = np.sqrt(np.clip(1 - u * u - v * v, 0.05, 1))
        return inside, u, v, nz
    return f


# ------------------------------------------------------------------ body
def build(look=None):
    look = dict(DEFAULT, **(look or {}))
    B = BUILDS[look["build"]]
    cv = Canvas(W, H)
    cv.look = look
    TH = translate(0, HY)
    cv.add("hair_back", "hair", _hair_back(look), T=TH)

    lm = B["limb"]
    # legs (drawn first so the pelvis sits over the tops of the thighs)
    for s in (-1, 1):
        # one smooth leg line from the knee down: knee, calf swell, slim ankle
        cv.add(f"calf{s}", "skin", union(
            capsule(CX + s * 5.4, 112.5, CX + s * 5.5, 123.5, 4.5 * lm, 4.5 * lm),
            capsule(CX + s * 5.5, 123.5, CX + s * 4.4, 146, 4.5 * lm, 2.3)))
        cv.add(f"foot{s}", "skin", ellipse(CX + s * 4.9, 150.2, 3.3, 3.0))
        cv.add(f"thigh{s}", "skin", capsule(CX + s * 7.6 * B["hip"], 86, CX + s * 5.4, 113.5,
                                             8.4 * B["hip"], 4.4 * lm))
    # torso
    hip, wa, bu = B["hip"], B["waist"], B["bust"]
    table = [(36.5, 4.6), (38.5, 8.6), (40.5, 11.6), (42.5, 13.0), (46, 13.5), (51, 13.2 * bu ** 0.3),
             (56, 12.2), (60, 11.2 * wa), (64, 10.8 * wa), (68, 11.6 * wa), (72, 13.4 * hip),
             (76, 15.0 * hip), (80, 16.0 * hip), (84, 16.2 * hip), (88, 15.4 * hip), (92, 13.0 * hip)]
    def top(X):
        d = np.abs(X - CX)
        return 36.5 + 0.055 * np.maximum(0, d - 3.5) ** 2
    def bottom(X):
        d = np.abs(X - CX)
        return 92.5 + np.maximum(0, 2.0 - 0.9 * d)
    delts = [ellipse(CX + s * 12.6, 43.0, 4.2 * lm, 4.8) for s in (-1, 1)]
    cv.add("torso", "skin", union(slices(CX, table, top=top, bottom=bottom), *delts))
    cv.add("neck", "skin", capsule(CX, 27 + HY, CX, 38, 3.7, 3.9), clip=lambda X, Y: Y > 27 + HY)
    # arms hang relaxed, hands resting by the hips
    for s in (-1, 1):
        ax = 13.6 + (hip - 1) * 6
        cv.add(f"upperarm{s}", "skin", capsule(CX + s * 13.4, 45, CX + s * (ax + 1.6), 64, 3.9 * lm, 3.0 * lm),
               clip=lambda X, Y: Y > 43)
        cv.add(f"forearm{s}", "skin", capsule(CX + s * (ax + 1.6), 64, CX + s * (ax + 3.2), 82, 3.0 * lm, 2.2))
        cv.add(f"hand{s}", "skin", ellipse(CX + s * (ax + 3.5), 86.0, 2.5, 3.9))
    for s in (-1, 1):
        cv.add(f"breast{s}", "skin", ellipse(CX + s * 6.0 * bu ** 0.5, 51.5, 6.3 * bu, 5.9 * bu, flat=1.3))
    # head: round soft face, full cheeks, small round chin
    def face(X, Y):
        dy = Y - FACE_CY
        rx = FACE_RX * (1 - 0.20 * np.clip((Y - 22.5) / 8.0, 0, 1) ** 2)
        u = (X - CX) / rx; v = dy / np.where(dy > 0, 10.4, 11.0)
        inside = u * u + v * v < 1
        nz = np.sqrt(np.clip(1 - u * u - v * v, 0, 1))
        return inside, u, v, nz
    cv.add("face", "skin", face, T=TH)
    cv.add("locks", "hair", _side_locks(look), T=TH)
    cv.add("rolls", "hair", _rolls(look), T=TH)
    cv.add("fringe", "hair", _fringe(look), T=TH)
    return cv


# ------------------------------------------------------------------ garments
def _under_pieces(look):
    """1950s soft bra (full cups, no bullet shape) and high-waisted briefs.
    Rest-pose rules in pixel coordinates; base layer, always on."""
    bu = BUILDS[look["build"]]["bust"]
    bx = 6.0 * bu ** 0.5; rx, ry = 6.3 * bu, 5.9 * bu

    def strap(x, y):
        # 2 px wide from the cup tops up over the shoulders
        sx = CX + (1 if x > CX else -1) * (bx + 2.4 + (45.5 - y) * 0.14)
        return abs(x - sx) < 1.0 and 37.0 < y < 51.0

    def cup(x, y, part):
        if strap(x, y):
            return True
        s = 1 if x > CX else -1
        u = (x - (CX + s * bx)) / rx; v = (y - 51.5) / ry
        return v > -0.42 - 0.18 * (s * u)          # neckline rises toward the strap side

    def torso_bits(x, y, part):
        d = abs(x - CX)
        band = 55.8 < y < 59.6 and d < 13.5
        gore = d < 1.6 and 48.5 < y < 59.6
        briefs = y > 67.5 and y < 95.0 - 0.62 * max(0.0, d - 2.0)
        return band or gore or strap(x, y) or briefs

    def thigh_bit(x, y, part):
        d = abs(x - CX)
        return y < 95.0 - 0.62 * max(0.0, d - 2.0)     # leg opening rises toward the hip

    return [("torso", torso_bits), ("breast", cup), ("thigh", thigh_bit)]


def _dress_pieces():
    def bodice(x, y, part):
        d = abs(x - CX)
        return y > 43.5 + 0.0 * d or (y > 40.5 and d > 7.5)  # rounded neckline
    def sleeve(x, y, part):
        return y < 54
    def apron(x, y, part):
        return abs(x - CX) < 7.5 - (68 - y) * 0.05 and y > 61
    return bodice, sleeve, apron


def _shoe(look, s):
    """A shoe over the foot, a touch bigger than it. The vamp line sets the style:
    pumps dip toward the toe, Mary Janes are round and closed with a strap
    (painted later), flats sit low with a tiny bow."""
    fx, fy = CX + s * 4.9, 150.5
    style = look["shoes"]
    def f(X, Y):
        dx = X - fx
        u = dx / 3.45; v = (Y - fy) / 3.1
        inside = (np.abs(u) ** 2.6 + np.abs(v) ** 2.6 < 1) & (Y < fy + 2.6)   # boxy toe, flat sole
        if style == "pumps":
            top = 147.8 + 1.8 * np.clip(1 - np.abs(dx) / 2.4, 0, 1)   # sweetheart vamp shows the instep
        elif style == "flats":
            top = 149.9 + 0.0 * dx
        else:
            top = 149.2 + 0.0 * dx
        inside &= Y > top
        nz = np.sqrt(np.clip(1 - u * u - v * v, 0.05, 1))
        return inside, u, v, nz
    return f


SKIRT_TOP, SKIRT_HEM, FOLDS = 64.0, 112.0, 3.5     # FOLDS: fold waves across the front half


def skirt_geom(look, X, Y):
    """t: 0 at the waist .. 1 at the hem; u: -1..1 across the skirt; phase of the folds."""
    hip = BUILDS[look["build"]]["hip"]
    t = np.clip((Y - SKIRT_TOP) / (SKIRT_HEM - SKIRT_TOP), 0, 1)
    hw = 11.5 * hip + t * 9.5 + 3 * t * t
    u = (X - CX) / np.maximum(hw, 1)
    ph = np.pi * FOLDS * u
    return t, u, hw, ph


def _skirt(look):
    """A gathered skirt: a flared cone with soft folds that start small at the
    waist and open toward the hem; the hem rises and falls with the folds."""
    def f(X, Y):
        t, u, hw, ph = skirt_geom(look, X, Y)
        amp = 0.12 + 0.5 * t                                   # folds deepen toward the hem
        hem = SKIRT_HEM + 1.4 * np.cos(ph) - 0.8 * u * u      # crests hang lower, sides lift
        edge = hw * (1 + 0.025 * np.cos(ph * 1.0) * t)
        inside = (np.abs(X - CX) < edge) & (Y > SKIRT_TOP) & (Y < hem)
        nx = np.clip(0.75 * u + amp * np.sin(ph), -0.97, 0.97)
        ny = 0.04 + 0.12 * t                                   # the flare faces a little downward
        nz = np.sqrt(np.clip(1 - nx * nx - ny * ny, 0.03, 1))
        return inside, nx, ny * np.ones_like(X), nz
    return f


# ------------------------------------------------------------------ render
def render(cv, dress=False):
    look = cv.look
    if dress:
        # the skirt is a form of its own, behind the arms and hands
        keep_ids = [i for i, (n, _) in enumerate(cv.parts) if n.startswith(("forearm", "hand", "rolls", "locks"))]
        keep = np.isin(cv.owner, keep_ids)
        old = (cv.owner.copy(), cv.local.copy(), cv.normal.copy())
        cv.add("skirt", "dress", _skirt(look))
        for s in (-1, 1):
            cv.add(f"shoe{s}", "shoe_" + look["shoe_color"], _shoe(look, s))
        cv.owner[keep], cv.local[keep], cv.normal[keep] = old[0][keep], old[1][keep], old[2][keep]
    xs, ys = cv.Xc, cv.Yc
    hys = ys - HY                          # head-local rows for the hair texture
    mods = np.zeros(cv.owner.shape)
    hair = cv.mask("hair_back", "fringe", "locks", "rolls")
    # hair: curl texture (spirals in the rolls, waves elsewhere) and a broken sheen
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
    # curled bangs: dark gaps between the curls, a lit arc on each curl
    fr = cv.mask("fringe")
    ph = ((xs - CX + 2.15) / 4.3) % 1.0
    if look["hair"] != "swept":
        bang = fr & (hys > 9.5) & (np.abs(xs - CX) < 9.5)
        mods[bang & ((ph < 0.16) | (ph > 0.9))] -= 0.35
        arc = bang & (np.abs(ph - 0.42) < 0.17) & (hys < 12.8)
        mods[arc] += 0.22
    else:
        sw = fr & (np.abs(((xs - CX) * 0.35 + hys * 0.9) % 3.2 - 1.6) < 0.4)
        mods[sw] -= 0.25
    mods[hair] -= 0.22
    if dress:
        sm = cv.mask("skirt")
        t, u, hw, ph = skirt_geom(look, xs, ys)
        mods[sm] += (0.06 + 0.10 * np.cos(ph) * (0.3 + t))[sm]          # crest light / valley shade
        hem = SKIRT_HEM + 1.4 * np.cos(ph) - 0.8 * u * u
        mods[sm & (ys > hem - 1.6) & (np.cos(ph) < 0.2)] -= 0.18       # turned-under hem in the valleys
        mods[sm & (ys < SKIRT_TOP + 3)] -= 0.08                       # gathers under the waistband
    face = cv.mask("face", "neck")
    fn = cv.normal[face]; fn[:, :2] *= 0.45; fn[:, 2] = np.sqrt(1 - (fn[:, :2] ** 2).sum(-1))
    cv.normal[face] = fn
    mods[face] += 0.14
    legs = cv.mask("torso", "thigh-1", "thigh1") & (ys > 70)
    arms = cv.mask("torso", "upperarm-1", "upperarm1") & (ys < 52) & (np.abs(xs - CX) > 7)
    if dress:
        # under cloth the bust is one soft drape, not two spheres: flatten the
        # breast normals toward the chest and let the light blend across them
        br = cv.mask("breast-1", "breast1")
        n = cv.normal[br]
        n[:, 0] *= 0.6; n[:, 1] = np.where(n[:, 1] < 0, n[:, 1] * 0.3, n[:, 1] * 0.8)
        n[:, 2] = np.sqrt(np.clip(1 - n[:, 0] ** 2 - n[:, 1] ** 2, 0, 1))
        cv.normal[br] = n
    cloth_smooth = [(cv.mask("torso", "breast-1", "breast1") & (ys < 62), 1.8), (cv.mask("skirt"), 0.7)] if dress else []
    tone, mat = shade(cv, RAMPS, mods=mods, ambient=0.10, gamma=1.25,
                      smooth=cloth_smooth + [(legs, 2.0), (arms, 1.6), (cv.mask("face", "neck"), 1.0),
                              (cv.mask(*[f"{p}{q}" for p in ("thigh", "knee", "calf", "foot") for q in (-1, 1)]), 1.8),
                              (cv.mask(*[f"{p}{q}" for p in ("upperarm", "forearm", "hand") for q in (-1, 1)]), 1.5),
                              (cv.mask("torso", "neck") & (ys < 46), 1.6)])
    nk = cv.mask("neck"); tone[nk & (ys < 32 + HY)] -= 2
    tone = contact_shadows(cv, tone, [
        (["torso"], ["breast-1", "breast1"], (ys > 51.5) if dress else True),   # cloth drapes over the top of the bust
        (["torso"], ["upperarm-1", "upperarm1", "forearm-1", "forearm1", "hand-1", "hand1"], ys > 50),
        (["upperarm-1", "upperarm1"], ["breast-1", "breast1"]),
        (["thigh-1"], ["thigh1"], ys > 92),
        (["breast-1"], ["breast1"], (ys > 49) & (ys < 54) if dress else True),
        (["face"], ["fringe", "locks"]),
        (["hair_back", "locks"], ["face"]),
        (["neck"], ["face"]),
        (["hair_back"], ["rolls"]),
    ])
    tone = np.maximum(tone, 1)
    img = {}
    for y in range(H):
        for x in range(W):
            if cv.owner[y, x] >= 0:
                R = RAMPS[mat[y, x]]
                img[(x, y)] = R[min(tone[y, x], len(R) - 1)]
    # base underwear: always painted
    under = "under_" + look["under"]
    paint(cv, tone, img, under, _under_pieces(look), seam=True)
    if dress:
        bodice, sleeve, apron = _dress_pieces()
        paint(cv, tone, img, "dress", [("torso", bodice), ("breast", lambda x, y, p: True),
                                        ("upperarm", sleeve), ("thigh", lambda x, y, p: y < 100),
                                        ("skirt", lambda x, y, p: True)],
              pattern=_floral)
        paint(cv, tone, img, "apron", [("torso", apron), ("skirt", lambda x, y, p: abs(x - CX) < 8.5 + (y - 64) * 0.08 and y < 104)])
        paint(cv, tone, img, "dress", [("torso", lambda x, y, p: 61.5 < y < 64.5)])   # waistband over the apron ties
    mt = np.where(cv.owner >= 0, mat, None)
    for (x, y), c in img.items():          # outline colour follows what is painted at the edge
        for k, R in RAMPS.items():
            if c in R and k.startswith(("under_", "dress", "apron")):
                mt[y, x] = k
    img.update(outline(cv, mt, LINES))
    face_details(img, look)
    collarbones(img)
    if dress:
        shoe_details(img, look)
    changed = True
    while changed:                         # close pinholes until none are left (R-PIN)
        changed = False
        for y in range(H):
            for x in range(W):
                if (x, y) not in img and sum((x + dx, y + dy) in img for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))) >= 3:
                    img[(x, y)] = LINES["hair"] if y < 45 else LINES["skin"]; changed = True
    return img


def _floral(x, y):
    """a small regular print: light dots on a half-drop grid (reads as tiny
    flowers at game size without turning into noise on the folds)"""
    i, j = int(x), int(y)
    if j % 5 == 0 and (i + 3 * ((j // 5) % 2)) % 6 == 0:
        return 2
    return 0


def paint(cv, tone, img, material, pieces, seam=False, pattern=None):
    R = RAMPS[material]
    for y in range(H):
        for x in range(W):
            o = cv.owner[y, x]
            if o < 0:
                continue
            name = cv.parts[o][0]
            base = name.rstrip("0123456789").rstrip("-")
            lx, ly = cv.local[y, x]
            if any(base == p and t(lx + 0.0, ly + 0.0, name) for p, t in pieces):
                t = int(min(max(tone[y, x], 1), len(R) - 1))
                if pattern:
                    t = int(np.clip(t + pattern(x, y), 1, len(R) - 1))
                img[(x, y)] = R[t]
    if seam:
        # a darker stitch line where cloth meets bare skin, so the edge reads
        sk = set(RAMPS["skin"])
        for (x, y), c in list(img.items()):
            if c in R:
                if any(img.get((x + dx, y + dy)) in sk for dx, dy in ((0, 1), (0, -1))):
                    img[(x, y)] = R[max(1, R.index(c) - 1)]


def shoe_details(img, look):
    R = RAMPS["shoe_" + look["shoe_color"]]
    for s in (-1, 1):
        fx = int(CX + s * 4.9) - (1 if s < 0 else 0)
        if look["shoes"] == "maryjane":
            sk = RAMPS["skin"]
            for x in range(fx - 3, fx + 4):                    # strap across the instep (bare skin only)
                if img.get((x, 147)) in sk:
                    img[(x, 147)] = R[3]
            img[(fx + 2 * s, 147)] = R[5] if img.get((fx + 2 * s, 147)) in R else img.get((fx + 2 * s, 147))   # buckle glint
        elif look["shoes"] == "flats":
            img[(fx, 149)] = R[5]; img[(fx - 1, 149)] = R[3]; img[(fx + 1, 149)] = R[3]   # little bow
        for x in range(fx - 3, fx + 4):                         # darker sole along the bottom
            for y in range(158, 140, -1):
                if img.get((x, y)) in R:
                    img[(x, y)] = R[1]; break
        # patent gloss on the toe
        q = (fx - 1, 151)
        if img.get(q) in R:
            img[q] = R[6]


def collarbones(img):
    """Two broken collarbone lines (lit edge over a soft shadow) and a small
    notch at the base of the neck, instead of a ring of shadow around it.
    Only on bare skin, so any neckline hides them."""
    sk = RAMPS["skin"]
    def shift(q, d):
        c = img.get(q)
        if c in sk:
            img[q] = sk[int(np.clip(sk.index(c) + d, 1, len(sk) - 1))]
    # the hair rolls cover her shoulders, so only the inner ends show
    for s in (-1, 1):
        for a in (3, 4, 5, 6, 8, 9):                     # gap at 7 keeps it from reading as one band
            x = int(CX) + (a if s > 0 else -a - 1)
            yb = int(round(41.4 - (a - 3) * 0.3))        # rises gently toward the shoulder
            shift((x, yb), +1)
            shift((x, yb + 1), -2 if a in (4, 5) else -1)
    shift((int(CX) - 1, 39), -1); shift((int(CX), 39), -1)     # notch at the base of the neck


def face_details(img, look):
    hr, ir, lp, wh, sk, bl = (RAMPS[k] for k in ("hair", "iris", "lip", "white", "skin", "blush"))
    cx = int(CX)                     # face centre column is between 41 and 42
    large = look["eyes"] == "large"
    ey = 20 + HY                     # top row of the open eye
    for s in (-1, 1):
        o = s                        # outer direction
        e = cx + 4 if s > 0 else cx - 5          # pupil column (eyes mirror across x = 41.5)
        cols = [e - 2 * o, e - o, e, e + o, e + 2 * o]
        # upper lash line, thicker at the outer end, flicking up into a wing
        if not large:
            cols = cols[1:]                          # 4 wide: starts a pixel in from the nose side
        for c in cols:
            img[(c, ey - 1)] = hr[0]
        img[(cols[-1] + o, ey - 2)] = hr[0]          # winged liner flick
        # iris shading is the same in both eyes (light from the upper left)
        img[(cols[0], ey)] = wh[1]; img[(cols[-1], ey)] = wh[1]
        img[(e - 1, ey)] = wh[2]                     # catchlight
        img[(e, ey)] = ir[0]; img[(e + 1, ey)] = ir[1]
        if large:
            # 5 wide, 3 rows: a round blue-grey iris with whites either side
            img[(cols[0], ey + 1)] = wh[0]; img[(cols[-1], ey + 1)] = wh[0]
            img[(e - 1, ey + 1)] = ir[1]; img[(e, ey + 1)] = ir[2]; img[(e + 1, ey + 1)] = ir[2]
            img[(e - 1, ey + 2)] = ir[2]; img[(e, ey + 2)] = ir[3]; img[(e + 1, ey + 2)] = ir[3]
        else:
            # 4 wide, 2 rows: a narrower, more grown-up eye
            img[(e - 1, ey + 1)] = ir[1]; img[(e, ey + 1)] = ir[2]; img[(e + 1, ey + 1)] = ir[3]
            img[(cols[-1], ey + 1)] = wh[0]
            img[(e - 2 * o, ey)] = sk[5]
        # brows: soft arch, outer end lower
        bcols = [e - o, e, e + o, e + 2 * o, e + 3 * o]   # soft arch, outer end lower
        for i, c in enumerate(bcols):
            yb = ey - 4 if i == len(bcols) - 1 else ey - 5
            img[(c, yb)] = hr[5] if i in (0, 4) else hr[4]
        # blush on the full cheeks
        for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1)):
            q = (e + o + dx, ey + 4 + dy)      # 1 px higher: cheeks lift in her smile (expressions v2, 11A)
            if img.get(q) in sk:
                img[q] = bl[1] if (dx, dy) == (0, 0) else bl[2]
    # nose: small shadow on the right of the tip
    img[(cx, 24 + HY)] = sk[3]; img[(cx + 1, 25 + HY)] = sk[2]
    # red lips, 5 wide; corners turn up when she smiles
    my = 27 + HY
    for c in range(cx - 2, cx + 3):
        img[(c, my)] = lp[1]
    img[(cx - 1, my + 1)] = lp[2]; img[(cx, my + 1)] = lp[3]; img[(cx + 1, my + 1)] = lp[2]
    img[(cx - 1, my)] = lp[2]
    if look.get("smile", True):
        img[(cx - 3, my - 1)] = lp[0]; img[(cx + 3, my - 1)] = lp[0]
    else:
        img[(cx - 3, my)] = lp[0]; img[(cx + 3, my)] = lp[0]
    # navel (only on bare skin)
    for q, t in (((cx, 66), 2), ((cx, 67), 3)):
        if img.get(q) in sk:
            img[q] = sk[t]


def to_image(img, w=W, h=H):
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    px = im.load()
    for (x, y), c in img.items():
        if 0 <= x < w and 0 <= y < h:
            c = c.lstrip("#")
            px[x, y] = (int(c[0:2], 16), int(c[2:4], 16), int(c[4:6], 16), 255)
    return im


if __name__ == "__main__":
    cv = build()
    im = to_image(render(cv))
    big = im.resize((W * 5, H * 5), Image.NEAREST)
    bg = Image.new("RGBA", big.size, (90, 90, 96, 255)); bg.alpha_composite(big)
    cv2 = build()
    im2 = to_image(render(cv2, dress=True)).resize((W * 5, H * 5), Image.NEAREST)
    bg2 = Image.new("RGBA", big.size, (90, 90, 96, 255)); bg2.alpha_composite(im2)
    out = Image.new("RGBA", (W * 10 + 20, H * 5), (40, 40, 44, 255))
    out.alpha_composite(bg, (0, 0)); out.alpha_composite(bg2, (W * 5 + 20, 0))
    out.save(sys.argv[1] if len(sys.argv) > 1 else "/tmp/june.png")
