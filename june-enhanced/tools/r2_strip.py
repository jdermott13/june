# montage: python3 r2_strip.py out.png scale nframes dir1 dir2 ...  (each dir one row, frames spread evenly)
import sys, os, glob
from PIL import Image
out, sc, nf = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); dirs = sys.argv[4:]
rows = []
for d in dirs:
    fs = sorted(glob.glob(d + "/*.png")); pick = [fs[round(i * (len(fs) - 1) / max(1, nf - 1))] for i in range(nf)]
    ims = [Image.open(f).convert("RGB") for f in pick]
    # crop to union bbox of non-bg
    rows.append(ims)
W = max(sum(i.width for i in r) for r in rows); H = sum(r[0].height for r in rows)
img = Image.new("RGB", (W, H), "white"); y = 0
for r in rows:
    x = 0
    for i in r: img.paste(i, (x, y)); x += i.width
    y += r[0].height
img = img.resize((W * sc, H * sc), Image.NEAREST); img.save(out); print(img.size)
