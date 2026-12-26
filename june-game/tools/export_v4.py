"""export_v4.py (12 Dec 2026, the person's playtest fixes). Run AFTER export_game.py, export_rummy.py,
export_tease.py and export_counter.py. Adds to game/assets (one or more sheet_v4_*.png, merged into manifest.json):

  lingerie   every reaction pose (hug, gasp, pout, jump, flowers, gift, dance) and the fade-scene lead-ups
             (kneel_A, tie_A, after_A) in just her lingerie, + set / stockings / chemise / robe patches;
             bent over the table / counter (back view) in just her lingerie (june_v4.bend_lg, her set hand-drawn
             on her seat), + patches; "set|gX|nY" patches (stockings seen through the chemise / robe) for every
             lingerie pose; the robe hanging off her body (june_v4.robe_hang) on standing / walking poses.
  dressed    hiked-skirt bends: her set hand-drawn on her seat per set (was a recolour of her everyday briefs),
             stockings' straps over her seat (replaces those man.lg patches).
  mussed     "oid|front|walk_N|mussed" hair patches (she stays mussed walking off to freshen up) + face "glow".
  bracelet   "key|br" patches: the charm bracelet on her left wrist, every standard pose.
  props      man.props: the gifts around the house.

Run:  PYTHONDONTWRITEBYTECODE=1 python3 export_v4.py JUNE_SRC AP_SRC AP_TOOLS OUTDIR
"""
import sys, os, json, multiprocessing as mp
JSRC, APSRC, APTOOLS, OUT = sys.argv[1:5]
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
import export_game as EG          # reads the same argv
import numpy as np
from PIL import Image
import june_fit as JF, june_react as RX, poses_june as PJ, june_face as F, june_front as J, june_pose as P
import june_lingerie as LG, june_scene as SC, june_bend as JB, june_back as BK, june_v4 as V

SETS = list(LG.ORDER)
UNDRESS = {"undress_1", "undress_A", "undress_B"}
LG_NEW_FRONT = [p for p in RX.GAME if p not in UNDRESS] + ["kneel_A", "tie_A", "after_A"]
BAKED = {"kneel_A", "tie_A", "after_A"}
HANG_FRONT = {"stand_A", "stand_B", "walk_1", "walk_2", "walk_3", "walk_4", "kiss_A", "model_A", "model_B",
              "hug_A", "jump_B", "gasp_A", "gasp_B", "pout_A", "pout_B", "gift_A", "gift_B", "dance_A", "dance_A2", "dance_B", "after_A"} \
             | {p for p in RX.GAME if p.startswith("flowers_")}
HANG_BACK = {"stand_A", "stand_B", "walk_1", "walk_2", "walk_3", "walk_4", "stir_A1", "stir_A2", "stir_B1", "stir_B2"}


def lg_one(arg):
    """the lingerie pseudo-outfit in one pose: base + patches (set, set|g, set|n, set|g|n), robe hanging"""
    view, pn, new = arg
    import june_rummy as RU
    if view == "front":
        own = PJ.POSES[pn].get("face")
        baked = pn in BAKED
        size = EG.full_size("stand_B" if pn == "after_A" else pn, "front") if new else PJ.size(pn)
    else:
        own, baked, size = None, True, (J.W, J.H)

    def base_pose(neutral):
        if view == "back":
            return BK.back(dict(BK.POSES[pn]))
        bp = dict(PJ.POSES[pn])
        if neutral:
            bp["face"] = "neutral"
        return bp

    def render(sid=None, garter=None, neg=None, neutral=True):
        pose = base_pose(neutral)
        pose = LG._pose(pose, sid, LG.CHOSEN[sid], view) if sid else pose
        extra = []
        if garter:
            extra.append(LG.garter_painter(garter, view))
        if neg:
            extra.append(LG.negligee_painter(neg, view, LG.SETS[sid][LG.CHOSEN[sid]]["ramp"] if sid else None))
        if extra:
            lp = pose.get("paint")
            pose = dict(pose, paint=lambda cv, tone, img: [f(cv, tone, img) for f in ([lp] if lp else []) + extra] and None)
        if pn == "tie_A":
            with SC.hair_up():
                img, cv = P.render(pose, *size)
        else:
            img, cv = P.render(pose, *size)
        if pn == "after_A":
            img = SC.mussed3(img, cv)
        if view == "front" and not new:
            img = RU.fix_lap(img, pn, garter, neg, LG.SETS[sid][LG.CHOSEN[sid]]["ramp"] if sid else None)
        a = np.array(JF.to_image(img, *size))
        hang = (view == "front" and pn in HANG_FRONT) or (view == "back" and pn in HANG_BACK)
        if neg == "B" and hang:
            a = V.robe_hang(a, cv, view)
        return a, cv

    neutral = view == "front" and not baked
    base, cv = render(neutral=neutral)
    key = f"lingerie|{view}|{pn}"
    res, pats = {}, {}
    if new:
        r = dict(img=base, head=tuple(int(v) for v in cv.rig.head_off), face=None, overlay=False)
        if neutral:
            bk, _ = render(neutral=False)
            fname = own if isinstance(own, str) else next((k for k, v in EG.EXTRA_FACES.items() if v is own), None)
            r.update(face=fname or "neutral", overlay=True, baked=bk)
        res[key] = r
    for sid in SETS:
        s_img, _ = render(sid, neutral=neutral)
        if new:
            pats[f"{key}|{sid}"] = EG._patch(base, s_img)
        for g in "AB":
            if new:
                pats[f"{key}|{sid}|g{g}"] = EG._patch(s_img, render(sid, garter=g, neutral=neutral)[0])
            for n in "AB":
                pats[f"{key}|{sid}|g{g}|n{n}"] = EG._patch(s_img, render(sid, garter=g, neg=n, neutral=neutral)[0])
        for n in "AB":
            hang = (view == "front" and pn in HANG_FRONT) or (view == "back" and pn in HANG_BACK)
            if new or (n == "B" and hang):
                pats[f"{key}|{sid}|n{n}"] = EG._patch(s_img, render(sid, neg=n, neutral=neutral)[0])
    return res, {k: v for k, v in pats.items() if v is not None}


def lg_bends(arg):
    """lingerie|back|bend_counter / bend_table (+ _up: v4.1, the chemise / robe lifted out of the way)"""
    pn, up = arg
    hike, surf = EG.SCENE_BACK[pn]
    to = lambda img: np.array(JF.to_image(img, J.W, J.H))
    base = to(V.bend_lg(None, surface_h=surf))
    key = f"lingerie|back|{pn}" + ("_up" if up else "")
    res = {key: dict(img=base, head=(0, 0), face=None, overlay=False)}
    pats = {}
    for sid in SETS:
        s = to(V.bend_lg(sid, surface_h=surf))
        pats[f"{key}|{sid}"] = EG._patch(base, s)
        for g in "AB":
            pats[f"{key}|{sid}|g{g}"] = EG._patch(s, to(V.bend_lg(sid, g, surface_h=surf)))
            for n in "AB":
                pats[f"{key}|{sid}|g{g}|n{n}"] = EG._patch(s, to(V.bend_lg(sid, g, n, surface_h=surf, up=up)))
        for n in "AB":
            pats[f"{key}|{sid}|n{n}"] = EG._patch(s, to(V.bend_lg(sid, None, n, surface_h=surf, up=up)))
    return res, {k: v for k, v in pats.items() if v is not None}


def dressed_bends(oid):
    """hiked bends: per set, her set on her seat; per stockings, the straps over her seat"""
    to = lambda img: np.array(JF.to_image(img, J.W, J.H))
    pats = {}
    for pn in ("bend_counter_up", "bend_table_up"):
        hike, surf = EG.SCENE_BACK[pn]
        raw = JB.bend(oid, hike, surface_h=surf)
        base = to(raw)
        for sid in SETS:
            pats[f"{oid}|back|{pn}|{sid}"] = EG._patch(base, to(V.seat_in_set(raw, sid)))
        for g in "AB":
            JF.GARTER = g
            try:
                graw = JB.bend(oid, hike, surface_h=surf)
            finally:
                JF.GARTER = None
            pats[f"{oid}|back|{pn}|g{g}"] = EG._patch(base, to(V.seat_in_set(graw, None, garter=g)))
    # v4.1: the hiked base itself is re-shipped (fitted / nightwear skirts now ride up to her waist, JB.HIKE_HEM)
    spr = {f"{oid}|back|{pn}": dict(img=to(JB.bend(oid, EG.SCENE_BACK[pn][0], surface_h=EG.SCENE_BACK[pn][1])), head=(0, 0), face=None, overlay=False)
           for pn in ("bend_counter_up", "bend_table_up")}
    return spr, pats


def mussed_walk(oid):
    pats = {}
    for i in range(1, 5):
        pn = f"walk_{i}"
        if oid == "lingerie":
            pose = dict(PJ.POSES[pn], face="neutral"); size = PJ.size(pn)
            img, cv = P.render(pose, *size)
        else:
            size = EG.full_size(pn, "front")
            old = PJ.POSES[pn]; PJ.POSES[pn] = dict(old, face="neutral")
            try:
                img, cv = RX.fit(oid, pn, "front")
            finally:
                PJ.POSES[pn] = old
        a = np.array(JF.to_image(dict(img), *size))
        m = np.array(JF.to_image(SC.mussed3(dict(img), cv), *size))
        pats[f"{oid}|front|{pn}|mussed"] = EG._patch(a, m)
    return {k: v for k, v in pats.items() if v is not None}


def bracelets(arg):
    oid, view, pn = arg
    try:
        if oid == "lingerie":
            if view == "front":
                size = EG.full_size("stand_B" if pn == "after_A" else pn, "front") if pn in LG_NEW_FRONT else PJ.size(pn)
                pose = dict(PJ.POSES[pn], face="neutral")
            else:
                size = (J.W, J.H); pose = BK.back(dict(BK.POSES[pn]))
            img, cv = P.render(pose, *size)
        else:
            size = EG.full_size(pn, view)
            img, cv = RX.fit(oid, pn, view)
        a = np.array(JF.to_image(img, *size))
        p = V.bracelet_patch(a, cv)
        return (f"{oid}|{view}|{pn}|br", p) if p is not None else None
    except Exception as e:
        print("bracelet skip", oid, view, pn, e)
        return None


def glow_face():
    base, off = EG.render("housedress", "stand_A", "front", face="neutral")
    im, _ = EG.render("housedress", "stand_A", "front", face=dict(SC.GLOW["A"]))
    diff = (im != base).any(axis=2)
    ys, xs = np.nonzero(diff)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    return dict(x0=int(x0), y0=int(y0), mask=diff[y0:y1, x0:x1], px=im[y0:y1, x0:x1])


def main():
    mpath = os.path.join(OUT, "manifest.json")
    man = json.load(open(mpath))
    jobs = [("front", p, True) for p in LG_NEW_FRONT] + [("front", p, False) for p in EG.LG_FRONT] + [("back", p, False) for p in EG.LG_BACK]
    br_jobs = [(o, v, p) for o in JF.OUTFIT_IDS for v in ("front", "back") for p in JF.poses_for(o, v) + (list(RX.GAME) if v == "front" else [])
               if not p.startswith(("bed", "sleep"))]
    br_jobs += [("lingerie", "front", p) for p in EG.LG_FRONT + [x for x in LG_NEW_FRONT if x not in ("kneel_A", "tie_A")]] + [("lingerie", "back", p) for p in EG.LG_BACK]
    with mp.Pool(min(4, os.cpu_count())) as pool:
        lg = pool.map(lg_one, jobs)
        bends = pool.map(lg_bends, [(p, u) for p in ("bend_counter", "bend_table") for u in (False, True)])
        dpat = pool.map(dressed_bends, JF.OUTFIT_IDS)
        mus = pool.map(mussed_walk, JF.OUTFIT_IDS + ["lingerie"])
        brs = pool.map(bracelets, br_jobs)
    pats_face = EG.face_patches()
    pk = EG.Packer(1024)
    # sprites (G-FACE for the new upright lingerie poses: base + face patch == baked, else ship baked)
    for res, _ in lg + bends + dpat:
        for k, r in res.items():
            if r.get("overlay"):
                got = EG.overlay_face(r["img"], pats_face[r["face"]], r["head"])
                if not np.array_equal(got, r["baked"]):
                    r.update(img=r["baked"], overlay=False, face=None)
            a = r["img"]; t, ox, oy = EG.trim(a)
            feet = int(np.nonzero(a[:, :, 3].any(axis=1))[0].max())
            man["sprites"][k] = dict(r=pk.add(t), o=[ox, oy], size=[a.shape[1], a.shape[0]], feet=feet,
                                     head=list(r["head"]), face=r["face"] if r.get("overlay") else None, overlay=bool(r.get("overlay")))
    allp = {}
    for _, p in lg + bends:
        allp.update(p)
    for _, d in dpat:
        allp.update(d)
    for d in mus:
        allp.update(d)
    for x in brs:
        if x: allp[x[0]] = x[1]
    for k, a in sorted(allp.items()):
        if a is None:
            man["lg"].pop(k, None); continue
        t, ox, oy = EG.trim(a)
        man["lg"][k] = dict(r=pk.add(t), o=[ox, oy])
    # dressed hiked-bend patches that are now empty (a set that leaves nothing changed) must not keep the old recolour
    for oid in JF.OUTFIT_IDS:
        for pn in ("bend_counter_up", "bend_table_up"):
            for sid in SETS:
                k = f"{oid}|back|{pn}|{sid}"
                if k not in allp: man["lg"].pop(k, None)
    g = glow_face()
    m = g["mask"]; a = np.zeros(m.shape + (4,), np.uint8); a[m] = g["px"][m]
    t, ox, oy = EG.trim(a)
    man["faces"]["glow"] = dict(r=pk.add(t), o=[ox + g["x0"], oy + g["y0"]])
    man["props"] = {}
    for name, a in V.props().items():
        im = Image.fromarray(a)
        man["props"][name] = pk.add(im)
    base = len(man["sheets"])
    for i, s in enumerate(pk.sheets):
        bb = s.getbbox(); s = s.crop((0, 0, 1024, bb[3]))
        n = f"sheet_v4_{i}.png"; s.save(os.path.join(OUT, n), optimize=True); man["sheets"].append(n)
    # pk rects point at sheet index i -> shift to base + i
    def shift(r):
        r[0] += base
    for k, r in man["sprites"].items():
        if isinstance(r, dict) and r.get("_v4"): pass
    for res, _ in lg + bends + dpat:
        for k in res: shift(man["sprites"][k]["r"])
    for k, a in allp.items():
        if a is not None and k in man["lg"]: shift(man["lg"][k]["r"])
    shift(man["faces"]["glow"]["r"])
    for r in man["props"].values(): shift(r)
    with open(mpath, "w") as fh:
        json.dump(man, fh, separators=(",", ":"))
    print(len(pk.sheets), "v4 sheets;", sum(len(r) for r, _ in lg + bends), "sprites;", len(allp), "patches;", len(man["props"]), "props")


if __name__ == "__main__":
    main()
