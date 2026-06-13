/**
 * Seeded, deterministic pseudo-random number generator.
 *
 * Uses mulberry32 — a small, fast, well-distributed 32-bit PRNG. The point is
 * REPRODUCIBILITY: the same seed always yields the same wall, so games are
 * testable and replayable. This is NOT cryptographically secure; do not use it
 * for anything security-sensitive.
 *
 * Pure/functional usage: an {@link Rng} carries its own state and returns a new
 * value on each `next()` call (it mutates its internal counter, but is fully
 * determined by the seed — there is no global state).
 */

export interface Rng {
  /** Next float in [0, 1). */
  next(): number;
  /** Next integer in [0, maxExclusive). */
  nextInt(maxExclusive: number): number;
  /** Current internal state (for snapshotting / serialization). */
  state(): number;
}

/** Create a deterministic RNG from a 32-bit integer seed. */
export function createRng(seed: number): Rng {
  let a = seed >>> 0;
  const next = (): number => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    nextInt: (maxExclusive: number) => Math.floor(next() * maxExclusive),
    state: () => a >>> 0,
  };
}

/**
 * Return a new array that is a Fisher-Yates shuffle of `input` using `rng`.
 * Pure: does not mutate `input`.
 */
export function shuffle<T>(input: readonly T[], rng: Rng): T[] {
  const arr = input.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = rng.nextInt(i + 1);
    const tmp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = tmp;
  }
  return arr;
}
