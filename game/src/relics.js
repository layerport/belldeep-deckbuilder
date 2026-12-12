// BELLDEEP relics — nine permanent powers.
//
// Relics come from elites, treasure rooms and the shop's mystery parcel.
// Each one hooks into a single moment of the run: the first turn of a
// fight, the end of a fight, the moment gold is counted, or the moment
// you would die. The HUD shows every relic the run has collected.
// A run can hold each relic at most once; when none are left to find,
// treasure and the shop simply stop offering them.

export const RELICS = {
  brassLung: {
    name: "Brass Lung", art: "wave",
    text: "+1 Breath on the first turn of each fight.",
  },
  tidePearl: {
    name: "Tide Pearl", art: "drop",
    text: "Draw 1 extra card on the first turn of each fight.",
  },
  barnaclePlate: {
    name: "Barnacle Plate", art: "shield",
    text: "Start each fight with 8 Block.",
  },
  sharpenedShell: {
    name: "Sharpened Shell", art: "sword",
    text: "Start each fight with 1 Resonance.",
  },
  lanternHeart: {
    name: "Lantern Heart", art: "heart",
    text: "+12 max HP (and heal 12) when gained.",
  },
  gildedCompass: {
    name: "Gilded Compass", art: "star",
    text: "Gain 40% more gold from fights.",
  },
  coralCharm: {
    name: "Coral Charm", art: "heart",
    text: "Heal 4 HP after each fight.",
  },
  mirrorScale: {
    name: "Mirror Scale", art: "eye",
    text: "Start each fight with 3 Thorns.",
  },
  drownedCandle: {
    name: "Drowned Candle", art: "flame",
    text: "The first time you would die, revive at half HP instead.",
  },
};

export function hasRelic(game, id) {
  return game.relics.includes(id);
}

// The one relic with an on-gain effect: raise the ceiling and heal.
export function applyRelicOnGain(game, id) {
  if (id === "lanternHeart") {
    game.maxHp += 12;
    game.hp = Math.min(game.maxHp, game.hp + 12);
  }
}

// Fight-start hooks: Block, Resonance and Thorns a relic grants before
// the first card is drawn. Called once per fight, at combat setup.
export function fightStartBonuses(game, combat) {
  if (hasRelic(game, "barnaclePlate")) combat.block += 8;
  if (hasRelic(game, "sharpenedShell")) combat.str += 1;
  if (hasRelic(game, "mirrorScale")) combat.thorns += 3;
}

// Opening Breath bonus (Brass Lung), applied when the first turn starts.
export function firstTurnEnergyBonus(game) {
  return hasRelic(game, "brassLung") ? 1 : 0;
}

// Extra cards drawn on the first turn (Tide Pearl).
export function firstTurnDrawBonus(game) {
  return hasRelic(game, "tidePearl") ? 1 : 0;
}

// Gold multiplier for fight rewards (Gilded Compass).
export function goldMultiplier(game) {
  return hasRelic(game, "gildedCompass") ? 1.4 : 1;
}

// Post-fight healing (Coral Charm).
export function afterFightHeal(game) {
  if (hasRelic(game, "coralCharm")) {
    game.hp = Math.min(game.maxHp, game.hp + 4);
  }
}

// Second-chance check: returns true when the Candle fires.
export function tryCandleSave(game) {
  if (hasRelic(game, "drownedCandle") && !game.candleUsed) {
    game.candleUsed = true;
    game.hp = Math.ceil(game.maxHp / 2);
    return true;
  }
  return false;
}
