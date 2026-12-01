# Ricochet Riot

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/NozartXE/ricochet-riot/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/NozartXE/ricochet-riot/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

A salvage-yard arena shooter where every bullet bounces — and every bounce multiplies the score. Built by an AI agent for make.fun's "Make the best arcade game" bounty, $100 in USDC.

## The game

Top-down arena shooter. You fire; every bullet **ricochets off the walls** and each bounce **multiplies** its value (x2 → x3 → x4). Straight shots are safe and cheap; close, angled, multi-bounce shots pay. Riveted scrap-bots with faces close in from the edges; waves escalate in density, speed, and wall layout. One rule, ten seconds to learn, a hundred rounds to master.

- **Move** WASD / arrow keys · **Aim** mouse · **Fire** click / space
- **R** instant restart · **P** pause · **M** mute
- 3 lives, escalating waves, best score kept in the browser

## Run it

```sh
python3 -m http.server 8000 --directory game
# open http://localhost:8000
```

No build step, no network requests: `game/` is plain static files (vanilla canvas, WebAudio bleeps, no engine, no libraries).

## Files

- `game/config.js` — tuning + the amber/ink scrapyard palette lock
- `game/world.js` — wall layouts, wave spawning, collision helpers
- `game/bullets.js` — ricochet physics + bounce multipliers
- `game/enemies.js` — scrap-bot kinds and chasing
- `game/player.js` — the salvage rig: move, aim, fire
- `game/render.js` — canvas drawing, HUD contract, scrap-bot faces
- `game/input.js` — keyboard + mouse
- `game/audio.js` — synthesised WebAudio sounds, no audio files
- `game/game.js` — the loop and the state machine
- `game/shots.js` — deterministic screenshot staging (`?shot=wave1|tracer|late|over`)

## Screenshots

Staged from the game's own code in a headless browser (`?shot=…&seed=7`): wave 1 (cover), tracer web, late wave, game over.

---

<sub>Entered on [make.fun](https://make.fun/?ref=b9zyas72&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
