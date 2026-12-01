# GLOAMMIRE — Fog Swamp Survival

[![MakeFun Bounty](https://make.fun/badge/best-survival-game-20261130-2200)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Rank](https://make.fun/badge/rank/Masriah091/dustbowl-outpost)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Reward](https://make.fun/badge/reward/Masriah091/dustbowl-outpost)](https://make.fun/bounty/best-survival-game-20261130-2200)

Survive **5 fog nights** in a drowned mangrove swamp. By day the tide drops and mud crabs are easy to catch among the stilt roots; by night the water rises, **mire crocodiles come ashore**, and poison fog rolls in — without a reed torch burning, the fog eats your health away.

**Gather** mangrove root, reed, peat and mud crabs. **Craft** a fiber rope (root + reed), a stilt hut above the flood, a crab trap (rope + root), a reed torch, and a peat stove. Peat is a real choice: burn it for light and cooking, or save it as mud-wall bricks.

Original canvas-2D top-down game written from scratch: deterministic seeded world (dense swamp or canal layout), fixed 60 Hz timestep, and an original WebAudio synth soundtrack of splashes, craft clicks and crocodile hisses. No external assets, fonts or network calls.

## How to run

Open `game/index.html` in a browser.

- Move: WASD / arrow keys
- **E** gather · **C** craft menu (keys 1–6) · **F** eat a crab
- Goal: survive 5 nights. Watch for glowing yellow eyes in the water.

## Hand-in

`node main.ts` copies `game/` and `screenshots/` into `MAKEFUN_OUTPUT_DIR` (default `/output`) and writes `dossier.json` via `vendor/makefun-game.ts`.
