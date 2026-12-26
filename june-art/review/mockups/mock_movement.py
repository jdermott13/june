"""MOCKUP GIFs (7 Dec 2026): how June gets around a front/back-only house.
Rough back view, placeholder rooms; not final art.
Run from june-art/src:  PYTHONPATH=. python3 ../review/mockups/mock_movement.py OUTDIR"""
import os, sys
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + "/../../src")
import june_pose as P
import poses_june as PJ
import review_poses as RP

K = 2
_cache = {}


STIR = {}


def stir_poses():
    """back view at the stove: pot on the burner beside her, spoon in her hand (mockup)"""
    if not STIR:
        for k, tgt in (("stir_1", (24.0, 77.0)), ("stir_2", (27.0, 79.0))):
            base = {"back": True, "behind": ("pot",), "grip": (-1,), "arm_layer": {-1: "mid"},
                    "props": PJ.props([
                        ("pot", "pot", lambda rig: PJ.union(PJ.ellipse(14.5, 79.5, 10, 2.4), PJ.box(4.5, 79.5, 24.5, 89.0))),
                        ("stew", "stew", lambda rig: PJ.ellipse(14.5, 79.6, 8.2, 1.5)),
                        ("spoon", "wood", lambda rig: PJ.grip(PJ.hand_at(rig, -1), (17.0, 80.0), back=2.5))])}
            STIR[k] = PJ.with_arms(base, {-1: (tgt, 0.6)})
    return STIR


def spr(name, **extra):
    key = (name, repr(sorted(extra.items())))
    if key not in _cache:
        pose = dict(stir_poses()[name] if name in stir_poses() else PJ.POSES[name], **extra)
        img, _ = P.render(pose, 84, 160)
        _cache[key] = P.to_image(img, 84, 160)
    return _cache[key]


def faded(im, a):
    im = im.copy(); al = im.getchannel("A").point(lambda v: int(v * a)); im.putalpha(al); return im


INK = RP.INK


def door(d, x0, x1, wall):
    d.rectangle([x0 - 4, 26, x1 + 4, 181], fill=(236, 230, 214), outline=INK)      # frame
    d.rectangle([x0, 30, x1, 181], fill=(70, 56, 50))                              # dark opening (hall beyond)
    d.rectangle([x0, 150, x1, 181], fill=(96, 76, 64))


def kitchen_bg(stove=True):
    im = Image.new("RGBA", (180, 320), (248, 240, 220, 255)); d = ImageDraw.Draw(im)
    RP.walls(d, (168, 214, 196), (150, 198, 180), (196, 150, 104), (170, 124, 84))
    door(d, 68, 110, None)
    d.rectangle([132, 48, 176, 100], fill=(196, 226, 244), outline=(248, 240, 220), width=3)
    d.rectangle([124, 140, 180, 182], fill=(240, 232, 214), outline=INK); d.rectangle([124, 138, 180, 142], fill=(90, 180, 180))
    if stove:                                     # range against the back wall, left
        d.rectangle([6, 140, 56, 182], fill=(246, 244, 238), outline=INK)
        d.rectangle([6, 136, 56, 141], fill=(214, 214, 208), outline=INK)
        d.rectangle([6, 112, 56, 118], fill=(214, 214, 208), outline=INK)
        for x in (14, 26, 38, 50):
            d.ellipse([x - 3, 137, x + 2, 139], fill=(60, 60, 60))
    return im


def living_bg():
    im = Image.new("RGBA", (180, 320), (248, 240, 220, 255)); d = ImageDraw.Draw(im)
    RP.walls(d, (236, 214, 176), (226, 200, 160), (150, 104, 76), (126, 84, 60))
    door(d, 44, 86, None)
    d.rectangle([132, 44, 172, 96], fill=(196, 226, 244), outline=(248, 240, 220), width=3)
    teal, dk = (98, 168, 164), (64, 124, 124)
    d.rounded_rectangle([96, 140, 176, 176], 6, fill=teal, outline=INK)
    d.rounded_rectangle([96, 168, 176, 190], 4, fill=teal, outline=INK)
    return im


def frame(bg, sprites, title, line1, line2, talk=False, caption=""):
    im = bg.copy()
    for s, (cx, feet) in sprites:
        im.alpha_composite(s, (int(cx - s.width / 2), int(feet - 153)))
    RP.chrome(im, title, line1, line2)
    d = ImageDraw.Draw(im)
    if talk:
        d.rounded_rectangle([4, 290, 44, 314], 4, outline=(214, 72, 110), width=3)
    big = im.resize((180 * K, 320 * K), Image.NEAREST)
    out = Image.new("RGBA", (180 * K, 320 * K + 30), (36, 34, 42, 255))
    out.alpha_composite(big, (0, 30))
    ImageDraw.Draw(out).text((8, 8), caption, font=RP.P.font(13), fill=(236, 228, 220))
    return out


def save(frames, path, ms=150):
    pal = [f.convert("RGB").convert("P", palette=Image.ADAPTIVE, colors=255) for f in frames]
    pal[0].save(path, save_all=True, append_images=pal[1:], duration=ms, loop=0, disposal=2)


WALK = ["walk_1", "walk_2", "walk_3", "walk_4"]


def in_room():
    """counter -> stove: front step with a small slide, then she turns to the stove and stirs"""
    bg = kitchen_bg(); fr = []
    cap = "1. Short move inside a room, then the stove"
    for _ in range(6):
        fr.append(frame(bg, [(spr("stand_B"), (140, 200))], "Kitchen", "Let me check", "the pot...", caption=cap))
    x = 140
    for i in range(24):
        x -= 3.9
        fr.append(frame(bg, [(spr(WALK[i % 4]), (x, 200))], "Kitchen", "Let me check", "the pot...", caption=cap))
    for i in range(16):
        fr.append(frame(bg, [(spr("stir_1" if i // 2 % 2 == 0 else "stir_2"), (46, 200))], "Kitchen", "Let me check", "the pot...", caption=cap))
    return fr


def at_stove():
    """back to you at the stove, stirring; tap Talk and she turns around"""
    bg = kitchen_bg(); fr = []
    cap = "2. At the stove, back to you"
    for i in range(16):
        fr.append(frame(bg, [(spr("stir_1" if i // 2 % 2 == 0 else "stir_2"), (46, 200))], "Kitchen", "(humming to the", "radio...)", caption=cap))
    for i in range(3):
        fr.append(frame(bg, [(spr("stir_1"), (46, 200))], "Kitchen", "(humming to the", "radio...)", talk=True, caption=cap))
    for i in range(14):
        fr.append(frame(bg, [(spr("stand_B", face="happy"), (54, 200))], "Kitchen", "Oh! You're home,", "darling!", caption=cap))
    return fr


def leave():
    """turns, walks away to the back-wall door, and is gone"""
    bg = kitchen_bg(); fr = []
    cap = "3. Leaving: away from you, out the door"
    for _ in range(6):
        fr.append(frame(bg, [(spr("stand_B"), (89, 226))], "Kitchen", "I'll go fold the", "laundry.", caption=cap))
    feet = 226
    for i in range(16):
        feet -= 2.7
        fr.append(frame(bg, [(spr(WALK[i % 4], back=True), (89, feet))], "Kitchen", "I'll go fold the", "laundry.", caption=cap))
    for a in (0.75, 0.5, 0.25):
        fr.append(frame(bg, [(faded(spr("stand_A", back=True), a), (89, feet))], "Kitchen", "I'll go fold the", "laundry.", caption=cap))
    for _ in range(8):
        fr.append(frame(bg, [], "Kitchen", "", "", caption=cap))
    return fr


def arrive():
    """appears in the doorway and walks toward you"""
    bg = living_bg(); fr = []
    cap = "4. Arriving: through the door, toward you"
    for _ in range(4):
        fr.append(frame(bg, [], "Living room", "", "", caption=cap))
    for a in (0.25, 0.5, 0.75):
        fr.append(frame(bg, [(faded(spr("stand_A"), a), (65, 182))], "Living room", "", "", caption=cap))
    feet = 182; x = 65
    for i in range(16):
        feet += 2.6; x += 0.6
        fr.append(frame(bg, [(spr(WALK[i % 4]), (x, feet))], "Living room", "", "", caption=cap))
    for _ in range(14):
        fr.append(frame(bg, [(spr("stand_B", face="happy"), (x, feet))], "Living room", "There you are!", "", caption=cap))
    return fr


if __name__ == "__main__":
    out = sys.argv[1]
    for name, fn in (("1_in_room", in_room), ("2_at_stove", at_stove), ("3_leave", leave), ("4_arrive", arrive)):
        save(fn(), os.path.join(out, f"june_mock_{name}.gif"))
        print("saved", name)
