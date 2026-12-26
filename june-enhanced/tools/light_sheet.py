# python3 tools/light_sheet.py out.png scale cols a.png[=label] ...
import sys
from PIL import Image, ImageDraw, ImageFont
out, k, cols = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); it = [a.split("=") for a in sys.argv[4:]]
f = ImageFont.load_default(size=9 * k // 2 + 6); w, h, t = 180 * k, 214 * k, 9 * k + 8
rows = -(-len(it) // cols); S = Image.new("RGB", (cols * (w + 10) + 10, rows * (h + t + 6) + 6), "#fbf6ea"); d = ImageDraw.Draw(S)
for i, a in enumerate(it):
    x, y = 10 + i % cols * (w + 10), 4 + i // cols * (h + t + 6)
    if len(a) > 1: d.text((x + 2, y + 2), a[1], fill="#46322c", font=f)
    S.paste(Image.open(a[0]).convert("RGB").crop((0, 22, 180, 236)).resize((w, h), 0), (x, y + t))
S.save(out)
