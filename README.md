# BELLDEEP — a roguelike deckbuilder

[![BELLDEEP on make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![BELLDEEP rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/layerport/belldeep-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![BELLDEEP reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/layerport/belldeep-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

**BELLDEEP** is an original roguelike deckbuilder: ring down ten depths of a
drowned bell tower, fighting the creatures that live in the bronze, until you
reach **Mother Bell** at the bottom.

## How it plays

- **Turn-based card combat** — draw 5 cards, spend 3 Energy, play cards by
  clicking (or keys 1–9). Space ends the turn.
- **27 original cards** — attacks, blocks, and bell-themed powers: Toll Call,
  Resonance, Carillon, Bellstorm, Deep Bell, Echo Strike, and more. Starter
  deck of 10; win fights to add cards, rest sites to upgrade them.
- **Enemies with visible intents** — every enemy shows what it will do next
  (attack value, block, hex, charge) before it acts, so every turn is a plan.
- **Branching map of rooms** — combat, elites, rest sites, treasure, shops
  and mystery events across 10 depths. The run ends at Mother Bell on depth
  10, or at 0 HP.
- **9 relics** — passive powers won from elites, treasure and events
  (Brass Lung, Peal Pearl, Bell Plate, Last Candle…).
- **Card rewards, gold, shops, events** — pick 1 of 3 cards after every
  fight; spend gold on cards, a relic, or removing a card from your deck.
- **Feel** — damage numbers that float and land, screen shake on big hits,
  cards that snap up when you hover them, and bell tones synthesized live
  with the Web Audio API (no audio files, no network).

## Play it

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). No build step, no network requests, no cookies.

## Layout

- `game/index.html` + `game/style.css` — the page and its look
- `game/src/main.js` — run state, screen flow, input, screenshot hooks
- `game/src/combat.js` — the fight engine (turns, energy, intents)
- `game/src/cards.js` — the 27 cards
- `game/src/enemies.js` — enemies, intents and SVG portraits
- `game/src/relics.js` — the 9 relics
- `game/src/map.js` — the branching descent map
- `game/src/events.js` — mystery events, rewards and the shop
- `game/src/render.js` — every screen, drawn as DOM
- `game/src/audio.js` — WebAudio bell synth
- `game/src/util.js` — seeded RNG and helpers
- `main.ts` — the make.fun hand-in program (Node 22, stdlib only)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## Screenshots

`?shot=map`, `?shot=combat`, `?shot=reward` and `?shot=boss` open the game
straight into a fixed, seeded state for screenshots.

Built for the make.fun bounty
[best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).
MIT licensed.
