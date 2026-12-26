"""Wake-up lead-up (8 Dec): June in bed (bed_B, nightwear), opening her mouth wide in
three frames. A = eyes half-lidded on you; B = eyes closed. Face-only change: the bed pose,
covers and nightwear are the locked fit. Fade to black follows in the game; nothing else is shown."""
import june_fit as FT
import poses_june as PJ

FRAMES = {
    "A": [dict(eyes="lidded", brows="relaxed", mouth=m, blush=2) for m in ("open1", "open2", "open3")],
    "B": [dict(eyes="closed", brows="relaxed", mouth=m, blush=2) for m in ("open1", "open2", "open3")],
}
CHOSEN = "B"      # the person, 8 Dec: eyes closed


def frame(oid, opt, i):
    old = PJ.POSES["bed_B"]
    PJ.POSES["bed_B"] = dict(old, face=FRAMES[opt][i])
    try:
        return FT.fit(oid, "bed_B")
    finally:
        PJ.POSES["bed_B"] = old
