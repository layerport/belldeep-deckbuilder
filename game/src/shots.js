// BELLDEEP shots + autopilot.
//
// `?shot=start|map|play|end&seed=N` stages a reproducible scene from the
// real rules, for screenshots: the title, a fresh map, a mid-combat hand,
// or the victory screen after a genuinely played winning run. The same
// autopilot drives the headless play-test: it plays whole runs through
// the real actions (no shortcuts, no state surgery) and reports wins,
// losses and any run that stalls.

import { mulberry32 } from "./random.js";
import { createRun } from "./state.js";
import { cardCost, cardDef, cardEffects } from "./cards.js";
import { aliveEnemies } from "./combat.js";

// The bot's turn: play Block first when a big hit is coming, then powers,
// then attacks on the weakest living enemy, then draw/energy cards.
// Returns the number of cards played this turn.
export function botPlayTurn(game, actions) {
  const combat = game.combat;
  if (!combat) return 0;
  let played = 0;
  const incoming = Math.max(
    0,
    ...combat.enemies
      .filter((e) => !e.dead && e.intent && (e.intent.type === "attack" || e.intent.type === "multi"))
      .map((e) => (e.intent.dmg + e.str) * (e.intent.hits || 1)),
  );
  for (let guard = 0; guard < 12; guard += 1) {
    const hand = combat.hand;
    if (hand.length === 0) break;
    const affordable = hand.filter((c) => cardCost(c) <= combat.energy);
    if (affordable.length === 0) break;
    const rank = (card) => {
      const fx = cardEffects(card);
      const def = cardDef(card);
      // Big hit incoming: Block first, always.
      if (incoming >= 10 && fx.block) return 100 + fx.block;
      // Powers and card draw shape the rest of the turn, so they go early.
      if (def.type === "power") return 85;
      if (fx.draw || fx.energy) return 75;
      if (fx.dmg) return 60 + fx.dmg;
      if (fx.block) return 50 + fx.block;
      if (fx.poison || fx.weak || fx.vuln) return 30;
      return 10;
    };
    affordable.sort((a, b) => rank(b) - rank(a));
    const pick = affordable[0];
    const target = aliveEnemies(game).sort((a, b) => a.hp - b.hp)[0] || null;
    actions.card(pick.uid, target ? combat.enemies.indexOf(target) : null);
    // The card leaves the hand when the play lands; if it is still there
    // the play was refused (not enough Breath, or a target was missing).
    if (game.combat && game.combat.hand.some((c) => c.uid === pick.uid)) break;
    played += 1;
    if (!game.combat) break;
  }
  return played;
}

// One whole run, played by the bot from a fresh seed. Returns
// { outcome: "victory" | "gameover" | "stuck", turns, nodes, seed }.
// "stuck" means the bot hit a safety cap — a real bug, not a loss.
export async function playBotRun(seed, actions) {
  const game = createRun(mulberry32(seed), seed);
  game.fast = true;
  actions.beginRun(game);
  let nodes = 0;
  while (game.screen !== "victory" && game.screen !== "gameover" && nodes < 200) {
    if (game.screen === "map") {
      nodes += 1;
      const avail = game.avail.map((id) => game.map.flat().find((n) => n.id === id));
      // Hurt and cautious: rest, shop, treasure and mystery before fights.
      // Healthy and greedy: take the elite for its relic.
      const safe = avail.filter((n) => ["rest", "shop", "treasure", "event"].includes(n.type));
      const elite = avail.find((n) => n.type === "elite");
      let pick = avail[0];
      if (game.hp < game.maxHp * 0.4 && safe.length > 0) pick = safe[0];
      else if (elite && game.hp > game.maxHp * 0.6) pick = elite;
      actions.node(pick.id);
    } else if (game.screen === "combat") {
      botPlayTurn(game, actions);
      if (game.screen !== "combat") continue;
      await actions.endTurn();
      if (game.combat && game.combat.turn > 40) return { outcome: "stuck", turns: game.stats.turns, nodes, seed };
    } else if (game.screen === "reward") {
      // Take the strongest offered card; keep the deck lean past 24.
      const rarityValue = { common: 1, uncommon: 2, rare: 3 };
      const scored = game.reward.cards.map((c) => {
        const fx = cardEffects(c);
        return { card: c, score: rarityValue[cardDef(c).rarity] + (fx.dmg || 0) / 10 + (fx.block || 0) / 15 };
      });
      scored.sort((a, b) => b.score - a.score);
      const best = scored[0];
      if (best && (game.deck.length < 24 || best.score >= 3)) actions.rewardCard(best.card.uid);
      else actions.rewardSkip();
    } else if (game.screen === "shop") {
      // Spend the gold: heal when hurt, buy the best affordable card,
      // take the relic when rich — then leave.
      if (game.hp < game.maxHp * 0.7 && game.gold >= game.shop.healPrice + 20) actions.buyHeal();
      const rarityValue = { common: 1, uncommon: 2, rare: 3 };
      const offers = game.shop.cards
        .map((item, i) => ({ item, i, score: rarityValue[cardDef(item.card).rarity] }))
        .sort((a, b) => b.score - a.score);
      for (const offer of offers) {
        if (!offer.item.sold && game.gold >= offer.item.price + 20) actions.buyCard(offer.i);
      }
      if (game.shop.relic && !game.shop.relic.sold && game.gold >= game.shop.relic.price + 50) {
        actions.buyRelic();
      }
      actions.leave();
    } else if (game.screen === "rest") {
      if (game.hp < game.maxHp * 0.8) actions.restHeal();
      else actions.restUpgradeFirst();
    } else if (game.screen === "event") {
      if (game.event.kind === "treasure") {
        actions.leave();
      } else if (game.event.done) {
        actions.leave();
      } else {
        // First choice everywhere. Echo's first choice opens the
        // deck-removal modal; the bot gives up its weakest starter.
        const result = actions.event(0);
        if (result === "remove") actions.removeWeakestCard();
      }
    } else {
      return { outcome: "stuck", turns: game.stats.turns, nodes, seed };
    }
  }
  const outcome =
    game.screen === "victory" ? "victory" : game.screen === "gameover" ? "gameover" : "stuck";
  return { outcome, turns: game.stats.turns, nodes, seed };
}

// Batch play-test: `count` runs from consecutive seeds.
export async function runBotBatch(count, firstSeed, actions) {
  const results = [];
  for (let i = 0; i < count; i += 1) {
    results.push(await playBotRun(firstSeed + i, actions));
  }
  const wins = results.filter((r) => r.outcome === "victory").length;
  const losses = results.filter((r) => r.outcome === "gameover").length;
  const stuck = results.filter((r) => r.outcome === "stuck").length;
  return { total: count, wins, losses, stuck, results };
}

// Stage a screenshot scene on a fresh seeded run. The scene is always
// produced by the real rules: the map is a real generated map, the combat
// is a real fight a few cards in, and the victory screen is a run the bot
// genuinely won (the first winning seed from 7 upward; a scripted boss
// kill is never used). Returns the game left on screen.
export async function stageShot(name, actions) {
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get("seed") || 7) || 7;
  if (name === "start") {
    const game = createRun(mulberry32(seed), seed);
    game.screen = "title";
    actions.attach(game);
    return game;
  }
  if (name === "map") {
    const game = createRun(mulberry32(seed), seed);
    actions.beginRun(game);
    return game;
  }
  if (name === "play") {
    const game = createRun(mulberry32(seed), seed);
    game.fast = true;
    actions.beginRun(game);
    actions.node(game.avail[0]);
    // Play exactly one attack into the opening fight, then stop mid-turn
    // with the hand, the Breath orb and the enemy intents all on screen.
    if (game.screen === "combat") {
      const combat = game.combat;
      const strike =
        combat.hand.find((c) => cardEffects(c).dmg && cardCost(c) <= combat.energy) ||
        combat.hand.find((c) => cardCost(c) <= combat.energy);
      if (strike) {
        const target = aliveEnemies(game).sort((a, b) => a.hp - b.hp)[0] || null;
        actions.card(strike.uid, target ? combat.enemies.indexOf(target) : null);
      }
    }
    game.fast = false;
    return game;
  }
  if (name === "end") {
    // Find the first seed (from 7 upward) whose run the bot wins, and
    // leave that victory screen up. The screen is real: real stats from
    // a real played run, not a staged mock.
    for (let s = seed; s < seed + 40; s += 1) {
      const result = await playBotRun(s, actions);
      if (result.outcome === "victory") {
        // Clear any leftover toast so the victory screen photographs clean.
        const toastEl = document.getElementById("toast");
        if (toastEl) toastEl.innerHTML = "";
        return actions.currentGame();
      }
    }
    // No winning seed in range: play one more run and leave whatever its
    // end screen is, so the shot still shows a real ending.
    await playBotRun(seed, actions);
    return actions.currentGame();
  }
  const game = createRun(mulberry32(seed), seed);
  game.screen = "title";
  actions.attach(game);
  return game;
}
