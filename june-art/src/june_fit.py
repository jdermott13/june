"""June's locked outfits fitted to her locked poses (front and back).

fit(oid, pose, view="front"|"back") -> (img, cv)

Nothing locked is changed: the body, faces and poses come from june_pose /
poses_june / june_back, the outfit recipes from june_outfits (CHOSEN) and the
back details from june_back (CHOSEN_OUTFITS). This module only re-runs the
outfit painter (june_outfits.render) on a posed rig:

  * bodice, sleeves, gloves and underwear are painted in each form's rest
    coordinates, so they travel with the torso and limbs;
  * the skirt and shoes are forms of their own: the skirt moves with her body,
    and when she sits it is the standing skirt laid over her lap (foreshortened
    like her thighs) with the rest of the cloth hanging down from her knees;
    shoes follow her feet;
  * face, collarbones, buttons, bows and shoe details are the locked pixel
    drawings, shifted by whole pixels with the part they sit on.

Fit rules (FIT below; questions for the person in OPTIONS / CHOSEN):
  * bed and sleep poses are nightwear only, under the covers (no shoes in bed);
  * gloves come off for chores (cooking, sewing);
  * the sitting skirt and the cooking apron are review questions.

F-LOCK: standing (stand_A) in any outfit is the locked outfit sprite pixel for
pixel, front and back (lint_fit.py).
Run from src/:  PYTHONPATH=. python3 june_fit.py OUT.png   (quick strip)
"""
import sys
import numpy as np
import june_front as J
import june_outfits as O
import june_pose as P
import poses_june as PJ
import june_back as BK
from forms import shade, contact_shadows, outline, translate, apply

CX, HY = J.CX, J.HY
# the rig's ramp tables learn the cloth colours (june_pose was imported before them)
for k, v in J.RAMPS.items():
    P.RAMPS.setdefault(k, v)
for k, v in J.LINES.items():
    P.LINES.setdefault(k, v)
RAMPS, LINES = P.RAMPS, P.LINES

OUTFIT_IDS = ["housedress", "gingham", "sunday_navy", "sunday_turquoise", "nightgown", "nightshirt"]
NIGHTWEAR = ("nightgown", "nightshirt")
CHORES = ("cook", "sew", "stir")
SITTING = ("sit", "sew")
IN_BED = ("bed", "sleep")

FRONT_POSES = [p for ps in PJ.CHOSEN.values() for p in ps]
BACK_POSES = list(BK.POSES)

OPTIONS = {
    "sit": {"label": "Her skirt when she sits",
            "A": "Full skirts drape over her knees and hang a little below them",
            "B": "Shorter: the hem stops at her knees, so her knee caps peek out"},
    "covers": {"label": "Snuggled-in sleep in nightwear (covers to her shoulder hide the outfit)",
               "A": "Keep the locked pose: covers right up to her shoulder",
               "B": "Covers slipped a little lower, so her neckline and a little cleavage show"},
    "apron": {"label": "Cooking in her other outfits",
              "A": "She ties on the white house-dress apron over any day dress to cook",
              "B": "No apron: only the house dress has one"},
}
CHOSEN = {"sit": "A", "apron": "A", "covers": "B"}
GARTER = None        # "A" / "B": stockings + garter belt (june_lingerie.GARTER) under her clothes (game export)
LINGERIE = None      # set id from june_lingerie.CHOSEN to paint that set instead of her base underwear (game export)   # APPROVED + LOCKED 7 Dec 2026 (the person: 1A 2A 3B)


def poses_for(oid, view="front"):
    """which poses an outfit is worn in"""
    names = FRONT_POSES if view == "front" else BACK_POSES
    if oid in NIGHTWEAR:
        return list(names)
    return [n for n in names if not n.startswith(IN_BED)]


# ------------------------------------------------------------------ the outfit as worn in a pose
def recipe(oid, pose_name, view="front", **picks):
    picks = dict(CHOSEN, **picks)
    name, op = O.CHOSEN[oid]
    o = dict(O.spec(name, op))
    o["skirt"] = dict(o["skirt"])
    if view == "back":
        b = dict(BK.OUTFIT_BACKS[oid][BK.CHOSEN_OUTFITS[oid]]); b.pop("label")
        o.update(b)
        o["skirt"].pop("split", None)          # the unbuttoned shirttails part at the front only
    if pose_name.startswith(CHORES):
        o["gloves"] = False                   # gloves come off for chores
        if pose_name.startswith(("cook", "stir")) and not o.get("apron") and picks["apron"] == "A" \
                and oid not in NIGHTWEAR:       # an apron over her day dresses (nightwear stays as it is)
            o.update(apron="half", ruffle=True)
            if view == "back":
                o["apron_bow"] = "big"
    if pose_name.startswith(SITTING):
        o["sit"] = picks["sit"]
    return o


def pose_dict(pose_name, view="front", **picks):
    if view == "back":
        return BK.back(BK.POSES[pose_name])
    p = dict(PJ.POSES[pose_name])
    if pose_name == "sleep_B" and dict(CHOSEN, **picks)["covers"] == "B":
        p["props_mid"] = lambda cv, rig: PJ.draped(cv, rig, y0=COVERS_B)
    return p


COVERS_B = 52             # sleep B option: the covers' top edge (upright rows), locked pose = 45


# ------------------------------------------------------------------ the sitting skirt
HIP_R, KNEE_R = 86.0, 113.0          # rest rows of her hip and knee joints


class Lap:
    """maps the standing skirt (rest rows) onto her sitting body: straight down to
    the hip, then foreshortened along her thighs to the knees, then hanging"""
    def __init__(self, rig):
        self.by = rig.body_off[1]
        self.hip = HIP_R + self.by
        self.knee = (rig.T["knee_at-1"][1] + rig.T["knee_at1"][1]) / 2
        self.kf = (self.knee - self.hip) / (KNEE_R - HIP_R)

    def rest(self, Y):
        """canvas row -> rest row of the standing skirt"""
        Y = np.asarray(Y, float)
        return np.where(Y <= self.hip, Y - self.by,
                        np.where(Y <= self.knee, HIP_R + (Y - self.hip) / self.kf, KNEE_R + (Y - self.knee)))


def sit_skirt(o):
    """hem length when seated: full skirts get extra drape over the knees (option A)
    or stop at the knee caps (B); a pencil skirt rides up above the knee;
    short nightwear just ends partway along her lap"""
    sk = dict(o["skirt"])
    if sk["kind"] == "gathered" and not sk.get("top", 64) < 63:
        sk["hem"] = max(sk["hem"], KNEE_R) + 6.0 if o.get("sit") == "A" else KNEE_R - 3.0
        sk["sitdrape"] = True
    elif sk["kind"] == "pencil":
        sk["hem"] = KNEE_R - 3.5             # a sheath rides up above the knee
        sk["sitbox"] = True
    return dict(o, skirt=sk)


def _sit_hem(o, X, Yr):
    """seated hem: the sides hang lower over the seat than the middle between her knees"""
    h = O._hem(o, J.DEFAULT, X, Yr)
    if o["skirt"].get("sitdrape"):
        t, u, hw, ph = O.skirt_geom(o, J.DEFAULT, X, Yr)
        h = h + 3.5 * np.clip(np.abs(u), 0, 1) ** 2
    return h


def _sit_shape(o, lap):
    base = O._skirt(o, J.DEFAULT)

    def f(X, Y):
        Yr = lap.rest(Y)
        inside, nx, ny, nz = base(X, Yr)
        if o["skirt"].get("sitdrape"):           # extend the bottom by the side drape
            t, u, hw, ph = O.skirt_geom(o, J.DEFAULT, X, Yr)
            edge = hw * (1 + 0.025 * np.cos(ph) * t)
            inside = (np.abs(X - CX) < edge) & (Yr > o["skirt"].get("top", 64.0)) & (Yr < _sit_hem(o, X, Yr))
        if o["skirt"].get("sitbox"):             # across her lap the sheath is as wide as her hips
            inside = inside | ((np.abs(X - CX) < 17.6) & (Yr > HIP_R) & (Yr < O._hem(o, J.DEFAULT, X, Yr)))
        lapz = (Y > lap.hip) & (Y < lap.knee + 1)
        ny = np.where(lapz, ny - 0.22, ny)       # her lap faces up: it catches the light
        nz = np.sqrt(np.clip(1 - nx * nx - ny * ny, 0.03, 1))
        return inside, nx, ny, nz
    return f


# ------------------------------------------------------------------ helpers
def base(n):
    return n.rstrip("0123456789").rstrip("-")


def names_of(cv):
    return P._owner_names(cv)


def shifted(cv, img, off, fn, allowed):
    """run a drawing fn written for fixed pixel positions (the locked standing
    sprite) shifted by whole pixels `off`; keep only changes landing on parts in
    `allowed` (exact names or base names)"""
    ox, oy = int(round(off[0])), int(round(off[1]))
    nm = names_of(cv)
    sh = {(x - ox, y - oy): c for (x, y), c in img.items()}
    before = dict(sh)
    fn(sh)
    for (x, y), c in sh.items():
        if before.get((x, y)) == c:
            continue
        wx, wy = x + ox, y + oy
        if 0 <= wx < cv.w and 0 <= wy < cv.h and (nm[wy, wx] in allowed or base(nm[wy, wx]) in allowed):
            img[(wx, wy)] = c


def foot_off(rig, s):
    ax, ay = CX + s * 4.4, 146.0
    wx, wy = apply(rig.T[f"foot{s}"], ax, ay)
    return (wx - ax, wy - ay)


def keep_mask(cv, pose, back):
    """pixels the skirt and shoes must not cover: hair and face; from the front her
    hands and forearms (unless tucked behind her) and arms in a front layer;
    everything she holds (props drawn in front of her)"""
    layer = {q: "mid" for q in (-1, 1)}
    layer.update({q: "front" for q in pose.get("front_arms", ())})
    layer.update(pose.get("arm_layer", {}))
    keep = {"rolls", "locks", "fringe", "face"}
    if not back:
        for q, l in layer.items():
            up, _, lo = l.partition("/")
            lo = lo or up
            if lo not in ("back",):
                keep |= {f"forearm{q}", f"hand{q}"}
            if up in ("front", "over_head"):
                keep.add(f"upperarm{q}")
    keep |= {f"hand{q}" for q in pose.get("grip", ())}
    behind = set(pose.get("behind", ()))
    body = {"torso", "thigh", "knee", "calf", "foot", "seat", "breast", "neck", "upperarm", "forearm", "hand",
            "hair_back"}
    for n, m in cv.parts:
        if base(n) not in body and n not in behind and n not in keep:
            keep.add(n)                       # a prop in front of her
    nm = names_of(cv)
    return np.isin(nm, list(keep))


def paint(cv, tone, img, material, pieces, seam=False, pattern=None, shift=0, shift_fn=None):
    """june_outfits.paint on any canvas; prints are laid out in the form's own
    (rest) coordinates so they travel with her"""
    Rm = RAMPS[material]
    nm = names_of(cv)
    for y in range(cv.h):
        for x in range(cv.w):
            if cv.owner[y, x] < 0:
                continue
            name = nm[y, x]
            b = base(name)
            lx, ly = cv.local[y, x]
            if any(b == p and t(lx + 0.0, ly + 0.0, name) for p, t in pieces):
                t = int(min(max(tone[y, x], 1), len(Rm) - 1)) + shift
                if shift_fn:
                    t += shift_fn(int(np.floor(lx)), int(np.floor(ly)))
                RR = Rm
                if pattern:
                    pv = pattern(int(np.floor(lx)), int(np.floor(ly)))
                    if isinstance(pv, tuple):
                        RR = RAMPS[pv[0]]; t += pv[1]
                    else:
                        t += pv
                img[(x, y)] = RR[int(np.clip(t, 1, len(RR) - 1))]
    if seam:
        sk = set(J.RAMPS["skin"])
        for (x, y), c in list(img.items()):
            if c in Rm and any(img.get((x + dx, y + dy)) in sk for dx, dy in ((0, 1), (0, -1))):
                img[(x, y)] = Rm[max(1, Rm.index(c) - 1)]


# ------------------------------------------------------------------ render
def fit(oid, pose_name, view="front", **picks):
    o = recipe(oid, pose_name, view, **picks)
    return render(o, pose_dict(pose_name, view, **picks), view, pose_name)


def render(o, pose, view="front", pose_name=""):
    BACK = view == "back"
    sitting = pose_name.startswith(SITTING)
    in_bed = pose_name.startswith(IN_BED)
    if sitting:
        o = sit_skirt(o)
    size = PJ.size(pose_name) if (not BACK and pose_name in PJ.POSES) else (J.W, J.H)
    cv = P.build(pose, *size)
    rig = cv.rig
    look = cv.look
    keep = keep_mask(cv, pose, BACK)
    kx = keep[np.clip(np.floor(cv.Y).astype(int), 0, cv.h - 1) // 1, np.clip(np.floor(cv.X).astype(int), 0, cv.w - 1)]
    kfine = lambda X, Y: ~kx                 # noqa: E731  (subsample grid == cv.X / cv.Y)
    lap = Lap(rig) if sitting else None
    style, colour = o["shoes"]
    if not in_bed:
        if sitting:
            sid = cv.add("skirt", o["cloth"], _sit_shape(o, lap), clip=kfine)
            m = cv.owner == sid
            cv.local[..., 1][m] = lap.rest(cv.Yc[m])
            cv.local[..., 0][m] = cv.Xc[m]
        else:
            T_sk = translate(*rig.body_off)
            if o.get("swing"):              # opt-in (tease dance, 8 Dec): the skirt swings from her waist, hem
                from forms import compose   # leading by swing px per px below the waist; default off, goldens unchanged
                k, y0 = o["swing"], o["skirt"].get("top", 64.0)
                T_sk = compose(T_sk, (1.0, k, 0.0, 1.0, -k * y0, 0.0))
            cv.add("skirt", o["cloth"], O._skirt(o, look), clip=kfine, T=T_sk)
        for s in (() if o.get("barefoot") else (-1, 1)):     # barefoot: strip rummy (june_rummy), shoes kicked off
            shape = O._slipper(s) if style == "slippers" else J._shoe(dict(look, shoes=style), s)
            cv.add(f"shoe{s}", "shoe_" + colour, shape, clip=kfine, T=rig.T[f"foot{s}"])
    nm = names_of(cv)
    lx, ly = cv.local[..., 0], cv.local[..., 1]
    hx = cv.Xc - rig.head_off[0]
    hys = cv.Yc - rig.head_off[1] - HY
    mods = np.zeros(cv.owner.shape)
    # --- hair texture, exactly as june_outfits.render (carried with the head)
    hair = cv.mask("hair_back", "fringe", "locks", "rolls")
    wave = np.sin((hx - CX) * 0.9 + hys * 0.55) + 0.6 * np.sin(np.hypot(hx - CX, hys - 14) * 1.1)
    mods[hair] += 0.10 * wave[hair]
    ring = hair & (np.abs(np.hypot((hx - CX) / 12.5, (hys - 19) / 13) - 0.78) < 0.07) & (hys < 15) & (wave > -0.4)
    mods[ring] += 0.30
    for s in (-1, 1):
        for ox, oy in ((12.8, 38.0), (12.6, 31.0)):
            r = np.hypot(hx - (CX + s * ox), hys - oy)
            ang = np.arctan2(hys - oy, s * (hx - (CX + s * ox)))
            m = cv.mask("rolls") & (r < 5)
            mods[m] += 0.14 * np.sin(ang * 1 + r * 1.6)[m]
    fr = cv.mask("fringe")
    sw = fr & (np.abs(((hx - CX) * 0.35 + hys * 0.9) % 3.2 - 1.6) < 0.4)
    mods[sw] -= 0.25
    mods[hair] -= 0.22
    if pose.get("extra_mods"):               # back of her head / her back's light, the quilt's folds
        pose["extra_mods"](cv, mods)
    # --- skirt folds, in the skirt's own (standing) coordinates
    sm = cv.mask("skirt")
    pencil = o["skirt"]["kind"] in ("pencil", "shirt")
    top = o["skirt"].get("top", 64.0)
    if sm.any():
        t, u, hw, ph = O.skirt_geom(o, look, lx, ly)
        mods[sm] += (0.06 + (0.04 if pencil else 0.10) * np.cos(ph) * (0.3 + t))[sm]
        hem = _sit_hem(o, lx, ly) if sitting else O._hem(o, look, lx, ly)
        if not pencil:
            mods[sm & (ly > hem - 1.6) & (np.cos(ph) < 0.2)] -= 0.18
            mods[sm & (ly < top + 3)] -= 0.08
        if sitting:
            # her knees under the cloth: a soft lit bump over each, a shaded valley between them
            for s in (-1, 1):
                kx, ky = rig.T[f"knee_at{s}"]
                r = np.hypot((cv.Xc - kx + s * 0.6) / 4.6, (cv.Yc - ky + 1.5) / 4.0)
                mods[sm & (r < 1)] += (0.16 * (1 - r))[sm & (r < 1)]
            kxs = sorted(rig.T[f"knee_at{s}"][0] for s in (-1, 1))
            mid = (kxs[0] + kxs[1]) / 2
            vz = sm & (np.abs(cv.Xc - mid) < 1.3) & (cv.Yc > lap.knee - 3)
            mods[vz] -= 0.12
    face = cv.mask("face", "neck")
    fn = cv.normal[face]; fn[:, :2] *= 0.45; fn[:, 2] = np.sqrt(1 - (fn[:, :2] ** 2).sum(-1))
    cv.normal[face] = fn
    mods[face] += 0.14
    legs = cv.mask("torso", "thigh-1", "thigh1") & (ly > 70)
    arms = cv.mask("torso", "upperarm-1", "upperarm1") & (ly < 52) & (np.abs(lx - CX) > 7)
    br = cv.mask("breast-1", "breast1")      # bust under cloth = one soft drape (standing rule)
    n = cv.normal[br]
    n[:, 0] *= 0.6; n[:, 1] = np.where(n[:, 1] < 0, n[:, 1] * 0.3, n[:, 1] * 0.8)
    n[:, 2] = np.sqrt(np.clip(1 - n[:, 0] ** 2 - n[:, 1] ** 2, 0, 1))
    cv.normal[br] = n
    cloth_smooth = [(cv.mask("torso", "breast-1", "breast1") & (ly < 62), 1.8), (sm, 0.7)]
    if o["skirt"]["kind"] == "shirt":
        cloth_smooth = [((cv.mask("torso", "breast-1", "breast1") & (ly < 62)) | (sm & (ly < 72)), 1.8), (sm, 0.9)]
    smooth = cloth_smooth + [(legs, 2.0), (arms, 1.6), (cv.mask("face", "neck"), 1.0),
                             (cv.mask(*[f"{p}{q}" for p in ("thigh", "knee", "calf", "foot") for q in (-1, 1)]), 1.8),
                             (cv.mask(*[f"{p}{q}" for p in ("upperarm", "forearm", "hand") for q in (-1, 1)]), 1.5),
                             (cv.mask("torso", "neck") & (ly < 46), 1.6)]
    if pose.get("smooth_fn") and not BACK:      # (the locked outfit backs are shaded without the seat's hooks)
        smooth += pose["smooth_fn"](cv)
    tone, mat = shade(cv, RAMPS, mods=mods, ambient=0.10, gamma=1.25, smooth=smooth, light=pose.get("light"))
    nk = cv.mask("neck"); tone[nk & (hys < 32)] -= 2
    pairs = [
        (["torso"], ["breast-1", "breast1"], ly > 51.5),
        (["torso"], ["upperarm-1", "upperarm1", "forearm-1", "forearm1", "hand-1", "hand1"], ly > 50),
        (["upperarm-1", "upperarm1"], ["breast-1", "breast1"]),
        (["thigh-1"], ["thigh1"], ly > 92),
        (["breast-1"], ["breast1"], (ly > 49) & (ly < 54)),
        (["face"], ["fringe", "locks"]),
        (["hair_back", "locks"], ["face"]),
        (["neck"], ["face"]),
        (["hair_back"], ["rolls"]),
        (["skirt"], ["forearm-1", "forearm1", "hand-1", "hand1"]),
    ]
    if pose.get("knees"):
        pairs += [(["calf-1", "calf1"], ["knee-1", "knee1", "thigh-1", "thigh1"]),
                  (["thigh-1", "thigh1", "torso"], ["knee-1", "knee1"])]
    for s in pose.get("front_arms", ()):
        pairs.append((["torso", "breast-1", "breast1", "thigh-1", "thigh1", "knee-1", "knee1", "skirt"],
                      [f"forearm{s}", f"hand{s}", f"upperarm{s}"]))
    if pose.get("front_legs"):
        pairs.append((["torso"], ["thigh-1", "thigh1"]))
    if sitting:
        pairs.append((["calf-1", "calf1", "knee-1", "knee1"], ["skirt"]))     # the hem's shadow on her shins
    sh = [] if BACK else pose.get("shadows", [])
    pairs += sh(cv) if callable(sh) else sh
    tone = contact_shadows(cv, tone, pairs)
    tone = np.maximum(tone, 1)
    img = {}
    for y in range(cv.h):
        for x in range(cv.w):
            if cv.owner[y, x] >= 0:
                Rm = RAMPS[mat[y, x]]
                img[(x, y)] = Rm[min(tone[y, x], len(Rm) - 1)]
    # base underwear: always painted first (standing rule), the outfit goes over it
    pieces = pose["under_pieces"] if pose.get("under_pieces") else J._under_pieces(look)
    if pose.get("thigh_briefs") is False:
        pieces = [p for p in pieces if p[0] != "thigh"]
    if LINGERIE:                  # a lingerie set (june_lingerie) in place of her base underwear
        import june_lingerie as LG
        briefs_only = bool(pose.get("under_pieces")) and not BACK
        LG.painter(LINGERIE, LG.CHOSEN[LINGERIE], "back" if BACK else "front",
                   ("briefs",) if briefs_only else ("bra", "briefs"))(cv, tone, img)
    else:
        paint(cv, tone, img, "under_" + look["under"], pieces, seam=True)
    if GARTER:                    # stockings + garter belt (june_lingerie) under her clothes; they show below the hem
        import june_lingerie as LG
        LG.garter_painter(GARTER, "back" if BACK else "front")(cv, tone, img)
    c = o["cloth"]; pr = o.get("print") or (O.p_stripes if o.get("stripes") else None)
    bod = lambda x, y, p: O._neck_ok(o, x, y)
    neck_ok = (lambda x, y: BK.back_neck_ok(o, x, y)) if BACK else (lambda x, y: O._neck_ok(o, x, y))
    sp = o["skirt"].get("split") if not BACK else None
    gap = (lambda x, y: abs(x - CX) < (y - sp) * 0.5) if sp else (lambda x, y: False)
    if BACK and o.get("back_rise"):
        gap = lambda x, y: y >= float(O._hem(o, look, np.array(x), np.array(y)))
    thigh_cloth = (lambda x, y, p: False) if sitting else (lambda x, y, p: y < 100 and not gap(x, y))
    paint(cv, tone, img, c, [("torso", lambda x, y, p: neck_ok(x, y) and not gap(x, y)),
                             ("breast", bod), ("neck", lambda x, y, p: False),
                             ("upperarm", lambda x, y, p: O._sleeve_ok(o, x, y, p)),
                             ("forearm", lambda x, y, p: O._sleeve_ok(o, x, y, p)),
                             ("thigh", thigh_cloth),
                             ("skirt", lambda x, y, p: True)], pattern=pr)
    if o["sleeves"] == "puff":
        paint(cv, tone, img, c, [("upperarm", lambda x, y, p: 51.5 < y < 53)], shift=+1)
    if o["sleeves"] == "rolled":
        paint(cv, tone, img, c, [("upperarm", lambda x, y, p: 52.5 < y < 55)], shift=+1)
    if o["neck"] in ("vshirt", "vopen") and not BACK:
        paint(cv, tone, img, c, [(pp, lambda x, y, p: O._neck_ok(o, x, y) and not O._neck_ok(o, x, y - 1.6) and y < 48)
                                 for pp in ("torso", "breast")], shift=+2)
    if o.get("apron") and not BACK:
        ap_top = 61
        paint(cv, tone, img, "cl_white", [(pp, lambda x, y, p, pp=pp: O._apron(o, pp, x, y)) for pp in ("torso", "breast", "skirt")])
        if o.get("ruffle"):
            paint(cv, tone, img, "cl_white", [("skirt", lambda x, y, p: abs(x - CX) < 8.5 + (y - 64) * 0.08 and 101 < y < 104)],
                  shift_fn=lambda x, y: 1 if x % 3 else -1)
        if o["skirt"].get("top", 64.0) < 63:   # a high-waisted nightie: the apron's band at her natural waist
            paint(cv, tone, img, "cl_white", [("torso", lambda x, y, p: abs(x - CX) < 12.5 and ap_top + 0.5 < y < ap_top + 3.5)])
    if o.get("belt"):
        paint(cv, tone, img, o["belt"], [("torso", lambda x, y, p: 61.5 < y < 64.5)], shift=-1 if o["belt"] != c else 0)
    if o["neck"] == "collar" and not BACK:
        paint(cv, tone, img, "cl_white", [("torso", lambda x, y, p: O._collar(x, y)), ("breast", lambda x, y, p: O._collar(x, y))], shift=+1)
    if o.get("gloves"):
        paint(cv, tone, img, "cl_white", [("hand", lambda x, y, p: True), ("forearm", lambda x, y, p: y > 78.5)])
    if pose.get("paint"):
        pose["paint"](cv, tone, img)
    mt = np.where(cv.owner >= 0, mat, None)
    for (x, y), col in img.items():
        for k, Rm in J.RAMPS.items():
            if col in Rm and k.startswith(("under_", "cl_")):
                mt[y, x] = k
                break
    img.update(outline(cv, mt, LINES))
    if not BACK:
        P.separate(cv, img, pose)
    # neckline shadow: the skin row just above a neckline is one tone darker
    SK = J.RAMPS["skin"]; cloth_cols = set(J.RAMPS[c]) | set(J.RAMPS["cl_white"])
    for (x, y), col in list(img.items()):
        if col in SK and 36 < np.floor(ly[y, x]) < 50 \
                and img.get((x, y + 1)) in cloth_cols:
            img[(x, y)] = SK[max(1, SK.index(col) - 1)]
    if BACK:
        back_paint(cv, tone, img, o)
    if o.get("cleavage") and not BACK:
        for (x, y), col in list(img.items()):
            if col in SK and nm[y, x].startswith("breast") and np.floor(ly[y, x]) > 44:
                d = abs(lx[y, x] - CX)
                t = 2 if d < 1 else (3 if d < 2 else min(6, SK.index(col) + (1 if np.floor(ly[y, x]) < 48 else 0)))
                img[(x, y)] = SK[t]
    bo = rig.body_off
    if BACK:
        pose["back_details"](cv, img)
        if not in_bed:
            for s in (-1, 1):
                shifted(cv, img, foot_off(rig, s), lambda im, s=s: _one_side(BK.shoe_backs, im, s, style, colour),
                        {f"shoe{s}", f"foot{s}", f"calf{s}"})
    else:
        P.at_offset(cv, img, rig.head_off, P.face_features(pose.get("face")), {"face", "fringe", "locks"})
        shifted(cv, img, bo, J.collarbones, {"torso", "neck"})
        if not in_bed and not o.get("barefoot"):
            for s in (-1, 1):
                if style == "slippers":
                    fn_ = lambda im, s=s: _one_side(lambda i, *a: O.slipper_details(i, colour), im, s)
                else:
                    fn_ = lambda im, s=s: _one_side(lambda i, *a: J.shoe_details(i, dict(look, shoes=style, shoe_color=colour)), im, s)
                shifted(cv, img, foot_off(rig, s), fn_, {f"shoe{s}", f"foot{s}", f"calf{s}"})
    if pose.get("details"):
        pose["details"](cv, img)
        mat_of = {c_: m_ for m_, r_ in RAMPS.items() for c_ in r_}
        lines = set(LINES.values())
        for q, c_ in list(img.items()):          # a prop's detail (the yarn strand) on her edge keeps the outline
            if c_ not in lines and any((q[0] + dx, q[1] + dy) not in img for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                img[q] = LINES.get(mat_of.get(c_), J.LINES["skin"])
    dfn = (lambda im: BK.outfit_details(im, o)) if BACK else (lambda im: O.details(im, o))
    shifted(cv, img, bo, dfn, {"torso", "breast", "skirt", "seat", "neck", "thigh"})
    changed = True
    while changed:                       # close pinholes (R-PIN)
        changed = False
        for y in range(cv.h):
            for x in range(cv.w):
                if (x, y) not in img and sum((x + dx, y + dy) in img for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))) >= 3:
                    img[(x, y)] = J.LINES["hair"] if y < 45 + bo[1] else J.LINES["skin"]; changed = True
    changed = True
    while changed:                       # trim lone tips off the hem corners (R-SPECK)
        changed = False
        for q in [q for q in img if sum((q[0] + dx, q[1] + dy) in img for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))) <= 1]:
            del img[q]; changed = True
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                r = (q[0] + dx, q[1] + dy)
                if r in img and img[r] not in LINES.values():
                    img[r] = J.LINES[o["cloth"]]
    cv.img = dict(img)
    if pose.get("turn") == "ccw":
        img = {(y, cv.w - 1 - x): c_ for (x, y), c_ in img.items()}
    return img, cv


def _one_side(fn, im, s, *a):
    """run a both-feet detail function but keep only side s's changes"""
    before = dict(im)
    fn(im, *a)
    fx = CX + s * 4.9
    for q in list(im):
        if im[q] != before.get(q) and (q[0] + 0.5 - CX) * s < 0:
            if q in before:
                im[q] = before[q]
            else:
                del im[q]


def back_paint(cv, tone, img, o):
    """june_back.outfit_paint in the forms' own coordinates (so it follows her)"""
    nm = names_of(cv)
    if o.get("apron"):
        paint(cv, tone, img, "cl_white", [("torso", lambda x, y, p: 61.5 < y < 64.5)], shift=0)
    if o.get("yoke"):
        R = J.RAMPS[o["cloth"]]
        for (x, y), c in list(img.items()):
            if c not in R or nm[y, x] != "torso":
                continue
            lx, ly = cv.local[y, x]
            X, Y = int(np.floor(lx)), int(np.floor(ly))
            d = abs(X + 0.5 - CX)
            ys = 46.0 + 0.012 * d * d
            if d < 12.5 and int(round(ys)) == Y:
                img[(x, y)] = R[max(1, R.index(c) - 1)]
            elif d < 12.5 and int(round(ys)) + 1 == Y:
                img[(x, y)] = R[min(6, R.index(c) + 1)]
            elif 48 <= Y <= 64 and int(d) == 3:
                img[(x, y)] = R[max(1, R.index(c) - (1 if Y < 58 else 0))]
    if o.get("back_rise"):
        R = J.RAMPS[o["cloth"]]
        cl = set(R)
        for (x, y), c in list(img.items()):
            b = img.get((x, y + 1))
            if c in cl and b is not None and b not in cl and b not in J.LINES.values() and 85 < np.floor(cv.local[y, x][1]):
                img[(x, y)] = J.LINES[o["cloth"]]


def to_image(img, w=None, h=None):
    return P.to_image(img, w, h)


if __name__ == "__main__":
    from PIL import Image
    oid = sys.argv[2] if len(sys.argv) > 2 else "housedress"
    view = sys.argv[3] if len(sys.argv) > 3 else "front"
    names = poses_for(oid, view)
    ims = []
    for n in names:
        img, cv = fit(oid, n, view)
        ims.append(to_image(img))
    Wt = sum(i.width + 4 for i in ims)
    out = Image.new("RGBA", (Wt * 3, 160 * 3), (90, 90, 96, 255))
    x = 0
    for im in ims:
        out.alpha_composite(im.resize((im.width * 3, im.height * 3), Image.NEAREST), (x, 0))
        x += (im.width + 4) * 3
    out.save(sys.argv[1] if len(sys.argv) > 1 else "/tmp/fit.png")
