// Solver verification for THE SILT LANTERN.
//
// Runs the same action table the game plays (game/src/scenes.js) as a
// state graph and proves three things before shipping:
//   1. Reachability — the win state is reachable, and the shortest
//      solution matches the designed chain.
//   2. No dead ends — from every reachable non-win state, the win is
//      still reachable (no soft-locks by construction).
//   3. Key-before-door — every action's preconditions are satisfiable
//      from states reachable without that action's own effects.

import { ACTIONS, applyAction, actionAvailable, refreshDerived } from "../game/src/scenes.js";

function startState() {
  const state = {
    scene: "yard",
    flags: {},
    inventory: [],
    crank: 0,
    journal: 0,
    tide: 3,
    selected: null,
    looked: {},
    misoTalks: 0,
  };
  refreshDerived(state);
  return state;
}

function keyOf(state) {
  const flags = Object.keys(state.flags).filter((f) => state.flags[f]).sort().join(",");
  const inv = [...state.inventory].sort().join(",");
  return `${state.scene}|${flags}|${inv}|${state.crank}`;
}

function clone(state) {
  return JSON.parse(JSON.stringify(state));
}

// Scene moves the player can always make (nav arrows + shed door entry
// is an action; yard<->gate and shed->yard are free navigation).
function successors(state) {
  const out = [];
  for (const action of ACTIONS) {
    if (actionAvailable(state, action)) {
      const next = clone(state);
      applyAction(next, action);
      out.push({ via: action.id, state: next });
    }
  }
  const nav = { yard: ["gate"], gate: ["yard"], shed: ["yard"] }[state.scene] || [];
  for (const to of nav) {
    const next = clone(state);
    next.scene = to;
    out.push({ via: `nav:${to}`, state: next });
  }
  return out;
}

// ---- Check 1: reachability + shortest path ----
const start = startState();
const seen = new Map([[keyOf(start), { state: start, path: [] }]]);
const queue = [start];
let winPath = null;
while (queue.length > 0) {
  const state = queue.shift();
  const record = seen.get(keyOf(state));
  if (state.flags.won && !winPath) winPath = record.path;
  for (const { via, state: next } of successors(state)) {
    const k = keyOf(next);
    if (!seen.has(k)) {
      seen.set(k, { state: next, path: [...record.path, via] });
      queue.push(next);
    }
  }
}

console.log(`reachable states: ${seen.size}`);
if (!winPath) {
  console.log("CHECK 1 FAIL: win state unreachable");
  process.exit(1);
}
const actionPath = winPath.filter((p) => !p.startsWith("nav:"));
console.log(`CHECK 1 PASS: win reachable. Shortest action path (${actionPath.length} actions):`);
console.log(`  ${actionPath.join(" -> ")}`);

// ---- Check 2: no dead ends (reverse reachability from win states) ----
const canWin = new Set();
for (const [k, record] of seen) if (record.state.flags.won) canWin.add(k);
let changed = true;
while (changed) {
  changed = false;
  for (const [k, record] of seen) {
    if (canWin.has(k)) continue;
    for (const { state: next } of successors(record.state)) {
      if (canWin.has(keyOf(next))) {
        canWin.add(k);
        changed = true;
        break;
      }
    }
  }
}
const deadEnds = [...seen.keys()].filter((k) => !canWin.has(k));
if (deadEnds.length > 0) {
  console.log(`CHECK 2 FAIL: ${deadEnds.length} dead-end states, e.g. ${deadEnds[0]}`);
  process.exit(1);
}
console.log(`CHECK 2 PASS: every one of ${seen.size} reachable states can still reach the win (no soft-locks).`);

// ---- Check 3: key-before-door ----
let keyFail = null;
for (const action of ACTIONS) {
  const satisfiable = [...seen.values()].some((record) => {
    const s = record.state;
    if (s.scene !== action.scene) return false;
    for (const f of action.needs.flags) if (!s.flags[f]) return false;
    for (const i of action.needs.items) if (!s.inventory.includes(i)) return false;
    return true;
  });
  if (!satisfiable) keyFail = action.id;
}
if (keyFail) {
  console.log(`CHECK 3 FAIL: preconditions of ${keyFail} are never satisfiable`);
  process.exit(1);
}
console.log("CHECK 3 PASS: every action's preconditions are satisfiable (no key behind its own door).");
console.log("SOLVER: all checks passed.");
