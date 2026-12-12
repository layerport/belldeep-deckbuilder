// Seeded randomness for BELLDEEP.
//
// One mulberry32 stream per run, created from the run's seed, so a run (and
// every screenshot staged from it) is reproducible from `?seed=`. All
// gameplay rolls — map layout, enemy health, intents, rewards — go through
// the run's stream. Nothing gameplay-related uses Math.random.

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

// A stream seeded from the clock, for ordinary (unseeded) play.
export function randomStream() {
  return mulberry32((Date.now() ^ 0x9e3779b9) >>> 0);
}

export function range(rng, min, max) {
  return min + rng() * (max - min);
}

export function intIn(rng, min, max) {
  return Math.floor(range(rng, min, max + 1));
}

export function pickFrom(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

export function shuffleWith(rng, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

// Weighted choice over [value, weight] pairs.
export function weighted(rng, pairs) {
  let total = 0;
  for (const [, weight] of pairs) total += weight;
  let roll = rng() * total;
  for (const [value, weight] of pairs) {
    roll -= weight;
    if (roll <= 0) return value;
  }
  return pairs[pairs.length - 1][0];
}
