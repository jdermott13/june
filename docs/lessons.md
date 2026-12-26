# June (Enhanced) lessons from phases 4 and 5

_14 Dec 2026. "You" is the game's owner, "I" is Claude._

## What went wrong most often

Most corrections in phases 4 and 5 were things my automated checks passed but your eyes caught. Every move passed its joint, collision and content checks, and still showed flailing arms, jagged leg holes, black ticks on her hips, and lace scattered over her knees. The checks proved a move was safe. They never proved it looked good.

The problems clustered in the same few places:

- **Joints where separate 3D parts meet:** hips, crotch, knees and shoulders. Her pelvis and thighs are separate shapes, so seated and crossed-leg poses needed a lot of hand-tuned cleanup.
- **Mid-move frames**, not start or end poses. The blocky crotch tab, the arm flail and the kneeling hip lines all lived in transitions.
- **Arms against her bust and middle.** Her short stylized arms and full bust leave very little room, so arm paths kept clipping or swinging out.
- **Layers that cross parts:** garter straps, stocking tops, the chemise hem and see-through cloth over her body.
- **Fixes that caused new problems.** Moving one hand to pass the bust check made the other arm flail. A rule meant for sitting also fired when she knelt.

## Rules for checking and reviewing

1. **Passing the checks is not the finish line.** Every move also gets a frame-by-frame look at its motion, not just its end pose.
2. **Look at every frame of a transition.** Glitches mostly live mid-move, so review strips must sample the whole move, including frames 15 to 30 of a sit or kneel.
3. **Compare live vs new on the same frames.** Render both builds side by side so improvements and regressions are both visible.
4. **Try a fix on one outfit or pose first,** show a close-up, then roll it out to everything (your rule).
5. **Full re-check only after approval:** all moves x all outfit combos (52 x 9 now). It must show 0 content fixes and no errors.
6. **Test every pose family a rule could touch.** A seated rule must be tested on kneeling, lying and squatting too, because the kneeling hip lines came from a sit rule.
7. **Never weaken a content check to fix a look.** When a visual fix fights the underwear/no-nipple failsafe, change the art (recolour, re-pose), not the check. Auto mode blocked one attempt like this, and that was right.
8. **Add a check for every glitch type you find.** Useful new ones: arm or hand jumps between frames (speed spikes), hands reaching across her body, 1-pixel bumps along her outline, and lone stray pixels.

## Rules for motion and poses

1. **Hands reach for their own side.** Cross-body reaches past her bust clip or flail. The crossed-legs arm was her right hand going for the far knee. When a cross reach is truly needed, plan it with elbows out and check the whole path.
2. **When a check fails, rethink the pose, not the offset.** Nudging a hand an inch to pass a check moved the problem somewhere else. The move should still make sense as something a person does.
3. **Hands at her face need raised elbows** (out or forward). Her short arms can't get there otherwise.
4. **Keep the motion smooth over time.** Smooth every joint across frames, keep the arm IK continuous, clamp keys, and watch for limbs that flip mid-hold.
5. **Pick the pose that hides the problem when art can't fix it.** Crossing her legs 1 inch further fixed what pixel cleanup couldn't.
6. **Keep feet planted and on the floor.** A foot goal after another foot goal starts from the old goal, and free feet near the floor need the floor guard.
7. **Base state flags on real geometry.** "Seated" now also checks that the thighs are level, so kneeling no longer counts as sitting.

## Rules for drawing her body and clothes

1. **Do the final cleanup in screen space.** Anything that spans several body parts (leg holes on the lap, garter straps, stocking tops, hems) gets drawn as one smooth line on the final image. Painting each part on its own breaks where the parts tilt differently.
2. **Edges are smooth curves.** Leg holes, waistbands and hems get fitted curves with even widths. You read 1-pixel wiggles as jagged.
3. **Seated hips need extra shaping.** Raise the leg holes at the hip bones, curve them in, and run a narrow strip down the middle. Keep the thigh's full thickness, layer the top thigh over the crotch, and add a one-tone shadow under the crossing thigh.
4. **Body under cloth is always behind it.** Arms and hands draw over the cloth unless they're clearly behind it. Where the cloth sits within a pixel of her outline, the outline wins.
5. **Things under sheer cloth show through, tinted.** That covers stockings, belts and straps, but small pieces like clips can read as black specks.
6. **Low-rise cuts follow their own rules.** Tanga and string sides must reach the hip edge even when she sits.
7. **Stray slivers become shading, not holes.** A 1-2 pixel sliver of underwear in a skin seam is recoloured as a dark crease.

## Rules for working together

1. **Left and right mean screen left and right.** That's how you name them. I translate to her own sides in the code and say which arm I mean in plain words.
2. **Subtle, natural changes.** Keep her proportions, prefer natural curves, and don't make big redesigns to fix small things.
3. **When you can't name what's wrong, I give my own critique first.** That's what broke the crossed-legs stalemate.
4. **Show the trade-off with a mock-up** before committing to a direction (like "Lower" leg holes vs the original).
5. **Shared files:** check the shared copy matches the published one, back it up, then merge and bump the app cache so phones get the new build.
6. **A playtest finds what stills don't.** After a publish, your playtest is part of the review, not an extra.

## Honest outlook for invented moves (phase 6)

If she invents whole moves freely and they play right away, I expect many of them to look buggy or off-putting. Small gestures will mostly look fine. Full-body moves would often look wrong.

Why I think that:

- **The 52 base moves took many review rounds with you,** even though I wrote each one carefully and could see every frame. Live inventing gets no review from you before it plays.
- **The checks can't judge looks.** The arm flail passed every check, so an invented move can be safe and still look bad.
- **Seeing herself only helps so much.** At 120 x 200 pixels I missed problems you spotted. A quick image check during play would miss more and use up your plan's usage.
- **The risky areas are exactly where inventions would go:** sitting variations, floor contact, dancing, and reaching across her body.
- **Speed:** a new move takes a few seconds to build and draw before it can play.

What would likely go well: gestures and expressions layered on moves we've already approved (a wave, a shrug, a point, a hand on her hip, a head tilt, a sway while standing). Those only use her arms, head and upper body over a known-good base, and they stay away from her hips and the floor.

What I recommend for phase 6:

1. **Build inventions from approved pieces.** Her brain picks a base move and adds gestures and timing, rather than writing joint goals from scratch.
2. **Add the new looks checks from this doc:** arm jumps, hands crossing her body, and outline bumps. Reject a move that fails, and fall back to the closest existing move.
3. **New moves are drafts.** A gallery lets you approve or reject them, and only approved ones join her library for reuse.
4. **Let me pre-build likely requests offline** (dances, poses, chores), reviewed by you the same way as phases 4 and 5, so most of what she "invents" during play is already polished.
