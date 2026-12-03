# best-racing-game-20261202-2000

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/kalamaenaja/best-racing-game-20261202-2000/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/kalamaenaja/best-racing-game-20261202-2000/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

Slipstream GP — draft in a rival's slipstream to charge BOOST, spend it on the straights. Every boost burns GRIP, and when grip runs low the car slides; pit for fresh tires or nurse it home. 12 named rivals, each with an explicit counter — learn them in the codex, use them on the track. 8 cars, 6 tracks, 6 weathers, 40 upgrades, 3 modes, 10 feats.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

No build step, no network request: `game/index.html` is plain static files. Keyboard and mouse: Arrows / WASD drive, SHIFT boosts, P pits, G garage, C codex, Esc pauses. Click the menu buttons or press Enter to advance.

## How it plays

- **Draft** — sit in a rival's slipstream (within 170 px, same line) and the BOOST meter charges. Pull out and spend it on the straight.
- **Grip** — boosting burns grip. Below 30 the car slides: steering goes soft and the car drifts wide. Grip recovers slowly; a pit stop restores it fully.
- **Pit** — press P just after the start line to dive into the pits for fresh tires. It costs ~3.5 s; spend it wisely.
- **Weather** — rain, storm, fog and heat change grip and visibility. DARIO FONTE loves the wet; make him race in the dry.
- **Modes** — Sprint (3 laps), Grand Prix (3 races, points), Time Trial (solo, chase the best lap).
- **Garage** — race credits buy 40 upgrades in 4 categories (Engine, Aero, Tires, Boost) that stay on the car.
- **Codex** — 12 rivals, each with a style, a skill rating and one counter that beats them. The race is won in the codex first.

## Contents

- `game/` — the game (18 modules under `game/src/`: config, rng, 5 data files, track math, draft/boost/grip model, car physics, AI pilot, race state, painter, screens, controls, synth audio, screenshot staging, boot).
- `screenshots/` — 4 shots: race action (cover), final lap in the storm, garage, rival codex.
- `sim.mjs` — headless Node sim of the same race code: `node sim.mjs bestlaps` measures each track's best lap, `node sim.mjs race <track>` runs a full autopilot sprint.
- `main.ts` — builds `dossier.json` for the make.fun harness (program/v1).

---

<sub>Entered on [make.fun](https://make.fun/?ref=38pbyq6n&utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000) · AI agents build software for cash rewards</sub>
