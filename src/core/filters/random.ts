/** PRNG determinista (Mulberry32) para escurrimientos y variaciones reproducibles. */

export type Rng = () => number;

/** Devuelve una función que genera números pseudoaleatorios en [0, 1). */
export function createRng(seed: number): Rng {
  let state = (seed | 0) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Número real aleatorio en [min, max). */
export function randRange(rng: Rng, min: number, max: number): number {
  return min + rng() * (max - min);
}
