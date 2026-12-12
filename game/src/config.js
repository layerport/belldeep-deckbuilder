// BELLDEEP — a roguelike deckbuilder. Shared tuning numbers.
//
// The Bellkeeper dives ten depths through flooded chapels. Every number
// below is the game's difficulty spine: starting health, the Breath
// (energy) economy, hand size, and the reward tables for fights.

export const DEPTHS = 10;
export const START_HP = 80;
export const START_GOLD = 75;
export const ENERGY_PER_TURN = 3;
export const CARDS_DRAWN_PER_TURN = 5;
export const MAX_HAND = 10;
export const BOSS_DEPTH = 10;

export const STARTING_DECK = [
  "saltEdge",
  "saltEdge",
  "saltEdge",
  "saltEdge",
  "saltEdge",
  "lanternGuard",
  "lanternGuard",
  "lanternGuard",
  "lanternGuard",
  "bellToll",
];

export const REWARD_GOLD = { min: 16, max: 30 };
export const ELITE_GOLD = { min: 42, max: 62 };
export const TREASURE_GOLD = { min: 30, max: 55 };

export const SHOP = {
  healPrice: 50,
  healAmount: 30,
  removePrice: 75,
  relicPrice: 150,
  priceByRarity: {
    common: { min: 42, max: 58 },
    uncommon: { min: 66, max: 86 },
    rare: { min: 105, max: 135 },
  },
};

export const REST_HEAL_FRACTION = 0.35;
export const ENEMY_HP_PER_DEPTH = 0.05;
export const BOSS_HP = 160;
export const BOSS_DAMAGE = 12;

// Rarity weights for a card reward roll (before any elite boost).
export const RARITY_ROLL = { common: 0.52, uncommon: 0.34, rare: 0.14 };
