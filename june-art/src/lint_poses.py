"""Lint for June's poses: June's normal checks on every pose (palette, pinholes,
specks, outline, seams, coverage, face lighting, underwear layering), plus
  P-LOCK     the standing pose rebuilt by the rig is the locked sprite, pixel for pixel
  P-HEAD     her face and hair in every pose are the locked drawing (only shifted
             by whole pixels): a pose never redraws or distorts her face
  R-FACEVIS  no arm or prop hides her face
  R-ADULT    upright poses are still 5.5+ heads tall (sitting / in bed are shorter by nature)
  R-COVER    private zones are found in her own body coordinates, so they follow the pose
  P-NECK     no hair shows through between her chin and her neck (v2 note: lying poses)
  P-GRIP     everything she holds touches the hand holding it, and the hand is drawn over it
  R-SEP      where a limb passes in front of skin, the skin behind gets an outline along it (v2 note)
Run from src/:  PYTHONPATH=. python3 lint_poses.py      (exit 1 on any failure)"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
PIPE = os.environ.get("PIPELINE_ROOT", os.path.join(HERE, "..", "..", "art-pipeline"))
sys.path.insert(0, os.path.join(PIPE, "tools"))
import numpy as np
import sprite_lint as L
import june_front as J
import lint_june as LJ
import june_pose as P
import poses_june as PJ

UPRIGHT = ("stand", "kiss", "model", "walk", "cook")
SHADOWS = LJ.SHADOWS + [("upperarm", "upperarm"), ("forearm", "forearm"), ("hand", "hand"),
                        ("forearm", "breast"), ("hand", "breast"), ("forearm", "thigh"), ("hand", "torso"),
                        ("upperarm", "face"), ("forearm", "face"), ("hand", "face"), ("thigh", "calf"),
                        ("forearm", "torso"), ("upperarm", "torso"), ("hand", "forearm"), ("upperarm", "hand"),
                        ("foot", "calf"), ("foot", "foot"), ("calf", "calf"), ("thigh", "knee"), ("knee", "knee")]


def sprite(name, pose):
    img, cv = P.render(pose, *PJ.size(name))
    flat = cv.img                                    # before any turn: checks run upright
    parts = {(x, y): cv.parts[cv.owner[y, x]][0] for y in range(cv.h) for x in range(cv.w) if cv.owner[y, x] >= 0}
    return L.Sprite(name, cv.w, cv.h, dict(flat), parts, P.RAMPS, P.LINES), cv


def zones(cv):
    """the private zones of lint_june, looked up in each pixel's rest coordinates"""
    bu = J.BUILDS[J.DEFAULT["build"]]["bust"]; bx = 6.0 * bu ** 0.5
    rx, ry = 6.3 * bu, 5.9 * bu
    out = {"left breast": [], "right breast": [], "groin": [], "seat": []}
    names = P._owner_names(cv)
    for y in range(cv.h):
        for x in range(cv.w):
            n = names[y, x]
            if n not in ("torso", "breast-1", "breast1"):
                continue
            lx, ly = cv.local[y, x]
            for side, key in ((-1, "left breast"), (1, "right breast")):
                u, v = (lx - (J.CX + side * bx)) / rx, (ly - 51.5) / ry
                if u * u + v * v < 0.45 and v > -0.2:
                    out[key].append((x, y))
            if 84 <= ly < 93 and abs(lx - J.CX) < 3:
                out["groin"].append((x, y))
            if 74 <= ly < 84 and abs(lx - J.CX) < 6:
                out["seat"].append((x, y))
    return out


_rest_heads = {}


def rest_head(face):
    key = repr(face)
    if key not in _rest_heads:
        img, cv = P.render({"face": face})
        _rest_heads[key] = (img, P._owner_names(cv))
    return _rest_heads[key]


SKIN = set(J.RAMPS["skin"])


def head_same(name, pose, cv, spr):
    """compares the face's drawn features (eyes, brows, lips, blush, nose: every
    face pixel that isn't plain lit skin in the rest pose); lighting may differ
    (the sideways bed pose is lit for the turn)"""
    ref, ref_names = rest_head(pose.get("face"))
    ox, oy = cv.rig.head_off
    names = P._owner_names(cv)
    bad = []
    for (x, y), c in spr.pixels.items():
        if names[y, x] not in ("face",):
            continue
        rx_, ry_ = x - ox, y - oy
        if not (0 <= ry_ < J.H and 0 <= rx_ < J.W) or ref_names[ry_, rx_] != "face":
            continue
        if ref.get((rx_, ry_)) not in SKIN and ref.get((rx_, ry_)) != c:
            bad.append((x, y))
    return [L.Issue("P-HEAD", f"{len(bad)} face pixels differ from the locked face", bad)] if bad else []


def neck_ok(cv, spr):
    names = P._owner_names(cv)
    ys = [y for (x, y), n in spr.parts.items() if n == "face"]
    chin = max(ys); cx = int(round(P.CX + cv.rig.head_off[0]))
    bad = []
    for x in range(cx - 2, cx + 2):               # from the chin down to her shoulders: skin, never hair
        y = chin + 1
        while y < cv.h and names[y, x] not in ("torso", "breast-1", "breast1", "sheet", "blanket"):
            if names[y, x] in ("hair_back", ""):
                bad.append((x, y))
            y += 1
    return [L.Issue("P-NECK", f"hair shows under her chin at {len(bad)} px", bad)] if bad else []


def grip_ok(pose, cv):
    out = []
    names = P._owner_names(cv)
    props = {n for n, m in cv.parts if m in P.PROPS and n not in ("pillow", "blanket", "sheet")}
    for q in pose.get("grip", ()):
        last = max(i for i, (n, _) in enumerate(cv.parts) if n == f"hand{q}")
        hand = cv.owner == last
        near = np.zeros_like(hand)
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            near |= np.roll(np.roll(hand, dy, 0), dx, 1)
        touching = {names[y, x] for y, x in zip(*np.nonzero(near & ~hand)) if names[y, x] in props}
        if not touching:
            out.append(L.Issue("P-GRIP", f"hand{q} holds nothing (no prop touches it)"))
    return out


def sep_ok(pose, cv, spr):
    front = P.front_limbs(pose)
    forced = P.forced_front(pose)
    rp = P.rest_pairs()
    names = P._owner_names(cv)
    skin = set(J.RAMPS["skin"])
    bad = []
    for (x, y), n in spr.parts.items():
        if n not in front or spr.pixels.get((x, y)) not in skin:
            continue
        i = cv.owner[y, x]
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            qx, qy = x + dx, y + dy
            if not (0 <= qx < cv.w and 0 <= qy < cv.h):
                continue
            m = names[qy, qx]; j = cv.owner[qy, qx]
            b = lambda k: k.rstrip("0123456789").rstrip("-")
            if j < 0 or j >= i or m == n or b(m) not in P.LIMBS + ("torso", "breast"):
                continue
            if m[len(b(m)):] == n[len(b(n)):] and {b(m), b(n)} in P.CHAIN:
                continue
            if n not in forced and frozenset((m, n)) in rp:
                continue
            if spr.pixels.get((qx, qy)) in skin:
                bad.append((qx, qy))
    return [L.Issue("R-SEP", f"{len(bad)} px where a limb crosses skin with no edge", bad)] if bad else []


def face_count(spr):
    return sum(1 for p, n in spr.parts.items() if n == "face" and spr.material(p) == "skin")


REST_FACE = None


def lint(name):
    global REST_FACE
    pose = PJ.POSES[name]
    spr, cv = sprite(name, pose)
    if REST_FACE is None:
        REST_FACE = face_count(sprite("stand_A", {})[0])
    cloth = {m for m in P.RAMPS if m not in LJ.BODY}
    checks = [(L.palette, {}), (L.pinholes, {}), (L.specks, {}), (L.outline_closed, {}),
              (L.seams, {"allowed": SHADOWS}),
              (L.coverage, {"zones": zones(cv), "materials": cloth}),
              (L.overlay_hosts, {"overlay": "under_blush", "hosts": {"torso", "breast", "thigh"}}),
              (L.face_visible, {"face_parts": {"face"}, "rest_count": REST_FACE, "min_frac": 0.9})]
    if name.startswith(UPRIGHT):
        names = {n for n, _ in cv.parts if n in {m for m, _ in J.build().parts}}
        checks.append((L.proportions, {"head_parts": {"face"}, "min_heads": 5.5, "body_parts": names}))
    issues, passed = L.run(spr, checks)
    # R-FACE on the lit face with the features wiped (as lint_expressions / lint_outfits do)
    orig = P.face_features
    P.face_features = lambda n: (lambda img, bare: None)
    try:
        wiped, _ = sprite(name, pose)
    finally:
        P.face_features = orig
    fi, fo = L.run(wiped, [(L.face_brightness, {"face_parts": {"face"}, "body_parts": {"torso", "breast-1", "breast1"}})])
    issues += fi; passed += fo
    for rule, found in (("P-HEAD", head_same(name, pose, cv, spr)), ("P-NECK", neck_ok(cv, spr)),
                        ("P-GRIP", grip_ok(pose, cv)), ("R-SEP", sep_ok(pose, cv, spr))):
        issues += found
        if not found:
            passed.append(rule)
    return spr, issues, passed


def lock_check():
    a, _ = P.render({})
    b = J.render(J.build())
    bad = [q for q in set(a) | set(b) if a.get(q) != b.get(q)]
    return [L.Issue("P-LOCK", f"rig rest pose differs from the locked sprite at {len(bad)} px", bad)] if bad else []


def run(names=None, verbose=True):
    problems, passed = [], set()
    lk = lock_check()
    problems += [("rig", i.rule, i.message) for i in lk]
    if not lk:
        passed.add("P-LOCK")
    for n in names or PJ.POSES:
        spr, issues, ok = lint(n)
        if verbose:
            print(L.report(spr, issues, ok))
        problems += [(n, i.rule, i.message) for i in issues]
        passed |= set(ok)
    return problems, sorted(passed)


if __name__ == "__main__":
    problems, _ = run(sys.argv[1:] or None)
    print(f"\n{len(problems)} problem(s)")
    sys.exit(1 if problems else 0)
