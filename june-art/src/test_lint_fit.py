"""Proves lint_fit's own checks fire when broken: F-SHOES, F-KNEES, F-GLOVES, F-SEXY, F-LOCK.
Run from src/:  PYTHONPATH=.:../../art-pipeline/tools python3 test_lint_fit.py"""
import lint_fit as LF
import june_fit as F


def fires(rule, oid, pn, view="front", patch=None):
    saved = {}
    if patch:
        for k, v in patch.items():
            saved[k] = getattr(F, k); setattr(F, k, v)
    try:
        _, issues, _ = LF.lint(oid, pn, view)
    finally:
        for k, v in saved.items():
            setattr(F, k, v)
    ok = any(i.rule == rule for i in issues)
    print(("ok   " if ok else "FAIL ") + f"{rule} fires on {oid} {pn}")
    return ok


orig_recipe = F.recipe
results = [
    fires("F-SHOES", "housedress", "stand_B", patch={"IN_BED": ("bed", "sleep", "stand")}),
    fires("F-KNEES", "housedress", "sit_A", patch={"sit_skirt": lambda o: dict(o, skirt=dict(o["skirt"], hem=100.0))}),
    fires("F-GLOVES", "sunday_navy", "cook_B", patch={"recipe": lambda *a, **k: dict(orig_recipe(*a, **k), gloves=True)}),
    fires("F-SEXY", "nightgown", "stand_B", patch={"recipe": lambda *a, **k: dict(orig_recipe(*a, **k), neck="round", cleavage=False)}),
]
import june_outfits as O
real = O.outfit
O.outfit = lambda oid: {**real(oid), (0, 0): "#000000"}
lk = LF.lock_check("gingham"); O.outfit = real
print(("ok   " if lk else "FAIL ") + "F-LOCK fires when standing differs from the locked outfit")
results.append(bool(lk))
raise SystemExit(0 if all(results) else 1)
