// A tiny seeded generator (mulberry32) so ?seed=N replays the same day of
// fishing — same weather, same bites — and screenshot scenes repeat exactly.
export function createRandom(seed) {
  let a = seed | 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (lo, hi) => lo + next() * (hi - lo);
  next.int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  next.pick = (list) => list[Math.floor(next() * list.length)];
  // Weighted pick over items with a numeric weight from `weightOf`.
  next.weighted = (list, weightOf) => {
    let total = 0;
    for (const item of list) total += weightOf(item);
    let roll = next() * total;
    for (const item of list) {
      roll -= weightOf(item);
      if (roll <= 0) return item;
    }
    return list[list.length - 1];
  };
  return next;
}
