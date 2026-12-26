# GIF from a frames dir: python3 gif.py framesDir out.gif [scale] [crop x0,y0,x1,y1]
import sys, os, json
from PIL import Image
d, out = sys.argv[1], sys.argv[2]; S = int(sys.argv[3]) if len(sys.argv) > 3 else 3
meta = json.load(open(d + "/meta.json")); fs = sorted(f for f in os.listdir(d) if f.endswith(".png"))
ims = [Image.open(os.path.join(d, f)).convert("RGB") for f in fs]
if len(sys.argv) > 4: box = tuple(int(v) for v in sys.argv[4].split(",")); ims = [i.crop(box) for i in ims]
ims = [i.resize((i.width * S, i.height * S), Image.NEAREST) for i in ims]
dur = int(1000 / meta["fps"])
hold = [dur] * len(ims); hold[-1] = 700 if not meta.get("loop") else dur
ims[0].save(out, save_all=True, append_images=ims[1:], duration=hold, loop=0, optimize=True)
print(out, len(ims))
