# Earlier game: Groundwork before Milestone 1

> From an earlier pixel-art game. Paths such as `art/heroine/src/` are that game's; here the code is in `art-pipeline/src/` and `art-pipeline/tools/`.

Goal: cut down the review → fix → re-review loop. The user should spend minutes per review, not an hour.

## Why the loops happen
From the heroine design session, the user's corrections fall into three kinds:

| Kind | Examples from this session | Fix |
|---|---|---|
| **Mechanical defects** | Arm cutting through the waistband, seams between parts, a pinhole at the waist, halter straps not reaching the cups, cleavage reading on one side only | **Claude catches these.** Automated checks run before anything is shown. |
| **Taste choices** | Bust size, eye style, how messy the hair is, thong vs. briefs | **Variant sheets.** Show 2 to 4 labeled options in one image. The user replies with a letter. |
| **Unwritten preferences** | Face too dark reads as evil, shoulders shouldn't look like ball joints, no lower lid | **A feedback log that becomes rules.** Each correction is written down once, turned into a check, and never repeated. |

## Groundwork

### 1. Asset linter (`tools/lint/`)
It runs on every sprite and frame before review. Anything that fails is fixed before the user sees it.
- **Palette:** every pixel is a color from a ramp. No stray colors.
- **Pinholes and specks:** no lone background pixel inside the sprite, and no lone sprite pixel outside it.
- **Outline:** a closed silhouette outline in the right line color for each material.
- **Seams:** no jump of more than two tones across a same-material join unless there is a deliberate shadow there (this catches the thigh/pelvis seam).
- **Layer order:** declared front parts actually draw over back parts (this catches the arm cutting through the waistband).
- **Attachments:** declared connections touch, such as straps to cups and a weapon grip to the hand (this catches the halter gap).
- **Symmetry:** front views are mirror-symmetric except for declared exceptions like the hair part and the light.
- **Content:** base-layer coverage is checked in every pose and outfit combination, so nudity can't happen by accident.
- **Adult proportions:** head-to-body ratio must be at least 5.5 heads for any sexualized character.

### 2. Feedback log, then rules (`docs/ART_RULES.md`)
Every correction the user gives goes here in one line, with a linter check whenever one is possible. New characters, armor and enemies are built against these rules from the start. The heroine's README "don't regress" list is the seed.

### 3. Review packets, not piecemeal images
Each review is one sheet containing:
- the asset at 1x, 2x and 8x, on biome backgrounds, mirrored, and animated as a GIF or strip with onion skin;
- a **diff view** when something changed, highlighting only the changed pixels;
- a checklist of what passed the linter;
- **numbered questions** with lettered variants.

The user replies with something like "1B, 2A, 3: hair one pixel shorter" and is done.

### 4. Parametric content, so the user reviews the system once
- **One body, many outfits.** Armor is a garment module fitted to the body's forms, like the bikini. Fit, layering and the base-layer rule are automatic. A new armor piece is a short spec (cut, coverage, straps, material) plus its tier palette.
- **Material tiers** come from one cut per archetype and tier, with palettes generated from a single base color through the same ramp formula.
- **Weapons** declare a grip point and angle, and every attack animation carries them automatically.
- **Animations** are keyframe poses on the rig, with frames in between generated automatically. The user approves a pose library once, and new moves reuse it.
- **Enemies and bosses** use the same form renderer and the same linter.

### 5. Golden locks for everything approved
`check_locked.py` extends to every approved asset and animation, so nothing approved can drift. Any change shows up as a diff.

### 6. The game is data, plus a developer panel
- Items, recipes, enemies, biomes, drops and tuning values live in JSON files, not code. Rebalancing is a data edit.
- An in-game **dev panel** (hidden toggle) has live sliders for jump height, speed, gravity, enemy damage, hunger rate and drop rates; a seed picker; a "spawn anything" menu; and an asset viewer for any sprite or animation. When something feels off, you tune it on the spot and copy the values back. It works on the phone too.

### 7. Automated playtests (Playwright)
Before any build is handed over:
- **Level generator fuzzing:** 500 seeds, each checked for a reachable exit, no softlocks and no spawn inside terrain.
- **Crafting graph:** every recipe can be reached from materials that can be found in the game.
- **Bot runs:** a scripted run through the vertical slice, with screenshots at checkpoints. This also checks for console errors.
- **Performance:** frame time on a throttled mobile profile.
- **Viewports:** phone landscape and portrait, tablet and desktop.

### 8. Town interaction template
Interactions play in a parameterized close-up window. Each one is a short script (who, setup, dialogue lines, poses, buff or discount granted) checked against the content rules. Writing the script is the creative step, and the template removes layout and animation work.

## Mobile
**Verdict: realistic, if it's designed in from day one.** It costs much more to add later.
- **Platform:** the browser build runs on phones as-is. Adding it to the home screen as a web app gives fullscreen, offline play and safe saves. Plain Safari can wipe saved data after 7 days of not opening the site, but a web app on the home screen is exempt.
- **Controls:** a virtual thumbstick on the left and jump, attack, skill and dodge buttons on the right, with sizes and positions adjustable from the dev panel. A Bluetooth controller also works through the browser's gamepad support. Magicite's pace suits touch better than precision platformers do.
- **Screen:** landscape only, with a "rotate your phone" prompt (iOS Safari can't force the orientation). Internal resolution is 640x360, scaled crisply to the screen. She is about a fifth of the screen's height, which is readable.
- **UI:** big touch targets. The inventory and crafting use tap-to-select then tap-to-combine, not drag only. Town close-ups fit a phone in landscape.
- **Performance:** 2D canvas with pre-rendered sprite sheets is fine on modern phones. A throttled mobile check runs in every build's tests.
- **Testing:** Claude tests phone viewports and touch emulation automatically. The user does a short on-device feel check per milestone.

## Order of work
1. ~~Linter, review-packet generator and `ART_RULES.md` (run on the locked heroine first to prove them).~~ **Done 26 Nov 2026.**
2. ~~Rig and pose library, then garment modules (convert the bikini to the module system and re-lock).~~ **Done 26 Nov 2026.**
3. ~~Game skeleton: build script, data files, dev panel, touch and gamepad input, web-app shell, Playwright harness.~~ **Done 26 Nov 2026**.
4. Then the Milestone 1 content.
