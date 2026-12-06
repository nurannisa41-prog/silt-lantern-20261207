// Boot: wire the engine to the page, run the rain loop, and stage
// screenshot states when ?shot= names one. ?seed=N fixes the rain.

import { Engine } from "./engine.js";
import { stageShot } from "./shots.js";

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get("seed") ?? "", 10);
const seed = Number.isInteger(seedParam) ? seedParam : 1;
const shot = params.get("shot");

const rainCanvas = document.getElementById("rain");
const els = {
  scene: document.getElementById("scene"),
  hotspots: document.getElementById("hotspots"),
  nia: document.getElementById("nia"),
  fx: document.getElementById("fx"),
  tideBar: document.getElementById("tide-bar"),
  tideNum: document.getElementById("tide-num"),
  journalNum: document.getElementById("journal-num"),
  objective: document.getElementById("objective"),
  dialogue: document.getElementById("dialogue"),
  speakerChip: document.getElementById("speaker-chip"),
  dialogueLine: document.getElementById("dialogue-line"),
  choices: document.getElementById("dialogue-choices"),
  pop: document.getElementById("pop"),
  cursorPill: document.getElementById("cursor-pill"),
  selectedPill: document.getElementById("selected-pill"),
  slots: document.getElementById("slots"),
  undoBtn: document.getElementById("undo-btn"),
  resetBtn: document.getElementById("reset-btn"),
  status: document.getElementById("status"),
  rainCtx: rainCanvas.getContext("2d"),
};

const engine = new Engine(els, seed);

// Fit the fixed 1280x800 stage into smaller windows without reflowing it.
function fitStage() {
  const scale = Math.min(1, window.innerWidth / 1280, window.innerHeight / 800);
  document.getElementById("stage").style.transform = `scale(${scale})`;
}
window.addEventListener("resize", fitStage);
fitStage();

if (shot) {
  stageShot(engine, shot);
} else {
  engine.say("NIA", "Tide's in twenty minutes. I need that lantern lit — and the gate open.");
  engine.render();
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(100, now - last);
    last = now;
    engine.rain.step(dt);
    engine.rain.draw(els.rainCtx);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
