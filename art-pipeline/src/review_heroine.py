"""Build a review packet for the heroine: fresh renders, linted, diffed against
the locked versions. Usage:
  python3 review_heroine.py                 -> ../reviews/packet_heroine.png
  python3 review_heroine.py --example       -> also an example packet showing
                                               the diff box and lettered variants
"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..", "..", "..")
sys.path[:0] = [os.path.join(ROOT, "tools", "lint"), os.path.join(ROOT, "tools", "review")]
from PIL import Image
import sprite_lint as L
import packet as P
import lint_heroine as H
import front

LOCKED = os.path.join(HERE, "..", "locked")
LOCK_FOR = {"heroine front (S)": "front_S_v8.png", "heroine side (E)": "side_E_v2.png"}

def image_of(spr):
    return front.to_image(spr.pixels, spr.w, spr.h)

def items():
    out = []
    for spr, checks in H.views():
        issues, passed = L.run(spr, checks)
        prev = Image.open(os.path.join(LOCKED, LOCK_FOR[spr.name])).convert("RGBA")
        out.append(dict(name=spr.name, image=image_of(spr), prev=prev, issues=issues, passed=passed,
                        mirror="side" in spr.name))
    return out

def face_change_packet():
    """Side view v2 (new profile) against the previous lock v1."""
    its = [it for it in items() if "side" in it["name"]]
    its[0]["prev"] = Image.open(os.path.join(LOCKED, "previous", "side_E_v1.png")).convert("RGBA")
    its[0]["name"] = "heroine side (E) v2: new face profile (boxes = changed vs v1)"
    dst = os.path.join(HERE, "..", "reviews", "packet_side_v2_face.png")
    P.make_packet("Side view v2: face profile", its,
                  notes=["Nose tip, a step in under the nose, lips, then a chin that steps back. Replaces the straight 'snout' edge."],
                  out_path=dst)
    return dst

if __name__ == "__main__":
    if "--face" in sys.argv:
        print("wrote", face_change_packet()); sys.exit(0)
    dst = os.path.join(HERE, "..", "reviews", "packet_heroine.png")
    P.make_packet("Heroine: current state", items(),
                  notes=["Both views re-rendered from source, linted, and diffed against the locked versions."],
                  out_path=dst)
    print("wrote", os.path.normpath(dst))
    if "--example" in sys.argv:
        # A made-up change and a made-up question, only to show what packets look like.
        its = items()
        side = its[1]
        demo = side["image"].copy()
        px = demo.load()
        for y in range(4, 9):
            for x in range(14, 30):
                if px[x, y][3] and px[x, y][:3] == (0x2a, 0x26, 0x38):
                    px[x, y] = (0x3b, 0x36, 0x50, 255)
        side = dict(side, image=demo, name="heroine side (E): EXAMPLE edit, hair sheen raised")
        RAMPS = front.RAMPS
        saved = list(RAMPS["bikini"])
        variants = []
        for label, ramp in (("red (current)", saved),
                            ("teal", ["#0d2a2e", "#14403f", "#1d5a56", "#2a7770", "#3a958a", "#57b3a4", "#82d0c0"]),
                            ("violet", ["#22123a", "#341a55", "#482474", "#5e3292", "#7744ad", "#935fc6", "#b384da"])):
            RAMPS["bikini"][:] = ramp
            cv = front.build(); variants.append((label, front.to_image(front.render(cv))))
        RAMPS["bikini"][:] = saved
        dst2 = os.path.join(ROOT, "tools", "review", "example_packet.png")
        P.make_packet("EXAMPLE packet (made-up change and question)", [side],
                      questions=[{"text": "EXAMPLE: base-layer colour?", "variants": variants, "k": 3}],
                      notes=["Shows the magenta change boxes and lettered variants. Not a real request."],
                      out_path=dst2)
        print("wrote", os.path.normpath(dst2))
