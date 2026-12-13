// The Ferryman's Daughter of Larkwater — Episode One.
// Orchestration only: the day clock, the mode state machine (title, cast,
// wait, bite, fight, card, ledger, summary), keyboard/mouse input and the
// render loop. Rules live in cast-controller, reel-tension, fish-species,
// spot-weather and day-log-shop; painting lives in water-renderer and
// hud-catch.

import { createSeededRandom } from "./seeded-random.js";
import { SPOTS, PHASES, DAY_START_MIN, DAY_END_MIN, phaseAtMinute, weatherById, rollWeatherForPhase, paletteFor } from "./spot-weather.js";
import { rollCatch, fishLengthPx } from "./fish-species.js";
import { resolveCast, sweepValue, biteDelaySec, HOOK_WINDOW_SEC } from "./cast-controller.js";
import { createFight, stepFight, tensionZone, FISH_MOODS } from "./reel-tension.js";
import { createLedger, equippedGear, recordCatch, sellTodaysCatch, buyOrEquip, dayTotals, collectionCount } from "./day-log-shop.js";
import { SPECIES } from "./fish-species.js";
import { drawWorld, distanceToX, waterYAt, SCENE } from "./water-renderer.js";
import { drawHud, drawCastMeter, drawTensionMeter, drawBanner, drawPrompt, drawCatchCard, drawLogShopPanel, drawTitleCard, drawDaySummary } from "./hud-catch.js";
import { createSoundBank } from "./sound-effects.js";
import { applyShotScene } from "./screenshot-scenes.js";
import { runAutotests } from "./autotest.js";

const params = new URLSearchParams(location.search);
const canvas = document.getElementById("lake");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status-line");
const sound = createSoundBank();
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const state = {
  rng: createSeededRandom(params.get("seed") || "larkwater-episode-one"),
  mode: "title",
  day: 1,
  minute: DAY_START_MIN + 40,
  spot: SPOTS[0],
  phase: PHASES[0],
  weather: weatherById("mist"),
  weatherByPhase: {},
  ledger: createLedger(),
  shopRows: [],
  blink: true,
  timeSec: 0,
  cast: null,
  wait: null,
  biteNow: false,
  bobberDipped: false,
  fight: null,
  catchCard: null,
  landedFish: null,
  banner: null,
  message: "",
  messageUntil: 0,
  particles: [],
  shadows: [],
  paused: false,
  helpOpen: false,
  shotMode: null,
  summary: null,
  reelHeld: false,
  clickFlash: 0,

  setSpotPhaseWeather(spotId, phaseId, weatherId) {
    this.spot = SPOTS.find((s) => s.id === spotId) || SPOTS[0];
    this.phase = PHASES.find((p) => p.id === phaseId) || PHASES[0];
    this.weather = weatherById(weatherId);
  },
  beginWait({ distanceM, bandId, biteInSec }) {
    this.mode = "wait";
    this.wait = { distanceM, bandId, biteInSec, nibbleAt: biteInSec * 0.55, accuracyGrade: "good" };
    this.biteNow = false;
    this.bobberDipped = false;
  },
  beginFight(species, weightKg, distanceM, preset = {}) {
    this.mode = "fight";
    this.fight = createFight({ species, weightKg, distanceM, reel: equippedGear(this.ledger).reel });
    if (preset.mood) { this.fight.mood = preset.mood; this.fight.moodTimer = 99; }
    if (preset.tension !== undefined) this.fight.tension = preset.tension;
    if (preset.combo !== undefined) this.fight.combo = preset.combo;
    if (preset.leaping !== undefined) this.fight.leaping = preset.leaping;
    this.fightPrice = preset.price || null;
  },
};

function rollDayWeather() {
  state.weatherByPhase = {};
  for (const phase of PHASES) {
    state.weatherByPhase[phase.id] = rollWeatherForPhase(state.rng, phase.id);
  }
  syncPhaseWeather();
}

function syncPhaseWeather() {
  state.phase = phaseAtMinute(state.minute);
  state.weather = weatherById(state.weatherByPhase[state.phase.id] || "clear");
}

function advanceClock(minutes) {
  state.minute += minutes;
  if (state.minute >= DAY_END_MIN && state.mode !== "summary") {
    endDay("The lanterns are out. The lake sleeps.");
    return;
  }
  syncPhaseWeather();
}

function say(message, seconds = 3.2) {
  state.message = message;
  state.messageUntil = state.timeSec + seconds;
  statusEl.textContent = message;
}

function splashAt(x, y, count, big) {
  if (reducedMotion) count = Math.ceil(count / 3);
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x: x + (state.rng.nextFloat() - 0.5) * (big ? 90 : 36),
      y: y - state.rng.nextFloat() * 8,
      vx: (state.rng.nextFloat() - 0.5) * (big ? 190 : 90),
      vy: -(60 + state.rng.nextFloat() * (big ? 240 : 130)),
      r: 1.6 + state.rng.nextFloat() * (big ? 4.2 : 2.6),
      life: 1,
      color: "#eaf7ff",
    });
  }
}

// ---- flow ---------------------------------------------------------------

function startPowerSweep() {
  const gear = equippedGear(state.ledger);
  state.mode = "power";
  state.cast = { stage: "power", startedAt: state.timeSec, power: 0, needle: 0, rodRangeM: gear.rod.rangeM, rodName: gear.rod.name };
}

function lockPower() {
  state.cast.stage = "accuracy";
  state.cast.startedAt = state.timeSec;
  state.mode = "accuracy";
}

function throwCast() {
  const gear = equippedGear(state.ledger);
  const result = resolveCast({ power: state.cast.power, accuracyErr: state.cast.needle, rod: gear.rod });
  state.mode = "casting";
  state.cast.result = result;
  state.cast.thrownAt = state.timeSec;
  sound.castWhoosh();
  advanceClock(9);
}

function landBait() {
  const { result } = state.cast;
  const gear = equippedGear(state.ledger);
  state.beginWait({
    distanceM: result.distanceM,
    bandId: result.band.id,
    biteInSec: biteDelaySec(state.rng, { weather: state.weather, band: result.band, bait: gear.bait }),
  });
  state.wait.accuracyGrade = result.accuracyGrade;
  const x = distanceToX(result.distanceM);
  splashAt(x, waterYAt(result.distanceM, state.timeSec), result.splash === "big" ? 34 : 16, result.splash === "big");
  sound.plop();
  say(`${result.distanceM.toFixed(0)} m — ${result.band.label.toLowerCase()} (${result.accuracyGrade} cast). Watch the bobber…`);
}

function hookFish() {
  const gear = equippedGear(state.ledger);
  const caught = rollCatch(state.rng, {
    spotId: state.spot.id,
    phaseId: state.phase.id,
    weatherId: state.weather.id,
    band: state.wait.bandId,
    bait: gear.bait,
    accuracyGrade: state.wait.accuracyGrade,
  });
  state.beginFight(caught.species, caught.weightKg, state.wait.distanceM, { price: caught.price });
  state.biteNow = false;
  sound.hookSet();
  const x = distanceToX(state.fight.distanceM);
  splashAt(x, waterYAt(state.fight.distanceM, state.timeSec), 26, true);
  say(`Hooked! Something ${caught.weightKg > 4 ? "heavy" : "lively"} — read its runs.`);
}

function finishFight() {
  const fight = state.fight;
  advanceClock(7);
  if (fight.outcome === "landed") {
    const caught = { species: fight.species, weightKg: fight.weightKg, price: state.fightPrice || Math.round(fight.weightKg * fight.species.coinsPerKg) };
    const flags = recordCatch(state.ledger, caught, { phaseId: state.phase.id, spotId: state.spot.id });
    state.catchCard = { ...caught, isNewSpecies: flags.isNewSpecies, isRecord: flags.isRecord, combo: fight.bestCombo };
    state.landedFish = caught;
    state.mode = "card";
    sound.splash(true);
    sound.coinChime();
    splashAt(392, 512, 40, true);
    say(`Landed: ${caught.species.name}, ${caught.weightKg.toFixed(2)} kg. Counted in the log.`);
  } else if (fight.outcome === "snapped") {
    state.mode = "idle";
    sound.lineSnap();
    state.banner = { text: "LINE SNAPPED!", sub: "Ease off when it runs — tension in the red breaks line.", until: state.timeSec + 2.6, color: "#ff8a7a" };
    say("The line snapped. Ease off during a run.");
  } else {
    state.mode = "idle";
    sound.slipAway();
    state.banner = { text: "IT SLIPPED AWAY", sub: "Slack line through a whole run shakes the hook.", until: state.timeSec + 2.6, color: "#9fd4e8" };
    say("It slipped away. Keep some tension on the line.");
  }
  state.fight = null;
}

function endDay(note) {
  const totals = dayTotals(state.ledger);
  const sold = sellTodaysCatch(state.ledger);
  const coll = collectionCount(state.ledger, SPECIES.length);
  state.summary = { day: state.day, fish: totals.fish, kg: totals.kg, worth: sold, best: totals.best, seen: coll.seen, total: coll.total, note };
  state.mode = "summary";
  sound.dayBell();
  say(`Day ${state.day} over: ${totals.fish} fish sold for ${sold} coins.`);
}

function nextDay() {
  state.day += 1;
  state.minute = DAY_START_MIN + 30;
  rollDayWeather();
  state.mode = "idle";
  state.summary = null;
  say(`Dawn of day ${state.day}. ${state.weather.name} over ${state.spot.name}.`);
}

function moveToSpot(index) {
  if (["power", "accuracy", "casting", "wait", "fight"].includes(state.mode)) {
    say("Finish this cast first — Sella cannot row mid-fight.");
    return;
  }
  const spot = SPOTS[index];
  if (spot.id === state.spot.id) { say(`Already at ${spot.name}. ${spot.tagline}.`); return; }
  state.spot = spot;
  state.mode = "idle";
  advanceClock(20);
  say(`${spot.name} — ${spot.tagline}. ${state.phase.name}, ${state.weather.name.toLowerCase()}.`);
}

function restartGame() {
  state.day = 1;
  state.minute = DAY_START_MIN + 40;
  state.spot = SPOTS[0];
  state.ledger = createLedger();
  state.mode = "title";
  state.fight = null;
  state.catchCard = null;
  rollDayWeather();
  say("A new season on Larkwater.");
}

// ---- input --------------------------------------------------------------

function pressAction() {
  sound.unlock();
  if (state.paused) { state.paused = false; return; }
  switch (state.mode) {
    case "title": state.mode = "idle"; say("Hold SPACE or press CAST: power, then accuracy."); break;
    case "idle": startPowerSweep(); break;
    case "power": lockPower(); break;
    case "accuracy": throwCast(); break;
    case "wait":
      if (state.biteNow) hookFish();
      else {
        state.mode = "idle";
        state.banner = { text: "SPOOKED IT", sub: "Wait for the bobber to go under, then strike.", until: state.timeSec + 2.2, color: "#9fd4e8" };
        say("Too soon — the fish spooked. Wait for the dip.");
      }
      break;
    case "card": state.mode = "idle"; state.catchCard = null; state.landedFish = null; break;
    case "summary": nextDay(); break;
    default: break;
  }
}

window.addEventListener("keydown", (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === " " || key === "enter") {
    event.preventDefault();
    state.reelHeld = true;
    pressAction();
  } else if (key === "1" || key === "2" || key === "3") moveToSpot(Number(key) - 1);
  else if (key === "l") toggleLedger();
  else if (key === "e") { if (state.mode === "idle" || state.mode === "card") endDay("Sella rows home under the lanterns."); }
  else if (key === "s" && state.mode === "ledger") sellFromLedger();
  else if (key === "p") { state.paused = !state.paused; say(state.paused ? "Paused." : "Back to the water."); }
  else if (key === "m") toggleSound();
  else if (key === "h") state.helpOpen = !state.helpOpen;
  else if (key === "escape") { state.helpOpen = false; if (state.mode === "ledger") state.mode = "idle"; }
});
window.addEventListener("keyup", (event) => {
  if (event.key === " " || event.key === "Enter") state.reelHeld = false;
});

canvas.addEventListener("pointerdown", (event) => {
  sound.unlock();
  state.reelHeld = true;
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * (SCENE.width / rect.width);
  const y = (event.clientY - rect.top) * (SCENE.height / rect.height);
  if (state.mode === "ledger") {
    const row = state.shopRows.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
    if (row) {
      const result = buyOrEquip(state.ledger, row.shelfId, row.itemId);
      if (result.ok) {
        sound.buyThunk();
        say(result.reason === "bought" ? `Bought the ${result.item.name}. ${result.item.blurb}` : `Equipped the ${result.item.name}.`);
      } else {
        say(`The ${result.item.name} costs ${result.item.price} — Sella is ${result.shortBy} coins short. Sell the catch (S).`);
      }
    }
    return;
  }
  pressAction();
});
window.addEventListener("pointerup", () => { state.reelHeld = false; });

function toggleLedger() {
  if (state.mode === "ledger") state.mode = "idle";
  else if (["idle", "card", "title"].includes(state.mode)) state.mode = "ledger";
  else say("The ledger waits until this cast is done.");
}
function sellFromLedger() {
  const totals = dayTotals(state.ledger);
  if (totals.fish === 0) { say("Nothing to sell yet — the log is empty."); return; }
  const sold = sellTodaysCatch(state.ledger);
  sound.coinChime();
  say(`Sold ${totals.fish} fish for ${sold} coins.`);
}
function toggleSound() {
  sound.setMuted(!sound.isMuted());
  document.getElementById("btn-sound").textContent = sound.isMuted() ? "🔇 Sound off" : "🔊 Sound on";
  say(sound.isMuted() ? "Sound off." : "Sound on.");
}

const castButton = document.getElementById("btn-cast");
castButton.addEventListener("pointerdown", (e) => { e.preventDefault(); state.reelHeld = true; pressAction(); });
castButton.addEventListener("pointerup", () => { state.reelHeld = false; });
document.querySelectorAll("[data-spot]").forEach((btn) => {
  btn.addEventListener("click", () => moveToSpot(Number(btn.dataset.spot)));
});
document.getElementById("btn-ledger").addEventListener("click", toggleLedger);
document.getElementById("btn-endday").addEventListener("click", () => {
  if (state.mode === "idle" || state.mode === "card") endDay("Sella rows home under the lanterns.");
});
document.getElementById("btn-pause").addEventListener("click", () => { state.paused = !state.paused; });
document.getElementById("btn-sound").addEventListener("click", toggleSound);
document.getElementById("btn-help").addEventListener("click", () => { state.helpOpen = !state.helpOpen; });
document.getElementById("btn-restart").addEventListener("click", restartGame);

// ---- update -------------------------------------------------------------

function update(dt) {
  state.timeSec += dt;
  state.blink = Math.floor(state.timeSec * 1.4) % 2 === 0;

  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 520 * dt;
    p.life -= dt * 1.15;
  }
  state.particles = state.particles.filter((p) => p.life > 0 && p.y < SCENE.height);

  // Ambient shadows cruise the shallows; one investigates the bobber.
  if (state.shadows.length < 3 && state.rng.chance(dt * 0.5)) {
    const species = rollCatch(state.rng, {
      spotId: state.spot.id, phaseId: state.phase.id, weatherId: state.weather.id,
      band: "mid", bait: null, accuracyGrade: "fair",
    }).species;
    state.shadows.push({
      species, x: 420 + state.rng.nextFloat() * 760,
      y: 430 + state.rng.nextFloat() * 210,
      lengthPx: 60 + state.rng.nextFloat() * 70,
      dir: state.rng.chance(0.5) ? 1 : -1, phase: state.rng.nextFloat() * 9,
    });
  }
  for (const s of state.shadows) {
    s.x += s.dir * 16 * dt;
    s.y += Math.sin(state.timeSec * 0.9 + s.phase) * 7 * dt;
    if (s.x > 1260) s.dir = -1;
    if (s.x < 380) s.dir = 1;
    s.angle = Math.sin(state.timeSec * 2.2 + s.phase) * 0.05;
    s.flip = s.dir < 0;
  }

  switch (state.mode) {
    case "power":
      state.cast.power = sweepValue(state.timeSec - state.cast.startedAt, 1.7);
      break;
    case "accuracy":
      state.cast.needle = sweepValue(state.timeSec - state.cast.startedAt, 1.15) * 2 - 1;
      break;
    case "casting":
      if (state.timeSec - state.cast.thrownAt > 0.75) landBait();
      break;
    case "wait": {
      const wait = state.wait;
      wait.biteInSec -= dt;
      state.bobberDipped = state.biteNow || (wait.biteInSec < 0.45 && Math.sin(state.timeSec * 16) > 0.2);
      if (wait.biteInSec <= 0 && !state.biteNow) {
        state.biteNow = true;
        state.biteEndsAt = state.timeSec + HOOK_WINDOW_SEC;
        sound.biteDing();
        const x = distanceToX(wait.distanceM);
        splashAt(x, waterYAt(wait.distanceM, state.timeSec), 14, false);
        say("BITE! Strike now — SPACE!");
      } else if (state.biteNow && state.timeSec > state.biteEndsAt) {
        state.biteNow = false;
        state.mode = "idle";
        state.banner = { text: "IT GOT AWAY", sub: "Strike while the bobber is under.", until: state.timeSec + 2.2, color: "#9fd4e8" };
        say("Too slow — it took the bait and left.");
      }
      break;
    }
    case "fight": {
      const events = stepFight(state.fight, state.reelHeld, dt, state.rng);
      for (const ev of events) {
        if (ev === "leap") {
          const x = distanceToX(state.fight.distanceM);
          splashAt(x, waterYAt(state.fight.distanceM, state.timeSec), 30, true);
          sound.splash(true);
        } else if (ev === "run") say("It runs! Ease off the reel.");
        else if (ev === "tired") say("Tired — reel hard, keep it in the green.");
        else if (ev === "combo") sound.reelClick();
      }
      if (state.reelHeld && Math.random() < dt * 9) sound.reelClick();
      if (state.fight.outcome) finishFight();
      break;
    }
    default:
      break;
  }
}

// ---- render -------------------------------------------------------------

function render() {
  const palette = paletteFor(state.phase.id, state.weather.id);
  const view = {
    palette, phase: state.phase, weather: state.weather, spot: state.spot,
    timeSec: state.timeSec, shadows: state.shadows, particles: state.particles,
    bucketFish: state.ledger.today.length, rodBend: 0.08, lean: 0, rodAngle: -0.62,
    lineTo: null, bobber: null, fish: null, tension01: 0.12,
  };

  if (state.mode === "power" || state.mode === "accuracy") {
    view.rodAngle = -0.62 - (state.cast.power || 0) * 0.5;
    view.rodBend = 0.15 + (state.cast.power || 0) * 0.4;
    view.lean = -0.4;
  } else if (state.mode === "casting") {
    const t = Math.min(1, (state.timeSec - state.cast.thrownAt) / 0.75);
    const targetX = distanceToX(state.cast.result.distanceM);
    const targetY = waterYAt(state.cast.result.distanceM, state.timeSec);
    const x = 430 + (targetX - 430) * t;
    const y = 250 + (targetY - 250) * t - Math.sin(t * Math.PI) * 130;
    view.lineTo = { x, y };
    view.rodAngle = -0.25;
    view.rodBend = 0.3 * (1 - t);
  } else if (state.mode === "wait") {
    const d = state.wait.distanceM;
    const x = distanceToX(d);
    const y = waterYAt(d, state.timeSec) + (state.bobberDipped ? 13 : 0);
    view.lineTo = { x, y: y - 8 };
    view.bobber = { x, y, submerged: state.biteNow, ripple: state.biteNow ? 1.6 : state.wait.biteInSec < 1.2 ? 1 : 0.45 };
    view.tension01 = 0.18;
  } else if (state.mode === "fight" && state.fight) {
    const fight = state.fight;
    const x = distanceToX(fight.distanceM);
    const surfaceY = waterYAt(fight.distanceM, state.timeSec);
    const leapT = fight.leaping > 0 ? 1 - fight.leaping / 0.85 : 0;
    const leapH = fight.leaping > 0 ? Math.sin(leapT * Math.PI) * 118 : 0;
    const lengthPx = fishLengthPx(fight.species, fight.weightKg);
    view.fish = {
      species: fight.species, x, y: surfaceY - leapH + (fight.leaping > 0 ? 0 : 16),
      lengthPx, angle: fight.leaping > 0 ? -0.7 + leapT * 1.5 : Math.sin(state.timeSec * 6) * 0.08,
      flip: true, underwater: fight.leaping <= 0 && fight.distanceM > 9,
    };
    view.lineTo = { x: x - lengthPx * 0.42, y: view.fish.y - 4 };
    view.wake = { x, y: surfaceY + 8, strength: fight.mood === "run" ? 1.25 : fight.mood === "tired" ? 0.7 : 0.95 };
    view.tension01 = fight.tension / 100;
    view.rodBend = 0.18 + (fight.tension / 100) * 0.82;
    view.rodAngle = -0.78;
    view.lean = state.reelHeld ? 0.85 : -0.25;
  } else if (state.mode === "card" && state.landedFish) {
    view.fish = {
      species: state.landedFish.species, x: 448, y: 556,
      lengthPx: Math.min(190, fishLengthPx(state.landedFish.species, state.landedFish.weightKg)),
      angle: -0.5 + Math.sin(state.timeSec * 3) * 0.06, flip: false, underwater: false,
    };
    view.lineTo = { x: 448 + 70, y: 540 };
    view.tension01 = 0.3;
    view.rodBend = 0.35;
  }

  drawWorld(ctx, view);
  drawHud(ctx, state);

  if (state.mode === "power" || state.mode === "accuracy") drawCastMeter(ctx, state.cast);
  if (state.mode === "fight" && state.fight) {
    drawTensionMeter(ctx, state.fight, tensionZone(state.fight), FISH_MOODS[state.fight.mood]);
  }
  if (state.mode === "wait" && state.biteNow) {
    drawBanner(ctx, "BITE!", "SPACE — strike now!", "#ffd23c");
  } else if (state.banner && state.timeSec < state.banner.until) {
    drawBanner(ctx, state.banner.text, state.banner.sub, state.banner.color);
  }
  if (state.mode === "idle") {
    drawPrompt(ctx, `SPACE to cast · ${state.spot.name}, ${state.phase.name.toLowerCase()}, ${state.weather.name.toLowerCase()} — ${state.weather.note.toLowerCase()}`);
  }
  if (state.mode === "wait" && !state.biteNow) {
    drawPrompt(ctx, `${state.wait.distanceM.toFixed(0)} m out · watch the bobber — strike when it goes under`);
  }
  if (state.mode === "card" && state.catchCard) drawCatchCard(ctx, state.catchCard);
  if (state.mode === "ledger") {
    state.shopRows = [];
    drawLogShopPanel(ctx, state);
  }
  if (state.mode === "title" || state.helpOpen) drawTitleCard(ctx, state);
  if (state.mode === "summary" && state.summary) drawDaySummary(ctx, state.summary);
  if (state.paused) drawBanner(ctx, "PAUSED", "P or SPACE to return to the water", "#f4f1e4");
}

// ---- boot ---------------------------------------------------------------

rollDayWeather();
syncPhaseWeather();
window.__larkwater = state; // playtest/debug handle
say("The Ferryman's Daughter of Larkwater. Press SPACE to fish.");

if (params.has("autotest")) {
  const report = runAutotests();
  const el = document.getElementById("autotest-output");
  el.hidden = false;
  el.textContent = report.results
    .map((r) => `${r.ok ? "PASS" : "FAIL"} ${r.name}${r.detail ? " — " + r.detail : ""}`)
    .join("\n") + `\nAUTOTEST ${report.passed}/${report.total} ${report.allPass ? "ALL PASS" : "FAILURES"}`;
  document.title = `AUTOTEST ${report.passed}/${report.total}`;
}

const shotName = params.get("shot");
if (shotName) {
  state.timeSec = 12.34;
  applyShotScene(state, shotName);
  state.blink = true;
  render();
  document.title = `SHOT ${shotName} READY`;
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!state.paused) update(dt);
    render();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
