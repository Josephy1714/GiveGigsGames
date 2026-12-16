// Career Director — clear station → space → missions → wealth → empire progression
// One contextual objective and career unlock guidance.

const CAREER_STORAGE_DEFAULT = {
  hasUndocked: false,
  hasAcceptedContract: false,
  hasCompletedContract: false,
  hasBoughtUpgrade: false,
  hasBoughtShip: false,
  hasSurveyedWorld: false,
  unlocked: {
    squadron: false,
    luxury: false,
    empire: false,
    formations: false
  },
  celebrated: {}
};

export const CAREER_PHASES = [
  {
    id: 'station',
    index: 0,
    title: 'Station',
    label: 'Start at the Station',
    blurb: 'Dock, get a job, undock.'
  },
  {
    id: 'space',
    index: 1,
    title: 'Space',
    label: 'Fly into Space',
    blurb: 'Steer, boost, and explore.'
  },
  {
    id: 'missions',
    index: 2,
    title: 'Missions',
    label: 'Do Missions',
    blurb: 'Contracts pay credits.'
  },
  {
    id: 'wealth',
    index: 3,
    title: 'Wealth',
    label: 'Get Rich',
    blurb: 'Upgrade your ship.'
  },
  {
    id: 'empire',
    index: 4,
    title: 'Empire',
    label: 'Build an Empire',
    blurb: 'Unlock meta systems.'
  }
];

export class CareerDirector {
  constructor(core, savedCareer = null) {
    this.core = core;
    this.state = this.normalize(savedCareer);
    this.pulse = 0;
    this.root = null;
    this.lastObjective = null;
    this.buildUI();
  }

  normalize(raw) {
    const base = JSON.parse(JSON.stringify(CAREER_STORAGE_DEFAULT));
    if (!raw || typeof raw !== 'object') return base;
    return {
      ...base,
      ...raw,
      unlocked: { ...base.unlocked, ...(raw.unlocked || {}) },
      celebrated: { ...base.celebrated, ...(raw.celebrated || {}) }
    };
  }

  toJSON() {
    return {
      hasUndocked: this.state.hasUndocked,
      hasAcceptedContract: this.state.hasAcceptedContract,
      hasCompletedContract: this.state.hasCompletedContract,
      hasBoughtUpgrade: this.state.hasBoughtUpgrade,
      hasBoughtShip: this.state.hasBoughtShip,
      hasSurveyedWorld: this.state.hasSurveyedWorld,
      unlocked: { ...this.state.unlocked },
      celebrated: { ...this.state.celebrated }
    };
  }

  isUnlocked(id) {
    if (id === 'contracts' || id === 'services' || id === 'basics') return true;
    if (id === 'squadron' || id === 'formations') return this.state.unlocked.squadron || this.state.unlocked.formations;
    if (id === 'luxury') return this.state.unlocked.luxury;
    if (id === 'empire') return this.state.unlocked.empire;
    return Boolean(this.state.unlocked[id]);
  }

  shouldStartDocked() {
    if (this.core?.isEmbedMode?.()) return false;
    return !this.state.hasUndocked;
  }

  getPhase() {
    const credits = Math.floor(this.core?.credits || 0);
    const contracts = Number(this.core?.pilotLife?.completedContracts || 0);
    const ownedShips = this.core?.ownedShips?.length || 1;
    const upgradeLevels = Object.values(this.core?.upgrades || {}).reduce((n, v) => n + Number(v || 0), 0);
    const assets = this.core?.pilotLife?.assets?.length || 0;
    const hasCity = Object.values(this.core?.planetProgress || {}).some(p => p?.city || p?.planetOwned);

    if ((credits >= 2_000_000 || assets > 0 || hasCity) && this.state.hasCompletedContract) {
      return CAREER_PHASES[4];
    }
    if (
      this.state.hasCompletedContract &&
      (this.state.hasBoughtUpgrade || this.state.hasBoughtShip || upgradeLevels > 0 || ownedShips > 1 || credits >= 8500)
    ) {
      return CAREER_PHASES[3];
    }
    if (this.state.hasAcceptedContract || this.state.hasCompletedContract || contracts > 0) {
      return CAREER_PHASES[2];
    }
    if (this.state.hasUndocked) {
      return CAREER_PHASES[1];
    }
    return CAREER_PHASES[0];
  }

  getObjective() {
    const phase = this.getPhase();
    const docked = Boolean(this.core?.dockedStation);
    const job = this.core?.contracts?.activeContracts?.[0];
    const credits = Math.floor(this.core?.credits || 0);

    if (docked && job) {
      return {
        key: 'undock',
        phase,
        title: 'Ready to undock',
        detail: `Your mission is ${job.title}. Select Undock to start flying.`,
        cta: 'Undock',
        action: 'undock'
      };
    }

    if (job) {
      const progress = `${job.progress || 0}/${job.targetCount}`;
      return {
        key: `mission-${job.id}`,
        phase,
        title: job.title,
        detail: `${job.desc} · ${progress}`,
        cta: null,
        action: null
      };
    }

    if (docked && !this.state.hasCompletedContract) {
      return {
        key: 'accept-contract',
        phase,
        title: 'Pick a mission',
        detail: 'Open the Contracts tab and accept a mission to earn credits.',
        cta: 'Contracts',
        action: 'contracts'
      };
    }

    if (phase.id === 'station' || phase.id === 'space' || phase.id === 'missions') {
      return {
        key: 'find-contract',
        phase,
        title: docked ? 'Pick another mission' : 'Find a station for your next mission',
        detail: docked
          ? 'Open Contracts and choose a job.'
          : 'Open the Star Map and select a station to travel there.',
        cta: docked ? 'Contracts' : 'Star Map',
        action: docked ? 'contracts' : 'map'
      };
    }

    if (phase.id === 'wealth') {
      if (!this.state.hasBoughtUpgrade && !this.state.hasBoughtShip) {
        return {
          key: 'buy-upgrade',
          phase,
          title: credits >= 1500 ? 'Buy your first upgrade' : 'Earn ~1,500 CR',
          detail: credits >= 1500
            ? 'Dock → Shipyard. Impulse Thrusters or a new ship unlock power.'
            : 'Mine glowing asteroids (F → Mining) or finish contracts.',
          cta: docked ? 'Shipyard' : 'Star Map',
          action: docked ? 'shipyard' : 'map'
        };
      }
      return {
        key: 'grow-fleet',
        phase,
        title: 'Grow your fortune',
        detail: 'Bigger ships, upgrades, and ore sales stack credits fast.',
        cta: docked ? 'Shipyard' : null,
        action: docked ? 'shipyard' : null
      };
    }

    // empire
    if (!this.state.unlocked.luxury && credits < 2_000_000) {
      return {
        key: 'empire-path',
        phase,
        title: 'Unlock luxury & empire systems',
        detail: 'Hit 2M CR for luxury holdings · 250k to charter cities on planets.',
        cta: 'Pilot Life',
        action: 'life'
      };
    }
    return {
      key: 'empire-rule',
      phase,
      title: 'Rule the system',
      detail: 'Buy luxury assets, charter cities, claim planetary sovereignty.',
      cta: 'Pilot Life',
      action: 'life'
    };
  }

  evaluateUnlocks() {
    const credits = Math.floor(this.core?.credits || 0);
    const contracts = Number(this.core?.pilotLife?.completedContracts || 0);
    const newly = [];

    if (!this.state.unlocked.squadron && (contracts >= 1 || credits >= 5000 || this.state.hasCompletedContract)) {
      this.state.unlocked.squadron = true;
      this.state.unlocked.formations = true;
      newly.push({
        id: 'squadron',
        title: 'Squadron Command unlocked',
        detail: 'Formations 1–4 and Orders F1–F4 are live.'
      });
    }

    if (!this.state.unlocked.luxury && credits >= 2_000_000) {
      this.state.unlocked.luxury = true;
      newly.push({
        id: 'luxury',
        title: 'Luxury Holdings unlocked',
        detail: 'Buy yachts, residences, and staff for passive income.'
      });
    }

    if (!this.state.unlocked.empire && (credits >= 250_000 || this.state.hasSurveyedWorld)) {
      this.state.unlocked.empire = true;
      newly.push({
        id: 'empire',
        title: 'Planetary Empire unlocked',
        detail: 'Land (L) to deploy outposts, charter cities, claim worlds.'
      });
    }

    for (const unlock of newly) {
      if (!this.state.celebrated[unlock.id]) {
        this.state.celebrated[unlock.id] = Date.now();
        this.celebrate(unlock);
      }
    }

    this.applyHudGates();
    return newly;
  }

  celebrate(unlock) {
    this.core?.soundSystem?.playSuccess?.();
    this.core?.tacticalHud?.showToast?.(`${unlock.title} — ${unlock.detail}`, 4.2);
    this.flashUnlockBanner(unlock);
  }

  flashUnlockBanner(unlock) {
    let banner = document.getElementById('career-unlock-banner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'career-unlock-banner';
      document.body.appendChild(banner);
    }
    banner.innerHTML = `<strong>${unlock.title}</strong><span>${unlock.detail}</span>`;
    banner.classList.add('is-visible');
    clearTimeout(this._unlockTimer);
    this._unlockTimer = setTimeout(() => banner.classList.remove('is-visible'), 4200);
  }

  mark(event, payload = {}) {
    switch (event) {
      case 'undock':
        this.state.hasUndocked = true;
        break;
      case 'accept-contract':
        this.state.hasAcceptedContract = true;
        break;
      case 'complete-contract':
        this.state.hasCompletedContract = true;
        this.state.hasAcceptedContract = true;
        break;
      case 'buy-upgrade':
        this.state.hasBoughtUpgrade = true;
        break;
      case 'buy-ship':
        this.state.hasBoughtShip = true;
        break;
      case 'survey':
        this.state.hasSurveyedWorld = true;
        break;
      default:
        break;
    }
    this.evaluateUnlocks();
    this.refreshObjective(true);
    this.core?.savePilotRecord?.();
    if (payload.silent) return;
  }

  buildUI() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('career-director-styles')) {
      this.root = document.getElementById('career-rail');
      return;
    }

    const style = document.createElement('style');
    style.id = 'career-director-styles';
    style.textContent = `
      .is-embedded-sim #career-rail,
      .is-embedded-sim #career-unlock-banner,
      body.is-planet-surface #career-rail,
      body:has(#tutorial-hud-card.active) #career-rail,
      body:not(.has-launched) #career-rail,
      body.is-docked #career-rail { display: none !important; }

      #career-rail {
        position: fixed;
        top: 72px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 12;
        width: min(480px, calc(100vw - 32px));
        pointer-events: none;
        font-family: 'Rajdhani', 'Orbitron', system-ui, sans-serif;
      }
      #career-rail .career-glass {
        pointer-events: auto;
        display: grid;
        padding: 10px 14px;
        border-radius: 18px;
        background:
          linear-gradient(135deg, rgba(4, 14, 28, 0.72), rgba(8, 22, 40, 0.55)),
          radial-gradient(120% 180% at 0% 0%, rgba(56, 189, 248, 0.16), transparent 55%);
        border: 1px solid rgba(125, 211, 252, 0.28);
        box-shadow:
          0 18px 50px rgba(0, 0, 0, 0.45),
          inset 0 1px 0 rgba(255, 255, 255, 0.08);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
      }
      #career-rail .career-objective {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
      }
      #career-rail .career-copy {
        min-width: 0;
        flex: 1;
      }
      #career-rail .career-kicker {
        font-size: 10px;
        letter-spacing: 0.16em;
        text-transform: uppercase;
        color: #67e8f9;
        font-weight: 800;
        margin-bottom: 2px;
      }
      #career-rail .career-title {
        font-family: 'Orbitron', sans-serif;
        font-size: clamp(0.95rem, 2.2vw, 1.15rem);
        font-weight: 800;
        color: #f8fafc;
        letter-spacing: -0.02em;
        line-height: 1.15;
      }
      #career-rail .career-detail {
        margin-top: 3px;
        font-size: 12.5px;
        color: #cbd5e1;
        line-height: 1.35;
      }
      #career-rail .career-cta {
        border: 0;
        border-radius: 999px;
        padding: 10px 16px;
        background: linear-gradient(135deg, #fbbf24, #f59e0b);
        color: #1c1204;
        font: 800 12px 'Orbitron', sans-serif;
        letter-spacing: 0.04em;
        cursor: pointer;
        box-shadow: 0 0 24px rgba(251, 191, 36, 0.35);
        white-space: nowrap;
      }
      #career-rail .career-cta:hover {
        filter: brightness(1.08);
        transform: translateY(-1px);
      }
      #career-unlock-banner {
        position: fixed;
        top: 28%;
        left: 50%;
        transform: translate(-50%, -12px) scale(0.96);
        z-index: 70;
        min-width: min(420px, calc(100vw - 32px));
        padding: 18px 22px;
        border-radius: 16px;
        background: linear-gradient(145deg, rgba(8, 18, 36, 0.95), rgba(20, 12, 8, 0.92));
        border: 1px solid rgba(251, 191, 36, 0.55);
        box-shadow: 0 0 60px rgba(251, 191, 36, 0.25), 0 24px 80px rgba(0,0,0,0.65);
        color: #fff7ed;
        text-align: center;
        opacity: 0;
        pointer-events: none;
        transition: opacity .35s ease, transform .35s ease;
        font-family: 'Orbitron', sans-serif;
      }
      #career-unlock-banner.is-visible {
        opacity: 1;
        transform: translate(-50%, 0) scale(1);
      }
      #career-unlock-banner strong {
        display: block;
        font-size: 1.05rem;
        color: #fde68a;
        margin-bottom: 6px;
      }
      #career-unlock-banner span {
        display: block;
        font-family: 'Rajdhani', system-ui, sans-serif;
        font-size: 0.95rem;
        color: #e2e8f0;
        font-weight: 600;
      }

      body.career-hide-squadron .tac-controls-row:last-child {
        display: none !important;
      }
      body.career-hide-luxury #starship-luxury-assets {
        opacity: 0.45;
        filter: grayscale(0.35);
      }
      body.career-hide-luxury #starship-luxury-assets::before {
        content: 'Unlocks at 2,000,000 CR';
        display: block;
        color: #fde68a;
        font-size: 11px;
        font-weight: 800;
        margin-bottom: 6px;
        letter-spacing: 0.06em;
        text-transform: uppercase;
      }

      @media (max-width: 720px) {
        #career-rail { top: 118px; width: calc(100vw - 16px); }
        #career-rail .career-detail { font-size: 11.5px; }
        #career-rail .career-cta { width: 100%; }
      }
      @media (pointer: coarse), (max-width: 560px) {
        #career-rail { top: 62px; width: calc(100vw - 16px); }
        #career-rail .career-kicker { font-size: 10px; }
        #career-rail .career-title { font-size: 13px; }
      }
    `;
    document.head.appendChild(style);

    const root = document.createElement('div');
    root.id = 'career-rail';
    root.innerHTML = `
      <div class="career-glass">
        <div class="career-objective">
          <div class="career-copy">
            <div class="career-kicker" id="career-kicker">Next step</div>
            <div class="career-title" id="career-title" aria-live="polite">Loading…</div>
            <div class="career-detail" id="career-detail"></div>
          </div>
          <button type="button" class="career-cta" id="career-cta" hidden>Go</button>
        </div>
      </div>
    `;
    document.body.appendChild(root);
    this.root = root;

    root.querySelector('#career-cta')?.addEventListener('click', () => this.runCta());
  }

  runCta() {
    const obj = this.getObjective();
    const action = obj?.action;
    if (action === 'contracts') {
      if (this.core.dockedStation) {
        this.core.tacticalHud?.openStationModal(this.core.dockedStation, 'contracts');
      } else {
        this.core.tacticalHud?.openStarMap?.();
      }
    } else if (action === 'shipyard') {
      if (this.core.dockedStation) {
        this.core.tacticalHud?.openStationModal(this.core.dockedStation, 'shipyard');
      }
    } else if (action === 'undock') {
      this.core.undockFromStation?.();
    } else if (action === 'map') {
      this.core.tacticalHud?.openStarMap?.();
    } else if (action === 'life') {
      const panel = document.getElementById('starship-life-panel');
      if (panel) {
        panel.open = true;
        panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  }

  applyHudGates() {
    if (typeof document === 'undefined') return;
    document.body.classList.toggle('career-hide-squadron', !this.isUnlocked('squadron'));
    document.body.classList.toggle('career-hide-luxury', !this.isUnlocked('luxury'));
  }

  refreshObjective(force = false) {
    if (!this.root) return;
    const obj = this.getObjective();
    if (!obj) return;
    const last = this.lastObjective;
    this.lastObjective = obj;
    if (!force && last?.key === obj.key && last.detail === obj.detail && last.cta === obj.cta) return;

    const title = this.root.querySelector('#career-title');
    const detail = this.root.querySelector('#career-detail');
    const cta = this.root.querySelector('#career-cta');
    if (title && title.textContent !== obj.title) title.textContent = obj.title;
    if (detail) detail.textContent = obj.detail;
    if (cta) {
      if (obj.cta) {
        cta.hidden = false;
        cta.textContent = obj.cta;
      } else {
        cta.hidden = true;
      }
    }
  }

  update(dt = 0) {
    this.pulse += dt;
    if (this.pulse > 0.45) {
      this.pulse = 0;
      this.evaluateUnlocks();
      this.refreshObjective(false);
    }
  }

  destroy() {
    this.root?.remove();
    document.getElementById('career-unlock-banner')?.remove();
    document.getElementById('career-director-styles')?.remove();
    this.root = null;
  }
}
