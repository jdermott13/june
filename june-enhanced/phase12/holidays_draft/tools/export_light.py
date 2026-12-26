"""Time-of-day lighting: which kind of surface every room pixel is, for game/light.js.
Writes game/assets/light_masks.png: one 180x236 tile per view in man.order, red channel =
0 furniture/other, 1 wall, 2 floor or rug, 3 window glass (the sky), 4 lampshade / bulb.
Also checks the rooms drawn here equal the ones in the game's sheets (stops if they differ).
Run: python3 tools/export_light.py <june-art/src> <game dir>"""
import sys, json, os
import numpy as np
from PIL import Image
src, game = sys.argv[1], sys.argv[2]
sys.path.insert(0, src)
import rooms as R
man = json.load(open(os.path.join(game, "assets/manifest.json")))
WD, HT = 180, 236
out = np.zeros((HT, WD * len(man["order"]), 4), np.uint8); out[..., 3] = 255
glass = {tuple(c) for c in R.COMMON["glass"]}
lamp = {tuple(c) for c in R.COMMON["lamp"]} | {(250, 226, 150)}
LAMPS = {"end_table", "floor_lamp", "sconce", "chandelier"}
bad = 0
for vi, view in enumerate(man["order"]):
    room = R.VIEWS[view][1]
    sc = R.scene(view, R.CHOSEN[room])
    im = R.compose(sc)
    rgb = np.array(im)[:HT, :, :3]
    s, x, y, w, h = man["rooms"][view]["bg"]
    ref = np.array(Image.open(os.path.join(game, "assets", man["sheets"][s])).convert("RGB").crop((x, y, x + w, y + h)))
    d = int((np.abs(ref.astype(int) - rgb) > 0).any(axis=2).sum()); bad += d
    ids = np.zeros((HT, WD), np.uint8)
    pcs = [p for k in ("wall", "floor", "walldeco") for p in sc.pieces if p.kind == k] + sorted((p for p in sc.pieces if p.kind == "furniture"), key=lambda p: p.front)
    for p in pcs:
        m = np.array(p.im)[:HT, :, 3] > 0
        v = 1 if p.kind == "wall" else 2 if p.kind == "floor" or p.name == "rug" else 0
        ids[m] = v
        if p.name == "window" or p.name in LAMPS:
            cols = glass if p.name == "window" else lamp
            a = np.array(p.im)[:HT, :, :3]
            for c in cols:
                ids[m & (a == c).all(axis=2)] = 3 if p.name == "window" else 4
    out[:, vi * WD:(vi + 1) * WD, 0] = ids
    print(view, "differs from the game:", d, {i: int((ids == i).sum()) for i in range(5)})
if bad: sys.exit("rooms differ from the game's sheets")
Image.fromarray(out).save(os.path.join(game, "assets/light_masks.png"))
