"""Lint for June's lingerie sets (june_lingerie.py), front and back, on the review poses.
Normal checks (palette, pinholes, specks, outline, seams, P-HEAD) plus:
  L-NONIP   every pixel within 2.5 px of a nipple point (rest coords) is OPAQUE cloth (never sheer, never skin)
  L-GROIN   the groin zone is opaque cloth (front) / the seat centre line is cloth (back)
  L-SHEER   sheer pixels never sit near the nipple points or the groin
Run from src/: PYTHONPATH=.:../../art-pipeline/tools:../../art-pipeline/src python3 lint_lingerie.py [pose,...]"""
import sys
import numpy as np
import sprite_lint as L
import june_front as J
import june_pose as P
import june_lingerie as LG
import lint_poses as LP
import lint_fit as LF

POSES = sys.argv[1].split(",") if len(sys.argv) > 1 else ["stand_A", "model_A", "model_B", "stand_B"]


def opaque_sets(rec):
    # opaque = any lingerie cloth ramp or trim; sheer = any sheer blend (incl. stockings)
    sheer_k = [k for k in P.RAMPS if k.startswith("under_lg_") and k.endswith(("_sheer", "_hose"))]
    op_k = [k for k in P.RAMPS if k.startswith(("under_lg_", "under_acc_")) and k not in sheer_k]
    sh = set().union(*[set(P.RAMPS[k]) for k in sheer_k])
    return set().union(*[set(P.RAMPS[k]) for k in op_k]) - sh, sh


def zone_check(cv, spr, rec, view):
    op, sh = opaque_sets(rec)
    names = P._owner_names(cv)
    bad = {"L-NONIP": [], "L-GROIN": [], "L-SHEER": []}
    for y in range(cv.h):
        for x in range(cv.w):
            n = names[y, x]
            if not n or not n.startswith(("breast", "torso", "seat")):
                continue
            lx, ly = cv.local[y, x]
            c = spr.pixels.get((x, y))
            if c == "#000000" or c is None:
                continue
            near_nip = view == "front" and any(np.hypot(lx - nx, ly - ny) < 2.5 for nx, ny in LG.NIPPLE)
            groin = (view == "front" and 84 <= ly < 93 and abs(lx - J.CX) < 3) or \
                    (view == "back" and 76 <= ly < 92 and abs(lx - J.CX) < 1.0 and n.startswith("torso"))
            if near_nip and c not in op and not c.startswith("#1a12"):
                bad["L-NONIP"].append(L.Issue("L-NONIP", f"nipple zone not opaque at ({x},{y})", [(x, y)]))
            if groin and c not in op and c != J.LINES.get("under_lg_" + rec["ramp"]):
                bad["L-GROIN"].append(L.Issue("L-GROIN", f"groin/seat centre not covered at ({x},{y})", [(x, y)]))
            if c in sh and (near_nip or groin):
                bad["L-SHEER"].append(L.Issue("L-SHEER", f"sheer over a private zone ({x},{y})", [(x, y)]))
    return {k: v[:3] for k, v in bad.items()}


def lint(set_name, opt, pn, view):
    fn = LG.front if view == "front" else LG.back
    img, cv = fn(set_name, opt, pn)
    spr = LF.sprite(f"{set_name}{opt} {pn} {view}", cv)
    checks = [(L.palette, {}), (L.pinholes, {}), (L.specks, {}), (L.outline_closed, {}),
              (L.seams, {"allowed": LF.SEAMS})]
    issues, passed = L.run(spr, checks)
    rec = LG.SETS[set_name][opt]
    extra = list(zone_check(cv, spr, rec, view).items())
    if view == "front":
        extra.append(("P-HEAD", LP.head_same(pn, cv.rig.pose, cv, spr)))
    for rule, found in extra:
        issues += found
        if not found:
            passed.append(rule)
    return spr, issues, passed


if __name__ == "__main__":
    probs, ok = [], set()
    for s in LG.ORDER:
        for o in sorted(LG.SETS[s]):
            for pn in POSES:
                for view in ("front", "back"):
                    if view == "back" and pn not in ("stand_A", "stand_B"):
                        continue
                    spr, issues, passed = lint(s, o, pn, view)
                    ok |= set(passed)
                    probs += [(s + o, pn, view, i.rule, i.message) for i in issues]
    print("passed:", " ".join(sorted(ok)))
    print(len(probs), "problem(s)")
    for p in probs[:60]:
        print("  ", *p)
    sys.exit(1 if probs else 0)


def lint_extras():
    """garter + negligee over their display sets: same zone checks"""
    out = []
    for key, table in (("garter", LG.GARTER), ("negligee", LG.NEGLIGEE)):
        for o in "AB":
            u = table[o]["under"]
            for pn, view in (("stand_A", "front"), ("stand_A", "back"), ("model_A", "front")):
                img, cv = LG.render_set(*u, pose_name=pn, view=view, **{key: o})
                spr = LF.sprite(f"{key}{o} {pn} {view}", cv)
                issues, _ = L.run(spr, [(L.palette, {}), (L.pinholes, {}), (L.specks, {}), (L.outline_closed, {})])
                for v in zone_check(cv, spr, LG.SETS[u[0]][u[1]], view).values():
                    issues += [i for i in v if i.rule != "L-SHEER" or key != "negligee"] if False else v
                out += [(key + o, pn, view, i.rule, i.message) for i in issues]
    return out


if __name__ == "__main__" and "--extras" in sys.argv:
    pass
