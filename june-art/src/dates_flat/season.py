"""The date places in another season (22 Dec 2026): SEAS=spring|autumn|winter|snow. Nothing set = the approved summer pictures, unchanged."""
import os, math, random
SEAS = os.environ.get("SEAS", ""); COLD = SEAS in ("winter", "snow"); SNOWY = SEAS == "snow"
SN = (236, 241, 250)
LEAF = {"spring": [(246, 176, 200), (252, 206, 220), (224, 146, 178), (255, 226, 234)], "autumn": [(222, 132, 62), (236, 172, 76), (190, 84, 58), (240, 196, 96)]}
GRASS = {"spring": 1.08, "autumn": None, "winter": None, "snow": None}
def green(c, snow=SN):
    """a lawn or leaf colour in this season"""
    r, g, b = c
    if SEAS == "autumn": return (min(255, int(r * 1.16 + 14)), int(g * .93), int(b * .74))
    if SEAS == "winter": return (int(g * .98), int(g * .90), int(b * .62 + g * .22))
    if SNOWY: return snow
    if SEAS == "spring": return (min(255, int(r * 1.12)), min(255, int(g * 1.08)), b)
    return c
def leafcols(cs, i=0):
    """a tree's four leaf colours"""
    if SEAS not in LEAF: return cs
    if SEAS == "spring" and i in (3, 5, 7): return [green(c) for c in cs]
    L = LEAF[SEAS]; k = i % 3 if SEAS == "autumn" else 0
    return [L[(j + k) % 4] for j in range(4)]
def bare(tube, mat, x, y, z, h, seed, bark):
    """a tree without its leaves: trunk, limbs, twigs; in the snow a white line lies along the top of each limb"""
    r = random.Random(seed * 7 + 1); wh = mat("twsnow", SN)
    def limb(p, a, b, L, w, n):
        q = (p[0] + math.cos(a) * math.cos(b) * L, p[1] + math.sin(b) * L * .35, p[2] + math.sin(a) * L); m = tuple((u + v) / 2 + (r.random() - .5) * L * .07 for u, v in zip(p, q))
        tube("tr%d" % seed, [p, m, q], [w, w * .85, w * .66], bark, group="tr%d" % seed, ol=.4)
        if SNOWY and abs(math.cos(a)) > .3: tube("ts%d" % seed, [(u[0], u[1] - w * .5, u[2] + w * .85) for u in (p, m, q)], [w * .62, w * .6, w * .4], wh, group="ts%d" % seed, ol=0.)
        if n:
            for s in ((-.62, .05, .66) if n > 2 else (-.45, .45)): limb(q, a + s + (r.random() - .5) * .3, r.uniform(-1, 1), L * r.uniform(.60, .76), w * .62, n - 1)
    limb((x, y, z - .1), math.pi / 2 + (r.random() - .5) * .1, 0, h * .36, h * .034, 4)
