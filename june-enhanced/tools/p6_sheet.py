# Strip sheet: every Nth frame of each move dir, labelled. python3 tools/p6_sheet.py framesDir out.png names [step] [scale] [crop x0,y0,x1,y1]
import sys, os, json
from PIL import Image, ImageDraw, ImageFont
src, out, names = sys.argv[1], sys.argv[2], sys.argv[3].split(",")
step = int(sys.argv[4]) if len(sys.argv) > 4 else 4; S = int(sys.argv[5]) if len(sys.argv) > 5 else 2
box = tuple(int(v) for v in sys.argv[6].split(",")) if len(sys.argv) > 6 else None
F = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 12); FB = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 14)
rows = []
for n in names:
    d = f"{src}/{n}"; meta = json.load(open(d + "/meta.json"))
    fs = sorted(f for f in os.listdir(d) if f.endswith(".png"))
    ims = [Image.open(f"{d}/{f}").convert("RGB") for f in fs[::step]]
    if box: ims = [i.crop(box) for i in ims]
    ims = [i.resize((i.width * S, i.height * S), Image.NEAREST) for i in ims]
    rows.append((meta, ims, list(range(0, len(fs), step))))
cw = max(i.width for _, ims, _ in rows for i in ims); ch = max(i.height for _, ims, _ in rows for i in ims)
W = 10 + max(len(ims) for _, ims, _ in rows) * (cw + 4); H = sum(ch + 40 for _ in rows) + 10
sheet = Image.new("RGB", (W, H), (250, 246, 238)); d = ImageDraw.Draw(sheet); y = 6
for meta, ims, idx in rows:
    d.text((10, y), meta["label"], fill=(60, 40, 36), font=FB); y += 20
    for k, (im, fi) in enumerate(zip(ims, idx)):
        x = 10 + k * (cw + 4); sheet.paste(im, (x, y)); d.text((x + 2, y + 2), f"{fi / meta['fps']:.1f}s", fill=(120, 100, 90), font=F)
    y += ch + 20
sheet.save(out); print(out, sheet.size)
