"""Golden check for June's approved look: re-render and compare pixel for pixel
with locked/. Run from src/:  PYTHONPATH=. python3 check_locked_june.py
Any change to her look must be deliberate: re-lock with --update (after approval)."""
import os, sys
from PIL import Image, ImageChops
import june_front as J
import june_face as F

HERE = os.path.dirname(os.path.abspath(__file__))
LOCKED = os.path.join(HERE, "..", "locked")


def expressions():
    """all approved faces side by side (head crops), so no expression can drift"""
    from PIL import Image
    out = Image.new("RGBA", (32 * len(F.ORDER), 28))
    for i, n in enumerate(F.ORDER):
        out.alpha_composite(J.to_image(F.face(n)).crop((26, 9, 58, 37)), (32 * i, 0))
    return out


def outfits():
    """the approved outfits (standing pose) side by side, so none can drift"""
    import june_outfits as O
    from PIL import Image
    ids = list(O.CHOSEN)
    out = Image.new("RGBA", (J.W * len(ids), J.H))
    for i, oid in enumerate(ids):
        out.alpha_composite(J.to_image(O.outfit(oid)), (J.W * i, 0))
    return out


def poses():
    """every approved pose (base layer), upright ones in a row, bed ones below"""
    import june_pose as P
    import poses_june as PJ
    names = [n for group in PJ.CHOSEN.values() for n in group]
    up = [n for n in names if not PJ.POSES[n].get("turn")]
    lie = [n for n in names if PJ.POSES[n].get("turn")]
    out = Image.new("RGBA", (max(J.W * len(up), 160 * len(lie)), J.H + 84))
    for i, n in enumerate(up):
        img, _ = P.render(PJ.POSES[n], *PJ.size(n)); out.alpha_composite(P.to_image(img, *PJ.size_turned(n)), (J.W * i, 0))
    for i, n in enumerate(lie):
        img, _ = P.render(PJ.POSES[n], *PJ.size(n)); out.alpha_composite(P.to_image(img, *PJ.size_turned(n)), (160 * i, J.H))
    return out


def backs():
    """the approved back views (7 Dec 2026): every back pose (base layer) in a row,
    the 6 outfits from behind below"""
    import june_pose as P
    import june_back as B
    poses = list(B.POSES)
    oids = list(B.CHOSEN_OUTFITS)
    out = Image.new("RGBA", (J.W * max(len(poses), len(oids)), J.H * 2))
    for i, n in enumerate(poses):
        img, _ = P.render(B.back(B.POSES[n])); out.alpha_composite(P.to_image(img, J.W, J.H), (J.W * i, 0))
    for i, oid in enumerate(oids):
        out.alpha_composite(J.to_image(B.outfit(oid)), (J.W * i, J.H))
    return out


def fits():
    """the approved outfit fits (7 Dec 2026): per outfit, a row of every front pose
    it is worn in, then a row of every back pose"""
    import june_fit as FT
    import poses_june as PJ
    rows = [(oid, v) for oid in FT.OUTFIT_IDS for v in ("front", "back")]
    out = Image.new("RGBA", (J.W * 14 + 160 * 3, J.H * len(rows)))
    for r, (oid, view) in enumerate(rows):
        x = 0
        for n in FT.poses_for(oid, view):
            img, _ = FT.fit(oid, n, view)
            w, h = PJ.size_turned(n) if view == "front" else (J.W, J.H)
            out.alpha_composite(FT.to_image(img, w, h), (x, J.H * r)); x += w
    return out



def rooms():
    """the approved room art (7 Dec 2026): every Milestone 1 view in the picked colours, no June"""
    import rooms as R
    ims = []
    for v in R.ORDER:
        kw = {"layout": R.DINING_LAYOUT} if v == "dining" else {}
        ims.append(R.compose(R.scene(v, R.CHOSEN[R.VIEWS[v][1]], True, **kw)))
    out = Image.new("RGBA", (R.W * len(ims), R.H))
    for i, im in enumerate(ims):
        out.alpha_composite(im, (R.W * i, 0))
    return out


def react():
    """the picked reaction poses (8 Dec 2026: 1A 2B 3B 4A+4B 6A+6B 8A+8B, the undress beats),
    one row per outfit. 3A v2, the flower kinds and the solo dance join after their review (v2)."""
    import june_react as RX
    import june_fit as FT
    import poses_june as PJ
    names = [n for n in RX.GAME if n in RX.LOCKED]
    out = Image.new("RGBA", (J.W * len(names), J.H * len(FT.OUTFIT_IDS)))
    for r, oid in enumerate(FT.OUTFIT_IDS):
        for i, n in enumerate(names):
            img, _ = RX.fit(oid, n)
            out.alpha_composite(FT.to_image(img, *PJ.size_turned(n)), (J.W * i, J.H * r))
    return out


def lingerie():
    """8 Dec 2026: the picked lingerie sets (front + back), garters A/B, chemise per set, robe, wake-up frames B"""
    import june_lingerie as LG, june_wakeopen as WK
    tiles = []
    for sid in LG.ORDER:
        for v in ("front", "back"):
            tiles.append(LG.render_set(sid, LG.CHOSEN[sid], "stand_A", v))
        tiles.append(LG.render_set(sid, LG.CHOSEN[sid], "stand_A", "front", negligee="A"))
    for g in "AB":
        u = LG.GARTER[g]["under"]
        tiles += [LG.render_set(u[0], LG.CHOSEN[u[0]], "stand_A", v, garter=g) for v in ("front", "back")]
    u = LG.NEGLIGEE["B"]["under"]
    tiles += [LG.render_set(u[0], LG.CHOSEN[u[0]], "stand_A", v, negligee="B") for v in ("front", "back")]
    tiles += [WK.frame("nightgown", "B", i) for i in range(3)]
    out = Image.new("RGBA", (J.W * 6, J.H * ((len(tiles) + 5) // 6)))
    for i, (img, cv) in enumerate(tiles):
        out.alpha_composite(J.to_image(img, cv.w, cv.h), (J.W * (i % 6), J.H * (i // 6)))
    return out


# v2 (7 Dec 2026): neutral blush raised 1 px (expressions review 11A). v1 files kept for history.
VIEWS = {"june_front_base_v2.png": lambda: J.to_image(J.render(J.build())),
         "june_front_housedress_v2.png": lambda: J.to_image(J.render(J.build(), dress=True)),
         "june_expressions_v1.png": expressions,
         "june_outfits_v3.png": outfits,
         "june_poses_v2.png": poses,          # v2 7 Dec: front stove pose (cook_A) removed; v1 kept for history
         "june_back_v1.png": backs,
         "june_fit_v2.png": fits,
         "june_rooms_v1.png": rooms,
         "june_react_v1.png": react,
         "june_lingerie_v1.png": lingerie}    # 8 Dec 2026: lingerie picks (+ garters, negligees, wake-up frames)          # 8 Dec 2026: reaction picks          # 7 Dec 2026: house rooms approved (kitchen 1B white, dining 2A, living 3B, bedroom 4A)             # v2 7 Dec: without the front stove pose (v1 kept for history)

os.makedirs(LOCKED, exist_ok=True)
ok = True
for name, make in VIEWS.items():
    img = make(); path = os.path.join(LOCKED, name)
    if "--update" in sys.argv or ("--add" in sys.argv and not os.path.exists(path)):
        img.save(path); print("locked", name); continue
    diff = ImageChops.difference(img.convert("RGBA"), Image.open(path).convert("RGBA")).getbbox(alpha_only=False)   # alpha_only=False: Pillow 11 looks at alpha only by default
    print(("OK   " if diff is None else "DIFF ") + name + ("" if diff is None else f" in box {diff}"))
    ok &= diff is None
sys.exit(0 if ok else 1)
