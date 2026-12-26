"""Lint spec for June's front view: which automatic checks apply, with her
private zones, paired forms and the contact shadows that are there on purpose.
Run:  python3 lint_june.py     (exit code 1 on any failure)"""
import os, sys, itertools
HERE = os.path.dirname(os.path.abspath(__file__))
PIPE = os.environ.get("PIPELINE_ROOT", os.path.join(HERE, "..", "..", "art-pipeline"))
sys.path.insert(0, os.path.join(PIPE, "tools"))
import sprite_lint as L
import june_front as J

BODY = {"skin", "hair", "iris", "lip", "white", "blush"}
SHADOWS = [("torso", "breast"), ("torso", "upperarm"), ("torso", "forearm"), ("torso", "hand"),
           ("upperarm", "breast"), ("breast", "breast"), ("thigh", "thigh"), ("neck", "face"),
           ("torso", "neck"), ("upperarm", "forearm"), ("thigh", "hand"), ("thigh", "torso"),
           ("calf", "knee"), ("knee", "thigh"), ("calf", "foot"), ("forearm", "hand")]


def to_sprite(name, cv, pixels):
    parts = {(x, y): cv.parts[cv.owner[y, x]][0] for y in range(J.H) for x in range(J.W) if cv.owner[y, x] >= 0}
    return L.Sprite(name, J.W, J.H, dict(pixels), parts, J.RAMPS, J.LINES)


def zone_ellipse(cx, cy, rx, ry, vmin):
    return [(x, y) for y in range(int(cy - ry), int(cy + ry) + 1) for x in range(int(cx - rx), int(cx + rx) + 1)
            if ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 < 0.45 and (y + .5 - cy) / ry > vmin]


def checks(look, dressed=False):
    bu = J.BUILDS[look["build"]]["bust"]
    bx = 6.0 * bu ** 0.5
    zones = {
        "left breast": zone_ellipse(J.CX - bx, 51.5, 6.3 * bu, 5.9 * bu, -0.2),
        "right breast": zone_ellipse(J.CX + bx, 51.5, 6.3 * bu, 5.9 * bu, -0.2),
        "groin": [(x, y) for y in range(84, 93) for x in range(int(J.CX) - 3, int(J.CX) + 3)],
        "seat": [(x, y) for y in range(74, 84) for x in range(int(J.CX) - 6, int(J.CX) + 6)],
    }
    cloth = {m for m in J.RAMPS if m not in BODY}
    under = "under_" + look["under"]
    names = {n for n, _ in J.build(look).parts}
    out = [
        (L.palette, {}), (L.pinholes, {}), (L.specks, {}), (L.outline_closed, {}),
        (L.seams, {"allowed": SHADOWS}),
        (L.symmetry, {"axis2": int(2 * J.CX), "tol": 0.04}),
        (L.coverage, {"zones": zones, "materials": cloth}),
        (L.proportions, {"head_parts": {"face"}, "min_heads": 5.5,
                         "body_parts": names - {"skirt"}}),
        (L.face_brightness, {"face_parts": {"face"}, "body_parts": {"torso", "breast-1", "breast1"}}),
    ]
    if not dressed:
        out += [
            (L.overlay_hosts, {"overlay": under, "hosts": {"torso", "breast", "thigh"}}),
            (L.components, {"material": under, "max_count": 2}),       # bra, briefs
            (L.paired, {"material": under, "left": "breast-1", "right": "breast1"}),
            (L.paired, {"material": "skin", "left": "breast-1", "right": "breast1"}),
        ]
    return out


def lint(look, dressed=False):
    look = dict(J.DEFAULT, **look)
    cv = J.build(look); px = J.render(cv, dress=dressed)
    spr = to_sprite(f"june {look}{' dressed' if dressed else ''}", cv, px)
    issues, passed = L.run(spr, checks(look, dressed))
    return spr, issues, passed, px


VARIANTS = [dict(hair=h) for h in ("classic", "swept", "short")] + \
           [dict(build=b) for b in ("curvier", "lighter")] + \
           [dict(eyes="small")] + [dict(under=u) for u in ("blush", "ivory")]

if __name__ == "__main__":
    ok = True
    for look, dressed in [(v, False) for v in VARIANTS] + [({}, True)]:
        spr, issues, passed, _ = lint(look, dressed)
        print(L.report(spr, issues, passed))
        ok &= not issues
    sys.exit(0 if ok else 1)
