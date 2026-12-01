/**
 * Procedural spatial audio — footsteps, melee, screamers, ambience (no sample assets).
 */

export function createAudio() {
  let ctx = null;
  let muted = false;
  let master = null;
  let ambient = null;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.7;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function unlock() {
    ensure();
    startAmbient();
  }

  function setMuted(v) {
    muted = v;
    if (master) master.gain.setTargetAtTime(muted ? 0 : 0.7, ctx?.currentTime || 0, 0.05);
  }

  function tone({ freq = 220, dur = 0.1, type = 'sine', gain = 0.05, slide = 0, x = 0, z = 0, listener = null }) {
    if (muted) return;
    const c = ensure();
    if (!c || !master) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), now + dur);
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    let node = g;
    if (listener && c.createPanner) {
      const p = c.createPanner();
      p.panningModel = 'HRTF';
      p.distanceModel = 'inverse';
      p.refDistance = 4;
      p.maxDistance = 80;
      p.rolloffFactor = 1.2;
      p.setPosition(x, 1, z);
      try {
        c.listener.setPosition(listener.x, listener.y || 1, listener.z);
      } catch { /* older API */ }
      g.connect(p);
      p.connect(master);
      node = null;
    } else {
      g.connect(master);
    }
    osc.connect(g);
    osc.start(now);
    osc.stop(now + dur + 0.02);
    return node;
  }

  function startAmbient() {
    if (ambient || muted) return;
    const c = ensure();
    if (!c || !master) return;
    ambient = c.createGain();
    ambient.gain.value = 0;
    ambient.connect(master);
    for (const [freq, level, type] of [[55, 0.4, 'sine'], [78, 0.2, 'triangle'], [110, 0.08, 'sine']]) {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      g.gain.value = level;
      osc.connect(g);
      g.connect(ambient);
      osc.start();
    }
    ambient.gain.setTargetAtTime(0.035, c.currentTime, 3);
  }

  const listenerOf = (player) => (player ? { x: player.x, y: player.y, z: player.z } : null);

  return {
    unlock,
    setMuted,
    get muted() { return muted; },
    toggle() { setMuted(!muted); return muted; },
    footstep(player, sprint = false) {
      tone({
        freq: sprint ? 90 : 70,
        dur: 0.06,
        type: 'triangle',
        gain: sprint ? 0.04 : 0.025,
        slide: -20,
        x: player.x,
        z: player.z,
        listener: listenerOf(player),
      });
    },
    swing(player) {
      tone({ freq: 200, dur: 0.09, type: 'square', gain: 0.035, slide: -90, x: player.x, z: player.z, listener: listenerOf(player) });
    },
    hit(x, z, player) {
      tone({ freq: 120, dur: 0.12, type: 'sawtooth', gain: 0.05, slide: -60, x, z, listener: listenerOf(player) });
    },
    scream(x, z, player) {
      tone({ freq: 680, dur: 0.55, type: 'sawtooth', gain: 0.07, slide: 220, x, z, listener: listenerOf(player) });
      setTimeout(() => tone({ freq: 520, dur: 0.4, type: 'square', gain: 0.05, slide: -100, x, z, listener: listenerOf(player) }), 80);
    },
    craft(player) {
      tone({ freq: 340, dur: 0.08, type: 'triangle', gain: 0.04, slide: 40, x: player.x, z: player.z, listener: listenerOf(player) });
    },
    hurt(player) {
      tone({ freq: 85, dur: 0.18, type: 'triangle', gain: 0.06, slide: -40, x: player.x, z: player.z, listener: listenerOf(player) });
    },
    engine(player, rpm = 0.5) {
      tone({ freq: 60 + rpm * 40, dur: 0.08, type: 'sawtooth', gain: 0.02 + rpm * 0.02, x: player.x, z: player.z, listener: listenerOf(player) });
    },
    ui() {
      tone({ freq: 520, dur: 0.05, type: 'sine', gain: 0.03 });
    },
  };
}
