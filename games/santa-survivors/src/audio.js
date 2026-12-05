/**
 * Festive WebAudio — SFX + looping bed of historical public-domain carols.
 * Melodies transcribed from traditional/public-domain Christmas songs
 * (Jingle Bells 1857, Silent Night 1818, Deck the Halls, We Wish You a Merry Christmas,
 *  O Tannenbaum, Joy to the World, God Rest Ye Merry Gentlemen, The First Noel).
 */

const N = {
  R: 0,
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.0, Gs4: 415.3,
  A4: 440.0, As4: 466.16, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, A5: 880.0, B5: 987.77,
  C6: 1046.5,
};

/** [freq, beats] — rest = 0 freq */
function song(name, bpm, notes) {
  return { name, bpm, notes };
}

// Jingle Bells — James Lord Pierpont, 1857 (chorus)
const JINGLE_BELLS = song('Jingle Bells', 148, [
  [N.E5, 1], [N.E5, 1], [N.E5, 2],
  [N.E5, 1], [N.E5, 1], [N.E5, 2],
  [N.E5, 1], [N.G5, 1], [N.C5, 1], [N.D5, 1], [N.E5, 4],
  [N.F5, 1], [N.F5, 1], [N.F5, 1], [N.F5, 1], [N.F5, 1], [N.E5, 1], [N.E5, 1], [N.E5, 0.5], [N.E5, 0.5],
  [N.E5, 1], [N.D5, 1], [N.D5, 1], [N.E5, 1], [N.D5, 2], [N.G5, 2],
  [N.E5, 1], [N.E5, 1], [N.E5, 2],
  [N.E5, 1], [N.E5, 1], [N.E5, 2],
  [N.E5, 1], [N.G5, 1], [N.C5, 1], [N.D5, 1], [N.E5, 4],
  [N.F5, 1], [N.F5, 1], [N.F5, 1], [N.F5, 1], [N.F5, 1], [N.E5, 1], [N.E5, 1], [N.E5, 0.5], [N.E5, 0.5],
  [N.G5, 1], [N.G5, 1], [N.F5, 1], [N.D5, 1], [N.C5, 4],
]);

// Silent Night — Franz Xaver Gruber / Joseph Mohr, 1818
const SILENT_NIGHT = song('Silent Night', 72, [
  [N.G4, 3], [N.A4, 1], [N.G4, 2], [N.E4, 6],
  [N.G4, 3], [N.A4, 1], [N.G4, 2], [N.E4, 6],
  [N.D5, 4], [N.D5, 2], [N.B4, 6],
  [N.C5, 4], [N.C5, 2], [N.G4, 6],
  [N.A4, 4], [N.A4, 2], [N.C5, 3], [N.B4, 1], [N.A4, 2],
  [N.G4, 3], [N.A4, 1], [N.G4, 2], [N.E4, 6],
  [N.A4, 4], [N.A4, 2], [N.C5, 3], [N.B4, 1], [N.A4, 2],
  [N.G4, 3], [N.A4, 1], [N.G4, 2], [N.E4, 6],
  [N.D5, 4], [N.D5, 2], [N.F5, 3], [N.D5, 1], [N.B4, 2],
  [N.C5, 6], [N.E5, 6],
  [N.C5, 3], [N.G4, 1], [N.E4, 2], [N.G4, 3], [N.F4, 1], [N.D4, 2],
  [N.C4, 8],
]);

// Deck the Halls — traditional Welsh air (Nos Galan), English lyrics 1862
const DECK_THE_HALLS = song('Deck the Halls', 132, [
  [N.C5, 1.5], [N.B4, 0.5], [N.A4, 1], [N.G4, 1], [N.F4, 1], [N.E4, 1], [N.D4, 1], [N.C4, 1],
  [N.G4, 1], [N.A4, 1], [N.B4, 1], [N.G4, 1], [N.A4, 1.5], [N.B4, 0.5], [N.C5, 2],
  [N.C5, 1.5], [N.B4, 0.5], [N.A4, 1], [N.G4, 1], [N.F4, 1], [N.E4, 1], [N.D4, 1], [N.C4, 1],
  [N.G4, 1], [N.A4, 1], [N.B4, 1], [N.G4, 1], [N.A4, 1.5], [N.B4, 0.5], [N.C5, 2],
  [N.G4, 1], [N.G4, 1], [N.G4, 1], [N.A4, 0.5], [N.B4, 0.5], [N.C5, 1], [N.C5, 1], [N.C5, 1], [N.C5, 1],
  [N.D5, 0.5], [N.C5, 0.5], [N.B4, 0.5], [N.A4, 0.5], [N.G4, 1], [N.A4, 0.5], [N.B4, 0.5], [N.C5, 1], [N.G4, 1], [N.A4, 1], [N.B4, 1], [N.C5, 2],
]);

// We Wish You a Merry Christmas — traditional English
const WISH_YOU = song('We Wish You a Merry Christmas', 120, [
  [N.D4, 1], [N.G4, 1], [N.G4, 0.5], [N.A4, 0.5], [N.G4, 0.5], [N.Fs4, 0.5], [N.E4, 1], [N.E4, 1],
  [N.E4, 1], [N.A4, 1], [N.A4, 0.5], [N.B4, 0.5], [N.A4, 0.5], [N.G4, 0.5], [N.Fs4, 1], [N.D4, 1],
  [N.D4, 1], [N.B4, 1], [N.B4, 0.5], [N.C5, 0.5], [N.B4, 0.5], [N.A4, 0.5], [N.G4, 1], [N.E4, 1],
  [N.D4, 0.5], [N.D4, 0.5], [N.E4, 1], [N.A4, 1], [N.Fs4, 1], [N.G4, 2],
  [N.D4, 1], [N.G4, 1], [N.G4, 1], [N.G4, 1], [N.Fs4, 2],
  [N.Fs4, 1], [N.G4, 1], [N.Fs4, 1], [N.E4, 1], [N.D4, 2],
  [N.A4, 1], [N.B4, 1], [N.A4, 0.5], [N.A4, 0.5], [N.G4, 0.5], [N.G4, 0.5], [N.D5, 1], [N.D4, 1],
  [N.D4, 0.5], [N.D4, 0.5], [N.E4, 1], [N.A4, 1], [N.Fs4, 1], [N.G4, 2],
]);

// O Tannenbaum / O Christmas Tree — traditional German
const O_TANNENBAUM = song('O Tannenbaum', 100, [
  [N.C4, 2], [N.F4, 2], [N.F4, 1], [N.F4, 1], [N.G4, 2], [N.C5, 2],
  [N.A4, 2], [N.F4, 2], [N.R, 2],
  [N.C4, 2], [N.F4, 2], [N.F4, 1], [N.F4, 1], [N.G4, 2], [N.C5, 2],
  [N.A4, 2], [N.F4, 2], [N.R, 2],
  [N.C5, 2], [N.C5, 1], [N.A4, 1], [N.D5, 2], [N.D5, 1], [N.B4, 1], [N.C5, 2], [N.A4, 2],
  [N.As4, 2], [N.G4, 2], [N.C5, 2], [N.A4, 2],
  [N.C4, 2], [N.F4, 2], [N.F4, 1], [N.F4, 1], [N.G4, 2], [N.C5, 2],
  [N.A4, 2], [N.F4, 4],
]);

// Joy to the World — Isaac Watts 1719; melody after Handel (traditional carol use)
const JOY_TO_WORLD = song('Joy to the World', 110, [
  [N.C5, 2], [N.B4, 1.5], [N.A4, 0.5], [N.G4, 3], [N.F4, 1], [N.E4, 2], [N.D4, 2], [N.C4, 2],
  [N.G4, 2], [N.A4, 2], [N.A4, 2], [N.B4, 2], [N.B4, 2], [N.C5, 4],
  [N.C5, 0.5], [N.C5, 0.5], [N.B4, 0.5], [N.A4, 0.5], [N.G4, 1], [N.G4, 0.5], [N.F4, 0.5],
  [N.E4, 0.5], [N.E4, 0.5], [N.E4, 0.5], [N.E4, 0.5], [N.E4, 0.5], [N.E4, 0.5], [N.E4, 0.5], [N.F4, 0.5],
  [N.G4, 1.5], [N.F4, 0.5], [N.E4, 1], [N.D4, 1], [N.C4, 2],
]);

// God Rest Ye Merry, Gentlemen — traditional English
const GOD_REST = song('God Rest Ye Merry Gentlemen', 108, [
  [N.E4, 1.5], [N.B3, 0.5], [N.E4, 1], [N.Fs4, 1], [N.G4, 1], [N.A4, 1], [N.B4, 2],
  [N.C5, 1], [N.B4, 1], [N.A4, 1], [N.G4, 1], [N.Fs4, 1], [N.E4, 1], [N.Fs4, 1], [N.G4, 1],
  [N.A4, 1.5], [N.G4, 0.5], [N.Fs4, 1], [N.E4, 1], [N.D4, 2], [N.B3, 2],
  [N.E4, 1.5], [N.B3, 0.5], [N.E4, 1], [N.Fs4, 1], [N.G4, 1], [N.A4, 1], [N.B4, 2],
  [N.C5, 1], [N.A4, 1], [N.B4, 1], [N.G4, 1], [N.Fs4, 2], [N.E4, 4],
]);

// The First Noel — traditional English / Cornish
const FIRST_NOEL = song('The First Noel', 96, [
  [N.E4, 1], [N.D4, 1], [N.C4, 1.5], [N.D4, 0.5], [N.E4, 0.5], [N.F4, 0.5], [N.G4, 2],
  [N.A4, 1], [N.B4, 1], [N.C5, 1.5], [N.B4, 0.5], [N.A4, 1], [N.G4, 2],
  [N.A4, 1], [N.B4, 1], [N.C5, 1], [N.D5, 1], [N.B4, 1], [N.A4, 1], [N.G4, 2],
  [N.A4, 1], [N.B4, 1], [N.C5, 1.5], [N.B4, 0.5], [N.A4, 1], [N.G4, 2],
  [N.C4, 1], [N.D4, 1], [N.E4, 1], [N.F4, 1], [N.G4, 3], [N.C5, 1],
  [N.B4, 1], [N.A4, 1], [N.G4, 4],
]);

const PLAYLIST = [
  JINGLE_BELLS,
  SILENT_NIGHT,
  DECK_THE_HALLS,
  WISH_YOU,
  O_TANNENBAUM,
  JOY_TO_WORLD,
  GOD_REST,
  FIRST_NOEL,
];

export function createAudio() {
  let ctx = null;
  let muted = false;
  let master = null;
  let musicGain = null;
  let musicTimer = null;
  let songIndex = 0;
  let noteIndex = 0;
  let nextNoteTime = 0;
  let currentSongName = PLAYLIST[0].name;

  function ensure() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0.24;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.09;
      musicGain.connect(master);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type = 'sine', gain = 0.2, dest = null, when = null) {
    if (muted || !freq) return;
    const c = ensure();
    const t0 = when == null ? c.currentTime : when;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, gain), t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(0.04, dur));
    o.connect(g);
    g.connect(dest || master);
    o.start(t0);
    o.stop(t0 + dur + 0.03);
  }

  function playNote(freq, beats, bpm, when) {
    if (!freq) return;
    const beatSec = 60 / bpm;
    const dur = Math.max(0.05, beats * beatSec * 0.92);
    // Melody voice
    tone(freq, dur, 'triangle', 0.28, musicGain, when);
    // Soft octave sparkle (sleigh-bell-ish overtone)
    tone(freq * 2, Math.min(0.12, dur * 0.45), 'sine', 0.06, musicGain, when);
    // Bass on longer notes / phrase anchors
    if (beats >= 1.5) {
      tone(freq / 2, dur * 0.9, 'sine', 0.12, musicGain, when);
    } else if (beats >= 1) {
      tone(freq / 2, dur * 0.55, 'sine', 0.08, musicGain, when);
    }
  }

  function scheduleAhead() {
    if (!ctx || muted) return;
    const song = PLAYLIST[songIndex % PLAYLIST.length];
    currentSongName = song.name;
    const beatSec = 60 / song.bpm;
    // Schedule ~0.5s ahead for stable timing
    while (nextNoteTime < ctx.currentTime + 0.55) {
      const [freq, beats] = song.notes[noteIndex];
      playNote(freq, beats, song.bpm, nextNoteTime);
      // Light pulse on beat 1-ish of each measure-ish group
      if (noteIndex % 4 === 0) {
        tone(N.G5 * 2.5, 0.04, 'square', 0.025, musicGain, nextNoteTime);
      }
      nextNoteTime += beats * beatSec;
      noteIndex += 1;
      if (noteIndex >= song.notes.length) {
        noteIndex = 0;
        songIndex = (songIndex + 1) % PLAYLIST.length;
        // Short breath between carols
        nextNoteTime += 0.55;
        break;
      }
    }
  }

  function startMusic() {
    ensure();
    stopMusic();
    songIndex = Math.floor(Math.random() * PLAYLIST.length);
    noteIndex = 0;
    nextNoteTime = ctx.currentTime + 0.08;
    scheduleAhead();
    musicTimer = setInterval(scheduleAhead, 100);
  }

  function stopMusic() {
    if (musicTimer) clearInterval(musicTimer);
    musicTimer = null;
  }

  return {
    unlock: () => { ensure(); startMusic(); },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.24;
      if (!muted && !musicTimer) startMusic();
      return muted;
    },
    isMuted: () => muted,
    currentCarol: () => currentSongName,
    playlist: () => PLAYLIST.map((s) => s.name),
    jingle() {
      // Opening of Jingle Bells
      tone(N.E5, 0.1, 'triangle', 0.15);
      setTimeout(() => tone(N.E5, 0.1, 'triangle', 0.12), 90);
      setTimeout(() => tone(N.E5, 0.18, 'triangle', 0.12), 180);
    },
    hit() { tone(210, 0.05, 'square', 0.08); },
    crit() { tone(740, 0.07, 'sawtooth', 0.1); setTimeout(() => tone(990, 0.08, 'triangle', 0.1), 40); },
    level() {
      // Quiet ascending phrase from Joy to the World
      [N.C4, N.E4, N.G4, N.C5, N.E5].forEach((f, i) => setTimeout(() => tone(f, 0.11, 'triangle', 0.14), i * 70));
    },
    hurt() { tone(110, 0.16, 'sawtooth', 0.12); },
    pickup() { tone(880, 0.05, 'sine', 0.09); setTimeout(() => tone(1175, 0.06, 'sine', 0.07), 40); },
    boss() { [150, 180, 220, 150].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'sawtooth', 0.14), i * 90)); },
    dash() { tone(260, 0.05, 'triangle', 0.1); setTimeout(() => tone(420, 0.08, 'sine', 0.1), 30); },
    stopMusic,
  };
}
