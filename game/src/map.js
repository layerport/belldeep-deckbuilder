// BELLDEEP map — ten depths of rooms, drawn fresh every run.
//
// Each depth is a row of 3–4 nodes; the row above connects down to one or
// two nearby nodes in the row below, so every node is reachable and every
// route is a real choice. Depth 10 holds a single node: the Mother Bell.
// The row before her is always rest or shop — a last breath before the end.
// Row 0 is always fights: the dive starts in the water, not in a shop.

import { DEPTHS } from "./config.js";
import { intIn, pickFrom } from "./random.js";

export const NODE_META = {
  fight: { label: "Fight", art: "sword" },
  elite: { label: "Elite", art: "skull" },
  rest: { label: "Rest", art: "rest" },
  shop: { label: "Shop", art: "shop" },
  event: { label: "Mystery", art: "mystery" },
  treasure: { label: "Treasure", art: "chest" },
  boss: { label: "Mother Bell", art: "bell" },
};

function rollNodeType(rng, row) {
  if (row === DEPTHS - 2) return pickFrom(rng, ["rest", "rest", "shop"]);
  const roll = rng();
  if (row >= 3 && roll < 0.16) return "elite";
  if (row >= 4 && roll < 0.3) return "rest";
  if (row >= 2 && roll < 0.42) return "shop";
  if (roll < 0.52) return "event";
  if (row >= 2 && roll < 0.58) return "treasure";
  return "fight";
}

export function genMap(rng) {
  const rows = [];
  for (let row = 0; row < DEPTHS; row += 1) {
    const isBoss = row === DEPTHS - 1;
    const count = isBoss ? 1 : intIn(rng, 3, 4);
    const nodes = [];
    for (let i = 0; i < count; i += 1) {
      nodes.push({ id: `${row}-${i}`, row, idx: i, type: "fight", next: [] });
    }
    rows.push(nodes);
  }

  for (let row = 1; row < DEPTHS - 1; row += 1) {
    for (const node of rows[row]) node.type = rollNodeType(rng, row);
  }
  rows[DEPTHS - 1][0].type = "boss";

  // A run without a shop or a rest in the middle would be cruel: force one.
  const flat = rows.flat();
  if (!flat.some((n) => n.type === "shop")) rows[4][0].type = "shop";
  if (!flat.some((n) => n.type === "rest")) rows[5][rows[5].length - 1].type = "rest";

  // Connections: each node reaches 1–2 nearby nodes in the next row.
  for (let row = 0; row < DEPTHS - 1; row += 1) {
    const current = rows[row];
    const next = rows[row + 1];
    for (let i = 0; i < current.length; i += 1) {
      const node = current[i];
      const center =
        next.length === 1
          ? 0
          : Math.round((i * (next.length - 1)) / Math.max(1, current.length - 1));
      const targets = new Set([Math.min(next.length - 1, Math.max(0, center))]);
      if (next.length > 1 && rng() < 0.55) {
        const alt = center + (rng() < 0.5 ? -1 : 1);
        if (alt >= 0 && alt < next.length) targets.add(alt);
      }
      node.next = [...targets].map((j) => next[j].id);
    }
    // Every node in the next row must be reachable from somewhere above.
    for (let j = 0; j < next.length; j += 1) {
      if (!current.some((n) => n.next.includes(next[j].id))) {
        const src =
          current[
            Math.min(current.length - 1, Math.round((j * (current.length - 1)) / Math.max(1, next.length - 1)))
          ];
        src.next.push(next[j].id);
      }
    }
  }
  return rows;
}
