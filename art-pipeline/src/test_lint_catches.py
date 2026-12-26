"""Proof that the linter catches the defects found by hand during the heroine
design session. Each case breaks the approved art in one way and asserts the
matching rule fires (and the clean art passes). Run: python3 test_lint_catches.py"""
import copy, sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'tools', 'lint'))
import lint_heroine as H
import sprite_lint as L
from front import RAMPS

SK, BK = RAMPS["skin"], RAMPS["bikini"]

def fresh():
    (f, fc), (s, sc) = H.views()
    return {"front": (f, fc), "side": (s, sc)}

BASE = fresh()

def case(view):
    spr, checks = BASE[view]
    return copy.deepcopy(spr), checks

def rules(spr, checks):
    issues, _ = L.run(spr, checks)
    return {i.rule for i in issues}

def pick(spr, pred):
    return [p for p in sorted(spr.pixels) if pred(p)]

def recolor(spr, pts, ramp, tone):
    for p in pts:
        spr.pixels[p] = ramp[tone]
    spr.__post_init__()

# ------------------------------------------------------------------ cases
def arm_through_waistband():
    """Side v1 bug: waistband painted across the arm that hangs in front of it."""
    spr, ch = case("side")
    arm = pick(spr, lambda p: spr.parts.get(p) in ("forearm",) and p[1] in (36, 37))
    recolor(spr, arm, BK, 3)
    return spr, ch, "R-LAYER"

def halter_gap():
    """Front v7 bug: strap stops short of the cup."""
    spr, ch = case("front")
    strap = pick(spr, lambda p: spr.material(p) == "bikini" and p[1] in (20, 21) and p[0] < 24)
    recolor(spr, strap, SK, 4)
    return spr, ch, "R-ATTACH"

def thigh_pelvis_seam():
    """Front v2 bug: dark line where the thighs meet the pelvis."""
    spr, ch = case("front")
    line = pick(spr, lambda p: str(spr.parts.get(p, "")).startswith("thigh") and spr.material(p) == "skin"
                and spr.parts.get((p[0], p[1] - 1)) == "torso")
    recolor(spr, line, SK, 1)
    return spr, ch, "R-SEAM"

def waist_pinhole():
    """Front v5 bug: background showing through between arm and waist."""
    spr, ch = case("front")
    del spr.pixels[(16, 31)]  # a one-pixel hole in the outline between arm and waist
    return spr, ch, "R-PIN"

def one_sided_cup():
    """Front v4 bug: the cup shape only reads on one breast."""
    spr, ch = case("front")
    half = pick(spr, lambda p: spr.parts.get(p) == "breast1" and spr.material(p) == "bikini" and p[1] < 25)
    recolor(spr, half, SK, 5)
    return spr, ch, "R-PAIR"

def dark_face():
    """Front v2 note: face so dark it reads as evil."""
    spr, ch = case("front")
    face = pick(spr, lambda p: spr.parts.get(p) == "face" and spr.material(p) == "skin")
    for p in face:
        spr.pixels[p] = SK[max(1, spr.tone(p) - 3)]
    spr.__post_init__()
    return spr, ch, "R-FACE"

def exposed():
    """Content rule: a gear combination that leaves a private zone bare."""
    spr, ch = case("front")
    groin = pick(spr, lambda p: spr.material(p) == "bikini" and p[1] >= 37)
    recolor(spr, groin, SK, 4)
    return spr, ch, "R-COVER"

def off_palette():
    spr, ch = case("side")
    p = next(p for p in sorted(spr.pixels) if spr.material(p) == "skin")
    spr.pixels[p] = "#ff00ff"
    return spr, ch, "R-PAL"

def stray_pixel():
    spr, ch = case("side")
    spr.pixels[(2, 2)] = SK[3]
    return spr, ch, "R-SPECK"

def broken_outline():
    spr, ch = case("front")
    p = next(p for p in sorted(spr.pixels) if p[1] == 50 and spr.pixels[p] in spr.line_colors)
    spr.pixels[p] = SK[4]
    return spr, ch, "R-OUTLINE"

def lopsided():
    """A front view where one arm was moved: silhouette no longer mirrors."""
    spr, ch = case("front")
    for p in pick(spr, lambda p: p[0] >= 30 and 22 <= p[1] <= 42):
        del spr.pixels[p]
    return spr, ch, "R-SYM"

def chibi():
    """Proportions: squash the body under the same head and the rule fires."""
    spr, ch = case("front")
    keep = {p: c for p, c in spr.pixels.items() if p[1] < 34}
    spr.pixels = keep
    spr.parts = {p: n for p, n in spr.parts.items() if p in keep}
    return spr, ch, "R-ADULT"

def arm_over_face():
    """Slash v2 bug: raised arm tilted forward runs up across her face."""
    import poses as A, rig_side as R
    p = A.plant(dict(A.KEY["rest"], uarm=-172, farm=45))
    cv = R.build(p, A.FRAME, A.ORIGIN); px = R.render(cv)
    parts = {(x, y): cv.parts[cv.owner[y, x]][0] for y in range(cv.h) for x in range(cv.w) if cv.owner[y, x] >= 0}
    return L.Sprite("arm over face", cv.w, cv.h, px, parts, RAMPS, H.front.LINES), H.frame_checks(cv), "R-FACEVIS"

CASES = [arm_over_face, arm_through_waistband, halter_gap, thigh_pelvis_seam, waist_pinhole, one_sided_cup,
         dark_face, exposed, off_palette, stray_pixel, broken_outline, lopsided, chibi]

if __name__ == "__main__":
    fails = 0
    for view, (spr, ch) in BASE.items():
        got = rules(spr, ch)
        print(f"{'PASS' if not got else 'FAIL'}  approved {view} is clean" + (f" (got {got})" if got else ""))
        fails += bool(got)
    for fn in CASES:
        spr, ch, want = fn()
        got = rules(spr, ch)
        ok = want in got
        fails += not ok
        print(f"{'PASS' if ok else 'FAIL'}  {fn.__name__:24s} -> {want}" + ("" if ok else f"  (got {sorted(got)})"))
    print(f"\n{len(CASES) + 2 - fails}/{len(CASES) + 2} passed")
    sys.exit(1 if fails else 0)
