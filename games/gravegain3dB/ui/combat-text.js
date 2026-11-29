(function () {
    'use strict';

    // Hoisted scratch state (no per-spawn allocation) + cached container
    // rect: getBoundingClientRect() forces layout, so it is refreshed at most
    // every 500ms or on resize/scroll instead of once per damage number.
    const _scratch = (typeof THREE !== 'undefined' && THREE.Vector3)
        ? new THREE.Vector3()
        : null;
    let _lastRect = null;
    let _lastRectAt = 0;

    function _measureRect(container) {
        const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
        if (!_lastRect || now - _lastRectAt > 500) {
            try { _lastRect = container.getBoundingClientRect(); } catch (_) { return null; }
            _lastRectAt = now;
        }
        return _lastRect;
    }

    if (typeof window !== 'undefined') {
        try {
            window.addEventListener('resize', () => { _lastRect = null; }, { passive: true });
            window.addEventListener('scroll', () => { _lastRect = null; }, true);
        } catch (_) {}
    }

    class CombatTextManager {
        constructor(container, camera) {
            this.container = container;
            this.camera = camera;
            this._lastSpawnAt = 0;
            this._dmgSetting = null;
            this.banner = null;
        }
        // Damage numbers are throttled: at most one spawn per 30ms and at
        // most 40 live nodes, so AoE bursts can't flood the DOM.
        static MAX_LIVE = 40;
        static MIN_INTERVAL_MS = 30;
        spawnText(worldX, worldY, worldZ, text, type = 'damage', isDamageNumber = false) {
            if (!this.container || !this.camera || !_scratch) return;
            const isDmg = isDamageNumber || type === 'damage' || type === 'player-dmg';
            if (isDmg) {
                if (!this._dmgSetting) {
                    try { this._dmgSetting = document.getElementById('settingsDamageNumbers'); } catch (_) {}
                }
                if (this._dmgSetting && this._dmgSetting.checked === false) return;
                const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
                if (now - this._lastSpawnAt < CombatTextManager.MIN_INTERVAL_MS) return;
                this._lastSpawnAt = now;
                if (this.container.childElementCount >= CombatTextManager.MAX_LIVE) {
                    try { this.container.removeChild(this.container.firstChild); } catch (_) { return; }
                }
            }
            _scratch.set(worldX, worldY + 14, worldZ).project(this.camera);
            if (_scratch.z > 1) return;
            const rect = _measureRect(this.container);
            if (!rect) return;
            const element = document.createElement('div');
            element.className = `combat-text ${type}`;
            element.style.left = `${(_scratch.x * 0.5 + 0.5) * rect.width}px`;
            element.style.top = `${(-_scratch.y * 0.5 + 0.5) * rect.height}px`;
            element.textContent = text;
            this.container.appendChild(element);
            setTimeout(() => element.remove(), 850);
        }
        showBanner(text, duration = 2500) {
            if (!this.banner) {
                try { this.banner = document.getElementById('hudNotification'); } catch (_) {}
            }
            const banner = this.banner || document.getElementById('hudNotification');
            if (!banner) return;
            const resolvedText = (text && typeof text === 'object')
                ? (text.text || text.message || text.title || '')
                : String(text ?? '');
            if (!resolvedText) return;
            if (banner.textContent !== resolvedText) banner.textContent = resolvedText;
            banner.classList.remove('hidden');
            clearTimeout(this.bannerTimer);
            this.bannerTimer = setTimeout(() => banner.classList.add('hidden'), duration);
        }
    }

    window.GraveGainCombatTextManager = CombatTextManager;
})();
