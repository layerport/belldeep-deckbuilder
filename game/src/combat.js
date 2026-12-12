// combat.js — the turn-based fight engine. One fight is a small state machine:
// draw a hand of 5, spend 3 Energy playing cards, end the turn, then every
// living enemy acts on the intent it showed. Block resets each turn;
// Resonance (strength) adds to every attack; Dissonance ticks at turn start;
// Weak halves outgoing damage; Vulnerable raises incoming damage by half.
import { cardCost, cardFx, cardNeedsTarget } from './cards.js';
import { ENEMIES, rollMove } from './enemies.js';
import { shuffleInPlace } from './util.js';
import {
  afterFightHeal,
  fightStartBlock,
  fightStartResonance,
  fightStartThorns,
  firstTurnDrawBonus,
  firstTurnEnergyBonus,
  goldMultiplier,
  tryRevive,
} from './relics.js';
import { sfx } from './audio.js';

export const HAND_SIZE = 5;
export const BASE_ENERGY = 3;

export function startFight(run, enemies, rng) {
  const combat = {
    enemies: enemies.map((kind) => {
      const def = ENEMIES[kind];
      const hp = def.hp[0] === def.hp[1] ? def.hp[0] : rng.int(def.hp[0], def.hp[1]);
      return {
        kind, name: def.name, sub: def.sub, hue: def.hue, art: def.art,
        elite: Boolean(def.elite), boss: Boolean(def.boss),
        hp, maxHp: hp, block: 0, str: 0, weak: 0, vuln: 0, diss: 0,
        thorns: 0, intent: 'attack', dead: false, hitFlash: 0,
      };
    }),
    drawPile: shuffleInPlace(run.deck.map((c) => ({ ...c })), rng),
    discardPile: [],
    exhaustPile: [],
    hand: [],
    energy: BASE_ENERGY,
    maxEnergy: BASE_ENERGY,
    turn: 0,
    block: 0,
    str: 0,
    thorns: 0,
    weak: 0,
    over: false,
    won: false,
    log: [],
    selected: null,
  };
  combat.block = fightStartBlock(run);
  combat.str = fightStartResonance(run);
  combat.thorns = fightStartThorns(run);
  for (const enemy of combat.enemies) enemy.intent = rollMove(enemy, rng);
  beginTurn(run, combat, rng, true);
  return combat;
}

export function drawCards(run, combat, count, rng) {
  for (let i = 0; i < count; i++) {
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) break;
      combat.drawPile = shuffleInPlace(combat.discardPile.splice(0), rng);
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

export function beginTurn(run, combat, rng, first) {
  combat.turn += 1;
  combat.block = 0;
  combat.energy = combat.maxEnergy + (first ? firstTurnEnergyBonus(run) : 0);
  combat.weak = Math.max(0, combat.weak - 1);
  drawCards(run, combat, HAND_SIZE + (first ? firstTurnDrawBonus(run) : 0), rng);
  combat.log.push(`Turn ${combat.turn} — drew ${HAND_SIZE} cards.`);
}

// Damage after Weak and Vulnerable, rounded the way the game shows it.
export function attackDamage(base, attacker, target) {
  let dmg = base + (attacker.str || 0);
  if (attacker.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (target.vuln > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

export function dealDamageToEnemy(combat, enemy, rawDamage) {
  const blocked = Math.min(enemy.block, rawDamage);
  enemy.block -= blocked;
  const dealt = rawDamage - blocked;
  enemy.hp -= dealt;
  enemy.hitFlash = 1;
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    enemy.dead = true;
  }
  return dealt;
}

// Play one card from the hand. Returns an object describing what happened,
// or { ok: false, reason } when the card cannot be played.
export function playCard(run, combat, cardUid, targetKind, rng) {
  const index = combat.hand.findIndex((c) => c.uid === cardUid);
  if (index < 0) return { ok: false, reason: 'Card is not in hand.' };
  const card = combat.hand[index];
  const cost = cardCost(card);
  if (cost > combat.energy) return { ok: false, reason: 'Not enough Energy.' };
  const fx = cardFx(card);
  let target = null;
  if (cardNeedsTarget(card)) {
    target = combat.enemies.find((e) => e.kind === targetKind && !e.dead)
      || combat.enemies.find((e) => !e.dead);
    if (!target) return { ok: false, reason: 'No living enemy to target.' };
  }
  combat.energy -= cost;
  combat.hand.splice(index, 1);
  const events = [];
  const hurtEnemy = (enemy, base) => {
    const dealt = dealDamageToEnemy(combat, enemy, attackDamage(base, combat, enemy));
    events.push({ type: 'damage', enemy: enemy.kind, amount: dealt });
    sfx.hit(dealt);
    return dealt;
  };
  if (fx.dmg) {
    const targets = fx.aoe ? combat.enemies.filter((e) => !e.dead) : [target];
    for (let h = 0; h < (fx.hits || 1); h++) {
      for (const enemy of targets) hurtEnemy(enemy, fx.dmg);
    }
  }
  const applyTo = fx.aoe ? combat.enemies.filter((e) => !e.dead) : (target ? [target] : []);
  for (const enemy of applyTo) {
    if (fx.diss) { enemy.diss += fx.diss; events.push({ type: 'diss', enemy: enemy.kind, amount: fx.diss }); }
    if (fx.weak) { enemy.weak += fx.weak; events.push({ type: 'weak', enemy: enemy.kind, amount: fx.weak }); }
    if (fx.vuln) { enemy.vuln += fx.vuln; events.push({ type: 'vuln', enemy: enemy.kind, amount: fx.vuln }); }
  }
  if (fx.block) { combat.block += fx.block; sfx.block(); }
  if (fx.str) combat.str += fx.str;
  if (fx.thorns) combat.thorns += fx.thorns;
  if (fx.draw) drawCards(run, combat, fx.draw, rng);
  if (fx.energy) combat.energy += fx.energy;
  if (fx.heal) {
    run.hp = Math.min(run.maxHp, run.hp + fx.heal);
    events.push({ type: 'heal', amount: fx.heal });
    sfx.heal();
  }
  if (fx.selfDmg) {
    hurtPlayer(run, combat, fx.selfDmg, true);
  }
  if (fx.exhaust) combat.exhaustPile.push(card);
  else combat.discardPile.push(card);
  combat.selected = null;
  sfx.playCard();
  checkFightEnd(run, combat, rng);
  return { ok: true, events };
}

// Damage the player, honouring Block and Thorns on the attacker's side is
// handled by the caller. Returns the HP actually lost.
export function hurtPlayer(run, combat, rawDamage, ignoreBlock) {
  let dealt = rawDamage;
  if (!ignoreBlock) {
    const blocked = Math.min(combat.block, rawDamage);
    combat.block -= blocked;
    dealt = rawDamage - blocked;
  }
  run.hp -= dealt;
  if (run.hp <= 0) {
    run.hp = 0;
    if (!tryRevive(run)) {
      combat.over = true;
      combat.won = false;
      sfx.defeat();
    } else {
      combat.log.push('The Last Candle flares — you rise at half health!');
    }
  }
  return dealt;
}

// End the player's turn: discard the hand, tick Dissonance, then each living
// enemy acts on its intent and rolls a new one.
export function endTurn(run, combat, rng) {
  if (combat.over) return;
  sfx.enemyTurn();
  combat.discardPile.push(...combat.hand.splice(0));
  for (const enemy of combat.enemies) {
    if (enemy.dead) continue;
    if (enemy.diss > 0) {
      const tick = enemy.diss;
      enemy.hp -= tick;
      combat.log.push(`${enemy.name} takes ${tick} Dissonance.`);
      if (enemy.hp <= 0) { enemy.hp = 0; enemy.dead = true; }
    }
  }
  for (const enemy of combat.enemies) {
    if (enemy.dead || combat.over) continue;
    const def = ENEMIES[enemy.kind];
    enemy.weak = Math.max(0, enemy.weak - 1);
    enemy.vuln = Math.max(0, enemy.vuln - 1);
    switch (enemy.intent) {
      case 'attack': {
        const dealt = hurtPlayer(run, combat, attackDamage(def.dmg, enemy, combat), false);
        combat.log.push(`${enemy.name} strikes for ${dealt}.`);
        if (combat.thorns > 0 && dealt > 0) {
          dealDamageToEnemy(combat, enemy, combat.thorns);
          combat.log.push(`Thorns bite ${enemy.name} for ${combat.thorns}.`);
        }
        break;
      }
      case 'multi': {
        let total = 0;
        for (let h = 0; h < 3; h++) total += hurtPlayer(run, combat, attackDamage(Math.round(def.dmg * 0.6), enemy, combat), false);
        combat.log.push(`${enemy.name} hits three times for ${total}.`);
        break;
      }
      case 'defend':
        enemy.block += 8;
        combat.log.push(`${enemy.name} raises 8 Block.`);
        break;
      case 'hex':
        combat.weak += 1;
        combat.log.push(`${enemy.name} hexes you — Weak.`);
        break;
      case 'charge':
        enemy.str += 2;
        combat.log.push(`${enemy.name} gathers Resonance.`);
        break;
      case 'buff':
        enemy.block += 6;
        enemy.str += 1;
        combat.log.push(`${enemy.name} steels itself.`);
        break;
      default:
        break;
    }
    if (!enemy.dead) enemy.intent = rollMove(enemy, rng);
  }
  checkFightEnd(run, combat, rng);
  if (!combat.over) beginTurn(run, combat, rng, false);
}

export function checkFightEnd(run, combat, rng) {
  if (combat.enemies.every((e) => e.dead)) {
    combat.over = true;
    combat.won = true;
    const heal = afterFightHeal(run);
    if (heal > 0) {
      run.hp = Math.min(run.maxHp, run.hp + heal);
      combat.log.push(`Chime Charm heals ${heal} HP.`);
    }
    sfx.victory();
  }
}

// Gold for a cleared fight, before the Gilded Clapper multiplier.
export function fightGold(run, isElite, isBoss, rng) {
  const base = isBoss ? 0 : isElite ? rng.int(45, 70) : rng.int(18, 34);
  return Math.round(base * goldMultiplier(run));
}
