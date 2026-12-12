// events.js — everything that happens between fights: the three mystery
// events, the treasure room, the rest site and the shop. Each event offers
// two or three plain choices with visible outcomes; none of them can soft-lock
// the run, and every choice returns the player to the map.
import { CARD_POOL, CARDS, makeCard } from './cards.js';
import { grantRandomRelic, hasRelic } from './relics.js';
import { shuffleInPlace } from './util.js';

// Roll three distinct reward cards after a fight (rare cards are rarer).
export function rollCardChoices(rng, rareBoost) {
  const pool = shuffleInPlace([...CARD_POOL], rng);
  const weighted = [];
  for (const id of pool) {
    const rarity = CARDS[id].rarity;
    const weight = rarity === 'rare' ? 1 + (rareBoost || 0) : rarity === 'uncommon' ? 3 : 5;
    for (let i = 0; i < weight; i++) weighted.push(id);
  }
  const picks = [];
  while (picks.length < 3 && weighted.length > 0) {
    const id = weighted.splice(Math.floor(rng.next() * weighted.length), 1)[0];
    if (!picks.includes(id)) picks.push(id);
  }
  return picks;
}

export const EVENTS = [
  {
    id: 'shrine',
    title: 'The Tolling Shrine',
    art: '🔔',
    text: 'A small shrine hangs from a single chain, ringing itself in the dark. A bowl of coins sits beneath it, and a prayer is carved into the bronze.',
    choices: [
      {
        label: 'Pray at the shrine', sub: 'Heal 12 HP',
        apply(run) { run.hp = Math.min(run.maxHp, run.hp + 12); return 'The ringing steadies. You feel the deep give a little back.'; },
      },
      {
        label: 'Ring the shrine bell', sub: 'Lose 6 HP, gain a relic',
        apply(run, rng) {
          run.hp = Math.max(1, run.hp - 6);
          const relic = grantRandomRelic(run, rng);
          return relic ? 'The bell answers, and something old falls into your hands.' : 'The bell answers, but you already carry every relic.';
        },
      },
      { label: 'Walk on', sub: 'Nothing happens', apply() { return 'You leave the shrine to its endless tolling.'; } },
    ],
  },
  {
    id: 'choir',
    title: 'The Silent Choir',
    art: '🎵',
    text: 'Rows of drowned singers stand in the dark, mouths open, making no sound at all. One of them holds out a cupped hand, waiting.',
    choices: [
      {
        label: 'Sing back at them', sub: 'Gain 45 gold',
        apply(run) { run.gold += 45; return 'Your voice startles them — and they pay you in old coins to stop.'; },
      },
      {
        label: 'Listen in silence', sub: 'Heal 8 HP',
        apply(run) { run.hp = Math.min(run.maxHp, run.hp + 8); return 'You listen until the silence starts to sound like music.'; },
      },
      { label: 'Walk on', sub: 'Nothing happens', apply() { return 'You step past the choir. They do not follow.'; } },
    ],
  },
  {
    id: 'bowl',
    title: 'The Offering Bowl',
    art: '▣',
    text: 'A bronze bowl, black with age, sits on a plinth. It is full of coins — and something beneath the coins is humming.',
    choices: [
      {
        label: 'Give 30 gold', sub: 'Gain a relic',
        can(run) { return run.gold >= 30; },
        apply(run, rng) {
          run.gold -= 30;
          const relic = grantRandomRelic(run, rng);
          return relic ? 'The bowl hums louder, then goes quiet. A relic rises from the coins.' : 'The bowl accepts your gold and gives nothing back.';
        },
      },
      {
        label: 'Take the coins', sub: 'Gain 55 gold',
        apply(run) { run.gold += 55; return 'You scoop the coins out. The humming stops, disappointed.'; },
      },
      { label: 'Walk on', sub: 'Nothing happens', apply() { return 'Some bowls are better left full.'; } },
    ],
  },
];

export function pickEvent(rng) {
  return EVENTS[Math.floor(rng.next() * EVENTS.length)];
}

// Build a shop's stock: three cards at escalating prices, one relic, and a
// card-removal service. Prices are fixed per visit so the player can plan.
export function buildShop(rng) {
  const cardIds = rollCardChoices(rng, 0.1);
  const prices = [45, 60, 75];
  const cards = cardIds.map((id, i) => ({
    kind: 'card', id, price: prices[i], sold: false, card: makeCard(id, false),
  }));
  const relic = { kind: 'relic', price: 150, sold: false };
  return {
    cards,
    relic,
    removal: { kind: 'removal', price: 75, sold: false },
  };
}
