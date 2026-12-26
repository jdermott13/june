"""Render every animation: GIFs (reviews/anim/*.gif) and one review packet
(reviews/packet_animations.png) with onion-skin strips and per-frame lint.
Usage: python3 anim_review.py"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..", "..", "..")
sys.path[:0] = [os.path.join(ROOT, "tools", "lint"), os.path.join(ROOT, "tools", "review")]
import packet as P, sprite_lint as L
import poses as A, rig_side as R, lint_heroine as H, front

def main(questions=(), notes=()):
    out_dir = os.path.join(HERE, "..", "reviews", "anim"); os.makedirs(out_dir, exist_ok=True)
    rows = []
    for name, (loop, _) in A.ANIM.items():
        ims, lint = [], []
        for i, (p, px, cv) in enumerate(A.render_anim(name)):
            ims.append(R.to_image(px, *A.FRAME))
            spr = L.Sprite(name, cv.w, cv.h, dict(px),
                           {(x, y): cv.parts[cv.owner[y, x]][0] for y in range(cv.h) for x in range(cv.w) if cv.owner[y, x] >= 0},
                           front.RAMPS, front.LINES)
            lint.append((i + 1, L.run(spr, H.frame_checks(cv))[0]))
        P.save_gif(ims, os.path.join(out_dir, f"{name}.gif"), A.FPS[name], ground_y=A.GROUND)
        rows.append(P.anim_row(name, ims, A.FPS[name], lint, loop))
    dst = os.path.join(HERE, "..", "reviews", "packet_animations.png")
    P.make_anim_packet("Heroine: side-view animations (pass 3: new face profile, readable run bounce)", rows, questions=questions, notes=notes, out_path=dst)
    return dst, out_dir

if __name__ == "__main__":
    print(main())
