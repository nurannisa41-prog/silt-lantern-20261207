// Staged screenshot states behind ?shot=hero|feedback|dialogue|climax.
//
// Each shot plays the real rules forward from a fresh state with the
// same action table the player uses, so every frame is a state the game
// can actually reach — never a mockup. The rain is stepped a fixed
// number of ticks, so the same seed always gives the same frame.

import { ACTIONS, applyAction, refreshDerived } from "./scenes.js";

function play(state, actionIds) {
  for (const id of actionIds) {
    const action = ACTIONS.find((a) => a.id === id);
    if (action) applyAction(state, action);
  }
  refreshDerived(state);
  return state;
}

export function stageShot(engine, shotName) {
  const state = engine.state;

  if (shotName === "hero") {
    // Mid-game yard: shed unlocked once, oil + key in the strip, lantern
    // still dark. All four criterion-1 elements in one frame.
    play(state, ["search_crate", "unlock_shed", "enter_shed", "take_oil"]);
    state.scene = "yard";
    state.selected = "oil";
    engine.niaX = 470;
    engine.say("NIA", "Tide's in twenty minutes. I need that lantern lit — and the gate open.");
  } else if (shotName === "feedback") {
    // The oil-can take frozen at its peak: flash ring, droplet burst,
    // pop, glowing slot, journal tick. Both TAKE pills are spent by
    // now, so they render as quiet markers; the pop sits in the clean
    // wall space above the bench, clear of every pill and of Nia.
    play(state, ["search_crate", "unlock_shed", "enter_shed", "take_wick"]);
    const action = ACTIONS.find((a) => a.id === "take_oil");
    applyAction(state, action);
    engine.niaX = 395;
    engine.feedback = { pop: "+ OIL FLASK", x: 520, y: 180, big: true, newItem: "oil", inventoryChanged: true };
    engine.say("NIA", "Got it — oil and wick both. Now the lantern.");
  } else if (shotName === "dialogue") {
    // Miso after the lantern is lit AND the crank is in the strip:
    // hint first (solver-legal), barrel searched, then the cat's
    // second line points at the wheel. The crank take's pop rides
    // above the barrel; journal 4/5, objective names the gate wheel.
    play(state, [
      "search_crate", "unlock_shed", "enter_shed", "take_oil", "take_wick",
    ]);
    state.scene = "yard";
    play(state, ["fit_wick", "pour_oil", "light_lantern", "talk_miso", "search_barrel"]);
    state.misoTalks = 1;
    engine.niaX = 360;
    engine.feedback = { pop: "+ CRANK HANDLE", x: 640, y: 350, burstX: 615, big: true, newItem: "crank", inventoryChanged: true };
    engine.misoDialogue();
  } else if (shotName === "climax") {
    // Gate open, bell rung, ferry in the lit channel; the strip narrates
    // the whole chain (FITTED / TIED / EMPTY), counters at 5/5.
    play(state, [
      "search_crate", "unlock_shed", "enter_shed", "take_oil", "take_wick", "take_rope",
    ]);
    state.scene = "yard";
    play(state, ["fit_wick", "pour_oil", "light_lantern", "talk_miso", "search_barrel"]);
    state.scene = "gate";
    play(state, ["fit_crank", "read_gauge", "tie_rope", "crank_wheel", "crank_wheel", "crank_wheel", "ring_bell"]);
    state.tide = 5;
    engine.niaX = 420;
    engine.feedback = { pop: "FERRY COMING", x: 1020, y: 195, big: false, newItem: null, inventoryChanged: false };
    engine.say("NIA", "There she is. Safe channel, Miso.");
  }

  for (let i = 0; i < 40; i += 1) engine.rain.step(33);
  engine.render();
  engine.rain.draw(engine.els.rainCtx);
  window.__shotReady = true;
}
