"""Heroine side view (E) as a rig.

The rig moves the smooth forms the sprite is built from, not pixels. Each frame
is lit, shaded, outlined and detailed from scratch, so posed frames look as
clean as the rest pose. The rest pose reproduces the locked side_E_v2.png
pixel for pixel (checked by check_locked.py).

A pose is a dict: {"root": (dx, dy), "<bone>": degrees, ...}. Missing bones are
0. Positive degrees turn clockwise on screen: for a bone hanging down that
swings it toward her back; negative swings it forward.
"""
import numpy as np
from forms import (Canvas, ellipse, capsule, profile, union, shade, contact_shadows,
                   outline, rot_about, compose, translate, apply, shear_about, IDENTITY)
from front import RAMPS, LINES, to_image

W, H = 48, 72
LIGHT_E = (0.5, -0.55, 0.68)
FAR_DX = -1.3

# bone: (parent, pivot x, pivot y) in rest coordinates
SKELETON = {
    "root":    (None, 21.4, 38.6),
    "body":    ("root", 21.4, 38.6),     # upper body leans about the hips
    "head":    ("body", 22.0, 17.2),
    "uarm":    ("body", 21.5, 21.6),     # near (camera-side) arm
    "farm":    ("uarm", 21.1, 30.5),
    "hand":    ("farm", 22.1, 38.9),
    "uarmF":   ("body", 21.5, 21.6),     # far arm, behind the body
    "farmF":   ("uarmF", 21.1, 30.5),
    "handF":   ("farmF", 22.1, 38.9),
    "thigh":   ("root", 21.4, 38.8),     # near leg
    "shin":    ("thigh", 22.7, 52.3),
    "foot":    ("shin", 21.9, 66.3),
    "thighF":  ("root", 21.4 + FAR_DX, 38.8),
    "shinF":   ("thighF", 22.7 + FAR_DX, 52.3),
    "footF":   ("shinF", 21.9 + FAR_DX, 66.3),
}
# where a weapon is held: rest point in the hand, and the direction the blade points
# blade leaves the fist at a right angle to the forearm's real axis (elbow -> wrist
# tilts 6.8 deg forward at rest), pointing forward on the thumb side
_FX, _FY = 0.9930, -0.1182
GRIP = {"hand": (22.4, 40.4, (_FX, _FY)), "handF": (22.4, 40.4, (_FX, _FY))}

def bones(pose, origin=(0, 0)):
    """World transform of every bone for a pose (forward kinematics).
    origin shifts the whole figure on a larger canvas (animation frames)."""
    T = {}
    for name, (parent, px, py) in SKELETON.items():
        local = rot_about(px, py, pose.get(name, 0))
        if parent is None:
            dx, dy = pose.get("root_offset", (0, 0))
            T[name] = compose(translate(dx + origin[0], dy + origin[1]), local)
        else:
            T[name] = compose(T[parent], local)
    # Pixel-snap the head: when it is only slightly tilted, move it in whole pixels
    # without rotating, so her small face keeps its exact approved pixels and
    # never shimmers (found by the linter on idle frames 5 and 9).
    a, b, c, d, tx, ty = T["head"]
    tilt = np.degrees(np.arctan2(c, a))
    if abs(tilt) <= HEAD_SNAP_DEG and not (tilt == 0 and (tx, ty) == (0, 0)):
        px, py = SKELETON["head"][1:]
        wx, wy = apply(T["head"], px, py)
        T["head"] = translate(round(wx - px), round(wy - py))
    # secondary motion (set per frame by poses.secondary):
    #   breast: lags the body by a small offset (jiggle)
    #   hair:   sways and lifts about the crown, lagging the head
    bx, by = pose.get("breast_offset", (0, 0))
    T["breast"] = compose(translate(bx, by), T["body"])
    sx, sy = pose.get("hair_sway", (0.0, 1.0))
    T["hair"] = compose(T["head"], shear_about(22.0, 6.0, sx, sy))
    # the fringe and side lock frame her face: they only swing back, and only a
    # little, so the hair never slides over her face
    T["hair_front"] = compose(T["head"], shear_about(22.0, 6.0, min(sx, 0.0) * 0.5, 1 + (sy - 1) * 0.5))
    # gear that hangs from the shoulders (capes) trails like the hair, hinged at the neck
    T["cape"] = compose(T["body"], shear_about(21.0, 17.0, sx * 0.8, 1 + (sy - 1) * 0.4))
    # long hems lag each ankle on their own spring (poses.HEM); pure offsets, read by skirts
    hn = pose.get("hem_lag", (0.0, 0.0, 0.0, 0.0))
    T["hem"] = translate(hn[0], hn[1]); T["hemF"] = translate(hn[2], hn[3])
    return T

def grip(pose, hand="hand", origin=(0, 0)):
    """World grip point and blade direction (unit vector) for weapon attachment.
    pose["grip"] turns the sword inside the near hand's fist (degrees, clockwise +),
    so attacks can aim the blade while the wrist stays straight."""
    T = bones(pose, origin)[hand]
    gx, gy, (vx, vy) = GRIP[hand]
    turn = pose.get("grip", 0.0) if hand == "hand" else 0.0
    if turn:
        t = np.radians(turn); c0, s0 = np.cos(t), np.sin(t)
        vx, vy = c0 * vx - s0 * vy, s0 * vx + c0 * vy
    x, y = apply(T, gx, gy)
    a, b, c, d, _, _ = T
    return (x, y), (float(a * vx + b * vy), float(c * vx + d * vy))

REST = {}
HEAD_SNAP_DEG = 4.0

def build(pose=REST, size=(W, H), origin=(0, 0)):
    T = bones(pose, origin)
    cv = Canvas(*size)
    cv.pose_T = T

    def leg(tag, dx, sfx):
        cv.add(f"calf{tag}", "skin", union(
            capsule(22.6 + dx, 52.6, 21.9 + dx, 66.4, 1.95, 1.1),
            ellipse(21.3 + dx, 56.9, 2.15, 3.6)), T=T["shin" + sfx])
        cv.add(f"foot{tag}", "skin", union(
            ellipse(23.1 + dx, 68.9, 2.9, 1.25),
            ellipse(21.6 + dx, 67.6, 1.3, 1.8)), T=T["foot" + sfx])
        cv.add(f"knee{tag}", "skin", ellipse(22.9 + dx, 52.4, 1.95, 1.75), T=T["shin" + sfx])
        cv.add(f"thigh{tag}", "skin", capsule(21.4 + dx, 38.8, 22.7 + dx, 52.0, 3.75, 2.1), T=T["thigh" + sfx])

    def arm(tag, sfx):
        cv.add(f"upperarm{tag}", "skin", union(
            ellipse(21.5, 21.4, 2.3, 2.6),
            capsule(21.5, 21.6, 21.1, 30.5, 1.95, 1.5)), T=T["uarm" + sfx])
        cv.add(f"forearm{tag}", "skin", capsule(21.1, 30.5, 22.1, 38.9, 1.5, 1.05), T=T["farm" + sfx])
        cv.add(f"hand{tag}", "skin", ellipse(22.4, 40.7, 1.2, 1.95), T=T["hand" + sfx])

    leg("F", FAR_DX, "F")

    def hair_back(X, Y):
        u = (X - 19.6) / 4.4; v = (Y - 13.0) / 4.6
        saw = np.abs(((X - 0.2) / 1.8) % 1 - 0.5) * 2
        ends = 17.4 - 1.1 * saw - 0.12 * np.maximum(0, X - 21.5) ** 2
        inside = (u * u + v * v < 1) & (Y < ends) & (Y > 9)
        nz = np.sqrt(np.clip(1 - u * u - v * v, 0.05, 1))
        return inside, u, v * 0.7, nz
    cv.add("hair_back", "hair", hair_back, T=T["hair"])
    arm("F", "F")                      # far arm: behind the body, hidden at rest
    leg("N", 0.0, "")

    torso = [(17.4, 19.8, 23.6), (18.6, 19.0, 24.6), (20.0, 18.5, 25.4), (22.0, 18.2, 25.6),
             (24.0, 18.2, 25.4), (26.0, 18.5, 25.0), (28.0, 19.0, 24.6), (30.0, 19.6, 24.2),
             (31.5, 19.8, 24.05), (33.0, 19.2, 24.35), (34.5, 18.4, 24.9), (36.0, 17.4, 25.3),
             (37.5, 16.6, 25.4), (39.0, 16.6, 25.2), (40.3, 17.6, 24.6), (41.3, 18.8, 23.6)]
    cv.add("torso", "skin", union(profile(torso), ellipse(18.7, 38.2, 2.75, 3.7)), T=T["body"])
    cv.add("neck", "skin", capsule(22.3, 13.8, 21.9, 18.8, 2.15, 2.25),
           clip=lambda X, Y: Y > 13.5, T=T["body"])
    cv.add("breast", "skin", ellipse(26.1, 24.4, 2.95, 2.85, flat=1.3), T=T["breast"])
    def near_arm():
        cv.add("upperarm", "skin", union(
            ellipse(21.5, 21.4, 2.3, 2.6),
            capsule(21.5, 21.6, 21.1, 30.5, 1.95, 1.5)), T=T["uarm"])
        cv.add("forearm", "skin", capsule(21.1, 30.5, 22.1, 38.9, 1.5, 1.05), T=T["farm"])
        cv.add("hand", "skin", ellipse(22.4, 40.7, 1.2, 1.95), T=T["hand"])
    # the near arm is closest to the camera: when raised past the shoulder it
    # passes in front of the head and hair, so it is drawn after them
    raised = abs(pose.get("uarm", 0)) > 110
    if not raised:
        near_arm()
    # face in profile, front edge row by row: forehead, a one-pixel nose tip,
    # in under the nose, lips, then a chin that steps back toward the neck
    FACE_FRONT = [(8.0, 21.0, 26.6), (9.0, 21.0, 27.55), (10.6, 21.0, 27.6), (10.9, 21.0, 28.9),
                  (11.9, 21.0, 28.9), (12.1, 21.0, 27.6), (13.9, 21.0, 27.6), (14.1, 21.0, 26.9),
                  (15.6, 21.0, 26.7), (16.0, 21.0, 25.6), (16.3, 21.0, 23.0)]
    cv.add("head", "skin", union(
        ellipse(22.2, 9.9, 5.0, 5.3),            # cranium
        ellipse(24.0, 12.8, 2.9, 2.9),           # jaw and cheek
        profile(FACE_FRONT)), T=T["head"])

    def hair(X, Y):
        u = (X - 21.6) / 6.0; v = (Y - 9.6) / 5.9
        cap = u * u + v * v < 1
        saw = np.abs(((Y - 0.4) / 1.7) % 1 - 0.5) * 2
        fringe_front = 26.6 - 0.9 * saw + 0.1 * (Y - 6)
        front_ok = (X < fringe_front) | (Y < 6.0)
        saw2 = np.abs(((X + 0.4) / 1.9) % 1 - 0.5) * 2
        curtain = (X < 23.6 - 0.3 * np.maximum(0, Y - 12)) & (Y < 16.6 - 1.0 * saw2)
        inside = (cap & front_ok & ((Y < 9.0) | curtain)) & (Y > 3.6)
        nz = np.sqrt(np.clip(1 - u * u - v * v, 0.05, 1))
        return inside, u, v, nz
    cv.add("hair", "hair", hair, T=T["hair_front"])
    if raised:
        near_arm()
    return cv

def despeckle(cv):
    for _ in range(2):
        o = cv.owner >= 0
        n = sum(np.roll(np.roll(o, dy, 0), dx, 1) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
        cv.owner[o & (n <= 1)] = -1

def render(cv, outfit=()):
    """outfit: extra Garments (armor) painted over the always-on base bikini."""
    from garment import add_shapes, shape_edges
    add_shapes(cv, outfit)          # gear forms that reach past her body (hoods, capes)
    despeckle(cv)
    ys = cv.Yc
    lx, ly = cv.local[..., 0], cv.local[..., 1]
    mods = np.zeros(cv.owner.shape)
    hairm = cv.mask("hair", "hair_back")
    theta = np.arctan2(lx - 23.5, ly - 3.0)
    clump = np.sin(theta * 11.0)
    mods[hairm] += 0.13 * clump[hairm] - 0.18
    ring = hairm & (np.abs(np.hypot((lx - 21.6) / 5.8, (ly - 9.6) / 5.7) - 0.7) < 0.08) & (ly < 9) & (clump > -0.35)
    mods[ring] += 0.32
    far = cv.mask("thighF", "kneeF", "calfF", "footF", "upperarmF", "forearmF", "handF")
    mods[far] -= 0.22
    face = cv.mask("head", "neck")
    fn = cv.normal[face]; fn[:, :2] *= 0.45; fn[:, 2] = np.sqrt(1 - (fn[:, :2] ** 2).sum(-1))
    cv.normal[face] = fn
    mods[face] += 0.05
    body = cv.mask('torso', 'upperarm', 'thighN')
    mods[body] += 0.08 * np.clip(-cv.normal[..., 0][body], 0, 1)
    hips = cv.mask("torso", "thighN") & (ys > 33)
    tone, mat = shade(cv, RAMPS, mods=mods, ambient=0.2, gamma=1.3, light=LIGHT_E,
                      smooth=[(hips, 1.1)])
    nk = cv.mask("neck"); tone[nk & (ly < 16.4)] -= 2
    tone = contact_shadows(cv, tone, [
        (["torso"], ["breast"]),
        (["torso", "breast"], ["upperarm", "forearm", "hand"], ys > 23.5),
        (["torso", "thighN"], ["hand", "forearm"]),
        (["thighF", "kneeF", "calfF", "footF"], ["thighN", "kneeN", "calfN", "footN", "torso"]),
        (["upperarmF", "forearmF", "handF"], ["torso", "thighN", "breast", "hair_back"]),
        # a raised arm crossing her neck or head gets a thin shadow edge so it reads as an arm
        (["neck", "head", "hair", "hair_back"], ["upperarm", "forearm", "hand"]),
        (["head"], ["hair"]),
        (["hair_back"], ["neck", "head"]),
        (["neck"], ["head", "hair"]),
        (["torso"], ["neck"]),
    ])
    tone = np.maximum(tone, 1)
    img = {}
    for y in range(cv.h):
        for x in range(cv.w):
            if cv.owner[y, x] >= 0:
                img[(x, y)] = RAMPS[mat[y, x]][min(tone[y, x], len(RAMPS[mat[y, x]]) - 1)]
    from garments_heroine import base_for
    base = base_for(outfit, "side")
    for g in base + sorted(outfit, key=lambda g: g.layer):
        g.paint(cv, tone, img, RAMPS)
    shape_edges(cv, outfit, img, RAMPS)
    img.update(outline(cv, np.where(cv.owner >= 0, mat, None), LINES))
    face_details(cv, img)
    close_pinholes(cv, img)
    return img

def close_pinholes(cv, img):
    """Fill background pixels boxed in by the sprite. Repeats until stable, since
    filling one hole can box in its neighbour (found by the linter on run frame 3)."""
    changed = True
    while changed:
        changed = False
        for y in range(cv.h):
            for x in range(cv.w):
                if (x, y) not in img and sum((x + dx, y + dy) in img for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))) >= 3:
                    img[(x, y)] = LINES["skin"]; changed = True

def _px(T, x, y):
    """Rest pixel (x, y) -> world pixel through bone transform T."""
    wx, wy = apply(T, x + 0.5, y + 0.5)
    return int(np.floor(wx)), int(np.floor(wy))

def face_details(cv, img):
    """Eye, mouth and jaw pixels, placed through the head bone. Each is only painted
    onto her head (never onto the outline or background when the head tilts)."""
    hr, ey, lp, wh, sk = (RAMPS[k] for k in ("hair", "eye", "lip", "white", "skin"))
    TH = cv.pose_T["head"]
    P = lambda x, y: _px(TH, x, y)
    def put(x, y, c, on=("head", "hair")):
        px, py = P(x, y)
        if c is not None and 0 <= px < cv.w and 0 <= py < cv.h and cv.owner[py, px] >= 0 \
                and cv.parts[cv.owner[py, px]][0] in on:
            img[(px, py)] = c
    put(25, 10, hr[0]); put(26, 10, hr[0]); put(24, 11, hr[2])
    put(25, 11, wh[2]); put(26, 11, ey[2])
    put(25, 9, hr[4])
    put(26, 9, hr[4] if img.get(P(26, 9)) in sk else img.get(P(26, 9)))
    put(27, 13, lp[2]); put(26, 13, lp[1])      # lips, soft corner of the mouth
    put(24, 15, sk[3], on=("head",))
    for x in (24, 25, 26):
        if img.get(P(x, 16)) in sk: put(x, 16, sk[2], on=("head", "neck"))
