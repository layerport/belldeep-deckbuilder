// main.js — BELLDEEP's conductor: the run state, the screen flow (title → map
// → room → reward → map … → boss → end), mouse and keyboard input, and the
// deterministic ?shot= hooks the screenshots are taken from. The combat
// rules themselves live in combat.js; the pixels live in render.js.
import { CARD_POOL, cardDef, cardFx, cardNeedsTarget, makeCard } from './cards.js';
import {
  beginTurn, checkFightEnd, dealDamageToEnemy, drawCards, endTurn,
  fightGold, playCard, startFight,
} from './combat.js';
import { ELITE_ENEMIES, ENEMIES, NORMAL_ENEMIES } from './enemies.js';
import { buildShop, EVENTS, pickEvent, rollCardChoices } from './events.js';
import { generateMap, availableRooms } from './map.js';
import { grantRandomRelic, hasRelic } from './relics.js';
import * as render from './render.js';
import { sfx, soundEnabled, toggleSound } from './audio.js';
import { makeRng, shuffleInPlace } from './util.js';

const app = document.getElementById('app');
let S = null;
let overlayMode = null; // null | 'deck' | 'draw' | 'discard' | 'exhaust' | 'upgrade' | 'remove'

function newRun(seed) {
  const rng = makeRng(seed);
  const deck = [
    ...Array(5).fill(0).map(() => makeCard('clapperStrike')),
    ...Array(4).fill(0).map(() => makeCard('bellguard')),
    makeCard('tollCall'),
  ];
  return {
    seed,
    rng,
    screen: 'map',
    runNo: rng.int(1000, 9999),
    hp: 80, maxHp: 80, gold: 75,
    deck, relics: [], candleUsed: false,
    map: generateMap(seed + 1),
    currentNode: null,
    depth: 1,
    combat: null,
    reward: null,
    shop: null,
    event: null,
    eventResult: null,
    treasure: null,
    bossFought: false,
  };
}

function enemiesForRoom(node, rng) {
  const depth = node.row + 1;
  if (node.type === 'boss') return ['motherBell'];
  if (node.type === 'elite') {
    const elite = rng.pick(ELITE_ENEMIES);
    return depth >= 5 && rng.next() < 0.5 ? [elite, rng.pick(NORMAL_ENEMIES)] : [elite];
  }
  const count = depth >= 7 ? (rng.next() < 0.4 ? 2 : 1) : depth >= 4 ? (rng.next() < 0.5 ? 2 : 1) : 1;
  const kinds = shuffleInPlace([...NORMAL_ENEMIES], rng);
  // Early depths use the softer creatures; the brute shows up deeper.
  const pool = depth < 3 ? kinds.filter((k) => k !== 'brute') : kinds;
  return pool.slice(0, count);
}

export function enterRoom(node) {
  node.done = true;
  S.currentNode = node;
  S.depth = node.row + 1;
  sfx.click();
  if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
    if (node.type === 'boss') sfx.boss();
    S.combat = startFight(S, enemiesForRoom(node, S.rng), S.rng);
    S.screen = 'combat';
  } else if (node.type === 'rest') {
    S.screen = 'rest';
  } else if (node.type === 'treasure') {
    const gold = S.rng.int(30, 55);
    const relicId = grantRandomRelic(S, S.rng);
    S.gold += gold;
    S.treasure = { gold, relicId };
    S.screen = 'treasure';
    sfx.gold();
    if (relicId) sfx.relic();
  } else if (node.type === 'shop') {
    S.shop = buildShop(S.rng);
    S.screen = 'shop';
  } else if (node.type === 'event') {
    S.event = pickEvent(S.rng);
    S.eventResult = null;
    S.screen = 'event';
  }
  renderAll();
}

function finishFight() {
  const combat = S.combat;
  const node = S.currentNode;
  const isElite = node && node.type === 'elite';
  const isBoss = node && node.type === 'boss';
  if (!combat.won) {
    S.screen = 'end';
    S.combat = null;
    renderAll();
    return;
  }
  if (isBoss) {
    S.bossFought = true;
    S.screen = 'end';
    S.combat = null;
    renderAll();
    return;
  }
  const gold = fightGold(S, isElite, isBoss, S.rng);
  S.gold += gold;
  const relicId = isElite ? grantRandomRelic(S, S.rng) : null;
  if (relicId) sfx.relic();
  S.reward = {
    gold,
    node,
    cards: rollCardChoices(S.rng, isElite ? 0.12 : 0).map((id) => makeCard(id, false)),
    relicId,
    picked: false,
  };
  S.combat = null;
  S.screen = 'reward';
  renderAll();
}

function playCardAt(cardUid, targetKind) {
  if (!S.combat || S.combat.over) return;
  const result = playCard(S, S.combat, cardUid, targetKind, S.rng);
  if (!result.ok) {
    sfx.error();
    flashHint(result.reason);
    renderAll();
    return;
  }
  for (const ev of result.events || []) {
    if (ev.type === 'damage') showFloat(ev.enemy, `-${ev.amount}`, 'dmg', ev.amount >= 20);
  }
  if (S.combat.over) {
    renderAll();
    setTimeout(() => { if (S.combat && S.combat.over) finishFight(); }, 700);
  } else {
    renderAll();
  }
}

// ---- Rendering ----

function renderAll() {
  if (!S) return;
  const depth = S.currentNode ? S.currentNode.row + 1 : 1;
  const top = S.screen === 'title' ? '' : render.topbarHtml(S, depth);
  let body = '';
  if (S.screen === 'title') body = render.titleHtml();
  else if (S.screen === 'map') body = render.mapHtml(S, S.map, S.currentNode, availableRooms(S.map, S.currentNode));
  else if (S.screen === 'combat') body = render.combatHtml(S, S.combat);
  else if (S.screen === 'reward') body = render.rewardHtml(S, S.reward);
  else if (S.screen === 'rest') body = render.restHtml(S);
  else if (S.screen === 'shop') body = render.shopHtml(S, S.shop);
  else if (S.screen === 'event') body = S.eventResult
    ? `<div class="event-screen"><h2>${S.event.title}</h2><p class="event-text">${S.eventResult}</p><button class="btn-start" id="btn-event-continue">Continue down</button></div>`
    : render.eventHtml(S, S.event);
  else if (S.screen === 'treasure') body = treasureHtml();
  else if (S.screen === 'end') body = render.endHtml(S, S.bossFought);
  app.innerHTML = top + `<div id="screen">${body}</div>` + overlayHtml();
  wireScreen();
}

function treasureHtml() {
  const t = S.treasure;
  const relic = t.relicId ? `<p class="reward-relic">✦ Inside: a relic — <b>${t.relicId}</b></p>` : '';
  return `<div class="event-screen"><div class="event-art">▣</div><h2>Treasure</h2>
    <p class="event-text">You pry the chest open. <b>${t.gold} gold</b> spills out onto the stone.</p>${relic}
    <button class="btn-start" id="btn-treasure-continue">Take it and go on</button></div>`;
}

function overlayHtml() {
  if (!overlayMode) return '';
  if (overlayMode === 'deck') return render.deckViewerHtml('Your Deck', S.deck);
  if (overlayMode === 'draw') return render.deckViewerHtml('Draw Pile', S.combat ? S.combat.drawPile : []);
  if (overlayMode === 'discard') return render.deckViewerHtml('Discard Pile', S.combat ? S.combat.discardPile : []);
  if (overlayMode === 'exhaust') return render.deckViewerHtml('Exhausted Cards', S.combat ? S.combat.exhaustPile : []);
  if (overlayMode === 'upgrade') return render.deckViewerHtml('Choose a card to upgrade', S.deck);
  if (overlayMode === 'remove') return render.deckViewerHtml('Choose a card to remove', S.deck);
  return '';
}

function flashHint(text) {
  const hint = document.querySelector('.hint');
  if (hint) {
    hint.textContent = text;
    hint.classList.add('hint-error');
    setTimeout(() => hint.classList.remove('hint-error'), 1200);
  }
}

function showFloat(enemyKind, text, kind, big) {
  const el = document.querySelector(`.enemy[data-kind="${enemyKind}"]`);
  if (!el) return;
  const floater = document.createElement('div');
  floater.className = `float-text ${kind || 'dmg'}`;
  floater.textContent = text;
  el.appendChild(floater);
  if (big) {
    app.classList.add('shake');
    setTimeout(() => app.classList.remove('shake'), 350);
  }
  setTimeout(() => floater.remove(), 950);
}

function closeOverlay() {
  overlayMode = null;
  renderAll();
}

// ---- Input ----

function wireScreen() {
  const soundBtn = document.getElementById('btn-sound');
  if (soundBtn) {
    soundBtn.textContent = sfxMutedLabel();
    soundBtn.addEventListener('click', () => {
      toggleSound();
      soundBtn.textContent = sfxMutedLabel();
    });
  }
  const deckBtn = document.getElementById('btn-deck');
  if (deckBtn) deckBtn.addEventListener('click', () => { overlayMode = 'deck'; renderAll(); });
  const closeBtn = document.getElementById('btn-close-overlay');
  if (closeBtn) closeBtn.addEventListener('click', closeOverlay);

  const startBtn = document.getElementById('btn-start');
  if (startBtn) startBtn.addEventListener('click', () => {
    sfx.boss();
    S = newRun(S ? S.seed : (Date.now() % 100000));
    S.screen = 'map';
    renderAll();
  });
  const againBtn = document.getElementById('btn-again');
  if (againBtn) againBtn.addEventListener('click', () => {
    S = newRun((Date.now() % 100000) + 7);
    S.screen = 'map';
    renderAll();
  });

  // Map nodes.
  document.querySelectorAll('.node.avail').forEach((el) => {
    el.addEventListener('click', () => {
      const node = findNode(el.dataset.node);
      if (node) enterRoom(node);
    });
  });

  // Combat: cards, enemies, end turn, piles.
  document.querySelectorAll('#hand .card').forEach((el) => {
    el.addEventListener('click', () => onCardClicked(Number(el.dataset.uid)));
  });
  document.querySelectorAll('.enemy').forEach((el) => {
    el.addEventListener('click', () => {
      if (S.combat && S.combat.selected != null) playCardAt(S.combat.selected, el.dataset.kind);
    });
  });
  const endBtn = document.getElementById('btn-end-turn');
  if (endBtn) endBtn.addEventListener('click', () => doEndTurn());
  const drawBtn = document.getElementById('btn-draw');
  if (drawBtn) drawBtn.addEventListener('click', () => { overlayMode = 'draw'; renderAll(); });
  const discBtn = document.getElementById('btn-discard');
  if (discBtn) discBtn.addEventListener('click', () => { overlayMode = 'discard'; renderAll(); });
  const exhBtn = document.getElementById('btn-exhaust');
  if (exhBtn) exhBtn.addEventListener('click', () => { overlayMode = 'exhaust'; renderAll(); });

  // Reward cards.
  document.querySelectorAll('.reward-cards .card').forEach((el) => {
    el.addEventListener('click', () => {
      if (!S.reward || S.reward.picked) return;
      S.reward.picked = true;
      S.deck.push(makeCard(el.dataset.id, false));
      sfx.draw();
      S.screen = 'map';
      renderAll();
    });
  });
  const skipBtn = document.getElementById('btn-skip-reward');
  if (skipBtn) skipBtn.addEventListener('click', () => { S.screen = 'map'; renderAll(); });

  // Rest site.
  const healBtn = document.getElementById('btn-rest-heal');
  if (healBtn) healBtn.addEventListener('click', () => {
    const amount = Math.floor(S.maxHp * 0.3);
    S.hp = Math.min(S.maxHp, S.hp + amount);
    sfx.heal();
    S.screen = 'map';
    renderAll();
  });
  const upBtn = document.getElementById('btn-rest-upgrade');
  if (upBtn) upBtn.addEventListener('click', () => { overlayMode = 'upgrade'; renderAll(); });

  // Treasure / event continue.
  const trBtn = document.getElementById('btn-treasure-continue');
  if (trBtn) trBtn.addEventListener('click', () => { S.screen = 'map'; renderAll(); });
  const evBtn = document.getElementById('btn-event-continue');
  if (evBtn) evBtn.addEventListener('click', () => { S.screen = 'map'; renderAll(); });
  document.querySelectorAll('.event-choice').forEach((el) => {
    el.addEventListener('click', () => {
      const choice = S.event.choices[Number(el.dataset.choice)];
      if (!choice) return;
      S.eventResult = choice.apply(S, S.rng);
      sfx.click();
      renderAll();
    });
  });

  // Shop.
  document.querySelectorAll('.shop-buy').forEach((el) => {
    el.addEventListener('click', () => buyFromShop(el.dataset.buy));
  });
  const leaveBtn = document.getElementById('btn-leave-shop');
  if (leaveBtn) leaveBtn.addEventListener('click', () => { S.screen = 'map'; renderAll(); });

  // Deck viewer in upgrade / remove mode: clicking a card acts on it.
  if (overlayMode === 'upgrade' || overlayMode === 'remove') {
    document.querySelectorAll('.overlay-cards .card').forEach((el) => {
      el.addEventListener('click', () => {
        const card = S.deck.find((c) => c.uid === Number(el.dataset.uid));
        if (!card) return;
        if (overlayMode === 'upgrade') {
          card.up = true;
          sfx.relic();
        } else {
          S.deck = S.deck.filter((c) => c.uid !== card.uid);
          S.shop.removal.sold = true;
          sfx.gold();
        }
        overlayMode = null;
        S.screen = 'map';
        renderAll();
      });
    });
  }
}

function sfxMutedLabel() {
  return soundEnabled() ? '🔊 Sound on' : '🔇 Sound off';
}

function findNode(id) {
  for (const row of S.map.rows) {
    const node = row.find((n) => n.id === id);
    if (node) return node;
  }
  return null;
}

function onCardClicked(uid) {
  const combat = S.combat;
  if (!combat || combat.over) return;
  const card = combat.hand.find((c) => c.uid === uid);
  if (!card) return;
  if (cardNeedsTarget(card)) {
    if (combat.selected === uid) combat.selected = null;
    else combat.selected = uid;
    renderAll();
  } else {
    playCardAt(uid, null);
  }
}

function doEndTurn() {
  if (!S.combat || S.combat.over) return;
  endTurn(S, S.combat, S.rng);
  if (S.combat.over) {
    renderAll();
    setTimeout(() => { if (S.combat && S.combat.over) finishFight(); }, 700);
  } else {
    renderAll();
  }
}

function buyFromShop(key) {
  if (!S.shop) return;
  if (key === 'relic') {
    if (S.gold < S.shop.relic.price || S.shop.relic.sold) return;
    const relicId = grantRandomRelic(S, S.rng);
    if (!relicId) { flashHint('You already own every relic.'); return; }
    S.gold -= S.shop.relic.price;
    S.shop.relic.sold = true;
    sfx.relic();
  } else if (key === 'removal') {
    if (S.gold < S.shop.removal.price || S.shop.removal.sold) return;
    S.gold -= S.shop.removal.price;
    overlayMode = 'remove';
  } else if (key.startsWith('card-')) {
    const id = key.slice(5);
    const item = S.shop.cards.find((c) => c.id === id);
    if (!item || item.sold || S.gold < item.price) return;
    S.gold -= item.price;
    item.sold = true;
    S.deck.push(item.card);
    sfx.gold();
  }
  renderAll();
}

document.addEventListener('keydown', (event) => {
  if (!S) return;
  if (event.key === 'Escape' && overlayMode) { closeOverlay(); return; }
  if (overlayMode) return;
  if (event.key === ' ' && S.screen === 'combat') {
    event.preventDefault();
    doEndTurn();
    return;
  }
  if ((event.key === 'd' || event.key === 'D') && S.screen !== 'title') {
    overlayMode = 'deck';
    renderAll();
    return;
  }
  if (S.screen === 'combat' && /^[1-9]$/.test(event.key)) {
    const card = S.combat.hand[Number(event.key) - 1];
    if (card) onCardClicked(card.uid);
  }
});

// ---- Screenshot hooks: ?shot=map|combat|reward&seed=N ----
// These build a fixed, seeded state so the screenshots are real renders of
// the game with a hand, energy, intents and the map all visible.
function applyShotHook() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return false;
  const seed = Number(params.get('seed') || 7);
  S = newRun(seed);
  if (shot === 'map') {
    S.screen = 'map';
  } else if (shot === 'combat') {
    const node = S.map.rows[0][0];
    node.done = true;
    S.currentNode = node;
    S.depth = 1;
    S.combat = startFight(S, ['acolyte', 'chime'], S.rng);
    S.screen = 'combat';
  } else if (shot === 'reward') {
    S.gold += 26;
    S.reward = {
      gold: 26, node: S.map.rows[0][0],
      cards: rollCardChoices(S.rng, 0).map((id) => makeCard(id, false)),
      relicId: null, picked: false,
    };
    S.screen = 'reward';
  } else if (shot === 'boss') {
    const node = S.map.rows[9][0];
    node.done = true;
    S.currentNode = node;
    S.depth = 10;
    S.combat = startFight(S, ['motherBell'], S.rng);
    S.screen = 'combat';
  } else {
    return false;
  }
  renderAll();
  return true;
}

// ---- Boot ----

function boot() {
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed') || (Date.now() % 100000));
  S = newRun(seed);
  S.screen = 'title';
  if (!applyShotHook()) renderAll();
  window.BELLDEEP = { getState: () => S, newRun, enterRoom };
}

boot();

