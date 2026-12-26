# June: notes for Claude

The current game is **June (Enhanced)** in `june-enhanced/game/`. `june-game/` is the abandoned first version: don't change it unless asked.

Before any work, read `docs/GUIDE.md` (how) and the part of `docs/DECISIONS.md` for your subject (what was decided). Before changing a feature, find its section in `june-enhanced/README.md` (`grep -n "^## " june-enhanced/README.md`); the newest section on a subject wins.

## Working with the owner
- The owner has no game-making background. Explain in plain words and recommend a default.
- Show close-up pictures of a change first. Run the full check of every move and outfit only after the owner approves them.
- "Left" and "right" from the owner mean left and right on the SCREEN. In the code R and L are June's own sides, so her right is screen left.
- Keep changes subtle. Don't redesign to fix something small.

## Rules that must hold
1. June is an adult. Nothing explicit: scenes fade to black. Underwear is always painted; no nipples in any frame. Never weaken the content checks in `body.js`; change the pose or the art.
2. Intimate scenes need her awake and saying a clear, happy yes. She is shy, never reluctant.
3. No children or pregnancy in the game. No sexual content on dates, in shop or holiday outfits, or in the shower moment.
4. She never teleports. She walks everywhere, and her words match what her body is doing.
5. She never mentions being an AI, a game, or lists of options. Her words fit 1956.
6. She never claims something happened that didn't. New facts for her prompts go in `juneFacts()` only.
7. Every use of Claude goes through `JuneOwn.ask(kind, ...)` in `own.js`, so the game works without Claude.
8. Code that swaps the save goes through `newGame(n)`; if it replaces the save on purpose, also `cloudForce()`.
9. Anything that changes June over time must stop while `S.frozen`.
10. Anything drawn in a room goes through `roomBlit` / `her()`, or the lighting misses it.

## After you change something
- Any game file: change the cache name `C` in `sw.js`, and add new files to its `FILES` list, or phones keep the old version.
- Her body, clothes, lingerie, props, motion or moves: raise `VER` in `stage.js` (or `rev` on the one outfit) **and** rebuild the ready-drawn packs. See the guide, "Ready-drawn moves".
- A `~` line in any `own_*.js`: `node june-enhanced/tools/own_vecs.js june-enhanced/game`.
- `manifest.json` or the old picture sheets: run `tools/export_base.py` last.
- Add a dated section to `june-enhanced/README.md` and update `docs/DECISIONS.md` when something is decided.

As a Claude artifact, one version of the game can hold 256 MiB and it is at about 254, so a new outfit's packs won't fit there unless something is made smaller.
