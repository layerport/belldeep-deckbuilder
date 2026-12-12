// BELLDEEP input — keyboard play.
//
// Keys 1–9 play the card in that hand slot. E or Space ends the turn.
// M toggles sound. Escape cancels targeting or closes a modal. Every
// handler is a no-op outside combat, so a stray keypress on the map or
// title can never break the run. Typing in a text field (there is none
// in the game, but a browser extension might add one) is left alone.

export function createInput(game, actions) {
  function onKey(event) {
    if (event.key === "Escape") {
      if (actions.modalOpen()) {
        actions.closeModal();
      } else if (game.combat && game.combat.selected != null) {
        game.combat.selected = null;
        actions.render();
      }
      return;
    }
    if (event.key === "m" || event.key === "M") {
      actions.mute();
      return;
    }
    if (!game || game.screen !== "combat" || !game.combat || game.combat.busy) return;
    if (actions.modalOpen()) return;
    if (event.key === " " || event.key === "Enter" || event.key === "e" || event.key === "E") {
      event.preventDefault();
      actions.endTurn();
      return;
    }
    const slot = parseInt(event.key, 10);
    if (slot >= 1 && slot <= 9) {
      const card = game.combat.hand[slot - 1];
      if (card) actions.card(card.uid);
    }
  }
  document.addEventListener("keydown", onKey);
  return { detach: () => document.removeEventListener("keydown", onKey) };
}
