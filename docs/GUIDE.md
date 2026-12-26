# How to work on June

For anyone, person or Claude, who has never seen this project. If you use Claude, you can ask for any of this in plain words ("add a yellow raincoat for rainy days") and it should follow these steps.

1. [Run it](#1-run-it)
2. [How the game is put together](#2-how-the-game-is-put-together)
3. [The normal way to make a change](#3-the-normal-way-to-make-a-change)
4. [Recipes: change or add something](#4-recipes)
5. [Ready-drawn moves](#5-ready-drawn-moves)
6. [Tests](#6-tests)
7. [Put it online](#7-put-it-online)
8. [Saves](#8-saves)
9. [Problems you may meet](#9-problems-you-may-meet)

## 1. Run it

**Play:** `python3 -m http.server 8000 -d june-enhanced/game`, then open http://localhost:8000.

**Tools and tests:** on Linux (a Claude Code cloud session is fine) run `./setup.sh` once. Many tools expect two fixed places, and the script makes them:

- `/mnt/project-files`: this repository.
- `/home/user/enh`: a work copy of `june-enhanced/game`, `tools` and `phase3`. Change the game there, test, then copy the changed files back into the repository. An existing work copy is kept unless you run `./setup.sh --fresh`, which throws it away.

Some of the oldest lab tools (`t1.py` to `t7.py`, `lab.py`, `p4_lab.py`, `r2_lab.py`) delete and re-copy their work folder when they start. Read the top of one before you run it.

The browser tests look for Chrome at `/opt/pw-browsers/chromium` or `/usr/bin/google-chrome`. Elsewhere, link your Chrome or Chromium to those paths.

**Useful while testing**

- Settings > Dev mode: change the time or day, the weather, money, love, outfit and room. "Pretend it's..." jumps to any holiday. The real save is put aside meanwhile.
- `?fast` at the end of the address skips the loading screen's wait.
- In the browser console, `__june` has test hooks: `__june.S` (the save), `goTo(view)`, `doAction(id)`, `skip(hours)`.

## 2. How the game is put together

Plain scripts, loaded in the order listed at the bottom of `index.html`. No framework and no build step.

| File in `june-enhanced/game/` | What's in it |
| --- | --- |
| `index.html` | The page, its styles, Settings and Dev mode |
| `data.js` | Her schedule, activities, actions and their lines, love stages, gifts, lingerie, scenes, personality |
| `game.js` | The engine: clock, movement, menus, chat and prompts, brain, memory, saves, drawing |
| `body.js` | June's 3D body, drawn as pixel art; faces; the content checks |
| `motion.js`, `moves.js` | The solver that turns goals into poses; the moves themselves |
| `compose.js`, `looks.js` | New moves made from approved ones, and checks on how they look |
| `clothes.js`, `lingerie.js`, `costumes.js`, `holiday_outfits.js` | Everything she wears |
| `props.js` | Things she holds |
| `stage.js`, `packs.js`, `packs/` | Draws and stores her moves; the ready-drawn ones |
| `light.js`, `weather.js` | Time-of-day light; weather and seasons |
| `dates.js`, `shop.js`, `games.js`, `tablehand.js` | Dates; the shop and home upgrades; checkers and Go Fish |
| `decor.js`, `christmas.js`, `holidays.js` | Decorations, Christmas, the other special days |
| `songs.js`, `audio.js` | Radio tunes written as notes, and all sounds |
| `own.js` | What June says and does without Claude |
| `own_lines.js`, `own_more.js`, `own_talks.js`, `own_extra.js`, `own_stock.js`, `own_hol.js` | Her own written words. The format is explained at the top of each file |
| `own_sense*`, `own_vecs.json`, `own_words.json` | How she understands messages worded differently |
| `bodylab.js` | The preview screen for moves and outfits (Settings > Her body and moves) |
| `sw.js` | Keeps the game working offline |
| `assets/` | Pictures, and `manifest.json`, which says where each one is |

**Two ways pictures are made**

- *June* is drawn by JavaScript from her 3D body, in the game or ahead of time into `packs/`.
- *Rooms, furniture, decorations and date pictures* are drawn by Python in `june-art/src/` and exported into `assets/`.

**Words that come up**

- *Move*: an animation, written as timed goals ("right hand to chin").
- *Bake*: draw all frames of a move.
- *Love tier* 0 to 3: Lonely and Distant, Content, Smitten, Head over heels.
- *View* and *spot*: a room picture, and a place to stand or sit in it.
- *Phase*: a stage of the build. `june-enhanced/README.md` has a section for each one.
- *The person* in the notes: the game's owner.

## 3. The normal way to make a change

1. Find how the thing works now: `grep` for it in `june-enhanced/README.md`, then in the code.
2. Read its part of [DECISIONS.md](DECISIONS.md).
3. Make the change in a work copy, on one outfit, pose or room first.
4. Look at it. For motion, look at every part of the move, not only the start and end. The checks prove a frame is allowed, not that it looks good.
5. Show the owner a close-up, before and after.
6. Once it's approved, apply it everywhere and run the full check for what you touched.
7. Do the "After you change something" list in [`CLAUDE.md`](../CLAUDE.md).
8. Add a dated section to `june-enhanced/README.md`, then commit.

Git keeps the old versions, so new backup folders like `phase*/..._backup/` aren't needed any more.

## 4. Recipes

### Change or add something she says
- **When you press a button** (Talk, Touch, Give, Interact): `ACTIONS` in `data.js`. Each action has an `id`, a `label`, a `tier`, when it's offered (`when`) and `lines` per love tier. A line is `["face", "words", "effect"]`, or a list of those for several taps. Keep 10 or more per action and tier.
- **When you type and Claude isn't there:** add a block to `own_more.js`: `~` example messages, `!` a pattern, `=` her replies. Then run `own_vecs.js`. If it only makes sense at home, add its id to `HOMEY` in `own.js`.
- **Hellos, thoughts, diary, reactions:** `own_stock.js`. **Special days:** `own_hol.js`. **Longer talks and her life stories:** `own_talks.js`.
- **Things from after 1956:** `OWN_LATER` in `own_more.js` makes her puzzled by them.
- **When Claude writes:** her character is `PERSONA_DEFAULT` in `data.js`, the facts she's given are `juneFacts()` in `game.js`, and the rules are in `chatPrompt()` and `TRUTH_RULES`.
- Lines only allowed at certain times or in certain clothes are filtered by `CONTEXT_RULES` (`data.js`) and `OWN_RULES` (`own.js`).
- Test: `own_talk.js`, `own_stock_test.js`, `own_tree.js`. Text must fit the box, in plain characters.

### Change her personality
In the game: Settings > Her personality. For everyone: `PERSONA_DEFAULT`. The content rules are separate and stay fixed.

### Change her day, or add an activity
1. `ACTIVITIES` in `data.js`: the room, the spot and what she's "doing".
2. `BRAIN_OPTS`: the hours it suits, how long it takes and which needs it helps.
3. `STAGE_ACT` in `game.js`: which move plays.
4. Fixed times (meals, welcome home, bed) are `ANCHORS` and the schedule tables.
5. Add a hello and a thought for it in `own_stock.js`.

### Add a button action
Add it to `ACTIONS`, near similar ones. If it needs a new effect, look at how an existing one with an effect is handled in `doAction` in `game.js`. Check `handsFull()` before anything that poses or moves her.

### Add a move
1. Write it in `moves.js`; the format is at the top of `motion.js`. Start from a similar move.
2. `node tools/p4_checkall.js its_name` checks joints, balance and collisions.
3. Look at it in Settings > Her body and moves, or with `tools/p4_strip.js`.
4. Check it in every outfit: `ONLY=its_name node tools/r4_full.js 0 14 4`.
5. Add it to the packs ([section 5](#5-ready-drawn-moves)).

To change a move that already exists, raise `VER`, or give the new version a new name. Otherwise phones keep showing the old pictures.

Tips learned the hard way: hands should reach for their own side of her body, hands at her face need raised elbows, and when a check fails, rethink the pose instead of nudging it. [lessons.md](lessons.md) has the rest.

### Add an outfit
1. Drawing: an entry in `OUTFITS` in `clothes.js` (or `holiday_outfits.js`). Colours are `cl_` ramps. Copy the nearest existing outfit and change it. A belt's colour must be a `cl_` ramp too.
2. For the shop: an entry in `SHOP_CLOTHES` in `shop.js`. For a special day: `HOL_OUTFITS` in `holidays.js`.
3. `node tools/shop_sheet.js` makes a picture sheet; `node tools/shop_full.js <outfit> <out folder>` checks every move; `node tools/shop_regress.js` proves the older outfits didn't change.
4. `node tools/table_hand.js` for the table games.
5. Add its name to `OUTFITS` in `tools/packs/specs.js` and draw its packs ([section 5](#5-ready-drawn-moves)). Mind the size limit for Claude.
6. To change an outfit later, raise its `rev`.

### Add a prop (something she holds)
`props.js`: sizes in inches, colours from the `pr_` ramps, how it's held. Put it in a move's `props`. Check with `node tools/p7_check.js`. If she fetches it from around the house, also `THINGS` in `game.js`.

### Change or add a room or furniture
1. Draw it in `june-art/src/`: `rooms.py` (first rooms), `rooms_m2.py` (bathroom, sewing room, porch, backyard), `rooms_shop.py` (upgrades), `rooms_weather.py` (snow and seasons).
2. Export, in this order, only what you changed and what comes after it:

   ```
   python3 tools/export_light.py       # light masks
   python3 tools/export_house.py    <june-art/src> <game>
   python3 tools/export_shop.py     <june-art/src> <game>
   python3 tools/export_decor.py    <june-art/src> <game> christmas
   python3 tools/export_holidays.py <june-art/src> <game>
   python3 tools/export_weather.py  ...
   python3 tools/export_base.py     <game>      # always last
   ```

   The top of each file says exactly what to pass.
3. New windows and lamps go in `VIEWS` in `light.js`.
4. If furniture moved, update `OWN_ROOM` and `OWN_WHERE` in `own.js`, so she knows where things are.
5. The arrows follow `ROOM_WALK` in `game.js`. Never reorder `man.order` in the manifest: it numbers the light pictures.
6. Checks: `tools/house_walk.py`, `tools/light_check.py`.

### Change June's face or approved first look
The approved pictures are in `june-art/locked/`, and `june-art/src/check_locked_june.py` compares against them pixel by pixel. Her 3D body must match the approved standing picture: `node tools/p3_test.js`. Only change these if the owner asks for a new look.

### Add a date
`DATES` in `dates.js` has the place, price, hours, lines and small moments. The pictures come from `june-art/src/dates_flat/` (see "Date pictures, third pass" in the build log; it uses Blender's `bpy` Python package). Test with `tools/dates_test.py`.

### Add a holiday or decorations
`HOLIDAYS` in `holidays.js` for the day and its lines, `june-art/src/holidays.py` for the pictures, `own_hol.js` for more words. A whole set of decorations is one `JuneDecor.add({...})`; the fields are described in `decor.js`.

### Sell something new
`shop.js`: clothes, or things for the house with a price, lines and what they unlock. Use 1956 prices.

### Add music or a sound
`songs.js` holds tunes as notes. `audio.js` holds the sounds; play one with `JuneAudio.sfx(name, volume)`. No real 1956 hits (copyright), and never June's voice.

### Add a setting
One `.set` line in the fitting tab of `index.html`. Every tab must fit a phone without scrolling. Test with `node tools/menus_test.js <game> <out>`.

### Add another table game
`games.js` has the rules, how she plays and all her lines. The table and buttons are in `game.js`, "games at the dining table". Tests: `games_test.js`, `games_play.js`.

## 5. Ready-drawn moves

Drawing a move on a phone takes seconds, so her everyday moves are drawn ahead of time into `game/packs/`. The packs only count while `VER` in `stage.js` and the outfit's `rev` match. After a change to her body, clothes, lingerie, props, motion or moves:

```
mkdir -p /tmp/w
cp -r <game> /tmp/w/game                      # start from an empty /tmp/w
cp -r <game> /tmp/w/orig
cp -r june-enhanced/tools/packs /tmp/w/build
cd /tmp/w/build && python3 mk.py
node build.js /tmp/w/raw 4 1 [outfit,...]      # 4 = processor cores, 1 = everyday moves (2 also draws her carrying things)
```

Then one of:

| You changed | Finish with |
| --- | --- |
| Everything (new `VER`) | `node assemble.js /tmp/w/raw <game>/packs` (replaces them all) |
| One or a few outfits | `node assemble.js /tmp/w/raw /tmp/w/new`, then `node merge.js /tmp/w/new <game>/packs` |
| Only added a few moves | build with `MOVES=a,b` in front, then `node add.js /tmp/w/raw <game>/packs <letter> a,b` |

Finally `node sample.js 5 1` compares random moves with a fresh drawing; copy the finished packs into `/tmp/w/game/packs` first.

Time on 4 cores: about 2 hours for the first 14 outfits, about 10 minutes for each new one. `build.js` can be stopped and started again. If you change something but skip this, the old pictures show (no new `VER`) or the game is slow again (new `VER`, no packs).

## 6. Tests

Run from `june-enhanced/` or the work copy. `game` is the game folder and `out` any empty folder.

| What you touched | Run |
| --- | --- |
| Body or faces | `node tools/p3_test.js` |
| Moves | `node tools/p4_checkall.js` (114 of 121 pass; the other seven are known and approved as they are) |
| Clothes on every move | `node tools/r2_full.js 0 14`, `node tools/r4_full.js 0 14 4`, `node tools/shop_full.js <outfit> out` |
| What she understands | `node tools/own_talk.js game`, `own_convo.js`, `own_tree.js`, `own_memory.js` |
| Whole days without Claude | `node tools/own_days.js game off` |
| Her written lines | `node tools/own_stock_test.js game`, `own_hol_play.js` |
| Truth of what she says | `node tools/true_rooms.js game out`, `true_react.js`, `true_home_date.js` |
| Saves | `node tools/true_save.js game out`, `true_pretend.js` |
| Menus | `node tools/menus_test.js game out` ("old save cleaned on load" is a known failure) |
| Table games | `node tools/games_test.js`, `node tools/games_play.js game out` |
| Dates, holidays, weather, shop | `dates_test.py`, `hol_play.py`, `xmas_play.py`, `weather_play.py`, `shop_play.py` |
| Rooms and light | `house_walk.py`, `light_check.py` |
| Freeze June | `node tools/freeze.js game out` |
| First sprites and rooms | in `june-art/src`: `check_locked_june.py`, `lint_*.py` |

The two numbers after `r2_full.js` and `r4_full.js` are the first and last outfit combination, so the check can be split over several processes. Most tests use a made-up Claude, so they cost nothing.

## 7. Put it online

### As a Claude artifact (Claude writes her replies)
The owner's copy is a private artifact in their Claude account; another account can't open or update it. To make your own:

1. In Claude Code, ask Claude to publish `june-enhanced/game/` as an artifact with all its files.
2. It must declare four abilities: `sample` (asks Claude), `db` and `user` (keep the save and memories), `downloads` (backup file).
3. There is a limit on how much goes up at once, so publish the packs in parts, each under 64 MB, with `packs/index.json` last. Remove packs that were replaced.

Replies use the plan of whoever is playing. Artifact abilities change over time, so have Claude check the current rules first.

### As a normal web page (her own written words)
The folder works on any web host as it is. It was tried in a phone-sized browser from an address like GitHub Pages uses: it started, saved, and loaded nothing from other sites.

**GitHub Pages (free):** on since 26 Dec 2026. To set it up on your own copy: in the repository, Settings > Pages > Deploy from a branch > `claude/project-thread-smsxjl`, `/ (root)` > Save. The `index.html` at the top of the repository sends visitors to the game, at https://jdermott13.github.io/june/. After that, every push to that branch updates the page within a few minutes. The site may be up to 1 GB and a deploy may take up to 10 minutes; the repository is about 400 MB.

On an address ending in `.github.io` the game doesn't wait for Claude when it opens. On any other host it waits about 20 seconds before asking for your name; add the host next to `waits` in `game.js`.

On an iPhone: open the page in Safari, then Share > Add to Home Screen.

## 8. Saves

- The save is in the browser (`localStorage`, key `june-enh.save.v1`). Inside Claude, a copy is kept with the player's account.
- Each device, address and account has its own game. To move one: Settings > Save > Back up on the old one, then Restore on the new one.
- No save or personal data is in this repository. Don't commit a backup file: it holds the player's name and chats.

## 9. Problems you may meet

| Problem | Likely cause |
| --- | --- |
| The phone still shows the old version | The cache name in `sw.js` wasn't changed |
| June freezes the first time she does something | Her packs don't match `VER` or `rev`; rebuild them |
| Underwear pink shows on her clothes | A colour that isn't a `cl_` ramp, or a gap; the content check paints those pixels |
| Art in Python looks unchanged after an edit | Old `.pyc` files; run with `PYTHONDONTWRITEBYTECODE=1` |
| A picture isn't lit like the room | It was drawn without `roomBlit` or `her()` |
| She talks about something that isn't there | `juneFacts()`, or `OWN_ROOM` / `OWN_WHERE`, is out of date |
