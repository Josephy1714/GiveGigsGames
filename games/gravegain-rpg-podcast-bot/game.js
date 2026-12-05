import {
  createPodcastSession,
  loadSettings,
  saveSettings,
  getQuestCatalog,
  getRulesCard,
  getPhraseInfo,
  getBuilders,
} from './podcast.js';
import { GGG_KOKORO } from '../_shared/kokoro-tts.js';

const $ = (id) => document.getElementById(id);

const settings = loadSettings();
let selectedTargetId = null;
let manualArmed = !!settings.manualAll;

const ui = {
  setup: $('setup'),
  studio: $('studio'),
  tabAuto: $('tab-auto'),
  tabCustom: $('tab-custom'),
  autoSetup: $('auto-setup'),
  customSetup: $('custom-setup'),
  tone: $('tone'),
  manualAll: $('manual-all'),
  sideCount: $('side-count'),
  dmName: $('dm-name'),
  dmVoice: $('dm-voice'),
  mainQuest: $('main-quest'),
  sideQuestList: $('side-quest-list'),
  partyBuilder: $('party-builder'),
  bootStatus: $('boot-status'),
  btnStart: $('btn-start'),
  btnStop: $('btn-stop'),
  btnRules: $('btn-rules'),
  btnQuests: $('btn-quests'),
  btnToggleManual: $('btn-toggle-manual'),
  episodeTitle: $('episode-title'),
  episodeMeta: $('episode-meta'),
  castStrip: $('cast-strip'),
  questStrip: $('quest-strip'),
  speakerLabel: $('speaker-label'),
  lineText: $('line-text'),
  lineMeta: $('line-meta'),
  manualBar: $('manual-bar'),
  manualPrompt: $('manual-prompt'),
  manualTargets: $('manual-targets'),
  btnAbility: $('btn-ability'),
  btnCheck: $('btn-check'),
  transcript: $('transcript'),
  rulesDialog: $('rules-dialog'),
  rulesBody: $('rules-body'),
  questsDialog: $('quests-dialog'),
  questsBody: $('quests-body'),
};

function setMode(mode) {
  settings.mode = mode;
  ui.tabAuto.classList.toggle('active', mode === 'auto');
  ui.tabCustom.classList.toggle('active', mode === 'custom');
  ui.autoSetup.classList.toggle('hidden', mode !== 'auto');
  ui.customSetup.classList.toggle('hidden', mode !== 'custom');
  saveSettings(settings);
}

function fillVoiceSelect(select, selected) {
  const voices = GGG_KOKORO?.VOICES || [];
  select.innerHTML = '';
  const opt0 = document.createElement('option');
  opt0.value = '';
  opt0.textContent = 'Random / default';
  select.appendChild(opt0);
  for (const v of voices) {
    const opt = document.createElement('option');
    opt.value = v;
    opt.textContent = v;
    if (selected && selected === v) opt.selected = true;
    select.appendChild(opt);
  }
}

function renderPartyBuilder() {
  const { races, classes } = getBuilders();
  ui.partyBuilder.innerHTML = '';
  settings.custom.party = settings.custom.party || [];
  while (settings.custom.party.length < 3) {
    settings.custom.party.push({ name: `Hero${settings.custom.party.length + 1}`, raceId: 'human', classId: 'warrior', voice: '', control: 'auto' });
  }
  settings.custom.party.slice(0, 3).forEach((pc, i) => {
    const card = document.createElement('div');
    card.className = 'pc-card';
    card.innerHTML = `
      <h3>Player ${i + 1}</h3>
      <label>Name<input data-i="${i}" data-k="name" type="text" maxlength="24" value="${pc.name || ''}"></label>
      <label>Race<select data-i="${i}" data-k="raceId">${Object.values(races).map((r) =>
    `<option value="${r.id}" ${pc.raceId === r.id ? 'selected' : ''}>${r.name}</option>`).join('')}</select></label>
      <label>Class<select data-i="${i}" data-k="classId">${Object.values(classes).map((c) =>
    `<option value="${c.id}" ${pc.classId === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}</select></label>
      <label>Voice<select data-i="${i}" data-k="voice" class="pc-voice"></select></label>
      <label>Control<select data-i="${i}" data-k="control">
        <option value="auto" ${pc.control !== 'manual' ? 'selected' : ''}>Automatic</option>
        <option value="manual" ${pc.control === 'manual' ? 'selected' : ''}>Manual</option>
      </select></label>
    `;
    ui.partyBuilder.appendChild(card);
    fillVoiceSelect(card.querySelector('.pc-voice'), pc.voice || '');
  });

  ui.partyBuilder.querySelectorAll('input, select').forEach((el) => {
    el.addEventListener('change', () => {
      const i = Number(el.dataset.i);
      const k = el.dataset.k;
      settings.custom.party[i][k] = el.value;
      saveSettings(settings);
    });
  });
}

function renderQuestPickers() {
  const catalog = getQuestCatalog();
  ui.mainQuest.innerHTML = '';
  const mains = [catalog.main, ...catalog.sides.filter(() => false)];
  // Main quest selector: prefer true mains; include necromantic_relay always
  const mainOptions = Object.values(catalog.all || { [catalog.main.id]: catalog.main })
    .filter((q) => q.type === 'main');
  for (const q of (mainOptions.length ? mainOptions : [catalog.main])) {
    const opt = document.createElement('option');
    opt.value = q.id;
    opt.textContent = q.title;
    if ((settings.custom.mainQuestId || catalog.main.id) === q.id) opt.selected = true;
    ui.mainQuest.appendChild(opt);
  }

  ui.sideQuestList.innerHTML = '';
  for (const q of catalog.sides) {
    const id = `side-${q.id}`;
    const label = document.createElement('label');
    const checked = (settings.custom.sideQuestIds || []).includes(q.id);
    label.innerHTML = `<input type="checkbox" id="${id}" value="${q.id}" ${checked ? 'checked' : ''}> <span><strong>${q.title}</strong> — ${q.blurb}</span>`;
    ui.sideQuestList.appendChild(label);
  }
  ui.sideQuestList.querySelectorAll('input').forEach((el) => {
    el.addEventListener('change', syncSideQuests);
  });
}

function syncSideQuests() {
  settings.custom.sideQuestIds = [...ui.sideQuestList.querySelectorAll('input:checked')].map((el) => el.value);
  saveSettings(settings);
}

function readSettingsFromForm() {
  settings.tone = ui.tone.value;
  settings.manualAll = ui.manualAll.checked;
  settings.sideQuestCount = Number(ui.sideCount.value) || 0;
  settings.custom.dmName = ui.dmName.value || 'Dungeon Master';
  settings.custom.dmVoice = ui.dmVoice.value;
  settings.custom.mainQuestId = ui.mainQuest.value;
  syncSideQuests();
  saveSettings(settings);
  return settings;
}

function renderCast(cast) {
  if (!cast) return;
  ui.castStrip.innerHTML = '';
  const dm = document.createElement('span');
  dm.className = 'pill';
  dm.textContent = `DM · ${cast.dm.name} · ${cast.dm.voice}`;
  ui.castStrip.appendChild(dm);
  for (const pc of cast.party) {
    const pill = document.createElement('span');
    pill.className = `pill ${pc.control === 'manual' ? 'manual' : ''}`;
    pill.textContent = `${pc.emoji || ''} ${pc.name} · ${pc.raceName} ${pc.className} · ${pc.hp}/${pc.maxHp} · ${pc.control}`;
    pill.title = 'Click to toggle manual control for this hero';
    pill.style.cursor = 'pointer';
    pill.addEventListener('click', () => {
      const next = pc.control === 'manual' ? 'auto' : 'manual';
      podcast.setPcControl(pc.id, next);
    });
    ui.castStrip.appendChild(pill);
  }
}

function renderQuests(quests) {
  if (!quests) return;
  ui.questStrip.innerHTML = '';
  const main = document.createElement('span');
  main.className = 'pill main';
  main.textContent = `Main: ${quests.main.title}`;
  ui.questStrip.appendChild(main);
  for (const s of quests.sides || []) {
    const pill = document.createElement('span');
    pill.className = 'pill side';
    pill.textContent = s.title;
    pill.title = s.blurb;
    ui.questStrip.appendChild(pill);
  }
}

function showManual(awaiting, cast) {
  if (!awaiting) {
    ui.manualBar.classList.add('hidden');
    return;
  }
  ui.manualBar.classList.remove('hidden');
  const actor = cast.party.find((p) => p.id === awaiting.actorId);
  ui.manualPrompt.textContent = awaiting.type === 'check'
    ? `${actor?.name || 'Hero'} — make the check for “${awaiting.label}” (TN ${awaiting.tn}).`
    : `${actor?.name || 'Hero'}'s turn — pick a target and action.`;

  ui.btnCheck.classList.toggle('hidden', awaiting.type !== 'check');
  ui.btnAbility.classList.toggle('hidden', awaiting.type !== 'combat' || !awaiting.options?.includes('ability'));
  ui.manualBar.querySelector('[data-act="attack"]').classList.toggle('hidden', awaiting.type !== 'combat');

  ui.manualTargets.innerHTML = '';
  selectedTargetId = awaiting.targets?.[0]?.id || null;
  for (const t of awaiting.targets || []) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = `${t.name} (${t.hp} HP)`;
    if (t.id === selectedTargetId) b.classList.add('active');
    b.addEventListener('click', () => {
      selectedTargetId = t.id;
      ui.manualTargets.querySelectorAll('button').forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
    });
    ui.manualTargets.appendChild(b);
  }
}

function appendTranscript(who, text) {
  const li = document.createElement('li');
  li.innerHTML = `<span class="who">${who}</span>${text}`;
  ui.transcript.prepend(li);
  while (ui.transcript.children.length > 80) ui.transcript.lastChild.remove();
}

const podcast = createPodcastSession({
  onStatus: ({ message, detail }) => {
    ui.bootStatus.textContent = detail ? `${message} — ${detail}` : message;
    ui.episodeMeta.textContent = detail ? `${message} · ${detail}` : message;
  },
  onCast: renderCast,
  onQuests: (q) => {
    renderQuests(q);
    ui.episodeTitle.textContent = q?.main?.title || 'Table Noise';
  },
  onLine: ({ text, event, speaker }) => {
    const who = speaker?.name || (event.role === 'dm' ? 'DM' : 'Player');
    ui.speakerLabel.textContent = `${who} · ${event.voice || ''} · ${event.kind || ''}`;
    ui.lineText.textContent = text;
    ui.lineMeta.textContent = [
      event.questTitle,
      event.questStep && `step ${event.questStep}`,
      event.place,
      event.roll != null && `roll ${event.roll}`,
      event.damage && `${event.damage} dmg`,
    ].filter(Boolean).join(' · ');
    appendTranscript(who, text);
  },
  onAwaiting: showManual,
  onDone: () => {
    ui.btnStart.disabled = false;
    ui.manualBar.classList.add('hidden');
    ui.bootStatus.textContent = 'Episode finished. Start another when ready.';
  },
  onError: (err) => {
    console.error(err);
    ui.bootStatus.textContent = `TTS/error: ${err?.message || err}`;
  },
});

ui.tabAuto.addEventListener('click', () => setMode('auto'));
ui.tabCustom.addEventListener('click', () => setMode('custom'));
ui.tone.value = settings.tone || 'funny';
ui.manualAll.checked = !!settings.manualAll;
ui.sideCount.value = settings.sideQuestCount ?? 3;
ui.dmName.value = settings.custom?.dmName || 'Dungeon Master';

ui.btnStart.addEventListener('click', async () => {
  readSettingsFromForm();
  manualArmed = settings.manualAll;
  ui.btnToggleManual.textContent = manualArmed ? 'Release Manual Control' : 'Take Manual Control';
  ui.setup.classList.add('hidden');
  ui.studio.classList.remove('hidden');
  ui.transcript.innerHTML = '';
  ui.btnStart.disabled = true;
  await podcast.start(settings);
});

ui.btnStop.addEventListener('click', () => {
  podcast.stop();
  ui.btnStart.disabled = false;
  ui.setup.classList.remove('hidden');
  ui.manualBar.classList.add('hidden');
});

ui.btnToggleManual.addEventListener('click', () => {
  manualArmed = !manualArmed;
  podcast.setManualAll(manualArmed);
  settings.manualAll = manualArmed;
  saveSettings(settings);
  ui.manualAll.checked = manualArmed;
  ui.btnToggleManual.textContent = manualArmed ? 'Release Manual Control' : 'Take Manual Control';
});

ui.manualBar.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const act = btn.dataset.act;
  await podcast.manual(act, { targetId: selectedTargetId });
});

ui.btnRules.addEventListener('click', () => {
  ui.rulesBody.textContent = getRulesCard();
  const info = getPhraseInfo();
  ui.rulesBody.textContent += `\n\nPhrase parts: ${info.partCount}\nStructural combinations: ${info.structuralCombinations}\nWith live slots (est): ${info.withSlotsEstimate}`;
  ui.rulesDialog.showModal();
});

ui.btnQuests.addEventListener('click', () => {
  const catalog = getQuestCatalog();
  ui.questsBody.innerHTML = '';
  for (const q of [catalog.main, ...catalog.sides]) {
    const art = document.createElement('article');
    art.innerHTML = `<h3>${q.type === 'main' ? 'MAIN · ' : ''}${q.title}</h3>
      <p>${q.subtitle || ''}</p>
      <p>${q.blurb}</p>
      <p><em>Inspired by: ${q.inspiration || 'GraveGain lore'}</em></p>`;
    ui.questsBody.appendChild(art);
  }
  ui.questsDialog.showModal();
});

// Init builders once Kokoro API is present (script may load slightly later via game-select).
function initBuilders() {
  fillVoiceSelect(ui.dmVoice, settings.custom?.dmVoice || '');
  renderPartyBuilder();
  renderQuestPickers();
  setMode(settings.mode || 'auto');
  const info = getPhraseInfo();
  ui.bootStatus.textContent = `Ready · ${info.partCount} phrase parts · ridiculous combinations online`;
}

initBuilders();
document.addEventListener('ggg-kokoro-ready-api', initBuilders);
// Warm voice list if module already set global
if (window.GGG_KOKORO) initBuilders();
