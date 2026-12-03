// A small seeded random number generator (mulberry32): the same seed gives the same race,
// which is what makes the screenshot scenes repeatable and the autopilot sim deterministic.
export function createSeededRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick `count` distinct items from `list` without shuffling the list itself.
export function pickSome(random, list, count) {
  const copy = list.slice();
  const out = [];
  for (let i = 0; i < count && copy.length > 0; i += 1) {
    out.push(copy.splice(Math.floor(random() * copy.length), 1)[0]);
  }
  return out;
}
