"""Lint for June's back views: June's normal checks (palette, pinholes, specks,
outline, seams, coverage) on every back sprite, plus
  B-SIL     standing from behind, her body's outline is the locked front outline pixel
            for pixel, and her head's outline is within 1 px per row (mirrored), so
            turning around never makes her jump in size or shape (and R-ADULT carries over)
  B-NOFACE  no eye, lip or blush colours in a back view (v2: no over-the-shoulder glance)
  B-BEHIND  universal back rule (the person, 7 Dec): her arms are layered behind her
            body, hips, seat and clothes, with a dark edge wherever they meet
  B-HEAD    in every outfit the back of her head is pixel-identical to the plain back view
  B-DETAIL  every outfit has its own back detail (bow, buttons, zipper, yoke, low back...)
  O-SHOES   shoes on both feet (standing rule), from behind too
  R-COVER   her seat is always covered (briefs or cloth)
  R-SEP / P-GRIP on the posed ones (walking, at the stove), as lint_poses
Run from src/:  PYTHONPATH=. python3 lint_back.py      (exit 1 on any failure)"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
PIPE = os.environ.get("PIPELINE_ROOT", os.path.join(HERE, "..", "..", "art-pipeline"))
sys.path.insert(0, os.path.join(PIPE, "tools"))
import sprite_lint as L
import june_front as J
import june_pose as P
import june_back as B
import lint_poses as LP
import lint_outfits as LO

FACE_COLS = set(J.RAMPS["iris"]) | set(J.RAMPS["lip"]) | set(J.RAMPS["white"]) | set(J.RAMPS["blush"])


def seat_zone(cv):
    out = []
    for y in range(cv.h):
        for x in range(cv.w):
            if cv.owner[y, x] < 0 or cv.parts[cv.owner[y, x]][0] not in ("torso", "seat-1", "seat1"):
                continue
            lx, ly = cv.local[y, x]
            if 72 <= ly < 92 and abs(lx - J.CX) < 9:
                out.append((x, y))
    return {"seat": out}


def sprite(name, pose):
    img, cv = P.render(pose)
    parts = {(x, y): cv.parts[cv.owner[y, x]][0] for y in range(cv.h) for x in range(cv.w) if cv.owner[y, x] >= 0}
    return L.Sprite(name, cv.w, cv.h, dict(img), parts, P.RAMPS, P.LINES), cv


def silhouette(px, ref=None):
    """B-SIL against the locked front sprite"""
    ref = ref or J.render(J.build())
    bad = [(x, y) for y in range(44, J.H) for x in range(J.W) if ((x, y) in px) != ((x, y) in ref)]
    for y in range(0, 44):
        a = [x for x in range(J.W) if (x, y) in px]; b = [x for x in range(J.W) if (x, y) in ref]
        if bool(a) != bool(b) or (a and (abs(a[0] - (J.W - 1 - b[-1])) > 1 or abs(a[-1] - (J.W - 1 - b[0])) > 1)):
            bad.append((a[0] if a else 0, y))
    return [L.Issue("B-SIL", f"outline differs from the locked front at {len(bad)} px", bad)] if bad else []


def noface(px):
    bad = [q for q, c in px.items() if c in FACE_COLS]
    return [L.Issue("B-NOFACE", f"{len(bad)} face-feature pixels in a back view", bad)] if bad else []


def behind_ok(pose, cv, px):
    """B-BEHIND: arm forms come before her body forms, and every arm pixel touching
    a form in front of it carries the separating edge"""
    names = P._owner_names(cv)
    base = lambda n: n.rstrip("0123456789").rstrip("-")
    idx = {n: i for i, (n, _) in enumerate(cv.parts)}
    arms = [i for i, (n, _) in enumerate(cv.parts) if base(n) in B.ARM_PARTS]
    body = [i for i, (n, _) in enumerate(cv.parts) if base(n) in ("torso", "thigh", "skirt", "seat")]
    grip = {f"hand{q}" for q in pose.get("grip", ())}
    issues = []
    late = [cv.parts[i][0] for i in arms if body and i > min(body) and cv.parts[i][0] not in grip]
    if late:
        issues.append(L.Issue("B-BEHIND", f"drawn over her body: {sorted(set(late))}"))
    lines = set(J.LINES.values()) | set(P.LINES.values())
    lines |= {r[1] for k, r in J.RAMPS.items() if k.startswith("cl_")}     # a sleeve's edge is its darkest tone
    bad = []
    for (x, y), c in px.items():
        n = names[y, x]
        if base(n) not in B.ARM_PARTS or n in grip or c in lines:
            continue
        if base(n) == "upperarm" and cv.local[y, x][1] < B.SHOULDER_Y:
            continue
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            qx, qy = x + dx, y + dy
            if 0 <= qx < cv.w and 0 <= qy < cv.h and base(names[qy, qx]) in ("torso", "thigh", "skirt", "hair_back", "rolls", "seat") \
                    and cv.owner[qy, qx] > cv.owner[y, x] and px.get((qx, qy)) not in lines:
                bad.append((x, y)); break
    if bad:
        issues.append(L.Issue("B-BEHIND", f"{len(bad)} arm px meet her body with no edge", bad))
    return issues


def base_checks(cv, poseful):
    out = [(L.palette, {}), (L.pinholes, {}), (L.specks, {}), (L.outline_closed, {}),
           (L.seams, {"allowed": LP.SHADOWS + [("hair_back", "rolls"), ("seat", "thigh"), ("seat", "torso"), ("seat", "seat")]}),
           (L.coverage, {"zones": seat_zone(cv), "materials": {m for m in P.RAMPS if m not in {"skin", "hair", "iris", "lip", "white", "blush"}}})]
    return out


def lint_pose(name, pose, review_only=False):
    spr, cv = sprite(name, pose)
    checks = base_checks(cv, True)
    if review_only:          # the review thong leaves her seat bare on purpose (never in the game)
        checks = [c for c in checks if c[0] is not L.coverage]
    issues, passed = L.run(spr, checks)
    extra = [("B-NOFACE", noface(spr.pixels)), ("B-BEHIND", behind_ok(pose, cv, spr.pixels))]
    if not pose.get("arm") and not pose.get("leg"):
        extra.append(("B-SIL", silhouette(spr.pixels)))
    extra += [("R-SEP", LP.sep_ok(pose, cv, spr)), ("P-GRIP", LP.grip_ok(pose, cv))]
    for rule, found in extra:
        issues += found
        if not found:
            passed.append(rule)
    return spr, issues, passed


_plain = {}


def plain_back(hair):
    if hair not in _plain:
        _plain[hair] = P.render(B.back({}, hair=hair))[0]
    return _plain[hair]


def lint_outfit(oid, option, legwear=None):
    import june_outfits as O
    px = B.outfit(oid, option, legwear=legwear)
    cv = O.render.last_cv
    name, op = O.CHOSEN[oid]
    parts = {(x, y): cv.parts[cv.owner[y, x]][0] for y in range(cv.h) for x in range(cv.w) if cv.owner[y, x] >= 0}
    spr = L.Sprite(f"back {oid} {option}", J.W, J.H, dict(px), parts, J.RAMPS, J.LINES)
    issues, passed = L.run(spr, [(L.palette, {}), (L.pinholes, {}), (L.specks, {}), (L.outline_closed, {}),
                                 (L.coverage, {"zones": seat_zone(cv), "materials": {m for m in J.RAMPS if m not in {"skin", "hair", "iris", "lip", "white", "blush"}}})])
    ref = plain_back(B.CHOSEN["hair"])
    head_bad = [(x, y) for y in range(0, 38) for x in range(J.W) if px.get((x, y)) != ref.get((x, y))]
    plain = O.render(name, op, view="back", back={"back_neck": "high"}, legwear=legwear)
    changed = sum(1 for q in set(px) | set(plain) if px.get(q) != plain.get(q))
    found = [("B-HEAD", [L.Issue("B-HEAD", f"{len(head_bad)} head pixels differ from the plain back view", head_bad)] if head_bad else []),
             ("B-DETAIL", [] if changed >= 8 else [L.Issue("B-DETAIL", f"only {changed} px of back detail")]),
             ("O-SHOES", LO.shoes(spr)), ("B-NOFACE", noface(px)), ("B-BEHIND", behind_ok({}, cv, px))]
    for rule, f in found:
        issues += f
        if not f:
            passed.append(rule)
    return spr, issues, passed


def run(verbose=True):
    problems, passed = [], set()
    jobs = []
    for body in "AB":
        jobs.append((f"stand body {body}", B.back({}, body=body), False))
        jobs.append((f"stand body {body} (review thong)", B.back({}, body=body, under="thong"), True))
    for n, p in B.POSES.items():
        jobs.append((n, B.back(p), False))
    for name, pose, ro in jobs:
        spr, issues, ok = lint_pose(name, pose, ro)
        if verbose:
            print(L.report(spr, issues, ok))
        problems += [(name, i.rule, i.message) for i in issues]
        passed |= set(ok)
    for oid in B.OUTFIT_BACKS:
        for op in "AB":
            for lw in (None, "nylons"):
                spr, issues, ok = lint_outfit(oid, op, lw)
                if verbose:
                    print(L.report(spr, issues, ok))
                problems += [(f"{oid} {op} {lw}", i.rule, i.message) for i in issues]
                passed |= set(ok)
    return problems, sorted(passed)


if __name__ == "__main__":
    problems, _ = run()
    print(f"\n{len(problems)} problem(s)")
    sys.exit(1 if problems else 0)
