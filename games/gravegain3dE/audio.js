export function createAudio() {
  let context;
  let muted = false;
  let ambientGain = null;

  // Subtle wind-and-stone drone under the whole world. Starts lazily on the
  // first played cue (so a user gesture has already unlocked audio) and
  // obeys the same mute switch as everything else.
  function ensureAmbient() {
    // Continuous passive ambient drone disabled; one-shot cues unchanged.
    return;
  }

  function tone(frequency, duration, type, gainValue, slide = 0) {
    if (muted) return;
    if (!context) context = new AudioContext();
    if (context.state === 'suspended') context.resume();
    ensureAmbient();
    const now = context.currentTime;
    const gain = context.createGain();
    const voice = context.createOscillator();
    voice.type = type;
    voice.frequency.setValueAtTime(frequency, now);
    if (slide) voice.frequency.exponentialRampToValueAtTime(Math.max(40, frequency + slide), now + duration);
    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(.001, now + duration);
    voice.connect(gain);
    gain.connect(context.destination);
    voice.start(now);
    voice.stop(now + duration + .02);
  }

  const cues = {
    swing: () => tone(210, .08, 'square', .04, -80),
    special: () => tone(420, .18, 'sawtooth', .05, 180),
    hurt: () => tone(90, .16, 'triangle', .06, -40),
    clear: () => { tone(520, .2, 'triangle', .05); setTimeout(() => tone(680, .24, 'triangle', .04), 120); },
    quest: () => tone(640, .14, 'square', .04, 80),
    travel: () => tone(300, .18, 'sine', .05, 140),
    town: () => tone(480, .16, 'triangle', .04),
    level: () => { tone(560, .14, 'triangle', .05); setTimeout(() => tone(740, .2, 'triangle', .04), 90); },
    tune: () => { tone(660, .12, 'triangle', .05); setTimeout(() => tone(830, .12, 'triangle', .05), 90); setTimeout(() => tone(990, .22, 'triangle', .05), 180); }
  };

  return {
    get muted() { return muted; },
    toggle() {
      muted = !muted;
      if (ambientGain && context) {
        try {
          ambientGain.gain.setTargetAtTime(muted ? 0 : .016, context.currentTime, .4);
        } catch {
          // The drone stays wherever it is when the context is gone.
        }
      }
      return muted;
    },
    play(name) { cues[name]?.(); }
  };
}
