"""Proves the pose checks fire: P-HEAD when a pose loses its face drawing,
R-COVER when the underwear is missing in a pose.  PYTHONPATH=. python3 test_lint_poses.py"""
import june_pose as P
import lint_poses as LP


def rules(name):
    _, issues, _ = LP.lint(name)
    return {i.rule for i in issues}


orig_face, orig_paint = P.face_features, P.paint
try:
    LP.rest_head(None)                       # the reference face, drawn properly
    P.face_features = lambda n: (lambda img, bare: None)
    assert "P-HEAD" in rules("sit_A"), "P-HEAD did not fire"
finally:
    P.face_features = orig_face; LP._rest_heads.clear()
try:
    P.paint = lambda *a, **k: None
    assert "R-COVER" in rules("model_A"), "R-COVER did not fire"
finally:
    P.paint = orig_paint
print("ok: P-HEAD and R-COVER fire")

# v2 checks
import poses_june as PJ
orig_sep = P.separate
try:
    P.separate = lambda cv, img, pose: None
    assert "R-SEP" in rules("stand_B"), "R-SEP did not fire"
finally:
    P.separate = orig_sep
PJ.POSES["_t_grip"] = dict(PJ.POSES["stand_B"], grip=(1,))
orig_cap = P.capsule


def short_neck(ax, ay, bx, by, ra, rb):       # the v1 bug: the neck stops short of the chin
    if (ax, by) == (P.CX, 41):
        return orig_cap(ax, ay + 9, bx, by, ra, rb)
    return orig_cap(ax, ay, bx, by, ra, rb)
try:
    assert "P-GRIP" in rules("_t_grip"), "P-GRIP did not fire"
    P.capsule = short_neck
    PJ.POSES["_t_neck"] = dict(PJ.BED_A, props_mid=PJ.blanket(68, 102))   # torso foreshortened: the v1 gap case
    assert "P-NECK" in rules("_t_neck"), "P-NECK did not fire"
finally:
    P.capsule = orig_cap
    del PJ.POSES["_t_grip"]
    PJ.POSES.pop("_t_neck", None)
print("ok: R-SEP, P-GRIP and P-NECK fire")
