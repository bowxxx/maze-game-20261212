// Procedural WebAudio sounds for Tidebloom: no audio files, everything is
// synthesized — soft swim blips, pearl chimes, gate groans and a win arpeggio.
let ctx = null;
let enabled = true;

export function setSoundEnabled(on) {
  enabled = on;
}

export function soundEnabled() {
  return enabled;
}

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, durMs, type, gain, slideTo, delayMs) {
  if (!enabled) return;
  const audio = ensureContext();
  if (!audio) return;
  const start = audio.currentTime + (delayMs || 0) / 1000;
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  osc.type = type || "sine";
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + durMs / 1000);
  amp.gain.setValueAtTime(gain || 0.08, start);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + durMs / 1000);
  osc.connect(amp).connect(audio.destination);
  osc.start(start);
  osc.stop(start + durMs / 1000 + 0.02);
}

export const sfx = {
  step() { tone(320 + Math.random() * 60, 70, "sine", 0.025, 210); },
  dash() { tone(520, 140, "triangle", 0.05, 880); },
  bump() { tone(120, 110, "square", 0.045, 80); },
  chalk() { tone(900, 60, "triangle", 0.04, 1300); },
  pearl() {
    tone(880, 220, "sine", 0.09);
    tone(1318, 300, "sine", 0.08, null, 90);
    tone(1760, 380, "sine", 0.06, null, 190);
  },
  gateOpen() {
    tone(196, 500, "triangle", 0.09, 392);
    tone(294, 500, "sine", 0.07, 587, 120);
  },
  warden() { tone(220, 260, "sawtooth", 0.07, 110); },
  hint() { tone(659, 200, "sine", 0.06, 988); },
  clear() {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 340, "triangle", 0.09, null, i * 130));
  },
  win() {
    [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone(f, 460, "triangle", 0.1, null, i * 150));
    tone(262, 1200, "sine", 0.06, null, 100);
  },
};
