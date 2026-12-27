# June (Enhanced): the branch of the June game with an AI brain

- `game/`: copied from june-game/game v4.5 (12 Dec 2026). Own save key `june-enh.save.v1`, own SW cache `june-enh-p1a`, name "June (Enhanced)" / "June+". Main game untouched.
- Preview artifact (private): https://claude.ai/artifact/JkHF3grQ6mCQ8FZZTHJXXf (slug 8fb65953-5379-48f8-a36f-387e5e774112), declares `sample`, `db`, `user` (phase 2).
- phase0/: the Claude-access test page.

## Phase 1 (12 Dec): typed Talk (game.js, section "June (Enhanced) phase 1")
- Talk (and tapping June) opens a text bar above the dialogue box. "..." = old Talk options; x = close. No Claude (outside the viewer, declined, or Settings "Use the old Talk options") -> old menu.
- First message asks his name (S.enh.name, editable in Settings). Recent chat S.enh.chat (last 16 exchanges kept; phase 2 adds real memory). Settings: clear recent chat.
- chatPrompt(): personality (shy in intimate moments, clear yes, secretly kinky), love stage, room/activity/outfit/underwear/today, fade allowed or not, 4 voice samples from data.js, rules (no asterisks/brackets/emoji/narration; ASCII), list of actions she may start (talk/touch/act options open now, minus word-only talk options, menus and gifts; fades only if allowed) and outfits. Reply JSON {beats[{face,gesture,say}], action, outfit, love}.
- modelTier default, cache false. chatClean() strips *x*, [x], (x), emoji, non-ASCII. Gestures map to existing fx (CHAT_GESTURES); in bed/asleep only particles.
- action -> doAction(a, now, beats): her words replace the scripted line; pose, love, fade, lead-up and limits run as usual. outfit -> changeInto(). Else love delta -1..2 (positive via paced()).
- Tests: tools/t1.py, t2.py (Playwright + fake sample; serve a copy of game/ from /home/user/enh/game on :8766).

## Phase 2 (12 Dec): her brain (game.js section "June (Enhanced) phase 2"; data.js section at the end)
- plan() asks brainSlot(): a place you asked for (S.brain.pos, 30 min) > the anchor (ANCHORS: breakfast, lunch, supper, welcome, dinner, getready, bedtime, asleep, sunday) > her chosen activity (S.brain.cur) > the old schedule. Walking between rooms uses the existing walk out / walk in.
- Free-time options BRAIN_OPTS (20, incl. new ACTIVITIES coffee, letter, magazine, radio, dance, soup, scrub, mirror, liedown, nap, find_him; all on existing spots/poses). Needs (tired, hungry, lonely, messy, bored, sore) are plain code (NEED_BASE + each option's sat per hour).
- Thinking (quick tier): activity ends while he's there, he walks in, a need passes 80 (max one per 30 min), quiet with him 2.5-5 min (she may start talking), she found him, he left (only if half the budget is left). Morning plan (1 call) gives blocks she follows for free when he's not there. Catch-up call on open after 30+ min away writes a diary + her greeting. Nightly tidy squeezes a day's everyday memories into a diary line. Unpinned recent memories fade after 7 days.
- Budget: Settings slider (default 100 background calls a real day, chat not counted); out of budget / no Claude / rate limit -> brainRules() picks from needs + plan + schedule. Settings shows today's counts and average prompt sizes.
- Memory: S.mems (copy in the save) + artifact db `data/users/<user id>/<memory id>` (private per viewer). Layers core (pinned; 3 seeded backstory facts), sig (importance 7+), recent. Memory screen: Settings -> "June's memories and thoughts" (read, pin, edit, delete, add pinned, wipe all unpinned + recent chat; Thoughts tab = log with needs and plan).
- Chat (default tier) now gets memories, needs, plan and last thought; can return move (BRAIN_PLACES), activity, remember. The phase-1 "you can't move yet" rule is gone. Love from chat: +2/-1 per reply as before, positive paced, negative capped at -3 a day.
- Thought bubble (Settings toggle, default on) beside her head; hidden while asleep.
- Tests: tools/t3.py (brain, chat move, quiet start, catch-up, Memory screen, fake db), t4.py (25 simulated hours with and without Claude), t5.py (new activity screenshots). t1.py is outdated (old name flow); t2.py passes.

## Phase 3 (12 Dec): her 3D body (game/body.js; preview screen game/bodylab.js)
- body.js = `JuneBody`: 22 bones (root, pelvis, spine, chest, neck, head; per side clav, upperarm, forearm, hand, thigh, shin, foot, toes; R = her right = screen left). Pose = `{root:{x,y,z,yaw,pitch,roll}, bones:{name:{flex,abd,twist}}}`; `clampPose` (hard = ROM table, natural = 85%; hip flex 125 with knee bent), `fk`, `render(pose,{w,h,ox,oy,phys,face,under})` -> rgba + checks + info (faceShift, faceOn, clamped, ms), `collisions(pose)` (capsules; pushing apart is the phase 4 solver), `Physics` (step(dt, pose, strength, contacts)), `DEMOS` (test motions only).
- Forms = june_front.py ported 1:1 as height-field slabs in rest coords, placed by bone matrices; ray cast per pixel (fast path when a bone only turns in the picture plane; analytic ellipsoid/capsule rays; marching for torso/hair/face), 16-subsample coverage, painter order + depth test with slack (SLACK_PAIR keeps the locked layering; from behind limbs use depth only). Torso rides chest/spine/pelvis in 3 overlapping bands. Then the exact locked pipeline: mods, shade (scipy-exact gaussian, numpy rounding), contact shadows, R-SEP by depth jump, underwear paint, outline, face/collarbones/navel stamps (whole px, front only), pinholes.
- LOCK: rest == locked/june_front_base_v2.png pixel for pixel (tools/p3_test.js). Back view (yaw 180): same silhouette as locked/june_back_v1.png, nape curls, back bra/briefs, hooks, seam, spine, dimples, cleft; ~700 px shading differences (light is physically mirrored).
- Physics: springs bust (3.1 Hz, L side 6% quicker), rear (2.5), thighs (4.2, spread outward only), belly (3.6); hair = 3-point chains per side (rolls move, locks shear, back mass sways, fringe only lifts). Limits in px (bust 2 down). Strength = S.enh.phys (0 off .. 1 natural default .. 2 bouncy), slider in Settings + preview screen. Contact squish: planes `{n,d,soft,only}`.
- Content rules in code: underwear painted every frame (no switch); checks after physics repaint any uncovered bra/briefs zone pixel and any bare breast pixel within 3.5 px of the apex (body coords). Test sabotage hooks prove both fire.
- Settings: "Body movement" slider + "June's new body (preview)" (moves, faces from the game's face patches, turn slider, bones overlay, live check status). ~22 ms/frame in headless Chrome. The game still draws the approved sprites.
- Tools: tools/p3_test.js (16 checks), tools/p3_lab.py (Playwright, serves /home/user/enh/game on :8766); phase3/ = reference dumps, preview scripts, review/ (sheet + GIFs).

### Phase 3 fix, 12 Dec: seat edge, bust and seat depth (person's review)
- The seat cheeks now grow out of the hip's own back surface (Cheek(s, slab): back z = hip surface - SEAT_BULGE * q^0.8), so there is no step at the rim. Near the top and outer rim their light blends into the hip's light (SEAT_BLEND 0.45).
- Back-only forms (f.back) always count as back-facing. Before this, rim pixels seen edge-on got front normals and showed up as dark specks.
- Seat bulge went from 5.9 to 4.9 px (less round at the front 3/4 view). Bust ellipsoid zc/rz went from 6.4/4.8 to 7.2/5.4 (about 1.4 px fuller from the side).
- Rest front still matches with 0 px different. The back view differs from the locked back in 774 px (it was 710), all at the cheek rims. p3_test ALL PASS.
- Review picture: phase3/review/body_v2_seat_bust.png.

### Phase 3: three-quarter faces (12 Dec, in review)
- body.js now draws every expression itself from the june_face recipes (FACES: the 11 approved picks + down, blink, glow). render(pose, {face}) takes the face name. faceMode "front"/"turned"/"none" overrides the automatic choice.
- Facing you (head turned under 8 degrees) the faces are laid on in whole pixels and equal the approved front faces exactly (p3_test FACES, against phase3/ref/faces_ref.json from faceref.py).
- Turned: each grid column is projected onto a slightly flatter face (FACE_KZ 0.75) so the far eye keeps some cheek beside it. Squeezed columns keep the most important pixel (lash/iris/lips first). The far eye never drops below 60% width (FACE_MINW). The nose is drawn at its projected tip (NOSES.B, the locked two-pixel shape). Features only paint her face's own skin.
- Side locks now hug the cheek at the face edge (Locks ev uses the face surface), so the near cheek shows when she turns. The rest pose is unchanged.
- The lab no longer blits the game's face patches; the body draws the faces.
- Review: phase3/review/faces_3q_v1.png (11 faces x 5 angles), faces_3q_turn.gif.
- 12 Dec: the person approved the 3/4 faces. The wave demo now swings side to side (upper arm turned -90 so the elbow bends across her front). Saved for phase 4: the sway dance needs real side steps with each leg moving on its own (foot planting).

## Phase 4 (12 Dec): motion solver + 48 base moves (game/motion.js, game/moves.js; preview in bodylab.js)
- motion.js (`JuneMotion`): a move is JSON keys of goals ("right_hand": "chin, forward 2 in", "right_foot": "step left 4 in", sit/kneel/lie, lean, look, knees, tiptoe...). Keys are sticky; `pose` resets. Places: on her body (BODY/LEVELS), in the room (ROOM, stand-in WORLD boxes), on him (PLAYER).
- Solver per frame: two-bone IK (analytic, both Euler branches, swivel search scored by joint limits + elbow/knee pole + continuity, numeric polish when limits bite), FABRIK + numeric spine reach when an arm is too short, look-at split neck/head, capsule self-collision push, hard joint limits, planted feet (sole touching point pinned, heel/ball re-aim), free feet never dip below the floor (floorGuard), balance (centre of mass vs support; hip fix smoothed over time; walking = side-to-side only).
- Checks on every frame (summarize): limbs through each other > 1 px, off balance > 1 px, feet sinking/floating/sliding > 0.6 px, can't reach (> 6 px, or > 3 px for 3 frames), arms hiding > 20% of her face. Content checks (underwear repaint, no-nipple) run in every baked frame.
- Baker: draws frames with the body springs a slice at a time (12 ms per animation tick in the preview), loops warm up one cycle. Canvas tall 120x200 or wide 214x200 (lying).
- moves.js: 48 moves in 10 groups. All 48 pass every check (tools/p4_checkall.js). pick_up kneels (her stylised arms are too short to reach the floor from a squat). Hug reaches up to his neck (he's taller).
- Preview screen: Settings > June's new body: Move list grouped (+ the phase 3 test motions), Face (her own or forced), Turn her, Body movement (re-bakes), Speed (normal/half/slow), Play again, bones. Last 4 baked moves are cached.
- Speed (headless Chrome, phone size): a move is ready in 1-6 s (solve 0.05-1 s + drawing ~60-75 ms a frame), then plays at 60 fps. CPU x4 slower: ~10 s for a curtsy. Phase 8 should bake the moves it needs ahead of time (e.g. while she's off screen).
- Tools: tools/p4_checkall.js [moves], p4_strip.js out.png moves N, p4_frames.js outDir [moves], p4_review.py framesDir outDir gifs, p4_lab.py (browser check). tools/p3_test.js still ALL PASS.
- Review: phase4/review/ (moves_sheet_1..5.png, GIFs, preview_screen.png).
- Review round 1 fixes (12 Dec, person's screenshots): hip helpers in body.js (fk adds M.hipR/L = pelvis + thigh angles x HIP_SHARE 0.6; the thigh form is split at HIP_CUT 95, top half rides the helper) so thighs flow out of the hips when sitting/crossing; back leg opening `backLeg()` meets the front legLine at the hip sides, thigh backs get briefs too (no glitchy leg holes in turned views); bust colliders (COLLIDERS entries with id bustR/L on the chest bone) — an upper arm on its own side may rest against the bust, an arm reaching across must pass in front (pushApart swings the elbow out); twirl uses fixed arm angles (TWIRL_ARMS); hug goes round his chest (no tilt); bed-edge sit spreads knees slightly with feet under them (SIT_SPREAD, feet0); fixed a planFeet bug (a second foot place goal started from the old floor spot) and free feet never dip below the floor (floorGuard). Before/after: phase4/review/fixes_before_after.png.
- Review round 2 + publish (12 Dec): knee helper bones (M.kneeR/L = thigh + half the knee bend, KNEE_SHARE 0.5; thigh end from KNEE_CUT 107 and calf top above CALF_CUT 118 ride it) so knees round over instead of a ledge; cross_legs left hand on her own thigh; hug arms back up round his neck with spineReach skipping side bend when both hands reach (and no back arch past -3); hug press made gentle (plane at player.z-7, soft 0.35) so her bust no longer spreads. Stretch arms go up the sides. All 48 pass, p3_test ALL PASS, browser check clean. Published as version 1797119492-0a6e.
- Review round 3 + publish (13 Dec): back of her briefs reverted to the seat curve (back view == phase 3, 0 px); the back leg opening only blends toward the front one in turned views (TURN). motion.js: bustHits = exact check of each arm part (tapered tubes) against the drawn breast ellipsoids (front/cleavage strict, outer side/underneath 3 px give), skipped when she faces away; waistHits = an arm's centre line sunk into her waist; key field `elbows: "out"` (down and out at her sides) or `"front"` (forward, hands at her mouth); arm poles and pushApart directions now turn with her facing (yawVec; elbows used to point into her front in back views); a pushApart pass is undone if it leaves her arms more tangled. body.js: a forearm/hand over her torso or bust gets the separating outline from a 2 px depth gap (SEP_ARM). Re-posed: pouty (forearms folded under her bust, like the hand-drawn pose), stir_bowl, flowers (bouquet at her waist, lifted to her nose), sweep (broom on her right side), surprised (elbows front), blow_kiss, hand_over (free hand above her bust), cross_legs, pick_up. Limit: her short arms + bust mean hands at her face need the elbow raised out or forward. All 48 pass, p3_test ALL PASS, browser check clean. Close-ups: phase4/review/round3/. Published as version 1797139494-ef17.

## Phase 5 (13 Dec): clothes on the 3D body (game/clothes.js)
- JuneClothes.Outfit(id): the 6 locked outfits (housedress, gingham, sunday_navy, sunday_turquoise, nightgown, nightshirt). Painted bodice/sleeves/prints are the locked june_outfits.py / june_back.py tests run in rest body coords, so they follow every bone. Shoes are small forms on the foot bones.
- Skirt = cloth mesh (48 around, ~2 px rows) skinned to chest/spine/pelvis/thighs, solved with position-based dynamics (6 iterations, leg collisions, room boxes, floor). At rest it renders through the locked skirt functions, so standing looks like the locked sprite.
- body.js takes opts.garb hooks (forms, slack, mods, smoothPre, shadows, paint, postOutline, postStamps, final). tools/p3_test.js still passes.
- motion.js Baker: opts.outfit, opts.allowHike. Move key field grab:{right,left} pins the nearest cloth to that hand. Without allowHike a held hem can't rise above mid-thigh.
- New moves (group "Clothes"): lift_hem, skirt_swish, smooth_skirt; curtsy holds the skirt. 51 moves.
- Checks: tools/p5_rest.js (rest vs locked refs), tools/p5_check.js (content + NaN + swing per move), tools/p5_frames.js (frame dumps). Review files: phase5/review/. Phase-4 backup: phase5/p4_backup/.
- Round 2 (planned): lingerie sets, stockings/garters, chemise, robe.
- Round 1b (13 Dec, after review): sitting drape. When the bones a skirt point rides tip far over (thighs when sitting/kneeling), its target settles onto her legs (restC, flare kept 0.8 gathered / 0.3 pencil) and Skirt.lapDrape lays each front column at its own cloth length over the lap, then hangs the rest down over her knees. Raised thighs get fatter collision capsules (LAP) plus hip helper capsules; cloth caught under a raised thigh goes over the top (capPushTop, crossed legs). skirt>thigh slack grows to 12 only while a thigh is raised.
- Hem lift rule (person 13 Dec): move field hike:"waist" + Baker opts.tier. Full/shirt skirts go up to her waist at tier 3 (Head over heels, JuneClothes.LIFT_TIER); below that, and always in the pencil skirt, mid-thigh. When lifted high she gathers the hem itself between her hands. New move lift_hem_high (52 moves). Lab: "How close she feels" picker.
- Round 1c (13 Dec): seated pencil skirt rests just above her knees (SHORT 0.8 of its lap path, HANG 0.1; from ~0.83 it slips over the knees, a bistable point). Dress covers her shoulder tops (neckOk d > 8.6, except lowyoke; rest unchanged). Modesty: in everyday seated/kneeling moves (thigh raised, hike not "waist"), briefs pixels below the waist on the front are painted as the skirt's shadowed fold. Jitter: capPushTop now decides over/under from the target spot (not the point's own spot, which flipped every frame) and is off while she holds the cloth; drawn mesh goes through Skirt.steady (sub-pixel smoothing, STEADY 0.3). Seated flicker now matches her body's own.

### Phase 5 round 1d + 1e (13 Dec)
- 1d: at "Head over heels" (tier 3) everyday moves drop the modesty limits (clothOpts.natural; full skirts can lift to the waist). Lower tiers keep them. Scenes keep their own allowHike switch.
- 1e (smoothness pass, motion.js):
  - compile() runs a gaussian over every pose channel (SMOOTH 1.3 frames) in 3 shrinking rounds. After each round: feet are replanted, floorGuard runs, and spreadPush eases self-collision pushes in and out over ±4 frames. Heights glide; she no longer stops dead at each key. Use opt.raw to skip.
  - Swinging legs get a light extra smoothing; planted legs are untouched.
  - Arm IK: prefers the previous frame's arm (PREV_W). When the first answer misses, it polishes from several starts (the frame before, a no-continuity answer, a straight-up arm). Overhead goals no longer flip to a wrong, clamped branch (Stretch bug).
  - Hand goals are clamped to reach on keys too. Before, they were clamped only between keys, so hands crept short and then snapped on the key. On a key the real shortfall is still reported.
  - Two-hand reaches: the second hand's spine bend also counts the first hand's goal, and the first arm is solved again afterwards. Before, one hand's bend could leave the other off target by up to 16 px, unmeasured.
  - pick_up: its hand-at-waist key is now forward 3 in (was 4), so the arm can reach.
- Results:
  - Joint pops went from 33/52 moves to 6 small leg ones: walk knee at lift-off, kneel_up/pick_up feet, twirl foot, jump landing.
  - Cloth flicker is down about 26% (housedress, turquoise, nightgown), with no move worse.
  - p4_checkall: 51/52 pass (get_up has a 1.2 px foot slide).
  - p3_test ALL PASS; p5_rest unchanged.
  - p5_check (15 changed moves × 6 outfits): ALL OK.
- Compile is slower: stretch about 3.6 s in Node (was 1.2). Phase 8 should pre-bake.
- Tool: tools/p5_smooth.js [outfit|-] [moves] (pop + cloth-jerk report). Review GIFs: phase5/review/round1e/.

### Phase 5 round 1f (13 Dec): the person's nitpicks on 1e
- **Reach high, waist:** for 2 frames, as she came down off tiptoe, her briefs showed through the back of the skirt. This happened in every outfit; the cloth was trailing her seat by up to 9.6 px.
  - Fix: garb.slackBack. Seen from behind, a skirt nobody is holding gets +5 depth slack over the thigh, seat and torso. body.js uses it on back-side pixels.
  - Also: the skirt's drawn normals ease over frames (Skirt.ns, NSTEADY 0.4).
  - Also: the waistband rows take light from the spine and only part of the cloth bend (BEND_TOP), and the edges under the waistband resist bunching (WAIST_FIRM).
- **Tight-skirt key variants:** a key may carry `tight: {...}` overrides, used when the outfit's skirt is a pencil skirt. compile(move, {outfit}) picks them, and bodylab passes the outfit.
  - Curtsy (turquoise): a subtle pinch at her sides.
  - Lift hem / lift hem high (turquoise): hands at her sides by the hem.
- **Pencil roll:** Skirt.roll. A pencil skirt held by her hands rolls up, with the hem following the grip height. It goes no higher than HIKE_Y below Head over heels, and up to top+HIKE_WAIST+ROLL_BAND at tier 3 (allowHike: higher). liftLimit is now "waist" at tier 3 for every outfit.
- **High lift:** full skirts also bunch the middle row (NV/2) into her hands (BUNCH 0.75), and the hands are raised 1.5 in. The fold rides up, so long skirts reach her waist.
- **Surprised:** reverted to the earlier look. PREV_W 0.0015 had pushed her right arm onto a raised branch; PREV_W is now 0.0004. The overhead seed only applies to goals more than 26 px above the shoulder. Stretch is still fixed.
- **Thin underwear slivers:** a 1-2 px sliver of underwear between dress pixels is painted the dress shade (final()). This fixes the bra band under a pressed bust.
- **Checks:** p3 ALL PASS. p5_rest: back total +6 px. checkall 51/52 (get_up). p5_check on 13 moves × 6 outfits: ALL OK.
- Review GIFs: phase5/review/round1f/.

## Phase 5 round 2 (13 Dec): lingerie, stockings, chemise, robe (game/lingerie.js)
- JuneLingerie.Layer({ set, hose }): her underwear layer. Sets = the locked picks (june_lingerie.CHOSEN: black B, red A, ivory B, blue A, emerald B), ported shape for shape in rest body coords (bra/briefs/back cuts, lace rosettes, dots, bows, gold rings, boning, halter nape bow). Hose A (black stockings, black lace garter belt) / B (white sheer stockings, white belt with bows), one strap per leg, no back seam.
- body.js hooks: garb.under (ramp), garb.underPaint (replaces the base cottons), garb.cover (the set's own zones for the underwear check), garb.alpha (see-through pixels). Core zones MIN_COVER (groin, seat cleft) + bust apex are always checked and only OPAQUE cloth counts there (sheer/_hose ramps don't). No change for the 6 round 1 outfits (frame hashes identical).
- Chemise (in the colour of her set; lilac over her cottons) and robe (black, worn open) are cloth outfits in JuneClothes.OUTFITS (chemise, chemise_<set> hidden, robe). New skirt fields: hw (width table), open (front opening, robe), flatHem, cling + clear (a slip that hugs her). rasterSkirt with o.sheer leaves a note instead of covering her (out.sheer); lingerie.js tints what's underneath in final(): skin -> sheer ramp, her set -> one tone darker, stockings/belt -> blended (registered as under_mx_* so checks know them), trim/lace edges opaque; cloth hanging clear of her is drawn see-through (alpha 120-185). Robe: june_v4 robe_hang look (folds every 5 px behind, light panels).
- motion.js Baker: opts.lingerie; JuneLingerie.resolveOutfit picks chemise_<set>; JuneLingerie.merge(layer, outfit garb). Lab: "Underneath" + "Stockings" pickers.
- Small deviations from the 2D lock: lace holes and the ivory mesh panel keep clear of the rig's own bust apex points (ivory 17 px, black 2 px differ).
- Checks: tools/r2_rest.js (rest vs 2D refs in phase5/round2_ref), tools/r2_frames.js (bake moves in any combo), tools/r2_lab.py (browser). 15 moves x 9 combos: content checks 0 fixes. Review: phase5/review/round2/. Backup of the files before round 2: phase5/round2_backup/.

## Phase 5 round 2c: seated underwear, crossed legs, garters (14 Dec, approved + published 1797222372-3245)
- body.js lapSmooth (end of lapFinish, facing you): leg-hole edge smoothed on screen. With legs crossed (LEG_ASYM >= STRIP_KEEP 0.25, CROSS = side of the raised thigh), each side is a least-squares parabola from the V tip, ignoring columns hidden by her arm. Outline joined on steep drops. The crotch strip keeps its drawn shape on the plain sit; when crossed it is a "tooth" run straightened, or kept as-is if it is a short stub. Briefs turned to skin are recorded in cv.lapSkin (never in the MIN_COVER core zone); the content check follows that.
- lapSlivers: 1-2 px core-zone slivers in the crossed-thigh seam stay cloth, in the darkest tone (person chose this over a pose change; painting them as skin is not allowed).
- moves.js cross_legs: right foot "in 1 in" so the top thigh covers the crotch.
- lingerie.js: lapFinish gets the set's main + sheer ramps. Low-rise tanga/string ignore the seated cut past |x-CX| 12. hipReach() fills a seated tanga band out to her hip edge. Seated stockings sit WELT_SIT 8 lower with a WELT_CURVE 3 dip. Seated garter straps are one screen line from the belt edge to the welt front, with a clip/bow. When crossed, both thighs' stocking tops are lines square to each thigh's screen direction, and bare hip/lap skin past them gets stocking.
- Review sheets: phase5/review/round2b/.

## Phase 5 round 2d (14 Dec): playtest fixes
Published as 1797225583-9e5c (sw cache june-enh-p5r2d). Backup of the files it replaced: phase5/round2d_backup/.
- lingerie.js hipReach: the seated black lace side band fills right to her hip outline.
- moves.js cross_legs t1.5: her right hand (screen left) rests on her own thigh ("thigh, up 1.5 in, forward 2 in, in 0.5 in") instead of reaching across to the far knee, which made the arm flail.
- body.js SEATED is scaled by how level the thigh is, so kneeling no longer gets the seated lap leg holes.
- Sheer cloth (chemise/robe), lingerie.js sheerHooks: trunk pixels under the cloth always count as covered (seat in reach_high/twirl, knees in pick_up); the rest-shape fallback only covers her above the cloth's screen bottom per column; the lace hem is only its last LACE_ROWS (3) screen rows; 1-px cloth slivers outside her outline are tucked in (no more broken ticks on her hips).
- Review sheets: phase5/review/round2b/playtest_fixes.png, playtest_fixes2.png.

## Phase 6 (14 Dec): June makes up new moves from approved pieces (game/compose.js, game/looks.js)
Published as 1797258754-3ad9 (sw cache june-enh-p6a). Backup of the files it replaced: phase6/p5_backup/. Review: phase6/review/.
- Approach (person's pick): no free full-body invention. A new move = 1-3 approved base moves in a row (compose.js BASES: 20 standing/seated moves whose legs were approved and whose arms are free) + up to 3 upper-body gestures (GESTURES: 18, written to the phase 4-5 lessons) + face + speed (0.8-1.25). Max 12 s.
- motion.js: move.layers = gesture tracks. A layer fades in/out over the base and only touches hands (its hand path is slerped over the base's in the shoulder frame), elbows, look, head tilt/nod/shake, face, side lean, twist and a small hip shift. Legs, feet, sitting and balance stay the base's. Base moves without layers are bit-for-bit unchanged (pose hashes compared). Baker opts.looks records per-frame pixel stats.
- Gestures to the face/chest have a `via` point ("chest height, out 4 in, forward 3 in"): the hand swings out to its own side first and comes back the same way (from her lap or clasped hands a straight path cut across her bust). Note: "<x> height" places start 6 in out on the hand's side; use body places (belly, chin, chest) for hands near her middle.
- looks.js (new checks, limits measured on the 52 approved moves with tools/p6_calibrate.js): arm/elbow jumps (jerk of hand/elbow relative to the shoulder > 10 px/frame^2; approved max 13.6 in get_up, the old crossed-legs flail 20.6, old stretch flip 69), hand twitch (reversal > 2.6; flail 8.1), elbow flip (> 55 deg a frame; old surprised 83), cross-body hand (> 5 px past her middle), outline spikes/notches and strays (a lone pixel from a different body part than all 8 round it) vs the base move. A composed move may never do worse than its bases' own worst.
- compose.check: phase 4 safety issues not already in the bases + looks + (px) clothing failsafe count must be 0. compose.invent: build -> check -> slow the failing gesture -> drop it -> drop the last step -> closest approved move (word match). Unknown pieces are dropped; if no base move is usable it falls back straight away.
- Gallery (Settings > June's new body > Her new moves): drafts / approved / rejected groups in the Move list; Approve / Reject (Delete for hers). Saved in localStorage "juneEnhMoves1" (this device only). JuneCompose.library() = approved base + own moves (what phase 8 should let her pick from).
- Ask her: one sample call (default tier, prompt ~3.5k chars with the full menu), JSON recipe or {"existing": name}; built and checked in the page (motion + safety checks; pixel/content checks run as it bakes), saved as a draft.
- PREBUILT: 18 likely requests (little dance, shy hello, sassy pose, giggle, flustered, thinking, touched, happy clap, shrug, hooray, tuck her hair, sway and wave, wave/blush/kiss from her seat, cross legs + tuck hair, curtsy + kiss, pose and wink). All pass every check incl. pixel checks in the housedress, 0 failsafe fixes. Not yet run across all outfit combos (waits for approval).
- Known: chaining sit_down -> cross_legs grazes her left hand into her thigh (1.5 px) at 0.2 s, only when chained; cause not found (compile smoothing differs). The check rejects it, so invent drops it.
- Not done yet: typed chat doesn't trigger inventing (the game still draws her sprites until phase 8); she doesn't invent unprompted.
- Tools: tools/p6_calibrate.js, p6_try.js [names|all] [px] [outfit], p6_gest.js base gestures hand, p6_frames.js outDir names, p6_sheet.py, p6_lab.py (browser test with a stand-in brain).

### Phase 6 round 2 (14 Dec): the person's review fixes. Published as 1797260489-5ae3 (sw june-enh-p6b), backup phase6/round1_backup/, close-ups phase6/review/round2/.
- Shrug: hands "chest height, out 5 in, forward 2 in", elbows out (forearms up and out on a diagonal), low swing-out via.
- Seated blush arm wiggle: spreadPush used a stale hand-touch permission, so her nod pushed the hand off her cheek and the push was smeared over 9 frames. For composed moves (ctx.layers) spreadPush now uses each frame's own touches. Also: a layer's elbow direction (pole) fades in with the gesture instead of switching at half way; LAYER_PREV_W 0.003. Base moves: poses identical (hashes).
- body.js drawFace: features never paint over a hand/forearm/upper arm in front of her face (giggle, think, hands-to-mouth base moves). A head pitched more than FACE_FRONT_PITCH 16 deg uses the projected face (features foreshorten and hide under the fringe; curtsy, deep nods). p3_test ALL PASS (front faces 0 px differ). This also changes how approved base moves with a bowed head or a hand at her mouth are drawn.
- New gesture "wink" (locked wink face + head tilt). "Pose and wink" now winks twice.
- Round 3 (14 Dec, person approved all): pre-built moves are approved by default (PREBUILT_APPROVED; a gallery Reject still wins). looks.js counts any drawn pixel (alpha > 0) as her outline (the see-through robe read as bumps). Published 1797263157-c82d (sw june-enh-p6c), backup phase6/round2_backup/.
- Full re-check after approval (tools/p6_full.js, 14 combos: cottons, black+A, red, ivory+B, blue, emerald, chemise (red), robe+black+A, and all 6 dresses/nightwear): 18 new moves = 252/252 pass every check, 52 base moves = 728/728 with 0 clothing failsafe fixes, no errors. Logs: phase6/review/full6_*.log.

## Phase 7 (14 Dec): props (game/props.js). Round 1 published as 1797266073-dfa9 (sw june-enh-p7a), backup phase7/p6_backup/, close-ups phase7/review/.
- props.js (`JuneProps`): smart objects. A prop = JSON form: parts (rod, cone, ball, ellipsoid, disc, bowl (+ fill), box (+ taper), ring) in inches, materials = plain words mapped to new `pr_*` ramps (JB.addRamps), surface patterns (TEX), hold (style fist | upright; point + wrist give, aim at other_hand / floor / another prop's anchor, tip + slide = hand slides along the handle, both-hands slide to keep a broom on the floor), hold1/hold2 (one/two-hand variants), rest.tilt (how it lies when set down), uses, home, size. 17 starter props in CATALOG.
- Moves say what they hold: `move.props = [{ id, hold: "right"|"left"|"both" } | { id, steps: [{ t, hold } | { t, at: place } | { t, drop } | { t, hide }] , aim }]`. id "$item" = Baker opts.item. Changes blend over 0.25 s (quaternion slerp). Props that aim at another prop are posed after it.
- body.js: render(opts.props = { forms (with world matrix M), paint }) rasterizes props after her body (pure depth: her fist covers the handle), then paint adds patterns + edge lines (prop pixel next to a different depth). ARM_PART includes prop: (face stamps never paint over a prop). Exports rasterForm, Union, Clip. Without props nothing changes (p3_test ALL PASS).
- motion.js Baker: plans prop poses for all frames up front (JP.plan) and passes frameProps per frame. opts.item, opts.noProps.
- Checks: JP.checkMove (prop parts vs her body capsules except hands and the holding forearm; head allows 2 px for smelling flowers; floor sink), JP.checkForm (shapes, materials, 1956 words, size vs her: 30 in one hand / 60 in two hands).
- Moves: props on stir_bowl, stir_pot (saucepan on the stove), wipe_counter, dust, sweep, sew, knit, flowers, chocolates, hand_over ($item, he takes it at 1.4 s), pick_up ($item from the floor), put_down ($item, drop). Re-posed for the props: dust (out to her side, looks at you), sweep (both hands nearer her middle so the broom lands by her feet), stir_bowl (spoon hand 1.2 in higher), pick_up (reach 4 in forward). New: hold_item, hold_item_both, show_item. 55 moves; all pass except get_up (old, known).
- Preview: "In her hand" picker (items that the Reach and handle moves use).
- Tools: tools/p7_frames.js outDir names [outfit] [set] [item] [yaw], p7_zoom.py, p7_review.py, p7_lab.py (browser check, 0 errors).

### Phase 7 round 1b (14 Dec, published 1797270686-e541; round-1 files backed up in phase7/r1_backup/)
Fixes from the person's review of round 1:
- Props are drawn on their own canvas AFTER her body and laid over it by depth (`opts.props.composite` in body.js render). Drawing them inside the body pass let the lap clean-up see prop pixels and moved her briefs while knitting.
- Turn slider: the prop plan runs in her unturned frame and the result is turned with her (Baker passes `yaw`), so room places (the stove) stay put.
- Hands at the edges: `hold.fit` "edge" (one hand at the side edge, `wrap` in over it) or "sides" (both palms against its sides). `fitHold` measures the prop's real shape (`solidAt`/`edgeX`). Move keys can say `{6 - spread}` or `{top}` in a place; `compile(move, { item })` fills them in via `JuneProps.fitMove` (without props.js: spread 1.5, top 2).
- Prop checks: a free hand may not pass through a held prop (fine within 0.35 s of a pick-up/let-go, on resting props she works on, and on things aimed at).
- Pick up: kneels, then sits back toward her heels (hips forward -8 in, down 2.1 in, lean 70); kneeling upright her hand couldn't get lower than 7 in. The thing lies at "floor, forward 10 in, out 4 in" (clear of her skirt), is placed with her body at the moment her hand comes for it, and from the grab it moves fixed to her hand, settling into her grip over 0.6 s (GRAB).
- Duster: new part shape "plume" (count tapered strands fanned out, golden-angle spacing): turned handle, knob, brass collar, black ostrich plume.
- Broom: slide through the hands planned over the whole move and smoothed (`slidePlan`); sweep keys chosen so the gap between her hands stays nearly constant.
- Flowers: the hand swings out in front first (ease "in" then "out"); two eased keys in a row made it stop and start. Bouquet held in both hands at the start and end.
- Stir a bowl: hands further apart. Sewing: the needle hand stays in front of the fabric; the left hand holds the hoop's rim (fit edge).
- Checks: p3_test all pass; p4_checkall 54/55 (get_up pre-existing); p7_check 44/44 (+ turned 60, sunday_navy spot checks). New tool: tools/p7_check.js (prop checks without drawing), tools/p7_speed.js (per-frame hand/prop speeds).
- Review: phase7/review/round1b/ (close-ups + gifs, drawn at Head over heels).

### Phase 7 round 1c (14 Dec, preview version 1797678101-b5dd, sw cache june-enh-p7c)
Fixes from the person's round 1b review. Backup of the round 1b files: phase7/r1b_backup/. Review: phase7/review/round1c/.
- Pick up: new key `heels` (0..1, only while kneeling) and motion.js sitBack(): her hips swing back and down round knees that stay on the floor (knee bend about 124); plantLeg/replantLegs aim the knee pole at that floor knee (poleW 30), so the knees no longer splay. The thing lies at "floor, forward 10 in, out {spread + 6} in" (bigger things further out, clear of her knees) and comes up "waist height, out {spread + 3} in, forward {spread + 4} in".
- fitMove now also sizes the props' own "at" places, and timeline() applies it, so plan/checkMove see the same places.
- Stir pot: the pan stands on the stove top ("stove, left 1.5 in, forward 3 in, down 3.6 in"), the spoon in it; the lab's room blocks turn with her (bodylab backdrop) and the stand-in pot block is hidden when a saucepan is used.
- Hand you something: free hand waits at her side while she holds the thing out; goes to her heart after it's taken (seconds 2.6).
- Sew: needle hand forward 5.2 in (forearm touched the hoop fabric).
- props.js partCaps: boxes and discs are now strips across their two widest sides (were one tiny ball), rings 12 segments. A hand going through a record/book/box is caught now. Within 0.35 s of picking up or letting go, the wrists may touch the thing too.
- Checks: p3_test ALL PASS; p4_checkall 54/55 (get_up as before); p7_check 44/44, turned 60 19/19, sunday_navy 13/13; browser lab 0 errors.
- Full re-check after the person's OK (19 Dec, tools/p7_full.js + p6_full.js base): every prop move x every item x 14 outfit combos at tier 3: 616/616 and tier 0: 616/616 (clothing failsafe 0 + prop checks); all 55 moves x 14 combos clothing failsafe: 770/770. Logs: phase7/review/round1c/fullcheck/.

## Phase 8 (19 Dec): the game draws her 3D body (game/stage.js + game.js section "June (Enhanced) phase 8")
Round 1 published as 1797700396-8de4 (sw june-enh-p8a), backup of replaced files phase8/p7_backup/, review phase8/review/round1/.
- stage.js (`JuneStage`, also its own Web Worker): want(d) returns a baked move or null and queues it; 2 workers bake (page slices if workers fail); frames packed into one atlas canvas (cropped), kept for the visit (28 moves) and saved in IndexedDB "june-enh-stage" as PNG + meta (key starts with VER "p8a-1": bump it whenever body/clothes/props/moves change). d = { move, outfit (3D id or null), set, hose, tier, item, yaw, phys, face, hide (prop ids not drawn), fps, look }.
- Face kits (body.js opts.faceKit): crop round her head before the face went on; JuneBody.faceSwap(kit, face) gives the pixels that change for another face (0 px off vs a direct render, tested 60 cases). The game swaps dialogue/mood faces and blinks on baked frames.
- game.js stageFrame(): STAGE_ACT (activity -> move: stove = stir_pot with the room's pot (saucepan hidden), sink = wipe_counter, bowl = stir_bowl, sew/knit, dust, mirror = model_A, playful = cross_legs), STAGE_POSE (sprite pose -> move; null = old sprite, e.g. scenes not rebuilt yet), walking in = walk_away, out = walk_toward. STAGE_AT = [dx, dy] per view|spot measured against the old sprites (tools/align.py: seats dy -4/-5, stove spot dx -30 so she stands at the pot, bed [35,-42]). In-betweens STAGE_BETWEEN (turn_front/turn_around/sit_down/stand_up) on posture changes; walking off waits for them (stageBusy). Bed: lilac cover from the approved sleep_B sprite (from column 50) laid over her, body clipped left of it. STAGE_LOOK: stir_bowl/sew/knit get a look-at-you layer while you talk (same loop timing). STAGE_OWN: jump_joy/sway_dance drop the sprite hop/sway offsets.
- Settings: "Show her new 3D body in the game" (S.enh.sprites = old sprites).
- Speed (headless Chrome): a move bakes in 2-10 s in a worker; first visit to a spot shows the old sprite until ready, later visits load from IndexedDB.
- Tools: tools/p8_bake.js (Node bake like the worker), p8_lab.py (activities in the game), p8_react.py (reactions), p8_gif.py (walk in/sit, stand/walk off, talk at the bowl), oldscene.py + align.py (old vs new alignment). p3_test ALL PASS.

## Phase 8 round 1b (19 Dec): walking, body and words in sync, personality editor
- Never teleports (person 19 Dec): `vis.at` is where she really is; in idle mode it walks toward her spot/scene place at WALK_PX_S (34 px/s) with walk_left/right/away/toward, then the in-betweens (turn, sit down) play. While walking she's drawn at vis.at (no spot offset). If the next move isn't drawn yet: standing targets show her 3D `idle` in place (facing the move's way); others hold her last drawn frame (`stageLast`). Old sprites only before anything is drawn.
- Body awareness: `bodyNow()` (posture from the stage category, spot, facing, current move's `says`, last body move) goes into chat ("YOUR BODY RIGHT NOW") and thoughts. Rule: words and body always agree.
- Body moves in chat: reply field `body` from `bodyMoves(sitting)` = BODY_STAND / BODY_SIT approved base moves + approved own_* gallery moves (+ `turn_away` = idle yaw 180 for 5 s). `bodyStart` -> `bodyAsk`; `bodySpec` (stageSpec hook) plays it once her posture fits and it's drawn (skipped after 12 s undrawn; reset while walking). With the 3D body on, pose gestures map through GESTURE_BODY; only particle gestures stay. `bodyAhead()` pre-draws likely ones when Talk opens. Own moves are sent to the workers as `def`.
- Personality: data.js PERSONA_DEFAULT (traits/short/stages, the person's 19 Dec doc edits); Settings > Her personality saves only differences in S.enh.persona; `persona()` feeds chatPrompt + juneCore. "Clear happy yes" is a fixed rule. CORE_SEED "met at a social" + fixCore() migration.
- stage.js MEM_MAX 40. Review GIFs phase8/review/round1b/. Test tools: tools/p8_gif2.py (in-room walks), tools/p8_body.py (chat body moves with a fake Claude).
- Round 1c (19 Dec, person's notes): skirt lifts added to chat body moves (BODY_TIER lift_hem Content+, lift_hem_high Smitten+; the move itself stays mid-thigh below Head over heels). "turn around" = `turn_around` (back to him), held up to 3 min (TURN_HOLD) until `face_him`, another body move, or she walks; old name turn_away still accepted. Prompt says every listed move is allowed. Review phase8/review/round1c/.
- Round 1d (19 Dec): facing away is a state (`bodyFace`, TURN_HOLD 3 min, extended by moves) separate from body moves. While away, standing moves bake/play at yaw 180 (twirl, skirt lifts... with her back to him); idle/stand also yaw 180. Ends on face_him, walking, a seated posture is not affected. Review phase8/review/round1d/.
- Round 1e (19 Dec, person's notes): gifts: every Give/shop purchase (incl. free notes) counts in S.gifts + S.giftWhen and adds a memory; giftsText() goes in chat, thought and catch-up prompts ("he bought or gave you these, never yourself"). Thought bubble: full thought (up to 240 chars, prompt asks under 180) in a wide cloud across the room, open 10 s + 70 ms/char. Immersion rule: never mention lists/moves/options/the game. Kneel: body `kneel` (kneel_down holds its last frame, cat "kneel_f/_b", kneel_up in-betweens) until `get_up`; facing away works too. Body movement default Gentle 0.5 (PHYS_DEFAULT; one-time migration of the old 1.0 default via S.enh.physV2).
- Round 1f (19 Dec): no repetitive endings (variety rule; trait text no longer quotes "is this alright?").
- Round 1g (19 Dec): 'answer what he actually said' rule; voice samples are tone only.
- Round 1h (19 Dec): Start over now also deletes her memories saved with Claude (they came back on the next load), re-seeds the core memories, clears body/stage state, closes Settings and asks his name again; the confirm button scrolls into view.
- Round 1i (19 Dec): ribbon lines all say pink (the dresser art is a pink ribbon); label 'A pink hair ribbon' (shows in her gift list).
- Round 1j (19 Dec, person: gifts must match): each gift memory quotes what she said (brand/charm/song); GIFT_FACTS (look + where it is) in her gift list; flowers always roses with the 3D body (bouquet prop + vase art); first gift never uses 'another one' lines (GIFT_REPEAT_RX); bracelet has a first-time line (house charm) and later lines are new charms; chocolates = red heart box (matches house art); records: no record player (console radio only), lines fixed; note on office stationery; 'the social where we met'. 3D body doesn't draw the bracelet yet, so she's told she isn't wearing it.
- Round 1k (19 Dec): charm bracelet on her 3D left wrist (props.js WORN: bone-fixed worn things; Baker opts.wear; stage key adds wear; game adds wear on wearsBracelet days; gold band + 2 charms). Chocolates = the flat red box with gold ribbon everywhere: lines, gift facts, and the house decor (pixel grid CHOC_BOX on the console radio replaces the heart sprite).
- Round 1l (19 Dec): bracelet sterling silver (pr_silver; gold read as skin). pr_gold_hi ramp kept as the bright-gold option.
- Round 1m (19 Dec): bracelet bright gold (person's pick, pr_gold_hi); never worn with gloved outfits (Sunday dresses), she knows why.

## Phase 8 round 2 (19 Dec): the lead-up scenes on the 3D body. Updated as 1797714071-d3f3 (sw june-enh-p8r2a, stage VER p8b-1), backup of replaced files phase8/r1_backup/, close-ups phase8/review/round2/.
- New scene moves (moves.js, group "Scenes", `scene: true` lifts the everyday skirt limits; the game only plays them inside the gated lead-ups): bend_counter/hike_counter, bend_table/hike_table (lean 48 / 36, turn 180 in the move, in STAGE_TURNED), perch_up / perch / part_knees / perch_down (counter sit), strap, tie_hair, after_glow. Non-looping ones hold their last frame until the fade.
- New key fields (motion.js Baker): flip 0..1 and roll 0..1 (eased between keys, passed to the cloth), sticky hair ("up") and shoulders ("R"/"both"). stage d gains cs (clothesState), hair, hold (in keyOf).
- clothes.js: flip pins the back columns of a full skirt folded up over her seat (sides hang like a curtain); a pencil skirt rides up (roll) instead. roll uses the pencil roll for full skirts too (thicker band, rolled points held to their target so the band doesn't sag). state.shoulders drops the bodice to OFF_Y 46.2 (strap) / 48.6 (both, bra top shows) with a darker rolled edge, sleeve slid to y 50.5-58. Fix: the half apron no longer paints on her torso below the waist (it showed as a white patch on her briefs in lift_hem_high at Head over heels).
- body.js: opts.hair "up" (HAIR_UP: shoulder curls and nape row gone, locks/back hair clipped at the jaw/collar, a knot behind her head). Faces open1-3 (wake-up mouth).
- game.js: STAGE_POSE maps the old scene sprites to the moves; poseOverride.m3 picks a move (perch, part_knees, after_glow), .cs (after_B both shoulders), .faces3 (wake-up open1-3 over the 700 ms steps), .rise (counter sit: she walks to the counter on the floor, perch_up eases her up by the counter's height; cat "perch_f", in-betweens perch_up/perch_down, never skipped while undrawn). STAGE_KNEEL (kneel_down, tie_hair). sceneAhead() pre-draws the next lead-up move. bodyNow knows "sitting up on the counter". __june.clearPose() for tests.
- Test: tools/p8_scenes.py outDir counter,table,perch,kneel,strap,after,wake (warms every move, then records). p3_test ALL PASS; 42 everyday move bakes vs round 1: identical except lift_hem_high/kneel_down housedress (the apron fix).

## Phase 8 round 3 (19 Dec): tease dance, strip rummy, undress beats on the 3D body. Updated as 1797718967-19dc (sw june-enh-p8r3a, stage VER p8c-1), backup of replaced files phase8/r2_backup/, close-ups phase8/review/round3/.
- New moves (moves.js, group "Scenes"): tease_sway (loop: hands behind her head, hips rocking, feet planted), tease_hem (left hand draws the side of her skirt up her thigh; everyday skirt limit, no scene flag), rummy_cards (seated, holds the new `playing_cards` prop: 5-card fan, card_back texture), rummy_shed (sets cards down, slips a piece off), rummy_last (one arm across her chest, other hand at her hip; key field `push` eases her briefs down mid-move), undress_slip / undress_A / undress_B (dress off both shoulders, then neckline held at the top of her bust, or held there with a forearm across her chest).
- Clothes state (clothes.js): shoulders "slip" (both off at OFF_Y), shoes "off" (no shoe forms), gloves "off", apron "off" (existing).
- Underwear (lingerie.js Layer spec): bra:false = nothing painted/expected on her bust (cups, bra band, bra trim); body.js still checks the apex zones every frame. push = briefs top at PUSH_TOP 75 (+0.06/px out), above the core zone. Works for the 5 sets and her plain cottons (cottons get their own garb when bra/push used). Baker makes a Layer for these, and `push` is a sticky key field. stage d.cs.bra "off" / d.cs.push pass through.
- game.js: STAGE_POSE tease_sway/tease_sway2/tease_hem_A, undress_1/_A/_B; STAGE_ACT rummy -> rummy_cards, rummyMove() picks rummy_shed (2.4 s after a "strip" fx, R.shedAt) / rummy_last (R.bare); rummyStage() turns S.rummy.off into the 3D outfit (shoes/apron/gloves -> cs, stockings -> no hose, dress/nightie/chemise/robe -> underwear only). Undress beats over a dress bake with cs { bra: "off", apron: "off" } (the approved reveal art). Tease sway plays in any outfit on 3D. data.js RUMMY.bare3: last-hand lines for the 3D body (bra stays on).
- 3D limit found: her no-nipple apex zones (3.5 px) are bigger than one forearm can hide, so the 3D undress neckline stops at OFF_Y_BOTH (48.6) for both A and B, and the rummy last hand keeps her bra on (person asked by card, my default).
- Tests: tools/r3_bake.js (Node bake with full d, prints content checks + motion report), tools/p8_r3.py (records tease/undressA/undressB/rummy in the game). 38 outfit/set combos: 0 content fixes. p3_test ALL PASS.
- Round 3b (19 Dec, person's card: "bra off, both arms crossed"): rummy_last rebuilt. Both arms fold across her chest as fixed joint angles (RUMMY_ARMS, found by searching so the apex check repaints nothing; RUMMY_ARMS_MID in-between; left arm first, then right with twist kept at 87 so its forearm never swings out), then key field `bra: "off"` (sticky, motion.js Baker sets Layer.bra per frame) at 2.6 s once the arms have settled. No briefs push any more. 0 nipple repaints in every frame for cottons, 5 sets, stockings, physics 0/0.5/2. RUMMY.bare3 lines match. Updated as 1797721195-1668 (stage VER p8c-2, sw june-enh-p8r3b), backup phase8/r3a_backup/, close-ups phase8/review/round3b/. The forearms overlap in 3D on purpose (motion report: an upper arm touches her bust ~1 px mid-move).

## Phase 8 round 2 review fixes (19 Dec, preview 1797722674-bd37, backup phase8/r2fix_backup/, close-ups phase8/review/round2b/)
- clothes.js: stampsBack draws the apron bow/belt bow + tie band in screen space (waistScreenView) when the skirt is flipped; full-skirt roll band uses the skinning weights of the rest row it is rolled to (Wv) and kc=0 (no lap drape); Skirt.bandY / flipNow exposed; final() fills underwear holes of 8 px or less inside the dress; front buttons skip underwear/skin (onUnder); shoulders slide with state.shouldersT (offLine raised by (1-sT)*9, sleeve band lerps to OFF_SLEEVE).
- motion.js: shouldersT eases between the key before a shoulders key and that key.
- lingerie.js: chemise/robe over her body where rolled (bandY) or flipped (flipNow>0.85, back) = kind "bunch": opaque ripples + edge line.
- body.js: wake faces open1-3 = june_face.MOUTHS v2 exactly, eyes closed, relaxed brows, blush 2.
- stage VER p8c-3, sw june-enh-p8r3c.
- Part 2 (20 Dec, preview 1797739384-080d, backup phase8/r2fix2_backup/, close-ups phase8/review/round2c/): strap "R" stops at STRAP_END 0.65 of the slide (person's screenshot), no sleeve rolled edge for R; robe bent over (chest up-axis < 0.9): over her body tinted 62% cloth, free cloth darker/denser, sides filled straight from the robe top to the widest hip row (june_v4 v4.5). VER p8c-4, sw p8r3d.

### Phase 8 round 3c (20 Dec, person's review of the rummy last hand)
- Crossed forearms get an outline where one lies over the other: key field `armSep` (sticky, set at rummy_last t1.5) -> render opt; body.js separate() draws an edge on the behind arm where opposite-side forearm/hand meet, only in a band near her middle (screen x from -12 to +2 px of the torso centre) so a hand on the far arm doesn't get a loop.
- Seated facing you: body.js crotchGap() removes the 1-3 skin rows between the bottom of her briefs and the gap between her thighs (skin only, never cloth), so the outline wraps the briefs. Applies to every seated pose with visible underwear.
- VER p8c-5, sw june-enh-p8r3e. Backup phase8/r3b_backup/, close-ups phase8/review/round3c/.
- Part 3 (20 Dec, preview 1797808017-76f5, backup phase8/r2fix3_backup/, close-ups phase8/review/round2d/): strap "R" neckline goes to OFF_Y_STRAP 51.5 (her bra covers the apex, checks clean) over x < CX+2.5, rising diagonally across the cleft; shoulder/sleeve still stop at STRAP_END; collar goes down with a slipped bodice (after_B loses its collar too). Robe flipped (flipNow>0.85): back body tint 72% dark side panels, the fold = 5-row band at the densest bunch row, stray bunch pixels below it restored. VER p8c-6, sw p8r3f.
- Part 4 (21 Dec, preview 1797866221-ef4e, backup phase8/r2fix4_backup/, close-ups phase8/review/round2e/): robe flipped (skF): below the band the simulated robe is cleared (body pixels restored from flipOrig, free cloth + its outline removed) and two MIRRORED side panels are drawn in screen space from the band's ends over the outside of her hips (trunk outline, arms stay in front) to a level hem 12 rows below her widest hip row. VER p8c-7, sw p8r3g.
- Part 5 (21 Dec, preview 1797866725-9ab9, backup phase8/r2fix5_backup/, close-ups phase8/review/round2f/): flipped robe panels start at the band's top rows, outer edge continues from the robe just above (widening at most 1 px a row), cover her arms (robe over her elbows, at most hw+7), same 72% tint as her back, added to the bunch set so the band's bottom line only runs across her seat; the bunch edge pass ignores arm neighbours. VER p8c-8, sw p8r3h.
- Part 6 (21 Dec, backup phase8/r2fix6_backup/, close-ups round2g/): back to the part-4 panel shape with the 72% tint, panel tops from the band's top rows (no seam), arms widened back to 5 px over what was robe cloth (armExt), arms in front of the panels. VER p8c-9, sw p8r3i.
- Part 7 (21 Dec, backup phase8/r2fix7_backup/, close-ups round2h/): hand-drawn robe panels OFF (ROBE_PANELS=false); the robe's flip pins only the middle back columns (clothes.js wc for kind robe), sides keep the bent-over hanging look; band kept. VER p8c-10, sw p8r3j.
- Part 8 (21 Dec, person: blend the side sections into the lower-back band, nothing else): lingerie.js skF block: side-robe pixels within 3 px of the band in band rows take the band ripples; the band's bottom line is skipped where the side robe hangs below; bare corner pixels (2 rows under the band, within 2 px of the side) get the side's tint. VER p8c-11, sw p8r3k. cmp6 regression 0 diffs. Close-up phase8/review/round2i/. Backup phase8/r2fix8_backup/.
- Round 2 CLOSED 21 Dec (person: 'Good enough. Let's move on.'). Full re-check on live p8c-11: tools/r2_full.js, 74 moves x 14 outfit/set combos at tier 4 = 1,036 bakes, 0 content repaints, 0 errors. Logs phase8/review/round2i/fullcheck/.

> **Since Claude Opus 5.6.** Opus 5.6 was released on 21 December 2026. Everything from here down is dated that day or later. Short list: [`docs/SINCE_OPUS_5.6.md`](../docs/SINCE_OPUS_5.6.md).

## Phase 8 round 4 (21 Dec): asking her in chat for a move she doesn't have. Updated as 1797874054-2f41 (sw june-enh-p8r4a, stage VER unchanged p8c-11), backup phase8/r4_backup/, close-ups phase8/review/round4/.
- What was left of round 4: chat could already pick approved moves (round 1b-1e); it couldn't make a new one. Now the chat reply has `new_move` (a short description) when he asks for a body move nothing listed covers.
- game.js chatInvent(): one extra Claude call with the phase 6 planner prompt (JuneCompose.prompt; "existing" = approved moves + her chat-made drafts, so asking again reuses the draft), then JuneCompose.invent (build, check, simplify, fall back) and saveOwn (draft, asked "asked in chat: ..."). Unreadable answer / error / FRESH_MAX_DAY (12 a day) -> closest approved move. Counted as chat use, not the background budget.
- Person 21 Dec (card): do it now, approve later. bodyStart(name, now, fresh) plays a draft once when asked; bodyMoves (her own picks) still lists only approved own moves. Fresh moves may wait FRESH_WAIT 25 s to be drawn (12 s for others). freshFailed(): if the clothing failsafe stepped in while it was drawn, the draft is set to rejected (note added) and her closest approved move plays.
- stage.js keyOf adds a hash of an own move's recipe (a deleted name can return with a new recipe). Approved own moves get drawn once more after this update.
- Test: tools/r4_chat.py outDir (fake Claude): standing new move, asked again (reuses draft, not in her own list), seated new move, unreadable planner answer -> closest approved. 0 page errors. In headless Chrome here a new 8 s move took ~14 s to be drawn; phones measured 2-10 s before.
- Not built: prop moves from chat (holding/showing her things needs her to walk and fetch them), inventing unprompted.

### Phase 8 round 4b (21 Dec): her things, when he asks in chat. Updated as 1797875502-5e3c, sw june-enh-p8r4b, stage VER unchanged, backup phase8/r4a_backup/, close-ups phase8/review/round4/ (fetch_*/return_*.gif, things_moves_sheet.png).
- New moves (moves.js end, built from approved keys): take_up / take_up_one (turn_around's turning keys, put_down's reach in reverse, turn_front's keys back; the thing shows in her hands from 2.3 s, hidden before), put_back / put_back_one (set down at 2.3 s, hidden from 2.5 s), carry_toward/away/left/right(_one) (the walk's legs + hold_item(_both) hands). "_one" = right hand (record, perfume). props.js uses lists updated. p4_checkall 13/13, p7_check 30/30, failsafe 0 in the housedress.
- game.js THINGS (flowers/bouquet at the dining table, chocolates + record at the console radio, perfume at the dresser, coffee at the kitchen counter): spots thing_<id> added to the rooms at load (thingSpots). Chat body moves fetch_<id> (only things that are in the house now; coffee any waking time) and put_it_back while holding. carry state: go -> take (take_up) -> bring (back to his room if it was elsewhere) -> use (flowers / chocolates / show_item / hand_over for coffee, which ends it) -> hold (hold_item(_both), CARRY_HOLD 45 s or put_it_back) -> ret -> put (put_back) -> she comes back to him. carrySpec is the stageSpec hook; walking while holding uses carry_* walks; carryAhead pre-draws the errand's moves when it starts.
- giftProps hides the room art while it's in her hands (a record: one off the stack). Out of his sight (another room) the take / put-back happen on the clock (carryTick, CARRY_OFF_MS 8 s). A scene, fade or bed while she's holding it ends the errand and the thing is back in its place (known: no put-back walk then).
- bodyNow tells her what she's doing with it; the prompt's "No props" rule now allows fetching listed things.
- Test: tools/r4_things.py outDir thing:view:spot[,...] (fake Claude): roses (same room), chocolates (couch -> radio and back), record (one hand), coffee (living room -> kitchen -> hand over). 0 page errors.
- Round 4 + 4b APPROVED by the person 21 Dec. Full re-check (tools/r4_full.js with ONLY=the 12 new moves, tier 4, 14 combos): 420/420 pass (clothing failsafe 0, prop checks ok, no errors). Logs phase8/review/round4/fullcheck/. Phase 8 round 4 closed.

## Small fixes (21 Dec): sit drop, bed arm, first-visit loading. Updated as 1797881395-733c (sw june-enh-p8sf1, stage VER p8c-12), backup phase8/sf_backup/, close-ups phase8/review/smallfix/. APPROVED by the person 21 Dec.
- Sit drop: the 3D origin used each old sprite's feet row (sit 142, kneel 151, walk 152/153, jump 147, counter_part 138), so she sank ~6 px arriving at seats / the counter. Now origin = feet - FEET_REF (153); stageAdj adds (153 - the spot sprite's feet) to her place, so her walk target, standing in-betweens and seated moves share one floor row (seated/perched places unchanged). Counter rise eased with k (no 5 px step). Shadow is now under her 3D feet at seats.
- Bed: sleep / lie_down / get_up right_hand "ear, up 4 in, out 1 in" (forearm flat under her head on the pillow; was a dark wedge).
- First visit after an update: the loading screen stays until idle, walk_toward, walk_away and her current move are drawn (readyTick, READY_MAX 20 s; ?fast in the URL skips it, for tests). In-betweens not drawn yet hold her last frame up to IB_WAIT 2.5 s before they're skipped.
- Checks: p4_checkall 80/86 (the same 6 old notes as before); full re-check tools/r2_full.js 14 combos = 1,204 bakes, 0 failures (logs smallfix/fullcheck/). Test tools: tools/probe_sit.py, gif_sit.py, scenes_rec.py, gate.py, sleepvar.js.

## Time-of-day lighting (21 Dec): game/light.js. APPROVED by the person 21 Dec (with a gradual moon). sw june-enh-light1, stage VER unchanged (p8c-12: her frames are lit as they're drawn, nothing is re-baked). Backup of replaced files phase9/sf1_backup/, close-ups phase9/review/.
- light.js relights the locked room art: LIGHT_DAY (light per hour), SKIES, VIEWS (windows, lamps), MOON. Midday room colours = the approved art (plus a faint sun patch). A relit room is kept until the light changes (~10 ms once a minute).
- June gets one light colour for her whole body (onHer) and a thin lit edge (edge); drawn through her() in game.js. Room pieces (table front, bed cover, gifts, rummy props) go through roomBlit.
- Lamps: on after dark in the room she's in and awake, fade off when she's out (lampsOn, LAMP_MS). Moonlight otherwise. Moon and stars fade in about 7:50-9 PM and out before 6 AM (dayLight().stars).
- assets/light_masks.png = wall / floor / glass / lampshade per pixel, from tools/export_light.py (re-run if the rooms change).
- Tests: tools/light_check.py (every minute, every room), light_scenes.py, light_perf.py, light_lab.py, light_day.py.

## Rest of the house (22 Dec)
Four new rooms: bathroom, sewing room (`study`), backyard, front porch. Art: `june-art/src/rooms_m2.py`; `tools/export_house.py <june-art/src> <game>`
writes `assets/sheet_house.png`, the rooms in `manifest.json` and their tiles in `light_masks.png` (safe to run again; run it after `export_light.py`).
- Activities: freshen (now the bathroom mirror), sewing (now her machine), hangwash, yardsit, porchsit, keepsakes. New moves: `hang_wash`, `sew_machine`.
- Tables: a seat with `via` + `front` (dining, study) is walked round, never through (`tableOf`, `roundTable`); the table is drawn over her whenever she's behind it.
- Porch rocker: `rooms.porch.rock` in the manifest, `rockNow` / `drawRocker`.
- Outdoors (`OUTDOORS`, `OUT_HIDE`, `OUT_MOVES` in data.js/game.js): day dress always, private actions and skirt lifts wait until indoors.
- She waits where she is while her next move is still being drawn (`stageHeld`), so she can't slide under a held picture.
- Checks: `tools/house_walk.py` (no jumps, no crossing tables), `tools/house_chat.py`, `tools/r4_full.js` with `ONLY=hang_wash,sew_machine`. Backup of the version before: `phase10/light1_backup/`.

## Laundry, sewing and outdoor dares (22 Dec, second update)
- Laundry: `wash_*` moves (12 fps) strung together by `washSpec` in game.js; pieces and basket are separate art (`rooms.backyard.wash/basket`). She waits by the line until the set of moves is drawn. Sewing: `sew_run` + `drawSewing`.
- Dares: `S.dare`, `DARE_TIER` (nightwear tier 2, lingerie tier 3) and `DARE` lines in data.js; `canDare`, `dareTick`, `dareText` in game.js; chat field `bold` = go outside dressed as she is. She never does it by herself; undressing and skirt lifts stay indoors; no laundry in lingerie (`dareout`).
- Fix: her old picture no longer holds after she changed clothes (`stageSame`).
- Tests: tools/dare_test.py, house_film.py (INIT, HOOK, PRE env). Backup: phase10/house1_backup/.

## Hands on the laundry and the sewing table (22 Dec, third update)
- `wash_clip` / `wash_unpin` replace the first pegging moves: her hands meet the line (raised 8 px) and the piece hangs from them. `WASH_HANDS` in game.js holds the measured hand places per frame; re-measure if the moves change. Pegs are separate (`rooms.backyard.pegs/peg`).
- `sew_guide`: elbows above the table edge; prop part flag `lies: true` = cloth on a table, over her dress and always under her arms (props.js composite).
- stage.js `openDB`: moves asked for while the saved-frames store was opening used to be redrawn on every visit. Fixed.
- Backup: phase10/house2_backup/.
- Approved by the person 21 Dec evening. Full check of the wash moves and sew_guide: 158 of 158 pass (logs phase10/review/hands/fullcheck/).

## Hands full: she puts the thing back first (22 Dec). Live as 1797947823-2336 (sw june-enh-carry1, stage VER unchanged). APPROVED by the person 22 Dec.
- If he picks a touch / give / interact action (or an outfit change) while she's carrying one of her things, `doAction` / `changeInto` call `putDownFirst`: she says a `PUT_DOWN_FIRST` line (data.js), puts it back, comes back to him (wherever he is now), then `carryAfterTick` runs what he asked for. Test `handsFull()` before starting anything new that poses or moves her.
- Pose effects in her lines are skipped while her hands are full; bedtime waits until it's back in its place.
- Test: `tools/carry_test.py port outDir name thing view spot hold|bring|use|asleep action [follow]`. Backup `phase10/house3_backup/`, patch `phase10/carry1_draft/carry1.patch`, previews `phase10/review/carry1/`.

## Dates (22 Dec). Live as 1797947997-dde7 (sw june-enh-dates1, stage VER unchanged), awaiting the person's review.
- Interact > Take her on a date, or he asks in typed chat (reply field `date`). She answers, walks out, fade with the place's name, then one still with Talk / Together / Head home, then a fade back to the living room in the date dress. The player is never drawn. Sweet and romantic only.
- `game/dates.js`: 8 places (hours, prices for two, lines, `see` for the chat prompt), what she says before and after. Engine: game.js section "dates" (`startDate`, `dateTick`, `drawDate`, `dateChat`, `datesText`). While `dating()` the house isn't drawn or simulated (`vis` is null); anything new that ticks in `frame()` or speaks for her should check `S.date` first.
- Rules: one date per June day; walk, ice cream, diner, drive-in any day; country drive, picnic, ballroom, restaurant on Sat, Sun and the day off (Settings, `S.dates.dayOff`, Wednesday). Dev "unlimited" lifts the limits. `S.ateOut` skips cooking/dinner for 3 hours after a meal out. A date is saved in `S.date`, so closing the game keeps it (over 3 hours away = they went home).
- Pictures: `tools/dates_june.js` bakes June from her 3D body per place and face (clothing failsafe 0 everywhere); `june-art/src/dates_art.py <june dir> <game dir>` paints the places and writes `assets/sheet_dates.png` + `dates.json` (one small patch per face). Small moving lights: `dateLights`.
- Test: `tools/dates_test.py <game dir> <out dir>` plays all eight, plus the opening rules, typed chat, reload in the middle (about a minute). Backup of the files before: `phase11/carry1_backup/`.

## Shower with the bathroom door (22 Dec). Live as 1797948805-d730 (sw june-enh-shower1, stage VER unchanged). APPROVED by the person 22 Dec.
- She shoos you out, the door swings shut across the screen and you're in the bedroom; go back and she's behind the closed curtain, humming in the steam; when she's done she shoos you out again and walks into the bedroom, dressed. Never sexual: from the door shutting until she walks out she isn't drawn at all, no fade, nothing can start. She never invites you back in (she can't hear you over the water).
- game.js: one section before `boot()`; state `SH` (`SH.ph` = go, prep, on, shoo, dress, meet), `showerPlan` (asked by `plan()`), `showerTick`, `showerFront`/`showerBack`/`drawDoor`. While `SH.ph` is set `sceneOn` is true and `showerMenu` answers the buttons. It stops if `S.date` is set.
- data.js: activity `shower`, a `BRAIN_OPTS` entry (once a day, day dress only), 3:50-4:10 PM in the three schedules.
- For sounds: `window.__june.showering` (water running and you're in the bathroom view), `__june.SH.doorShut` (still outside the shut door).
- Tests: `phase11_shower/tools/door.js <game dir> <out dir> main|early|away [hour]`, `logic.js <game dir>`. Backup of the files before: `phase11_shower/dates1_backup/`.

## Radio music and house sounds (22 Dec). Live as 1797949124-1a90 (sw june-enh-sound2, stage VER unchanged), on top of dates and the shower, APPROVED by the person 22 Dec.
- No sound files: `game/songs.js` = 18 instrumental tunes written as notes (originals + old public-domain tunes) and the stations (Christmas Hour 1-26 Dec, New Year's Hour 27 Dec-1 Jan); `game/audio.js` (`JuneAudio`) = the band, the radio's tone, one-shots `SFX`, steady `LOOPS`. Off by default, choice remembered in `S.snd`; phones start sound on the first finished tap; it sleeps while the game is hidden.
- game.js section "the radio and the sounds of the house": `S.radio`, `radioSet`, `radioMenu` (tap a set), `radioTick` (she switches it on for things in `RADIO_LIKES`, off at bedtime; his choice holds 2 hours), `radioAsk` (chat field `radio`: she walks over, reaches, then it changes), `soundTick` (every sound comes from what the screen really shows; a chore is silent until its move is drawn), `DATE_SOUND`, `radioHeard` (muffled in other rooms).
- For other features: `JuneAudio.sfx(name, volume)`, `JuneAudio.playRecord(id?)` returns the title, `stopRecord()`, `JuneAudio.record` = what's on the hi-fi (the radio goes off meanwhile).
- New sounds must be music or things, never June's voice (project decision).
- Tools (set GAME / edit the paths): `tools/sound_play.py outDir radio|house|cpu [acts]`, `tools/sound_render.py outDir` (wav of everything with levels). Listening sample: phase11/sound/. Backup of the files before: phase11/shower1_backup/.

## Shopping and home upgrades (22 Dec). Live as 1797949389-fae7 (sw june-enh-shop1, stage VER unchanged), on top of dates, shower and sounds, awaiting the person's review.
- Files: `game/shop.js` (what's for sale, prices, lines, TV schedule, activities; loads after data.js), game.js section "shopping and home upgrades" plus small hooks, 6 new entries in clothes.js OUTFITS, 4 moves in moves.js (watch_tv, brush_hair, use_mixer, play_record), a hairbrush in props.js, `assets/sheet_shop.png` + `man.shop`. Backup of replaced files: phase11/shop_backup/. Pictures: phase11/review/shop/.
- Art: june-art/src/rooms_shop.py, exported by tools/export_shop.py (run LAST, after export_house.py). Tests: tools/shop_play.py (clothes, home, tv, records, vanity, mixing), shop_sheet.js (contact sheet + content checks, also counts underwear colours showing), shop_regress.js (old outfits draw identically).
- Give: "Everyday clothes..." (S.wardrobe), "For the house..." (S.home, delivered 60 min later; if he's in that room it arrives behind a fade), "Sewing pattern..." once the new Singer is in (S.sewing, 20 h). Dev panel: "Deliver orders now".
- She picks bought outfits herself from the next part of the day (shopPick, about 3 days in 5); the red dress mostly weekend evenings; the velvet dress 24-25 Dec.
- In a bought outfit (OUTFITS[x].shop) fades, undress/lingerie-type scenes and skirt lifts are not offered (SHOP_HIDE, SHOP_BODY_HIDE). Keep it that way.
- Owned furniture adds its activity to BRAIN_OPTS / BRAIN_PLACES (shopApply). The hi-fi moves the records and chocolates to the bookshelf. `JuneShop.has(id)`, `JuneShop.owns(id)` for other code.
- Prices, 1956 sources: television $179.50 (Zenith 21 in console), Singer $59.50, mixer $42.50 (Dec 1956 newspaper ad), dresses/skirt/blouse/cardigan from 1953-57 price lists. Hi-fi $89.95 and vanity $60 are estimates.

## Date pictures, second pass (22 Dec)
The person liked everything about the dates except the art (flat shapes, bad overlaps), so all eight stills are now real 3D sets rendered in Blender and turned into pixel art.
- Source: june-art/src/dates3d/. kit.py (camera, light, meshes, June's stand-in for shadows), props.py, one s_<place>.py per place, post.py (shrink, outlines, palette, June put in by depth), make.py (skies, lettering, June's position), sheet.py (writes assets/sheet_dates.png + dates.json, same layout as before). june/ holds her baked sprites.
- Rebuild: python3.13 venv with `pip install bpy OpenEXR pillow scipy`; set JUNE_DIR and R_OUT; `bash all.sh <places>` (about 40 to 60 s each), then `python sheet.py <game dir>`.
- Overlaps are decided by depth: anything nearer than June covers her. Glass has no drawn outline.
- game.js DATE_LIGHTS / dateLights have fixed positions (lake glints, drive-in screen, candle flame); move them if a set changes, and bump the cache name in sw.js.
- Backup of the earlier version: phase11/art1_backup/. Pictures: phase11/dates2/.

## Date pictures, third pass: the house rooms' style (22 Dec)
The person found the second pass far above the house rooms' level ("WAY over shot it") and a bit blurry. The live pictures now use the same sets drawn the rooms' way: every material is one flat colour in up to 4 tones (rooms.py's ramp), crisp 1 px lines, no soft light, blur or dithering.
- Source: june-art/src/dates_flat/ (kit.py flat materials, s_<place>.py sets, flat.py tones and lines, mk.py skies, lettering, marks and June's position, sheet.py). `bash run.sh <places>` takes a few seconds each, then `python sheet.py <game dir>`.
- June's baked sprites: june-art/src/dates3d/june/. Second-pass pictures kept in phase11/art2_backup/.

## Rooms laid out again round the furniture, cardigan restyled (22 Dec). Live as 1797951777-d63c (sw june-enh-shop3, stage VER unchanged), awaiting the person's review.
- The television, hi-fi and vanity each bring their own layout of their room (rooms_shop.py LAYOUTS: couch_tv, radio_hifi, dresser_vanity). The default rooms are untouched. Windows never move; something steps aside: couch 14 px over and a floor lamp for the end table; a record cabinet for the bookshelf (chair 11 px over, plant gone, hi-fi off the radio); the vanity for the dresser.
- tools/export_shop.py writes the three whole backgrounds, their spots (man.shop.rooms) and assets/light_masks_shop.png. game.js shopApply swaps bg + spots; light.js setLayout swaps the surfaces and lamp. Only the stool and the turning record are separate pieces now.
- The vanity stool is drawn over her legs whenever her feet are above row 206. couchDx() moves the rummy pieces with the couch.
- clothes.js outfits may carry rev: stage.js puts it in the saved-picture key, so one outfit can change look without a VER bump. capris is rev 2: buttoned, belted, white collar, red ribbon.
- Checked: shop_play home, tv, records, vanity; each upgrade alone; 8 PM light; content checks 0 on 8 moves. Full all-moves check of the six outfits still waits for approval.
- Backup phase11/shop2_backup/. Pictures phase11/review/shop/rooms_before_after.png, rooms_in_play.png, cardigan_before_after.png.

## Drive-in: June faces the screen (22 Dec)
She watches the film from behind (face picture "watch" in dates.json) and looks back over her shoulder while she speaks; "turn" shows for 160 ms on the way. game.js dateGlance. The drive-in patches are bigger (43x77) because her whole upper body changes. Backup phase11/drivein_backup/.

## Little dresser mirror, dresser under the window (22 Dec). Live as 1797953165-93dd (sw june-enh-shop4), asked for and approved by the person.
- The person wanted the vanity to be a real step up: the dresser's big mirror is now a small brass one standing on it, from day one (rooms_shop.py BASES dresser_first; rooms.py and its golden picture still hold the old locked look, the game draws man.shop.rooms.bedroom_dresser.base instead).
- With the vanity: the same dresser, without its mirror, stands under the window; the vanity is centred on x 144.
- Gifts: GIFT_AT_FIRST (little mirror, notes on the jewelry box) and SHOP_GIFT_AT (vanity) in game.js.
- Backup phase11/shop3_backup/. Picture phase11/review/shop/bedroom_mirror_vanity.png.

## Moving backgrounds on dates (22 Dec)
Each place is now assets/date_<place>.png + an entry in dates.json: sky, set without June (see-through sky), `loop` (the moving part, one tile per moment), June cut out, faces. game.js drawDate draws them back to front; dateSky / dateBehind / dateFilm / dateFront add clouds, birds, bus, film, fireflies, steam and so on, all worked out from the time. sheet_dates.png is gone (copy in phase11/still_backup/ with the files before this change).
Rebuild (june-art/src/dates_flat): `bash frames.sh dance 16; bash frames.sh picnic 12; bash frames.sh walk 8; bash frames.sh drive 8`, `bash run.sh icecream diner drivein dinner`, then `python sheet.py <game dir> [places]`. The film on the drive-in screen is film.py. June sits at the drive-in because mk.py places her at (40, 86).
Look at exact moments: tools/dates_film.py. Previews: phase11/dates4/.
- Full outfit check done 22 Dec after the person approved: tools/shop_full.js <outfit> <out dir>, every everyday move and prop x 6 outfits = 849 checks, 0 clothing repaints, 0 prop problems, 0 errors. Private moves left out (never offered in these outfits). Middle-frame sheets: phase11/review/shop/full/.

## June's movements on dates (22 Dec)
dates.js DATE_POSE / DATE_MOVES: two loops per place (breathing, and a quieter-moment one), all starting and ending in the picture's pose, plus a turn and a glance loop at the drive-in. The game bakes them with the stage like her moves at home (dateWant starts it while she gets ready), then dateBodyDraw plays them, tints them and cuts them with `vis` from dates.json (what's in front of her). Until they're ready the still shows. The dance loops are 2.4 s so she sways in time with the band. Check: node tools/dates_idle.js <out> <place> (clothing counts must be 0); film: tools/dates_film.py (SAY=1 makes her talk halfway). Preview phase11/dates4/dates_june_moving.gif.

## June's approved moves on dates (22 Dec). Live as 1797960562-b9d0 (sw june-enh-dates7), awaiting the person's review
dates.js DATE_CAN lists what she can do per place (standing places: DATE_STAND_MOVES; lake and ice cream parlor: get_up / settle plus standing moves; diner, restaurant, drive-in: DATE_UPPER only). dateMoveDef re-makes each approved move so it starts and ends in the place's pose; each first holds its pose for DATE_PRE seconds, which the game skips. Skirt lifts stay home; skirt_swish is left out at the ballroom (narrow dress).
game.js dateMoveStart / dateLineTick play them; datePrompt's YOUR BODY section tells her what she can do; the reply's "body" field asks for one; an unlisted move is ignored. She settles again after 3 quiet minutes standing. The home pre-drawing (stageAhead) now pauses on dates so date moves are drawn first.
Checks: tools/dates_idle.js <out> <place> checks|moves|name+name, tools/dates_moves.py <game> <out> <place> <move,move> (plays them in the running game), tools/dates_test.py. Previous files: phase11/moves_backup/.

## Flicker after getting up or settling on a date (22 Dec). Live as 1797961730-35ea (sw june-enh-dates8). The moves on dates were approved by the person the same day
dateBodyDraw picked the resting loop before the move ended, so one frame showed her old posture (standing after settling, kneeling after getting up). The loop is now picked again the moment a move ends. datePrompt also tells her that her hands don't pick up or pass food. tools/dates_frames.py <game> <place> <move,move> logs every drawn frame and reports flickers and jumps (0 at all eight places). Previous files: phase11/flicker_backup/.

## June feeds you a bite on dates (22 Dec). Live as 1797963967-6e12 (sw june-enh-dates9), awaiting the person's review
dates.js DATE_FEED: per place, the food (props.js, the last seven in CATALOG: deviled_egg, french_fry, popcorn, bite_fork / empty_fork, ice_cream_spoon / empty_spoon), which hand, where it comes from (dip), where she holds it out (out), and "after" for the empty fork or spoon that goes back. dateMoveDef builds the move; the food vanishes at 2.6 s, when he eats it (he's never drawn). Moves: feed_egg, feed_icecream, feed_fry, feed_burger, feed_popcorn, feed_steak. None on the walk, the country drive or at the ballroom (no food there). If she's standing at the lake or the ice cream parlor she settles first. The moments "Try a deviled egg" and "Share the popcorn" play them. datePrompt tells her when to offer one.
Preview phase11/dates4/dates_june_feeds_you.gif. Previous files: phase11/feed_backup/.

## June takes each bite from the dish in the picture (22 Dec). Live as 1797966062-2b79 (sw june-enh-dates10), awaiting the person's review
Asked for by the person, who also approved moving the food. Dishes moved within her reach in the date sets (june-art/src/dates_flat): eggs on a footed stand beside her, soda table closer with a long spoon in the glass, diner and restaurant plates nearer with her fork on the rim, popcorn between the two of you.
- tools/dates_reach.json holds picture points (where her hand, or the tip of her fork, must be); `node tools/dates_reach.js [part of a name|write]` works out the hand places to within a pixel and writes them into DATE_FEED. Run it again whenever a dish moves.
- dates.json "gone" = the dish without what she took (rendered with GONE=n: gone.sh, then sheet.py): fork and spoon come back when she puts them down, eggs stay eaten for the date (three at most; after that the plate stays the same). "over" = where her arm may show in front of the table.
- props.js: a hold step can carry point and blend (turns the thing in her hand). Hard-coded steam and fizz in game.js dateFront follow the coffee and the soda: move them too if a dish moves.
Preview phase11/dates4/dates_june_feeds_you2.gif. Previous files: phase11/feed2_backup/.

## No pixel gaps in front of June on dates (22 Dec). Live as 1797970108-6af5 (sw june-enh-dates11), approved by the person 22 Dec
- sheet.py: pinholes (up to 4 px) through things in front of her are closed (solid, plug), and slivers at the edge of her area dropped (crumbs). It wrongly shuts real openings if the limit is raised: check the diner, between the milkshake and the napkins.
- dates.json "gone".vis = where she shows once the fork, spoon or egg isn't there any more. "hand" = pixels of her hand and fork that pass in front of the table's edge, frame by frame: run `node tools/dates_hand.js` (about a minute) after any change to a feeding move with over: 1, or to its place.
- props.js: a turn with blend now keeps both ends in her hand (the fork used to trail behind). dates.js props can go "by way of" a direction (SPOON_VIA). A def's `rev` makes browsers draw a move anew (stage.js defHash).
Preview phase11/dates4/dates_no_gaps_closeup.gif. Previous files: phase11/gaps_backup/.

## Christmas at home (22 Dec). Live as 1797975946-ee5d (sw june-enh-xmas1), awaiting the person's review
- decor.js (JuneDecor) = one frame for every season's decorations. `JuneDecor.add({id, when(d), snow, bulbs, lit(now), lamps:{view: layout=>[...]}, fact(now), draw(now,LT,front,d), tick(now), greet(p), boot(), apply(on), pretend:[[label,month,day,hour]]})`. Her day turns over at 4 AM. A set can lay out a room again (tree beside the window, or left of the couch with the television). shopApply() ends with JuneDecor.apply(), so delivered furniture moves the decorations too. After it takes a room, shopApply leaves that room alone (JuneDecor.owns).
- game.js is wrapped in a block: other scripts reach its names through JuneDecor.G; the list is JuneDecor.link({...}) near the end of game.js.
- Art: june-art/src/decor_christmas.py, then `python3 tools/export_decor.py <june-art/src> <game> christmas` (sheet_decor_christmas.png, light_masks_decor_christmas.png, manifest "decor").
- christmas.js (JuneXmas): decorations 1 Dec (tree bare until trimmed) to 1 January; trimming together (lights, ornaments, star or angel), or she does it alone from noon 24 Dec; presents from 24 Dec 5 PM her time; his present from her is a gray scarf; hers is a snow globe, wedding picture or music box, kept on the console radio. State S.xmas, S.xmasKeep. The moment "opened presents" ends where X.hers = 1 is set in tick() (no present bought: seq.ph === "none").
- Santa dress = clothes.js `santa` (knee length, made modest from the person's reference photo), in the store in season for $12.95. She picks it herself on 24 Dec, the green velvet on 25 Dec.
- New moves shake_present, trim_tree; new props gift_green, gift_red, snow_globe, music_box, photo_frame. Snow outside = weather.js (snow_v1 of the weather thread).
- Boots seen edge on: rest positions blow up there (|x - CX| > 40), so the calf is painted as boot anyway.
- Caption under the room: toYou() turns her errands around ("for him" becomes "for you").
- Try any day: dev panel "Pretend it's...". Checks: `LIGHTGAME=<game> python3 tools/xmas_play.py <part> <out>` (trim trimtv gifts giftstv rooms roomstv season santa alone tvin), at most 3 at once, nothing else heavy running. Older outfits drawn identically (shop_regress.js, 4 outfits x 3 moves). Not done yet: full check of the Santa dress in every move (after approval).
- Previews phase12/christmas/. Previous files: phase12/christmas_backup/.

## Holidays and special days (22 Dec). Live as 1797976812-9394 (sw june-enh-holidays1), approved by the person as previews
- holidays.js (data, lines, actions) + the "holidays" block in game.js (holState, holDress, holGreet, holText, holTick, holDraw). S.hol = { own, said, mid, eggs, treat, keep }. Days: New Year's Eve/Day, Valentine's, St. Patrick's, April Fools', Easter, Memorial Day, birthday (9 June), 4 July, Halloween, anniversary (10 Nov), Veterans Day, Thanksgiving. Birthday and anniversary can be changed in Settings.
- Art: june-art/src/holidays.py, then `PYTHONPATH=<june-art/src> python3 tools/export_holidays.py <june-art/src> <game>` (after export_house, export_shop, export_decor): sheet_holidays.png and manifest "hol". Christmas decorations stay up on 31 Dec / 1 Jan, so the New Year's pieces must fit around them.
- Halloween costumes: costumes.js (after clothes.js, also in stage.js SCRIPTS). holCostume(year, seed) = a different one each year.
- Easter: five eggs hidden in five views; all five = one free date (S.hol.treat, dateCost()).
- Keepsake case (sewing room, x 68-106, y 29-72): HOL_KEEPS says which action earns which; holKeep(id) for others (christmas.js uses G.holKeepSay("christmas") when the presents are opened). It appears once he has been in another room.
- Try any day: dev panel "Pretend it's..." (JuneDecor.days). Checks: hol_play.py, hol_talk.py, hol_eggs.py, hol_keeps.py, costume_full.js. Previous files: phase12/holidays_backup/.

## Captions for June's errands (22 Dec). Live, sw june-enh-holidays2
The caption under the room is written for the player; an errand's own words (THINGS name, "doing") are written for June. game.js errandCaption() words it by what she's doing (fetching, picking up, handing you, putting back). A new thing whose name says "you", "your" or "him" needs `seen` and `brief` (and `own: true` if it's hers): see the presents in christmas.js.

## Santa dress, full check (22 Dec). Live as 1797978175-7dbc (sw june-enh-holidays3)
tools/shop_full.js santa: 193 of 193 clean (SHARD=0/3, 1/3, 2/3 runs it in three parts at once). Fixed on the way: a one-pixel line of underwear colour under the belt as she kneels; belt, fur and buckle now count as the dress (clothes.js final(), only for outfits with `fur`; the buckle has its own ramp cl_brass). Same fix for the swing and christmas dresses (`seal: true`, sw june-enh-holidays4): before and after compared on 16 moves each, only belt pixels differ. The other belted outfits were not looked at. Picture phase12/christmas/belt_line_fixed.png. Sheet: phase12/christmas/check/santa_all_moves.png.

## Weather, seasons and winter gear (22 Dec). Live as 1797978981-0de8 (sw june-enh-weather1), previews approved by the person
- What the weather is: `game/weather.js`, `JuneWeather.at(date)`, from June's date alone (nothing saved). Snow every 22-25 Dec. The Fourth, Halloween and Easter are kept dry in `dayPlan`, because June spends them outdoors. Settings > Season holds one season; Dev > Weather forces a kind.
- What June does about it: game.js, section "weather and seasons". Rain while she hangs the wash: she takes it down, then goes in.
- Pictures: yard and porch from `june-art/src/rooms_weather.py` + `tools/export_weather.py` (sheet_weather.png); the seasonal walk, drive and picnic from `june-art/src/dates_flat/` with SEAS=spring|autumn|winter|snow. Summer is the older approved art, untouched.
- Winter gear = `OUTFITS.wintercoat` in clothes.js (hat, scarf, mittens and stockings come from `winterHooks`). `plan()` puts it on her outdoors when `wxCoat(now)`; a Halloween costume wins over it. She isn't shown outdoors until the coat pictures are drawn (`coatWait`). Changing its look now needs a `rev` on the outfit.
- The scarf's hanging end is real cloth: a chain of 9 points (`TAIL`, `tailStep`, `tailRaster` in clothes.js), stepped with the skirt, kept off her chest, gliding to rest over the last 8 frames of a move that ends (`left` in motion.js clothOpts), so the next move starts from the same place.
- Tests: `tools/weather_play.py <game> <out> [nodates|wash|coat] [0|1]`, `tools/weather_shots.py`. Run the wash part alone: on a busy machine it runs past its 90 s limit. `dates_test.py` needs S.season='summer' and S.dev.wx='clear', or winter closes the drive and picnic. `xmas_play.py season` can fail "nothing Christmas in her prompt" on the second layout, on the Christmas version too: the test jumps back from January to November and she remembers Christmas Eve.
- Full outfit check: 143 of 143 moves in the coat; look_snow in 20 of 20 outfits. Files replaced are in `phase12/weather_backup/`, previews in `phase12/weather_draft/previews/`.

## Settings and Dev mode cleaned up (22 Dec). Live as 1797980497-cb5c (sw june-enh-menus1), approved by the person
- Both menus are tabs (`setupTabs` in game.js; [data-tab] / [data-pane] in index.html). Settings: June, Calendar, Sound, Save. Dev: Time, June, Testing. A new control = one `.set` line in the fitting tab; every tab must fit a phone without scrolling.
- Gone: old 2D look, old Talk list, "choose her own day" (0 thoughts = Off), love/money line, second Body movement slider; dev Mood, Wake her, Back to her routine, love buttons, Clear new hearts, +$10, -10 min. `dropOld()` cleans saves that still have an old switch on. The flags S.enh.sprites, S.enh.off and S.brain.off still work for test tools until the next load.
- `[hidden]{display:none!important}`: before, "Yes, erase everything" and the Approve/Reject row showed all the time.
- Older notes above that say Settings > "June's new body" now mean "Her body and moves"; its phase 3 test motions are only reachable by `__bodylab.set({move:"d:turn"})`.
- Test: `node tools/menus_test.js <game> <out>`. Previous files: phase12/menus_backup/. Previews phase12/menus/previews/.

## Pink belt line, all belted outfits (22 Dec). sw june-enh-belt1, close-ups approved by the person
- closeBelt() in clothes.js (called in final()) closes a gap of up to 16 px of underwear or skin at her waist when only the outfit's own colours are round it. Automatic for every outfit with a belt; `rev` raised on the 15 outfits it changes (turquoise and capris never had a gap).
- A belt must use a `cl_` ramp: the content check runs after final() and repaints any other colour (the cowgirl's shoe_brown belt) underwear pink. Hers is now cl_saddle, same brown.
- Checked: 1530 of 1530 moves (15 outfits), content check 0 everywhere; hike_table / hike_counter still show briefs on purpose. Tool: phase12/belt_line/draft/belt_scan.js (needs a __SCAN hook round closeBelt). Previous files: phase12/belt_line/backup/.

## Ready-drawn moves: no more waiting the first time (23 Dec). sw june-enh-packs1, stage VER unchanged (p8c-12)
Asked for by the person: she froze 30-60 s the first time she used a move. Cause: the device drew every move from scratch (20-90 frames, about 0.1 s each on a desktop, slower on a phone) for every outfit, and again after every change to her clothes.
- game/packs/: finished pixels for her everyday moves in 14 outfits. index.json lists what is in which file; `<outfit>-a-*` = standing, walking, turning, sitting, usual chores, `-b*` = her other moves, `-c*` = carrying things (housedress, christmas, santa, gingham only). One entry = the plain picture + thin layers (stockings A/B, each set where it shows, bracelet), so every combination is covered. Drawn with Body movement at Gentle (0.5).
- game/packs.js: finds, downloads and unpacks an entry; files are kept in IndexedDB so they're downloaded once. An outfit's packs only count when stage.js VER and the outfit's `rev` match.
- stage.js: pictures come from the packs, then the device, then drawing. Drawing uses up to 4 workers, and free ones share one move (each does every 2nd, 3rd... frame; `join`). `bank()` draws moves that aren't in the packs one at a time while nothing else is waiting. Love tier in the key is now only "Head over heels or not" (that's all her skirt looks at); older saved pictures are still found.
- game.js: packsAhead() downloads what she'll wear in the next 24 h and banks the rest for her current outfit; while a standing move is still being drawn she plays idle instead of its first frame.
- NOT in the packs: undress, tease, skirt lifts, leaning scenes, rummy beats, lingerie / chemise / robe, the 5 costumes, dates, moves made in chat, other Body movement settings.
- **After any change to body, clothes, lingerie, props, motion or moves: bump VER or the outfit's rev AND rebuild**: `python3 mk.py`, `node build.js raw 4 1` (about 2 h, resumable: delete raw/<outfit> to redraw one outfit), `node assemble.js raw ../../game/packs`, then `node sample.js 5 1` (compares random moves with a fresh drawing). Tools in tools/packs/ (paths at the top of each file point at /tmp/w: `orig` = the game files, `build` = these tools). Remove old packs/ files when publishing.
- Previous files: phase13/packs_backup/.

## True to events + Claude writes her reactions (23 Dec). sw june-enh-true1, no picture changes (packs untouched)
Asked for by the person: a thought said it was morning at 4 PM; paging through the rooms became "you told me to stay", "you rushed off", "you came back from work"; Claude should also write her answers to touches, gifts and interactions.
- Causes found: thoughts got a much thinner set of facts than chat; the morning plan note and old thoughts were passed on all day; standing in the other half of her room read as "He's away (at work or out)"; every glance into her room was "He just walked in", every arrow tap "He just left"; places she stayed for a scene read as "He asked her to be here".
- game.js: `juneFacts()` = one block of facts for chat, reactions and thoughts (put new facts THERE, never in a single prompt). `S.log` / `logSaid` / `logDid` / `historyText()` = what was really said (only lines that were shown) and done, last 80; every prompt gets the last 24. `TRUTH_RULES`. `untrue()` drops an unprompted thought or line with the wrong time of day or something he never did.
- A new place she stays (`B.pos`) needs `asked: true` only if he asked for it in chat.
- Presence: `S.homeAt` (home since; reset after 30 min closed), hello after 1.5 s in her room (`greetTick`), "he came in" after 5 s and only if they weren't together in the last 3 min, "he left" after 30 s together + 20 s away. `GREET_HOME` (data.js) = 5:30 and lunch hellos when he's been home already.
- Reactions: `reactThen({ what, notes, back }, stockLine, then)`. The scripted line is still picked and keeps its movements, narration, love and memories; Claude's words go on top (`reactMerge`). About 1-2 s of "..."; error or 9 s without an answer = the scripted line. Leaving the room meanwhile settles it at once (`reactPending.flush`), so a gift is never lost. Covers touch, give, interact, the old Talk list, clothes / lingerie / house shopping, changes of clothes, date moments. Counted with chat replies, not with her thoughts.
- Still scripted: fade scenes, strip rummy, the tease dance, trimming the tree and opening presents (words timed to her movements), things done while she sleeps, her hellos.
- Tests: `node tools/true_rooms.js <game> <out>`, `true_react.js` (every action), `true_home_date.js`. Previous files: phase13/true_backup/.

## The save is also kept with the Claude account (23 Dec)
`cloud*` functions in game.js, just above `memInit()`. The game still runs on localStorage; a copy goes to one db document,
`data/users/<uid>/lists/save/main` (outside the memories collection), with the save as a JSON string plus her own moves.
- Sent 30 s after play at most, every 5 min when idle, and on leaving the app. Nothing is written before a confirmed read (`fromCache` false).
- Start: a device with no save holds the loading screen up to 20 s for the account's answer, then restores it. No answer: a new game marked `S.unsure`, which never overwrites the account.
- `S.seed` = which game, `S.playedAt` = last tap (real time), `S.ended` = games he erased or replaced. Same game: the later played one wins. Different games, or played on two devices apart: he picks (`#savecard`).
- Start over and Restore call `cloudForce()`: any new code that replaces S on purpose must too.
- A replaced local game stays in localStorage as `june-enh.save.v1.before`.
- Test: `node tools/true_save.js <game> <out> [parts, e.g. 13]`. Backup: `phase13/save_backup/`.

## Holiday outfits (23 Dec). sw june-enh-holoutfits1, stage VER unchanged
Asked for by the person: a special outfit for every special day that had none. Christmas (santa, christmas) and Halloween (costumes.js) had theirs; twelve new ones in game/holiday_outfits.js (loads after costumes.js, page + worker): hol_nye, hol_newyear, hol_valentine, hol_patrick, hol_april, hol_easter, hol_memorial, hol_birthday, hol_july4, hol_anniversary, hol_veterans, hol_thanksgiving.
- Format: a clothes.js outfit with `holiday: true`. `SK.*` = skirt shapes (`hw` width table, `hemFn` = a hem of its own); `WEAR` = what's in her hair; `PAINT` = collars, bibs, straps, pins. Prints get (x, y, exact x, side), so they run round the skirt (`cloth`, `ring`).
- When: `HOL_OUTFITS` in holidays.js (`from` = minute of the day; New Year's Eve from 4 PM and on past midnight). `holDress()` in game.js puts them on; `outfitOwned` only lets them out on their own day. Talk: "Admire her outfit". Nightwear at night and the winter coat outdoors as always.
- `liftLimit`: holiday outfits never go above mid-thigh, whatever her love tier (so they have no `|t3` pictures).
- Ready-drawn: all 12 for her everyday moves; carrying things only for Valentine's, birthday and anniversary. `node merge.js <new packs> <game>/packs` adds newly drawn outfits to the packs already there, so the others needn't be redrawn. `LOOK=<work copy>` with build.js also writes clothing checks and a middle picture of every move to raw/look.
- The person's review: straps must reach over her shoulders; every outfit its own skirt shape; nothing that puffs out at the waist or hips.
- Tests: tools/hol_outfit_days.py (what she wears on each day), tools/hol_outfit_play.py (scenes). Previous files: phase14/holiday_outfits/backup/.

## Pretend days, restore, storage and old drawings (23 Dec). sw june-enh-pretend1, stage VER unchanged (packs untouched)
Asked for by the person after an assessment ("You can do all of them").
- Pretend days: the first use of Dev > Time puts the real save aside in localStorage `june-enh.save.v1.real` and sets `S.pretend`; "Back to real time" (`pretendEnd()`) brings it back (settings changed meanwhile are kept). While `S.pretend`: no account writes, no memory writes or deletes, Backup exports the real game, a "Pretend" tag shows beside the room's name (tap = Dev). Restore and Start over end the pretending first.
- `newGame(n)` is the ONE way to put another save in S (pretend end, account copy, restore, start over): it resets everything that was going on and calls `shopApply()` + `JuneDecor.refresh()`. New session variables that must not carry over go there; ones holding a clock time go in `clockMoved()`. `sameGame()` drops Claude's answers asked for in a game that's gone.
- `mendTimes()` / `mendMems()`: at start, removes what older pretending left (log lines and memories dated after now or before 12 Dec 2026; this year's tree and presents if they can only be from pretending). The save before the first mending stays in `june-enh.save.v1.beforefix`.
- packs.js `tidy()`: 30 s after the first prefetch of a visit, pack files of outfits not worn for 21 real days leave the device (`june-enh.worn.v1`), and drawn pictures of an outfit's older `rev`. They download again when needed.
- `assets/sheet_base.png`: the few pieces of the old 2D sheets still used. manifest `lazy` = sheets not loaded at start; `sheetOf()` fetches one if an old drawing is needed as a stand-in. After ANY export script that changes the manifest or old sheets, run `python3 tools/export_base.py <game>` LAST.
- Test: `node tools/true_pretend.js <game>`. Previous files: phase14/assess_backup/.

## Ordinary games at the dining table (24 Dec). sw june-enh-games1, stage VER unchanged
Asked for by the person: "regular mini-games", checkers or ordinary cards at the table with June chatting. Nothing comes off and nothing is at stake.
- Interact > "Play a game...": checkers, Go Fish ("Go on with..." when one was left on the table). games.js = rules, how she plays and every written line; game.js section "games at the dining table" = the table, screens and buttons. Everything works without Claude: `reactThen` words the yes and the end when Claude answers, the written line otherwise.
- S.tg = the game in play (kept 24 h, saved after every move), S.games = wins, losses, draws and her checkers skill (0-4, +1 when he wins, -1 when she does). TG = what's moving now. `tgReset()` clears it (newGame calls it).
- 24 Dec, sw june-enh-games2: plain rummy removed at the person's word (strip rummy is the only rummy). Typed "rummy" = strip rummy, "cards" = Go Fish. dropOld() clears an old rummy game from saves. Before: phase15/games2_backup/.
- She dresses for a game: no nightclothes at the table (plan()).
- Moves: table_cards, table_move, table_cheer (moves.js) and table_think (built with JuneCompose, drawn on the device). The three are in the packs as one `<outfit>-g-*` file per outfit (not nightclothes): `MOVES=table_cards,table_move,table_cheer node build.js raw 4 1`, then `node add.js raw <game>/packs g table_cards,table_move,table_cheer`. add.js adds a few new moves to packs that are already there.
- tablehand.js = which pixels of her arm go over the table's edge, per outfit: run `node tools/table_hand.js` after changing table_move, her body or an outfit's sleeves, and for a new outfit.
- Tests: `node tools/games_test.js` (rules, how she plays, line lengths), `node tools/games_play.js <game> <out> [checkers,fish,keep,ai]` (whole games in a browser). Previous files: phase15/games_backup/.

## June without Claude (24 Dec). sw june-enh-own1, stage VER unchanged
Asked for by the person: the game must work as fully as possible when Claude can't write her replies and actions.
- own.js = `JuneOwn`. `ask(kind, prompt, opts, facts)` is the ONE way game.js asks Claude (chat, date chat, thoughts, day plan, catch-up, nightly diary, new moves). It never fails: when Claude is off, resting, slow or not allowed it answers itself with `mind(kind, facts)`, in the same JSON shape. Any new use of Claude goes through `ask` with a kind that `mind` knows.
- Rest after a used-up limit: 30, 60, 120, 180 min; after other errors 2, 5, 15, 30 min. For 12 h after a limit Claude only answers what he types; her thoughts and reactions are her own. State: `S.own`. Setting: `S.enh.ownWords` ("Who writes her words").
- own_lines.js = everything she can say and how she understands: a block per intent (`~` example messages, `!` a pattern that decides at once, `=` replies). To teach her something new, add a block. own_words.json = word vectors (spaCy, MIT) for messages worded differently; made by phase15/offline/mk.py + nouns.py.
- game.js names are not global: own.js gets them through `JuneOwn.join({...})` just before `boot()`. A new one goes in both lists.
- Asking her to do something (`DO_ACTS`, `DO_ACTIVITY`, `DO_PLACE`, `DO_BODY`, `OUTFIT_WORDS`) only starts actions the game allows at that moment.
- Back up uses the `downloads` capability (a page can't save a file by itself inside Claude); if that's refused, the save code is shown to copy.
- Tests: `node tools/own_talk.js <game> [show] [queries file]` (what she understands), `node tools/own_days.js <game> off|limit|date|save` (whole days). Previous files: phase15/offline_backup/.

## June without Claude, second round (24 Dec)
- **own_sense.js + own_sense_0..1.json** (about 11 MB, all-MiniLM-L6-v2, Apache 2.0, 4-bit blocks widened to 8-bit on load, made by phase15/offline/pack.py): turns a sentence into 384 numbers so that messages meaning the same match. Loaded only when Claude isn't available (setup() in own.js, or readyFor() before a reply, which waits up to 6 s). Without these files she falls back to the word vectors of round 1.
- **own_vecs.json**: the numbers of every example line. RULE: after changing any `~` line run `node tools/own_vecs.js game` (only new ones are worked out).
- **own_more.js**: 390 or so more subjects, same format as own_lines.js plus `? pattern` (must also match), `>` (what she adds when asked why / tell me more), `&` (her side of it on "what about you?"). Also riddles, trivia, I spy, facts, capitals, OWN_PLAN.
- **own.js**: followUp, know (sums, spelling...), playTurn (riddles, trivia, I spy, guess the number, knock-knock), heed (reminders, wake me), promise (plans for later, S.own.plan), about (S.own.about: birthday, age, pets...), keepAnswer/kept (Claude's own good answers, reused later), tick (every 5 s: reminders, plans, second half of a request).
- Tests: tools/own_talk.js game show <file>, own_convo.js game, own_ticks.js game [nosense], own_days.js. New home-only subjects belong in HOMEY (own.js), so they aren't said out on a date.
- Backup of the files replaced: phase15/offline2_backup/.

## June without Claude: 1956 and her surroundings (24 Dec). sw june-enh-own3, version 1798134814-7a47
- **OWN_LATER** (own_more.js): what came after 1956 (gadgets, brands, web, films, singers, leaders, events), `[kind, pattern, her lines]`. tooNew() in own.js checks it before anything else, in any sentence form. Add new modern words there. Things she does know from 1956 go in OWN_KNOW.
- **aware()** (own.js): what's around her (OWN_ROOM, matches the drawn rooms), where things are (OWN_WHERE), sitting/standing/in bed (bodyNow), her looks, what he just said. RULE: when a room's furniture changes, update OWN_ROOM and OWN_WHERE.
- **OWN_RULES** (own.js): lines only allowed when true (heels, mascara, spoon in hand...), on top of CONTEXT_RULES in data.js.
- own_ticks.js takes a part: `game sense a` or `game sense b` (run both at once). Backup: phase15/offline3_backup/.

## June without Claude: longer talks, her own stories, more variety (24 Dec). sw june-enh-own4, version 1798137272-824d
- **own_talks.js** (new; format at its top): OWN_TALKS = talks as small trees (his answer picks the next step) and stories of her life (`$ arc number | recap`), one chapter every day or two. OWN_SAYS / OWN_ADD / OWN_REACT = extra lines, joined to the lists in own_lines.js, own_more.js and data.js ACTIONS as the game loads.
- own.js "longer talks": talkBook, talkSay, talkTurn (his answer), talkBack (goes back to her question after an aside, once), hookTalk (old subjects that open a talk), lifeNow/lifeNews (chapters; S.own.life), lifeText (juneFacts tells Claude the same news, via JuneOwn.news). S.own.talks = when each talk was last had.
- tierFor(): extra touch lines never open a new love tier in an action's list, because poolOf only takes the two highest.
- After changing a ~ line in own_talks.js run own_vecs.js. Test: `node tools/own_tree.js game` (plays every talk with random answers; "off" must be empty). Backup: phase15/offline4_backup/.

## June without Claude: understanding, remembering, saves, the year (24 Dec, round 4). sw june-enh-own5, version 1798139734-f627
- **own_extra.js** (new): OWN_TALK4 = 162 subjects from 830 newly written test messages (tools/messages/n1-n4.txt; about 8 in 10 of the unseen ones fit). Its `~` examples are taken away from older subjects with the same example, and its `!` patterns win ties (`it.first`). OWN_WHO, OWN_RECALL, OWN_YEAR too. After a `~` change run own_vecs.js.
- **remembered()** (own.js): OWN_RECALL = [memory text pattern, her lines]; each memory once, one a day, 30 hours to 75 days old, never deaths or illness in hospital. New `^` memory wordings need a pattern there. favSupper(): his favorite food is supper about every ninth day.
- **OWN_YEAR**: think / say by month, near (5 days before), on (the day), after (25-31 Dec), plan / planOn (day notes), when (needs this weather or hour). Quiet if another season is set in Settings.
- **Saves**: backup reminder monthly when the account keeps the game, weekly when only this device does; asks the browser for lasting storage. memLoad(): an EMPTY account no longer wipes her memories, they are sent up again.
- Tests: own_memory.js game mem|year|save, true_save.js part 9. Backup: phase15/offline5_backup/.

## Freeze June, and the order of the rooms (24 Dec)
- Settings > Calendar > Freeze June. `S.frozen = {at, p}` holds the moment and what she was doing; `plan()` returns that while it's set, her ticks, needs, mood, love and catch-up don't run, and she is drawn at `S.frozen.at`, so she stands perfectly still. The clock, calendar, weather and his pay go on. Talk, Touch, Give and scenes answer with a note.
- Unticking works when Settings closes: `unfreezeJune()` moves lastSeen, needs and memory-fading times up to now, then `thawGreet()` says one of the dizzy lines (`THAW`) when he's in her room and she's awake, and she walks on with her day.
- Any new thing that changes June over time must skip while `S.frozen`.
- Room arrows follow `ROOM_WALK` in game.js: porch, living room, bedroom, bathroom, sewing room, dining room, kitchen, backyard, and round to the porch. `man.order` stays as it is: it numbers the light-mask pictures.
- Test: `node tools/freeze.js game <out>`. Known: menus_test "old save cleaned on load" fails, and failed before this change too (a save from the first branch versions; not looked into).
- Live 1798140643-720a (sw june-enh-freeze1). The version before: phase15/freeze_backup/.

## The big stock of her own words (24 Dec)
- own_stock.js: 1,077 lines written by Claude ahead of time: hellos per activity, thoughts per activity/event/mood/love, her diary while he's away, hellos when the game opens, coming to find him, answers to touches, gifts and things done together. Headings are explained at the top of the file; own.js adds them to the lists when the game loads. The fade scenes, strip rummy and tease dance were left alone.
- She remembers her last 400 own lines (`SAID_KEEP`), and `unsaid()` picks what she hasn't said lately, else one from longest ago. When a small set is used up, she thinks about something else.
- `greet()` now also drops hellos that don't suit the hour (`untrue`).
- Tests: `node tools/own_stock_test.js game` (form, repeats, 1956) and `node tools/own_stock_play.js game` (twenty days of thoughts).
- Live 1798144819-4055 (sw june-enh-stock1). The version before: phase15/stock_backup/ (it had no own_stock.js).

## More lines for the holidays and special days (24 Dec)
- own_hol.js: 325 lines for the 13 days in holidays.js plus Christmas Eve and Christmas (first hello, the rest of the day, the day before, thoughts, first present, holiday activities). Headings are explained at the top; own.js adds them at load. Rules for the hour are at the bottom of the file.
- New: `holDayHello()` in game.js. After the first hello, about 6 in 10 of her hellos on a special day come from `HOL_DAY`.
- Test: `node tools/own_hol_play.js game 1` plays every day at eight hours.
- Live 1798151647-a75b (sw june-enh-hol1). The version before: phase15/hol_backup/.

## Ready for a free web page (26 Dec). sw june-enh-web1, stage VER unchanged
- On a `.github.io` address the game no longer waits 20 s for Claude before asking for a name (`waits` in game.js). Everywhere else, Claude included, nothing changed. The Claude artifact doesn't have this change yet and doesn't need it.
- How to turn the page on: docs/GUIDE.md, section 7.

## New Home Screen icon (27 Dec). sw june-enh-icon1, stage VER unchanged
- The house at dusk, picked by the owner from three. Drawn by `june-art/src/icon.py` at 60 x 60 and saved as icon-dusk-180.png and icon-dusk-540.png, in place of icon-180.png and icon-512.png. If the picture changes again, use new file names, so phones don't reuse the old one.
- An iPhone keeps the old icon for an app that's already on the Home Screen. Deleting the app erases its save, and adding the page again makes a second app with an empty save. So: back up in the old one, add the page again, restore in the new one, and delete the old one last.
