"""Weather and seasons (22 Dec): the backyard and porch in spring, autumn, winter and snow (june-art/src/rooms_weather.py)
as game/assets/sheet_weather.png + weather.json. Summer is the room as it already is. Each look has its picture, its
surfaces (as in light_masks.png: 1 wall, 2 ground, 3 sky, 4 lamp, 5 lit window) and, on the porch, the wall behind the rocker.
Touches no other file, so it can run at any time. Run: python3 tools/export_weather.py <june-art/src> <game dir>"""
import sys, json, os
import numpy as np
from PIL import Image
src, game = sys.argv[1], sys.argv[2]
sys.path.insert(0, src)
import rooms as R, rooms_m2 as M, rooms_weather as Q
WD, HT = 180, 236
glass = {tuple(c) for c in R.COMMON["glass"]}; lampc = {tuple(c) for c in R.COMMON["lamp"]}
rock = json.load(open(os.path.join(game, "assets/manifest.json")))["rooms"]["porch"]["rock"]["bare"]
sheet = Image.new("RGBA", ((WD + 1) * 5, (HT + 1) * 4)); out = {"looks": {}}
def ids_of(sc, view):
    ids = np.zeros((HT, WD), np.uint8)
    pcs = [p for k in ("wall", "floor", "walldeco") for p in sc.pieces if p.kind == k] + sorted((p for p in sc.pieces if p.kind == "furniture"), key=lambda p: p.front)
    for p in pcs:
        a = np.array(p.im)[:HT]; m = a[:, :, 3] > 0; ids[m] = {"wall": 1, "floor": 2}.get(p.kind, 0)
        for names, cols, v in ((("sconce",), lampc, 4), (("door", "house_window"), glass, 5), (("wall",) if view == "backyard" else (), [M.SKY, M.SKY_LO, M.CLOUD], 3)):
            if p.name in names:
                for c in cols: ids[m & (a[:, :, :3] == c).all(axis=2)] = v
    return ids
def mask(ids):
    o = np.zeros((HT, WD, 4), np.uint8); o[..., 0] = ids; o[..., 3] = 255; return Image.fromarray(o)
MOVING = ("wash0", "wash1", "wash2", "basket")
for i, name in enumerate(Q.LOOKS):
    for j, view in enumerate(("backyard", "porch")):
        sc = Q.look(view, name); sc.pieces = [p for p in sc.pieces if p.name not in MOVING]; full = R.compose(sc).crop((0, 0, WD, HT))
        x, y = i * (WD + 1), j * 2 * (HT + 1)
        sheet.paste(full, (x, y)); sheet.paste(mask(ids_of(sc, view)), (x, y + HT + 1))
        o = out["looks"].setdefault(view, {})[name] = {"bg": [x, y, WD, HT], "mask": [x, y + HT + 1]}
        if view == "porch":
            ch = sc.piece("chair"); box = ch.im.getbbox(); sc.pieces = [p for p in sc.pieces if p.name != "chair"]; bare = R.compose(sc).crop((0, 0, WD, HT))
            solid = ch.im.getchannel("A").point(lambda v: 255 if v else 0).crop((0, 0, WD, HT)); bare = Image.composite(bare.convert("RGBA"), full.convert("RGBA"), solid).crop(box)
            assert [box[2] - box[0], box[3] - box[1], box[0], box[1]] == rock[3:], (box, rock)
            by = i * 120; sheet.paste(bare, (4 * (WD + 1), by)); o["bare"] = [4 * (WD + 1), by, bare.width, bare.height]
        print(view, name, len(full.getcolors(9999)), "colours")
t = np.array(Q.cloud_tones()); x, y = 4 * (WD + 1), 2 * (HT + 1); sheet.paste(mask(t), (x, y)); out["clouds"] = [x, y]
sheet.save(os.path.join(game, "assets/sheet_weather.png")); json.dump(out, open(os.path.join(game, "assets/weather.json"), "w"), separators=(",", ":"))
