/* Neon Void Runner AAA - 00 boot.
   Namespace, improvement registry, event bus, ready-queue, wrap helper,
   runtime attach (__nvrApi), gameDebug gate, and shared rAF ticker.
   Load FIRST before all other aaa/*.js modules. */
(function () {
    'use strict';

    if (window.NeonVoidAAA && window.NeonVoidAAA.__boot) return;

    const AAA = (window.NeonVoidAAA = {
        __boot: true,
        version: '1.0.0',
        _api: null,
        _readyQueue: [],
        _initHooks: [],
        _tickers: [],
        _events: Object.create(null),
        _loopStarted: false,
        _runtimeAttached: false,
        _cssLoaded: Object.create(null),
        improvements: [],

        state: {
            runStart: 0,
            runActive: false,
            assistMode: false,
            milestonesHit: Object.create(null),
            objectivesDone: 0
        },

        register(id, title) {
            try {
                const key = String(id || '');
                if (!key) return false;
                if (this.improvements.some((x) => x.id === key)) return false;
                this.improvements.push({ id: key, title: String(title || key) });
                return true;
            } catch (_) { return false; }
        },

        loadCss(href) {
            try {
                if (!href || this._cssLoaded[href]) return;
                this._cssLoaded[href] = true;
                const link = document.createElement('link');
                link.rel = 'stylesheet';
                link.href = href;
                link.setAttribute('data-nvr-aaa', '1');
                (document.head || document.documentElement).appendChild(link);
            } catch (_) { /* never fatal */ }
        },

        ready(fn) {
            if (typeof fn !== 'function') return;
            this._initHooks.push(fn);
            if (window.gameDebug) this._runInit(fn);
            else this._readyQueue.push(fn);
        },

        _runInit(fn) {
            try { fn(this._api); } catch (e) { console.warn('[NVR-AAA]', e); }
        },

        onTick(fn) { if (typeof fn === 'function') this._tickers.push(fn); },

        on(evt, fn) {
            if (typeof fn !== 'function') return;
            (this._events[evt] = this._events[evt] || []).push(fn);
        },

        emit(evt, data) {
            const list = this._events[evt];
            if (!list) return;
            for (const fn of list) {
                try { fn(data); } catch (e) { console.warn('[NVR-AAA]', e); }
            }
        },

        wrap(obj, method, wrapper) {
            if (!obj || typeof wrapper !== 'function') return false;
            const current = obj[method];
            if (typeof current !== 'function') return false;
            obj[method] = function (...args) {
                return wrapper.call(this, current.bind(this), ...args);
            };
            return true;
        },

        mk(id, cls, parent) {
            let el = document.getElementById(id);
            if (el) return el;
            el = document.createElement('div');
            el.id = id;
            if (cls) el.className = cls;
            const host = parent || AAA.container() || document.body;
            host.appendChild(el);
            return el;
        },

        container() {
            return document.querySelector('.TEMPLATE-4weird-game-frame') ||
                document.getElementById('canvasContainer') ||
                document.body;
        },

        api() { return this._api; },

        playSound(name, pitch) {
            try {
                const api = this._api;
                if (api && typeof api.playSound === 'function') {
                    api.playSound(name, pitch);
                    return true;
                }
            } catch (_) { /* garnish */ }
            return false;
        },

        attachRuntime(api) {
            if (!api || this._runtimeAttached) return false;
            this._runtimeAttached = true;
            this._api = api;
            this._patchRuntime(api);
            AAA.emit('runtime', api);
            if (window.gameDebug) this._startLoop();
            return true;
        }
    });

    AAA.register('boot-namespace', 'Neon Void AAA core namespace');
    AAA.register('boot-event-bus', 'Cross-module event bus (on / emit)');
    AAA.register('boot-ready-queue', 'Deferred init until runtime attaches');
    AAA.register('boot-ticker', 'Shared requestAnimationFrame ticker');
    AAA.register('boot-wrap-helper', 'Chain-safe method wrap helper');
    AAA.register('boot-improvement-registry', 'Polish feature registry');

    function normalizeApi(raw) {
        if (!raw || typeof raw !== 'object') return null;
        if (typeof raw.startGame === 'function' || typeof raw.getPlayer === 'function') return raw;
        return null;
    }

    function tryAttachFromWindow() {
        if (AAA._runtimeAttached) return true;
        const candidates = [window.__nvrApi, window.__nvr && window.__nvr.api, window.__nvr];
        for (const c of candidates) {
            const api = normalizeApi(c);
            if (api && AAA.attachRuntime(api)) return true;
        }
        return false;
    }

    function patchMethod(api, name, after) {
        if (!api || typeof api[name] !== 'function') return;
        AAA.wrap(api, name, (orig, ...args) => {
            const out = orig(...args);
            try { after(out, ...args); } catch (_) { /* garnish */ }
            return out;
        });
    }

    AAA._patchRuntime = function (api) {
        patchMethod(api, 'startGame', () => {
            AAA.state.runStart = Date.now();
            AAA.state.runActive = true;
            AAA.state.milestonesHit = Object.create(null);
            AAA.emit('runStart', { at: AAA.state.runStart });
        });
        patchMethod(api, 'restartGame', () => {
            AAA.state.runStart = Date.now();
            AAA.state.runActive = true;
            AAA.state.milestonesHit = Object.create(null);
            AAA.emit('runStart', { at: AAA.state.runStart });
        });
        patchMethod(api, 'gameOver', () => {
            AAA.state.runActive = false;
            AAA.emit('runEnd', { at: Date.now() });
        });
        patchMethod(api, 'pauseGame', () => { AAA.emit('pause', {}); });
        patchMethod(api, 'resumeGame', () => { AAA.emit('resume', {}); });

        if (typeof api.addTrickCallout === 'function') {
            AAA.wrap(api, 'addTrickCallout', (orig, label, bonus, color) => {
                const out = orig(label, bonus, color);
                AAA.emit('trick', { label, bonus, color });
                return out;
            });
        }
        if (typeof api.killEnemy === 'function') {
            AAA.wrap(api, 'killEnemy', (orig, ...args) => {
                const out = orig(...args);
                AAA.emit('kill', {});
                return out;
            });
        }
        if (typeof api.applyDamage === 'function') {
            AAA.wrap(api, 'applyDamage', (orig, ...args) => {
                const out = orig(...args);
                AAA.emit('hurt', {});
                return out;
            });
        }
        if (typeof api.collectPowerup === 'function') {
            AAA.wrap(api, 'collectPowerup', (orig, ...args) => {
                const out = orig(...args);
                AAA.emit('powerup', {});
                return out;
            });
        }

        // Optional window exports for late hooks.
        ['startGame', 'gameOver', 'pauseGame', 'resumeGame', 'restartGame'].forEach((name) => {
            if (typeof window[name] === 'function' && window[name] !== api[name]) {
                patchMethod({ [name]: window[name] }, name, () => { /* window-only */ });
            }
        });
    };

    AAA._drainReady = function () {
        const queue = this._readyQueue.splice(0);
        for (const fn of queue) this._runInit(fn);
    };

    AAA._startLoop = function () {
        if (this._loopStarted) return;
        this._loopStarted = true;
        let last = performance.now();
        const frame = (t) => {
            const dt = Math.min((t - last) / 1000, 0.1);
            last = t;
            const api = AAA._api;
            if (api) {
                for (const fn of AAA._tickers.slice()) {
                    try { fn(dt, api); } catch (e) { console.warn('[NVR-AAA] tick failed', e); }
                }
            }
            requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
    };

    function bootWhenDebugReady() {
        tryAttachFromWindow();
        const poll = setInterval(() => {
            tryAttachFromWindow();
        }, 50);

        let tries = 0;
        const debugWait = setInterval(() => {
            tries += 1;
            if (window.gameDebug) {
                clearInterval(debugWait);
                AAA._drainReady();
                AAA._startLoop();
            } else if (tries >= 400) {
                clearInterval(debugWait);
                console.warn('[NVR-AAA] gameDebug not found; AAA idle.');
            }
        }, 50);

        setTimeout(() => clearInterval(poll), 120000);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootWhenDebugReady);
    } else {
        bootWhenDebugReady();
    }
})();