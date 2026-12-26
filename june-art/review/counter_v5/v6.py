import sys; sys.path[:0]=['/home/user/counter','/mnt/project-files/june-art/src','/mnt/project-files/art-pipeline/src','/mnt/project-files/art-pipeline/tools']
import june_fit as JF, june_pose as P, poses_june as PJ, june_rummy as RU, june_counter as JC
import v5
from v4 import src, part, ARMS, LEG2, SKL
DX, DY = 4, -5          # person 9 Dec: each leg up 5 and in 4, thigh underside level with the crotch
def leg_parts(S=5):
    img, cv = src()
    L0 = {q: c for q, c in img.items() if q[1] >= 96 and q[0] <= 42 and part(cv, q) not in ARMS + LEG2}
    body = {q for q in L0 if part(cv, q) is not None}
    L = {q: c for q, c in L0.items() if q in body or any((q[0]+dx, q[1]+dy) in body for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)))}
    SK = JF.RAMPS["skin"]
    for q, c in list(L.items()):
        if q[1] >= 97 and c not in SK and c != SKL:
            n = [L.get((q[0]+dx, q[1])) for dx in (1, -1, 2, -2)]
            L[q] = next((v for v in n if v in SK), SK[3])
    x0 = min(x for x, y in L); x1 = max(x for x, y in L)
    left = {(x0 + x1 - x - S, y): c for (x, y), c in L.items()}
    for y, x in v5.EDGE.items():                    # outer thigh outline (v4)
        left[(x, y)] = SKL; left.pop((x - 1, y), None)
    left[(18, 96)] = SKL; left[(19, 96)] = left.get((19, 97))
    left[(29, 107)] = SKL
    left.update({q: c for q, c in v5.shoes("housedress", S, x0, x1).items() if q[0] <= 41})
    return left
def fit(oid="housedress", S=5):
    left = leg_parts(S)
    left = {(x + DX, y + DY): c for (x, y), c in left.items()}
    right = {(83 - x, y): c for (x, y), c in left.items()}
    o = JF.recipe(oid, "sit_A")
    img, cv = JF.render(o, JF.pose_dict("counter_part"), "front", "counter_part")
    base = v5.gusset(v5.fit(oid, S))                 # v4 picture: dress, roll, briefs, gusset
    out = {q: c for q, c in base.items() if q[1] < 96 or part(cv, q) in ARMS}
    out.update(left); out.update(right)
    for q, c in img.items():
        if part(cv, q) in ARMS and JC._cut()(q): out[q] = c
    return out, base
if __name__ == "__main__":
    from lmap import amap
    o, b = fit(); amap(o, 84, 112, 8, 76)

# hand-drawn: the briefs' V between the moved-up thighs; left half, mirrored (right half one shade darker)
VEDGE = {92: 36, 93: 37, 94: 37, 95: 38, 96: 38, 97: 38, 98: 38, 99: 38, 100: 38}
def vee(out):
    U = v5.U; UL = v5.UL
    for sd in (-1, 1):
        X = (lambda x: x) if sd < 0 else (lambda x: 83 - x)
        for y, e in VEDGE.items():
            out[(X(e), y)] = UL
            for x in range(e + 1, 42):
                out[(X(x), y)] = U[4 if sd < 0 else 3] if x > e + 1 or sd > 0 else U[5]
        for x in range(39, 42): out[(X(x), 101)] = UL
    return out
def fit2(oid="housedress", S=5):
    o, b = fit(oid, S); return vee(o)
def fit3(oid="housedress", S=5):
    o = fit2(oid, S)
    for y in (96, 97, 98):                     # outer thigh outline where the moved leg meets her hip
        xs = [x for x, yy in o if yy == y]
        o[(min(xs), y)] = SKL; o[(max(xs), y)] = SKL
    for sd in (-1, 1):
        X = (lambda x: x) if sd < 0 else (lambda x: 83 - x)
        o.pop((X(19), 95), None); o[(X(20), 95)] = SKL; o[(X(38), 101)] = v5.UL
    return o
