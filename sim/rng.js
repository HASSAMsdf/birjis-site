// Seeded pseudo-random numbers for the simulation (Node + browser).
// A small 32-bit generator in the mulberry32 style, written here: one 32-bit state word,
// a Weyl step, then two multiply-xorshift rounds. Same seed = same sequence everywhere.
// sim/ never calls Math.random: every random choice goes through one of these.

const GOLDEN = 0x6d2b79f5;

function toSeed(seed) {
  const n = Number(seed);
  if (!Number.isFinite(n)) return 1;
  return (Math.floor(n) >>> 0) || 1;
}

/**
 * createRng(seed) -> { next() in [0, 1), int(n) in 0..n-1, pick(arr), seed, state(), setState(s) }
 * `seed` is the starting seed; `state()` / `setState()` save and resume the exact position
 * (used by systems.serialize / restore).
 */
export function createRng(seed) {
  const start = toSeed(seed);
  let s = start;

  function next() {
    s = (s + GOLDEN) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function int(n) {
    const m = Math.floor(n);
    if (!(m > 0)) return 0;
    return Math.floor(next() * m);
  }

  function pick(arr) {
    if (!arr || arr.length === 0) return undefined;
    return arr[int(arr.length)];
  }

  return {
    next,
    int,
    pick,
    seed: start,
    state: () => s,
    setState: (v) => { s = Number(v) >>> 0; },
  };
}
