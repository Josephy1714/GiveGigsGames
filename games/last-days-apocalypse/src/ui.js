/** DOM HUD: vitals, grid inventory, Infinite Creation bench, medical, journal */

import { defOf } from './materials.js';
import { itemFootprint, canPlace, rotateItem } from './inventory.js';
import { evaluateCreation, creationSparks, listLearnedRecipes, attemptCreation } from './creation.js';
import { BODY_ZONES } from './schemas.js';
import { fatigueTier, bloodClass } from './physiology.js';

export function bindUi(root) {
  const els = {
    clock: root.querySelector('#hud-clock'),
    stamina: root.querySelector('#bar-stamina'),
    health: root.querySelector('#bar-health'),
    hunger: root.querySelector('#bar-hunger'),
    thirst: root.querySelector('#bar-thirst'),
    fatigue: root.querySelector('#bar-fatigue'),
    temp: root.querySelector('#hud-temp'),
    enc: root.querySelector('#hud-enc'),
    zone: root.querySelector('#hud-zone'),
    weather: root.querySelector('#hud-weather'),
    power: root.querySelector('#hud-power'),
    meta: root.querySelector('#hud-meta'),
    notice: root.querySelector('#hud-notice'),
    threat: root.querySelector('#hud-threat'),
    invPanel: root.querySelector('#inv-panel'),
    medPanel: root.querySelector('#med-panel'),
    pausePanel: root.querySelector('#pause-panel'),
    titlePanel: root.querySelector('#title-panel'),
    gridBackpack: root.querySelector('#grid-backpack'),
    gridBench: root.querySelector('#grid-bench'),
    gridLoot: root.querySelector('#grid-loot'),
    sparks: root.querySelector('#creation-sparks'),
    learned: root.querySelector('#learned-list'),
    craftBtn: root.querySelector('#btn-craft'),
    medBody: root.querySelector('#med-body'),
    medZone: root.querySelector('#med-zone'),
    medAsh: root.querySelector('#med-ash'),
    recipeCount: root.querySelector('#recipe-count'),
  };
  return els;
}

function renderGrid(el, container, { onClickCell, selectedId } = {}) {
  if (!el || !container) return;
  el.style.setProperty('--cols', container.cols);
  el.style.setProperty('--rows', container.rows);
  el.innerHTML = '';
  el.classList.add('item-grid');

  const occupied = new Map();
  for (const item of container.items) {
    const { w, h } = itemFootprint(item);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        occupied.set(`${item.gridX + x},${item.gridY + y}`, item);
      }
    }
  }

  for (let y = 0; y < container.rows; y++) {
    for (let x = 0; x < container.cols; x++) {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'grid-cell';
      cell.style.gridColumn = x + 1;
      cell.style.gridRow = y + 1;
      const item = occupied.get(`${x},${y}`);
      if (item && item.gridX === x && item.gridY === y) {
        const { w, h } = itemFootprint(item);
        cell.style.gridColumn = `${x + 1} / span ${w}`;
        cell.style.gridRow = `${y + 1} / span ${h}`;
        cell.classList.add('filled');
        if (item.instanceId === selectedId) cell.classList.add('selected');
        const def = defOf(item.defId);
        cell.textContent = (def?.name || item.defId).split(' ').map((w) => w[0]).join('').slice(0, 3);
        cell.title = def?.name || item.defId;
        cell.dataset.instanceId = item.instanceId;
      } else if (item) {
        continue; // covered by origin cell
      }
      cell.addEventListener('click', () => onClickCell?.(x, y, item));
      el.appendChild(cell);
    }
  }
}

export function refreshHud(els, ctx) {
  const {
    phys, character, enc, zombiesNear, notice, zoneName, weather, utilities, metaSummary,
  } = ctx;
  const minutes = character.minutes % (24 * 60);
  const hh = String(Math.floor(minutes / 60)).padStart(2, '0');
  const mm = String(minutes % 60).padStart(2, '0');
  els.clock.textContent = `Day ${character.daySurvived} · ${hh}:${mm}`;
  els.stamina.style.width = `${phys.staminaPct}%`;
  els.health.style.width = `${(phys.bloodVolumeMl / 5000) * 100}%`;
  els.hunger.style.width = `${Math.max(0, Math.min(100, (phys.caloriesBalanceKcal + 1000) / 40))}%`;
  els.thirst.style.width = `${phys.hydrationPct}%`;
  els.fatigue.style.width = `${phys.sleepPressureS}%`;
  els.temp.textContent = `${phys.coreTempC.toFixed(1)}°C`;
  els.enc.textContent = `${enc.tier} · ${enc.pct.toFixed(0)}%`;
  if (els.zone) els.zone.textContent = zoneName || 'New Haven Valley';
  if (els.weather && weather) els.weather.textContent = `${weather.season} · ${weather.condition}`;
  if (els.power && utilities) {
    els.power.textContent = utilities.municipalPower
      ? 'Grid: ON'
      : `Off-grid · ${Math.round(utilities.batteryWh)}Wh`;
  }
  if (els.meta && metaSummary) {
    els.meta.textContent = `Horde ${metaSummary.total} virtual · ${metaSummary.cells} cells`;
  }
  if (notice) {
    els.notice.textContent = notice;
    els.notice.hidden = false;
  } else {
    els.notice.hidden = true;
  }
  const bc = bloodClass(phys.bloodVolumeMl);
  const ft = fatigueTier(phys.sleepPressureS);
  els.threat.textContent = zombiesNear
    ? `${zombiesNear} infected nearby`
    : ft >= 2
      ? 'Fatigue clouding senses'
      : bc >= 2
        ? 'Blood loss'
        : 'Quiet';
}

export function refreshInventory(els, ctx) {
  const {
    loadout, openLoot, selected, onSelect, creationMemory, nearbyTools, onCraft,
  } = ctx;

  renderGrid(els.gridBackpack, loadout.backpack, {
    selectedId: selected?.instanceId,
    onClickCell: (_x, _y, item) => onSelect?.(item, 'backpack'),
  });
  renderGrid(els.gridBench, loadout.craftBench, {
    selectedId: selected?.instanceId,
    onClickCell: (_x, _y, item) => onSelect?.(item, 'bench'),
  });
  if (openLoot) {
    els.gridLoot.hidden = false;
    renderGrid(els.gridLoot, openLoot, {
      selectedId: selected?.instanceId,
      onClickCell: (_x, _y, item) => onSelect?.(item, 'loot'),
    });
  } else {
    els.gridLoot.hidden = true;
    els.gridLoot.innerHTML = '';
  }

  const sparks = creationSparks(loadout.craftBench.items, creationMemory);
  const preview = evaluateCreation(loadout.craftBench.items, { nearbyTools, memory: creationMemory });
  els.sparks.innerHTML = sparks.map((s) => `<li>${s}</li>`).join('');
  if (preview) {
    els.sparks.innerHTML += `<li class="preview">${preview.known ? 'Known' : 'Possible'}: <strong>${preview.label}</strong></li>`;
  }
  els.craftBtn.disabled = loadout.craftBench.items.length === 0;
  els.craftBtn.onclick = () => onCraft?.();

  const learned = listLearnedRecipes(creationMemory);
  els.recipeCount.textContent = String(learned.length);
  els.learned.innerHTML = learned.length
    ? learned.map((r) => `<li><strong>${r.label}</strong> ×${r.timesCrafted}</li>`).join('')
    : '<li class="muted">No discoveries yet — combine scrap on the bench.</li>';
}

export function refreshMedical(els, phys) {
  if (!els.medBody) return;
  els.medBody.innerHTML = BODY_ZONES.map((id) => {
    const z = phys.zones[id];
    const bad = z.bleedRateMlPerMin > 0 || z.bacterialLoad > 40 || z.boneIntegrity < 50 || z.tourniquetActiveMins > 0;
    return `<div class="zone ${bad ? 'hurt' : ''}" data-zone="${id}"><span>${id}</span><small>bleed ${z.bleedRateMlPerMin.toFixed(0)} · bact ${z.bacterialLoad.toFixed(0)}${z.tourniquetActiveMins > 0 ? ` · TQ ${z.tourniquetActiveMins.toFixed(0)}m` : ''}</small></div>`;
  }).join('');
  if (els.medZone && !els.medZone.options.length) {
    for (const id of BODY_ZONES) {
      const opt = document.createElement('option');
      opt.value = id;
      opt.textContent = id;
      els.medZone.appendChild(opt);
    }
  }
  if (els.medAsh) {
    const ash = phys.ashStrainInfection;
    els.medAsh.textContent = ash.infected
      ? `Ash-Strain stage ${ash.stage}${ash.suppressedUntilTick ? ' (suppressed)' : ''}`
      : 'Ash-Strain: clear';
  }
}

export function setPanel(els, which) {
  els.invPanel.hidden = which !== 'inv';
  els.medPanel.hidden = which !== 'med';
  els.pausePanel.hidden = which !== 'pause';
  if (which === 'title') els.titlePanel.hidden = false;
}

export function hideTitle(els) {
  els.titlePanel.hidden = true;
}
