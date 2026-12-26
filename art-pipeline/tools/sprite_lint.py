"""Sprite linter: mechanical checks that run before anything is shown for review.

A Sprite is the rendered pixels plus what the renderer knows about them:
  pixels  {(x, y): "#rrggbb"}            final image
  parts   {(x, y): part_name}            which body form owns each pixel (or absent)
  ramps   {material: [hex, ...]}         palette ramps, darkest first
  lines   {material: hex}                outline colour per material
Each check returns a list of Issue(rule, message, pixels). Rule ids match
docs/ART_RULES.md, so every failure points at the rule it breaks.
"""
from dataclasses import dataclass, field
from collections import deque

N4 = ((1, 0), (-1, 0), (0, 1), (0, -1))
N8 = N4 + ((1, 1), (1, -1), (-1, 1), (-1, -1))

@dataclass
class Issue:
    rule: str
    message: str
    pixels: list = field(default_factory=list)

@dataclass
class Sprite:
    name: str
    w: int
    h: int
    pixels: dict
    parts: dict
    ramps: dict
    lines: dict

    def __post_init__(self):
        self.mat_of = {}
        self.tone_of = {}
        for m, r in self.ramps.items():
            for i, c in enumerate(r):
                self.mat_of[c] = m; self.tone_of[c] = i
        self.line_colors = set(self.lines.values())

    def material(self, p):
        return self.mat_of.get(self.pixels.get(p))

    def tone(self, p):
        return self.tone_of.get(self.pixels.get(p))

# ------------------------------------------------------------------ basic
def palette(s):
    """R-PAL: every pixel is a ramp colour or an outline colour."""
    bad = [p for p, c in s.pixels.items() if c not in s.mat_of and c not in s.line_colors]
    return [Issue("R-PAL", f"{len(bad)} pixels use colours outside the palette", bad)] if bad else []

def pinholes(s):
    """R-PIN: no background pixel boxed in by the sprite (3+ solid neighbours)."""
    bad = []
    for y in range(s.h):
        for x in range(s.w):
            if (x, y) not in s.pixels and sum((x + dx, y + dy) in s.pixels for dx, dy in N4) >= 3:
                bad.append((x, y))
    return [Issue("R-PIN", f"{len(bad)} pinhole(s) show the background through the sprite", bad)] if bad else []

def specks(s):
    """R-SPECK: no stray solid pixel hanging off the sprite (0-1 solid neighbours)."""
    bad = [p for p in s.pixels if sum((p[0] + dx, p[1] + dy) in s.pixels for dx, dy in N4) <= 1]
    return [Issue("R-SPECK", f"{len(bad)} stray pixel(s) stick out of the silhouette", bad)] if bad else []

def outline_closed(s):
    """R-OUTLINE: every pixel on the silhouette edge is an outline colour."""
    bad = []
    for p, c in s.pixels.items():
        edge = any((p[0] + dx, p[1] + dy) not in s.pixels for dx, dy in N4)
        if edge and c not in s.line_colors:
            bad.append(p)
    return [Issue("R-OUTLINE", f"{len(bad)} silhouette pixel(s) are missing their outline", bad)] if bad else []

# ------------------------------------------------------------------ structure
def seams(s, material="skin", max_jump=2, allowed=()):
    """R-SEAM: where two forms of the same material meet, the shading may not
    jump by more than max_jump tones unless that pair is a declared shadow."""
    allowed = {frozenset(a) for a in allowed}
    bad = set()
    for p, part in s.parts.items():
        if s.material(p) != material:
            continue
        for dx, dy in ((1, 0), (0, 1)):
            q = (p[0] + dx, p[1] + dy)
            qp = s.parts.get(q)
            if qp is None or qp == part or s.material(q) != material:
                continue
            if frozenset((_base(part), _base(qp))) in allowed:
                continue
            if abs(s.tone(p) - s.tone(q)) > max_jump:
                bad.update((p, q))
    return [Issue("R-SEAM", f"hard shading seam between forms ({len(bad)} px)", sorted(bad))] if bad else []

def _base(name):
    """'thigh-1' / 'thigh1' / 'thighN' / 'thighF' -> 'thigh' for pair rules."""
    n = name.rstrip("0123456789").rstrip("-")
    return n[:-1] if n[-1:] in ("N", "F") else n

def overlay_hosts(s, overlay, hosts):
    """R-LAYER: an overlay material (clothing) may only be painted on its host
    forms. Catches clothing drawn over a limb that is in front of it."""
    bad = [p for p in s.pixels if s.material(p) == overlay and p in s.parts
           and _base(s.parts[p]) not in hosts]
    return [Issue("R-LAYER", f"{overlay} painted over a form it should sit behind "
                  f"({sorted({s.parts[p] for p in bad})})", bad)] if bad else []

def components(s, material, max_count, min_size=1):
    """R-ATTACH: a material forms at most max_count connected pieces (8-way).
    A strap that doesn't reach its cup shows up as an extra piece."""
    todo = {p for p in s.pixels if s.material(p) == material}
    pieces = []
    while todo:
        start = todo.pop(); comp = [start]; dq = deque([start])
        while dq:
            x, y = dq.popleft()
            for dx, dy in N8:
                q = (x + dx, y + dy)
                if q in todo:
                    todo.remove(q); comp.append(q); dq.append(q)
        if len(comp) >= min_size:
            pieces.append(comp)
    if len(pieces) > max_count:
        small = sorted(pieces, key=len)[:len(pieces) - max_count]
        return [Issue("R-ATTACH", f"{material} is in {len(pieces)} pieces (expected at most {max_count}); "
                      f"detached piece sizes {[len(c) for c in small]}", [p for c in small for p in c])]
    return []

def symmetry(s, axis2, tol=0.04, rows=None):
    """R-SYM: front views are mirror images across x = axis2/2 (silhouette)."""
    rows = rows or range(s.h)
    bad = []
    tot = 0
    for y in rows:
        for x in range(s.w):
            a = (x, y) in s.pixels; b = (axis2 - 1 - x, y) in s.pixels
            tot += a
            if a != b:
                bad.append((x, y))
    frac = len(bad) / max(1, tot)
    return [Issue("R-SYM", f"silhouette is {frac:.1%} asymmetric (limit {tol:.0%})", bad)] if frac > tol else []

def paired(s, material, left, right, tol=0.2):
    """R-PAIR: paired forms show a material in about equal amounts
    (e.g. both cups read the same)."""
    a = [p for p in s.pixels if s.material(p) == material and s.parts.get(p) == left]
    b = [p for p in s.pixels if s.material(p) == material and s.parts.get(p) == right]
    big = max(len(a), len(b), 1)
    if abs(len(a) - len(b)) / big > tol:
        return [Issue("R-PAIR", f"{material} on {left} vs {right}: {len(a)} vs {len(b)} px", a + b)]
    return []

# ------------------------------------------------------------------ content and style
def coverage(s, zones, materials):
    """R-COVER: every pixel of each private zone is covered by a clothing material.
    No gear combination may ever leave these bare."""
    out = []
    for zname, zone in zones.items():
        bare = [p for p in zone if p in s.pixels and s.pixels[p] not in s.line_colors
                and s.material(p) not in materials]
        if bare:
            out.append(Issue("R-COVER", f"zone '{zname}' is uncovered at {len(bare)} px", bare))
    return out

def proportions(s, head_parts, min_heads=5.0, body_parts=None):
    """R-ADULT: total height / head height must read as an adult.
    Head = top of the sprite to the lowest pixel of the head forms (the chin).
    Chibi bodies are 2-3 heads; adult game sprites sit around 5-7.
    body_parts: measure only her own forms, so a tall hood doesn't count as head."""
    ys = [y for (x, y) in s.pixels if body_parts is None or s.parts.get((x, y)) in body_parts]
    top = min(ys); feet = max(ys)
    chin = max(y for p, (x, y) in ((n, q) for q, n in s.parts.items()) if p in head_parts)
    heads = (feet - top + 1) / max(1, chin - top + 1)
    return [Issue("R-ADULT", f"{heads:.2f} heads tall (minimum {min_heads})")] if heads < min_heads else []

def face_brightness(s, face_parts, body_parts, min_rel=0.0, min_body=12):
    """R-FACE: the face is lit at least as well as the body (a dark face reads as evil).
    Skipped when fewer than min_body body-skin pixels show (a robe leaving a lit
    sliver of chest says nothing about her lighting)."""
    def tones(parts):
        return [s.tone(p) for p, n in s.parts.items() if n in parts and s.material(p) == "skin"]
    bt = tones(body_parts)
    if len(bt) < min_body:
        return []
    ft = tones(face_parts)
    f, b = sum(ft) / max(1, len(ft)), sum(bt) / len(bt)
    return [Issue("R-FACE", f"face mean tone {f:.2f} is darker than the body's {b:.2f}")] if f - b < min_rel else []

def face_visible(s, face_parts, rest_count, min_frac=0.8):
    """R-FACEVIS: a limb or prop never hides the face (at least min_frac of the
    rest pose's face pixels must still show)."""
    n = sum(1 for p, part in s.parts.items() if part in face_parts and s.material(p) == "skin")
    frac = n / max(1, rest_count)
    return [Issue("R-FACEVIS", f"only {frac:.0%} of her face is visible (minimum {min_frac:.0%})")] if frac < min_frac else []

# ------------------------------------------------------------------ runner
def run(s, checks):
    """checks: list of (fn, kwargs). Returns (issues, passed_rule_ids)."""
    issues, passed = [], []
    for fn, kw in checks:
        got = fn(s, **kw)
        rule = (fn.__doc__ or "").split(":")[0].strip()
        (issues.extend(got) if got else passed.append(rule))
    return issues, passed

def report(s, issues, passed):
    lines = [f"== {s.name}: " + ("PASS" if not issues else f"{len(issues)} issue(s)")]
    for r in sorted(set(passed)):
        lines.append(f"   ok   {r}")
    for i in issues:
        where = f" e.g. {i.pixels[:4]}" if i.pixels else ""
        lines.append(f"   FAIL {i.rule}: {i.message}{where}")
    return "\n".join(lines)
