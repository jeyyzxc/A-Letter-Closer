/**
 * Pure Web Audio API Music-Box Synthesizer (12 curated instrumental arrangements).
 * Synthesizes plucked metallic music-box tine harmonics with warm shimmer decay
 * and volume-safe limiting — zero external audio URLs, zero autoplay.
 */

const NOTE_FREQ = {
  G3: 196.0, Ab3: 207.65, A3: 220.0, Bb3: 233.08, B3: 246.94,
  C4: 261.63, Cs4: 277.18, D4: 293.66, Ds4: 311.13, Eb4: 311.13, E4: 329.63, F4: 349.23,
  Fs4: 369.99, G4: 392.0, Gs4: 415.3, Ab4: 415.3, A4: 440.0, Bb4: 466.16, B4: 493.88,
  C5: 523.25, Cs5: 554.37, D5: 587.33, Ds5: 622.25, Eb5: 622.25, E5: 659.25, F5: 698.46,
  Fs5: 739.99, G5: 783.99, Gs5: 830.61, Ab5: 830.61, A5: 880.0, Bb5: 932.33, B5: 987.77,
  C6: 1046.5, Cs6: 1108.73, D6: 1174.66, Eb6: 1244.51, E6: 1318.51, F6: 1396.91,
  Fs6: 1479.98, G6: 1567.98,
};

// [notesArray, durationBeats]
const MELODY_SCORES = {
  "happy-birthday": {
    bpm: 114,
    steps: [
      [["G4"], 0.75], [["G4"], 0.25], [["A4", "C4"], 1], [["G4"], 1], [["C5", "E4"], 1], [["B4", "G4"], 2],
      [["G4"], 0.75], [["G4"], 0.25], [["A4", "D4"], 1], [["G4"], 1], [["D5", "F4"], 1], [["C5", "E4"], 2],
      [["G4"], 0.75], [["G4"], 0.25], [["G5", "C4"], 1], [["E5"], 1], [["C5", "F4"], 1], [["B4"], 1], [["A4", "D4"], 1.5],
      [["F5"], 0.75], [["F5"], 0.25], [["E5", "G4"], 1], [["C5"], 1], [["D5", "G4"], 1], [["C5", "E4"], 2.5],
    ],
  },
  "canon-in-d": {
    bpm: 84,
    steps: [
      [["Fs5", "D4"], 1], [["E5", "A4"], 1], [["D5", "B4"], 1], [["Cs5", "Fs4"], 1],
      [["B4", "G4"], 1], [["A4", "D4"], 1], [["B4", "G4"], 1], [["Cs5", "A4"], 1],
      [["D5", "D4"], 0.5], [["Fs5"], 0.5], [["A5", "A4"], 0.5], [["G5"], 0.5],
      [["Fs5", "B4"], 0.5], [["D5"], 0.5], [["Fs5", "Fs4"], 0.5], [["E5"], 0.5],
      [["D5", "G4"], 0.5], [["B4"], 0.5], [["D5", "D4"], 0.5], [["A5"], 0.5],
      [["G5", "G4"], 0.5], [["B5"], 0.5], [["A5", "A4"], 0.5], [["G5"], 0.5],
      [["Fs5", "D4"], 2],
    ],
  },
  "clair-de-lune": {
    bpm: 68,
    steps: [
      [["F5", "Ab4"], 1.5], [["D5", "F4"], 1.5], [["C5", "Eb4"], 0.75], [["D5"], 0.75], [["C5"], 1.5],
      [["Bb4", "D4"], 0.75], [["C5"], 0.75], [["Bb4"], 1.5], [["Ab4", "C4"], 0.75], [["Bb4"], 0.75], [["Ab4"], 1.5],
      [["G4", "Eb4"], 1.5], [["C5", "Ab4"], 1.5], [["Eb5", "C4"], 1.5], [["D5", "Bb4"], 2],
    ],
  },
  "brahms-lullaby": {
    bpm: 78,
    steps: [
      [["G4"], 0.5], [["G4"], 0.5], [["Bb4", "Eb4"], 1.5], [["G4"], 0.5], [["G4"], 1],
      [["Bb4", "Eb4"], 1.5], [["G4"], 0.5], [["Bb4"], 0.5], [["Eb5", "G4"], 1], [["D5"], 1],
      [["C5", "Ab4"], 1], [["C5"], 1], [["Bb4", "G4"], 1],
      [["F4"], 0.5], [["G4"], 0.5], [["Ab4", "Bb3"], 1], [["F4"], 1],
      [["F4"], 0.5], [["G4"], 0.5], [["Ab4", "Bb3"], 1.5], [["F4"], 0.5], [["Ab4"], 0.5],
      [["D5", "F4"], 0.5], [["C5"], 0.5], [["Bb4"], 1], [["D5", "Bb4"], 1], [["Eb5", "Eb4"], 2.5],
    ],
  },
  "twinkle-lullaby": {
    bpm: 94,
    steps: [
      [["C5", "C4"], 1], [["C5"], 1], [["G5", "E4"], 1], [["G5"], 1],
      [["A5", "F4"], 1], [["A5"], 1], [["G5", "E4"], 2],
      [["F5", "D4"], 1], [["F5"], 1], [["E5", "C4"], 1], [["E5"], 1],
      [["D5", "G4"], 1], [["D5"], 1], [["C5", "C4"], 2],
      [["G5", "E4"], 1], [["G5"], 1], [["F5", "D4"], 1], [["F5"], 1],
      [["E5", "C4"], 1], [["E5"], 1], [["D5", "G4"], 2],
      [["C5", "C4"], 1], [["E5"], 1], [["G5"], 1], [["C6", "E4"], 2.5],
    ],
  },
  "fur-elise": {
    bpm: 96,
    steps: [
      [["E5"], 0.5], [["Ds5"], 0.5], [["E5"], 0.5], [["Ds5"], 0.5], [["E5"], 0.5], [["B4"], 0.5],
      [["D5"], 0.5], [["C5"], 0.5], [["A4", "A3"], 1.5],
      [["C4"], 0.5], [["E4"], 0.5], [["A4"], 0.5], [["B4", "E4"], 1.5],
      [["E4"], 0.5], [["Gs4"], 0.5], [["B4"], 0.5], [["C5", "A4"], 1.5],
      [["E4"], 0.5], [["E5"], 0.5], [["Ds5"], 0.5], [["E5"], 0.5], [["Ds5"], 0.5], [["E5"], 0.5],
      [["B4"], 0.5], [["D5"], 0.5], [["C5"], 0.5], [["A4", "A3"], 2],
    ],
  },
  gymnopedie: {
    bpm: 74,
    steps: [
      [["G4"], 1], [["B4", "D5", "Fs5"], 2],
      [["D4"], 1], [["A4", "Cs5", "Fs5"], 2],
      [["G4"], 1], [["Fs5", "B4", "D5"], 1], [["A5"], 1],
      [["D4"], 1], [["G5", "A4", "Cs5"], 1], [["Fs5"], 1],
      [["G4"], 1], [["Cs5", "B4", "D5"], 1], [["B4"], 1],
      [["D4"], 1], [["Cs5", "A4"], 1], [["D5"], 1],
      [["G4"], 1], [["A4", "B4", "D5"], 2],
      [["D4"], 1], [["Fs5", "A4", "Cs5"], 2.5],
    ],
  },
  "moonlight-sonata": {
    bpm: 64,
    steps: [
      [["Gs4", "Cs4"], 0.5], [["Cs5"], 0.5], [["E5"], 0.5], [["Gs4"], 0.5], [["Cs5"], 0.5], [["E5"], 0.5],
      [["Gs4", "B3"], 0.5], [["Cs5"], 0.5], [["E5"], 0.5], [["Gs4"], 0.5], [["Cs5"], 0.5], [["E5"], 0.5],
      [["A4", "A3"], 0.5], [["Cs5"], 0.5], [["E5"], 0.5], [["A4", "Fs4"], 0.5], [["D5"], 0.5], [["Fs5"], 0.5],
      [["Gs5", "Gs4"], 0.5], [["Cs5"], 0.5], [["E5"], 0.5], [["Gs5"], 0.5], [["Ds5"], 0.5], [["Fs5"], 0.5],
      [["Gs5", "Cs4"], 0.5], [["Cs5"], 0.5], [["E5"], 0.5], [["A5", "Fs4"], 0.5], [["Cs5"], 0.5], [["Fs5"], 0.5],
      [["Gs5", "Gs4"], 1.5], [["E5", "Cs4"], 1.5],
    ],
  },
  "minuet-in-g": {
    bpm: 112,
    steps: [
      [["D5", "G4"], 1], [["G4"], 0.5], [["A4"], 0.5], [["B4"], 0.5], [["C5"], 0.5],
      [["D5", "B4"], 1], [["G4"], 1], [["G4"], 1],
      [["E5", "C5"], 1], [["C5"], 0.5], [["D5"], 0.5], [["E5"], 0.5], [["Fs5"], 0.5],
      [["G5", "B4"], 1], [["G4"], 1], [["G4"], 1],
      [["C5", "A4"], 1], [["D5"], 0.5], [["C5"], 0.5], [["B4"], 0.5], [["A4"], 0.5],
      [["B4", "G4"], 1], [["C5"], 0.5], [["B4"], 0.5], [["A4"], 0.5], [["G4"], 0.5],
      [["Fs4", "D4"], 1], [["G4"], 0.5], [["A4"], 0.5], [["B4"], 0.5], [["G4"], 0.5],
      [["A4", "D4"], 2.5],
    ],
  },
  "swan-lake": {
    bpm: 86,
    steps: [
      [["Fs5", "B3"], 2], [["B4"], 0.5], [["Cs5"], 0.5], [["D5"], 0.5], [["E5"], 0.5],
      [["Fs5", "D4"], 1.5], [["D5"], 0.5], [["Fs5"], 1.5], [["D5"], 0.5],
      [["Fs5", "G4"], 1.5], [["B4"], 0.5], [["D5"], 1], [["B4"], 1],
      [["G4", "E4"], 1], [["D5"], 0.5], [["B4"], 1.5], [["Fs4", "B3"], 1],
      [["E5", "E4"], 1], [["D5"], 1], [["Cs5", "Fs4"], 1], [["B4", "B3"], 2.5],
    ],
  },
  "auld-lang-syne": {
    bpm: 92,
    steps: [
      [["C5"], 1], [["F5", "F4"], 1.5], [["F5"], 0.5], [["F5", "A4"], 1], [["A5"], 1],
      [["G5", "C4"], 1.5], [["F5"], 0.5], [["G5"], 1], [["A5"], 1],
      [["F5", "F4"], 1.5], [["F5"], 0.5], [["A5"], 1], [["C6", "A4"], 1], [["D6", "Bb4"], 3],
      [["D6"], 1], [["C6", "F4"], 1.5], [["A5"], 0.5], [["A5"], 1], [["F5"], 1],
      [["G5", "C4"], 1.5], [["F5"], 0.5], [["G5"], 1], [["A5"], 1],
      [["F5", "D4"], 1.5], [["D5"], 0.5], [["D5", "Bb4"], 1], [["C5"], 1], [["F5", "F4"], 2.5],
    ],
  },
  "paris-waltz": {
    bpm: 108,
    steps: [
      [["G5", "C4"], 1.5], [["F5"], 0.5], [["E5", "E4"], 1],
      [["D5", "G4"], 1.5], [["C5"], 0.5], [["A4", "F4"], 1],
      [["G4", "C4"], 2], [["E5"], 1],
      [["F5", "D4"], 1.5], [["E5"], 0.5], [["D5", "G4"], 1],
      [["C5", "E4"], 1.5], [["B4"], 0.5], [["A4", "F4"], 1],
      [["G4", "G4"], 2], [["B4"], 1],
      [["C5", "C4"], 1.5], [["D5"], 0.5], [["E5", "G4"], 1],
      [["G5", "C5"], 3],
    ],
  },
};

function pluckTine(ctx, dest, freq, when, velocity = 0.85) {
  const osc1 = ctx.createOscillator();
  const gain1 = ctx.createGain();
  osc1.type = "sine";
  osc1.frequency.setValueAtTime(freq, when);

  // Subtle metallic overtone (music box comb tooth shimmer)
  const osc2 = ctx.createOscillator();
  const gain2 = ctx.createGain();
  osc2.type = "triangle";
  osc2.frequency.setValueAtTime(freq * 2.0, when);

  const osc3 = ctx.createOscillator();
  const gain3 = ctx.createGain();
  osc3.type = "sine";
  osc3.frequency.setValueAtTime(freq * 3.98, when);

  const peak = 0.16 * velocity;
  gain1.gain.setValueAtTime(0.0001, when);
  gain1.gain.linearRampToValueAtTime(peak, when + 0.008);
  gain1.gain.exponentialRampToValueAtTime(0.0001, when + 1.65);

  gain2.gain.setValueAtTime(0.0001, when);
  gain2.gain.linearRampToValueAtTime(peak * 0.24, when + 0.005);
  gain2.gain.exponentialRampToValueAtTime(0.0001, when + 0.65);

  gain3.gain.setValueAtTime(0.0001, when);
  gain3.gain.linearRampToValueAtTime(peak * 0.08, when + 0.003);
  gain3.gain.exponentialRampToValueAtTime(0.0001, when + 0.24);

  osc1.connect(gain1).connect(dest);
  osc2.connect(gain2).connect(dest);
  osc3.connect(gain3).connect(dest);

  osc1.start(when);
  osc2.start(when);
  osc3.start(when);
  osc1.stop(when + 1.72);
  osc2.stop(when + 0.7);
  osc3.stop(when + 0.28);
}

/**
 * Creates a lightweight, self-contained Music Box Web Audio player.
 * Safe to invoke in any browser environment; cleans up timers & AudioContext cleanly.
 */
export function createMusicBoxPlayer() {
  let ctx = null;
  let bus = null;
  let timer = null;
  let active = false;
  let stepIndex = 0;
  let currentMelody = "canon-in-d";

  function ensureContext() {
    if (ctx && ctx.state !== "closed") {
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }
    const Ctor =
      typeof window !== "undefined" &&
      (window.AudioContext || window.webkitAudioContext);
    if (!Ctor) return null;
    try {
      ctx = new Ctor();
      const master = ctx.createGain();
      master.gain.value = 0.72;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.ratio.value = 4;

      // Warm music-box chamber resonance
      const delay = ctx.createDelay(0.5);
      delay.delayTime.value = 0.21;
      const fb = ctx.createGain();
      fb.gain.value = 0.22;
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 2600;

      const wet = ctx.createGain();
      wet.gain.value = 0.28;

      bus = ctx.createGain();
      bus.connect(master);
      bus.connect(delay);
      delay.connect(lp);
      lp.connect(fb);
      fb.connect(delay);
      lp.connect(wet);
      wet.connect(master);

      master.connect(compressor).connect(ctx.destination);
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      return ctx;
    } catch {
      ctx = null;
      return null;
    }
  }

  function scheduleNext() {
    if (!active) return;
    const score = MELODY_SCORES[currentMelody] || MELODY_SCORES["canon-in-d"];
    const step = score.steps[stepIndex % score.steps.length];
    stepIndex = (stepIndex + 1) % score.steps.length;

    const audio = ensureContext();
    if (audio && bus) {
      const now = audio.currentTime + 0.02;
      const [notes] = step;
      notes.forEach((n, idx) => {
        const freq = NOTE_FREQ[n];
        if (freq) {
          pluckTine(audio, bus, freq, now + idx * 0.012, idx === 0 ? 1 : 0.56);
        }
      });
    }

    const ms = Math.max(120, Math.round((60 / score.bpm) * step[1] * 1000));
    timer = window.setTimeout(scheduleNext, ms);
  }

  return {
    play(melodyId) {
      currentMelody = MELODY_SCORES[melodyId] ? melodyId : "canon-in-d";
      if (timer) window.clearTimeout(timer);
      active = true;
      stepIndex = 0;
      ensureContext();
      scheduleNext();
    },
    setMelody(melodyId) {
      const next = MELODY_SCORES[melodyId] ? melodyId : "canon-in-d";
      if (next === currentMelody) return;
      currentMelody = next;
      stepIndex = 0;
      if (active) {
        if (timer) window.clearTimeout(timer);
        scheduleNext();
      }
    },
    stop() {
      active = false;
      if (timer) {
        window.clearTimeout(timer);
        timer = null;
      }
    },
    dispose() {
      active = false;
      if (timer) {
        window.clearTimeout(timer);
        timer = null;
      }
      if (ctx && ctx.state !== "closed") {
        ctx.close().catch(() => {});
      }
      ctx = null;
      bus = null;
    },
  };
}
