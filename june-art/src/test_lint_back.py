"""Proves lint_back's own checks fire when broken.
Run from src/:  PYTHONPATH=.:../../art-pipeline/tools python3 test_lint_back.py"""
import june_front as J
import june_pose as P
import june_back as B
import lint_back as LB

base, cv = P.render(B.back({}))
assert not LB.silhouette(base) and not LB.noface(base)
# B-SIL: her body one pixel wider on one side
wide = dict(base); wide.update({(x + 1, y): c for (x, y), c in base.items() if y > 60 and x > 60})
assert LB.silhouette(wide), "B-SIL did not fire"
# B-NOFACE: a lip pixel on the back of her head
lip = dict(base); lip[(42, 20)] = J.RAMPS["lip"][1]
assert LB.noface(lip), "B-NOFACE did not fire"
# B-BEHIND: arms put back in front of her body
pose = B.back({}); assert not LB.behind_ok(pose, cv, base)
front = dict(pose, arm_layer={-1: "front", 1: "front"})
px2, cv3 = P.render(front)
assert LB.behind_ok(front, cv3, px2), "B-BEHIND (layer) did not fire"
orig = B.arm_edges; B.arm_edges = lambda cv, img: None
px3, cv4 = P.render(B.back({})); B.arm_edges = orig
assert LB.behind_ok(B.back({}), cv4, px3), "B-BEHIND (edge) did not fire"
# R-COVER (seat): no briefs
bare = B.back({}); bare["under_pieces"] = [("torso", lambda x, y, p: 54.6 < y < 59.4)]
spr, cv2 = LB.sprite("bare", bare)
import sprite_lint as L
iss, _ = L.run(spr, LB.base_checks(cv2, True))
assert any(i.rule == "R-COVER" for i in iss), "R-COVER did not fire"
# B-DETAIL / B-HEAD: an outfit with no back detail, and with a changed head
orig = B.outfit_details
B.outfit_details = lambda img, o: None
_, iss, _ = LB.lint_outfit("sunday_turquoise", "A")
B.outfit_details = orig
assert any(i.rule == "B-DETAIL" for i in iss), "B-DETAIL did not fire"
print("ok: B-SIL, B-NOFACE, B-BEHIND, R-COVER, B-DETAIL fire")
