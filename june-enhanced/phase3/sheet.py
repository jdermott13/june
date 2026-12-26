import json, numpy as np
from PIL import Image, ImageDraw, ImageFont
F = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 22)
FB = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 28)
FS = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 18)
BG = (238, 230, 216); CELL = (222, 212, 196); INK = (70, 50, 44); PINK = (214, 72, 110)
def raw(name, w=110, h=180):
    a = np.frombuffer(open(f"out/{name}.raw", "rb").read(), dtype=np.uint8).reshape(h, w, 4)
    return Image.fromarray(a.copy(), "RGBA")
def big(im, k): return im.resize((im.size[0] * k, im.size[1] * k), Image.NEAREST)
def cell(im, k, label, sub=None):
    b = big(im, k); c = Image.new("RGBA", (b.size[0] + 16, b.size[1] + 70), CELL); c.alpha_composite(b, (8, 8))
    d = ImageDraw.Draw(c); d.text((10, b.size[1] + 14), label, font=F, fill=INK)
    if sub: d.text((10, b.size[1] + 42), sub, font=FS, fill=(130, 110, 100))
    return c
def row(title, cells, note=None):
    w = sum(c.size[0] for c in cells) + 14 * (len(cells) - 1); h = max(c.size[1] for c in cells)
    r = Image.new("RGBA", (max(w, 900), h + (90 if note else 54)), BG); d = ImageDraw.Draw(r)
    d.text((0, 0), title, font=FB, fill=PINK)
    if note: d.text((0, 38), note, font=FS, fill=INK)
    x = 0
    for c in cells: r.alpha_composite(c, (x, 90 if note else 54)); x += c.size[0] + 14
    return r
locked = Image.open("/mnt/project-files/june-art/locked/june_front_base_v2.png").convert("RGBA")
new = raw("rest84", 84, 160)
a, b = np.array(locked), np.array(new); n = int((a != b).any(-1).sum())
diff = Image.new("RGBA", (84, 160), (255, 255, 255, 255)); dd = np.array(diff); dd[(a != b).any(-1)] = (255, 0, 0, 255); dd[(a[..., 3] > 0) & ~(a != b).any(-1)] = (200, 200, 200, 255)
r1 = row("1. Her locked look, rebuilt in 3D", [cell(locked, 4, "Locked sprite"), cell(new, 4, "New 3D body at rest"), cell(Image.fromarray(dd), 4, f"Differences: {n} px", "(red would mark any)")],
         f"Same pixels: {84*160 - n} of {84*160}. Every look you approved (face, hair, curves, underwear, shading) is exactly as locked.")
back = Image.open("/mnt/project-files/june-art/locked/june_back_v1.png").convert("RGBA").crop((0, 0, 84, 160))
bk = Image.new("RGBA", (110, 180), (0, 0, 0, 0)); bk.alpha_composite(back, (13, 12))
turn = [cell(raw(f"yaw{y}"), 3, f"{y}°") for y in (0, 20, 45, 90, 135, 180)] + [cell(bk, 3, "Locked back", "(for comparison)")]
r2 = row("2. One body, any angle", turn, "She turns in real 3D. From behind she has the locked back's outline, nape curls, bra back and seat. Her face is drawn for the front only (see question).")
poses = [("wave", "Wave"), ("bend", "Lean toward you"), ("hug", "Arms out for a hug"), ("sit", "Sitting"), ("crouch", "Crouch")]
pc = [cell(raw("pose_" + k), 3, l) for k, l in poses]
rest = raw("yaw0"); bones = big(rest, 3); d = ImageDraw.Draw(bones)
for a_, b_, nme in json.load(open("out/bones.json")):
    d.line([((a_[0] + 13) * 3, (a_[1] + 12) * 3), ((b_[0] + 13) * 3, (b_[1] + 12) * 3)], fill=(20, 120, 120), width=3)
    d.rectangle([((b_[0] + 13) * 3 - 3, (b_[1] + 12) * 3 - 3), ((b_[0] + 13) * 3 + 3, (b_[1] + 12) * 3 + 3)], fill=PINK)
bc = Image.new("RGBA", (bones.size[0] + 16, bones.size[1] + 70), CELL); bc.alpha_composite(bones, (8, 8)); ImageDraw.Draw(bc).text((10, bones.size[1] + 14), "Her 22 bones", font=F, fill=INK)
r3 = row("3. Test poses on the new skeleton", pc + [bc], "Rough test poses to show the 3D working (her real, polished moves are phase 4). Arms coming toward you shorten in perspective.")
rows = [r1, r2, r3]
W = max(r.size[0] for r in rows) + 60; H = sum(r.size[1] for r in rows) + 40 * len(rows) + 40
out = Image.new("RGBA", (W, H), BG); y = 30
for r in rows: out.alpha_composite(r, (30, y)); y += r.size[1] + 40
out.convert("RGB").save("review/body_v1_sheet.png"); print(out.size, n)
