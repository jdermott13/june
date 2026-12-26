import sys, math
from flat import *
from dates_font import FONT
JD = os.environ.get("JUNE_DIR", "/tmp/w/june3")
from PIL import ImageDraw
def paint(im, fn): p = Image.fromarray(np.asarray(im).round().clip(0, 255).astype(np.uint8)); d = ImageDraw.Draw(p); d.fontmode = "1"; fn(d); return np.array(p).astype(float)
def flatsky(rows):
    o = np.zeros((H, W, 3))
    for i, (y, c) in enumerate(rows): o[y:] = c
    return o
def cloud(d, x, y, s=1., c=(254, 253, 246), sh=(220, 235, 244)):
    """the backyard's clouds: stepped puffs on a flat, shaded base"""
    r = lambda a, b, u, v, q: d.rectangle([x + round(a * s), y + round(b * s), x + round(u * s), y + round(v * s)], fill=q)
    r(-15, -3, 15, 1, c); r(-13, -5, 12, -3, c); r(-9, -8, 5, -5, c); r(-7, -10, 3, -8, c); r(-5, -11, 1, -10, c); r(5, -7, 10, -5, c); r(-14, 1, 14, 2, sh)
def dashes(im, ids, zz, J, names, seed, n, light=.42, dark=.2, tall=2):
    """the backyard's grass marks: small light and dark strokes"""
    I = [J["ids"][q] for q in names if q in J["ids"]]; m = np.isin(ids, I); r = np.random.RandomState(seed); o = im.copy()
    for _ in range(n):
        x, y = r.randint(1, W - 1), r.randint(24, H - 3); h = tall if zz[y, x] < 12 else 1
        lit = r.rand() < .45
        if m[y:y + h + 1, x].all(): c = im[y, x]; o[y:y + h, x] = (c + (np.array([255, 252, 220]) - c) * light) if lit else c * (1 - dark)
    return o
def under(im, cx, y, rx, ry=3, k=.80):
    yy, xx = np.mgrid[0:H, 0:W]; m = ((xx - cx) / rx) ** 2 + ((yy - y) / ry) ** 2 < 1; im[m] = im[m] * k; return im
def ripples(im, ids, J, name, seed, n, c1, c2):
    """little waves: each one opens, slides along with the breeze and closes again, once per loop"""
    m = ids == J["ids"][name]; r = np.random.RandomState(seed); o = im.copy(); T = (J.get("ph") or 0) / LOOP.get("picnic", 1)
    for _ in range(n):
        x, y, w, p, c = r.randint(-6, W), r.randint(90, H), r.randint(4, 12), r.rand(), c1 if r.rand() < .55 else c2
        u = (T + p) % 1; ww = int(round(w * min(1, 3.2 * math.sin(math.pi * u) ** .8))) if u > .06 else 0; near = 1 + (y - 100) / 45; a = int(round(x + 7 * near * u + (w - ww) / 2)); a0, a1 = max(a, 0), min(a + ww, W)
        if a1 - a0 > 1 and m[y, a0:a1].all(): o[y, a0:a1] = c
    return o
def text(im, t, x, y, c, k=1):
    for ch in t:
        for i, b in enumerate(FONT[ch]):
            if b == "1": im[y + (i // 3) * k:y + (i // 3) * k + k, x + (i % 3) * k:x + (i % 3) * k + k] = c
        x += 4 * k
    return im
DAY = flatsky([(0, (188, 220, 240))])
def day(cl): return paint(DAY, lambda d: [cloud(d, *q) for q in cl])
def post_drive(im, ids, zz, J): return dashes(dashes(im, ids, zz, J, ["land"], 3, 900), ids, zz, J, ["road"], 5, 160, .35, .10, 1)
def post_pic(im, ids, zz, J): return ripples(dashes(im, ids, zz, J, ["bank"], 3, 700), ids, J, "lake", 4, 420, (196, 226, 240), (110, 166, 202))
def stars(im, pts, c=(250, 244, 220)):
    for x, y in pts: im[y, x] = c
    return im
def moonp(d, x, y, r, bg=None, off=(0, 0, 0)):
    d.ellipse([x - r, y - r, x + r, y + r], fill=(252, 244, 212))
    if bg: a, b, q = off; d.ellipse([x + a - q, y + b - q, x + a + q, y + b + q], fill=bg)
    else: [d.ellipse([x + a, y + b, x + a + q, y + b + q], fill=(232, 220, 188)) for a, b, q in ((-3, -3, 2), (1, 1, 3), (1, -5, 1))]
DUSK = [(0, (98, 80, 146)), (56, (134, 98, 158)), (84, (190, 122, 160)), (104, (236, 156, 152)), (122, (250, 194, 150))]
def sk_walk(): return paint(flatsky(DUSK), lambda d: moonp(d, 97, 50, 7, (98, 80, 146) , (4, -2, 7)))
def sk_diner(): return flatsky([(0, (110, 84, 150)), (52, (150, 100, 160)), (76, (206, 124, 154)), (94, (244, 164, 142))])
def sk_dinner(): return paint(flatsky([(0, (44, 46, 94))]), lambda d: moonp(d, 62, 70, 7))
def sk_drivein():
    r = np.random.RandomState(6); return flatsky([(0, (40, 42, 88)), (72, (56, 54, 108)), (104, (82, 70, 128)), (118, (112, 86, 142))])
def boards(im, ids, zz, J, name, seed, n, light=.35):
    m = ids == J["ids"][name]; r = np.random.RandomState(seed); o = im.copy()
    for _ in range(n):
        x, y, w = r.randint(0, W - 6), r.randint(150, H), r.randint(2, 6)
        if m[y, x:x + w].all(): o[y, x:x + w] = o[y, x:x + w] * (1 - light) + np.array([255, 244, 220]) * light
    return o
def p_ice(im, ids, zz, J): text(im, "ICE", 136, 46, (255, 250, 236), 2); text(im, "CREAM", 128, 58, (255, 250, 236), 2); return text(im, "SODAS 25C", 130, 72, (250, 226, 150))
def p_diner(im, ids, zz, J): return text(im, "DINER", 105, 49, (255, 160, 190), 2)
def p_dance(im, ids, zz, J): return boards(im, ids, zz, J, "floor", 3, 60)
def p_walk(im, ids, zz, J): return dashes(im, ids, zz, J, ["lawn"], 3, 60 if os.environ.get("SEAS") == "snow" else 500)
def p_dinner(im, ids, zz, J):
    yy, xx = np.mgrid[0:H, 0:W]; m = (ids == J['ids']['linen']) & (yy >= 209); im[ids == J['ids']['linen']] = (250, 236, 214); im[m] = (228, 210, 192); f = m & (np.sin(xx * .32 + .7 * np.sin(xx * .11)) > .55 - (yy - 209) * .012) & (yy > 211); im[f] = (206, 186, 174); im[(ids == J['ids']['linen']) & (yy == 208)] = (255, 248, 232)
    for y, r in enumerate((".o.", ".o.", "oyo", "oyo", "ywy", "ywy", ".w.")):
        for x, c in enumerate(r):
            if c != ".": im[147 + y, 154 + x] = {"o": (250, 164, 70), "y": (255, 220, 110), "w": (255, 250, 220)}[c]
    return im
SC = {"walk": dict(at=(26, 40), feet=(88, 224, 19), kw=dict(mood=(.80, .72, .90)), sky=sk_walk, post=p_walk, tint=(.94, .87, .97)), "icecream": dict(at=(12, 40), feet=(72, 225, 20, 3, .88), sky=lambda: flatsky([(0, (250, 226, 226))]), post=p_ice), "diner": dict(at=(30, 58), kw=dict(tones=(.80, .40, -.3)), sky=sk_diner, post=p_diner),
 "drivein": dict(at=(40, 86), kw=dict(tones=(.80, .40, -.3), mood=(.72, .69, .88)), sky=sk_drivein, tint=(.84, .84, 1.)), "dance": dict(at=(32, 40), feet=(92, 225, 19), kw=dict(tones=(.80, .34, -.3), mood=(.94, .90, .96)), sky=lambda: flatsky([(0, (40, 44, 100))]), post=p_dance, tint=(1, .96, .97)), "dinner": dict(at=(30, 55), kw=dict(tones=(.90, .44, -.2), mood=(.96, .88, .84)), sky=sk_dinner, post=p_dinner, tint=(1, .94, .88)),
 "drive": dict(at=(1, 42), feet=(62, 226, 20), sky=lambda: day([]), post=post_drive),
 "picnic": dict(at=(28, 24), feet=(88, 212, 31, 4, .84), sky=lambda: day([]), post=post_pic)}
LOOP = {"dance": 16, "picnic": 12, "walk": 8, "drive": 8}          # moments in each moving background
def one(n, ph=None):
    q = SC[n]; im, zz, ids, J = flat(n, q["sky"](), ph=ph, **q.get("kw", {})); 
    if q.get("post"): im = q["post"](im, ids, zz, J)
    if q.get("feet"): im = under(im, *q["feet"])
    return q, im, zz, ids, J
def face(n, d, f="happy"):
    q, im, zz, ids, J = d; o, m = withher(im / 255, zz, J, Image.open(f"{JD}/{n}_{f}.png"), *q["at"], q.get("tint", (1, 1, 1)), 1., eps=.02); return Image.fromarray((np.clip(o, 0, 1) * 255).round().astype(np.uint8))
if __name__ == "__main__":
    n = sys.argv[1:]; v = Image.new("RGB", (len(n) * 730, 856))
    for i, s in enumerate(n): p = face(s, one(s)); p.save(f"{OUT}/{s}.png"); a = p.crop((0, 22, W, H)); print(s, len(set(a.getdata()))); v.paste(a.resize((720, 856), 0), (i * 730, 0))
    v.save("/tmp/w/v.png")
