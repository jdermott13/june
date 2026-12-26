"""June's pose review sheets (v1): each question shows option A and B big, then
both at game size in a mock room (180 x 320, like the phone screen).
Run from src/:  PYTHONPATH=. python3 review_poses.py OUTDIR"""
import os, sys
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__))
PIPE = os.environ.get("PIPELINE_ROOT", os.path.join(HERE, "..", "..", "art-pipeline"))
sys.path.insert(0, os.path.join(PIPE, "tools"))
import packet as P
import june_pose as JP
import poses_june as PJ
import lint_poses as LP

INK = (70, 50, 44)
F9 = P.font(9)


def sprite(name):
    img, cv = JP.render(PJ.POSES[name], *PJ.size(name))
    return JP.to_image(img, *PJ.size_turned(name))


# ------------------------------------------------------------------ mock rooms (180 x 320)
def chrome(im, title, line1, line2, title_ink=INK):
    d = ImageDraw.Draw(im); W = im.width
    d.rectangle([0, 0, W, 21], fill=(250, 226, 150))
    d.text((5, 5), "Tue 6:42 PM", font=F9, fill=INK); d.text((80, 5), "$214.50", font=F9, fill=INK)
    for i in range(4):
        d.text((136 + i * 10, 4), "♥", font=P.font(10), fill=(214, 72, 96) if i < 3 else (240, 190, 200))
    d.text((5, 25), title, font=F9, fill=title_ink)
    d.polygon([(4, 140), (11, 134), (11, 146)], fill=INK); d.polygon([(176, 140), (169, 134), (169, 146)], fill=INK)
    d.rounded_rectangle([4, 236, W - 5, 284], 5, fill=(255, 252, 246), outline=INK)
    d.text((10, 240), "June:", font=F9, fill=(214, 72, 110))
    d.text((10, 253), line1, font=F9, fill=INK); d.text((10, 266), line2, font=F9, fill=INK)
    for i, (t, c) in enumerate([("Talk", (240, 176, 184)), ("Touch", (250, 200, 160)), ("Give", (250, 226, 150)), ("Interact", (168, 214, 196))]):
        x = 4 + i * 44
        d.rounded_rectangle([x, 290, x + 40, 314], 4, fill=c, outline=INK)
        d.text((x + 20 - d.textlength(t, font=P.font(8)) / 2, 297), t, font=P.font(8), fill=INK)


def walls(d, wall, stripe, floor, line):
    d.rectangle([0, 22, 180, 232], fill=wall)
    for x in range(6, 180, 12):
        d.line([(x, 22), (x, 180)], fill=stripe)
    d.rectangle([0, 180, 180, 232], fill=floor)
    for y in range(190, 232, 10):
        d.line([(0, y), (180, y)], fill=line)
    d.line([(0, 180), (180, 180)], fill=line)


def kitchen(june, stove=False):
    im = Image.new("RGBA", (180, 320), (248, 240, 220, 255)); d = ImageDraw.Draw(im)
    walls(d, (168, 214, 196), (150, 198, 180), (196, 150, 104), (170, 124, 84))
    d.rectangle([128, 44, 182, 112], fill=(248, 240, 220)); d.rectangle([132, 48, 182, 108], fill=(196, 226, 244))
    d.line([(156, 48), (156, 108)], fill=(248, 240, 220), width=2)
    d.rectangle([110, 150, 180, 196], fill=(240, 232, 214)); d.rectangle([110, 148, 180, 152], fill=(90, 180, 180))
    if stove:       # a white enamel range, left of June; her pot sits on it
        top = 73 + PJ.STOVE_TOP                # stove top under her pot
        d.rectangle([4, top, 50, 222], fill=(246, 244, 238), outline=INK)
        d.rectangle([4, top - 2, 50, top + 3], fill=(214, 214, 208), outline=INK)
        d.rectangle([4, top - 26, 50, top - 20], fill=(214, 214, 208), outline=INK)
        d.rectangle([10, top + 10, 44, top + 50], outline=(170, 168, 160)); d.rectangle([24, top + 12, 30, top + 14], fill=(170, 168, 160))
        for x in (12, 22, 32, 42):
            d.ellipse([x - 2, top + 5, x + 1, top + 7], fill=(60, 60, 60))
    im.alpha_composite(june, ((180 - june.width) // 2, 226 - 153))
    chrome(im, "Kitchen", "You're home! Supper's", "almost ready, dear.")
    return im


def living(june):
    im = Image.new("RGBA", (180, 320), (248, 240, 220, 255)); d = ImageDraw.Draw(im)
    walls(d, (236, 214, 176), (226, 200, 160), (150, 104, 76), (126, 84, 60))
    d.rectangle([126, 44, 166, 96], fill=(196, 226, 244), outline=(248, 240, 220), width=3)
    # couch: back, cushions, arms (June sits on the seat in front of the back)
    teal, dk = (98, 168, 164), (64, 124, 124)
    d.rounded_rectangle([20, 130, 160, 176], 6, fill=teal, outline=INK)
    d.rounded_rectangle([20, 168, 160, 204], 4, fill=teal, outline=INK)
    d.line([(90, 172), (90, 202)], fill=dk)
    d.rounded_rectangle([10, 150, 30, 206], 5, fill=dk, outline=INK); d.rounded_rectangle([150, 150, 170, 206], 5, fill=dk, outline=INK)
    for x in (24, 156):
        d.rectangle([x, 206, x + 3, 212], fill=(80, 50, 30))
    im.alpha_composite(june, ((180 - june.width) // 2, 226 - 153 - 2))
    chrome(im, "Living room", "Come sit with me", "a while, darling?")
    return im


def sewing(june):
    im = Image.new("RGBA", (180, 320), (248, 240, 220, 255)); d = ImageDraw.Draw(im)
    walls(d, (220, 206, 230), (206, 190, 218), (196, 150, 104), (170, 124, 84))
    # armchair behind her
    rose, dk = (200, 120, 130), (160, 86, 98)
    d.rounded_rectangle([46, 128, 134, 186], 10, fill=rose, outline=INK)
    d.rounded_rectangle([46, 172, 134, 204], 4, fill=rose, outline=INK)
    d.rounded_rectangle([36, 156, 56, 206], 6, fill=dk, outline=INK); d.rounded_rectangle([124, 156, 144, 206], 6, fill=dk, outline=INK)
    # sewing machine table on the right
    d.rectangle([146, 150, 180, 156], fill=(120, 80, 50)); d.rectangle([150, 156, 154, 210], fill=(80, 50, 30))
    d.rectangle([152, 132, 176, 150], fill=(40, 40, 46)); d.rectangle([154, 128, 170, 134], fill=(40, 40, 46))
    im.alpha_composite(june, ((180 - june.width) // 2, 226 - 153 - 2))
    chrome(im, "Sewing room", "Just finishing a hem", "for your Sunday shirt.")
    return im


def bedroom(june, along=False):
    im = Image.new("RGBA", (180, 320), (248, 240, 220, 255)); d = ImageDraw.Draw(im)
    walls(d, (196, 206, 236), (182, 194, 228), (150, 104, 76), (126, 84, 60))
    d.rectangle([0, 22, 180, 232], fill=(56, 62, 104))                 # night
    for x in range(6, 180, 12):
        d.line([(x, 22), (x, 180)], fill=(50, 56, 96))
    d.rectangle([0, 180, 180, 232], fill=(90, 66, 56))
    wood = (130, 84, 52)
    if not along:   # bed seen from its foot: headboard at the back wall
        d.rounded_rectangle([40, 90, 140, 150], 8, fill=wood, outline=INK)
        d.rectangle([44, 140, 136, 214], fill=(240, 238, 232), outline=INK)
        im.alpha_composite(june, ((180 - june.width) // 2, 106))
        d = ImageDraw.Draw(im)
        d.rectangle([40, 196, 140, 222], fill=wood, outline=INK)       # footboard
    else:           # bed seen from its side, headboard on the left
        d.rounded_rectangle([4, 120, 16, 214], 3, fill=wood, outline=INK)          # headboard
        d.rectangle([14, 166, 176, 196], fill=(240, 238, 232), outline=INK)       # mattress
        d.rectangle([14, 196, 176, 206], fill=wood, outline=INK)
        d.rectangle([172, 150, 178, 214], fill=wood, outline=INK)                 # footboard
        im.alpha_composite(june, (14, 167 - (june.height - 1 - int(PJ.MATTRESS))))
    chrome(im, "Bedroom", "Mm... come to bed,", "sweetheart.", title_ink=(230, 226, 240))
    return im


def plain(june):
    return kitchen(june)


ROOM = {"stand": kitchen, "walk": kitchen, "cook_A": lambda j: kitchen(j, stove=True), "cook_B": kitchen,
        "sit": living, "sew": sewing, "kiss": living, "model": living,
        "bed_A": bedroom, "bed_B": lambda j: bedroom(j, along=True), "sleep": lambda j: bedroom(j, along=True)}


def room_for(name, im):
    for k in (name, name.split("_")[0]):
        if ROOM.get(k):
            return ROOM[k](im)
    return living(im)


# ------------------------------------------------------------------ the questions
SHEETS = {
    "everyday": ("June: poses v2, everyday", [
        ("1", "Standing (her default)", "stand_A", "stand_B", "B",
         "A: arms at her sides (the locked stance)", "B: hands clasped in front"),
        ("2", "Walking", "walk", None, "A",
         "A: front-facing step, 4 frames", "B: side view (not drawn)"),
        ("3", "Cooking", "cook_A", "cook_B", "A",
         "A: stirring a pot on the stove", "B: stirring a bowl on her hip"),
        ("4", "Sitting (chair and couch)", "sit_A", "sit_B", "A",
         "A: knees together, hands in lap", "B: legs crossed"),
        ("5", "Sewing (sitting)", "sew_A", "sew_B", "A",
         "A: embroidery hoop", "B: knitting"),
    ]),
    "romance": ("June: poses v2, romance and bedtime", [
        ("6", "Leaning in for a kiss", "kiss_A", "kiss_B", "A",
         "A: tiptoe, hands behind her back", "B: tiptoe, reaching for you"),
        ("7", "Modeling an outfit", "model_A", "model_B", "A",
         "A: hand on hip, hand behind head", "B: hands on hips, knee popped"),
        ("8", "Lying in bed: which way the bed faces", "bed_A", "bed_B", "A",
         "A: seen from the foot of the bed", "B: side view, lying on her side"),
        ("9", "Sleeping", "sleep_A", "sleep_B", "B",
         "A: on her back, arms on the covers", "B: one arm up by the pillow"),
    ]),
}

WALK = ["walk_1", "walk_2", "walk_3", "walk_4"]


def framed(im, k):
    c = P.checker(im.width * k, im.height * k); c.alpha_composite(P.up(im, k)); return c


def text_box(w, h, lines):
    out = Image.new("RGBA", (w, h), (50, 48, 58, 255)); d = ImageDraw.Draw(out)
    for i, t in enumerate(lines):
        d.text((14, 14 + 20 * i), t, font=P.font(12), fill=P.SUB)
    return out


def block(q):
    num, title, a, b, rec, la, lb = q
    K = 3
    if a == "walk":
        frames = [sprite(n) for n in WALK]
        big = Image.new("RGBA", (84 * 2 * 4 + 30, 160 * 2), P.BG)
        for i, f in enumerate(frames):
            big.alpha_composite(framed(f, 2), (i * (168 + 10), 0))
        opt_a = big
        opt_b = text_box(84 * K, 160 * 2, ["Side view: she'd turn", "to walk left/right.", "Needs a side drawing of", "her AND every outfit", "(about double the", "outfit work).", "Not drawn: ask if", "you want to see it."])
        rooms = [kitchen(frames[0]), kitchen(frames[2])]
    else:
        ia, ib = sprite(a), sprite(b)
        opt_a, opt_b = framed(ia, K), framed(ib, K)
        rooms = [room_for(a, ia), room_for(b, ib)]
    cols = [opt_a, opt_b]
    w_top = sum(c.width for c in cols) + 20
    w = max(w_top, 2 * 180 + 20)
    h_big = max(c.height for c in cols)
    out = Image.new("RGBA", (w, 34 + 18 + h_big + 30 + 320 + 10), P.BG); d = ImageDraw.Draw(out)
    d.text((0, 0), f"{num}. {title}", font=P.font(16), fill=P.INK)
    d.text((0, 22), f"Recommended: {rec}", font=P.font(11), fill=P.OKC)
    x = 0
    for c, lab, letter in ((opt_a, la, "A"), (opt_b, lb, "B")):
        d.text((x, 40), lab, font=P.font(11), fill=P.INK if letter == rec else P.SUB)
        out.alpha_composite(c, (x, 58))
        if letter == rec:
            d.rectangle([x - 3, 55, x + c.width + 2, 58 + c.height + 2], outline=P.OKC, width=2)
        x += c.width + 20
    y = 58 + h_big + 10
    d.text((0, y), "at game size, in a mock room (A, B)", font=P.font(10), fill=P.SUB)
    for i, r in enumerate(rooms):
        out.alpha_composite(r, (i * 200, y + 18))
    return out


def sheet(key, passed):
    title, qs = SHEETS[key]
    blocks = [block(q) for q in qs]
    per_row = 3
    rows = [blocks[i:i + per_row] for i in range(0, len(blocks), per_row)]
    row_w = [sum(b.width for b in r) + 40 * (len(r) - 1) for r in rows]
    row_h = [max(b.height for b in r) for r in rows]
    W = max(row_w) + 60 + 200; Hh = 110 + sum(row_h) + 40 * len(rows) + 60
    out = Image.new("RGBA", (W, Hh), P.BG); d = ImageDraw.Draw(out)
    d.text((30, 20), title, font=P.font(26), fill=P.INK)
    d.text((30, 58), "Her underwear only (the base layer), so you judge the pose itself. Outfits get fitted to the poses you pick",
           font=P.font(13), fill=P.SUB)
    d.text((30, 78), "next. Same locked body and face in every pose: the limbs bend, nothing is redrawn. Green box = my pick.",
           font=P.font(13), fill=P.SUB)
    y = 110
    for r, rh in zip(rows, row_h):
        x = 30
        for b in r:
            out.alpha_composite(b, (x, y)); x += b.width + 40
        y += rh + 40
    out.alpha_composite(P.lint_panel([], passed), (W - 190, 110))
    d.text((30, Hh - 40), 'Reply with letters, e.g. "1B 2A 3A ..." plus any notes.', font=P.font(14), fill=P.INK)
    return out


FIXES = [
    ("Limbs over limbs get an outline", ["stand_B", "sit_A", "sit_B"]),
    ("Props held in her hands", ["cook_A", "cook_B", "sew_A", "sew_B"]),
    ("No gap under her chin", ["bed_A", "sleep_B"]),
    ("Side of the bed: on her side, under the covers", ["bed_B"]),
]


def fixes(passed):
    """before (v1) / after (v2) for every pose your notes touched, 3x"""
    K = 3
    rows = []
    for title, names in FIXES:
        cells = []
        for n in names:
            old = Image.open(os.path.join(HERE, "..", "review", "poses_v1_sprites", n + ".png"))
            new = sprite(n)
            pair = Image.new("RGBA", (old.width * K * 2 + 12, old.height * K + 18), P.BG); d = ImageDraw.Draw(pair)
            d.text((0, 0), f"{n}: before", font=P.font(11), fill=P.SUB)
            d.text((old.width * K + 12, 0), "after", font=P.font(11), fill=P.OKC)
            pair.alpha_composite(framed(old, K), (0, 18)); pair.alpha_composite(framed(new, K), (old.width * K + 12, 18))
            cells.append(pair)
        w = sum(c.width for c in cells) + 30 * (len(cells) - 1); h = max(c.height for c in cells)
        row = Image.new("RGBA", (w, h + 30), P.BG); d = ImageDraw.Draw(row)
        d.text((0, 0), title, font=P.font(16), fill=P.INK)
        x = 0
        for c in cells:
            row.alpha_composite(c, (x, 30)); x += c.width + 30
        rows.append(row)
    W = max(r.width for r in rows) + 60 + 220; Hh = 90 + sum(r.height + 30 for r in rows) + 40
    out = Image.new("RGBA", (W, Hh), P.BG); d = ImageDraw.Draw(out)
    d.text((30, 20), "June: poses v2, your fixes (before / after)", font=P.font(26), fill=P.INK)
    d.text((30, 58), "Each fix is now an automatic check (R-SEP edges, P-GRIP held props, P-NECK), so it can't come back.",
           font=P.font(13), fill=P.SUB)
    y = 90
    for r in rows:
        out.alpha_composite(r, (30, y)); y += r.height + 30
    out.alpha_composite(P.lint_panel([], passed), (W - 210, 90))
    return out


PICKED = [("Standing (default)", "stand_B"), ("Standing", "stand_A"), ("Cooking: stove", "cook_A"),
          ("Cooking: bowl", "cook_B"), ("Sitting", "sit_A"), ("Sitting: legs crossed", "sit_B"),
          ("Sewing: hoop", "sew_A"), ("Sewing: knitting", "sew_B"), ("Kiss", "kiss_A"),
          ("Modeling", "model_A"), ("Modeling: hands on hips", "model_B"), ("In bed", "bed_B")]


def v3(passed):
    """your v2 notes fixed, the new sleeping question, then every picked pose in its room"""
    out_blocks = []
    # fixes, 4x
    K = 4
    notes = [("cook_A", "Pot down at stove height; shoulder tucked behind her bust"),
             ("sit_B", "Knee fixed: the crossing leg is drawn whole, on top"),
             ("sew_A", "A tiny needle pinched in her right hand, thread looping back")]
    cells = []
    for n, t in notes:
        im = sprite(n)
        c = Image.new("RGBA", (im.width * K + 40, im.height * K + 40), P.BG); d = ImageDraw.Draw(c)
        d.text((0, 0), t, font=P.font(11), fill=P.INK)
        c.alpha_composite(framed(im, K), (0, 20)); cells.append(c)
    fx = hstack_imgs(cells, 30)
    q = block(("9", "Sleeping (side of the bed)", "sleep_A", "sleep_B", "B",
               "A: as in bed, eyes closed", "B: snuggled in, covers to her shoulder"))
    rooms = [label(t, room_for(n, sprite(n))) for t, n in PICKED]
    rows = [hstack_imgs(rooms[:6], 16), hstack_imgs(rooms[6:], 16)]
    W = max(fx.width + 40 + q.width, rows[0].width, rows[1].width) + 60 + 220
    Hh = 110 + max(fx.height, q.height) + 60 + sum(r.height + 30 for r in rows) + 60
    out = Image.new("RGBA", (W, Hh), P.BG); d = ImageDraw.Draw(out)
    d.text((30, 20), "June: poses v3", font=P.font(26), fill=P.INK)
    d.text((30, 58), "Your notes fixed (left), sleeping redone for the side-of-the-bed view (right), and below every pose you picked,",
           font=P.font(13), fill=P.SUB)
    d.text((30, 78), "at game size in its room. New universal rule: any limb overlapping skin, cloth or a prop gets a separating edge.",
           font=P.font(13), fill=P.SUB)
    out.alpha_composite(fx, (30, 110)); out.alpha_composite(q, (30 + fx.width + 40, 110))
    y = 110 + max(fx.height, q.height) + 30
    d.text((30, y), "Your pose set (walking: see june_walk_v1.gif)", font=P.font(16), fill=P.INK); y += 30
    for r in rows:
        out.alpha_composite(r, (30, y)); y += r.height + 30
    out.alpha_composite(P.lint_panel([], passed), (W - 210, 110))
    d.text((30, Hh - 40), 'Reply with your sleeping pick (9A or 9B) and "lock it", or notes.', font=P.font(14), fill=P.INK)
    return out


def hstack_imgs(ims, gap):
    w = sum(i.width for i in ims) + gap * (len(ims) - 1); h = max(i.height for i in ims)
    out = Image.new("RGBA", (w, h), P.BG); x = 0
    for i in ims:
        out.alpha_composite(i, (x, 0)); x += i.width + gap
    return out


def label(t, im):
    out = Image.new("RGBA", (im.width, im.height + 18), P.BG); d = ImageDraw.Draw(out)
    d.text((0, 0), t, font=P.font(11), fill=P.SUB); out.alpha_composite(im, (0, 18)); return out


def walk_gif(path, k=2):
    frames = []
    for n in WALK + WALK:
        f = sprite(n)
        bg = Image.new("RGBA", (f.width * k, f.height * k), (90, 90, 96, 255)); bg.alpha_composite(P.up(f, k))
        frames.append(bg.convert("P", palette=Image.ADAPTIVE))
    frames[0].save(path, save_all=True, append_images=frames[1:], duration=180, loop=0)


if __name__ == "__main__":
    outdir = sys.argv[1]
    problems, passed = LP.run(verbose=False)
    assert not problems, problems
    v3(passed).save(os.path.join(outdir, "june_poses_v3.png"))
