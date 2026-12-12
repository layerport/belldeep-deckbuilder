// cards.js — the 27 cards of BELLDEEP. Every card is an original bell-themed
// design. Effect fields (fx): dmg, hits, block, draw, energy, str (Resonance),
// weak, vuln (Vulnerable), diss (Dissonance: damage at turn start), heal,
// thorns, aoe (hits all enemies), exhaust, selfDmg. upFx replaces fx fields
// when the card is upgraded; upCost replaces cost when present.
export const CARDS = {
  // ---- Starter cards (the opening deck) ----
  clapperStrike: {
    name: 'Clapper Strike', cost: 1, type: 'attack', rarity: 'starter', art: 'sword',
    fx: { dmg: 7 }, upFx: { dmg: 10 },
    flavor: 'The clapper is the fist inside the bell.',
  },
  bellguard: {
    name: 'Bellguard', cost: 1, type: 'skill', rarity: 'starter', art: 'shield',
    fx: { block: 6 }, upFx: { block: 9 },
    flavor: 'Stand inside the sound. Nothing reaches you there.',
  },
  tollCall: {
    name: 'Toll Call', cost: 1, type: 'attack', rarity: 'starter', art: 'bell',
    fx: { dmg: 4, draw: 1 }, upFx: { dmg: 6, draw: 1 },
    flavor: 'Every toll is a question. Answer quickly.',
  },

  // ---- Common cards ----
  peal: {
    name: 'Peal', cost: 1, type: 'attack', rarity: 'common', art: 'bell',
    fx: { dmg: 8 }, upFx: { dmg: 11 },
    flavor: 'One clear note, struck true.',
  },
  doubleToll: {
    name: 'Double Toll', cost: 1, type: 'attack', rarity: 'common', art: 'bell',
    fx: { dmg: 4, hits: 2 }, upFx: { dmg: 5, hits: 2 },
    flavor: 'The bell answers itself.',
  },
  muffle: {
    name: 'Muffle', cost: 1, type: 'skill', rarity: 'common', art: 'shield',
    fx: { block: 8 }, upFx: { block: 11 },
    flavor: 'A hand on the bronze, a breath held back.',
  },
  chimeRush: {
    name: 'Chime Rush', cost: 1, type: 'skill', rarity: 'common', art: 'bolt',
    fx: { draw: 2 }, upFx: { draw: 3 },
    flavor: 'Small bells, all at once, all in a hurry.',
  },
  crackedNote: {
    name: 'Cracked Note', cost: 1, type: 'attack', rarity: 'common', art: 'drop',
    fx: { dmg: 3, diss: 3 }, upFx: { dmg: 4, diss: 5 },
    flavor: 'A flaw in the bronze sings long after the blow.',
  },
  undertone: {
    name: 'Undertone', cost: 1, type: 'attack', rarity: 'common', art: 'wave',
    fx: { dmg: 5, weak: 1 }, upFx: { dmg: 7, weak: 2 },
    flavor: 'It hums low, and their arms grow heavy.',
  },
  ironBrace: {
    name: 'Iron Brace', cost: 2, type: 'skill', rarity: 'common', art: 'shield',
    fx: { block: 13 }, upFx: { block: 17 },
    flavor: 'Feet apart. Breathe out. Become furniture.',
  },
  sunderNote: {
    name: 'Sunder Note', cost: 1, type: 'attack', rarity: 'common', art: 'sword',
    fx: { dmg: 6, vuln: 1 }, upFx: { dmg: 8, vuln: 2 },
    flavor: 'Find the crack in their guard and sing into it.',
  },

  // ---- Uncommon cards ----
  shatterPeal: {
    name: 'Shatter Peal', cost: 2, type: 'attack', rarity: 'uncommon', art: 'sword',
    fx: { dmg: 12, vuln: 2 }, upFx: { dmg: 16, vuln: 2 },
    flavor: 'Bronze is just a slower kind of skin.',
  },
  resonance: {
    name: 'Resonance', cost: 1, type: 'power', rarity: 'uncommon', art: 'bell',
    fx: { str: 2, exhaust: 1 }, upFx: { str: 3, exhaust: 1 },
    flavor: 'Hum at the frequency of breaking things.',
  },
  heldBreath: {
    name: 'Held Breath', cost: 0, type: 'skill', rarity: 'uncommon', art: 'wave',
    fx: { energy: 1, exhaust: 1 }, upFx: { energy: 2, exhaust: 1 },
    flavor: 'One more lungful than you thought you had.',
  },
  carillon: {
    name: 'Carillon', cost: 2, type: 'attack', rarity: 'uncommon', art: 'bolt',
    fx: { dmg: 5, hits: 3 }, upFx: { dmg: 7, hits: 3 },
    flavor: 'You see it only in the wounds it leaves.',
  },
  bellstorm: {
    name: 'Bellstorm', cost: 2, type: 'attack', rarity: 'uncommon', art: 'wave',
    fx: { dmg: 7, aoe: 1, weak: 1 }, upFx: { dmg: 10, aoe: 1, weak: 1 },
    flavor: 'Everything spins. Nothing leaves.',
  },
  bellDrop: {
    name: 'Bell Drop', cost: 3, type: 'attack', rarity: 'uncommon', art: 'sword',
    fx: { dmg: 22 }, upFx: { dmg: 30 },
    flavor: 'Gravity, delivered by rope.',
  },
  wardChime: {
    name: 'Ward Chime', cost: 2, type: 'skill', rarity: 'uncommon', art: 'shield',
    fx: { block: 10, draw: 1 }, upFx: { block: 14, draw: 1 },
    flavor: 'The chime that protects is the chime that waits.',
  },
  tarnish: {
    name: 'Tarnish', cost: 1, type: 'skill', rarity: 'uncommon', art: 'drop',
    fx: { diss: 5 }, upFx: { diss: 8 },
    flavor: 'Beautiful. Do not touch. Too late.',
  },
  lureChime: {
    name: 'Lure Chime', cost: 1, type: 'skill', rarity: 'uncommon', art: 'eye',
    fx: { weak: 2, vuln: 2, exhaust: 1 }, upFx: { weak: 3, vuln: 3, exhaust: 1 },
    flavor: 'They lean closer. That is the mistake.',
  },
  secondBell: {
    name: 'Second Bell', cost: 1, type: 'skill', rarity: 'uncommon', art: 'bell',
    fx: { block: 4, draw: 2 }, upFx: { block: 7, draw: 2 },
    flavor: 'There is always a deeper bell.',
  },

  // ---- Rare cards ----
  deepBell: {
    name: 'Deep Bell', cost: 3, type: 'attack', rarity: 'rare', art: 'skull',
    fx: { dmg: 30 }, upFx: { dmg: 40 },
    flavor: 'The deep opens its mouth. You are the teeth.',
  },
  stormChorus: {
    name: 'Storm Chorus', cost: 2, type: 'attack', rarity: 'rare', art: 'bolt',
    fx: { dmg: 9, aoe: 1, draw: 1 }, upFx: { dmg: 13, aoe: 1, draw: 1 },
    flavor: 'Every drowned voice, singing at once.',
  },
  heartBell: {
    name: 'Heart of the Bell', cost: 2, type: 'power', rarity: 'rare', art: 'bell',
    fx: { str: 3, heal: 6, exhaust: 1 }, upFx: { str: 4, heal: 10, exhaust: 1 },
    flavor: 'It beats. So, now, do you.',
  },
  deepPact: {
    name: 'Deep Pact', cost: 0, type: 'skill', rarity: 'rare', art: 'eye',
    fx: { selfDmg: 4, energy: 2, draw: 2, exhaust: 1 }, upFx: { selfDmg: 3, energy: 2, draw: 3, exhaust: 1 },
    flavor: 'The price is small. The interest is not.',
  },
  perfectGuard: {
    name: 'Perfect Guard', cost: 2, type: 'skill', rarity: 'rare', art: 'shield',
    fx: { block: 20 }, upFx: { block: 28 },
    flavor: 'Not a wall. A refusal.',
  },
  echoStrike: {
    name: 'Echo Strike', cost: 1, type: 'attack', rarity: 'rare', art: 'bell',
    fx: { dmg: 7, energy: 1 }, upFx: { dmg: 10, energy: 1 },
    flavor: 'The blow returns before it has left.',
  },
};

export const CARD_POOL = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');

let cardUid = 1;
export function makeCard(id, upgraded) {
  return { uid: cardUid++, id, up: Boolean(upgraded) };
}

export function cardDef(card) {
  return CARDS[card.id];
}

export function cardCost(card) {
  const def = cardDef(card);
  if (card.up && def.upCost != null) return def.upCost;
  return def.cost;
}

export function cardFx(card) {
  const def = cardDef(card);
  return { ...def.fx, ...(card.up ? def.upFx || {} : {}) };
}

// A card needs a chosen enemy when it deals damage or applies a debuff to
// one target; area and self effects need none.
export function cardNeedsTarget(card) {
  const fx = cardFx(card);
  if (fx.aoe) return false;
  return Boolean(fx.dmg || fx.diss || fx.weak || fx.vuln);
}

// Human-readable effect text for a card, with the upgraded numbers in place.
export function cardText(card) {
  const fx = cardFx(card);
  const lines = [];
  if (fx.dmg) {
    lines.push(`Deal <b>${fx.dmg}</b> damage${fx.hits > 1 ? ` <b>${fx.hits}</b> times` : ''}${fx.aoe ? ' to <b>ALL</b> enemies' : ''}.`);
  }
  if (fx.block) lines.push(`Gain <b>${fx.block}</b> Block.`);
  if (fx.diss) lines.push(`Apply <b>${fx.diss}</b> Dissonance${fx.aoe ? ' to ALL enemies' : ''}.`);
  if (fx.weak) lines.push(`Apply <b>${fx.weak}</b> Weak${fx.aoe ? ' to ALL enemies' : ''}.`);
  if (fx.vuln) lines.push(`Apply <b>${fx.vuln}</b> Vulnerable${fx.aoe ? ' to ALL enemies' : ''}.`);
  if (fx.str) lines.push(`Gain <b>${fx.str}</b> Resonance.`);
  if (fx.thorns) lines.push(`Gain <b>${fx.thorns}</b> Thorns.`);
  if (fx.draw) lines.push(`Draw <b>${fx.draw}</b> card${fx.draw > 1 ? 's' : ''}.`);
  if (fx.energy) lines.push(`Gain <b>${fx.energy}</b> Energy.`);
  if (fx.heal) lines.push(`Heal <b>${fx.heal}</b> HP.`);
  if (fx.selfDmg) lines.push(`Lose <b>${fx.selfDmg}</b> HP.`);
  if (fx.exhaust) lines.push('<i>Exhaust.</i>');
  return lines.join(' ');
}
