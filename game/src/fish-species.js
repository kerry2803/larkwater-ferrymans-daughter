// Sixteen original Larkwater species. Each carries its own silhouette
// (body depth, tail, fin, pattern), a home in the spot x phase x weather
// table, a weight range, a price and a fight temperament. Rarity is never
// colour alone: every tier has an icon and a word.

export const RARITIES = {
  common: { id: "common", label: "COMMON", icon: "●", color: "#b9c9c2", priceMul: 1 },
  uncommon: { id: "uncommon", label: "UNCOMMON", icon: "▲", color: "#7fd08c", priceMul: 1.8 },
  rare: { id: "rare", label: "RARE", icon: "★", color: "#ffc857", priceMul: 3.4 },
  legendary: { id: "legendary", label: "LEGENDARY", icon: "◆", color: "#ff8fab", priceMul: 7 },
};

// shape: depth = body height / length, tail: fork|round|point|eel,
// pattern: plain|stripes|spots|bands|glow, fin: dorsal height factor.
export const SPECIES = [
  { id: "dock-minnow", name: "Dock Minnow", rarity: "common", spots: ["dock"], phases: ["dawn", "morning", "midday", "dusk"], weathers: ["clear", "breeze"], bands: ["near", "mid"], weightKg: [0.08, 0.4], coinsPerKg: 9, fight: 0.25, shape: { depth: 0.26, tail: "fork", pattern: "plain", fin: 0.4 }, colors: { back: "#7d9b8a", belly: "#e8f0e2", accent: "#4c6b5a" } },
  { id: "plank-perch", name: "Plank Perch", rarity: "common", spots: ["dock", "reedbay"], phases: ["morning", "midday", "dusk"], weathers: ["clear", "breeze", "rain"], bands: ["near", "mid"], weightKg: [0.3, 1.6], coinsPerKg: 14, fight: 0.45, shape: { depth: 0.42, tail: "round", pattern: "bands", fin: 0.8 }, colors: { back: "#5d7d4f", belly: "#e6e3b8", accent: "#33482a" } },
  { id: "reed-darter", name: "Reed Darter", rarity: "common", spots: ["reedbay"], phases: ["dawn", "morning", "dusk"], weathers: ["breeze", "mist"], bands: ["near", "mid"], weightKg: [0.15, 0.7], coinsPerKg: 12, fight: 0.4, shape: { depth: 0.22, tail: "point", pattern: "stripes", fin: 0.3 }, colors: { back: "#8a9a3b", belly: "#f2f0c9", accent: "#5c6b24" } },
  { id: "willow-carp", name: "Willow Carp", rarity: "uncommon", spots: ["reedbay", "dock"], phases: ["morning", "midday", "dusk"], weathers: ["clear", "rain"], bands: ["mid", "far"], weightKg: [1.2, 5.5], coinsPerKg: 16, fight: 0.7, shape: { depth: 0.46, tail: "round", pattern: "spots", fin: 0.5 }, colors: { back: "#a67c3d", belly: "#f4e3bb", accent: "#7a5626" } },
  { id: "silt-catfish", name: "Silt Catfish", rarity: "uncommon", spots: ["reedbay", "hollow"], phases: ["dusk", "night"], weathers: ["rain", "mist", "clear"], bands: ["mid", "far"], weightKg: [1.5, 7.0], coinsPerKg: 18, fight: 0.85, shape: { depth: 0.34, tail: "round", pattern: "plain", fin: 0.25 }, colors: { back: "#4e5a63", belly: "#c9cfc4", accent: "#2e383f" } },
  { id: "emberfin-pike", name: "Emberfin Pike", rarity: "rare", spots: ["reedbay", "hollow"], phases: ["dawn", "dusk"], weathers: ["breeze", "clear"], bands: ["mid", "far"], weightKg: [2.0, 8.5], coinsPerKg: 26, fight: 1.15, shape: { depth: 0.24, tail: "fork", pattern: "spots", fin: 0.35 }, colors: { back: "#3f6b4f", belly: "#f7e8c3", accent: "#e86a33" } },
  { id: "glass-eel", name: "Glass Eel", rarity: "uncommon", spots: ["hollow", "dock"], phases: ["night", "dawn"], weathers: ["mist", "clear"], bands: ["far", "mid"], weightKg: [0.4, 1.8], coinsPerKg: 30, fight: 0.6, shape: { depth: 0.13, tail: "eel", pattern: "glow", fin: 0.12 }, colors: { back: "#9fc6c9", belly: "#eefbfb", accent: "#5e9aa3" } },
  { id: "chapel-trout", name: "Chapel Trout", rarity: "rare", spots: ["hollow"], phases: ["morning", "midday"], weathers: ["clear", "breeze"], bands: ["far"], weightKg: [0.8, 3.2], coinsPerKg: 34, fight: 0.95, shape: { depth: 0.3, tail: "fork", pattern: "spots", fin: 0.55 }, colors: { back: "#5b7fa6", belly: "#fdf3e0", accent: "#c2543a" } },
  { id: "lantern-goby", name: "Lantern Goby", rarity: "uncommon", spots: ["dock", "hollow"], phases: ["night", "dusk"], weathers: ["clear", "mist"], bands: ["near", "mid"], weightKg: [0.2, 0.9], coinsPerKg: 24, fight: 0.35, shape: { depth: 0.38, tail: "round", pattern: "glow", fin: 0.7 }, colors: { back: "#6b5b95", belly: "#ffe9b8", accent: "#ffb84d" } },
  { id: "storm-bream", name: "Storm Bream", rarity: "uncommon", spots: ["dock", "reedbay", "hollow"], phases: ["midday", "dusk", "morning"], weathers: ["rain"], bands: ["mid", "far"], weightKg: [0.9, 4.2], coinsPerKg: 20, fight: 0.8, shape: { depth: 0.55, tail: "fork", pattern: "bands", fin: 0.9 }, colors: { back: "#546e8a", belly: "#e9eef2", accent: "#31465c" } },
  { id: "mist-heron-fish", name: "Mist Heronfish", rarity: "rare", spots: ["reedbay"], phases: ["dawn"], weathers: ["mist"], bands: ["mid", "far"], weightKg: [1.0, 3.8], coinsPerKg: 38, fight: 1.0, shape: { depth: 0.28, tail: "point", pattern: "stripes", fin: 1.0 }, colors: { back: "#a8b8c4", belly: "#ffffff", accent: "#5d7a8c" } },
  { id: "copper-roach", name: "Copper Roach", rarity: "common", spots: ["dock", "reedbay", "hollow"], phases: ["dawn", "morning", "midday", "dusk", "night"], weathers: ["clear", "breeze", "rain", "mist"], bands: ["near", "mid", "far"], weightKg: [0.25, 1.4], coinsPerKg: 11, fight: 0.4, shape: { depth: 0.36, tail: "fork", pattern: "plain", fin: 0.5 }, colors: { back: "#b07a45", belly: "#fbeed3", accent: "#7d5227" } },
  { id: "velvet-sturgeon", name: "Velvet Sturgeon", rarity: "rare", spots: ["hollow"], phases: ["dusk", "night", "dawn"], weathers: ["rain", "mist", "clear"], bands: ["far"], weightKg: [6, 22], coinsPerKg: 30, fight: 1.5, shape: { depth: 0.3, tail: "point", pattern: "bands", fin: 0.3 }, colors: { back: "#3c4450", belly: "#d8d2c0", accent: "#232a33" } },
  { id: "sunspill-dace", name: "Sunspill Dace", rarity: "uncommon", spots: ["dock"], phases: ["midday", "morning"], weathers: ["clear"], bands: ["near"], weightKg: [0.12, 0.55], coinsPerKg: 22, fight: 0.3, shape: { depth: 0.3, tail: "fork", pattern: "stripes", fin: 0.45 }, colors: { back: "#d9a441", belly: "#fff6d8", accent: "#a8741f" } },
  { id: "old-lanternjaw", name: "Old Lanternjaw", rarity: "legendary", spots: ["hollow"], phases: ["night"], weathers: ["rain", "mist"], bands: ["far"], weightKg: [12, 26], coinsPerKg: 52, fight: 1.9, shape: { depth: 0.4, tail: "round", pattern: "glow", fin: 0.6 }, colors: { back: "#2e4055", belly: "#ffe2a8", accent: "#ffb84d" } },
  { id: "pale-moonmother", name: "Pale Moonmother", rarity: "legendary", spots: ["reedbay", "hollow"], phases: ["night", "dawn"], weathers: ["clear", "mist"], bands: ["far", "mid"], weightKg: [5, 14], coinsPerKg: 58, fight: 1.6, shape: { depth: 0.5, tail: "round", pattern: "spots", fin: 0.85 }, colors: { back: "#cfd8e6", belly: "#ffffff", accent: "#8fa3c4" } },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

// The pool that can bite here, now, at this cast distance, on this bait.
// Weight falls with rarity; bait and weather bend it further.
export function speciesPool({ spotId, phaseId, weatherId, band, bait }) {
  const rarityWeight = { common: 46, uncommon: 26, rare: 11, legendary: 2.2 };
  const entries = [];
  for (const sp of SPECIES) {
    if (!sp.spots.includes(spotId)) continue;
    if (!sp.phases.includes(phaseId)) continue;
    if (!sp.bands.includes(band)) continue;
    let weight = rarityWeight[sp.rarity];
    if (sp.weathers.includes(weatherId)) weight *= 1.9;
    else weight *= 0.32;
    if (bait) {
      if (bait.id === "glow-grub" && (band === "far" || sp.shape.pattern === "glow")) weight *= 1.8;
      if (bait.id === "ember-moth" && (phaseId === "dusk" || phaseId === "night") && sp.rarity !== "common") weight *= 1.9;
      if (bait.id === "bread-crumb" && sp.rarity === "common") weight *= 1.5;
    }
    entries.push({ value: sp, weight });
  }
  if (entries.length === 0) {
    // Copper Roach is everywhere; the lake never leaves a cast empty.
    entries.push({ value: speciesById("copper-roach"), weight: 1 });
  }
  return entries;
}

export function rollCatch(rng, context) {
  const pool = speciesPool(context);
  const species = rng.weightedPick(pool);
  const [lo, hi] = species.weightKg;
  // Weight skews small; a perfect cast nudges it up.
  const skew = Math.pow(rng.nextFloat(), 1.35);
  const bonus = context.accuracyGrade === "perfect" ? 0.18 : context.accuracyGrade === "good" ? 0.07 : 0;
  const weightKg = lo + (hi - lo) * Math.min(1, skew + bonus * rng.nextFloat());
  const rarity = RARITIES[species.rarity];
  const price = Math.max(1, Math.round(weightKg * species.coinsPerKg * rarity.priceMul));
  return { species, weightKg, price, rarity };
}

// Drawn length in pixels for a fish of this weight: weight reads at a glance.
export function fishLengthPx(species, weightKg) {
  const [lo, hi] = species.weightKg;
  const t = Math.max(0, Math.min(1, (weightKg - lo) / Math.max(0.01, hi - lo)));
  return 46 + t * 150 + Math.min(60, weightKg * 2.2);
}
