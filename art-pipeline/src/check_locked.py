"""Golden check: re-render both views and compare them pixel for pixel with the
locked references. Run from this folder:  python3 check_locked.py
Any art change must be deliberate: if it fails on purpose, re-lock with --update."""
import sys, os, shutil
from PIL import Image, ImageChops
import front, side

HERE = os.path.dirname(os.path.abspath(__file__))
LOCKED = os.path.join(HERE, "..", "locked")
VIEWS = {"front_S_v8.png": lambda: front.to_image(front.render(front.build())),
         "side_E_v2.png": lambda: side.to_image(side.render(side.build()))}

ok = True
for name, make in VIEWS.items():
    img = make()
    path = os.path.join(LOCKED, name)
    if "--update" in sys.argv:
        img.save(path); print("re-locked", name); continue
    ref = Image.open(path).convert("RGBA")
    diff = ImageChops.difference(img.convert("RGBA"), ref).getbbox()
    print(("OK   " if diff is None else "DIFF ") + name + ("" if diff is None else f" in box {diff}"))
    ok &= diff is None
sys.exit(0 if ok else 1)
