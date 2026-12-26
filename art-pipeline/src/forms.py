"""Form-based pixel renderer.

The body is built from smooth 3D-ish forms (ellipsoids, tapered capsules,
stacked torso slices). Each form gives a coverage mask and a surface normal.
Pixels go to the front-most form covering them, are lit by one light, and are
quantized onto that material's colour ramp. Then contact shadows and a
coloured selective outline are added. No tracing, no reference pixels.
"""
import numpy as np

SS = 4  # supersampling per axis for coverage

class Canvas:
    def __init__(self, w, h):
        self.w, self.h = w, h
        # sub-sample grid
        xs = (np.arange(w * SS) + 0.5) / SS
        ys = (np.arange(h * SS) + 0.5) / SS
        self.X, self.Y = np.meshgrid(xs, ys)
        # pixel-centre grid
        xc = np.arange(w) + 0.5
        yc = np.arange(h) + 0.5
        self.Xc, self.Yc = np.meshgrid(xc, yc)
        self.owner = np.full((h, w), -1, int)
        # each pixel's coordinates in its form's rest pose (== pixel centre when unposed)
        self.local = np.stack([self.Xc, self.Yc], -1).copy()
        self.normal = np.zeros((h, w, 3))
        self.parts = []          # (name, material)

    def coverage(self, inside):
        return inside.reshape(self.h, SS, self.w, SS).mean(axis=(1, 3))

    def add(self, name, material, shape, thresh=0.5, clip=None, T=None):
        """shape(X, Y) -> (inside bool, nx, ny, nz). Drawn in front of earlier parts.
        T: optional bone transform (see posed) placing the rest-pose form in the world."""
        if T is not None and not is_identity(T):
            shape = posed(shape, T)
            if clip is not None:
                clip = posed_clip(clip, T)
            lx, ly = to_rest(T, self.Xc, self.Yc)
        else:
            lx, ly = self.Xc, self.Yc
        inside, *_ = shape(self.X, self.Y)
        if clip is not None:
            inside = inside & clip(self.X, self.Y)
        cov = self.coverage(inside)
        ins_c, nx, ny, nz = shape(self.Xc, self.Yc)
        take = cov >= thresh
        idx = len(self.parts)
        self.parts.append((name, material))
        self.owner[take] = idx
        self.local[take] = np.stack([lx, ly], -1)[take]
        n = np.stack([nx, ny, nz], -1)
        self.normal[take] = n[take]
        return idx

    def mask(self, *names):
        ids = [i for i, (n, _) in enumerate(self.parts) if n in names]
        return np.isin(self.owner, ids)

# ---------------------------------------------------------------- bone transforms
# T = (a, b, c, d, tx, ty):  world = [[a, b], [c, d]] @ rest + (tx, ty), rotation only.
IDENTITY = (1.0, 0.0, 0.0, 1.0, 0.0, 0.0)

def is_identity(T):
    return tuple(T) == IDENTITY

def rot_about(px, py, deg):
    """Rotate about rest point (px, py); positive = clockwise on screen (y down)."""
    r = np.radians(deg); c, s = float(np.cos(r)), float(np.sin(r))
    if deg == 0:
        return IDENTITY
    return (c, -s, s, c, px - (c * px - s * py), py - (s * px + c * py))

def compose(T1, T2):
    """T1 after T2."""
    a1, b1, c1, d1, x1, y1 = T1; a2, b2, c2, d2, x2, y2 = T2
    if is_identity(T2): return T1
    if is_identity(T1): return T2
    return (a1 * a2 + b1 * c2, a1 * b2 + b1 * d2, c1 * a2 + d1 * c2, c1 * b2 + d1 * d2,
            a1 * x2 + b1 * y2 + x1, c1 * x2 + d1 * y2 + y1)

def translate(dx, dy):
    return IDENTITY if (dx, dy) == (0, 0) else (1.0, 0.0, 0.0, 1.0, float(dx), float(dy))

def apply(T, x, y):
    a, b, c, d, tx, ty = T
    return a * x + b * y + tx, c * x + d * y + ty

def inverse_linear(T):
    """2x2 inverse of T's linear part (rotation, shear or squash)."""
    a, b, c, d, _, _ = T
    det = a * d - b * c
    return d / det, -b / det, -c / det, a / det

def to_rest(T, X, Y):
    """World coordinates -> rest coordinates under T."""
    ia, ib, ic, id_, = inverse_linear(T)
    dx, dy = X - T[4], Y - T[5]
    return ia * dx + ib * dy, ic * dx + id_ * dy

def posed(shape, T):
    a, b, c, d, tx, ty = T
    def f(X, Y):
        ins, nx, ny, nz = shape(*to_rest(T, X, Y))
        return ins, a * nx + b * ny, c * nx + d * ny, nz
    return f

def posed_clip(clip, T):
    return lambda X, Y: clip(*to_rest(T, X, Y))

def shear_about(px, py, sx=0.0, sy=1.0):
    """Hair sway: x shifts by sx per pixel below (px, py); y stretches by sy."""
    if sx == 0 and sy == 1:
        return IDENTITY
    return (1.0, sx, 0.0, sy, -sx * py, py - sy * py)

# ---------------------------------------------------------------- shapes
def _norm(nx, ny):
    r2 = np.clip(nx * nx + ny * ny, 0, 1)
    return nx, ny, np.sqrt(1 - r2)

def ellipse(cx, cy, rx, ry, flat=1.0):
    def f(X, Y):
        u = (X - cx) / rx
        v = (Y - cy) / ry
        inside = u * u + v * v < 1
        nx, ny, nz = _norm(u, v * flat)
        return inside, nx, ny, nz
    return f

def capsule(ax, ay, bx, by, ra, rb):
    def f(X, Y):
        dx, dy = bx - ax, by - ay
        L2 = dx * dx + dy * dy
        t = np.clip(((X - ax) * dx + (Y - ay) * dy) / L2, 0, 1)
        r = ra + (rb - ra) * t
        px, py = X - (ax + t * dx), Y - (ay + t * dy)
        inside = px * px + py * py < r * r
        nx, ny, nz = _norm(px / r, py / r * 0.5)
        return inside, nx, ny, nz
    return f

def slices(cx, table, top=None, bottom=None):
    """Torso-like form: half-width w(y) from a table [(y, w), ...]."""
    ys = np.array([p[0] for p in table]); ws = np.array([p[1] for p in table])
    def f(X, Y):
        w = np.interp(Y, ys, ws, left=0, right=0)
        dwdy = np.gradient(np.interp(np.arange(0, 80, 0.25), ys, ws), 0.25)
        slope = np.interp(Y, np.arange(0, 80, 0.25), dwdy)
        u = (X - cx) / np.maximum(w, 1e-3)
        inside = (np.abs(u) < 1) & (w > 0)
        if top is not None:
            inside &= Y > top(X)
        if bottom is not None:
            inside &= Y < bottom(X)
        nz = np.sqrt(np.clip(1 - u * u, 0, 1))
        ny = -slope * 0.6 * np.abs(u)
        return inside, u, ny, nz
    return f

def union(*fs):
    def f(X, Y):
        out = None
        for g in fs:
            ins, nx, ny, nz = g(X, Y)
            if out is None:
                out = [ins, nx.copy(), ny.copy(), nz.copy()]
            else:
                new = ins & ~out[0]
                for k, a in zip((1, 2, 3), (nx, ny, nz)):
                    out[k][new] = a[new]
                out[0] = out[0] | ins
        return tuple(out)
    return f

# ---------------------------------------------------------------- lighting
LIGHT = np.array([-0.45, -0.55, 0.70]); LIGHT /= np.linalg.norm(LIGHT)

def smooth_within(a, mask, sigma):
    from scipy.ndimage import gaussian_filter
    m = mask.astype(float)
    num = gaussian_filter(a * m, sigma); den = gaussian_filter(m, sigma)
    out = a.copy()
    out[mask] = (num / np.maximum(den, 1e-6))[mask]
    return out

def shade(cv, ramps, ambient=0.22, gamma=0.9, mods=None, smooth=(), light=None):
    """Return an index image (h, w) into each owner's ramp, plus per-pixel ramp name.
    smooth: [(mask, sigma)] blends lighting across part boundaries (no seams)."""
    L = LIGHT if light is None else np.asarray(light) / np.linalg.norm(light)
    lam = np.clip((cv.normal * L).sum(-1), 0, 1)
    inten = ambient + (1 - ambient) * lam
    if mods is not None:
        inten = inten + mods
    for m, sg in smooth:
        inten = smooth_within(inten, m, sg)
    tone = np.zeros(cv.owner.shape, int)
    mat = np.empty(cv.owner.shape, object)
    for i, (name, m) in enumerate(cv.parts):
        sel = cv.owner == i
        n = len(ramps[m])
        t = np.clip(inten[sel], 0, 1) ** gamma
        # keep the darkest tone for outlines/shadows: lit range uses 1..n-1
        tone[sel] = np.clip(np.round(1 + t * (n - 2)), 1, n - 1).astype(int)
        mat[sel] = m
    return tone, mat

def contact_shadows(cv, tone, front_of, amount=1):
    """front_of: list of (back_names, front_names): back pixels touching a front
    part get darker, so overlapping forms separate."""
    h, w = tone.shape
    for entry in front_of:
        back, front = entry[0], entry[1]
        where = entry[2] if len(entry) > 2 else True
        bm = cv.mask(*back) & where; fm = cv.mask(*front)
        near = np.zeros_like(fm)
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            near |= np.roll(np.roll(fm, dy, 0), dx, 1)
        sel = bm & near
        tone[sel] = np.maximum(1, tone[sel] - amount)
    return tone

def outline(cv, mat, lines, outer="#2a1a20"):
    """Returns dict of extra pixels: outside silhouette coloured by the
    neighbouring material's line colour."""
    filled = cv.owner >= 0
    out = {}
    h, w = filled.shape
    for y in range(h):
        for x in range(w):
            if filled[y, x]:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                xx, yy = x + dx, y + dy
                if 0 <= xx < w and 0 <= yy < h and filled[yy, xx]:
                    out[(x, y)] = lines.get(mat[yy, xx], outer)
                    break
    return out


def profile(table, top=None, bottom=None):
    """Side-view body form: [(y, back_x, front_x), ...]; round across its depth."""
    ys = np.array([p[0] for p in table]); bk = np.array([p[1] for p in table]); fr = np.array([p[2] for p in table])
    def f(X, Y):
        b = np.interp(Y, ys, bk, left=np.nan, right=np.nan)
        fx = np.interp(Y, ys, fr, left=np.nan, right=np.nan)
        c = (b + fx) / 2; w = (fx - b) / 2
        valid = ~np.isnan(c)
        c = np.where(valid, c, 0); w = np.where(valid, w, 1)
        u = (X - c) / np.maximum(w, 1e-3)
        inside = valid & (np.abs(u) < 1)
        if top is not None: inside &= Y > top(X)
        if bottom is not None: inside &= Y < bottom(X)
        nz = np.sqrt(np.clip(1 - u * u, 0, 1))
        return inside, u, np.zeros_like(u), nz
    return f
