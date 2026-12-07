# Gelora Senja — 5v5 Arcade Soccer

A complete, original 5v5 arcade soccer game for the make.fun
"Make the best soccer game" bounty (best-soccer-game-20261207-1600).

You play the Azure Herons (blue) against the Ember Foxes (red) in a
two-minute match under the floodlights at Stadion Gelora Senja.
Pass, press, sprint on stamina, charge a rising shot, beat the diving
keeper — and hear the crowd roar when the ball crosses the line.

## How to play

Open `game/index.html` in a desktop browser. No network needed.

- **Move:** WASD or arrow keys (auto-switches to the teammate nearest the ball)
- **Pass:** X or Space — a ground pass to the best-placed teammate
- **Shoot:** Z — hold to charge, release to fire a rising shot
- **Sprint:** Shift — drains stamina, recovers when you jog
- **Mouse:** click anywhere to pass toward that spot, or click near the
  goal to shoot at it; hold the mouse button to charge a shot

## Match

- 5v5, 2-minute clock, kickoff after every goal
- Stamina, pressing AI, teammates making runs, keeper AI that dives
- GOAL! celebration with confetti, a jumping crowd and a synth whistle
- Full-time screen with the score and a play-again button

## Hand-in

`main.ts` (Node 22) copies `game/` and `screenshots/` to `/output`
(or `$MAKEFUN_OUTPUT_DIR`) and writes `/output/dossier.json` with
`buildDossier` from `vendor/makefun-game.ts`.

## License

MIT — see LICENSE.
