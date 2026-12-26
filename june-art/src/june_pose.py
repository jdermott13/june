"""June's front-view rig: the locked body, posed.

The locked sprite (june_front.build) is made of rest-pose forms. A pose moves
those same forms with bone transforms (rotate about a joint, foreshorten along
the bone, shift), so her proportions, shading and the paper-doll layers stay the
ones that were approved: underwear (and later outfits) is painted in each
form's rest coordinates and follows the limb wherever it goes.

The head only ever shifts by whole pixels, never rotates, so the locked face and
every locked expression are drawn pixel for pixel.

A pose is a dict (see POSES in poses_june.py):
  root   (dx, dy)  whole figure shift, whole px
  body   (dx, dy)  torso + head + arms shift on top of root (sitting drops it)
  head   (dx, dy)  head shift on top of body
  torso_k          squash the torso toward the shoulders (lying seen from the foot of the bed)
  arm    {s: (upper, fore, hand, fore_k, upper_k)}   s = -1 screen-left, 1 screen-right
                   angles in degrees, positive swings the limb IN toward her middle;
                   fore/hand are relative to the parent; *_k foreshortens along the bone
  leg    {s: (thigh, shin, foot, thigh_k, shin_k, foot_k)}   same convention; foot_k > 1 lifts the heel
  front_arms       sides whose arm is drawn over her chest/lap instead of behind
  knees            True: round knee caps on foreshortened thighs (sitting)
  face             expression name (june_face) or a recipe dict
  props(cv, P)     adds prop forms (pot, hoop, blanket...); drawn last unless named in BEHIND
  light            light direction override (used by the lying pose before it is turned)
  turn             "ccw": the finished sprite is turned 90 degrees (lying along the bed)
"""
import os, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.environ.get("PIPELINE_SRC", os.path.join(HERE, "..", "..", "art-pipeline", "src")))
import june_front as J  # noqa: E402
import june_face as F  # noqa: E402
from scipy.ndimage import gaussian_filter1d  # noqa: E402
from forms import (Canvas, ellipse, capsule, union, shade, contact_shadows, outline,  # noqa: E402
                   translate, rot_about, compose, apply, IDENTITY, LIGHT)

CX, HY = J.CX, J.HY
W, H = J.W, J.H

PROPS = {   # prop colour ramps
    "wood":    ["#2a160c", "#4a2a16", "#6e4022", "#8e5a32", "#ae7846", "#c8965e", "#e0b47c"],
    "steel":   ["#1c2026", "#363c46", "#58606c", "#7c8592", "#a2abb6", "#c8ced6", "#eef1f4"],
    "pot":     ["#1a2a2c", "#284448", "#3c6468", "#56888a", "#78aaa8", "#a2cac4", "#d0e8e2"],
    "linen":   ["#4e4a44", "#7c776e", "#aaa49a", "#cdc8be", "#e6e2da", "#f4f1ea", "#fffdf8"],
    "thread":  ["#3a0c1a", "#6a1830", "#9a2a48", "#c44462", "#de6c82", "#f09aa8", "#fcc8d0"],
    "yarn":    ["#203018", "#34502a", "#4c7240", "#68925a", "#8ab27a", "#b0d0a0", "#d8ecc8"],
    "pillow":  ["#4c4854", "#77737f", "#a3a0ac", "#c6c4ce", "#e0dee6", "#f1f0f4", "#fbfafd"],
    "stew":    ["#3a1408", "#5a2210", "#7a341a", "#984a26", "#b46436", "#c8804c", "#dca068"],
    "batter":  ["#5a4a24", "#8a7436", "#b89c4e", "#d4b86a", "#e8d08a", "#f4e4ae", "#fcf4d4"],
    "blanket": ["#2a1c3c", "#423060", "#5c4884", "#7864a2", "#9884bc", "#b8a8d4", "#dad0ea"],
}
RAMPS = dict(J.RAMPS, **PROPS)
LINES = dict(J.LINES, **{k: "#1e1414" for k in PROPS})

LM = J.BUILDS[J.DEFAULT["build"]]["limb"]
HIPM = J.BUILDS[J.DEFAULT["build"]]["hip"]
AX = 13.6 + (HIPM - 1) * 6

HEAD_PARTS = {"face", "fringe", "locks", "rolls", "hair_back"}


def joints(s):
    """rest-pose joint positions of one side"""
    return dict(sh=(CX + s * 13.4, 45.0), el=(CX + s * (AX + 1.6), 64.0), wr=(CX + s * (AX + 3.2), 82.0),
                hip=(CX + s * 7.6 * HIPM, 86.0), kn=(CX + s * 5.4, 113.0), an=(CX + s * 4.4, 146.0))


def along(px, py, k, kx=1.0):
    """scale about (px, py): k along y (the bone, which hangs down at rest), kx across"""
    if k == 1 and kx == 1:
        return IDENTITY
    return (kx, 0.0, 0.0, k, px - kx * px, py - k * py)


def bone(rest, world, deg, k=1.0, kx=1.0):
    """place a rest-pose bone whose pivot is `rest` with its pivot at `world`,
    turned by `deg` (clockwise positive) and foreshortened by k"""
    T = compose(rot_about(rest[0], rest[1], deg), along(rest[0], rest[1], k, kx))
    p = apply(T, *rest)
    return compose(translate(world[0] - p[0], world[1] - p[1]), T)


class Rig:
    def __init__(self, pose):
        self.pose = pose
        rx, ry = pose.get("root", (0, 0))
        bx, by = pose.get("body", (0, 0))
        hx, hy = pose.get("head", (0, 0))
        self.root = (rx, ry)
        self.body_off = (rx + bx, ry + by)
        self.head_off = (rx + bx + hx, ry + by + hy)
        tk = pose.get("torso_k", 1.0)
        self.T_body = compose(translate(*self.body_off), along(CX, 45.0, tk)) if tk != 1 else translate(*self.body_off)
        self.T_head = translate(*self.head_off)
        self.T = {}
        for s in (-1, 1):
            j = joints(s)
            up, fo, ha, fk, uk = (tuple(pose.get("arm", {}).get(s, ())) + (0, 0, 0, 1.0, 1.0)[len(pose.get("arm", {}).get(s, ())):])
            sh_w = apply(self.T_body, *j["sh"])
            Tu = bone(j["sh"], sh_w, s * up, uk)
            el_w = apply(Tu, *j["el"])
            Tf = bone(j["el"], el_w, s * (up + fo), fk)
            wr_w = apply(Tf, *j["wr"])
            Th = bone(j["wr"], wr_w, s * (up + fo + ha), min(1.0, 0.5 + fk / 2))
            lg = tuple(pose.get("leg", {}).get(s, ()))
            th, sn, ft, tk_, sk, fk_ = lg + (0, 0, 0, 1.0, 1.0, pose.get("foot_k", 1.0))[len(lg):]
            hip_w = apply(translate(*self.body_off), *j["hip"])
            Tt = bone(j["hip"], hip_w, s * th, tk_)
            kn_w = apply(Tt, *j["kn"])
            Ts = bone(j["kn"], kn_w, s * (th + sn), sk)
            an_w = apply(Ts, *j["an"])
            Tfo = bone(j["an"], an_w, s * (th + sn + ft), fk_)
            self.T.update({f"upperarm{s}": Tu, f"forearm{s}": Tf, f"hand{s}": Th,
                           f"thigh{s}": Tt, f"calf{s}": Ts, f"foot{s}": Tfo})
            self.T[f"knee_at{s}"] = kn_w
            self.T[f"wrist_at{s}"] = wr_w
            self.T[f"elbow_at{s}"] = el_w


def build(pose, w=W, h=H):
    """the locked forms (june_front.build), each placed by its bone"""
    look = dict(J.DEFAULT)
    B = J.BUILDS[look["build"]]
    rig = Rig(pose)
    cv = Canvas(w, h)
    cv.look = look
    cv.rig = rig
    TH = compose(rig.T_head, translate(0, HY))
    tb = rig.T_body
    behind = pose.get("behind", ())
    if pose.get("props") and behind:
        pose["props"](cv, rig, only=behind)
    lm = B["limb"]
    layer = {q: "mid" for q in (-1, 1)}
    layer.update({q: "front" for q in pose.get("front_arms", ())})
    layer.update(pose.get("arm_layer", {}))

    def arm(s, upper=True, lower=True):
        ax = AX
        if upper:
            cv.add(f"upperarm{s}", "skin", capsule(CX + s * 13.4, 45, CX + s * (ax + 1.6), 64, 3.9 * lm, 3.0 * lm),
                   clip=lambda X, Y: Y > 43, T=rig.T[f"upperarm{s}"])
        if lower:
            cv.add(f"forearm{s}", "skin", capsule(CX + s * (ax + 1.6), 64, CX + s * (ax + 3.2), 82, 3.0 * lm, 2.2),
                   T=rig.T[f"forearm{s}"])
            cv.add(f"hand{s}", "skin", ellipse(CX + s * (ax + 3.5), 86.0, 2.5, 3.9), T=rig.T[f"hand{s}"])

    def arms(where):
        # a layer name may be split as "upper/lower", e.g. "mid/back": upper arm at the side, forearm behind her
        for q in pose.get("front_order", (-1, 1)):
            up_l, _, lo_l = layer[q].partition("/")
            lo_l = lo_l or up_l
            if up_l == where or lo_l == where:
                arm(q, upper=up_l == where, lower=lo_l == where)

    arms("behind_head")
    hs = pose.get("hair_fall")      # (sx, from_row): hair below the row drifts sideways (lying on her side)
    TH_hair = compose(TH, (1.0, hs[0], 0.0, 1.0, -hs[0] * hs[1], 0.0)) if hs else TH
    cv.add("hair_back", "hair", J._hair_back(look), T=TH_hair)
    front_legs = pose.get("front_legs", False)

    def leg_parts(s, calf=True, thigh=True):
        if calf:
            cv.add(f"calf{s}", "skin", union(
                capsule(CX + s * 5.4, 112.5, CX + s * 5.5, 123.5, 4.5 * lm, 4.5 * lm),
                capsule(CX + s * 5.5, 123.5, CX + s * 4.4, 146, 4.5 * lm, 2.3)), T=rig.T[f"calf{s}"])
            cv.add(f"foot{s}", "skin", ellipse(CX + s * 4.9, 150.2, 3.3, 3.0), T=rig.T[f"foot{s}"])
        if thigh:
            cv.add(f"thigh{s}", "skin", capsule(CX + s * 7.6 * B["hip"], 86, CX + s * 5.4, 113.5,
                                                 8.4 * B["hip"], 4.4 * lm), T=rig.T[f"thigh{s}"])
            if pose.get("knees"):
                kx, ky = rig.T[f"knee_at{s}"]
                cv.add(f"knee{s}", "skin", ellipse(kx - s * 0.6, ky - 1.2, 5.2 * lm, 4.6, flat=1.4))

    def legs():
        order = pose.get("thigh_order", (-1, 1))
        if pose.get("cross"):
            # crossed legs: the whole crossing leg (shin included) lies over the other one
            for s in order:
                leg_parts(s)
            return
        for s in order:
            leg_parts(s, thigh=False)
        for s in order:
            leg_parts(s, calf=False)

    if pose.get("no_legs"):        # under the covers
        legs = lambda: None
    if not front_legs:
        legs()
    arms("back")
    hip, wa, bu = B["hip"], B["waist"], B["bust"]
    table = [(36.5, 4.6), (38.5, 8.6), (40.5, 11.6), (42.5, 13.0), (46, 13.5), (51, 13.2 * bu ** 0.3),
             (56, 12.2), (60, 11.2 * wa), (64, 10.8 * wa), (68, 11.6 * wa), (72, 13.4 * hip),
             (76, 15.0 * hip), (80, 16.0 * hip), (84, 16.2 * hip), (88, 15.4 * hip), (92, 13.0 * hip)]
    top = lambda X: 36.5 + 0.055 * np.maximum(0, np.abs(X - CX) - 3.5) ** 2
    bottom = lambda X: 92.5 + np.maximum(0, 2.0 - 0.9 * np.abs(X - CX))
    delts = [ellipse(CX + s * 12.6, 43.0, 4.2 * lm, 4.8) for s in (-1, 1)]
    cv.add("torso", "skin", union(J.slices(CX, table, top=top, bottom=bottom), *delts), T=tb)
    if pose.get("body_forms"):      # back view: her seat's two round cheeks (june_back.py)
        pose["body_forms"](cv, rig, tb)
    if front_legs:
        legs()
    if pose.get("torso_k", 1.0) != 1.0:
        # torso foreshortened (lying, seen from the foot of the bed): the neck stays
        # with the head at full length and reaches down to the shortened shoulders,
        # so no gap opens under the chin
        cv.add("neck", "skin", capsule(CX, 27 + HY, CX, 41, 3.7, 3.9), clip=lambda X, Y: Y > 27 + HY,
               T=translate(*rig.head_off))
    else:
        cv.add("neck", "skin", capsule(CX, 27 + HY, CX, 38, 3.7, 3.9), clip=lambda X, Y: Y > 27 + HY,
               T=translate(*rig.head_off) if rig.head_off != rig.body_off else tb)
    arms("mid")
    for s in (-1, 1):
        if not pose.get("back"):
            cv.add(f"breast{s}", "skin", ellipse(CX + s * 6.0 * bu ** 0.5, 51.5, 6.3 * bu, 5.9 * bu, flat=1.3), T=tb)
    if pose.get("props_mid"):  # noqa
        pose["props_mid"](cv, rig)
    arms("front")

    def face(X, Y):
        dy = Y - J.FACE_CY
        rx = J.FACE_RX * (1 - 0.20 * np.clip((Y - 22.5) / 8.0, 0, 1) ** 2)
        u = (X - CX) / rx; v = dy / np.where(dy > 0, 10.4, 11.0)
        inside = u * u + v * v < 1
        nz = np.sqrt(np.clip(1 - u * u - v * v, 0, 1))
        return inside, u, v, nz
    cv.add("face", "skin", face, T=TH)
    cv.add("locks", "hair", J._side_locks(look), T=TH_hair)
    cv.add("rolls", "hair", J._rolls(look), T=TH_hair)
    if pose.get("back_head"):
        # seen from behind (june_back.py): the back of her head, drawn over the face form
        pose["back_head"](cv, look, TH_hair)
    elif pose.get("back"):
        # seen from behind (MOCKUP): the back of her head is all hair
        cv.add("hair_back", "hair", J._hair_back(look), T=TH_hair)
        cv.add("rolls", "hair", J._rolls(look), T=TH_hair)
    else:
        cv.add("fringe", "hair", J._fringe(look), T=TH)
    arms("over_head")
    if pose.get("props"):
        pose["props"](cv, rig, skip=behind)
    for q in pose.get("grip", ()):          # fingers close over whatever she holds
        cv.add(f"hand{q}", "skin", ellipse(CX + q * (AX + 3.5), 86.0, 2.5, 3.9), T=rig.T[f"hand{q}"])
    return cv


# ------------------------------------------------------------------ render
def _owner_names(cv):
    names = np.array([n for n, _ in cv.parts] + [""], dtype=object)
    return names[cv.owner]          # owner -1 -> ""


def at_offset(cv, img, off, fn, allowed):
    """run a drawing function written for the rest pose (fixed pixel positions)
    with the image shifted by `off`, keeping only changes that land on parts in
    `allowed` (so a hand in front of her face is never painted over)"""
    ox, oy = off
    names = _owner_names(cv)
    sh = {(x - ox, y - oy): c for (x, y), c in img.items()}
    before = dict(sh)
    fn(sh, before)
    for (x, y), c in sh.items():
        if before.get((x, y)) == c:
            continue
        wx, wy = x + ox, y + oy
        if 0 <= wx < cv.w and 0 <= wy < cv.h and names[wy, wx].rstrip("-0123456789") in allowed:
            img[(wx, wy)] = c


def face_features(name):
    """fn(img, bare) drawing expression `name` (or recipe dict) in rest coords"""
    if name in (None, "neutral"):
        return lambda img, bare: J.face_details(img, J.DEFAULT)
    e = name if isinstance(name, dict) else F.EXPRESSIONS[name][F.CHOSEN[name]]

    def fn(img, bare):
        F._eye(img, "l", e.get("eye_l", e.get("eyes")))
        F._eye(img, "r", e.get("eye_r", e.get("eyes")))
        F._brows(img, e["brows"])
        F.blush(img, e["blush"], bare, lift=1 if e["mouth"] in F.SMILES else 0)
        for q, ch in e.get("extra", ()):
            img[q] = F.COL[ch]
        F._mouth(img, e["mouth"])
        img[(F.CX, 24 + HY)] = F.SK[3]; img[(F.CX + 1, 25 + HY)] = F.SK[2]
    return fn


def paint(cv, tone, img, material, pieces, seam=False):
    R = RAMPS[material]
    names = _owner_names(cv)
    for y in range(cv.h):
        for x in range(cv.w):
            if cv.owner[y, x] < 0:
                continue
            name = names[y, x]
            base = name.rstrip("0123456789").rstrip("-")
            lx, ly = cv.local[y, x]
            if any(base == p and t(lx, ly, name) for p, t in pieces):
                img[(x, y)] = R[int(min(max(tone[y, x], 1), len(R) - 1))]
    if seam:
        sk = set(RAMPS["skin"])
        for (x, y), c in list(img.items()):
            if c in R and any(img.get((x + dx, y + dy)) in sk for dx, dy in ((0, 1), (0, -1))):
                img[(x, y)] = R[max(1, R.index(c) - 1)]


def render(pose, w=W, h=H, extra_mods=None):
    """June in `pose`, base layer (her underwear). Returns {(x, y): '#rrggbb'}."""
    cv = build(pose, w, h)
    look = cv.look
    lx, ly = cv.local[..., 0], cv.local[..., 1]
    hys = ly                      # head parts are placed with translate(0, HY): local y is already head-local
    mods = np.zeros(cv.owner.shape)
    # hair: the locked texture, in head coordinates so it travels with the head
    hair = cv.mask("hair_back", "fringe", "locks", "rolls")
    wave = np.sin((lx - CX) * 0.9 + hys * 0.55) + 0.6 * np.sin(np.hypot(lx - CX, hys - 14) * 1.1)
    mods[hair] += 0.10 * wave[hair]
    ring = hair & (np.abs(np.hypot((lx - CX) / 12.5, (hys - 19) / 13) - 0.78) < 0.07) & (hys < 15) & (wave > -0.4)
    mods[ring] += 0.30
    for s in (-1, 1):
        for ox, oy in ((12.8, 38.0), (12.6, 31.0)):
            r = np.hypot(lx - (CX + s * ox), hys - oy)
            ang = np.arctan2(hys - oy, s * (lx - (CX + s * ox)))
            m = cv.mask("rolls") & (r < 5)
            mods[m] += 0.14 * np.sin(ang + r * 1.6)[m]
    fr = cv.mask("fringe")
    sw = fr & (np.abs(((lx - CX) * 0.35 + hys * 0.9) % 3.2 - 1.6) < 0.4)
    mods[sw] -= 0.25
    mods[hair] -= 0.22
    face = cv.mask("face", "neck")
    fn = cv.normal[face]; fn[:, :2] *= 0.45; fn[:, 2] = np.sqrt(1 - (fn[:, :2] ** 2).sum(-1))
    cv.normal[face] = fn
    mods[face] += 0.14
    extra_mods = extra_mods or pose.get("extra_mods")
    if extra_mods:
        extra_mods(cv, mods)
    legs = cv.mask("torso", "thigh-1", "thigh1") & (ly > 70)
    arms = cv.mask("torso", "upperarm-1", "upperarm1") & (ly < 52) & (np.abs(lx - CX) > 7)
    limbs_l = cv.mask(*[f"{p}{q}" for p in ("thigh", "knee", "calf", "foot") for q in (-1, 1)])
    arms_l = [cv.mask(*[f"{p}{q}" for p in ("upperarm", "forearm", "hand")]) for q in (-1, 1)]
    smooth = [(legs, 2.0), (arms, 1.6), (cv.mask("face", "neck"), 1.0), (limbs_l, 1.8)]
    smooth += [(m, 1.5) for m in arms_l]
    smooth += [(cv.mask("torso", "neck") & (ly < 46), 1.6)]
    if pose.get("smooth_fn"):
        smooth += pose["smooth_fn"](cv)
    tone, mat = shade(cv, RAMPS, mods=mods, ambient=0.10, gamma=1.25, smooth=smooth, light=pose.get("light"))
    nk = cv.mask("neck"); tone[nk & (ly < 32 + HY)] -= 2
    front = set(pose.get("front_arms", ()))
    pairs = [
        (["torso"], ["breast-1", "breast1"]),
        (["torso"], ["upperarm-1", "upperarm1", "forearm-1", "forearm1", "hand-1", "hand1"], ly > 50),
        (["upperarm-1", "upperarm1"], ["breast-1", "breast1"]),
        (["thigh-1"], ["thigh1"], ly > 92),
        (["breast-1"], ["breast1"]),
        (["face"], ["fringe", "locks"]),
        (["hair_back", "locks"], ["face"]),
        (["neck"], ["face"]),
        (["hair_back"], ["rolls"]),
    ]
    if pose.get("knees"):
        pairs += [(["calf-1", "calf1"], ["knee-1", "knee1", "thigh-1", "thigh1"]),
                  (["thigh-1", "thigh1", "torso"], ["knee-1", "knee1"])]
    for s in front:
        pairs.append((["torso", "breast-1", "breast1", "thigh-1", "thigh1", "knee-1", "knee1"],
                      [f"forearm{s}", f"hand{s}", f"upperarm{s}"]))
    if pose.get("front_legs"):
        pairs.append((["torso"], ["thigh-1", "thigh1"]))
    sh = pose.get("shadows", [])
    pairs += sh(cv) if callable(sh) else sh
    tone = contact_shadows(cv, tone, pairs)
    tone = np.maximum(tone, 1)
    img = {}
    for y in range(cv.h):
        for x in range(cv.w):
            if cv.owner[y, x] >= 0:
                R = RAMPS[mat[y, x]]
                img[(x, y)] = R[min(tone[y, x], len(R) - 1)]
    under = "under_" + look["under"]
    pieces = J._under_pieces(look)
    if pose.get("under_pieces"):
        pieces = pose["under_pieces"]
    elif pose.get("back"):
        def no_gore(f):
            return lambda x, y, n: f(x, y, n) and not (abs(x - CX) < 1.6 and 48.5 < y < 55.8)
        pieces = [(k, no_gore(f) if k == "torso" else f) for k, f in pieces if k != "breast"]
    if pose.get("thigh_briefs") is False:      # thighs come toward you (sitting): the leg openings are out of sight
        pieces = [p for p in pieces if p[0] != "thigh"]
    paint(cv, tone, img, under, pieces, seam=True)
    if pose.get("paint"):
        pose["paint"](cv, tone, img)
    mt = np.where(cv.owner >= 0, mat, None)
    for (x, y), c in img.items():
        for k, R in RAMPS.items():
            if c in R and k.startswith(("under_",)):
                mt[y, x] = k
    lines = dict(LINES)
    img.update(outline(cv, mt, lines))
    separate(cv, img, pose)
    # face, collarbones and navel: the locked pixel drawings, carried with the head / torso
    if not pose.get("back"):
        at_offset(cv, img, cv.rig.head_off, face_features(pose.get("face")), {"face", "fringe", "locks"})
    if pose.get("back"):
        (pose.get("back_details") or _back_details)(cv, img)
    elif pose.get("torso_k", 1.0) == 1.0:
        at_offset(cv, img, cv.rig.body_off, lambda im, b: J.collarbones(im), {"torso", "neck"})
        sk = J.RAMPS["skin"]

        def navel(im, b):
            for q, t in (((int(CX), 66), 2), ((int(CX), 67), 3)):
                if im.get(q) in sk:
                    im[q] = sk[t]
        at_offset(cv, img, cv.rig.body_off, navel, {"torso"})
    if pose.get("details"):
        pose["details"](cv, img)
    changed = True
    while changed:
        changed = False
        for y in range(cv.h):
            for x in range(cv.w):
                if (x, y) not in img and sum((x + dx, y + dy) in img for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))) >= 3:
                    img[(x, y)] = J.LINES["skin"]; changed = True
    _tidy(img, cv)
    cv.img = img
    if pose.get("turn") == "ccw":
        img = {(y, cv.w - 1 - x): c for (x, y), c in img.items()}
    return img, cv


LIMBS = ("upperarm", "forearm", "hand", "thigh", "knee", "calf", "foot")
CHAIN = [{"upperarm", "forearm"}, {"forearm", "hand"}, {"thigh", "calf"}, {"thigh", "knee"},
         {"knee", "calf"}, {"calf", "foot"}]


def forced_front(pose):
    """limbs that must be outlined even against forms they already touch standing:
    arms in a front layer, thighs coming toward you (sitting), held-object hands
    and anything the pose lists in "separate" (e.g. the crossing leg)"""
    out = set(pose.get("separate", ()))
    layer = {q: "mid" for q in (-1, 1)}
    layer.update({q: "front" for q in pose.get("front_arms", ())})
    layer.update(pose.get("arm_layer", {}))
    for q, l in layer.items():
        up, _, lo = l.partition("/")
        lo = lo or up
        if up in ("front", "over_head"):
            out.add(f"upperarm{q}")
        if lo in ("front", "over_head"):
            out |= {f"forearm{q}", f"hand{q}"}
    out |= {f"hand{q}" for q in pose.get("grip", ())}
    if pose.get("front_legs"):
        out |= {f"thigh{q}" for q in (-1, 1)} | {f"knee{q}" for q in (-1, 1)}
    return out


def front_limbs(pose):
    """every limb form (kept for lint): all of them are checked, see separate()"""
    return forced_front(pose) | {f"{b}{q}" for b in LIMBS for q in (-1, 1)}


_REST_PAIRS = None


def rest_pairs():
    """pairs of forms that already touch in the locked standing sprite: their
    meeting is drawn by contact shadows, so the universal outline leaves them alone
    (which keeps the standing pose pixel-identical to the locked art)"""
    global _REST_PAIRS
    if _REST_PAIRS is None:
        cv = J.build()
        names = np.array([n for n, _ in cv.parts] + [""], dtype=object)[cv.owner]
        pairs = set()
        for y in range(cv.h - 1):
            for x in range(cv.w - 1):
                for q in ((x + 1, y), (x, y + 1)):
                    a, b = names[y, x], names[q[1], q[0]]
                    if a and b and a != b:
                        pairs.add(frozenset((a, b)))
        _REST_PAIRS = pairs
    return _REST_PAIRS


def separate(cv, img, pose):
    """R-SEP (universal rule, the person's note 7 Dec): wherever a limb passes in
    front of another form (skin, cloth or a prop) the form behind gets a dark edge
    along it, so similar colours overlapping still read as separate shapes.
    Skin behind skin gets the outline colour; cloth and props their darkest lit tone.
    Forms that touch in the standing sprite are left to their contact shadows
    unless the pose forces the outline (forced_front)."""
    forced = forced_front(pose)
    front = front_limbs(pose)
    rp = rest_pairs()
    names = _owner_names(cv)
    mat_of = {c: m for m, r in RAMPS.items() for c in r}
    lines = set(LINES.values())

    def base(n):
        return n.rstrip("0123456789").rstrip("-")

    def side(n):
        return n[len(base(n)):]
    edits = {}
    for y in range(cv.h):
        for x in range(cv.w):
            n = names[y, x]
            if n not in front:
                continue
            i = cv.owner[y, x]
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                q = (x + dx, y + dy)
                if not (0 <= q[0] < cv.w and 0 <= q[1] < cv.h):
                    continue
                m = names[q[1], q[0]]
                j = cv.owner[q[1], q[0]]
                if j < 0 or j >= i or m == n or base(m) == base(n) and side(m) == side(n):
                    continue
                if side(m) == side(n) and {base(m), base(n)} in CHAIN:
                    continue           # a limb's own joint (elbow, wrist, knee) stays soft
                if n not in forced and frozenset((m, n)) in rp:
                    continue
                c = img.get(q)
                if c is None or c in lines or mat_of.get(c) is None:
                    continue
                mq = mat_of[c]
                # skin behind skin gets the full outline colour (the two forms are
                # the same colour, so only a line separates them); cloth and props
                # behind a limb get their darkest lit tone
                edits[q] = LINES[mq] if (mq == "skin" and mat_of.get(img.get((x, y))) == "skin") else RAMPS[mq][1]
    img.update(edits)


def _back_details(cv, img):
    """MOCKUP back view: a soft spine shadow and the seam between her cheeks on the briefs"""
    ox, oy = cv.rig.body_off
    sk = J.RAMPS["skin"]; un = RAMPS["under_" + J.DEFAULT["under"]]
    for y in range(44, 66):
        q = (int(CX) + ox, y + oy)
        if img.get(q) in sk:
            img[q] = sk[max(1, sk.index(img[q]) - 1)]
    for y in range(78, 93):
        q = (int(CX) + ox, y + oy)
        if img.get(q) in un:
            img[q] = un[max(1, un.index(img[q]) - 2)]


def _tidy(img, cv):
    """drop single outline pixels poking out of the silhouette (pointed toe tips),
    then give any skin left on the edge its outline colour"""
    N4 = ((1, 0), (-1, 0), (0, 1), (0, -1))
    lines = set(LINES.values())
    changed = True
    while changed:
        changed = False
        for q in [q for q, c in img.items() if c in lines]:
            if sum((q[0] + dx, q[1] + dy) in img for dx, dy in N4) <= 1:
                del img[q]; changed = True
    mat_of = {c: m for m, r in RAMPS.items() for c in r}
    for q, c in list(img.items()):
        if c not in lines and any((q[0] + dx, q[1] + dy) not in img for dx, dy in N4):
            img[q] = LINES.get(mat_of.get(c), J.LINES["skin"])


def to_image(img, w=None, h=None):
    if w is None:
        w = max(x for x, _ in img) + 1; h = max(y for _, y in img) + 1
    return J.to_image(img, w, h)
