"""Proves the outfit checks fire when broken: O-HEAD, O-SHOES, O-BODY.
Run from src/:  PYTHONPATH=.:../../art-pipeline/tools python3 test_lint_outfits.py"""
import june_front as J
import june_outfits as O
import lint_june as LJ
import lint_outfits as LO

px = O.render("housedress", "A")
assert not LO.head_same(px) and not LO.body_fit(px)
bad = dict(px); bad[(42, 20)] = "#000000"
assert LO.head_same(bad), "O-HEAD should fire when a head pixel changes"
bare = {q: c for q, c in px.items() if q[1] < 144}
spr = LJ.to_sprite("no shoes", J.build(), bare)
assert LO.shoes(spr), "O-SHOES should fire without shoes"
bulky = dict(px)
for y in range(40, 50):
    for x in (8, 9, 74, 75):
        bulky[(x, y)] = J.LINES["cl_pink"]
assert LO.body_fit(bulky), "O-BODY should fire on shoulder bulk"
print("3/3 outfit checks fire")
