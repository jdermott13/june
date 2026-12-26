# June: the game (Milestone 1 playable, 7 Dec 2026)

- `game/`: the web app. `index.html` + `data.js` (schedule, outfits, every interaction and line of dialogue) + `game.js` (engine) + `assets/` (sprite sheets, manifest, font) + PWA files (`manifest.webmanifest`, `sw.js`, icons). Static files: host anywhere.
- Preview: private artifact https://claude.ai/artifact/YJ5YeeVPppHefHWgTgySAv (saves in that browser only; the home-screen install comes with private hosting).
- `tools/export_game.py JUNE_SRC AP_SRC AP_TOOLS OUTDIR`: renders the LOCKED art (june_fit, june_back, rooms) into `game/assets`. Upright front poses are exported with the neutral face plus per-expression face patches; check G-FACE proves base + patch == the locked sprite for every pose. Re-run after any art lock changes. ~40 s.
- `tools/playtest.py OUTDIR "js" steps...`: Playwright + Chrome phone screenshots (serves game/ on :8765; window.__june test hooks: skip(hours), goTo(view), openMenu, doAction(id)).
- Screens: `screens_v1.png`.

## How it works
- Canvas 180x320, integer-scaled in device pixels. Status bar 0-21, room 22-235, dialogue + buttons 236-319.
- Clock: June's time = local time + shift (default 9 h, Settings). Schedule tables WEEKDAY/SATURDAY/SUNDAY in data.js map June's time to an activity (room view + rooms.py spot + animation). Bath/study/porch moments use the 4 M1 rooms until M2.
- Outfit by time of day (scheduledOutfit); "Ask her to change" lasts until the next block (6:30 AM, 4 PM, 9 PM). Bed poses force nightwear.
- Money: $7,000/yr = $0.80/h, accrues continuously. Love 0-100, 5 stages / 4 tiers. Gains halve per repeat within 4 h; gifts worth more when she's low. Away >12 h: love drifts (max -30); >24 h pouty, >72 h anxious (reunion line, clears after a few interactions).
- Movement: she walks in from under the dialogue box (back walk) and leaves toward you (front walk). On Talk she turns round from back-view tasks. Talk > Call her here brings her to your room for 20 min.
- Fade to black (Head over heels): fade, "Later...", afterglow in bed for 30 min.
- Placeholder effects (not locked art): evening/night colour tint, foot shadow, hearts, idle blink (her locked closed-lid eyes on the neutral face).

## Playtest 1 changes (7 Dec 2026)
- Lines are little scenes: a line is [face, text, fx, who] or a list of them (one beat per tap). fx: hop bounce shake sway dance | kiss model hips standA standB back turn | heartsN notesN sparkle bang dots zzz | fade. situ/again/first variants per action. 70 actions, ~390 beats.
- Outfit change: she walks off toward you and comes back in the new outfit.
- Love pacing: LOVE_RATE 0.4, first 3 points per June-day easy, then x0.15 (data.js). Dev mode "Fast" = x5, no daily limit.
- Dev mode (Settings > Dev mode): time shift/jump to activity/real time, money, love + stages, love speed, mood, outfit, put her in a room, back to routine, wake, replay first-time scenes, reset repeat limits, simulate time away, on-screen debug info.
- Fix: calling her clears the post-fade "in bed" state.

## v3 (8 Dec 2026): reaction poses in the game
- Picked reaction poses (june-art/src/june_react.py GAME) are exported for all 6 outfits. Poses with a hand or bouquet over her face ship baked (no face patch).
- New pose fx (data.js header): hug jump gasp mouth chest pout cross stamp flowers bouquet smell choc chocbox slip undressA undressB, plus "dance" = her solo dance loop (DANCE_STEPS in game.js).
- She gasps / pouts on her own when a line has that face and no pose (nextLine).
- Flowers: a random kind each gift (FLOWER_KINDS; {flowers}/{Flowers} in lines).
- Undress plays out in beats (off the shoulders, then lower) before the fade.
- Fade-to-black scenes: FADE_LIMIT 2 per day (day turns at 4 AM), 3 h apart; dev mode "Unlimited fade-to-black scenes".
- tools/playtest_scenes.py: scripted scene screenshots (setup:love,view,skip  do:action  tap  wait  js:).

## v3.3 (8 Dec 2026): more lines, no repeats
- Every option kept (the person declined merging). 75 actions, ~1,150 action lines + ~120 greet/afterglow/etc. Every action has 10+ lines at every love stage.
- Shuffle bag (game.js poolOf/drawLine/pickFrom): pool = list for her highest stage <= hers + the one below; no line repeats until the pool is used up, then it reshuffles (never opens with the last line). Kept in the save as S.lines. Greets, not-now, afterglow, outfit-change lines and flower kinds use bags too. Dev "Reset repeat limits" also clears the bags; debug overlay shows the bag progress.
- situ can be {tier: lines}; sits = per-action situations; only = situations that always use their own lines; first can be {tier: scene}; {dress} = dress/nightie.
- Fixes: "Ask about her day" only from noon (her time); "Zip up her dress" only in ZIPPED outfits (turquoise); "Make love to her" / "Let her take charge" (were early night / ask what she wants).
- New fade-to-black scenes (Head over heels, count toward the daily limit): Take her on the couch, Bend her over the table (dining), Bend her over the counter (kitchen), Go down on her, Ask her to go down on you. fadeStay: outside the bedroom she stays in that room afterwards (AFTERGLOW_STAY).
- tools/check_lines.js DATA MANIFEST: pool sizes, faces, fx names, ASCII. tools/playtest_lines.py GAMEDIR OUTDIR: no-repeat, reload persistence, stay-after-fade, zip gating, every action x stage smoke test.

## v3.4 (8 Dec 2026): fade-scene lead-ups and after looks
- New approved art (june-art/src/june_bend.py hand-painted hiked hips, june_scene.py kneel/tie/after; golden locked/june_scene_v1.png) exported by `export_game.py` `scene_sprites()`: back `bend_counter(_up)`, `bend_table(_up)`; front `kneel_A`, `tie_A`, `after_A`, `after_B` (day dresses only).
- data.js `lead:` scenes play after the line and before the fade (fx `bend hike kneel tie`, held until the fade; BEND_AT in game.js places her at the counter/table). Outside the bedroom she fades back in dishevelled (after_A/B), says an AFTERGLOW_STAY line, then a FRESHEN.go line (fx `freshen`): she walks off, is away ~15 s, and comes back with a FRESHEN.back line.
- Tests: `tools/check_lines.js`, `tools/playtest_scenes.py GAME OUT` (screenshots every beat), `tools/playtest_lines.py`.

## v3.5 preview (8 Dec 2026): new intimate moments (lingerie still in review)
- New actions (data.js, end of ACTIONS): `whisper` (talk, Smitten+), `fantasy` (talk, HoH; first time = her confession, unlocks the wake-up), `kisswake` (touch, asleep; wakes her, sets S.kissWoke 15 min), `wakeup` (act, HoH, in bed right after a kiss awake + seen.fantasy; lead fx `wakeopen` = bed_B_open1..3 frames, then fade), `firstmove` (act, while S.invite).
- She makes the first move: `INITIATE` (data.js) + `tryInitiate()` in greet (game.js): HoH, fade allowed, 22% chance, 6 h apart; "Let her lead you away" shows in Interact for 10 min. Dev button "She makes the first move".
- ctx gained `seen`, `invite`, `kissWoke`; actions gained `kissWake`, `clears`. Pose override `frames` (t0/step) animates scene frames.
- Art: june-art/src/june_wakeopen.py (new mouths open1-3 in june_face.MOUTHS; A lidded / B closed; CHOSEN None -> A exported). export_game.py scene_sprites adds bed_B_open1..3 for nightwear.
- Lingerie art in review: june-art/src/june_lingerie.py (+lint_lingerie.py, review_lingerie.py); not in the game yet.
- Test: tools/playtest_v35.py GAME OUT.

## v3.6 (8 Dec 2026): lingerie in the game (art LOCKED, june-art/locked/june_lingerie_v1.png)
- Export: `june_fit.LINGERIE = set` paints a set instead of her base underwear. export_game.py writes `man.lg` patches: `oid|view|pose|set` for every dressed sprite (only where it changes; hiked-skirt bend sprites get a colour swap of the hand-painted briefs, so their shape stays the base briefs), and the "lingerie" pseudo-outfit (no dress; all non-bed poses front + back) with `|set`, `|set|gA/gB` (garters), `|set|nA/nB` (chemise in the set's colour / robe). ~12 min, 7 sheets.
- Game: S.lg {owned, wearing, garters, garter, negs}. Give > "Lingerie..." (Smitten+): buy a set / garters / chemise / robe (LINGERIE in data.js: prices, lines); she changes into it for 20 min, then wears the set as her underwear. Talk > "Ask her to wear..." picks the set, her everyday underthings, garters on/off. Outfits lingerie/chemise/robe (OUTFITS lg:true) draw the "lingerie" sprite + patches; never in bed. changeInto() = shared walk-off-and-change.
- Test: tools/playtest_lingerie.py GAME OUT.
- v3.6b (8 Dec, the person's bug report): "Ask her to change clothes" now shows whenever she's awake and out of bed (it was hidden while she was busy or sitting). "Ask her to wear..." lists per set "Only: <set>" (she changes into just that set) and "Under clothes: <set>", plus the chemise/robe. LINGERIE.sets[].short = menu names.
- v3.6c (8 Dec, the person): Talk has "Ask her to wear..." (clothes only, was "change clothes"), "Ask her to slip into..." (a set alone, chemise, robe, stockings on/off; openSlipMenu) and "Ask her to wear under..." (set under her clothes / everyday underthings; openWearMenu). Menu labels max 26 chars (6 px monospace).
- v3.6d (8 Dec, the person): stockings + garters show under her regular clothes: june_fit.GARTER hook; export adds `oid|view|pose|gA/gB` patches (vs base, drawn after her set's patch). Slip into / wear under sit right after "Ask her to wear..." (before "show off"); stockings toggle in both menus. 8 sheets, ~25 min export.

- v3.6e (8 Dec): "Ask her to wear under..." and "Ask her to slip into..." now swap her underwear only once she has walked out of sight (changeInto then-callback). Cache june-m1-v3-6f.
- v3.6f (8 Dec, the person): gifting a set/stockings swaps her underwear only once she is out of sight (putOn via changeInto then). Black stockings (garter A) lost the back seam (person asked; golden june_lingerie_v1.png re-locked). Cache june-m1-v3-6g.

## v3.7 (8 Dec 2026): strip rummy (art in review: june-art/review/rummy_v1/)
- Art: `june-art/src/june_rummy.py` (+ `review_rummy.py`): hand-drawn card fan + hands over her locked sit_A (couch), strip stages (`STRIP`: shoes/slippers, apron, gloves, then dress -> lingerie sit), props (shoes on the rug, folded clothes on the couch), and the last-hand pose `bare(set)` (person's pick 8 Dec: bra off, forearm across, other hand easing her briefs down a little; checks `nonip_bare` R-NONIP + `briefs_cover`). `june_fit.render` gained an opt-in `o["barefoot"]` (default off, goldens unchanged).
- Export: `tools/export_rummy.py JSRC APSRC APTOOLS game/assets` AFTER export_game.py (which rewrites the manifest): adds `sheet_rummy.png`, sprites `oid|front|cards_k`, `lingerie|front|cards`, `lingerie|front|bare`, their `man.lg` patches, and `man.rummy` (props, strip lists). ~30 s.
- Game: Interact > "Play strip rummy" (Smitten+, awake, not busy/in bed). `S.rummy` holds the whole game (saved); plan() puts her on the couch (act "rummy", outfit locked for the game). Quick 7-card rummy, her AI (RUMMY.herSkill), hand laid out melds-first with green dots. Loser of each hand takes one piece (her: herPieces(), stockings before the dress; you: RUMMY.yourPieces). In just her underwear and losing: Head over heels + fade allowed -> RUMMY.bare (fx bare) -> fade (fadeStay, counts toward the daily limit); otherwise RUMMY.stop. Quit button; fx strip/bare/rummyend. Test: tools/playtest_rummy.py GAME OUT [outfit set garter]. Cache june-m1-v3-7a.
- v3.7d (8 Dec): pushed-down tummy coloured from the real arms-out torso (_tummy_ref, navel + hip shading) in every set incl. sheer; thigh tops lifted LIFT=3 rows keeping the curved outline out to her hip sides (THIGH_TOP template; everyday briefs follow their own lifted hem). Sheets review/rummy_v4/.
- v3.7e (8 Dec): every rummy lap redrawn from the person's pick (her right leg in the last hand, everyday briefs): june_rummy.HEM = where her thighs begin per column (right leg's stepped hem, mirrored), plain hip skin below, thigh outer lines x31/52 from row 99, gap line x41 (centred over her knees). Replaces LIFT/THIGH_TOP. Sheets review/rummy_v5/.
- v3.7f (8 Dec): last hand, lingerie sets: the waistband/strings come down with the briefs and run out to her hip sides (bare(): one row of the band's own top colour + its darker row, from each top corner, rising 1 px per 4 toward the hip). rebuild_lap removes lone set corner pixels below the line (divots) and runs the hem line on to meet the set. Sheets review/rummy_v6/.
- v3.7g (8 Dec, person): the approved lap is on her other sitting sprites in underwear too: june_rummy.fix_lap(img, pn, garter, neg, set_ramp) for sit_A (same lap as the cards pose; hands rest above it) and sit_B (legs crossed: same hem/hips, gap line run up to the briefs, crossing thigh's contour kept, stockings/chemise/robe cleaned the same way). export_game.lingerie_pose applies it (front); export_rummy.py re-exports lingerie|front|sit_A/sit_B + their patches into sheet_rummy (stale sit patches dropped first), so a full export isn't needed.

## v3.8 (8 Dec 2026): tease dance (art in review: june-art/review/tease_v1/)
- Art: `june-art/src/june_tease.py` (+ `review_tease.py`): `tease_sway`/`tease_sway2` (hands behind her head on the rig, raised_shoulder both sides, knees popping in turn) and `tease_hem_A` (day dresses only): the side of her skirt drawn up her thigh, HAND-DRAWN pixel grids HEM_A (+ BUNCH, the cloth in her fist); her body/underwear/stockings under it come from the same pose rendered without the dress, so lingerie sets and garters show. HEM_B (higher) is drawn but unused.
- Export: `tools/export_tease.py JSRC APSRC APTOOLS game/assets` AFTER export_game.py: `sheet_tease.png`, sprites `oid|front|tease_*` + `lingerie|front|tease_sway*` with lg/garter patches; G-FACE checked.
- Game: Interact > "Ask for a tease dance" (`teasedance`, Smitten+, standing, not busy). fx `tsway` (two frames looped every 650 ms + side sway) and `hem` (hem lift, or hands on hips in nightwear/lingerie) in teaseFx(); ends on the kiss pose. At Head over heels with a fade allowed, TEASE.bedChance = 0 (person 8 Dec: always just the kiss; toBed lines kept unused). Cache june-m1-v3-8b. Test: tools/playtest_tease.py GAME OUT. Cache june-m1-v3-8a.

## v3.9 (8 Dec 2026): sit her on the counter, ask what's underneath, strap + shoulder kiss (art in review: june-art/review/counter_v1/)
- Art: `june-art/src/june_counter.py` (`counter_part`: rig body, knees parted (legs -75/75, k 0.14), hands braced at her hips; whatever she wears rolled up to her waist by the HAND-DRAWN grid ROLL, cloth ramp + print, apron white kept; her body/underwear/stockings below from the same pose without the dress; `lingerie_neg` rolls the chemise/robe the same way) and `june_strap.py` (`strap_A` = locked stand_B + HAND-DRAWN grid SLIP: dress slid off her right shoulder onto her upper arm, base bra strap shows). Review sheets: `review_counter.py`.
- Export: `tools/export_counter.py JSRC APSRC APTOOLS game/assets` AFTER export_game.py: `sheet_counter.png`, `oid|front|counter_part`, `oid|front|strap_A`, `lingerie|front|counter_part` + set/garter/negligee patches; G-FACE checked. ~1 min.
- Game: `countersit` (touch, HoH, kitchen, fade, fadeStay): lines, then lead fx `perch` (sit_A) and `part` (counter_part), placed by COUNTER_AT (sink x 95, stove x 100) with COUNTER_TY 25 so her seat rests on the counter's front edge; no foot shadow (poseOverride.noShadow). `lead` can now be a function (COUNTER_LEAD / COUNTER_BARE for just her lingerie; one line bag per list). `underneath` (talk, Smitten+, not in lingerie outfits): {under} = her set ("the red satin set you bought me") or "my plain pink cottons", + stockings; at HoH a peek via the tease `hem` fx. `strap` (touch, Smitten+, standing): fx `strap` = strap_A held 12 s (lingerie outfits keep their pose). Cache june-m1-v3-9a. Test: `tools/playtest_counter.py GAME OUT`.

## v4.0 (12 Dec 2026): playtest feedback pass
- Build: export_game.py, export_rummy.py, export_tease.py, export_counter.py, then tools/export_v4.py (same 4 args) -> sheet_v4_*.png. Old build kept in archive/game_v3.9f/.
- Lines: order shuffled per new game (S.seed), each line filtered by CONTEXT_RULES (outfit, time, task, what she's about to do, today's log S.today). Long lines auto-split across boxes; intro shows before her hello.
- Every outfit/underwear change happens after she walks out of sight (gifts, stockings on/off, wear-under). Chemise/robe only sold once she owns a set.
- Fades: lingerie/chemise/robe versions of kneel/tie/after and both bend-overs; hiked bend shows the set + stockings worn under the dress. Messy look (hair + glow) stays while she walks off; she's hidden while away ("stepped out to freshen up").
- Art (june_v4.py): white stockings visible (under_lg_white_hose), garters show through chemise/robe, robe hangs off her body front/back, bracelet (Sundays, lingerie, 1 day in 3), gift props around the house (GIFT_PROPS in data.js).
- 20 new tier-3 fantasy lines: secretly very kinky, only things the game can show.
- v4.1 (12 Dec, person): chemise/robe in the bend-overs hang loose while she leans (bend_*) and flip up like the dresses when she lifts them (new lingerie bend_*_up); hiked nightgown/nightshirt/pencil skirts now ride up to her waist (june_bend.HIKE_HEM 65, was 74) so her set shows (export_v4 re-ships those *_up sprites). First-time scenes have 2-3 versions each (FIRST_ALT in data.js), picked per game seed.
- v4.2 (12 Dec, person): hair drawn over set/chemise tops in lingerie bends; lifted fitted/nightwear skirts drape over each cheek with a soft fold edge (no outline).
- v4.3 (12 Dec, person): chemise/robe now cover the sides of her hips in the lingerie bends (arm pixels hidden behind her body no longer skipped); no stray base-brief pixels or lining strip when lifted.
- v4.4 (12 Dec, person): in lingerie bends with chemise/robe her arms sit behind the cloth (june_v4._arms_behind: 1 px lap + outline).
- v4.5 (12 Dec, person APPROVED previews): v4.4 arm outline undone; chemise/robe sides fall straight from under her arms to the hem, over her elbows (_neg_bent).
