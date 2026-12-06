/** DOM HUD: vitals, freely movable grid inventory, Infinite Creation bench, medical */

import { defOf } from './materials.js';
import { itemFootprint } from './inventory.js';
import { evaluateCreation, creationSparks, listLearnedRecipes } from './creation.js';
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
    gridPantsL: root.querySelector('#grid-pants-l'),
    gridPantsR: root.querySelector('#grid-pants-r'),
    gridChest: root.querySelector('#grid-chest'),
    sparks: root.querySelector('#creation-sparks'),
    learned: root.querySelector('#learned-list'),
    craftBtn: root.querySelector('#btn-craft'),
    craftCol: root.querySelector('#craft-col'),
    medBody: root.querySelector('#med-body'),
    medZone: root.querySelector('#med-zone'),
    medAsh: root.querySelector('#med-ash'),
    recipeCount: root.querySelector('#recipe-count'),
    invHint: root.querySelector('#inv-hint'),
  };
  return els;
}

/**
 * Free-move grid: drag items onto any cell, or click item then click empty cell.
 * onMove(item, fromKey, toKey, gridX, gridY)
 * onSelect(item|null, fromKey)
 */
function renderGrid(el, container, {
  containerKey,
  onMove,
  onSelect,
  selectedId,
} = {}) {
  if (!el || !container) return;
  el.style.setProperty('--cols', container.cols);
  el.style.setProperty('--rows', container.rows);
  el.innerHTML = '';
  el.classList.add('item-grid');
  el.dataset.containerKey = containerKey || '';

  const occupied = new Map();
  for (const item of container.items) {
    const { w, h } = itemFootprint(item);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        occupied.set(`${item.gridX + x},${item.gridY + y}`, item);
      }
    }
  }

  const dropAt = (e, x, y) => {
    e.preventDefault();
    el.classList.remove('drag-over');
    const raw = e.dataTransfer?.getData('application/lda-item') || e.dataTransfer?.getData('text/plain');
    if (!raw) return;
    let payload;
    try { payload = JSON.parse(raw); } catch { return; }
    onMove?.(payload.instanceId, payload.fromKey, containerKey, x, y);
  };

  // Property handlers (not addEventListener) so refreshInv does not stack listeners
  el.ondragover = (e) => {
    e.preventDefault();
    el.classList.add('drag-over');
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
  };
  el.ondragleave = () => el.classList.remove('drag-over');
  el.ondrop = (e) => {
    // Dropped on the grid chrome — map to nearest cell from pointer
    const rect = el.getBoundingClientRect();
    const gap = 2;
    const cell = 28;
    const pad = 6;
    const lx = e.clientX - rect.left - pad;
    const ly = e.clientY - rect.top - pad;
    const x = Math.max(0, Math.min(container.cols - 1, Math.floor(lx / (cell + gap))));
    const y = Math.max(0, Math.min(container.rows - 1, Math.floor(ly / (cell + gap))));
    dropAt(e, x, y);
  };

  for (let y = 0; y < container.rows; y++) {
    for (let x = 0; x < container.cols; x++) {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'grid-cell';
      cell.style.gridColumn = x + 1;
      cell.style.gridRow = y + 1;
      cell.dataset.gx = String(x);
      cell.dataset.gy = String(y);

      const item = occupied.get(`${x},${y}`);
      if (item && item.gridX === x && item.gridY === y) {
        const { w, h } = itemFootprint(item);
        cell.style.gridColumn = `${x + 1} / span ${w}`;
        cell.style.gridRow = `${y + 1} / span ${h}`;
        cell.classList.add('filled');
        if (item.instanceId === selectedId) cell.classList.add('selected');
        const def = defOf(item.defId);
        cell.textContent = (def?.name || item.defId).split(' ').map((p) => p[0]).join('').slice(0, 3);
        cell.title = `${def?.name || item.defId} — drag freely, or click then click an empty cell. R rotates.`;
        cell.dataset.instanceId = item.instanceId;
        cell.draggable = true;

        cell.addEventListener('dragstart', (e) => {
          cell.classList.add('dragging');
          const payload = JSON.stringify({
            instanceId: item.instanceId,
            fromKey: containerKey,
            defId: item.defId,
          });
          e.dataTransfer.setData('application/lda-item', payload);
          e.dataTransfer.setData('text/plain', payload);
          e.dataTransfer.effectAllowed = 'move';
          onSelect?.(item, containerKey);
        });
        cell.addEventListener('dragend', () => cell.classList.remove('dragging'));

        cell.addEventListener('click', (e) => {
          e.stopPropagation();
          onSelect?.(item, containerKey);
        });
      } else if (item) {
        continue; // covered by origin cell
      } else {
        cell.addEventListener('click', () => onSelect?.(null, containerKey, x, y));
        cell.addEventListener('dragover', (e) => {
          e.preventDefault();
          e.stopPropagation();
          cell.classList.add('drop-target');
        });
        cell.addEventListener('dragleave', () => cell.classList.remove('drop-target'));
        cell.addEventListener('drop', (e) => {
          e.stopPropagation();
          cell.classList.remove('drop-target');
          dropAt(e, x, y);
        });
      }
      el.appendChild(cell);
    }
  }
}

export function refreshHud(els, ctx) {
  const {
    phys, character, enc, zombiesNear, notice, zoneName, elevM, weather, utilities, metaSummary,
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
  if (els.zone) {
    const elevTag = elevM != null && elevM > 0.4 ? ` · ↑${elevM.toFixed(0)}m` : '';
    els.zone.textContent = `${zoneName || 'New Haven Valley'}${elevTag}`;
  }
  if (els.weather && weather) els.weather.textContent = `${weather.season} · ${weather.condition}`;
  if (els.power && utilities) {
    els.power.textContent = utilities.municipalPower
      ? 'Grid: ON'
      : `Off-grid · ${Math.round(utilities.batteryWh)}Wh`;
  }
  if (els.meta) {
    const horde = metaSummary
      ? `Horde ${metaSummary.total} virtual · ${metaSummary.cells} cells`
      : '';
    const boot = ctx.bootLine ? ` · ${ctx.bootLine}` : '';
    els.meta.textContent = horde ? `${horde}${boot}` : (ctx.bootLine || '');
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
    loadout, openLoot, selected, onSelect, onMove, creationMemory, nearbyTools, onCraft,
    atCraftStation = false,
  } = ctx;

  const gridOpts = (key) => ({
    containerKey: key,
    selectedId: selected?.instanceId,
    onMove,
    onSelect,
  });

  renderGrid(els.gridBackpack, loadout.backpack, gridOpts('backpack'));
  if (els.gridPantsL) renderGrid(els.gridPantsL, loadout.pantsL, gridOpts('pantsL'));
  if (els.gridPantsR) renderGrid(els.gridPantsR, loadout.pantsR, gridOpts('pantsR'));
  if (els.gridChest) renderGrid(els.gridChest, loadout.chestRig, gridOpts('chestRig'));

  if (els.craftCol) els.craftCol.hidden = !atCraftStation;
  if (atCraftStation) {
    renderGrid(els.gridBench, loadout.craftBench, gridOpts('bench'));
  }

  if (openLoot) {
    els.gridLoot.hidden = false;
    renderGrid(els.gridLoot, openLoot, gridOpts('loot'));
  } else {
    els.gridLoot.hidden = true;
    els.gridLoot.innerHTML = '';
  }

  if (els.invHint) {
    els.invHint.textContent = atCraftStation
      ? 'Drag items freely between pockets and the bench. Click item → click empty cell to place. R rotates · Esc closes.'
      : 'Drag items freely between pockets. Find a Creation Bench in the world (E) to experiment. R rotates · Esc closes.';
  }

  const sparks = atCraftStation
    ? creationSparks(loadout.craftBench.items, creationMemory)
    : ['Seek a Creation Bench in Oakridge (or a workshop) to invent.'];
  els.sparks.innerHTML = sparks.map((s) => `<li>${s}</li>`).join('');
  if (atCraftStation) {
    const preview = evaluateCreation(loadout.craftBench.items, { nearbyTools, memory: creationMemory });
    if (preview) {
      els.sparks.innerHTML += `<li class="preview">${preview.known ? 'Known' : 'Possible'}: <strong>${preview.label}</strong></li>`;
    }
  }
  els.craftBtn.disabled = !atCraftStation || loadout.craftBench.items.length === 0;
  els.craftBtn.onclick = () => onCraft?.();

  const learned = listLearnedRecipes(creationMemory);
  els.recipeCount.textContent = String(learned.length);
  els.learned.innerHTML = learned.length
    ? learned.map((r) => `<li><strong>${r.label}</strong> ×${r.timesCrafted}</li>`).join('')
    : '<li class="muted">No discoveries yet — use a Creation Bench.</li>';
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
