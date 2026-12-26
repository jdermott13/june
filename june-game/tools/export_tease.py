"""Add the tease dance art (june-art/src/june_tease.py, review v1 8 Dec 2026) to an exported game:
the sway frames for every outfit + the "lingerie" pseudo-outfit, the hand-drawn hem lift for the day
dresses, their lingerie-set / stockings patches, into one extra sheet merged into manifest.json.
Run AFTER export_game.py (which rewrites the manifest); order with export_rummy.py doesn't matter.
  PYTHONDONTWRITEBYTECODE=1 python3 export_tease.py JUNE_SRC AP_SRC AP_TOOLS GAMEDIR/assets"""
import sys, os, json, multiprocessing as mp
JSRC, APSRC, APTOOLS, OUT = sys.argv[1:5]
sys.path[:0] = [JSRC, APSRC, APTOOLS]
import numpy as np
from PIL import Image

import june_fit as JF, june_tease as TZ, june_lingerie as LG, poses_june as PJ

SWAY = ["tease_sway", "tease_sway2"]
HEM = ["tease_hem_A"]
DAY = [o for o in JF.OUTFIT_IDS if o not in JF.NIGHTWEAR]


def _eg():
    import importlib.util
    spec = importlib.util.spec_from_file_location("game_export", os.path.join(os.path.dirname(os.path.abspath(__file__)), "export_game.py"))
    EG = importlib.util.module_from_spec(spec); spec.loader.exec_module(EG)
    return EG


def rgba(img, cv):
    return np.array(JF.to_image(img, cv.w, cv.h))


def render(oid, pn, face=None):
    old = PJ.POSES[pn]
    if face:
        PJ.POSES[pn] = dict(old, face=face)
    try:
        img, cv = TZ.fit(oid, pn)
    finally:
        PJ.POSES[pn] = old
    return rgba(img, cv), tuple(int(v) for v in cv.rig.head_off)


def _patch(base, other):
    diff = (base != other).any(axis=2)
    if not diff.any():
        return None
    a = np.zeros_like(other); a[diff] = other[diff]
    return a


def dressed(arg):
    oid, pn = arg
    key = f"{oid}|front|{pn}"
    base, head = render(oid, pn, "neutral")
    baked, _ = render(oid, pn)
    pats = {}
    for sid in LG.ORDER:
        JF.LINGERIE = sid
        try:
            pats[f"{key}|{sid}"] = _patch(base, render(oid, pn, "neutral")[0])
        finally:
            JF.LINGERIE = None
    for g in "AB":
        JF.GARTER = g
        try:
            pats[f"{key}|g{g}"] = _patch(base, render(oid, pn, "neutral")[0])
        finally:
            JF.GARTER = None
    face = PJ.POSES[pn].get("face")
    return {key: dict(img=base, head=head, face=face, overlay=True, baked=baked)}, {k: v for k, v in pats.items() if v is not None}


def undies(pn):
    EG = _eg()
    res, pats = EG.lingerie_pose(("front", pn))
    return res, pats


def main():
    EG = _eg()
    manp = os.path.join(OUT, "manifest.json")
    man = json.load(open(manp))
    jobs = [(o, p) for o in JF.OUTFIT_IDS for p in SWAY] + [(o, p) for o in DAY for p in HEM]
    with mp.Pool(min(6, os.cpu_count())) as pool:
        res = pool.map(dressed, jobs) + pool.map(undies, SWAY)
    pf = EG.face_patches()
    for sprites, _ in res:            # G-FACE: neutral base + the pose's face patch == the sprite drawn with that face
        for k, r in sprites.items():
            got = EG.overlay_face(r["img"], pf[r["face"]], r["head"])
            assert np.array_equal(got, r["baked"]), ("G-FACE", k)
    name = "sheet_tease.png"
    if name in man["sheets"]:
        idx = man["sheets"].index(name)
    else:
        idx = len(man["sheets"]); man["sheets"].append(name)
    sheet = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    st = {"x": 0, "y": 0, "row": 0}

    def add(im):
        w, h = im.size
        if st["x"] + w > 1024:
            st["x"], st["y"], st["row"] = 0, st["y"] + st["row"] + 1, 0
        assert st["y"] + h <= 1024, "tease sheet full"
        sheet.alpha_composite(im, (st["x"], st["y"]))
        r = [idx, st["x"], st["y"], w, h]
        st["x"] += w + 1; st["row"] = max(st["row"], h)
        return r

    def trim(a):
        ys, xs = np.nonzero(a[:, :, 3] > 0)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        return Image.fromarray(a[y0:y1, x0:x1]), int(x0), int(y0)
    for k in [k for k in man["lg"] if "|tease_" in k]:
        del man["lg"][k]
    n = 0
    for sprites, pats in res:
        for key, r in sprites.items():
            a = r["img"]
            t, ox, oy = trim(a)
            feet = int(np.nonzero(a[:, :, 3].any(axis=1))[0].max())
            man["sprites"][key] = dict(r=add(t), o=[ox, oy], size=[a.shape[1], a.shape[0]], feet=feet,
                                       head=list(r["head"]), face=r["face"], overlay=True)
            n += 1
        for key, a in sorted(pats.items()):
            t, ox, oy = trim(a)
            man["lg"][key] = dict(r=add(t), o=[ox, oy])
    bb = sheet.getbbox()
    sheet.crop((0, 0, 1024, bb[3])).save(os.path.join(OUT, name), optimize=True)
    json.dump(man, open(manp, "w"), separators=(",", ":"))
    print(n, "tease sprites ->", name, "rows", bb[3])


if __name__ == "__main__":
    main()
