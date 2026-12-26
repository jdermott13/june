# strip of N frames per dir, scaled: python3 strip.py out.png N dir1 dir2 ...
import sys, os
from PIL import Image
out, n, dirs = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
rows = []
for d in dirs:
    fs = sorted(f for f in os.listdir(d) if f.endswith('.png')); idx = [round(k*(len(fs)-1)/(n-1)) for k in range(n)]
    rows.append([Image.open(os.path.join(d, fs[i])).convert('RGB') for i in idx])
w, h = rows[0][0].size; S = 2
sh = Image.new('RGB', (n*(w+4)*S, len(rows)*(h+4)*S), (250,246,238))
for r, ims in enumerate(rows):
    for c, im in enumerate(ims): sh.paste(im.resize((w*S, h*S), Image.NEAREST), (c*(w+4)*S, r*(h+4)*S))
sh.save(out)
