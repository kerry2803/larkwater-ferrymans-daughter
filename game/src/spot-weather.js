// The three fishing spots on Larkwater, the day's five light phases and the
// weather that rolls over the lake. Spot x phase x weather is the axis that
// decides which species can bite (see fish-species.js).

export const SPOTS = [
  {
    id: "dock",
    name: "Lantern Dock",
    tagline: "Shallows by the ferry planks",
    depthLabel: "shallow",
    maxDepthM: 3,
    reedDensity: 0.15,
    hillShade: 0.0,
  },
  {
    id: "reedbay",
    name: "Reedwater Bay",
    tagline: "Weed beds and fallen willows",
    depthLabel: "weedy mid-water",
    maxDepthM: 6,
    reedDensity: 0.85,
    hillShade: 0.12,
  },
  {
    id: "hollow",
    name: "The Deep Hollow",
    tagline: "Cold water over the drowned chapel",
    depthLabel: "deep",
    maxDepthM: 14,
    reedDensity: 0.3,
    hillShade: 0.3,
  },
];

export const PHASES = [
  { id: "dawn", name: "Dawn", fromMin: 300, icon: "◐" },
  { id: "morning", name: "Morning", fromMin: 480, icon: "☀" },
  { id: "midday", name: "Midday", fromMin: 660, icon: "☀" },
  { id: "dusk", name: "Dusk", fromMin: 1020, icon: "◑" },
  { id: "night", name: "Night", fromMin: 1200, icon: "☾" },
];

export const DAY_START_MIN = 300; // 05:00
export const DAY_END_MIN = 1380; // 23:00, lanterns out

export function phaseAtMinute(minuteOfDay) {
  let current = PHASES[0];
  for (const phase of PHASES) {
    if (minuteOfDay >= phase.fromMin) current = phase;
  }
  return current;
}

export function formatClock(minuteOfDay) {
  const h = Math.floor(minuteOfDay / 60) % 24;
  const m = Math.floor(minuteOfDay % 60);
  return String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0");
}

export const WEATHERS = [
  { id: "clear", name: "Clear", icon: "☀", biteRate: 1.0, note: "Glass water, shy fish" },
  { id: "breeze", name: "Breeze", icon: "≋", biteRate: 1.15, note: "Ripple hides the line" },
  { id: "rain", name: "Rain", icon: "☂", biteRate: 1.35, note: "Rain wakes the deep ones" },
  { id: "mist", name: "Mist", icon: "☁", biteRate: 1.2, note: "Mist, and things move in it" },
];

export function weatherById(id) {
  return WEATHERS.find((w) => w.id === id) || WEATHERS[0];
}

// Weather is rolled per phase from the day seed, so a forecast can be shown
// and a screenshot scene can pin it.
export function rollWeatherForPhase(rng, phaseId) {
  const table = {
    dawn: [["mist", 4], ["clear", 3], ["breeze", 2], ["rain", 1]],
    morning: [["clear", 4], ["breeze", 3], ["mist", 1], ["rain", 2]],
    midday: [["clear", 5], ["breeze", 3], ["rain", 2]],
    dusk: [["breeze", 3], ["clear", 3], ["rain", 2], ["mist", 2]],
    night: [["clear", 3], ["mist", 3], ["rain", 2], ["breeze", 2]],
  }[phaseId] || [["clear", 1]];
  return rng.weightedPick(table.map(([id, weight]) => ({ value: id, weight })));
}

// Sky and water palettes per phase; weather greys them toward slate.
export const PHASE_PALETTES = {
  dawn: {
    skyTop: "#2e4a7a", skyMid: "#7d9cc4", skyLow: "#f6c177",
    sun: "#ffd9a0", sunY: 0.62, hillsFar: "#4a6486", hillsNear: "#33475f",
    waterTop: "#5d84a6", waterDeep: "#274b66", sparkle: "#ffe3b3",
    ambient: 0.75,
  },
  morning: {
    skyTop: "#3d7ac2", skyMid: "#8fc3e8", skyLow: "#dff2f7",
    sun: "#fff3c4", sunY: 0.3, hillsFar: "#6d97a8", hillsNear: "#40655a",
    waterTop: "#4f97ad", waterDeep: "#1f5a70", sparkle: "#ffffff",
    ambient: 1.0,
  },
  midday: {
    skyTop: "#2f6fb8", skyMid: "#7db8e6", skyLow: "#e8f6fb",
    sun: "#fffbe8", sunY: 0.14, hillsFar: "#7aa3ae", hillsNear: "#476e5c",
    waterTop: "#45a3b5", waterDeep: "#1b5f74", sparkle: "#ffffff",
    ambient: 1.05,
  },
  dusk: {
    skyTop: "#33255e", skyMid: "#9c4a6e", skyLow: "#f79d5c",
    sun: "#ffb066", sunY: 0.66, hillsFar: "#51365e", hillsNear: "#2c2138",
    waterTop: "#7a5570", waterDeep: "#2c2a4e", sparkle: "#ffc98a",
    ambient: 0.7,
  },
  night: {
    skyTop: "#070d24", skyMid: "#16264a", skyLow: "#2c4468",
    sun: "#f4f1de", sunY: 0.22, hillsFar: "#1b2c44", hillsNear: "#101c2c",
    waterTop: "#1d3a56", waterDeep: "#0a1a2e", sparkle: "#cfe6ff",
    ambient: 0.45,
  },
};

export function paletteFor(phaseId, weatherId) {
  const base = PHASE_PALETTES[phaseId] || PHASE_PALETTES.morning;
  if (weatherId === "clear" || weatherId === "breeze") return base;
  // Rain and mist pull the palette toward slate grey.
  const grey = weatherId === "rain" ? 0.45 : 0.3;
  const mix = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    const lum = Math.round(0.35 * r + 0.45 * g + 0.2 * b);
    const f = (c) => Math.round(c + (lum - c) * grey);
    return "#" + [f(r), f(g), f(b)].map((c) => c.toString(16).padStart(2, "0")).join("");
  };
  const out = { ...base };
  for (const key of ["skyTop", "skyMid", "skyLow", "hillsFar", "hillsNear", "waterTop", "waterDeep"]) {
    out[key] = mix(base[key]);
  }
  out.ambient = base.ambient * (weatherId === "rain" ? 0.85 : 0.92);
  return out;
}
