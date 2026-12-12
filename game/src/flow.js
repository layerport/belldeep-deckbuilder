// BELLDEEP flow — what happens when the Bellkeeper steps on a node.
//
// Fights and elites open combat (see combat.js). Everything else opens
// its own screen: the Sunken Market, a dry alcove to rest in, a treasure
// strongbox, or one of four mystery events. Each screen resolves by
// calling finishNode, which opens the next row of the map.

import { intIn, pickFrom } from "./random.js";
import { cardDef } from "./cards.js";
import { RELICS } from "./relics.js";
import { SHOP, REST_HEAL_FRACTION } from "./config.js";
import { startCombat } from "./combat.js";
import {
  finishNode,
  gainGold,
  gainRelic,
  heal,
  nodeById,
  rollCardChoices as rollChoices,
} from "./state.js";
import { sfx } from "./audio.js";

export function enterNode(game, id) {
  if (!game.avail.includes(id)) return false;
  const node = nodeById(game, id);
  if (!node) return false;
  game.lastNode = node;
  sfx.click();
  if (node.type === "fight" || node.type === "elite" || node.type === "boss") {
    startCombat(game, node);
    return true;
  }
  if (node.type === "shop") {
    const priceFor = (card) => {
      const table = SHOP.priceByRarity[cardDef(card).rarity];
      return intIn(game.rng, table.min, table.max);
    };
    game.shop = {
      node,
      cards: rollChoices(game.rng, 3, 0.05).map((card) => ({
        card,
        price: priceFor(card),
        sold: false,
      })),
      removePrice: SHOP.removePrice,
      removed: false,
      healPrice: SHOP.healPrice,
      healed: false,
      relic: Object.keys(RELICS).some((r) => !game.relics.includes(r))
        ? { price: SHOP.relicPrice, sold: false }
        : null,
    };
    game.screen = "shop";
    return true;
  }
  if (node.type === "rest") {
    game.screen = "rest";
    return true;
  }
  if (node.type === "treasure") {
    const relicId = gainRelic(game);
    const gold = intIn(game.rng, 30, 55);
    gainGold(game, gold);
    sfx.gold();
    game.event = { node, kind: "treasure", relicId, gold };
    game.screen = "event";
    return true;
  }
  game.event = {
    node,
    kind: pickFrom(game.rng, ["shrine", "wreck", "echo", "gambler"]),
    done: null,
  };
  game.screen = "event";
  return true;
}

// ---- shop ----

export function buyShopCard(game, index) {
  const item = game.shop.cards[index];
  if (!item || item.sold || game.gold < item.price) return false;
  game.gold -= item.price;
  item.sold = true;
  game.deck.push(item.card);
  sfx.gold();
  return true;
}

export function buyShopHeal(game) {
  const shop = game.shop;
  if (shop.healed || game.gold < shop.healPrice || game.hp >= game.maxHp) return false;
  game.gold -= shop.healPrice;
  shop.healed = true;
  heal(game, SHOP.healAmount);
  sfx.gold();
  return true;
}

export function buyShopRelic(game) {
  const shop = game.shop;
  if (!shop.relic || shop.relic.sold || game.gold < shop.relic.price) return false;
  game.gold -= shop.relic.price;
  shop.relic.sold = true;
  const id = gainRelic(game);
  sfx.bell();
  return id;
}

// ---- rest ----

export function restHealAmount(game) {
  return Math.round(game.maxHp * REST_HEAL_FRACTION);
}

export function restHeal(game) {
  if (game.hp >= game.maxHp) return false;
  heal(game, restHealAmount(game));
  finishNode(game, game.lastNode);
  return true;
}

// ---- events ----

export const EVENTS = {
  shrine: {
    title: "The Coin Shrine",
    body: "A shrine of barnacled coins, left by divers who never came back up. The offerings glint. Something in the dark is counting them.",
    choices: [
      ["Pry the coins loose", "Gain 35–60 gold, lose 8 HP"],
      ["Pray instead", "Heal 18 HP"],
    ],
  },
  wreck: {
    title: "The Captain's Wreck",
    body: "A ship's cabin, miraculously dry inside its bubble of trapped air. A chest sits open; beside it, a jar of something pickled in 1897.",
    choices: [
      ["Open the chest", "Add a random card (often a good one) to your deck"],
      ["Eat the pickles", "Gain 6 max HP"],
    ],
  },
  echo: {
    title: "The Listening Echo",
    body: "Your own voice comes back from the deep, a half-second late, saying things you haven't said yet. It offers a trade: a memory for silence.",
    choices: [
      ["Give it a memory", "Remove one card from your deck"],
      ["Sing back at it", "Gain 20–40 gold"],
    ],
  },
  gambler: {
    title: "The Gambling Crab",
    body: "A crab the size of a dinner plate shuffles a doubloon between its claws. Heads, it pays double. Tails, it keeps your stake. It has clearly done this before.",
    choices: [
      ["Bet 40 gold", "55% chance to win 70 gold"],
      ["Decline politely", "Heal 10 HP (crab soup, shared)"],
    ],
  },
};

// Resolve an event choice. Returns a message for the event screen, or
// the string "remove" when the choice opens the deck-removal modal.
export function eventChoice(game, choice) {
  const ev = game.event;
  if (!ev || ev.done) return null;
  let msg = "";
  if (ev.kind === "shrine") {
    if (choice === 0) {
      const gold = intIn(game.rng, 35, 60);
      gainGold(game, gold);
      game.hp = Math.max(1, game.hp - 8);
      msg = `You pry ${gold} gold from the shrine. The water bites back: −8 HP.`;
    } else {
      heal(game, 18);
      msg = "You kneel and breathe with the tide. +18 HP.";
    }
  } else if (ev.kind === "wreck") {
    if (choice === 0) {
      const card = pickFrom(game.rng, rollChoices(game.rng, 1, 0.25));
      game.deck.push(card);
      msg = `Inside the captain's chest: ${cardDef(card).name} joins your deck.`;
    } else {
      game.maxHp += 6;
      heal(game, 6);
      msg = "You eat something pickled and ancient. +6 max HP.";
    }
  } else if (ev.kind === "echo") {
    if (choice === 0) return "remove";
    const gold = intIn(game.rng, 20, 40);
    gainGold(game, gold);
    msg = `You sing back. Coins surface from nowhere: +${gold} gold.`;
  } else if (ev.kind === "gambler") {
    if (choice === 0) {
      if (game.rng() < 0.55) {
        gainGold(game, 70);
        msg = "The crab flips a doubloon. Heads! +70 gold.";
        sfx.gold();
      } else {
        game.gold = Math.max(0, game.gold - 40);
        msg = "Tails. The crab keeps your 40 gold and clicks smugly.";
      }
    } else {
      heal(game, 10);
      msg = "You decline, politely. The crab shrugs and shares its soup. +10 HP.";
    }
  }
  ev.done = msg;
  return msg;
}
