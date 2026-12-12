// map.js — the descent map: 10 rows of rooms the player climbs down through.
// Row 0 is the first fight; row 9 is Mother Bell. Each room links to 1–3
// rooms in the next row, so every run draws a different road. Room types:
// combat, elite, rest (heal or upgrade), treasure (gold + relic), shop and
// event. The row before the boss is always a breather (rest or shop).
import { makeRng } from './util.js';

export const MAP_ROWS = 10;

const ROOM_ICONS = {
  combat: '⚔',
  elite: '💀',
  rest: '☾',
  treasure: '▣',
  shop: '$',
  event: '?',
  boss: '🔔',
};

export function roomIcon(type) {
  return ROOM_ICONS[type] || '•';
}

export function roomLabel(type) {
  switch (type) {
    case 'combat': return 'Fight';
    case 'elite': return 'Elite';
    case 'rest': return 'Rest';
    case 'treasure': return 'Treasure';
    case 'shop': return 'Shop';
    case 'event': return 'Mystery';
    case 'boss': return 'Mother Bell';
    default: return type;
  }
}

function pickRoomType(rng, row) {
  if (row === 0) return 'combat';
  const roll = rng.next();
  if (row >= 2 && roll < 0.1) return 'elite';
  if (roll < 0.16) return 'rest';
  if (roll < 0.26) return 'treasure';
  if (roll < 0.36) return 'shop';
  if (roll < 0.48) return 'event';
  return 'combat';
}

export function generateMap(seed) {
  const rng = makeRng(seed);
  const rows = [];
  for (let r = 0; r < MAP_ROWS; r++) {
    const isBossRow = r === MAP_ROWS - 1;
    const count = isBossRow ? 1 : rng.int(3, 4);
    const row = [];
    for (let i = 0; i < count; i++) {
      let type;
      if (isBossRow) type = 'boss';
      else if (r === MAP_ROWS - 2) type = rng.pick(['rest', 'rest', 'shop']);
      else type = pickRoomType(rng, r);
      row.push({ id: `r${r}n${i}`, row: r, col: i, type, next: [], done: false });
    }
    rows.push(row);
  }
  // Link each room to the next row: every room gets at least one exit, and
  // every room in the next row is reachable from at least one room above.
  for (let r = 0; r < MAP_ROWS - 1; r++) {
    const cur = rows[r];
    const nxt = rows[r + 1];
    for (const node of cur) {
      const span = nxt.length === 1 ? [0] : [0, 1];
      const start = rng.int(0, Math.max(0, nxt.length - 2));
      const targets = span.map((off) => Math.min(nxt.length - 1, start + off));
      node.next = [...new Set(targets)];
    }
    for (let i = 0; i < nxt.length; i++) {
      if (!cur.some((node) => node.next.includes(i))) {
        const nearest = cur.reduce((best, node) =>
          Math.abs(node.col - i) < Math.abs(best.col - i) ? node : best, cur[0]);
        nearest.next.push(i);
        nearest.next.sort((a, b) => a - b);
      }
    }
  }
  return { rows, seed };
}

// Rooms the player may enter right now: the first row at the start of the
// run, otherwise the exits of the room just cleared.
export function availableRooms(map, currentNode) {
  if (!currentNode) return map.rows[0];
  return currentNode.next.map((col) => map.rows[currentNode.row + 1][col]);
}

// Depth number for a room (1-based, for the "Depth III" display).
export function depthOf(node) {
  return node.row + 1;
}
