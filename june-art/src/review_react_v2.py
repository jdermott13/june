"""Review v2 for June's reaction poses (8 Dec 2026): the three things the person asked to change.
  OUTDIR/june_react_v2.png   3A redone (elbows down, hands to her mouth); flowers A + B in four kinds;
                             the solo dance (swing step A / A2 + twirl B)
  OUTDIR/june_dance_v2.gif   the solo dance as the game plays it, in the living room (game size, 2x)
Run from src/ (lint with lint_react.py first):
  PYTHONPATH=.:../../art-pipeline/tools:../../art-pipeline/src python3 review_react_v2.py OUTDIR"""
import os, sys
from PIL import Image
import packet as PK
import june_react as RX
from review_fit import label, vstack, hstack
from review_react import big, in_room


def col(oid, pn, text, w=260):
    return vstack([label(text, w, 13), big(oid, pn)[0]], gap=4)


def main(outdir):
    os.makedirs(outdir, exist_ok=True)
    r3 = hstack([col("housedress", "gasp_A", "3A v2: hands to her mouth"), col("gingham", "gasp_A", "in the gingham"),
                 col("nightgown", "gasp_A", "in the nightgown"),
                 vstack([label("in the living room", 380, 12), in_room("living_couch", "stand", big("housedress", "gasp_A")[1])], gap=4)], gap=14)
    fl = hstack([col("housedress", f"flowers_{o}_{k}", f"{o}: {k}", 200) for k in RX.FLOWERS for o in "AB"], gap=6)
    dn = hstack([col("housedress", "dance_A", "A: swing step"), col("housedress", "dance_A2", "A: and back"),
                 col("housedress", "dance_B", "B: the twirl"), col("sunday_turquoise", "dance_A", "in her Sunday dress")], gap=14)
    sheet = vstack([label("June: reaction poses, review v2 (only the changes you asked for)", 1500, 18),
                    label("3. Surprised, A redone", 900, 16), r3,
                    label("5. Flowers: a kind picked at random each time you bring some", 1500, 16), fl,
                    label("7. Dancing, solo: the game loops the swing step and adds a twirl", 1500, 16), dn], gap=14)
    bg = Image.new("RGBA", (sheet.width + 40, sheet.height + 40), PK.BG); bg.alpha_composite(sheet, (20, 20))
    bg.convert("RGB").save(os.path.join(outdir, "june_react_v2.png"))
    # the dance loop, as the game plays it (430 ms a step)
    frames = {pn: in_room("living_couch", "stand", big("housedress", pn)[1]) for pn in ("dance_A", "dance_A2", "dance_B")}
    seq = ["dance_A", "dance_A2"] * 3 + ["dance_B", "dance_B"]
    ims = [frames[p].convert("RGB") for p in seq]
    ims[0].save(os.path.join(outdir, "june_dance_v2.gif"), save_all=True, append_images=ims[1:], duration=430, loop=0)


if __name__ == "__main__":
    main(sys.argv[1])
