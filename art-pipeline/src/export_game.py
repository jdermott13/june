"""Export the heroine for the game: one atlas PNG plus a JSON describing every
animation (frames, fps, loop, named segments, per-frame weapon grip).
Usage: python3 export_game.py <out_dir>   (the game build calls this)"""
import json, os, sys
from PIL import Image
import poses as A, rig_side as R, front
from bow_rig import arm_mask

def segments(name):
    """Named frame ranges from the animation's key list (e.g. jump: rise, apex, fall)."""
    loop, seq = A.ANIM[name]
    out, i = {}, 0
    for k, hold in seq:
        if k not in out:
            out[k] = [i, i + hold - 1]
        elif out[k][1] == i - 1:          # same key held on: extend the range
            out[k][1] = i + hold - 1
        i += hold
    return out

def export(out_dir):
    os.makedirs(out_dir, exist_ok=True)
    fw, fh = A.FRAME
    frames, meta, arms = [], {}, []
    for name, (loop, _) in A.ANIM.items():
        idx, grips, gripsF, bow = [], [], [], []
        for p, px, cv in A.render_anim(name):
            bow.append([round(float(p.get("bow_draw", 0.0)), 2), 1 if p.get("nocked", 0) > 0.5 else 0])
            idx.append(len(frames))
            frames.append(R.to_image(px, fw, fh))
            m = Image.new("RGBA", (fw, fh), (0, 0, 0, 0))          # her near hand + forearm: drawn again over a held bow
            for (x, y) in arm_mask(cv, px):
                if 0 <= x < fw and 0 <= y < fh: m.putpixel((x, y), (255, 255, 255, 255))
            arms.append(m)
            for hand, out in (("hand", grips), ("handF", gripsF)):
                (gx, gy), (vx, vy) = R.grip(p, hand, A.ORIGIN)
                out.append([round(gx, 2), round(gy, 2), round(vx, 3), round(vy, 3)])
        meta[name] = {"fps": A.FPS[name], "loop": loop, "frames": idx,
                      "segments": segments(name), "grip": grips, "gripFar": gripsF}
        if any(b != [0.0, 0] for b in bow):
            meta[name]["bow"] = bow            # per frame: [how far the string is drawn 0..1, draw hand on the string]
    # the front view, for the title and character select
    fimg = front.to_image(front.render(front.build()))
    cols = 8
    rows = (len(frames) + cols - 1) // cols
    atlas = Image.new("RGBA", (cols * fw, rows * fh + fimg.height), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        atlas.alpha_composite(f, ((i % cols) * fw, (i // cols) * fh))
    atlas.alpha_composite(fimg, (0, rows * fh))
    rest = frames[meta["idle"]["frames"][0]]
    feet = max(y for y in range(fh) for x in range(fw) if rest.getpixel((x, y))[3]) + 1
    sheet = {"image": "heroine.png", "frameW": fw, "frameH": fh, "cols": cols,
             "anchor": [30, feet],                     # feet centre inside a frame
             "front": {"x": 0, "y": rows * fh, "w": fimg.width, "h": fimg.height},
             "anims": meta}
    atlas.save(os.path.join(out_dir, "heroine.png"))
    arm = Image.new("RGBA", (cols * fw, rows * fh), (0, 0, 0, 0))
    for i, f in enumerate(arms):
        arm.alpha_composite(f, ((i % cols) * fw, (i // cols) * fh))
    arm.save(os.path.join(out_dir, "heroine_arm.png"))
    sheet["arm"] = "heroine_arm.png"
    sheet["gear"] = export_gear(out_dir, rows * fh, fimg)
    with open(os.path.join(out_dir, "heroine.json"), "w") as f:
        json.dump(sheet, f, separators=(",", ":"))
    return sheet

def export_gear(out_dir, frames_h, fimg):
    """Gear overlays (garments_gear.py): for every piece, every animation frame
    rendered wearing it, keeping only the pixels that differ from the bare frame
    (the piece and the outline it changes). Each piece is one block laid out
    exactly like heroine.png (same cells, front view under the frames), the
    blocks side by side, so the game draws a piece with the frame's own source
    rect shifted by the block's x."""
    import garments_gear as G
    fw, fh = A.FRAME
    cols = 8
    ids = list(G.GEAR)
    block_w, block_h = cols * fw, frames_h + fimg.height
    atlas = Image.new("RGBA", (block_w * len(ids), block_h), (0, 0, 0, 0))
    bare = []
    for name in A.ANIM:
        ps = A.secondary(name, [A.plant(p) for p in A.frames(name)])
        for p in ps:
            cv = R.build(p, A.FRAME, A.ORIGIN)
            bare.append((p, R.render(cv)))
    fbare = front.render(front.build())
    out, icons = {}, {}
    for k, gid in enumerate(ids):
        ox = k * block_w
        for i, (p, px0) in enumerate(bare):
            cv = R.build(p, A.FRAME, A.ORIGIN)
            px = R.render(cv, outfit=G.GEAR[gid]["side"])
            diff = {q: c for q, c in px.items() if px0.get(q) != c}
            atlas.alpha_composite(R.to_image(diff, fw, fh), (ox + (i % cols) * fw, (i // cols) * fh))
        fpx = front.render(front.build(), outfit=G.GEAR[gid]["front"])
        fdiff = {q: c for q, c in fpx.items() if fbare.get(q) != c}
        atlas.alpha_composite(front.to_image(fdiff), (ox, frames_h))
        out[gid] = ox
        # inventory icon: the piece's bounding box in the front view
        xs = [q[0] for q in fdiff]; ys = [q[1] for q in fdiff]
        icons[gid] = [min(xs), min(ys), max(xs) - min(xs) + 1, max(ys) - min(ys) + 1]
    atlas.save(os.path.join(out_dir, "gear.png"))
    return {"image": "gear.png", "x": out, "blockW": block_w, "frontY": frames_h, "icon": icons}

if __name__ == "__main__":
    s = export(sys.argv[1] if len(sys.argv) > 1 else "export")
    print(f"exported {sum(len(a['frames']) for a in s['anims'].values())} frames, anchor {s['anchor']}")
