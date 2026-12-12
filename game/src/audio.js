// BELLDEEP sound: a tiny WebAudio synth, no audio files.
//
// Every sound is an oscillator blip shaped by an envelope. The bell — the
// game's signature — is three sines stacked a fifth apart with a long
// decay. AudioContext is created lazily on the first user gesture so the
// game never complains on load (and stays silent in headless runs).

let context = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMuted() {
  muted = !muted;
  return muted;
}

export function setMuted(value) {
  muted = !!value;
  return muted;
}

function ensureContext() {
  if (context) return context;
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  } catch {
    return null;
  }
  return context;
}

export function ensureAudio() {
  const ctx = ensureContext();
  if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
}

export function tone(freq, seconds, type, gainValue, delaySeconds) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  try {
    const start = ctx.currentTime + (delaySeconds || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(gainValue || 0.05, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + (seconds || 0.15));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + (seconds || 0.15));
  } catch {
    // Headless or locked-down audio: the game plays on silently.
  }
}

export const sfx = {
  click() {
    tone(520, 0.09, "triangle", 0.05);
  },
  hit() {
    tone(140, 0.16, "sawtooth", 0.07);
    tone(90, 0.2, "square", 0.04);
  },
  block() {
    tone(300, 0.12, "triangle", 0.06);
  },
  hurt() {
    tone(180, 0.22, "sawtooth", 0.08);
  },
  gold() {
    tone(880, 0.09, "sine", 0.05);
    tone(1320, 0.12, "sine", 0.05, 0.07);
  },
  bell() {
    tone(196, 1.1, "sine", 0.09);
    tone(294, 0.9, "sine", 0.05);
    tone(392, 0.7, "sine", 0.03);
  },
  win() {
    [392, 523, 659, 784].forEach((freq, i) => tone(freq, 0.35, "triangle", 0.07, i * 0.13));
  },
  lose() {
    [330, 262, 196, 131].forEach((freq, i) => tone(freq, 0.4, "triangle", 0.07, i * 0.17));
  },
  draw() {
    tone(660, 0.06, "sine", 0.03);
  },
};
