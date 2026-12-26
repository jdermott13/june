"""Room decorations for a holiday (22 Dec): draws june-art/src/decor_<set>.py into game/assets/sheet_decor_<set>.png and adds
man.decor.<set> to manifest.json. Run LAST, after export_shop.py (safe to run again; touches nothing else in the manifest).
python3 tools/export_decor.py <june-art/src> <game dir> christmas
Every piece is cut out of the finished room with and without it, so its soft shadow comes along. In the manifest:
  sets[view][layout] = { back: [piece], front: [piece], bulbs: [[x, y, colour]] }   layout "" = first, "shop" = re-laid by the shop
  rooms[view][layout] = a room laid out again for the season { bg, mask, spots, lamp }   mask = tile in light_masks_decor_<set>.png
  parts[layout][name] = the pieces the game shows one by one (the tree and its trimmings, presents)   art[name] = little things"""
import sys, json, os
import numpy as np
from PIL import Image
src, game, which = sys.argv[1], sys.argv[2], sys.argv[3]; sys.path.insert(0, src)
import rooms as R, rooms_m2, rooms_shop as Q, importlib
D = importlib.import_module("decor_" + which)
man = json.load(open(os.path.join(game, "assets/manifest.json"))); name = f"sheet_decor_{which}.png"; W, H = 180, 236
if name not in man["sheets"]: man["sheets"].append(name)
si = man["sheets"].index(name); sheet = Image.new("RGBA", (724, 1100)); x = y = rowh = 0
def add(im, ax, ay):
    global x, y, rowh
    w, h = im.size
    if x + w > sheet.width: x, y, rowh = 0, y + rowh + 1, 0
    assert y + h <= sheet.height, "sheet full"
    sheet.paste(im, (x, y)); r = [si, x, y, w, h, ax, ay]; x += w + 1; rowh = max(rowh, h); return r
S_ = lambda ps: type("S", (), dict(shaded=True, pieces=ps))()
def comp(ps): return np.array(R.compose(S_(ps)).convert("RGBA"))[:H]
def cut(a):
    ys, xs = np.nonzero(a[..., 3])
    return add(Image.fromarray(a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]), int(xs.min()), int(ys.min()))
def diff(ps, new, hide=None):
    """the new pieces and their shadows, cut out of the room"""
    base, full = comp(ps), comp(ps + new); m = (full != base).any(axis=2); a = full.copy(); a[..., 3] = np.where(m, 255, 0); return cut(a)
def alone(p, over=()):
    """a piece with no shadow, minus what stands in front of it"""
    p.finish(); a = np.array(p.im)[:H].copy()
    for q in over: a[np.array(q.im)[:H, :, 3] > 0] = 0
    return a
M2 = {"bathroom": "B", "study": "A", "backyard": "A", "porch": "A"}
def room(view, lay):
    if view in Q.BASES or lay == "shop": sc = Q.layout(view, lay != "shop")
    else: sc = R.scene(view, M2.get(view) or R.CHOSEN[R.VIEWS[view][1]])
    return sc.pieces
out = dict(sets={}, rooms={}, parts={}, art={})
front = D.FRONT; bulbs = D.bulbs_plain()
for (view, lay), ps in D.rooms_plain().items():
    base = room(view, lay)
    for p in ps: p.finish()
    lst = [diff(base, ps)]; f = []
    for p in front.get(view, []):
        p.finish(); p.front = 400; r = diff(base, [p]); a = alone(p); f.append(cut(a)); lst.append(r)
    out["sets"].setdefault(view, {})[lay] = dict(back=lst, front=f, bulbs=bulbs.get(view, []))
glass = {tuple(c) for c in R.COMMON["glass"]}; lamp = {tuple(c) for c in R.COMMON["lamp"]}; tiles = []
for lay in ("", "shop"):
    ps, spots, T, back = D.living_couch("tv" if lay else "")
    for p in ps: p.finish()
    bg = add(R.compose(S_(ps)).convert("RGBA").crop((0, 0, W, H)), 0, 0)[:5]; ids = np.zeros((H, W), np.uint8)
    for p in [p for k in ("wall", "floor", "walldeco") for p in ps if p.kind == k] + sorted((p for p in ps if p.kind == "furniture"), key=lambda p: p.front):
        a = np.array(p.im)[:H]; m = a[..., 3] > 0; ids[m] = 1 if p.kind == "wall" else 2 if p.kind == "floor" or p.name == "rug" else 0
        if p.name in ("window", "floor_lamp"):
            for c in (glass if p.name == "window" else lamp): ids[m & (a[..., :3] == c).all(axis=2)] = 3 if p.name == "window" else 4
    tiles.append(ids); out["rooms"].setdefault("living_couch", {})[lay] = dict(bg=bg, mask=len(tiles) - 1, spots={k: dict(s) for k, s in spots.items()})
    t, li, at, tr = D.tree_layers(T, back); t.finish(); P = {}; over = [p for p in ps if p.kind == "furniture" and p.front > t.front]
    if not lay: sk = D.tree_skirt(T["cx"], 192, 26); sk.finish(); P["tree"] = diff(ps, [t, sk])
    else: P["tree"] = diff(ps, [t])
    P["lights"] = cut(alone(li, over)); P["trim"] = cut(alone(tr, over)); 
    for k in ("star", "angel"): P[k] = cut(alone(D.topper(T["cx"], T["top"], k)))
    hid = np.zeros((H, W), bool)
    for q in over: hid |= np.array(q.im)[:H, :, 3] > 0
    P["bulbs"] = [[int(a), int(b), c] for a, b, c in at if not hid[b, a] and a < W - 1 and a > 0]
    pile = [D.gift("g1", 126, 200, 17, 13, D.TURQ, D.WH, 1), D.gift("g3", 146, 205, 13, 17, D.CR, D.RED, 2), D.gift("g2", 162, 202, 14, 9, D.PK, D.RED, 2)] if not lay else [D.gift("g1", 111, 203, 17, 12, D.TURQ, D.WH, 1), D.gift("g2", 123, 209, 14, 8, D.PK, D.RED, 2)]
    his, hers = ((D.forhim(127, 182), D.forher(146, 182)) if not lay else (D.forhim(7, 152), D.forher(25, 152)))
    base = ps + [t]
    for p in pile + [his, hers]: p.finish()
    P["pile"] = diff(base, pile); his.front = hers.front = 400
    P["forhim"] = diff(base + pile, [his]); P["forher"] = diff(base + pile, [hers])
    ob = D.ornament_box(126, 206) if not lay else D.ornament_box(106, 208)
    for p in ob: p.finish()
    P["box"] = diff(base, ob); P["at"] = {"forhim": 134 if not lay else 16, "forher": 151 if not lay else 32, "tree": 151 if not lay else 34, "tap": [T["cx"] - 24, T["top"] - 8, 48, (T["base"] if not lay else 114) - T["top"] + 8]}
    out["parts"][lay] = P
for k in ("snow_globe", "music_box", "photo_frame"): out["art"][k] = cut(alone(getattr(D, k)(20, 60)))[:5]
t = np.zeros((H, W * len(tiles), 4), np.uint8); t[..., 3] = 255; t[..., 0] = np.concatenate(tiles, axis=1)
Image.fromarray(t).save(os.path.join(game, f"assets/light_masks_decor_{which}.png"))
man.setdefault("decor", {})[which] = out
sheet = sheet.crop((0, 0, sheet.width, y + rowh)); sheet.save(os.path.join(game, "assets", name)); json.dump(man, open(os.path.join(game, "assets/manifest.json"), "w"), separators=(",", ":"))
print("sheet", sheet.size)
