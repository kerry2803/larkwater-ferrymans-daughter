// Procedural WebAudio: cast whoosh, plop, bite ding, reel clicks, splash,
// coin chime. No audio files, nothing fetched. Sound starts on the first
// user gesture, as browsers require, and can be muted.

export function createSoundBank() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (ctx || typeof window === "undefined") return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  }

  function tone(freq, durSec, type, gainPeak, slideTo) {
    if (muted || !ensureContext()) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + durSec);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(gainPeak || 0.12, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + durSec);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + durSec + 0.02);
  }

  function noiseBurst(durSec, filterFreq, gainPeak) {
    if (muted || !ensureContext()) return;
    const t = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * durSec));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainPeak || 0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + durSec);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t);
  }

  return {
    unlock() {
      const c = ensureContext();
      if (c && c.state === "suspended") c.resume();
    },
    setMuted(value) { muted = value; },
    isMuted() { return muted; },
    castWhoosh() { noiseBurst(0.35, 900, 0.1); },
    plop() { tone(320, 0.18, "sine", 0.14, 90); },
    biteDing() { tone(1245, 0.22, "triangle", 0.16); tone(1868, 0.3, "triangle", 0.1); },
    hookSet() { noiseBurst(0.12, 2400, 0.12); tone(520, 0.12, "square", 0.05, 760); },
    reelClick() { noiseBurst(0.03, 3200, 0.05); },
    splash(big) { noiseBurst(big ? 0.6 : 0.3, big ? 500 : 800, big ? 0.22 : 0.12); },
    lineSnap() { tone(1400, 0.16, "sawtooth", 0.1, 220); noiseBurst(0.2, 1800, 0.14); },
    slipAway() { tone(660, 0.35, "sine", 0.1, 330); },
    coinChime() { tone(988, 0.14, "triangle", 0.12); setTimeout(() => tone(1319, 0.22, "triangle", 0.12), 90); },
    buyThunk() { tone(196, 0.16, "triangle", 0.16, 147); },
    dayBell() { tone(587, 0.7, "sine", 0.12); tone(880, 0.9, "sine", 0.07); },
  };
}
