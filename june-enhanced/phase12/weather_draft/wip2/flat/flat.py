"""The house rooms' look for the date sets: flat colours in 3 or 4 tones each, crisp one-pixel lines, no blur, no dithering."""
from post import *
from rooms_col import ramp, mix, INK
W, H = 180, 236
def loadf(p):
    with OpenEXR.File(p, separate_channels=True) as f:
        ch = {}
        for q in f.parts: ch.update({k: v.pixels for k, v in q.channels.items()})
    g = lambda s: ch[[k for k in ch if k.endswith(s)][0]].astype(np.float32)
    d = [k for k in ch if "Depth" in k][0]; i = [k for k in ch if "Object Index" in k or "IndexOB" in k][0]; dc = [k for k in ch if "Diffuse Color" in k or "DiffCol" in k]; q = lambda c: ch[[k for k in dc if k.endswith("." + c)][0]].astype(np.float32)
    return dict(a=g("Combined.A"), z=ch[d].astype(np.float32), id=ch[i].astype(np.float32).round().astype(int), n=np.stack([g("Normal." + c) for c in "XYZ"], -1), c=np.stack([q(c) for c in "RGB"], -1))
def majority(keys):
    """most common value in each block, last axis = the block"""
    s = np.sort(keys, -1); n = s.shape[-1]; best = s[..., 0].copy(); bc = np.zeros(best.shape, int); run = np.ones(best.shape, int)
    for i in range(1, n + 1):
        same = (s[..., i] == s[..., i - 1]) if i < n else np.zeros(best.shape, bool); end = ~same; m = end & (run > bc); best[m] = s[..., i - 1][m]; bc[m] = run[m]; run = np.where(same, run + 1, 1)
    return best
def flat(name, sky, cols=26, lift=1.0, tinted=(1, 1, 1), tones=(.80, .16, -.42), mood=(1, 1, 1), snap=None, ph=None):
    """ph = which moment of the loop (None = the still); every moment uses the first one's colours, so nothing flickers"""
    first = name; name = name if ph is None else "%s_%02d" % (name, ph)
    J = json.load(open(f"{OUT}/{name}.json")); k = J["k"]; em = set(J["emi"])
    def layer(R):
        a = R["a"] > .5; c = (l2s(np.clip(R["c"], 0, 1)) * 255); n = R["n"] / (np.linalg.norm(R["n"], axis=-1, keepdims=True) + 1e-6); s = -.35 * n[..., 0] + .75 * n[..., 2] - .5 * n[..., 1]
        t = np.where(s > tones[0], 0, np.where(s > tones[1], 1, np.where(s > tones[2], 2, 3))); t = np.where(np.isin(R["id"], list(em)), 1, t); return a, c, t
    R = loadf(f"{OUT}/{name}.exr"); a, c, t = layer(R); R0 = R if not ph else loadf(f"{OUT}/{first}_00.exr"); a0, c0, _ = layer(R0) if ph else (a, c, t); px = c0[a0][::7]; pal = kmeans(px, min(cols, len(np.unique(px.round(), axis=0))), 1)
    # colours that nearly match become one
    keep = []
    for p in pal:
        if all(np.abs(p - q).sum() > 20 for q in keep): keep.append(p)
    pal = np.array(keep)
    def lab(c): 
        f = c.reshape(-1, 3).astype(np.float32); o = np.empty(len(f), int)
        for i in range(0, len(f), 200000): o[i:i + 200000] = ((f[i:i + 200000, None] - pal[None].astype(np.float32)) ** 2).sum(2).argmin(1)
        return o.reshape(c.shape[:2])
    def cells(R, a, c, t):
        l = lab(c); ids = np.where(a, R["id"], 0); B = bl(ids, k); best = majority(B); z = bl(np.where(a, R["z"], 1e4), k); on = B == best[..., None]; zz = np.nanmin(np.where(on, z, np.nan), -1)
        key = np.where(on, bl(l * 4 + t, k), -1); q = majority(np.where(key < 0, key.max(-1, keepdims=True), key)); return best, zz, q // 4, q % 4
    best, zz, L, T = cells(R, a, c, t); RP = np.array([ramp(tuple(int(v) for v in p)) for p in pal], float); MO = np.where(np.isin(best, list(em))[..., None], 1., np.array(mood)); im = np.where((best > 0)[..., None], RP[L, T] * MO, sky)
    ol = lambda i: J["ol"].get(str(i), 0.)
    SF = [v for q, v in J['ids'].items() if q in ('linen', 'table', 'floor', 'blanket', 'land', 'road', 'bank', 'ttop', 'doily') or q.startswith('slab')]
    def lines(im, best, zz, only=None):
        O = np.array([0.] + [ol(i) for i in range(1, best.max() + 1)]); o = im.copy(); s = np.zeros((H, W))
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            oi = np.roll(best, (dy, dx), (0, 1)); oz = np.roll(zz, (dy, dx), (0, 1)); e = (oi != best) & ((oz < zz - .0008) | (np.isin(best, SF) & ~np.isin(oi, SF) & (oi > 0)))
            if dy: e[0 if dy > 0 else -1] = False
            else: e[:, 0 if dx > 0 else -1] = False
            if only is not None: e &= np.isin(oi, only)
            s = np.maximum(s, np.where(e, O[oi], 0))
        o[s >= .65] = INK; m = (s > .25) & (s < .65); o[m] = o[m] * .72; return o
    out = lines(im, best, zz)
    if J["glass"] and os.path.exists(f"{OUT}/{name}_g.exr"):
        G = loadf(f"{OUT}/{name}_g.exr"); ga, gc, gt = layer(G); gb, gz, _, gT = cells(G, ga, gc, gt); m = np.isin(gb, J["glass"]); w = np.where(gT == 0, .75, np.where(gT == 1, .30, .42))[..., None]; o2 = np.where(m[..., None], out * (1 - w) + np.array([226., 242, 250]) * w, out); out = lines(o2, np.where(m, gb, 0), np.where(m, gz, zz + 1e3), J["glass"])
    J["sky"] = (best == 0) & (np.abs(out - sky).max(-1) < 1e-6); J["ph"] = ph
    return np.clip(out * np.array(tinted), 0, 255), zz, best, J
