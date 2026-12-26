"""Review v1 for the fade-to-black lead-ups and the after look (june_scene.py, 8 Dec 2026).
  OUTDIR/june_scene_v1.png       each question A / B, big (3x) + in the room at game size (2x)
  OUTDIR/june_scene_counter.gif  the counter scene as the game would play it (back view, kitchen)
  OUTDIR/june_scene_kneel.gif    the go-down-on-you lead-up (living room)
Run from src/:
  PYTHONPATH=.:../../art-pipeline/tools:../../art-pipeline/src python3 review_scene.py OUTDIR"""
import os, sys
from PIL import Image
import packet as PK
import june_scene as SC
import june_fit as F
import rooms as R
from review_fit import label, vstack, hstack

K = 3
NOTES = {
    "Before kneeling (go down on you)": ("kneels, knees peek under her hem", "kneels, skirt pooled on the floor"),
    "Tying her hair up": ("both hands behind her head", "one hand gathers it, the other at her lips"),
    "Turned away, hands on the table / counter": ("hands at her sides, leaning in a little", "leaning in further, head down"),
    "Skirt hiked up": ("halfway: her underwear peeks out", "all the way up to her waist"),
    "After: how she looks": ("dressed again, mussed hair, dazed", "dress still off her shoulders, held up"),
}
ROOM = {"lean": ("kitchen_sink", {"view": "back", "x": 95, "feet": 186}), "hike": ("kitchen_sink", {"view": "back", "x": 95, "feet": 186})}


def sprite(oid, pn):
    img, cv = SC.fit(oid, pn)
    return F.to_image(img)


def big(im):
    return im.resize((im.width * K, im.height * K), Image.NEAREST)


def in_room(view, spot, im, k=2):
    sc = R.scene(view, R.CHOSEN[R.VIEWS[view][1]], True)
    out = R.compose(sc, spot, im).crop((0, 22, R.W, R.BOT + 1))
    return out.resize((out.width * k, out.height * k), Image.NEAREST)


def room_for(pn):
    if pn.startswith(("lean", "hike")):
        return "kitchen_sink", {"view": "back", "x": 95, "feet": 186}
    return "living_couch", {"view": "front", "x": 90, "feet": 226}


def question(i, q, oid):
    cols = []
    for opt in "AB":
        pn = SC.SCENE[q][opt]
        im = sprite(oid, pn)
        v, sp = room_for(pn)
        cols.append(vstack([label(f"{i}{opt}: {NOTES[q][opt == 'B']}", 600, 13), hstack([big(im), in_room(v, sp, im)], gap=12)], gap=4))
    return vstack([label(f"{i}. {q}", 900, 16), hstack(cols, gap=40)], gap=4)


def outfits_row(pn, oids, text):
    return vstack([label(text, 1500, 14), hstack([vstack([label(o, 200, 12), big(sprite(o, pn))], gap=2) for o in oids], gap=10)], gap=4)


def gif(path, frames, durs):
    ims = [f.convert("RGB") for f in frames]
    ims[0].save(path, save_all=True, append_images=ims[1:], duration=durs, loop=0)


def main(outdir):
    os.makedirs(outdir, exist_ok=True)
    qs = list(SC.SCENE)
    oid_for = {0: "gingham", 1: "gingham", 2: "gingham", 3: "gingham", 4: "gingham"}
    rows = [label("June: lead-ups and after look for the fade-to-black scenes, review v1 (pick A or B for each)", 1500, 18)]
    rows += [question(i + 1, q, oid_for[i]) for i, q in enumerate(qs)]
    rows.append(outfits_row("hikeA_A", ["housedress", "gingham", "sunday_navy", "sunday_turquoise", "nightgown", "nightshirt"],
                            "4A in every outfit (she always has her underwear on under it)"))
    rows.append(outfits_row("hikeB_A", ["housedress", "gingham", "sunday_navy", "sunday_turquoise", "nightgown", "nightshirt"],
                            "4B in every outfit"))
    sheet = vstack(rows, gap=20)
    bg = Image.new("RGBA", (sheet.width + 40, sheet.height + 40), PK.BG); bg.alpha_composite(sheet, (20, 20))
    bg.convert("RGB").save(os.path.join(outdir, "june_scene_v1.png"))
    # the counter scene: standing (front), turns away, hands on the counter, hem lifted halfway, then all the way
    kv, kb = "kitchen_sink", {"view": "back", "x": 95, "feet": 186}
    stand = F.to_image(F.fit("gingham", "stand_B")[0])
    fr = [in_room("kitchen_sink", {"view": "front", "x": 95, "feet": 226}, stand),
          in_room(kv, kb, F.to_image(F.fit("gingham", "stand_A", "back")[0])),
          in_room(kv, kb, sprite("gingham", "lean_A")), in_room(kv, kb, sprite("gingham", "lean_B")),
          in_room(kv, kb, sprite("gingham", "hikeA_B")), in_room(kv, kb, sprite("gingham", "hikeB_B"))]
    gif(os.path.join(outdir, "june_scene_counter.gif"), fr, [1200, 900, 900, 1100, 1300, 2200])
    lv, ls = "living_couch", {"view": "front", "x": 90, "feet": 226}
    fr = [in_room(lv, ls, sprite("gingham", "nervous")), in_room(lv, ls, sprite("gingham", "kneel_A")),
          in_room(lv, ls, sprite("gingham", "tie_B")), in_room(lv, ls, sprite("gingham", "tie_A")),
          in_room(lv, ls, sprite("gingham", "after_A"))]
    gif(os.path.join(outdir, "june_scene_kneel.gif"), fr, [1300, 1300, 1100, 1800, 2200])


if __name__ == "__main__":
    main(sys.argv[1])
