// render.js — every pixel of BELLDEEP is DOM, drawn by these functions. The
// game renders into #app: a top bar (HP, gold, deck, relics, depth), a screen
// area that swaps between title, map, combat, reward, rest, shop, event and
// end screens, and a hand of cards along the bottom during fights. All
// artwork is inline SVG drawn in code; there are no image files.
import { cardCost, cardDef, cardFx, cardText } from './cards.js';
import { RELICS } from './relics.js';
import { enemyArt, intentText } from './enemies.js';
import { roomIcon, roomLabel } from './map.js';
import { escapeHtml, toRoman } from './util.js';

export const ICONS = {
  sword: '<path d="M5 19 L16 8 M14 4 l6 6 -3 1 -4-4z M4 15 l5 5 M3 21 l2-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  shield: '<path d="M12 3 l7 3 v6 c0 4.5-3 7.5-7 9 c-4-1.5-7-4.5-7-9 V6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  wave: '<path d="M2 9c3-3 6-3 9 0s6 3 9 0M2 15c3-3 6-3 9 0s6 3 9 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6L12 16.7 6.6 19.6l1.1-6L3.2 9.4l6.1-.8z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  drop: '<path d="M12 3c3.5 4.5 6 8 6 11a6 6 0 1 1-12 0c0-3 2.5-6.5 6-11z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  eye: '<path d="M2 12c3-4.5 6.5-7 10-7s7 2.5 10 7c-3 4.5-6.5 7-10 7S5 16.5 2 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="currentColor"/>',
  flame: '<path d="M12 3c1 4-4 6-4 10a4.5 4.5 0 0 0 9 0c0-2-1-3.5-2-5 0 2-1 3-2 3 .5-3 0-6-1-8z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  bell: '<path d="M12 3a2 2 0 0 1 2 2c3 1 5 4 5 8l1.5 5h-17L5 13c0-4 2-7 5-8a2 2 0 0 1 2-2zM10 21a2.2 2.2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  coin: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7v10M9.5 9.5c.6-1 4.4-1 4.4.6 0 2.4-4.8 1.2-4.8 3.6 0 1.7 3.9 1.6 4.5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  heart: '<path d="M12 20.5S4 15.5 4 9.8A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.8c0 5.7-8 10.7-8 10.7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  skull: '<path d="M12 3a8 8 0 0 1 8 8c0 3-1.6 5-4 6v3h-8v-3C5.6 16 4 14 4 11a8 8 0 0 1 8-8z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="9" cy="11" r="1.6" fill="currentColor"/><circle cx="15" cy="11" r="1.6" fill="currentColor"/>',
  rest: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  shop: '<path d="M4 9l1.2-4h13.6L20 9a3.2 3.2 0 0 1-6.4 0 3.2 3.2 0 0 1-6.4 0A3.2 3.2 0 0 1 4 9zM5.5 12.5V20h13v-7.5M9.5 20v-5h5v5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  chest: '<path d="M3 10a9 6 0 0 1 18 0v1H3zM3 11h18v8H3zM10 11h4v4h-4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  mystery: '<path d="M9.5 9.5A2.8 2.8 0 1 1 12 12.3V15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="18.6" r="1.4" fill="currentColor"/>',
  bolt: '<path d="M13 2L4.5 13.5H11L9.5 22 19 10h-6.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  up: '<path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  cards: '<rect x="6" y="4" width="12" height="17" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 8v11a2 2 0 0 0 2 2h9" fill="none" stroke="currentColor" stroke-width="2"/>',
};

export function icon(name, cls) {
  return `<svg class="${cls || ''}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ICONS.star}</svg>`;
}

export function rarityClass(rarity) {
  return `rar-${rarity}`;
}

// One card, as HTML. `opts` may mark it selected, disabled (unaffordable),
// or show its hotkey number.
export function cardHtml(card, opts) {
  const def = cardDef(card);
  const o = opts || {};
  const cost = cardCost(card);
  const classes = ['card', `type-${def.type}`, rarityClass(def.rarity)];
  if (card.up) classes.push('upgraded');
  if (o.selected) classes.push('selected');
  if (o.disabled) classes.push('disabled');
  if (o.pickable) classes.push('pickable');
  return `<div class="${classes.join(' ')}" data-uid="${card.uid}" data-id="${card.id}" role="button" tabindex="0">
    <div class="card-cost">${cost}</div>
    <div class="card-name">${escapeHtml(def.name)}${card.up ? '+' : ''}</div>
    <div class="card-art">${icon(def.art, 'card-art-icon')}</div>
    <div class="card-type">${def.type.toUpperCase()} · ${def.rarity.toUpperCase()}</div>
    <div class="card-text">${cardText(card)}</div>
    <div class="card-flavor">${escapeHtml(def.flavor)}</div>
    ${o.key != null ? `<div class="card-key">${o.key}</div>` : ''}
  </div>`;
}

// The persistent top bar: HP, gold, deck size, relics, depth and sound.
export function topbarHtml(run, depth) {
  const hpPct = Math.max(0, Math.round((run.hp / run.maxHp) * 100));
  const relics = run.relics.map((id) => {
    const r = RELICS[id];
    return `<span class="relic-chip" title="${escapeHtml(r.name)} — ${escapeHtml(r.text)}">${icon(r.art, 'relic-icon')}${escapeHtml(r.name)}</span>`;
  }).join('');
  return `<div class="topbar-inner">
    <div class="tb-title">🔔 BELLDEEP ${depth ? `<span class="tb-depth">· Depth ${toRoman(depth)}</span>` : ''}</div>
    <div class="tb-hp"><span class="tb-label">HP</span><div class="hpbar"><div class="hpfill" style="width:${hpPct}%"></div><span class="hptext">${run.hp} / ${run.maxHp}</span></div></div>
    <div class="tb-gold" title="Gold">${icon('coin', 'tb-icon')} ${run.gold}</div>
    <button class="tb-deck" id="btn-deck" title="View your deck">${icon('cards', 'tb-icon')} Deck ${run.deck.length}</button>
    <div class="tb-relics">${relics || '<span class="tb-norelic">No relics yet</span>'}</div>
    <button class="tb-sound" id="btn-sound" title="Toggle sound">🔊 Sound on</button>
  </div>`;
}

// One enemy on the battlefield: portrait, intent above it, HP bar, statuses.
export function enemyHtml(enemy) {
  const def = { name: enemy.name, sub: enemy.sub };
  const statuses = [];
  if (enemy.block > 0) statuses.push(`🛡 ${enemy.block}`);
  if (enemy.str > 0) statuses.push(`▲ Res ${enemy.str}`);
  if (enemy.weak > 0) statuses.push(`✦ Weak ${enemy.weak}`);
  if (enemy.vuln > 0) statuses.push(`💔 Vuln ${enemy.vuln}`);
  if (enemy.diss > 0) statuses.push(`☠ Diss ${enemy.diss}`);
  const hpPct = Math.max(0, Math.round((enemy.hp / enemy.maxHp) * 100));
  return `<div class="enemy ${enemy.dead ? 'dead' : ''} ${enemy.elite ? 'elite' : ''} ${enemy.boss ? 'boss' : ''} ${enemy.hitFlash ? 'hit' : ''}" data-kind="${enemy.kind}">
    ${enemy.dead ? '' : `<div class="intent" title="What this enemy will do next">${intentText(enemy)}</div>`}
    <div class="enemy-art">${enemyArt(enemy.art, enemy.hue, enemy.boss)}</div>
    <div class="enemy-name">${escapeHtml(def.name)}${enemy.elite ? ' ★' : ''}</div>
    <div class="enemy-sub">${escapeHtml(def.sub)}</div>
    <div class="enemy-hpbar"><div class="enemy-hpfill" style="width:${hpPct}%"></div><span class="enemy-hptext">${enemy.hp} / ${enemy.maxHp}</span></div>
    ${statuses.length ? `<div class="enemy-status">${statuses.join(' · ')}</div>` : ''}
  </div>`;
}

// The combat screen: enemies on top, player status + energy in the middle,
// the hand of cards along the bottom, End Turn on the right.
export function combatHtml(run, combat) {
  const playerStatuses = [];
  if (combat.block > 0) playerStatuses.push(`🛡 Block ${combat.block}`);
  if (combat.str > 0) playerStatuses.push(`▲ Resonance ${combat.str}`);
  if (combat.thorns > 0) playerStatuses.push(`🌵 Thorns ${combat.thorns}`);
  if (combat.weak > 0) playerStatuses.push(`✦ Weak ${combat.weak}`);
  const handHtml = combat.hand.map((card, i) => cardHtml(card, {
    selected: combat.selected === card.uid,
    disabled: cardCost(card) > combat.energy,
    key: i + 1,
  })).join('');
  return `<div class="combat">
    <div class="enemies">${combat.enemies.map(enemyHtml).join('')}</div>
    <div class="combat-mid">
      <div class="player-status">
        <div class="player-name">The Bellkeeper</div>
        <div class="player-stats">HP ${run.hp}/${run.maxHp} · ${playerStatuses.join(' · ') || 'No buffs'}</div>
        <div class="combat-log">${combat.log.slice(-2).map(escapeHtml).join('<br>') || 'Your turn — play a card or end the turn.'}</div>
      </div>
      <div class="energy-box" title="Energy — each card costs Energy to play">
        <div class="energy-num">${combat.energy}</div>
        <div class="energy-label">ENERGY</div>
        <div class="energy-max">/ ${combat.maxEnergy}</div>
      </div>
      <div class="piles">
        <button class="pile" id="btn-draw" title="Draw pile">Draw<br><b>${combat.drawPile.length}</b></button>
        <button class="pile" id="btn-discard" title="Discard pile">Discard<br><b>${combat.discardPile.length}</b></button>
        <button class="pile" id="btn-exhaust" title="Exhausted cards">Exhaust<br><b>${combat.exhaustPile.length}</b></button>
      </div>
      <button class="end-turn" id="btn-end-turn">End Turn ⏎</button>
    </div>
    <div class="hand" id="hand">${handHtml || '<div class="hand-empty">No cards in hand.</div>'}</div>
    <div class="hint">Click a card, then click an enemy — or press 1–9 to play. Space ends the turn.</div>
  </div>`;
}

// A floating damage number that rises and fades over an enemy.
export function floatTextHtml(amount, kind) {
  return `<div class="float-text ${kind || 'dmg'}">${amount}</div>`;
}

// The room map: 10 rows of nodes, the road ahead drawn as a descending
// tower. Available rooms glow; visited rooms are marked done.
export function mapHtml(run, map, currentNode, available) {
  const rowsHtml = map.rows.map((row) => {
    const nodes = row.map((node) => {
      const isAvail = available.some((a) => a.id === node.id);
      const isCurrent = currentNode && currentNode.id === node.id;
      const cls = ['node', `node-${node.type}`];
      if (node.done) cls.push('done');
      if (isAvail) cls.push('avail');
      if (isCurrent) cls.push('current');
      return `<button class="${cls.join(' ')}" data-node="${node.id}" ${isAvail ? '' : 'disabled'} title="${roomLabel(node.type)} — Depth ${toRoman(node.row + 1)}">
        <span class="node-icon">${roomIcon(node.type)}</span>
        <span class="node-label">${roomLabel(node.type)}</span>
      </button>`;
    }).join('');
    return `<div class="map-row" data-row="${row[0].row}">${nodes}</div>`;
  }).join('');
  return `<div class="map-screen">
    <h2>Choose your descent</h2>
    <p class="map-sub">Ring down through the tower. Ten depths to Mother Bell — pick your next room.</p>
    <div class="map">${rowsHtml}</div>
  </div>`;
}

// The post-fight reward: gold, a relic if one was won, and three cards to
// choose one from (or skip).
export function rewardHtml(run, reward) {
  const cards = reward.cards.map((card) => cardHtml(card, { pickable: true })).join('');
  return `<div class="reward-screen">
    <h2>⚔ Victory — the room falls silent</h2>
    <p class="reward-gold">You gather <b>${reward.gold} gold</b> from the fallen.</p>
    ${reward.relicId ? `<p class="reward-relic">✦ You found a relic: <b>${escapeHtml(RELIC_NAME(reward.relicId))}</b> — ${escapeHtml(RELIC_TEXT(reward.relicId))}</p>` : ''}
    <h3>Choose a card for your deck</h3>
    <div class="reward-cards">${cards}</div>
    <button class="btn-skip" id="btn-skip-reward">Skip — keep my deck as it is</button>
  </div>`;
}

function RELIC_NAME(id) { return RELICS[id].name; }
function RELIC_TEXT(id) { return RELICS[id].text; }

// The rest site: heal a third of max HP, or upgrade one card.
export function restHtml(run) {
  return `<div class="rest-screen">
    <h2>☾ A quiet landing</h2>
    <p class="rest-sub">A candle burns behind thick glass. The tower lets you breathe — once.</p>
    <div class="rest-choices">
      <button class="rest-btn" id="btn-rest-heal">🛏 Rest<br><span>Heal ${Math.floor(run.maxHp * 0.3)} HP</span></button>
      <button class="rest-btn" id="btn-rest-upgrade">⬆ Forge a card<br><span>Upgrade one card in your deck</span></button>
    </div>
  </div>`;
}

// The shop: three cards, one relic and a card-removal service, all priced.
export function shopHtml(run, shop) {
  const cardItems = shop.cards.map((item) => `<div class="shop-item">
      ${cardHtml(item.card, {})}
      <button class="shop-buy" data-buy="card-${item.id}" ${item.sold || run.gold < item.price ? 'disabled' : ''}>${item.sold ? 'Sold' : `Buy — ${item.price} gold`}</button>
    </div>`).join('');
  return `<div class="shop-screen">
    <h2>$ The Bellmonger's Stall</h2>
    <p class="shop-sub">"Everything here once belonged to someone who rang too deep." — Your gold: <b>${run.gold}</b></p>
    <div class="shop-cards">${cardItems}</div>
    <div class="shop-extras">
      <button class="shop-buy" data-buy="relic" ${shop.relic.sold || run.gold < shop.relic.price ? 'disabled' : ''}>${shop.relic.sold ? 'Relic sold' : `Buy a random relic — ${shop.relic.price} gold`}</button>
      <button class="shop-buy" data-buy="removal" ${shop.removal.sold || run.gold < shop.removal.price ? 'disabled' : ''}>${shop.removal.sold ? 'Card removed' : `Remove a card from your deck — ${shop.removal.price} gold`}</button>
      <button class="btn-leave" id="btn-leave-shop">Leave the stall</button>
    </div>
  </div>`;
}

// A mystery event: title, art, story text and its choices.
export function eventHtml(run, event) {
  const choices = event.choices.map((choice, i) => {
    const blocked = choice.can && !choice.can(run);
    return `<button class="event-choice" data-choice="${i}" ${blocked ? 'disabled' : ''}>
      <b>${escapeHtml(choice.label)}</b><span>${escapeHtml(choice.sub)}</span>
    </button>`;
  }).join('');
  return `<div class="event-screen">
    <div class="event-art">${event.art}</div>
    <h2>${escapeHtml(event.title)}</h2>
    <p class="event-text">${escapeHtml(event.text)}</p>
    <div class="event-choices">${choices}</div>
  </div>`;
}

// Title screen and run-end screens.
export function titleHtml() {
  return `<div class="title-screen">
    <div class="title-bell">${'<svg class="bell-big" viewBox="0 0 120 120" aria-hidden="true"><path d="M60 8a8 8 0 0 1 8 8c24 6 38 28 38 56l8 32H6l8-32c0-28 14-50 38-56a8 8 0 0 1 8-8z" fill="#d9a441"/><path d="M14 84h92M20 62h80" stroke="#8a6414" stroke-width="5" opacity=".6"/><path d="M34 44c4-12 12-20 22-24" stroke="#ffe9b0" stroke-width="6" fill="none" stroke-linecap="round" opacity=".8"/><circle cx="60" cy="110" r="8" fill="#8a6414"/></svg>'}</div>
    <h1>BELLDEEP</h1>
    <p class="title-tag">A roguelike deckbuilder — ring down ten depths to Mother Bell.</p>
    <p class="title-how">Draw 5 cards a turn · 3 Energy · 27 cards · 9 relics · one boss at the bottom.</p>
    <button class="btn-start" id="btn-start">🔔 Begin the Descent</button>
    <p class="title-keys">Mouse to play cards · keys 1–9 play · Space ends the turn · D views your deck</p>
  </div>`;
}

export function endHtml(run, won) {
  return `<div class="end-screen ${won ? 'won' : 'lost'}">
    <h1>${won ? '🔔 The Bell Falls Silent' : '💀 The Deep Keeps You'}</h1>
    <p>${won
      ? 'Mother Bell is still. The tower exhales for the first time in a hundred years — and you walk back up into the light.'
      : 'Your bell goes quiet halfway down. The tower keeps ringing without you.'}</p>
    <p class="end-stats">You reached Depth ${toRoman(run.depth)} · ${run.deck.length} cards · ${run.relics.length} relics · ${run.gold} gold left</p>
    <button class="btn-start" id="btn-again">Ring Again — New Run</button>
  </div>`;
}

// The deck viewer overlay: every card in the deck, or a named pile.
export function deckViewerHtml(title, cards) {
  const body = cards.length
    ? cards.map((card) => cardHtml(card, {})).join('')
    : '<p class="empty-note">This pile is empty.</p>';
  return `<div class="overlay">
    <div class="overlay-panel">
      <div class="overlay-head"><h2>${escapeHtml(title)}</h2><button class="btn-close" id="btn-close-overlay">✕ Close</button></div>
      <div class="overlay-cards">${body}</div>
    </div>
  </div>`;
}
