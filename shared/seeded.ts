/** A seeded random in [0, 1) (mulberry32), so "random" choices are the same each run: a test's, and
 *  each test manager's on the sim. */
export function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One of `list`, each as likely, from one call of `random`, a number in [0, 1); throws on an empty list. */
export function oneOf<T>(list: readonly T[], random: () => number): T {
  if (list.length === 0) throw new Error("There is nothing to choose from: the list is empty.");
  return list[Math.floor(random() * list.length)]!;
}
