"""Review sheets for June's reaction poses (june_react.py, v1 7 Dec 2026).
  OUTDIR/june_react_v1.png    questions 1-7: A and B big (3x) + in the room at game size (2x)
  OUTDIR/june_undress_v1.png  question 8: the undress beats (off the shoulders, then A or B),
                              in the nightgown and a day dress, big + in the bedroom
Lints every sprite first (lint_react.py). Run from src/:
  PYTHONPATH=.:../../art-pipeline/tools:../../art-pipeline/src python3 review_react.py OUTDIR [--nolint]"""
import os, sys
from PIL import Image, ImageDraw
import packet as PK
import june_react as RX
import june_fit as F
import rooms as R
import lint_react as LR
from review_fit import label, vstack, hstack

K = 3
NOTES = {
    "Hug": ("arms up, reaching for you (tiptoe)", "hands on your chest (tiptoe)"),
    "Jump (butt slap, surprise)": ("both hands up, feet tucked", "hands fly back to her bottom, heel kicked up"),
    "Surprised": ("hands up by her face", "hand pressed to her chest"),
    "Pouty": ("arms crossed", "fists down, stamping a foot"),
    "Flowers": ("bouquet held to her chest", "smelling them"),
    "Chocolates": ("heart box held out", "hugging the box to her chest"),
    "Dancing": ("dance hold: hand on your shoulder, hand out", "twirling, arm up"),
    "Undress": ("dress held just above the middle of her bust", "lower, her arm across her chest"),
}


def big(oid, pn):
    img, cv = RX.fit(oid, pn)
    im = F.to_image(img, 84, 160)
    return im.resize((84 * K, 160 * K), Image.NEAREST), im


def in_room(view, spot, sprite, k=2):
    sc = R.scene(view, R.CHOSEN[R.VIEWS[view][1]], True)
    im = R.compose(sc, sc.spots[spot], sprite).crop((0, 22, R.W, R.BOT + 1))
    return im.resize((im.width * k, im.height * k), Image.NEAREST)


def question(i, q, oid="housedress"):
    cols = []
    for opt in ("A", "B"):
        pn = RX.REACT[q][opt]
        b, one = big(oid, pn)
        room = in_room("living_couch", "stand", one)
        cols.append(vstack([label(f"{i}{opt}: {NOTES[q][opt == 'B']}", 560, 13), hstack([b, room], gap=12)], gap=4))
    return vstack([label(f"{i}. {q}", 900, 16, PK.ACCENT if hasattr(PK, 'ACCENT') else None), hstack(cols, gap=40)], gap=4)


def undress_sheet():
    rows = []
    for oid, nm in (("nightgown", "Nightgown"), ("gingham", "Cherry gingham")):
        beats = []
        for pn, t in (("undress_1", "Beat 1: off the shoulders"), ("undress_A", "8A: then this"), ("undress_B", "8B: or this")):
            b, one = big(oid, pn)
            beats.append(vstack([label(t, 260, 13), b], gap=4))
        rooms = [vstack([label(f"{t} in the bedroom", 380, 12), in_room("bedroom_dresser", "stand", big(oid, pn)[1])], gap=4)
                 for pn, t in (("undress_A", "8A"), ("undress_B", "8B"))]
        rows.append(vstack([label(nm, 600, 15), hstack(beats + rooms, gap=14)], gap=4))
    head = label("8. Undress (planned partial reveal: never nipples; R-NONIP checks every outfit)", 1500, 15)
    return vstack([head] + rows, gap=14)


def main(outdir, lint=True):
    os.makedirs(outdir, exist_ok=True)
    if lint:
        problems, passed = LR.run(verbose=False)
        print("lint:", len(problems), "problem(s); passed", " ".join(passed))
        if problems:
            for p in problems:
                print("  ", *p)
            sys.exit(1)
    qs = [q for q in RX.REACT if q != "Undress"]
    sheet = vstack([label("June: reaction poses, review v1 (pick A or B for each; house dress shown, every outfit fits)", 1500, 18)] +
                   [question(i + 1, q) for i, q in enumerate(qs)], gap=22)
    bg = Image.new("RGBA", (sheet.width + 40, sheet.height + 40), PK.BG); bg.alpha_composite(sheet, (20, 20))
    bg.convert("RGB").save(os.path.join(outdir, "june_react_v1.png"))
    u = undress_sheet()
    bg = Image.new("RGBA", (u.width + 40, u.height + 40), PK.BG); bg.alpha_composite(u, (20, 20))
    bg.convert("RGB").save(os.path.join(outdir, "june_undress_v1.png"))


if __name__ == "__main__":
    main(sys.argv[1], lint="--nolint" not in sys.argv)
