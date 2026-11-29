// GraveGain3dD: Procedural Web Audio SFX, Engine Hum, Sirens & Neo-DC In-Car Radio

export const RADIO_STATIONS = [
  { id: 'off', name: 'RADIO OFF', bpm: 0 },
  { id: 'synth', name: 'DC-99 SYNTHWAVE', bpm: 118, notes: [110, 130.81, 146.83, 164.81, 196, 220], wave: 'sawtooth' },
  { id: 'lofi', name: 'POTOMAC CHILLWAVE', bpm: 84, notes: [146.83, 174.61, 220, 261.63, 293.66], wave: 'triangle' },
  { id: 'news', name: 'EARTH EXODUS BROADCAST', bpm: 96, notes: [82.41, 98, 110, 123.47], wave: 'sine' }
];

export function createAudioEngine() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  let muted = false;
  let paused = false;
  let output = null;
  let radioIdx = 1; // Default DC-99 Synthwave when entering car
  let radioStep = 0;
  let radioTimer = 0;
  let sirenTimer = 0;
  let contactNoise = null;

  // Lazily-initialized continuous vehicle audio graph (engine hum, drift screech, turbo boost whoosh)
  let vehNodes = null;
  let engineVehicle = null;
  let droneAudio = null;
  let engineGear = 0;
  let engineTime = 0;
  const gearBoundaries = [0, 0.2, 0.41, 0.64, 0.86, 1.38];

  function ensureCtx() {
    if (!AudioCtx || muted || paused) return null;
    if (!ctx) {
      ctx = new AudioCtx();
      output = ctx.createGain();
      output.gain.value = 1;
      output.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function ensureVehicleNodes() {
    if (vehNodes || !ctx || ctx.state !== 'running') return vehNodes;
    const now = ctx.currentTime;

    // 1. Continuous Vehicle Engine Hum (low-pass filtered sawtooth + warm triangle sub)
    const engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.setValueAtTime(52, now);

    const engineSub = ctx.createOscillator();
    engineSub.type = 'triangle';
    engineSub.frequency.setValueAtTime(26, now);

    const engineSubGain = ctx.createGain();
    engineSubGain.gain.setValueAtTime(0.65, now);

    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.setValueAtTime(180, now);
    engineFilter.Q.setValueAtTime(2.2, now);

    const engineGain = ctx.createGain();
    engineGain.gain.setValueAtTime(0, now);

    engineOsc.connect(engineFilter);
    engineSub.connect(engineSubGain).connect(engineFilter);
    engineFilter.connect(engineGain).connect(output);
    engineOsc.start(now);
    engineSub.start(now);

    // Shared looping white-noise buffer for subtle drift screech & turbo boost whoosh
    const noiseLen = Math.floor(ctx.sampleRate * 1.5);
    const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) data[i] = Math.random() * 2 - 1;

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    noiseSrc.loop = true;

    // 2. Subtle Drift Tire Screech (narrow bandpass noise)
    const driftFilter = ctx.createBiquadFilter();
    driftFilter.type = 'bandpass';
    driftFilter.frequency.setValueAtTime(1550, now);
    driftFilter.Q.setValueAtTime(6.8, now);

    const driftGain = ctx.createGain();
    driftGain.gain.setValueAtTime(0, now);

    noiseSrc.connect(driftFilter).connect(driftGain).connect(output);

    // 3. Turbo Boost Whoosh (swept bandpass noise + subtle turbine whine)
    const boostFilter = ctx.createBiquadFilter();
    boostFilter.type = 'bandpass';
    boostFilter.frequency.setValueAtTime(480, now);
    boostFilter.Q.setValueAtTime(1.8, now);

    const boostGain = ctx.createGain();
    boostGain.gain.setValueAtTime(0, now);

    const turbineOsc = ctx.createOscillator();
    turbineOsc.type = 'triangle';
    turbineOsc.frequency.setValueAtTime(280, now);
    const turbineGain = ctx.createGain();
    turbineGain.gain.setValueAtTime(0.18, now);

    noiseSrc.connect(boostFilter).connect(boostGain).connect(output);
    turbineOsc.connect(turbineGain).connect(boostGain);

    const flightGain = ctx.createGain();
    flightGain.gain.setValueAtTime(0, now);
    turbineOsc.connect(flightGain).connect(output);

    const tireFilter = ctx.createBiquadFilter();
    tireFilter.type = 'lowpass';
    const tireGain = ctx.createGain();
    tireGain.gain.setValueAtTime(0, now);
    noiseSrc.connect(tireFilter).connect(tireGain).connect(output);

    noiseSrc.start(now);
    turbineOsc.start(now);

    vehNodes = {
      engineOsc,
      engineSub,
      engineFilter,
      engineGain,
      driftFilter,
      driftGain,
      boostFilter,
      boostGain,
      turbineOsc,
      flightGain,
      tireFilter,
      tireGain
    };
    return vehNodes;
  }

  function updateDroneAmbience(dt, drone, listener, yaw) {
    if (!ctx || ctx.state !== 'running' || muted || paused) return;
    if (!drone) {
      if (droneAudio) {
        droneAudio.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.17);
        droneAudio.source = null;
      }
      return;
    }
    if (!droneAudio) {
      const rotor = ctx.createOscillator();
      rotor.type = 'triangle';
      const gain = ctx.createGain();
      gain.gain.value = 0;
      const pan = ctx.createStereoPanner?.();
      rotor.connect(gain);
      if (pan) gain.connect(pan).connect(output);
      else gain.connect(output);
      rotor.start();
      droneAudio = { rotor, gain, pan, source: null, distance: 0 };
    }
    const dx = drone.position.x - listener.x;
    const dz = drone.position.z - listener.z;
    const distance = Math.hypot(dx, drone.position.y - listener.y, dz);
    const level = Math.max(0, 1 - distance / 42);
    const approach = droneAudio.source === drone && dt > 0 ? (droneAudio.distance - distance) / dt : 0;
    const doppler = Math.max(-26, Math.min(26, approach * 0.8));
    const side = (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / Math.max(8, distance);
    const now = ctx.currentTime;
    droneAudio.rotor.frequency.setTargetAtTime(182 + doppler, now, 0.15);
    droneAudio.gain.gain.setTargetAtTime(level * level * 0.046, now, 0.15);
    droneAudio.pan?.pan.setTargetAtTime(side, now, 0.15);
    droneAudio.source = drone;
    droneAudio.distance = distance;
  }

  function silenceVehicleNodes() {
    if (!vehNodes || !ctx) return;
    const now = ctx.currentTime;
    vehNodes.engineGain.gain.setTargetAtTime(0, now, 0.05);
    vehNodes.driftGain.gain.setTargetAtTime(0, now, 0.04);
    vehNodes.boostGain.gain.setTargetAtTime(0, now, 0.05);
    vehNodes.flightGain.gain.setTargetAtTime(0, now, 0.05);
    vehNodes.tireGain.gain.setTargetAtTime(0, now, 0.05);
  }

  function tone(freq, dur = 0.1, type = 'sawtooth', vol = 0.06, endFreq = null) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(gain).connect(output);
    osc.start(now);
    osc.stop(now + dur);
  }

  function playWeapon(idx) {
    if (idx === 0) {
      tone(150, 0.08, 'triangle', 0.10, 42); // Kinetic punch whoosh
      tone(88, 0.11, 'sine', 0.08, 36);
    } else if (idx === 1) {
      tone(540, 0.11, 'square', 0.068, 135); // Pulse Pistol
      tone(240, 0.06, 'triangle', 0.05, 80);
    } else if (idx === 2) {
      tone(440 + Math.random() * 45, 0.065, 'sawtooth', 0.052, 155); // Street SMG
    } else if (idx === 3) {
      tone(125, 0.20, 'sawtooth', 0.12, 38); // Riot Shotgun boom
      tone(310, 0.13, 'square', 0.065, 62);
      tone(72, 0.22, 'triangle', 0.10, 28);
    } else if (idx === 4) {
      tone(920, 0.24, 'triangle', 0.095, 190); // Rail Carbine crack
      tone(180, 0.18, 'sawtooth', 0.085, 55);
    } else {
      const sounds = [
        [280, 0.17, 'sine', 610], [440, 0.19, 'triangle', 880],
        [780, 0.25, 'sine', 310], [230, 0.12, 'triangle', 730],
        [950, 0.11, 'triangle', 225], [165, 0.25, 'sine', 65],
        [1020, 0.085, 'square', 350]
      ];
      const [frequency, duration, wave, ending] = sounds[idx - 5];
      tone(frequency, duration, wave, 0.055, ending);
    }
  }

  function playHitMarker(isKill = false) {
    if (isKill) {
      tone(1280, 0.06, 'triangle', 0.075, 1680);
      setTimeout(() => tone(1760, 0.09, 'sine', 0.065, 2040), 38);
    } else {
      tone(1120, 0.04, 'triangle', 0.055, 860);
    }
  }

  function playWeaponSwitch() {
    tone(420, 0.04, 'triangle', 0.04, 640);
  }

  function playJump() {
    tone(190, 0.09, 'sine', 0.055, 360);
  }

  function playGroundContact(surface, strength, landing) {
    const c = ensureCtx();
    if (!c || c.state !== 'running') return;
    if (!contactNoise) {
      contactNoise = c.createBuffer(1, Math.ceil(c.sampleRate * 0.4), c.sampleRate);
      const samples = contactNoise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }

    const soft = surface === 'soft';
    const now = c.currentTime;
    const duration = (landing ? 0.13 : 0.065) + (soft ? 0.025 : 0);
    const source = c.createBufferSource();
    const filter = c.createBiquadFilter();
    const gain = c.createGain();
    source.buffer = contactNoise;
    filter.type = 'bandpass';
    filter.frequency.value = (soft ? 620 : 1700) * (0.85 + Math.random() * 0.3);
    filter.Q.value = soft ? 0.7 : 1.2;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(Math.min(0.16, strength * (soft ? 0.085 : 0.13)), now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(filter).connect(gain).connect(output);
    source.start(now, Math.random() * 0.2, duration);
  }

  function playLand(intensity = 1, surface = 'hard') {
    playGroundContact(surface, intensity, true);
    tone(110, 0.09, 'triangle', Math.min(0.075, 0.035 * intensity), 42);
  }

  function playFootstep(sprint = false, surface = 'hard') {
    playGroundContact(surface, sprint ? 0.8 : 0.55, false);
    tone(95 + Math.random() * 25, 0.035, 'triangle', sprint ? 0.022 : 0.014, 50);
  }

  function playBoostStart() {
    tone(220, 0.18, 'sawtooth', 0.07, 540);
    tone(110, 0.24, 'triangle', 0.08, 280);
  }

  function playPlayerHit(shielded = false) {
    if (shielded) {
      tone(620, 0.09, 'sine', 0.07, 290);
      tone(220, 0.08, 'triangle', 0.06, 95);
    } else {
      tone(130, 0.14, 'sawtooth', 0.095, 44);
      tone(82, 0.16, 'triangle', 0.085, 32);
    }
  }

  function playStuntLand() {
    tone(130, 0.16, 'triangle', 0.10, 46);
    setTimeout(() => tone(520, 0.12, 'sine', 0.06, 780), 60);
  }

  function playCash() {
    tone(660, 0.09, 'sine', 0.07, 880);
    setTimeout(() => tone(990, 0.14, 'sine', 0.07, 1320), 65);
  }

  function playMissionComplete() {
    [440, 554.37, 659.25, 880].forEach((n, i) => {
      setTimeout(() => tone(n, 0.22, 'triangle', 0.08), i * 95);
    });
  }

  function playCrash(intensity = 1) {
    tone(95, 0.16, 'sawtooth', Math.min(0.12, 0.05 * intensity), 32);
  }

  function playExplosion() {
    tone(110, 0.55, 'sawtooth', 0.14, 24);
    tone(68, 0.72, 'triangle', 0.12, 18);
    setTimeout(() => tone(85, 0.35, 'square', 0.08, 22), 70);
  }

  function playRespray() {
    tone(320, 0.25, 'sine', 0.06, 980);
    setTimeout(() => tone(520, 0.28, 'triangle', 0.06, 1240), 140);
  }

  function playCarDoor() {
    tone(160, 0.08, 'triangle', 0.07, 70);
  }

  function cycleRadio() {
    radioIdx = (radioIdx + 1) % RADIO_STATIONS.length;
    tone(740, 0.05, 'sine', 0.04, 520);
    return RADIO_STATIONS[radioIdx];
  }

  function update(dt, inVehicle, speed, wantedLevel, isDrifting = false, isBoosting = false, vehicle = null, underPower = false, wetness = 0) {
    if (muted || paused || !ctx || ctx.state !== 'running') {
      silenceVehicleNodes();
      return;
    }

    // Continuous vehicle engine hum (low-pass filtered sawtooth + triangle sub), drift screech & turbo boost whoosh
    const nodes = ensureVehicleNodes();
    if (nodes) {
      const now = ctx.currentTime;
      const absSpeed = Math.abs(speed || 0);
      const spdNorm = Math.min(1.5, absSpeed / 36);

      if (inVehicle) {
        engineTime += dt;
        if (engineVehicle !== vehicle) {
          engineVehicle = vehicle;
          engineGear = 0;
        }
        const flying = !!vehicle?.spec.canFly;
        const boostAdd = isBoosting ? 1 : 0;
        const load = underPower ? 1 : 0;
        const speedRatio = absSpeed / (vehicle?.spec.maxSpeed || 48);
        while (engineGear < 4 && speedRatio > gearBoundaries[engineGear + 1] + 0.02) engineGear++;
        while (engineGear > 0 && speedRatio < gearBoundaries[engineGear] - 0.035) engineGear--;
        if (vehicle?.speed < 0) engineGear = 0;
        const lower = gearBoundaries[engineGear];
        const span = gearBoundaries[engineGear + 1] - lower;
        const revs = Math.max(0, Math.min(1.2, (speedRatio - lower) / span));
        const lift = flying ? Math.min(1, Math.max(0, vehicle.vy) / 20) : 0;
        const hull = vehicle ? vehicle.hp / vehicle.maxHp : 1;
        const roughness = Math.max(0, Math.min(1, (0.36 - hull) / 0.36));
        const sputter = (Math.sin(engineTime * 20) + 0.5 * Math.sin(engineTime * 43)) * roughness;
        const targetFreq = flying
          ? 54 + spdNorm * 40 + lift * 23 + boostAdd * 22 + sputter * 6
          : 48 + revs * 88 + load * 10 + boostAdd * 18 + sputter * 9;
        const targetCutoff = flying ? 145 + spdNorm * 155 : 155 + revs * 310 + load * 105;
        const targetEngGain = (flying ? 0.017 : 0.022) + load * 0.01 + boostAdd * 0.007 + sputter * 0.004;
        nodes.flightGain.gain.setTargetAtTime(flying ? 0.01 + lift * 0.011 + spdNorm * 0.005 : 0, now, 0.08);
        nodes.tireFilter.frequency.setTargetAtTime(650 + spdNorm * 440 + wetness * 650, now, 0.1);
        nodes.tireGain.gain.setTargetAtTime(flying ? 0 : Math.min(0.025, spdNorm * (0.012 + wetness * 0.006)), now, 0.1);

        nodes.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.08);
        nodes.engineSub.frequency.setTargetAtTime(targetFreq * 0.5, now, 0.08);
        nodes.engineFilter.frequency.setTargetAtTime(targetCutoff + boostAdd * 190, now, 0.08);
        nodes.engineGain.gain.setTargetAtTime(targetEngGain, now, 0.08);

        // Subtle drift tire screech when drifting at speed
        const driftingNow = !flying && Boolean(isDrifting) && absSpeed > 4;
        nodes.driftFilter.frequency.setTargetAtTime(1480 + Math.min(420, absSpeed * 9), now, 0.07);
        nodes.driftGain.gain.setTargetAtTime(driftingNow ? 0.024 : 0, now, 0.06);

        // Subtle turbo boost whoosh when boosting
        const boostingNow = Boolean(isBoosting);
        nodes.boostFilter.frequency.setTargetAtTime(420 + spdNorm * 460, now, 0.08);
        nodes.turbineOsc.frequency.setTargetAtTime(260 + spdNorm * 260 + lift * 180, now, 0.09);
        nodes.boostGain.gain.setTargetAtTime(boostingNow ? 0.034 : 0, now, 0.07);
      } else {
        engineVehicle = null;
        engineGear = 0;
        silenceVehicleNodes();
      }
    }

    // Police siren wail when Wanted >= 2
    if (wantedLevel >= 2) {
      sirenTimer -= dt;
      if (sirenTimer <= 0) {
        sirenTimer = 0.65;
        const hi = Math.random() > 0.5;
        tone(hi ? 660 : 880, 0.55, 'sine', 0.025, hi ? 880 : 660);
      }
    }
    // In-car Neo-DC procedural radio arpeggio
    const station = RADIO_STATIONS[radioIdx];
    if (inVehicle && station.bpm > 0) {
      const stepDur = 60 / station.bpm / 2;
      radioTimer -= dt;
      if (radioTimer <= 0) {
        radioTimer = stepDur;
        const note = station.notes[radioStep % station.notes.length];
        const octave = (radioStep % 8 === 0 || radioStep % 8 === 4) ? 0.5 : (radioStep % 3 === 0 ? 2 : 1);
        tone(note * octave, stepDur * 0.85, station.wave, 0.022, note * octave * 0.99);
        radioStep++;
      }
    }
  }

  return {
    ensureCtx,
    playWeapon,
    updateDroneAmbience,
    playHitMarker,
    playWeaponSwitch,
    playJump,
    playLand,
    playFootstep,
    playBoostStart,
    playPlayerHit,
    playStuntLand,
    playCash,
    playMissionComplete,
    playCrash,
    playExplosion,
    playRespray,
    playCarDoor,
    cycleRadio,
    getStation: () => RADIO_STATIONS[radioIdx],
    toggleMute: () => {
      muted = !muted;
      if (output) output.gain.setTargetAtTime(muted || paused ? 0 : 1, ctx.currentTime, 0.025);
      if (muted) silenceVehicleNodes();
      return muted;
    },
    isMuted: () => muted,
    setPaused(value) {
      if (paused === value) return;
      paused = value;
      if (output) output.gain.setTargetAtTime(paused || muted ? 0 : 1, ctx.currentTime, 0.025);
      if (paused) silenceVehicleNodes();
    },
    update
  };
}
