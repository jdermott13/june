import sys; sys.path[:0]=['/home/user/counter','/mnt/project-files/june-art/src','/mnt/project-files/art-pipeline/src','/mnt/project-files/art-pipeline/tools']
import june_fit as JF, june_pose as P, poses_june as PJ, june_rummy as RU, june_counter as JC
from v4 import build, part, ARMS, LEG2, SKL
# outer thigh edge: the crossing leg's outer side had no line (it lay against the other thigh) -> draw one
EDGE = {**{y: 18 for y in range(97, 107)}, **{y: 19 for y in range(107, 113)}}
def legs(S=5):
    o, cv, (x0, x1) = build(S)
    for y, x in EDGE.items():
        for sd in (-1, 1):
            xx = x if sd < 0 else 83 - x
            o[(xx, y)] = SKL
            o.pop((xx - 1 if sd < 0 else xx + 1, y), None)
    return o, cv, (x0, x1)
def dressed_src(oid):
    rec = JF.recipe(oid, "sit_B")
    pose = dict(PJ.POSES["sit_B"], arm=PJ.POSES["counter_part"]["arm"], front_arms=(), face="bashful")
    PJ.POSES["_v5"] = pose
    img, cv = JF.render(rec, JF.pose_dict("_v5"), "front", "_v5")
    return img, cv
def shoes(oid, S, x0, x1):
    img, cv = dressed_src(oid)
    feet = {q: c for q, c in img.items() if q[0] <= 42 and part(cv, q) in ("foot-1", "shoe-1")}
    # keep outline next to the foot
    for q, c in img.items():
        if q[0] <= 42 and q not in feet and part(cv, q) is None and q[1] >= 128 and any((q[0]+dx, q[1]+dy) in feet for dx, dy in ((1,0),(-1,0),(0,1),(0,-1))):
            feet[q] = c
    left = {(x0 + x1 - x - S, y): c for (x, y), c in feet.items()}
    return {**left, **{(83 - x, y): c for (x, y), c in left.items()}}
def fit(oid="housedress", S=5):
    L, lcv, (x0, x1) = legs(S)
    o = JF.recipe(oid, "sit_A")
    img, cv = JF.render(o, JF.pose_dict("counter_part"), "front", "counter_part")
    below = JC._cut()
    out = {q: c for q, c in img.items() if not below(q)}
    for q, c in L.items():
        if below(q) and q[1] >= 96 or (below(q) and q not in out): out[q] = c
    for q, c in L.items():
        if below(q): out.setdefault(q, c)
    # strip leftover old-leg pixels outside the new legs
    for q in list(out):
        if below(q) and q[1] >= 96 and q not in L: del out[q]
    out.update(shoes(oid, S, x0, x1))
    apron = set()
    if o.get("apron"):
        white = JF.RAMPS["cl_white"]
        for x in range(JC.GX, JC.GX + 34):
            if any(img.get((x, y)) in white for y in (92, 96, 100)): apron.add(x)
    JC.paint_roll(out, JF.RAMPS[o["cloth"]], JF.LINES.get(o["cloth"], "#2a1a1e"), o.get("print"), apron)
    for q, c in img.items():
        if below(q) and part(cv, q) in ARMS: out[q] = c
    return out
if __name__ == "__main__":
    from rv2 import show
    S = int(sys.argv[1]) if len(sys.argv) > 1 else 5
    show([legs(S)[0], fit("housedress", S)], "v5.png", crop=(8, 60, 76, 150), Z=8)

# hand-drawn: hip corner + the briefs' gusset between the parted thighs (left half x 28..41; right half mirrored x -> 83 - x)
U = JF.RAMPS["under_blush"]; UL = JF.LINES.get("under_blush", "#2e2622")
GX0 = 28
GUSSET = {
    95: "=fffffeeeeeeee",
    96: "kkkkkkkkfeeeee",
    97: "========keeeee",
    98: "=========keeee",
    99: "==========keee",
    100: "==========kddd",
    101: "===========kkk",
}
def gusset(o):
    res = dict(o)
    for y, row in GUSSET.items():
        for i, ch in enumerate(row):
            for sd in (-1, 1):
                x = GX0 + i if sd < 0 else 83 - (GX0 + i)
                if ch == "=": continue
                if ch == ".": res.pop((x, y), None); continue
                if ch == "k": res[(x, y)] = UL; continue
                v = "abcdefg".index(ch)
                if sd > 0 and ch == "f": v = 3          # right half in shade
                res[(x, y)] = U[v]
    for sd in (-1, 1):                                    # hip corner: outline at x 18, skin inside
        a, b = (18, 19) if sd < 0 else (65, 64)
        res[(a, 96)] = SKL; res[(b, 96)] = res.get((b, 97), JF.RAMPS["skin"][4])
    res[(29, 107)] = res[(54, 107)] = SKL               # close the notch at the back of the knee
    return res
def fit2(oid="housedress", S=5):
    return gusset(fit(oid, S))
