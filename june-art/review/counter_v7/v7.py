import sys; sys.path[:0]=['/home/user/counter','/mnt/project-files/june-art/src','/mnt/project-files/art-pipeline/src','/mnt/project-files/art-pipeline/tools']
import june_fit as JF, june_pose as P, poses_june as PJ, june_counter as JC
import v6
from v4 import part, ARMS, SKL
HANDS = {-1: (26.0, 96.0), 1: (58.0, 96.0)}     # person 9 Dec: hands follow the knees (moved up 5, in 4)
def arms_pose(h=HANDS):
    p = dict(PJ.POSES["counter_part"])
    return PJ.with_arms(p, {s: (t, 0.8) for s, t in h.items()})
def fit(oid="housedress", h=HANDS):
    old = PJ.POSES["counter_part"]; PJ.POSES["counter_part"] = arms_pose(h)
    try:
        o = v6.fit3(oid)
        rec = JF.recipe(oid, "sit_A")
        img, cv = JF.render(rec, JF.pose_dict("counter_part"), "front", "counter_part")
    finally:
        PJ.POSES["counter_part"] = old
    arm = {q for q in img if part(cv, q) in ARMS and q[1] >= 88}
    SK = JF.RAMPS["skin"]
    # separating outline: thigh pixels touching her hand/forearm become outline (drawn on the part behind)
    for (x, y) in arm:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (x + dx, y + dy)
            if q not in arm and o.get(q) in SK and q[1] >= 91:
                o[q] = SKL
    return o
if __name__ == "__main__":
    from lmap import amap
    amap(fit(), 84, 106, 8, 76)

# hand-drawn (person 9 Dec): a subtle crease down the middle of the briefs' gusset, soft highlight on each side
CREASE = {(41, 97): 2, (41, 98): 2, (41, 99): 2, (41, 100): 2, (42, 99): 3, (42, 100): 3,
          (40, 97): 5, (40, 98): 5, (40, 99): 5, (43, 98): 4, (43, 99): 4}
def fit2(oid="housedress", h=HANDS):
    o = fit(oid, h)
    for q in [q for q in o if not any((q[0]+dx, q[1]+dy) in o for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)))]:
        del o[q]                                   # stray outline left where the old hip corner was
    U = JF.RAMPS["under_blush"]
    for q, v in CREASE.items(): o[q] = U[v]
    return o
def dark(c): return c is not None and sum(int(c[i:i+2], 16) for i in (1, 3, 5)) < 200
def fit3(oid="housedress", h=HANDS):
    o = fit2(oid, h)
    for y in range(88, 99):                         # her forearm's own outline is the edge here: no double line
        for x, inner, outer in ((22, 23, 21), (61, 60, 62)):
            if dark(o.get((x, y))) and dark(o.get((inner, y))) and (outer, y) not in o:
                del o[(x, y)]
    return o
def fit4(oid="housedress", h=HANDS):
    """person 9 Dec: the inner notch line just above the thigh underside -> plain skin"""
    o = fit3(oid, h)
    for x, y in [(x, 100) for x in range(32, 37)] + [(37, 99)]:
        for X in (x, 83 - x):
            up = o.get((X, y - 1))
            o[(X, y)] = up if up in JF.RAMPS["skin"] else JF.RAMPS["skin"][4]
    return o
