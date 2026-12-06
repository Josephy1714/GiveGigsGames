import assert from 'node:assert/strict';
import { createAudioEngine } from '../../games/gravegain3dD/audio.js';

const tones = [];
const parameter = () => ({
  setTargetAtTime() {},
  setValueAtTime() {},
  exponentialRampToValueAtTime() {},
});

class TestAudioContext {
  currentTime = 0;
  state = 'running';
  destination = {};

  createGain() {
    return { gain: parameter(), connect: (destination) => destination };
  }

  createOscillator() {
    const oscillator = {
      frequency: parameter(),
      connect: (destination) => destination,
      start: () => tones.push(this.currentTime),
      stop() {},
    };
    return oscillator;
  }
}

globalThis.window = { AudioContext: TestAudioContext };
const audio = createAudioEngine();
const context = audio.ensureCtx();
const listener = { x: 0, y: 0, z: 0 };
const drone = { position: { x: 0, y: 15, z: 0 } };
const updateWanted = (state) => audio.update(0.016, false, 0, 2, false, false, null, false, 0, state);

assert.equal(audio.getStation().id, 'off', 'The radio starts silent');
updateWanted('search');
tones.length = 0;
audio.playHonk();
audio.updateDroneAmbience(drone, listener);
assert.equal(tones.length, 0, 'Starting the game does not trigger an ambient cue immediately');

context.currentTime = 10;
updateWanted('search');
assert.equal(tones.length, 0, 'Search mode does not run a siren');
updateWanted('pursuit');
assert.equal(tones.length, 2, 'Pursuit plays a brief two-tone siren');
context.currentTime = 30;
audio.updateDroneAmbience(drone, listener);
audio.playAlarm();
audio.playHonk();
updateWanted('pursuit');
assert.equal(tones.length, 2, 'Nearby sounds share a cooldown rather than stacking');

context.currentTime = 66;
audio.updateDroneAmbience(drone, listener);
assert.equal(tones.length, 3, 'A short drone sound can play once the cooldown expires');
assert.equal(audio.cycleRadio().id, 'synth', 'Players can still turn the radio on');
console.log('quiet-audio.unit.mjs: ambient cooldown, pursuit siren, and radio controls passed.');
