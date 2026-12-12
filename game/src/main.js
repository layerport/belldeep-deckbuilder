// BELLDEEP — boot and wiring.
//
// main.js owns the one live `game` object and the `BELLDEEP` action table
// the page's buttons call. Every action mutates the game through the
// combat / flow modules, then re-renders. It also exposes the autopilot
// (`window.__belldeep`) the headless play-test drives — the same actions
// the player clicks, so a bot run proves the real game works.

import { mulberry32, randomStream } from "./random.js";
import { createRun } from "./state.js";
import { cardDef } from "./cards.js";
import { RELICS } from "./relics.js";
import { ensureAudio, sfx, toggleMuted } from "./audio.js";
import { createInput } from "./input.js";
import { renderScreen, deckModalHTML, pileModalHTML } from "./render.js";
import {
  clickCard,
  clickEnemy,
  endTurn,
  skipRewardCard,
  takeRewardCard,
} from "./combat.js";
import {
  buyShopCard,
  buyShopHeal,
  buyShopRelic,
  enterNode,
  eventChoice,
  restHeal,
} from "./flow.js";
import { finishNode } from "./state.js";
import { runBotBatch, stageShot } from "./shots.js";

const $ = (id) => document.getElementById(id);

let game = null;
let modalAction = null;

function render() {
  if (game) renderScreen(game);
}

function toast(message) {
  const el = $("toast");
  el.innerHTML = `<div class="toast">${message}</div>`;
  clearTimeout(game && game.toastTimer);
  if (game) {
    game.toastTimer = setTimeout(() => {
      el.innerHTML = "";
    }, 2600);
  }
}

function openDeckModal(mode, after) {
  modalAction = { mode, cb: after || null };
  $("modal").innerHTML = deckModalHTML(game, mode);
}

function openPileModal(which) {
  $("modal").innerHTML = pileModalHTML(game, which);
}

function closeModal() {
  $("modal").innerHTML = "";
  modalAction = null;
}

// ---- the action table: everything a button or a key can do ----

const actions = {
  attach(next) {
    game = next;
    closeModal();
    render();
  },
  // Start a pre-built (seeded) run on the map — the bot and the shot
  // stager use this instead of start(), which rolls a fresh random run.
  beginRun(next) {
    game = next;
    game.screen = "map";
    closeModal();
    render();
  },
  currentGame() {
    return game;
  },
  start() {
    ensureAudio();
    sfx.bell();
    const rng = randomStream();
    game = createRun(rng, (rng() * 1e9) | 0);
    game.screen = "map";
    render();
    toast("Depth 1 — choose your way down.");
  },
  node(id) {
    if (!game) return;
    enterNode(game, id);
    render();
  },
  card(uid, targetIndex) {
    if (!game || !game.combat) return;
    const result = clickCard(game, uid);
    if (result === "no-energy") {
      toast("Not enough Breath for that card.");
    } else if (result === "targeting" && targetIndex != null) {
      clickEnemy(game, targetIndex);
    }
    render();
  },
  enemy(index) {
    if (!game) return;
    clickEnemy(game, index);
    render();
  },
  async endTurn() {
    if (!game) return;
    await endTurn(game);
    render();
  },
  deck() {
    if (!game) return;
    openDeckModal("view");
  },
  pile(which) {
    if (!game) return;
    openPileModal(which);
  },
  closeModal() {
    closeModal();
  },
  modalOpen() {
    return modalAction != null || $("modal").innerHTML !== "";
  },
  mute() {
    const muted = toggleMuted();
    render();
    toast(muted ? "Sound off." : "Sound on.");
  },
  render() {
    render();
  },
  modalPick(uid) {
    if (!modalAction) return;
    const card = game.deck.find((c) => c.uid === uid);
    if (!card) return;
    const { mode, cb } = modalAction;
    closeModal();
    if (mode === "remove") {
      game.deck = game.deck.filter((c) => c.uid !== uid);
      toast(`${cardDef(card).name} removed from your deck.`);
    } else if (mode === "upgrade") {
      card.up = true;
      sfx.gold();
      toast(`${cardDef(card).name} upgraded!`);
    }
    if (cb) cb();
    else render();
  },
  rewardCard(uid) {
    if (!game || !game.reward) return;
    takeRewardCard(game, uid);
    render();
  },
  rewardSkip() {
    if (!game || !game.reward) return;
    toast("You travel lighter. The deck stays lean.");
    skipRewardCard(game);
    render();
  },
  buyCard(index) {
    if (!game || !game.shop) return;
    if (buyShopCard(game, index)) {
      toast("Card added to your deck.");
      render();
    }
  },
  buyHeal() {
    if (!game || !game.shop) return;
    if (buyShopHeal(game)) {
      toast(`Soup consumed. HP ${game.hp}/${game.maxHp}.`);
      render();
    }
  },
  buyRemove() {
    if (!game || !game.shop) return;
    const shop = game.shop;
    if (shop.removed || game.gold < shop.removePrice) return;
    openDeckModal("remove", () => {
      shop.removed = true;
      game.gold -= shop.removePrice;
      render();
    });
  },
  buyRelic() {
    if (!game || !game.shop) return;
    const id = buyShopRelic(game);
    if (id) {
      toast(`Relic gained: ${RELICS[id].name} — ${RELICS[id].text}`);
      render();
    }
  },
  leave() {
    if (!game || !game.lastNode) return;
    finishNode(game, game.lastNode);
    render();
  },
  restHeal() {
    if (!game) return;
    if (restHeal(game)) render();
  },
  restUpgrade() {
    if (!game) return;
    openDeckModal("upgrade", () => finishNode(game, game.lastNode));
  },
  restUpgradeFirst() {
    if (!game) return;
    const pick = game.deck.find((c) => !c.up);
    if (!pick) {
      finishNode(game, game.lastNode);
      render();
      return;
    }
    openDeckModal("upgrade", () => finishNode(game, game.lastNode));
    actions.modalPick(pick.uid);
  },
  event(choice) {
    if (!game || !game.event) return null;
    const result = eventChoice(game, choice);
    if (result === "remove") {
      // The echo takes a memory: open the removal modal; choosing a card
      // completes the event.
      openDeckModal("remove", () => {
        game.event.done = "The echo takes a memory. Your deck feels lighter.";
        render();
      });
    }
    render();
    return result;
  },
  removeWeakestCard() {
    if (!game || !modalAction) return;
    const order = { starter: 0, common: 1, uncommon: 2, rare: 3 };
    const weakest = game.deck
      .slice()
      .sort((a, b) => order[cardDef(a).rarity] - order[cardDef(b).rarity])[0];
    if (weakest) actions.modalPick(weakest.uid);
  },
};

// ---- boot ----

window.BELLDEEP = actions;

createInput(
  // The input layer reads the live game through this proxy, so the bot
  // swapping in a fresh run never leaves the keys pointing at a stale one.
  new Proxy(
    {},
    {
      get(_target, prop) {
        return game ? game[prop] : undefined;
      },
    },
  ),
  actions,
);

// A staged screenshot scene (?shot=...) or the plain title screen.
const params = new URLSearchParams(window.location.search);
const shot = params.get("shot");
if (shot) {
  await stageShot(shot, actions);
  render();
} else {
  game = createRun(randomStream(), (Math.random() * 1e9) | 0);
  game.screen = "title";
  render();
}

// Headless hooks: the play-test drives the same actions the player uses.
// __belldeepReady tells the screenshot driver the scene is fully staged.
window.__belldeepReady = true;
window.__belldeep = {
  actions,
  game: () => game,
  runBotBatch: (count, firstSeed) => runBotBatch(count, firstSeed, actions),
  screen: () => (game ? game.screen : null),
  state: () => {
    if (!game) return null;
    return {
      screen: game.screen,
      hp: game.hp,
      maxHp: game.maxHp,
      gold: game.gold,
      depth: game.stats.depth,
      deckSize: game.deck.length,
      relics: game.relics.slice(),
      combat: game.combat
        ? {
            turn: game.combat.turn,
            energy: game.combat.energy,
            hand: game.combat.hand.length,
            enemies: game.combat.enemies.map((e) => ({ name: e.name, hp: e.hp, dead: e.dead })),
          }
        : null,
    };
  },
};
