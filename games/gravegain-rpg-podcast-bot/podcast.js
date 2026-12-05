/**
 * Podcast playback over a live session (auto or custom), with Kokoro prefetch.
 */
import { GGG_KOKORO } from '../_shared/kokoro-tts.js';
import { composeSentence, phraseStats } from './phrase-compose.js';
import { createSession, RACES, CLASSES, CHARACTER_NAMES, QUESTS, MAIN_QUEST_ID } from './session.js';
import { RULES_CARD } from './rules.js';
import { listSideQuests } from './quests.js';

const SAVE_KEY = 'gravegain-rpg-podcast-bot:settings';

export function loadSettings() {
  const defaults = {
    mode: 'auto',
    tone: 'funny',
    sideQuestCount: 3,
    manualAll: false,
    custom: {
      dmName: 'Dungeon Master',
      dmVoice: '',
      mainQuestId: MAIN_QUEST_ID,
      sideQuestIds: [],
      party: [
        { name: 'Lisa', raceId: 'human', classId: 'rifleman', voice: '', control: 'auto' },
        { name: 'Borin', raceId: 'dwarf', classId: 'sapper', voice: '', control: 'auto' },
        { name: 'Aelindra', raceId: 'elf', classId: 'mage', voice: '', control: 'auto' },
      ],
    },
  };
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaults;
    return { ...defaults, ...JSON.parse(raw), custom: { ...defaults.custom, ...(JSON.parse(raw).custom || {}) } };
  } catch {
    return defaults;
  }
}

export function saveSettings(settings) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(settings)); } catch { /* quota */ }
}

export function getQuestCatalog() {
  return {
    main: QUESTS[MAIN_QUEST_ID],
    sides: listSideQuests(),
    all: Object.values(QUESTS),
  };
}

export function getRulesCard() {
  return RULES_CARD;
}

export function getPhraseInfo() {
  return phraseStats();
}

export function getBuilders() {
  return {
    races: RACES,
    classes: CLASSES,
    names: CHARACTER_NAMES,
    voices: GGG_KOKORO?.VOICES || [],
    quests: getQuestCatalog(),
  };
}

function eventToSentence(event, tone) {
  return composeSentence({
    role: event.role || 'dm',
    tone: tone || event.tone || 'neutral',
    kind: event.kind || 'aside',
    ctx: event,
    rng: Math.random,
  });
}

export function createPodcastSession({
  onLine, onStatus, onCast, onQuests, onAwaiting, onDone, onError,
} = {}) {
  let stopped = true;
  let live = null;
  let audioCtx = null;
  let speakQueue = [];
  let speaking = false;
  let nextPrefetch = null;
  let settingsRef = null;

  function status(message, detail) {
    onStatus?.({
      message,
      detail,
      phase: live?.state?.phase,
      awaiting: live?.getAwaiting?.() || null,
    });
  }

  async function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') await audioCtx.resume();
    return audioCtx;
  }

  async function warmTts() {
    status('Loading Kokoro 82M…', 'Shared model — downloads once, then cached.');
    await GGG_KOKORO.ensureReady({ dtype: 'q8', device: 'wasm' });
    status('Kokoro ready', GGG_KOKORO.getStatus());
  }

  function enqueueEvents(events, tone) {
    for (const event of events) {
      const text = eventToSentence(event, tone);
      speakQueue.push({ event, text });
    }
  }

  async function drainSpeech() {
    if (speaking) return;
    speaking = true;
    try {
      while (!stopped && speakQueue.length) {
        const packet = speakQueue.shift();
        // Prefetch the next queued line before/while speaking this one
        if (speakQueue.length) {
          const n = speakQueue[0];
          nextPrefetch = {
            key: `${n.event.voice}::${n.text}`,
            job: GGG_KOKORO.prefetch(n.text, { voice: n.event.voice, cacheKey: `${n.event.voice}::${n.text}` }),
          };
        } else {
          nextPrefetch = null;
        }

        onLine?.({
          text: packet.text,
          event: packet.event,
          speaker: packet.event.role === 'dm'
            ? live.cast.dm
            : live.cast.party.find((p) => p.id === packet.event.speakerId),
          queueLeft: speakQueue.length,
        });
        status('Speaking', packet.text);

        const ctx = await ensureAudio();
        const key = `${packet.event.voice}::${packet.text}`;
        try {
          if (nextPrefetch?.key === key) await nextPrefetch.job;
          await GGG_KOKORO.speak(packet.text, {
            voice: packet.event.voice,
            cacheKey: key,
            audioContext: ctx,
            volume: 1,
            prefetchNext: speakQueue[0]
              ? { text: speakQueue[0].text, voice: speakQueue[0].event.voice }
              : null,
          }).then((play) => play.ended);
        } catch (err) {
          onError?.(err);
          await new Promise((r) => setTimeout(r, 350));
        }
      }
    } finally {
      speaking = false;
    }
  }

  async function pump() {
    if (stopped || !live) return;
    if (live.isDone()) {
      status('Episode complete', live.quests.state.mainComplete ? 'Main quest complete' : 'Cliffhanger');
      onDone?.(live);
      stopped = true;
      return;
    }
    if (live.isAwaiting()) {
      onAwaiting?.(live.getAwaiting(), live.cast);
      status('Manual control', 'Choose an action for the highlighted hero');
      await drainSpeech();
      return;
    }

    const fresh = live.advanceUntilPause(6);
    onCast?.(live.cast);
    onQuests?.(live.quests);
    if (fresh.length) enqueueEvents(fresh, settingsRef.tone);
    await drainSpeech();

    if (stopped) return;
    if (live.isAwaiting()) {
      onAwaiting?.(live.getAwaiting(), live.cast);
      status('Manual control', 'Choose an action');
      return;
    }
    if (live.isDone()) {
      status('Episode complete', '');
      onDone?.(live);
      stopped = true;
      return;
    }
    // Continue auto beats
    queueMicrotask(() => { if (!stopped) pump(); });
  }

  return {
    async start(settings) {
      stopped = true;
      GGG_KOKORO.stop?.();
      speakQueue = [];
      speaking = false;
      settingsRef = settings;
      stopped = false;
      try {
        await warmTts();
        if (stopped) return;
        const voices = GGG_KOKORO.listVoices?.() || GGG_KOKORO.VOICES || [];
        live = createSession({
          mode: settings.mode,
          tone: settings.tone,
          voices,
          sideQuestCount: settings.sideQuestCount,
          manualAll: settings.manualAll,
          custom: settings.custom,
          seed: (Date.now() ^ (Math.random() * 0xffffffff)) | 0,
        });
        onCast?.(live.cast);
        onQuests?.(live.quests);
        status(
          settings.mode === 'custom' ? 'Custom episode starting' : 'Automatic episode starting',
          `Tone: ${settings.tone}`,
        );
        await pump();
      } catch (err) {
        onError?.(err);
        status('Error', err?.message || String(err));
      }
    },
    stop() {
      stopped = true;
      GGG_KOKORO.stop?.();
      speakQueue = [];
      status('Stopped', '');
    },
    async manual(action, payload) {
      if (!live || !live.isAwaiting()) return { ok: false };
      const result = live.respondManual(action, payload || {});
      onAwaiting?.(null, live.cast);
      onCast?.(live.cast);
      onQuests?.(live.quests);
      if (!stopped) await pump();
      return result;
    },
    setManualAll(on) {
      live?.setManualAll(on);
      onCast?.(live?.cast);
    },
    setPcControl(pcId, control) {
      live?.setPcControl(pcId, control);
      onCast?.(live?.cast);
    },
    isRunning: () => !stopped,
    getLive: () => live,
  };
}
