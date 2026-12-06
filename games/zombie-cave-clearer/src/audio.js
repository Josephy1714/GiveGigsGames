/** Small original synth bed. No samples. */

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let musicT = 0;
  let step = 0;
  const BIOME_BASS = {
    subway: [55, 55, 82.4, 55, 73.4, 55, 98, 65.4],
    sewer: [49, 49, 65.4, 49, 61.7, 49, 73.4, 55],
    shelter: [65.4, 65.4, 98, 65.4, 87.3, 65.4, 110, 73.4],
    cave: [43.65, 43.65, 55, 43.65, 58.27, 43.65, 65.4, 49],
    morgue: [58.27, 58.27, 87.3, 58.27, 77.78, 58.27, 103.8, 69.3],
    foundry: [49, 61.7, 49, 73.4, 49, 82.4, 61.7, 55],
  };
  let bass = BIOME_BASS.subway;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.85;
      master.connect(ctx.destination);
      return ctx;
    } catch {
      // Sound is optional; a restricted AudioContext must not block a run.
      try { ctx?.close?.(); } catch { /* partial context */ }
      ctx = master = null;
      return null;
    }
  }

  let ear = null;
  let placed = null;
  let lastPan = 0;

  function envGain(duration, peak) {
    const g = ctx.createGain();
    let dest = master;
    if (placed && ear && ctx.createStereoPanner) {
      const dx = placed.x - ear.x;
      const dz = placed.z - ear.z;
      const ang = Math.atan2(dx, dz) - ear.yaw;
      const pan = Math.max(-1, Math.min(1, Math.sin(ang)));
      const vol = Math.max(0.18, 1 - Math.hypot(dx, dz) / 18);
      const panner = ctx.createStereoPanner();
      panner.pan.value = pan;
      const loud = ctx.createGain();
      loud.gain.value = vol;
      loud.connect(panner);
      panner.connect(master);
      dest = loud;
      lastPan = pan;
    }
    g.connect(dest);
    const t = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    return g;
  }

  function tone(freq, duration, type, peak, slide = 1) {
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const g = envGain(duration, peak);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slide !== 1) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * slide), ctx.currentTime + duration);
    osc.connect(g);
    osc.start();
    osc.stop(ctx.currentTime + duration + 0.02);
  }

  function noise(duration, peak, band = 800) {
    if (!ctx || muted) return;
    const frames = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = band;
    filter.Q.value = 0.7;
    const g = envGain(duration, peak);
    src.connect(filter);
    filter.connect(g);
    src.start();
  }

  return {
    unlock() {
      try {
        const c = ensure();
        if (c && c.state === "suspended") c.resume()?.catch?.(() => { /* audio may be unavailable until another gesture */ });
      } catch { /* audio is optional; gameplay can continue silently */ }
    },
    aim(x, z, yaw) {
      ear = { x, z, yaw };
    },
    get lastPan() {
      return lastPan;
    },
    setMuted(value) {
      muted = !!value;
      if (master && ctx) {
        const now = ctx.currentTime;
        const gain = master.gain;
        gain.cancelScheduledValues(now);
        gain.setValueAtTime(gain.value, now);
        gain.linearRampToValueAtTime(muted ? 0 : 0.85, now + 0.025);
      }
    },
    get muted() {
      return muted;
    },
    setBiome(biome) {
      bass = BIOME_BASS[biome] || BIOME_BASS.subway;
      step = 0;
    },
    shoot(kind) {
      if (kind === "shotgun" || kind === "blunderbuss") {
        noise(0.18, 0.45, 420);
        tone(110, 0.14, "square", 0.09, 0.45);
      } else if (kind === "nailgun") {
        noise(0.03, 0.16, 2200);
        tone(480, 0.035, "triangle", 0.06, 0.4);
      } else if (kind === "flamer") {
        noise(0.09, 0.18, 620);
      } else if (kind === "smg") {
        noise(0.05, 0.18, 1400);
      } else if (kind === "launcher") {
        noise(0.12, 0.28, 300);
        tone(180, 0.16, "sawtooth", 0.06, 0.4);
      } else if (kind === "tesla") {
        noise(0.1, 0.3, 3200);
        tone(1400, 0.09, "sawtooth", 0.05, 0.3);
      } else if (kind === "frostbite") {
        noise(0.12, 0.14, 2400);
        tone(900, 0.1, "sine", 0.04, 0.6);
      } else if (kind === "crossbow") {
        noise(0.05, 0.2, 2000);
        tone(340, 0.06, "triangle", 0.06, 0.5);
      } else if (kind === "rifle" || kind === "revolver") {
        noise(0.09, 0.32, 900);
        tone(220, 0.08, "square", 0.07, 0.6);
      } else {
        noise(0.06, 0.22, 1100);
        tone(320, 0.05, "square", 0.05, 0.7);
      }
    },
    zap() {
      noise(0.14, 0.3, 3400);
      tone(1700, 0.12, "sawtooth", 0.05, 0.2);
      setTimeout(() => tone(900, 0.1, "square", 0.04, 0.4), 60);
    },
    roar() {
      tone(55, 0.65, "sawtooth", 0.14, 0.45);
      tone(82, 0.5, "sawtooth", 0.1, 0.5);
      noise(0.5, 0.2, 220);
      setTimeout(() => tone(48, 0.6, "sawtooth", 0.12, 0.4), 180);
    },
    shovel(kind = "soft") {
      if (kind === "rock") {
        noise(0.04, 0.08, 90);
        tone(70, 0.05, "square", 0.04, 0.9);
        return;
      }
      if (kind === "hard") {
        noise(0.05, 0.16, 900);
        tone(220, 0.04, "square", 0.05, 0.85);
        return;
      }
      if (kind === "break") {
        noise(0.1, 0.28, 180);
        tone(110, 0.08, "triangle", 0.07, 0.7);
        return;
      }
      if (kind === "flesh") {
        noise(0.09, 0.22, 180);
        tone(80, 0.08, "triangle", 0.07, 0.7);
        return;
      }
      if (kind === "miss") {
        noise(0.04, 0.06, 200);
        return;
      }
      noise(0.08, 0.2, 240);
      tone(90, 0.07, "square", 0.06, 0.8);
    },
    land() {
      noise(0.07, 0.24, 140);
      tone(62, 0.06, "sine", 0.06, 0.75);
    },
    down() {
      noise(0.08, 0.14, 150);
      tone(64, 0.07, "sine", 0.05, 0.85);
    },
    heart() {
      tone(58, 0.05, "sine", 0.06, 0.9);
      setTimeout(() => tone(46, 0.07, "sine", 0.05, 0.95), 110);
    },
    snarl(x, z) {
      placed = Number.isFinite(x) ? { x, z } : null;
      noise(0.045, 0.09, 380);
      tone(160, 0.04, "sawtooth", 0.025, 0.35);
      placed = null;
    },
    spit(x, z) {
      placed = Number.isFinite(x) ? { x, z } : null;
      noise(0.06, 0.08, 900);
      tone(420, 0.04, "triangle", 0.03, 0.2);
      placed = null;
    },
    rush(x, z) {
      placed = Number.isFinite(x) ? { x, z } : null;
      noise(0.07, 0.11, 80);
      tone(88, 0.07, "square", 0.04, 0.55);
      placed = null;
    },
    step() {
      noise(0.035, 0.12, 180);
      tone(78, 0.03, "sine", 0.03, 0.9);
    },
    jump() {
      tone(180, 0.05, "sine", 0.045, 0.35);
      tone(340, 0.04, "triangle", 0.035, 0.5);
    },
    boom() {
      noise(0.35, 0.55, 180);
      tone(70, 0.28, "sine", 0.12, 0.4);
    },
    hit() {
      tone(520, 0.04, "square", 0.04, 1.4);
    },
    crit() {
      tone(1240, 0.055, "triangle", 0.06, 1.35);
      noise(0.03, 0.14, 2800);
    },
    powerup() {
      tone(523, 0.06, "triangle", 0.055);
      setTimeout(() => tone(659, 0.06, "triangle", 0.055), 55);
      setTimeout(() => tone(880, 0.11, "triangle", 0.06), 110);
    },
    streak() {
      tone(784, 0.06, "sine", 0.05);
      setTimeout(() => tone(1046, 0.09, "sine", 0.055), 55);
    },
    hurt() {
      tone(96, 0.16, "sawtooth", 0.07, 0.6);
    },
    xp() {
      tone(660, 0.06, "square", 0.035, 1.5);
    },
    level() {
      tone(440, 0.08, "square", 0.05);
      setTimeout(() => tone(554, 0.08, "square", 0.05), 70);
      setTimeout(() => tone(659, 0.12, "square", 0.05), 140);
    },
    pickup(kind) {
      if (kind === "med") {
        tone(520, 0.08, "sine", 0.06, 1.1);
        setTimeout(() => tone(780, 0.09, "sine", 0.05, 1.2), 70);
        return;
      }
      if (kind === "token") {
        tone(1320, 0.04, "square", 0.03, 1.4);
        setTimeout(() => tone(1760, 0.05, "square", 0.025, 1.5), 55);
        return;
      }
      tone(880, 0.07, "triangle", 0.05, 1.2);
    },
    growl() {
      tone(70 + Math.random() * 30, 0.18, "sawtooth", 0.03, 0.7);
    },
    tick(dt, intense = false) {
      if (!ctx || muted) return;
      musicT += dt;
      const tempo = intense ? 0.21 : 0.34;
      if (musicT < tempo) return;
      musicT = 0;
      const freq = bass[step % bass.length];
      step += 1;
      tone(freq, intense ? 0.14 : 0.22, "triangle", intense ? 0.04 : 0.028, 0.92);
      if (intense && step % 2 === 0) noise(0.03, 0.05, 6000);
      if (step % 8 === 0) tone(freq * 2, 0.08, "square", intense ? 0.02 : 0.012);
    },
  };
}
