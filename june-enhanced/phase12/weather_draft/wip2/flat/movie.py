from post import *
def movie(k):
    """what's on the drive-in screen: a close-up just before the kiss, lit from behind"""
    h, w = 57 * k, 88 * k; y, x = (np.mgrid[0:h, 0:w] + .5) / k; n = .5; g = np.where(y < 40 + 1.5 * np.sin(x * .16), .86, .66)
    sil = lambda pts: Image.new("L", (w, h), 0)
    from PIL import ImageDraw; from scipy.interpolate import splprep, splev
    def shape(pts, sm=0):
        q = np.array(pts, float); t, _ = splprep(np.r_[q, q[:1]].T, s=sm, per=True); a, b = splev(np.linspace(0, 1, 400), t); im = Image.new("L", (w, h), 0); ImageDraw.Draw(im).polygon([(u * k, v * k) for u, v in zip(a, b)], fill=255); return np.array(im) / 255.
    man = shape([(4, 62), (5, 52), (13, 46), (20, 43), (21, 37), (17, 32), (16, 23), (19, 14), (39, 13), (41.6, 17), (41.8, 20), (45.6, 25.6), (42.8, 27.2), (44.0, 29.4), (42.8, 30.8), (43.2, 33.6), (40, 36.6), (34, 37), (33, 42), (40, 47), (44, 54), (45, 62)], .5)
    hat = np.maximum(shape([(17, 13), (18, 3.5), (24, 1.5), (30, 3), (36, 1.8), (40, 6), (41, 13), (30, 15)], .5), shape([(10, 14.5), (18, 11.6), (30, 12.2), (42, 12.4), (49.5, 15.2), (42, 16), (28, 15.6), (17, 16.6)], .5))
    wom = shape([(52, 62), (54, 52), (60, 46.5), (59, 41), (54, 40), (50.2, 38.6), (49.8, 35.6), (48.6, 34.2), (49.4, 32.4), (47.0, 30.6), (50.6, 25), (51, 20), (56, 14), (64, 13), (71, 17), (74, 25), (77, 33), (76, 41), (71, 45), (76, 50), (83, 55), (85, 62)], .5)
    hair = shape([(51, 20), (56, 13.4), (64, 12), (72, 16.5), (75, 25), (79, 33), (77, 42), (70, 45.5), (65, 41), (64, 33), (61, 26), (57, 21.5)], .5)
    for s, base in ((wom, .46), (man, .22), (hat, .10)):
        bl_ = ND.gaussian_filter(s, 1.3 * k); rim = np.clip((1 - bl_) * 1.9, 0, 1); g = g * (1 - s) + s * (base + .30 * (rim > .55) + .05 * (n - .5))
    band = shape([(17.4, 11), (30, 11), (41, 10.4), (41, 13), (30, 13.4), (17.4, 13.4)], .3); g = g * (1 - band * .7); wave = .5 + .5 * np.sin((x - 52) * .9 + (y - 14) * .55 + 1.6 * np.sin(y * .3)); g = g * (1 - hair) + hair * (.13 + .26 * (wave > .55))
    lash = shape([(50.8, 26.2), (54, 25.2), (55.2, 26.2), (53, 27)], .1) + shape([(49.6, 32.6), (52.8, 33.2), (52, 35.2), (50, 35)], .1); g = g * (1 - .7 * np.clip(lash, 0, 1))
    g = np.clip(g * (1 - 0 * .25 * np.clip(np.hypot((x - 44) / 44, (y - 28) / 28) - .75, 0, 1) * 2), 0, 1); g = np.array([.16, .30, .46, .64, .82, .94])[np.clip((g * 6).astype(int), 0, 5)]; return np.stack([g * .97, g * .98, g * 1.02], -1).clip(0, 1)
