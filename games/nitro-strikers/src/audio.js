export function createAudioEngine() {
  let ctx = null;
  let masterGain = null;
  let sfxGain = null;
  let musicGain = null;
  let engineOsc = null;
  let engineGain = null;
  let boostGain = null;
  let musicTimer = null;
  let stepIdx = 0;

  let sfxEnabled = true;
  let musicEnabled = true;
  let muted = false;

  function ensureContext() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : 0.72;
      masterGain.connect(ctx.destination);

      sfxGain = ctx.createGain();
      sfxGain.gain.value = sfxEnabled ? 0.85 : 0;
      sfxGain.connect(masterGain);

      musicGain = ctx.createGain();
      musicGain.gain.value = musicEnabled ? 0.24 : 0;
      musicGain.connect(masterGain);

      // Continuous subtle engine hum
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 62;
      const engFilter = ctx.createBiquadFilter();
      engFilter.type = 'lowpass';
      engFilter.frequency.value = 240;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      engineOsc.connect(engFilter);
      engFilter.connect(engineGain);
      engineGain.connect(sfxGain);
      engineOsc.start();

      // Continuous filtered white noise for rocket boost
      const bufSize = ctx.sampleRate;
      const noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = noiseBuf;
      noiseSrc.loop = true;
      const boostFilter = ctx.createBiquadFilter();
      boostFilter.type = 'bandpass';
      boostFilter.frequency.value = 520;
      boostFilter.Q.value = 0.9;
      boostGain = ctx.createGain();
      boostGain.gain.value = 0;
      noiseSrc.connect(boostFilter);
      boostFilter.connect(boostGain);
      boostGain.connect(sfxGain);
      noiseSrc.start();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, dur, type = 'sine', gainVal = 0.2, slideTo = null, bus = 'sfx') {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(24, slideTo), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(bus === 'music' ? musicGain : sfxGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function startMusic() {
    if (musicTimer) return;
    const notes = [110, 110, 146.83, 164.81, 130.81, 130.81, 164.81, 196.0];
    const lead = [440, 523.25, 587.33, 659.25, 587.33, 523.25, 493.88, 392.0];
    musicTimer = window.setInterval(() => {
      if (!ctx || ctx.state !== 'running' || muted || !musicEnabled) return;
      const bass = notes[stepIdx % notes.length];
      tone(bass, 0.21, 'sawtooth', 0.14, null, 'music');
      if (stepIdx % 2 === 0) {
        tone(lead[(stepIdx >> 1) % lead.length], 0.16, 'triangle', 0.08, null, 'music');
      }
      stepIdx++;
    }, 230);
  }

  function stopMusic() {
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  function syncVolumes() {
    if (!ctx) return;
    masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, ctx.currentTime, 0.04);
    sfxGain.gain.setTargetAtTime(sfxEnabled ? 0.85 : 0, ctx.currentTime, 0.04);
    musicGain.gain.setTargetAtTime(musicEnabled ? 0.24 : 0, ctx.currentTime, 0.04);
  }

  return {
    unlock() {
      ensureContext();
      startMusic();
    },
    setMuted(m) {
      muted = !!m;
      syncVolumes();
      return muted;
    },
    isMuted: () => muted,
    setSfxEnabled(v) {
      sfxEnabled = !!v;
      syncVolumes();
    },
    setMusicEnabled(v) {
      musicEnabled = !!v;
      syncVolumes();
    },
    updateContinuous(speedRatio, boosting, active) {
      if (!ctx || ctx.state !== 'running') return;
      if (!active || muted || !sfxEnabled) {
        engineGain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
        boostGain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
        return;
      }
      engineOsc.frequency.setTargetAtTime(58 + speedRatio * 125, ctx.currentTime, 0.06);
      engineGain.gain.setTargetAtTime(0.035 + speedRatio * 0.055, ctx.currentTime, 0.06);
      boostGain.gain.setTargetAtTime(boosting ? 0.18 : 0, ctx.currentTime, 0.04);
    },
    playJump(isDouble = false) {
      tone(isDouble ? 240 : 185, 0.14, 'triangle', 0.22, isDouble ? 520 : 380);
    },
    playFlip() {
      tone(290, 0.17, 'sawtooth', 0.18, 120);
    },
    playBallHit(strength = 0.6) {
      const amp = Math.max(0.12, Math.min(0.45, strength * 0.35));
      tone(145 + strength * 55, 0.13, 'triangle', amp, 52);
    },
    playBoostPad(big = false) {
      tone(big ? 520 : 420, 0.12, 'sine', 0.18, big ? 980 : 660);
    },
    playCountdown(isGo = false) {
      tone(isGo ? 880 : 440, isGo ? 0.32 : 0.14, 'square', 0.18, isGo ? 1040 : null);
    },
    playGoalExplosion() {
      tone(110, 0.75, 'sawtooth', 0.42, 32);
      tone(220, 0.55, 'triangle', 0.3, 440);
      setTimeout(() => tone(587.33, 0.35, 'square', 0.16, 783.99), 110);
    },
    playDemoExplosion() {
      tone(140, 0.48, 'sawtooth', 0.36, 28);
    },
    playGadget(id) {
      if (id === 'ready') tone(660, 0.14, 'sine', 0.16, 990);
      else if (id === 'freeze') tone(980, 0.28, 'sine', 0.22, 1480);
      else if (id === 'swap') tone(420, 0.26, 'triangle', 0.22, 1240);
      else if (id === 'haymaker' || id === 'boot') tone(220, 0.2, 'sawtooth', 0.28, 70);
      else tone(360, 0.22, 'triangle', 0.2, 620);
    },
    dispose() {
      stopMusic();
      if (ctx) ctx.close().catch(() => {});
    },
  };
}
