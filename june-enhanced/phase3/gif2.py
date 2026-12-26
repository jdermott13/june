import sys, numpy as np
from PIL import Image, ImageDraw, ImageFont
F = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 15)
# gif2.py out.gif scale fps label=raw ...
out, k, fps = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
srcs = []
for a in sys.argv[4:]:
    lab, f = a.split("=", 1); srcs.append((lab, np.frombuffer(open(f, "rb").read(), dtype=np.uint8).reshape(-1, 180, 110, 4)))
n = min(len(s) for _, s in srcs); frames = []
for i in range(n):
    W = 110 * k * len(srcs); bg = Image.new("RGB", (W, 180 * k + 26), (238, 230, 216))
    for j, (lab, s) in enumerate(srcs):
        im = Image.fromarray(s[i].copy(), "RGBA").resize((110 * k, 180 * k), Image.NEAREST)
        bg.paste(im, (110 * k * j, 0), im); ImageDraw.Draw(bg).text((110 * k * j + 8, 180 * k + 4), lab, font=F, fill=(70, 50, 44))
    frames.append(bg.quantize(colors=255, method=Image.Quantize.MEDIANCUT))
frames[0].save(out, save_all=True, append_images=frames[1:], duration=int(1000 / fps), loop=0, disposal=1, optimize=False)
print(out, n)
