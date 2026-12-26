"""quick strip: every room view with June at one spot (dev aid)"""
import sys
from PIL import Image
import rooms as R
import june_fit as F, poses_june as PJ, june_front as J

_c = {}
def sprite(spot):
    oid = spot.get("outfit", "housedress"); pn = spot["pose"]; v = spot["view"]
    k = (oid, pn, v)
    if k not in _c:
        img, cv = F.fit(oid, pn, v)
        w, h = PJ.size_turned(pn) if v == "front" else (J.W, J.H)
        _c[k] = F.to_image(img, w, h)
    return _c[k]

def shot(view, spotname, cw="A", S=True, **kw):
    sc = R.scene(view, cw, S, **kw)
    sp = sc.spots[spotname]
    return R.compose(sc, sp, sprite(sp))

if __name__ == "__main__":
    S = "--flat" not in sys.argv
    picks = [("kitchen_stove", "stove"), ("kitchen_sink", "stand"), ("dining", "sit"), ("living_couch", "sit"),
             ("living_radio", "sew"), ("bedroom_bed", "bed"), ("bedroom_dresser", "model")]
    ims = [shot(v, s, S=S) for v, s in picks]
    out = Image.new("RGBA", (len(ims) * 186, 240), (36, 34, 42, 255))
    for i, im in enumerate(ims):
        out.alpha_composite(im.crop((0, 0, 180, 236)), (i * 186, 2))
    out = out.resize((out.width * 2, out.height * 2), Image.NEAREST)
    out.save(sys.argv[1])
