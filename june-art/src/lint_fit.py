"""Lint for June's outfits fitted to her poses (june_fit.py): June's normal checks
on every outfit x pose sprite (palette, pinholes, specks, outline, seams,
coverage of the private zones, face visible, adult proportions upright), plus
  F-LOCK    standing in each outfit is the locked outfit sprite, pixel for pixel,
            front (june_outfits.outfit) and back (june_back.outfit)
  P-HEAD    her face is the locked drawing in every fitted pose (front)
  P-GRIP    held things stay in her hand (front + back)
  R-SEP     limbs crossing skin keep their separating edge (front)
  B-NOFACE / B-BEHIND   back views: no face colours; arms behind her body and clothes, with an edge
  F-SHOES   shoes on both feet wherever she isn't in bed (standing rule)
  F-KNEES   sitting in a full skirt (option A), the skirt covers both knee caps
  F-SEXY    bedtime outfits show a little: cleavage, bra or briefs visible in every pose (standing rule)
  F-GLOVES  no gloves at chores (cooking, sewing)
Run from src/:  PYTHONPATH=. python3 lint_fit.py [outfit ...]   (exit 1 on any failure)"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
PIPE = os.environ.get("PIPELINE_ROOT", os.path.join(HERE, "..", "..", "art-pipeline"))
sys.path.insert(0, os.path.join(PIPE, "tools"))
import numpy as np
import sprite_lint as L
import june_front as J
import june_fit as FT
import june_outfits as O
import june_back as BK
import june_pose as P
import lint_june as LJ
import lint_poses as LP
import lint_back as LB

CLOTH = {m for m in P.RAMPS if m not in LJ.BODY}
SEAMS = LP.SHADOWS + [("hair_back", "rolls"), ("seat", "thigh"), ("seat", "torso"), ("seat", "seat")]


def sprite(name, cv):
    flat = cv.img
    parts = {(x, y): cv.parts[cv.owner[y, x]][0] for y in range(cv.h) for x in range(cv.w) if cv.owner[y, x] >= 0}
    return L.Sprite(name, cv.w, cv.h, dict(flat), parts, P.RAMPS, P.LINES)


def lock_check(oid):
    out = []
    a, _ = FT.fit(oid, "stand_A"); b = O.outfit(oid)
    bad = [q for q in set(a) | set(b) if a.get(q) != b.get(q)]
    if bad:
        out.append(L.Issue("F-LOCK", f"standing front differs from the locked outfit at {len(bad)} px", bad))
    a, _ = FT.fit(oid, "stand_A", "back"); b = BK.outfit(oid)
    bad = [q for q in set(a) | set(b) if a.get(q) != b.get(q)]
    if bad:
        out.append(L.Issue("F-LOCK", f"standing back differs from the locked outfit back at {len(bad)} px", bad))
    return out


def shoes(cv, spr):
    out = []
    for s in (-1, 1):
        n = sum(1 for p, nm in spr.parts.items() if nm == f"shoe{s}" and (spr.material(p) or "").startswith("shoe_"))
        if n < 12:
            out.append(L.Issue("F-SHOES", f"{'left' if s < 0 else 'right'} foot has no shoe ({n} px)"))
    return out


def knees(cv, spr):
    """skin of her thighs / shins right at either knee joint (the knee cap) showing"""
    sk = set(J.RAMPS["skin"])
    kn = [cv.rig.T[f"knee_at{s}"] for s in (-1, 1)]
    bad = [p for p, nm in spr.parts.items() if nm.startswith(("thigh", "calf", "knee")) and spr.pixels.get(p) in sk
           and any((p[0] + 0.5 - kx) ** 2 + (p[1] + 0.5 - ky) ** 2 < 3.0 ** 2 for kx, ky in kn)]
    return [L.Issue("F-KNEES", f"{len(bad)} knee px show below a full skirt", bad)] if bad else []


def sexy(cv, spr):
    sk = set(J.RAMPS["skin"]); un = set(P.RAMPS["under_" + J.DEFAULT["under"]])
    cleft = [p for p, nm in spr.parts.items() if nm.startswith("breast") and spr.pixels.get(p) in sk]
    peek = [p for p in spr.pixels if spr.pixels[p] in un]
    return [] if (len(cleft) >= 6 or len(peek) >= 4) else [L.Issue("F-SEXY", "a bedtime outfit shows nothing (no cleavage, bra or briefs)")]


def gloves(cv, spr):
    wh = set(J.RAMPS["cl_white"])
    bad = [p for p, nm in spr.parts.items() if nm.startswith("hand") and spr.pixels.get(p) in wh]
    return [L.Issue("F-GLOVES", f"gloves on at a chore ({len(bad)} px)", bad)] if bad else []


def lint(oid, pn, view):
    img, cv = FT.fit(oid, pn, view)
    pose = FT.pose_dict(pn, view)
    spr = sprite(f"{oid} {view} {pn}", cv)
    if view == "front":
        zones = LP.zones(cv)
    else:
        zones = LB.seat_zone(cv)
    checks = [(L.palette, {}), (L.pinholes, {}), (L.specks, {}), (L.outline_closed, {}),
              (L.seams, {"allowed": SEAMS}), (L.coverage, {"zones": zones, "materials": CLOTH})]
    if view == "front":
        if LP.REST_FACE is None:
            LP.REST_FACE = LP.face_count(LP.sprite("stand_A", {})[0])
        checks.append((L.face_visible, {"face_parts": {"face"}, "rest_count": LP.REST_FACE, "min_frac": 0.9}))
        if pn.startswith(LP.UPRIGHT):
            names = {n for n, _ in cv.parts if n in {m for m, _ in J.build().parts}}
            checks.append((L.proportions, {"head_parts": {"face"}, "min_heads": 5.5, "body_parts": names}))
    issues, passed = L.run(spr, checks)
    extra = [("P-GRIP", LP.grip_ok(pose, cv))]
    if view == "front":
        extra += [("P-HEAD", LP.head_same(pn, pose, cv, spr)), ("R-SEP", LP.sep_ok(pose, cv, spr))]
    else:
        extra += [("B-NOFACE", LB.noface(spr.pixels)), ("B-BEHIND", LB.behind_ok(pose, cv, spr.pixels))]
    if not pn.startswith(("bed", "sleep")):     # (its own list, so the test can strip shoes in june_fit)
        extra.append(("F-SHOES", shoes(cv, spr)))
    o = FT.recipe(oid, pn, view)
    if pn.startswith(FT.SITTING) and o["skirt"]["kind"] == "gathered" and o["skirt"].get("top", 64) >= 63 \
            and FT.CHOSEN["sit"] == "A":
        extra.append(("F-KNEES", knees(cv, spr)))
    if oid in FT.NIGHTWEAR and view == "front" and not (pn == "sleep_B" and FT.CHOSEN["covers"] == "A"):
        extra.append(("F-SEXY", sexy(cv, spr)))
    if pn.startswith(FT.CHORES):
        extra.append(("F-GLOVES", gloves(cv, spr)))
    for rule, found in extra:
        issues += found
        if not found:
            passed.append(rule)
    return spr, issues, passed


def run(oids=None, verbose=True):
    problems, passed = [], set()
    for oid in oids or FT.OUTFIT_IDS:
        lk = lock_check(oid)
        problems += [(oid, "lock", i.rule, i.message) for i in lk]
        if not lk:
            passed.add("F-LOCK")
        for view in ("front", "back"):
            for pn in FT.poses_for(oid, view):
                spr, issues, ok = lint(oid, pn, view)
                if verbose and issues:
                    print(L.report(spr, issues, ok))
                problems += [(oid, f"{view} {pn}", i.rule, i.message) for i in issues]
                passed |= set(ok)
    return problems, sorted(passed)


if __name__ == "__main__":
    problems, passed = run(sys.argv[1:] or None)
    print("passed:", " ".join(passed))
    print(f"\n{len(problems)} problem(s)")
    for p in problems:
        print("  ", *p)
    sys.exit(1 if problems else 0)
