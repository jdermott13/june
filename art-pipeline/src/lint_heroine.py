"""Lint spec for the heroine: which checks apply to each view, with the
character-specific facts (private zones, paired forms, declared shadows).
Run:  python3 lint_heroine.py        (exit code 1 on any failure)"""
import os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "..", "..", "tools", "lint"))
import sprite_lint as L
import front, side

# clothing materials: any ramp that is not part of her body
CLOTH = set(front.RAMPS) - {"skin", "hair", "eye", "lip", "white", "sheer_skin"}   # see-through gauze over skin covers nothing

# contact shadows we put there on purpose (pairs of base form names)
SHADOWS_FRONT = [("torso", "breast"), ("torso", "upperarm"), ("torso", "forearm"), ("torso", "hand"),
                 ("upperarm", "breast"), ("breast", "breast"), ("thigh", "thigh"),
                 ("neck", "face"), ("torso", "neck"),
                 # approved v8: inner-elbow shadow meets the lit forearm; hand occludes thigh
                 ("upperarm", "forearm"), ("thigh", "hand")]
SHADOWS_SIDE = [("torso", "breast"), ("torso", "upperarm"), ("breast", "upperarm"), ("torso", "forearm"),
                ("torso", "hand"), ("thigh", "hand"), ("thigh", "forearm"),
                ("neck", "head"), ("torso", "neck"),
                # far leg sits a shade darker than the near leg
                ("thigh", "thigh"), ("knee", "knee"), ("calf", "calf"), ("foot", "foot"),
                ("thigh", "calf"), ("calf", "knee"), ("thigh", "knee"), ("calf", "foot"), ("thigh", "torso")]

def to_sprite(name, mod, cv, pixels):
    parts = {}
    for y in range(mod.H):
        for x in range(mod.W):
            o = cv.owner[y, x]
            if o >= 0:
                parts[(x, y)] = cv.parts[o][0]
    return L.Sprite(name, mod.W, mod.H, dict(pixels), parts, front.RAMPS, front.LINES)

def ellipse_zone(cx, cy, rx, ry, u0, u1, v0, v1):
    z = []
    for y in range(int(cy - ry), int(cy + ry) + 1):
        for x in range(int(cx - rx), int(cx + rx) + 1):
            u = (x + 0.5 - cx) / rx; v = (y + 0.5 - cy) / ry
            if u * u + v * v < 1 and u0 <= u <= u1 and v0 <= v <= v1:
                z.append((x, y))
    return z

def front_checks():
    CX = front.CX
    zones = {
        "left breast": ellipse_zone(CX - 3.6, 24.4, 3.05, 2.85, -0.4, 0.4, -0.1, 0.6),
        "right breast": ellipse_zone(CX + 3.6, 24.4, 3.05, 2.85, -0.4, 0.4, -0.1, 0.6),
        "groin": [(x, y) for y in range(37, 41) for x in (23, 24)],
    }
    return [
        (L.palette, {}), (L.pinholes, {}), (L.specks, {}), (L.outline_closed, {}),
        (L.seams, {"allowed": SHADOWS_FRONT}),
        (L.overlay_hosts, {"overlay": "bikini", "hosts": {"torso", "breast", "thigh", "neck"}}),
        (L.components, {"material": "bikini", "max_count": 2}),
        (L.symmetry, {"axis2": 48, "tol": 0.04}),
        (L.paired, {"material": "bikini", "left": "breast-1", "right": "breast1"}),
        (L.paired, {"material": "skin", "left": "breast-1", "right": "breast1"}),
        (L.coverage, {"zones": zones, "materials": CLOTH}),
        (L.proportions, {"head_parts": {"face"}, "body_parts": {n for n, _ in front.build().parts}}),
        (L.face_brightness, {"face_parts": {"face"}, "body_parts": {"torso", "breast-1", "breast1"}}),
    ]

def side_checks():
    zones = {
        "breast": ellipse_zone(26.1, 24.4, 2.95, 2.85, 0.05, 1.0, -0.1, 0.7),
        # seen from the side, the groin is the front edge of the pelvis
        "groin": [(24, y) for y in range(36, 40)],
    }
    return [
        (L.palette, {}), (L.pinholes, {}), (L.specks, {}), (L.outline_closed, {}),
        (L.seams, {"allowed": SHADOWS_SIDE}),
        (L.overlay_hosts, {"overlay": "bikini", "hosts": {"torso", "breast", "neck"}}),
        # top (cup + band + strap) and thong; the hand splits the thong string in two
        (L.components, {"material": "bikini", "max_count": 3}),
        (L.coverage, {"zones": zones, "materials": CLOTH}),
        (L.proportions, {"head_parts": {"head"}}),
        (L.face_brightness, {"face_parts": {"head"}, "body_parts": {"torso", "breast"}}),
    ]

def views():
    """Fresh renders of both views: [(sprite, checks)]."""
    out = []
    cv = front.build(); px = front.render(cv)
    out.append((to_sprite("heroine front (S)", front, cv, px), front_checks()))
    cv = side.build(); px = side.render(cv)
    out.append((to_sprite("heroine side (E)", side, cv, px), side_checks()))
    return out

def lint_all(verbose=True):
    ok = True
    results = []
    for spr, checks in views():
        issues, passed = L.run(spr, checks)
        results.append((spr, issues, passed))
        if verbose:
            print(L.report(spr, issues, passed))
        ok &= not issues
    return ok, results



# ------------------------------------------------------------------ animation frames
SHADOWS_ANIM = SHADOWS_SIDE + [("upperarm", "forearm"), ("forearm", "hand"), ("upperarm", "hand"),
                               ("upperarm", "upperarm"), ("forearm", "forearm"), ("hand", "hand"),
                               ("upperarm", "thigh"), ("forearm", "thigh"), ("hand", "calf"),
                               ("upperarm", "head"), ("forearm", "head"), ("hand", "head"),
                               ("upperarm", "neck"), ("forearm", "neck"), ("hand", "neck"),
                               ("forearm", "breast"), ("hand", "breast"), ("knee", "foot"),
                               ("thigh", "foot"), ("calf", "torso"), ("knee", "torso"), ("foot", "foot")]

def frame_checks(cv):
    """Side-view checks for a posed frame: private zones move with the body bone."""
    import rig_side as R
    # zones are tested in each pixel's rest coordinates, on the body forms only;
    # a limb passing in front covers the zone by itself
    lx, ly = cv.local[..., 0], cv.local[..., 1]
    def zone(part, pred):
        return [(x, y) for y in range(cv.h) for x in range(cv.w)
                if cv.owner[y, x] >= 0 and cv.parts[cv.owner[y, x]][0] == part and pred(lx[y, x], ly[y, x])]
    def in_breast(x, y):
        u = (x - 26.1) / 2.95; v = (y - 24.4) / 2.85
        return u * u + v * v < 1 and u >= 0.05 and -0.1 <= v <= 0.7
    zones = {"breast": zone("breast", in_breast),
             "groin": zone("torso", lambda x, y: 36.4 <= y < 40.0 and x >= 24.2)}
    return [
        (L.palette, {}), (L.pinholes, {}), (L.specks, {}), (L.outline_closed, {}),
        (L.seams, {"allowed": SHADOWS_ANIM}),
        (L.overlay_hosts, {"overlay": "bikini", "hosts": {"torso", "breast", "neck"}}),
        (L.coverage, {"zones": zones, "materials": CLOTH}),
        # min_rel -0.05: a wrap over her chest leaves only shaded skin, and a 0.02 tone gap is noise
        (L.face_brightness, {"face_parts": {"head"}, "body_parts": {"torso", "breast"}, "min_rel": -0.05}),
        (L.face_visible, {"face_parts": {"head"}, "rest_count": _rest_face_count()}),
    ]

def _held_frames(A, name):
    """Frame indexes where a key pose is held (the same key repeated)."""
    loop, seq = A.ANIM[name]
    out, i = [], 0
    for j, (k, hold) in enumerate(seq):
        nxt = seq[j + 1][0] if j + 1 < len(seq) else (seq[0][0] if loop else k)
        if nxt == k:
            out += [(i + f, k) for f in range(hold)]
        i += hold
    return out

_REST_FACE = []
def _rest_face_count():
    """Visible face pixels in the approved side view (computed once)."""
    if not _REST_FACE:
        cv = side.build(); px = side.render(cv)
        _REST_FACE.append(sum(1 for y in range(cv.h) for x in range(cv.w)
                              if cv.owner[y, x] >= 0 and cv.parts[cv.owner[y, x]][0] == "head"
                              and px.get((x, y)) in front.RAMPS["skin"]))
    return _REST_FACE[0]

WRIST_MAX = 20   # R-WRIST: the wrist stays nearly in line with the forearm (slash feedback, 26 Nov)

def anim_issues(name, outfit=()):
    """Lint every frame of one animation (optionally wearing an outfit).
    Returns (failing [(frame name, issues)], notes, frame count)."""
    import poses as A
    import rig_side as R
    bad = []
    ps = A.secondary(name, [A.plant(p) for p in A.frames(name)])
    for i, p in enumerate(ps):
        cv = R.build(p, A.FRAME, A.ORIGIN); px = R.render(cv, outfit=outfit)
        spr = L.Sprite(f"{name}[{i + 1}]", cv.w, cv.h, dict(px),
                       {(x, y): cv.parts[cv.owner[y, x]][0] for y in range(cv.h) for x in range(cv.w) if cv.owner[y, x] >= 0},
                       front.RAMPS, front.LINES)
        issues = L.run(spr, frame_checks(cv))[0]
        if abs(p.get("hand", 0)) > WRIST_MAX:
            issues.append(L.Issue("R-WRIST", f"wrist bent {p['hand']:.0f} deg (max {WRIST_MAX}); turn the weapon in the grip instead"))
        bad.append((spr.name, issues))
    # R-FACEVIS allows a single passing frame mid-swing (natural for overhead strikes),
    # never two in a row and never a held key pose
    held = {i for i, k in _held_frames(A, name)}
    vis = [any(x.rule == "R-FACEVIS" for x in iss) for _, iss in bad]
    notes = []
    for i, (n, iss) in enumerate(bad):
        if vis[i] and not (i in held or (i > 0 and vis[i - 1]) or (i + 1 < len(vis) and vis[i + 1])):
            bad[i] = (n, [x for x in iss if x.rule != "R-FACEVIS"])
            notes.append(n)
    return [(n, iss) for n, iss in bad if iss], notes, len(ps)

def lint_anims(verbose=True, outfit=()):
    import poses as A
    ok = True
    for name in A.ANIM:
        bad, notes, n = anim_issues(name, outfit)
        ok &= not bad
        if verbose:
            print(f"{'PASS' if not bad else 'FAIL'}  {name}: {n} frames"
                  + (f"   (note: arm passes the face for one frame mid-swing: {', '.join(notes)})" if notes else ""))
            for fn, iss in bad:
                for i in iss:
                    print(f"      {fn}: {i.rule} {i.message} e.g. {i.pixels[:3]}")
    return ok

def lint_gear_sets(verbose=True):
    """Every gear set (garments_gear.GEAR, grouped by family_tier) worn whole, on
    every animation frame (side) and in the wardrobe's front view."""
    import garments_gear as G
    sets = {}
    for k in G.GEAR:
        sets.setdefault(k.rsplit("_", 1)[0], []).append(k)
    ok = True
    for name, ids in sets.items():
        if verbose: print(f"-- gear set {name}")
        ok &= lint_anims(verbose, outfit=[g for k in ids for g in G.GEAR[k]["side"]])
        cv = front.build(); px = front.render(cv, outfit=[g for k in ids for g in G.GEAR[k]["front"]])
        checks = [c for c in front_checks() if not (c[0] is L.symmetry and name in getattr(G, "ASYMMETRIC", ()))]
        issues, passed = L.run(to_sprite(f"{name} front", front, cv, px), checks)
        if verbose: print(L.report(to_sprite(f"{name} front", front, cv, px), issues, passed))
        ok &= not issues
    return ok

def lint_replacing_pieces(verbose=True):
    """A piece that replaces half of the linen base (Garment.replaces, user 4 Dec)
    is drawn on its own in the game, so it must cover that half's private zone
    by itself: worn alone, on every animation frame and in the front view."""
    import garments_gear as G
    ok = True
    for k, v in G.GEAR.items():
        if not any(getattr(g, "replaces", ()) or getattr(g, "replaces_base", False) for g in v["side"] + v["front"]):
            continue
        if verbose: print(f"-- replaces the base: {k} (worn alone)")
        ok &= lint_anims(verbose, outfit=v["side"])
        cv = front.build(); px = front.render(cv, outfit=v["front"])
        checks = [c for c in front_checks() if not (c[0] is L.symmetry and k.rsplit("_", 1)[0] in getattr(G, "ASYMMETRIC", ()))]
        issues, passed = L.run(to_sprite(f"{k} front", front, cv, px), checks)
        if verbose: print(L.report(to_sprite(f"{k} front", front, cv, px), issues, passed))
        ok &= not issues
    return ok

if __name__ == "__main__":
    ok, _ = lint_all()
    ok &= lint_anims()
    ok &= lint_gear_sets()
    ok &= lint_replacing_pieces()
    sys.exit(0 if ok else 1)
