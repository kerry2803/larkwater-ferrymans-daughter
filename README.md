# Episode One: The Ferryman's Daughter of Larkwater

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/kerry2803/larkwater-ferrymans-daughter/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/kerry2803/larkwater-ferrymans-daughter/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Sella keeps the ferry lantern on Larkwater, a lake that changes its fish
with every spot, hour and weather. Cast from the Lantern Dock, Reedwater
Bay or the Deep Hollow over the drowned chapel; read the bobber's dip;
then reel only when the fish lets you — hold through its tired windows,
ease off when it runs, and keep the tension needle in the green or the
line snaps and the hook slips.

Sixteen original species live in the spot × phase × weather table, from
Dock Minnows at dawn to Old Lanternjaw, who only rises in the rain at
night. Every landed fish is counted in the day log with its weight and
price; selling the day's catch funds rods that cast farther, bait that
chooses who bites, and reels that widen the green. Gear changes the
cast, not just a number.

## Play

Open `game/index.html` in a desktop browser — it plays offline from its
own files, no network, no build step. Or serve the folder:

```sh
python3 -m http.server 8080
# then open http://localhost:8080/game/
```

- **SPACE / click** — cast power, accuracy, hook the bite, hold to reel
- **1 / 2 / 3** — Lantern Dock · Reedwater Bay · The Deep Hollow
- **L** — day log & tackle shop (S sells the catch, click gear to buy)
- **E** — end the day · **P** pause · **M** sound · **H** help

Deterministic scenes for screenshots: `game/index.html?shot=cover&seed=7`
(also `bite`, `ledger`, `legendary`). Headless logic proof:
`game/index.html?autotest=1`.

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `dossier.json` via the vendored
`vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Source is split one job per file under `game/src/`: `cast-controller`,
`reel-tension`, `fish-species`, `spot-weather`, `day-log-shop`,
`water-renderer`, `hud-catch`, `sound-effects`, `seeded-random`,
`screenshot-scenes`, `autotest`, and `main` to orchestrate.

MIT licensed. An entry for the
[make.fun best fishing game bounty](https://make.fun/bounty/best-fishing-game-20261213-1200).
