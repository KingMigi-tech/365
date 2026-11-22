/** Mulberry32 — deterministic seeded PRNG for replay-fair scenarios. */
export function createRng(seed: number) {
  let t = seed >>> 0;
  return function next() {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/** Box–Muller using the seeded RNG. */
export function gaussian(rng: () => number) {
  let u = 0;
  let v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

/**
 * Pedagogical heavy-tail shock: mostly Gaussian, occasional larger jump.
 * Not a calibrated Lévy process — teaching tool only.
 */
export function fatTail(rng: () => number) {
  const z = gaussian(rng);
  if (rng() < 0.08) {
    const jump = (rng() < 0.5 ? -1 : 1) * (1.8 + rng() * 2.2);
    return z * 0.35 + jump;
  }
  return z;
}
