"""Lint for June's outfits: June's normal checks (lint_june.checks, dressed) on
every outfit option, plus
  O-HEAD   her head (face, hair) is pixel-identical to the locked sprite: an outfit never touches it
  O-SHOES  every outfit has shoes on both feet (standing rule: outfits always have shoes)
  R-FACE   checked on the face with its features wiped (as in lint_expressions.py)
  O-BODY   the outfit doesn't change her silhouette above the waist by more than a few px
           (clothes fit the locked body; no shoulder pads or bulk)
Run from src/:  PYTHONPATH=. python3 lint_outfits.py      (exit 1 on any failure)"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
PIPE = os.environ.get("PIPELINE_ROOT", os.path.join(HERE, "..", "..", "art-pipeline"))
sys.path.insert(0, os.path.join(PIPE, "tools"))
import sprite_lint as L
import june_front as J
import lint_june as LJ
import june_outfits as O

HEAD_BOX = (20, 0, 64, 37)        # x0, y0, x1, y1: hair + face, above the shoulders' cloth line
_locked = None


def locked():
    global _locked
    if _locked is None:
        _locked = J.render(J.build(), dress=True)
    return _locked


def head_same(px):
    x0, y0, x1, y1 = HEAD_BOX
    ref = locked()
    bad = [(x, y) for y in range(y0, y1) for x in range(x0, x1) if px.get((x, y)) != ref.get((x, y))]
    return [L.Issue("O-HEAD", f"{len(bad)} head pixels differ from the locked sprite", bad)] if bad else []


def shoes(spr):
    out = []
    for s, xr in ((-1, range(30, 42)), (1, range(42, 54))):
        n = sum(1 for x in xr for y in range(144, 160) if (spr.material((x, y)) or "").startswith("shoe_"))
        if n < 12:
            out.append(L.Issue("O-SHOES", f"{'left' if s < 0 else 'right'} foot has no shoe ({n} px)"))
    return out


def body_fit(px):
    ref = locked()
    bad = [(x, y) for y in range(37, 62) for x in range(J.W) if ((x, y) in px) != ((x, y) in ref)]
    return [L.Issue("O-BODY", f"silhouette above the waist differs by {len(bad)} px (limit 6)", bad)] if len(bad) > 6 else []


def lint(name, option, o=None, legwear=None):
    cv = J.build(); px = O.render(name, option, o=o, legwear=legwear)
    spr = LJ.to_sprite(f"june {name} {option}", cv, px)
    issues, passed = L.run(spr, [c for c in LJ.checks(dict(J.DEFAULT), dressed=True) if c[0] is not L.face_brightness])
    # R-FACE is about lighting: checked on the lit face with the (locked, dark) features
    # wiped, the same way lint_expressions does, because the locked face sits at the limit
    orig = J.face_details
    J.face_details = lambda img, look: None
    try:
        wiped = LJ.to_sprite("face lighting", cv, O.render(name, option, o=o, legwear=legwear))
    finally:
        J.face_details = orig
    fi, fo = L.run(wiped, [c for c in LJ.checks(dict(J.DEFAULT), dressed=True) if c[0] is L.face_brightness])
    issues += fi; passed += fo
    for rule, found in (("O-HEAD", head_same(px)), ("O-SHOES", shoes(spr)), ("O-BODY", body_fit(px))):
        issues += found
        if not found:
            passed.append(rule)
    return spr, issues, passed, px


def run(verbose=True):
    problems, passed = [], set()
    cases = [(n, op, None) for n in O.ORDER for op in ("A", "B") if op in O.OUTFITS[n]]
    cases += [(n, "A", lw) for n in ("housedress", "nightgown", "nightshirt") for lw in ("nylons", "socks")]
    for n, op, lw in cases:
            spr, issues, ok, _ = lint(n, op, legwear=lw)
            if verbose:
                print(L.report(spr, issues, ok))
            problems += [(n, op, lw, i.rule, i.message) for i in issues]
            passed |= set(ok)
    return problems, sorted(passed)


if __name__ == "__main__":
    problems, _ = run()
    sys.exit(1 if problems else 0)
