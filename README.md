# maze-game-20261212

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/bowxxx/maze-game-20261212/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/bowxxx/maze-game-20261212/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

Entry for the make.fun bounty
["Make the best maze game"](https://make.fun/bounty/best-maze-game-20261212-1200).

## TIDEBLOOM — Maze of the Sunken Garden

Five sunken gardens, one little diver, and a golden Tide Gate that only
opens for a full set of Sun Pearls. Swim the coral maze, chart the map as
you explore, dodge the crab wardens, time the breathing tide gates, and
escape against the clock — every run is timed and every move is counted.

- **A maze you can see** — braided coral-stone mazes with loops and dead
  ends, growing from 15×11 to 31×19 across five named gardens.
- **A way out worth finding** — the golden EXIT gate sits at the farthest
  cell and stays sealed until every Sun Pearl (hidden in dead ends) is
  gathered; its pearl sockets fill as you collect.
- **A map that fills as you go** — the explored minimap charts only where
  you have swum, with pearls, wardens and the exit marked once glimpsed.
- **A run that is timed and counted** — live timer, move counter, pearl
  count, score, par times and a shortest-escape benchmark.
- **Depth** — patrolling crab wardens that hunt when close and cost +5
  seconds, tide gates that breathe open and shut, dash, chalk marks,
  three hint threads, and mouse click-to-chart auto-swim routes.
- **Feel** — smooth eased swimming with a wake trail, particles, bobbing
  pearls, procedural WebAudio sounds, no files, no network.

## Play it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
python3 -m http.server --directory game 8080
# then visit http://localhost:8080
```

Controls: WASD / arrows to swim, mouse click to chart a route, Shift to
dash, Space for a chalk mark, H for a hint thread, R to restart, P to
pause, M to mute.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
vendored `vendor/makefun-game.ts` library, unchanged from the kit.

## License

MIT — see [LICENSE](LICENSE).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
