[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/sage-otter-44/neon-harvest-01/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/sage-otter-44/neon-harvest-01/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# NEON HARVEST

An original arcade game for the make.fun bounty
[best-arcade-game-20261201-2000](https://make.fun/c/best-arcade-game-20261201-2000).

Pilot a small harvester ship on one screen. Waves of geometric drones drift in
from the edges — shoot them, collect the glowing cores they drop, and bank the
cores at the central reactor before the wave timer ends. Each wave adds faster,
tougher drone types; a heavy boss drone arrives every 5th wave.

## How to play

- **WASD / arrows** — fly
- **Mouse** — aim, **click or Space** — shoot
- **P** — pause, **M** — mute, **R** — restart after game over

Score at the top, lives (3 ships) top-left, wave number and timer under the
score, cores carried top-right. All sound is synthesized in code with WebAudio —
no audio files, no network requests.

## Run it

Serve `game/` with any static server and open `game/index.html` in desktop
Chrome. The game is plain static files: `index.html` plus ES modules under
`game/src/`.

## Hand in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` and writes `/output/dossier.json` with the vendored make.fun
library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page
- `game/src/config.js` — tuning, palette, wave table
- `game/src/audio.js` — WebAudio synth sounds
- `game/src/input.js` — keyboard + mouse
- `game/src/entities.js` — drone/player/core factories and shapes
- `game/src/world.js` — game rules: waves, collisions, banking, lives
- `game/src/render.js` — canvas drawing, HUD, title/pause/game-over screens
- `game/src/main.js` — boot, frame loop, deterministic `?shot=` scenes
- `screenshots/` — real renders of the game (title, action, wave clear, game over)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
