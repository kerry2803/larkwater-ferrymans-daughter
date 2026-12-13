// Deterministic headless proof that the loop can be won and lost:
// spot x phase x weather changes the species pool, gear changes the cast,
// a reader lands fish while a masher snaps the line, and the ledger math
// for the log and shop closes. Open index.html?autotest=1 to run it.

import { createSeededRandom } from "./seeded-random.js";
import { SPECIES, speciesPool, rollCatch } from "./fish-species.js";
import { resolveCast, bandForDistance } from "./cast-controller.js";
import { createFight, stepFight } from "./reel-tension.js";
import { createLedger, recordCatch, sellTodaysCatch, buyOrEquip, dayTotals, equippedGear } from "./day-log-shop.js";

function poolIds(context) {
  return speciesPool(context).map((e) => e.value.id).sort().join(",");
}

function simulateFight(policy, seed) {
  const rng = createSeededRandom(seed);
  const species = SPECIES.find((s) => s.id === "emberfin-pike");
  const fight = createFight({ species, weightKg: 5.2, distanceM: 52, reel: { greenZone: [38, 74] } });
  let t = 0;
  while (!fight.outcome && t < 90) {
    stepFight(fight, policy(fight, t), 1 / 30, rng);
    t += 1 / 30;
  }
  return fight;
}

export function runAutotests() {
  const results = [];
  const check = (name, ok, detail) => results.push({ name, ok: !!ok, detail });

  // 1. Spot x phase x weather moves the species pool.
  const dockMorning = poolIds({ spotId: "dock", phaseId: "morning", weatherId: "clear", band: "near", bait: null });
  const hollowNight = poolIds({ spotId: "hollow", phaseId: "night", weatherId: "rain", band: "far", bait: null });
  const reedDawnMist = poolIds({ spotId: "reedbay", phaseId: "dawn", weatherId: "mist", band: "mid", bait: null });
  check("spot/time/weather changes species pool",
    dockMorning !== hollowNight && reedDawnMist.includes("mist-heron-fish")
    && hollowNight.includes("old-lanternjaw") && !dockMorning.includes("old-lanternjaw"),
    `dock=${dockMorning} | hollow-night=${hollowNight}`);

  // 2. Gear changes the cast: same power, longer rod, farther band.
  const ledger = createLedger();
  const willow = equippedGear(ledger).rod;
  const short = resolveCast({ power: 0.8, accuracyErr: 0, rod: willow });
  ledger.coins = 5000;
  buyOrEquip(ledger, "rod", "tideglass-rod");
  const long = resolveCast({ power: 0.8, accuracyErr: 0, rod: equippedGear(ledger).rod });
  check("rod upgrade changes cast distance and band",
    long.distanceM > short.distanceM + 30 && long.band.id === "far",
    `willow ${short.distanceM}m/${short.band.id} -> tideglass ${long.distanceM}m/${long.band.id}`);
  check("wild accuracy lands short", resolveCast({ power: 0.9, accuracyErr: 0.95, rod: willow }).distanceM < 0.9 * willow.rangeM * 0.8,
    `wild=${resolveCast({ power: 0.9, accuracyErr: 0.95, rod: willow }).distanceM}m`);
  check("bands ordered near<mid<far",
    bandForDistance(10).id === "near" && bandForDistance(40).id === "mid" && bandForDistance(90).id === "far", "");

  // 3. Reading the fish lands it; mashing snaps; never reeling slips.
  const reader = simulateFight((f) => f.mood === "tired" || (f.mood === "steady" && f.tension < 68), "reader");
  check("reader policy lands the fish", reader.outcome === "landed",
    `outcome=${reader.outcome} t=${reader.elapsedSec.toFixed(1)}s combo=${reader.bestCombo.toFixed(1)}`);
  const masher = simulateFight(() => true, "masher");
  check("mash policy snaps the line", masher.outcome === "snapped",
    `outcome=${masher.outcome} t=${masher.elapsedSec.toFixed(1)}s`);
  const idler = simulateFight(() => false, "idler");
  check("idle policy loses the fish", idler.outcome === "slipped" || idler.outcome === "snapped",
    `outcome=${idler.outcome} t=${idler.elapsedSec.toFixed(1)}s`);

  // 4. Ledger: catch counted, day worth, sell, buy, equip, refuse broke.
  const book = createLedger();
  const rng = createSeededRandom("ledger");
  let caught = 0;
  for (let i = 0; i < 6; i++) {
    const c = rollCatch(rng, { spotId: "reedbay", phaseId: "dusk", weatherId: "breeze", band: "mid", bait: null, accuracyGrade: "good" });
    recordCatch(book, c, { phaseId: "dusk", spotId: "reedbay" });
    caught += c.price;
  }
  const totals = dayTotals(book);
  check("day log counts fish and worth", totals.fish === 6 && totals.worth === caught && totals.kg > 0,
    `fish=${totals.fish} kg=${totals.kg.toFixed(2)} worth=${totals.worth}`);
  const before = book.coins;
  const sold = sellTodaysCatch(book);
  check("selling pays the day's worth", sold === caught && book.coins === before + caught && book.today.length === 0,
    `sold=${sold} coins=${book.coins}`);
  book.coins = 100;
  const refused = buyOrEquip(book, "rod", "ash-rod");
  check("shop refuses what Sella cannot afford", !refused.ok && refused.shortBy === 160, `shortBy=${refused.shortBy}`);
  book.coins = 1000;
  const bought = buyOrEquip(book, "reel", "brass-reel");
  check("buying a reel widens the green zone",
    bought.ok && equippedGear(book).reel.greenZone[1] - equippedGear(book).reel.greenZone[0] > 36,
    `green=${equippedGear(book).reel.greenZone.join("-")}`);

  // 5. Species table sanity: 16 species, 2 legendary, every spot stocked.
  const legendaries = SPECIES.filter((s) => s.rarity === "legendary").length;
  check("16 species with 2 legendaries", SPECIES.length === 16 && legendaries === 2,
    `species=${SPECIES.length} legendary=${legendaries}`);
  for (const spotId of ["dock", "reedbay", "hollow"]) {
    const stocked = SPECIES.some((s) => s.spots.includes(spotId));
    check(`spot ${spotId} has home species`, stocked, "");
  }

  const passed = results.filter((r) => r.ok).length;
  return { results, passed, total: results.length, allPass: passed === results.length };
}
