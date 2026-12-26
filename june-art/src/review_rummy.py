"""Strip rummy review sheets (v1, 8 Dec 2026).
Run from src/:  PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=.:../../art-pipeline/src:../../art-pipeline/tools python3 review_rummy.py OUTDIR"""
import sys, os
from PIL import Image, ImageDraw, ImageFont
import june_fit as JF, june_rummy as RU, june_lingerie as LG, rooms as R

OUT = sys.argv[1] if len(sys.argv) > 1 else "../review/rummy_v1"
os.makedirs(OUT, exist_ok=True)
SC = R.scene("living_couch", R.CHOSEN["living"])
SPOT = SC.spots["sit"]
SHOES_AT = (SPOT["x"] - 34, SPOT["feet"] - 3)      # top-left of the shoes on the rug
PILE_AT = (SPOT["x"] + 27, 158)                     # bottom-left of the folded pile on the cushion


def couch(sprite, props=()):
    im = R.compose(SC, SPOT, sprite)
    y = PILE_AT[1]
    for pim, where in props:
        if where == "floor":
            im.alpha_composite(pim, SHOES_AT)
        else:
            y -= pim.height - 1
            im.alpha_composite(pim, (PILE_AT[0] + (15 - pim.width) // 2, y))
    return im


def img(t):
    i, cv = t
    return JF.to_image(i, cv.w, cv.h)


def font(n):
    try:
        return ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", n)
    except Exception:
        return ImageFont.load_default()


def sheet(title, sub, rows, k=3, crop=(20, 70, 160, 222), name="x.png"):
    cw, ch = (crop[2] - crop[0]) * k, (crop[3] - crop[1]) * k
    ncol = max(len(r[1]) for r in rows)
    W, H = 40 + ncol * (cw + 16), 110 + len(rows) * (ch + 50)
    s = Image.new("RGB", (W, H), (34, 32, 40)); d = ImageDraw.Draw(s)
    d.text((30, 20), title, font=font(30), fill=(240, 236, 228)); d.text((30, 62), sub, font=font(16), fill=(190, 184, 176))
    y = 110
    for label, cells in rows:
        d.text((30, y), label, font=font(18), fill=(240, 200, 120)); y += 28
        x = 30
        for cap, im in cells:
            s.paste(im.crop(crop).resize((cw, ch), Image.NEAREST), (x, y))
            d.text((x, y + ch + 2), cap, font=font(14), fill=(220, 216, 208))
            x += cw + 16
        y += ch + 22
    s.save(os.path.join(OUT, name)); print(name)


if __name__ == "__main__":
    rows = []
    for oid in RU.STRIP:
        props = RU.props_for(oid)
        cells, taken = [], []
        for k, piece in enumerate(RU.STRIP[oid]):
            cells.append(("start" if k == 0 else f"{RU.STRIP[oid][k - 1]} off", couch(img(RU.cards(oid, k)), taken)))
            taken = taken + [props[piece]]
        cells.append((f"{RU.STRIP[oid][-1]} off", couch(img(RU.lingerie_cards()), taken)))
        cells.append(("last hand lost", couch(img(RU.bare()), taken)))
        rows.append((JF.O.CHOSEN[oid][0] if hasattr(JF, "O") else oid, cells))
    sheet("Strip rummy v6: what comes off, hand by hand",
          "Couch, cards in her lap. Shoes go on the rug, the rest folded beside her. Stockings (if she wears them) come off just before the dress.",
          rows, name="rummy_v6_stages.png")
    cells1 = [("everyday", couch(img(RU.lingerie_cards())))] + [(s, couch(img(RU.lingerie_cards(s)))) for s in LG.ORDER]
    cells2 = [("everyday", couch(img(RU.bare())))] + [(s, couch(img(RU.bare(s)))) for s in LG.ORDER]
    cells3 = [("garter A", couch(img(RU.lingerie_cards("black", garter="A")))), ("garter B", couch(img(RU.lingerie_cards("ivory", garter="B")))),
              ("chemise", couch(img(RU.lingerie_cards("red", neg="A")))), ("robe", couch(img(RU.lingerie_cards("blue", neg="B"))))]
    sheet("Strip rummy v6: in her lingerie, and the last hand",
          "Bra off with her forearm across her chest; her other hand eases her briefs down to just below her tummy. Briefs stay on.",
          [("Down to her underwear (each set)", cells1), ("Last hand lost (each set)", cells2), ("Stockings / chemise / robe still on", cells3)],
          name="rummy_v6_sets.png")
    # close-ups at 6x
    a = img(RU.cards("housedress", 0)); b = img(RU.bare()); c = img(RU.bare("red"))
    s = Image.new("RGB", (3 * 84 * 6 + 80, 160 * 6 + 120), (34, 32, 40)); d = ImageDraw.Draw(s)
    d.text((30, 20), "Close-up (6x): cards in her hands; the last hand", font=font(28), fill=(240, 236, 228))
    for i, im in enumerate((a, b, c)):
        bg = Image.new("RGBA", im.size, (236, 226, 214, 255)); bg.alpha_composite(im)
        s.paste(bg.resize((84 * 6, 160 * 6), Image.NEAREST), (30 + i * (84 * 6 + 10), 80))
    s.crop((0, 0, s.width, 80 + 115 * 6)).save(os.path.join(OUT, "rummy_v6_closeup.png")); print("closeup")
    # where to play: dining (across the table) vs couch
    from june_fit import fit
    din = R.scene("dining", "A", True, layout=R.DINING_LAYOUT)
    dim = R.compose(din, din.spots["sit"], img(RU.cards("housedress", 0)))
    sheet("Where she plays", "A: across the dining table (it hides her from the bust down). B: on the couch, all of her in view (my pick).",
          [("", [("A dining table", dim), ("B couch", couch(img(RU.cards("housedress", 0))))])], name="rummy_v6_where.png")
