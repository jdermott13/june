"""Garment modules: clothing and armor described as data that fits itself to
the body forms.

A Garment is a material ramp plus pieces:
  Cover(parts, test)      paint every pixel of those body forms where
                          test(x, y, part) is true. x, y are the pixel's
                          rest-pose coordinates, so a garment rides along with
                          the rig in every frame. Shading comes from the body
                          underneath, so cloth gets the same light and shadow.
  Strap(a, b, ...)        a one-pixel strap/string from point a to point b,
                          one pixel per row, optionally bowed, in the median
                          tone of a sample area (the cup it leaves), a shade
                          darker near the top where it tucks under hair. It is
                          only drawn on its host forms, so a limb in front
                          hides it.

Garments paint in order (base layer first, then armor over it). The base layer
is always included by the renderers, so no outfit can ever leave her bare.
"""
import numpy as np
from forms import apply, IDENTITY, to_rest

class Cover:
    def __init__(self, parts, test, frame=None):
        """frame: a bone name. The test then gets rest coordinates in that bone's
        frame instead of the part's own (e.g. plates hanging from her hips over
        the thighs: they stay with the hips while the thighs swing under them)."""
        self.parts = parts if callable(parts) else (lambda n, _p=frozenset(parts): n in _p)
        self.test, self.frame = test, frame

class Shape:
    def __init__(self, name, shape, behind=(), clip=None, edge=True, bone=None, per_frame=False):
        """A form the garment owns, so gear can reach past her body (a hood's
        volume, a cape's drape). shape(X, Y) -> (inside, nx, ny, nz) like the
        body forms in forms.py; it becomes a canvas part (material = the
        garment's) before shading, so it gets the body's lighting and outline,
        and later garments can paint on it by its name. behind: part names it
        stays behind (their pixels are kept). edge: a dark line where it meets
        another part inside the silhouette, so it reads as lying on top."""
        self.name, self.shape, self.behind, self.clip, self.edge = name, shape, tuple(behind), clip, edge
        self.bone = bone             # side view: the rig bone it rides on (rest coordinates, like the body forms)
        # per_frame: shape is a factory, shape(cv) -> form in world coordinates, built
        # from the frame's bones (cv.pose_T) (a long skirt spanning both legs)
        self.per_frame = per_frame

def add_shapes(cv, outfit):
    """Add every outfit Shape to the canvas, lowest layer first. Call before shading."""
    for g in sorted(outfit, key=lambda g: g.layer):
        for s in g.shapes:
            keep = np.isin(cv.owner, [i for i, (n, _) in enumerate(cv.parts) if n in s.behind]) if s.behind else None
            old = (cv.owner.copy(), cv.local.copy(), cv.normal.copy())
            T = getattr(cv, "pose_T", {}).get(s.bone) if s.bone else None
            form = s.shape(cv) if s.per_frame else s.shape
            cv.add(s.name, g.material, form, clip=s.clip(cv) if (s.per_frame and s.clip) else s.clip, T=T)
            if keep is not None:
                cv.owner[keep], cv.local[keep], cv.normal[keep] = old[0][keep], old[1][keep], old[2][keep]

def shape_edges(cv, outfit, img, ramps):
    """Dark line on a Shape's pixels where they border another part. Call after painting."""
    for g in outfit:
        for s in g.shapes:
            if not s.edge:
                continue
            ids = [i for i, (n, _) in enumerate(cv.parts) if n == s.name]
            m = np.isin(cv.owner, ids)
            R = ramps[g.material]
            for y, x in zip(*np.nonzero(m)):
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    xx, yy = x + dx, y + dy
                    if 0 <= xx < cv.w and 0 <= yy < cv.h and cv.owner[yy, xx] >= 0 and not m[yy, xx]:
                        img[(int(x), int(y))] = R[1]
                        break

class Strap:
    def __init__(self, a, b, bone=None, bow=0.0, sample_rows=(), sample_cols=(),
                 dark_top=0.3, hosts=None, default_tone=4, bone_a=None):
        """bone_a: bone for end a when it moves separately (a cup on a jiggling breast)."""
        self.a, self.b, self.bone, self.bow, self.bone_a = a, b, bone, bow, bone_a
        self.sample_rows, self.sample_cols = sample_rows, sample_cols
        self.dark_top, self.hosts, self.default_tone = dark_top, hosts, default_tone

def _bone_T(cv, bone):
    if bone is None:
        return IDENTITY
    return getattr(cv, "pose_T", {}).get(bone, IDENTITY)

def _px(T, x, y):
    wx, wy = apply(T, x + 0.5, y + 0.5)
    return int(np.floor(wx)), int(np.floor(wy))

class Garment:
    def __init__(self, name, material, pieces, layer=0, covers=(), texture=None, shapes=()):
        """texture(lx, ly, part) -> how many tones darker a covered pixel is (0 = none),
        in rest-pose coordinates so the pattern rides with the rig (cloth weave, knots)."""
        self.name, self.material, self.pieces = name, material, pieces
        self.layer, self.covers, self.texture = layer, tuple(covers), texture
        self.shapes = tuple(shapes)
        # replaces: which halves of the linen base this piece stands in for
        # ("breasts", "groin"); the renderers skip that half of the base when it
        # is worn (user, 4 Dec: no linen peeking out from under full cover).
        # The piece alone must cover that half's private zone on every frame
        # (lint_heroine.lint_replacing_pieces).
        self.replaces = ()

    def paint(self, cv, tone, img, ramps):
        R = ramps[self.material]
        covers = [p for p in self.pieces if isinstance(p, Cover)]
        if covers:
            for y in range(cv.h):
                for x in range(cv.w):
                    o = cv.owner[y, x]
                    if o < 0:
                        continue
                    name = cv.parts[o][0]
                    lx, ly = cv.local[y, x]
                    def hit(c):
                        if not c.parts(name):
                            return False
                        if c.frame is None:
                            return c.test(lx, ly, name)
                        fx, fy = to_rest(_bone_T(cv, c.frame), x + 0.5, y + 0.5)
                        return c.test(fx, fy, name)
                    if any(hit(c) for c in covers):
                        t = min(max(tone[y, x], 1), len(R) - 1)
                        if self.texture:
                            t = max(1, t - self.texture(lx, ly, name))
                        img[(x, y)] = R[t]
        for s in self.pieces:
            if isinstance(s, Strap):
                self._strap(cv, img, R, s)

    def _strap(self, cv, img, R, s):
        T = _bone_T(cv, s.bone)
        TS = _bone_T(cv, s.bone_a) if s.bone_a else T
        cup = [img[_px(TS, x, y)] for y in s.sample_rows for x in s.sample_cols
               if img.get(_px(TS, x, y)) in R]
        base = sorted(R.index(c) for c in cup)[len(cup) // 2] if cup else s.default_tone
        (x0, y0), (x1, y1) = s.a, s.b
        if s.bone_a:
            # each end follows its own bone; the strap is redrawn between them in world rows
            x0, y0 = apply(TS, x0, y0); x1, y1 = apply(T, x1, y1)
            for y in range(int(np.floor(y1)), int(np.ceil(y0))):
                t = (y + 0.5 - y1) / (y0 - y1)
                px, py = int(np.floor(x1 + (x0 - x1) * t + s.bow * np.sin(np.pi * t))), y
                if not (0 <= px < cv.w and 0 <= py < cv.h):
                    continue
                if s.hosts is not None and (cv.owner[py, px] < 0 or cv.parts[cv.owner[py, px]][0] not in s.hosts):
                    continue
                img[(px, py)] = R[max(1, base - (1 if t < s.dark_top else 0))]
            return
        for y in range(int(y1), int(np.ceil(y0))):
            t = (y + 0.5 - y1) / (y0 - y1)
            x = x1 + (x0 - x1) * t + s.bow * np.sin(np.pi * t)
            wx, wy = apply(T, x, y + 0.5)
            px, py = int(np.floor(wx)), int(np.floor(wy))
            if not (0 <= px < cv.w and 0 <= py < cv.h):
                continue
            if s.hosts is not None and (cv.owner[py, px] < 0 or cv.parts[cv.owner[py, px]][0] not in s.hosts):
                continue
            img[(px, py)] = R[max(1, base - (1 if t < s.dark_top else 0))]


def replaced_halves(outfit):
    """the halves of the base ("breasts", "groin") the outfit stands in for"""
    out = set()
    for g in outfit:
        if getattr(g, "replaces_base", False): out |= {"breasts", "groin"}
        out |= set(getattr(g, "replaces", ()))
    return out
