"""python make.py scene... : pixel art + June for each scene -> out/<scene>.png (happy) and zoom sheets"""
import sys
from post import *
JD = os.environ.get("JUNE_DIR", "/tmp/w/june2")
def sky_day(k):
    im = grad([(0, (96, 156, 222)), (60, (146, 194, 236)), (105, (214, 230, 236)), (236, (220, 232, 230))], k); return clouds(im, k, [(48, 62, 30, 12), (150, 44, 27, 11), (100, 78, 22, 6), (8, 84, 26, 8), (172, 82, 22, 6)], (255, 253, 246), (178, 196, 222), 4)
def stars(im, k, n, y1, seed=2, avoid=()):
    r = np.random.RandomState(seed)
    for _ in range(n):
        x, y = r.randint(2, W - 2), r.randint(4, y1)
        if any((x - a) ** 2 + (y - b) ** 2 < c * c for a, b, c in avoid): continue
        im[y * k:(y + 1) * k, x * k:(x + 1) * k] = np.array([(255, 250, 230), (200, 206, 240), (255, 226, 200)][r.randint(3)]) / 255. * (1 if r.rand() > .5 else .75)
    return im
def moon(im, k, cx, cy, r, phase=None, col=(255, 246, 214)):
    y, x = (np.mgrid[0:H * k, 0:W * k] + .5) / k; d = np.hypot(x - cx, y - cy); m = np.clip((r - d) * k / 2, 0, 1); n = noise(H * k, W * k, 5 * k, 9)
    if phase: m = m * np.clip((np.hypot(x - cx - phase[0], y - cy - phase[1]) - phase[2]) * k / 2, 0, 1); c = np.array(col) / 255.
    else: c = np.array(col) / 255. * (1 - .22 * np.clip((n[..., None] - .5) * 5, 0, 1)) * (1 - .12 * (d / r)[..., None] ** 2)
    g = np.exp(-(d / (r * 2.6)) ** 2)[..., None] * .30; im = 1 - (1 - im) * (1 - g * np.array(col) / 255); return im * (1 - m[..., None]) + c * m[..., None]
def sky_walk(k):
    im = grad([(0, (44, 38, 96)), (45, (86, 62, 134)), (80, (152, 92, 150)), (105, (226, 134, 138)), (128, (252, 184, 134)), (236, (252, 200, 150))], k); im = streaks(im, k, (244, 150, 150), 44, 112, .55, 3); im = streaks(im, k, (120, 78, 146), 30, 90, .5, 8); return moon(stars(im, k, 26, 60, 2, [(97, 50, 13)]), k, 97, 50, 8.5, (3.4, -2.2, 7.9))
def sky_pic(k):
    im = grad([(0, (92, 156, 224)), (60, (150, 198, 238)), (110, (222, 234, 236)), (236, (222, 234, 230))], k); return clouds(im, k, [(148, 60, 26, 13), (110, 82, 22, 7), (176, 84, 18, 6)], (255, 253, 246), (180, 198, 224), 12)
def sky_diner(k):
    im = grad([(0, (74, 58, 122)), (50, (110, 74, 140)), (78, (196, 102, 142)), (98, (250, 156, 124)), (236, (255, 196, 140))], k); return streaks(streaks(im, k, (255, 176, 140), 48, 100, .6, 5), k, (108, 70, 140), 40, 90, .5, 11)
def sky_dinner(k):
    im = grad([(0, (20, 22, 58)), (60, (30, 34, 82)), (110, (62, 58, 118)), (236, (62, 58, 118))], k); return moon(stars(im, k, 26, 76, 4, [(62, 71, 14)]), k, 62, 71, 7)
def letters(im, t, x, y, c, k=1, gl=None, font=None):
    from dates_font import FONT
    for ch in t:
        for i, b in enumerate(FONT[ch]):
            if b == "1": im[y + (i // 3) * k:y + (i // 3) * k + k, x + (i % 3) * k:x + (i % 3) * k + k] = np.array(c) / 255
        x += 4 * k
    return im
def flame(im, spots):
    im = halo(im, spots); im[146:156, 153:158] = im[146:156, 159:160]
    for y, r in enumerate(("..o..", "..o..", ".oy..", ".oyo.", ".yyo.", ".ywy.", ".ywy.", "..wo.", "..k..", "..k..")):
        for x, c in enumerate(r):
            if c != ".": im[146 + y, 153 + x] = np.array({"o": (250, 150, 52), "y": (255, 214, 96), "w": (255, 250, 214), "k": (70, 44, 34)}[c]) / 255
    return im
def diner_post(im):
    im = halo(im, [(124, 54, 40, (255, 90, 150), .40)]); return letters(im, "DINER", 105, 49, (255, 150, 186), 2)
def movie(k):
    """what's on the drive-in screen: a close-up just before the kiss, lit from behind"""
    h, w = 57 * k, 88 * k; y, x = (np.mgrid[0:h, 0:w] + .5) / k; n = noise(h, w, 16 * k, 5, 5, .5); g = .80 - .42 * (np.hypot(x - 45, (y - 24) * 1.15) / 50) ** 1.2 + (n - .5) * .26
    sil = lambda pts: Image.new("L", (w, h), 0)
    from PIL import ImageDraw; from scipy.interpolate import splprep, splev
    def shape(pts, sm=0):
        q = np.array(pts, float); t, _ = splprep(np.r_[q, q[:1]].T, s=sm, per=True); a, b = splev(np.linspace(0, 1, 400), t); im = Image.new("L", (w, h), 0); ImageDraw.Draw(im).polygon([(u * k, v * k) for u, v in zip(a, b)], fill=255); return np.array(im) / 255.
    man = shape([(4, 62), (5, 52), (13, 46), (20, 43), (21, 37), (17, 32), (16, 23), (19, 14), (39, 13), (41.6, 17), (41.8, 20), (45.6, 25.6), (42.8, 27.2), (44.0, 29.4), (42.8, 30.8), (43.2, 33.6), (40, 36.6), (34, 37), (33, 42), (40, 47), (44, 54), (45, 62)], .5)
    hat = np.maximum(shape([(17, 13), (18, 3.5), (24, 1.5), (30, 3), (36, 1.8), (40, 6), (41, 13), (30, 15)], .5), shape([(10, 14.5), (18, 11.6), (30, 12.2), (42, 12.4), (49.5, 15.2), (42, 16), (28, 15.6), (17, 16.6)], .5))
    wom = shape([(52, 62), (54, 52), (60, 46.5), (59, 41), (54, 40), (50.2, 38.6), (49.8, 35.6), (48.6, 34.2), (49.4, 32.4), (47.0, 30.6), (50.6, 25), (51, 20), (56, 14), (64, 13), (71, 17), (74, 25), (77, 33), (76, 41), (71, 45), (76, 50), (83, 55), (85, 62)], .5)
    hair = shape([(51, 20), (56, 13.4), (64, 12), (72, 16.5), (75, 25), (79, 33), (77, 42), (70, 45.5), (65, 41), (64, 33), (61, 26), (57, 21.5)], .5)
    for s, base in ((wom, .46), (man, .22), (hat, .10)):
        bl_ = ND.gaussian_filter(s, 1.3 * k); rim = np.clip((1 - bl_) * 1.9, 0, 1); g = g * (1 - s) + s * (base + .42 * rim ** 2 + .05 * (n - .5))
    band = shape([(17.4, 11), (30, 11), (41, 10.4), (41, 13), (30, 13.4), (17.4, 13.4)], .3); g = g * (1 - band * .7); wave = .5 + .5 * np.sin((x - 52) * .9 + (y - 14) * .55 + 1.6 * np.sin(y * .3)); g = g * (1 - hair) + hair * (.13 + .26 * wave ** 2)
    lash = shape([(50.8, 26.2), (54, 25.2), (55.2, 26.2), (53, 27)], .1) + shape([(49.6, 32.6), (52.8, 33.2), (52, 35.2), (50, 35)], .1); g = g * (1 - .7 * np.clip(lash, 0, 1))
    g = np.clip(g * (1 - .25 * np.clip(np.hypot((x - 44) / 44, (y - 28) / 28) - .75, 0, 1) * 2), 0, 1); return np.stack([g * .97, g * .98, g * 1.02], -1).clip(0, 1)
def sky_dance(k): return grad([(0, (24, 24, 60)), (236, (24, 24, 60))], k)
def sky_ice(k): return grad([(0, (250, 226, 226)), (236, (250, 226, 226))], k)
def sky_drivein(k):
    im = grad([(0, (14, 16, 48)), (70, (30, 34, 84)), (112, (74, 62, 122)), (126, (122, 82, 128)), (236, (122, 82, 128))], k); return stars(streaks(im, k, (70, 60, 116), 60, 122, .5, 4), k, 62, 104, 6)
def ice_post(im):
    letters(im, "ICE", 136, 46, (255, 250, 236), 2); letters(im, "CREAM", 128, 58, (255, 250, 236), 2); letters(im, "SODAS 25C", 130, 72, (255, 220, 130)); return im
SC = {"icecream": dict(at=(12, 40), sky=sky_ice, tint=(1.02, .99, .98), before=ice_post), "drivein": dict(at=(40, 62), sky=sky_drivein, tint=(.86, .85, 1.02), before=lambda im: halo(im, [(57, 72, 70, (170, 190, 240), .13)])),
 "dance": dict(at=(32, 40), sky=sky_dance, tint=(1.02, .95, .95)),
 "diner": dict(at=(30, 58), sky=sky_diner, tint=(1.02, .97, .95), before=diner_post), "dinner": dict(at=(30, 55), sky=sky_dinner, tint=(1.03, .93, .86), before=lambda im: flame(im, [(155, 150, 34, (255, 190, 100), .42), (152, 62, 44, (255, 196, 120), .34)])),
 "walk": dict(at=(26, 40), sky=sky_walk, tint=(.98, .90, .98), ex=1.15, before=lambda im: halo(im, [(152, 47, 46, (255, 206, 130), .55), (152, 47, 16, (255, 236, 180), .5)])),
 "picnic": dict(at=(28, 24), sky=sky_pic, tint=(1.02, 1.01, .97)),
 "drive": dict(at=(1, 42), sky=sky_day, tint=(1.03, 1.01, .96), ex=.95, sat=1.05)}
def one(n):
    q = SC[n]; im, zz, ids, J = picture(n, q["sky"], q.get("ex", 1), q.get("sat", 1.05), q.get("n", 60), before=q.get("before")); g = herlight(n, q.get("k", .6)); return q, im, zz, ids, J, g
def face(n, d, f="happy"):
    q, im, zz, ids, J, g = d; o, m = withher(im, zz, J, Image.open(f"{JD}/{n}_{f}.png"), *q["at"], q["tint"], g, eps=q.get("eps", .02)); 
    if q.get("after"): o = q["after"](o, m)
    return Image.fromarray((np.clip(o, 0, 1) * 255).round().astype(np.uint8))
if __name__ == "__main__":
    for n in sys.argv[1:]:
        d = one(n); p = face(n, d); p.save(f"{OUT}/{n}.png"); v = p.crop((0, 22, W, H)); v.resize((720, 856), 0).save(f"{OUT}/{n}_z.png")
        h = tone(np.clip(load(f"{OUT}/{n}.exr")["rgb"], 0, None), d[0].get("ex", 1)); Image.fromarray((h * 255).astype(np.uint8)).save(f"{OUT}/{n}_h.png")
