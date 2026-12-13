// The fight. A hooked fish cycles RUN -> STEADY -> TIRED. Holding to reel
// gains line and builds tension; easing lets tension fall but the fish
// takes line back on a run. Tension pinned at the top snaps the line;
// tension slack through a whole run shakes the hook. Reading the fish
// wins; mashing loses. Pure simulation: the autotest drives it headless.

export const FISH_MOODS = {
  run: { id: "run", label: "RUNNING!", icon: "»", hint: "Ease off — let it run" },
  steady: { id: "steady", label: "Steady pull", icon: "›", hint: "Reel in the green" },
  tired: { id: "tired", label: "TIRED — reel now!", icon: "★", hint: "Window open: reel hard" },
};

export function createFight({ species, weightKg, distanceM, reel }) {
  const strength = species.fight * (0.7 + Math.min(1.1, weightKg / 9));
  return {
    species,
    weightKg,
    distanceM,
    startDistanceM: distanceM,
    tension: 34, // 0 slack .. 100 snapping
    stamina: 55 + strength * 46, // drained by clean reeling
    maxStamina: 55 + strength * 46,
    strength,
    mood: "steady",
    moodTimer: 1.6,
    combo: 0,
    bestCombo: 0,
    greenZone: reel ? reel.greenZone : [38, 74],
    slackTimer: 0,
    strainTimer: 0,
    elapsedSec: 0,
    outcome: null, // landed | snapped | slipped
    leapTimer: 2.4,
    leaping: 0,
  };
}

function nextMood(fight, rng) {
  const tiredShare = fight.stamina < fight.maxStamina * 0.45 ? 0.42 : 0.24;
  const roll = rng.nextFloat();
  if (roll < tiredShare) return "tired";
  if (roll < tiredShare + 0.34) return "run";
  return "steady";
}

// Advance one tick. reeling = player holds the reel input this tick.
// Returns event strings for sound/particles: run, tired, leap, landed,
// snapped, slipped, combo.
export function stepFight(fight, reeling, dt, rng) {
  const events = [];
  if (fight.outcome) return events;
  fight.elapsedSec += dt;

  fight.moodTimer -= dt;
  if (fight.moodTimer <= 0) {
    fight.mood = nextMood(fight, rng);
    fight.moodTimer = fight.mood === "run" ? rng.range(1.1, 2.0)
      : fight.mood === "tired" ? rng.range(1.6, 2.6)
      : rng.range(1.4, 2.4);
    events.push(fight.mood);
  }

  const [greenLo, greenHi] = fight.greenZone;
  const inGreen = fight.tension >= greenLo && fight.tension <= greenHi;

  if (reeling) {
    const gain = fight.mood === "tired" ? 7.5 : fight.mood === "run" ? 1.2 : 4.6;
    fight.distanceM = Math.max(0, fight.distanceM - gain * dt);
    const strain = fight.mood === "run" ? 30 : fight.mood === "tired" ? 9 : 17;
    fight.tension += strain * fight.strength * dt;
    if (inGreen || fight.mood === "tired") {
      fight.stamina -= (fight.mood === "tired" ? 15 : 8.5) * dt;
      fight.combo += dt;
      if (fight.combo > fight.bestCombo) fight.bestCombo = fight.combo;
      if (Math.floor(fight.combo) > Math.floor(fight.combo - dt) && fight.combo >= 2) events.push("combo");
    } else {
      fight.combo = 0;
    }
  } else {
    fight.tension -= 26 * dt;
    fight.combo = Math.max(0, fight.combo - dt * 0.5);
    if (fight.mood === "run") {
      fight.distanceM = Math.min(fight.startDistanceM + 14, fight.distanceM + 6.5 * fight.strength * dt);
    }
  }
  if (fight.mood === "run" && !reeling) fight.tension += 4 * dt; // the run itself loads the line a little
  fight.tension = Math.max(0, Math.min(100, fight.tension));

  // Leaps: big fish break the surface, more often when tired.
  fight.leapTimer -= dt;
  if (fight.leaping > 0) fight.leaping -= dt;
  if (fight.leapTimer <= 0) {
    fight.leapTimer = rng.range(2.2, 4.2);
    if (fight.weightKg >= 1.2 && fight.distanceM < 46) {
      fight.leaping = 0.85;
      events.push("leap");
    }
  }

  // Failure needs a sustained mistake, not one bad frame.
  if (fight.tension >= 99) {
    fight.strainTimer += dt;
    if (fight.strainTimer > 0.55) fight.outcome = "snapped";
  } else {
    fight.strainTimer = Math.max(0, fight.strainTimer - dt * 2);
  }
  if (fight.tension <= 3 && fight.mood === "run") {
    fight.slackTimer += dt;
    if (fight.slackTimer > 1.15) fight.outcome = "slipped";
  } else {
    fight.slackTimer = Math.max(0, fight.slackTimer - dt * 2);
  }

  if (!fight.outcome && (fight.distanceM <= 0.4 || fight.stamina <= 0)) {
    fight.outcome = "landed";
    fight.distanceM = Math.min(fight.distanceM, 2);
  }
  if (fight.outcome) events.push(fight.outcome);
  return events;
}

export function tensionZone(fight) {
  const [lo, hi] = fight.greenZone;
  if (fight.tension < 14) return { id: "slack", label: "SLACK — hook may slip", icon: "○" };
  if (fight.tension < lo) return { id: "low", label: "Light", icon: "◔" };
  if (fight.tension <= hi) return { id: "green", label: "In the green", icon: "●" };
  if (fight.tension < 92) return { id: "high", label: "Heavy strain", icon: "▲" };
  return { id: "danger", label: "LINE ABOUT TO SNAP", icon: "✕" };
}
