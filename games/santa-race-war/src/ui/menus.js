/**
 * Santa Race War — Menu, Live 3D Workshop Garage, Drivers, Career, Settings & Overlay Controller
 */

import { MODE_IDS } from '../contracts.js';
import {
  CARS,
  CAR_WRAPS,
  WHEEL_STYLES,
  UNDERGLOW_STYLES,
  UPGRADE_TRACKS,
  UPGRADE_PART_IDS,
  MAX_UPGRADE_LEVEL,
  getCarById,
  getUpgradeCost,
  getComputedCarSpecs,
} from '../data/cars.js';
import { DRIVERS, FACTIONS, ROLES, getDriverById } from '../data/drivers.js';
import { ACHIEVEMENTS, generateSessionChallenges } from '../data/progression.js';
import { formatTime, formatRank } from './hud.js';

const MODE_LABELS = Object.freeze({
  [MODE_IDS.GRAND_PRIX]: 'North Pole Grand Prix',
  [MODE_IDS.TIME_TRIAL]: 'Time Trial + Ghost',
  [MODE_IDS.KNOCKOUT]: 'Knockout Elimination',
  [MODE_IDS.ENDLESS]: 'Endless Sleigh-Run',
  [MODE_IDS.FREE_ROAM]: 'Open World Explore',
  [MODE_IDS.ORNAMENT_WAR]: 'Ornament War',
  [MODE_IDS.PRESENT_RUSH]: 'Present Rush',
  [MODE_IDS.STAR_CROWN]: 'Star Crown',
  [MODE_IDS.BLIZZARD_DERBY]: 'Blizzard Derby',
});

const DRIVER_AVATARS = Object.freeze({
  'ss-santa': '🎅',
  'ss-elf': '🧝',
  'ss-reindeer': '🦌',
  'ss-snowman': '☃️',
  'ss-gingerbread': '🍪',
  'ss-candycane': '🍬',
  'ss-carol': '🤶',
  'ss-nutcracker': '💂',
  'nick-prime': '🎅',
  'klaus-ironbeard': '🎅',
  'holly-claus': '🤶',
  'noel-turbostar': '🎅',
  'jingle-spark': '🧝',
  'anvil-pip': '🧝',
  'tinsel-wisp': '🧝',
  'gizmo-sprocket': '🧝',
  'glacier-fang': '☃️',
  'boulder-frost': '☃️',
  'flurry-paws': '🦌',
  'cryo-mammoth': '☃️',
  'major-crunch': '💂',
  'baron-timber': '💂',
  'clockwork-claire': '💂',
  'captain-walnut': '💂',
});

export class MenuController {
  /**
   * @param {object} opts
   * @param {object} opts.saveManager
   * @param {object} [opts.audio]
   * @param {Document} [opts.doc]
   * @param {(cfg: object) => void} [opts.onStartMatch]
   * @param {(preview: object) => void} [opts.onGaragePreviewChange]
   * @param {(settings: object) => void} [opts.onSettingsChange]
   * @param {() => void} [opts.onResume]
   * @param {() => void} [opts.onRestart]
   * @param {() => void} [opts.onQuitToMenu]
   */
  constructor(opts = {}) {
    this._saveManager = opts.saveManager;
    this._audio = opts.audio || null;
    this._doc = opts.doc || (typeof document !== 'undefined' ? document : null);

    this._onStartMatch = opts.onStartMatch || null;
    this._onGaragePreviewChange = opts.onGaragePreviewChange || null;
    this._onSettingsChange = opts.onSettingsChange || null;
    this._onResume = opts.onResume || null;
    this._onRestart = opts.onRestart || null;
    this._onQuitToMenu = opts.onQuitToMenu || null;

    this._activeTab = 'main';
    this._factionFilter = 'all';
    this._hoverUpgradePart = null;
    this._previewCarId = this._getSave().selectedCar || 'sleigh-runner-90';
    this._matchConfig = {
      modeId: MODE_IDS.GRAND_PRIX,
      trackId: 'village-colosseum-dash',
      splitScreen: false,
      difficulty: 'pro',
      reverse: false,
      itemsEnabled: true,
      racerCount: 8,
      p2CarId: 'tinsel-turbo-s',
      p2DriverId: 'ss-carol',
    };
    this._cleanups = [];

    this._els = this._queryElements();
    this._bindNav();
    this._bindModeAndOptions();
    this._bindGarageControls();
    this._bindDriverFilter();
    this._bindOverlays();
    this.applyBodyAccessibilityClasses();
    this.refresh();
    this._syncModeOptionVisibility();
  }

  _getSave() {
    return this._saveManager?.data || {};
  }

  _persist() {
    if (typeof this._saveManager?.save === 'function') {
      this._saveManager.save();
    }
  }

  _byId(id) {
    return this._doc && typeof this._doc.getElementById === 'function'
      ? this._doc.getElementById(id)
      : null;
  }

  _queryElements() {
    return {
      loadingOverlay: this._byId('loading-overlay'),
      loadingStatus: this._byId('loading-status'),
      loadingProgress: this._byId('loading-progress'),
      menuScreen: this._byId('menu-screen'),
      menuCoins: this._byId('menu-coins'),
      menuWins: this._byId('menu-wins'),
      menuKos: this._byId('menu-kos'),
      loadoutBadge: this._byId('selected-loadout-badge'),
      panels: {
        main: this._byId('panel-main'),
        garage: this._byId('panel-garage'),
        drivers: this._byId('panel-drivers'),
        career: this._byId('panel-career'),
        settings: this._byId('panel-settings'),
      },
      modeGrid: this._byId('mode-grid'),
      matchOptions: this._byId('match-options'),
      optGroupPlayers: this._byId('opt-group-players'),
      optGroupTrack: this._byId('opt-group-track'),
      optGroupDifficulty: this._byId('opt-group-difficulty'),
      optGroupReverse: this._byId('opt-group-reverse'),
      optGroupItems: this._byId('opt-group-items'),
      optGroupRacers: this._byId('opt-group-racers'),
      p2SetupRow: this._byId('p2-setup-row'),
      p2DriverSelect: this._byId('p2-driver-select'),
      p2CarSelect: this._byId('p2-car-select'),
      challengesPreview: this._byId('session-challenges-preview'),
      btnLaunch: this._byId('btn-launch-match'),
      garageCarList: this._byId('garage-car-list'),
      garageCarStats: this._byId('garage-car-stats'),
      btnCarAction: this._byId('btn-car-action'),
      garageUpgrades: this._byId('garage-upgrades'),
      garageWraps: this._byId('garage-wraps'),
      garageWheels: this._byId('garage-wheels'),
      garageUnderglow: this._byId('garage-underglow'),
      factionFilter: this._byId('faction-filter'),
      driverGrid: this._byId('driver-grid'),
      careerTelemetry: this._byId('career-telemetry'),
      careerChallenges: this._byId('career-challenges'),
      achievementGrid: this._byId('achievement-grid'),
      settingsForm: this._byId('settings-form'),
      pauseOverlay: this._byId('pause-overlay'),
      btnResume: this._byId('btn-resume'),
      btnRestart: this._byId('btn-restart'),
      btnQuitMenu: this._byId('btn-quit-menu'),
      resultsOverlay: this._byId('results-overlay'),
      resultsSubtitle: this._byId('results-subtitle'),
      resultsTitle: this._byId('results-title'),
      resultsDuelBanner: this._byId('results-duel-banner'),
      resultsRewards: this._byId('results-rewards'),
      resultsStandings: this._byId('results-standings'),
      btnResultsRematch: this._byId('btn-results-rematch'),
      btnResultsMenu: this._byId('btn-results-menu'),
    };
  }

  _on(el, event, handler) {
    if (!el || typeof el.addEventListener !== 'function') return;
    el.addEventListener(event, handler);
    this._cleanups.push(() => el.removeEventListener(event, handler));
  }

  _bindNav() {
    const screen = this._els.menuScreen;
    if (!screen || typeof screen.querySelectorAll !== 'function') return;
    const pills = screen.querySelectorAll('[data-nav]');
    pills.forEach((btn) => {
      this._on(btn, 'click', () => {
        this._audio?.playUiClick?.();
        this.setTab(btn.dataset.nav || 'main');
      });
    });
  }

  setTab(tab) {
    const valid = ['main', 'garage', 'drivers', 'career', 'settings'];
    const next = valid.includes(tab) ? tab : 'main';
    this._activeTab = next;

    const screen = this._els.menuScreen;
    if (screen) {
      screen.classList?.toggle('is-garage', next === 'garage');
      screen.querySelectorAll?.('[data-nav]').forEach((btn) => {
        btn.classList?.toggle('active', btn.dataset.nav === next);
      });
    }

    for (const [key, panel] of Object.entries(this._els.panels)) {
      if (panel) panel.hidden = key !== next;
    }

    if (next === 'garage') {
      this._previewCarId = this._getSave().selectedCar || 'sleigh-runner-90';
      this._renderGarage();
      this._emitGaragePreview();
    } else if (next === 'drivers') {
      this._renderDrivers();
    } else if (next === 'career') {
      this._renderCareer();
    } else if (next === 'settings') {
      this._renderSettings();
    } else {
      this._renderMainStrip();
    }
  }

  _bindModeAndOptions() {
    const modeGrid = this._els.modeGrid;
    if (modeGrid && typeof modeGrid.addEventListener === 'function') {
      this._on(modeGrid, 'click', (e) => {
        const card = e.target?.closest?.('[data-mode]');
        if (!card) return;
        this._audio?.playUiClick?.();
        this._matchConfig.modeId = card.dataset.mode;
        modeGrid.querySelectorAll('[data-mode]').forEach((el) => {
          el.classList.toggle('active', el === card);
        });
        this._syncModeOptionVisibility();
      });
    }

    const handleSegmentedClick = (e) => {
      const btn = e.target?.closest?.('button[data-value]');
      const seg = btn?.closest?.('[data-opt]');
      if (!btn || !seg) return;
      this._audio?.playUiClick?.();
      const key = seg.dataset.opt;
      const raw = btn.dataset.value;
      if (key === 'reverse' || key === 'itemsEnabled' || key === 'splitScreen') {
        this._matchConfig[key] = raw === 'true';
      } else if (key === 'racerCount') {
        this._matchConfig[key] = Number(raw) || 8;
      } else {
        this._matchConfig[key] = raw;
      }
      seg.querySelectorAll('button').forEach((b) => {
        b.classList.toggle('active', b === btn);
      });
      if (key === 'splitScreen') {
        this._renderP2Selectors();
      }
    };

    const opts = this._els.matchOptions;
    if (opts && typeof opts.addEventListener === 'function') {
      this._on(opts, 'click', handleSegmentedClick);
    }
    const trackGroup = this._els.optGroupTrack;
    if (trackGroup && typeof trackGroup.addEventListener === 'function') {
      this._on(trackGroup, 'click', handleSegmentedClick);
    }

    if (this._els.p2DriverSelect) {
      this._on(this._els.p2DriverSelect, 'change', () => {
        this._matchConfig.p2DriverId = this._els.p2DriverSelect.value;
      });
    }
    if (this._els.p2CarSelect) {
      this._on(this._els.p2CarSelect, 'change', () => {
        this._matchConfig.p2CarId = this._els.p2CarSelect.value;
      });
    }
    this._renderP2Selectors();

    this._on(this._els.btnLaunch, 'click', () => {
      this._audio?.unlock?.();
      this._audio?.playUiClick?.();
      const save = this._getSave();
      this._onStartMatch?.({
        ...this._matchConfig,
        carId: save.selectedCar || 'sleigh-runner-90',
        driverId: save.selectedDriver || 'nick-prime',
      });
    });
  }

  _syncModeOptionVisibility() {
    const mode = this._matchConfig.modeId;
    const isBattle =
      mode === MODE_IDS.ORNAMENT_WAR ||
      mode === MODE_IDS.PRESENT_RUSH ||
      mode === MODE_IDS.STAR_CROWN ||
      mode === MODE_IDS.BLIZZARD_DERBY;
    const isExplore = mode === MODE_IDS.FREE_ROAM;
    const isTimeTrial = mode === MODE_IDS.TIME_TRIAL;
    const isEndless = mode === MODE_IDS.ENDLESS;

    if (this._els.optGroupTrack) this._els.optGroupTrack.hidden = isBattle || isExplore;
    if (this._els.optGroupPlayers) this._els.optGroupPlayers.hidden = isTimeTrial;
    if (this._els.optGroupDifficulty) this._els.optGroupDifficulty.hidden = isExplore || isTimeTrial || isEndless;
    if (this._els.optGroupReverse) this._els.optGroupReverse.hidden = isBattle || isExplore;
    if (this._els.optGroupItems) this._els.optGroupItems.hidden = isTimeTrial;
    if (this._els.optGroupRacers) this._els.optGroupRacers.hidden = isExplore || isTimeTrial || isEndless;
    if (this._els.p2SetupRow) this._els.p2SetupRow.hidden = isTimeTrial || !this._matchConfig.splitScreen;

    if (this._els.btnLaunch) {
      this._els.btnLaunch.textContent = isExplore
        ? 'EXPLORE NORTH POLE'
        : isBattle
          ? 'ENTER COLOSSEUM BATTLE'
          : isTimeTrial
            ? 'START TIME TRIAL'
            : 'LAUNCH CIRCUIT RACE';
    }
  }

  _renderP2Selectors() {
    const isTimeTrial = this._matchConfig.modeId === MODE_IDS.TIME_TRIAL;
    if (this._els.p2SetupRow) {
      this._els.p2SetupRow.hidden = isTimeTrial || !this._matchConfig.splitScreen;
    }
    if (this._els.p2DriverSelect && this._els.p2DriverSelect.options.length === 0) {
      this._els.p2DriverSelect.innerHTML = DRIVERS.map((d) => (
        `<option value="${d.id}" ${this._matchConfig.p2DriverId === d.id ? 'selected' : ''}>${d.name}</option>`
      )).join('');
    }
    if (this._els.p2CarSelect && this._els.p2CarSelect.options.length === 0) {
      this._els.p2CarSelect.innerHTML = CARS.map((c) => (
        `<option value="${c.id}" ${this._matchConfig.p2CarId === c.id ? 'selected' : ''}>${c.name}</option>`
      )).join('');
    }
  }

  _getCarCustom(carId) {
    const save = this._getSave();
    if (!save.carCustomizations) save.carCustomizations = {};
    if (!save.carCustomizations[carId]) {
      save.carCustomizations[carId] = {
        wrapId: getCarById(carId)?.defaultWrap || 'candy-crimson',
        wheelId: 'alloy-star',
        underglowId: 'frost-cyan',
        upgrades: { engine: 1, tires: 1, nitro: 1, suspension: 1, armor: 1 },
      };
    }
    return save.carCustomizations[carId];
  }

  _hasCosmeticUnlocked(id, price) {
    if (!price || price <= 0) return true;
    const save = this._getSave();
    return Array.isArray(save.unlockedCosmetics) && save.unlockedCosmetics.includes(id);
  }

  _unlockOrEquipCosmetic(id, price) {
    const save = this._getSave();
    if (this._hasCosmeticUnlocked(id, price)) return true;
    if ((save.coins || 0) < price) return false;
    save.coins -= price;
    if (!Array.isArray(save.unlockedCosmetics)) save.unlockedCosmetics = [];
    save.unlockedCosmetics.push(id);
    this._persist();
    return true;
  }

  _emitGaragePreview() {
    const save = this._getSave();
    const carId = this._previewCarId || save.selectedCar || 'sleigh-runner-90';
    const custom = this._getCarCustom(carId);
    this._onGaragePreviewChange?.({
      carId,
      driverId: save.selectedDriver || 'nick-prime',
      wrapId: custom.wrapId,
      wheelId: custom.wheelId,
      underglowId: custom.underglowId,
      upgrades: { ...custom.upgrades },
    });
  }

  _bindGarageControls() {
    this._on(this._els.garageCarList, 'click', (e) => {
      const btn = e.target?.closest?.('[data-car-id]');
      if (!btn) return;
      this._audio?.playUiClick?.();
      this._previewCarId = btn.dataset.carId;
      this._renderGarage();
      this._emitGaragePreview();
    });

    this._on(this._els.btnCarAction, 'click', () => {
      const save = this._getSave();
      const car = getCarById(this._previewCarId);
      const owned = (save.unlockedCars || []).includes(car.id);
      if (owned) {
        save.selectedCar = car.id;
        this._persist();
        this._audio?.playPickup?.('coin');
      } else if (typeof this._saveManager?.unlockCar === 'function') {
        const res = this._saveManager.unlockCar(car.id);
        if (res.ok) {
          save.selectedCar = car.id;
          this._persist();
          this._audio?.playPickup?.('item');
        }
      }
      this.refresh();
      this._emitGaragePreview();
    });

    this._on(this._els.garageUpgrades, 'click', (e) => {
      const btn = e.target?.closest?.('[data-upgrade-part]');
      if (!btn) return;
      const part = btn.dataset.upgradePart;
      if (typeof this._saveManager?.upgradeCarPart === 'function') {
        const res = this._saveManager.upgradeCarPart(this._previewCarId, part);
        if (res.ok) {
          this._audio?.playPickup?.('item');
          this.refresh();
          this._emitGaragePreview();
        }
      }
    });

    const setHoverPart = (part) => {
      if (this._hoverUpgradePart === part) return;
      this._hoverUpgradePart = part;
      this._renderGarageStats();
    };
    this._on(this._els.garageUpgrades, 'mouseover', (e) => {
      const btn = e.target?.closest?.('[data-upgrade-part]');
      setHoverPart(btn ? btn.dataset.upgradePart : null);
    });
    this._on(this._els.garageUpgrades, 'mouseleave', () => setHoverPart(null));
    this._on(this._els.garageUpgrades, 'focusin', (e) => {
      const btn = e.target?.closest?.('[data-upgrade-part]');
      setHoverPart(btn ? btn.dataset.upgradePart : null);
    });
    this._on(this._els.garageUpgrades, 'focusout', () => setHoverPart(null));

    this._on(this._els.garageWraps, 'click', (e) => {
      const btn = e.target?.closest?.('[data-wrap-id]');
      if (!btn) return;
      const wrap = CAR_WRAPS.find((w) => w.id === btn.dataset.wrapId);
      if (!wrap) return;
      if (this._unlockOrEquipCosmetic(wrap.id, wrap.price)) {
        const custom = this._getCarCustom(this._previewCarId);
        custom.wrapId = wrap.id;
        this._persist();
        this._audio?.playUiClick?.();
        this.refresh();
        this._emitGaragePreview();
      }
    });

    this._on(this._els.garageWheels, 'change', (e) => {
      const wheelId = e.target.value;
      const wheel = WHEEL_STYLES.find((w) => w.id === wheelId);
      if (!wheel) return;
      if (this._unlockOrEquipCosmetic(wheel.id, wheel.price)) {
        this._getCarCustom(this._previewCarId).wheelId = wheel.id;
        this._persist();
        this._audio?.playUiClick?.();
        this.refresh();
        this._emitGaragePreview();
      } else {
        this._renderGarage();
      }
    });

    this._on(this._els.garageUnderglow, 'change', (e) => {
      const glowId = e.target.value;
      const glow = UNDERGLOW_STYLES.find((u) => u.id === glowId);
      if (!glow) return;
      if (this._unlockOrEquipCosmetic(glow.id, glow.price)) {
        this._getCarCustom(this._previewCarId).underglowId = glow.id;
        this._persist();
        this._audio?.playUiClick?.();
        this.refresh();
        this._emitGaragePreview();
      } else {
        this._renderGarage();
      }
    });
  }

  _bindDriverFilter() {
    this._on(this._els.factionFilter, 'click', (e) => {
      const btn = e.target?.closest?.('[data-faction]');
      if (!btn) return;
      this._audio?.playUiClick?.();
      this._factionFilter = btn.dataset.faction || 'all';
      this._els.factionFilter.querySelectorAll('[data-faction]').forEach((el) => {
        el.classList.toggle('active', el === btn);
      });
      this._renderDrivers();
    });

    this._on(this._els.driverGrid, 'click', (e) => {
      const card = e.target?.closest?.('[data-driver-id]');
      if (!card) return;
      const save = this._getSave();
      const driver = getDriverById(card.dataset.driverId);
      const unlocked = (save.unlockedDrivers || []).includes(driver.id);

      if (unlocked) {
        save.selectedDriver = driver.id;
        this._persist();
        this._audio?.playUiClick?.();
      } else if ((save.coins || 0) >= driver.unlockCost) {
        save.coins -= driver.unlockCost;
        save.unlockedDrivers = [...(save.unlockedDrivers || []), driver.id];
        save.selectedDriver = driver.id;
        this._persist();
        this._audio?.playPickup?.('item');
      } else {
        return;
      }
      this.refresh();
      this._emitGaragePreview();
    });
  }

  _bindOverlays() {
    this._on(this._els.btnResume, 'click', () => {
      this._audio?.playUiClick?.();
      this._onResume?.();
    });
    this._on(this._els.btnRestart, 'click', () => {
      this._audio?.playUiClick?.();
      this._onRestart?.();
    });
    this._on(this._els.btnQuitMenu, 'click', () => {
      this._audio?.playUiClick?.();
      this._onQuitToMenu?.();
    });
    this._on(this._els.btnResultsRematch, 'click', () => {
      this._audio?.playUiClick?.();
      this.hideResults();
      this._onRestart?.();
    });
    this._on(this._els.btnResultsMenu, 'click', () => {
      this._audio?.playUiClick?.();
      this.hideResults();
      this._onQuitToMenu?.();
    });
  }

  refresh() {
    const save = this._getSave();
    const car = getCarById(save.selectedCar);
    const driver = getDriverById(save.selectedDriver);

    if (this._els.menuCoins) this._els.menuCoins.textContent = String(save.coins || 0);
    if (this._els.menuWins) this._els.menuWins.textContent = String(save.career?.wins || 0);
    if (this._els.menuKos) this._els.menuKos.textContent = String(save.career?.kos || 0);
    if (this._els.loadoutBadge) {
      this._els.loadoutBadge.textContent = `${car.name} · ${driver.name}`;
    }

    this._renderMainStrip();
    if (this._activeTab === 'garage') this._renderGarage();
    if (this._activeTab === 'drivers') this._renderDrivers();
    if (this._activeTab === 'career') this._renderCareer();
    if (this._activeTab === 'settings') this._renderSettings();
  }

  _renderMainStrip() {
    const el = this._els.challengesPreview;
    if (!el) return;
    const save = this._getSave();
    const challenges = generateSessionChallenges(save.challenges?.seed || 1);
    el.innerHTML = challenges
      .map((ch) => {
        const prog = save.challenges?.progress?.[ch.id] || 0;
        const done = Boolean(save.challenges?.completed?.[ch.id]);
        return `<div class="challenge-chip ${done ? 'done' : ''}"><strong>${ch.title}</strong> (${Math.min(prog, ch.target)}/${ch.target}) · +${ch.rewardCoins}💰</div>`;
      })
      .join('');
  }

  _renderGarage() {
    const save = this._getSave();
    const car = getCarById(this._previewCarId);
    const owned = (save.unlockedCars || []).includes(car.id);
    const equipped = save.selectedCar === car.id;
    const custom = this._getCarCustom(car.id);
    const specs = getComputedCarSpecs(car.id, custom.upgrades);

    if (this._els.garageCarList) {
      this._els.garageCarList.innerHTML = CARS.map((c) => {
        const isOwned = (save.unlockedCars || []).includes(c.id);
        const isEquipped = save.selectedCar === c.id;
        const isPreview = car.id === c.id;
        const tag = isEquipped
          ? '<span class="car-tag equipped">Equipped</span>'
          : isOwned
            ? '<span class="car-tag">Owned</span>'
            : `<span class="car-tag price">${c.price} 💰</span>`;
        return `<button type="button" class="car-item ${isPreview ? 'active' : ''}" data-car-id="${c.id}">
          <div><strong>${c.name}</strong><small>${c.tagline}</small></div>
          ${tag}
        </button>`;
      }).join('');
    }

    this._renderGarageStats();

    if (this._els.btnCarAction) {
      const btn = this._els.btnCarAction;
      if (equipped) {
        btn.textContent = 'Equipped ✓';
        btn.disabled = true;
      } else if (owned) {
        btn.textContent = `Equip ${car.name}`;
        btn.disabled = false;
      } else {
        btn.textContent = `Unlock ${car.name} (${car.price} 💰)`;
        btn.disabled = (save.coins || 0) < car.price;
      }
    }

    if (this._els.garageUpgrades) {
      this._els.garageUpgrades.innerHTML = UPGRADE_PART_IDS.map((part) => {
        const track = UPGRADE_TRACKS[part];
        const lvl = custom.upgrades[part] || 1;
        const cost = getUpgradeCost(part, lvl);
        const pips = Array.from({ length: MAX_UPGRADE_LEVEL }, (_, i) => `<i class="${i < lvl ? 'filled' : ''}"></i>`).join('');
        const btnLabel = cost === null ? 'MAX' : `Lv.${lvl + 1} (${cost}💰)`;
        const canBuy = owned && cost !== null && (save.coins || 0) >= cost;
        return `<div class="upgrade-row">
          <div><strong>${track.label}</strong> (Lv.${lvl})<div class="upgrade-pips">${pips}</div></div>
          <button type="button" class="upgrade-btn" data-upgrade-part="${part}" ${canBuy ? '' : 'disabled'}>${btnLabel}</button>
        </div>`;
      }).join('');
    }

    if (this._els.garageWraps) {
      this._els.garageWraps.innerHTML = CAR_WRAPS.map((w) => {
        const unlocked = this._hasCosmeticUnlocked(w.id, w.price);
        const active = custom.wrapId === w.id;
        const title = unlocked ? w.name : `${w.name} (${w.price} 💰)`;
        return `<button type="button" class="swatch-btn ${active ? 'active' : ''} ${unlocked ? '' : 'locked'}" data-wrap-id="${w.id}" title="${title}" aria-label="${title}" style="--sw: linear-gradient(135deg, ${w.primary} 55%, ${w.secondary} 55%)"></button>`;
      }).join('');
    }

    if (this._els.garageWheels) {
      this._els.garageWheels.innerHTML = WHEEL_STYLES.map((w) => {
        const unlocked = this._hasCosmeticUnlocked(w.id, w.price);
        const label = unlocked ? w.name : `${w.name} (${w.price} 💰)`;
        return `<option value="${w.id}" ${custom.wheelId === w.id ? 'selected' : ''}>${label}</option>`;
      }).join('');
    }

    if (this._els.garageUnderglow) {
      this._els.garageUnderglow.innerHTML = UNDERGLOW_STYLES.map((u) => {
        const unlocked = this._hasCosmeticUnlocked(u.id, u.price);
        const label = unlocked ? u.name : `${u.name} (${u.price} 💰)`;
        return `<option value="${u.id}" ${custom.underglowId === u.id ? 'selected' : ''}>${label}</option>`;
      }).join('');
    }
  }

  _renderGarageStats() {
    if (!this._els.garageCarStats) return;
    const car = getCarById(this._previewCarId);
    const custom = this._getCarCustom(car.id);
    const specs = getComputedCarSpecs(car.id, custom.upgrades);

    let nextSpecs = null;
    const part = this._hoverUpgradePart;
    if (part && (custom.upgrades[part] || 1) < MAX_UPGRADE_LEVEL) {
      nextSpecs = getComputedCarSpecs(car.id, {
        ...custom.upgrades,
        [part]: (custom.upgrades[part] || 1) + 1,
      });
    }

    const rows = [
      ['Top Speed', 'speed'],
      ['Accel', 'accel'],
      ['Handling', 'handling'],
      ['Nitro', 'nitro'],
      ['Armor', 'armor'],
    ];
    this._els.garageCarStats.innerHTML = rows
      .map(([label, key]) => {
        const val = specs.ratings[key];
        const nextVal = nextSpecs ? nextSpecs.ratings[key] : val;
        const delta = Math.max(0, nextVal - val);
        const deltaBar = delta > 0
          ? `<i class="stat-delta-fill" style="left:${val}%;width:${Math.min(100 - val, delta)}%"></i>`
          : '';
        const deltaNum = delta > 0 ? `<em class="stat-delta-num">+${delta}</em>` : '';
        return `<div class="stat-row"><span>${label}</span><div class="stat-track"><i class="stat-fill" style="width:${val}%"></i>${deltaBar}</div><b>${val}${deltaNum}</b></div>`;
      })
      .join('');
  }

  _renderDrivers() {
    const grid = this._els.driverGrid;
    if (!grid) return;
    const save = this._getSave();
    const list = this._factionFilter === 'all'
      ? DRIVERS
      : this._factionFilter === 'santa-survivors'
        ? DRIVERS.filter((d) => d.origin === 'santa-survivors')
        : DRIVERS.filter((d) => d.faction === this._factionFilter);

    grid.innerHTML = list.map((d) => {
      const faction = FACTIONS[d.faction];
      const role = ROLES[d.role];
      const unlocked = (save.unlockedDrivers || []).includes(d.id);
      const selected = save.selectedDriver === d.id;
      const avatar = DRIVER_AVATARS[d.id] || '🎅';
      const originBadge = d.origin === 'santa-survivors'
        ? '<span class="survivor-tag">Santa Survivors</span>'
        : '';
      const badge = selected
        ? '<span class="car-tag equipped">Active</span>'
        : unlocked
          ? `<span class="driver-role">${role.name}</span>`
          : `<span class="car-tag price">${d.unlockCost} 💰</span>`;

      return `<button type="button" class="driver-card ${selected ? 'active' : ''} ${unlocked ? '' : 'locked'}" data-driver-id="${d.id}" style="border-left: 4px solid ${faction.color}">
        <div class="driver-top">
          <span class="driver-avatar" style="--suit-color:${d.suitColor}">${avatar}</span>
          ${originBadge}
          ${badge}
        </div>
        <strong>${d.name}</strong>
        <div class="driver-meta-pills">
          <span class="faction-crest" style="--faction-color:${faction.color}; --faction-accent:${faction.accent}">${faction.name}</span>
          <span class="role-perk-pill">${role.perkLabel}</span>
        </div>
        <small>${faction.perkLabel} · ${d.bio}</small>
      </button>`;
    }).join('');
  }

  _renderCareer() {
    const save = this._getSave();
    const c = save.career || {};

    if (this._els.careerTelemetry) {
      const stats = [
        ['Races', c.racesPlayed || 0],
        ['Wins', c.wins || 0],
        ['Podiums', c.podiums || 0],
        ['Battle Wins', c.battleWins || 0],
        ['Total KOs', c.kos || 0],
        ['Hits Landed', c.hitsLanded || 0],
        ['Stunts', c.stunts || 0],
        ['Overtakes', c.overtakes || 0],
        ['Distance (km)', Number(c.totalDistanceKm || 0).toFixed(1)],
        ['Best Lap', c.bestLapMs ? formatTime(c.bestLapMs / 1000) : '--:--.--'],
      ];
      this._els.careerTelemetry.innerHTML = stats
        .map(([label, val]) => `<div class="tele-card"><b>${val}</b><span>${label}</span></div>`)
        .join('');
    }

    if (this._els.careerChallenges) {
      const challenges = generateSessionChallenges(save.challenges?.seed || 1);
      this._els.careerChallenges.innerHTML = challenges
        .map((ch) => {
          const prog = Math.min(ch.target, save.challenges?.progress?.[ch.id] || 0);
          const pct = Math.round((prog / ch.target) * 100);
          const done = Boolean(save.challenges?.completed?.[ch.id]);
          return `<div class="ach-card ${done ? 'unlocked' : ''}">
            <span class="ach-icon">${done ? '✅' : '🎯'}</span>
            <div style="flex:1">
              <strong>${ch.title} (+${ch.rewardCoins} 💰)</strong>
              <small>${ch.description} (${prog}/${ch.target})</small>
              <div class="mini-progress"><i style="width:${pct}%"></i></div>
            </div>
          </div>`;
        })
        .join('');
    }

    if (this._els.achievementGrid) {
      this._els.achievementGrid.innerHTML = ACHIEVEMENTS.map((a) => {
        const unlocked = Boolean(save.achievements?.[a.id]);
        return `<div class="ach-card ${unlocked ? 'unlocked' : ''}">
          <span class="ach-icon">${unlocked ? '🏆' : '🔒'}</span>
          <div>
            <strong>${a.name} (+${a.rewardCoins} 💰)</strong>
            <small>${a.description}</small>
          </div>
        </div>`;
      }).join('');
    }
  }

  _renderSettings() {
    const form = this._els.settingsForm;
    if (!form) return;
    const s = this._getSave().settings || {};

    form.innerHTML = `
      <label class="settings-row">
        <span>Graphics Quality</span>
        <select data-setting="quality">
          <option value="low" ${s.quality === 'low' ? 'selected' : ''}>Low</option>
          <option value="medium" ${s.quality === 'medium' ? 'selected' : ''}>Medium</option>
          <option value="high" ${s.quality === 'high' ? 'selected' : ''}>High</option>
        </select>
      </label>
      <label class="settings-row">
        <span>Speedometer Units</span>
        <select data-setting="speedUnit">
          <option value="kmh" ${s.speedUnit !== 'mph' ? 'selected' : ''}>KM/H</option>
          <option value="mph" ${s.speedUnit === 'mph' ? 'selected' : ''}>MPH</option>
        </select>
      </label>
      <label class="settings-row"><span>High-Contrast HUD</span><input type="checkbox" data-setting="highContrastHud" ${s.highContrastHud ? 'checked' : ''}></label>
      <label class="settings-row"><span>Compact HUD</span><input type="checkbox" data-setting="compactHud" ${s.compactHud ? 'checked' : ''}></label>
      <label class="settings-row"><span>Reduced Motion</span><input type="checkbox" data-setting="reducedMotion" ${s.reducedMotion ? 'checked' : ''}></label>
      <label class="settings-row"><span>Auto-Accelerate (Mobile)</span><input type="checkbox" data-setting="autoAccelerate" ${s.autoAccelerate ? 'checked' : ''}></label>
      <label class="settings-row full-span"><span>Gyroscope Steering (Mobile)</span><input type="checkbox" data-setting="gyroSteer" ${s.gyroSteer ? 'checked' : ''}></label>
      <label class="settings-row"><span>Master Volume</span><input type="range" min="0" max="1" step="0.05" data-setting="masterVol" value="${s.masterVol ?? 0.75}"></label>
      <label class="settings-row"><span>Music Volume</span><input type="range" min="0" max="1" step="0.05" data-setting="musicVol" value="${s.musicVol ?? 0.55}"></label>
      <label class="settings-row"><span>Engine Volume</span><input type="range" min="0" max="1" step="0.05" data-setting="engineVol" value="${s.engineVol ?? 0.65}"></label>
      <label class="settings-row"><span>SFX Volume</span><input type="range" min="0" max="1" step="0.05" data-setting="sfxVol" value="${s.sfxVol ?? 0.8}"></label>
    `;

    form.querySelectorAll('[data-setting]').forEach((input) => {
      const ev = input.type === 'range' ? 'input' : 'change';
      input.addEventListener(ev, () => {
        const key = input.dataset.setting;
        const val = input.type === 'checkbox'
          ? input.checked
          : input.type === 'range'
            ? Number(input.value)
            : input.value;
        const save = this._getSave();
        if (!save.settings) save.settings = {};
        save.settings[key] = val;
        this._persist();
        this.applyBodyAccessibilityClasses();
        this._audio?.setVolumes?.(save.settings);
        this._onSettingsChange?.({ ...save.settings });
      });
    });
  }

  applyBodyAccessibilityClasses() {
    const body = this._doc?.body;
    if (!body?.classList) return;
    const s = this._getSave().settings || {};
    body.classList.toggle('high-contrast', Boolean(s.highContrastHud));
    body.classList.toggle('compact-hud', Boolean(s.compactHud));
    body.classList.toggle('reduced-motion', Boolean(s.reducedMotion));
  }

  setLoadingProgress(pct, statusText) {
    if (this._els.loadingProgress) {
      this._els.loadingProgress.style.width = `${Math.max(5, Math.min(100, Number(pct) || 0))}%`;
    }
    if (this._els.loadingStatus && statusText) {
      this._els.loadingStatus.textContent = statusText;
    }
  }

  hideLoading() {
    if (this._els.loadingOverlay) this._els.loadingOverlay.hidden = true;
  }

  showMenu(tab = this._activeTab) {
    if (this._els.menuScreen) this._els.menuScreen.hidden = false;
    this.setTab(tab);
    this.refresh();
  }

  hideMenu() {
    if (this._els.menuScreen) this._els.menuScreen.hidden = true;
  }

  showPause() {
    if (this._els.pauseOverlay) this._els.pauseOverlay.hidden = false;
  }

  hidePause() {
    if (this._els.pauseOverlay) this._els.pauseOverlay.hidden = true;
  }

  showResults(summary = {}) {
    const ov = this._els.resultsOverlay;
    if (!ov) return;
    const modeLabel = MODE_LABELS[summary.modeId] || summary.modeLabel || 'North Pole Grand Prix';
    const rank = summary.rank || 1;
    if (this._els.resultsSubtitle) this._els.resultsSubtitle.textContent = modeLabel.toUpperCase();
    if (this._els.resultsTitle) {
      if (summary.modeId === MODE_IDS.FREE_ROAM) {
        this._els.resultsTitle.textContent = 'NORTH POLE EXPLORATION COMPLETE!';
      } else if (summary.modeId === MODE_IDS.TIME_TRIAL) {
        this._els.resultsTitle.textContent = summary.medal
          ? `${String(summary.medal).toUpperCase()} MEDAL!`
          : 'TIME TRIAL COMPLETE!';
      } else if (summary.splitScreen && summary.p2Rank) {
        const p1r = rank;
        const p2r = summary.p2Rank;
        this._els.resultsTitle.textContent = p1r < p2r
          ? `P1 WINS VS P2! (${formatRank(p1r)} vs ${formatRank(p2r)})`
          : p2r < p1r
            ? `P2 WINS VS P1! (${formatRank(p2r)} vs ${formatRank(p1r)})`
            : `TIE FINISH (${formatRank(p1r)})!`;
      } else {
        this._els.resultsTitle.textContent = rank === 1 ? '1ST PLACE VICTORY!' : `${formatRank(rank).toUpperCase()} PLACE FINISH`;
      }
    }
    if (this._els.resultsDuelBanner) {
      if (summary.splitScreen && summary.p2Rank) {
        const p1r = rank;
        const p2r = summary.p2Rank;
        const p1Win = p1r < p2r;
        const tie = p1r === p2r;
        this._els.resultsDuelBanner.hidden = false;
        this._els.resultsDuelBanner.innerHTML = `
          <span class="duel-side ${p1Win ? 'winner' : ''}">P1 · ${formatRank(p1r)}</span>
          <span class="duel-vs">${tie ? 'TIE' : p1Win ? 'P1 VICTORY' : 'P2 VICTORY'}</span>
          <span class="duel-side ${!p1Win && !tie ? 'winner' : ''}">P2 · ${formatRank(p2r)}</span>
        `;
      } else {
        this._els.resultsDuelBanner.hidden = true;
      }
    }
    if (this._els.resultsRewards) {
      const coins = summary.coinsEarned ?? summary.rewards?.total ?? 0;
      const achCount = summary.unlockedAchievements?.length || 0;
      const achTag = achCount > 0 ? `<span class="ach-unlock-pill">🏆 ${achCount} Achievement${achCount > 1 ? 's' : ''} Unlocked!</span>` : '';
      const bestLapMs = summary.bestLapMs || this._getSave().career?.bestLapMs;
      const bestLapTag = bestLapMs && summary.modeId !== MODE_IDS.FREE_ROAM
        ? `<span class="best-lap-pill">⏱ Best Lap: ${formatTime(bestLapMs / 1000)}</span>`
        : '';
      const exp = summary.exploreSummary;
      const expTag = exp
        ? `<span class="best-lap-pill">🎁 ${exp.presentsCollected}/${exp.presentsTotal} · 📍 ${exp.landmarksDiscovered}/${exp.landmarksTotal} · 🌀 ${exp.ringsCleared}/${exp.ringsTotal}</span>`
        : '';
      this._els.resultsRewards.innerHTML = `<span>+${coins} North Pole Coins Earned</span>${expTag}${bestLapTag}${achTag}`;
    }
    if (this._els.btnResultsRematch) {
      this._els.btnResultsRematch.textContent = summary.modeId === MODE_IDS.FREE_ROAM
        ? 'Explore Again'
        : 'Race / Battle Again';
    }
    if (this._els.resultsStandings) {
      const rows = summary.standings || [];
      this._els.resultsStandings.innerHTML = `<table>
        <thead><tr><th>Pos</th><th>Driver</th><th>Sleigh</th><th>Time / Score</th><th>KOs</th></tr></thead>
        <tbody>
          ${rows.map((r, i) => {
            const pos = r.rank ?? i + 1;
            const medal = pos === 1 ? '🥇' : pos === 2 ? '🥈' : pos === 3 ? '🥉' : `#${pos}`;
            const medalCls = pos <= 3 ? `medal-${pos}` : 'medal-other';
            const rowCls = r.id === 'player2' ? 'is-player is-p2' : (r.isPlayer ? 'is-player' : '');
            return `<tr class="${rowCls}">
              <td><span class="medal-badge ${medalCls}">${medal}</span> ${formatRank(pos)}</td>
              <td>${r.driverName || r.name || 'Racer'}</td>
              <td>${r.carName || 'Sleigh'}</td>
              <td>${r.scoreText || (r.finishTime ? formatTime(r.finishTime) : (r.score !== undefined && r.score !== '' ? r.score : '--'))}</td>
              <td>${r.kos || 0}</td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>`;
    }
    ov.hidden = false;
    this.refresh();
  }

  hideResults() {
    if (this._els.resultsOverlay) this._els.resultsOverlay.hidden = true;
  }

  dispose() {
    this._cleanups.forEach((fn) => fn());
    this._cleanups.length = 0;
  }
}
