"""Review sheet for June's lingerie sets: one row per set, A and B side by side
(front, back, posed). Usage: review_lingerie.py OUT.png"""
import sys
from PIL import Image, ImageDraw, ImageFont
import june_lingerie as LG
import june_pose as P

S = 3
TITLE = "June's lingerie, round 2: your picks with the changes; sets 3 and 4 have two new bottoms to pick from"
CROP = (0, 22, 84, 112)


def tile(fn, s, o, pn):
    img, cv = fn(s, o, pn)
    return P.to_image(img, cv.w, cv.h).crop(CROP)


def main(out):
    tw, th = CROP[2] - CROP[0], CROP[3] - CROP[1]
    pad, head = 6, 16
    colw = 3 * tw + 2 * pad
    W = 2 * colw * S + 60
    rows = []
    for i, s in enumerate(LG.ORDER):
        row = Image.new("RGB", (W, (th + head) * S + 34), "#efe9e0")
        d = ImageDraw.Draw(row)
        f = ImageFont.load_default(size=18)
        d.text((10, 4), f"{i + 1}. {LG.NAMES[s]}", fill="#3a2a2a", font=f)
        for k, o in enumerate(sorted(LG.SETS[s])):
            x0 = 20 + k * (colw * S + 20)
            d.text((x0, 28), f"{i + 1}{o}: " + LG.SETS[s][o]["label"].split(": ", 1)[1], fill="#5a4040", font=ImageFont.load_default(size=13))
            for j, (fn, pn) in enumerate(((LG.front, "stand_A"), (LG.back, "stand_A"), (LG.front, "model_A"))):
                t = tile(fn, s, o, pn).resize((tw * S, th * S), Image.NEAREST)
                row.paste(t, (x0 + j * (tw + pad) * S, 50), t)
        rows.append(row)
    sheet = Image.new("RGB", (W, sum(r.height for r in rows) + 40), "#efe9e0")
    ImageDraw.Draw(sheet).text((10, 8), TITLE, fill="#2a1a1a",
                               font=ImageFont.load_default(size=20))
    y = 40
    for r in rows:
        sheet.paste(r, (0, y)); y += r.height
    sheet.save(out)


if __name__ == "__main__":
    main(sys.argv[1])


def extras(out):
    """sheet 2: stockings + garter belt (6) and negligees (7), A/B, each over a lingerie set"""
    tw, th = 84, 138
    W = 2 * (3 * (tw + 6) * S) + 80
    rows = []
    for num, title, table, key in ((6, "Stockings + garter belt", LG.GARTER, "garter"), (7, "Sheer negligee", LG.NEGLIGEE, "negligee")):
        row = Image.new("RGB", (W, th * S + 60), "#efe9e0")
        d = ImageDraw.Draw(row)
        d.text((10, 4), f"{num}. {title}", fill="#3a2a2a", font=ImageFont.load_default(size=18))
        for k, o in enumerate("AB"):
            x0 = 20 + k * (3 * (tw + 6) * S + 30)
            rec = table[o]
            d.text((x0, 28), f"{num}{o}: {rec['label']}  (shown over {'Midnight lace, Cherry satin, Emerald velvet' if (key, o) == ('negligee', 'A') else LG.NAMES[rec['under'][0]] + ' ' + rec['under'][1]})",
                   fill="#5a4040", font=ImageFont.load_default(size=13))
            shots = [(rec["under"], "stand_A", "front"), (rec["under"], "stand_A", "back"), (rec["under"], "model_B" if key == "garter" else "model_A", "front")]
            if key == "negligee" and o == "A":      # v2: the chemise in the colour of each set
                shots = [(("black", "B"), "stand_A", "front"), (("red", "A"), "stand_A", "front"), (("emerald", "B"), "model_A", "front")]
            for j, (under, pn, v) in enumerate(shots):
                img, cv = LG.render_set(*under, pose_name=pn, view=v, **{key: o})
                t = P.to_image(img, cv.w, cv.h).crop((0, 22, 84, 160)).resize((tw * S, th * S), Image.NEAREST)
                row.paste(t, (x0 + j * (tw + 6) * S, 52), t)
        rows.append(row)
    sheet = Image.new("RGB", (W, sum(r.height for r in rows) + 40), "#efe9e0")
    ImageDraw.Draw(sheet).text((10, 8), "Round 2 (page 2): one garter strap per leg; the chemise takes the colour of her set; the robe as approved",
                               fill="#2a1a1a", font=ImageFont.load_default(size=20))
    y = 40
    for r in rows:
        sheet.paste(r, (0, y)); y += r.height
    sheet.save(out)


if __name__ == "__main__" and len(sys.argv) > 2:
    extras(sys.argv[2])
