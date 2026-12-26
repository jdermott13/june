# Art pipeline (carried over from a previous project)

Starting point for drawing the housewife character in code. Taken from an earlier
pixel-art game; only the general-purpose parts were kept.

## What's here
- `src/forms.py`: renders a character from smooth 3D-ish body forms, lit and quantized onto colour ramps, with outlines. Needs numpy, scipy, Pillow.
- `src/front.py`, `src/side.py`, `src/rig_side.py`, `src/poses.py`: the previous heroine's front view, side view, side-view rig and pose/animation library. The front view has no rig yet.
- `src/garment.py`: the "paper doll" clothing system (Cover, Strap, Shape). `garments_heroine.py` is the base-layer example; `garments_fabric.py` + `mock_fabric.py` show fabric/sheer garments.
- `tools/sprite_lint.py`: automatic checks (palette, pinholes, outline, seams, layering, coverage/no nudity, adult proportions, face lighting...). `src/test_lint_catches.py` proves each rule fires.
- `tools/packet.py`: builds one-image review sheets with lettered variants.
- `src/check_locked.py` + `locked/`: golden images so approved art can't drift.
- `docs-from-previous-project/`: the method (GROUNDWORK), the rule log (ART_RULES) and rig/garment notes.
- `examples/`: what a review packet looks like.

## Status (checked 2026-12-06)
- `check_locked.py` reproduces both locked sprites pixel for pixel.
- `test_garments.py` and `test_lint_catches.py` (15/15) pass.
- `lint_heroine.py` and `tools/check_all.py` still reference the old game's armor sets and folder layout; they need adapting.

## Left out on purpose
The old game's armor/weapons/enemies, its reverse-engineering tools and third-party reference images.
