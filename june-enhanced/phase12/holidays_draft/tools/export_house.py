"""The rest of the house (22 Dec): draws the bathroom, sewing room, backyard and porch (june-art/src/rooms_m2.py) into
game/assets/sheet_house.png, adds them to manifest.json (rooms, order, sheets) and adds their tiles to light_masks.png.
The first seven rooms' tiles are kept as export_light.py made them. Safe to run again.
Surface kinds: 0 other, 1 wall, 2 floor or rug, 3 sky (window glass; the backyard's sky and clouds), 4 lampshade,
5 a house window seen from outside (glows when the lamps are on).
Run: python3 tools/export_house.py <june-art/src> <game dir>"""
import sys, json, os
import numpy as np
from PIL import Image
src, game = sys.argv[1], sys.argv[2]
sys.path.insert(0, src)
import rooms as R, rooms_m2 as M
CHOSEN = {"bathroom": "B", "study": "A", "backyard": "A", "porch": "A"}      # arrow order after the bedroom
WD, HT = 180, 236
man = json.load(open(os.path.join(game, "assets/manifest.json")))
name = "sheet_house.png"
if name not in man["sheets"]: man["sheets"].append(name)
si = man["sheets"].index(name)
man["order"] = [v for v in man["order"] if v not in CHOSEN] + list(CHOSEN)
old = Image.open(os.path.join(game, "assets/light_masks.png")).convert("RGBA")
n0 = len(man["order"]) - len(CHOSEN)
masks = Image.new("RGBA", (WD * len(man["order"]), HT), (0, 0, 0, 255)); masks.paste(old.crop((0, 0, WD * n0, HT)), (0, 0))
sheet = Image.new("RGBA", (WD * 2 + 2 + 120, HT * 2 + 1))
glass = {tuple(c) for c in R.COMMON["glass"]}; lamp = {tuple(c) for c in R.COMMON["lamp"]}
# pieces that move are kept out of the room pictures and drawn by the game: the machine and its cloth, the wash and its basket
MOVING = {"study": ("machine", "drape"), "backyard": ("wash0", "wash1", "wash2", "basket")}
for i, (view, cw) in enumerate(CHOSEN.items()):
    sc = R.scene(view, cw); sc.pieces = [p for p in sc.pieces if p.name not in MOVING.get(view, ())]
    x, y = (i % 2) * (WD + 1), (i // 2) * (HT + 1)
    sheet.paste(R.compose(sc).crop((0, 0, WD, HT)), (x, y))
    spots = {}
    for k, s in sc.spots.items():
        s = dict(s); b = s.pop("behind", None)
        if b:                                       # furniture in front of her, drawn again over her
            p = sc.piece(b); x0, y0, x1, y1 = p.im.getbbox()
            sheet.paste(p.im.crop((x0, y0, x1, y1)), (WD * 2 + 2, 0)); s["front"] = [si, WD * 2 + 2, 0, x1 - x0, y1 - y0, x0, y0]
        if "via" in s: s["via"] = list(s["via"])
        spots[k] = s
    man["rooms"][view] = {"title": sc.title, "room": sc.room, "bg": [si, x, y, WD, HT], "spots": spots}
    ids = np.zeros((HT, WD), np.uint8)
    pcs = [p for k in ("wall", "floor", "walldeco") for p in sc.pieces if p.kind == k] + sorted((p for p in sc.pieces if p.kind == "furniture"), key=lambda p: p.front)
    for p in pcs:
        a = np.array(p.im)[:HT]; m = a[:, :, 3] > 0
        ids[m] = {"wall": 1, "floor": 2}.get(p.kind, 0)
        for names, cols, v in ((("window",), glass, 3), (("sconce", "desk"), lamp, 4), (("door", "house_window"), glass, 5), (("wall",) if view == "backyard" else (), [M.SKY, M.SKY_LO, M.CLOUD], 3)):
            if p.name in names:
                for c in cols: ids[m & (a[:, :, :3] == c).all(axis=2)] = v
    o = np.zeros((HT, WD, 4), np.uint8); o[..., 0] = ids; o[..., 3] = 255
    masks.paste(Image.fromarray(o), (WD * (n0 + i), 0))
    print(view, {k: int((ids == k).sum()) for k in range(6)})
# the porch rocker, so it can rock: the porch without the chair (its own box only), and the chair by itself; cut = the seat's front edge
sc = R.scene("porch", CHOSEN["porch"]); ch = sc.piece("chair"); x0, y0, x1, y1 = ch.im.getbbox(); full = R.compose(sc)
sc.pieces = [p for p in sc.pieces if p.name != "chair"]; bare = R.compose(sc)
solid = ch.im.getchannel("A").point(lambda v: 255 if v else 0); bare = Image.composite(bare.convert("RGBA"), full.convert("RGBA"), solid.crop((0, 0) + full.size))      # (its shadow stays on the wall)
sheet.paste(bare.crop((x0, y0, x1, y1)), (WD * 2 + 2, 120)); sheet.paste(ch.im.crop((x0, y0, x1, y1)), (WD * 2 + 2, 240))
man["rooms"]["porch"]["rock"] = {"bare": [si, WD * 2 + 2, 120, x1 - x0, y1 - y0, x0, y0], "chair": [si, WD * 2 + 2, 240, x1 - x0, y1 - y0, x0, y0], "cut": ch.front + 4 - R.SEAT_H + 6}
print("rocker", man["rooms"]["porch"]["rock"])
# the moving pieces, each on its own: [sheet, x, y, w, h, where x, where y]
cx, cy, rowh = 0, HT * 2 + 2, 0
big = Image.new("RGBA", (sheet.width, sheet.height + 170)); big.paste(sheet, (0, 0)); sheet = big
def crop(p):
    global cx, cy, rowh
    x0, y0, x1, y1 = p.im.getbbox(); w, h = x1 - x0, y1 - y0
    if cx + w > sheet.width: cx, cy, rowh = 0, cy + rowh + 1, 0
    assert cy + h <= sheet.height
    sheet.paste(p.im.crop((x0, y0, x1, y1)), (cx, cy)); r = [si, cx, cy, w, h, x0, y0]; cx += w + 1; rowh = max(rowh, h); return r
CS, CB = R.COLORWAYS["study"][CHOSEN["study"]], R.COLORWAYS["backyard"][CHOSEN["backyard"]]
man["rooms"]["study"]["machine"] = [crop(M.sewing_machine(102, 206, True, CS, f).finish()) for f in range(4)]
man["rooms"]["study"]["drape"] = [crop(M.sewing_drape(122, 160, 206, True, f).finish()) for f in range(4)]
man["rooms"]["backyard"]["wash"] = [crop(M.wash_piece(k, True, CB).finish()) for k in range(3)]
man["rooms"]["backyard"]["washAt"] = list(M.WASH_AT); man["rooms"]["backyard"]["pegs"] = [M.wash_pegs(k) for k in range(3)]; man["rooms"]["backyard"]["peg"] = crop(M.wash_peg())
man["rooms"]["backyard"]["basket"] = [crop(M.wash_basket(105, 200, True, CB, k).finish()) for k in range(4)]
# the way round a table: she walks in beside it, then along behind it to her chair (never through it)
man["rooms"]["study"]["spots"]["sit"]["via"] = 84; man["rooms"]["dining"]["spots"]["sit"]["via"] = 40
sheet.save(os.path.join(game, "assets", name)); masks.save(os.path.join(game, "assets/light_masks.png"))
json.dump(man, open(os.path.join(game, "assets/manifest.json"), "w"), separators=(",", ":"))
