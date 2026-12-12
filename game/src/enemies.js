// BELLDEEP enemies — the drowned things in the deep.
//
// Each enemy carries a weighted move table. On every turn it picks its
// next intent from that table (never repeating a buff or a charge twice in
// a row), and the intent is shown to the player before it fires — that
// telegraph is the whole combat puzzle. `charge` stores a wound-up blow
// that lands on the turn after it is announced.

export const ENEMIES = {
  acolyte: {
    name: "Drowned Acolyte", sub: "Still praying. Still drowning.",
    hp: [34, 42], dmg: 7, art: "wraith", hue: "#7fb7c9",
    moves: [["attack", 5], ["hex", 2], ["defend", 2], ["buff", 1]],
  },
  knight: {
    name: "Barnacle Knight", sub: "Sworn to a king of crabs.",
    hp: [42, 50], dmg: 8, art: "crab", hue: "#e08a5a",
    moves: [["attack", 5], ["defend", 3], ["charge", 2]],
  },
  eel: {
    name: "Glass Eel", sub: "All teeth and reflections.",
    hp: [28, 36], dmg: 4, art: "eel", hue: "#9fe8da",
    moves: [["multi", 5], ["attack", 3], ["hex", 2]],
  },
  jelly: {
    name: "Lantern Jelly", sub: "It lights the way down. For itself.",
    hp: [32, 40], dmg: 6, art: "jelly", hue: "#f4a7c3",
    moves: [["attack", 4], ["hex", 3], ["buff", 2], ["defend", 1]],
  },
  brute: {
    name: "Reef Brute", sub: "A reef that learned to walk.",
    hp: [52, 62], dmg: 10, art: "brute", hue: "#8fce7a",
    moves: [["attack", 5], ["charge", 2], ["defend", 2]],
  },
  husk: {
    name: "Choir Husk", sub: "Sings in a voice it stole.",
    hp: [38, 48], dmg: 7, art: "wraith", hue: "#b18cff",
    moves: [["attack", 4], ["buff", 2], ["hex", 2], ["multi", 2]],
  },
  captain: {
    name: "Captain of the Reef", sub: "Elite — his ship is the seabed now.",
    hp: [82, 95], dmg: 10, art: "crab", hue: "#ff7a59", elite: true,
    moves: [["attack", 4], ["multi", 2], ["charge", 2], ["buff", 2], ["defend", 1]],
  },
  organist: {
    name: "The Pale Organist", sub: "Elite — plays the drowned like keys.",
    hp: [76, 88], dmg: 9, art: "jelly", hue: "#e8e3ff", elite: true,
    moves: [["attack", 4], ["hex", 3], ["buff", 2], ["multi", 2]],
  },
  motherBell: {
    name: "Mother Bell", sub: "The Drowned Leviathan — final depth",
    hp: [160, 160], dmg: 12, art: "boss", hue: "#f4cf72", boss: true,
    moves: [["attack", 4], ["multi", 2], ["charge", 2], ["hex", 2], ["buff", 1]],
  },
};

export const EARLY_POOL = ["acolyte", "eel", "jelly"];
export const MID_POOL = ["acolyte", "knight", "eel", "jelly", "husk"];
export const LATE_POOL = ["knight", "brute", "husk", "jelly", "eel"];
export const ELITE_POOL = ["captain", "organist"];

// The pool a normal fight draws from at a given map row (depth - 1).
export function poolForRow(row) {
  if (row <= 1) return EARLY_POOL;
  if (row <= 5) return MID_POOL;
  return LATE_POOL;
}

// Pick the enemy's next intent from its weighted move table. A charged
// blow always fires first; buffs and charges never repeat back to back.
export function chooseIntent(rng, enemy) {
  if (enemy.charge > 0) {
    enemy.intent = { type: "attack", dmg: enemy.baseDmg + enemy.charge, charged: true };
    enemy.charge = 0;
    return;
  }
  const def = ENEMIES[enemy.kind];
  const moves = def.moves.filter(
    ([type]) =>
      !(type === "buff" && enemy.lastMove === "buff") &&
      !(type === "charge" && enemy.lastMove === "charge"),
  );
  const total = moves.reduce((sum, [, weight]) => sum + weight, 0);
  let roll = rng() * total;
  let type = "attack";
  for (const [move, weight] of moves) {
    roll -= weight;
    if (roll <= 0) {
      type = move;
      break;
    }
  }
  enemy.lastMove = type;
  if (type === "attack") {
    enemy.intent = { type, dmg: enemy.baseDmg + Math.floor(rng() * 3) };
  } else if (type === "multi") {
    enemy.intent = { type, dmg: Math.max(2, Math.round(enemy.baseDmg * 0.5)), hits: 3 };
  } else if (type === "defend") {
    enemy.intent = { type, block: 8 + Math.floor(rng() * 6) + Math.floor(enemy.maxHp / 25) };
  } else if (type === "buff") {
    enemy.intent = { type, str: enemy.boss ? 2 : 1 };
  } else if (type === "hex") {
    enemy.intent = { type, weak: 1, vuln: rng() < 0.5 ? 1 : 0 };
  } else if (type === "charge") {
    enemy.intent = { type, bonus: 8 + Math.floor(rng() * 6) };
  }
}

// The intent line the player reads before the blow lands.
export function intentLine(enemy) {
  const it = enemy.intent;
  if (!it) return { text: "", art: "star", calm: true };
  const scaled = (dmg) => Math.max(0, Math.floor((dmg + enemy.str) * (enemy.weak > 0 ? 0.75 : 1)));
  switch (it.type) {
    case "attack":
      return {
        text: `Attack ${scaled(it.dmg)}${it.charged ? " — charged!" : ""}`,
        art: "sword",
        calm: false,
      };
    case "multi":
      return { text: `Attack ${scaled(it.dmg)} × ${it.hits}`, art: "sword", calm: false };
    case "defend":
      return { text: `Defend +${it.block} Block`, art: "shield", calm: true };
    case "buff":
      return { text: `Buff +${it.str} Resonance`, art: "up", calm: true };
    case "hex":
      return { text: `Hex: Weak${it.vuln ? " + Vulnerable" : ""}`, art: "eye", calm: false };
    case "charge":
      return { text: "Charging a huge blow…", art: "bolt", calm: false };
    default:
      return { text: "", art: "star", calm: true };
  }
}
