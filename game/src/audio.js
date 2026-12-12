// audio.js — all of BELLDEEP's sound is synthesized with the Web Audio API.
// No audio files, no network: a bell is a struck partial stack (inharmonic
// overtones with a long decay), and every effect is a small bell, thud or
// shimmer built from that one idea.
let audioCtx = null;
let muted = false;
let masterGain = null;

export function soundEnabled() {
  return !muted;
}

export function toggleSound() {
  muted = !muted;
  return muted;
}

function ensureContext() {
  if (audioCtx) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  audioCtx = new Ctor();
  masterGain = audioCtx.createGain();
  masterGain.gain.value = 0.5;
  masterGain.connect(audioCtx.destination);
  return audioCtx;
}

// Strike one bell: a fundamental plus inharmonic partials that fade at
// different rates, which is what makes a bell sound like a bell.
export function ringBell(baseFreq, loudness, decaySeconds) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const partials = [
    [1.0, 1.0, 1.0],
    [2.02, 0.55, 0.6],
    [2.94, 0.32, 0.4],
    [4.4, 0.18, 0.25],
    [5.43, 0.1, 0.16],
  ];
  const now = ctx.currentTime;
  for (const [ratio, gain, decayPart] of partials) {
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = baseFreq * ratio;
    amp.gain.setValueAtTime(0, now);
    amp.gain.linearRampToValueAtTime(loudness * gain, now + 0.008);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + decaySeconds * decayPart);
    osc.connect(amp);
    amp.connect(masterGain);
    osc.start(now);
    osc.stop(now + decaySeconds * decayPart + 0.05);
  }
}

export function playTone(freq, duration, type, loudness) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type || 'triangle';
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(0, now);
  amp.gain.linearRampToValueAtTime(loudness || 0.2, now + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(amp);
  amp.connect(masterGain);
  osc.start(now);
  osc.stop(now + duration + 0.05);
}

// Named game sounds, each a tiny composition of bells and tones.
export const sfx = {
  playCard() {
    ringBell(660, 0.16, 0.5);
  },
  hit(damage) {
    const base = damage >= 20 ? 130 : damage >= 10 ? 175 : 220;
    ringBell(base, 0.32, 0.9);
    playTone(base * 0.5, 0.18, 'sine', 0.3);
  },
  block() {
    playTone(320, 0.12, 'triangle', 0.16);
    playTone(480, 0.1, 'triangle', 0.1);
  },
  draw() {
    playTone(880, 0.07, 'sine', 0.08);
  },
  gold() {
    ringBell(1180, 0.14, 0.7);
    setTimeout(() => ringBell(1560, 0.12, 0.6), 70);
  },
  heal() {
    ringBell(523, 0.14, 1.1);
    setTimeout(() => ringBell(784, 0.12, 1.1), 120);
  },
  enemyTurn() {
    ringBell(196, 0.2, 0.8);
  },
  victory() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      setTimeout(() => ringBell(freq, 0.2, 1.2), i * 130);
    });
  },
  defeat() {
    const notes = [392, 330, 262, 196];
    notes.forEach((freq, i) => {
      setTimeout(() => ringBell(freq, 0.18, 1.4), i * 170);
    });
  },
  relic() {
    ringBell(1047, 0.2, 1.4);
    setTimeout(() => ringBell(1319, 0.16, 1.2), 110);
    setTimeout(() => ringBell(1568, 0.14, 1.2), 220);
  },
  boss() {
    ringBell(98, 0.4, 2.4);
    setTimeout(() => ringBell(147, 0.3, 2.0), 250);
  },
  click() {
    playTone(700, 0.05, 'sine', 0.1);
  },
  error() {
    playTone(140, 0.14, 'square', 0.1);
  },
};
