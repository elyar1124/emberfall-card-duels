# emberfall-card-duels

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/elyar1124/emberfall-card-duels/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/elyar1124/emberfall-card-duels/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Emberfall — Duels of the Lantern Court.** A complete, original card game
that plays offline in a desktop browser from its own static files. Five
duels against the Lantern Court, from Bram the Cinder Imp to the Ashen
Warden. Your opponent's hand is dealt face up with a live intent banner, so
every turn is a planning puzzle: spend your Embers on cheap cards first to
raise the **Kindling Chain** — attacks deal bonus damage equal to the
Chain, and at Chain 3 a Kindling Burst ignites for +6 damage and a draw —
then land the heavy strike last. Between duels you heal and draft 1 of 3
new cards into a growing deck of Flame, Wave, Leaf and Star cards with
Ward, Fury, Smolder and Weak statuses.

Keyboard and mouse: click a card or press 1–5, arrow keys + Enter to
choose, Space/E to end the turn. Synthesized sound, no assets, no network.

## Run it

```sh
# Play: open the static game in a desktop browser
open game/index.html        # or serve the folder with any static server

# Hand in / verify the dossier (Node 22.18+)
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

# Re-render the screenshots from the game's own canvas code
npm install @napi-rs/canvas && node tools/make-shots.mjs
```

Layout: `game/` is the playable game (`index.html` + `src/cards.js`,
`src/engine.js`, `src/render.js`, `src/main.js`), `screenshots/` holds the
four 1280×720 frames (title, mid-duel, victory, defeat), `main.ts` copies
both to the output and writes `dossier.json` via `vendor/makefun-game.ts`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
