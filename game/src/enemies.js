// enemies.js — the creatures of the bell tower's depths. Each enemy has a
// health range, a base damage, an art key and a weighted move table; combat
// rolls one move per enemy each turn and shows it as an intent before it acts.
// Move kinds: attack (one hit), multi (several small hits), defend (block),
// hex (apply Weak), charge (gain Resonance), buff (gain block + Resonance).
export const ENEMIES = {
  acolyte: {
    name: 'Bell Acolyte', sub: 'Still praying. Still ringing.', hp: [34, 42], dmg: 7,
    art: 'wraith', hue: '#7fb7c9',
    moves: [['attack', 5], ['hex', 2], ['defend', 2], ['buff', 1]],
  },
  knight: {
    name: 'Clapper Knight', sub: 'Sworn to a king of bronze.', hp: [42, 50], dmg: 8,
    art: 'knight', hue: '#e08a5a',
    moves: [['attack', 5], ['defend', 3], ['charge', 2]],
  },
  chime: {
    name: 'Glass Chime', sub: 'All teeth and reflections.', hp: [28, 36], dmg: 4,
    art: 'chime', hue: '#9fe8da',
    moves: [['multi', 5], ['attack', 3], ['hex', 2]],
  },
  wisp: {
    name: 'Lantern Wisp', sub: 'It lights the way down. For itself.', hp: [32, 40], dmg: 6,
    art: 'wisp', hue: '#f4a7c3',
    moves: [['attack', 4], ['hex', 3], ['buff', 2], ['defend', 1]],
  },
  brute: {
    name: 'Bronze Brute', sub: 'A bell that learned to walk.', hp: [52, 62], dmg: 10,
    art: 'brute', hue: '#8fce7a',
    moves: [['attack', 5], ['charge', 2], ['defend', 2]],
  },
  husk: {
    name: 'Choir Husk', sub: 'Sings in a voice it stole.', hp: [38, 48], dmg: 7,
    art: 'wraith', hue: '#b18cff',
    moves: [['attack', 4], ['buff', 2], ['hex', 2], ['multi', 2]],
  },
  captain: {
    name: 'Captain of the Peal', sub: 'Elite — his ship is the tower now.', hp: [82, 95], dmg: 10,
    art: 'knight', hue: '#ff7a59', elite: true,
    moves: [['attack', 4], ['multi', 2], ['charge', 2], ['buff', 2], ['defend', 1]],
  },
  cantor: {
    name: 'The Pale Cantor', sub: 'Elite — plays the drowned like keys.', hp: [76, 88], dmg: 9,
    art: 'wisp', hue: '#e8e3ff', elite: true,
    moves: [['attack', 4], ['hex', 3], ['buff', 2], ['multi', 2]],
  },
  motherBell: {
    name: 'Mother Bell', sub: 'The Drowned Leviathan — final depth', hp: [160, 160], dmg: 12,
    art: 'boss', hue: '#f4cf72', boss: true,
    moves: [['attack', 4], ['multi', 2], ['charge', 2], ['hex', 2], ['buff', 1]],
  },
};

export const NORMAL_ENEMIES = ['acolyte', 'knight', 'chime', 'wisp', 'brute', 'husk'];
export const ELITE_ENEMIES = ['captain', 'cantor'];

// Roll one move from an enemy's weighted move table.
export function rollMove(enemy, rng) {
  const table = ENEMIES[enemy.kind].moves;
  let total = 0;
  for (const [, weight] of table) total += weight;
  let roll = rng.next() * total;
  for (const [kind, weight] of table) {
    roll -= weight;
    if (roll <= 0) return kind;
  }
  return table[0][0];
}

// The intent text shown above an enemy before it acts.
export function intentText(enemy) {
  const def = ENEMIES[enemy.kind];
  switch (enemy.intent) {
    case 'attack':
      return `⚔ ${Math.max(1, Math.round(def.dmg * (enemy.weak > 0 ? 0.75 : 1)) + (enemy.str || 0))}`;
    case 'multi':
      return `⚔ ${Math.max(1, Math.round(def.dmg * 0.6) + (enemy.str || 0))} ×3`;
    case 'defend':
      return '🛡 Block';
    case 'hex':
      return '✦ Weak';
    case 'charge':
      return '▲ Power';
    case 'buff':
      return '▲ Guard';
    default:
      return '?';
  }
}

// Inline SVG portraits, drawn in code so the game needs no image files.
// Each creature is a simple silhouette in its own hue on a 120x120 canvas.
export function enemyArt(kind, hue, big) {
  const c = hue || '#7fb7c9';
  const arts = {
    wraith: `<path d="M60 12c20 0 32 16 32 38l4 44-13-10-9 12-10-12-10 12-9-12-13 10 4-44c0-22 12-38 24-38z" fill="${c}" opacity=".88"/>
      <circle cx="48" cy="46" r="6" fill="#06121b"/><circle cx="72" cy="46" r="6" fill="#06121b"/>
      <ellipse cx="60" cy="66" rx="7" ry="10" fill="#06121b"/><path d="M38 30c6-8 14-12 22-12" stroke="#fff" stroke-width="3" fill="none" opacity=".5" stroke-linecap="round"/>`,
    knight: `<path d="M60 14c14 0 24 10 24 26l4 54H32l4-54c0-16 10-26 24-26z" fill="${c}"/>
      <path d="M38 58l-16 26M82 58l16 26" stroke="${c}" stroke-width="11" stroke-linecap="round"/>
      <path d="M44 30h32" stroke="#06121b" stroke-width="5" stroke-linecap="round"/>
      <circle cx="50" cy="44" r="4" fill="#06121b"/><circle cx="70" cy="44" r="4" fill="#06121b"/>
      <path d="M52 58h16" stroke="#06121b" stroke-width="4" stroke-linecap="round"/>
      <circle cx="60" cy="24" r="7" fill="#f4cf72"/>`,
    chime: `<path d="M60 10a8 8 0 0 1 8 8c14 4 22 16 22 32l4 22H26l4-22c0-16 8-28 22-32a8 8 0 0 1 8-8z" fill="${c}" opacity=".9"/>
      <path d="M30 74h60" stroke="#8a6414" stroke-width="4" opacity=".6"/>
      <circle cx="48" cy="44" r="4.5" fill="#06121b"/><circle cx="72" cy="44" r="4.5" fill="#06121b"/>
      <circle cx="60" cy="82" r="6" fill="#f4cf72"/>
      <path d="M40 30c4-8 10-12 18-14" stroke="#fff" stroke-width="4" fill="none" opacity=".6" stroke-linecap="round"/>`,
    wisp: `<path d="M26 58c0-24 15-40 34-40s34 16 34 40c-8 6-15-4-22 2-6 5-12-5-18 0-7 6-13-4-20 2-4 3-8 1-8-4z" fill="${c}" opacity=".9"/>
      <path d="M38 62c-4 14 4 20 0 34M54 64c-4 16 5 22 1 38M70 64c4 16-5 22-1 38M84 62c4 14-4 20 0 34" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round" opacity=".75"/>
      <circle cx="49" cy="44" r="4.5" fill="#06121b"/><circle cx="71" cy="44" r="4.5" fill="#06121b"/>
      <circle cx="60" cy="34" r="9" fill="#fff" opacity=".5"/>`,
    brute: `<path d="M24 92V58c0-22 16-38 36-38s36 16 36 38v34l-14-8-10 10-12-10-12 10-10-10z" fill="${c}"/>
      <path d="M24 58l-14 22M96 58l14 22" stroke="${c}" stroke-width="12" stroke-linecap="round"/>
      <circle cx="47" cy="52" r="5.5" fill="#06121b"/><circle cx="73" cy="52" r="5.5" fill="#06121b"/>
      <path d="M46 72h28M52 72v7M62 72v7M72 72v7" stroke="#06121b" stroke-width="4" stroke-linecap="round"/>
      <path d="M40 30l8-12 8 10 8-12 8 12" stroke="${c}" stroke-width="7" fill="none" stroke-linejoin="round"/>`,
    boss: `<path d="M60 6a7 7 0 0 1 7 7c22 5 36 26 36 52l7 30H10l7-30c0-26 14-47 36-52a7 7 0 0 1 7-7z" fill="${c}"/>
      <path d="M17 78h86M22 60h76" stroke="#8a6414" stroke-width="5" opacity=".65"/>
      <circle cx="44" cy="46" r="7" fill="#06121b"/><circle cx="76" cy="46" r="7" fill="#06121b"/>
      <circle cx="46" cy="44" r="2.4" fill="#ff5d6c"/><circle cx="78" cy="44" r="2.4" fill="#ff5d6c"/>
      <path d="M42 66c10 8 26 8 36 0M48 70l3 9 4-8M66 70l3 9 4-8" stroke="#06121b" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="60" cy="104" r="10" fill="#8a6414"/><path d="M14 96c-8 8-8 16-2 22M106 96c8 8 8 16 2 22" stroke="${c}" stroke-width="7" fill="none" stroke-linecap="round"/>`,
  };
  const size = big ? 200 : 120;
  return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" role="img" aria-label="enemy artwork">${arts[kind] || arts.wraith}</svg>`;
}

// The Bellkeeper who greets the player on the title screen.
export const keeperArt = `<svg viewBox="0 0 120 120" role="img" aria-label="The Bellkeeper">
  <path d="M60 14c13 0 22 10 22 24l3 52H35l3-52c0-14 9-24 22-24z" fill="#2a9d8f"/>
  <path d="M38 62l-14 30M82 62l16-24" stroke="#2a9d8f" stroke-width="11" stroke-linecap="round"/>
  <circle cx="60" cy="38" r="15" fill="#e8c39a"/>
  <path d="M44 34c2-12 9-18 16-18s14 6 16 18l-7-4c-6 3-12 3-18 0z" fill="#123449"/>
  <circle cx="54" cy="40" r="2.4" fill="#26313a"/><circle cx="66" cy="40" r="2.4" fill="#26313a"/>
  <path d="M54 49c4 3 8 3 12 0" stroke="#26313a" stroke-width="2.6" fill="none" stroke-linecap="round"/>
  <path d="M98 38l2-9a6 6 0 0 0-12 0l2 9-2 6h12z" fill="#f4cf72"/><circle cx="94" cy="52" r="3.4" fill="#d9a441"/>
  <path d="M44 90h32" stroke="#d9a441" stroke-width="5" stroke-linecap="round"/></svg>`;

// The great bell emblem used on the title screen and victory screen.
export const bellEmblem = `<svg class="bell" viewBox="0 0 120 120" aria-hidden="true">
  <path d="M60 8a8 8 0 0 1 8 8c24 6 38 28 38 56l8 32H6l8-32c0-28 14-50 38-56a8 8 0 0 1 8-8z" fill="#d9a441"/>
  <path d="M14 84h92M20 62h80" stroke="#8a6414" stroke-width="5" opacity=".6"/>
  <path d="M34 44c4-12 12-20 22-24" stroke="#ffe9b0" stroke-width="6" fill="none" stroke-linecap="round" opacity=".8"/>
  <circle cx="60" cy="110" r="8" fill="#8a6414"/></svg>`;
