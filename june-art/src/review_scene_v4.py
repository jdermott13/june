"""Review v3 (8 Dec 2026): bend redrawn from the person's references (june_bend.py), hiked skirt redone.
  OUTDIR/june_scene_v3.png, OUTDIR/june_scene_v3_counter.gif, OUTDIR/june_scene_v3_table.gif
Run from src/: PYTHONPATH=.:../../art-pipeline/tools:../../art-pipeline/src python3 review_scene_v3.py OUTDIR"""
import os, sys
from PIL import Image
import packet as PK
import june_bend as JB
import june_fit as F
import june_back as BK
import rooms as R
import review_scene_v2 as RV
from review_fit import label, vstack, hstack

OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
OUTFITS = RV.OUTFITS
TBL = RV.TABLE_FEET - RV.TABLE_H

def flat(im):
    bg = Image.new("RGBA", im.size, PK.BG); bg.alpha_composite(im); return bg

def stand(oid):
    o = F.recipe(oid, "stand_A", "back")
    return F.to_image(F.render(o, BK.back({}), "back", "st")[0])

down = {o: F.to_image(JB.bend(o)) for o in OUTFITS}
up = {o: F.to_image(JB.bend(o, "B")) for o in OUTFITS}
W = 1300
rows = [label("3 bend redrawn from your references: seat pushed out, upper back tucked behind it, hair falling forward, arms down to the top", W, 13)]
rows.append(hstack([vstack([label(o, 140), down[o].resize((down[o].width * 2, down[o].height * 2), Image.NEAREST)]) for o in OUTFITS]))
rows.append(label("4B hand-drawn: full skirts FLIPPED UP (back hem lifted over her seat, inside showing, sides hanging); fitted ones ride up to the top of her seat", W, 13))
rows.append(hstack([vstack([label(o, 140), up[o].resize((up[o].width * 2, up[o].height * 2), Image.NEAREST)]) for o in OUTFITS]))
tdown = F.to_image(JB.bend("gingham", surface_h=TBL)); tup = F.to_image(JB.bend("gingham", "B", surface_h=TBL))
rows.append(label("in the rooms: counter (housedress, turquoise) and dining table (gingham)", W, 13))
rows.append(hstack([RV.room(RV.COUNTER, down["housedress"]), RV.room(RV.COUNTER, up["sunday_turquoise"]),
                    RV.room(RV.TABLE, tdown), RV.room(RV.TABLE, tup)]))
flat(vstack(rows)).save(os.path.join(OUT, "june_scene_v4.png"))

def gif(name, where, frames):
    ims = [flat(RV.room(where, f)) for f, _ in frames]
    ims[0].save(os.path.join(OUT, name), save_all=True, append_images=ims[1:], duration=[d for _, d in frames], loop=0)
gif("june_scene_v4_counter.gif", RV.COUNTER, [(stand("housedress"), 900), (down["housedress"], 1200), (up["housedress"], 1600)])
gif("june_scene_v4_table.gif", RV.TABLE, [(stand("gingham"), 900), (tdown, 1200), (tup, 1600)])
