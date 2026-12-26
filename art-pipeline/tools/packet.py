"""Review packets: one image per review with everything needed to answer in
one message.

Per asset row:  8x view | 1x / 2x (and mirrored for side views) | on five biome
backgrounds at game scale (32px tiles) | diff against the previous version
(changed pixels boxed in magenta) | linter checklist.
Then numbered questions, each with lettered variants, so the reply can be
"1B, 2A, 3: <note>".
"""
import random
from PIL import Image, ImageDraw, ImageFont

BG = (36, 34, 42, 255)
INK = (236, 228, 220)
SUB = (160, 152, 160)
OKC = (120, 200, 130)
BADC = (235, 100, 100)
MAG = (255, 0, 220, 255)
TILE = 32

def font(sz):
    for f in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",):
        try:
            return ImageFont.truetype(f, sz)
        except OSError:
            pass
    return ImageFont.load_default(sz)

def up(im, k):
    return im.resize((im.width * k, im.height * k), Image.NEAREST)

def checker(w, h, k=8):
    im = Image.new("RGBA", (w, h), (70, 70, 76, 255))
    d = ImageDraw.Draw(im)
    for y in range(0, h, k):
        for x in range(0, w, k):
            if (x // k + y // k) % 2:
                d.rectangle([x, y, x + k - 1, y + k - 1], fill=(82, 82, 88, 255))
    return im

# ------------------------------------------------------------------ biomes
BIOMES = {
    "Forest":  dict(sky=[(150, 196, 214), (190, 222, 222)], far=(88, 140, 104), ground=(70, 112, 52), top=(112, 168, 64), dirt=(92, 66, 46)),
    "Tundra":  dict(sky=[(196, 214, 236), (232, 240, 248)], far=(214, 226, 240), ground=(226, 236, 246), top=(255, 255, 255), dirt=(150, 170, 200)),
    "Crater":  dict(sky=[(236, 196, 140), (248, 222, 170)], far=(214, 160, 100), ground=(222, 178, 112), top=(240, 204, 140), dirt=(178, 128, 78)),
    "Cave":    dict(sky=[(22, 20, 30), (34, 30, 44)], far=(48, 42, 60), ground=(58, 52, 72), top=(84, 76, 104), dirt=(40, 36, 52)),
    "Volcano": dict(sky=[(60, 24, 28), (110, 40, 30)], far=(80, 32, 32), ground=(52, 36, 40), top=(240, 110, 40), dirt=(36, 24, 28)),
}

def biome(kind, w=96, h=112):
    """Placeholder backdrop at game scale: sky, far shapes, one row of 32px tiles."""
    P = BIOMES[kind]; r = random.Random(kind)
    im = Image.new("RGBA", (w, h)); d = ImageDraw.Draw(im)
    for y in range(h):
        t = y / h
        d.line([(0, y), (w, y)], fill=tuple(int(a + (b - a) * t) for a, b in zip(*P["sky"])))
    x = 0
    while x < w:
        bw = r.randint(14, 26); bh = r.randint(18, 44)
        d.rectangle([x, h - TILE - bh, x + bw, h - TILE], fill=P["far"]); x += bw - 3
    d.rectangle([0, h - TILE, w, h], fill=P["ground"]); d.rectangle([0, h - TILE, w, h - TILE + 2], fill=P["top"])
    for gx in range(0, w, TILE):
        d.line([(gx, h - TILE + 3), (gx, h)], fill=P["dirt"])
    return im

def on_biomes(sprite, k=2):
    """Sprite standing on each biome's ground, scaled k."""
    tiles = []
    for kind in BIOMES:
        b = biome(kind)
        b.alpha_composite(sprite, ((b.width - sprite.width) // 2, b.height - TILE - sprite.height + 1))
        tiles.append((kind, up(b, k)))
    w = sum(t.width for _, t in tiles) + 8 * (len(tiles) - 1)
    out = Image.new("RGBA", (w, tiles[0][1].height + 20), BG); d = ImageDraw.Draw(out)
    x = 0
    for kind, t in tiles:
        out.alpha_composite(t, (x, 0)); d.text((x + 2, t.height + 3), kind, font=font(12), fill=SUB); x += t.width + 8
    return out

# ------------------------------------------------------------------ diff
def diff(cur, prev, k=6):
    """Current image at k, changed pixels boxed in magenta. Returns (image, count)."""
    a, b = cur.convert("RGBA"), prev.convert("RGBA")
    W, H = max(a.width, b.width), max(a.height, b.height)
    changed = [(x, y) for y in range(H) for x in range(W)
               if (a.getpixel((x, y)) if x < a.width and y < a.height else None)
               != (b.getpixel((x, y)) if x < b.width and y < b.height else None)]
    im = checker(W * k, H * k); im.alpha_composite(up(a, k))
    d = ImageDraw.Draw(im)
    for x, y in changed:
        d.rectangle([x * k, y * k, x * k + k - 1, y * k + k - 1], outline=MAG, width=2)
    return im, len(changed)

# ------------------------------------------------------------------ animation
def strip(frames, k=4, onion=True):
    """Frames side by side; each frame shows the previous one ghosted behind it."""
    w, h = frames[0].size
    out = Image.new("RGBA", (len(frames) * (w * k + 6), h * k + 16), BG)
    d = ImageDraw.Draw(out)
    for i, f in enumerate(frames):
        cell = checker(w * k, h * k)
        if onion and i:
            g = up(frames[i - 1], k).copy(); g.putalpha(g.getchannel("A").point(lambda v: v * 0.3))
            cell.alpha_composite(g)
        cell.alpha_composite(up(f, k))
        out.alpha_composite(cell, (i * (w * k + 6), 0))
        d.text((i * (w * k + 6) + 2, h * k + 2), str(i + 1), font=font(11), fill=SUB)
    return out

# ------------------------------------------------------------------ assembly
def lint_panel(issues, passed, width=300):
    rows = [(f"ok   {r}", OKC) for r in sorted(set(passed))]
    rows += [(f"FAIL {i.rule}: {i.message}", BADC) for i in issues]
    out = Image.new("RGBA", (width, 18 * len(rows) + 30), BG); d = ImageDraw.Draw(out)
    d.text((0, 0), "LINTER", font=font(14), fill=INK)
    for n, (t, c) in enumerate(rows):
        d.text((0, 24 + n * 18), t[:44], font=font(12), fill=c)
    return out

def asset_row(item):
    """item: name, image (1x RGBA), mirror (bool), prev (1x or None), issues, passed."""
    img = item["image"]
    blocks = []
    big = checker(img.width * 8, img.height * 8); big.alpha_composite(up(img, 8)); blocks.append(("8x", big))
    sm = Image.new("RGBA", (img.width * 2 + img.width + 20 + (img.width * 2 + 10 if item.get("mirror") else 0), img.height * 2), BG)
    sm.alpha_composite(img, (0, 0)); sm.alpha_composite(up(img, 2), (img.width + 10, 0))
    if item.get("mirror"):
        sm.alpha_composite(up(img.transpose(Image.FLIP_LEFT_RIGHT), 2), (img.width * 3 + 20, 0))
    blocks.append(("1x / 2x" + (" / mirrored" if item.get("mirror") else ""), sm))
    if item.get("prev") is not None:
        dimg, n = diff(img, item["prev"])
        blocks.append((f"changes vs last version: {n} px" if n else "no changes vs last version", dimg))
    right = [("in game (32px tiles, shown 2x)", on_biomes(img)),
             ("", lint_panel(item.get("issues", []), item.get("passed", [])))]
    lw = sum(b.width for _, b in blocks) + 24 * len(blocks)
    rw = max(b.width for _, b in right)
    h = max(max(b.height for _, b in blocks), sum(b.height + 26 for _, b in right)) + 40
    out = Image.new("RGBA", (lw + rw + 20, h), BG); d = ImageDraw.Draw(out)
    d.text((0, 0), item["name"], font=font(18), fill=INK)
    x = 0
    for label, b in blocks:
        d.text((x, 24), label, font=font(12), fill=SUB); out.alpha_composite(b, (x, 42)); x += b.width + 24
    y = 24
    for label, b in right:
        if label:
            d.text((x, y), label, font=font(12), fill=SUB)
        out.alpha_composite(b, (x, y + 18)); y += b.height + 26
    return out

def question_row(n, q):
    """q: {'text': str, 'variants': [(label, image)], 'k': scale}"""
    k = q.get("k", 4)
    cells = []
    for i, (label, im) in enumerate(q["variants"]):
        c = checker(im.width * k, im.height * k); c.alpha_composite(up(im, k))
        cells.append((f"{n}{chr(65 + i)}  {label}", c))
    w = sum(c.width + 20 for _, c in cells); h = max(c.height for _, c in cells) + 70
    out = Image.new("RGBA", (max(w, 600), h), BG); d = ImageDraw.Draw(out)
    d.text((0, 0), f"Q{n}. {q['text']}", font=font(16), fill=INK)
    x = 0
    for label, c in cells:
        d.text((x, 28), label, font=font(13), fill=SUB); out.alpha_composite(c, (x, 48)); x += c.width + 20
    return out

def make_packet(title, items, questions=(), notes=(), out_path="packet.png"):
    rows = [asset_row(it) for it in items] + [question_row(i + 1, q) for i, q in enumerate(questions)]
    head_h = 70 + 20 * len(notes)
    W = max(r.width for r in rows) + 60
    H = head_h + sum(r.height + 30 for r in rows) + 40
    sheet = Image.new("RGBA", (W, H), BG); d = ImageDraw.Draw(sheet)
    d.text((30, 20), title, font=font(26), fill=INK)
    for i, t in enumerate(notes):
        d.text((30, 58 + i * 20), t, font=font(14), fill=SUB)
    y = head_h + 10
    for r in rows:
        sheet.alpha_composite(r, (30, y)); y += r.height + 30
    if questions:
        d.text((30, y), 'Reply with e.g. "1B, 2A" plus any notes.', font=font(15), fill=INK)
    sheet.convert("RGB").save(out_path)
    return out_path

# ------------------------------------------------------------------ animation packets
def save_gif(frames, path, fps, k=4, ground_y=None, bg=(64, 66, 74)):
    """Animated GIF at k scale on a flat background, with an optional floor line."""
    out = []
    for f in frames:
        c = Image.new("RGBA", f.size, bg + (255,))
        if ground_y is not None:
            ImageDraw.Draw(c).line([(0, ground_y + 1), (f.width, ground_y + 1)], fill=(90, 200, 90, 255))
        c.alpha_composite(f)
        out.append(up(c, k).convert("P", palette=Image.ADAPTIVE, colors=255))
    out[0].save(path, save_all=True, append_images=out[1:], duration=int(1000 / fps), loop=0, disposal=2)
    return path

def anim_row(name, frames, fps, issues_by_frame=(), loop=True, k=3):
    """Strip with onion skin, plus fps/loop info and per-frame lint status."""
    s = strip(frames, k=k, onion=True)
    bad = [f"frame {i}: {', '.join(sorted({x.rule for x in iss}))}" for i, iss in issues_by_frame if iss]
    info = f"{len(frames)} frames @ {fps} fps, {'loops' if loop else 'plays once'}"
    out = Image.new("RGBA", (max(s.width, 600), s.height + 48), BG); d = ImageDraw.Draw(out)
    d.text((0, 0), name, font=font(18), fill=INK)
    d.text((0, 24), info + ("   lint: all frames pass" if not bad else "   lint: " + "; ".join(bad))[:150],
           font=font(12), fill=OKC if not bad else BADC)
    out.alpha_composite(s, (0, 44))
    return out

def make_anim_packet(title, rows, questions=(), notes=(), out_path="packet_anim.png"):
    rows = list(rows) + [question_row(i + 1, q) for i, q in enumerate(questions)]
    head_h = 70 + 20 * len(notes)
    W = max(r.width for r in rows) + 60
    H = head_h + sum(r.height + 26 for r in rows) + 40
    sheet = Image.new("RGBA", (W, H), BG); d = ImageDraw.Draw(sheet)
    d.text((30, 20), title, font=font(26), fill=INK)
    for i, t in enumerate(notes):
        d.text((30, 58 + i * 20), t, font=font(14), fill=SUB)
    y = head_h + 10
    for r in rows:
        sheet.alpha_composite(r, (30, y)); y += r.height + 26
    if questions:
        d.text((30, y), 'Reply with e.g. "1B, 2A" plus any notes.', font=font(15), fill=INK)
    sheet.convert("RGB").save(out_path)
    return out_path
