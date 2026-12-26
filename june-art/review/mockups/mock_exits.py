"""MOCKUP (7 Dec 2026): rooms with no back-wall doors (she uses the open front of the
dollhouse) vs. that plus a slim open arch. Run from june-art/src:
PYTHONPATH=. python3 ../review/mockups/mock_exits.py OUT.png"""
import os, sys
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mock_movement as M
RP, P = M.RP, M.RP.P
INK = RP.INK


def kitchen_clean():
    im = Image.new("RGBA", (180, 320), (248, 240, 220, 255)); d = ImageDraw.Draw(im)
    RP.walls(d, (168, 214, 196), (150, 198, 180), (196, 150, 104), (170, 124, 84))
    d.rectangle([92, 48, 148, 100], fill=(196, 226, 244), outline=(248, 240, 220), width=3)    # window over the sink
    d.line([(120, 48), (120, 100)], fill=(248, 240, 220), width=2)
    for x in range(96, 148, 6):                                                                 # cafe curtain
        d.rectangle([x, 50, x + 3, 64], fill=(236, 120, 120))
    d.rectangle([60, 140, 180, 182], fill=(240, 232, 214), outline=INK); d.rectangle([60, 138, 180, 142], fill=(90, 180, 180))
    d.rectangle([60, 30, 180, 52], fill=(240, 232, 214), outline=INK)                          # wall cabinets
    for x in (60, 100, 140):
        d.rectangle([x, 30, x + 40, 52], outline=INK)
    d.rectangle([6, 140, 56, 182], fill=(246, 244, 238), outline=INK)                          # range
    d.rectangle([6, 136, 56, 141], fill=(214, 214, 208), outline=INK)
    d.rectangle([6, 112, 56, 118], fill=(214, 214, 208), outline=INK)
    for x in (14, 26, 38, 50):
        d.ellipse([x - 3, 137, x + 2, 139], fill=(60, 60, 60))
    d.rectangle([150, 86, 172, 108], fill=(255, 255, 255), outline=INK); d.ellipse([157, 90, 165, 98], outline=INK)  # clock
    return im


def living_arch():
    im = Image.new("RGBA", (180, 320), (248, 240, 220, 255)); d = ImageDraw.Draw(im)
    RP.walls(d, (236, 214, 176), (226, 200, 160), (150, 104, 76), (126, 84, 60))
    # slim open arch in the left corner, a glimpse of the front hall (door, coat hook) beyond
    d.rectangle([0, 46, 30, 181], fill=(210, 190, 160))
    d.rectangle([4, 70, 26, 181], fill=(150, 92, 70), outline=INK)                              # the front door beyond
    d.ellipse([20, 124, 23, 127], fill=(230, 200, 90))
    d.rectangle([0, 150, 30, 181], fill=(176, 130, 96))
    d.pieslice([0, 34, 30, 62], 180, 360, fill=(210, 190, 160))
    d.arc([0, 34, 30, 62], 180, 360, fill=INK, width=2)
    d.line([(31, 48), (31, 181)], fill=INK, width=2)
    d.rectangle([44, 52, 84, 100], fill=(196, 226, 244), outline=(248, 240, 220), width=3)    # window
    d.rectangle([132, 40, 166, 84], fill=(214, 182, 120), outline=INK)                          # framed picture
    d.rectangle([137, 45, 161, 79], fill=(120, 160, 130))
    teal, dk = (98, 168, 164), (64, 124, 124)
    d.rounded_rectangle([86, 140, 176, 176], 6, fill=teal, outline=INK)
    d.rounded_rectangle([86, 168, 176, 192], 4, fill=teal, outline=INK)
    d.rectangle([150, 104, 168, 140], fill=(130, 84, 52), outline=INK)                          # radio cabinet
    d.ellipse([153, 110, 165, 122], fill=(214, 182, 120))
    return im


def arrow(d, x, y0, y1, label):
    d.line([(x, y0), (x, y1)], fill=(214, 72, 110), width=3)
    tip = 6 if y1 > y0 else -6
    d.polygon([(x - 6, y1 - tip), (x + 6, y1 - tip), (x, y1)], fill=(214, 72, 110))
    d.text((x + 10, (y0 + y1) // 2 - 8), label, font=P.font(13), fill=(214, 72, 110))


def screen(bg, sprites, title, l1, l2, caption, arrows=()):
    f = M.frame(bg, sprites, title, l1, l2, caption=caption)
    d = ImageDraw.Draw(f)
    for a in arrows:
        arrow(d, *a)
    return f


if __name__ == "__main__":
    k = kitchen_clean(); lv = living_arch()
    s1 = screen(k, [(M.spr("walk_2"), (96, 252))], "Kitchen", "I'll go fold the", "laundry.",
                "A. Leaving: walks toward you", [(300, 380, 560, "out")])
    s2 = screen(k, [(M.spr("walk_3", back=True), (96, 214))], "Kitchen", "", "",
                "A. Arriving: walks in from your side", [(300, 560, 400, "in")])
    s3 = screen(k, [(M.spr("stir_1"), (46, 200))], "Kitchen", "(humming...)", "",
                "A. The back wall stays free", [])
    s4 = screen(lv, [(M.spr("walk_4", back=True), (72, 200))], "Living room", "Someone's at", "the door!",
                "B. Plus a slim arch (front door)", [])
    W = 4 * 360 + 3 * 24 + 60; H = 640 + 30 + 140
    out = Image.new("RGBA", (W, H), (36, 34, 42, 255)); d = ImageDraw.Draw(out)
    d.text((30, 16), "Getting around without doors in the back wall (mockup)", font=P.font(24), fill=(236, 228, 220))
    d.text((30, 52), "A: rooms are open on your side like a dollhouse. She leaves by walking toward you and off the bottom,",
           font=P.font(13), fill=(160, 152, 160))
    d.text((30, 72), "and arrives from there. B adds one slim open arch only where a real door belongs (front door, hallway).",
           font=P.font(13), fill=(160, 152, 160))
    x = 30
    for s in (s1, s2, s3, s4):
        out.alpha_composite(s, (x, 110)); x += 360 + 24
    out.save(sys.argv[1])
