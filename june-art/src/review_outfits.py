"""Builds June's outfit review sheet: the recommended set (all A) up close, at
phone size and in the mock kitchen, then an A/B question per outfit.
Every option is linted first (lint_outfits.py); the sheet refuses to build otherwise.
Run from src/:  PYTHONPATH=. python3 review_outfits.py OUT.png"""
import sys
from PIL import Image, ImageDraw
import june_front as J
import june_outfits as O
import lint_outfits as LO
import review_june as RJ
from review_expressions import grid, titled
P = RJ.P


def im(n, o="A"):
    return J.to_image(O.render(n, o))


def main(out_path):
    problems, passed = LO.run(verbose=False)
    assert not problems, problems
    rec = [RJ.label_block(O.OUTFITS[n]["label"], RJ.framed(im(n), 4)) for n in O.ORDER]
    top = RJ.hstack([titled("Recommended set (all A), 4x", RJ.hstack(rec, 20)), P.lint_panel([], passed)], 40)
    g2 = titled("At 2x (about how big she'll look on your phone) and actual pixels",
                RJ.hstack([P.up(im(n), 2) for n in O.ORDER] + [RJ.hstack([im(n) for n in O.ORDER], 8)], 16))
    rooms = titled("In the kitchen, 2x (mock room)",
                   RJ.hstack([RJ.label_block(O.OUTFITS[n]["label"], P.up(RJ.kitchen(im(n)), 2)) for n in O.ORDER], 24))
    qs = [P.question_row(i + 1, {"text": f"{O.OUTFITS[n]['label']} (start outfit)", "k": 4,
                                 "variants": [(O.OUTFITS[n][o]["label"], im(n, o)) for o in ("A", "B")]})
          for i, n in enumerate(O.ORDER)]
    qgrid = titled("Pick A or B for each outfit", grid(qs, 2, 30), 20)
    notes = ["Round 1 of outfits and poses: the 4 outfits she owns from the start, on her standing pose. Poses come next, and each picked outfit gets fitted to every pose.",
             "Clothes are layers over her locked body, face and underwear. Her head is checked pixel for pixel against the locked art, so nothing about her look changes.",
             "Every outfit has shoes: white Mary Janes with dresses, pink fluffy slippers with the nightgown. A is my pick for each question, B is an alternative.",
             "Prints are kept regular and small (dots, 2 px gingham check) so they read as fabric at phone size, not noise."]
    rows = [top, g2, rooms, qgrid]
    Wd = max(r.width for r in rows) + 60
    Hd = 70 + 20 * len(notes) + sum(r.height + 40 for r in rows) + 60
    sheet = Image.new("RGBA", (Wd, Hd), P.BG); d = ImageDraw.Draw(sheet)
    d.text((30, 20), "June: outfits review (v1)", font=P.font(26), fill=P.INK)
    for i, t in enumerate(notes):
        d.text((30, 58 + i * 20), t, font=P.font(14), fill=P.SUB)
    y = 70 + 20 * len(notes) + 20
    for r in rows:
        sheet.alpha_composite(r, (30, y)); y += r.height + 40
    d.text((30, y), 'Reply "All A", or e.g. "2B, 4B" plus any notes (colours, length, details).', font=P.font(16), fill=P.INK)
    sheet.convert("RGB").save(out_path)
    RJ.kitchen(im(O.ORDER[0])).save(out_path.replace(".png", "_kitchen_1x.png"))
    return out_path


if __name__ == "__main__" and len(sys.argv) < 3:
    print(main(sys.argv[1] if len(sys.argv) > 1 else "june_outfits_review.png"))



def v3(out_path):
    """round 3: the two bedtime outfits as asked, next to what they came from"""
    import importlib.util, os
    problems, passed = LO.run(verbose=False)
    assert not problems, problems
    def old(ver):
        sp = importlib.util.spec_from_file_location(f"outfits_{ver}", os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "review", f"june_outfits_{ver}.py"))
        M = importlib.util.module_from_spec(sp); sp.loader.exec_module(M); return M
    V1, V2 = old("v1"), old("v2")
    ng, ns = im("nightgown"), im("nightshirt")
    ng0, ns0 = J.to_image(V1.render("nightgown", "B")), J.to_image(V2.render("nightgown", "A"))
    pair = lambda a, b, la, lb: RJ.hstack([RJ.label_block(la, RJ.framed(a, 4)), RJ.label_block(lb, RJ.framed(b, 4))], 16)
    top = RJ.hstack([titled("1. Nightgown (her default sleep outfit)", pair(ng0, ng, "before (v1 4B)", "now")),
                     titled("2. Nightshirt (an extra bedtime outfit)", pair(ns0, ns, "before (v2 1A)", "now"))], 50)
    CH = (14, 34, 70, 66)
    close = titled("Necklines up close, 8x", RJ.hstack([RJ.framed(ng.crop(CH), 8), RJ.framed(ns.crop(CH), 8)], 24))
    small = titled("At 2x (phone size) and actual pixels", RJ.hstack([P.up(ng, 2), P.up(ns, 2), RJ.hstack([ng, ns], 8)], 16))
    rooms = titled("In the kitchen, 2x (mock room)", RJ.hstack(
        [RJ.label_block("nightgown", P.up(RJ.kitchen(ng), 2)), RJ.label_block("nightshirt", P.up(RJ.kitchen(ns), 2))], 24))
    legs = titled("With the optional legwear", RJ.hstack(
        [RJ.label_block(f"{n}, {lw}", RJ.framed(J.to_image(O.render(n, "A", legwear=lw)).crop((0, 60, 84, 160)), 3))
         for n in ("nightgown", "nightshirt") for lw in ("nylons", "socks")], 16))
    notes = ["v3. Standing rule from you: every bedtime outfit is a little sexy in one way or another.",
             "1. Nightgown: your v1 4B (powder blue, puff sleeves), cut to the short nightie length and with a low rounded neckline that shows a little cleavage.",
             "   A small bow sits at the bottom of the neckline. This is her default sleep outfit.",
             "2. Nightshirt: kept as its own outfit. Unbuttoned at the top (cleavage and a peek of her pink bra) and at the bottom, so the shirttails",
             "   part over a glimpse of her briefs. Which love stage it unlocks at is open: my suggestion is Content.",
             "Her base underwear stays on under both, so they pass the coverage check. Every check passes."]
    rows = [top, close, small, rooms, legs, P.lint_panel([], passed)]
    Wd = max(r.width for r in rows) + 60
    Hd = 70 + 20 * len(notes) + sum(r.height + 40 for r in rows) + 60
    sheet = Image.new("RGBA", (Wd, Hd), P.BG); d = ImageDraw.Draw(sheet)
    d.text((30, 20), "June: bedtime outfits (v3)", font=P.font(26), fill=P.INK)
    for i, t in enumerate(notes):
        d.text((30, 58 + i * 20), t, font=P.font(14), fill=P.SUB)
    y = 70 + 20 * len(notes) + 20
    for r in rows:
        sheet.alpha_composite(r, (30, y)); y += r.height + 40
    d.text((30, y), 'Reply "lock both", or notes on either (how low, how open, length).', font=P.font(16), fill=P.INK)
    sheet.convert("RGB").save(out_path)
    return out_path


if __name__ == "__main__" and "--v3" in sys.argv:
    print(v3(sys.argv[1]))


def v4(out_path):
    """round 4: nightgown hem straightened (nightshirt locked)"""
    import importlib.util, os
    problems, passed = LO.run(verbose=False)
    assert not problems, problems
    sp = importlib.util.spec_from_file_location("outfits_v3", os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "review", "june_outfits_v3.py"))
    V3 = importlib.util.module_from_spec(sp); sp.loader.exec_module(V3)
    before, now = J.to_image(V3.render("nightgown", "A")), im("nightgown")
    top = RJ.hstack([RJ.label_block("before (v3)", RJ.framed(before, 4)), RJ.label_block("now: straight hem", RJ.framed(now, 4)),
                     RJ.label_block("2x / 1x", RJ.hstack([P.up(now, 2), now], 10)),
                     RJ.label_block("in the kitchen, 2x", P.up(RJ.kitchen(now), 2)), P.lint_panel([], passed)], 24)
    notes = ["v4. Nightgown: the skirt now hangs straight down from her hips instead of flaring out. Same length, neckline and bow.",
             "Nightshirt locked. Her underwear is its own layer, so later lingerie can go under it (and under any outfit) without redrawing it."]
    Wd = top.width + 60; Hd = 70 + 20 * len(notes) + top.height + 100
    sheet = Image.new("RGBA", (Wd, Hd), P.BG); d = ImageDraw.Draw(sheet)
    d.text((30, 20), "June: nightgown (v4)", font=P.font(26), fill=P.INK)
    for i, t in enumerate(notes):
        d.text((30, 58 + i * 20), t, font=P.font(14), fill=P.SUB)
    y = 70 + 20 * len(notes) + 20
    sheet.alpha_composite(top, (30, y))
    d.text((30, y + top.height + 30), 'Reply "lock it" or notes.', font=P.font(16), fill=P.INK)
    sheet.convert("RGB").save(out_path)
    return out_path


if __name__ == "__main__" and "--v4" in sys.argv:
    print(v4(sys.argv[1]))
