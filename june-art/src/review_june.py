"""Builds June's look review sheet: the recommended look in base layer and in a
placeholder house dress, at game size inside a mock kitchen, with the linter
results, then lettered options for each look question.
Run:  python3 review_june.py OUT.png"""
import os, sys
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__))
PIPE = os.environ.get("PIPELINE_ROOT", os.path.join(HERE, "..", "..", "art-pipeline"))
sys.path.insert(0, os.path.join(PIPE, "tools"))
import packet as P
import june_front as J
import lint_june as LJ

def sprite(look=None, dressed=False):
    spr, issues, passed, px = LJ.lint(look or {}, dressed)
    assert not issues, (look, [i.message for i in issues])
    return J.to_image(px), issues, passed

def framed(im, k, bg=(70, 70, 76, 255)):
    c = P.checker(im.width * k, im.height * k); c.alpha_composite(P.up(im, k)); return c

# ------------------------------------------------------------------ mock kitchen (180 x 320)
def kitchen(june):
    W, H = 180, 320
    im = Image.new("RGBA", (W, H), (248, 240, 220, 255)); d = ImageDraw.Draw(im)
    f = P.font(9)
    # room: mint boards, window, counter, wood floor
    d.rectangle([0, 22, W, 232], fill=(168, 214, 196))
    for x in range(6, W, 12):
        d.line([(x, 22), (x, 180)], fill=(150, 198, 180))
    d.rectangle([128, 44, 182, 112], fill=(248, 240, 220)); d.rectangle([132, 48, 182, 108], fill=(196, 226, 244))
    d.line([(156, 48), (156, 108)], fill=(248, 240, 220), width=2)
    d.rectangle([0, 104, 128, 150], fill=(240, 232, 214)); d.rectangle([0, 102, 128, 106], fill=(90, 180, 180))
    d.rectangle([16, 86, 40, 102], fill=(222, 96, 84)); d.rectangle([18, 84, 38, 86], fill=(180, 70, 64))
    d.rectangle([0, 180, W, 232], fill=(196, 150, 104))
    for y in range(190, 232, 10):
        d.line([(0, y), (W, y)], fill=(170, 124, 84))
    d.line([(0, 180), (W, 180)], fill=(160, 116, 80))
    d.text((5, 25), "Kitchen", font=f, fill=(70, 50, 44))
    d.polygon([(4, 140), (11, 134), (11, 146)], fill=(70, 50, 44)); d.polygon([(176, 140), (169, 134), (169, 146)], fill=(70, 50, 44))
    # June, feet on the floor
    im.alpha_composite(june, ((W - june.width) // 2, 226 - 153))
    # status bar
    d.rectangle([0, 0, W, 21], fill=(250, 226, 150))
    d.text((5, 5), "Tue 6:42 PM", font=f, fill=(70, 50, 44)); d.text((80, 5), "$214.50", font=f, fill=(70, 50, 44))
    for i in range(4):
        d.text((136 + i * 10, 4), "♥", font=P.font(10), fill=(214, 72, 96) if i < 3 else (240, 190, 200))
    # dialogue and buttons
    d.rounded_rectangle([4, 236, W - 5, 284], 5, fill=(255, 252, 246), outline=(70, 50, 44))
    d.text((10, 240), "June:", font=f, fill=(214, 72, 110))
    d.text((10, 253), "You're home! Supper's", font=f, fill=(70, 50, 44)); d.text((10, 266), "almost ready, dear.", font=f, fill=(70, 50, 44))
    for i, (t, c) in enumerate([("Talk", (240, 176, 184)), ("Touch", (250, 200, 160)), ("Give", (250, 226, 150)), ("Interact", (168, 214, 196))]):
        x = 4 + i * 44
        d.rounded_rectangle([x, 290, x + 40, 314], 4, fill=c, outline=(70, 50, 44))
        d.text((x + 20 - d.textlength(t, font=P.font(8)) / 2, 297), t, font=P.font(8), fill=(70, 50, 44))
    return im

def label_block(label, im):
    out = Image.new("RGBA", (im.width, im.height + 20), P.BG); d = ImageDraw.Draw(out)
    d.text((0, 0), label, font=P.font(12), fill=P.SUB); out.alpha_composite(im, (0, 20)); return out

def hstack(blocks, gap=24):
    w = sum(b.width for b in blocks) + gap * (len(blocks) - 1); h = max(b.height for b in blocks)
    out = Image.new("RGBA", (w, h), P.BG); x = 0
    for b in blocks:
        out.alpha_composite(b, (x, 0)); x += b.width + gap
    return out

def main(out_path, confirm=False, prev=None):
    base, iss, passed = sprite()
    dressed, iss2, passed2 = sprite(dressed=True)
    allpass = set(passed) | set(passed2)
    # every option on the sheet is linted too
    for v in LJ.VARIANTS:
        sprite(v)
    sm = Image.new("RGBA", (J.W * 3 + 10, J.H * 2), P.BG)
    sm.alpha_composite(dressed, (0, 0)); sm.alpha_composite(P.up(dressed, 2), (J.W + 10, 0))
    room = kitchen(dressed)
    room_off = kitchen(Image.new("RGBA", (1, 1)))
    lint = P.lint_panel([], sorted(allpass))
    note = Image.new("RGBA", (lint.width, 120), P.BG); d = ImageDraw.Draw(note)
    for i, t in enumerate(["Every check passes on every option", "below, undressed and dressed.",
                           "R-COVER: base underwear covers her", "in every option. R-ADULT: 5.5+",
                           "heads tall (she is ~5.7)."]):
        d.text((0, i * 18), t, font=P.font(12), fill=P.SUB)
    col = Image.new("RGBA", (lint.width, lint.height + note.height + 10), P.BG)
    col.alpha_composite(lint, (0, 0)); col.alpha_composite(note, (0, lint.height + 10))
    top = hstack([label_block("base layer, 4x", framed(base, 4)),
                  label_block("placeholder house dress, 4x", framed(dressed, 4)),
                  label_block("actual size / 2x", sm),
                  label_block("in the kitchen, 2x (mock room)", P.up(room, 2)),
                  col])
    head = Image.new("RGBA", (top.width, top.height + 30), P.BG)
    ImageDraw.Draw(head).text((0, 0), "June, your picks (1B, 2B, 3A, 4B)" if confirm else "June, recommended look (1A, 2A, 3A, 4A)",
                              font=P.font(18), fill=P.INK)
    head.alpha_composite(top, (0, 30))

    def crop(look, box):
        return sprite(look)[0].crop(box)
    HEAD = (14, 0, 70, 50); TORSO = (18, 34, 66, 100)
    qs = [
        {"text": "Hair (all dark brown, shoulder length, 1950s set curls)", "k": 7, "variants": [
            ("Curled bangs, rolled ends", crop({}, HEAD)),
            ("Side-swept wave, no bangs", crop(dict(hair="swept"), HEAD)),
            ("Shorter: rolled curls at the chin", crop(dict(hair="short"), HEAD))]},
        {"text": "Build (all short and curvy; how soft and full)", "k": 3, "variants": [
            ("Soft and curvy (as described)", sprite()[0]),
            ("Fuller: bigger bust and hips", sprite(dict(build="curvier"))[0]),
            ("Lighter: still curvy, less soft", sprite(dict(build="lighter"))[0])]},
        {"text": "Eyes (blue-grey, winged liner)", "k": 10, "variants": [
            ("Big and round", crop({}, (28, 12, 56, 32))),
            ("Narrower, more grown-up", crop(dict(eyes="small"), (28, 12, 56, 32)))]},
        {"text": "Base underwear colour (always on, under every outfit)", "k": 5, "variants": [
            ("White cotton", crop({}, TORSO)),
            ("Blush pink", crop(dict(under="blush"), TORSO)),
            ("Ivory", crop(dict(under="ivory"), TORSO))]},
    ]
    rows = [head] + [P.question_row(i + 1, q) for i, q in enumerate(qs)]
    if confirm:
        old, old_d = prev()
        ba = hstack([label_block("before, 6x", framed(old_d.crop(CROP), 6)),
                     label_block("after, 6x", framed(dressed.crop(CROP), 6))])
        hd = Image.new("RGBA", (ba.width, ba.height + 30), P.BG)
        ImageDraw.Draw(hd).text((0, 0), CHANGES_TITLE, font=P.font(18), fill=P.INK)
        hd.alpha_composite(ba, (0, 30))
        def legs(look):
            return sprite(look, dressed=True)[0].crop(CROP)
        shoe_qs = [
            {"text": "Shoe style", "k": 6, "variants": [
                ("Mary Janes (strap)", legs({})), ("Low pumps", legs(dict(shoes="pumps"))),
                ("Ballet flats (bow)", legs(dict(shoes="flats")))]},
            {"text": "Shoe colour", "k": 6, "variants": [
                ("Cherry red", legs({})), ("White", legs(dict(shoe_color="white"))),
                ("Black patent", legs(dict(shoe_color="black")))]},
        ]
        rows = [head, hd] + ([] if FINAL else [P.question_row(i + 1, q) for i, q in enumerate(shoe_qs)])
    notes = CHANGES_NOTES if confirm else ["Front view, about 150 px tall with a 20 px face, drawn in code from 3D-ish body forms (no tracing).",
             "The dress is only a stand-in so you can picture her in a room: outfits get their own review next.",
             "Expressions (happy, bashful, pouty...) come after the look is locked; this face is her gentle smile."]
    Wd = max(r.width for r in rows) + 60
    Hd = 70 + 20 * len(notes) + sum(r.height + 30 for r in rows) + 50
    sheet = Image.new("RGBA", (Wd, Hd), P.BG); d = ImageDraw.Draw(sheet)
    d.text((30, 20), "June: look review", font=P.font(26), fill=P.INK)
    for i, t in enumerate(notes):
        d.text((30, 58 + i * 20), t, font=P.font(14), fill=P.SUB)
    y = 70 + 20 * len(notes) + 10
    for r in rows:
        sheet.alpha_composite(r, (30, y)); y += r.height + 30
    if confirm:
        if FINAL:
            d.text((30, y), "Approved and locked.", font=P.font(15), fill=P.INK)
        else:
          d.text((30, y), 'Reply with e.g. "1A, 2C", or "lock it" to take red Mary Janes and lock the whole look.', font=P.font(15), fill=P.INK)
    else:
      d.text((30, y), 'Reply with e.g. "1A, 2B, 3A, 4C" plus any notes. "All A" takes the recommended look.', font=P.font(15), fill=P.INK)
    sheet.convert("RGB").save(out_path)
    room.save(os.path.splitext(out_path)[0] + "_kitchen_1x.png")
    return out_path

CHANGES_TITLE = "Locked: white Mary Janes (1A, 2B)"
CHANGES_NOTES_V5 = ["v5. Shoes go with outfits (the base layer stays barefoot). Pick a style and a colour below.",
                 "Shown at the top: red Mary Janes, my recommendation (1A, 2A). They suit a 1950s house dress and echo her lipstick.",
                 "Everything else is as you approved in v4."]
CHANGES_NOTES = ["Final. Approved 6 Dec 2026: swept hair, fuller build, big eyes, blush underwear, white Mary Janes.",
                 "Locked as golden images in june-art/locked/ (check_locked_june.py), so it can't drift."]
PREV = "june_front_v4.py"
CROP = (24, 104, 60, 158)                             # knees down


FINAL = True

def previous():
    """the last sent renderer (kept in review/) with the same picks"""
    import importlib.util
    spec = importlib.util.spec_from_file_location("june_prev", os.path.join(HERE, "..", "review", PREV))
    O = importlib.util.module_from_spec(spec); spec.loader.exec_module(O)
    return O.to_image(O.render(O.build())), O.to_image(O.render(O.build(), dress=True))

if __name__ == "__main__":
    if "--confirm" in sys.argv:
        print(main(sys.argv[1], confirm=True, prev=previous))
    else:
        print(main(sys.argv[1] if len(sys.argv) > 1 else "june_look_review.png"))
