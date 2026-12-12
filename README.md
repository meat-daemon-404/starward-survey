[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/meat-daemon-404/starward-survey/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/meat-daemon-404/starward-survey/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

# STARWARD SURVEY

Pilot the survey ship **SV Meridian** across a procedurally generated star
sector. Fly to each of the 8 planets, hold **E** inside its scan ring to
chart it, and log every discovery — before your fuel runs out.

- **Fly** with WASD / arrow keys (inertia physics). **Shift** boosts.
  Click the star chart to set a course.
- **Scan** planets for DATA: ordinary worlds pay 60–100, the rare
  **Crystal World** pays 180, data cores pay 25.
- **Fuel** is life: thrust, boost and scanning all burn it. Dock at
  **Meridian Port** to refuel and repair, or grab green fuel crystals.
  The red radiation nebula burns fuel ×3 — stay out of it.
- **Danger**: drifting asteroids damage your hull.
- **Win** by charting all 8 worlds — the sector is surveyed and you earn
  a rank from Cadet Surveyor to Star Cartographer. Run out of fuel or
  hull and the survey ends early.

## Play it

Serve the game locally so Chrome can load its JavaScript modules.
From the repository root, for example, run:

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory game
```

Open <http://127.0.0.1:8000/> and click or press Enter to start.
Click the bottom-left star chart for a sector destination or the main
view for a nearby waypoint. Press P to pause and R to restart.
No build or internet connection is required.

## Files

- `game/` — the playable game (static files: `index.html` + `src/`)
  - `src/config.js` — tuning constants
  - `src/random.js` — seeded RNG (mulberry32)
  - `src/names.js` — planet names, types, flavour facts
  - `src/world.js` — sector generation + simulation rules
  - `src/render.js` — canvas drawing: sector, ship, HUD, log, minimap
  - `src/input.js` — keyboard + mouse
  - `src/audio.js` — synthesized sound effects
  - `src/shots.js` — deterministic screenshot scenes (`?shot=`)
  - `src/main.js` — game loop + state machine
- `main.ts` — submission entry point: copies `game/` + `screenshots/`
  to the output directory and writes `dossier.json`
- `screenshots/` — real renders of the game's own code
- `vendor/makefun-game.ts` — the make.fun dossier library, copied
  unchanged from the competition kit

## Screenshots

1. Title + how-to-play. 2. Mid-flight with two discoveries logged.
3. The rare Crystal World scan — "DISCOVERY LOGGED". 4. The full
sector surveyed: all 8 worlds charted.

## License

MIT — see [LICENSE](LICENSE).
