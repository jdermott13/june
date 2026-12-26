"""House rooms review (v1, 7 Dec 2026): question sheet, whole-house sheet, walk-in GIF.
Run from src/:  PYTHONPATH=.:../../art-pipeline/tools:../../art-pipeline/src python3 review_rooms.py OUTDIR"""
import os, sys
from PIL import Image, ImageDraw
import rooms as R
import lint_rooms as L
import review_poses as RP
import packet as PK

K = 2
LINES = {"kitchen_stove": ("(humming to the", "radio...)"), "kitchen_sink": ("Just doing the", "breakfast dishes."),
         "dining": ("Supper's on the", "table, darling!"), "living_couch": ("Come sit with me", "a while, darling?"),
         "living_radio": ("Just finishing a hem", "for your Sunday shirt."), "bedroom_bed": ("Mm... come to bed,", "sweetheart."),
         "bedroom_dresser": ("Do you like it?", "It's new!")}


def sprite(spot, **kw):
    im, _ = L.sprite_cv(dict(spot, **kw))
    return im


def screen(view, spot, cw=None, S=True, line=None, talk=False, face=None, sp=None, **kw):
    cw = cw or R.CHOSEN[R.VIEWS[view][1]]
    if view == "dining" and "layout" not in kw:
        kw["layout"] = R.DINING_LAYOUT
    sc = R.scene(view, cw, S, **kw)
    spd = sp or sc.spots[spot]
    im = R.compose(sc, spd, sprite(spd)) if spd is not None else R.compose(sc)
    RP.chrome(im, sc.title, *(line or LINES[view]))
    if talk:
        ImageDraw.Draw(im).rounded_rectangle([4, 290, 44, 314], 4, outline=(214, 72, 110), width=3)
    return im


def up(im, k=K):
    return im.resize((im.width * k, im.height * k), Image.NEAREST)


def text(d, xy, t, size=13, fill=PK.INK):
    d.text(xy, t, font=PK.font(size), fill=fill)


def question(num, title, why, a, b, la, lb, rec="A"):
    ia, ib = up(a), up(b)
    w = ia.width * 2 + 24
    out = Image.new("RGBA", (w, 64 + 22 + ia.height + 8), PK.BG); d = ImageDraw.Draw(out)
    text(d, (0, 0), f"{num}. {title}", 18)
    text(d, (0, 26), why, 11, PK.SUB)
    text(d, (0, 44), f"Recommended: {rec}", 11, PK.OKC)
    for i, (im, lab, letter) in enumerate(((ia, la, "A"), (ib, lb, "B"))):
        x = i * (ia.width + 24)
        text(d, (x, 64), f"{letter}: {lab}", 12, PK.INK if letter == rec else PK.SUB)
        out.alpha_composite(im, (x, 86))
        if letter == rec:
            d.rectangle([x - 3, 83, x + im.width + 2, 86 + im.height + 2], outline=PK.OKC, width=3)
    return out


def hstack(ims, gap=30):
    out = Image.new("RGBA", (sum(i.width for i in ims) + gap * (len(ims) - 1), max(i.height for i in ims)), PK.BG); x = 0
    for i in ims:
        out.alpha_composite(i, (x, 0)); x += i.width + gap
    return out


def vstack(ims, gap=40):
    out = Image.new("RGBA", (max(i.width for i in ims), sum(i.height for i in ims) + gap * (len(ims) - 1)), PK.BG); y = 0
    for i in ims:
        out.alpha_composite(i, (0, y)); y += i.height + gap
    return out


def page(title, sub, body, passed):
    W = body.width + 60 + 230; Hh = 40 + 24 * len(sub) + 30 + body.height + 40
    out = Image.new("RGBA", (W, Hh), PK.BG); d = ImageDraw.Draw(out)
    text(d, (30, 20), title, 26)
    for i, t in enumerate(sub):
        text(d, (30, 60 + 22 * i), t, 13, PK.SUB)
    y = 60 + 22 * len(sub) + 20
    out.alpha_composite(body, (30, y))
    out.alpha_composite(PK.lint_panel([], passed), (W - 215, y))
    return out


def questions_sheet(passed):
    q1 = question(1, "Kitchen colours", "Both views of the kitchen use these. The stove, fridge and cabinets stay white enamel.",
                  screen("kitchen_stove", "stove", "A"), screen("kitchen_stove", "stove", "B"),
                  "mint walls, cherry red, red-and-cream checker floor", "butter yellow, turquoise, black-and-white floor")
    q2 = question(2, "Dining room: where she sits", "Rose wallpaper, wainscot panelling, china cabinet and a chandelier either way.",
                  screen("dining", "sit", layout="across"), screen("dining", "sit", layout="beside"),
                  "across the table from you, like supper together", "beside the table, all of her in view")
    q3 = question(3, "Living room colours", "Couch side shown; the radio side (armchair, console radio) follows.",
                  screen("living_couch", "sit", "A"), screen("living_couch", "sit", "B"),
                  "butter stripes, turquoise couch, rose armchair", "pink stripes, mint couch, yellow armchair")
    q4 = question(4, "Bedroom colours", "The bedspread is always the lilac of the covers in her locked bed poses.",
                  screen("bedroom_bed", "bed", "A"), screen("bedroom_bed", "bed", "B"),
                  "powder blue walls, white painted bed, pink drapes", "rose walls, dark wood bed, white drapes")
    body = vstack([hstack([q1, q2], 60), hstack([q3, q4], 60)], 50)
    return page("House rooms v1: 4 questions",
                ["Milestone 1 rooms: kitchen (2 views), dining room, living room (2 views), bedroom (2 views).",
                 "Each answer applies to every view of that room. Shown at 2x game size with June in place."], body, passed)


HOUSE = [("kitchen_stove", "stove", "Kitchen, stove side", {}), ("kitchen_sink", "stand", "Kitchen, sink side", {}),
         ("dining", "sit", "Dining room", {"layout": "across"}), ("living_couch", "sit_B", "Living room, couch side", {}),
         ("living_radio", "sew", "Living room, radio side", {}), ("bedroom_bed", "sleep", "Bedroom, bed side", {}),
         ("bedroom_dresser", "model", "Bedroom, dresser side", {})]


def labelled(t, im, w=None):
    out = Image.new("RGBA", (max(im.width, w or 0), im.height + 22), PK.BG)
    text(ImageDraw.Draw(out), (0, 0), t, 12); out.alpha_composite(im, (0, 22)); return out


def guide(im, rows, k=4, crop=None, labels=()):
    """a zoomed crop with dashed guide lines at the given screen rows"""
    x0, y0, x1, y1 = crop
    c = up(im.crop(crop), k); d = ImageDraw.Draw(c)
    for (row, col), lab in zip(rows, labels):
        y = (row - y0) * k + k // 2
        for x in range(0, c.width, 8):
            d.line([(x, y), (x + 4, y)], fill=col, width=2)
        tw = d.textlength(lab, font=PK.font(13))
        d.rectangle([2, y - 20, 10 + tw, y - 3], fill=(36, 34, 42))
        d.text((6, y - 19), lab, font=PK.font(13), fill=col)
    return c


def heights_panel():
    G, P_ = (120, 220, 140), (255, 140, 200)
    out = []
    sc = R.scene("kitchen_stove", R.CHOSEN["kitchen"]); sp = sc.spots["stove"]
    im = R.compose(sc, sp, sprite(sp)); yt = sc.piece("stove").front - R.COUNTER_H
    out.append(labelled("Stove: pot sits on the burner", guide(im, [(yt, G), (sp["feet"], P_)], crop=(0, 100, 90, 196),
                                                               labels=["stove top", "her feet"])))
    sc = R.scene("living_couch", R.CHOSEN["living"]); sp = sc.spots["sit"]
    im = R.compose(sc, sp, sprite(sp))
    out.append(labelled("Couch: seat where she sits", guide(im, [(sp["feet"] - R.SEAT_H, G), (sp["feet"], P_)], crop=(30, 116, 120, 212),
                                                            labels=["seat", "her feet"])))
    sc = R.scene("dining", layout="across"); sp = sc.spots["sit"]
    im = R.compose(sc, sp, sprite(sp))
    out.append(labelled("Dining chair: same seat height", guide(im, [(sp["feet"] - R.SEAT_H, G)], crop=(67, 76, 157, 172),
                                                                labels=["seat (behind the table)"])))
    sc = R.scene("bedroom_bed"); sp = sc.spots["bed"]
    im = R.compose(sc, sp, sprite(sp))
    out.append(labelled("Bed: she lies on the mattress top", guide(im, [(sp["mattress"], G)], crop=(0, 100, 90, 196),
                                                                   labels=["mattress"])))
    return hstack(out, 24)


def stove_fix():
    """before (the old mock: oven door poking below the stove's foot) and after"""
    import review_back as RB
    old = RB.kitchen_bg(stove_x=32)
    import june_back as B
    o = old.copy(); o.alpha_composite(sprite(dict(pose="stir_A1", view="back")), (int(62 - 42), 226 - 153))
    new = R.compose(R.scene("kitchen_stove"), R.scene("kitchen_stove").spots["stove"], sprite(dict(pose="stir_A1", view="back")))
    return hstack([labelled("Before: old mock stove (oven door pokes below it)", up(o.crop((0, 90, 100, 236)), 3), 360),
                   labelled("After: stove stands on its floor line", up(new.crop((0, 90, 100, 236)), 3), 360)], 30)


def house_sheet(passed, v2=False):
    shots = [labelled(t, up(screen(v, s, **kw))) for v, s, t, kw in HOUSE]
    row1, row2 = hstack(shots[:4], 24), hstack(shots[4:], 24)
    notes = Image.new("RGBA", (row1.width, 70), PK.BG); d = ImageDraw.Draw(notes)
    text(d, (0, 0), "How heights line up with her locked poses (4x, dashed lines)", 16)
    text(d, (0, 26), "Every counter, seat and mattress height is measured from her approved sprites, and the checker fails if one drifts.", 11, PK.SUB)
    body = vstack([row1, row2, notes, heights_panel()] + ([] if v2 else [stove_fix()]), 30)
    return page(f"House rooms {'v4: every view with your picks' if v2 else 'v1: every view (recommended picks)'}",
                ["The arrows step through the views in this order and wrap round. Open dollhouse front, no doors:",
                 "she leaves by walking toward you off the bottom of the screen, and arrives from there.",
                 "Furniture stands against the back wall; she stands in front of it, so it never covers her by mistake."], body, passed)


def walk_gif(path):
    """she arrives from below (back view), walks up to the stove, stirs; Talk, and she turns round"""
    sc = R.scene("kitchen_stove"); st = sc.spots["stove"]
    frames = []
    line = ("", "")
    x0, f0, x1, f1 = 100, 300, st["x"], st["feet"]
    n = 22
    for i in range(n + 1):
        t = i / n
        sp = dict(view="back", pose=f"walk_{i % 4 + 1}", x=round(x0 + (x1 - x0) * t), feet=round(f0 + (f1 - f0) * t))
        im = R.compose(sc, sp, sprite(sp)); RP.chrome(im, "Kitchen", *line); frames.append(im)
    for i in range(16):
        sp = dict(st, pose="stir_A1" if (i // 2) % 2 == 0 else "stir_A2")
        im = R.compose(sc, sp, sprite(sp)); RP.chrome(im, "Kitchen", "(humming to the", "radio...)"); frames.append(im)
    for i in range(3):
        sp = dict(st, pose="stir_A1")
        im = R.compose(sc, sp, sprite(sp)); RP.chrome(im, "Kitchen", "(humming to the", "radio...)")
        ImageDraw.Draw(im).rounded_rectangle([4, 290, 44, 314], 4, outline=(214, 72, 110), width=3); frames.append(im)
    sp = dict(view="front", pose="stand_B", x=st["x"], feet=st["feet"])
    import june_fit as F, june_front as J
    img, _ = F.fit("housedress", "stand_B", "front")
    turned = F.to_image(img, J.W, J.H)
    for i in range(14):
        im = R.compose(sc, sp, turned); RP.chrome(im, "Kitchen", "You're home! Supper's", "almost ready, dear."); frames.append(im)
    big = [up(f.convert("RGB"), 2) for f in frames]
    pal = [b.convert("P", palette=Image.ADAPTIVE, colors=255) for b in big]
    pal[0].save(path, save_all=True, append_images=pal[1:], duration=140, loop=0)


def main1(out):
    os.makedirs(out, exist_ok=True)
    bad, n = L.run_all()
    if bad:
        print("\n".join(bad)); sys.exit("lint failed: fix before review")
    passed = L.CHECKS
    questions_sheet(passed).save(os.path.join(out, "june_rooms_v1_questions.png"))
    house_sheet(passed).save(os.path.join(out, "june_rooms_v1_house.png"))
    walk_gif(os.path.join(out, "june_rooms_v1_walk_in.gif"))
    print("saved", out)


# ------------------------------------------------------------------ round 2 (7 Dec): lower seats, kitchen walls
import poses_june as PJ
OLD = {}
for _n in ("sit_A", "sit_B", "sew_A", "sew_B"):        # the v3 seated poses (thighs sloping down), for the before/after
    _p = PJ.POSES[_n]
    PJ.POSES[_n + "_old"] = dict(_p, leg={s_: tuple(v[:3]) + ((0.55 if (_n == "sit_B" and s_ == -1) else 0.5),) for s_, v in _p["leg"].items()})


def options(num, title, why, ims, labs, rec="A"):
    ims = [up(i) for i in ims]
    w = sum(i.width for i in ims) + 24 * (len(ims) - 1)
    out = Image.new("RGBA", (w, 86 + ims[0].height + 8), PK.BG); d = ImageDraw.Draw(out)
    text(d, (0, 0), f"{num}. {title}", 18); text(d, (0, 26), why, 11, PK.SUB)
    text(d, (0, 44), f"Recommended: {rec}", 11, PK.OKC)
    for i, (im, lab) in enumerate(zip(ims, labs)):
        x = i * (im.width + 24); letter = "ABC"[i]
        text(d, (x, 64), f"{letter}: {lab}", 12, PK.INK if letter == rec else PK.SUB)
        out.alpha_composite(im, (x, 86))
        if letter == rec:
            d.rectangle([x - 3, 83, x + im.width + 2, 86 + im.height + 2], outline=PK.OKC, width=3)
    return out


def seat_compare():
    G = (120, 220, 140)
    cells = []
    for n, t in (("sit_A", "Sitting"), ("sit_B", "Legs crossed"), ("sew_A", "Sewing (hoop)"), ("sew_B", "Knitting")):
        pair = []
        for name, lab in ((n + "_old", "before"), (n, "after")):
            im = sprite(dict(pose=name, view="front"))
            bg = PK.checker(im.width * 3, im.height * 3); bg.alpha_composite(up(im, 3))
            a = __import__("numpy").array(im)[:, :, 3]
            feet = int(__import__("numpy").nonzero(a.any(axis=1))[0].max())
            _, cv = L.sprite_cv(dict(pose=name, view="front"))
            seat = int(__import__("numpy").nonzero(cv.mask("torso").any(axis=1))[0].max())
            d = ImageDraw.Draw(bg)
            for row, col in ((seat, G), (feet, (255, 140, 200))):
                for x in range(0, bg.width, 8):
                    d.line([(x, row * 3 + 1), (x + 4, row * 3 + 1)], fill=col, width=2)
            pair.append(labelled(f"{lab}: seat {feet - seat} px", bg))
        cells.append(labelled(t, hstack(pair, 10)))
    return hstack(cells, 30)


def round2_sheet(passed):
    q = options(1, "Kitchen wall colour (with 1B: turquoise and the black-and-white floor)",
                "Everything else in the kitchen stays as 1B. Pink and turquoise is the classic 1950s kitchen.",
                [screen("kitchen_stove", "stove", cw) for cw in ("B_pink", "B_white", "B_aqua")],
                ["soft pink walls", "crisp white walls, aqua tiles", "pale aqua walls"])
    seats = seat_compare()
    head = Image.new("RGBA", (seats.width, 60), PK.BG); d = ImageDraw.Draw(head)
    text(d, (0, 0), "2. Lower seats: please approve (re-locks her 4 seated poses)", 18)
    text(d, (0, 26), "Her thighs now sit level, pointing at you, with her knees at seat height. Seat 56 -> 43 px above her feet (about 18 in,", 11, PK.SUB)
    text(d, (0, 42), "a real dining chair; was about 24 in). Upper body, hands, props and outfits unchanged; all 6 outfits re-fitted and passing.", 11, PK.SUB)
    rooms = hstack([labelled(t, up(screen(v, s))) for v, s, t in (
        ("living_couch", "sit", "Living room (3B), couch"), ("living_couch", "sit_B", "Legs crossed"),
        ("living_radio", "sew", "Radio side, sewing"), ("dining", "sit", "Dining (2A), across the table"))], 24)
    body = vstack([q, vstack([head, seats], 6), rooms], 50)
    return page("House rooms v2: kitchen walls + lower seats",
                ["Your round 1 picks are in: kitchen 1B, dining 2A, living 3B, bedroom 4A.",
                 "One more colour question, and the seating fix for your OK. Every other view is on the house sheet."], body, passed)


def main2(out):
    os.makedirs(out, exist_ok=True)
    bad, n = L.run_all()
    if bad:
        print("\n".join(bad)); sys.exit("lint failed: fix before review")
    round2_sheet(L.CHECKS).save(os.path.join(out, "june_rooms_v2.png"))
    house_sheet(L.CHECKS, v2=True).save(os.path.join(out, "june_rooms_v2_house.png"))
    print("saved", out)


def seating_row():
    out = []
    for v, sp, t, crop in (("living_couch", "sit", "Couch: long, low, tapered legs, tufted back", (10, 96, 140, 212)),
                           ("living_couch", "sit_B", "Couch, legs crossed", (10, 96, 140, 212)),
                           ("living_radio", "sew", "Wingback armchair", (30, 76, 116, 212)),
                           ("dining", "sit", "Dining table and chair, moved toward the window", (50, 70, 178, 206))):
        out.append(labelled(t, up(screen(v, sp).crop(crop), 3)))
    return hstack(out, 24)


def main3(out):
    os.makedirs(out, exist_ok=True)
    bad, n = L.run_all()
    if bad:
        print("\n".join(bad)); sys.exit("lint failed: fix before review")
    row = seating_row()
    head = Image.new("RGBA", (row.width, 50), PK.BG); d = ImageDraw.Draw(head)
    text(d, (0, 0), "New seating for her lower sitting pose (3x)", 18)
    text(d, (0, 26), "Seat height = her seat (about 18 in). Thin cushions, flat seat top you see behind her, mid-century tapered legs; backs just above her shoulders.", 11, PK.SUB)
    body = vstack([head, row], 6)
    page("House rooms v4: sturdier legs, dining table moved", ["Furniture legs thickened; the dining table, her chair and the chandelier moved toward the window.",
                                          "Kitchen is 1B with white walls and aqua tiles. Every view with your picks is on the house sheet."],
         body, L.CHECKS).save(os.path.join(out, "june_rooms_v4_seating.png"))
    house_sheet(L.CHECKS, v2=True).save(os.path.join(out, "june_rooms_v4_house.png"))
    print("saved", out)


if __name__ == "__main__":
    (main3 if "--v3" in sys.argv else main2 if "--v2" in sys.argv else main1)(sys.argv[1])
