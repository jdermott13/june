"""Heroine side view (E: facing screen-right) at rest. The drawing lives in
rig_side.py; this module is the rest pose, kept for the lock, linter and packets."""
import sys
from PIL import Image
import rig_side
from rig_side import W, H, LIGHT_E, RAMPS, LINES, to_image

def build():
    return rig_side.build(rig_side.REST)

def render(cv):
    return rig_side.render(cv)

if __name__ == "__main__":
    im = to_image(render(build()))
    im.save("side_1x.png")
    big = im.resize((W * 10, H * 10), Image.NEAREST)
    bg = Image.new("RGBA", big.size, (64, 64, 64, 255)); bg.alpha_composite(big)
    bg.save(sys.argv[1] if len(sys.argv) > 1 else "side_10x.png")
