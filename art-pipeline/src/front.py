"""Heroine front view, form-rendered. Canvas 48x72, feet on row 70."""
import sys
import numpy as np
from PIL import Image
from forms import Canvas, ellipse, capsule, slices, union, shade, contact_shadows, outline

W, H = 48, 72
CX = 24.0

RAMPS = {
    "skin":   ["#3e2320", "#6a3c2e", "#93583f", "#b57656", "#d09370", "#e6b28c", "#f6d1ab"],
    "hair":   ["#09080d", "#13111a", "#1d1a27", "#2a2638", "#3b3650", "#55506f", "#7c7898"],
    # base layer: undyed cream linen (user's pick, 4 Dec; was a red placeholder)
    "bikini": ["#4a4338", "#6b6253", "#8c826f", "#aaa08b", "#c4bba6", "#dad2be", "#ece6d6"],
    "eye":    ["#1c0e08", "#3a1f12", "#5e331c", "#86502c"],
    "lip":    ["#7a3438", "#a04e50", "#bd6a64", "#d48a7c"],
    "white":  ["#cdbfb8", "#efe6de", "#ffffff"],
    # gear materials (garments_gear.py): rough grey stone, dark lashing hide, old bone
    "stone":  ["#26272c", "#3a3c43", "#50535b", "#686c74", "#83878e", "#a0a3a8", "#c0c2c4"],
    "stone_chip": ["#1c1d21", "#26272c", "#3a3c43", "#50535b", "#686c74", "#83878e", "#a0a3a8"],
    "bone":   ["#4a3418", "#6e5326", "#957636", "#b99a4c", "#d6b968", "#ead18a", "#f8e9b4"],
    "sinew":  ["#1c0c08", "#2c140c", "#3e1e12", "#52291a", "#663624", "#7a4430", "#8e543e"],
    "pelt":   ["#100a08", "#1c130e", "#2a1d15", "#3a2a1e", "#4c3828", "#604834", "#765a42"],
    # leather family, Rugged: undyed tan-russet, smoked (leggings), dark stitching, brass fittings;
    "leather": ["#22140c", "#3a2416", "#55351f", "#714829", "#8c5d36", "#a57446", "#bd8e5c"],
    "smoked":  ["#140c08", "#21140d", "#301e14", "#40291b", "#523523", "#64422c", "#775036"],
    "stitch":  ["#140904", "#1f0e06", "#2e1509", "#3d1d0c", "#4e2611", "#603016", "#723a1b"],
    "brass":   ["#3a2508", "#5c3c0e", "#7f5816", "#a3771f", "#c49a2e", "#dcbb4a", "#f0dc7c"],
    "hide":   ["#1e120c", "#2e1c12", "#43291a", "#5a3822", "#72492d", "#8c5c3a", "#a8744c"],
    # fabric family, Rugged ("the threadbare robe", garments_fabric.py; B's gauze too): felted
    # moss wool, darker felt, twine, wood beads, pale gauze; sheer_<ramp> = gauze over that ramp
    "gauze":  ["#2b2d27", "#454840", "#62665a", "#7f8474", "#9ca190", "#b7bca9", "#d2d6c3"],
    "wool":   ["#18190f", "#262818", "#363922", "#474b2d", "#595e38", "#6c7245", "#808654"],
    "felt":   ["#121309", "#1c1d10", "#272917", "#33361f", "#404428", "#4e5232", "#5d623c"],
    "twine":  ["#2a2010", "#3e3018", "#564422", "#6e582e", "#87703c", "#a0884c", "#b8a062"],
    "wood":   ["#24140a", "#361f10", "#4a2b17", "#5e3a20", "#734a2a", "#895c35", "#9e6e41"],
    # fabric family, Tribal ("the weaver's wrap", garments_tribal_fabric.py): hand-dyed
    # ochre cloth with indigo and rust stripes (clay: the rain-caller mockup's beads)
    "ochre":  ["#2e1c08", "#4a2e0e", "#6a4414", "#8c5c1c", "#ad7726", "#c99436", "#e0b25a"],
    "indigo": ["#0c0e1e", "#141a32", "#1e2848", "#2a3860", "#3a4a7a", "#4e6094", "#6a7aac"],
    "rust":   ["#2a0e08", "#44170c", "#621f10", "#802a14", "#9c3a1c", "#b44e28", "#c86638"],
    "clay":   ["#2a1810", "#3e2418", "#553222", "#6c422e", "#84553c", "#9c6a4e", "#b48264"],
    # Tribal Leather (the laced bodysuit, 5 Dec): smoked leather with a soft sheen, tan rawhide lacing
    "soot":   ["#120b0a", "#1e1412", "#2c1e1a", "#3d2a24", "#50382f", "#684a3d", "#8a6754"],
    "cord":   ["#2c1a0e", "#45291a", "#5f3a24", "#7a4e31", "#97653f", "#b07e52", "#c99a6a"],
    # Elegant metal (the backless knight, 5 Dec): dark polished ironite, warm light; garnet accents
    "ironite": ["#120e12", "#1f181c", "#30252a", "#46363b", "#634e52", "#8f7676", "#d9c3bb"],
    "garnet":  ["#2a0610", "#4a0c1a", "#6e1424", "#94202e", "#bc2a36", "#e05a5a", "#ffb4ac"],
}
def _mix(a, b, t):
    a, b = a.lstrip("#"), b.lstrip("#")
    return "#" + "".join("%02x" % round(int(a[i:i + 2], 16) * (1 - t) + int(b[i:i + 2], 16) * t) for i in (0, 2, 4))
SHEER_ALPHA = 0.3
for _k in ("skin", "bikini"):
    RAMPS["sheer_" + _k] = [_mix(c, g, SHEER_ALPHA) for c, g in zip(RAMPS[_k], RAMPS["gauze"])]

LINES = {"skin": "#3a1d1c", "hair": "#07060a", "bikini": "#2c271f", "leather": "#1a0e07", "smoked": "#0e0805",
         "gauze": "#1d1e1a", "wool": "#2e2716", "felt": "#231d10",
         "ochre": "#2a1608", "indigo": "#0a0a16",
         "soot": "#0a0605", "cord": "#1e1008", "rust": "#1c0805",
         "ironite": "#120d10", "garnet": "#1a0408"}   # wool/felt: warm dark brown, like her skin line, not black

def mirror_pair(fn, *args):
    """fn(sign) -> shape, returns shapes for screen-left (-1) and screen-right (+1)."""
    return fn(-1), fn(1)

def build():
    cv = Canvas(W, H)
    # ---------------------------------------------------- hair, back mass
    HW = [(3.6, 0.0), (4.2, 2.8), (5.0, 4.6), (6.0, 5.9), (7.2, 6.6), (8.6, 6.75), (10.5, 6.5),
          (12.5, 6.5), (14.0, 6.75), (15.2, 6.7), (16.2, 6.1), (17.2, 4.9)]
    hy = np.array([p[0] for p in HW]); hwv = np.array([p[1] for p in HW])
    def hair_back(X, Y):
        dx = X - CX - 0.35 * (Y < 9)                     # a little more volume on the swept side
        hw = np.interp(Y, hy, hwv, left=0, right=0)
        u = dx / np.maximum(hw, 1e-3); v = (Y - 10.4) / 7.0
        saw = np.abs(((dx + 0.3) / 1.9) % 1 - 0.5) * 2
        ends = 17.1 - 1.2 * saw + 0.4 * np.sin(dx * 0.9)   # pointed, uneven ends
        inside = (np.abs(u) < 1) & (Y < ends)
        nz = np.sqrt(np.clip(1 - u * u * 0.9 - v * v * 0.5, 0.05, 1))
        return inside, u, v * 0.7, nz
    cv.add("hair_back", "hair", hair_back)
    # ---------------------------------------------------- legs
    for s in (-1, 1):
        cv.add(f"calf{s}", "skin", union(
            capsule(CX + s * 2.6, 52.5, CX + s * 2.2, 66.5, 2.0, 1.15),
            ellipse(CX + s * 2.95, 56.8, 2.2, 3.6)))
        cv.add(f"foot{s}", "skin", ellipse(CX + s * 2.45, 68.7, 1.75, 1.6))
        cv.add(f"knee{s}", "skin", ellipse(CX + s * 2.65, 52.3, 2.05, 1.7))
        cv.add(f"thigh{s}", "skin", capsule(CX + s * 3.7, 38.8, CX + s * 2.75, 52.0, 3.65, 2.05))
    # ---------------------------------------------------- torso
    torso_w = [(17.4, 2.6), (18.2, 4.0), (19.0, 5.0), (20.0, 5.5), (21.5, 5.95), (23.5, 6.3),
               (25.5, 6.0), (27.0, 5.3), (29.0, 4.5), (31.0, 4.15), (32.5, 4.25), (34.0, 5.1),
               (35.5, 6.2), (37.0, 6.95), (38.5, 7.2), (40.0, 7.0), (41.5, 6.4)]
    def top(X):
        d = np.abs(X - CX)
        return 17.4 + 0.17 * np.maximum(0, d - 2.0) ** 2
    def bottom(X):
        d = np.abs(X - CX)
        return 40.3 + np.maximum(0, 1.3 - 0.75 * d)
    delts = [ellipse(CX + s * 6.2, 21.4, 2.1, 2.5) for s in (-1, 1)]
    cv.add("torso", "skin", union(slices(CX, torso_w, top=top, bottom=bottom), *delts))
    cv.add("neck", "skin", capsule(CX, 13.5, CX, 18.5, 2.05, 2.15), clip=lambda X, Y: Y > 13.5)
    # ---------------------------------------------------- arms
    for s in (-1, 1):
        cv.add(f"upperarm{s}", "skin", capsule(CX + s * 6.8, 22.2, CX + s * 7.9, 30.6, 1.85, 1.45),
               clip=lambda X, Y: Y > 21.2)
        cv.add(f"forearm{s}", "skin", capsule(CX + s * 7.9, 30.6, CX + s * 8.7, 38.8, 1.5, 1.05))
        cv.add(f"hand{s}", "skin", ellipse(CX + s * 8.85, 40.6, 1.3, 2.0))
    for s in (-1, 1):
        cv.add(f"breast{s}", "skin", ellipse(CX + s * 3.6, 24.4, 3.05, 2.85, flat=1.3))
    # ---------------------------------------------------- head
    def face(X, Y):
        dy = Y - 10.6
        rx = 5.15 * (1 - 0.24 * np.clip((Y - 11.0) / 4.6, 0, 1) ** 2)
        u = (X - CX) / rx; v = dy / np.where(dy > 0, 4.75, 5.05)
        inside = u * u + v * v < 1
        nz = np.sqrt(np.clip(1 - u * u - v * v, 0, 1))
        return inside, u, v, nz
    cv.add("face", "skin", face)
    def fringe(X, Y):
        dx = X - CX
        u = dx / 6.6; v = (Y - 10.0) / 6.6
        saw = np.abs(((dx + 0.6) / 2.4) % 1 - 0.5) * 2         # 0 at strand tips, 1 between
        line = 8.9 + 0.22 * dx - 1.1 * saw                      # swept toward screen-right, pointed
        line = np.where(np.abs(dx + 2.6) < 0.6, 6.4, line)      # the side part
        lock_tip = 15.2 + 0.6 * np.sin(dx * 3.0)
        locks = (np.abs(dx) > 4.55) & (Y < lock_tip)            # strands framing the face
        inside = (u * u + v * v < 1.02) & ((Y < line) | locks) & (Y > 4.0)
        nz = np.sqrt(np.clip(1 - u * u - v * v, 0.05, 1))
        return inside, u, v, nz
    cv.add("fringe", "hair", fringe)
    return cv

def render(cv, outfit=()):
    from garment import add_shapes, shape_edges
    add_shapes(cv, outfit)          # gear forms that reach past her body (hoods, capes)
    # hair: strand streaks and a glossy sheen ring
    mods = np.zeros(cv.owner.shape)
    hair = cv.mask("hair_back", "fringe")
    xs, ys = cv.Xc, cv.Yc
    theta = np.arctan2(xs - CX + 1.0, ys - 2.5)
    clump = np.sin(theta * 11.0)
    mods[hair] += 0.13 * clump[hair]
    ring = hair & (np.abs(np.hypot((xs - CX) / 6.4, (ys - 10.2) / 6.6) - 0.68) < 0.075) & (ys < 9.5) & (clump > -0.35)
    mods[ring] += 0.32
    inner = cv.mask("fringe") & (np.abs(xs - CX) > 4.4) & (ys > 10)
    mods[inner] -= 0.12
    mods[hair] -= 0.18
    face = cv.mask("face", "neck")
    fn = cv.normal[face]; fn[:, :2] *= 0.45; fn[:, 2] = np.sqrt(1 - (fn[:, :2] ** 2).sum(-1))
    cv.normal[face] = fn
    mods[face] += 0.12
    legs = cv.mask("torso", "thigh-1", "thigh1") & (ys > 33)
    arms = cv.mask("torso", "upperarm-1", "upperarm1") & (ys < 25.5) & (np.abs(xs - CX) > 3.5)
    tone, mat = shade(cv, RAMPS, mods=mods, ambient=0.08, gamma=1.35,
                      smooth=[(legs, 1.1), (arms, 0.9)])
    # under-chin shadow on neck, cleavage, underbust, inner arm/thigh separation
    nk = cv.mask("neck"); tone[nk & (ys < 16.2)] -= 2
    tone = contact_shadows(cv, tone, [
        (["torso"], ["breast-1", "breast1"]),
        (["torso"], ["upperarm-1", "upperarm1", "forearm-1", "forearm1", "hand-1", "hand1"], ys > 24.5),
        (["upperarm-1", "upperarm1"], ["breast-1", "breast1"]),
        (["thigh-1"], ["thigh1"], ys > 41),
        (["breast-1"], ["breast1"]),
        (["face"], ["fringe"]),
        (["hair_back"], ["face"]),
        (["neck"], ["face"]),
        (["torso"], ["neck"]),
    ])
    tone = np.maximum(tone, 1)
    img = {}
    for y in range(H):
        for x in range(W):
            if cv.owner[y, x] >= 0:
                img[(x, y)] = RAMPS[mat[y, x]][min(tone[y, x], len(RAMPS[mat[y, x]]) - 1)]
    from garments_heroine import base_for
    # base layer, always on, unless the outfit replaces it (or one half of it) with
    # something that covers the same (Garment.replaces / replaces_base; linted for R-COVER)
    for g in base_for(outfit, "front"):
        g.paint(cv, tone, img, RAMPS)
    for g in sorted(outfit, key=lambda g: g.layer):   # armor over it
        g.paint(cv, tone, img, RAMPS)
    shape_edges(cv, outfit, img, RAMPS)
    img.update(outline(cv, np.where(cv.owner >= 0, mat, None), LINES))
    face_details(img)
    cleavage(img)
    # close pinholes: a lone background pixel boxed in by the sprite becomes outline
    for y in range(H):
        for x in range(W):
            if (x, y) not in img and sum((x + dx, y + dy) in img for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))) >= 3:
                img[(x, y)] = LINES["skin"]
    return img

def cleavage(img):
    sk = RAMPS["skin"]
    for y in range(22, 26):
        for x, t in ((23, 3), (24, 2)):
            c = img.get((x, y))
            if c in sk:
                img[(x, y)] = sk[t]

def face_details(img):
    hr, ey, lp, wh, sk = RAMPS["hair"], RAMPS["eye"], RAMPS["lip"], RAMPS["white"], RAMPS["skin"]
    # eyes, 4 wide, under an arched lash: ends dip a row, middle stays high
    for outer, o2, i2, inner in ((19, 20, 21, 22), (28, 27, 26, 25)):
        img[(o2, 10)] = hr[0]; img[(i2, 10)] = hr[0]
        img[(outer, 11)] = hr[0]; img[(inner, 11)] = hr[2]
        img[(o2, 11)] = wh[2]; img[(i2, 11)] = ey[2]
        # brows: arched, light enough to sit softly under the fringe
        img[(o2, 8)] = hr[4]; img[(i2, 8)] = hr[4]
        img[(outer, 9)] = hr[4]; img[(inner, 9)] = hr[3]
    # nose: shadow on the right of the tip
    img[(24, 13)] = sk[2]
    # lips (2px mouth, darker corner, highlight on the lower lip)
    img[(23, 14)] = lp[2]; img[(24, 14)] = lp[1]; img[(22, 14)] = sk[3]
    # navel
    for q, t in (((24, 33), 2), ((24, 34), 3)):   # only on bare skin (a garment may cover it)
        if img.get(q) in sk: img[q] = sk[t]

def to_image(img, w=W, h=H):
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    px = im.load()
    for (x, y), c in img.items():
        if 0 <= x < w and 0 <= y < h:
            c = c.lstrip("#")
            px[x, y] = (int(c[0:2], 16), int(c[2:4], 16), int(c[4:6], 16), 255)
    return im

if __name__ == "__main__":
    im = to_image(render(build()))
    im.save("front_1x.png")
    big = im.resize((W * 10, H * 10), Image.NEAREST)
    bg = Image.new("RGBA", big.size, (64, 64, 64, 255)); bg.alpha_composite(big)
    bg.save(sys.argv[1] if len(sys.argv) > 1 else "front_10x.png")
