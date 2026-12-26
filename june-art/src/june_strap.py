"""June: you slip the strap off her shoulder and kiss it (review v1, 8 Dec 2026).

Pose: her LOCKED stand_B (hands clasped in front). NEW clothing placement, so HAND-DRAWN (person's
rule, 8 Dec): the grid SLIP says, pixel by pixel, how her dress's shoulder slides off her right shoulder
(screen-left) and bunches on her upper arm, and where the loosened neckline runs down to her armpit.
v2 (person, 8 Dec): the bodice on that side rolled down too, so the top of her bra / set shows; only for the
house dress, gingham and nightgown (not the nightshirt or the Sunday dresses: OUTFITS).
Her bare shoulder comes from the same pose rendered without the dress (her base underwear or lingerie set).
The neckline's centre (collar, pearls, buttons) is left as it is; nothing below her collarbone is shown
except the outer top of her shoulder and upper arm.
"""
import june_fit as JF
import june_pose as P
import poses_june as PJ
import june_react as RX

PN = "strap_A"
PJ.POSES[PN] = dict(PJ.POSES["stand_B"], face="bashful")
ORDER = [PN]
OUTFITS = ("housedress", "gingham", "nightgown")

# x = SX .. SX+13. Legend:  .  her dress as it is   r  her body without the dress (shoulder, upper arm)
#   L  the slipped / rolled cloth's edge   0..6  the cloth rolled down her bust and bunched on her arm, shade on its own ramp (print kept)
SX = 23
SLIP = {
    44: ".rrrrrrrrrrrrrrrrrr",
    45: ".rrrrrrrrrrrrrrrrrr",
    46: ".rrrrrrrrrrrrrrrrrr",
    47: ".rrrrrrrrrrrrrrrrrL",
    48: ".rrrrrrrrrrrrrrrrL5",
    49: ".rrrrrrrrrrrrrrrr54",
    50: ".rrrrrrLLLrrrrrrL4L",
    51: ".rrrrLL6554rrrrL5L.",
    52: ".rrLL65554rrLLL54..",
    53: "LLL6555443LL5554L..",
    54: "L65544433255444L...",
    55: "L54433322444LLL....",
    56: ".LLLLLLLLLLL.......",
}


def _bare(size):
    import june_lingerie as LG
    pose = dict(PJ.POSES[PN])
    if JF.LINGERIE:
        pose = LG._pose(pose, JF.LINGERIE, LG.CHOSEN[JF.LINGERIE], "front")
    return P.render(pose, *size)


def slip(img, cv, o):
    bare, _ = _bare((cv.w, cv.h))
    ramp = JF.RAMPS[o["cloth"]]
    line = JF.LINES.get(o["cloth"], "#2a1a1e")
    pr = o.get("print")
    out = dict(img)
    for y, row in SLIP.items():
        for i, ch in enumerate(row):
            q = (SX + i, y)
            if ch == ".":
                continue
            if ch == "r":
                if q in bare:
                    out[q] = bare[q]
                else:
                    out.pop(q, None)
            elif ch == "L":
                out[q] = line
            else:
                r, k = ramp, int(ch)
                if pr:
                    v = pr(q[0], y)
                    if isinstance(v, tuple):
                        r, k = JF.RAMPS[v[0]], k + v[1]
                    else:
                        k += v
                out[q] = r[max(0, min(len(r) - 1, k))]
    return out


def fit(oid, pn=PN):
    o = JF.recipe(oid, "stand_A")
    img, cv = RX.fit(oid, pn, "front")
    return slip(img, cv, o), cv
