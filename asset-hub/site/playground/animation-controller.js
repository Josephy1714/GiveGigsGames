import * as THREE from 'three';

const RULES = {
  idle: [/\\bidle\\b/i, /stand(ing)?/i, /breath/i],
  walk: [/\\bwalk(ing)?\\b/i, /locomotion.*walk/i],
  run: [/\\brun(ning)?\\b/i, /sprint/i, /jog/i],
  jump: [/\\bjump(ing)?\\b/i, /take.?off/i],
  crouch: [/crouch/i, /sneak/i, /\\bduck\\b/i],
  interact: [/interact/i, /use.?object/i, /open.?door/i, /pick.?up/i, /wave/i],
  attack: [/attack/i, /punch/i, /kick/i, /slash/i, /shoot/i, /combat/i],
  hit: [/hit.?reaction/i, /hurt/i, /damage/i, /stagger/i],
  death: [/death/i, /die\\b/i, /dying/i]
};

const ONE_SHOT = new Set(['jump', 'interact', 'attack', 'hit', 'death']);

function rankClip(name, patterns) {
  let score = 0;
  for (let i = 0; i < patterns.length; i++) {
    if (patterns[i].test(name)) score = Math.max(score, 100 - i * 8);
  }
  if (/mixamo/i.test(name)) score += 1;
  return score;
}

export class AnimationStateController {
  constructor(mixer, clips = [], onDiagnostic = () => {}) {
    this.mixer = mixer;
    this.clips = clips;
    this.onDiagnostic = onDiagnostic;
    this.actions = new Map();
    this.currentAction = null;
    this.currentState = 'idle';
    this.manual = false;
    this.mapping = {};
    this.missing = [];
    this.crossFade = 0.18;
    this._finished = event => {
      if (event.action !== this.currentAction || this.manual) return;
      if (ONE_SHOT.has(this.currentState) && this.currentState !== 'death') {
        this.playState('idle');
      }
    };
    mixer.addEventListener('finished', this._finished);
    this.rebuild();
  }

  rebuild() {
    this.mapping = {};
    this.missing = [];
    for (const state of Object.keys(RULES)) {
      const ranked = this.clips
        .map(clip => ({ clip, score: rankClip(clip.name || '', RULES[state]) }))
        .filter(item => item.score > 0)
        .sort((a, b) => b.score - a.score);
      if (ranked.length) {
        this.mapping[state] = ranked[0].clip;
        this.actions.set(ranked[0].clip, this.mixer.clipAction(ranked[0].clip));
      } else {
        this.missing.push(state);
      }
    }
    this.onDiagnostic(this.getDiagnostics());
  }

  playState(state, options = {}) {
    if (!RULES[state]) return false;
    this.manual = false;
    const clip = this.mapping[state];
    if (!clip) {
      this.currentState = state;
      this.onDiagnostic(this.getDiagnostics(state));
      return false;
    }
    return this._play(clip, state, {
      loop: options.loop ?? !ONE_SHOT.has(state),
      timeScale: options.timeScale ?? 1,
      fade: options.fade ?? this.crossFade
    });
  }

  playClip(clip, options = {}) {
    if (!clip) return false;
    this.manual = true;
    return this._play(clip, 'manual', {
      loop: options.loop ?? true,
      timeScale: options.timeScale ?? 1,
      fade: options.fade ?? this.crossFade
    });
  }

  _play(clip, state, options) {
    const next = this.actions.get(clip) || this.mixer.clipAction(clip);
    this.actions.set(clip, next);
    if (this.currentAction === next && !next.paused) {
      next.timeScale = options.timeScale;
      this.currentState = state;
      return true;
    }
    if (this.currentAction) this.currentAction.fadeOut(options.fade);
    next.reset();
    next.enabled = true;
    next.paused = false;
    next.setLoop(options.loop ? THREE.LoopRepeat : THREE.LoopOnce, options.loop ? Infinity : 1);
    next.clampWhenFinished = !options.loop;
    next.timeScale = options.timeScale;
    next.fadeIn(options.fade).play();
    this.currentAction = next;
    this.currentState = state;
    this.onDiagnostic(this.getDiagnostics());
    return true;
  }

  pause() {
    if (this.currentAction) this.currentAction.paused = true;
  }

  resume() {
    if (this.currentAction) this.currentAction.paused = false;
  }

  setSpeed(speed) {
    if (this.currentAction) this.currentAction.timeScale = speed;
  }

  getDiagnostics(requestedState = this.currentState) {
    return {
      currentState: this.currentState,
      requestedState,
      availableStates: Object.keys(this.mapping),
      missingStates: [...this.missing],
      clipCount: this.clips.length,
      mappedClips: Object.fromEntries(Object.entries(this.mapping).map(([key, clip]) => [key, clip.name]))
    };
  }

  dispose() {
    this.mixer.removeEventListener('finished', this._finished);
    for (const action of this.actions.values()) action.stop();
    this.actions.clear();
  }
}
