#!/usr/bin/env python3
"""The few pieces of the old hand-drawn sheets the game still needs at start (rooms, gifts, rummy pieces, the bed cover),
packed into assets/sheet_base.png, so the old drawings of June needn't be loaded (23 Dec).
  python3 tools/export_base.py <game dir>      (run LAST, after any other export; safe to run again)
manifest "lazy" = numbers of the sheets that only load if an old drawing is ever needed (game.js sheetOf)."""
import json, sys, os
from PIL import Image
g = sys.argv[1]; A = os.path.join(g, "assets"); mp = os.path.join(A, "manifest.json")
raw = open(mp).read(); m = json.loads(raw); S = m["sheets"]
OLD = [i for i, n in enumerate(S) if n in ["sheet%d.png" % k for k in range(7)] + ["sheet_rummy.png", "sheet_tease.png", "sheet_counter.png"] + ["sheet_v4_%d.png" % k for k in range(10)]]
if "sheet_base.png" not in S: S.append("sheet_base.png")
B = S.index("sheet_base.png"); found = {}
isrect = lambda o: isinstance(o, list) and len(o) >= 5 and all(isinstance(x, (int, float)) for x in o[:5]) and o[3] > 0 and o[4] > 0
def walk(o):
    if isrect(o):
        if o[0] in OLD or o[0] == B: found.setdefault(tuple(o[:5]), []).append(o)
    elif isinstance(o, dict): [walk(v) for v in o.values()]
    elif isinstance(o, list): [walk(v) for v in o]
for k in ("rooms", "props", "shop", "decor", "hol"): walk(m.get(k, {}))
for p in m["rummy"]["props"].values(): walk(p["r"])
for k, s in m["sprites"].items():
    if k.endswith("|sleep_B"): walk(s["r"])          # her bed cover is cut from these
W = 512; x = y = row = 0; at = {}
for r in sorted(found, key=lambda r: (-r[4], r[0], r[2], r[1])):
    if x + r[3] > W: x, y, row = 0, y + row + 1, 0
    at[r] = (x, y); x += r[3] + 1; row = max(row, r[4])
out = Image.new("RGBA", (W, y + row)); src = {}
for r, (px, py) in at.items():
    im = src.setdefault(r[0], Image.open(os.path.join(A, S[r[0]])).convert("RGBA"))
    out.paste(im.crop((r[1], r[2], r[1] + r[3], r[2] + r[4])), (px, py))
for r, refs in found.items():
    for o in refs: o[0], o[1], o[2] = B, *at[r]
m["lazy"] = OLD
out.save(os.path.join(A, "sheet_base.png"))
open(mp, "w").write(json.dumps(m, separators=(",", ":")) if ", " not in raw[:300] else json.dumps(m))
print(len(found), "pieces,", out.size, "lazy", OLD)
