"""Turns a rendered 3D set into the game's pixel art: shrink, one-pixel outlines, a small shared palette, June put in by depth."""
import sys, json, os, math
import numpy as np, OpenEXR
from PIL import Image
from scipy import ndimage as ND
W, H = 180, 236; OUT = os.environ.get("R_OUT", "/home/user/flat/out")
s2l = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
l2s = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - .055)
C = lambda *c: np.array(c, float) / 255

def load(p):
    with OpenEXR.File(p, separate_channels=True) as f:
        ch = {}
        for q in f.parts: ch.update({k: v.pixels for k, v in q.channels.items()})
    g = lambda s: ch[[k for k in ch if k.endswith(s)][0]].astype(np.float32)
    d = [k for k in ch if "Depth" in k][0]; i = [k for k in ch if "Object Index" in k or "IndexOB" in k][0]
    return dict(rgb=np.stack([g("Combined." + c) for c in "RGB"], -1), a=g("Combined.A"), z=ch[d].astype(np.float32), id=ch[i].astype(np.float32).round().astype(int), n=np.stack([g("Normal." + c) for c in "XYZ"], -1))

def noise(h, w, sc, seed, oct=5, sy=1.):
    r = np.random.RandomState(seed); o = np.zeros((h, w)); a = 1; t = 0; y, x = np.mgrid[0:h, 0:w].astype(float)
    for k in range(oct):
        g = r.rand(64, 64); o += a * ND.map_coordinates(g, [(y / sc / sy * 2 ** k) % 64, (x / sc * 2 ** k) % 64], order=3, mode="grid-wrap"); t += a; a *= .5
    return o / t

def grad(rows, k):
    """vertical sky from [(row, colour)...] at k times size"""
    y = (np.arange(H * k) + .5) / k; r = [q[0] for q in rows]; return np.repeat(np.stack([np.interp(y, r, [q[1][i] / 255 for q in rows]) for i in range(3)], -1)[:, None], W * k, 1)

def clouds(im, k, cl, light, dark, seed=1, soft=.10):
    """heaped clouds: cl = [(cx, cy, rx, ry)...]; lit tops, shaded flat undersides"""
    y, x = np.mgrid[0:H * k, 0:W * k] / k; n = noise(H * k, W * k, 13 * k, seed); n2 = noise(H * k, W * k, 5 * k, seed + 5)
    for cx, cy, rx, ry in cl:
        dy = (y - cy) / ry; dy = np.where(dy > 0, dy * 2.4, dy); d = 1 - np.sqrt(((x - cx) / rx) ** 2 + dy ** 2) + (n - .5) * 1.5 + (n2 - .5) * .5
        a = np.clip(d / soft / 1.6, 0, 1)[..., None]; up = np.roll(d, 3 * k, 0); sh = np.clip(.5 + (d - up) * -1.5 - dy * .55 + (n2 - .5) * .9, 0, 1)[..., None]; im = im * (1 - a) + a * (np.array(dark) / 255 * (1 - sh) + np.array(light) / 255 * sh)
    return im

def streaks(im, k, col, y0, y1, amt, seed=3, th=.52):
    n = noise(H * k, W * k, 60 * k, seed, 5, .13); y = np.arange(H * k)[:, None] / k; w = np.clip((y - y0) / 12, 0, 1) * np.clip((y1 - y) / 12, 0, 1); a = (np.clip((n - th) / .1, 0, 1) * w * amt)[..., None]; return im * (1 - a) + np.array(col) / 255 * a

def tone(c, ex=1., sat=1.08):
    c = np.clip(c * ex, 0, None); c = np.where(c > .7, .7 + .3 * (1 - np.exp(-(c - .7) / .45)), c); g = c @ np.array([.2126, .7152, .0722]); c = np.clip(g[..., None] + (c - g[..., None]) * sat, 0, 1); return l2s(c)

def bl(a, k): return a[:H * k, :W * k].reshape(H, k, W, k, *a.shape[2:]).swapaxes(1, 2).reshape(H, W, k * k, *a.shape[2:])

def halo(im, spots):
    """soft glow around lights: (cx, cy, radius, colour, strength), falls off smoothly"""
    y, x = np.mgrid[0:H, 0:W]
    for cx, cy, r, c, s in spots:
        g = (s * np.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * (r / 2.2) ** 2)))[..., None]; im = 1 - (1 - im) * (1 - g * np.array(c) / 255)
    return im

def kmeans(px, n, seed=0):
    r = np.random.RandomState(seed); p = px[r.choice(len(px), min(len(px), 12000), False)]; c = [p[0]]
    d = ((p - c[0]) ** 2).sum(1)
    for _ in range(n - 1): c.append(p[r.choice(len(p), p=d / d.sum())]); d = np.minimum(d, ((p - c[-1]) ** 2).sum(1))
    c = np.array(c)
    for _ in range(14):
        q = ((p[:, None] - c[None]) ** 2).sum(2).argmin(1)
        for i in range(n):
            if (q == i).any(): c[i] = p[q == i].mean(0)
    return c
BAY = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - .47
def quant(im, n=56, dith=.022, seed=0):
    L = np.array([1.1, 1.3, .9]); c = kmeans((im * L).reshape(-1, 3), n, seed); b = np.tile(BAY, (H // 4 + 1, W // 4 + 1))[:H, :W, None] * dith
    q = (im + b) * L; o = np.zeros((H, W), int)
    for y in range(H): o[y] = ((q[y][:, None] - c[None]) ** 2).sum(2).argmin(1)
    return np.clip(c[o] / L, 0, 1)

def picture(name, sky, ex=1., sat=1.08, n=60, line=.42, dith=.022, crease=.16, before=None):
    """-> (H, W, 3) scenery 0..1 (without June), depth, ids"""
    J = json.load(open(f"{OUT}/{name}.json")); k = J["k"]; R = load(f"{OUT}/{name}.exr"); a = np.clip(R["a"], 0, 1)[..., None]
    c = tone(R["rgb"], ex, sat); 
    # colour is premultiplied: tone the straight colour, then lay it over the sky
    st = tone(R["rgb"] / np.maximum(a, 1e-4), ex, sat); im = st * a + sky(k) * (1 - a); im = bl(im, k).mean(2)
    z = bl(np.where(R["a"] > .5, R["z"], 1e4), k); ids = np.where(bl(R["a"], k) > .5, bl(R["id"], k), 0); zz = np.median(z, 2)
    flat = np.sort(ids, 2); best = np.zeros((H, W), int); cnt = np.zeros((H, W), int)
    for i in np.unique(ids): q = (ids == i).sum(2); m = q > cnt; best[m] = i; cnt[m] = q[m]
    ol = np.array([0.] + [J["ol"].get(str(i), 0.) for i in range(1, max(max(map(int, J["ol"])), best.max()) + 1)]); near = np.zeros((H, W)); 
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):         # the far side of an edge takes the dark line, so thin things keep their colour
        oi = np.roll(best, (dy, dx), (0, 1)); oz = np.roll(zz, (dy, dx), (0, 1)); e = (oi != best) & (oz < zz - .004); near = np.maximum(near, np.where(e, ol[oi], 0))
        c2 = (oi == best) & (oz < zz * .96 - .02); near = np.maximum(near, np.where(c2, ol[best] * .55, 0))
    near[0] = near[-1] = 0; near[:, 0] = near[:, -1] = 0
    nn = bl(R["n"], k).mean(2); nn /= np.linalg.norm(nn, axis=-1, keepdims=True) + 1e-6; cr = np.zeros((H, W))
    for ax in (0, 1): cr = np.maximum(cr, np.where(np.roll(best, 1, ax) == best, 1 - (nn * np.roll(nn, 1, ax)).sum(-1), 0))
    im = im * (1 - crease * np.clip((cr - .25) * 2, 0, 1) * np.minimum(ol[best], 1))[..., None]
    ink = im * np.array([.36, .30, .36]) ; w = (near * (1 - line * .3))[..., None]; im = im * (1 - w) + ink * w
    if before: im = before(im)
    return quant(np.clip(im, 0, 1), n, dith), zz, best, J

def herlight(name, k=.6, lo=.72, hi=1.25):
    """how light and shadow fall across June, as a multiplier per pixel"""
    p = f"{OUT}/{name}_j.exr"
    if not os.path.exists(p): return np.ones((H, W, 3))
    R = load(p); J = json.load(open(f"{OUT}/{name}.json")); m = (R["id"] == J["ids"].get("june", -1)); q = R["rgb"].shape[0] // H; v = np.where(m[..., None], R["rgb"], 0)
    b = 5 * q / 2; num = np.stack([ND.gaussian_filter(v[..., i], b) for i in range(3)], -1); den = ND.gaussian_filter(m.astype(np.float32), b)[..., None]; L = num / np.maximum(den, 1e-3); L = bl(L, q).mean(2); mm = bl(m, q).mean(2) > .3
    mean = L[mm].mean(0); g = np.clip((np.maximum(L, 1e-4) / mean) ** (k / 1.6), lo, hi); g[bl(den[..., 0], q).mean(2) < .02] = 1; return g

def withher(im, zz, J, spr, dx, dy, tint, g, y=0., eps=.02, edge=None):
    o = im.copy(); s = np.zeros((H, W, 4)); a = np.array(spr.convert("RGBA")) / 255.; ys, xs = np.mgrid[0:a.shape[0], 0:a.shape[1]]; Y, X = ys + dy, xs + dx; ok = (Y >= 0) & (Y < H) & (X >= 0) & (X < W); s[Y[ok], X[ok]] = a[ok]
    m = (s[..., 3] > .5) & (zz > J["D"] + y - eps); c = np.clip(s[..., :3] * np.array(tint) * g, 0, 1); o[m] = c[m]; return o, m
