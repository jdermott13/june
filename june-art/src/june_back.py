"""June seen from behind (back views review v1, 7 Dec 2026).

Front + back views only (decided 7 Dec): the back view is used when she walks
away from you into a room (arriving), works at the stove against the back wall,
and turns straight round to face you when you tap Talk (v2: no over-the-shoulder
glance; the person's note 7 Dec: it would need a real rear 3/4 head).

UNIVERSAL BACK RULE (the person, 7 Dec): from behind, her arms and hands are
layered BEHIND her hips, seat, body and clothes, so they're partly hidden by them,
with a dark separating edge along the overlap (the universal overlap rule).

Built on the same rig as the front poses (june_pose.py): the locked body forms,
moved by bones, with the back of her head drawn instead of her face. The body's
outline is the locked one (from straight behind her silhouette is the same), so
turning around never makes her jump in size or shape.

Every look question has an A and a B (OPTIONS); CHOSEN holds the picks once
approved.  back(pose, **picks) turns any pose dict into its back view.
Run from src/:  PYTHONPATH=. python3 june_back.py OUT.png   (quick strip)
"""
import sys
import numpy as np
import june_front as J
import june_pose as P
import poses_june as PJ
from forms import ellipse, union, capsule

CX, HY = J.CX, J.HY
SK = J.RAMPS["skin"]
HAIR = J.RAMPS["hair"]

OPTIONS = {
    "hair": {"label": "Her hair from behind",
             "A": "A row of rolled curls all along the bottom (a 1950s set)",
             "B": "Smooth, turned under, with the side curls only (like the front)"},
    "body": {"label": "Her back and seat",
             "A": "Soft: spine and shoulder blades, a quiet seat",
             "B": "Curvier: rounder seat, a soft crease under it, dimples low on her back"},
}
CHOSEN = {"hair": "A", "body": "B"}          # the person's picks (7 Dec): hair 1A, seat 2B


# ------------------------------------------------------------------ the back of her head
CROWN = (CX + 1.5, 7.0)          # where her hair parts from (head coordinates); swept to her side


_FRONT_HAIR = None


def front_hair():
    """the locked front view's whole hair silhouette (head coordinates), mirrored:
    from behind, the side she sweeps her hair to is on the other hand"""
    global _FRONT_HAIR
    if _FRONT_HAIR is None:
        cv = J.build()
        m = cv.mask("hair_back", "fringe", "locks", "rolls") | cv.mask("face")
        m = m[:, ::-1].copy()
        for y in range(m.shape[0]):          # solid from side to side (no face or neck hole)
            xs = np.nonzero(m[y])[0]
            if len(xs):
                m[y, xs[0]:xs[-1] + 1] = True
        _FRONT_HAIR = m
    return _FRONT_HAIR


def _crown_mass(bottom):
    """the hair from the crown down: the front view's head silhouette (so her head
    is the same size and shape from either side), ending at `bottom` with a
    turned-under edge"""
    sil = front_hair()

    def f(X, Y):
        xi = np.clip(np.floor(X).astype(int), 0, J.W - 1)
        yi = np.clip(np.floor(Y).astype(int) + HY, 0, J.H - 1)
        dx = X - CX
        edge = bottom - 2.2 * (np.abs(dx) / 15.0) ** 2
        inside = sil[yi, xi] & (Y < edge) & (Y < 34)
        inside |= sil[yi, xi] & (Y < edge) & (np.abs(dx) < 15.5)
        u = dx / 16.0; v = (Y - 21.0) / 19.0
        nx, ny = u, v * 0.7
        turn = np.clip((Y - (edge - 3.0)) / 3.0, 0, 1)        # the ends turn under
        ny = ny + 0.55 * turn
        nz = np.sqrt(np.clip(1 - nx * nx - ny * ny, 0.05, 1))
        n = np.sqrt(nx * nx + ny * ny + nz * nz)
        return inside, nx / n, ny / n, nz / n
    return f


def _curl_row():
    """rolled curls across the nape, meeting the side rolls of the front view"""
    specs = [(0.0, 38.6, 3.6, 3.2), (6.4, 38.4, 3.7, 3.3), (12.8, 38.0, 4.8, 4.4), (16.4, 35.0, 3.0, 3.4)]
    shapes = []
    for ox, oy, rx, ry in specs:
        for s in ((1,) if ox == 0 else (-1, 1)):
            shapes.append(ellipse(CX + s * ox, oy, rx, ry))
    return union(*shapes)


def head(hair):
    """pose['back_head'] for option `hair`"""
    def add(cv, look, T):
        if hair == "A":
            cv.add("hair_back", "hair", _crown_mass(37.0), T=T)
            cv.add("rolls", "hair", _curl_row(), T=T)
        else:
            cv.add("hair_back", "hair", _crown_mass(39.5), T=T)
            cv.add("rolls", "hair", J._rolls(look), T=T)
    return add


CURLS_A = [(0.0, 38.6), (6.4, 38.4), (12.8, 38.0), (16.4, 35.0)]
CURLS_B = [(12.8, 38.0), (8.6, 39.5), (16.4, 35.0)]


def hair_mods(hair):
    """strands flowing from the crown, a shine band across the back of the head,
    and spiral texture on every curl (replaces the front's hair texture)"""
    def mods_fn(cv, mods):
        lx, ly = cv.local[..., 0], cv.local[..., 1]
        hm = cv.mask("hair_back")
        rl = cv.mask("rolls")
        dx, dy = lx - CROWN[0], ly - CROWN[1]
        ang = np.arctan2(dx, np.maximum(dy, 0.5))
        r = np.hypot(dx, dy)
        strands = np.sin(ang * 14 + 0.35 * np.sin(r * 0.5))
        m = np.zeros_like(mods)
        m += 0.09 * strands
        # shine: a soft band across the curve of the head, broken by the strands
        band = np.abs(np.hypot((lx - CX) / 12.5, (ly - 21) / 15.0) - 0.62) < 0.075
        m += np.where(band & (strands > -0.3) & (ly < 17), 0.30, 0.0)
        m -= np.where(r < 1.6, 0.12, 0.0)                      # the crown's little whorl
        # a soft shadow where the hair falls into the turned-under ends
        mods[hm] = (m - 0.10)[hm]
        curls = CURLS_A if hair == "A" else CURLS_B
        cm = np.zeros_like(mods)
        for ox, oy in curls:
            for s in ((1,) if ox == 0 else (-1, 1)):
                rr = np.hypot(lx - (CX + s * ox), ly - oy)
                a = np.arctan2(ly - oy, s * (lx - (CX + s * ox)))
                near = rr < 5
                cm[near] += (0.16 * np.sin(a + rr * 1.6))[near]
        mods[rl] = (cm - 0.08)[rl]
    return mods_fn


# ------------------------------------------------------------------ her back and seat
SEAT = {    # her seat's two cheeks: (centre x off the middle, centre y, half width,
           #   half height above / below the centre, exponent)
    # v4 (the person's note): lowest point raised and the bottom rounder (less triangular)
    "A": (6.4, 84.0, 7.4, 9.0, 7.6, 2.3),       # soft: a quieter, flatter seat
    "B": (6.6, 84.3, 7.9, 10.0, 8.6, 2.2),      # curvier: rounder and fuller
}


def _cheek(s, body):
    """one round cheek: a soft superellipse whose lower edge is the smooth curve
    under the cheek (rising from the hip, lowest under its middle, up to the centre)"""
    ox, cy, rx, ry_top, ry_bot, e = SEAT[body]
    cx = CX + s * ox

    def f(X, Y):
        u = (X - cx) / rx; v = np.where(Y > cy, (Y - cy) / ry_bot, (Y - cy) / ry_top)
        inside = (np.abs(u) ** e + np.abs(v) ** e < 1) & (Y > 74) & (s * (X - CX) > 0)
        # v4: gentler normals (the person's note: the seat's shading was too strong)
        # v5: 20% stronger than v4 (the person's note on 2B)
        nx = u * 0.66; ny = np.where(v > 0, v * 0.66, v * 0.30)        # the top melts into her back
        nz = np.sqrt(np.clip(1 - nx * nx - ny * ny, 0.04, 1))
        return inside, nx, ny, nz
    return f


def seat_forms(body):
    def add(cv, rig, T):
        for s in (-1, 1):
            cv.add(f"seat{s}", "skin", _cheek(s, body), T=T)
    return add


def seat_smooth(cv):
    """the cheeks' tops blend into her back with no seam; their lower curve stays crisp"""
    ly = cv.local[..., 1]
    return [(cv.mask("torso", "seat-1", "seat1") & (ly < 86), 2.2)]


def seat_shadows(cv):
    ly = cv.local[..., 1]
    return [(["thigh-1", "thigh1"], ["seat-1", "seat1"]),            # the fold under each cheek
            (["torso"], ["seat-1", "seat1"], ly > 87)]               # only round the lower curve


def body_mods(body):
    """light and shadow on her back (in her own body coordinates, so it follows the pose)"""
    def mods_fn(cv, mods):
        lx, ly = cv.local[..., 0], cv.local[..., 1]
        tm = cv.mask("torso")
        d = lx - CX
        m = np.zeros_like(mods)
        # spine: a soft groove from between the shoulder blades to the small of her back
        m -= np.where((np.abs(d) < 1.2) & (ly > 44) & (ly < 68), 0.10, 0.0)
        # shoulder blades: lit on the outer curve, a little shade along the inner edge
        for s in (-1, 1):
            u, v = (d - s * 6.8) / 4.6, (ly - 48.5) / 5.2
            rr = u * u + v * v
            m += np.where(rr < 1, 0.06 * (1 - rr) - 0.10 * np.clip(-s * u, 0, 1) * (rr > 0.45), 0.0)
        mods[tm] += m[tm]
    return mods_fn


def seat_curve(x):
    """the round lower curve of each cheek (where her briefs' leg openings sit),
    lowest under its middle, a little notch up at the centre"""
    d = abs(x - CX)
    return 93.0 + 2.6 * np.cos(np.clip((d - 6.0) / 7.5, -1, 1) * np.pi / 2) - 1.2 * max(0.0, 1.5 - d) - 0.45 * max(0.0, d - 10.0)


def under_pieces(kind=None):
    """her base underwear from behind: the bra's back band (with hooks) and straps,
    and the seat of her high-waisted briefs.
    kind="thong": REVIEW ONLY (the person's note 7 Dec, to judge her seat's shape):
    a narrow waistband and a string down the centre instead of the briefs"""
    def strap(x, y):
        d = abs(x - CX)
        sx = 8.6 + (55.0 - y) * 0.10              # straps run up the shoulder blades to the shoulders
        return abs(d - sx) < 1.0 and 39.0 < y < 56.0

    leg = seat_curve

    def torso_bits(x, y, part):
        d = abs(x - CX)
        band = 54.6 < y < 59.4 and d < 13.6
        if kind == "thong":
            waist = 70.5 - 0.08 * d < y < 72.6 - 0.08 * d
            string = d < 0.8 and y > 72 or d < 1.6 and y > 72 and y < 74.5 - 0.0
            return band or strap(x, y) or waist or string
        briefs = 67.5 < y < leg(x)
        return band or strap(x, y) or briefs

    def seat_bit(x, y, part):
        if kind == "thong":
            return abs(x - CX) < 0.8 or 70.5 < y < 72.6
        return True                     # the briefs cover each cheek: their leg openings follow its curve

    def thigh_bit(x, y, part):
        return False
    return [("torso", torso_bits), ("seat", seat_bit), ("thigh", thigh_bit)]


def details(body):
    """hand-placed pixels: bra hooks, the seam line down her briefs, back dimples"""
    def fn(cv, img):
        names = P._owner_names(cv)
        UN = P.RAMPS["under_" + J.DEFAULT["under"]]
        WH = J.RAMPS["apron"] if "apron" in J.RAMPS else UN
        for y in range(cv.h):
            for x in range(cv.w):
                n = names[y, x]
                if n != "torso":
                    continue
                lx, ly = cv.local[y, x]
                seam = int(np.floor(lx)) == int(CX)
                c = img.get((x, y))
                if c in UN:
                    t = UN.index(c)
                    if seam and 56.0 < ly < 59.0:              # hook-and-eye closure
                        img[(x, y)] = UN[min(6, t + 2)] if int(ly) % 2 else UN[max(1, t - 2)]
                    elif seam and 76.0 < ly < 95.0:            # the seat seam
                        img[(x, y)] = UN[max(1, t - 2)]
                    elif seam and 68.0 < ly < 76.0:
                        img[(x, y)] = UN[max(1, t - 1)]
                elif c in SK:
                    if seam and 43.0 < ly < 67.0:              # spine
                        img[(x, y)] = SK[max(1, SK.index(c) - 1)]
                    if body == "B" and int(np.floor(abs(lx - CX))) == 3 and 65.0 < ly < 66.0:
                        img[(x, y)] = SK[max(1, SK.index(c) - 1)]          # the two dimples above her briefs
        # the cleft between her cheeks (a line where they meet, below the thong string or briefs seam)
        for y in range(cv.h):
            for x in range(cv.w):
                n = names[y, x]
                if n not in ("seat-1", "seat1"):
                    continue
                c = img.get((x, y))
                other = "seat1" if n == "seat-1" else "seat-1"
                touch = any(0 <= x + dx < cv.w and names[y, x + dx] == other for dx in (-1, 1))
                if touch and c in SK:
                    img[(x, y)] = SK[max(1, SK.index(c) - 1)]
                elif touch and c in UN:
                    img[(x, y)] = UN[max(1, UN.index(c) - 1)]
    return fn


ARM_PARTS = ("upperarm", "forearm", "hand")
SHOULDER_Y = 56.0       # above this (rest coords) the upper arm is her shoulder: no separating edge


def arm_edges(cv, img):
    """the universal overlap rule, from behind: wherever her body, hair or clothes
    are in front of an arm, the arm gets a dark edge along them (skin: the outline
    colour; a sleeve or glove: its darkest tone)"""
    names = P._owner_names(cv)
    mat_of = {c: m for m, r in J.RAMPS.items() for c in r}
    mat_of.update({c: m for m, r in P.RAMPS.items() for c in r})
    lines = set(J.LINES.values()) | set(P.LINES.values())
    base = lambda n: n.rstrip("0123456789").rstrip("-")
    edits = {}
    for (x, y), c in img.items():
        n = names[y, x]
        if base(n) not in ARM_PARTS or c in lines:
            continue
        if base(n) == "upperarm" and cv.local[y, x][1] < SHOULDER_Y:
            continue                    # the shoulder flows into the upper arm (the person's note 7 Dec)
        i = cv.owner[y, x]
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            qx, qy = x + dx, y + dy
            if not (0 <= qx < cv.w and 0 <= qy < cv.h):
                continue
            m = names[qy, qx]; j = cv.owner[qy, qx]
            if j <= i or not m or base(m) in ARM_PARTS or base(m) in P.PROPS or m in ("pot", "stew", "spoon", "steam"):
                continue
            mt = mat_of.get(c)
            if mt is None:
                continue
            edits[(x, y)] = J.LINES["skin"] if mt == "skin" else (P.RAMPS.get(mt) or J.RAMPS[mt])[1]
            break
    img.update(edits)


def behind(pose):
    """every arm layer moved behind her body (the universal back rule); a held
    prop's hand is still drawn over what it holds (grip)"""
    p = dict(pose)
    p["arm_layer"] = {s: "behind_head" for s in (-1, 1)}
    p["front_arms"] = ()
    return p


def back(pose=None, hair=None, body=None, under=None):
    """the back view of `pose` (a pose dict for june_pose.render).
    under="thong": a review-only thong instead of her briefs, to judge her seat"""
    pose = behind(pose or {})
    hair = hair or CHOSEN["hair"]; body = body or CHOSEN["body"]
    hm, bm, extra = hair_mods(hair), body_mods(body), pose.get("extra_mods")

    def mods(cv, m):
        hm(cv, m); bm(cv, m)
        if extra:
            extra(cv, m)
    bd = details(body)

    def all_details(cv, img):
        bd(cv, img)
        arm_edges(cv, img)
    pose.update(back=True, back_head=head(hair), extra_mods=mods, under_pieces=under_pieces(under),
                back_details=all_details, face=None, body_forms=seat_forms(body), smooth_fn=seat_smooth,
                shadows=lambda cv, extra=list(pose.get("shadows", [])): extra + seat_shadows(cv))
    return pose


# ------------------------------------------------------------------ back-view poses
POSES = {}
POSES["stand_A"] = {}                                                   # arms relaxed at her sides (the locked stance)
POSES["stand_B"] = dict(PJ.POSES["stand_B"], arm_layer={-1: "mid/back", 1: "mid/back"},
                        front_arms=())                                  # hands clasped in front: from behind only her elbows show
for i in range(1, 5):                                                   # walking away: the front walk, seen from behind
    w = dict(PJ.POSES[f"walk_{i}"]); w.pop("face", None)
    POSES[f"walk_{i}"] = w

STEAM = ["#6c7376", "#98a0a3", "#bac2c5", "#d4dbdd", "#e6edee", "#f2f7f7", "#fafdfd"]
P.RAMPS["steam"] = STEAM; P.LINES["steam"] = "#9aa0a4"


POT_X = 10.5          # v3 (the person's note): the pot sits further from her, so her arm can reach out


def _pot_beside(rig):
    return PJ.union(PJ.ellipse(POT_X, 79.5, 9, 2.3), PJ.box(POT_X - 9, 79.5, POT_X + 9, 89.0))


def stir(option, frame):
    """at the stove, back to you, stirring. A: beside the pot (it shows); B: square in
    front of the burner (the pot is hidden by her; her elbow and the steam move)"""
    if option == "A":
        tgt = ((19.5, 75.5), (22.5, 77.0))[frame]
        base = {"behind": ("pot",), "grip": (-1,), "arm_layer": {-1: "mid"},
                "arm": {1: (-28, 105, 20, 0.62)},                         # free hand on her hip
                "props": PJ.props([
                    ("pot", "pot", _pot_beside),
                    ("stew", "stew", lambda rig: PJ.ellipse(POT_X, 79.6, 7.4, 1.4)),
                    ("spoon", "wood", lambda rig: PJ.grip(PJ.hand_at(rig, -1), (POT_X + 2.0, 80.0), back=2.5))])}
        return PJ.with_arms(base, {-1: (tgt, 0.9)})        # a long, relaxed reach (less foreshortened)
    # B: both forearms reach in front of her (hidden); the stirring elbow circles
    up = (-22, -30)[frame]
    sx = (23.0, 21.0)[frame]           # steam curling up past her shoulder
    base = {"arm": {-1: (up, 95, 0, 0.45), 1: (-10, 80, 0, 0.45)},
            "arm_layer": {-1: "mid/back", 1: "mid/back"},
            "props": PJ.props([
                ("steam", "steam", lambda rig, sx=sx: PJ.union(PJ.ellipse(sx, 38.0, 2.3, 3.0), PJ.ellipse(sx - 1.8, 32.0, 1.9, 2.6), PJ.ellipse(sx + 0.4, 26.5, 1.4, 2.1)))])}
    return base


for o in "AB":
    for f in (0, 1):
        POSES[f"stir_{o}{f + 1}"] = stir(o, f)


def render(pose=None, w=J.W, h=J.H, **picks):
    img, cv = P.render(back(pose, **picks), w, h)
    return img, cv


if __name__ == "__main__":
    from PIL import Image
    ims = []
    for hair in "AB":
        for body in "AB":
            img, _ = render({}, hair=hair, body=body)
            ims.append(P.to_image(img, J.W, J.H))
    out = Image.new("RGBA", (J.W * len(ims) * 4, J.H * 4), (200, 200, 204, 255))
    for i, im in enumerate(ims):
        out.alpha_composite(im.resize((J.W * 4, J.H * 4), Image.NEAREST), (i * J.W * 4, 0))
    out.save(sys.argv[1] if len(sys.argv) > 1 else "/tmp/back.png")


# ------------------------------------------------------------------ outfits from behind
# The 6 locked outfits keep their front exactly; these recipes add what only shows
# from behind. A and B per outfit (review question), CHOSEN_OUTFITS holds the picks.
OUTFIT_BACKS = {
    "housedress": {"label": "House dress: apron ties",
                   "A": dict(label="A big apron bow with long tails", back_neck="high", apron_bow="big"),
                   "B": dict(label="A small neat apron bow", back_neck="high", apron_bow="small")},
    "gingham": {"label": "Cherry gingham: the back",
                "A": dict(label="Square back neckline, 3 white buttons", back_neck="square", back_buttons=(53, 57, 61), button_col="cl_white"),
                "B": dict(label="High back, the white belt tied in a bow", back_neck="high", belt_bow="small")},
    "sunday_navy": {"label": "Sunday navy: the back",
                    "A": dict(label="White sash bow + little covered buttons", back_neck="high", belt_bow="big",
                              back_buttons=(44, 47, 50, 53, 56, 59), button_col="cloth"),
                    "B": dict(label="Row of little covered buttons", back_neck="high", back_buttons=(44, 47, 50, 53, 56, 59), button_col="cloth")},
    "sunday_turquoise": {"label": "Sunday turquoise sheath: the back",
                         "A": dict(label="Zipper and a kick pleat at the hem", back_neck="high", zipper=True, vent=True),
                         "B": dict(label="Low V back ending in a zipper", back_neck="vback", vent=True, zipper=True)},
    "nightgown": {"label": "Nightgown from behind (a little sexy)",
                  "A": dict(label="Low scooped back, bare shoulder blades", back_neck="lowscoop", scoop_bow=True),
                  "B": dict(label="Hem rides up over her seat", back_neck="high", back_rise=10.0)},
    "nightshirt": {"label": "Nightshirt from behind (a little sexy)",
                   "A": dict(label="Yoke and pleat, tails curve up at the sides", back_neck="high", yoke=True),
                   "B": dict(label="Shorter hem: her briefs peek out", back_neck="high", yoke=True, back_rise=13.0, rise_flat=True)},
}
# the person's picks (7 Dec, v1 review): 6A, 7A, 8A + 8B's buttons, 9B with a zipper
# ending instead of the bow, 10A with the bow moved, 11B reworked
CHOSEN_OUTFITS = {"housedress": "A", "gingham": "A", "sunday_navy": "A", "sunday_turquoise": "B",
                  "nightgown": "A", "nightshirt": "B"}


def outfit(oid, option=None, legwear=None, **picks):
    """June from behind in locked outfit `oid` with back details `option`"""
    import june_outfits as O
    name, op = O.CHOSEN[oid]
    b = dict(OUTFIT_BACKS[oid][option or CHOSEN_OUTFITS[oid]]); b.pop("label")
    b.update(picks)
    return O.render(name, op, view="back", back=b, legwear=legwear)


def back_neck_ok(o, x, y):
    """True where the bodice covers her back (below the back neckline)"""
    d = abs(x - CX)
    n = o.get("back_neck", "high")
    if n == "square":
        return y > 50.5 if d < 7.5 else y > 40.0
    if n == "vback":
        return y > 41.0 + 14.0 * max(0.0, 1 - d / 8.5)
    if n == "lowscoop":
        return y > 40.0 + 17.0 * max(0.0, 1 - (d / 11.0) ** 2)
    return y > 40.5


def _bow(img, cx, cy, R, big):
    """a tied bow at (cx, cy): two loops, the knot, two tails; R = the colour ramp"""
    if big:
        loops = {(-4, -1): 4, (-3, -2): 5, (-2, -1): 4, (-3, -1): 3, (-4, 0): 3, (-3, 0): 2, (-2, 0): 3, (-3, 1): 2,
                 (3, -1): 4, (2, -2): 5, (1, -1): 4, (2, -1): 3, (3, 0): 3, (2, 0): 2, (1, 0): 3, (2, 1): 2,
                 (-1, -1): 5, (0, -1): 5, (-1, 0): 4, (0, 0): 4}
        tails = [(-1, 1), (-1, 2), (-2, 3), (-2, 4), (-2, 5), (-3, 6), (-3, 7), (-3, 8), (-3, 9),
                 (0, 1), (0, 2), (1, 3), (1, 4), (1, 5), (2, 6), (2, 7), (2, 8), (2, 9)]
        outline_ = [(-5, -1), (-5, 0), (-4, -2), (-3, -3), (-2, -2), (4, -1), (4, 0), (3, -2), (2, -3), (1, -2),
                    (-4, 1), (-3, 2), (3, 1), (2, 2), (-1, -2), (0, -2)]
    else:
        loops = {(-3, -1): 4, (-2, -1): 5, (-2, 0): 3, (-3, 0): 2, (2, -1): 4, (1, -1): 5, (1, 0): 3, (2, 0): 2,
                 (-1, -1): 5, (0, -1): 5, (-1, 0): 4, (0, 0): 4}
        tails = [(-1, 1), (-2, 2), (-2, 3), (0, 1), (1, 2), (1, 3)]
        outline_ = [(-4, -1), (-4, 0), (-3, -2), (-2, -2), (3, -1), (3, 0), (2, -2), (1, -2), (-3, 1), (2, 1)]
    line = None
    for k, v in J.LINES.items():
        if J.RAMPS.get(k) is R:
            line = v
    line = line or "#2e2a26"
    for (dx, dy) in outline_:
        q = (cx + dx, cy + dy)
        if q in img:
            img[q] = line
    for (dx, dy), t in loops.items():
        img[(cx + dx, cy + dy)] = R[t]
    for i, (dx, dy) in enumerate(tails):
        img[(cx + dx, cy + dy)] = R[4 if i % 3 else 3]
        side = 1 if dx >= 0 else -1                 # a dark edge on the outer side of each tail
        q = (cx + dx + side, cy + dy)
        if q in img and img[q] not in R:
            img[q] = line
    for dx in (-3, 2) if big else (-2, 1):
        img[(cx + dx, cy + (10 if big else 4))] = line


def outfit_paint(cv, tone, img, o, paint):
    """cloth pieces that only show from behind (called from june_outfits.render)"""
    if o.get("apron"):        # the apron's waistband ties across the small of her back
        paint(cv, tone, img, "cl_white", [("torso", lambda x, y, p: 61.5 < y < 64.5)], shift=0)
    if o.get("yoke"):         # shirt back: a curved yoke seam across the shoulder blades, a box pleat below it
        R = J.RAMPS[o["cloth"]]
        names = P._owner_names(cv)
        for (x, y), c in list(img.items()):
            if c not in R or names[y, x] != "torso":
                continue
            d = abs(x + 0.5 - CX)
            ys = 46.0 + 0.012 * d * d                          # the seam dips gently to the shoulders
            if d < 12.5 and int(round(ys)) == y:
                img[(x, y)] = R[max(1, R.index(c) - 1)]
            elif d < 12.5 and int(round(ys)) + 1 == y:         # the cloth puffs a little under the seam
                img[(x, y)] = R[min(6, R.index(c) + 1)]
            elif 48 <= y <= 64 and int(d) == 3:                # the pleat's two folds, fading out
                img[(x, y)] = R[max(1, R.index(c) - (1 if y < 58 else 0))]
    if o.get("back_rise"):    # the raised hem's edge: a dark turned-under line over what shows below
        R = J.RAMPS[o["cloth"]]
        cl = set(R)
        for (x, y), c in list(img.items()):
            b = img.get((x, y + 1))
            if c in cl and b is not None and b not in cl and b not in J.LINES.values() and 85 < y:
                img[(x, y)] = J.LINES[o["cloth"]]
    if o.get("legwear") == "nylons":      # seamed nylons: the seam runs up the back of each leg
        NY = J.RAMPS["cl_nylon"]
        names = P._owner_names(cv) if hasattr(cv, "rig") else None
        for s in (-1, 1):
            for y in range(98, 147):
                x = int(CX + s * (5.2 if y < 112 else 5.0 - (y - 112) * 0.02)) - (1 if s < 0 else 0)
                if img.get((x, y)) in NY:
                    img[(x, y)] = NY[1]
            for y in range(143, 147):        # the darker reinforced heel
                for dx in range(-2, 2):
                    x = int(CX + s * 4.6) + dx
                    if img.get((x, y)) in NY:
                        img[(x, y)] = NY[max(1, NY.index(img[(x, y)]) - 1)]


def outfit_details(img, o):
    """bows, buttons, zipper, pleat: hand-placed pixels"""
    cx = int(CX)
    W_ = J.RAMPS["cl_white"]
    C = J.RAMPS[o["cloth"]]
    if o.get("apron_bow"):
        _bow(img, cx, 63, W_, o["apron_bow"] == "big")
    if o.get("belt_bow"):
        _bow(img, cx, 63, J.RAMPS[o["belt"]] if o.get("belt") else W_, o["belt_bow"] == "big")
    if o.get("back_buttons"):
        R = W_ if o.get("button_col") == "cl_white" else C
        for y in o["back_buttons"]:
            img[(cx - 1, y)] = R[5]; img[(cx, y)] = R[3] if R is W_ else R[6]
    if o.get("zipper"):            # from the top of the back (or the point of a V back) to the small of her back
        top = next((y for y in range(41, 70) if img.get((cx, y)) in C), 42)
        for y in range(top, 72):
            if img.get((cx, y)) in C:
                img[(cx, y)] = C[1]
        img[(cx, top)] = J.RAMPS["cl_pearl"][3]; img[(cx, top + 1)] = J.RAMPS["cl_pearl"][2]
    if o.get("vent"):
        hem = int(o["skirt"]["hem"])
        for y in range(hem - 8, hem):
            if img.get((cx, y)) in C:
                img[(cx, y)] = C[1]
            if img.get((cx - 1, y)) in C:
                img[(cx - 1, y)] = C[max(1, C.index(img[(cx - 1, y)]) + 1) if C.index(img[(cx - 1, y)]) < 6 else 6]
    if o.get("v_bow"):
        _bow(img, cx, 55, C, False)
    if o.get("scoop_bow"):
        _bow(img, cx, 58, C, False)      # at the bottom point of the scoop


def shoe_backs(img, style, colour):
    """shoes from behind: the heel counter, a little heel, the strap ends at her ankles"""
    R = J.RAMPS["shoe_" + colour]
    for s in (-1, 1):
        fx = int(CX + s * 4.9) - (1 if s < 0 else 0)
        for x in range(fx - 3, fx + 4):
            for y in range(158, 140, -1):            # sole / heel along the bottom
                if img.get((x, y)) in R:
                    img[(x, y)] = R[1] if abs(x - fx) <= 1 or style == "slippers" else R[2]
                    break
        if style == "maryjane":
            sk = J.RAMPS["skin"]; NY = J.RAMPS["cl_nylon"]; WH = J.RAMPS["cl_white"]
            for x in (fx - 3, fx - 2, fx + 2, fx + 3):  # the strap wraps round to the buckle at the side
                if img.get((x, 147)) in set(sk) | set(NY):
                    img[(x, 147)] = R[3]
