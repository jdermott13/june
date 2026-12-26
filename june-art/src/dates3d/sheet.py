"""python sheet.py <game dir>: the eight stills with all twelve faces -> assets/sheet_dates.png + assets/dates.json (same layout as before)"""
import sys, pickle
from make import *
from multiprocessing import Pool
ORDER = ["walk", "icecream", "diner", "drivein", "drive", "dance", "picnic", "dinner"]; FACES = ["neutral", "happy", "beaming", "bashful", "wink", "surprised", "kiss", "down", "pouty", "flirty", "anxious", "blink"]
def job(n): d = one(n); return n, {f: face(n, d, f) for f in FACES}
if __name__ == "__main__":
    with Pool(4) as p: P = dict(p.map(job, ORDER, 1))
    sh = Image.new("RGB", (4 * 181, 2 * 237 + 60)); meta = {}; px = 0; py = 2 * 237; rowh = 0
    for i, n in enumerate(ORDER):
        x, y = i % 4 * 181, i // 4 * 237; base = P[n]["happy"]; sh.paste(base, (x, y)); A = np.array(base).astype(int); m = np.zeros((H, W), bool)
        for q in P[n].values(): m |= (np.array(q).astype(int) != A).any(axis=2)
        ys, xs = np.where(m); x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max(); w, h = int(x1 - x0 + 1), int(y1 - y0 + 1); meta[n] = {"bg": [x, y], "at": [int(x0), int(y0)], "size": [w, h], "faces": {}}
        for fc in FACES:
            if fc == "happy": continue
            if px + w > sh.width: px = 0; py += rowh + 1; rowh = 0
            if py + h > sh.height: s2 = Image.new("RGB", (sh.width, py + h + 1)); s2.paste(sh, (0, 0)); sh = s2
            sh.paste(P[n][fc].crop((x0, y0, x1 + 1, y1 + 1)), (px, py)); meta[n]["faces"][fc] = [px, py]; px += w + 1; rowh = max(rowh, h)
    sh.save(f"{sys.argv[1]}/assets/sheet_dates.png"); json.dump(meta, open(f"{sys.argv[1]}/assets/dates.json", "w")); print(sh.size, {k: v["size"] for k, v in meta.items()})
    o = Image.new("RGB", (4 * 372 + 12, 2 * 440 + 12), (250, 242, 226))
    for i, n in enumerate(ORDER): o.paste(P[n]["happy"].crop((0, 22, W, H)).resize((360, 428), 0), (i % 4 * 372 + 12, i // 4 * 440 + 12))
    o.save(f"{OUT}/eight.png")
