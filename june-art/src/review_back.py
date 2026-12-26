"""June's back-view review (v2, 7 Dec 2026): each question shows A and B big, then
both at game size in a mock room (180 x 320, like the phone screen), plus GIFs of
the back view in use (walking in, stirring at the stove, turning round on Talk).
Run from src/:  PYTHONPATH=. python3 review_back.py OUTDIR"""
import os, sys
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__))
PIPE = os.environ.get("PIPELINE_ROOT", os.path.join(HERE, "..", "..", "art-pipeline"))
sys.path.insert(0, os.path.join(PIPE, "tools"))
import packet as PK
import june_front as J
import june_pose as JP
import poses_june as PJ
import june_back as B
import review_poses as RP
import lint_back as LB

INK = RP.INK


def spr(pose, **picks):
    img, _ = JP.render(B.back(pose, **picks))
    return JP.to_image(img, J.W, J.H)


def front(name, face=None):
    pose = dict(PJ.POSES[name])
    if face:
        pose["face"] = face
    img, _ = JP.render(pose)
    return JP.to_image(img, J.W, J.H)


def dressed(oid, option):
    return J.to_image(B.outfit(oid, option))


# ------------------------------------------------------------------ rooms
def kitchen_bg(stove_x=None):
    """kitchen with the range against the back wall; stove_x = the burner under her pot"""
    im = Image.new("RGBA", (180, 320), (248, 240, 220, 255)); d = ImageDraw.Draw(im)
    RP.walls(d, (168, 214, 196), (150, 198, 180), (196, 150, 104), (170, 124, 84))
    d.rectangle([118, 48, 172, 100], fill=(196, 226, 244), outline=(248, 240, 220), width=3)
    d.line([(145, 48), (145, 100)], fill=(248, 240, 220), width=2)
    for x in range(122, 172, 6):
        d.rectangle([x, 50, x + 3, 64], fill=(236, 120, 120))
    d.rectangle([110, 150, 180, 196], fill=(240, 232, 214), outline=INK); d.rectangle([110, 148, 180, 152], fill=(90, 180, 180))
    if stove_x is not None:
        top = 73 + PJ.STOVE_TOP - 1
        x0, x1 = stove_x - 24, stove_x + 24
        d.rectangle([x0, top, x1, 192], fill=(246, 244, 238), outline=INK)
        d.rectangle([x0, top - 2, x1, top + 3], fill=(214, 214, 208), outline=INK)
        d.rectangle([x0, top - 28, x1, top - 22], fill=(214, 214, 208), outline=INK)
        d.rectangle([x0 + 6, top + 10, x1 - 6, top + 40], outline=(170, 168, 160))
        for x in (x0 + 8, x0 + 19, x1 - 19, x1 - 8):
            d.ellipse([x - 2, top + 5, x + 1, top + 7], fill=(60, 60, 60))
    return im


def room(june, x=90, feet=226, stove_x=None, line=("", ""), title="Kitchen", talk=False):
    im = kitchen_bg(stove_x)
    im.alpha_composite(june, (int(x - J.W / 2), feet - 153))
    RP.chrome(im, title, *line)
    if talk:
        ImageDraw.Draw(im).rounded_rectangle([4, 290, 44, 314], 4, outline=(214, 72, 110), width=3)
    return im


STIR_X = {"A": 62, "B": 90}         # where she stands for each stove option (the stove follows)


def stove_room(option, frame=0, talk=False, line=("(humming to the", "radio...)")):
    june = spr(B.POSES[f"stir_{option}{frame + 1}"])
    x = STIR_X[option]
    sx = x - 42 + B.POT_X if option == "A" else x
    return room(june, x=x, stove_x=int(sx), line=line, talk=talk)


# ------------------------------------------------------------------ questions
def framed(im, k):
    c = PK.checker(im.width * k, im.height * k); c.alpha_composite(PK.up(im, k)); return c


def block(num, title, ia, ib, la, lb, rec, rooms, K=3):
    opt = [framed(ia, K), framed(ib, K)]
    w = max(sum(c.width for c in opt) + 20, 2 * 180 + 20)
    h_big = max(c.height for c in opt)
    out = Image.new("RGBA", (w, 34 + 18 + h_big + 30 + 320 + 10), PK.BG); d = ImageDraw.Draw(out)
    d.text((0, 0), f"{num}. {title}", font=PK.font(16), fill=PK.INK)
    d.text((0, 22), f"Recommended: {rec}", font=PK.font(11), fill=PK.OKC)
    x = 0
    for c, lab, letter in ((opt[0], la, "A"), (opt[1], lb, "B")):
        d.text((x, 40), lab, font=PK.font(11), fill=PK.INK if letter == rec else PK.SUB)
        out.alpha_composite(c, (x, 58))
        if letter == rec:
            d.rectangle([x - 3, 55, x + c.width + 2, 58 + c.height + 2], outline=PK.OKC, width=2)
        x += c.width + 20
    y = 58 + h_big + 10
    d.text((0, y), "at game size, in the kitchen (A, B)", font=PK.font(10), fill=PK.SUB)
    for i, r in enumerate(rooms):
        out.alpha_composite(r, (i * 200, y + 18))
    return out


def head_block(num, title, ia, ib, la, lb, rec, rooms):
    """like block, but the big views are 6x crops of her head and shoulders"""
    crop = (14, 4, 70, 64)
    return block(num, title, ia.crop(crop), ib.crop(crop), la, lb, rec, rooms, K=6)


def grid(blocks, per_row, gap=40):
    rows = [blocks[i:i + per_row] for i in range(0, len(blocks), per_row)]
    W = max(sum(b.width for b in r) + gap * (len(r) - 1) for r in rows)
    Hh = sum(max(b.height for b in r) for r in rows) + gap * (len(rows) - 1)
    out = Image.new("RGBA", (W, Hh), PK.BG); y = 0
    for r in rows:
        x = 0
        for b in r:
            out.alpha_composite(b, (x, y)); x += b.width + gap
        y += max(b.height for b in r) + gap
    return out


def page(title, sub, body, passed, footer):
    W = body.width + 60 + 230; Hh = 110 + body.height + 80
    out = Image.new("RGBA", (W, Hh), PK.BG); d = ImageDraw.Draw(out)
    d.text((30, 20), title, font=PK.font(26), fill=PK.INK)
    for i, t in enumerate(sub):
        d.text((30, 58 + 20 * i), t, font=PK.font(13), fill=PK.SUB)
    out.alpha_composite(body, (30, 110))
    out.alpha_composite(PK.lint_panel([], passed), (W - 215, 110))
    d.text((30, Hh - 40), footer, font=PK.font(14), fill=PK.INK)
    return out


def cells(items, K=3):
    """[(label, image)] side by side at K x, each with its label above"""
    out = []
    for t, im in items:
        c = Image.new("RGBA", (max(im.width * K, 200), im.height * K + 22), PK.BG)
        ImageDraw.Draw(c).text((0, 0), t, font=PK.font(11), fill=PK.INK)
        c.alpha_composite(framed(im, K), (0, 20)); out.append(c)
    return RP.hstack_imgs(out, 24)


def titled(t, sub, im):
    out = Image.new("RGBA", (max(im.width, 600), im.height + 46), PK.BG); d = ImageDraw.Draw(out)
    d.text((0, 0), t, font=PK.font(16), fill=PK.INK)
    d.text((0, 22), sub, font=PK.font(11), fill=PK.SUB)
    out.alpha_composite(im, (0, 46)); return out


def sheet_v2(passed):
    """your v1 notes: the seat question again (review thong), the arms-behind fix,
    and your outfit picks with their fixes"""
    st = lambda **k: spr(B.POSES["stand_A"], **k)
    q2 = block("2", "Her seat (shown in a review-only thong)", st(body="A", under="thong"), st(body="B", under="thong"),
               "A: soft, a quieter seat", "B: curvier, fuller, lower curve", "B",
               [room(st(body="A")), room(st(body="B"))])
    q2 = titled("", "The thong is only for judging her shape; in the game she keeps her briefs (rooms below).", q2)
    poses = titled("Approved: shoulders and both stove poses",
                   "Shoulders flow into the upper arms: now a rule for every back view.",
                   cells([("3A arms at her sides", spr(B.POSES["stand_A"])), ("3B hands clasped in front", spr(B.POSES["stand_B"])),
                          ("4A at the stove, beside the pot", spr(B.POSES["stir_A1"])), ("4B in front of the pot", spr(B.POSES["stir_B1"]))]))
    o = B.CHOSEN_OUTFITS
    outfits = titled("Your outfit picks (approved), with the new seat and shoulders",
                     "Unchanged except for what's under them: the round seat and the smoother shoulders.",
                     cells([("6A house dress", dressed("housedress", o["housedress"])), ("7A gingham", dressed("gingham", o["gingham"])),
                            ("8 navy", dressed("sunday_navy", o["sunday_navy"])), ("9 turquoise", dressed("sunday_turquoise", o["sunday_turquoise"])),
                            ("10 nightgown", dressed("nightgown", o["nightgown"])), ("11 nightshirt", dressed("nightshirt", o["nightshirt"]))]))
    top = RP.hstack_imgs([q2, poses], 50)
    body = Image.new("RGBA", (max(top.width, outfits.width), top.height + 40 + outfits.height), PK.BG)
    body.alpha_composite(top, (0, 0)); body.alpha_composite(outfits, (0, top.height + 40))
    return page("June: back views v6 (lock check)",
                ["Seat 2B approved. The nightshirt's back hem is now evenly shorter (no arch): a rounded shirttail with her",
                 "briefs peeking out under it. Everything here is what gets locked. Thong is for this review only."],
                body, passed, 'Reply "lock it" or any notes.')


# ------------------------------------------------------------------ GIFs
def up2(frames):
    return [f.resize((360, 640), Image.NEAREST) for f in frames]


def save(frames, path, ms=160):
    pal = [f.convert("RGB").convert("P", palette=Image.ADAPTIVE, colors=255) for f in frames]
    pal[0].save(path, save_all=True, append_images=pal[1:], duration=ms, loop=0, disposal=2)


def gif_walk_in():
    """arriving: she walks up into the room from the bottom of the screen, then turns straight round"""
    fr = []; feet = 330
    walk = [spr(B.POSES[f"walk_{i}"]) for i in (1, 2, 3, 4)]
    for i in range(26):
        feet -= 4
        fr.append(room(walk[i % 4], x=90, feet=feet, line=("", "")))
    st = spr(B.POSES["stand_B"])
    for _ in range(4):
        fr.append(room(st, x=90, feet=feet))
    for _ in range(10):
        fr.append(room(front("stand_B", "happy"), x=90, feet=feet, line=("There you are!", "")))
    return up2(fr)


def gif_stove():
    """stirring with her back to you; tap Talk and she turns straight round"""
    fr = []
    for i in range(12):
        fr.append(stove_room("A", (i // 2) % 2))
    x = STIR_X["A"]; sx = int(x - 42 + B.POT_X)
    for _ in range(3):
        fr.append(stove_room("A", 0, talk=True))
    for _ in range(12):
        fr.append(room(front("stand_B", "happy"), x=x, stove_x=sx, line=("You're home! Supper's", "almost ready, dear.")))
    return up2(fr)


def gif_stove_B():
    fr = []
    for i in range(12):
        fr.append(stove_room("B", (i // 2) % 2))
    return up2(fr)


if __name__ == "__main__":
    outdir = sys.argv[1]
    problems, passed = LB.run(verbose=False)
    assert not problems, problems
    # v1 sheets (with the glance) were made by the v1 script, kept in review/back_v1/
    sheet_v2(passed).save(os.path.join(outdir, "june_back_v6.png"))
    save(gif_walk_in(), os.path.join(outdir, "june_back_v6_walk_in.gif"))
    save(gif_stove(), os.path.join(outdir, "june_back_v6_stove_talk.gif"))
    print("saved")
