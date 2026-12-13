// Deterministic screenshot scenes (?shot=cover|bite|ledger|legendary).
// Each pins the day, phase, weather, spot, ledger and fight so the four
// hand-in screenshots are real renders of this code, identical every run:
// cover = dusk fight with a leaping rare fish; bite = dawn bobber under;
// ledger = the day log and tackle shop; legendary = night catch card.

import { speciesById } from "./fish-species.js";
import { recordCatch } from "./day-log-shop.js";

// Frozen splash droplets so a screenshot scene shows the moment's weight.
function splashParticles(cx, cy, count) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI;
    out.push({
      x: cx + Math.cos(a) * (18 + (i % 5) * 13),
      y: cy - Math.sin(a) * (14 + (i % 4) * 15),
      vx: 0, vy: 0, r: 1.8 + (i % 3), life: 0.95, color: "#eaf7ff",
    });
  }
  return out;
}

function seedLedger(state, rows, coins) {
  state.ledger.coins = coins;
  for (const [speciesId, weightKg, price] of rows) {
    const species = speciesById(speciesId);
    recordCatch(state.ledger, { species, weightKg, price }, { phaseId: state.phase.id, spotId: state.spot.id });
  }
}

const DAY_THREE_LOG = [
  ["plank-perch", 1.24, 31],
  ["willow-carp", 3.86, 111],
  ["reed-darter", 0.52, 11],
  ["storm-bream", 2.41, 87],
  ["copper-roach", 0.94, 10],
  ["silt-catfish", 4.67, 151],
  ["lantern-goby", 0.61, 26],
  ["emberfin-pike", 5.18, 458],
];

export function applyShotScene(state, shotName) {
  state.shotMode = shotName;
  state.day = 3;
  if (shotName === "cover") {
    state.minute = 1125; // 18:45 dusk
    state.setSpotPhaseWeather("hollow", "dusk", "breeze");
    seedLedger(state, DAY_THREE_LOG.slice(0, 7), 412);
    state.ledger.owned.rod.push("ash-rod");
    state.ledger.equipped.rod = "ash-rod";
    state.beginFight(speciesById("emberfin-pike"), 6.42, 34, { mood: "run", tension: 71, combo: 3.2, leaping: 0.42 });
    state.shadows = [{ species: speciesById("willow-carp"), x: 930, y: 520, lengthPx: 110, angle: 0.03, flip: true }];
    state.particles = splashParticles(634, 512, 26);
    state.banner = null;
  } else if (shotName === "bite") {
    state.minute = 372; // 06:12 dawn
    state.setSpotPhaseWeather("dock", "dawn", "mist");
    seedLedger(state, DAY_THREE_LOG.slice(0, 2), 96);
    state.beginWait({ distanceM: 21, bandId: "near", biteInSec: 999 });
    state.biteNow = true;
    state.bobberDipped = true;
    state.shadows = [
      { species: speciesById("plank-perch"), x: 556, y: 574, lengthPx: 118, angle: -0.04, flip: true },
      { species: speciesById("dock-minnow"), x: 880, y: 500, lengthPx: 62, angle: 0.02, flip: false },
    ];
    state.particles = splashParticles(524, 552, 18);
  } else if (shotName === "ledger") {
    state.minute = 1140; // 19:00 dusk
    state.setSpotPhaseWeather("reedbay", "dusk", "clear");
    seedLedger(state, DAY_THREE_LOG, 412);
    state.ledger.owned.rod.push("ash-rod");
    state.ledger.equipped.rod = "ash-rod";
    state.ledger.owned.bait.push("glow-grub");
    state.ledger.equipped.bait = "glow-grub";
    for (const id of ["dock-minnow", "sunspill-dace", "glass-eel"]) {
      state.ledger.lifetime.speciesSeen[id] = true;
    }
    state.mode = "ledger";
  } else if (shotName === "legendary") {
    state.minute = 1305; // 21:45 night
    state.setSpotPhaseWeather("hollow", "night", "rain");
    seedLedger(state, DAY_THREE_LOG.slice(0, 5), 688);
    state.ledger.owned.rod.push("ash-rod");
    state.ledger.equipped.rod = "ash-rod";
    state.ledger.owned.reel.push("brass-reel");
    state.ledger.equipped.reel = "brass-reel";
    for (const id of ["dock-minnow", "glass-eel", "chapel-trout", "velvet-sturgeon"]) {
      state.ledger.lifetime.speciesSeen[id] = true;
    }
    const species = speciesById("old-lanternjaw");
    const flags = recordCatch(state.ledger, { species, weightKg: 18.74, price: 3406 },
      { phaseId: "night", spotId: "hollow" });
    state.mode = "card";
    state.catchCard = {
      species, weightKg: 18.74, price: 3406,
      isNewSpecies: flags.isNewSpecies, isRecord: true, combo: 6.4,
    };
    state.landedFish = { species, weightKg: 18.74 };
    state.particles = splashParticles(448, 586, 30);
  }
  return state;
}
