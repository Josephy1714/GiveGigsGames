/**
 * Santa Race War — Dirty-Checked Zero-Alloc Racing & Battle HUD Controller
 */

import { DRIFT_TIERS, ITEM_IDS } from '../contracts.js';
import { EVENT_TYPES } from '../core/events.js';
import { clamp } from '../core/math.js';

export const NITRO_ARC_LEN = 235;
export const DRIFT_ARC_LEN = 192;

export const ITEM_HUD_META = Object.freeze({
  [ITEM_IDS.ZIPPER_ROCKET]: { icon: '🚀', name: 'Zipper Rocket', hint: 'Press E to fire forward' },
  [ITEM_IDS.CANDY_CANE_MISSILE]: { icon: '🍬', name: 'Candy Missile', hint: 'Homing — Press E (Q+E rear)' },
  [ITEM_IDS.EGGNOG_SLICK]: { icon: '🥛', name: 'Eggnog Slick', hint: 'Press E to drop trap' },
  [ITEM_IDS.ORNAMENT_SHIELD]: { icon: '🔮', name: 'Ornament Shield', hint: 'Press E — blocks 1 hit' },
  [ITEM_IDS.SLEIGH_MAGNET]: { icon: '🧲', name: 'Sleigh Magnet', hint: 'Press E — pull coins & gifts' },
  [ITEM_IDS.NORTH_STAR_RUSH]: { icon: '🌟', name: 'North Star Rush', hint: 'Press E — hyper speed aura' },
  [ITEM_IDS.REINDEER_DASH]: { icon: '🦌', name: 'Reindeer Dash', hint: 'Press E — triple dash burst' },
  [ITEM_IDS.FREEZE_RAY]: { icon: '❄️', name: 'Freeze Ray', hint: 'Press E — ice blast ahead' },
  [ITEM_IDS.BLIZZARD_TWISTER]: { icon: '🌪️', name: 'Blizzard Twister', hint: 'Press E — storm vortex' },
  [ITEM_IDS.SNOWBALL_QUAKE]: { icon: '⛄', name: 'Snowball Quake', hint: 'Press E — shockwave slam' },
  [ITEM_IDS.EMP_AURORA]: { icon: '⚡', name: 'Aurora EMP', hint: 'Press E — shock nearby rivals' },
  [ITEM_IDS.HYPER_SHUNT]: { icon: '💥', name: 'Hyper Shunt', hint: 'Press E — lateral ram surge' },
});

/**
 * Format seconds as MM:SS.CC (clamped >= 0).
 * @param {number} seconds
 * @returns {string}
 */
export function formatTime(seconds) {
  const s = Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
  const totalCs = Math.floor(s * 100 + 1e-6);
  const cs = totalCs % 100;
  const totalSecs = Math.floor(totalCs / 100);
  const secs = totalSecs % 60;
  const mins = Math.floor(totalSecs / 60);
  const mStr = mins < 10 ? `0${mins}` : `${mins}`;
  const sStr = secs < 10 ? `0${secs}` : `${secs}`;
  const cStr = cs < 10 ? `0${cs}` : `${cs}`;
  return `${mStr}:${sStr}.${cStr}`;
}

/**
 * Format split delta in seconds (+0.42s / -1.10s).
 * @param {number|null|undefined} deltaSec
 * @returns {string}
 */
export function formatDelta(deltaSec) {
  if (deltaSec === null || deltaSec === undefined || !Number.isFinite(deltaSec)) return '';
  const sign = deltaSec >= 0 ? '+' : '-';
  return `${sign}${Math.abs(deltaSec).toFixed(2)}s`;
}

/**
 * Format rank ordinal (1st, 2nd, 3rd, 4th, 11th, 12th, 13th, 21st...).
 * @param {number} place
 * @returns {string}
 */
export function formatRank(place) {
  const n = Math.max(1, Math.floor(Number(place) || 1));
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  const mod10 = n % 10;
  if (mod10 === 1) return `${n}st`;
  if (mod10 === 2) return `${n}nd`;
  if (mod10 === 3) return `${n}rd`;
  return `${n}th`;
}

/**
 * Convert km/h to mph.
 * @param {number} kmh
 * @returns {number}
 */
export function kmhToMph(kmh) {
  return Math.max(0, Number(kmh) || 0) * 0.621371;
}

/**
 * Compute SVG stroke-dashoffset from normalized [0..1] fill ratio.
 * @param {number} ratio
 * @param {number} [arcLength]
 * @returns {number}
 */
export function computeArcDashOffset(ratio, arcLength = NITRO_ARC_LEN) {
  const len = Math.max(1, Number(arcLength) || NITRO_ARC_LEN);
  const r = clamp(Number(ratio) || 0, 0, 1);
  return Number((len * (1 - r)).toFixed(2));
}

export class HudController {
  /**
   * @param {{ doc?: Document, root?: Element, eventBus?: import('../core/events.js').EventBus, onPause?: () => void, onCameraToggle?: () => void }} [opts]
   */
  constructor(opts = {}) {
    this._doc = opts.doc || (typeof document !== 'undefined' ? document : null);
    this._root = opts.root || this._doc;
    this._eventBus = opts.eventBus || null;
    this._onPause = opts.onPause || null;
    this._onCameraToggle = opts.onCameraToggle || null;
    this._onRecover = opts.onRecover || null;
    this._onFinishExplore = opts.onFinishExplore || null;
    this._shouldShowTouchFn = typeof opts.shouldShowTouch === 'function' ? opts.shouldShowTouch : null;
    this._handleKoToast = Boolean(opts.handleKoToast);

    this._els = this._queryElements();
    this._cache = Object.create(null);
    this._domWriteCount = 0;

    this._toastText = '';
    this._toastTone = '';
    this._toastTimer = 0;

    this.touchState = {
      left: false,
      right: false,
      gas: false,
      brake: false,
      drift: false,
      nitro: false,
      item: false,
    };
    this._prevTouchItem = false;
    this._touchForced = null;
    this._cleanups = [];

    this._bindButtons();
    if (this._eventBus) this.bindEvents(this._eventBus);
  }

  _byId(id) {
    if (!this._root) return null;
    if (typeof this._root.getElementById === 'function') {
      return this._root.getElementById(id);
    }
    if (typeof this._root.querySelector === 'function') {
      return this._root.querySelector(`#${id}`);
    }
    return null;
  }

  _queryElements() {
    return {
      hud: this._byId('hud'),
      modeLabel: this._byId('hud-mode-label'),
      place: this._byId('hud-place'),
      lap: this._byId('hud-lap'),
      timer: this._byId('hud-timer'),
      delta: this._byId('hud-delta'),
      speed: this._byId('hud-speed'),
      speedUnit: this._byId('hud-speed-unit'),
      gear: this._byId('hud-gear'),
      tachWrap: this._byId('hud-tach-wrap'),
      nitroArc: this._byId('hud-nitro-arc'),
      driftArc: this._byId('hud-drift-arc'),
      driftBadge: this._byId('hud-drift-badge'),
      itemSlot: this._byId('hud-item-slot'),
      itemIcon: this._byId('hud-item-icon'),
      itemName: this._byId('hud-item-name'),
      itemHint: this._byId('hud-item-hint'),
      coins: this._byId('hud-coins'),
      combo: this._byId('hud-combo'),
      scoreboard: this._byId('hud-scoreboard'),
      countdown: this._byId('hud-countdown'),
      countdownHint: this._byId('hud-countdown-hint'),
      wrongway: this._byId('hud-wrongway'),
      rearThreat: this._byId('hud-rear-threat'),
      toast: this._byId('hud-toast'),
      speedlines: this._byId('hud-speedlines'),
      splitDivider: this._byId('split-divider'),
      hudP2: this._byId('hud-p2'),
      p2Place: this._byId('hud-p2-place'),
      p2Lap: this._byId('hud-p2-lap'),
      p2Wrongway: this._byId('hud-p2-wrongway'),
      p2ItemSlot: this._byId('hud-p2-item-slot'),
      p2ItemIcon: this._byId('hud-p2-item-icon'),
      p2ItemName: this._byId('hud-p2-item-name'),
      p2ItemHint: this._byId('hud-p2-item-hint'),
      p2Coins: this._byId('hud-p2-coins'),
      p2DriftBadge: this._byId('hud-p2-drift-badge'),
      p2TachBox: this._byId('hud-p2-tach-box'),
      p2Speed: this._byId('hud-p2-speed'),
      p2Unit: this._byId('hud-p2-unit'),
      p2Gear: this._byId('hud-p2-gear'),
      p2NitroFill: this._byId('hud-p2-nitro-fill'),
      minimap: this._byId('minimap-canvas'),
      btnCam: this._byId('hud-btn-cam'),
      btnPause: this._byId('hud-btn-pause'),
      btnRecover: this._byId('hud-btn-recover'),
      btnFinishExplore: this._byId('hud-btn-finish-explore'),
      exploreBox: this._byId('hud-explore-box'),
      exploreZone: this._byId('hud-explore-zone'),
      exploreStats: this._byId('hud-explore-stats'),
      touchControls: this._byId('touch-controls'),
      touchLeft: this._byId('touch-left'),
      touchRight: this._byId('touch-right'),
      touchItem: this._byId('touch-item'),
      touchDrift: this._byId('touch-drift'),
      touchNitro: this._byId('touch-nitro'),
      touchBrake: this._byId('touch-brake'),
      touchGas: this._byId('touch-gas'),
    };
  }

  _setText(key, el, val) {
    if (!el) return;
    const str = val === undefined || val === null ? '' : String(val);
    if (this._cache[key] === str) return;
    this._cache[key] = str;
    el.textContent = str;
    this._domWriteCount++;
  }

  _setHidden(key, el, hidden) {
    if (!el) return;
    const next = Boolean(hidden);
    if (this._cache[key] === next) return;
    this._cache[key] = next;
    el.hidden = next;
    this._domWriteCount++;
  }

  _setAttr(key, el, attr, val) {
    if (!el) return;
    const str = String(val);
    if (this._cache[key] === str) return;
    this._cache[key] = str;
    if (typeof el.setAttribute === 'function') {
      el.setAttribute(attr, str);
    } else if (el.style && attr === 'stroke-dashoffset') {
      el.style.strokeDashoffset = str;
    }
    this._domWriteCount++;
  }

  _setClass(key, el, className, active) {
    if (!el || !el.classList) return;
    const next = Boolean(active);
    if (this._cache[key] === next) return;
    this._cache[key] = next;
    el.classList.toggle(className, next);
    this._domWriteCount++;
  }

  _bindButtons() {
    if (this._els.btnPause && typeof this._els.btnPause.addEventListener === 'function') {
      const fn = () => this._onPause?.();
      this._els.btnPause.addEventListener('click', fn);
      this._cleanups.push(() => this._els.btnPause.removeEventListener('click', fn));
    }
    if (this._els.btnCam && typeof this._els.btnCam.addEventListener === 'function') {
      const fn = () => this._onCameraToggle?.();
      this._els.btnCam.addEventListener('click', fn);
      this._cleanups.push(() => this._els.btnCam.removeEventListener('click', fn));
    }
    if (this._els.btnRecover && typeof this._els.btnRecover.addEventListener === 'function') {
      const fn = () => this._onRecover?.();
      this._els.btnRecover.addEventListener('click', fn);
      this._cleanups.push(() => this._els.btnRecover.removeEventListener('click', fn));
    }
    if (this._els.btnFinishExplore && typeof this._els.btnFinishExplore.addEventListener === 'function') {
      const fn = () => this._onFinishExplore?.();
      this._els.btnFinishExplore.addEventListener('click', fn);
      this._cleanups.push(() => this._els.btnFinishExplore.removeEventListener('click', fn));
    }
  }

  setTouchVisible(visible) {
    this._touchForced = visible === null ? null : Boolean(visible);
    if (this._els?.touchControls) {
      this._setHidden('touchHidden', this._els.touchControls, !this._shouldShowTouch() || Boolean(this._els.hud?.hidden));
    }
  }

  _shouldShowTouch() {
    if (this._touchForced !== null) return this._touchForced;
    if (this._shouldShowTouchFn) return Boolean(this._shouldShowTouchFn());
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return (
        window.matchMedia('(pointer: coarse)').matches ||
        window.matchMedia('(any-pointer: coarse)').matches
      );
    }
    return false;
  }

  /**
   * Read touch controls into a caller-supplied input object (zero-alloc).
   */
  getTouchInput(out) {
    if (!out) return out;
    const t = this.touchState;
    out.throttle = t.gas ? 1 : 0;
    out.brake = t.brake ? 1 : 0;
    out.steer = (t.right ? 1 : 0) - (t.left ? 1 : 0);
    out.drift = t.drift;
    out.nitro = t.nitro;
    out.itemHold = t.item;
    out.itemDown = t.item;
    out.itemPress = t.item && !this._prevTouchItem;
    this._prevTouchItem = t.item;
    return out;
  }

  getMinimapCanvas() {
    return this._els.minimap;
  }

  getDomWriteCount() {
    return this._domWriteCount;
  }

  show() {
    this._setHidden('hudHidden', this._els.hud, false);
    this._setHidden('touchHidden', this._els.touchControls, !this._shouldShowTouch());
  }

  hide() {
    this._setHidden('hudHidden', this._els.hud, true);
    this._setHidden('touchHidden', this._els.touchControls, true);
  }

  showToast(text, tone = 'info', durationSec = 2.4) {
    this._toastText = String(text || '');
    this._toastTone = tone;
    this._toastTimer = Math.max(0.2, Number(durationSec) || 2.4);
  }

  bindEvents(eventBus) {
    const unsubs = [
      eventBus.on(EVENT_TYPES.TOAST, (p) => this.showToast(p?.text || p?.message || '', p?.tone || 'info', p?.duration || 2.4)),
      eventBus.on(EVENT_TYPES.ACHIEVEMENT, (p) => this.showToast(`🏆 Unlocked: ${p?.name || p?.id || 'Milestone'}`, 'gold', 3.2)),
      eventBus.on(EVENT_TYPES.OVERTAKE, (p) => {
        if (p?.isPlayer && !p?.silent) {
          const prefix = p.vehicleId === 'player2' ? 'P2 ' : '';
          this.showToast(`⚡ ${prefix}Overtake! ${formatRank(p.newRank)}`, 'info', 1.4);
        }
      }),
    ];
    if (this._handleKoToast) {
      unsubs.push(
        eventBus.on(EVENT_TYPES.KO, (p) => {
          if (p?.attackerIsPlayer) this.showToast(`💥 KO! ${p?.victimName || 'Rival'}`, 'gold', 2.0);
        })
      );
    }
    this._cleanups.push(...unsubs);
    return () => unsubs.forEach((u) => u());
  }

  /**
   * Dirty-checked HUD update. Safe in headless Node tests.
   * @param {object} state
   */
  update(state = {}) {
    const els = this._els;
    const dt = Number(state.dt) || 1 / 60;

    if (state.visible !== undefined) {
      this._setHidden('hudHidden', els.hud, !state.visible);
    }
    this._setHidden('touchHidden', els.touchControls, state.visible === false || !this._shouldShowTouch());

    // Mode, Place, Lap, Timer, Delta
    this._setText('modeLabel', els.modeLabel, state.modeLabel || 'GRAND PRIX');
    this._setText('place', els.place, formatRank(state.rank ?? 1));

    const lapStr = state.lapLabel || `LAP ${state.lap ?? 1} / ${state.totalLaps ?? 3}`;
    this._setText('lap', els.lap, lapStr);
    this._setText('timer', els.timer, formatTime(state.elapsedSec ?? 0));

    const deltaStr = formatDelta(state.splitDeltaSec);
    this._setText('delta', els.delta, deltaStr);
    this._setClass('deltaBehind', els.delta, 'behind', (state.splitDeltaSec ?? 0) > 0);

    // Speed, Unit, Gear & Redline Tachometer
    const useMph = state.speedUnit === 'mph';
    const rawSpeed = Math.max(0, Number(state.speedKmh) || 0);
    const displaySpeed = Math.round(useMph ? kmhToMph(rawSpeed) : rawSpeed);
    const isReverse = state.gear === 0 || state.gear === 'R';
    const gearNum = isReverse ? 0 : clamp(Math.round(state.gear ?? 1), 1, 6);
    const gearText = isReverse ? 'R' : `G${gearNum}`;
    this._setText('speed', els.speed, displaySpeed);
    this._setText('speedUnit', els.speedUnit, useMph ? 'MPH' : 'KM/H');
    this._setText('gear', els.gear, gearText);

    const isRedline = gearNum >= 6 || rawSpeed >= 205;
    const isWarm = !isRedline && (gearNum >= 4 || rawSpeed >= 145);
    const tachStroke = isRedline ? '#ef4444' : isWarm ? '#fbbf24' : '#38bdf8';
    this._setAttr('nitroStroke', els.nitroArc, 'stroke', tachStroke);
    this._setClass('tachWarm', els.tachWrap, 'is-warm', isWarm);
    this._setClass('tachRedline', els.tachWrap, 'is-redline', isRedline);

    // Nitro & Drift Arcs + Drift Tier Badge
    const nitroOffset = computeArcDashOffset(state.nitroRatio ?? state.nitro ?? 1, NITRO_ARC_LEN);
    this._setAttr('nitroOffset', els.nitroArc, 'stroke-dashoffset', nitroOffset);

    const driftRatio = state.driftRatio ?? (state.driftActive ? clamp((state.driftTime || 0) / 1.8, 0, 1) : 0);
    const driftOffset = computeArcDashOffset(driftRatio, DRIFT_ARC_LEN);
    this._setAttr('driftOffset', els.driftArc, 'stroke-dashoffset', driftOffset);

    const tier = state.driftTier ?? DRIFT_TIERS.NONE;
    const driftColor = tier >= DRIFT_TIERS.MAGENTA
      ? '#e879f9'
      : tier === DRIFT_TIERS.ORANGE
        ? '#f59e0b'
        : '#38bdf8';
    this._setAttr('driftStroke', els.driftArc, 'stroke', driftColor);
    this._updateDriftBadge('p1Drift', els.driftBadge, tier);

    // Item Slot (shows live 1.1s roulette roll, held item, and multi-charge count)
    const isRolling = Boolean(state.rouletteActive && state.rouletteDisplayItem);
    const activeItemId = isRolling ? state.rouletteDisplayItem : (state.heldItem || null);
    const baseItemMeta = activeItemId
      ? (ITEM_HUD_META[activeItemId] || state.heldItemMeta || { icon: '🎁', name: String(activeItemId), hint: 'Press E to use' })
      : (state.heldItemMeta || null);
    const charges = !isRolling && activeItemId === ITEM_IDS.REINDEER_DASH ? (Number(state.heldItemCharges) || 0) : 0;
    const itemNameText = baseItemMeta
      ? (charges > 0 ? `${baseItemMeta.name} ×${charges}` : baseItemMeta.name)
      : 'NO ITEM';
    const itemHintText = isRolling
      ? 'Rolling item…'
      : (baseItemMeta ? baseItemMeta.hint : 'Hit Item Box');
    this._setClass('hasItem', els.itemSlot, 'has-item', Boolean(baseItemMeta) && !isRolling);
    this._setClass('itemRolling', els.itemSlot, 'is-rolling', isRolling);
    this._setText('itemIcon', els.itemIcon, baseItemMeta ? baseItemMeta.icon : '🎁');
    this._setText('itemName', els.itemName, itemNameText);
    this._setText('itemHint', els.itemHint, itemHintText);

    // Coins & Slipstream/Turbo/Combo Callout (in-match top-speed meter caps cleanly at 10/10)
    this._setText('coins', els.coins, clamp(Math.floor(Number(state.coins) || 0), 0, 10));
    const comboStr = state.comboText
      ? String(state.comboText)
      : (state.combo > 1 ? `x${state.combo} COMBO` : '');
    this._setText('combo', els.combo, comboStr);
    this._setClass('comboActive', els.combo, 'is-active', Boolean(comboStr));
    this._setClass('comboSlip', els.combo, 'is-slipstream', comboStr === 'SLIPSTREAM');
    this._setClass('comboTurbo', els.combo, 'is-turbo', comboStr === 'TURBO');

    // Alerts: Countdown (with Rocket Start hint), Wrong Way, Rear Threat, Toast
    const cd = state.countdownText;
    this._setHidden('countdownHidden', els.countdown, !cd);
    if (cd) {
      this._setText('countdown', els.countdown, cd);
      this._setClass('countdownGo', els.countdown, 'is-go', cd === 'GO!' || cd === 'GO');
      this._setAttr('countdownStep', els.countdown, 'data-step', cd);
    }
    const showHint = cd === '3' || cd === '2' || cd === '1';
    this._setHidden('countdownHintHidden', els.countdownHint, !showHint);

    this._setHidden('wrongWay', els.wrongway, !state.wrongWay);
    const showEmpWarn = Boolean(state.empWarning);
    const showThreat = Boolean(state.rearThreat) || showEmpWarn;
    this._setHidden('rearThreat', els.rearThreat, !showThreat);
    if (showThreat) {
      this._setText('rearThreatText', els.rearThreat, showEmpWarn ? '⚡ EMP INCOMING!' : '⚠ REAR THREAT');
      this._setClass('rearThreatEmp', els.rearThreat, 'is-emp', showEmpWarn);
    }

    // Open World Explore Tracker & Exit button
    const explore = state.exploreProgress || null;
    this._setHidden('exploreBtnHidden', els.btnFinishExplore, !explore);
    this._setHidden('exploreBoxHidden', els.exploreBox, !explore);
    if (explore) {
      this._setText('exploreZone', els.exploreZone, explore.currentZoneName ? `📍 ${explore.currentZoneName}` : '🧭 North Pole Valley');
      this._setText(
        'exploreStats',
        els.exploreStats,
        `🎁 ${explore.presentsCollected}/${explore.presentsTotal} · 📍 ${explore.landmarksDiscovered}/${explore.landmarksTotal} · 🌀 ${explore.ringsCleared}/${explore.ringsTotal}`
      );
    }

    // Split-screen & AAA speedlines
    const splitActive = Boolean(state.splitScreen);
    this._setClass('splitActive', els.hud, 'split-active', splitActive);
    this._setHidden('splitDividerHidden', els.splitDivider, !splitActive);
    this._setHidden('hudP2Hidden', els.hudP2, !splitActive);

    const boostOpacity = clamp(Number(state.speedlineIntensity) || 0, 0, 1);
    this._setHidden('speedlinesHidden', els.speedlines, boostOpacity <= 0.02);
    if (els.speedlines && this._cache.speedlineOp !== boostOpacity.toFixed(2)) {
      this._cache.speedlineOp = boostOpacity.toFixed(2);
      els.speedlines.style.opacity = this._cache.speedlineOp;
      this._domWriteCount++;
    }

    if (splitActive && state.p2) {
      this.updatePlayer2(state.p2, state.speedUnit);
    }

    if (this._toastTimer > 0) {
      this._toastTimer = Math.max(0, this._toastTimer - dt);
      this._setHidden('toastHidden', els.toast, false);
      this._setText('toastText', els.toast, this._toastText);
      this._setClass('toastTone', els.toast, 'gold', this._toastTone === 'gold');
      this._setClass('toastRocket', els.toast, 'rocket', this._toastText.includes('ROCKET'));
      this._setClass('toastSlip', els.toast, 'slipstream', this._toastText.includes('SLIPSTREAM'));
    } else {
      this._setHidden('toastHidden', els.toast, true);
    }

    // Scoreboard (dirty-checked by serialized key)
    const board = state.scoreboard;
    if (!board || board.length === 0) {
      this._setHidden('scoreboardHidden', els.scoreboard, true);
    } else {
      this._setHidden('scoreboardHidden', els.scoreboard, false);
      let key = '';
      for (let i = 0; i < board.length; i++) {
        const r = board[i];
        const disp = r.scoreText ?? r.score ?? '';
        key += `${r.rank ?? i + 1}:${r.name}:${disp}:${r.isPlayer ? 1 : 0}|`;
      }
      if (this._cache.scoreboardKey !== key && els.scoreboard) {
        this._cache.scoreboardKey = key;
        let html = '';
        for (let i = 0; i < board.length; i++) {
          const r = board[i];
          const disp = r.scoreText ?? r.score ?? '';
          const cls = r.isPlayer ? 'score-row is-player' : 'score-row';
          html += `<div class="${cls}"><span>${formatRank(r.rank ?? i + 1)} ${r.name}</span><b>${disp}</b></div>`;
        }
        els.scoreboard.innerHTML = html;
        this._domWriteCount++;
      }
    }
  }

  _updateDriftBadge(prefix, badgeEl, tier) {
    if (!badgeEl) return;
    const t = Number(tier) || DRIFT_TIERS.NONE;
    const show = t >= DRIFT_TIERS.BLUE;
    this._setHidden(`${prefix}Hidden`, badgeEl, !show);
    if (!show) return;
    const label = t >= DRIFT_TIERS.MAGENTA
      ? 'MAGENTA ULTRA'
      : t === DRIFT_TIERS.ORANGE
        ? 'ORANGE SUPER'
        : 'BLUE TURBO';
    this._setText(`${prefix}Text`, badgeEl, label);
    this._setClass(`${prefix}Blue`, badgeEl, 'tier-blue', t === DRIFT_TIERS.BLUE);
    this._setClass(`${prefix}Orange`, badgeEl, 'tier-orange', t === DRIFT_TIERS.ORANGE);
    this._setClass(`${prefix}Magenta`, badgeEl, 'tier-magenta', t >= DRIFT_TIERS.MAGENTA);
  }

  updatePlayer2(p2 = {}, speedUnit = 'kmh') {
    const els = this._els;
    this._setText('p2Place', els.p2Place, formatRank(p2.rank ?? 2));
    this._setText('p2Lap', els.p2Lap, p2.lapLabel || `LAP ${p2.lap ?? 1} / ${p2.totalLaps ?? 3}`);
    this._setHidden('p2Wrongway', els.p2Wrongway, !p2.wrongWay);

    const useMph = speedUnit === 'mph';
    const rawSpeed = Math.max(0, Number(p2.speedKmh) || 0);
    const displaySpeed = Math.round(useMph ? kmhToMph(rawSpeed) : rawSpeed);
    const p2Reverse = p2.gear === 0 || p2.gear === 'R';
    const p2GearNum = p2Reverse ? 0 : clamp(Math.round(p2.gear ?? 1), 1, 6);
    const p2GearText = p2Reverse ? 'R' : `G${p2GearNum}`;
    this._setText('p2Speed', els.p2Speed, displaySpeed);
    this._setText('p2Unit', els.p2Unit, useMph ? 'MPH' : 'KM/H');
    this._setText('p2Gear', els.p2Gear, p2GearText);

    const p2Redline = p2GearNum >= 6 || rawSpeed >= 205;
    const p2Warm = !p2Redline && (p2GearNum >= 4 || rawSpeed >= 145);
    this._setClass('p2TachWarm', els.p2TachBox, 'is-warm', p2Warm);
    this._setClass('p2TachRedline', els.p2TachBox, 'is-redline', p2Redline);

    const nitroPct = `${Math.round(clamp(p2.nitroRatio ?? p2.nitro ?? 1, 0, 1) * 100)}%`;
    if (els.p2NitroFill && this._cache.p2NitroPct !== nitroPct) {
      this._cache.p2NitroPct = nitroPct;
      els.p2NitroFill.style.width = nitroPct;
      this._domWriteCount++;
    }

    const isP2Rolling = Boolean(p2.rouletteActive && p2.rouletteDisplayItem);
    const itemId = isP2Rolling ? p2.rouletteDisplayItem : (p2.heldItem || null);
    const itemMeta = itemId ? (ITEM_HUD_META[itemId] || { icon: '🎁', name: String(itemId), hint: 'Press . to use' }) : null;
    const p2Charges = !isP2Rolling && itemId === ITEM_IDS.REINDEER_DASH ? (Number(p2.heldItemCharges) || 0) : 0;
    const p2ItemName = itemMeta ? (p2Charges > 0 ? `${itemMeta.name} ×${p2Charges}` : itemMeta.name) : 'NO ITEM';
    this._setClass('p2HasItem', els.p2ItemSlot, 'has-item', Boolean(itemMeta) && !isP2Rolling);
    this._setClass('p2ItemRolling', els.p2ItemSlot, 'is-rolling', isP2Rolling);
    this._setText('p2ItemIcon', els.p2ItemIcon, itemMeta ? itemMeta.icon : '🎁');
    this._setText('p2ItemName', els.p2ItemName, p2ItemName);
    this._setText('p2ItemHint', els.p2ItemHint, isP2Rolling ? 'Rolling…' : (itemMeta ? 'Period (.) Use' : 'Hit Item Box'));

    this._setText('p2Coins', els.p2Coins, clamp(Math.floor(Number(p2.coins) || 0), 0, 10));
    this._updateDriftBadge('p2Drift', els.p2DriftBadge, p2.driftTier ?? DRIFT_TIERS.NONE);
  }

  dispose() {
    this._toastTimer = 0;
    this._prevTouchItem = false;
    for (const k of Object.keys(this.touchState)) this.touchState[k] = false;
    this._cleanups.forEach((fn) => fn());
    this._cleanups.length = 0;
  }
}
