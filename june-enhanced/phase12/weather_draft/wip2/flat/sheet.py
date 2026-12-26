"""python sheet.py <game dir>: one picture per place (assets/date_<place>.png) + assets/dates.json.
In each: the sky, the set with nobody in it (see-through where the sky shows, so clouds can drift behind it), the moving part of the set
(one tile per moment), June cut out so things can move behind her, and her faces."""
import sys
from mk import *
from film import frames
from scipy import ndimage as ND
from multiprocessing import Pool
ORDER = ["walk", "icecream", "diner", "drivein", "drive", "dance", "picnic", "dinner"]; FACES = ["neutral", "happy", "beaming", "bashful", "wink", "surprised", "kiss", "down", "pouty", "flirty", "anxious", "blink"]
# the bites she feeds you: how many versions of the dish there are with something gone from it (rendered with GONE=1.. as an extra "moment": bash gone.sh)
TAKEN = {"diner": 1, "dinner": 1, "icecream": 1, "picnic": 3}
# where her arm and what she holds may pass over the table (picture x0, y0, x1, y1): beside her body, so the rest of her stays behind it
OVER = {"diner": (24, 140, 69, 182), "dinner": (24, 140, 69, 182)}
EXTRA = {"drivein": ["watch", "turn"]}         # her back while she watches the film, and the picture halfway round
MS = {"dance": 150, "picnic": 300, "walk": 420, "drive": 420}
STARS = {"walk": [(30, 30), (52, 44), (70, 34), (126, 32), (84, 50), (136, 52), (44, 52), (112, 40)], "dinner": [(48, 62), (78, 66), (84, 84), (52, 88), (92, 72), (72, 82)]}
r_ = np.random.RandomState(6); STARS["drivein"] = [(int(r_.randint(2, 178)), int(r_.randint(24, 100))) for _ in range(34)]
SUF = "_" + os.environ["SEAS"] if os.environ.get("SEAS") else ""          # another season: its own picture and entry (date_walk_snow.png, "walk_snow")
def rgba(im, a): return Image.fromarray(np.dstack([np.asarray(im).round().clip(0, 255), np.where(a, 255, 0)]).astype(np.uint8), "RGBA")
def clear(z, d):
    """pixels that show something farther off than d, leaving the outlines of nearer things alone"""
    m = z > d; o = m.copy()
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): o &= np.roll(m, (dy, dx), (0, 1))
    return o
def bus():
    """the crosstown bus going by: a night bus, all lit up"""
    im = Image.new("RGBA", (124, 26)); d = ImageDraw.Draw(im); r = lambda a, b, u, v, c: d.rectangle([a, b, u, v], fill=c); I = (52, 34, 50, 255); T = (74, 132, 142, 255); C = (226, 200, 184, 255); L = (255, 214, 130, 255); L2 = (255, 234, 176, 255)
    d.rounded_rectangle([0, 1, 123, 30], 4, fill=I); d.rounded_rectangle([1, 2, 122, 30], 3, fill=C); r(1, 17, 122, 25, T); r(1, 16, 122, 16, (238, 220, 200, 255)); r(5, 2, 118, 2, (246, 226, 208, 255))
    for i in range(9): x = 5 + i * 12; r(x, 5, x + 10, 14, I); r(x + 1, 6, x + 9, 13, L); r(x + 1, 6, x + 9, 7, L2)
    for i, (h, c) in {0: (3, (92, 60, 66)), 2: (4, (70, 52, 84)), 3: (3, (112, 70, 60)), 6: (4, (84, 56, 72))}.items(): x = 5 + i * 12 + h; r(x, 9, x + 2, 11, c + (255,)); r(x - 1, 12, x + 3, 13, c + (255,)); r(x - 1, 8, x + 3, 8, (64, 44, 66, 255))
    r(112, 5, 121, 14, I); r(113, 6, 120, 13, (196, 206, 216, 255)); r(118, 7, 119, 12, (228, 232, 236, 255)); r(121, 19, 122, 21, (255, 244, 200, 255)); r(1, 19, 1, 21, (210, 60, 60, 255)); return im
def job(a):
    n, ph = a; q, im, zz, ids, J = one(n, ph); J["ids0"] = ids; return n, ph, im, zz, ids, J["sky"], J["D"], J["ids"]
def cut(n, zz, D, f):
    a = np.array(Image.open(f"{JD}/{n}_{f}.png").convert("RGBA")); q = SC[n]; o = np.zeros((H, W, 4)); dx, dy = q["at"]; h, w = a.shape[:2]; y1 = min(H, dy + h); x1 = min(W, dx + w); o[dy:y1, dx:x1] = a[:y1 - dy, :x1 - dx]
    m = (o[..., 3] > 127) & (zz > D - .02); return (o[..., :3] * np.array(q.get("tint", (1, 1, 1)))).round().clip(0, 255).astype(np.uint8), m
def solid(n, zz, D, ids, names):
    """where June can be seen (True). Pinholes of up to 4 pixels right through something in front of her are closed (real openings, such as the one between
    the glass and the napkins, stay open), and the popcorn counts as in front of her right to the back of the pile"""
    v = zz > D - .02
    if n == "drivein": v = v & ~np.isin(ids, [k for q, k in names.items() if q.startswith("pop") or q == "pbox"])
    lb, k = ND.label(v)
    for i in range(1, k + 1):
        if (lb == i).sum() <= 4: v = v & (lb != i)
    return v
def crumbs(v):
    """slivers of view cut off by the edge of the area she moves in"""
    lb, k = ND.label(v); v = v.copy()
    for i in range(1, k + 1):
        if (lb == i).sum() < 12: v[lb == i] = False
    return v
def plug(im, v, zz, D):
    """a closed pinhole that shows what's behind takes the colour of the solid pixel beside it"""
    m = (zz > D - .02) & ~v; lb, k = ND.label(m); o = im.copy(); yy, xx = ND.distance_transform_edt(zz > D - .02, return_indices=True)[1]
    for i in range(1, k + 1):
        q = lb == i
        if q.sum() <= 4: o[q] = im[yy[q], xx[q]]
    return o
def box_(m): ys, xs = np.where(m); return int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1
class Pack:
    def __init__(s, w): s.w, s.x, s.y, s.r, s.t = w, 0, 0, 0, []
    def add(s, im):
        if s.x + im.width > s.w: s.x = 0; s.y += s.r; s.r = 0
        p = [s.x, s.y]; s.t.append((im, p)); s.x += im.width; s.r = max(s.r, im.height); return p
    def save(s, f): o = Image.new("RGBA", (s.w, s.y + s.r)); [o.paste(i, tuple(p)) for i, p in s.t]; q = o.quantize(255, method=Image.Quantize.FASTOCTREE) if 0 else o; q.save(f); return o.size
if __name__ == "__main__":
    out = sys.argv[1]; only = sys.argv[2].split(",") if len(sys.argv) > 2 else ORDER; jobs = [(n, p) for n in only for p in (range(LOOP[n]) if n in LOOP else [None])]
    with Pool(4) as P: R = {(r[0], r[1]): r for r in P.map(job, jobs, 1)}
    fn = f"{out}/assets/dates.json"; meta = json.load(open(fn)) if len(sys.argv) > 2 else {}; os.makedirs("/tmp/w/still", exist_ok=True)
    for n in only:
        fr = [R[n, p] for p in (range(LOOP[n]) if n in LOOP else [None])]; _, _, im, zz, ids, sky, D, names = fr[0]; pk = Pack(724); m = {"file": f"date_{n}{SUF}.png"}; V = solid(n, zz, D, ids, names); im0 = im; im = plug(im, V, zz, D); print(n, "holes closed:", int((V != (zz > D - .02)).sum()), "recoloured:", int((im != im0).any(-1).sum()))
        if sky.any(): _, y0, _, y1 = box_(np.any([f[5] for f in fr], 0)); m["sky"] = pk.add(rgba(SC[n]["sky"]()[y0:y1], np.ones((y1 - y0, W), bool))) + [y0, y1 - y0]
        al = ~sky
        if len(fr) > 1:
            d = np.any([(np.abs(f[2] - im).max(-1) > .5) | (f[5] != sky) for f in fr[1:]], 0)
        if len(fr) > 1 and d.any():          # (bare trees stand still: no loop)
            x0, y0, x1, y1 = box_(d); al = al.copy(); al[y0:y1, x0:x1] = False
            m["loop"] = {"at": [x0, y0], "size": [x1 - x0, y1 - y0], "ms": MS[n], "frames": [pk.add(rgba(f[2][y0:y1, x0:x1], ~f[5][y0:y1, x0:x1])) for f in fr]}
        m["bg"] = pk.add(rgba(im, al))
        if n in STARS: m["stars"] = [list(p) for p in STARS[n] if all(f[4][p[1], p[0]] == 0 for f in fr)]
        J = {f: cut(n, zz, D, f) for f in FACES + EXTRA.get(n, [])}; base, hm = J["happy"]
        if n == "drivein":           # her whole top half changes when she turns, so each face is all of her
            x0, y0, x1, y1 = box_(np.any([v[1] for v in J.values()], 0)); m["whole"] = 1
            m["faces"] = {f: pk.add(rgba(c[y0:y1, x0:x1], a[y0:y1, x0:x1])) for f, (c, a) in J.items()}
            sm = ids == names["screen"]; sm[:, 110:] = False; sm[102:] = False; a0, b0, a1, b1 = box_(sm); F = frames(a1 - a0, b1 - b0); m["film"] = {"at": [a0, b0], "size": [a1 - a0, b1 - b0], "shots": {}}
            for s, ms, g in F: q = m["film"]["shots"].setdefault(s, {"ms": ms, "frames": []}); q["frames"].append(pk.add(rgba(g, np.ones(g.shape[:2], bool))))
        else:
            a0, b0, a1, b1 = box_(hm); m["june"] = pk.add(rgba(base[b0:b1, a0:a1], hm[b0:b1, a0:a1])) + [a0, b0, a1 - a0, b1 - b0]
            x0, y0, x1, y1 = box_(np.any([((v[0] != base).any(-1) & (v[1] | hm)) | (v[1] != hm) for v in J.values()], 0)); m["faces"] = {f: pk.add(rgba(c[y0:y1, x0:x1], a[y0:y1, x0:x1])) for f, (c, a) in J.items() if f != "happy"}
        m["at"] = [x0, y0]; m["size"] = [x1 - x0, y1 - y0]
        # where she can be seen: nothing of the set in front of her there (game.js cuts her moving body with it)
        x0, y0 = SC[n]["at"]; x1, y1 = min(W, x0 + 120), min(H, y0 + 200); m["vis"] = pk.add(rgba(np.full((y1 - y0, x1 - x0, 3), 255), crumbs(V[y0:y1, x0:x1]))) + [x0, y0, x1 - x0, y1 - y0]; m["tint"] = "rgb(%d,%d,%d)" % tuple(round(255 * v) for v in SC[n].get("tint", (1, 1, 1)))
        if n == "diner": c = clear(zz, D + 12.); a0, b0, a1, b1 = box_(c[:, :] & (np.arange(H)[:, None] < 116)); b0 = 84; m["bus"] = pk.add(bus()) + [124, 26]; m["busmask"] = pk.add(rgba(np.full((b1 - b0, a1 - a0, 3), 255), c[b0:b1, a0:a1])) + [a0, b0, a1 - a0, b1 - b0]
        if n == "dinner":
            c = clear(np.where(ids == 0, 1e4, 0), 1.); c[:44] = False; c[:, :25] = False; c[:, 130:] = False; a0, b0, a1, b1 = box_(c); m["farmask"] = pk.add(rgba(np.full((b1 - b0, a1 - a0, 3), 255), c[b0:b1, a0:a1])) + [a0, b0, a1 - a0, b1 - b0]
        if n == "dinner":            # the lit windows across the way
            L = (im[..., 0] > 150) & (im[..., 0] > im[..., 2] + 30) & np.isin(ids, [v for k, v in names.items() if k.startswith("tw")]) & ~hm; lb, k = ND.label(L); m["lit"] = [[int(xs.min()), int(ys.min()), int(np.ptp(xs)) + 1, int(np.ptp(ys)) + 1] for ys, xs in (np.where(lb == i) for i in range(1, k + 1)) if len(ys) >= 2][::3]
        if n in TAKEN:
            q = SC[n]; N = LOOP.get(n, 2); T = []; U = []; b0_ = im if n in LOOP else one(n, 0)[1]
            for g in range(1, TAKEN[n] + 1): o_ = one(n, N * g); T.append(o_[1]); U.append(solid(n, o_[2], D, o_[3], names))
            dd = np.any([np.abs(t - b0_).max(-1) > .5 for t in T], 0); lb, k = ND.label(ND.binary_dilation(dd, iterations=2)); big = 1 + int(np.argmax(ND.sum(dd, lb, range(1, k + 1)))); a0, b0, a1, b1 = box_(dd & (lb == big)); print(n, "gone:", int(dd.sum()), "changed,", int((dd & (lb == big)).sum()), "in", (a0, b0, a1, b1))
            m["gone"] = {"at": [a0, b0], "size": [a1 - a0, b1 - b0], "frames": [pk.add(rgba(t[b0:b1, a0:a1], np.ones((b1 - b0, a1 - a0), bool))) for t in T], "vis": [pk.add(rgba(np.full((b1 - b0, a1 - a0, 3), 255), u[b0:b1, a0:a1])) for u in U]}          # vis: where she shows with it gone
        if n in OVER: m["over"] = list(OVER[n])
        if "hand" in meta.get(n, {}): m["hand"] = meta[n]["hand"]          # from tools/dates_hand.js: run it again if the place moved
        print(n, pk.save(f"{out}/assets/date_{n}{SUF}.png"), os.path.getsize(f"{out}/assets/date_{n}{SUF}.png"), m["size"]); meta[n + SUF] = m
    json.dump(meta, open(fn, "w"))
