// Tiny synthesized WebAudio cues — chime on a find, buzz on a miss,
// a little arpeggio when a landing is cleared. M mutes. No audio files.
let ctx = null, muted = false;

function tone(freq, at, dur, type = "sine", gain = 0.12) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime + at;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur);
  } catch { /* audio is a garnish, never a blocker */ }
}

export const sfx = {
  found(streak) { tone(660 + streak * 90, 0, 0.22); tone(990 + streak * 90, 0.07, 0.3); },
  wrong() { tone(160, 0, 0.25, "sawtooth", 0.07); },
  hint() { tone(520, 0, 0.18, "triangle"); tone(780, 0.1, 0.22, "triangle"); },
  clear() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.4)); },
  fail() { tone(330, 0, 0.35, "triangle"); tone(220, 0.18, 0.5, "triangle"); },
  toggleMute() { muted = !muted; return muted; },
  get muted() { return muted; },
};
