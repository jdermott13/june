"""Review v2 for the fade-to-black lead-ups (june_scene.py, 8 Dec 2026): only what the person asked to change.
  OUTDIR/june_scene_v2.png        2A hair gathered up; 3 the real bend (counter + table); 4B bunched skirt; 5A/5B after look
  OUTDIR/june_scene_v2_counter.gif   the counter scene; OUTDIR/june_scene_v2_table.gif   the dining-table scene
  OUTDIR/june_scene_v2_kneel.gif     nervous, kneels, ties her hair up
Run from src/:
  PYTHONPATH=.:../../art-pipeline/tools:../../art-pipeline/src python3 review_scene_v2.py OUTDIR"""
import os, sys
from PIL import Image
import packet as PK
import june_scene as SC
import june_fit as F
import rooms as R
from review_fit import label, vstack, hstack

K = 3
OUTFITS = ["housedress", "gingham", "sunday_navy", "sunday_turquoise", "nightgown", "nightshirt"]
COUNTER = ("kitchen_sink", {"view": "back", "x": 95, "feet": 186})
TABLE_FEET = 207
TABLE = ("dining", {"view": "back", "x": 112, "feet": TABLE_FEET})
TABLE_H = 204 - R.TABLE_H                     # the table top's front edge row
LIVING = ("living_couch", {"view": "front", "x": 90, "feet": 226})


def im_of(img):
    return F.to_image(img)


def big(im):
    return im.resize((im.width * K, im.height * K), Image.NEAREST)


def room(where, im, k=2):
    view, spot = where
    sc = R.scene(view, R.CHOSEN[R.VIEWS[view][1]], True)
    out = R.compose(sc, spot, im).crop((0, 22, R.W, R.BOT + 1))
    return out.resize((out.width * k, out.height * k), Image.NEAREST)


def bend(oid, hike=None, table=False):
    return im_of(SC.bend(oid, hike, surface_h=(TABLE_FEET - TABLE_H) if table else R.COUNTER_H)[0])


def col(text, im, w=260):
    return vstack([label(text, w, 12), big(im)], gap=3)


def gif(path, frames, durs):
    ims = [f.convert("RGB") for f in frames]
    ims[0].save(path, save_all=True, append_images=ims[1:], duration=durs, loop=0)


def main(outdir):
    os.makedirs(outdir, exist_ok=True)
    rows = [label("June: fade-to-black lead-ups, review v2 (only what you asked to change)", 1500, 18)]
    tie = {o: im_of(SC.tie(o)[0]) for o in ("gingham", "nightgown", "housedress")}
    rows += [label("2A redone: hair swept back and gathered in her hands, off her shoulders; hands further behind her head", 1500, 15),
             hstack([col(o, tie[o]) for o in tie] + [vstack([label("in the living room", 380, 12), room(LIVING, tie["gingham"])], gap=3)], gap=12)]
    b0, bB = bend("gingham"), bend("gingham", "B")
    rows += [label("3 redrawn: really bent over, upper back foreshortened, head down between her shoulders, hands planted on the top", 1500, 15),
             hstack([col("bent over (dress down)", b0), room(COUNTER, b0), col("at the table", bend("gingham", table=True)),
                     room(TABLE, bend("gingham", table=True))], gap=12)]
    rows += [label("4B redrawn: skirt hiked all the way up and bunched at her waist (gathered roll, folds, turned-under edge)", 1500, 15),
             hstack([col("counter", bB), room(COUNTER, bB), room(TABLE, bend("gingham", "B", table=True))], gap=12),
             hstack([col(o, bend(o, "B")) for o in OUTFITS], gap=6)]
    rows += [label("5 redone: tousled hair grown out of her hair (no floating pixels). A dressed again; B dress pulled down off her shoulders, bra showing", 1500, 15),
             hstack([col(f"{lk}: {o}", im_of(SC.after(o, lk)[0]), 200) for o in ("gingham", "nightgown", "sunday_turquoise") for lk in "AB"], gap=6)]
    sheet = vstack(rows, gap=18)
    bg = Image.new("RGBA", (sheet.width + 40, sheet.height + 40), PK.BG); bg.alpha_composite(sheet, (20, 20))
    bg.convert("RGB").save(os.path.join(outdir, "june_scene_v2.png"))
    # GIFs as the game would play them
    stand_back = im_of(F.fit("gingham", "stand_A", "back")[0])
    stand_front = im_of(F.fit("gingham", "stand_B")[0])
    after_a = im_of(SC.after("gingham", "A")[0])
    for name, where, tbl, front_spot in (("counter", COUNTER, False, ("kitchen_sink", {"view": "front", "x": 95, "feet": 226})),
                                         ("table", TABLE, True, ("dining", {"view": "front", "x": 112, "feet": 229}))):
        fr = [room(front_spot, stand_front), room(where, stand_back), room(where, bend("gingham", table=tbl)),
              room(where, bend("gingham", "B", table=tbl)), Image.new("RGBA", room(where, stand_back).size, (20, 14, 16, 255)),
              room(front_spot, after_a)]
        gif(os.path.join(outdir, f"june_scene_v2_{name}.gif"), fr, [1100, 800, 1200, 2200, 1200, 2200])
    fr = [room(LIVING, im_of(F.fit("gingham", "nervous")[0])), room(LIVING, im_of(F.fit("gingham", "kneel_A")[0])),
          room(LIVING, tie["gingham"]), Image.new("RGBA", room(LIVING, tie["gingham"]).size, (20, 14, 16, 255)),
          room(LIVING, after_a)]
    gif(os.path.join(outdir, "june_scene_v2_kneel.gif"), fr, [1300, 1400, 2200, 1200, 2200])


if __name__ == "__main__":
    main(sys.argv[1])
