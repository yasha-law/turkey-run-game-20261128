[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/yasha-law/turkey-run-game-20261128/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/yasha-law/turkey-run-game-20261128/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

# Gobble Run: The Great Turkey Escape

A 2D canvas escape game built for the [make.fun](https://make.fun/bounty/turkey-run-game-01) bounty "Make the best turkey escape game".

Thanksgiving is coming. The farmer has a net. You have 1200 metres of legs.

## The game

You are the turkey. Run the farmyard, the barn and the kitchen — 1200 metres
to the Freedom Gate — while the farmer hunts you down with his net.

- **Run**: arrow keys or A / D (the turkey always runs; steer its pace)
- **Jump**: up / W / Space — leap the farmer's lunge and falling carving knives
- **Duck & hide**: down / S — duck behind hay bales, crates, barrels, flour
  sacks and cabinets; a hidden turkey breaks the farmer's trail and sends
  him off searching the wrong way
- **Dodge**: carving knives that drop from the sky (watch for the glint and
  the shadow) and kitchen ovens that burst flame
- **Grab corn** for points; score = corn × 25 + metres run
- 3 lives. A hazard hit costs one. The farmer's hands end the run at once.
- Reach the Freedom Gate at 1200 m to escape; get caught or lose all three
  lives and it's the oven. P / Esc pauses, M mutes, R restarts.

The farmer speeds up the longer the chase runs, lunges when he gets close,
and searches where he last saw you when you hide. Stages get harder as you
go: more knives in the barn, ovens in the kitchen.

## Layout

- `main.ts` — the hand-in program (Node 22, standard library only): copies
  `game/` and `screenshots/` to the output directory and writes
  `dossier.json` with the vendored make.fun library.
- `game/` — the game itself: plain static files, no build step, no network.
  `game/index.html` opens in desktop Chrome and plays offline; all art is
  drawn with canvas paths and all sound is synthesized with WebAudio.
- `game/src/` — one module per job: `config`, `input`, `audio`, `sprites`,
  `turkey`, `farmer`, `world`, `hud`, `screens`, `main`.
- `screenshots/` — real renders of the game in a browser (title, a run in
  play, the caught screen).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## Run it locally

Serve `game/` with any static file server, e.g.:

```
python3 -m http.server --directory game 8080
```

then open http://localhost:8080 in desktop Chrome.

## License

MIT — see `LICENSE`.
