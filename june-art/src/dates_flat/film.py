"""The picture on the drive-in screen: a little black and white romance in three shots, one gray frame at a time.
   frames() -> [(shot, ms, HxWx3 uint8)...]   Everything is drawn 8 times too big, then cut down to seven flat grays."""
import numpy as np, math
from PIL import Image, ImageDraw
from scipy.interpolate import splprep, splev
G7 = np.array([(26, 27, 32), (60, 61, 68), (100, 101, 108), (143, 144, 151), (186, 187, 193), (222, 223, 227), (244, 245, 247)], np.uint8)
K = 8
class Shot:
    def __init__(s, w, h): s.w, s.h = w, h; s.im = Image.new("L", (w * K, h * K), 0); s.d = ImageDraw.Draw(s.im)
    def poly(s, pts, c, smooth=.4, off=(0, 0), sc=1.):
        q = np.array(pts, float) * sc + off
        if smooth is not None: t, _ = splprep(np.r_[q, q[:1]].T, s=smooth * sc, per=True); a, b = splev(np.linspace(0, 1, 300), t); q = np.c_[a, b]
        s.d.polygon([tuple(p) for p in q * K], fill=c * 40)
    def rect(s, x0, y0, x1, y1, c): s.d.rectangle([x0 * K, y0 * K, x1 * K - 1, y1 * K - 1], fill=int(c * 40))
    def ell(s, x, y, rx, ry, c): s.d.ellipse([(x - rx) * K, (y - ry) * K, (x + rx) * K, (y + ry) * K], fill=c * 40)
    def line(s, pts, w, c): s.d.line([(x * K, y * K) for x, y in pts], fill=c * 40, width=max(1, int(w * K)), joint="curve"); [s.ell(x, y, w / 2, w / 2, c) for x, y in (pts[0], pts[-1])]
    def out(s):
        a = np.asarray(s.im).reshape(s.h, K, s.w, K).swapaxes(1, 2).reshape(s.h, s.w, K * K) // 40       # the commonest gray wins: no soft edges
        return G7[np.stack([(a == i).sum(-1) for i in range(7)], -1).argmax(-1)]
def puff(s, x, y, r, c): s.ell(x, y, r, r * .8, c); s.ell(x + r * .9, y + r * .25, r * .7, r * .55, c); s.ell(x - r * .9, y + r * .3, r * .6, r * .5, c)
def station(w, h, t):
    """she runs along the platform, waving, as his train pulls out"""
    s = Shot(w, h); s.rect(0, 0, w, h, 4); s.rect(0, 0, w, 7, 2); s.rect(0, 7, w, 8.5, 1)
    for i in range(-1, 4): x = i * 30 + 6; s.rect(x, 8.5, x + 2, 14, 1)
    car = 48.; o = (t * car) % car
    for i in range(-1, 4):                                                                                  # the carriages, sliding left
        x = i * car - o; s.rect(x + 1, 14, x + car - 1, 39, 1); s.rect(x, 12.6, x + car, 15, 0); s.rect(x + 1, 30.4, x + car - 1, 31.8, 3); s.rect(x - 1, 20, x + 1, 38, 0)
        for j in range(4):
            u = x + 4 + j * 11; s.rect(u, 18, u + 8, 27, 5)
            if j in (1, 3): s.ell(u + 4, 22.6, 1.9, 2.3, 2); s.rect(u + 1.2, 24.8, u + 6.8, 27, 2); s.rect(u + 1.6, 20, u + 6.4, 21, 1)
        for j in (8, 15, 33, 40): s.ell(x + j, 40, 2.6, 2.6, 0); s.ell(x + j, 40, 1., 1., 3)
    s.rect(0, 42, w, h, 5); s.rect(0, 42, w, 43.2, 6); s.rect(0, 50, w, 50.7, 4)
    for i in range(3): u = (t + i / 3) % 1; puff(s, 12 + i * 30 - 34 * u, 40 - 10 * u, 2.2 + 5 * u, 6 if u < .75 else 5)       # steam round the wheels
    a = 2 * math.pi * t; b = abs(math.sin(a * 2)) * 1.1; X, Y = 47, 52.5 - b; st = math.sin(a * 2)
    for q, c in ((-st, 1), (st, 0)): s.line([(X - .5, Y - 11), (X + 2.8 * q - .4, Y - 5.5), (X + 5.4 * q - 1.2, Y - 1.2 + (1.4 if abs(q) < .3 else 0))], 1.9, c)   # legs
    sw = .9 * math.sin(a * 2 + 1); s.poly([(X - 2.1, Y - 24), (X + 1.9, Y - 24), (X + 2.0, Y - 19.5), (X + 5.4, Y - 10.4 + sw * .4), (X + .4, Y - 9.2), (X - 6.8 - sw, Y - 10), (X - 2.2, Y - 19.5)], 0, .1)
    s.line([(X - 1.4, Y - 23), (X - 4.6, Y - 19.4), (X - 3.6, Y - 16.4)], 1.5, 0); wv = 1.7 * math.sin(a * 4); s.line([(X + 1.4, Y - 23.2), (X + 4.6, Y - 26.4), (X + 6 + wv * .5, Y - 31)], 1.5, 0)
    s.poly([(X + 5.6 + wv * .5, Y - 32), (X + 8.6 + wv, Y - 34.6), (X + 10.4 + wv * 1.4, Y - 31.8), (X + 7.4 + wv, Y - 30)], 6, None)                                  # her hankie
    s.rect(X - .8, Y - 26, X + .8, Y - 23, 0); s.ell(X + .5, Y - 27.6, 2.2, 2.6, 2); s.poly([(X - 3.4, Y - 24.8), (X - 3.6, Y - 28.8), (X - .8, Y - 30.6), (X + 1.4, Y - 30), (X, Y - 28), (X - .8, Y - 25.4)], 0, .1); s.poly([(X - 4.6, Y - 28.6), (X - 1.6, Y - 31.8), (X + 2.6, Y - 30.8), (X + 3.8, Y - 29)], 1, .05)
    return s.out()
def terrace(w, h, t):
    """the two of them waltzing by the sea under a big moon"""
    s = Shot(w, h); s.rect(0, 0, w, h, 1); s.ell(60, 16, 11.5, 11.5, 2); s.ell(60, 16, 9, 9, 6); s.rect(0, 33, w, h, 2); a = 2 * math.pi * t; r = np.random.RandomState(3)
    for x, y in ((8, 6), (20, 13), (33, 5), (79, 7), (14, 23), (43, 22), (82, 25), (27, 28), (75, 30)): s.rect(x, y, x + 1, y + 1, 5)
    for i in range(20): y = 34 + i % 7 * 1.6; q = (t + r.rand()) % 1; L = 2 + (y - 32) * .7; x = 60 + r.uniform(-1, 1) * L + 1.5 * math.sin(2 * math.pi * q); l = 3.5 * math.sin(math.pi * q); s.rect(round(x - l), round(y), max(round(x + l), round(x - l) + 1), round(y) + 1, 6 if i % 3 else 5)
    s.rect(0, 45.4, w, 47, 5); s.rect(0, 53, w, h, 3)
    for i in range(12): x = i * 8 + 1; s.poly([(x + 1.4, 47), (x + 3.6, 47), (x + 3.2, 48.6), (x + 4.2, 50.6), (x + 3, 53), (x + 2, 53), (x + .8, 50.6), (x + 1.8, 48.6)], 5, .02)
    X = 31 + 5 * math.sin(a); Y = 55 - .7 * abs(math.sin(a * 2)); l = 1.4 * math.sin(a); sw = 2.4 * math.sin(a - .7); T = lambda x, y: (X + x + l * (-y - 14) / 16., Y + y)
    P = lambda pts, c, sm=.1: s.poly([T(x, y) for x, y in pts], c, sm)
    P([(-5, -31), (-1, -31.5), (-.2, -24), (-.8, -15), (-1.4, 0), (-3.4, 0), (-3.7, -11), (-4.4, 0), (-6.6, 0), (-6.8, -15), (-7, -26)], 0); s.ell(*T(-2.8, -35), 2.3, 2.8, 3); P([(-5.4, -33.6), (-5.6, -37.2), (-3.4, -38.8), (-.8, -37.8), (-1.2, -36.2), (-3.6, -36), (-4.2, -33.6)], 0, .05)        # he
    P([(1, -28), (5, -28), (4.4, -20.4), (8.6 - sw * .3, -9), (11 - sw, -.8), (5, .3), (-1.6 - sw, -.6), (1.0, -9), (1.4, -20.4)], 6); P([(3, -20.5), (4.4, -20.4), (8.6 - sw * .3, -9), (11 - sw, -.8), (6.6 - sw * .6, .1), (5, -9)], 4, .05); s.ell(*T(2.0, -31.6), 2.1, 2.5, 4); P([(1.6, -34.2), (4.2, -34.6), (6, -31.6), (5.8, -27.4), (3.8, -27), (3.4, -30.6)], 0, .05)     # she
    s.line([T(-4, -29), T(-.6, -25), T(4.2, -23.6)], 2, 0); s.line([T(4.4, -27), T(1.4, -29.4), T(-3.4, -29.6)], 1.4, 4); s.line([T(-1.6, -29), T(-6, -26.8), T(-9.6, -30)], 1.5, 4)
    return s.out()
MAN = [(4, 66), (5, 52), (13, 46), (20, 43), (21, 37), (17, 32), (16, 23), (19, 14), (39, 13), (41.6, 17), (41.8, 20), (45.6, 25.6), (42.8, 27.2), (44.0, 29.4), (42.8, 30.8), (43.2, 33.6), (40, 36.6), (34, 37), (33, 42), (40, 47), (44, 54), (45, 66)]
HAT1 = [(17, 13), (18, 3.5), (24, 1.5), (30, 3), (36, 1.8), (40, 6), (41, 13), (30, 15)]; HAT2 = [(10, 14.5), (18, 11.6), (30, 12.2), (42, 12.4), (49.5, 15.2), (42, 16), (28, 15.6), (17, 16.6)]; BAND = [(17.4, 11), (30, 11), (41, 10.4), (41, 13), (30, 13.4), (17.4, 13.4)]
WOM = [(52, 66), (54, 52), (60, 46.5), (59, 41), (54, 40), (50.2, 38.6), (49.8, 35.6), (48.6, 34.2), (49.4, 32.4), (47.0, 30.6), (50.6, 25), (51, 20), (56, 14), (64, 13), (71, 17), (74, 25), (77, 33), (76, 41), (71, 45), (76, 50), (83, 55), (85, 66)]
HAIR = [(51, 20), (56, 13.4), (64, 12), (72, 16.5), (75, 25), (79, 33), (77, 42), (70, 45.5), (65, 41), (64, 33), (61, 26), (57, 21.5)]
def rot(pts, a, c): p = np.array(pts, float) - c; return p @ np.array([[math.cos(a), math.sin(a)], [-math.sin(a), math.cos(a)]]) + c
def closeup(w, h, lean, shut=False, sway=0.):
    """he takes her chin's worth of distance away, and kisses her. lean 0 = apart, 1 = the kiss"""
    s = Shot(w, h); s.rect(0, 0, w, h, 5); s.ell(68, 8, 15, 15, 6); s.poly([(-5, 42), (12, 39), (30, 41), (52, 38.6), (74, 41), (95, 39), (95, 70), (-5, 70)], 4, .1)
    e = lean; mo = np.array([-9 + 9.6 * e, 1.0 * e + sway]); wo = np.array([5 - 5.2 * e, -.6 * e - sway]); ma = .12 * e; wa = .05 * e
    m = lambda p: rot(p, ma, (30, 50)) + mo; f = lambda p: rot(p, -wa, (68, 52)) + wo
    s.poly(f(WOM), 3, .5); s.poly(m(MAN), 1, .5); s.poly(m(HAT2), 0, .3); s.poly(m(HAT1), 0, .5); s.poly(m(BAND), 2, .2); s.poly(m(HAT2), 0, .3)
    hr = f(HAIR); s.poly(hr, 0, .5); ms = Image.new("L", s.im.size, 0); t, _ = splprep(np.r_[hr, hr[:1]].T, s=.5, per=True); a, b = splev(np.linspace(0, 1, 300), t); ImageDraw.Draw(ms).polygon([(u * K, v * K) for u, v in zip(a, b)], fill=1)
    yy, xx = (np.mgrid[0:h * K, 0:w * K] + .5) / K; xx -= wo[0]; yy -= wo[1]; wave = .5 + .5 * np.sin((xx - 52) * .9 + (yy - 14) * .55 + 1.6 * np.sin(yy * .3)); A = np.array(s.im); A[(np.asarray(ms) > 0) & (wave > .58)] = 3 * 40; s.im = Image.fromarray(A); s.d = ImageDraw.Draw(s.im)
    s.line([tuple(p) for p in f([(50.8, 26.6), (53, 27.0), (55, 26.2)] if not shut else [(51, 27.6), (53, 28.4), (55, 27.8)])], 1., 0); s.poly(f([(49.4, 32.6), (51.6, 33.2), (51.2, 34.8), (49.8, 34.6)]), 1, .02); s.ell(*f([(60, 36.5)])[0], 1., 1.2, 6)
    return s.out()
def frames(w, h):
    F = [("train", 120, station(w, h, i / 16)) for i in range(16)] + [("waltz", 150, terrace(w, h, i / 16)) for i in range(16)]; E = lambda u: u * u * (3 - 2 * u)
    F += [("kiss", 150, closeup(w, h, E(i / 9), i > 6)) for i in range(10)]; F += [("held", 400, closeup(w, h, 1, True, .5))]
    return F
if __name__ == "__main__":
    F = frames(87, 56); v = Image.new("RGB", (6 * 262, 3 * 170))
    for i, j in enumerate((0, 3, 5, 8, 11, 14, 16, 19, 22, 25, 28, 31, 32, 34, 36, 38, 40, 42)): v.paste(Image.fromarray(F[j][2]).resize((258, 165), 0), (i % 6 * 262, i // 6 * 170))
    v.save("/tmp/w/film.png")
