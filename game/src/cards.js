// BELLDEEP cards — the whole deck, 27 cards.
//
// Effect fields on a card: dmg (with optional hits / aoe), block, draw,
// energy, str (Resonance), thorns, weak, vuln, poison (Brine), heal,
// selfDmg, exhaust. `up` holds the upgraded values; an upgraded card
// keeps its name with a "+" mark. Rarities: starter, common, uncommon,
// rare. The pool excludes starters — rewards never offer the cards you
// begin with.

let nextUid = 1;

export const CARDS = {
  // ---- starters (the Bellkeeper's opening deck) ----
  saltEdge: {
    name: "Salt Edge", cost: 1, type: "attack", rarity: "starter", art: "sword",
    fx: { dmg: 7 }, up: { dmg: 10 },
    flavor: "The sea sharpens everything it keeps.",
  },
  lanternGuard: {
    name: "Lantern Guard", cost: 1, type: "skill", rarity: "starter", art: "shield",
    fx: { block: 6 }, up: { block: 9 },
    flavor: "Light, held steady against the dark.",
  },
  bellToll: {
    name: "Bell Toll", cost: 1, type: "attack", rarity: "starter", art: "bell",
    fx: { dmg: 4, draw: 1 }, up: { dmg: 6, draw: 1 },
    flavor: "Every toll is a question. Answer quickly.",
  },

  // ---- commons ----
  harpoon: {
    name: "Harpoon Throw", cost: 1, type: "attack", rarity: "common", art: "anchor",
    fx: { dmg: 8 }, up: { dmg: 11 },
    flavor: "Aim for the part that remembers being human.",
  },
  doubleHook: {
    name: "Double Hook", cost: 1, type: "attack", rarity: "common", art: "anchor",
    fx: { dmg: 4, hits: 2 }, up: { dmg: 5, hits: 2 },
    flavor: "One for the fish. One for the fisherman.",
  },
  kelpWrap: {
    name: "Kelp Wrap", cost: 1, type: "skill", rarity: "common", art: "wave",
    fx: { block: 8 }, up: { block: 11 },
    flavor: "Slimy, but it holds.",
  },
  quickCurrent: {
    name: "Quick Current", cost: 1, type: "skill", rarity: "common", art: "wave",
    fx: { draw: 2 }, up: { draw: 3 },
    flavor: "The tide thinks faster than you do.",
  },
  brineDart: {
    name: "Brine Dart", cost: 1, type: "attack", rarity: "common", art: "drop",
    fx: { dmg: 3, poison: 3 }, up: { dmg: 4, poison: 5 },
    flavor: "Salt in the wound, then salt in the blood.",
  },
  undertow: {
    name: "Undertow", cost: 1, type: "attack", rarity: "common", art: "wave",
    fx: { dmg: 5, weak: 1 }, up: { dmg: 7, weak: 2 },
    flavor: "It pulls at ankles and intentions alike.",
  },
  brace: {
    name: "Brace", cost: 2, type: "skill", rarity: "common", art: "shield",
    fx: { block: 13 }, up: { block: 17 },
    flavor: "Feet apart. Breathe out. Become furniture.",
  },
  gaffHook: {
    name: "Gaff Hook", cost: 1, type: "attack", rarity: "common", art: "anchor",
    fx: { dmg: 6, vuln: 1 }, up: { dmg: 8, vuln: 2 },
    flavor: "Open them up for the next blow.",
  },
};

Object.assign(CARDS, {
  // ---- uncommons ----
  shatterShell: {
    name: "Shatter Shell", cost: 2, type: "attack", rarity: "uncommon", art: "sword",
    fx: { dmg: 12, vuln: 2 }, up: { dmg: 16, vuln: 2 },
    flavor: "Armor is just a slower kind of skin.",
  },
  resonance: {
    name: "Resonance", cost: 1, type: "power", rarity: "uncommon", art: "bell",
    fx: { str: 2, exhaust: 1 }, up: { str: 3, exhaust: 1 },
    flavor: "Hum at the frequency of breaking things.",
  },
  deepBreath: {
    name: "Deep Breath", cost: 0, type: "skill", rarity: "uncommon", art: "wave",
    fx: { energy: 1, exhaust: 1 }, up: { energy: 2, exhaust: 1 },
    flavor: "One more lungful than you thought you had.",
  },
  glassEel: {
    name: "Glass Eel Strike", cost: 2, type: "attack", rarity: "uncommon", art: "bolt",
    fx: { dmg: 5, hits: 3 }, up: { dmg: 7, hits: 3 },
    flavor: "You see it only in the wounds it leaves.",
  },
  maelstrom: {
    name: "Maelstrom", cost: 2, type: "attack", rarity: "uncommon", art: "wave",
    fx: { dmg: 7, aoe: 1, weak: 1 }, up: { dmg: 10, aoe: 1, weak: 1 },
    flavor: "Everything spins. Nothing leaves.",
  },
  anchorDrop: {
    name: "Anchor Drop", cost: 3, type: "attack", rarity: "uncommon", art: "anchor",
    fx: { dmg: 22 }, up: { dmg: 30 },
    flavor: "Gravity, delivered by chain.",
  },
  tidalWard: {
    name: "Tidal Ward", cost: 2, type: "skill", rarity: "uncommon", art: "shield",
    fx: { block: 10, draw: 1 }, up: { block: 14, draw: 1 },
    flavor: "The wave that protects is the wave that waits.",
  },
  venomBloom: {
    name: "Venom Bloom", cost: 1, type: "skill", rarity: "uncommon", art: "drop",
    fx: { poison: 5 }, up: { poison: 8 },
    flavor: "Beautiful. Do not touch. Too late.",
  },
  sirenSong: {
    name: "Siren Song", cost: 1, type: "skill", rarity: "uncommon", art: "eye",
    fx: { weak: 2, vuln: 2, exhaust: 1 }, up: { weak: 3, vuln: 3, exhaust: 1 },
    flavor: "They lean closer. That is the mistake.",
  },

  // ---- rares ----
  leviathanMaw: {
    name: "Leviathan Maw", cost: 3, type: "attack", rarity: "rare", art: "skull",
    fx: { dmg: 30 }, up: { dmg: 40 },
    flavor: "The deep opens its mouth. You are the teeth.",
  },
  stormChorus: {
    name: "Storm Chorus", cost: 2, type: "attack", rarity: "rare", art: "bolt",
    fx: { dmg: 9, aoe: 1, draw: 1 }, up: { dmg: 13, aoe: 1, draw: 1 },
    flavor: "Every drowned voice, singing at once.",
  },
  heartBell: {
    name: "Heart of the Bell", cost: 2, type: "power", rarity: "rare", art: "bell",
    fx: { str: 3, heal: 6, exhaust: 1 }, up: { str: 4, heal: 10, exhaust: 1 },
    flavor: "It beats. So, now, do you.",
  },
  abyssalPact: {
    name: "Abyssal Pact", cost: 0, type: "skill", rarity: "rare", art: "eye",
    fx: { selfDmg: 4, energy: 2, draw: 2, exhaust: 1 },
    up: { selfDmg: 3, energy: 2, draw: 3, exhaust: 1 },
    flavor: "The price is small. The interest is not.",
  },
  perfectGuard: {
    name: "Perfect Guard", cost: 2, type: "skill", rarity: "rare", art: "shield",
    fx: { block: 20 }, up: { block: 28 },
    flavor: "Not a wall. A refusal.",
  },
  krakenGrasp: {
    name: "Kraken Grasp", cost: 2, type: "attack", rarity: "rare", art: "anchor",
    fx: { dmg: 10, poison: 4, weak: 1 }, up: { dmg: 14, poison: 6, weak: 1 },
    flavor: "Eight arms, and all of them patient.",
  },
  echoStrike: {
    name: "Echo Strike", cost: 1, type: "attack", rarity: "rare", art: "bell",
    fx: { dmg: 7, energy: 1 }, up: { dmg: 10, energy: 1 },
    flavor: "The blow returns before it has left.",
  },
});

export const REWARD_POOL = Object.keys(CARDS).filter(
  (id) => CARDS[id].rarity !== "starter",
);

export function resetCardUids() {
  nextUid = 1;
}

export function makeCard(id, upgraded) {
  const uid = nextUid;
  nextUid += 1;
  return { uid, id, up: !!upgraded };
}

export function cardDef(card) {
  return CARDS[card.id];
}

export function cardCost(card) {
  const def = CARDS[card.id];
  return card.up && def.upCost != null ? def.upCost : def.cost;
}

export function cardEffects(card) {
  const def = CARDS[card.id];
  return { ...def.fx, ...(card.up ? def.up || {} : {}) };
}

// A card needs a chosen target when it harms one enemy (not all of them).
export function cardNeedsTarget(card) {
  const fx = cardEffects(card);
  return !fx.aoe && !!(fx.dmg || fx.poison || fx.weak || fx.vuln);
}

// Plain-language rules text for a card, as shown on its face.
export function cardRulesText(card) {
  const fx = cardEffects(card);
  const parts = [];
  if (fx.dmg) {
    parts.push(
      `Deal ${fx.dmg} damage${fx.hits > 1 ? ` ${fx.hits} times` : ""}${fx.aoe ? " to ALL enemies" : ""}.`,
    );
  }
  if (fx.block) parts.push(`Gain ${fx.block} Block.`);
  if (fx.poison) parts.push(`Apply ${fx.poison} Brine${fx.aoe ? " to ALL enemies" : ""}.`);
  if (fx.weak) parts.push(`Apply ${fx.weak} Weak${fx.aoe ? " to ALL enemies" : ""}.`);
  if (fx.vuln) parts.push(`Apply ${fx.vuln} Vulnerable${fx.aoe ? " to ALL enemies" : ""}.`);
  if (fx.str) parts.push(`Gain ${fx.str} Resonance.`);
  if (fx.thorns) parts.push(`Gain ${fx.thorns} Thorns.`);
  if (fx.draw) parts.push(`Draw ${fx.draw} card${fx.draw > 1 ? "s" : ""}.`);
  if (fx.energy) parts.push(`Gain ${fx.energy} Breath.`);
  if (fx.heal) parts.push(`Heal ${fx.heal} HP.`);
  if (fx.selfDmg) parts.push(`Lose ${fx.selfDmg} HP.`);
  if (fx.exhaust) parts.push("Exhaust.");
  return parts.join(" ");
}
