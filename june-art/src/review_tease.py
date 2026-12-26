"""Review sheets for the tease dance (june_tease.py, v1 8 Dec 2026).
Run from src/:  PYTHONPATH=.:../../art-pipeline/src:../../art-pipeline/tools python3 review_tease.py OUTDIR"""
import sys, os
import numpy as np
from PIL import Image, ImageDraw
import june_fit as JF, june_tease as TZ, june_react as RX, poses_june as PJ

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
BG = (226, 214, 196, 255)
DAY = ["housedress", "gingham", "sunday_navy", "sunday_turquoise"]


def spr(oid, pn, sid=None, g=None):
    JF.LINGERIE, JF.GARTER = sid, g
    try:
        img, cv = TZ.fit(oid, pn) if pn.startswith("tease") else RX.fit(oid, pn, "front")
    finally:
        JF.LINGERIE = JF.GARTER = None
    return JF.to_image(img, cv.w, cv.h)


def sheet(cells, cols, scale, title, path, cw=None, ch=None):
    cw = cw or cells[0][0].width; ch = ch or cells[0][0].height
    pad, lab = 6, 14
    W = cols * (cw * scale + pad) + pad
    rows = (len(cells) + cols - 1) // cols
    H = 24 + rows * (ch * scale + lab + pad) + pad
    s = Image.new("RGBA", (W, H), BG); d = ImageDraw.Draw(s)
    d.text((pad, 6), title, fill=(40, 30, 30))
    for i, (im, text) in enumerate(cells):
        c, r = i % cols, i // cols
        x, y = pad + c * (cw * scale + pad), 24 + r * (ch * scale + lab + pad)
        d.text((x, y), text, fill=(40, 30, 30))
        s.alpha_composite(im.resize((im.width * scale, im.height * scale), Image.NEAREST), (x, y + lab))
    s.save(path)


# 1 the frames, every outfit
cells = []
for oid in JF.OUTFIT_IDS:
    cells.append((spr(oid, "tease_sway"), f"{oid}: sway 1"))
    cells.append((spr(oid, "tease_sway2"), "sway 2"))
    cells.append((spr(oid, "tease_hem_A") if oid in DAY else spr(oid, "model_B"), "hem lift" if oid in DAY else "(hands on hips)"))
sheet(cells, 6, 3, "Tease dance v1: hands behind her head, hips rocking (sway 1 <-> 2), then the hem lift (hand-drawn). Nightwear: hands on hips.",
      os.path.join(OUT, "tease_v1_frames.png"))

# 2 the hem lift close up, with her underthings (sets + stockings show through)
cells = []
for oid, sid, g in [("housedress", None, None), ("gingham", None, None), ("sunday_navy", None, None), ("sunday_turquoise", None, None),
                    ("housedress", "black", "B"), ("gingham", "red", "A"), ("sunday_navy", "ivory", "A"), ("sunday_turquoise", "emerald", None)]:
    cells.append((spr(oid, "tease_hem_A", sid, g).crop((26, 62, 76, 128)), f"{oid}" + (f" + {sid}" if sid else "") + (f" + stockings {g}" if g else "")))
sheet(cells, 4, 6, "Hem lift close-up (6x). Bottom row: with a lingerie set and stockings on underneath.", os.path.join(OUT, "tease_v1_hem_zoom.png"))

# 3 the dance in motion (GIF, 4x): sway loop, hem, kiss
frames, durs = [], []
def frame(im, dx=0):
    c = Image.new("RGBA", (100, 165), BG); c.alpha_composite(im, (8 + dx, 2))
    return c.resize((400, 660), Image.NEAREST).convert("P", palette=Image.ADAPTIVE)
for oid in ("housedress", "sunday_navy"):
    a, b = spr(oid, "tease_sway"), spr(oid, "tease_sway2")
    for i in range(8):
        frames.append(frame(a if i % 2 == 0 else b)); durs.append(650)
    frames.append(frame(spr(oid, "tease_hem_A"))); durs.append(2200)
    frames.append(frame(spr(oid, "kiss_A"))); durs.append(1600)
frames[0].save(os.path.join(OUT, "tease_v1_dance.gif"), save_all=True, append_images=frames[1:], duration=durs, loop=0, disposal=2)
print("ok")
