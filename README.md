# Lantern Tide — dawn pier fishing

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![make.fun rank](https://make.fun/badge/best-fishing-game-20261213-1200/Kazutor/fishing-game-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![make.fun reward](https://make.fun/badge/best-fishing-game-20261213-1200/Kazutor/fishing-game-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

One dawn, one pier, twelve species — land the Golden Koi.

**Lantern Tide** is a complete fishing game in a single 180-second dawn:
hold to charge a cast across **3 depth zones** (Shallows 0–6 m, Kelp Forest
6–14 m, The Deep 14–30 m), hook on the bite inside a 1.0 s window, then read
the line tension through fish surges — reel in the green sweet zone
(38–82) for a 1.35× pull, ease off in the red or the line snaps. Clean
catches build a combo up to **×4**. Earn **600 coins** before the sun is up,
spend them in the pier shop (rod / line / lure, 3 tiers each — farther casts,
a higher tension cap, faster bites and rarer fish), and fill the catch log
of all **12 species** (4 per zone, common to legendary) for an S rating.

## How to play

Open `game/index.html` in any desktop browser — no build, no network, no
libraries. Or serve the folder: `npx serve game`.

- **Hold SPACE / mouse** — charge the cast (the meter previews the zone)
- **Release** — throw; deeper water holds rarer, stronger fish
- **Press on the bite** — hook inside the window (0.75 s for the Golden Koi)
- **Hold to reel, release in the red** — surges punish mashing
- **TAB** — pier shop & catch log (the clock keeps running)
- **M** mute · **R** another dawn after the day ends

## What's inside

- `game/index.html` — page shell
- `game/src/config.js` — every tunable number: zones, gear, fight physics
- `game/src/species.js` — the 12 species, rarity weights, coin math
- `game/src/render.js` — all canvas drawing: dawn sky, pier, water, HUD
- `game/src/main.js` — game loop, input, cast/bite/fight state machine,
  synthesized WebAudio (no audio files), seeded RNG (`?seed=`), screenshot
  staging (`?shot=cover|start|catch|shop|end`)
- `main.ts` — entry program: copies `game/` + `screenshots/` to the output
  directory and writes `dossier.json` via `vendor/makefun-game.ts`

Deterministic where it matters: the same `?seed=` reproduces the same dawn,
and the screenshots in `screenshots/` are staged renders of real game states.
