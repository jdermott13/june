# Before/after close-up: python3 tools/p6_ba.py beforeDir afterDir out.png name frames(comma) crop(x0,y0,x1,y1) scale title
import sys
from PIL import Image, ImageDraw, ImageFont
bd, ad, out, name, fr, crop, S = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], [int(v) for v in sys.argv[5].split(",")], tuple(int(v) for v in sys.argv[6].split(",")), int(sys.argv[7])
title = sys.argv[8] if len(sys.argv) > 8 else name
F = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 14); FB = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 16)
cw, ch = (crop[2] - crop[0]) * S, (crop[3] - crop[1]) * S
W = 90 + len(fr) * (cw + 6); H = 30 + 2 * (ch + 24)
im = Image.new("RGB", (W, H), (250, 246, 238)); d = ImageDraw.Draw(im); d.text((10, 6), title, fill=(60, 40, 36), font=FB)
for r, (lab, dd) in enumerate([("Before", bd), ("Now", ad)]):
    y = 30 + r * (ch + 24); d.text((10, y + ch // 2), lab, fill=(60, 40, 36), font=FB)
    for k, f in enumerate(fr):
        x = 90 + k * (cw + 6); c = Image.open(f"{dd}/{name}/{f:03d}.png").convert("RGB").crop(crop).resize((cw, ch), Image.NEAREST)
        im.paste(c, (x, y + 18)); d.text((x + 2, y), f"{f / 20:.2f}s", fill=(120, 100, 90), font=F)
im.save(out); print(out, im.size)
