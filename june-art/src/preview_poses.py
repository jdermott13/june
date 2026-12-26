"""Quick look: PYTHONPATH=. python3 preview_poses.py OUT.png name [name ...]"""
import sys
from PIL import Image
import june_pose as P
import poses_june as PJ


def strip(names, k=3):
    ims = []
    for n in names:
        img, cv = P.render(PJ.POSES[n], *PJ.size(n))
        ims.append(P.to_image(img, *PJ.size_turned(n)))
    w = sum(i.width for i in ims) * k + 10 * len(ims); h = max(i.height for i in ims) * k
    out = Image.new("RGBA", (w, h), (90, 90, 96, 255)); x = 0
    for i in ims:
        out.alpha_composite(i.resize((i.width * k, i.height * k), Image.NEAREST), (x, 0)); x += i.width * k + 10
    return out


if __name__ == "__main__":
    strip(sys.argv[2:]).save(sys.argv[1])
