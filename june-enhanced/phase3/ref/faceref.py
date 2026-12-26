import sys, json
sys.dont_write_bytecode=True
sys.path.insert(0,"/mnt/project-files/june-art/src"); sys.path.insert(0,"/mnt/project-files/art-pipeline/src"); sys.path.insert(0,"/mnt/project-files/art-pipeline/tools")
import june_front as J, june_face as F
import poses_june as PJ
from june_scene import GLOW
recs = {n: F.EXPRESSIONS[n][F.CHOSEN[n]] for n in F.ORDER}
recs["down"] = PJ.DOWN; recs["blink"] = dict(eyes="closed", brows="rest", mouth="gentle", blush=1); recs["glow"] = GLOW["A"]
out = {}
for n, e in recs.items():
    if e.get("locked"): img = F.render("neutral", "A", dress=False)
    else:
        F.EXPRESSIONS.setdefault("_tmp", {})["A"] = e; img = F.render("_tmp", "A", dress=False)
    x0, y0, x1, y1 = F.FACE_BOX
    out[n] = {f"{x},{y}": img.get((x, y)) for y in range(y0, y1) for x in range(x0, x1)}
json.dump(out, open("ref/faces_ref.json", "w"))
print(len(out), "faces")
