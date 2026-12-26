"""Proves E-LOCK, E-ZONES and E-DISTINCT fire when broken.
Run from src/:  PYTHONPATH=. python3 test_lint_expressions.py"""
import june_face as F
import lint_expressions as LE

def fires(rule, setup):
    saved = {k: dict(v) for k, v in F.EXPRESSIONS.items()}; orig = F._mouth
    try:
        setup()
        problems, _ = LE.run(verbose=False)
    finally:
        F.EXPRESSIONS.clear(); F.EXPRESSIONS.update(saved); F._mouth = orig
    hit = any(p.startswith(rule) for p in problems)
    print(("ok   " if hit else "MISS ") + rule); return hit

def outside():          # a mouth that also paints a pixel on her hair
    def m(img, kind):
        orig(img, kind); img[(30, 10)] = F.HR[0]
    global orig; orig = F._mouth; F._mouth = m

def copycat():          # "happy" made identical to "beaming"
    F.EXPRESSIONS["happy"] = dict(F.EXPRESSIONS["beaming"])

def mouth_only():       # an expression that only changes the mouth, by a hair
    F.EXPRESSIONS["sleepy"] = {"A": dict(eyes="open", brows="rest", mouth="soft", blush=1, label="x")}

ok = fires("E-LOCK", outside) & fires("E-DISTINCT", copycat) & fires("E-ZONES", mouth_only)
raise SystemExit(0 if ok else 1)
