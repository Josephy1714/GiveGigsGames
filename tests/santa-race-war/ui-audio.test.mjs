import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { SURFACE_IDS, ITEM_IDS, DRIFT_TIERS } from '../../games/santa-race-war/src/contracts.js';
import { EventBus, EVENT_TYPES } from '../../games/santa-race-war/src/core/events.js';
import { SaveManager } from '../../games/santa-race-war/src/core/save.js';
import {
  HudController,
  NITRO_ARC_LEN,
  DRIFT_ARC_LEN,
  formatTime,
  formatDelta,
  formatRank,
  kmhToMph,
  computeArcDashOffset,
} from '../../games/santa-race-war/src/ui/hud.js';
import {
  SynthAudio,
  computeEngineFreq,
  computeSurfaceFilter,
} from '../../games/santa-race-war/src/audio/synth-audio.js';
import { MenuController } from '../../games/santa-race-war/src/ui/menus.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(__dirname, '../../games/santa-race-war');

function createMockElement(id) {
  const classes = new Set();
  const attrs = new Map();
  return {
    id,
    textContent: '',
    innerHTML: '',
    hidden: false,
    style: {},
    dataset: {},
    classList: {
      add: (c) => classes.add(c),
      remove: (c) => classes.delete(c),
      toggle: (c, force) => {
        if (force === undefined) {
          if (classes.has(c)) { classes.delete(c); return false; }
          classes.add(c); return true;
        }
        if (force) classes.add(c); else classes.delete(c);
        return Boolean(force);
      },
      contains: (c) => classes.has(c),
    },
    setAttribute: (k, v) => attrs.set(k, String(v)),
    getAttribute: (k) => attrs.get(k) ?? null,
    addEventListener: () => {},
    removeEventListener: () => {},
  };
}

function createMockHudDocument() {
  const ids = [
    'hud', 'hud-mode-label', 'hud-place', 'hud-lap', 'hud-timer', 'hud-delta',
    'hud-speed', 'hud-speed-unit', 'hud-gear', 'hud-nitro-arc', 'hud-drift-arc',
    'hud-item-slot', 'hud-item-icon', 'hud-item-name', 'hud-item-hint',
    'hud-coins', 'hud-combo', 'hud-scoreboard', 'hud-countdown', 'hud-wrongway',
    'hud-rear-threat', 'hud-toast', 'minimap-canvas', 'hud-btn-cam', 'hud-btn-pause',
    'touch-controls', 'touch-left', 'touch-right', 'touch-item', 'touch-drift',
    'touch-nitro', 'touch-brake', 'touch-gas',
  ];
  const map = new Map(ids.map((id) => [id, createMockElement(id)]));
  return {
    map,
    getElementById: (id) => map.get(id) || null,
  };
}

// 1. Pure HUD formatting & SVG arc calculations
assert.equal(formatTime(0), '00:00.00');
assert.equal(formatTime(-4.2), '00:00.00');
assert.equal(formatTime(75.42), '01:15.42');
assert.equal(formatTime(125.05), '02:05.05');

assert.equal(formatDelta(null), '');
assert.equal(formatDelta(0.425), '+0.42s');
assert.equal(formatDelta(-1.3), '-1.30s');

assert.equal(formatRank(1), '1st');
assert.equal(formatRank(2), '2nd');
assert.equal(formatRank(3), '3rd');
assert.equal(formatRank(4), '4th');
assert.equal(formatRank(11), '11th');
assert.equal(formatRank(12), '12th');
assert.equal(formatRank(13), '13th');
assert.equal(formatRank(21), '21st');

assert.ok(Math.abs(kmhToMph(100) - 62.1371) < 0.001);
assert.equal(computeArcDashOffset(0, NITRO_ARC_LEN), NITRO_ARC_LEN);
assert.equal(computeArcDashOffset(1, NITRO_ARC_LEN), 0);
assert.equal(computeArcDashOffset(0.5, DRIFT_ARC_LEN), 96);
assert.equal(computeArcDashOffset(1.8, 200), 0);
assert.equal(computeArcDashOffset(-0.5, 200), 200);

// 2. HudController dirty-checking (zero redundant DOM writes on identical frames)
const mockDoc = createMockHudDocument();
const bus = new EventBus();
const hud = new HudController({ doc: mockDoc, eventBus: bus });

const baseHudState = {
  visible: true,
  modeLabel: 'GRAND PRIX',
  rank: 2,
  lap: 2,
  totalLaps: 3,
  elapsedSec: 63.15,
  splitDeltaSec: -0.45,
  speedKmh: 160,
  speedUnit: 'kmh',
  gear: 4,
  nitroRatio: 0.5,
  driftRatio: 0.75,
  driftTier: DRIFT_TIERS.ORANGE,
  heldItem: ITEM_IDS.CANDY_CANE_MISSILE,
  coins: 7,
  combo: 3,
  countdownText: '',
  wrongWay: false,
  rearThreat: true,
  scoreboard: [
    { rank: 1, name: 'Nick Prime', score: '01:02.70', isPlayer: false },
    { rank: 2, name: 'Jingle Spark', score: '01:03.15', isPlayer: true },
  ],
};

hud.update(baseHudState);
const writesAfterFirst = hud.getDomWriteCount();
assert.ok(writesAfterFirst > 0, 'First HUD update writes DOM fields');
assert.equal(mockDoc.map.get('hud-place').textContent, '2nd');
assert.equal(mockDoc.map.get('hud-speed').textContent, '160');
assert.equal(mockDoc.map.get('hud-speed-unit').textContent, 'KM/H');
assert.equal(mockDoc.map.get('hud-nitro-arc').getAttribute('stroke-dashoffset'), String(computeArcDashOffset(0.5, NITRO_ARC_LEN)));
assert.equal(mockDoc.map.get('hud-item-name').textContent, 'Candy Missile');

// Second identical update must perform 0 DOM writes
hud.update(baseHudState);
assert.equal(hud.getDomWriteCount(), writesAfterFirst, 'Identical HUD state triggers zero redundant DOM writes');

// Mutating speedUnit -> mph must update speed & unit
hud.update({ ...baseHudState, speedUnit: 'mph' });
assert.ok(hud.getDomWriteCount() > writesAfterFirst, 'Changed HUD state triggers targeted DOM writes');
assert.equal(mockDoc.map.get('hud-speed').textContent, String(Math.round(kmhToMph(160))));
assert.equal(mockDoc.map.get('hud-speed-unit').textContent, 'MPH');

// EventBus toast integration
bus.emit(EVENT_TYPES.TOAST, { text: 'Lap 2!', tone: 'gold', duration: 1.5 });
hud.update({ ...baseHudState, speedUnit: 'mph', dt: 0.016 });
assert.equal(mockDoc.map.get('hud-toast').hidden, false);
assert.equal(mockDoc.map.get('hud-toast').textContent, 'Lap 2!');
hud.dispose();

// 3. SynthAudio pure Node headless safety & computeEngineFreq
assert.equal(typeof window, 'undefined', 'Running in pure Node without window');
const headlessAudio = new SynthAudio({ masterVol: 0.8, musicVol: 0.5, engineVol: 0.7, sfxVol: 0.9 });
assert.equal(headlessAudio.unlock(), false, 'Headless unlock returns false cleanly without throwing');
headlessAudio.setVolumes({ master: 0.6, music: 0.4, engine: 0.5, sfx: 0.7 });
assert.deepEqual(headlessAudio.getVolumes(), { master: 0.6, music: 0.4, engine: 0.5, sfx: 0.7 });
headlessAudio.setMuted(true);
assert.equal(headlessAudio.isMuted(), true);
headlessAudio.updateEngine({ speedKmh: 145, throttle: 1, nitroActive: true, surfaceId: SURFACE_IDS.BLACK_ICE });
headlessAudio.playCountdown(3);
headlessAudio.playCountdown('go');
headlessAudio.playPickup('item');
headlessAudio.playItemUse(ITEM_IDS.FREEZE_RAY);
headlessAudio.playDriftMiniTurbo(3);
headlessAudio.playCombatHit(0.9);
headlessAudio.playHeavyRam(1.1);
headlessAudio.playKO();
headlessAudio.playLapComplete(true);
headlessAudio.playRaceFinish(1);
headlessAudio.dispose();

// 6-gear RPM/pitch progression checks
const g1 = computeEngineFreq(10, { throttle: 0.5 });
const g2 = computeEngineFreq(55, { throttle: 0.8 });
const g3 = computeEngineFreq(95, { throttle: 0.8 });
const g4 = computeEngineFreq(140, { throttle: 0.8 });
const g5 = computeEngineFreq(180, { throttle: 0.9 });
const g6 = computeEngineFreq(235, { throttle: 1.0, nitroActive: true });

assert.equal(g1.gear, 1);
assert.equal(g2.gear, 2);
assert.equal(g3.gear, 3);
assert.equal(g4.gear, 4);
assert.equal(g5.gear, 5);
assert.equal(g6.gear, 6);
assert.equal(g6.triFreq, Number((g6.sawFreq * 2).toFixed(2)));
assert.ok(g6.turboFreq > g1.turboFreq, 'Turbo whistle frequency rises with speed and nitro');

// Surface tire filter profiles
const surfAsphalt = computeSurfaceFilter(SURFACE_IDS.ASPHALT, 120, false, true, 0);
const surfIce = computeSurfaceFilter(SURFACE_IDS.BLACK_ICE, 120, true, true, 0);
const surfAir = computeSurfaceFilter(SURFACE_IDS.SNOW_DUSTED, 120, true, false, 0);
assert.ok(surfIce.freq > surfAsphalt.freq, 'Black ice produces higher-frequency scrape than asphalt');
assert.equal(surfAir.gain, 0, 'Airborne vehicle produces zero tire noise');

// Mock AudioContext synthesis test
let oscCount = 0;
class MockAudioContext {
  currentTime = 1.0;
  state = 'running';
  sampleRate = 8000;
  destination = {};
  createGain() {
    return { gain: { value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} }, connect() {} };
  }
  createOscillator() {
    oscCount++;
    return { type: 'sine', frequency: { value: 440, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} }, connect() {}, start() {}, stop() {} };
  }
  createBiquadFilter() {
    return { type: 'lowpass', frequency: { value: 500, setValueAtTime() {}, setTargetAtTime() {} }, Q: { value: 1, setTargetAtTime() {} }, connect() {} };
  }
  createBuffer(_ch, len) {
    return { getChannelData: () => new Float32Array(len) };
  }
  createBufferSource() {
    return { buffer: null, loop: false, connect() {}, start() {}, stop() {} };
  }
  close() { return Promise.resolve(); }
}

const mockAudio = new SynthAudio({ AudioContext: MockAudioContext });
assert.equal(mockAudio.unlock(), true);
mockAudio.updateEngine({ speedKmh: 185, throttle: 1, nitroActive: true, driftActive: true, grounded: true, surfaceId: SURFACE_IDS.BRIDGE_TIMBER });
mockAudio.playPickup('item');
mockAudio.playHeavyRam(1.0);
assert.ok(oscCount >= 5, 'Mock AudioContext initialized continuous synth + triggered SFX oscillators');
mockAudio.dispose();

// 4. MenuController headless smoke check
const saveMgr = new SaveManager();
const menuCtrl = new MenuController({ saveManager: saveMgr, audio: headlessAudio });
menuCtrl.setTab('garage');
menuCtrl.setTab('drivers');
menuCtrl.setTab('career');
menuCtrl.setTab('settings');
menuCtrl.setTab('main');
menuCtrl.dispose();

// 5. Zero root-absolute asset URLs in game.css and guide.html
const cssContent = fs.readFileSync(path.join(gameDir, 'game.css'), 'utf8');
const guideContent = fs.readFileSync(path.join(gameDir, 'guide.html'), 'utf8');

const rootAbsCssMatches = cssContent.match(/url\(\s*['"]?\s*\/[^/]/g) || [];
assert.equal(rootAbsCssMatches.length, 0, `game.css must not contain root-absolute URLs, found: ${rootAbsCssMatches.join(', ')}`);

const rootAbsHtmlMatches = guideContent.match(/\b(?:href|src)\s*=\s*["']\s*\/[^/]/gi) || [];
assert.equal(rootAbsHtmlMatches.length, 0, `guide.html must not contain root-absolute URLs, found: ${rootAbsHtmlMatches.join(', ')}`);
assert.ok(guideContent.includes('./index.html'), 'guide.html uses relative ./index.html link');
assert.ok(guideContent.includes('./game.css'), 'guide.html uses relative ./game.css link');

console.log('ui-audio.test.mjs: ALL ASSERTIONS PASSED');
