# BELLDEEP — a roguelike deckbuilder

[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/layerport/belldeep-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/layerport/belldeep-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

A century ago the great bell sank with its tower, and the sea learned to
toll. You are the last Bellkeeper. Dive ten depths through flooded chapels
and crab-knights, build a deck from what the water gives up, and silence
the Mother Bell — or join her choir.

## Play

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.ts
# game/ is on http://localhost:8080
```

No build step, no network requests, no assets outside `game/`. Sound is
synthesized live with WebAudio — there are no audio files.

## How to play

1. **Chart your descent** — pick a glowing node on the map each step:
   fights, elites, rests, shops, mysteries and treasure. The Mother Bell
   waits at depth 10.
2. **Play your hand** — each turn you draw 5 cards and gain **3 Breath**
   (energy). Click a card to play it. With several enemies present, click
   a card, then click its target. Unplayed cards are discarded at end of
   turn; the discard reshuffles when the draw pile runs out.
3. **Read the intents** — every enemy shows what it will do next: attack,
   defend, buff, hex, or charge a huge blow. Spend Block before big hits
   land. Block resets at the start of your turn.
4. **Build the deck** — win fights to earn gold and choose **1 of 3** new
   cards (or skip). Elites and treasure grant relics with permanent
   powers. Rests heal you or upgrade a card; shops sell cards, healing,
   relics — and card removal.

**Statuses:** Block absorbs damage. Resonance adds damage to every attack.
Weak creatures deal 25% less. Vulnerable creatures take 50% more. Brine
poisons at the start of the victim's turn. Thorns reflect damage. Exhaust
removes a card for the rest of the fight.

**Controls:** mouse or touch. Keys `1`–`9` play cards, `E` or `Space` ends
your turn, `M` mutes, `Esc` cancels targeting or closes popups.

## The game

- **27 cards** across 4 rarities — attacks, skills and powers that combine
  into plans: Brine stacks, Resonance scaling, Thorns, draw and Breath
  engines, and big single hits like Anchor Drop and Leviathan Maw.
- **9 relics** — Brass Lung, Tide Pearl, Barnacle Plate, Sharpened Shell,
  Lantern Heart, Gilded Compass, Coral Charm, Mirror Scale, Drowned Candle.
- **9 enemies** with visible intents, 2 elites, and the boss **Mother Bell**
  at depth 10 (she enrages at half health).
- **10 depths** of branching map rooms: fights, elites, rests, shops,
  mystery events (the Coin Shrine, the Captain's Wreck, the Listening
  Echo, the Gambling Crab) and treasure.
- **Seeded runs** — `?seed=N` reproduces a run; `?shot=start|map|play|end`
  stages a reproducible scene for screenshots. A headless autopilot plays
  whole runs through the same actions a player clicks (see `shots.js`).
- Victory and defeat screens with full run stats; death is permanent.

## Layout

- `main.ts` — the entrypoint: copies `game/` + `screenshots/` to `/output`
  and writes `/output/dossier.json` (see `vendor/makefun-game.ts`).
- `game/index.html` + `game/style.css` — the page and its stylesheet.
- `game/src/` — one clear job per module: `config`, `random`, `audio`,
  `cards`, `enemies`, `relics`, `state`, `map`, `combat`, `flow`,
  `render`, `input`, `shots`, `main`.
- `screenshots/` — real renders of the game's own code.
- `shots.json` — the scene each screenshot was staged from.

## License

MIT — see [LICENSE](LICENSE).
