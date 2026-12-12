// BELLDEEP render — every screen as HTML strings.
//
// The game is DOM, not canvas: cards are buttons, the map is positioned
// nodes over an SVG of connecting lines, and combat is a grid of fighter
// panels above the hand. Rendering is a pure function of `game`: each
// action ends by re-rendering the whole screen, so the page can never
// drift out of sync with the state. All art is inline SVG — no files,
// no network.

import { cardCost, cardDef, cardRulesText } from "./cards.js";
import { intentLine } from "./enemies.js";
import { RELICS } from "./relics.js";
import { NODE_META } from "./map.js";
import { restHealAmount, EVENTS } from "./flow.js";
import { isMuted } from "./audio.js";

export function esc(text) {
  return String(text).replace(/[&<>"]/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
  })[c]);
}

// ---- icons ----

export const ICONS = {
  sword: '<path d="M6 18 L15 9 M13 4 l6 6 -2.5 1.5 -5-5z M4 14 l5 5 M3 21 l2.5-2.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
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
  anchor: '<circle cx="12" cy="5" r="2.4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7.5V21M5 13H2.5a9.5 9.5 0 0 0 19 0H19M5 13l-1.8-3M5 13l3.2-.6M19 13l1.8-3M19 13l-3.2-.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  bolt: '<path d="M13 2L4.5 13.5H11L9.5 22 19 10h-6.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  up: '<path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  cards: '<rect x="6" y="4" width="12" height="17" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 8v11a2 2 0 0 0 2 2h9" fill="none" stroke="currentColor" stroke-width="2"/>',
};

export function icon(name, cls) {
  return `<svg class="${cls || ""}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ICONS.star}</svg>`;
}

// ---- enemy + hero art (inline SVG scenes) ----

export function enemyArt(kind, hue) {
  const c = hue || "#7fb7c9";
  const scenes = {
    wraith: `<path d="M60 14c19 0 30 15 30 36l4 42-12-9-9 11-9-11-9 11-9-11-12 9 4-42c0-21 11-36 22-36z" fill="${c}" opacity=".88"/><circle cx="49" cy="46" r="6" fill="#06121b"/><circle cx="71" cy="46" r="6" fill="#06121b"/><ellipse cx="60" cy="64" rx="7" ry="10" fill="#06121b"/><path d="M40 30c6-7 13-11 20-11" stroke="#fff" stroke-width="3" fill="none" opacity=".5" stroke-linecap="round"/>`,
    crab: `<ellipse cx="60" cy="66" rx="33" ry="25" fill="${c}"/><circle cx="35" cy="40" r="16" fill="${c}"/><circle cx="85" cy="40" r="16" fill="${c}"/><path d="M30 32l13 7M90 32l-13 7" stroke="#06121b" stroke-width="4" stroke-linecap="round"/><path d="M32 84l-15 11M46 89l-7 13M88 84l15 11M74 89l7 13" stroke="${c}" stroke-width="7" stroke-linecap="round"/><circle cx="51" cy="58" r="5" fill="#06121b"/><circle cx="69" cy="58" r="5" fill="#06121b"/><path d="M49 75c6 5 16 5 22 0" stroke="#06121b" stroke-width="4" fill="none" stroke-linecap="round"/>`,
    eel: `<path d="M14 84c22-34 44-8 62-30 10-12 22-16 34-12l-8 16c-10 0-16 4-22 12-16 22-40 2-58 24z" fill="${c}"/><circle cx="98" cy="48" r="4.5" fill="#06121b"/><path d="M104 58l4 8 4-7M94 62l3 7 5-6" stroke="#fff" stroke-width="3" fill="none" stroke-linejoin="round"/><path d="M30 74c14-16 30-10 44-22" stroke="#fff" stroke-width="3" fill="none" opacity=".45" stroke-linecap="round"/>`,
    jelly: `<path d="M26 58c0-24 15-40 34-40s34 16 34 40c-8 6-15-4-22 2-6 5-12-5-18 0-7 6-13-4-20 2-4 3-8 1-8-4z" fill="${c}" opacity=".9"/><path d="M38 62c-4 14 4 20 0 34M54 64c-4 16 5 22 1 38M70 64c4 16-5 22-1 38M84 62c4 14-4 20 0 34" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round" opacity=".75"/><circle cx="49" cy="44" r="4.5" fill="#06121b"/><circle cx="71" cy="44" r="4.5" fill="#06121b"/><circle cx="60" cy="34" r="9" fill="#fff" opacity=".5"/>`,
    brute: `<path d="M24 92V58c0-22 16-38 36-38s36 16 36 38v34l-14-8-10 10-12-10-12 10-10-10z" fill="${c}"/><path d="M24 58l-14 22M96 58l14 22" stroke="${c}" stroke-width="12" stroke-linecap="round"/><circle cx="47" cy="52" r="5.5" fill="#06121b"/><circle cx="73" cy="52" r="5.5" fill="#06121b"/><path d="M46 72h28M52 72v7M62 72v7M72 72v7" stroke="#06121b" stroke-width="4" stroke-linecap="round"/><path d="M40 30l8-12 8 10 8-12 8 12" stroke="${c}" stroke-width="7" fill="none" stroke-linejoin="round"/>`,
    boss: `<path d="M60 6a7 7 0 0 1 7 7c22 5 36 26 36 52l7 30H10l7-30c0-26 14-47 36-52a7 7 0 0 1 7-7z" fill="${c}"/><path d="M17 78h86M22 60h76" stroke="#8a6414" stroke-width="5" opacity=".65"/><circle cx="44" cy="46" r="7" fill="#06121b"/><circle cx="76" cy="46" r="7" fill="#06121b"/><circle cx="46" cy="44" r="2.4" fill="#ff5d6c"/><circle cx="78" cy="44" r="2.4" fill="#ff5d6c"/><path d="M42 66c10 8 26 8 36 0M48 70l3 9 4-8M66 70l3 9 4-8" stroke="#06121b" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="60" cy="104" r="10" fill="#8a6414"/>`,
  };
  return `<svg viewBox="0 0 120 120" role="img" aria-label="enemy artwork">${scenes[kind] || scenes.wraith}</svg>`;
}

export const keeperArt = `<svg viewBox="0 0 120 120" role="img" aria-label="The Bellkeeper">
  <path d="M60 14c13 0 22 10 22 24l3 52H35l3-52c0-14 9-24 22-24z" fill="#2a9d8f"/>
  <path d="M38 62l-14 30M82 62l16-24" stroke="#2a9d8f" stroke-width="11" stroke-linecap="round"/>
  <circle cx="60" cy="38" r="15" fill="#e8c39a"/>
  <path d="M44 34c2-12 9-18 16-18s14 6 16 18l-7-4c-6 3-12 3-18 0z" fill="#123449"/>
  <circle cx="54" cy="40" r="2.4" fill="#26313a"/><circle cx="66" cy="40" r="2.4" fill="#26313a"/>
  <path d="M54 49c4 3 8 3 12 0" stroke="#26313a" stroke-width="2.6" fill="none" stroke-linecap="round"/>
  <path d="M98 38l2-9a6 6 0 0 0-12 0l2 9-2 6h12z" fill="#f4cf72"/><circle cx="94" cy="52" r="3.4" fill="#d9a441"/>
  <path d="M44 90h32" stroke="#d9a441" stroke-width="5" stroke-linecap="round"/></svg>`;

export const bellHero = `<svg class="bell" viewBox="0 0 120 120" aria-hidden="true">
  <path d="M60 8a8 8 0 0 1 8 8c24 6 38 28 38 56l8 32H6l8-32c0-28 14-50 38-56a8 8 0 0 1 8-8z" fill="#d9a441"/>
  <path d="M14 84h92M20 62h80" stroke="#8a6414" stroke-width="5" opacity=".6"/>
  <path d="M34 44c4-12 12-20 22-24" stroke="#ffe9b0" stroke-width="6" fill="none" stroke-linecap="round" opacity=".8"/>
  <circle cx="60" cy="110" r="8" fill="#8a6414"/></svg>`;

// ---- cards, HUD, shared bits ----

export function cardHTML(card, opts) {
  const o = opts || {};
  const def = cardDef(card);
  const tag = o.button ? "button" : "div";
  const cls = ["card", def.type, card.up ? "upgraded" : "", o.cls || ""].join(" ");
  const attrs = o.button
    ? `type="button" onclick="${o.onclick}" ${o.disabled ? "disabled" : ""} aria-label="${esc(def.name)}, cost ${cardCost(card)}"`
    : "";
  const typeColor =
    def.type === "attack" ? "#ff9d8a" : def.type === "power" ? "#cdb2ff" : "#8fe8da";
  return `<${tag} class="${cls}" ${attrs} ${o.style ? `style="${o.style}"` : ""}>
    ${o.key ? `<span class="keyhint">${o.key}</span>` : ""}
    <span class="chead"><span class="cname">${esc(def.name)}${card.up ? " +" : ""}</span><span class="cost" title="Breath cost">${cardCost(card)}</span></span>
    <span class="ctype"><span class="gem ${def.rarity}"></span>${def.type} · ${def.rarity}</span>
    <span class="cart" style="color:${typeColor}">${icon(def.art)}</span>
    <span class="ctext">${cardRulesText(card)}</span>
    <span class="cflavor">${esc(def.flavor)}</span>
  </${tag}>`;
}

function statusChips(list) {
  return `<div class="statusrow">${list
    .filter(Boolean)
    .map((s) => `<span class="status ${s[1] || ""}">${esc(s[0])}</span>`)
    .join("")}</div>`;
}

export function floaters(game, target) {
  const now = Date.now();
  return game.fx
    .filter((f) => f.target === target && now - f.t < 1050)
    .map((f) => `<span class="floater ${f.cls}">${esc(f.text)}</span>`)
    .join("");
}

export function renderHUD(game) {
  const hud = document.getElementById("hud");
  if (!game || game.screen === "title") {
    hud.innerHTML = "";
    return;
  }
  const pct = Math.max(0, (game.hp / game.maxHp) * 100);
  hud.innerHTML = `<div class="hud"><div class="hud-in">
    <span class="brand">BELLDEEP</span>
    <span class="stat" title="Health">${icon("heart")} ${game.hp}/${game.maxHp}
      <span class="hpbar"><i style="width:${pct}%"></i></span></span>
    <span class="stat" title="Gold">${icon("coin")} ${game.gold}</span>
    <span class="stat"><small>Depth</small> ${game.stats.depth}/10</span>
    <span class="stat"><small>Run</small> #${game.runNo}</span>
    <span class="spacer"></span>
    ${
      game.relics.length
        ? `<span class="relicbar">${game.relics
            .map(
              (id) =>
                `<span class="relicchip" title="${esc(RELICS[id].name)} — ${esc(RELICS[id].text)}">${icon(RELICS[id].art)}${esc(RELICS[id].name)}</span>`,
            )
            .join("")}</span>`
        : ""
    }
    <button class="hudbtn" onclick="BELLDEEP.deck()">${icon("cards")} Deck (${game.deck.length})</button>
    <button class="hudbtn" onclick="BELLDEEP.mute()" aria-label="Toggle sound">${isMuted() ? "Sound off" : "Sound on"}</button>
  </div></div>`;
}

// ---- title ----

export function titleHTML(game) {
  const samples = [
    { uid: -1, id: "bellToll", up: false },
    { uid: -2, id: "krakenGrasp", up: false },
    { uid: -3, id: "perfectGuard", up: false },
  ];
  return `<div class="screen">
    <div class="hero">
      ${bellHero}
      <h1>BELLDEEP</h1>
      <p class="tag">A roguelike deckbuilder beneath the drowned bell tower.</p>
      <p class="story">A century ago the great bell sank with its tower, and the sea learned to toll.
      You are the last Bellkeeper. Dive ten depths through flooded chapels and crab-knights,
      build a deck from what the water gives up, and silence the Mother Bell — or join her choir.</p>
      <p style="margin-top:26px"><button class="btn" onclick="BELLDEEP.start()">Begin the Dive</button></p>
      <p class="muted small">Every run is different: a new map, new cards, new relics. Death is permanent; the bell is patient.</p>
    </div>
    <div class="fan" aria-hidden="true">
      ${samples.map((c, i) => cardHTML(c, { style: `--r:${(i - 1) * 4}deg` })).join("")}
    </div>
    <section class="panel howto">
      <h2>How to play</h2>
      <div class="howto-grid">
        <div><h3>1 · Chart your descent</h3><p>Pick a glowing node on the map each step: fights, elites, rests, shops, mysteries and treasure. The Mother Bell waits at depth 10. Rest or shop just before her, if you can.</p></div>
        <div><h3>2 · Play your hand</h3><p>Each turn you draw 5 cards and gain <b>3 Breath</b> (energy). Click a card to play it. If several enemies are present, click a card, then click its target. Unplayed cards are discarded at end of turn; your discard reshuffles when the draw pile runs out.</p></div>
        <div><h3>3 · Read the intents</h3><p>Every enemy shows what it will do next — attack, defend, buff, hex, or charge a huge blow. Spend Block before big hits land. Block resets at the start of your turn.</p></div>
        <div><h3>4 · Build the deck</h3><p>Win fights to earn gold and choose <b>1 of 3</b> new cards (or skip). Elites and treasure grant relics with permanent powers. Rests heal you or upgrade a card; shops sell cards, healing, relics — and card removal.</p></div>
        <div><h3>Statuses</h3><p><b>Block</b> absorbs damage. <b>Resonance</b> adds damage to every attack. <b>Weak</b> creatures deal 25% less. <b>Vulnerable</b> creatures take 50% more. <b>Brine</b> poisons at the start of the victim's turn. <b>Thorns</b> reflect damage. <b>Exhaust</b> removes a card for the rest of the fight.</p></div>
        <div><h3>Controls</h3><p>Mouse or touch. Keys <span class="kbd">1</span>–<span class="kbd">9</span> play cards, <span class="kbd">E</span> or <span class="kbd">Space</span> ends your turn, <span class="kbd">M</span> mutes, <span class="kbd">Esc</span> cancels targeting or closes popups.</p></div>
      </div>
    </section>
  </div>`;
}

// ---- map ----

export function mapHTML(game) {
  const rowH = 92;
  const rows = game.map;
  const height = rows.length * rowH;
  const xy = (node) => ({
    x: ((node.idx + 0.5) / rows[node.row].length) * 100,
    y: node.row * rowH + rowH / 2,
  });
  let lines = "";
  for (const node of rows.flat()) {
    const a = xy(node);
    for (const id of node.next) {
      const target = rows.flat().find((n) => n.id === id);
      if (!target) continue;
      const b = xy(target);
      const onPath = game.visited.has(node.id) && game.visited.has(id);
      const open =
        (game.pos === node.id && game.avail.includes(id)) || (!game.pos && node.row === 0);
      lines += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${onPath ? "#3ec6b4" : open ? "rgba(217,164,65,.75)" : "rgba(159,185,194,.28)"}" stroke-width="${onPath || open ? 2.4 : 1.6}" stroke-dasharray="${onPath ? "" : "5 5"}" vector-effect="non-scaling-stroke"/>`;
    }
  }
  const nodes = rows.flat().map((node) => {
    const p = xy(node);
    const meta = NODE_META[node.type];
    const avail = game.avail.includes(node.id);
    const visited = game.visited.has(node.id);
    const current = game.pos === node.id;
    const cls = ["node", node.type === "boss" ? "boss" : "", avail ? "avail" : "", visited ? "visited" : "", current ? "current" : ""].join(" ");
    return `<button type="button" class="${cls}" style="left:${p.x}%;top:${p.y}px" ${avail ? `onclick="BELLDEEP.node('${node.id}')"` : "disabled"}
      aria-label="Depth ${node.row + 1}: ${meta.label}${avail ? " (available)" : visited ? " (visited)" : ""}">
      ${icon(visited && !current ? "star" : meta.art)}<span class="nlabel">${meta.label}</span></button>`;
  }).join("");
  const depths = rows.map(
    (r, i) => `<span class="depthtag" style="top:${i * rowH + rowH / 2}px">Depth ${i + 1}</span>`,
  ).join("");
  return `<div class="screen">
    <div class="maphead"><h2>${game.pos ? "Choose your next depth" : "The Descent"}</h2>
      <p>${game.pos ? "The water darkens below. Glowing nodes are within reach — pick your path." : "Three ways down. Every route ends at the Mother Bell; what you collect on the way decides if you survive her."}</p></div>
    <div class="legend">${Object.values(NODE_META).map((m) => `<span>${icon(m.art)} ${m.label}</span>`).join("")}</div>
    <div class="mapbox" style="height:${height}px">
      <svg class="lines" viewBox="0 0 100 ${height}" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>
      ${depths}${nodes}
    </div>
  </div>`;
}

// ---- combat ----

export function combatHTML(game) {
  const combat = game.combat;
  const alive = combat.enemies.filter((e) => !e.dead);
  const enemies = combat.enemies.map((enemy, i) => {
    const intent = intentLine(enemy);
    const pct = Math.max(0, (enemy.hp / enemy.maxHp) * 100);
    const targetable = combat.selected != null && !enemy.dead;
    return `<section class="panel fighter enemy ${enemy.dead ? "dead" : ""} ${targetable ? "targetable" : ""}"
        ${targetable ? `onclick="BELLDEEP.enemy(${i})" role="button" tabindex="0" aria-label="Target ${esc(enemy.name)}"` : ""}>
      ${floaters(game, `e${i}`)}
      ${enemy.dead ? `<div class="intent calm">Defeated</div>` : `<div class="intent ${intent.calm ? "calm" : ""}">${icon(intent.art)} ${esc(intent.text)}</div>`}
      <div class="art">${enemyArt(enemy.art, enemy.hue)}</div>
      <h3>${esc(enemy.name)}${enemy.elite ? " ★" : ""}</h3>
      <div class="sub">${esc(enemy.sub)}</div>
      <div class="bigbar"><i style="width:${pct}%"></i><span>${enemy.hp} / ${enemy.maxHp} HP</span></div>
      ${enemy.block > 0 ? `<span class="blockchip">${icon("shield")} ${enemy.block} Block</span>` : ""}
      ${statusChips([
        enemy.str ? [`Resonance +${enemy.str}`, "good"] : null,
        enemy.weak ? [`Weak ${enemy.weak}`, "bad"] : null,
        enemy.vuln ? [`Vulnerable ${enemy.vuln}`, "bad"] : null,
        enemy.poison ? [`Brine ${enemy.poison}`, "bad"] : null,
        enemy.charge ? ["Charged!", "bad"] : null,
      ])}
    </section>`;
  }).join("");
  const hand = combat.hand.map((card, i) => {
    const playable = cardCost(card) <= combat.energy && !combat.busy;
    return cardHTML(card, {
      button: true,
      key: i < 9 ? i + 1 : null,
      cls: (playable ? "playable" : "unplayable") + (combat.selected === card.uid ? " selected" : ""),
      onclick: `BELLDEEP.card(${card.uid})`,
    });
  }).join("");
  const selectedCard = combat.selected != null
    ? combat.hand.find((c) => c.uid === combat.selected)
    : null;
  return `<div class="screen combat">
    <div class="arena">
      <section class="panel fighter">
        ${floaters(game, "player")}
        <div class="turntag">${combat.busy ? "Enemy turn" : "Your turn"} · Round ${combat.turn}</div>
        <div class="art">${keeperArt}</div>
        <h3>The Bellkeeper</h3>
        <div class="sub">Depth ${combat.node.row + 1} — ${NODE_META[combat.node.type].label}</div>
        <div class="bigbar"><i style="width:${Math.max(0, (game.hp / game.maxHp) * 100)}%"></i><span>${game.hp} / ${game.maxHp} HP</span></div>
        ${combat.block > 0 ? `<span class="blockchip">${icon("shield")} ${combat.block} Block</span>` : ""}
        ${statusChips([
          combat.str ? [`Resonance +${combat.str}`, "good"] : null,
          combat.thorns ? [`Thorns ${combat.thorns}`, "good"] : null,
          combat.weak ? [`Weak ${combat.weak}`, "bad"] : null,
          combat.vuln ? [`Vulnerable ${combat.vuln}`, "bad"] : null,
        ])}
      </section>
      <div class="enemies">${enemies}</div>
    </div>
    <section class="panel handbar">
      ${selectedCard ? `<div class="targetbanner">Choose a target for ${esc(cardDef(selectedCard).name)} — click an enemy, or click the card again to cancel.</div>` : ""}
      <div class="handtop">
        <div class="energy"><span class="orb">${combat.energy}</span><span>Breath<small>energy this turn</small></span></div>
        <button class="pile" onclick="BELLDEEP.pile('draw')" aria-label="View draw pile"><span class="stack">${combat.drawPile.length}</span>Draw pile</button>
        <button class="pile disc" onclick="BELLDEEP.pile('discard')" aria-label="View discard pile"><span class="stack">${combat.discard.length}</span>Discard</button>
        <button class="pile disc" onclick="BELLDEEP.pile('exhaust')" aria-label="View exhausted cards"><span class="stack">${combat.exhausted.length}</span>Exhausted</button>
        <span class="spacer" style="flex:1"></span>
        <span class="muted small">${alive.length} ${alive.length === 1 ? "enemy" : "enemies"} remain</span>
        <button class="btn" onclick="BELLDEEP.endTurn()" ${combat.busy ? "disabled" : ""}>End Turn</button>
      </div>
      <div class="hand">${hand || `<p class="muted center" style="padding:34px 0">Your hand is empty. End your turn to draw again.</p>`}</div>
      <div class="combatlog" aria-live="polite">${combat.log.slice(-5).map((l) => `<div>${esc(l)}</div>`).join("")}</div>
    </section>
  </div>`;
}

// ---- reward / shop / rest / event ----

export function rewardHTML(game) {
  const reward = game.reward;
  return `<div class="screen">
    <div class="choicehead"><h2>Victory at Depth ${reward.node.row + 1}</h2>
      <p>The water stills. You salvage <b style="color:var(--brass2)">${reward.gold} gold</b>${reward.relicId ? ` and claim a relic: <b style="color:var(--brass2)">${esc(RELICS[reward.relicId].name)}</b> — ${esc(RELICS[reward.relicId].text)}` : ""}.
      ${game.relics.includes("coralCharm") ? "The Coral Charm mends you for 4 HP." : ""}</p>
      <p><b>Choose 1 card</b> to add to your deck, or skip to keep it lean.</p></div>
    <div class="cardrow">${reward.cards.map((c) => cardHTML(c, { button: true, cls: "playable", onclick: `BELLDEEP.rewardCard(${c.uid})` })).join("")}</div>
    <p class="center"><button class="btn ghost" onclick="BELLDEEP.rewardSkip()">Skip — take no card</button></p>
  </div>`;
}

export function shopHTML(game) {
  const shop = game.shop;
  const items = shop.cards.map((item, i) => {
    const cant = game.gold < item.price;
    return `<div class="shopitem ${item.sold ? "soldout" : ""}">
      ${cardHTML(item.card, {})}
      <span class="price ${cant && !item.sold ? "cant" : ""}">${item.sold ? "Sold" : `${item.price} gold`}</span>
      <button class="btn ghost" onclick="BELLDEEP.buyCard(${i})" ${item.sold || cant ? "disabled" : ""}>${item.sold ? "Sold" : "Buy"}</button></div>`;
  }).join("");
  return `<div class="screen">
    <div class="choicehead"><h2>The Sunken Market</h2>
      <p>A hermit crab in a diving helmet tends a stall of salvage. “Everything's waterproof,” it clicks. “Mostly.”
      You have <b style="color:var(--brass2)">${game.gold} gold</b>.</p></div>
    <div class="cardrow">${items}</div>
    <div class="optiongrid">
      <button class="panel option" onclick="BELLDEEP.buyHeal()" ${shop.healed || game.gold < shop.healPrice || game.hp >= game.maxHp ? "disabled" : ""}>
        <h3>Hot kelp soup — ${shop.healPrice} gold</h3><p>${shop.healed ? "The pot is empty." : "Heal 30 HP. Tastes like the surface."}</p></button>
      <button class="panel option" onclick="BELLDEEP.buyRemove()" ${shop.removed || game.gold < shop.removePrice ? "disabled" : ""}>
        <h3>Forget a card — ${shop.removePrice} gold</h3><p>${shop.removed ? "The crab has eaten enough memories today." : "Remove one card from your deck permanently. A lean deck is a strong deck."}</p></button>
      ${shop.relic ? `<button class="panel option" onclick="BELLDEEP.buyRelic()" ${shop.relic.sold || game.gold < shop.relic.price ? "disabled" : ""}>
        <h3>Mystery relic — ${shop.relic.price} gold</h3><p>${shop.relic.sold ? "Sold. It hums faintly in your pack." : "Wrapped in oilcloth. Relics grant permanent powers for the whole run."}</p></button>` : ""}
    </div>
    <p class="center"><button class="btn" onclick="BELLDEEP.leave()">Leave the market</button></p>
  </div>`;
}

export function restHTML(game) {
  const healAmt = restHealAmount(game);
  return `<div class="screen">
    <div class="choicehead"><h2>A Dry Alcove</h2>
      <p>An air pocket, a stub of candle, and a moment where nothing is trying to eat you. Choose one:</p></div>
    <div class="optiongrid">
      <button class="panel option" onclick="BELLDEEP.restHeal()" ${game.hp >= game.maxHp ? "disabled" : ""}>
        ${icon("heart", "bigicon")}<h3>Rest</h3>
        <p>${game.hp >= game.maxHp ? "You are already at full health." : `Heal ${healAmt} HP (35% of max). You are at ${game.hp}/${game.maxHp}.`}</p></button>
      <button class="panel option" onclick="BELLDEEP.restUpgrade()">
        ${icon("up", "bigicon")}<h3>Sharpen &amp; tune</h3>
        <p>Upgrade one card in your deck permanently — more damage, more Block, stronger effects.</p></button>
    </div>
  </div>`;
}

export function eventHTML(game) {
  const ev = game.event;
  if (ev.kind === "treasure") {
    return `<div class="screen"><div class="choicehead">
      <div class="endart" style="color:var(--brass2)">${icon("chest")}</div>
      <h2>Sunken Treasure</h2>
      <p>Gold doubloons spill from a split strongbox: <b style="color:var(--brass2)">+${ev.gold} gold</b>.
      ${ev.relicId ? `Beneath them rests a relic — <b style="color:var(--brass2)">${esc(RELICS[ev.relicId].name)}</b>: ${esc(RELICS[ev.relicId].text)}` : "No relic this time; the sea keeps its best secrets."}</p>
      <p style="margin-top:24px"><button class="btn" onclick="BELLDEEP.leave()">Continue down</button></p></div></div>`;
  }
  const def = EVENTS[ev.kind];
  return `<div class="screen"><div class="choicehead">
    <div class="endart" style="color:var(--teal)">${icon("mystery")}</div>
    <h2>${def.title}</h2><p>${def.body}</p></div>
    ${ev.done
      ? `<p class="center" style="max-width:560px;margin:22px auto;line-height:1.65">${esc(ev.done)}</p>
      <p class="center"><button class="btn" onclick="BELLDEEP.leave()">Continue down</button></p>`
      : `<div class="optiongrid">${def.choices.map((c, i) => `
      <button class="panel option" onclick="BELLDEEP.event(${i})"><h3>${c[0]}</h3><p>${c[1]}</p></button>`).join("")}</div>`}
  </div>`;
}

// ---- endings ----

export function endHTML(game, won) {
  const st = game.stats;
  return `<div class="screen"><div class="choicehead">
    <div class="endart" style="color:${won ? "var(--brass2)" : "var(--faint)"}">${icon(won ? "bell" : "skull")}</div>
    <h2>${won ? "The Bell Falls Silent" : "The Deep Keeps You"}</h2>
    <p>${won
      ? "The Mother Bell cracks along her oldest seam and sinks, tolling once — softly, almost gratefully. Above you, impossibly far, the surface brightens. You climb toward it with a deck full of stories."
      : "The water closes over the lantern. Somewhere below, a bell tolls for a new voice in the choir. But the tide always returns a Bellkeeper to the shore — dive again."}</p>
  </div>
  <div class="statgrid">
    <div class="panel statbox"><div class="n">${st.depth}/10</div><div class="l">Depth reached</div></div>
    <div class="panel statbox"><div class="n">${st.fights}</div><div class="l">Fights won</div></div>
    <div class="panel statbox"><div class="n">${st.elites}</div><div class="l">Elites slain</div></div>
    <div class="panel statbox"><div class="n">${game.deck.length}</div><div class="l">Cards in deck</div></div>
    <div class="panel statbox"><div class="n">${game.relics.length}</div><div class="l">Relics found</div></div>
    <div class="panel statbox"><div class="n">${st.goldEarned}</div><div class="l">Gold salvaged</div></div>
    <div class="panel statbox"><div class="n">${st.cardsPlayed}</div><div class="l">Cards played</div></div>
    <div class="panel statbox"><div class="n">${game.hp}/${game.maxHp}</div><div class="l">HP remaining</div></div>
  </div>
  ${game.relics.length ? `<p class="center muted small">Relics: ${game.relics.map((id) => esc(RELICS[id].name)).join(" · ")}</p>` : ""}
  <p class="center" style="margin-top:26px"><button class="btn" onclick="BELLDEEP.start()">Dive Again — New Run</button></p>
  </div>`;
}

// ---- screen router ----

// One place renders the whole page: HUD first, then the active screen.
// Modals live in #modal and are written by main.js, never here.
export function renderScreen(game) {
  renderHUD(game);
  const app = document.getElementById("app");
  if (!game || game.screen === "title") app.innerHTML = titleHTML(game);
  else if (game.screen === "map") app.innerHTML = mapHTML(game);
  else if (game.screen === "combat") app.innerHTML = combatHTML(game);
  else if (game.screen === "reward") app.innerHTML = rewardHTML(game);
  else if (game.screen === "shop") app.innerHTML = shopHTML(game);
  else if (game.screen === "rest") app.innerHTML = restHTML(game);
  else if (game.screen === "event") app.innerHTML = eventHTML(game);
  else if (game.screen === "gameover") app.innerHTML = endHTML(game, false);
  else if (game.screen === "victory") app.innerHTML = endHTML(game, true);
}

// ---- deck / pile modals ----

export function deckModalHTML(game, mode) {
  const title =
    mode === "remove" ? "Choose a card to remove" : mode === "upgrade" ? "Choose a card to upgrade" : "Your Deck";
  const sub =
    mode === "remove"
      ? "It leaves your deck for the rest of the run."
      : mode === "upgrade"
        ? "Upgraded cards are stronger forever. Cards already upgraded can't be chosen."
        : `${game.deck.length} cards · ${game.hp}/${game.maxHp} HP · ${game.gold} gold`;
  const sorted = game.deck.slice().sort((a, b) => cardDef(a).name.localeCompare(cardDef(b).name));
  return `<div class="overlay" onclick="if(event.target===this)BELLDEEP.closeModal()">
    <div class="panel modal" role="dialog" aria-modal="true" aria-label="${title}">
      <h2>${title}</h2><p class="muted" style="margin:0">${sub}</p>
      <div class="cardrow">${sorted
        .map((c) => {
          const pickable = mode === "remove" || (mode === "upgrade" && !c.up);
          return cardHTML(c, pickable ? { button: true, cls: "playable", onclick: `BELLDEEP.modalPick(${c.uid})` } : {});
        })
        .join("")}</div>
      <p class="center"><button class="btn ghost" onclick="BELLDEEP.closeModal()">${mode === "view" ? "Close" : "Cancel"}</button></p>
    </div></div>`;
}

export function pileModalHTML(game, which) {
  const combat = game.combat;
  if (!combat) return "";
  const piles = {
    draw: ["Draw Pile", "Order hidden — the tide shuffles as it pleases.", combat.drawPile],
    discard: ["Discard Pile", "Reshuffled into your draw pile when it runs out.", combat.discard],
    exhaust: ["Exhausted", "Gone for the rest of this fight.", combat.exhausted],
  };
  const [title, sub, cards] = piles[which];
  const sorted = cards.slice().sort((a, b) => cardDef(a).name.localeCompare(cardDef(b).name));
  return `<div class="overlay" onclick="if(event.target===this)BELLDEEP.closeModal()">
    <div class="panel modal" role="dialog" aria-modal="true" aria-label="${title}">
      <h2>${title} (${cards.length})</h2><p class="muted" style="margin:0">${sub}</p>
      <div class="cardrow">${sorted.length ? sorted.map((c) => cardHTML(c, {})).join("") : '<p class="muted">Empty.</p>'}</div>
      <p class="center"><button class="btn ghost" onclick="BELLDEEP.closeModal()">Close</button></p>
    </div></div>`;
}
