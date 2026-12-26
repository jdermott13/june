"""Review sheets for June's outfits fitted to her poses (june_fit.py, v1 7 Dec 2026).
  OUTDIR/june_fit_v1_questions.png  the 3 real choices, A and B big + at game size
  OUTDIR/june_fit_v1_front.png      every outfit x every front pose (2x)
  OUTDIR/june_fit_v1_back.png       every outfit x every back pose (2x)
  OUTDIR/june_fit_v1_rooms.png      each outfit at game size in the mock rooms
  OUTDIR/june_fit_v1_walk.gif       walking toward you and away, all 6 outfits
Run from src/:  PYTHONPATH=. python3 review_fit.py OUTDIR [--nolint]"""
import os, sys
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__))
PIPE = os.environ.get("PIPELINE_ROOT", os.path.join(HERE, "..", "..", "art-pipeline"))
sys.path.insert(0, os.path.join(PIPE, "tools"))
import packet as PK
import june_front as J
import poses_june as PJ
import june_fit as F
import review_poses as RP
import review_back as RB

LABEL = {"housedress": "House dress", "gingham": "Cherry gingham", "sunday_navy": "Sunday navy",
         "sunday_turquoise": "Sunday turquoise", "nightgown": "Nightgown", "nightshirt": "Nightshirt"}
PLABEL = {"stand_B": "Standing", "stand_A": "Standing 2", "walk_1": "Walk 1", "walk_2": "Walk 2", "walk_3": "Walk 3",
          "walk_4": "Walk 4", "cook_A": "Stove", "cook_B": "Bowl", "sit_A": "Sitting", "sit_B": "Legs crossed",
          "sew_A": "Hoop", "sew_B": "Knitting", "kiss_A": "Kiss", "model_A": "Model", "model_B": "Hands on hips",
          "bed_B": "In bed", "sleep_A": "Asleep", "sleep_B": "Snuggled in",
          "stir_A1": "Stove A 1", "stir_A2": "Stove A 2", "stir_B1": "Stove B 1", "stir_B2": "Stove B 2"}
_cache = {}


def sprite(oid, pn, view="front", **picks):
    key = (oid, pn, view, tuple(sorted(picks.items())))
    if key not in _cache:
        img, cv = F.fit(oid, pn, view, **picks)
        w, h = PJ.size_turned(pn) if view == "front" else (J.W, J.H)
        _cache[key] = F.to_image(img, w, h)
    return _cache[key]


def room(oid, pn, view="front", **picks):
    im = sprite(oid, pn, view, **picks)
    if view == "back":
        if pn.startswith("stir"):
            opt = pn[5]
            x = RB.STIR_X[opt]
            sx = x - 42 + RB.B.POT_X if opt == "A" else x
            return RB.room(im, x=x, stove_x=int(sx), line=("(humming to the", "radio...)"))
        return RB.room(im, line=("Coming, dear!", ""))
    return RP.room_for(pn, im)


def label(t, w, size=11, ink=None):
    c = Image.new("RGBA", (w, 18), PK.BG)
    ImageDraw.Draw(c).text((0, 2), t, font=PK.font(size), fill=ink or PK.INK)
    return c


def vstack(ims, gap=6):
    W = max(i.width for i in ims); H = sum(i.height for i in ims) + gap * (len(ims) - 1)
    out = Image.new("RGBA", (W, H), PK.BG); y = 0
    for i in ims:
        out.alpha_composite(i, (0, y)); y += i.height + gap
    return out


def hstack(ims, gap=10):
    W = sum(i.width for i in ims) + gap * (len(ims) - 1); H = max(i.height for i in ims)
    out = Image.new("RGBA", (W, H), PK.BG); x = 0
    for i in ims:
        out.alpha_composite(i, (x, 0)); x += i.width + gap
    return out


def matrix(view, K=2):
    poses = F.FRONT_POSES if view == "front" else F.BACK_POSES
    head = [label("", 130)]
    for pn in poses:
        w, h = PJ.size_turned(pn) if view == "front" else (J.W, J.H)
        head.append(label(PLABEL.get(pn, pn), w * K))
    rows = [hstack(head)]
    for oid in F.OUTFIT_IDS:
        cells = [label(LABEL[oid], 130, 13)]
        for pn in poses:
            w, h = PJ.size_turned(pn) if view == "front" else (J.W, J.H)
            if pn in F.poses_for(oid, view):
                im = sprite(oid, pn, view)
                c = Image.new("RGBA", (w * K, J.H * K), PK.BG)
                fr = RB.framed(im, K)
                c.alpha_composite(fr, (0, J.H * K - fr.height))
            else:
                c = Image.new("RGBA", (w * K, J.H * K), PK.BG)
                ImageDraw.Draw(c).text((6, J.H * K // 2), "(nightwear only)", font=PK.font(10), fill=PK.SUB)
            cells.append(c)
        rows.append(hstack(cells))
    return vstack(rows, 14)


def block(*a, where="in a mock room", **k):
    out = RB.block(*a, **k)
    d = ImageDraw.Draw(out)
    h_big = max(a[2].height, a[3].height) * k.get("K", 3)
    y = 58 + h_big + 10
    d.rectangle([0, y, 400, y + 14], fill=PK.BG)
    d.text((0, y), f"at game size, {where} (A, B)", font=PK.font(10), fill=PK.SUB)
    return out


def questions():
    q1 = block("1", F.OPTIONS["sit"]["label"],
                  hstack([sprite(o, "sit_A", sit="A") for o in ("housedress", "sunday_navy")], 6),
                  hstack([sprite(o, "sit_A", sit="B") for o in ("housedress", "sunday_navy")], 6),
                  "A: " + F.OPTIONS["sit"]["A"], "B: " + F.OPTIONS["sit"]["B"], "A",
                  [room("housedress", "sit_A", sit="A"), room("housedress", "sit_A", sit="B")], where="on the couch")
    q2 = block("2", F.OPTIONS["apron"]["label"],
                  hstack([sprite(o, "cook_B", apron="A") for o in ("gingham", "sunday_turquoise")], 6),
                  hstack([sprite(o, "cook_B", apron="B") for o in ("gingham", "sunday_turquoise")], 6),
                  "A: " + F.OPTIONS["apron"]["A"], "B: " + F.OPTIONS["apron"]["B"], "A",
                  [room("gingham", "stir_A1", "back", apron="A"), room("gingham", "stir_A1", "back", apron="B")], where="at the stove")
    q3 = block("3", "Snuggled-in sleep in nightwear",
                  sprite("nightgown", "sleep_B", covers="A"), sprite("nightgown", "sleep_B", covers="B"),
                  "A: locked pose, covers to her shoulder", "B: covers a little lower, neckline shows", "B",
                  [room("nightgown", "sleep_B", covers="A"), room("nightgown", "sleep_B", covers="B")], where="in bed")
    return RB.grid([q1, q2, q3], 3)


def rooms_sheet():
    day = [("cook_B", "front"), ("sit_B", "front"), ("sew_A", "front"), ("model_B", "front"), ("stir_A1", "back")]
    night = [("cook_B", "front"), ("sit_A", "front"), ("bed_B", "front"), ("sleep_A", "front"), ("walk_2", "back")]
    rows = []
    for oid in F.OUTFIT_IDS:
        sel = night if oid in F.NIGHTWEAR else day
        rows.append(vstack([label(LABEL[oid], 200, 13), hstack([room(oid, pn, v) for pn, v in sel], 12)], 2))
    return vstack(rows, 16)


def walk_gif(path):
    frames = []
    for i in range(16):
        im = Image.new("RGBA", (6 * 92 * 2, J.H * 2 * 2 + 10), PK.BG)
        for k, oid in enumerate(F.OUTFIT_IDS):
            f = sprite(oid, f"walk_{i % 4 + 1}")
            b = sprite(oid, f"walk_{i % 4 + 1}", "back")
            im.alpha_composite(PK.up(f, 2), (k * 92 * 2, 0))
            im.alpha_composite(PK.up(b, 2), (k * 92 * 2, J.H * 2 + 10))
        frames.append(im.convert("RGB"))
    frames[0].save(path, save_all=True, append_images=frames[1:], duration=160, loop=0)


def main(outdir, lint=True, passed=()):
    os.makedirs(outdir, exist_ok=True)
    passed = list(passed)
    if lint:
        import lint_fit as LF
        problems, passed = LF.run(verbose=False)
        if problems:
            print(problems)
            raise SystemExit("lint failed")
    q = questions()
    RB.page("June: outfits on her poses, v1",
            ["Every locked outfit fitted to every locked pose (front and back). Three real choices below;",
             "everything else follows your rules (sheets: _front, _back, _rooms; walking: _walk.gif)."],
            q, passed, "Reply with your picks (e.g. 1A 2A 3B), or notes on any outfit/pose.").save(f"{outdir}/june_fit_v1_questions.png")
    RB.page("June: every outfit, every front pose", ["Bed and sleep are nightwear only. Gloves come off for chores."],
            matrix("front"), passed, "").save(f"{outdir}/june_fit_v1_front.png")
    RB.page("June: every outfit from behind", ["Walking away and at the stove (an apron goes on over her day dresses)."],
            matrix("back"), passed, "").save(f"{outdir}/june_fit_v1_back.png")
    RB.page("June: outfits at game size", ["How each outfit looks in the mock rooms (180 x 320, the phone screen)."],
            rooms_sheet(), passed, "").save(f"{outdir}/june_fit_v1_rooms.png")
    walk_gif(f"{outdir}/june_fit_v1_walk.gif")


if __name__ == "__main__":
    pa = [a.split("=", 1)[1].split(",") for a in sys.argv if a.startswith("--passed=")]
    if pa:                                   # checks already run (lint_fit.py in parallel per outfit)
        main(sys.argv[1], lint=False, passed=pa[0])
    else:
        main(sys.argv[1] if len(sys.argv) > 1 else "/tmp/fit_review", lint="--nolint" not in sys.argv)
