// THE SILT LANTERN — engine: state, interactions, dialogue, undo.
//
// Interactions resolve fully (flags + inventory + dialogue) before any
// animation plays from the resolved state, so the visuals never read a
// half-updated board. Every interaction pushes a full snapshot — flags,
// inventory, scene, crank turns, dialogue index, rain PRNG state — so
// UNDO restores the exact previous frame.

import {
  ACTIONS, ICONS, ITEMS, PAINTERS, SCENES,
  actionAvailable, applyAction, objectiveFor, paintNia, refreshDerived,
} from "./scenes.js";
import { Rain } from "./rain.js";

export function freshState() {
  const state = {
    scene: "yard",
    flags: {},
    inventory: [],
    crank: 0,
    journal: 2,
    tide: 3,
    selected: null,
    looked: {},
    misoTalks: 0,
  };
  refreshDerived(state);
  return state;
}

const MIS_LINES = {
  before: [
    "Mrrp. Dark yard, dark lantern, loud tide. You first, keeper.",
    "The crank's where the rain sings. Think round. Think wet.",
    "Plainly, then: the rain barrel by the lantern post. Search it once the lantern burns — or trust my word now.",
  ],
  after: [
    "Mrrp. The barrel glints now, see? Lantern light does half my job.",
    "Three turns of that wheel, keeper. The gauge will tell you the same.",
  ],
};

export class Engine {
  constructor(els, seed) {
    this.els = els;
    this.rain = new Rain(seed);
    this.state = freshState();
    this.undoStack = [];
    this.dialogueQueue = [];
    this.niaX = SCENES.yard.niaStand.x;
    this.feedback = null;
    this.bindHud();
  }

  bindHud() {
    this.els.undoBtn.addEventListener("click", () => this.undo());
    this.els.resetBtn.addEventListener("click", () => this.reset());
  }

  snapshot() {
    return JSON.parse(JSON.stringify({
      state: this.state,
      niaX: this.niaX,
      rain: this.rain.snapshot(),
    }));
  }

  restore(snap) {
    this.state = JSON.parse(JSON.stringify(snap.state));
    this.niaX = snap.niaX;
    this.rain.restore(snap.rain);
    this.feedback = null;
    this.render();
  }

  undo() {
    const snap = this.undoStack.pop();
    if (snap) this.restore(snap);
  }

  reset() {
    this.undoStack = [];
    this.state = freshState();
    this.rain.reset();
    this.niaX = SCENES.yard.niaStand.x;
    this.feedback = null;
    this.say("NIA", "Tide's in twenty minutes. I need that lantern lit — and the gate open.");
    this.render();
  }

  say(speaker, line, choices) {
    this.els.speakerChip.textContent = speaker;
    this.els.speakerChip.classList.toggle("cat", speaker === "MISO");
    this.els.dialogueLine.textContent = line;
    this.els.dialogue.hidden = false;
    this.els.choices.innerHTML = "";
    for (const c of choices || []) {
      const btn = document.createElement("button");
      btn.className = "choice-btn";
      btn.type = "button";
      btn.textContent = c.label;
      btn.addEventListener("click", () => c.run());
      this.els.choices.appendChild(btn);
    }
    this.els.status.textContent = `${speaker}: ${line}`;
  }

  walkTo(x, done) {
    this.niaX = x;
    this.renderNia();
    window.setTimeout(done, 560);
  }

  interact(hotspotId) {
    const state = this.state;
    const scene = SCENES[state.scene];
    const hs = scene.hotspots.find((h) => h.id === hotspotId);
    if (!hs) return;
    this.walkTo(hs.standX, () => this.resolve(hs));
  }

  resolve(hs) {
    const state = this.state;
    this.undoStack.push(this.snapshot());
    this.feedback = null;

    // Use-item mode: a selected item looks for its matching action.
    if (state.selected) {
      const useAction = ACTIONS.find(
        (a) => a.hotspot === hs.id && a.use === state.selected && actionAvailable(state, a),
      );
      if (useAction) {
        state.selected = null;
        this.fire(useAction, hs);
        return;
      }
      const itemName = ITEMS[state.selected].name;
      state.selected = null;
      this.say("NIA", `The ${itemName.toLowerCase()} doesn't help with the ${hs.label.toLowerCase()}.`);
      this.render();
      return;
    }

    const action = ACTIONS.find(
      (a) => a.hotspot === hs.id && !a.use && actionAvailable(state, a),
    );
    if (action) {
      this.fire(action, hs);
      return;
    }

    // Blocked interactions explain themselves — pacing never strands anyone.
    const blocked = this.blockedLine(hs);
    if (blocked) {
      this.say("NIA", blocked);
      this.render();
      return;
    }

    this.say("NIA", hs.look);
    this.render();
  }

  blockedLine(hs) {
    const f = this.state.flags;
    const inv = this.state.inventory;
    switch (hs.id) {
      case "shed":
        return inv.includes("key")
          ? "Locked. The brass key in my pocket should turn this."
          : "Locked tight. The key must be somewhere in the yard — search things.";
      case "lantern":
        if (!f.wick_fitted && !f.oil_poured) return "No wick, no oil, no flame. The shed holds both — once it's unlocked.";
        if (!f.wick_fitted) return "Oil's in, but there's no wick to burn. The shed tin has wicks.";
        if (!f.oil_poured) return "Wick's fitted and dry as paper. It needs oil from the shed can.";
        return null;
      case "barrel":
        return "Black water and rain rings. If something's sunk in there, I can't see it yet. Miso might know.";
      case "wheel":
        if (!f.crank_fitted) return inv.includes("crank")
          ? "The socket is empty. Fit the crank handle first."
          : "The socket is empty — the crank handle is missing. Where would it sink?";
        return "Three full turns. The gauge by the post confirms it.";
      case "gauge2":
        return f.lantern_lit ? null : "The dial is a pale disc in this gloom. Lantern light would read it.";
      case "bell":
        return "Not yet. Ringing early sends the ferry onto a dark, closed gate.";
      case "crate":
        return "Just wet slats now. The key was the treasure.";
      default:
        return null;
    }
  }

  fire(action, hs) {
    const state = this.state;
    const before = JSON.stringify(state.inventory);
    applyAction(state, action);
    if (action.goto) this.niaX = SCENES[action.goto].niaStand.x;
    if (action.dialogue === "miso") {
      this.misoDialogue();
      this.render();
      return;
    }
    if (action.id === "crank_wheel") {
      this.say("NIA", state.crank >= 3
        ? "Three! The gate swings wide and the water rushes through."
        : `Turn ${state.crank} of three. The gate groans open a little more.`);
    } else if (action.id === "ring_bell") {
      this.say("NIA", action.line);
    } else {
      this.say("NIA", action.line);
    }
    if (action.pop) {
      this.feedback = {
        pop: action.pop,
        x: hs.x,
        y: hs.y - 170,
        big: Boolean(action.feedback),
        newItem: action.gives[0] || null,
        inventoryChanged: before !== JSON.stringify(state.inventory),
      };
    }
    if (state.flags.won) state.tide = 5;
    this.render();
  }

  misoDialogue() {
    const state = this.state;
    state.misoTalks += 1;
    const lines = state.flags.lantern_lit ? MIS_LINES.after : MIS_LINES.before;
    const idx = Math.min(lines.length - 1, state.misoTalks - 1);
    this.say("MISO", lines[idx], [
      {
        label: "“The rain barrel?”",
        run: () => {
          state.flags.hint_crank = true;
          refreshDerived(state);
          this.say("MISO", "Mrrp. Sunk in the rainwater, waiting for a keeper with cold hands.");
          this.render();
        },
      },
      {
        label: "“Show me.”",
        run: () => {
          state.flags.hint_crank = true;
          refreshDerived(state);
          this.say("MISO", "Follow the glint, keeper. The barrel by the lantern post.");
          this.render();
        },
      },
    ]);
  }

  selectItem(itemId) {
    const state = this.state;
    state.selected = state.selected === itemId ? null : itemId;
    this.render();
  }

  goScene(sceneId) {
    this.undoStack.push(this.snapshot());
    this.state.scene = sceneId;
    this.niaX = SCENES[sceneId].niaStand.x;
    this.feedback = null;
    this.render();
  }

  renderNia() {
    const lit = this.state.flags.lantern_lit;
    this.els.nia.innerHTML = paintNia(lit);
    this.els.nia.style.left = `${this.niaX - 150}px`;
    this.els.nia.style.top = "258px";
    this.els.nia.style.width = "300px";
    this.els.nia.style.height = "430px";
  }

  render() {
    const state = this.state;
    const scene = SCENES[state.scene];
    this.els.scene.innerHTML = PAINTERS[state.scene](state);
    this.renderNia();
    this.renderHotspots(scene);
    this.renderHud();
    this.renderInventory();
    this.renderFeedback();
    this.els.objective.textContent = objectiveFor(state);
    this.els.cursorPill.hidden = !state.selected;
    if (state.selected) {
      this.els.cursorPill.textContent = `Use ${ITEMS[state.selected].name} →`;
      this.els.cursorPill.style.left = "640px";
      this.els.cursorPill.style.top = "120px";
    }
  }

  renderHotspots(scene) {
    const state = this.state;
    const wrap = this.els.hotspots;
    wrap.innerHTML = "";
    for (const hs of scene.hotspots) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.style.left = `${hs.x}px`;
      btn.style.top = `${hs.y}px`;
      // A pill must never promise what the state denies: once a take/
      // search hotspot's item is in the strip, or a look-only hotspot is
      // not yet meaningful (quietWhen), it shrinks to a quiet icon
      // marker — still clickable, no text to contradict the ledger.
      const giveAction = ACTIONS.find((a) => a.hotspot === hs.id && a.gives.length > 0);
      const spent = giveAction && giveAction.gives.every((g) => state.inventory.includes(g));
      const quiet = spent || (hs.quietWhen && hs.quietWhen(state));
      if (quiet) {
        btn.className = "hotspot quiet";
        btn.innerHTML = ICONS[hs.icon];
        btn.setAttribute("aria-label", hs.label);
      } else {
        btn.className = "hotspot";
        const tag = hs.tag ? hs.tag(state) : null;
        const verb = hs.verb ? ` — ${hs.verb}` : "";
        btn.innerHTML = `${ICONS[hs.icon]}<span>${hs.label}${verb}</span>${tag ? `<span class="tag${tag.lit ? " lit" : ""}">${tag.text}</span>` : ""}`;
      }
      if (hs.glint && hs.glint(state) && !spent) btn.classList.add("glint");
      btn.addEventListener("click", () => this.interact(hs.id));
      wrap.appendChild(btn);
    }
    for (const nav of scene.nav) {
      const btn = document.createElement("button");
      btn.className = "nav-arrow";
      btn.type = "button";
      btn.style.left = `${nav.x}px`;
      btn.style.top = `${nav.y}px`;
      if (nav.x > 640) btn.style.transform = "translate(-100%, -50%)";
      btn.textContent = nav.label;
      btn.addEventListener("click", () => this.goScene(nav.to));
      wrap.appendChild(btn);
    }
  }

  renderHud() {
    const state = this.state;
    this.els.tideNum.textContent = `${state.tide}/5`;
    const bars = this.els.tideBar.children;
    for (let i = 0; i < bars.length; i += 1) bars[i].classList.toggle("on", i < state.tide);
    this.els.journalNum.textContent = `${state.journal}/5`;
    // The journal tick is part of the take feedback: a +1 badge rides
    // the JOURNAL chip for exactly the frame the inventory changed.
    const chip = this.els.journalNum.parentElement;
    const old = chip.querySelector(".hud-delta");
    if (old) old.remove();
    if (this.feedback && this.feedback.inventoryChanged) {
      const badge = document.createElement("span");
      badge.className = "hud-delta";
      badge.textContent = "+1";
      chip.appendChild(badge);
    }
  }

  renderInventory() {
    const state = this.state;
    const slots = this.els.slots;
    slots.innerHTML = "";
    const order = ["oil", "key", "wick", "crank", "rope"];
    for (const itemId of order) {
      const slot = document.createElement("div");
      slot.className = "slot";
      if (state.inventory.includes(itemId)) {
        slot.classList.add("filled");
        if (state.selected === itemId) slot.classList.add("selected");
        if (this.feedback && this.feedback.newItem === itemId) slot.classList.add("glow");
        let tag = "";
        if (itemId === "crank" && state.flags.crank_fitted) tag = "FITTED";
        if (itemId === "rope" && state.flags.rope_tied) tag = "TIED";
        if (itemId === "oil" && state.flags.oil_empty) tag = "EMPTY";
        const delta = this.feedback && this.feedback.newItem === itemId ? `<span class="delta-chip">+1</span>` : "";
        slot.innerHTML = `${ITEMS[itemId].icon}<span class="slot-label">${ITEMS[itemId].label}</span>${tag ? `<span class="slot-tag">${tag}</span>` : ""}${delta}`;
        slot.title = ITEMS[itemId].name;
        slot.addEventListener("click", () => this.selectItem(itemId));
      }
      slots.appendChild(slot);
    }
    this.els.selectedPill.hidden = !state.selected;
    if (state.selected) this.els.selectedPill.textContent = ITEMS[state.selected].name;
  }

  renderFeedback() {
    const fx = this.els.fx;
    fx.innerHTML = "";
    const fb = this.feedback;
    this.els.pop.hidden = !fb;
    if (!fb) return;
    this.els.pop.textContent = fb.pop;
    this.els.pop.style.left = `${fb.x}px`;
    this.els.pop.style.top = `${fb.y}px`;
    if (fb.big) {
      // Tight burst hung BELOW the pop text: the text band ends at
      // fb.y+20, the burst's highest particle stays under fb.y+46, and
      // the whole starburst fits a 170px box — so a staged pop sits in
      // clean negative space with zero overlap against its own burst,
      // any pill, or Nia (the r1 audit's Axis-4 occlusion defect).
      const cy = fb.y + 105;
      const bx = fb.burstX ?? fb.x;
      const parts = [];
      for (let i = 0; i < 24; i += 1) {
        const angle = (i / 24) * Math.PI * 2;
        const dist = 36 + (i % 5) * 12;
        const px = bx + Math.cos(angle) * dist;
        const py = cy + Math.sin(angle) * dist * 0.7;
        parts.push(`<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${4 + (i % 3) * 2}" fill="#ffc94d"/>`);
      }
      fx.innerHTML = `<svg width="1280" height="800" viewBox="0 0 1280 800">
        <circle cx="${bx}" cy="${cy}" r="52" fill="none" stroke="#ffe9a8" stroke-width="7"/>
        <circle cx="${bx}" cy="${cy}" r="36" fill="none" stroke="#ffc94d" stroke-width="4"/>
        ${parts.join("")}
      </svg>`;
    }
  }
}
