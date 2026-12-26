# zoom strip: python3 tools/p7_zoom.py out.png scale dir:frame:x0,y0,x1,y1 ...
import sys
from PIL import Image
out, S = sys.argv[1], int(sys.argv[2]); ims = []
for a in sys.argv[3:]:
    d, f, b = a.split(":"); im = Image.open(f"{d}/{int(f):03d}.png").crop(tuple(int(v) for v in b.split(",")))
    ims.append(im.resize((im.width * S, im.height * S), Image.NEAREST))
W = sum(i.width for i in ims) + 8 * len(ims); H = max(i.height for i in ims)
s = Image.new("RGB", (W, H), (255, 255, 255)); x = 0
for i in ims: s.paste(i, (x, 0)); x += i.width + 8
s.save(out); print(out, s.size)
