"""Counter-sit + strap-slip review sheet (v1, 8 Dec 2026).
Run from src/:  PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=.:../../art-pipeline/src:../../art-pipeline/tools python3 review_counter.py OUTDIR"""
import sys, os
from PIL import Image, ImageDraw, ImageFont
import june_fit as JF, june_counter as JC, june_strap as JS, rooms as R
OUT = sys.argv[1] if len(sys.argv) > 1 else "../review/counter_v2"
os.makedirs(OUT, exist_ok=True)
F = lambda n: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", n)
KIT = R.compose(R.scene("kitchen_stove", R.CHOSEN["kitchen"]))


def on_counter(t):
    img, cv = t; sp = JF.to_image(img, cv.w, cv.h); bg = KIT.copy()
    bg.alpha_composite(sp, (100 - sp.width // 2, 25)); return bg.crop((50, 30, 150, 200))


def zoom(t, box, k):
    img, cv = t; sp = JF.to_image(img, cv.w, cv.h).crop(box)
    bg = Image.new("RGBA", sp.size, (150, 205, 190, 255)); bg.alpha_composite(sp)
    return bg.resize((sp.width * k, sp.height * k), Image.NEAREST)


def sheet(title, rows, name):
    cells = [c for _, r in rows for c in r]
    cw = max(im.width for _, im in cells); ch = max(im.height for _, im in cells)
    ncol = max(len(r) for _, r in rows)
    W, H = 40 + ncol * (cw + 14), 80 + len(rows) * (ch + 56)
    s = Image.new("RGB", (W, H), (34, 32, 40)); d = ImageDraw.Draw(s)
    d.text((20, 20), title, font=F(26), fill=(240, 236, 228)); y = 70
    for label, r in rows:
        d.text((20, y), label, font=F(16), fill=(240, 200, 120)); y += 24
        x = 20
        for cap, im in r:
            s.paste(im, (x, y)); d.text((x, y + im.height + 2), cap, font=F(13), fill=(220, 216, 208)); x += cw + 14
        y += ch + 32
    s.save(os.path.join(OUT, name)); print(name)


if __name__ == "__main__":
    pose = lambda o: JF.render(JF.recipe(o, "sit_A"), JF.pose_dict("sit_A"), "front", "sit_A")
    rows = [("1 perch (her locked sit_A on the counter)", [(o, on_counter(pose(o)).resize((300, 510), Image.NEAREST)) for o in JF.OUTFIT_IDS]),
            ("2 knees parted, clothes rolled up to her waist (hand-drawn roll)", [(o, on_counter(JC.fit(o)).resize((300, 510), Image.NEAREST)) for o in JF.OUTFIT_IDS])]
    sheet("Sit her on the counter: perch, then part", rows, "counter_v2_scene.png")
    sets = []
    for o, sid, g in [("housedress", None, None), ("gingham", "red", "A"), ("sunday_navy", "black", None), ("sunday_turquoise", "ivory", "B"), ("nightgown", "blue", None), ("nightshirt", "emerald", "A")]:
        JF.LINGERIE, JF.GARTER = sid, g
        sets.append((f"{o} / {sid or 'everyday'}{' + stockings ' + g if g else ''}", zoom(JC.fit(o), (18, 68, 66, 112), 6)))
    JF.LINGERIE = JF.GARTER = None
    sheet("The roll up close (x6), with her sets and stockings", [("", sets[:3]), ("", sets[3:])], "counter_v2_zoom.png")
    sheet("Strap off: dress slid off her shoulder, bodice rolled down to show her bra (hand-drawn)",
          [("everyday underthings", [(o, zoom(JS.fit(o), (14, 20, 70, 80), 5)) for o in JS.OUTFITS]),
           ("with a lingerie set under it", [(o + " / " + sid, (setattr(JF, "LINGERIE", sid), zoom(JS.fit(o), (14, 20, 70, 80), 5), setattr(JF, "LINGERIE", None))[1])
                                             for o, sid in zip(JS.OUTFITS, ("black", "ivory", "red"))])], "strap_v2.png")
