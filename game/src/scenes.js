// THE SILT LANTERN — scene paintings and the hotspot data table.
//
// Three painted SVG scenes share one palette family (dusk teal ground,
// mustard hero, lantern amber as the brightest value). The hotspot table
// below is the single source of truth for the game and the solver test:
// every interaction names its preconditions and effects as data, so the
// reachability proof in tests/ runs against the same rules the player
// plays. Coordinates are stage pixels on the 1280x800 canvas.

export const STAGE_W = 1280;
export const STAGE_H = 800;

// ---------- item icons (inline SVG, drawn big enough to read at 256x160) ----------

// label: the permanent one-line caption under each inventory slot, short
// enough to stay distinct at 256x160. The wick reads as a tin with its
// white wick poking out of the lid — never a bare coil (that read as rope).
export const ITEMS = {
  key: {
    name: "BRASS KEY",
    label: "KEY",
    icon: `<svg viewBox="0 0 64 64"><circle cx="20" cy="32" r="11" fill="none" stroke="#e8a81c" stroke-width="7"/><rect x="29" y="28" width="26" height="8" rx="3" fill="#e8a81c"/><rect x="44" y="34" width="7" height="12" fill="#e8a81c"/><rect x="54" y="34" width="6" height="9" fill="#e8a81c"/></svg>`,
  },
  oil: {
    name: "OIL FLASK",
    label: "OIL FLASK",
    icon: `<svg viewBox="0 0 64 64"><rect x="26" y="6" width="12" height="9" rx="2" fill="#5b7a84"/><path d="M26 15 L38 15 L46 30 L46 54 Q46 58 42 58 L22 58 Q18 58 18 54 L18 30 Z" fill="#c4532e"/><path d="M21 38 L43 38 L43 54 Q43 55 42 55 L22 55 Q21 55 21 54 Z" fill="#ffc94d"/></svg>`,
  },
  wick: {
    name: "WICK TIN",
    label: "WICK TIN",
    icon: `<svg viewBox="0 0 64 64"><path d="M32 20 Q30 8 40 4" fill="none" stroke="#fff6e0" stroke-width="7" stroke-linecap="round"/><rect x="12" y="18" width="40" height="10" rx="4" fill="#5b7a84"/><rect x="15" y="28" width="34" height="30" rx="5" fill="#8a6a3b"/><rect x="15" y="36" width="34" height="6" fill="#a37c46"/><rect x="27" y="44" width="10" height="8" rx="2" fill="#fff6e0"/></svg>`,
  },
  crank: {
    name: "CRANK HANDLE",
    label: "CRANK",
    icon: `<svg viewBox="0 0 64 64"><rect x="10" y="28" width="30" height="9" rx="4" fill="#c4532e"/><rect x="34" y="12" width="9" height="25" rx="4" fill="#c4532e"/><rect x="34" y="6" width="22" height="10" rx="5" fill="#e8a81c"/><circle cx="14" cy="32" r="8" fill="#5b7a84"/></svg>`,
  },
  rope: {
    name: "ROPE",
    label: "ROPE",
    icon: `<svg viewBox="0 0 64 64"><circle cx="30" cy="34" r="18" fill="none" stroke="#c9a86a" stroke-width="8"/><circle cx="30" cy="34" r="8" fill="none" stroke="#c9a86a" stroke-width="6"/><path d="M44 20 Q56 12 58 22" fill="none" stroke="#c9a86a" stroke-width="6" stroke-linecap="round"/></svg>`,
  },
};

// ---------- hotspot data table ----------
// needs: flags/items that must hold. gives: items gained. sets: flags set.
// Each hotspot also carries its pill position, Nia's stand point, and the
// lines the engine speaks. Scene moves are plain data too.

export const SCENES = {
  yard: {
    title: "Lock-House Yard",
    niaStand: { x: 470, y: 690 },
    hotspots: [
      {
        id: "lantern", x: 872, y: 300, standX: 800,
        icon: "lantern", label: "LANTERN POST",
        tag: (s) => (s.flags.lantern_lit ? { text: "LIT", lit: true } : { text: "DARK" }),
        look: "The lock-house lantern. Cold glass, dry wick bed. It wants a wick and oil before it will burn.",
      },
      {
        id: "crate", x: 178, y: 505, standX: 300,
        icon: "crate", label: "CRATE", verb: "SEARCH",
        look: "A salt-stained crate. Something brass glints underneath the slats.",
      },
      {
        id: "barrel", x: 700, y: 490, standX: 645,
        icon: "barrel", label: "RAIN BARREL", verb: "SEARCH",
        glint: (s) => s.flags.lantern_lit || s.flags.hint_crank,
        // Quiet marker until the crank is revealed: nothing to find yet,
        // so the full SEARCH pill would promise what the state denies.
        quietWhen: (s) => !s.flags.crank_revealed,
        look: "Rain ticks on the barrel lid. The water inside is black and deep.",
      },
      {
        id: "shed", x: 1085, y: 380, standX: 1020,
        icon: "door", label: "SHED",
        tag: (s) => (s.flags.shed_unlocked ? { text: "UNLOCKED", lit: true } : { text: "LOCKED" }),
        look: "The pump shed. Oil, wicks and rope live in there — behind a brass padlock.",
      },
      {
        id: "miso", x: 222, y: 262, standX: 370,
        icon: "cat", label: "MISO", verb: "TALK",
        look: "Miso, harbour cat, sitting where she can watch the whole yard.",
      },
      {
        id: "gauge", x: 950, y: 505, standX: 950,
        icon: "gauge", label: "TIDE GAUGE",
        // Look-only dressing until lantern light makes it readable.
        quietWhen: (s) => !s.flags.lantern_lit,
        look: "The gauge post. In this light I can see the needle, not the numbers.",
      },
    ],
    nav: [{ to: "gate", x: 1215, y: 495, label: "TIDE GATE ›" }],
  },
  shed: {
    title: "Pump Shed",
    niaStand: { x: 420, y: 700 },
    hotspots: [
      {
        id: "oilcan", x: 545, y: 395, standX: 470,
        icon: "oilcan", label: "OIL CAN", verb: "TAKE",
        look: "The big oil can. Heavy, sloshing, exactly what the lantern wants.",
      },
      {
        id: "wicktin", x: 760, y: 300, standX: 700,
        icon: "wick", label: "WICK TIN", verb: "TAKE",
        look: "A fat tin of lamp wicks, coiled white and dry. Oversized for luck.",
      },
      {
        id: "ropecoil", x: 965, y: 420, standX: 905,
        icon: "rope", label: "ROPE", verb: "TAKE",
        look: "A good coil of mooring rope. The gate post could use a safety line.",
      },
      {
        id: "fusebox", x: 212, y: 330, standX: 320,
        icon: "fuse", label: "FUSE BOX",
        look: "The fuse box. Last winter it hummed. This winter it sulks. Not everything is a key, Nia.",
      },
      {
        id: "window", x: 1085, y: 250, standX: 1010,
        icon: "window", label: "WINDOW",
        look: "Through the glass: the cut is rising, and far off, the ferry's lights.",
      },
    ],
    nav: [{ to: "yard", x: 70, y: 560, label: "‹ YARD" }],
  },
  gate: {
    title: "Tide Gate",
    niaStand: { x: 520, y: 700 },
    hotspots: [
      {
        id: "wheel", x: 640, y: 305, standX: 560,
        icon: "wheel", label: "GATE WHEEL",
        tag: (s) => ({ text: s.flags.crank_fitted ? `CRANK ${s.crank}/3` : "NO CRANK", lit: s.flags.crank_fitted }),
        look: "The gate wheel. The socket is empty — it wants its crank handle.",
      },
      {
        id: "hook", x: 930, y: 270, standX: 820,
        icon: "lantern", label: "LANTERN HOOK",
        look: "The gate hook, where the lantern rides when the channel is open.",
      },
      {
        id: "gauge2", x: 975, y: 520, standX: 915,
        icon: "gauge", label: "WATER GAUGE",
        look: "The water gauge. Without lantern light the dial is just a pale disc.",
      },
      {
        id: "bell", x: 1050, y: 348, standX: 990,
        icon: "bell", label: "FERRY BELL", verb: "RING",
        look: "The ferry bell. Ring it when the channel is lit and open, not before.",
      },
      {
        id: "mooring", x: 330, y: 440, standX: 310,
        icon: "post", label: "MOORING POST",
        look: "The mooring post. A safety line here would finish the journal properly.",
      },
    ],
    nav: [{ to: "yard", x: 70, y: 560, label: "‹ YARD" }],
  },
};

// ---------- interaction rules (the solver reads these too) ----------
// An action fires when its preconditions hold. `use` names the item the
// player must apply; plain clicks use the hotspot's default action.

export const ACTIONS = [
  { id: "search_crate", scene: "yard", hotspot: "crate",
    needs: { flags: [], items: [] }, gives: ["key"], sets: [],
    line: "Under the slats — the brass key! The shed padlock won't stand a chance.",
    pop: "+ BRASS KEY", journal: 1 },
  { id: "unlock_shed", scene: "yard", hotspot: "shed", use: "key",
    needs: { flags: [], items: ["key"] }, gives: [], sets: ["shed_unlocked"],
    line: "The padlock clicks open. Oil, wick and rope, here I come.",
    pop: "UNLOCKED", journal: 1 },
  { id: "enter_shed", scene: "yard", hotspot: "shed",
    needs: { flags: ["shed_unlocked"], items: [] }, gives: [], sets: [], goto: "shed",
    line: "Into the pump shed. Mind the dripping beam." },
  { id: "take_oil", scene: "shed", hotspot: "oilcan",
    needs: { flags: [], items: [] }, gives: ["oil"], sets: [],
    line: "Got it. Now the wick.", pop: "+ OIL FLASK", journal: 1, feedback: true },
  { id: "take_wick", scene: "shed", hotspot: "wicktin",
    needs: { flags: [], items: [] }, gives: ["wick"], sets: [],
    line: "One fat wick, coiled and dry. The lantern will love this.", pop: "+ WICK TIN" },
  { id: "take_rope", scene: "shed", hotspot: "ropecoil",
    needs: { flags: [], items: [] }, gives: ["rope"], sets: [],
    line: "Rope. A safety line at the gate post, if I have a spare minute.", pop: "+ ROPE" },
  { id: "fit_wick", scene: "yard", hotspot: "lantern", use: "wick",
    needs: { flags: [], items: ["wick"] }, gives: [], sets: ["wick_fitted"],
    line: "Wick seated in the burner. Now oil, then a flame.", pop: "WICK FITTED" },
  { id: "pour_oil", scene: "yard", hotspot: "lantern", use: "oil",
    needs: { flags: [], items: ["oil"] }, gives: [], sets: ["oil_poured"], empties: "oil",
    line: "Oil poured to the line. The flask is empty — the can in the shed can refill it.", pop: "OIL POURED" },
  { id: "refill_oil", scene: "shed", hotspot: "oilcan", use: "oil",
    needs: { flags: ["oil_poured"], items: ["oil"] }, gives: [], sets: [], refills: "oil",
    line: "Flask topped up from the can. Waste not.", pop: "REFILLED" },
  { id: "light_lantern", scene: "yard", hotspot: "lantern",
    needs: { flags: ["wick_fitted", "oil_poured"], items: [] }, gives: [], sets: ["lantern_lit"],
    line: "It catches — look at that. The whole yard changes when the lantern burns.",
    pop: "LANTERN LIT", journal: 1, feedback: true },
  { id: "talk_miso", scene: "yard", hotspot: "miso",
    needs: { flags: [], items: [] }, gives: [], sets: ["hint_crank"], dialogue: "miso",
    line: "Miso has opinions. She always has opinions." },
  { id: "search_barrel", scene: "yard", hotspot: "barrel",
    needs: { flags: ["crank_revealed"], items: [] }, gives: ["crank"], sets: [],
    line: "There — the crank handle, sunk in the rainwater. Cold, heavy, perfect.",
    pop: "+ CRANK HANDLE", journal: 1 },
  { id: "fit_crank", scene: "gate", hotspot: "wheel", use: "crank",
    needs: { flags: [], items: ["crank"] }, gives: [], sets: ["crank_fitted"],
    line: "The crank seats into the socket with a solid clunk.", pop: "CRANK FITTED" },
  { id: "read_gauge", scene: "gate", hotspot: "gauge2",
    needs: { flags: ["lantern_lit"], items: [] }, gives: [], sets: ["gauge_read"],
    line: "By lantern light: SAFE — 3 TURNS. Three full turns of the wheel, no more.", pop: "3 TURNS" },
  { id: "crank_wheel", scene: "gate", hotspot: "wheel",
    needs: { flags: ["crank_fitted"], items: [] }, gives: [], sets: [], crank: true,
    line: "The gate groans. Water starts to move." },
  { id: "tie_rope", scene: "gate", hotspot: "mooring", use: "rope",
    needs: { flags: [], items: ["rope"] }, gives: [], sets: ["rope_tied"],
    line: "Safety line tied off, neat as you like. Journal complete.", pop: "ROPE TIED", journal: 1 },
  { id: "ring_bell", scene: "gate", hotspot: "bell",
    needs: { flags: ["gate_open", "lantern_lit"], items: [] }, gives: [], sets: ["bell_rung"],
    line: "There she is. Safe channel, Miso.", pop: "FERRY COMING", journal: 1, feedback: true },
];

// Derived flag: the crank reveal has two independent paths (Miso's hint
// or the lantern's glint), so skipping dialogue can never strand anyone.
export function refreshDerived(state) {
  state.flags.crank_revealed = Boolean(state.flags.hint_crank || state.flags.lantern_lit);
  state.flags.gate_open = state.crank >= 3;
  state.flags.won = Boolean(state.flags.bell_rung);
  // Journal = five logged objectives, always matching the visible state:
  // key found, shed open, oil + wick gathered, lantern lit, gate open.
  const inv = state.inventory;
  state.journal =
    (inv.includes("key") ? 1 : 0) +
    (state.flags.shed_unlocked ? 1 : 0) +
    (inv.includes("oil") && inv.includes("wick") ? 1 : 0) +
    (state.flags.lantern_lit ? 1 : 0) +
    (state.flags.gate_open ? 1 : 0);
}

export function actionAvailable(state, action) {
  if (state.scene !== action.scene) return false;
  for (const f of action.needs.flags) if (!state.flags[f]) return false;
  for (const i of action.needs.items) if (!state.inventory.includes(i)) return false;
  for (const g of action.gives) if (state.inventory.includes(g)) return false;
  for (const s of action.sets) if (state.flags[s] && s !== "hint_crank") return false;
  if (action.id === "crank_wheel" && state.crank >= 3) return false;
  if (action.id === "refill_oil" && !state.flags.oil_empty) return false;
  return true;
}

export function applyAction(state, action) {
  for (const g of action.gives) if (!state.inventory.includes(g)) state.inventory.push(g);
  for (const s of action.sets) state.flags[s] = true;
  if (action.empties) state.flags.oil_empty = true;
  if (action.refills) state.flags.oil_empty = false;
  if (action.crank) state.crank = Math.min(3, state.crank + 1);
  if (action.journal) state.journal = Math.min(5, state.journal + action.journal);
  if (action.goto) state.scene = action.goto;
  refreshDerived(state);
}

export function objectiveFor(state) {
  const f = state.flags;
  if (f.won) return "The ferry is coming through the lit channel. Shift complete.";
  if (f.gate_open) return "The gate is open. Ring the ferry bell.";
  if (f.crank_fitted) return f.gauge_read ? `Crank the gate wheel — ${3 - state.crank} turn(s) to go.` : "Read the water gauge by lantern light, then crank.";
  if (state.inventory.includes("crank")) return "Take the crank handle to the tide gate wheel.";
  if (f.lantern_lit) return "The lantern is lit. Find the crank handle — where the rain sings.";
  if (f.wick_fitted && f.oil_poured) return "Light the lantern.";
  if (f.wick_fitted || f.oil_poured) return "The lantern needs both a wick and oil.";
  if (state.inventory.includes("oil") && state.inventory.includes("wick")) return "Fit the wick and pour the oil at the lantern post.";
  if (state.inventory.includes("oil")) return "Pour the oil at the lantern post — and fetch a wick from the shed tin.";
  if (state.inventory.includes("wick")) return "Fit the wick at the lantern post — and fetch oil from the shed can.";
  if (f.shed_unlocked) return "In the shed: take the oil flask and a lamp wick.";
  if (state.inventory.includes("key")) return "Unlock the pump shed with the brass key.";
  return "Search the yard. The shed key is here somewhere.";
}

// ---------- hotspot icons (small inline SVGs, no emoji glyphs) ----------

export const ICONS = {
  lantern: `<svg viewBox="0 0 32 32"><rect x="13" y="3" width="6" height="4" fill="#5b7a84"/><path d="M10 7 L22 7 L24 24 L8 24 Z" fill="#ffc94d"/><rect x="9" y="24" width="14" height="4" rx="2" fill="#5b7a84"/></svg>`,
  crate: `<svg viewBox="0 0 32 32"><rect x="4" y="8" width="24" height="20" fill="#8a6a3b"/><path d="M4 8 L28 28 M28 8 L4 28" stroke="#5f4525" stroke-width="3"/></svg>`,
  barrel: `<svg viewBox="0 0 32 32"><path d="M8 5 L24 5 L26 27 L6 27 Z" fill="#3e6e7e"/><path d="M7 12 L25 12 M7 20 L25 20" stroke="#5b7a84" stroke-width="3"/></svg>`,
  door: `<svg viewBox="0 0 32 32"><rect x="8" y="4" width="16" height="25" rx="2" fill="#5f4525"/><circle cx="20" cy="17" r="2.4" fill="#e8a81c"/></svg>`,
  cat: `<svg viewBox="0 0 32 32"><path d="M8 12 L6 5 L13 9 L19 9 L26 5 L24 12 Q27 16 25 21 Q22 27 16 27 Q10 27 7 21 Q5 16 8 12 Z" fill="#d8d3c8"/><circle cx="12" cy="18" r="1.8" fill="#14333d"/><circle cx="20" cy="18" r="1.8" fill="#14333d"/></svg>`,
  gauge: `<svg viewBox="0 0 32 32"><circle cx="16" cy="15" r="11" fill="#fff6e0"/><path d="M16 15 L22 9" stroke="#c4532e" stroke-width="3" stroke-linecap="round"/><rect x="13" y="25" width="6" height="5" fill="#5b7a84"/></svg>`,
  oilcan: `<svg viewBox="0 0 32 32"><path d="M10 10 L20 10 L24 27 L8 27 Z" fill="#c4532e"/><path d="M20 10 L27 5 L29 8 L23 13 Z" fill="#5b7a84"/></svg>`,
  wick: `<svg viewBox="0 0 32 32"><path d="M16 11 Q15 4 21 2" fill="none" stroke="#fff6e0" stroke-width="4" stroke-linecap="round"/><rect x="6" y="10" width="20" height="5" rx="2" fill="#5b7a84"/><rect x="8" y="15" width="16" height="14" rx="3" fill="#8a6a3b"/></svg>`,
  rope: `<svg viewBox="0 0 32 32"><circle cx="15" cy="17" r="9" fill="none" stroke="#c9a86a" stroke-width="4"/><circle cx="15" cy="17" r="3.5" fill="none" stroke="#c9a86a" stroke-width="3"/></svg>`,
  fuse: `<svg viewBox="0 0 32 32"><rect x="7" y="5" width="18" height="22" rx="2" fill="#5b7a84"/><path d="M17 8 L11 17 L16 17 L14 25 L22 14 L17 14 Z" fill="#ffc94d"/></svg>`,
  window: `<svg viewBox="0 0 32 32"><rect x="6" y="5" width="20" height="22" fill="#3e6e7e"/><path d="M16 5 L16 27 M6 16 L26 16" stroke="#5b7a84" stroke-width="3"/></svg>`,
  wheel: `<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="11" fill="none" stroke="#c4532e" stroke-width="4"/><path d="M16 5 L16 27 M5 16 L27 16" stroke="#c4532e" stroke-width="3"/><circle cx="16" cy="16" r="3" fill="#e8a81c"/></svg>`,
  bell: `<svg viewBox="0 0 32 32"><path d="M16 5 Q24 5 24 15 L24 21 L27 25 L5 25 L8 21 L8 15 Q8 5 16 5 Z" fill="#e8a81c"/><circle cx="16" cy="28" r="2.6" fill="#c4532e"/></svg>`,
  post: `<svg viewBox="0 0 32 32"><rect x="13" y="4" width="6" height="24" rx="2" fill="#5f4525"/><path d="M8 12 Q16 17 24 12" fill="none" stroke="#c9a86a" stroke-width="3"/></svg>`,
};

// ---------- Nia (the silhouette that must read at 256x160) ----------
// Triangular rain hat + mustard oilskin coat. Face kept small, mostly in
// hat shadow with two dot eyes and a rust scarf (hero-mock fix 1).

export function paintNia(lit) {
  const rim = lit ? "#ffe9a8" : "none";
  return `<svg width="300" height="430" viewBox="0 0 300 430">
  <ellipse cx="150" cy="418" rx="95" ry="12" fill="rgba(0,0,0,0.35)"/>
  <path d="M150 18 L262 128 L38 128 Z" fill="#e8a81c"/>
  <path d="M150 18 L262 128 L150 128 Z" fill="#d1961a"/>
  <rect x="30" y="122" width="240" height="14" rx="7" fill="#b97f14"/>
  <path d="M118 136 L182 136 L176 176 L124 176 Z" fill="#8a5a3b"/>
  <circle cx="138" cy="158" r="4.5" fill="#14333d"/>
  <circle cx="162" cy="158" r="4.5" fill="#14333d"/>
  <path d="M112 178 L188 178 L196 206 L104 206 Z" fill="#c4532e"/>
  <path d="M96 206 L204 206 L232 392 L68 392 Z" fill="#e8a81c"/>
  <path d="M150 206 L204 206 L232 392 L150 392 Z" fill="#d1961a"/>
  <path d="M96 250 L60 330 L86 342 L108 278 Z" fill="#d1961a"/>
  <path d="M204 250 L240 330 L214 342 L192 278 Z" fill="#c98d16"/>
  <circle cx="74" cy="344" r="13" fill="#8a5a3b"/>
  <circle cx="226" cy="344" r="13" fill="#8a5a3b"/>
  <rect x="140" y="232" width="20" height="26" rx="4" fill="#b97f14"/>
  <rect x="92" y="390" width="46" height="30" rx="6" fill="#14333d"/>
  <rect x="162" y="390" width="46" height="30" rx="6" fill="#14333d"/>
  ${lit ? `<path d="M262 128 L232 392 L204 392 L236 140 Z" fill="${rim}" opacity="0.35"/>` : ""}
</svg>`;
}

// ---------- scene paintings ----------

function skyGrad(id, top, bottom) {
  return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/>
  </linearGradient>`;
}

export function paintYard(state) {
  const lit = state.flags.lantern_lit;
  const glint = state.flags.crank_revealed && !state.inventory.includes("crank");
  return `<svg viewBox="0 0 1280 800">
  <defs>
    ${skyGrad("sky", "#0f2b36", "#1e4a56")}
    <radialGradient id="halo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#ffe9a8" stop-opacity="${lit ? 0.85 : 0.22}"/>
      <stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1280" height="800" fill="url(#sky)"/>
  <path d="M0 210 Q320 170 640 205 T1280 195 L1280 800 L0 800 Z" fill="#173c47"/>
  <path d="M0 640 L1280 615 L1280 800 L0 800 Z" fill="#24444e"/>
  <path d="M0 640 L1280 615" stroke="#7fa3ad" stroke-width="4"/>
  <path d="M60 700 Q300 688 560 696 M700 726 Q950 714 1220 722" stroke="#3e6e7e" stroke-width="7" fill="none" stroke-linecap="round"/>
  <path d="M0 640 L1280 615 L1280 660 L0 685 Z" fill="#2c525e"/>
  <g>
    <rect x="920" y="230" width="300" height="260" fill="#2a4a55"/>
    <path d="M900 235 L1070 150 L1240 235 Z" fill="#173c47"/>
    <rect x="1032" y="330" width="76" height="160" fill="#5f4525"/>
    <rect x="1032" y="330" width="76" height="160" fill="none" stroke="#3d2b15" stroke-width="5"/>
    <circle cx="1092" cy="415" r="6" fill="#e8a81c"/>
    <rect x="950" y="285" width="62" height="58" fill="${lit ? "#8a6a2e" : "#a37c33"}" opacity="0.75"/>
    <path d="M981 285 L981 343 M950 314 L1012 314" stroke="#173c47" stroke-width="5"/>
    <rect x="1150" y="285" width="48" height="44" fill="#22424d"/>
  </g>
  <g stroke="#173c47" stroke-width="10">
    <path d="M40 470 L560 455"/>
    <path d="M90 420 L90 500 M200 416 L200 496 M310 412 L310 492 M420 408 L420 488 M530 404 L530 484"/>
  </g>
  <g>
    <path d="M258 388 Q258 362 284 362 L296 344 L304 362 Q330 362 330 388 L330 410 L258 410 Z" fill="#d8d3c8"/>
    <circle cx="282" cy="386" r="4" fill="#14333d"/><circle cx="306" cy="386" r="4" fill="#14333d"/>
    <path d="M330 402 Q362 396 360 372" fill="none" stroke="#d8d3c8" stroke-width="9" stroke-linecap="round"/>
  </g>
  <g>
    <rect x="852" y="330" width="16" height="310" fill="#0f2b36"/>
    <circle cx="860" cy="285" r="${lit ? 150 : 105}" fill="url(#halo)"/>
    <path d="M812 210 L908 210 L920 330 L800 330 Z" fill="${lit ? "#ffc94d" : "#2c525e"}" stroke="#e8a81c" stroke-width="7"/>
    <path d="M860 232 L860 308 M824 214 L836 326 M896 214 L884 326" stroke="#173c47" stroke-width="5"/>
    ${lit ? `<path d="M860 252 Q846 278 860 300 Q874 278 860 252 Z" fill="#fff6e0"/>` : ""}
    <rect x="838" y="196" width="44" height="16" rx="5" fill="#5b7a84"/>
    ${lit ? `<path d="M920 240 L1280 330 L1280 470 L920 320 Z" fill="#ffe9a8" opacity="0.16"/>` : ""}
  </g>
  <g>
    <rect x="140" y="540" width="150" height="110" fill="#8a6a3b"/>
    <path d="M140 540 L290 650 M290 540 L140 650" stroke="#5f4525" stroke-width="9"/>
    <path d="M132 540 L298 540 L288 522 L142 522 Z" fill="#a37c46"/>
    <path d="M142 522 L288 522" stroke="#5f4525" stroke-width="5"/>
    ${state.inventory.includes("key") ? "" : `<path d="M300 640 q14 -10 24 0" stroke="#e8a81c" stroke-width="5" fill="none"/>`}
  </g>
  <g>
    <path d="M662 512 L738 512 L746 640 L654 640 Z" fill="#3e6e7e"/>
    <ellipse cx="700" cy="512" rx="38" ry="9" fill="#5b7a84"/>
    <path d="M658 552 L742 552 M656 596 L744 596" stroke="#5b7a84" stroke-width="7"/>
    ${glint ? `<path d="M700 470 l7 18 l18 7 l-18 7 l-7 18 l-7 -18 l-18 -7 l18 -7 Z" fill="#ffe9a8"/>` : ""}
  </g>
  <g>
    <rect x="996" y="520" width="14" height="125" fill="#0f2b36"/>
    <circle cx="1003" cy="505" r="26" fill="#fff6e0"/>
    <path d="M1003 505 L1017 490" stroke="#c4532e" stroke-width="5" stroke-linecap="round"/>
  </g>
</svg>`;
}

export function paintShed(state) {
  const hasOil = state.inventory.includes("oil");
  return `<svg viewBox="0 0 1280 800">
  <defs>${skyGrad("wall", "#2c3a30", "#1c2a22")}</defs>
  <rect width="1280" height="800" fill="url(#wall)"/>
  <path d="M0 640 L1280 640 L1280 800 L0 800 Z" fill="#24352a"/>
  <path d="M0 640 L1280 640" stroke="#3d5244" stroke-width="5"/>
  <g>
    <rect x="1028" y="168" width="118" height="150" fill="#3e6e7e"/>
    <path d="M1028 275 Q1087 258 1146 275 L1146 318 L1028 318 Z" fill="#1e4a56"/>
    <path d="M1087 168 L1087 318 M1028 243 L1146 243" stroke="#5b7a84" stroke-width="7"/>
    <rect x="1020" y="160" width="134" height="166" fill="none" stroke="#5f4525" stroke-width="9"/>
    <circle cx="1108" cy="228" r="7" fill="#ffe9a8"/><circle cx="1124" cy="236" r="5" fill="#ffe9a8"/>
  </g>
  <g>
    <rect x="330" y="470" width="520" height="26" fill="#5f4525"/>
    <rect x="355" y="496" width="24" height="150" fill="#4a371d"/>
    <rect x="800" y="496" width="24" height="150" fill="#4a371d"/>
    <rect x="330" y="440" width="520" height="12" fill="#7a5a33"/>
  </g>
  <g>
    <rect x="640" y="290" width="300" height="18" fill="#5f4525"/>
    <rect x="655" y="308" width="16" height="60" fill="#4a371d"/>
    <rect x="910" y="308" width="16" height="60" fill="#4a371d"/>
  </g>
  <g>
    <path d="M470 470 L478 392 L540 392 L552 470 Z" fill="#c4532e"/>
    <path d="M540 392 L586 362 L598 378 L556 408 Z" fill="#5b7a84"/>
    <rect x="492" y="376" width="36" height="18" rx="5" fill="#5b7a84"/>
    ${hasOil ? `<path d="M484 428 L540 428 L544 466 L480 466 Z" fill="#ffc94d" opacity="0.85"/>` : ""}
  </g>
  <g>
    <path d="M760 224 Q754 196 776 186" fill="none" stroke="#fff6e0" stroke-width="11" stroke-linecap="round"/>
    <rect x="704" y="222" width="112" height="17" rx="6" fill="#5b7a84"/>
    <rect x="712" y="239" width="96" height="51" rx="8" fill="#8a6a3b"/>
    <rect x="712" y="254" width="96" height="9" fill="#a37c46"/>
  </g>
  <g>
    <circle cx="965" cy="452" r="34" fill="none" stroke="#c9a86a" stroke-width="13"/>
    <circle cx="965" cy="452" r="15" fill="none" stroke="#c9a86a" stroke-width="9"/>
    <rect x="920" y="486" width="90" height="14" fill="#5f4525"/>
  </g>
  <g>
    <rect x="212" y="272" width="76" height="108" rx="8" fill="#5b7a84"/>
    <path d="M256 284 L238 322 L252 322 L244 358 L270 312 L254 312 Z" fill="#ffc94d"/>
    <rect x="196" y="380" width="108" height="14" fill="#4a371d"/>
  </g>
  <path d="M120 120 Q640 60 1160 120" stroke="#4a371d" stroke-width="14" fill="none"/>
  <path d="M640 92 L640 150" stroke="#4a371d" stroke-width="8"/>
  <circle cx="640" cy="172" r="26" fill="#ffe9a8" opacity="0.9"/>
  <circle cx="640" cy="172" r="70" fill="#ffe9a8" opacity="0.12"/>
</svg>`;
}

export function paintGate(state) {
  const lit = state.flags.lantern_lit;
  const open = state.flags.gate_open;
  const won = state.flags.won;
  const gateShift = open ? 150 : 0;
  return `<svg viewBox="0 0 1280 800">
  <defs>
    ${skyGrad("gsky", "#0f2b36", "#1e4a56")}
    <radialGradient id="beam" cx="0" cy="0.5" r="1">
      <stop offset="0" stop-color="#ffe9a8" stop-opacity="0.5"/>
      <stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1280" height="800" fill="url(#gsky)"/>
  <path d="M0 520 L1280 500 L1280 800 L0 800 Z" fill="#173c47"/>
  <path d="M0 520 L1280 500" stroke="#7fa3ad" stroke-width="4"/>
  <path d="M40 600 Q300 585 560 595 M760 640 Q1020 628 1240 638 M120 690 Q420 678 720 686" stroke="#3e6e7e" stroke-width="7" fill="none" stroke-linecap="round"/>
  <g>
    <rect x="330" y="250" width="26" height="300" fill="#0f2b36"/>
    <rect x="920" y="250" width="26" height="300" fill="#0f2b36"/>
    <rect x="318" y="232" width="640" height="24" fill="#2a4a55"/>
    <g transform="translate(${-gateShift} 0)">
      <rect x="356" y="256" width="282" height="294" fill="#2c525e"/>
      <path d="M380 256 L380 550 M440 256 L440 550 M500 256 L500 550 M560 256 L560 550" stroke="#173c47" stroke-width="9"/>
      <path d="M356 330 L638 330 M356 470 L638 470" stroke="#173c47" stroke-width="9"/>
    </g>
    <g transform="translate(${gateShift} 0)">
      <rect x="638" y="256" width="282" height="294" fill="#2c525e"/>
      <path d="M700 256 L700 550 M760 256 L760 550 M820 256 L820 550 M880 256 L880 550" stroke="#173c47" stroke-width="9"/>
      <path d="M638 330 L920 330 M638 470 L920 470" stroke="#173c47" stroke-width="9"/>
    </g>
    ${open ? `<path d="M560 550 Q640 520 720 550 Q640 580 560 550 Z" fill="#7fa3ad" opacity="0.7"/>
    <path d="M520 585 Q640 555 760 585" stroke="#a8c6cf" stroke-width="8" fill="none" stroke-linecap="round"/>` : ""}
  </g>
  <g>
    <circle cx="640" cy="430" r="86" fill="none" stroke="#c4532e" stroke-width="17"/>
    <path d="M640 344 L640 516 M554 430 L726 430 M580 370 L700 490 M700 370 L580 490" stroke="#c4532e" stroke-width="12"/>
    <circle cx="640" cy="430" r="24" fill="#e8a81c"/>
    ${state.flags.crank_fitted ? `<path d="M640 430 L706 364 L750 364" stroke="#e8a81c" stroke-width="15" fill="none" stroke-linecap="round"/>` : ""}
  </g>
  <g>
    <rect x="862" y="330" width="14" height="220" fill="#0f2b36"/>
    <path d="M838 250 L900 250 L908 330 L830 330 Z" fill="${lit ? "#ffc94d" : "#2c525e"}" stroke="#e8a81c" stroke-width="6"/>
    ${lit ? `<path d="M908 262 L1280 350 L1280 560 L908 320 Z" fill="url(#beam)"/>` : ""}
  </g>
  <g>
    <path d="M1050 250 L1050 300" stroke="#5b7a84" stroke-width="8"/>
    <path d="M1050 300 Q1082 300 1082 336 L1082 356 L1092 368 L1008 368 L1018 356 L1018 336 Q1018 300 1050 300 Z" fill="#e8a81c"/>
    <circle cx="1050" cy="378" r="9" fill="#c4532e"/>
    ${won ? `<path d="M1110 300 Q1140 340 1110 380 M1132 282 Q1180 340 1132 398" stroke="#ffe9a8" stroke-width="6" fill="none" stroke-linecap="round"/>` : ""}
  </g>
  <g>
    <rect x="966" y="486" width="13" height="110" fill="#0f2b36"/>
    <circle cx="972" cy="472" r="24" fill="#fff6e0"/>
    <path d="M972 472 L985 458" stroke="#c4532e" stroke-width="5" stroke-linecap="round"/>
  </g>
  <g>
    <rect x="228" y="470" width="22" height="130" rx="6" fill="#5f4525"/>
    ${state.flags.rope_tied ? `<path d="M228 505 Q300 535 380 515" stroke="#c9a86a" stroke-width="8" fill="none"/>` : ""}
  </g>
  ${won ? `<g>
    <path d="M940 545 L1210 545 L1170 600 L980 600 Z" fill="#0f2b36"/>
    <rect x="1005" y="492" width="130" height="56" fill="#173c47"/>
    <rect x="1022" y="506" width="22" height="20" fill="#ffe9a8"/>
    <rect x="1058" y="506" width="22" height="20" fill="#ffe9a8"/>
    <rect x="1094" y="506" width="22" height="20" fill="#ffe9a8"/>
    <path d="M1070 492 L1070 438" stroke="#5b7a84" stroke-width="7"/>
    <path d="M1070 438 L1104 456 L1070 456 Z" fill="#c4532e"/>
  </g>` : ""}
</svg>`;
}

export const PAINTERS = { yard: paintYard, shed: paintShed, gate: paintGate };
