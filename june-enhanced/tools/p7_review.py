# labelled close-up grid: python3 tools/p7_review.py out.png scale cols "label|dir|frame|x0,y0,x1,y1" ...
import sys
from PIL import Image, ImageDraw, ImageFont
out, S, C = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
F = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 22)
cells = []
for a in sys.argv[4:]:
    lab, d, f, b = a.split("|"); im = Image.open(f"{d}/{int(f):03d}.png").convert("RGB").crop(tuple(int(v) for v in b.split(",")))
    cells.append((lab, im.resize((im.width * S, im.height * S), Image.NEAREST)))
cw = max(i.width for _, i in cells); ch = max(i.height for _, i in cells)
rows = (len(cells) + C - 1) // C
sheet = Image.new("RGB", (C * (cw + 16) + 16, rows * (ch + 50) + 16), (250, 246, 238)); d = ImageDraw.Draw(sheet)
for k, (lab, im) in enumerate(cells):
    x = 16 + (k % C) * (cw + 16); y = 16 + (k // C) * (ch + 50)
    d.text((x, y), lab, fill=(70, 44, 40), font=F); sheet.paste(im, (x, y + 32))
sheet.save(out); print(out, sheet.size)
