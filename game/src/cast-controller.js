// The cast: a power sweep, then an accuracy needle. Power and rod decide
// how far the bait lands; distance picks the depth band, and the band
// picks which species can bite. Gear therefore changes the cast itself,
// not just a number on a card.

export const DISTANCE_BANDS = [
  { id: "near", label: "Near shallows", maxM: 26 },
  { id: "mid", label: "Mid water", maxM: 58 },
  { id: "far", label: "Far deep", maxM: Infinity },
];

export function bandForDistance(distanceM) {
  for (const band of DISTANCE_BANDS) {
    if (distanceM <= band.maxM) return band;
  }
  return DISTANCE_BANDS[DISTANCE_BANDS.length - 1];
}

// power 0..1 (the sweep), accuracyErr -1..1 (needle off centre).
export function resolveCast({ power, accuracyErr, rod }) {
  const cleanPower = Math.max(0.06, Math.min(1, power));
  const distanceM = Math.round(cleanPower * rod.rangeM * 10) / 10;
  const err = Math.abs(accuracyErr);
  const accuracyGrade = err <= 0.12 ? "perfect" : err <= 0.34 ? "good" : err <= 0.62 ? "fair" : "wild";
  // A wild cast splashes down off the mark: shorter and shallower.
  const landedM = accuracyGrade === "wild" ? Math.round(distanceM * 0.72 * 10) / 10 : distanceM;
  const band = bandForDistance(landedM);
  return { distanceM: landedM, band, accuracyGrade, splash: accuracyGrade === "wild" ? "big" : "small" };
}

// The power sweep ping-pongs; locking near the top is a long cast.
export function sweepValue(elapsedSec, periodSec) {
  const t = (elapsedSec % periodSec) / periodSec;
  return t < 0.5 ? t * 2 : 2 - t * 2;
}

// Bite timing: weather and bait shorten the wait; the far deep is slower
// but richer. Returns seconds until the bite telegraph.
export function biteDelaySec(rng, { weather, band, bait }) {
  let base = rng.range(2.2, 5.2);
  if (band.id === "far") base *= 1.35;
  if (band.id === "near") base *= 0.8;
  base /= weather.biteRate;
  if (bait && bait.id === "bread-crumb") base *= 0.85;
  return Math.max(1.1, base);
}

export const HOOK_WINDOW_SEC = 0.85; // press while the bobber is under
