"""Garment system tests: armor layers over the always-on base bikini, rides
along with the rig in every animation frame, and frames still pass the linter.
Uses a throwaway test material, not approved art. Run: python3 test_garments.py"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "tools", "lint"))
import front, rig_side as R, poses as A, lint_heroine as H, sprite_lint as L
from garment import Garment, Cover, Strap

front.RAMPS["test_armor"] = ["#1a1a22", "#2a2a36", "#3c3c4c", "#525266", "#6a6a82", "#8484a0", "#a2a2bc"]
front.LINES["test_armor"] = "#101016"
H.CLOTH.add("test_armor")
# a chest plate over the cup, and a strap from the plate down the back to the hip
PLATE = Garment("test plate", "test_armor", layer=1, pieces=[
    Cover({"breast"}, lambda x, y, p: True),
    Cover({"torso"}, lambda x, y, p: 20.5 < y < 28.5 and x > 21.0),
    Strap((19.2, 36.0), (21.0, 28.0), bone="body", hosts={"torso"}),
])

def sprite(cv, px):
    parts = {(x, y): cv.parts[cv.owner[y, x]][0] for y in range(cv.h) for x in range(cv.w) if cv.owner[y, x] >= 0}
    return L.Sprite("t", cv.w, cv.h, dict(px), parts, front.RAMPS, front.LINES)

fails = 0
def check(ok, msg):
    global fails
    fails += not ok
    print(("PASS " if ok else "FAIL ") + msg)

# 1. armor paints over the base layer; the base still shows where armor doesn't cover
cv = R.build(R.REST); base = R.render(cv)
cv2 = R.build(R.REST); armored = R.render(cv2, outfit=[PLATE])
arm_px = [p for p, c in armored.items() if c in front.RAMPS["test_armor"]]
bik_px = [p for p, c in armored.items() if c in front.RAMPS["bikini"]]
check(len(arm_px) > 25, f"armor painted ({len(arm_px)} px)")
check(len(bik_px) > 10, f"base bikini still visible below the armor ({len(bik_px)} px)")
check(not [p for p in arm_px if p not in base], "armor never paints outside her body")

# 2. armor rides with the rig, and every frame still passes the linter
total = bad = 0
for name in A.ANIM:
    fails_, notes, n = H.anim_issues(name, outfit=[PLATE])
    total += n; bad += len(fails_)
    for fn, iss in fails_:
        print("   ", fn, [i.rule + " " + i.message for i in iss])
    for p in [A.plant(q) for q in A.frames(name)]:
        cv = R.build(p, A.FRAME, A.ORIGIN); px = R.render(cv, outfit=[PLATE])
        bad += sum(c in front.RAMPS["test_armor"] for c in px.values()) < 20
check(bad == 0, f"armor present and lint-clean in all {total} animation frames")
print(f"\n{'ALL PASS' if not fails else str(fails) + ' FAILED'}")
sys.exit(1 if fails else 0)
