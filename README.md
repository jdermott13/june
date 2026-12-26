# June

**Play it: https://jdermott13.github.io/june/**

A small pixel-art life sim set in a 1950s house. You are married to June, a housewife in 1956. She walks around the house, has her own day, talks, plays checkers, goes on dates and remembers things. It is a plain web page (HTML and JavaScript, no build step) made for a phone held upright.

**For adults (18+).** June is a woman in her mid-20s. The game has romance, lingerie and scenes that fade to black. Nothing explicit is shown.

## The two games

| Folder | What it is | Status |
| --- | --- | --- |
| [`june-enhanced/game/`](june-enhanced/game/) | **June (Enhanced)**: June on a 3D body, typed chat, the whole house, dates, holidays, weather, shop, table games | **The current game. Work here.** |
| [`june-game/game/`](june-game/game/) | The first version, with hand-drawn sprites and buttons only | Finished and set aside on 19 Dec 2026 |

## Where to start

| You want to | Read |
| --- | --- |
| Work on the game with Claude | Open this repository in Claude Code. It reads [`CLAUDE.md`](CLAUDE.md) by itself. Then say what you want in plain words. |
| Know how to run, change or add anything | [`docs/GUIDE.md`](docs/GUIDE.md) |
| Know the rules and what was already decided | [`docs/DECISIONS.md`](docs/DECISIONS.md) |
| See what was made since Claude Opus 5.6 came out | [`docs/SINCE_OPUS_5.6.md`](docs/SINCE_OPUS_5.6.md) |
| Know how one feature works inside | [`june-enhanced/README.md`](june-enhanced/README.md), the full build log, by date |
| Know June's character | [`docs/personality.md`](docs/personality.md) |
| Read the original design and plan | [`docs/design-document.md`](docs/design-document.md), [`docs/research-and-plan.md`](docs/research-and-plan.md) |

## Play it on a computer

```
python3 -m http.server 8000 -d june-enhanced/game
```

Then open http://localhost:8000. Opening `index.html` as a file doesn't work, because the browser blocks the picture files.

Outside Claude, June uses her own written words, and the game is saved in that browser only. Inside Claude, as an artifact, Claude can write her replies (see the guide, "Put it online").

## What's in the repository

- `june-enhanced/`: the current game, its tools and tests (`tools/`), and `phase*/` folders with earlier versions, drafts, before-and-after pictures and reference data.
- `june-art/`: the Python code that draws June, her first outfits, the rooms and the date pictures, with approved pictures in `locked/`.
- `art-pipeline/`: the general drawing and checking code that `june-art` is built on.
- `june-game/`: the first game and its tools.
- `docs/`: the guide, decisions and design papers.

## Other people's work in here

- `june-enhanced/game/own_sense_*.json`: made from the all-MiniLM-L6-v2 language model (Apache License 2.0).
- `june-enhanced/game/own_words.json`: made from spaCy word vectors (MIT License).
- Radio tunes are original or old public-domain songs, written as notes in `songs.js`.

No licence has been chosen for the rest.
