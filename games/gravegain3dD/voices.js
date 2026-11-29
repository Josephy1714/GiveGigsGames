// GraveGain 3dD — 10-mission voice pack. 100% code-generated, zero audio files.
// Tiny parametric robot-voice synth: each role is 3 numbers, each line is text.
// Total pack is ~6KB vs ~2MB for recorded WAVs.
import { NPC_LINES } from './npc-lines.js';
import { playNpcVoiceClip } from './npc-voice-clips.js';

export const VOICE_ROLES = {
  fixer: { base: 140, wobble: 24, wave: 'sawtooth', name: 'FIXER' },
  vance: { base: 110, wobble: 14, wave: 'square', name: 'SEN. VANCE' },
  curator: { base: 210, wobble: 30, wave: 'triangle', name: 'CURATOR' },
  kael: { base: 90, wobble: 12, wave: 'sawtooth', name: 'DIR. KAEL' },
  syndicate: { base: 175, wobble: 42, wave: 'square', name: 'SYNDICATE' },
  orbital: { base: 260, wobble: 50, wave: 'sine', name: 'ORBITAL' },
  shutter: { base: 300, wobble: 55, wave: 'square', name: 'SHUTTERBUGZ' },
  dispatch: { base: 150, wobble: 10, wave: 'triangle', name: 'DISPATCH' },
  eats: { base: 340, wobble: 60, wave: 'sine', name: 'NEON EATS' },
  chief: { base: 80, wobble: 16, wave: 'sawtooth', name: 'STATION 47' },
};

export const VOICE_CUE_NAMES = ['briefing', 'mid', 'complete'];

// m1..m10 saga + g1..g9 gigs: briefing / mid / complete. Intense future-crime arc.
export const VOICE_LINES = {
  m1: [
    { r: 'fixer', t: 'Kid, jack a Cyber-Cruiser on K Street. The Citadel pays in creds, not questions.' },
    { r: 'fixer', t: 'Metro-Sec is on you! Ghost the heat, then bring her home!' },
    { r: 'fixer', t: 'Clean steal. The envoy smiles. You are somebody now.' },
  ],
  m2: [
    { r: 'vance', t: 'That lobbyist convoy sells my district to the orbital cartel. Bury it at Dupont.' },
    { r: 'vance', t: 'Second runner bolting! Cut him down before Union Station!' },
    { r: 'vance', t: 'Subpoena delivered — by muzzle flash. The Senate owes you.' },
  ],
  m3: [
    { r: 'curator', t: 'The Genome core blooms in the Bio-Rotunda. Take it back from the syndicate!' },
    { r: 'curator', t: 'Spores in the air! Hold your breath and hold the line!' },
    { r: 'curator', t: 'The blossoms sing again. Earth remembers, courier.' },
  ],
  m4: [
    { r: 'kael', t: 'South Bank Neo-Pentagon went dark. Four rogue guns. Lights out, permanently.' },
    { r: 'kael', t: 'Half the squad down! Push the courtyard, no mercy!' },
    { r: 'kael', t: 'Blackout lifted. You are my favorite war crime.' },
  ],
  m5: [
    { r: 'syndicate', t: 'Pad 420 fuel sleeps behind orbital security. Wake it up. Loud.' },
    { r: 'syndicate', t: 'Alarms screaming! Crack the manifest before the lockdown!' },
    { r: 'syndicate', t: 'Fuel is ours. The stars just got closer, thief.' },
  ],
  m6: [
    { r: 'fixer', t: 'Neon rain, neon blood. A K-Street snitch runs with your bounty. Chase him down!' },
    { r: 'fixer', t: 'He is calling backup! Run him off the avenue NOW!' },
    { r: 'fixer', t: 'Snitch silenced. The rain washes everything but reputation.' },
  ],
  m7: [
    { r: 'orbital', t: 'Ghost convoy on the Potomac circuit. Beat their drone pacers, gate by gate!' },
    { r: 'orbital', t: 'Final lap! Your engine screams louder than their AI!' },
    { r: 'orbital', t: 'Track record shattered. The crowd chants your street name!' },
  ],
  m8: [
    { r: 'curator', t: 'The Undercity rises! Three barricades, three warlords. Break them!' },
    { r: 'curator', t: 'Second barricade falling! The tunnels shake with your name!' },
    { r: 'curator', t: 'The Undercity breathes free. You lit the fuse.' },
  ],
  m9: [
    { r: 'kael', t: 'Precinct 9 holds our people in lockup. Storm it. Lose the heat or die trying.' },
    { r: 'kael', t: 'Cells open! Now vanish — Metro-Sec wants your ghost!' },
    { r: 'kael', t: 'Ghosted. You walked through hell and the cameras blinked.' },
  ],
  m10: [
    { r: 'syndicate', t: 'Orbital Reckoning. The launch manifest, the vault, the traitor. All at Pad 420.' },
    { r: 'syndicate', t: 'The traitor runs for the shuttle! End this before liftoff!' },
    { r: 'orbital', t: 'Reckoning complete. Gravelord of Neo-DC. Legend.' },
  ],
  g1: [
    { r: 'fixer', t: 'Rival smugglers clog my canal. Clear the stash, keep a cut.' },
    { r: 'fixer', t: 'They are regrouping! Finish the stash run!' },
    { r: 'fixer', t: 'Canal is mine again. The Fixer pays cash.' },
  ],
  g2: [
    { r: 'syndicate', t: 'A Union courier carries tech I need. Take it at the station.' },
    { r: 'syndicate', t: 'Couriers scattering! Cut them all down!' },
    { r: 'syndicate', t: 'Package secured. The Broker is pleased.' },
  ],
  g3: [
    { r: 'shutter', t: 'Vex Moreau lands at dusk! Red carpet, Union Market — be there first!' },
    { r: 'shutter', t: 'Got the shot! Now tail the entourage — do NOT lose them!' },
    { r: 'shutter', t: 'SOLD! Front page everywhere. You are my favorite lens!' },
  ],
  g4: [
    { r: 'fixer', t: 'A courier needs a shadow to the Citadel. You are the shadow. Keep them breathing.' },
    { r: 'fixer', t: 'Company! Draw their fire — the client must not bleed!' },
    { r: 'fixer', t: 'Delivered breathing. The Concierge pays premium.' },
  ],
  g5: [
    { r: 'dispatch', t: 'Surge is spiking! Three fares, one shift. Wheels rolling, driver!' },
    { r: 'dispatch', t: 'Two fares down, ratings golden. One more — the big tip!' },
    { r: 'dispatch', t: 'Shift complete! Five stars across the board. Surge cash is yours!' },
  ],
  g6: [
    { r: 'eats', t: 'New order! Grab the bags at the ghost kitchen — fast, fast, fast!' },
    { r: 'eats', t: 'First drop steaming! Two more mouths waiting — GO!' },
    { r: 'eats', t: 'All drops hot! Tip maximized. The app loves you!' },
  ],
  g7: [
    { r: 'kael', t: 'Badge is on, Auxiliary. Walk my beat — three checkpoints. Make me proud.' },
    { r: 'kael', t: 'Half the beat walked. Keep it clean, keep moving.' },
    { r: 'kael', t: 'Shift logged. Metro-Sec salutes you, officer.' },
  ],
  g8: [
    { r: 'chief', t: 'Three alarms, one engine! Roll out, firefighter — the city is burning!' },
    { r: 'chief', t: 'One fire down! The wind is spreading it — move!' },
    { r: 'chief', t: 'All fires out! Station 47 buys the first round!' },
  ],
  g9: [
    { r: 'dispatch', t: 'Trauma call! Cyclist down at the Memorial — golden hour is ticking!' },
    { r: 'dispatch', t: 'Patient stable-ish! Now run — the clinic awaits, do not lose them!' },
    { r: 'dispatch', t: 'Patient delivered alive. The Dispatcher logs a save!' },
  ],
};

function hashN(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

let retryHandles = [];
let directorBound = false;
let activeMissionVoiceGen = 0;

function clearVoiceRetries() {
  for (const id of retryHandles) clearTimeout(id);
  retryHandles = [];
}

function ensureDirector(audio) {
  if (directorBound || !audio?.onAudioStateChange) return;
  directorBound = true;
  audio.onAudioStateChange(({ muted, paused }) => {
    if (muted || paused) clearVoiceRetries();
  });
}

function estimateLineDurationSec(text) {
  const words = String(text).split(/\s+/).filter(Boolean).length;
  return Math.min(9, Math.max(1.2, words * 0.38 + 0.5));
}

function spatialPan(spatial) {
  const p = spatial.position;
  const l = spatial.listener;
  const dx = (p.x ?? 0) - (l.x ?? 0);
  const dz = (p.z ?? 0) - (l.z ?? 0);
  const dy = (p.y ?? 0) - (l.y ?? 0);
  const dist = Math.hypot(dx, dy, dz);
  const side = spatial.yaw !== undefined && spatial.yaw !== null
    ? (dx * Math.cos(spatial.yaw) - dz * Math.sin(spatial.yaw)) / Math.max(6, dist)
    : dx / Math.max(6, dist);
  const attenuation = Math.max(0.15, Math.min(1, 1 - dist / 42));
  return { pan: Math.max(-1, Math.min(1, side)), gain: attenuation };
}

function connectSyllable(g, ctx, audio, spatial) {
  const bus = audio?.routeVoiceOutput?.() || ctx.destination;
  if (!spatial?.position || !spatial?.listener || typeof ctx.createStereoPanner !== 'function') {
    g.connect(bus);
    return;
  }
  const { pan, gain: distGain } = spatialPan(spatial);
  const panner = ctx.createStereoPanner();
  panner.pan.value = pan;
  const dist = ctx.createGain();
  dist.gain.value = distGain;
  g.connect(dist).connect(panner).connect(bus);
}

// Playback guarantee: one-shot lines (briefings, rank-ups, reports) must not
// die when the AudioContext is still suspended (autoplay policy) or the map
// screen has audio paused. Every speak tries now, then retries once ~700ms
// later when the map has closed and the context has had a chance to resume.
function attemptWithRetry(audio, renderFn) {
  if (!audio || typeof audio.ensureCtx !== 'function') return false;
  ensureDirector(audio);
  if (audio.isMuted?.() || audio.isPaused?.()) return false;

  const attempt = () => {
    if (audio.isMuted?.() || audio.isPaused?.()) return false;
    let ctx = null;
    try { ctx = audio.ensureCtx(); } catch { ctx = null; }
    if (!ctx || ctx.state !== 'running') return false;
    try { renderFn(ctx); } catch { return false; }
    return true;
  };

  if (attempt()) return true;
  const t1 = setTimeout(() => { attempt(); }, 700);
  const t2 = setTimeout(() => { attempt(); }, 1600);
  retryHandles.push(t1, t2);
  return false;
}

function scheduleVoiceDuck(audio, text) {
  const sec = estimateLineDurationSec(text);
  audio?.setVoiceDuck?.(sec);
}

export function speakVoice(audio, text, roleId = 'fixer', spatial = null) {
  scheduleVoiceDuck(audio, text);
  return attemptWithRetry(audio, (ctx) => {
    const role = VOICE_ROLES[roleId] || VOICE_ROLES.fixer;
    const words = String(text).split(/\s+/).filter(Boolean);
    const now = ctx.currentTime + 0.03;
    let t = now;
    const h0 = hashN(text + roleId);
    words.forEach((w, wi) => {
      const sylls = Math.max(1, Math.min(3, Math.round(w.length / 3)));
      for (let s = 0; s < sylls; s++) {
        const h = hashN(w + s + wi + h0);
        const dur = 0.07 + (h % 5) * 0.012;
        const f = role.base * (1 + ((h % 40) - 20) / 220) + Math.sin((wi + s) * 1.4) * role.wobble;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        const flt = ctx.createBiquadFilter();
        osc.type = role.wave;
        osc.frequency.setValueAtTime(Math.max(40, f), t);
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, f * (1 + ((h % 13) - 6) / 100)), t + dur);
        flt.type = 'bandpass';
        flt.frequency.value = Math.min(3200, Math.max(300, f * 3.2));
        flt.Q.value = 1.1;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.11, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
        osc.connect(flt).connect(g);
        connectSyllable(g, ctx, audio, spatial);
        osc.start(t);
        osc.stop(t + dur + 0.02);
        t += dur + 0.015;
      }
      t += 0.03;
      if (t - now > 6) return;
    });
  });
}

export function playMissionCue(audio, missionId, cueIdx = 0) {
  const lines = VOICE_LINES[missionId];
  if (!lines || !lines[cueIdx]) return null;
  const line = lines[cueIdx];
  const gen = ++activeMissionVoiceGen;
  clearVoiceRetries();
  const ok = speakVoice(audio, line.t, line.r);
  if (!ok && gen === activeMissionVoiceGen) {
    // Retries will pick up via attemptWithRetry; line metadata still valid for UI banners.
  }
  return line;
}

export function playMissionFailVoice(audio, missionId = null) {
  const role = missionId && VOICE_LINES[missionId]?.[0]?.r ? VOICE_LINES[missionId][0].r : 'dispatch';
  const roleName = VOICE_ROLES[role]?.name || 'DISPATCH';
  try { audio?.playGigFail?.(); } catch { /* sfx best-effort */ }
  speakVoice(audio, `${roleName} reports gig scrubbed. Cool off and re-offer when the heat dies.`, role);
}

export function getMissionVoiceLine(missionId, cueIdx = 0) {
  return VOICE_LINES[missionId]?.[cueIdx] ?? null;
}

// Recorded NPC clip first; parametric street synth fallback from npc-lines bank.
export function playNpcStreetVoice(audio, npc, category, listener = null, yaw = null) {
  if (!audio || !npc) return false;
  if (audio.isMuted?.() || audio.isPaused?.()) return false;

  const recorded = playNpcVoiceClip(audio, npc, category);
  if (recorded) return true;

  const pool = NPC_LINES[category];
  if (!pool?.length) return false;
  const seed = Math.abs(Math.floor(Number(npc.voiceSeed) || 0));
  const text = pool[(seed + category.length) % pool.length];
  const gender = npc.gender === 'f' ? 'f' : 'm';
  const spatial = listener && npc.position
    ? { position: npc.position, listener, yaw }
    : (npc.position && listener ? { position: npc.position, listener, yaw } : null);
  return speakNpcVoice(audio, text, gender, seed, spatial);
}

// Per-NPC street voice: timbre from NPC gender, detuned per NPC seed so every
// civilian and cop sounds distinct. Same tiny synth core — still zero assets.
export function speakNpcVoice(audio, text, gender = 'm', seed = 0, spatial = null) {
  scheduleVoiceDuck(audio, text);
  return attemptWithRetry(audio, (ctx) => {
    const s = Math.abs(Math.floor(Number(seed) || 0));
    const female = gender === 'f';
    const base = female ? 195 + (s % 55) : 100 + (s % 55);
    const wave = (s % 2 === 0) ? (female ? 'triangle' : 'sawtooth') : 'square';
    const wobble = 8 + (s % 23);
    const words = String(text).split(/\s+/).filter(Boolean);
    const now = ctx.currentTime + 0.03;
    let t = now;
    const h0 = hashN(text + 'npc' + s);
    const semitone = Math.pow(2, ((s % 7) - 3) / 12);
    words.forEach((w, wi) => {
      const sylls = Math.max(1, Math.min(2, Math.round(w.length / 4)));
      for (let q = 0; q < sylls; q++) {
        const h = hashN(w + q + wi + h0);
        const dur = 0.06 + (h % 4) * 0.012;
        const f = base * semitone * (1 + ((h % 30) - 15) / 200) + Math.sin((wi + q) * 1.7) * wobble;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        const flt = ctx.createBiquadFilter();
        osc.type = wave;
        osc.frequency.setValueAtTime(Math.max(40, f), t);
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, f * (1 + ((h % 11) - 5) / 100)), t + dur);
        flt.type = 'bandpass';
        flt.frequency.value = Math.min(3400, Math.max(300, f * 3));
        flt.Q.value = 1.2;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.09, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
        osc.connect(flt).connect(g);
        connectSyllable(g, ctx, audio, spatial);
        osc.start(t);
        osc.stop(t + dur + 0.02);
        t += dur + 0.015;
      }
      t += 0.03;
      if (t - now > 5) return;
    });
  });
}