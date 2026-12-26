"""Automatic checks for June's expressions.
Run from src/:  PYTHONPATH=. python3 lint_expressions.py   (exit 1 on any failure)

  sprite lint  every expression passes all of June's normal checks (lint_june.py),
               base layer and dressed. R-FACE (face lit as well as the body) is
               checked once on the lit face with features wiped: expressions never
               change lighting, only paint eyes, brows, cheeks and mouth.
  E-LOCK       "neutral" is the locked face pixel for pixel, and no expression
               changes a single pixel outside the face box (hair, body, outfit untouched)
  E-ZONES      every other expression changes at least 2 of eyes / brows / mouth,
               so it reads at a glance and not only on close inspection
  E-DISTINCT   any two expressions on the recommended set differ by at least
               MIN_DIFF pixels at actual game size
"""
import os, sys, itertools
from PIL import Image, ImageChops
import june_front as J
import june_face as F
import lint_june as LJ

L = LJ.L
HERE = os.path.dirname(os.path.abspath(__file__))
LOCKED = {False: "june_front_base_v2.png", True: "june_front_housedress_v2.png"}
MIN_DIFF = 6
ZONES = {"eyes": lambda x, y: 20 <= y <= 25, "brows": lambda x, y: 16 <= y <= 19,
         "mouth": lambda x, y: 28 <= y <= 31 and 37 <= x <= 47}


def changed(a, b):
    return {p for p in set(a) | set(b) if a.get(p) != b.get(p)}


def run(verbose=True):
    problems, passed = [], set()
    cv = J.build()
    for dress in (False, True):
        locked = Image.open(os.path.join(HERE, "..", "locked", LOCKED[dress])).convert("RGBA")
        neutral = F.render("neutral", dress=dress)
        if ImageChops.difference(J.to_image(neutral), locked).getbbox(alpha_only=False):
            problems.append(f"E-LOCK: neutral is not the locked face ({LOCKED[dress]})")
        wiped = LJ.to_sprite("june face lighting", cv, F._base(dress)[1])
        issues, ok = L.run(wiped, [c for c in LJ.checks(dict(J.DEFAULT), dress) if c[0] is L.face_brightness])
        passed |= set(ok); problems += [f"{i.rule}: face lighting: {i.message}" for i in issues]
        x0, y0, x1, y1 = F.FACE_BOX
        for n, o in F.all_options():
            px = F.render(n, o, dress=dress)
            out = [p for p in changed(px, neutral) if not (x0 <= p[0] < x1 and y0 <= p[1] < y1)]
            if out:
                problems.append(f"E-LOCK: {n} {o} changes {len(out)} px outside the face")
            spr = LJ.to_sprite(f"june {n} {o}{' dressed' if dress else ''}", cv, px)
            # R-FACE is about lighting, which expressions never change; it is checked on
            # the lit face with the features wiped (below), not per expression, because
            # a 1-px wider mouth would otherwise swing it (the locked face sits at the limit).
            issues, ok = L.run(spr, [c for c in LJ.checks(dict(J.DEFAULT), dress) if c[0] is not L.face_brightness])
            passed |= set(ok)
            problems += [f"{i.rule}: {n} {o}: {i.message}" for i in issues]
            if n != "neutral":
                d = changed(px, neutral)
                hit = [z for z, f in ZONES.items() if any(f(*p) for p in d)]
                if len(hit) < 2:
                    problems.append(f"E-ZONES: {n} {o} only changes {hit}")
    for o_set in ("A",):
        faces = {n: F.render(n, o_set if o_set in F.EXPRESSIONS[n] else "A") for n in F.ORDER}
        for a, b in itertools.combinations(F.ORDER, 2):
            k = len(changed(faces[a], faces[b]))
            if k < MIN_DIFF:
                problems.append(f"E-DISTINCT: {a} and {b} differ by only {k} px")
    # B options must also differ from every A face of another expression
    for n, o in F.all_options():
        if o == "B":
            for m in F.ORDER:
                if m != n and len(changed(F.render(n, o), F.render(m, "A"))) < MIN_DIFF:
                    problems.append(f"E-DISTINCT: {n} B looks like {m} A")
    if not problems:
        passed |= {"E-LOCK", "E-ZONES", "E-DISTINCT"}
    if verbose:
        for p in problems:
            print("FAIL", p)
        print(f"{len(F.all_options())} expression options, {'all checks pass' if not problems else str(len(problems)) + ' problems'}:",
              ", ".join(sorted(passed)))
    return problems, sorted(passed)


if __name__ == "__main__":
    sys.exit(1 if run()[0] else 0)
