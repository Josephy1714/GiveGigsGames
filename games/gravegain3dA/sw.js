/* GraveGain 3DA offline service worker: cache-first same-folder assets.
 * The full boot set is precached, so the game boots fully offline straight
 * after the v2 activate (no half-populated window where engine files 404).
 * Version the cache name when shipping breaking asset changes. */
const CACHE_PREFIX = 'gravegain3da-v';
const CACHE = CACHE_PREFIX + '49';
// Every same-folder asset index.html pulls for menu + run boot (scripts,
// styles, vendored rendering libraries + Havok, icons). Per-file resilient: one 404
// must never fail the whole precache.
const PRECACHE = [
    'index.html',
    'manifest.webmanifest',
    'game.json',
    'game.css',
    'aaa/css/10-film.css',
    'aaa/css/20-titlecard.css',
    'aaa/css/30-announcer-combo.css',
    'aaa/css/40-boss.css',
    'aaa/css/50-hud.css',
    'aaa/css/60-menu.css',
    'campaign/css/10-campaign.css',
    'vendor/three/three-r128.min.js',
    '../_shared/gravegain-babylon.bundle.js',
    'vendor/havok/HavokPhysics_umd.js',
    'vendor/havok/HavokPhysics.wasm',
    'engine/config.js',
    'engine/persistence.js',
    'engine/camera-controller.js',
    'engine/game-data.js',
    'engine/graphics-bridge.js',
    'engine/performance-manager.js',
    'engine/graphics-settings.js',
    'engine/game-runtime.js',
    'world/collision.js',
    'world/dungeon-generator.js',
    'world/squad-allies.js',
    'world/companion-voice.js',
    'world/fp-combat-feel.js',
    'world/devdoc-mechanics.js',
    'world/ggg-models.js',
    '../_shared/gravegain-kit.js',
    '../_shared/gravegain-enemies.js',
    '../_shared/gravegain-enemies-moonrock.js',
    '../_shared/gravegain-props.js',
    '../_shared/gravegain-races.js',
    '../_shared/gravegain-weapons.js',
    '../_shared/gravegain-mounts.js',
    '../_shared/gravegain-level-decor.js',
    '../_shared/gravegain-dungeon-spectacle.js',
    '../_shared/gravegain.css',
    '../_shared/game-select.js',
    '../html/gravegain_shared_missions.js',
    '../html/gravegain-enemy-voxels.js',
    '../html/giggles-help-draft.js',
    '../html/fourweird-graphics.js',
    '../html/game-meta.js',
    '../html/ui/flow.css',
    '../html/ui/flow-core.js',
    '../html/ui/choice-deck.js',
    '../html/ui/gravegain-setup.js',
    '../html/runtime-bridge.js',
    '../html/fourweird-workers.js',
    '../html/fourweird-music.js',
    'world/havok-bridge.js',
    'audio/sound-engine.js',
    'input/input-manager.js',
    'graphics/procedural-textures.js',
    'graphics/particle-system.js',
    'entities/projectile.js',
    'entities/weapon-factory.js',
    'entities/weapon-loot.js',
    'entities/inventory-food.js',
    'entities/player.js',
    'entities/enemy.js',
    'ui/hub-quarters.js',
    'ui/combat-text.js',
    'ui/bot-cursor.js',
    'mp-3d.js',
    'gg3da-content.js',
    'lore.js',
    'gg3da-mech-streak.js',
    'gg3da-ux.js',
    'aaa/00-aaa-boot.js',
    'aaa/10-fx-film.js',
    'aaa/20-fx-titlecard.js',
    'aaa/30-fx-announcer.js',
    'aaa/40-fx-boss.js',
    'aaa/50-hud-objectives.js',
    'aaa/60-hud-tutorial.js',
    'aaa/70-hud-runstats.js',
    'aaa/80-audio-director.js',
    'aaa/90-menu-upgrade.js',
    'campaign/00-campaign-boot.js',
    'campaign/m01.js',
    'campaign/m02.js',
    'campaign/m03.js',
    'campaign/m04.js',
    'campaign/m05.js',
    'campaign/m06.js',
    'campaign/m07.js',
    'campaign/m08.js',
    'campaign/m09.js',
    'campaign/m10.js',
    'campaign/10-campaign-director.js',
    'campaign/20-campaign-ui.js',
    'campaign/30-campaign-codex.js',
    'icons/apple-touch-icon.png',
    'icons/icon-192.png',
    'icons/icon-512.png',
    'icons/icon-maskable-512.png'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE).then((cache) =>
            Promise.all(
                PRECACHE.map((url) =>
                    cache.add(new Request(url, { cache: 'reload' })).catch(() => {})
                )
            )
        ).then(() => self.skipWaiting()).catch(() => {})
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys
                .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE)
                .map((key) => caches.delete(key))))
            .then(() => self.clients.claim())
            .catch(() => {})
    );
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;
    let url;
    try {
        url = new URL(req.url);
    } catch (_) {
        return;
    }
    if (url.origin !== self.location.origin) return;
    event.respondWith(
        caches.open(CACHE).then(cache => cache.match(req, { ignoreSearch: true })).then(
            (hit) =>
                hit ||
                fetch(req).then((res) => {
                    if (res && (res.ok || res.type === 'opaque')) {
                        const copy = res.clone();
                        caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
                    }
                    return res;
                })
        ).catch(() => {
            // Navigations fall back to the app shell; subresources fail
            // cleanly (never serve HTML as JS/CSS).
            if (req.mode === 'navigate' || req.destination === 'document') {
                return caches.open(CACHE).then(cache => cache.match('index.html', { ignoreSearch: true }));
            }
            return Response.error();
        })
    );
});
