# Review sheet + GIFs from tools/p4_frames.js output: python3 tools/p4_review.py framesDir outDir
import json, os, sys
from PIL import Image, ImageDraw, ImageFont
src, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
try: F = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 13); FB = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 16)
except Exception: F = FB = ImageFont.load_default()
def frames(name):
    d = f"{src}/{name}"; meta = json.load(open(d + "/meta.json"))
    ims = [Image.open(f"{d}/{f}").convert("RGB") for f in sorted(os.listdir(d)) if f.endswith(".png")]
    return meta, ims
def crop_tall(im):  # trim the empty top of the tall canvas a little
    return im
# 1) contact sheet: every move, 5 frames each, grouped
order = [l.strip() for l in open(src + "/order.txt")] if os.path.exists(src + "/order.txt") else sorted(os.listdir(src))
rows = []
for name in order:
    if not os.path.isdir(f"{src}/{name}"): continue
    meta, ims = frames(name)
    n = len(ims); idx = [round(k * (n - 1) / 4) for k in range(5)]
    rows.append((meta, [ims[i] for i in idx]))
S = 2; PAD = 6; LBL = 250
def sheet(rows, path, title):
    cw = max(sum(im.width for im in r[1]) + PAD * 5 for r in rows) * S + LBL
    rh = [max(im.height for im in r[1]) * S + PAD for r in rows]
    W, H = cw + PAD, sum(rh) + 40
    sh = Image.new("RGB", (W, H), (250, 246, 238)); d = ImageDraw.Draw(sh)
    d.text((10, 10), title, fill=(70, 50, 44), font=FB)
    y = 40
    for (meta, ims), h in zip(rows, rh):
        d.text((10, y + 10), meta["label"], fill=(70, 50, 44), font=FB)
        d.text((10, y + 32), meta["group"], fill=(140, 110, 100), font=F)
        d.text((10, y + 50), ("all checks passed" if meta["ok"] else meta["text"])[:34], fill=(60, 130, 80) if meta["ok"] else (180, 50, 50), font=F)
        x = LBL
        for im in ims:
            sh.paste(im.resize((im.width * S, im.height * S), Image.NEAREST), (x, y)); x += im.width * S + PAD
        y += h
    sh.save(path)
groups = {}
for r in rows: groups.setdefault(r[0]["group"], []).append(r)
part, cur = 1, []
gl = list(groups.items())
# about 12 moves per sheet, whole groups together
for g, rs in gl:
    if cur and len(cur) + len(rs) > 13:
        sheet(cur, f"{out}/moves_sheet_{part}.png", f"June (Enhanced) base moves, sheet {part}: 5 frames from start to end of each move"); part += 1; cur = []
    cur += rs
if cur: sheet(cur, f"{out}/moves_sheet_{part}.png", f"June (Enhanced) base moves, sheet {part}: 5 frames from start to end of each move")
print("sheets", part)
# 2) GIFs at 3x
for name in (sys.argv[3].split(",") if len(sys.argv) > 3 else []):
    meta, ims = frames(name); K = 3
    big = [im.resize((im.width * K, im.height * K), Image.NEAREST) for im in ims]
    if not meta["loop"]: big += [big[-1]] * int(meta["fps"] * 0.8)
    big[0].save(f"{out}/{name}.gif", save_all=True, append_images=big[1:], duration=round(1000 / meta["fps"]), loop=0, optimize=False, disposal=1)
    print("gif", name, len(big))
