// relics.js — the 9 relics of BELLDEEP. A relic is a passive power the player
// keeps for the whole run, won from elites, treasure rooms and events.
// Each entry names its hook: where in the run its effect applies.
export const RELICS = {
  brassLung: {
    name: 'Brass Lung', art: 'wave',
    text: '+1 Energy on the first turn of each fight.',
    hook: 'firstTurnEnergy',
  },
  pealPearl: {
    name: 'Peal Pearl', art: 'drop',
    text: 'Draw 1 extra card on the first turn of each fight.',
    hook: 'firstTurnDraw',
  },
  bellPlate: {
    name: 'Bell Plate', art: 'shield',
    text: 'Start each fight with 8 Block.',
    hook: 'fightStartBlock',
  },
  tunedClapper: {
    name: 'Tuned Clapper', art: 'sword',
    text: 'Start each fight with 1 Resonance.',
    hook: 'fightStartStr',
  },
  lanternHeart: {
    name: 'Lantern Heart', art: 'heart',
    text: '+12 max HP (and heal 12) when gained.',
    hook: 'onGainMaxHp',
  },
  gildedClapper: {
    name: 'Gilded Clapper', art: 'star',
    text: 'Gain 40% more gold from fights.',
    hook: 'goldBonus',
  },
  chimeCharm: {
    name: 'Chime Charm', art: 'heart',
    text: 'Heal 4 HP after each fight.',
    hook: 'afterFightHeal',
  },
  mirrorBell: {
    name: 'Mirror Bell', art: 'eye',
    text: 'Start each fight with 3 Thorns.',
    hook: 'fightStartThorns',
  },
  lastCandle: {
    name: 'Last Candle', art: 'flame',
    text: 'The first time you would die, revive at half HP instead.',
    hook: 'reviveOnce',
  },
};

export function hasRelic(run, id) {
  return run.relics.includes(id);
}

export function relicList(run) {
  return run.relics.map((id) => ({ id, ...RELICS[id] }));
}

// Grant a random relic the run does not own yet; returns its id or null.
export function grantRandomRelic(run, rng) {
  const unowned = Object.keys(RELICS).filter((id) => !run.relics.includes(id));
  if (unowned.length === 0) return null;
  const id = unowned[Math.floor(rng.next() * unowned.length)];
  run.relics.push(id);
  if (id === 'lanternHeart') {
    run.maxHp += 12;
    run.hp = Math.min(run.maxHp, run.hp + 12);
  }
  return id;
}

// First-turn bonuses the relics grant at the start of a fight.
export function firstTurnEnergyBonus(run) {
  return hasRelic(run, 'brassLung') ? 1 : 0;
}

export function firstTurnDrawBonus(run) {
  return hasRelic(run, 'pealPearl') ? 1 : 0;
}

export function fightStartBlock(run) {
  return hasRelic(run, 'bellPlate') ? 8 : 0;
}

export function fightStartResonance(run) {
  return hasRelic(run, 'tunedClapper') ? 1 : 0;
}

export function fightStartThorns(run) {
  return hasRelic(run, 'mirrorBell') ? 3 : 0;
}

export function goldMultiplier(run) {
  return hasRelic(run, 'gildedClapper') ? 1.4 : 1;
}

export function afterFightHeal(run) {
  return hasRelic(run, 'chimeCharm') ? 4 : 0;
}

// The Last Candle: spend it to survive a lethal blow at half health.
export function tryRevive(run) {
  if (!hasRelic(run, 'lastCandle') || run.candleUsed) return false;
  run.candleUsed = true;
  run.hp = Math.max(1, Math.floor(run.maxHp / 2));
  return true;
}
