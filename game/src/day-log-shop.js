// The day ledger and Sella's tackle shop. Every landed fish is counted in
// the log with its weight and price; selling the day's catch funds gear
// that changes the next cast (rod range, bait targets, reel window).

export const RODS = [
  { id: "willow-rod", name: "Willow Rod", rangeM: 62, price: 0, blurb: "Sella's grandfather's rod. Reaches mid water." },
  { id: "ash-rod", name: "Ash Long Rod", rangeM: 88, price: 260, blurb: "Reaches the far deep from any spot." },
  { id: "tideglass-rod", name: "Tideglass Rod", rangeM: 118, price: 720, blurb: "Casts past the chapel bell. Far deep, always." },
];

export const BAITS = [
  { id: "bread-crumb", name: "Bread Crumb", price: 0, blurb: "Fast bites, common fish. Honest bait." },
  { id: "glow-grub", name: "Glow Grub", price: 180, blurb: "Draws deep and glowing species up." },
  { id: "ember-moth", name: "Ember Moth", price: 340, blurb: "Dusk and night rarities cannot resist it." },
];

export const REELS = [
  { id: "wooden-reel", name: "Wooden Reel", greenZone: [38, 74], price: 0, blurb: "A narrow green. Read the fish." },
  { id: "brass-reel", name: "Brass Reel", greenZone: [32, 80], price: 300, blurb: "A wider green, a calmer line." },
  { id: "lantern-reel", name: "Lantern Reel", greenZone: [26, 86], price: 780, blurb: "Forgiving drag for legendary fights." },
];

export const GEAR_SHELVES = [
  { id: "rod", title: "Rods — cast distance", items: RODS },
  { id: "bait", title: "Bait — who bites", items: BAITS },
  { id: "reel", title: "Reels — tension window", items: REELS },
];

export function gearById(shelfId, itemId) {
  const shelf = GEAR_SHELVES.find((s) => s.id === shelfId);
  return shelf.items.find((i) => i.id === itemId) || shelf.items[0];
}

export function createLedger() {
  return {
    coins: 40,
    owned: { rod: ["willow-rod"], bait: ["bread-crumb"], reel: ["wooden-reel"] },
    equipped: { rod: "willow-rod", bait: "bread-crumb", reel: "wooden-reel" },
    today: [], // { speciesId, name, rarity, weightKg, price, phaseId, spotId }
    lifetime: { fish: 0, kg: 0, coinsEarned: 0, bestKg: 0, speciesSeen: {} },
    records: {}, // speciesId -> heaviest kg
  };
}

export function equippedGear(ledger) {
  return {
    rod: gearById("rod", ledger.equipped.rod),
    bait: gearById("bait", ledger.equipped.bait),
    reel: gearById("reel", ledger.equipped.reel),
  };
}

// Count a landed fish. Returns flags for the catch card.
export function recordCatch(ledger, caught, context) {
  const entry = {
    speciesId: caught.species.id,
    name: caught.species.name,
    rarity: caught.species.rarity,
    weightKg: caught.weightKg,
    price: caught.price,
    phaseId: context.phaseId,
    spotId: context.spotId,
  };
  ledger.today.push(entry);
  const isNewSpecies = !ledger.lifetime.speciesSeen[entry.speciesId];
  ledger.lifetime.speciesSeen[entry.speciesId] = true;
  const prevRecord = ledger.records[entry.speciesId] || 0;
  const isRecord = entry.weightKg > prevRecord && prevRecord > 0;
  if (entry.weightKg > prevRecord) ledger.records[entry.speciesId] = entry.weightKg;
  ledger.lifetime.fish += 1;
  ledger.lifetime.kg += entry.weightKg;
  if (entry.weightKg > ledger.lifetime.bestKg) ledger.lifetime.bestKg = entry.weightKg;
  return { entry, isNewSpecies, isRecord };
}

export function dayTotals(ledger) {
  let kg = 0, worth = 0, best = null;
  for (const e of ledger.today) {
    kg += e.weightKg;
    worth += e.price;
    if (!best || e.weightKg > best.weightKg) best = e;
  }
  return { fish: ledger.today.length, kg, worth, best };
}

// Sell everything in today's log. Returns coins gained.
export function sellTodaysCatch(ledger) {
  const { worth } = dayTotals(ledger);
  ledger.coins += worth;
  ledger.lifetime.coinsEarned += worth;
  ledger.today = [];
  return worth;
}

// Buy (or equip an owned) gear item. Returns { ok, reason }.
export function buyOrEquip(ledger, shelfId, itemId) {
  const item = gearById(shelfId, itemId);
  if (ledger.owned[shelfId].includes(itemId)) {
    ledger.equipped[shelfId] = itemId;
    return { ok: true, reason: "equipped", item };
  }
  if (ledger.coins < item.price) {
    return { ok: false, reason: "not-enough-coins", item, shortBy: item.price - ledger.coins };
  }
  ledger.coins -= item.price;
  ledger.owned[shelfId].push(itemId);
  ledger.equipped[shelfId] = itemId;
  return { ok: true, reason: "bought", item };
}

export function collectionCount(ledger, totalSpecies) {
  return { seen: Object.keys(ledger.lifetime.speciesSeen).length, total: totalSpecies };
}
