// Seeded randomness: every cast, bite and fight draws from one mulberry32
// stream, so a fixed ?seed= replays the same day and screenshots render the
// same frame on every machine.

export function hashSeedText(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function createSeededRandom(seed) {
  let state = (typeof seed === "string" ? hashSeedText(seed) : seed >>> 0) || 1;
  function nextFloat() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    nextFloat,
    range(min, max) {
      return min + nextFloat() * (max - min);
    },
    int(min, max) {
      return min + Math.floor(nextFloat() * (max - min + 1));
    },
    chance(p) {
      return nextFloat() < p;
    },
    pick(list) {
      return list[Math.floor(nextFloat() * list.length)];
    },
    weightedPick(entries) {
      // entries: [{ value, weight }] with weight > 0
      let total = 0;
      for (const e of entries) total += e.weight;
      let roll = nextFloat() * total;
      for (const e of entries) {
        roll -= e.weight;
        if (roll <= 0) return e.value;
      }
      return entries[entries.length - 1].value;
    },
  };
}
