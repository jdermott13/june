"""Builds June's expression review sheet: the recommended set (all A) up close,
at game size and in the mock kitchen, then a lettered A/B question per expression.
Every option is checked first (lint_expressions.py).
Run from src/:  PYTHONPATH=. python3 review_expressions.py OUT.png"""
import os, sys
from PIL import Image, ImageDraw
import june_front as J
import june_face as F
import lint_expressions as LE
import review_june as RJ
P = RJ.P

FACE = (26, 9, 58, 37)          # head crop


def im(n, o="A", dress=True):
    return J.to_image(F.render(n, o, dress=dress))


def grid(cells, cols, gap=18):
    rows = [cells[i:i + cols] for i in range(0, len(cells), cols)]
    blocks = [RJ.hstack(r, gap) for r in rows]
    w = max(b.width for b in blocks); h = sum(b.height for b in blocks) + gap * (len(blocks) - 1)
    out = Image.new("RGBA", (w, h), P.BG); y = 0
    for b in blocks:
        out.alpha_composite(b, (0, y)); y += b.height + gap
    return out


def titled(title, body, size=18):
    out = Image.new("RGBA", (body.width, body.height + 32), P.BG)
    ImageDraw.Draw(out).text((0, 0), title, font=P.font(size), fill=P.INK)
    out.alpha_composite(body, (0, 32)); return out


def main(out_path):
    problems, passed = LE.run(verbose=False)
    assert not problems, problems
    rec = [RJ.label_block(F.NAMES[n], RJ.framed(im(n).crop(FACE), 7)) for n in F.ORDER]
    close = titled("Recommended set (all A), 7x", grid(rec, 6))
    # game size: whole sprite, 2x and 1x
    g2 = grid([RJ.label_block(F.NAMES[n], P.up(im(n), 2)) for n in F.ORDER], 11, 10)
    game2 = titled("Same faces at 2x (about how big she'll look on your phone)", g2)
    g1 = RJ.hstack([im(n) for n in F.ORDER], 10)
    game1 = titled("Actual pixels, 1x", g1)
    rooms = RJ.hstack([RJ.label_block(F.NAMES[n], P.up(RJ.kitchen(im(n)), 2)) for n in ("happy", "bashful", "pouty")], 24)
    rooms = titled("In the kitchen, 2x (mock room)", rooms)
    lint = P.lint_panel([], passed)
    top = RJ.hstack([close, lint], 40)
    qs = []
    for i, n in enumerate(F.ORDER[1:]):
        q = {"text": F.NAMES[n], "k": 7,
             "variants": [(F.EXPRESSIONS[n][o]["label"], im(n, o).crop(FACE)) for o in ("A", "B")]}
        qs.append(P.question_row(i + 1, q))
    qs.append(P.question_row(len(qs) + 1, {"text": "Neutral (locked): raise her blush to match the smiles?", "k": 7, "variants": [
        ("Raise it 1 px (re-lock)", im("neutral", "B").crop(FACE)), ("Keep as locked", im("neutral").crop(FACE))]}))
    qgrid = grid(qs, 2, 30)
    # before / after for this round's notes
    prev = previous()
    ba = []
    for n in CHANGED:
        ba.append(RJ.label_block(f"{F.NAMES[n]} before", RJ.framed(J.to_image(prev.render(n, "A")).crop(FACE), 6)))
        ba.append(RJ.label_block("after", RJ.framed(im(n).crop(FACE), 6)))
    ba = titled(CHANGES_TITLE, grid(ba, 6))
    notes = NOTES or ["11 expressions drawn on her locked look. Only the eyes, brows, cheeks and mouth change: her hair, body and outfit are untouched (checked).",
             "Neutral is her locked gentle smile. For each of the other 10, A is my pick and B is an alternative.",
             "The faces are about 20 px, so each one changes at least two of eyes, brows and mouth, so it reads at a glance (checked)."]
    rows = [ba, top, game2, game1, rooms, titled("Pick A or B for each expression", qgrid, 20)]
    Wd = max(r.width for r in rows) + 60
    Hd = 70 + 20 * len(notes) + sum(r.height + 40 for r in rows) + 60
    sheet = Image.new("RGBA", (Wd, Hd), P.BG); d = ImageDraw.Draw(sheet)
    d.text((30, 20), f"June: expressions review ({VERSION})", font=P.font(26), fill=P.INK)
    for i, t in enumerate(notes):
        d.text((30, 58 + i * 20), t, font=P.font(14), fill=P.SUB)
    y = 70 + 20 * len(notes) + 20
    for r in rows:
        sheet.alpha_composite(r, (30, y)); y += r.height + 40
    d.text((30, y), 'Reply "All A", or e.g. "3B, 7B" plus any notes. 11A only changes her locked face once you approve it.', font=P.font(16), fill=P.INK)
    sheet.convert("RGB").save(out_path)
    return out_path


VERSION = "v2"
PREV = "june_face_v2.py"   # v3/final compares against the v2 sheet
CHANGED = ["happy", "beaming", "anxious", "surprised"]
CHANGES_TITLE = "What changed since v1 (A options shown; B options got the same fixes)"
NOTES = ["v2. Smiling faces: the blush sits 1 px higher, where cheeks lift in a smile (now a standing rule).",
         "Anxious: redrawn. Steeper worried brows on bare skin, a sweat drop, and either a clenched 'eek' or a bitten lip.",
         "Surprised: her normal eye with the upper lid raised a row, so white shows above the iris. No more tiny pupils.",
         "Q11 is new: her locked neutral face still has the low blush. Raising it would mean re-locking, so it's your call."]


def previous():
    import importlib.util
    spec = importlib.util.spec_from_file_location("face_prev", os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "review", PREV))
    O = importlib.util.module_from_spec(spec); spec.loader.exec_module(O); return O


if __name__ == "__main__" and "--final" not in sys.argv:
    print(main(sys.argv[1] if len(sys.argv) > 1 else "june_expressions_review.png"))


def final(out_path):
    """the approved set: summary sheet after the picks"""
    problems, passed = LE.run(verbose=False)
    assert not problems, problems
    lab = lambda n: f"{F.NAMES[n]} ({F.CHOSEN[n]})" if n != "neutral" else "Neutral"
    close = titled("Approved set, 7x", grid([RJ.label_block(lab(n), RJ.framed(J.to_image(F.face(n)).crop(FACE), 7)) for n in F.ORDER], 6))
    top = RJ.hstack([close, P.lint_panel([], passed)], 40)
    g2 = titled("At 2x (about phone size)", grid([RJ.label_block(F.NAMES[n], P.up(J.to_image(F.face(n)), 2)) for n in F.ORDER], 11, 10))
    rooms = titled("In the kitchen, 2x (mock room)", RJ.hstack(
        [RJ.label_block(F.NAMES[n], P.up(RJ.kitchen(J.to_image(F.face(n))), 2)) for n in ("happy", "anxious", "flirty")], 24))
    prev = previous()
    ba = titled("Last changes: anxious with the pouty frown, neutral blush raised", RJ.hstack([
        RJ.label_block("anxious B before", RJ.framed(J.to_image(prev.render("anxious", "B")).crop(FACE), 6)),
        RJ.label_block("after", RJ.framed(J.to_image(F.face("anxious")).crop(FACE), 6)),
        RJ.label_block("neutral before", RJ.framed(Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "locked", "june_front_housedress_v1.png")).convert("RGBA").crop(FACE), 6)),
        RJ.label_block("after", RJ.framed(J.to_image(F.face("neutral")).crop(FACE), 6))]))
    rows = [ba, top, g2, rooms]
    notes = ["Approved 7 Dec 2026: 1B 2A 3B 4A 5B (pouty frown) 6B 7B 8A 9A 10A 11A.",
             "Locked: her look (neutral blush now 1 px higher) and all 11 faces are golden images in june-art/locked/, so none of them can drift."]
    Wd = max(r.width for r in rows) + 60
    Hd = 70 + 20 * len(notes) + sum(r.height + 40 for r in rows) + 20
    sheet = Image.new("RGBA", (Wd, Hd), P.BG); d = ImageDraw.Draw(sheet)
    d.text((30, 20), "June: expressions, final", font=P.font(26), fill=P.INK)
    for i, t in enumerate(notes):
        d.text((30, 58 + i * 20), t, font=P.font(14), fill=P.SUB)
    y = 70 + 20 * len(notes) + 20
    for r in rows:
        sheet.alpha_composite(r, (30, y)); y += r.height + 40
    sheet.convert("RGB").save(out_path)
    return out_path


if __name__ == "__main__" and "--final" in sys.argv:
    print(final(sys.argv[1]))
