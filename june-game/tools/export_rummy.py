"""Add the strip rummy art (june_rummy.py, review v1 8 Dec 2026) to an exported game: renders the
sprites + lingerie/garter patches + props into one extra sheet and merges them into manifest.json.
Run AFTER export_game.py (which rewrites the manifest):
  PYTHONDONTWRITEBYTECODE=1 python3 export_rummy.py JUNE_SRC AP_SRC AP_TOOLS GAMEDIR/assets"""
import sys, os, json, multiprocessing as mp
JSRC, APSRC, APTOOLS, OUT = sys.argv[1:5]
sys.path[:0] = [JSRC, APSRC, APTOOLS]
import numpy as np
from PIL import Image

import june_fit as JF, june_rummy as RU, june_lingerie as LG


def rgba(t):
    img, cv = t
    return np.array(JF.to_image(img, cv.w, cv.h)), tuple(int(v) for v in cv.rig.head_off)


def _patch(base, other):
    diff = (base != other).any(axis=2)
    if not diff.any():
        return None
    a = np.zeros_like(other); a[diff] = other[diff]
    return a


def dressed(arg):
    oid, k = arg
    key = f"{oid}|front|cards_{k}"
    base, head = rgba(RU.cards(oid, k))
    pats = {}
    for sid in LG.ORDER:
        JF.LINGERIE = sid
        try:
            pats[f"{key}|{sid}"] = _patch(base, rgba(RU.cards(oid, k))[0])
        finally:
            JF.LINGERIE = None
    for g in "AB":
        JF.GARTER = g
        try:
            pats[f"{key}|g{g}"] = _patch(base, rgba(RU.cards(oid, k))[0])
        finally:
            JF.GARTER = None
    return {key: (base, head)}, {k_: v for k_, v in pats.items() if v is not None}


def undies(what):
    if what == "cards":
        key = "lingerie|front|cards"
        base, head = rgba(RU.lingerie_cards())
        pats = {}
        for g in "AB":
            pats[f"{key}|g{g}"] = _patch(base, rgba(RU.lingerie_cards(None, garter=g))[0])
        for sid in LG.ORDER:
            s_img = rgba(RU.lingerie_cards(sid))[0]
            pats[f"{key}|{sid}"] = _patch(base, s_img)
            for g in "AB":
                pats[f"{key}|{sid}|g{g}"] = _patch(s_img, rgba(RU.lingerie_cards(sid, garter=g))[0])
            for n in "AB":
                pats[f"{key}|{sid}|n{n}"] = _patch(s_img, rgba(RU.lingerie_cards(sid, neg=n))[0])
    else:
        key = "lingerie|front|bare"
        base, head = rgba(RU.bare())
        pats = {f"{key}|{sid}": _patch(base, rgba(RU.bare(sid))[0]) for sid in LG.ORDER}
        for sid in [None] + LG.ORDER:
            img, cv = RU.bare(sid)
            assert not RU.nonip_bare(img, cv), ("R-NONIP", sid)
            assert not RU.briefs_cover(img, cv), ("R-BRIEFS", sid)
    return {key: (base, head)}, {k_: v for k_, v in pats.items() if v is not None}


def sits(pn):
    """v3.7g: her lingerie sitting sprites outside the card game, re-exported with the approved lap
    (export_game.lingerie_pose now applies june_rummy.fix_lap); they override export_game's entries"""
    import importlib.util
    spec = importlib.util.spec_from_file_location("game_export", os.path.join(os.path.dirname(os.path.abspath(__file__)), "export_game.py"))
    EG = importlib.util.module_from_spec(spec); spec.loader.exec_module(EG)
    res, pats = EG.lingerie_pose(("front", pn))
    pf = EG.face_patches()
    out = {}
    for k, r in res.items():
        if r["overlay"]:
            got = EG.overlay_face(r["img"], pf[r["face"]], r["head"])
            assert np.array_equal(got, r["baked"]), ("G-FACE", k)
        out[k] = (r["img"], r["head"], r["face"], r["overlay"])
    return out, pats


def trim(a):
    ys, xs = np.nonzero(a[:, :, 3] > 0)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    return Image.fromarray(a[y0:y1, x0:x1]), int(x0), int(y0)


def main():
    manp = os.path.join(OUT, "manifest.json")
    man = json.load(open(manp))
    jobs = [(o, k) for o in RU.STRIP for k in range(len(RU.STRIP[o]))]
    with mp.Pool(min(6, os.cpu_count())) as pool:
        res = pool.map(dressed, jobs) + pool.map(undies, ["cards", "bare"])
        res += pool.map(sits, ["sit_A", "sit_B"])
    # one new sheet (replacing an earlier rummy sheet if there is one)
    name = "sheet_rummy.png"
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
        assert st["y"] + h <= 1024, "rummy sheet full"
        sheet.alpha_composite(im, (st["x"], st["y"]))
        r = [idx, st["x"], st["y"], w, h]
        st["x"] += w + 1; st["row"] = max(st["row"], h)
        return r
    for k in [k for k in man["lg"] if k.startswith(("lingerie|front|sit_A|", "lingerie|front|sit_B|"))]:
        del man["lg"][k]                       # re-made below (a patch that no longer differs must not linger)
    n = 0
    for sprites, pats in res:
        for key, v in sprites.items():
            a, head = v[0], v[1]
            face, overlay = (v[2], v[3]) if len(v) > 2 else ("neutral", True)
            t, ox, oy = trim(a)
            feet = int(np.nonzero(a[:, :, 3].any(axis=1))[0].max())
            man["sprites"][key] = dict(r=add(t), o=[ox, oy], size=[a.shape[1], a.shape[0]], feet=feet,
                                       head=list(head), face=face, overlay=overlay)
            n += 1
        for key, a in sorted(pats.items()):
            t, ox, oy = trim(a)
            man["lg"][key] = dict(r=add(t), o=[ox, oy])
    props = {}
    for oid in RU.STRIP:
        for piece, (im, where) in RU.props_for(oid).items():
            props[f"{oid}|{piece}"] = dict(r=add(im), where=where)
    man["rummy"] = dict(props=props, shoes_at=[41, 199], pile_at=[102, 158], strip=RU.STRIP)
    bb = sheet.getbbox()
    sheet.crop((0, 0, 1024, bb[3])).save(os.path.join(OUT, name), optimize=True)
    json.dump(man, open(manp, "w"), separators=(",", ":"))
    print(n, "rummy sprites,", len(props), "props ->", name)


if __name__ == "__main__":
    main()
