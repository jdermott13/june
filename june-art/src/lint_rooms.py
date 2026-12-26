"""Automatic checks for the house rooms (review v1, 7 Dec 2026).

  R-HEIGHTS   the height constants in rooms.py still match June's LOCKED sprites
              (seat, pot, mattress rows are re-measured from the posed rig)
  R-GROUND    every piece of furniture stands on its floor line: its lowest row is
              `front`, nothing pokes below it, it sits on the floor band and not
              behind the back wall (the old mock stove poked through the floor)
  R-WALLART   wall decor stays on the wall (above the floor line)
  R-STOVE     at the stove her pot rests on the stove's top surface, over the stove
  R-SEAT      sitting, her seat row is the seat's front edge (couch, armchair, chair)
  R-BED       in bed, the row she rests on lies on the mattress top
  R-SOLID     her feet are never inside a solid piece's footprint (only open pieces
              like the table can have her feet under them)
  R-INVIEW    all of her is inside the room area, below the room's name
  R-PAL       room art uses only the room palette (1950s pastels + period accents)

  python3 lint_rooms.py         -> checks every view, colorway and spot; exit 1 on failure
"""
import sys
import numpy as np
import rooms as R

_spr = {}


def sprite_cv(spot):
    import june_fit as F, poses_june as PJ, june_front as J
    oid = spot.get("outfit", "housedress"); pn, v = spot["pose"], spot["view"]
    k = (oid, pn, v)
    if k not in _spr:
        img, cv = F.fit(oid, pn, v)
        w, h = PJ.size_turned(pn) if v == "front" else (J.W, J.H)
        _spr[k] = (F.to_image(img, w, h), cv)
    return _spr[k]


def heights():
    """measure the contact rows from the locked sprites"""
    out = {}
    im, cv = sprite_cv(dict(pose="sit_A", view="front"))
    feet = np.nonzero(np.array(im)[:, :, 3].any(axis=1))[0].max()
    out["SEAT_H"] = int(feet - np.nonzero(cv.mask("torso").any(axis=1))[0].max())
    im, cv = sprite_cv(dict(pose="stir_A1", view="back"))
    feet = np.nonzero(np.array(im)[:, :, 3].any(axis=1))[0].max()
    out["POT_H"] = int(feet - np.nonzero(cv.mask("pot").any(axis=1))[0].max())
    import poses_june as PJ
    out["MATTRESS_ROW"] = int(PJ.size("bed_B")[0] - 1 - PJ.MATTRESS)
    return out


def check_heights():
    bad = []
    for k, v in heights().items():
        if getattr(R, k) != v:
            bad.append(f"R-HEIGHTS {k} is {getattr(R, k)} in rooms.py, her locked pose measures {v}")
    return bad


def check_scene(sc, tag):
    bad = []
    pal = R.palette_of(sc)
    for p in sc.pieces:
        m = p.mask()
        if not m.any():
            continue
        rows = np.nonzero(m.any(axis=1))[0]
        if p.kind == "furniture":
            if rows.max() != p.front:
                bad.append(f"R-GROUND {tag}: {p.name} lowest row {rows.max()} != its floor line {p.front}")
            if not (R.WALL_Y <= p.front <= R.BOT):
                bad.append(f"R-GROUND {tag}: {p.name} floor line {p.front} is off the floor band")
            if p.front - p.depth < R.WALL_Y - 1:
                bad.append(f"R-GROUND {tag}: {p.name} reaches behind the back wall")
        if p.kind == "walldeco" and rows.max() >= R.WALL_Y:
            bad.append(f"R-WALLART {tag}: {p.name} comes down onto the floor (row {rows.max()})")
        a = np.array(p.im)
        cols = {tuple(c) for c in a[m][:, :3]}
        stray = cols - pal
        if stray:
            bad.append(f"R-PAL {tag}: {p.name} uses {len(stray)} colours outside the palette, e.g. {sorted(stray)[0]}")
    return bad


def check_spot(sc, name, spot, tag):
    bad = []
    im, cv = sprite_cv(spot)
    x0, y0 = R.place(spot, im)
    alpha = np.array(im)[:, :, 3] > 0
    rows = np.nonzero(alpha.any(axis=1))[0]
    top, bottom = y0 + rows.min(), y0 + rows.max()
    if top < R.TOP + 12 or bottom > R.BOT:
        bad.append(f"R-INVIEW {tag}/{name}: she spans rows {top}-{bottom}, room area is {R.TOP + 12}-{R.BOT}")
    cols = np.nonzero(alpha.any(axis=0))[0]
    if x0 + cols.min() < 0 or x0 + cols.max() >= R.W:
        bad.append(f"R-INVIEW {tag}/{name}: she goes off the side of the screen")
    use = spot.get("uses")
    if use == "stove":
        st = sc.piece("stove")
        yt = st.front - R.COUNTER_H
        pm = cv.mask("pot") if "pot" in [n for n, _ in cv.parts] else None
        if pm is not None and pm.any():
            pr, pc = np.nonzero(pm)
            pot_bottom = y0 + pr.max()
            if not (yt - st.depth <= pot_bottom <= yt):
                bad.append(f"R-STOVE {tag}/{name}: pot bottom row {pot_bottom} not on the stove top ({yt - st.depth}-{yt})")
            if x0 + pc.min() < st.meta["x"][0] or x0 + pc.max() > st.meta["x"][1]:
                bad.append(f"R-STOVE {tag}/{name}: the pot hangs off the stove")
        elif not (st.meta["x"][0] <= spot["x"] <= st.meta["x"][1]):
            bad.append(f"R-STOVE {tag}/{name}: she isn't standing at the stove")
    if use in ("chair", "couch", "armchair"):
        seat = sc.piece(use)
        her_seat = spot["feet"] - R.SEAT_H
        if seat.meta.get("seat_y") != her_seat:
            bad.append(f"R-SEAT {tag}/{name}: {use} seat row {seat.meta.get('seat_y')} != her seat row {her_seat}")
        if not (seat.meta["x"][0] + 8 <= spot["x"] <= seat.meta["x"][1] - 8):
            bad.append(f"R-SEAT {tag}/{name}: she isn't sitting on the {use}")
    if use == "bed":
        b = sc.piece("bed")
        ym = b.front - R.BED_H
        if not (ym - b.depth <= spot["mattress"] <= ym):
            bad.append(f"R-BED {tag}/{name}: she rests on row {spot['mattress']}, mattress top is {ym - b.depth}-{ym}")
        if x0 + cols.min() < b.meta["x"][0] or x0 + cols.max() > b.meta["x"][1]:
            bad.append(f"R-BED {tag}/{name}: she hangs off the bed")
    if "feet" in spot:
        fx = np.nonzero(alpha[rows.max() - 2:rows.max() + 1].any(axis=0))[0] + x0
        for p in sc.pieces:
            if p.kind != "furniture" or p.meta.get("open_under") or p.name == use:
                continue
            a, b = p.meta.get("x", (0, -1))
            if p.front - p.depth <= spot["feet"] <= p.front and fx.max() >= a and fx.min() <= b:
                bad.append(f"R-SOLID {tag}/{name}: her feet are inside the {p.name}")
    return bad


def run_all(views=None, colorways=None, shaded=(True,)):
    bad = check_heights()
    n = 0
    for v in views or R.ORDER:
        room = R.VIEWS[v][1]
        for cw in colorways or list(R.COLORWAYS[room]):
            if cw not in R.COLORWAYS[room]:
                continue
            for S in shaded:
                kws = [{}] if v != "dining" else [dict(layout="across"), dict(layout="beside")]
                for kw in kws:
                    sc = R.scene(v, cw, S, **kw)
                    tag = f"{v}/{cw}{'' if S else '/flat'}{('/' + kw['layout']) if kw else ''}"
                    bad += check_scene(sc, tag)
                    for name, sp in sc.spots.items():
                        bad += check_spot(sc, name, sp, tag); n += 1
    return bad, n


CHECKS = ["R-HEIGHTS", "R-GROUND", "R-WALLART", "R-STOVE", "R-SEAT", "R-BED", "R-SOLID", "R-INVIEW", "R-PAL"]

if __name__ == "__main__":
    bad, n = run_all(shaded=(True, False))
    for b in bad:
        print("FAIL", b)
    fired = {b.split()[0] for b in bad}
    for c in CHECKS:
        print(("ok   " if c not in fired else "FAIL ") + c)
    print(f"{n} June placements checked")
    sys.exit(1 if bad else 0)
