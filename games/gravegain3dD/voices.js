// GraveGain 3dD — mission + street voices via shared Kokoro 82M TTS.
import { NPC_LINES } from './npc-lines.js';
import { playNpcVoiceClip } from './npc-voice-clips.js';
import { GGG_KOKORO } from '../_shared/kokoro-tts.js';

export const VOICE_ROLES = {
  fixer: { name: 'FIXER', kokoro: 'am_puck' },
  vance: { name: 'SEN. VANCE', kokoro: 'bm_george' },
  curator: { name: 'CURATOR', kokoro: 'af_bella' },
  kael: { name: 'DIR. KAEL', kokoro: 'am_onyx' },
  syndicate: { name: 'SYNDICATE', kokoro: 'am_fenrir' },
  orbital: { name: 'ORBITAL', kokoro: 'af_nicole' },
  shutter: { name: 'SHUTTERBUGZ', kokoro: 'af_jessica' },
  dispatch: { name: 'DISPATCH', kokoro: 'am_echo' },
  eats: { name: 'NEON EATS', kokoro: 'af_nova' },
  chief: { name: 'STATION 47', kokoro: 'bm_lewis' },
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

function makeSpatialDestination(ctx, audio, spatial) {
  const bus = audio?.routeVoiceOutput?.() || ctx.destination;
  if (!spatial?.position || !spatial?.listener || typeof ctx.createStereoPanner !== 'function') {
    return bus;
  }
  const { pan, gain: distGain } = spatialPan(spatial);
  const panner = ctx.createStereoPanner();
  panner.pan.value = pan;
  const dist = ctx.createGain();
  dist.gain.value = distGain;
  dist.connect(panner).connect(bus);
  return dist;
}

// Playback guarantee: one-shot lines (briefings, rank-ups, reports) must not
// die when the AudioContext is still suspended (autoplay policy) or the map
// screen has audio paused. Every speak tries now, then retries once ~700ms
// later when the map has closed and the context has had a chance to resume.
function attemptWithRetry(audio, speakFn) {
  if (!audio || typeof audio.ensureCtx !== 'function') return false;
  ensureDirector(audio);
  if (audio.isMuted?.() || audio.isPaused?.()) return false;

  const attempt = () => {
    if (audio.isMuted?.() || audio.isPaused?.()) return false;
    let ctx = null;
    try { ctx = audio.ensureCtx(); } catch { ctx = null; }
    if (!ctx || ctx.state !== 'running') return false;
    try { speakFn(ctx); } catch { return false; }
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

function kokoroSpeak(audio, text, voice, spatial = null, speed = 1) {
  scheduleVoiceDuck(audio, text);
  return attemptWithRetry(audio, (ctx) => {
    const { masterVolume = 0.8, voiceVolume = 1 } = audio.getVolumes?.() || {};
    const destination = makeSpatialDestination(ctx, audio, spatial);
    GGG_KOKORO.speak(text, {
      voice,
      speed,
      volume: masterVolume * voiceVolume,
      audioContext: ctx,
      destination,
    }).catch(() => {});
  });
}

export function speakVoice(audio, text, roleId = 'fixer', spatial = null) {
  const role = VOICE_ROLES[roleId] || VOICE_ROLES.fixer;
  return kokoroSpeak(audio, text, role.kokoro || 'am_puck', spatial);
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

// Kokoro NPC clip first; seed-stable Kokoro fallback from npc-lines bank.
export function playNpcStreetVoice(audio, npc, category, listener = null, yaw = null) {
  if (!audio || !npc) return false;
  if (audio.isMuted?.() || audio.isPaused?.()) return false;

  const spoken = playNpcVoiceClip(audio, npc, category);
  if (spoken) return true;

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

// Per-NPC street voice via Kokoro: gender + seed pick a stable voice id.
export function speakNpcVoice(audio, text, gender = 'm', seed = 0, spatial = null) {
  const voice = GGG_KOKORO.voiceForSeed(seed, gender === 'f' ? 'f' : 'm');
  return kokoroSpeak(audio, text, voice, spatial);
}