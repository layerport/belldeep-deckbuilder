// BELLDEEP combat — hands, Breath, intents, and the enemy turn.
//
// A fight is a loop: draw 5, spend 3 Breath, end the turn, and the
// enemies answer with exactly the intent they showed you. Block resets
// at the start of your turn; Weak and Vulnerable tick down at the end of
// the side that carries them; Brine (poison) bites at the start of the
// victim's turn. The Mother Bell enrages at half health.
//
// Timing: the enemy turn pauses between blows so the player can read the
// log. In fast mode (bot / screenshots) those pauses collapse to nothing.

import { CARDS_DRAWN_PER_TURN, ENERGY_PER_TURN, MAX_HAND } from "./config.js";
import { intIn, pickFrom, shuffleWith } from "./random.js";
import {
  cardCost,
  cardDef,
  cardEffects,
  cardNeedsTarget,
} from "./cards.js";
import {
  ENEMIES,
  chooseIntent,
  poolForRow,
  ELITE_POOL,
} from "./enemies.js";
import { sfx } from "./audio.js";
import {
  addFloater,
  finishNode,
  gainGold,
  gainRelic,
  heal,
  reshuffleDiscard,
  rollCardChoices,
} from "./state.js";
import {
  afterFightHeal,
  fightStartBonuses,
  firstTurnDrawBonus,
  firstTurnEnergyBonus,
  goldMultiplier,
  tryCandleSave,
} from "./relics.js";
import { ELITE_GOLD, REWARD_GOLD } from "./config.js";

export function wait(game, ms) {
  if (game.fast) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function spawnEnemy(rng, kind, row) {
  const def = ENEMIES[kind];
  const hpScale = 1 + row * 0.05;
  const hp = Math.round(intIn(rng, def.hp[0], def.hp[1]) * hpScale);
  return {
    kind,
    name: def.name,
    sub: def.sub,
    art: def.art,
    hue: def.hue,
    elite: !!def.elite,
    boss: !!def.boss,
    hp,
    maxHp: hp,
    block: 0,
    str: 0,
    weak: 0,
    vuln: 0,
    poison: 0,
    charge: 0,
    intent: null,
    lastMove: "",
    dead: false,
    baseDmg: def.dmg + Math.floor(row / 4),
    enraged: false,
  };
}

export function startCombat(game, node) {
  const row = node.row;
  let kinds;
  if (node.type === "boss") kinds = ["motherBell"];
  else if (node.type === "elite") kinds = [pickFrom(game.rng, ELITE_POOL)];
  else {
    const pool = poolForRow(row);
    kinds = [pickFrom(game.rng, pool)];
    if (row >= 4 && game.rng() < 0.35) kinds.push(pickFrom(game.rng, pool));
  }
  const combat = {
    node,
    kind: node.type,
    turn: 0,
    busy: false,
    selected: null,
    enemies: kinds.map((kind) => spawnEnemy(game.rng, kind, row)),
    drawPile: shuffleWith(game.rng, game.deck.map((card) => ({ ...card }))),
    hand: [],
    discard: [],
    exhausted: [],
    energy: ENERGY_PER_TURN,
    block: 0,
    str: 0,
    weak: 0,
    vuln: 0,
    thorns: 0,
    log: [],
  };
  game.combat = combat;
  game.screen = "combat";
  // Relic fight-start powers (Block, Resonance, Thorns) land once, here;
  // the opening Breath bonus is applied by startPlayerTurn below.
  fightStartBonuses(game, combat);
  for (const enemy of combat.enemies) chooseIntent(game.rng, enemy);
  combatLog(
    combat,
    node.type === "boss"
      ? "The Mother Bell tolls. The water itself flinches."
      : node.type === "elite"
        ? "An elite guardian bars the way down."
        : "Something stirs in the dark water…",
  );
  startPlayerTurn(game, true);
}

export function combatLog(combat, message) {
  combat.log.push(message);
  if (combat.log.length > 30) combat.log.shift();
}

export function drawCards(game, count) {
  const combat = game.combat;
  for (let i = 0; i < count; i += 1) {
    if (combat.drawPile.length === 0) {
      if (combat.discard.length === 0) break;
      reshuffleDiscard(game.rng, combat);
      combatLog(combat, "Discard pile reshuffled into the draw pile.");
    }
    if (combat.hand.length >= MAX_HAND) {
      combatLog(combat, "Hand is full — a card was lost to the tide.");
      combat.discard.push(combat.drawPile.pop());
    } else {
      combat.hand.push(combat.drawPile.pop());
    }
  }
}

export function startPlayerTurn(game, first) {
  const combat = game.combat;
  combat.turn += 1;
  game.stats.turns += 1;
  if (!first) combat.block = 0;
  combat.energy = ENERGY_PER_TURN + (first ? firstTurnEnergyBonus(game) : 0);
  drawCards(game, CARDS_DRAWN_PER_TURN + (first ? firstTurnDrawBonus(game) : 0));
  combat.selected = null;
}

// ---- damage ----

export function damageEnemy(game, enemy, amount, ignoreBlock) {
  const combat = game.combat;
  if (enemy.dead) return;
  let dmg = amount;
  if (!ignoreBlock && enemy.block > 0) {
    const absorbed = Math.min(enemy.block, dmg);
    enemy.block -= absorbed;
    dmg -= absorbed;
  }
  enemy.hp -= dmg;
  const index = combat.enemies.indexOf(enemy);
  addFloater(game, `e${index}`, dmg > 0 ? `-${dmg}` : "Blocked", dmg > 0 ? "dmg" : "info");
  if (dmg > 0) sfx.hit();
  else sfx.block();
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.hp = 0;
    enemy.dead = true;
    combatLog(combat, `${enemy.name} sinks into the deep.`);
    addFloater(game, `e${index}`, "Defeated", "info");
  } else if (enemy.boss && !enemy.enraged && enemy.hp <= enemy.maxHp / 2) {
    enemy.enraged = true;
    enemy.str += 2;
    combatLog(combat, "The Mother Bell cracks — and tolls louder. (+2 Resonance)");
    addFloater(game, `e${index}`, "ENRAGED", "info");
    sfx.bell();
  }
}

export function damagePlayer(game, amount, source) {
  const combat = game.combat;
  let dmg = amount;
  if (combat.vuln > 0) dmg = Math.floor(dmg * 1.5);
  if (combat.block > 0) {
    const absorbed = Math.min(combat.block, dmg);
    combat.block -= absorbed;
    dmg -= absorbed;
  }
  game.hp -= dmg;
  addFloater(game, "player", dmg > 0 ? `-${dmg}` : "Blocked", dmg > 0 ? "dmg" : "block");
  if (dmg > 0) sfx.hurt();
  else sfx.block();
  if (source && combat.thorns > 0 && !source.dead) {
    combatLog(combat, `Thorns reflect ${combat.thorns} damage to ${source.name}.`);
    damageEnemy(game, source, combat.thorns, true);
  }
  if (game.hp <= 0) {
    if (tryCandleSave(game)) {
      combatLog(combat, "The Drowned Candle flares — you refuse to sink!");
      addFloater(game, "player", "REVIVED", "heal");
      sfx.bell();
    } else {
      game.hp = 0;
    }
  }
}

// ---- playing cards ----

export function aliveEnemies(game) {
  if (!game.combat) return [];
  return game.combat.enemies.filter((e) => !e.dead);
}

export function clickCard(game, uid) {
  const combat = game.combat;
  if (!combat || combat.busy) return false;
  const card = combat.hand.find((c) => c.uid === uid);
  if (!card) return false;
  if (cardCost(card) > combat.energy) return "no-energy";
  const alive = combat.enemies.filter((e) => !e.dead);
  if (cardNeedsTarget(card) && alive.length > 1) {
    combat.selected = combat.selected === uid ? null : uid;
    sfx.click();
    return "targeting";
  }
  playCard(game, card, alive[0] || null);
  return true;
}

export function clickEnemy(game, index) {
  const combat = game.combat;
  if (!combat || combat.busy || combat.selected == null) return false;
  const card = combat.hand.find((c) => c.uid === combat.selected);
  const enemy = combat.enemies[index];
  if (!card || !enemy || enemy.dead) return false;
  playCard(game, card, enemy);
  return true;
}

export function playCard(game, card, target) {
  const combat = game.combat;
  const fx = cardEffects(card);
  const def = cardDef(card);
  combat.energy -= cardCost(card);
  combat.hand = combat.hand.filter((c) => c.uid !== card.uid);
  combat.selected = null;
  game.stats.cardsPlayed += 1;
  sfx.click();
  const targets = fx.aoe
    ? combat.enemies.filter((e) => !e.dead)
    : target
      ? [target]
      : [];
  if (fx.dmg) {
    const hits = fx.hits || 1;
    for (const enemy of targets) {
      for (let h = 0; h < hits; h += 1) {
        if (enemy.dead) break;
        let dmg = Math.max(0, Math.floor((fx.dmg + combat.str) * (combat.weak > 0 ? 0.75 : 1)));
        if (enemy.vuln > 0) dmg = Math.floor(dmg * 1.5);
        damageEnemy(game, enemy, dmg, false);
      }
    }
    combatLog(
      combat,
      `You play ${def.name}${targets.length === 1 ? ` on ${targets[0].name}` : ""}.`,
    );
  } else {
    combatLog(combat, `You play ${def.name}.`);
  }
  for (const enemy of targets) {
    if (enemy.dead) continue;
    if (fx.poison) enemy.poison += fx.poison;
    if (fx.weak) enemy.weak += fx.weak;
    if (fx.vuln) enemy.vuln += fx.vuln;
  }
  if (fx.block) {
    combat.block += fx.block;
    addFloater(game, "player", `+${fx.block} Block`, "block");
    sfx.block();
  }
  if (fx.str) {
    combat.str += fx.str;
    addFloater(game, "player", `+${fx.str} Resonance`, "info");
  }
  if (fx.thorns) {
    combat.thorns += fx.thorns;
    addFloater(game, "player", `+${fx.thorns} Thorns`, "info");
  }
  if (fx.energy) {
    combat.energy += fx.energy;
    addFloater(game, "player", `+${fx.energy} Breath`, "info");
  }
  if (fx.heal) {
    heal(game, fx.heal);
    addFloater(game, "player", `+${fx.heal} HP`, "heal");
  }
  if (fx.selfDmg) {
    game.hp = Math.max(1, game.hp - fx.selfDmg);
    addFloater(game, "player", `-${fx.selfDmg}`, "dmg");
  }
  if (fx.draw) drawCards(game, fx.draw);
  (fx.exhaust ? combat.exhausted : combat.discard).push(card);
  checkCombatEnd(game);
}

// ---- the enemy turn ----

export async function endTurn(game) {
  const combat = game.combat;
  if (!combat || combat.busy) return;
  combat.busy = true;
  combat.selected = null;
  combat.discard.push(...combat.hand);
  combat.hand = [];
  if (combat.weak > 0) combat.weak -= 1;
  combatLog(combat, "— Enemy turn —");
  await wait(game, 550);
  for (const enemy of combat.enemies) {
    if (enemy.dead || game.hp <= 0) continue;
    if (enemy.poison > 0) {
      combatLog(combat, `Brine eats at ${enemy.name} for ${enemy.poison}.`);
      damageEnemy(game, enemy, enemy.poison, true);
      enemy.poison = Math.max(0, enemy.poison - 1);
      await wait(game, 650);
      if (enemy.dead) continue;
    }
    enemy.block = 0;
    const intent = enemy.intent;
    if (intent) {
      const scaled = (dmg) =>
        Math.max(0, Math.floor((dmg + enemy.str) * (enemy.weak > 0 ? 0.75 : 1)));
      if (intent.type === "attack") {
        const dmg = scaled(intent.dmg);
        combatLog(combat, `${enemy.name} attacks for ${dmg}.`);
        damagePlayer(game, dmg, enemy);
      } else if (intent.type === "multi") {
        for (let h = 0; h < intent.hits && game.hp > 0 && !enemy.dead; h += 1) {
          const dmg = scaled(intent.dmg);
          combatLog(combat, `${enemy.name} strikes for ${dmg}.`);
          damagePlayer(game, dmg, enemy);
          await wait(game, 420);
        }
      } else if (intent.type === "defend") {
        enemy.block += intent.block;
        addFloater(game, `e${combat.enemies.indexOf(enemy)}`, `+${intent.block} Block`, "block");
        sfx.block();
        combatLog(combat, `${enemy.name} braces behind ${intent.block} Block.`);
      } else if (intent.type === "buff") {
        enemy.str += intent.str;
        addFloater(game, `e${combat.enemies.indexOf(enemy)}`, `+${intent.str} Resonance`, "info");
        combatLog(combat, `${enemy.name} gathers resonance (+${intent.str}).`);
      } else if (intent.type === "hex") {
        combat.weak += intent.weak;
        if (intent.vuln) combat.vuln += intent.vuln;
        addFloater(game, "player", "Hexed", "info");
        combatLog(combat, `${enemy.name} hexes you: Weak${intent.vuln ? " and Vulnerable" : ""}.`);
      } else if (intent.type === "charge") {
        enemy.charge = intent.bonus;
        addFloater(game, `e${combat.enemies.indexOf(enemy)}`, "Charging…", "info");
        sfx.bell();
        combatLog(combat, `${enemy.name} winds up a devastating blow!`);
      }
    }
    if (enemy.weak > 0) enemy.weak -= 1;
    if (enemy.vuln > 0) enemy.vuln -= 1;
    chooseIntent(game.rng, enemy);
    await wait(game, 700);
    if (checkCombatEnd(game)) return;
  }
  if (combat.vuln > 0) combat.vuln -= 1;
  if (checkCombatEnd(game)) return;
  combat.busy = false;
  startPlayerTurn(game, false);
  combatLog(combat, `— Your turn ${combat.turn} —`);
}

// ---- endings ----

export function checkCombatEnd(game) {
  const combat = game.combat;
  if (!combat) return false;
  if (game.hp <= 0) {
    gameOver(game);
    return true;
  }
  if (combat.enemies.every((e) => e.dead)) {
    combatWon(game);
    return true;
  }
  return false;
}

export function combatWon(game) {
  const combat = game.combat;
  const node = combat.node;
  game.stats.fights += 1;
  if (node.type === "elite") game.stats.elites += 1;
  afterFightHeal(game);
  if (node.type === "boss") {
    victory(game);
    return;
  }
  const table = node.type === "elite" ? ELITE_GOLD : REWARD_GOLD;
  let gold = intIn(game.rng, table.min, table.max);
  gold = Math.round(gold * goldMultiplier(game));
  gainGold(game, gold);
  sfx.gold();
  const relicId = node.type === "elite" ? gainRelic(game) : null;
  game.reward = {
    gold,
    node,
    cards: rollCardChoices(game.rng, 3, node.type === "elite" ? 0.12 : 0),
    relicId,
  };
  game.combat = null;
  game.screen = "reward";
}

export function gameOver(game) {
  game.screen = "gameover";
  game.combat = null;
  sfx.lose();
}

export function victory(game) {
  game.visited.add(game.combat.node.id);
  game.stats.depth = 10;
  game.screen = "victory";
  game.combat = null;
  sfx.win();
  sfx.bell();
}

// The reward screen's choice: take the card and move on.
export function takeRewardCard(game, uid) {
  const card = game.reward.cards.find((c) => c.uid === uid);
  if (!card) return false;
  game.deck.push(card);
  sfx.click();
  finishNode(game, game.reward.node);
  return true;
}

export function skipRewardCard(game) {
  finishNode(game, game.reward.node);
}
