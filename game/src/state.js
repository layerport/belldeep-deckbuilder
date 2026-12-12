// BELLDEEP run state — one object holds the whole dive.
//
// `game` is the single source of truth: the Bellkeeper's health and gold,
// the deck, the relics, the map and where the run stands on it, plus
// whichever screen is showing (map, combat, reward, shop, rest, event,
// victory, gameover). Combat, map and render modules all read and write
// this object; none of them keeps a second copy.

import { START_HP, START_GOLD, STARTING_DECK } from "./config.js";
import { intIn, pickFrom, shuffleWith } from "./random.js";
import { CARDS, REWARD_POOL, makeCard, resetCardUids } from "./cards.js";
import { RELICS, applyRelicOnGain } from "./relics.js";
import { genMap } from "./map.js";

export function createRun(rng, seed) {
  resetCardUids();
  const game = {
    rng,
    seed,
    screen: "title",
    runNo: intIn(rng, 1000, 9999),
    hp: START_HP,
    maxHp: START_HP,
    gold: START_GOLD,
    deck: STARTING_DECK.map((id) => makeCard(id)),
    relics: [],
    candleUsed: false,
    map: genMap(rng),
    pos: null,
    avail: [],
    visited: new Set(),
    combat: null,
    reward: null,
    shop: null,
    event: null,
    lastNode: null,
    stats: {
      fights: 0,
      elites: 0,
      cardsPlayed: 0,
      goldEarned: 0,
      turns: 0,
      depth: 0,
    },
    fx: [],
    fast: false,
    toastTimer: null,
  };
  game.avail = game.map[0].map((node) => node.id);
  return game;
}

export function nodeById(game, id) {
  for (const row of game.map) {
    for (const node of row) {
      if (node.id === id) return node;
    }
  }
  return null;
}

export function heal(game, amount) {
  game.hp = Math.min(game.maxHp, game.hp + amount);
}

export function gainGold(game, amount) {
  game.gold += amount;
  game.stats.goldEarned += amount;
}

// Damage floaters: short-lived popups over the player or an enemy.
// In fast (bot) mode they are skipped — no animation is ever watched.
export function addFloater(game, target, text, kind) {
  if (game.fast) return;
  game.fx.push({ target, text, cls: kind, t: Date.now() });
  if (game.fx.length > 24) game.fx = game.fx.slice(-24);
}

// Roll `count` distinct reward cards. Rarity follows the reward table;
// an elite win tilts the roll toward rarer cards.
export function rollCardChoices(rng, count, rareBoost) {
  const chosen = new Set();
  let guard = 0;
  while (chosen.size < count && guard < 300) {
    guard += 1;
    const roll = rng() - (rareBoost || 0);
    const rarity = roll < 0.52 ? "common" : roll < 0.86 ? "uncommon" : "rare";
    const ids = REWARD_POOL.filter((id) => CARDS[id].rarity === rarity);
    if (ids.length > 0) chosen.add(pickFrom(rng, ids));
  }
  return [...chosen].map((id) => makeCard(id));
}

// Grant a random relic the run does not own yet; null when none remain.
export function gainRelic(game) {
  const unowned = Object.keys(RELICS).filter((id) => !game.relics.includes(id));
  if (unowned.length === 0) return null;
  const id = pickFrom(game.rng, unowned);
  game.relics.push(id);
  applyRelicOnGain(game, id);
  return id;
}

// Leaving a node: mark it visited, open its exits, show the map again.
export function finishNode(game, node) {
  game.visited.add(node.id);
  game.pos = node.id;
  game.stats.depth = Math.max(game.stats.depth, node.row + 1);
  game.avail = node.next.slice();
  game.screen = "map";
  game.reward = null;
  game.shop = null;
  game.event = null;
}

// Shuffle the discard pile back into the draw pile (used by combat).
export function reshuffleDiscard(rng, combat) {
  combat.drawPile = shuffleWith(rng, combat.discard);
  combat.discard = [];
}
