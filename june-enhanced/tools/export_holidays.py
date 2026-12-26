"""Holiday decorations (22 Dec): draws june-art/src/holidays.py into game/assets/sheet_holidays.png and adds man.hol to manifest.json.
Each day and room is one picture behind June ("back") and one in front of her ("front", things on the dining table).
Safe to run again. Run after export_house.py / export_shop.py: python3 tools/export_holidays.py <june-art/src> <game dir>"""
import sys, json, os
import numpy as np
from PIL import Image
src, game = sys.argv[1], sys.argv[2]; sys.path.insert(0, src)
import rooms as R, holidays as Q
A = os.path.join(game, "assets"); man = json.load(open(os.path.join(A, "manifest.json"))); name = "sheet_holidays.png"
if name not in man["sheets"]: man["sheets"].append(name)
si = man["sheets"].index(name); W, H = 180, 236
sheet = Image.new("RGBA", (720, 900)); x = y = rowh = 0
def add(im, ax=0, ay=0):
    global x, y, rowh
    a = np.array(im); ys, xs = np.nonzero(a[..., 3]); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; im = im.crop((x0, y0, x1, y1)); w, h = im.size
    if x + w > sheet.width: x, y, rowh = 0, y + rowh + 1, 0
    assert y + h <= sheet.height, "sheet full"
    sheet.paste(im, (x, y)); r = [si, x, y, w, h, int(x0) + ax, int(y0) + ay]; x += w + 1; rowh = max(rowh, h); return r
def bgof(r): return np.array(Image.open(os.path.join(A, man["sheets"][r[0]])).convert("RGBA").crop((r[1], r[2], r[1] + r[3], r[2] + r[4])))
masks = np.array(Image.open(os.path.join(A, "light_masks.png")))[..., 0]; smask = np.array(Image.open(os.path.join(A, "light_masks_shop.png")))[..., 0]
def surfaces(view, relaid):
    if relaid: i = man["shop"]["rooms"][view]["mask"]; return smask[:, i * W:(i + 1) * W]
    i = man["order"].index(view); return masks[:, i * W:(i + 1) * W]
def picture(ps, view, relaid, shade):
    im = np.array(Q.flatten(ps).crop((0, 0, W, H)))
    if shade:                                   # the rooms' own drop shadow: one step darker on the wall, down and to the right
        r = (man["shop"]["rooms"] if relaid else man["rooms"])[view]["bg"]; bg = bgof(r); m = im[..., 3] > 0; s = np.zeros_like(m); s[1:, 1:] = m[:-1, :-1]; s &= ~m & (surfaces(view, relaid) == 1)
        im[s, :3] = (bg[s, :3] * [.86, .84, .88]).astype(np.uint8); im[s, 3] = 255
    return Image.fromarray(im)
out = {}
for day in Q.DAYS:
    out[day] = {}
    for view in Q.VIEWS_ALL:
        for relaid in ((False, True) if view in man["shop"]["rooms"] else (False,)):
            B, F = Q.decor(day, view, relaid)
            if B: out[day].setdefault(view, {})["back2" if relaid else "back"] = add(picture(B, view, relaid, True))
            if F: out[day].setdefault(view, {})["front"] = add(picture(F, view, relaid, False))
# the sky over the backyard (fireworks only show there), the five hidden eggs, the pumpkins' lit faces
i = man["order"].index("backyard"); sky = masks[:, i * W:(i + 1) * W] == 3; im = np.zeros((H, W, 4), np.uint8); im[sky] = 255
extra = {"sky": add(Image.fromarray(im)), "eggs": []}
# (each egg: where it's hidden, in which view; the one in the yard sits in the grass)
for (view, ex, ey), c, s in zip((("backyard", 116, 168), ("porch", 102, 184), ("living_couch", 80, 188), ("kitchen_sink", 58, 114), ("bedroom_dresser", 33, 49)), (Q.PINK, Q.BUTTER, Q.MINT, Q.LILAC, Q.BLUE), (Q.WHITE, Q.PINK, Q.WHITE, Q.BUTTER, Q.WHITE)):
    p = Q.deco("e", False); Q.egg(p, ex, ey, c, s); g = Q.deco("g", False)
    if view == "backyard":
        for dx, h in ((-4, 3), (-2, 2), (0, 3), (3, 2), (4, 4)): g.rect(ex + dx, ey - h + 1, ex + dx, ey + 1, (104, 158, 84))
    extra["eggs"].append(list(add(Q.flatten([p, g]).crop((0, 0, W, H)))) + [view])
def lit(args):
    a, b = [np.array(Q.flatten(Q.pumpkin(*args, True, l)).crop((0, 0, W, H))) for l in (False, True)]; b[(a == b).all(axis=2)] = 0; return add(Image.fromarray(b))
extra["lit"] = {"porch": [lit(p) for p in Q.PORCH_PUMPKINS], "dining": [lit(Q.TABLE_PUMPKIN)]}
extra["flames"] = Q.FLAMES
# her keepsake case in the sewing room: the case with its shadow, then one keepsake per big day
extra["case"] = add(picture([Q.keep_case()], "study", False, True)); extra["keeps"] = {k: add(Q.flatten([Q.keepsake(k)]).crop((0, 0, W, H))) for k in Q.KEEPS}
man["hol"] = {"days": out, "extra": extra}
sheet = sheet.crop((0, 0, sheet.width, y + rowh)); sheet.save(os.path.join(A, name)); json.dump(man, open(os.path.join(A, "manifest.json"), "w"), separators=(",", ":"))
print({k: sorted(v) for k, v in out.items()}, sheet.size, os.path.getsize(os.path.join(A, name)))
