"""Lint for June's reaction poses (june_react.py): the same checks as her fitted outfits
(lint_fit: palette, pinholes, specks, outline, seams, coverage, face visible, adult
proportions, P-HEAD, P-GRIP, R-SEP, F-SHOES), plus for the planned undress reveal:
  R-NONIP   each nipple point (rest coords, r 2.5 px) is covered by cloth or her arm
            (the person's rule, 7 Dec: a tasteful partial reveal, never nipples)
  R-REVEAL  the reveal really is partial: her briefs stay on, and below the bust is clothed
For the undress poses the breast zones of R-COVER are replaced by R-NONIP.
Run from src/:  PYTHONPATH=.:../../art-pipeline/tools:../../art-pipeline/src python3 lint_react.py"""
import sys
import numpy as np
import sprite_lint as L
import june_front as J
import june_pose as P
import june_react as RX
import lint_fit as LF
import lint_poses as LP
import lint_june as LJ

QUICK = sys.argv[1].split(",") if len(sys.argv) > 1 and sys.argv[1] != "-" else None
ONLY = sys.argv[2].split(",") if len(sys.argv) > 2 else None      # outfits to lint (run them in parallel)
CLOTH = {m for m in P.RAMPS if m not in LJ.BODY}
# every outfit gets every pose the game uses (RX.GAME); housedress + nightgown also get the review-only options
OUTFITS = {oid: QUICK or sorted(set(RX.GAME) | (set(RX.R) if oid in ("housedress", "nightgown") else set()))
           for oid in ("housedress", "nightgown", "gingham", "nightshirt", "sunday_turquoise", "sunday_navy")}
if ONLY:
    OUTFITS = {k: v for k, v in OUTFITS.items() if k in ONLY}


def nonip(cv, spr):
    """every pixel of her breast forms within 2.5 px of a nipple point is cloth or arm"""
    bad = []
    names = P._owner_names(cv)
    SK = set(J.RAMPS["skin"]) | {J.LINES["skin"]}
    for y in range(cv.h):
        for x in range(cv.w):
            n = names[y, x]
            if not n.startswith(("breast", "torso")):
                continue
            lx, ly = cv.local[y, x]
            if any(np.hypot(lx - nx, ly - ny) < 2.5 for nx, ny in RX.NIPPLE) and spr.pixels.get((x, y)) in SK:
                bad.append(L.Issue("R-NONIP", f"bare skin at a nipple point ({x},{y})", [(x, y)]))
    return bad[:3]


def reveal_ok(cv, spr):
    bad = []
    names = P._owner_names(cv)
    under = set(J.RAMPS["under_" + J.DEFAULT["under"]])
    SK = set(J.RAMPS["skin"])
    for y in range(cv.h):
        for x in range(cv.w):
            if names[y, x] != "torso":
                continue
            lx, ly = cv.local[y, x]
            if 58 < ly < 95 and abs(lx - J.CX) < 10 and spr.pixels.get((x, y)) in SK:
                bad.append(L.Issue("R-REVEAL", f"bare skin below the bust ({x},{y})", [(x, y)]))
                break
    return bad[:3]


def lint(oid, pn):
    img, cv = RX.fit(oid, pn)
    pose = cv.rig.pose
    spr = LF.sprite(f"{oid} {pn}", cv)
    zones = LP.zones(cv)
    undress = pn in RX.UNDRESS
    if undress:
        zones = {k: v for k, v in zones.items() if "breast" not in k}
    if LP.REST_FACE is None:
        LP.REST_FACE = LP.face_count(LP.sprite("stand_A", {})[0])
    names = {n for n, _ in cv.parts if n in {m for m, _ in J.build().parts}}
    checks = [(L.palette, {}), (L.pinholes, {}), (L.specks, {}), (L.outline_closed, {}),
              (L.seams, {"allowed": LF.SEAMS}), (L.coverage, {"zones": zones, "materials": CLOTH}),
              (L.face_visible, {"face_parts": {"face"}, "rest_count": LP.REST_FACE, "min_frac": 0.9})]
    if pn not in RX.BENT_LEG:
        checks.append((L.proportions, {"head_parts": {"face"}, "min_heads": 5.5, "body_parts": names}))
    issues, passed = L.run(spr, checks)
    extra = [("P-GRIP", LP.grip_ok(pose, cv)), ("P-HEAD", LP.head_same(pn, pose, cv, spr)),
             ("R-SEP", LP.sep_ok(pose, cv, spr)), ("F-SHOES", LF.shoes(cv, spr))]
    if undress:
        extra += [("R-NONIP", nonip(cv, spr)), ("R-REVEAL", reveal_ok(cv, spr))]
    for rule, found in extra:
        issues += found
        if not found:
            passed.append(rule)
    return spr, issues, passed


def run(verbose=True):
    problems, passed = [], set()
    for oid, names in OUTFITS.items():
        for pn in names:
            spr, issues, ok = lint(oid, pn)
            if verbose and issues:
                print(L.report(spr, issues, ok))
            problems += [(oid, pn, i.rule, i.message) for i in issues]
            passed |= set(ok)
    return problems, sorted(passed)


if __name__ == "__main__":
    problems, passed = run()
    print("passed:", " ".join(passed))
    print(f"\n{len(problems)} problem(s)")
    for p in problems:
        print("  ", *p)
    sys.exit(1 if problems else 0)
