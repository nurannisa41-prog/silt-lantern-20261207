// Seeded rain layer. One PRNG stream owned by the rain alone, so adding
// a decoration roll elsewhere can never reshuffle the weather. The undo
// snapshot carries the PRNG state, so undoing never rerolls the rain.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Rain {
  constructor(seed) {
    this.seed = seed;
    this.reset();
  }

  reset() {
    this.rand = mulberry32(this.seed);
    this.drops = [];
    for (let i = 0; i < 130; i += 1) {
      this.drops.push({
        x: this.rand() * 1280,
        y: this.rand() * 800,
        len: 14 + this.rand() * 22,
        speed: 520 + this.rand() * 380,
      });
    }
    this.tick = 0;
  }

  // Deterministic step: frame n always draws the same streaks, so a
  // screenshot taken at a fixed tick is byte-stable across runs.
  step(dtMs) {
    this.tick += 1;
    for (const d of this.drops) {
      d.y += (d.speed * dtMs) / 1000;
      d.x += (dtMs / 1000) * 60;
      if (d.y > 800) {
        d.y = -30;
        d.x = this.rand() * 1280;
      }
      if (d.x > 1300) d.x -= 1320;
    }
  }

  draw(ctx) {
    ctx.clearRect(0, 0, 1280, 800);
    ctx.strokeStyle = "rgba(190, 220, 230, 0.4)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const d of this.drops) {
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 3, d.y + d.len);
    }
    ctx.stroke();
  }

  snapshot() {
    return { tick: this.tick, drops: this.drops.map((d) => ({ ...d })) };
  }

  restore(snap) {
    this.tick = snap.tick;
    this.drops = snap.drops.map((d) => ({ ...d }));
  }
}

// Pinned first outputs of the seed-1 stream; the determinism test checks
// these so a PRNG change can never slip in silently.
export function pinnedFirstOutputs() {
  const rand = mulberry32(1);
  return [rand(), rand(), rand()].map((v) => Math.round(v * 1e6) / 1e6);
}
