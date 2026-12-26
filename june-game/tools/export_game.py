"""Export June's LOCKED art into game assets (Milestone 1 playable).

Nothing here draws new art: it calls the locked renderers (june_fit, june_back,
rooms) and packs what they return into sprite sheets + a manifest for the game.

  sprites : every locked outfit x every locked pose (front + back views)
            upright front poses are exported with her neutral face; each
            expression is a small "face patch" (only the pixels that change)
            laid over the head at the pose's head offset. G-FACE proves
            base + patch == the locked sprite for every pose's own face.
  rooms   : each M1 view's background, plus, per spot, the furniture that
            stands in front of her (e.g. the dining table).
  font    : a proportional bitmap font cut from PIL's built-in pixel font.

Run:  PYTHONDONTWRITEBYTECODE=1 python3 export_game.py JUNE_SRC AP_SRC AP_TOOLS OUTDIR
"""
import sys, os, json, multiprocessing as mp

JSRC, APSRC, APTOOLS, OUT = sys.argv[1:5]
sys.path[:0] = [JSRC, APSRC, APTOOLS]
os.environ["PYTHONDONTWRITEBYTECODE"] = "1"

import numpy as np
from PIL import Image, ImageFont, ImageDraw

import june_fit as JF
import june_react as RX
import poses_june as PJ
import june_face as F
import june_front as J
import rooms as R

UPRIGHT_SKIP = ("bed", "sleep")
EXTRA_FACES = {"down": PJ.DOWN,
               # a plain blink: her locked face with the soft closed lids (used for idle blinking)
               "blink": dict(eyes="closed", brows="rest", mouth="gentle", blush=1)}


def full_size(pn, view):
    return PJ.size_turned(pn) if view == "front" else (J.W, J.H)


def render(oid, pn, view, face=None):
    """(RGBA image at full canvas size, head offset). face overrides the pose's face."""
    if face is not None and view == "front":
        old = PJ.POSES[pn]
        PJ.POSES[pn] = dict(old, face=face)
        try:
            img, cv = RX.fit(oid, pn, view)
        finally:
            PJ.POSES[pn] = old
    else:
        img, cv = RX.fit(oid, pn, view)
    w, h = full_size(pn, view)
    return np.array(JF.to_image(img, w, h)), tuple(int(v) for v in cv.rig.head_off)


def overlay_face(base, patch, off):
    out = base.copy()
    ys, xs = np.nonzero(patch["mask"])
    for y, x in zip(ys, xs):
        Y, X = y + patch["y0"] + off[1], x + patch["x0"] + off[0]
        out[Y, X] = patch["px"][y, x]
    return out


def one_outfit(oid):
    """all sprites for one outfit + G-FACE results"""
    res, errs = {}, []
    for view in ("front", "back"):
        for pn in JF.poses_for(oid, view) + (list(RX.GAME) if view == "front" else []):
            baked, off = render(oid, pn, view)
            upright = view == "front" and not pn.startswith(UPRIGHT_SKIP)
            if upright:
                neutral, off2 = render(oid, pn, view, face="neutral")
                assert off == off2
                f = PJ.POSES[pn].get("face")
                fname = None if f in (None, "neutral") else (f if isinstance(f, str) else
                                                             next((k for k, v in EXTRA_FACES.items() if v is f), "?"))
                res[(oid, view, pn)] = dict(img=neutral, head=off, face=fname or "neutral", overlay=True, baked=baked)
            else:
                res[(oid, view, pn)] = dict(img=baked, head=off, face=None, overlay=False)
    return res


# ------------------------------------------------------------------ fade-scene lead-ups and after looks (approved 8 Dec)
TABLE_SURFACE = 207 - (204 - R.TABLE_H)      # the dining table top above her feet when she stands at it (feet 207)
SCENE_BACK = {"bend_counter": (None, R.COUNTER_H), "bend_counter_up": ("B", R.COUNTER_H),
              "bend_table": (None, TABLE_SURFACE), "bend_table_up": ("B", TABLE_SURFACE)}


def scene_sprites(oid):
    import june_scene as SC, june_bend as JB
    res = {}
    for pn, (hike, surf) in SCENE_BACK.items():
        img = JB.bend(oid, hike, surface_h=surf)
        res[(oid, "back", pn)] = dict(img=np.array(JF.to_image(img, J.W, J.H)), head=(0, 0), face=None, overlay=False)
    fronts = {"kneel_A": lambda: SC.fit(oid, "kneel_A"), "tie_A": lambda: SC.tie(oid), "after_A": lambda: SC.after(oid, "A")}
    if oid not in JF.NIGHTWEAR:                  # nightwear has no dress to pull off the shoulders
        fronts["after_B"] = lambda: SC.after(oid, "B")
    if oid in JF.NIGHTWEAR:                      # wake-up lead-up (8 Dec): her mouth opening wide in bed, 3 frames
        import june_wakeopen as WK
        for i in range(3):
            fronts[f"bed_B_open{i + 1}"] = (lambda i=i: WK.frame(oid, WK.CHOSEN or "A", i))
    for pn, fn in fronts.items():
        img, cv = fn()
        w, h = full_size("stand_B" if pn.startswith("after") else ("bed_B" if pn.startswith("bed_B") else pn), "front")
        res[(oid, "front", pn)] = dict(img=np.array(JF.to_image(img, w, h)), head=tuple(int(v) for v in cv.rig.head_off),
                                       face=None, overlay=False)
    return res


def face_patches():
    base, off = render("housedress", "stand_A", "front", face="neutral")
    assert off == (0, 0)
    x0, y0, x1, y1 = F.FACE_BOX
    pats = {}
    for name in list(F.ORDER) + list(EXTRA_FACES):
        f = EXTRA_FACES.get(name, name)
        im, _ = render("housedress", "stand_A", "front", face=f)
        diff = (im != base).any(axis=2)
        ys, xs = np.nonzero(diff)
        if name != "neutral":
            assert len(ys), name
            # G-FACEBOX: an expression only changes pixels inside the face box
            assert xs.min() >= x0 and xs.max() < x1 and ys.min() >= y0 and ys.max() < y1, name
        pats[name] = dict(x0=x0, y0=y0, mask=diff[y0:y1, x0:x1], px=im[y0:y1, x0:x1])
    return pats


# ------------------------------------------------------------------ lingerie (LOCKED 8 Dec): her underwear as patches
# Every sprite gets, per lingerie set, a patch of only the pixels that change when she wears that set instead of
# her base underwear (most are empty: her dress covers it). "lingerie" is a pseudo-outfit (no dress) with patches
# per set, per set + garter, and per set + negligee (the chemise takes the set's colour; the robe is black).
LG_FRONT = [p for p in JF.FRONT_POSES if not p.startswith(JF.IN_BED)]
LG_BACK = list(JF.BACK_POSES)


def _swap_blush(a, sid):
    """hand-painted base briefs (the hiked-skirt scenes) in the set's colour"""
    import june_lingerie as LG
    src = [tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) for c in J.RAMPS["under_blush"]]
    dst = [tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) for c in J.RAMPS["under_lg_" + LG.SETS[sid][LG.CHOSEN[sid]]["ramp"]]]
    out = a.copy()
    for s_, d_ in zip(src, dst):
        m = (a[:, :, 0] == s_[0]) & (a[:, :, 1] == s_[1]) & (a[:, :, 2] == s_[2]) & (a[:, :, 3] > 0)
        out[m, :3] = d_
    return out


def _patch(base, other):
    diff = (base != other).any(axis=2)
    if not diff.any():
        return None
    a = np.zeros_like(other); a[diff] = other[diff]
    return a


def dressed_patches(oid):
    """per set: the pixels of each exported sprite of this outfit that change in that set"""
    import june_lingerie as LG
    base = dict(one_outfit(oid)); base.update(scene_sprites(oid))
    out = {}
    for sid in LG.ORDER:
        JF.LINGERIE = sid
        try:
            got = dict(one_outfit(oid)); got.update(scene_sprites(oid))
        finally:
            JF.LINGERIE = None
        for k, r in base.items():
            other = got[k]["img"]
            if k[2].startswith("bend_"):
                other = _swap_blush(other, sid)
            pt = _patch(r["img"], other) if r["img"].shape == other.shape else None
            if pt is not None:
                out["|".join(k) + "|" + sid] = pt
    for g in "AB":                    # stockings under her clothes: a patch over the base, drawn after her set's patch
        JF.GARTER = g
        try:
            got = dict(one_outfit(oid)); got.update(scene_sprites(oid))
        finally:
            JF.GARTER = None
        for k, r in base.items():
            other = got[k]["img"]
            pt = _patch(r["img"], other) if r["img"].shape == other.shape else None
            if pt is not None:
                out["|".join(k) + "|g" + g] = pt
    return out


def lingerie_pose(arg):
    """the "lingerie" pseudo-outfit in one pose: base sprite + patches per set / garter / negligee"""
    import june_lingerie as LG, june_pose as P, june_back as BK
    view, pn = arg
    if view == "front":
        base_pose = dict(PJ.POSES[pn])
        own = base_pose.get("face")
        base_pose["face"] = "neutral"
        size = PJ.size(pn)
    else:
        base_pose = BK.back(dict(BK.POSES[pn])); own = None; size = (J.W, J.H)

    def rgba(img, cv):
        return np.array(JF.to_image(img, *size))

    def with_layers(sid=None, garter=None, neg=None):
        pose = LG._pose(base_pose, sid, LG.CHOSEN[sid], view) if sid else base_pose
        extra = []
        if garter:
            extra.append(LG.garter_painter(garter, view))
        if neg:
            extra.append(LG.negligee_painter(neg, view, LG.SETS[sid][LG.CHOSEN[sid]]["ramp"]))
        if extra:
            lp = pose["paint"]
            pose = dict(pose, paint=lambda cv, tone, img: [f(cv, tone, img) for f in [lp] + extra] and None)
        img, cv = P.render(pose, *size)
        if view == "front":               # v3.7g (person, 8 Dec): the approved rummy lap on her sitting sprites
            import june_rummy as RU
            img = RU.fix_lap(img, pn, garter, neg, LG.SETS[sid][LG.CHOSEN[sid]]["ramp"] if sid else None)
        return rgba(img, cv), tuple(int(v) for v in cv.rig.head_off)
    base, off = with_layers()
    key = f"lingerie|{view}|{pn}"
    fname = None
    if view == "front" and own not in (None, "neutral"):
        fname = own if isinstance(own, str) else next((k for k, v in EXTRA_FACES.items() if v is own), None)
    res = {key: dict(img=base, head=off, face=(fname or "neutral") if view == "front" else None, overlay=view == "front")}
    if view == "front":
        img, cv = P.render(PJ.POSES[pn], *size)
        import june_rummy as RU
        res[key]["baked"] = rgba(RU.fix_lap(img, pn), cv)
    pats = {}
    for sid in LG.ORDER:
        s_img, _ = with_layers(sid)
        pats[f"{key}|{sid}"] = _patch(base, s_img)
        for g in "AB":
            pats[f"{key}|{sid}|g{g}"] = _patch(s_img, with_layers(sid, garter=g)[0])
        for n in "AB":
            pats[f"{key}|{sid}|n{n}"] = _patch(s_img, with_layers(sid, neg=n)[0])
    return res, {k: v for k, v in pats.items() if v is not None}


# ------------------------------------------------------------------ packing
class Packer:
    def __init__(self, size=1024):
        self.size, self.sheets, self.cur = size, [], None

    def new(self):
        self.cur = Image.new("RGBA", (self.size, self.size), (0, 0, 0, 0))
        self.sheets.append(self.cur); self.x = self.y = self.row = 0

    def add(self, im):
        w, h = im.size
        if self.cur is None:
            self.new()
        if self.x + w > self.size:
            self.x, self.y, self.row = 0, self.y + self.row + 1, 0
        if self.y + h > self.size:
            self.new()
        self.cur.alpha_composite(im, (self.x, self.y))
        r = [len(self.sheets) - 1, self.x, self.y, w, h]
        self.x += w + 1; self.row = max(self.row, h)
        return r


def trim(a):
    m = a[:, :, 3] > 0
    ys, xs = np.nonzero(m)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    return Image.fromarray(a[y0:y1, x0:x1]), int(x0), int(y0)


def rooms_export(pk_rooms):
    out = {}
    for view in R.ORDER:
        room = R.VIEWS[view][1]
        kw = {"layout": R.DINING_LAYOUT} if view == "dining" else {}
        sc = R.scene(view, R.CHOSEN[room], True, **kw)
        bg = R.compose(sc)
        d = dict(title=sc.title, room=room, bg=pk_rooms.add(bg.crop((0, 0, R.W, R.BOT + 1))), spots={})
        furn = [p for p in sc.pieces if p.kind == "furniture"]
        for sname, sp in sc.spots.items():
            if "mattress" in sp:
                key = sc.piece(sp["uses"]).front + 0.5
            else:
                key = sp["feet"] - 0.5
            if sp.get("behind"):
                key = min(key, sc.piece(sp["behind"]).front - 0.5)
            front = sorted([p for p in furn if (p.front, 0) > (key, 1)], key=lambda p: p.front)
            entry = {k: v for k, v in sp.items() if k in ("view", "pose", "x", "feet", "mattress", "uses", "outfit")}
            if front:
                ov = Image.new("RGBA", (R.W, R.H), (0, 0, 0, 0))
                for p in front:
                    ov.alpha_composite(p.im)
                ov = ov.crop((0, 0, R.W, R.BOT + 1))
                t, ox, oy = trim(np.array(ov))
                entry["front"] = pk_rooms.add(t) + [ox, oy]
            d["spots"][sname] = entry
        # the floor area (rows WALL_Y..BOT) is where her foot shadow may go
        out[view] = d
    return out


def font_export():
    f = ImageFont.load_default_imagefont()
    chars = [chr(c) for c in range(32, 127)]
    glyphs, ims = {}, []
    for ch in chars:
        im = Image.new("L", (12, 12), 0)
        ImageDraw.Draw(im).text((2, 0), ch, font=f, fill=255)
        a = np.array(im) > 127
        cols = np.nonzero(a.any(axis=0))[0]
        if ch == " ":
            glyphs[ch] = [len(ims), 0, 3]
        else:
            x0, x1 = cols.min(), cols.max() + 1
            glyphs[ch] = [len(ims), int(x0), int(x1 - x0)]
        ims.append(a)
    # one strip, 12 x 12 cells, white glyphs
    strip = np.zeros((12, 12 * len(ims), 4), np.uint8)
    for i, a in enumerate(ims):
        strip[:, i * 12:(i + 1) * 12][a] = (255, 255, 255, 255)
    rows = [r for a in ims for r in np.nonzero(a.any(axis=1))[0]]
    return Image.fromarray(strip), dict(cell=12, top=int(min(rows)), bottom=int(max(rows)), glyphs=glyphs)


def main():
    os.makedirs(OUT, exist_ok=True)
    with mp.Pool(min(6, os.cpu_count())) as pool:
        parts = pool.map(one_outfit, JF.OUTFIT_IDS)
        parts += pool.map(scene_sprites, JF.OUTFIT_IDS)
        lg_dressed = pool.map(dressed_patches, JF.OUTFIT_IDS)
        lg_poses = pool.map(lingerie_pose, [("front", p) for p in LG_FRONT] + [("back", p) for p in LG_BACK])
    parts.append({tuple(k.split("|")): v for r, _ in lg_poses for k, v in r.items()})
    pats = face_patches()
    # G-FACE: base (neutral) + the pose's own face patch == the locked sprite, for every upright pose
    bad = []
    for res in parts:
        for k, r in res.items():
            if r["overlay"]:
                got = overlay_face(r["img"], pats[r["face"]], r["head"])
                if not np.array_equal(got, r["baked"]) and k[2] in RX.GAME:
                    # a hand or a bouquet in front of her face: ship it baked, with its own face
                    r.update(img=r["baked"], overlay=False); continue
                if not np.array_equal(got, r["baked"]):
                    bad.append(f"G-FACE {k}: {int((got != r['baked']).any(axis=2).sum())} px differ")
    if bad:
        print("\n".join(bad)); sys.exit(1)
    print("G-FACE OK: every upright pose == locked sprite with its own face")

    pk = Packer(1024)
    man = {"sprites": {}, "faces": {}, "w": R.W, "h": R.H, "bot": R.BOT, "wall": R.WALL_Y,
           "mattress_row": R.MATTRESS_ROW, "face_box": list(F.FACE_BOX), "outfits": JF.OUTFIT_IDS}
    for res in parts:
        for (oid, view, pn), r in sorted(res.items()):
            a = r["img"]
            t, ox, oy = trim(a)
            feet = int(np.nonzero(a[:, :, 3].any(axis=1))[0].max())
            man["sprites"][f"{oid}|{view}|{pn}"] = dict(r=pk.add(t), o=[ox, oy], size=[a.shape[1], a.shape[0]],
                                                     feet=feet, head=list(r["head"]), face=r["face"],
                                                     overlay=r["overlay"])
    man["lg"] = {}
    for d in lg_dressed + [p for _, p in lg_poses]:
        for k, a in sorted(d.items()):
            t, ox, oy = trim(a)
            man["lg"][k] = dict(r=pk.add(t), o=[ox, oy])
    for name, p in pats.items():
        m = p["mask"]
        if not m.any():
            man["faces"][name] = None; continue
        a = np.zeros(m.shape + (4,), np.uint8); a[m] = p["px"][m]
        t, ox, oy = trim(a)
        man["faces"][name] = dict(r=pk.add(t), o=[ox + p["x0"], oy + p["y0"]])
    man["rooms"] = rooms_export(pk)
    man["order"] = R.ORDER
    fim, fman = font_export()
    man["font"] = fman
    fim.save(os.path.join(OUT, "font.png"))
    man["sheets"] = []
    for i, s in enumerate(pk.sheets):
        bb = s.getbbox(); s = s.crop((0, 0, 1024, bb[3]))
        n = f"sheet{i}.png"; s.save(os.path.join(OUT, n), optimize=True); man["sheets"].append(n)
    with open(os.path.join(OUT, "manifest.json"), "w") as fh:
        json.dump(man, fh, separators=(",", ":"))
    print(len(man["sprites"]), "sprites,", len(man["faces"]), "faces,", len(pk.sheets), "sheets")


if __name__ == "__main__":
    main()
