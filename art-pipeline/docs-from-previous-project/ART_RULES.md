# Earlier game: Art Rules

> From an earlier pixel-art game. Paths such as `art/heroine/src/` are that game's; here the code is in `art-pipeline/src/` and `art-pipeline/tools/`.

Every correction the user gives is written here once. If it can be checked by
code, it gets a rule id and a linter check (`tools/lint/sprite_lint.py`), so
it is caught before review and never has to be pointed out again.

**Before anything is shown for review:** `python3 tools/check_all.py` must pass.

## Checked automatically
| Id | Rule | Came from |
|---|---|---|
| R-PAL | Every pixel is a colour from a palette ramp or an outline colour. | Style lock |
| R-PIN | No background pixel shows through inside the sprite. | Front v5: pinhole between arm and waist. Also found by the linter in run frame 3, where filling one hole boxed in the next; holes are now filled until none are left. |
| R-SPECK | No stray pixels sticking out of the silhouette. | Side v1 draft: stray hair pixels |
| R-OUTLINE | The silhouette is fully outlined in its material's line colour. | Style lock |
| R-SEAM | Forms of the same material blend where they join (no jump of more than 2 tones) unless the shadow is declared on purpose. | Front v2: visible seams where the thighs meet the pelvis |
| R-LAYER | Clothing is only painted on the forms it sits on, never over a limb in front of it. | 32px side view: arm glitching through the waistband. Also found by the linter in the jump, slash, shoot and cast frames, where the halter strap crossed the raised arm. |
| R-ATTACH | Pieces that should connect do connect (straps reach cups). Checked as a maximum number of separate pieces per material. | Front v7: halter straps not reaching the bra |
| R-SYM | Front views mirror across the centre (within 4%). | Front v1: noodle arms, uneven shapes |
| R-PAIR | Paired forms read the same (both cups, both breasts). | Front v4: bust change only read on one side |
| R-COVER | Private zones are covered by a clothing material in every pose and outfit. No nudity, ever. | Content rules |
| R-ADULT | At least 5 heads tall (measured outline to outline). | Content rules: no chibi bodies |
| R-FACE | The face is lit at least as brightly as the body. | Front v2: face so dark it reads as evil |
| R-WRIST | The wrist bends no more than 20° in any animation frame. Weapons are aimed by turning them in the grip (`grip`), not by bending the wrist. | Slash, 26 Nov: wrist bent unnaturally through the whole cut |
| R-FACEVIS | A limb or prop never hides her face (at least 80% visible). In animations, one passing frame mid-swing is allowed, never two in a row or a held pose. | Slash pass 2: raised arm ran up across her face |

The proof is `art/heroine/src/test_lint_catches.py`. It breaks the approved art in each of these ways and checks that the right rule fires.

## Style notes (not checkable, applied by hand)
- **Eyes:** 4px wide, one row tall, arched lash and brows. No lower lid, no grey inner pixel, no outer lash flick.
- **Jaw:** round toward the chin, not balloon-shaped.
- **Shoulders:** flow into the arms. No ball joints. The arm–torso shadow starts at the armpit.
- **Hair:** natural, with pointed uneven ends, strand clumps and a broken sheen. Never a helmet.
- **Bust:** layers over the upper arms in front views.
- **Straps and strings:** 1px wide, in the garment's own mid tone, darker where they tuck under hair.
- **Lighting:** front views lit from the upper left. Side views lit from the upper front, so the light flips with the character.
- **Raised arms:** the near (camera-side) arm draws in front of the head and hair when raised past the shoulder. Overhead, it goes past vertical toward her back so it frames her face, not covers it.
- **Attacks read as controlled:** big swings move through one continuous arc in one direction, with anticipation (raise and hold), the strike and a follow-through. No wild back-and-forth.
- **Cuts follow real mechanics** (26 Nov, from fencing sources):
  1. Chamber: elbow bent about 115°, upper arm up behind the head, sword turned in the grip so the blade lies back over the shoulder (wrist straight).
  2. The elbow leads forward, then the forearm whips open around it.
  3. Contact with the arm extended for reach (elbow under about 10°).
  4. Through: the arm stays long as the blade drops.
  5. Recover: the elbow bends again, drawing the sword back to guard.
  She steps in with the sword-side foot. The elbow is never straight the whole way.
- **Arms over the head:** a raised arm crossing her neck or head gets a thin shadow edge, so skin on skin still reads as an arm.
- **Side profile:** forehead, a one-pixel nose tip, a step in under the nose, lips, then a chin that steps back toward the neck. Never a straight vertical front edge, which reads as a snout (side v1).
- **Head snap:** small head tilts (4° or less) move the head in whole pixels without rotating, so her small face never shimmers. Only big action tilts rotate it.
- **Hair frames the face:** the fringe and side lock only sway back, and only half as much as the rest of the bob, so hair never slides over her face.
- **Fast cycles get posed bounce:** a 6-frame run is too quick for the springs alone, so run keys add posed bust and hair bounce (`bust_lift`, `hair_sx`, `hair_sy`).
- **Weapon grip:** the blade leaves the fist at a true right angle to the forearm's real axis (the forearm tilts 6.8° at rest, so it isn't just 'horizontal'). Outside attacks the wrist stays straight, in line with the forearm, so the hand never flops as the arm swings (run feedback, 26 Nov). In attacks the wrist stays straight too; the sword pivots inside the fist (`grip` in a pose) to aim the blade.
- **Sword arm in the run:** the weapon arm's forward pump stays low (forearm about level), so the straight-wrist blade never points back at her face. In the game, a blade pointing backward is drawn behind her body.
- **Lean direction:** for the body and head, a positive angle tips her forward. Runs, landings and strikes lean into the motion; wind-ups lean back. (An early sign mix-up had her leaning back while running.)
- **Jump arms:** small, balanced moves forward and slightly up for balance. No windmilling.
- **Attack timing:** each attack takes about 0.4 s at the default speed (slash 8 frames at 20 fps, shoot and cast 6 at 14). Players can scale this with the `attackSpeed` slider.
- **Secondary motion:** every animation has bust jiggle and hair sway from the springs. It's subtle, about a pixel, and settles by the end of one-shot animations.
- **Airborne frames:** the sprite never bakes in the jump arc. The game moves her through the air.
- **Taste choices** (size, colour, style) are offered as lettered variants in a review packet, not changed one step at a time.

## Adding a rule
1. Write the user's correction here in one line, with where it came from.
2. If code can check it, add the check to `sprite_lint.py`, give it an id, and add a broken case to the catch test.
3. Apply it to every existing asset and re-lock anything that changes (with the user's approval).

- **Dodges read as a committed lunge or dive, not a slide.** The body leads (torso pitched forward 30–42°), limbs trail, and the weapon points backward along the motion. Afterimages carry the speed; the pose carries the intent.


## Creatures (30 Nov)
The wasp sets the standard. Each body part is a clean rounded form shaded with `orb()` (`game/src/56_monsters.js`): smooth light bands, a lit rim on the upper left, the dark outline on the shadow side, no random speckle. Details are placed on purpose (bands, markings, a glint, a red eye) rather than scattered as noise. Legs on many-legged creatures go behind the body. High contrast so they read at game size in the dark.
