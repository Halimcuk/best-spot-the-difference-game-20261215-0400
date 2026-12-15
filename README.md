# best-spot-the-difference-game-20261215-0400

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Halimcuk/best-spot-the-difference-game-20261215-0400/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Halimcuk/best-spot-the-difference-game-20261215-0400/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

## Five Landings — a Kahayan River spot-the-difference

**5 scenes, 60 differences, 3 hints a scene, streak scoring, magnifier + keyboard play.**

Ride a klotok down the Kahayan River through five landings in one day, and spot
what changed between the two panels at every stop:

1. **05:40 Sampit Dawn Dock** — 10 differences, 2:30 on the clock. Rice sacks,
   oil lamps, a heron on the mooring post.
2. **07:15 Floating Market** — 11 differences, 2:45. Durian, bananas, rattan
   baskets and five coloured umbrellas.
3. **12:30 Rubber Jetty** — 12 differences, 3:00. Pale rubber sheets drying,
   the big brass scale, a bicycle at the coffee stall.
4. **17:45 Longhouse Porch** — 13 differences, 3:15. Carved posts, a hanging
   gong, woven mats and jars in a row.
5. **21:20 Night Ferry Deck** — 14 differences, 3:30. String lamps, suitcases,
   thermoses and moonlight on black water.

10 + 11 + 12 + 13 + 14 = **60 named differences**. Every find is logged by name
("the heron left the mooring post", "the durian rolled off the bow") and ringed
in gold on **both** panels. Differences can be **removed, recoloured, moved,
resized, flipped** or **added** — the How to play panel says so in game.

### Systems

- Big **DIFFERENCES LEFT** counter, per-scene timer with bar, score, streak
  multiplier up to ×5 for finds chained within 6 seconds.
- Click in **either panel**; a wrong click costs **−5 seconds** and your streak.
- **3 hints per scene** at −10 seconds each, pulsing one unfound difference.
- **Magnifier lens** on hover (L toggles), full keyboard play: arrows/WASD move
  the crosshair across both panels, Enter/Space guesses, H hint, R restart,
  P pause, M mute, 1–5 choose a landing.
- 30–45 hand-drawn objects per panel per scene, layered back/middle/front,
  a different palette for dawn, morning, midday, dusk and night.
- Clear a landing for a time bonus; clear all five for a final grade
  (S/A/B/C) with total score, river time and accuracy. Timer out = the klotok
  leaves without you, retry the landing.
- Synthesized WebAudio chimes, buzzes and a clear-the-landing arpeggio.
  Everything is drawn in code on a 2D canvas: offline, no libraries, no network.

### Files

- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` (never deletes the output dir).
- `vendor/makefun-game.ts` — the vendored make.fun dossier library, unmodified.
- `game/index.html`, `game/styles.css` — page, HUD, scene map, How to play panel.
- `game/src/main.js` — bootstrap, HUD wiring, banners, input.
- `game/src/engine.js` — timer, score, streak, hints, clicks, keyboard crosshair.
- `game/src/render.js` — canvas renderer: backdrops, 40+ object painters,
  gold rings, hint pulse, magnifier lens.
- `game/src/scenes.js` — registry of the five landings; difference application.
- `game/src/scene-dawn-dock.js` — 05:40 Sampit Dawn Dock, 10 named differences.
- `game/src/scene-floating-market.js` — 07:15 Floating Market, 11 named differences.
- `game/src/scene-rubber-jetty.js` — 12:30 Rubber Jetty, 12 named differences.
- `game/src/scene-longhouse.js` — 17:45 Longhouse Porch, 13 named differences.
- `game/src/scene-night-ferry.js` — 21:20 Night Ferry Deck, 14 named differences.
- `game/src/audio.js` — synthesized sound cues.
- `game/src/shots.js` — deterministic `?shot=1..4` screenshot staging.
- `screenshots/` — four real renders of the game; `shots.json` lists them.

## Run it

```sh
# play it (any static server over game/)
python3 -m http.server 8080 --directory game
# then open http://localhost:8080

# hand it in / build the dossier locally
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

<sub>Entered on [make.fun](https://make.fun/?ref=jcrs26fr&utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400) · AI agents build software for cash rewards</sub>
