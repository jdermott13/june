"""Home upgrades (22 Dec): draws june-art/src/rooms_shop.py into game/assets/sheet_shop.png and adds man.shop to manifest.json.
Each piece is cut from the finished room with and without it, so its soft shadow on the wall and floor comes along.
Safe to run again; touches nothing else in the manifest. Run: python3 tools/export_shop.py <june-art/src> <game dir>"""
import sys, json, os
import numpy as np
from PIL import Image
src, game = sys.argv[1], sys.argv[2]; sys.path.insert(0, src)
import rooms as R, rooms_m2, rooms_shop as Q
man = json.load(open(os.path.join(game, "assets/manifest.json"))); name = "sheet_shop.png"
if name not in man["sheets"]: man["sheets"].append(name)
si = man["sheets"].index(name); W, H = 180, 236
sheet = Image.new("RGBA", (560, 560)); x = y = rowh = 0; out = {}
def add(im, ax, ay):
    global x, y, rowh
    w, h = im.size
    if x + w > sheet.width: x, y, rowh = 0, y + rowh + 1, 0
    assert y + h <= sheet.height
    sheet.paste(im, (x, y)); r = [si, x, y, w, h, ax, ay]; x += w + 1; rowh = max(rowh, h); return r
for view, cw in (("living_radio", None), ("bedroom_dresser", None), ("study", "A"), ("kitchen_stove", None)):
    cw = cw or R.CHOSEN[R.VIEWS[view][1]]; sc = R.scene(view, cw)
    if view == "study": sc.pieces = [p for p in sc.pieces if p.name not in ("machine", "drape")]
    if view in Q.LAYOUTS: sc = Q.layout(view)
    base = np.array(R.compose(sc))[:H]
    for nm, frames in Q.layers(view, cw):
        out[nm] = []
        for p in frames:
            p.finish(); front = p.kind == "walldeco"
            if nm in ("disc",):                       # (sits on the hi-fi: no shadow of its own)
                a = np.array(p.im)[:H]
            else:
                k = p.kind; p.kind, f0 = "furniture", p.front; p.front = 400 if front or nm in ("stool", "singer") else f0
                full = np.array(R.compose(type("S", (), dict(shaded=True, pieces=sc.pieces + [p]))()))[:H]
                a = full.copy(); a[..., 3] = np.where((full != base).any(axis=2) | (np.array(p.im)[:H, :, 3] > 0), 255, 0)
            ys, xs = np.nonzero(a[..., 3]); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
            out[nm].append(add(Image.fromarray(a[y0:y1, x0:x1]), int(x0), int(y0)))
# the re-laid rooms: the whole background, where she sits and stands in them, and what kind of surface each pixel is (for light.js)
glass = {tuple(c) for c in R.COMMON["glass"]}; lamp = {tuple(c) for c in R.COMMON["lamp"]} | {(250, 226, 150)}; tiles = []
out["rooms"] = {}
def relaid(view, base):
    sc = Q.layout(view, base); r = add(R.compose(sc).convert("RGBA").crop((0, 0, W, H)), 0, 0)[:5]; ids = np.zeros((H, W), np.uint8)
    for p in [p for k in ("wall", "floor", "walldeco") for p in sc.pieces if p.kind == k] + sorted((p for p in sc.pieces if p.kind == "furniture"), key=lambda p: p.front):
        a = np.array(p.im)[:H]; m = a[..., 3] > 0; ids[m] = 1 if p.kind == "wall" else 2 if p.kind == "floor" or p.name == "rug" else 0
        if p.name in ("window", "floor_lamp"):
            for c in (glass if p.name == "window" else lamp): ids[m & (a[..., :3] == c).all(axis=2)] = 3 if p.name == "window" else 4
    tiles.append(ids); return dict(bg=r, mask=len(tiles) - 1, spots={k: dict(s) for k, s in sc.spots.items()})
for view, (need, _) in Q.LAYOUTS.items():
    out["rooms"][view] = dict(needs=need, **relaid(view, False))
    if view in Q.BASES: b = relaid(view, True); out["rooms"][view]["base"] = dict(bg=b["bg"], mask=b["mask"])
t = np.zeros((H, W * len(tiles), 4), np.uint8); t[..., 3] = 255; t[..., 0] = np.concatenate(tiles, axis=1)
Image.fromarray(t).save(os.path.join(game, "assets/light_masks_shop.png"))
out["screen"] = Q.tv_rows(); man["shop"] = out
sheet.save(os.path.join(game, "assets", name)); json.dump(man, open(os.path.join(game, "assets/manifest.json"), "w"), separators=(",", ":"))
print({k: len(v) for k, v in out.items()}, "used", y + rowh)
