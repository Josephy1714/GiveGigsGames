/* GraveGain2DA Native Babylon.js World Renderer
 * Renders all 32 brighter biome palettes, procedural DynamicTexture tiles,
 * thin-instanced floors/walls/secret walls/breachable walls/ramps/cover/debris,
 * interactive doors, hazards, catwalks, translucent roofs, zone props, stone-archway
 * exit portal, treasure caches, fog-of-war RawTexture, weather particles, shadows,
 * pooled dynamic flash lights, execution slashes, overkill bursts & melee trails.
 */
(function (root) {
    'use strict';
    var renderNs = (root.GraveGainRender = root.GraveGainRender || {});

    var BIOME_PALETTES = {
        cathedral: { floor: 0x3b455a, wall: 0x62708a, accent: 0xf0c954, fog: 0x1e2536, fogDensity: 0.0085, ambientSky: 0x7a8cb0, ambientGround: 0x2c3446, dirColor: 0xffedd5 },
        foundry: { floor: 0x3f2d24, wall: 0x694c3d, accent: 0xff7b29, fog: 0x231712, fogDensity: 0.009, ambientSky: 0x8f6b58, ambientGround: 0x312018, dirColor: 0xffc696 },
        glacier: { floor: 0x2b4257, wall: 0x4b7091, accent: 0x38bdf8, fog: 0x162736, fogDensity: 0.0075, ambientSky: 0x88b4db, ambientGround: 0x1e3245, dirColor: 0xe0f2fe },
        ruins: { floor: 0x3d424d, wall: 0x61697a, accent: 0xfbbf24, fog: 0x1b2029, fogDensity: 0.0082, ambientSky: 0x8c96ab, ambientGround: 0x282d38, dirColor: 0xfef3c7 },
        crypt: { floor: 0x323b4a, wall: 0x526078, accent: 0x2dd4bf, fog: 0x161d29, fogDensity: 0.0095, ambientSky: 0x697f9e, ambientGround: 0x222936, dirColor: 0xdbeafe },
        abyss: { floor: 0x302442, wall: 0x513e6e, accent: 0xc084fc, fog: 0x191124, fogDensity: 0.0095, ambientSky: 0x7c5ca6, ambientGround: 0x211730, dirColor: 0xf3e8ff },
        shadowlands: { floor: 0x2d2c3f, wall: 0x4c4a6b, accent: 0xa78bfa, fog: 0x161524, fogDensity: 0.009, ambientSky: 0x6f6c99, ambientGround: 0x1e1d2b, dirColor: 0xe0e7ff },
        obsidian: { floor: 0x2e2938, wall: 0x4d455e, accent: 0xf43f5e, fog: 0x17141f, fogDensity: 0.0085, ambientSky: 0x75668f, ambientGround: 0x211d29, dirColor: 0xffe4e6 },
        nexus: { floor: 0x263a4f, wall: 0x3e6285, accent: 0x22d3ee, fog: 0x13202e, fogDensity: 0.008, ambientSky: 0x6692bd, ambientGround: 0x1c2b3b, dirColor: 0xcffafe },
        astral: { floor: 0x2f2d52, wall: 0x4d4a85, accent: 0xe879f9, fog: 0x181730, fogDensity: 0.0082, ambientSky: 0x837ec4, ambientGround: 0x22203d, dirColor: 0xfaf5ff },
        bloodlands: { floor: 0x402127, wall: 0x6e3742, accent: 0xf87171, fog: 0x241014, fogDensity: 0.0092, ambientSky: 0x995360, ambientGround: 0x2e151a, dirColor: 0xfecaca },
        stronghold: { floor: 0x38414f, wall: 0x5c6a80, accent: 0x60a5fa, fog: 0x1b212b, fogDensity: 0.008, ambientSky: 0x8092ad, ambientGround: 0x272e3a, dirColor: 0xeff6ff },
        sanctum: { floor: 0x423a29, wall: 0x6e6043, accent: 0xfde047, fog: 0x221d14, fogDensity: 0.008, ambientSky: 0xa18f68, ambientGround: 0x2e281b, dirColor: 0xfef9c3 },
        mire: { floor: 0x283d30, wall: 0x436650, accent: 0x4ade80, fog: 0x142119, fogDensity: 0.0092, ambientSky: 0x628c72, ambientGround: 0x1b2b21, dirColor: 0xdcfce7 },
        desert: { floor: 0x4f4028, wall: 0x806841, accent: 0xf59e0b, fog: 0x292012, fogDensity: 0.0072, ambientSky: 0xb59665, ambientGround: 0x382c1a, dirColor: 0xfef3c7 },
        jungle: { floor: 0x243d2c, wall: 0x3b6649, accent: 0x34d399, fog: 0x112117, fogDensity: 0.0088, ambientSky: 0x5c8f6d, ambientGround: 0x182b1e, dirColor: 0xd1fae5 },
        glacier_pass: { floor: 0x2d4457, wall: 0x4d7391, accent: 0x7dd3fc, fog: 0x172736, fogDensity: 0.0078, ambientSky: 0x87b3d6, ambientGround: 0x1f3140, dirColor: 0xe0f2fe },
        frostlands: { floor: 0x324559, wall: 0x537191, accent: 0x93c5fd, fog: 0x1a2633, fogDensity: 0.0078, ambientSky: 0x8daacc, ambientGround: 0x233140, dirColor: 0xeff6ff },
        marsh: { floor: 0x2b3e33, wall: 0x476654, accent: 0x84cc16, fog: 0x16211b, fogDensity: 0.009, ambientSky: 0x6a8c78, ambientGround: 0x1d2b23, dirColor: 0xecfccb },
        badlands: { floor: 0x4d3426, wall: 0x7d563f, accent: 0xfb923c, fog: 0x291a12, fogDensity: 0.0075, ambientSky: 0xad7e63, ambientGround: 0x362319, dirColor: 0xffedd5 },
        ash_wastes: { floor: 0x3d3533, wall: 0x635754, accent: 0xf97316, fog: 0x211c1b, fogDensity: 0.0085, ambientSky: 0x8c7b77, ambientGround: 0x2b2524, dirColor: 0xfed7aa },
        vaults: { floor: 0x363d4d, wall: 0x59647d, accent: 0x38bdf8, fog: 0x1a1e29, fogDensity: 0.0085, ambientSky: 0x7c8aa8, ambientGround: 0x242936, dirColor: 0xe0f2fe },
        canyon: { floor: 0x523424, wall: 0x85553b, accent: 0xfbbf24, fog: 0x2b1a11, fogDensity: 0.0075, ambientSky: 0xb37c5f, ambientGround: 0x382217, dirColor: 0xfef3c7 },
        citadel: { floor: 0x39404f, wall: 0x5e6980, accent: 0x60a5fa, fog: 0x1b202b, fogDensity: 0.008, ambientSky: 0x8391ab, ambientGround: 0x262c38, dirColor: 0xdbeafe },
        forest: { floor: 0x263e2d, wall: 0x3f664b, accent: 0x22c55e, fog: 0x122117, fogDensity: 0.0085, ambientSky: 0x618c6e, ambientGround: 0x1a2b1f, dirColor: 0xdcfce7 },
        bog: { floor: 0x293b31, wall: 0x436150, accent: 0xa3e635, fog: 0x141f19, fogDensity: 0.0092, ambientSky: 0x638572, ambientGround: 0x1b2921, dirColor: 0xecfccb },
        magma: { floor: 0x47231d, wall: 0x783a30, accent: 0xff5a1f, fog: 0x26110e, fogDensity: 0.0088, ambientSky: 0xa6584b, ambientGround: 0x331712, dirColor: 0xffedd5 },
        depths: { floor: 0x223345, wall: 0x395470, accent: 0x2dd4bf, fog: 0x101a24, fogDensity: 0.0092, ambientSky: 0x597a9c, ambientGround: 0x172430, dirColor: 0xccfbf1 },
        spire: { floor: 0x3a324a, wall: 0x61537a, accent: 0xc084fc, fog: 0x1e1929, fogDensity: 0.0082, ambientSky: 0x8a79ab, ambientGround: 0x272133, dirColor: 0xf3e8ff },
        crater: { floor: 0x36353d, wall: 0x595763, accent: 0x38bdf8, fog: 0x1c1b21, fogDensity: 0.0082, ambientSky: 0x7f7d8c, ambientGround: 0x25242b, dirColor: 0xe0f2fe },
        clockwork: { floor: 0x423a2d, wall: 0x6e604b, accent: 0xf59e0b, fog: 0x221d16, fogDensity: 0.008, ambientSky: 0x9e8c70, ambientGround: 0x2e281f, dirColor: 0xfef3c7 },
        throne: { floor: 0x422836, wall: 0x6e435a, accent: 0xf472b6, fog: 0x24141d, fogDensity: 0.0085, ambientSky: 0x9e6785, ambientGround: 0x2e1a25, dirColor: 0xfce7f3 }
    };

    var SURFACE_TINTS = {
        stone: 0xe6eaf2,
        grate: 0xa3b3c9,
        brass: 0xe8c768,
        obsidian: 0x6c6582,
        muck: 0x5ca16c,
        ice: 0xa3d8f4
    };

    function hexColor3(B, h) {
        return new B.Color3(((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255);
    }

    function lerpColor3(c1, c2, t) {
        return new c1.constructor(
            c1.r + (c2.r - c1.r) * t,
            c1.g + (c2.g - c1.g) * t,
            c1.b + (c2.b - c1.b) * t
        );
    }

    function tintHex(B, h, lDelta) {
        var r = clamp01(((h >> 16) & 255) / 255 + lDelta);
        var g = clamp01(((h >> 8) & 255) / 255 + lDelta);
        var b = clamp01((h & 255) / 255 + lDelta);
        return new B.Color3(r, g, b);
    }

    function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }

    function createBiomeTexture(B, scene, biome) {
        var tex = new B.DynamicTexture('ggBiome_' + biome, { width: 256, height: 256 }, scene, true);
        var ctx = tex.getContext();
        ctx.fillStyle = '#c8cfd9';
        ctx.fillRect(0, 0, 256, 256);

        var seed = 17;
        for (var c = 0; c < biome.length; c++) seed = (seed * 31 + biome.charCodeAt(c)) % 9973;
        function rand() {
            seed = (seed * 16807) % 2147483647;
            return (seed - 1) / 2147483646;
        }

        for (var i = 0; i < 420; i++) {
            var x = rand() * 256;
            var y = rand() * 256;
            var s = 4 + rand() * 14;
            var v = Math.floor(170 + (rand() - 0.5) * 44);
            ctx.fillStyle = 'rgb(' + v + ',' + v + ',' + (v + 4) + ')';
            ctx.fillRect(x, y, s, s);
        }

        ctx.strokeStyle = 'rgba(20,24,34,0.45)';
        ctx.lineWidth = 3;
        for (var gx = 0; gx <= 256; gx += 64) {
            ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, 256); ctx.stroke();
        }
        for (var gy = 0; gy <= 256; gy += 64) {
            ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(256, gy); ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(4, 4, 248, 248);

        tex.update();
        tex.wrapU = B.Texture.WRAP_ADDRESSMODE;
        tex.wrapV = B.Texture.WRAP_ADDRESSMODE;
        tex.uScale = 1;
        tex.vScale = 1;
        return tex;
    }

    function createRampMesh(B, scene, name) {
        var mesh = new B.Mesh(name, scene);
        var w = 0.99, l = 1.0, h = 1.5;
        var positions = [
            -w, 0, -l,   w, 0, -l,   w, 0, l,   -w, 0, l,
            -w, 0, l,    w, 0, l,    w, h, -l,  -w, h, -l,
            -w, 0, -l,   w, 0, -l,   w, h, -l,  -w, h, -l,
            -w, 0, -l,  -w, 0, l,   -w, h, -l,
             w, 0, -l,   w, 0, l,    w, h, -l
        ];
        var indices = [
            0, 2, 1,  0, 3, 2,
            4, 5, 6,  4, 6, 7,
            8, 9, 10, 8, 10, 11,
            12, 13, 14,
            15, 17, 16
        ];
        var normals = [];
        B.VertexData.ComputeNormals(positions, indices, normals);
        var vd = new B.VertexData();
        vd.positions = positions;
        vd.indices = indices;
        vd.normals = normals;
        vd.applyToMesh(mesh);
        return mesh;
    }

    function makeThinPool(B, baseMesh, maxCount, withColor) {
        var matrices = new Float32Array(maxCount * 16);
        var colors = withColor ? new Float32Array(maxCount * 4) : null;
        if (colors) {
            for (var i = 0; i < maxCount; i++) {
                colors[i * 4] = 1;
                colors[i * 4 + 1] = 1;
                colors[i * 4 + 2] = 1;
                colors[i * 4 + 3] = 1;
            }
        }
        baseMesh.alwaysSelectAsActiveMesh = true;
        baseMesh.thinInstanceSetBuffer('matrix', matrices, 16, false);
        if (colors) baseMesh.thinInstanceSetBuffer('color', colors, 4, false);
        baseMesh.thinInstanceCount = 0;
        baseMesh.isVisible = false;
        return { mesh: baseMesh, matrices: matrices, colors: colors, maxCount: maxCount };
    }

    function writeMatrix(buf, idx, px, py, pz, rx, ry, rz, sx, sy, sz, B) {
        var q = B.Quaternion.RotationYawPitchRoll(ry || 0, rx || 0, rz || 0);
        var m = B.Matrix.Compose(new B.Vector3(sx, sy, sz), q, new B.Vector3(px, py, pz));
        m.copyToArray(buf, idx * 16);
    }

    function writeColor(buf, idx, c3, alpha) {
        if (!buf) return;
        var off = idx * 4;
        buf[off] = c3.r;
        buf[off + 1] = c3.g;
        buf[off + 2] = c3.b;
        buf[off + 3] = alpha !== undefined ? alpha : 1;
    }

    function commitPool(pool, count) {
        pool.mesh.thinInstanceCount = count;
        pool.mesh.isVisible = count > 0;
        if (count > 0) {
            pool.mesh.thinInstanceBufferUpdated('matrix');
            if (pool.colors) pool.mesh.thinInstanceBufferUpdated('color');
        }
    }

    var WorldRenderer = {
        create: function (opts) {
            opts = opts || {};
            var B = root.BABYLON;
            var scene = opts.scene || null;

            if (!B || !scene) {
                return {
                    buildWorld: function () {},
                    update: function () {},
                    spawnFlashLight: function () {},
                    spawnExecutionSlash: function () {},
                    spawnOverkillBurst: function () {},
                    spawnMeleeTrail: function () {},
                    syncDebris: function () {},
                    updateFogTexture: function () {},
                    getStats: function () { return { mode: 'noop', lights: 0 }; },
                    disposeWorld: function () {}
                };
            }

            var lightBudget = Math.max(4, Math.min(20, opts.maxPointLights || 12));
            var worldRoot = new B.TransformNode('ggWorldRoot', scene);
            var activeTerrain = null;
            var unsubMutation = null;

            var meshesToDispose = [];
            var matsToDispose = [];
            var texturesToDispose = [];
            var lightsToDispose = [];
            var shadowGen = null;

            var textureCache = Object.create(null);

            var floorPool = null;
            var wallPool = null;
            var secretWallPool = null;
            var secretSeamPool = null;
            var breachWallPool = null;
            var breachCrackPool = null;
            var rampPool = null;
            var barricadePool = null;
            var pillarPool = null;
            var cratePool = null;
            var craterPool = null;
            var scorchPool = null;
            var rubblePool = null;
            var casingPool = null;

            var secretWallMap = Object.create(null);
            var breachMap = Object.create(null);
            var coverMap = Object.create(null);
            var doorGroups = Object.create(null);
            var catwalkGroups = Object.create(null);
            var roofGroups = Object.create(null);
            var propMeshes = Object.create(null);
            var hazardVisuals = [];
            var treasureChestLids = Object.create(null);
            var treasureChestLights = Object.create(null);

            var hemiLight = null;
            var dirLight = null;
            var rimLight = null;
            var pointLightPool = [];
            var anchorLightsCount = 0;
            var transientFlashes = [];
            var combatFxList = [];
            var exitBeacon = null;

            var fogTex = null;
            var fogPlane = null;
            var fogBytes = new Uint8Array(0);

            var weatherPool = null;
            var weatherData = null;

            var interiorBlend = 0;
            var currentPalette = BIOME_PALETTES.cathedral;
            var animClock = 0;

            function trackMesh(m) { meshesToDispose.push(m); return m; }
            function trackMat(m) { matsToDispose.push(m); return m; }
            function trackTex(t) { texturesToDispose.push(t); return t; }
            function trackLight(l) { lightsToDispose.push(l); return l; }

            function disposeWorld() {
                if (unsubMutation) {
                    unsubMutation();
                    unsubMutation = null;
                }
                if (shadowGen) {
                    try { shadowGen.dispose(); } catch (_) {}
                    shadowGen = null;
                }
                for (var i = 0; i < lightsToDispose.length; i++) {
                    try { lightsToDispose[i].dispose(); } catch (_) {}
                }
                for (var j = 0; j < meshesToDispose.length; j++) {
                    try { meshesToDispose[j].dispose(); } catch (_) {}
                }
                for (var k = 0; k < matsToDispose.length; k++) {
                    try { matsToDispose[k].dispose(); } catch (_) {}
                }
                for (var t = 0; t < texturesToDispose.length; t++) {
                    try { texturesToDispose[t].dispose(); } catch (_) {}
                }
                var kids = worldRoot.getChildren();
                for (var c = kids.length - 1; c >= 0; c--) {
                    try { kids[c].dispose(); } catch (_) {}
                }
                lightsToDispose.length = 0;
                meshesToDispose.length = 0;
                matsToDispose.length = 0;
                texturesToDispose.length = 0;
                combatFxList.length = 0;
                secretWallMap = Object.create(null);
                breachMap = Object.create(null);
                coverMap = Object.create(null);
                doorGroups = Object.create(null);
                catwalkGroups = Object.create(null);
                roofGroups = Object.create(null);
                propMeshes = Object.create(null);
                hazardVisuals.length = 0;
                treasureChestLids = Object.create(null);
                treasureChestLights = Object.create(null);
                pointLightPool.length = 0;
                transientFlashes.length = 0;
                exitBeacon = null;
                weatherPool = null;
                weatherData = null;
                fogTex = null;
                fogPlane = null;
            }

            function getBiomeTex(biome) {
                if (!textureCache[biome]) {
                    textureCache[biome] = createBiomeTexture(B, scene, biome);
                }
                return textureCache[biome];
            }

            function setupLighting(terrain) {
                var pal = BIOME_PALETTES[terrain.biome] || BIOME_PALETTES.cathedral;
                currentPalette = pal;

                var fogCol = hexColor3(B, pal.fog);
                scene.clearColor = new B.Color4(fogCol.r, fogCol.g, fogCol.b, 1);
                scene.fogMode = B.Scene.FOGMODE_EXP2;
                scene.fogColor = fogCol;
                scene.fogDensity = pal.fogDensity;

                var white = new B.Color3(1, 1, 1);
                var sky = lerpColor3(hexColor3(B, pal.ambientSky), white, 0.55);
                var ground = lerpColor3(hexColor3(B, pal.ambientGround), white, 0.24);
                hemiLight = trackLight(new B.HemisphericLight('ggHemi', new B.Vector3(0, 1, 0), scene));
                hemiLight.diffuse = sky;
                hemiLight.groundColor = ground;
                hemiLight.intensity = 1.15;

                dirLight = trackLight(new B.DirectionalLight('ggSun', new B.Vector3(-0.62, -0.78, -0.52).normalize(), scene));
                dirLight.position = new B.Vector3(60, 38, 50);
                dirLight.diffuse = hexColor3(B, pal.dirColor);
                dirLight.intensity = 1.35;

                try {
                    shadowGen = new B.ShadowGenerator(1024, dirLight);
                    shadowGen.usePercentageCloserFiltering = true;
                    shadowGen.bias = 0.001;
                } catch (_) {
                    shadowGen = null;
                }

                rimLight = trackLight(new B.DirectionalLight('ggRim', new B.Vector3(0.45, -0.35, 0.55).normalize(), scene));
                rimLight.diffuse = hexColor3(B, 0x98baff);
                rimLight.intensity = 0.34;

                anchorLightsCount = Math.min(4, Math.floor(lightBudget / 2));
                for (var i = 0; i < lightBudget; i++) {
                    var pl = trackLight(new B.PointLight('ggPL_' + i, new B.Vector3(0, -50, 0), scene));
                    pl.diffuse = hexColor3(B, pal.accent);
                    pl.intensity = 0;
                    pl.range = 14;
                    pointLightPool.push(pl);
                }
            }

            function spawnFlashLight(pos, color, intensity, radius, duration) {
                if (!pointLightPool.length || !pos) return;
                var startIdx = anchorLightsCount;
                var chosen = -1;
                for (var i = startIdx; i < pointLightPool.length; i++) {
                    var busy = false;
                    for (var j = 0; j < transientFlashes.length; j++) {
                        if (transientFlashes[j].lightIdx === i) { busy = true; break; }
                    }
                    if (!busy) { chosen = i; break; }
                }
                if (chosen < 0) chosen = startIdx;
                var pl = pointLightPool[chosen];
                if (!pl) return;
                pl.diffuse = hexColor3(B, color !== undefined ? color : 0xfbbf24);
                pl.range = radius || 10;
                pl.position.set(pos.x, (pos.y || 0) + 1.2, pos.z);
                pl.intensity = intensity || 2.8;

                transientFlashes = transientFlashes.filter(function (f) { return f.lightIdx !== chosen; });
                transientFlashes.push({
                    lightIdx: chosen,
                    timer: duration || 0.14,
                    maxTimer: duration || 0.14,
                    baseIntensity: intensity || 2.8
                });
            }

            function spawnExecutionSlash(pos) {
                if (!pos) return;
                var mesh = trackMesh(B.MeshBuilder.CreateBox('ggExecSlash', { width: 1.4, height: 0.08, depth: 0.1 }, scene));
                mesh.parent = worldRoot;
                mesh.position.set(pos.x, (pos.y || 0) + 1.15, pos.z);
                mesh.rotation.y = (Math.random() - 0.5) * 1.4;
                var mat = trackMat(new B.StandardMaterial('ggExecSlashMat', scene));
                mat.disableLighting = true;
                mat.emissiveColor = hexColor3(B, 0xef4444);
                mat.alpha = 0.96;
                mesh.material = mat;
                combatFxList.push({ mesh: mesh, mat: mat, timer: 0.28, maxTimer: 0.28, kind: 'slash' });
            }

            function spawnOverkillBurst(pos, multiplier) {
                if (!pos) return;
                var ring = trackMesh(B.MeshBuilder.CreateTorus('ggOverkillRing', { diameter: 0.9, thickness: 0.16, tessellation: 20 }, scene));
                ring.parent = worldRoot;
                ring.position.set(pos.x, (pos.y || 0) + 0.16, pos.z);
                var mat = trackMat(new B.StandardMaterial('ggOverkillMat', scene));
                mat.disableLighting = true;
                mat.emissiveColor = hexColor3(B, multiplier >= 2 ? 0xfacc15 : 0xfb7185);
                mat.alpha = 0.95;
                ring.material = mat;
                combatFxList.push({ mesh: ring, mat: mat, timer: 0.38, maxTimer: 0.38, kind: 'ring', maxScale: 3.4 });
            }

            function spawnMeleeTrail(pos, angle, reach, attackType) {
                if (!pos) return;
                var radius = Math.max(1.05, Math.min(1.85, (Number(reach) || 2.8) * 0.52));
                var arc = trackMesh(B.MeshBuilder.CreateTorus('ggMeleeArc', {
                    diameter: radius * 2,
                    thickness: attackType === 'charged' ? 0.18 : 0.11,
                    tessellation: 18
                }, scene));
                arc.parent = worldRoot;
                arc.position.set(pos.x + Math.sin(angle || 0) * 0.55, (pos.y || 0) + 1.0, pos.z + Math.cos(angle || 0) * 0.55);
                arc.rotation.y = angle || 0;
                arc.scaling.set(1, 1, 0.72);
                var mat = trackMat(new B.StandardMaterial('ggMeleeArcMat', scene));
                mat.disableLighting = true;
                mat.emissiveColor = hexColor3(B, attackType === 'charged' ? 0xf59e0b : 0x38bdf8);
                mat.alpha = 0.85;
                arc.material = mat;
                combatFxList.push({ mesh: arc, mat: mat, timer: 0.22, maxTimer: 0.22, kind: 'ring', maxScale: 1.45 });
            }

            function buildFogOfWar(terrain) {
                var w = terrain.width;
                var h = terrain.height;
                if (fogBytes.length !== w * h * 4) fogBytes = new Uint8Array(w * h * 4);
                fogTex = trackTex(B.RawTexture.CreateRGBATexture(fogBytes, w, h, scene, false, false, B.Texture.BILINEAR_SAMPLINGMODE));
                fogTex.hasAlpha = true;

                var worldW = w * terrain.tileSize;
                var worldH = h * terrain.tileSize;
                fogPlane = trackMesh(B.MeshBuilder.CreateGround('ggFogPlane', { width: worldW, height: worldH, subdivisions: 1, updatable: false }, scene));
                fogPlane.parent = worldRoot;
                fogPlane.position.set(worldW / 2, 5.4, worldH / 2);

                var posData = fogPlane.getVerticesData('position');
                if (posData) {
                    var uvs = new Float32Array((posData.length / 3) * 2);
                    for (var i = 0, u = 0; i < posData.length; i += 3, u += 2) {
                        uvs[u] = posData[i] / worldW + 0.5;
                        uvs[u + 1] = posData[i + 2] / worldH + 0.5;
                    }
                    fogPlane.setVerticesData('uv', uvs);
                }

                var fogMat = trackMat(new B.StandardMaterial('ggFogMat', scene));
                fogMat.disableLighting = true;
                fogMat.diffuseTexture = fogTex;
                fogMat.useAlphaFromDiffuseTexture = true;
                fogMat.opacityTexture = fogTex;
                fogMat.emissiveColor = new B.Color3(0.02, 0.02, 0.04);
                fogMat.alpha = 0.9;
                fogMat.disableDepthWrite = true;
                fogPlane.material = fogMat;
                fogPlane.renderingGroupId = 1;
                updateFogTexture(terrain);
            }

            function updateFogTexture(terrain) {
                terrain = terrain || activeTerrain;
                if (!fogTex || !terrain) return;
                var cells = terrain.cells;
                for (var i = 0; i < cells.length; i++) {
                    var c = cells[i];
                    var off = i * 4;
                    if (c.visible) {
                        fogBytes[off] = 0; fogBytes[off + 1] = 0; fogBytes[off + 2] = 0; fogBytes[off + 3] = 0;
                    } else if (c.explored) {
                        fogBytes[off] = 8; fogBytes[off + 1] = 8; fogBytes[off + 2] = 16; fogBytes[off + 3] = 108;
                    } else {
                        fogBytes[off] = 4; fogBytes[off + 1] = 3; fogBytes[off + 2] = 8; fogBytes[off + 3] = 242;
                    }
                }
                fogTex.update(fogBytes);
            }

            function buildWeather(terrain) {
                var wInfo = terrain.getBiomeWeather();
                var count = 360;
                var positions = new Float32Array(count * 3);
                var velocities = new Float32Array(count * 3);

                for (var i = 0; i < count; i++) {
                    positions[i * 3] = (Math.random() - 0.5) * 48 + 80;
                    positions[i * 3 + 1] = Math.random() * 14 + 0.5;
                    positions[i * 3 + 2] = (Math.random() - 0.5) * 48 + 80;
                    if (wInfo.kind === 'acid_rain') {
                        velocities[i * 3] = 1.2;
                        velocities[i * 3 + 1] = -(wInfo.speed + Math.random() * 2.5);
                        velocities[i * 3 + 2] = 0.6;
                    } else if (wInfo.kind === 'warp_spores') {
                        velocities[i * 3] = (Math.random() - 0.5) * 0.8;
                        velocities[i * 3 + 1] = (Math.random() - 0.3) * 0.6;
                        velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.8;
                    } else if (wInfo.kind === 'soot_sparks') {
                        velocities[i * 3] = (Math.random() - 0.5) * 1.1;
                        velocities[i * 3 + 1] = -(0.8 + Math.random() * 1.8);
                        velocities[i * 3 + 2] = (Math.random() - 0.5) * 1.1;
                    } else {
                        velocities[i * 3] = 0.6 + Math.random() * 0.5;
                        velocities[i * 3 + 1] = -(0.5 + Math.random() * 0.8);
                        velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.4;
                    }
                }

                var sz = wInfo.kind === 'acid_rain' ? 0.14 : 0.18;
                var base = trackMesh(B.MeshBuilder.CreateBox('ggWeatherBase', { width: sz, height: wInfo.kind === 'acid_rain' ? 0.38 : sz, depth: sz }, scene));
                base.parent = worldRoot;
                var wMat = trackMat(new B.StandardMaterial('ggWeatherMat', scene));
                wMat.disableLighting = true;
                wMat.emissiveColor = hexColor3(B, wInfo.color || 0xcbd5e1);
                wMat.alpha = 0.72;
                base.material = wMat;

                weatherPool = makeThinPool(B, base, count, false);
                for (var k = 0; k < count; k++) {
                    writeMatrix(weatherPool.matrices, k, positions[k * 3], positions[k * 3 + 1], positions[k * 3 + 2], 0, 0, 0, 1, 1, 1, B);
                }
                commitPool(weatherPool, count);
                weatherData = { count: count, kind: wInfo.kind, speed: wInfo.speed, positions: positions, velocities: velocities };
            }

            function syncDebris(terrain) {
                if (!terrain || !craterPool || !scorchPool || !rubblePool || !casingPool) return;
                var ci = 0, si = 0, ri = 0, ki = 0;
                for (var i = 0; i < terrain.debris.length; i++) {
                    var d = terrain.debris[i];
                    if (d.kind === 'crater' && ci < 256) {
                        writeMatrix(craterPool.matrices, ci++, d.x, (d.y || 0) + 0.03, d.z, 0, d.ry || 0, 0, d.radius * 1.3, 1, d.radius * 1.3, B);
                    } else if (d.kind === 'scorch' && si < 256) {
                        writeMatrix(scorchPool.matrices, si++, d.x, (d.y || 0) + 0.03, d.z, 0, d.ry || 0, 0, d.radius * 1.5, 1, d.radius * 1.5, B);
                    } else if (d.kind === 'casing' && ki < 512) {
                        writeMatrix(casingPool.matrices, ki++, d.x, (d.y || 0) + 0.04, d.z, Math.PI / 2, d.ry || 0, 0, 1, 1, 1, B);
                    } else if (ri < 512) {
                        writeMatrix(rubblePool.matrices, ri++, d.x, (d.y || 0) + 0.16, d.z, 0.2, d.ry || 0, 0.15, d.radius, d.radius * 0.7, d.radius, B);
                    }
                }
                commitPool(craterPool, ci);
                commitPool(scorchPool, si);
                commitPool(rubblePool, ri);
                commitPool(casingPool, ki);
            }

            function updateCellVisuals(cell) {
                if (!cell || !activeTerrain) return;
                var key = cell.gx + ',' + cell.gz;

                if (breachMap[key] !== undefined && cell.type !== 'breachable') {
                    var bi = breachMap[key];
                    writeMatrix(breachWallPool.matrices, bi, 0, -100, 0, 0, 0, 0, 0.001, 0.001, 0.001, B);
                    writeMatrix(breachCrackPool.matrices, bi, 0, -100, 0, 0, 0, 0, 0.001, 0.001, 0.001, B);
                    breachWallPool.mesh.thinInstanceBufferUpdated('matrix');
                    breachCrackPool.mesh.thinInstanceBufferUpdated('matrix');
                }

                if (secretWallMap[key] !== undefined && cell.type !== 'secret') {
                    var swi = secretWallMap[key];
                    writeMatrix(secretWallPool.matrices, swi, 0, -100, 0, 0, 0, 0, 0.001, 0.001, 0.001, B);
                    writeMatrix(secretSeamPool.matrices, swi, 0, -100, 0, 0, 0, 0, 0.001, 0.001, 0.001, B);
                    secretWallPool.mesh.thinInstanceBufferUpdated('matrix');
                    secretSeamPool.mesh.thinInstanceBufferUpdated('matrix');
                }

                var covEntry = coverMap[key];
                if (covEntry) {
                    var pool = covEntry.kind === 'pillar' ? pillarPool : (covEntry.kind === 'crate' ? cratePool : barricadePool);
                    if (pool) {
                        if (cell.coverHp <= 0) {
                            writeMatrix(pool.matrices, covEntry.index, 0, -100, 0, 0, 0, 0, 0.001, 0.001, 0.001, B);
                        } else {
                            var ratio = cell.maxCoverHp > 0 ? cell.coverHp / cell.maxCoverHp : 1;
                            var baseH = cell.elevation * activeTerrain.tierHeight;
                            var wx = (cell.gx + 0.5) * activeTerrain.tileSize;
                            var wz = (cell.gz + 0.5) * activeTerrain.tileSize;
                            var tilt = (1 - ratio) * 0.25;
                            var scaleY = 0.65 + 0.35 * ratio;
                            var halfH = covEntry.kind === 'pillar' ? 1.9 : 0.55;
                            writeMatrix(pool.matrices, covEntry.index, wx, baseH + halfH * scaleY, wz, tilt, covEntry.rotY || 0, tilt * 0.7, 1, scaleY, 1, B);
                            var cHex = ratio < 0.35 ? 0x3b2622 : (ratio < 0.7 ? 0x6b4f45 : 0xffffff);
                            writeColor(pool.colors, covEntry.index, hexColor3(B, cHex), 1);
                            if (pool.colors) pool.mesh.thinInstanceBufferUpdated('color');
                        }
                        pool.mesh.thinInstanceBufferUpdated('matrix');
                    }
                }

                var dg = doorGroups[key];
                if (dg) {
                    dg.ledMat.emissiveColor = hexColor3(B, cell.doorOpen ? 0x22c55e : (cell.doorLocked ? 0xf59e0b : 0xef4444));
                }
            }

            function buildDoorGroup(cell, wx, topY, wz, key) {
                var grp = new B.TransformNode('ggDoor_' + key, scene);
                grp.parent = worldRoot;
                grp.position.set(wx, topY, wz);
                if (cell.doorAxis === 'z') grp.rotation.y = Math.PI * 0.5;

                var frameMat = trackMat(new B.StandardMaterial('ggDoorFrame_' + key, scene));
                frameMat.diffuseColor = hexColor3(B, 0x3f4756);

                var postL = trackMesh(B.MeshBuilder.CreateBox('ggDoorPL_' + key, { width: 0.28, height: 3.4, depth: 0.45 }, scene));
                postL.parent = grp; postL.position.set(-0.9, 1.7, 0); postL.material = frameMat;

                var postR = trackMesh(B.MeshBuilder.CreateBox('ggDoorPR_' + key, { width: 0.28, height: 3.4, depth: 0.45 }, scene));
                postR.parent = grp; postR.position.set(0.9, 1.7, 0); postR.material = frameMat;

                var lintel = trackMesh(B.MeshBuilder.CreateBox('ggDoorLint_' + key, { width: 2.1, height: 0.4, depth: 0.5 }, scene));
                lintel.parent = grp; lintel.position.set(0, 3.25, 0); lintel.material = frameMat;

                var leafMat = trackMat(new B.StandardMaterial('ggDoorLeaf_' + key, scene));
                leafMat.diffuseColor = hexColor3(B, cell.doorLocked ? 0x92400e : 0x64748b);
                var leaf = trackMesh(B.MeshBuilder.CreateBox('ggDoorLeafM_' + key, { width: 1.56, height: 3.0, depth: 0.22 }, scene));
                leaf.parent = grp; leaf.position.set(0, 1.5, 0); leaf.material = leafMat;

                var ledMat = trackMat(new B.StandardMaterial('ggDoorLED_' + key, scene));
                ledMat.disableLighting = true;
                ledMat.emissiveColor = hexColor3(B, cell.doorOpen ? 0x22c55e : (cell.doorLocked ? 0xf59e0b : 0xef4444));
                var led = trackMesh(B.MeshBuilder.CreateBox('ggDoorLEDM_' + key, { width: 0.55, height: 0.16, depth: 0.54 }, scene));
                led.parent = grp; led.position.set(0, 3.26, 0); led.material = ledMat;

                doorGroups[key] = { grp: grp, leaf: leaf, ledMat: ledMat, openT: cell.doorOpen ? 1 : 0, cell: cell };
            }

            function buildHazardVisual(hazard, wx, topY, wz) {
                var color = 0xea580c;
                if (hazard.kind === 'acid' || hazard.kind === 'poison') color = 0x22c55e;
                else if (hazard.kind === 'warp' || hazard.kind === 'frost') color = 0xa855f7;
                else if (hazard.kind === 'spike') color = 0xd946ef;

                var mesh = trackMesh(B.MeshBuilder.CreateGround('ggHaz_' + wx + '_' + wz, { width: 1.85, height: 1.85 }, scene));
                mesh.parent = worldRoot;
                mesh.position.set(wx, topY + 0.04, wz);
                var mat = trackMat(new B.StandardMaterial('ggHazMat_' + wx + '_' + wz, scene));
                mat.diffuseColor = hexColor3(B, color);
                mat.emissiveColor = hexColor3(B, color);
                mat.alpha = 0.85;
                mesh.material = mat;
                hazardVisuals.push({ mesh: mesh, mat: mat, baseY: topY + 0.04, phase: (wx + wz) * 0.4 });
            }

            function buildCatwalkGroups(terrain) {
                if (!terrain.catwalks || !terrain.catwalks.length) return;
                var deckMat = trackMat(new B.StandardMaterial('ggCatwalkDeck', scene));
                deckMat.diffuseColor = hexColor3(B, 0x64748b);
                var railMat = trackMat(new B.StandardMaterial('ggCatwalkRail', scene));
                railMat.diffuseColor = hexColor3(B, 0xf59e0b);
                railMat.emissiveColor = hexColor3(B, 0xb45309);

                for (var i = 0; i < terrain.catwalks.length; i++) {
                    var cw = terrain.catwalks[i];
                    var sid = cw.supportId || ('cw_' + i);
                    var grp = catwalkGroups[sid] && catwalkGroups[sid].grp;
                    if (!grp) {
                        grp = new B.TransformNode('ggCW_' + sid, scene);
                        grp.parent = worldRoot;
                        catwalkGroups[sid] = { grp: grp, collapsing: false, collapsed: false, timer: 0 };
                    }
                    var wx = (cw.gx + 0.5) * terrain.tileSize;
                    var wz = (cw.gz + 0.5) * terrain.tileSize;
                    var y = (cw.elevation || 1) * terrain.tierHeight;
                    var plank = trackMesh(B.MeshBuilder.CreateBox('ggCWP_' + i, { width: 1.96, height: 0.24, depth: 1.96 }, scene));
                    plank.parent = grp; plank.position.set(wx, y - 0.12, wz); plank.material = deckMat;
                    var strip = trackMesh(B.MeshBuilder.CreateBox('ggCWS_' + i, { width: 1.9, height: 0.08, depth: 0.12 }, scene));
                    strip.parent = grp; strip.position.set(wx, y + 0.04, wz - 0.88); strip.material = railMat;
                }
            }

            function buildRoofGroups(terrain) {
                if (!terrain.roofGroups || !terrain.roofGroups.length) return;
                for (var i = 0; i < terrain.roofGroups.length; i++) {
                    var rg = terrain.roofGroups[i];
                    var mat = trackMat(new B.StandardMaterial('ggRoofMat_' + i, scene));
                    mat.diffuseColor = hexColor3(B, currentPalette.wall);
                    mat.alpha = 0.88;
                    var grp = new B.TransformNode('ggRoofGrp_' + i, scene);
                    grp.parent = worldRoot;
                    var cells = rg.cells || [];
                    for (var c = 0; c < cells.length; c++) {
                        var rc = cells[c];
                        var rx = (rc.gx + 0.5) * terrain.tileSize;
                        var rz = (rc.gz + 0.5) * terrain.tileSize;
                        var box = trackMesh(B.MeshBuilder.CreateBox('ggRoofC_' + i + '_' + c, { width: 2.02, height: 0.35, depth: 2.02 }, scene));
                        box.parent = grp;
                        box.position.set(rx, (rg.height || 3.9), rz);
                        box.material = mat;
                    }
                    roofGroups[rg.id || ('r_' + i)] = { grp: grp, mat: mat, data: rg };
                }
            }

            function buildPropMeshes(terrain) {
                if (!terrain.props || !terrain.props.length) return;
                for (var i = 0; i < terrain.props.length; i++) {
                    var pr = terrain.props[i];
                    var mesh;
                    var mat = trackMat(new B.StandardMaterial('ggPropMat_' + i, scene));
                    if (pr.kind === 'explosive_barrel') {
                        mat.diffuseColor = hexColor3(B, 0xdc2626);
                        mat.emissiveColor = hexColor3(B, 0x7f1d1d);
                        mesh = trackMesh(B.MeshBuilder.CreateCylinder('ggProp_' + i, { diameter: 0.72, height: 1.05, tessellation: 10 }, scene));
                    } else if (pr.kind === 'cryo_tank') {
                        mat.diffuseColor = hexColor3(B, 0x0ea5e9);
                        mat.emissiveColor = hexColor3(B, 0x0369a1);
                        mesh = trackMesh(B.MeshBuilder.CreateCylinder('ggProp_' + i, { diameter: 0.78, height: 1.15, tessellation: 10 }, scene));
                    } else {
                        mat.diffuseColor = hexColor3(B, 0xa855f7);
                        mat.emissiveColor = hexColor3(B, 0x6b21a8);
                        mesh = trackMesh(B.MeshBuilder.CreateBox('ggProp_' + i, { width: 0.75, height: 1.0, depth: 0.75 }, scene));
                    }
                    mesh.parent = worldRoot;
                    mesh.position.set(pr.x, (pr.y || 0) + 0.55, pr.z);
                    mesh.material = mat;
                    if (shadowGen) shadowGen.addShadowCaster(mesh);
                    propMeshes[pr.id || ('p_' + i)] = { mesh: mesh, prop: pr };
                }
            }

            function buildTreasureCaches(terrain) {
                if (!terrain || !Array.isArray(terrain.treasureCaches)) return;
                var woodMat = trackMat(new B.StandardMaterial('ggCacheWood', scene));
                woodMat.diffuseColor = hexColor3(B, 0x3b2118);
                var trimMat = trackMat(new B.StandardMaterial('ggCacheTrim', scene));
                trimMat.diffuseColor = hexColor3(B, 0xd97706);
                trimMat.emissiveColor = hexColor3(B, 0x78350f);

                for (var i = 0; i < terrain.treasureCaches.length; i++) {
                    var cache = terrain.treasureCaches[i];
                    var baseY = typeof terrain.getHeightAt === 'function' ? terrain.getHeightAt(cache.x, cache.z) : 0;
                    var grp = new B.TransformNode('ggChest_' + cache.id, scene);
                    grp.parent = worldRoot;
                    grp.position.set(cache.x, baseY, cache.z);

                    var body = trackMesh(B.MeshBuilder.CreateBox('ggChestB_' + i, { width: 0.92, height: 0.44, depth: 0.62 }, scene));
                    body.parent = grp; body.position.y = 0.22; body.material = woodMat;

                    var lidPivot = new B.TransformNode('ggChestLid_' + cache.id, scene);
                    lidPivot.parent = grp;
                    lidPivot.position.set(0, 0.44, -0.31);
                    var lid = trackMesh(B.MeshBuilder.CreateBox('ggChestL_' + i, { width: 0.94, height: 0.22, depth: 0.64 }, scene));
                    lid.parent = lidPivot; lid.position.set(0, 0.11, 0.31); lid.material = trimMat;

                    var gemMat = trackMat(new B.StandardMaterial('ggChestGem_' + i, scene));
                    gemMat.disableLighting = true;
                    gemMat.emissiveColor = hexColor3(B, cache.secret ? 0xc084fc : 0xfacc15);
                    var gem = trackMesh(B.MeshBuilder.CreatePolyhedron('ggChestG_' + i, { type: 1, size: 0.16 }, scene));
                    gem.parent = grp; gem.position.set(0, 0.95, 0); gem.material = gemMat;

                    treasureChestLids[cache.id] = { pivot: lidPivot, gem: gem, gemMat: gemMat, cache: cache };
                    treasureChestLights[cache.id] = gemMat;
                }
            }

            function updateCacheChest(cache, dt, time) {
                if (!cache) return;
                var entry = treasureChestLids[cache.id];
                if (!entry) return;
                var targetRot = cache.opened ? -1.15 : 0;
                entry.pivot.rotation.x += (targetRot - entry.pivot.rotation.x) * Math.min(1, dt * 8);
                if (entry.gem) {
                    entry.gem.rotation.y = time * 2.2;
                    entry.gem.position.y = 0.92 + Math.sin(time * 3.0) * 0.12;
                    entry.gem.isVisible = !cache.opened;
                }
            }

            function buildExitBeacon(terrain) {
                if (!terrain.exitPortal) return;
                var ep = terrain.exitPortal;
                var y = typeof terrain.getHeightAt === 'function' ? terrain.getHeightAt(ep.x, ep.z) : (ep.y || 0);
                var grp = new B.TransformNode('ggExitPortal', scene);
                grp.parent = worldRoot;
                grp.position.set(ep.x, y, ep.z);

                var stoneMat = trackMat(new B.StandardMaterial('ggExitStoneMat', scene));
                stoneMat.diffuseColor = hexColor3(B, 0x475569);

                var base = trackMesh(B.MeshBuilder.CreateCylinder('ggExitBase', { diameter: 3.1, height: 0.28, tessellation: 24 }, scene));
                base.parent = grp; base.position.y = 0.14; base.material = stoneMat;

                var leftP = trackMesh(B.MeshBuilder.CreateBox('ggExitLP', { width: 0.42, height: 3.6, depth: 0.48 }, scene));
                leftP.parent = grp; leftP.position.set(-1.32, 1.8, 0); leftP.material = stoneMat;

                var rightP = trackMesh(B.MeshBuilder.CreateBox('ggExitRP', { width: 0.42, height: 3.6, depth: 0.48 }, scene));
                rightP.parent = grp; rightP.position.set(1.32, 1.8, 0); rightP.material = stoneMat;

                var arch = trackMesh(B.MeshBuilder.CreateBox('ggExitArch', { width: 3.2, height: 0.44, depth: 0.56 }, scene));
                arch.parent = grp; arch.position.set(0, 3.65, 0); arch.material = stoneMat;

                var ringMat = trackMat(new B.StandardMaterial('ggExitRingMat', scene));
                ringMat.disableLighting = true;
                ringMat.emissiveColor = hexColor3(B, currentPalette.accent);
                var ring = trackMesh(B.MeshBuilder.CreateTorus('ggExitRing', { diameter: 2.35, thickness: 0.14, tessellation: 24 }, scene));
                ring.parent = grp; ring.position.y = 1.95; ring.material = ringMat;

                var discMat = trackMat(new B.StandardMaterial('ggExitDiscMat', scene));
                discMat.disableLighting = true;
                discMat.emissiveColor = hexColor3(B, 0x38bdf8);
                discMat.alpha = 0.42;
                discMat.backFaceCulling = false;
                var portal = trackMesh(B.MeshBuilder.CreateDisc('ggExitDisc', { radius: 1.05, tessellation: 24 }, scene));
                portal.parent = grp; portal.position.y = 1.95; portal.material = discMat;

                var runeMat = trackMat(new B.StandardMaterial('ggExitRuneMat', scene));
                runeMat.disableLighting = true;
                runeMat.emissiveColor = hexColor3(B, 0xfbbf24);
                var innerRing = trackMesh(B.MeshBuilder.CreateTorus('ggExitInnerRing', { diameter: 2.7, thickness: 0.08, tessellation: 24 }, scene));
                innerRing.parent = grp; innerRing.position.y = 0.34; innerRing.material = runeMat;

                exitBeacon = { grp: grp, ring: ring, portal: portal, innerRing: innerRing };
            }

            function buildRuinAtmosphere(terrain) {
                var pillarColMat = trackMat(new B.StandardMaterial('ggRuinCol', scene));
                pillarColMat.diffuseColor = hexColor3(B, currentPalette.wall);
                var flameMat = trackMat(new B.StandardMaterial('ggRuinFlame', scene));
                flameMat.disableLighting = true;
                flameMat.emissiveColor = hexColor3(B, currentPalette.accent);

                var count = Math.min(anchorLightsCount, 4);
                var spawn = terrain.spawn || { x: terrain.width, z: terrain.height };
                var ep = terrain.exitPortal || { x: spawn.x + 20, z: spawn.z + 20 };

                for (var i = 0; i < count; i++) {
                    var t = (i + 1) / (count + 1);
                    var ax = spawn.x + (ep.x - spawn.x) * t + ((i % 2 === 0 ? 1 : -1) * 3.5);
                    var az = spawn.z + (ep.z - spawn.z) * t + ((i % 2 === 0 ? -1 : 1) * 3.5);
                    var ay = typeof terrain.getHeightAt === 'function' ? terrain.getHeightAt(ax, az) : 0;

                    var brazier = trackMesh(B.MeshBuilder.CreateCylinder('ggBrazier_' + i, { diameter: 0.6, height: 1.35, tessellation: 8 }, scene));
                    brazier.parent = worldRoot; brazier.position.set(ax, ay + 0.68, az); brazier.material = pillarColMat;

                    var ember = trackMesh(B.MeshBuilder.CreatePolyhedron('ggEmber_' + i, { type: 1, size: 0.26 }, scene));
                    ember.parent = worldRoot; ember.position.set(ax, ay + 1.55, az); ember.material = flameMat;

                    if (pointLightPool[i]) {
                        pointLightPool[i].position.set(ax, ay + 2.4, az);
                        pointLightPool[i].diffuse = hexColor3(B, currentPalette.accent);
                        pointLightPool[i].intensity = 2.6;
                        pointLightPool[i].range = 16;
                    }
                }
            }

            function buildZoneProps(terrain) {
                if (!terrain.zones || !terrain.zones.length) return;
                var stoneMat = trackMat(new B.StandardMaterial('ggZoneStone', scene));
                stoneMat.diffuseColor = hexColor3(B, currentPalette.wall);
                var runeMat = trackMat(new B.StandardMaterial('ggZoneRune', scene));
                runeMat.disableLighting = true;
                runeMat.emissiveColor = hexColor3(B, currentPalette.accent);

                for (var i = 0; i < Math.min(18, terrain.zones.length); i++) {
                    var z = terrain.zones[i];
                    var wx = z.cx * terrain.tileSize;
                    var wz = z.cz * terrain.tileSize;
                    var wy = typeof terrain.getHeightAt === 'function' ? terrain.getHeightAt(wx, wz) : 0;
                    var mon = trackMesh(B.MeshBuilder.CreateBox('ggZoneOb_' + i, { width: 0.46, height: 2.2, depth: 0.46 }, scene));
                    mon.parent = worldRoot; mon.position.set(wx + (z.r || 4) * 0.65, wy + 1.1, wz); mon.material = stoneMat;
                    var cap = trackMesh(B.MeshBuilder.CreateBox('ggZoneCap_' + i, { width: 0.52, height: 0.24, depth: 0.52 }, scene));
                    cap.parent = worldRoot; cap.position.set(wx + (z.r || 4) * 0.65, wy + 2.25, wz); cap.material = runeMat;
                }
            }

            function buildWorld(terrain) {
                disposeWorld();
                if (!terrain) return;
                activeTerrain = terrain;

                var pal = BIOME_PALETTES[terrain.biome] || BIOME_PALETTES.cathedral;
                var tex = getBiomeTex(terrain.biome);
                setupLighting(terrain);

                var abyss = trackMesh(B.MeshBuilder.CreateGround('ggAbyss', {
                    width: terrain.width * terrain.tileSize + 40,
                    height: terrain.height * terrain.tileSize + 40
                }, scene));
                abyss.parent = worldRoot;
                abyss.position.set((terrain.width * terrain.tileSize) / 2, -6.5, (terrain.height * terrain.tileSize) / 2);
                var abyssMat = trackMat(new B.StandardMaterial('ggAbyssMat', scene));
                abyssMat.disableLighting = true;
                abyssMat.emissiveColor = hexColor3(B, 0x020205);
                abyss.material = abyssMat;

                var floorMat = trackMat(new B.StandardMaterial('ggFloorMat', scene));
                floorMat.diffuseColor = hexColor3(B, pal.floor);
                floorMat.diffuseTexture = tex;
                floorMat.specularPower = 32;

                var wallMat = trackMat(new B.StandardMaterial('ggWallMat', scene));
                wallMat.diffuseColor = hexColor3(B, pal.wall);
                wallMat.diffuseTexture = tex;

                var secretWallMat = trackMat(new B.StandardMaterial('ggSecretWallMat', scene));
                secretWallMat.diffuseColor = hexColor3(B, pal.wall);
                secretWallMat.diffuseTexture = tex;

                var secretSeamMat = trackMat(new B.StandardMaterial('ggSecretSeamMat', scene));
                secretSeamMat.disableLighting = true;
                secretSeamMat.emissiveColor = hexColor3(B, 0xc084fc);

                var breachMat = trackMat(new B.StandardMaterial('ggBreachMat', scene));
                breachMat.diffuseColor = hexColor3(B, 0x574c47);

                var crackMat = trackMat(new B.StandardMaterial('ggCrackMat', scene));
                crackMat.disableLighting = true;
                crackMat.emissiveColor = hexColor3(B, 0xf97316);

                var rampMat = trackMat(new B.StandardMaterial('ggRampMat', scene));
                rampMat.diffuseColor = hexColor3(B, pal.accent);

                var coverMat = trackMat(new B.StandardMaterial('ggCoverMat', scene));
                coverMat.diffuseColor = hexColor3(B, 0xffffff);

                var maxCells = Math.max(1, terrain.width * terrain.height);

                var floorBase = trackMesh(B.MeshBuilder.CreateBox('ggFloorBase', { width: 2.0, height: 1.0, depth: 2.0 }, scene));
                floorBase.parent = worldRoot; floorBase.material = floorMat; floorBase.receiveShadows = true;
                floorPool = makeThinPool(B, floorBase, maxCells, true);

                var wallBase = trackMesh(B.MeshBuilder.CreateBox('ggWallBase', { width: 2.0, height: 3.8, depth: 2.0 }, scene));
                wallBase.parent = worldRoot; wallBase.material = wallMat; wallBase.receiveShadows = true;
                wallPool = makeThinPool(B, wallBase, maxCells, true);

                var secretWallBase = trackMesh(B.MeshBuilder.CreateBox('ggSecWallBase', { width: 2.0, height: 3.75, depth: 2.0 }, scene));
                secretWallBase.parent = worldRoot; secretWallBase.material = secretWallMat;
                secretWallPool = makeThinPool(B, secretWallBase, 128, false);

                var secretSeamBase = trackMesh(B.MeshBuilder.CreateBox('ggSecSeamBase', { width: 2.08, height: 0.26, depth: 2.08 }, scene));
                secretSeamBase.parent = worldRoot; secretSeamBase.material = secretSeamMat;
                secretSeamPool = makeThinPool(B, secretSeamBase, 128, false);

                var breachBase = trackMesh(B.MeshBuilder.CreateBox('ggBreachBase', { width: 2.0, height: 3.6, depth: 2.0 }, scene));
                breachBase.parent = worldRoot; breachBase.material = breachMat;
                breachWallPool = makeThinPool(B, breachBase, 256, false);

                var crackBase = trackMesh(B.MeshBuilder.CreateBox('ggCrackBase', { width: 2.06, height: 0.35, depth: 2.06 }, scene));
                crackBase.parent = worldRoot; crackBase.material = crackMat;
                breachCrackPool = makeThinPool(B, crackBase, 256, false);

                var rampBase = trackMesh(createRampMesh(B, scene, 'ggRampBase'));
                rampBase.parent = worldRoot; rampBase.material = rampMat; rampBase.receiveShadows = true;
                rampPool = makeThinPool(B, rampBase, 512, false);

                var barBase = trackMesh(B.MeshBuilder.CreateBox('ggBarBase', { width: 1.85, height: 1.05, depth: 0.55 }, scene));
                barBase.parent = worldRoot; barBase.material = coverMat; barBase.receiveShadows = true;
                barricadePool = makeThinPool(B, barBase, 1024, true);

                var pilBase = trackMesh(B.MeshBuilder.CreateCylinder('ggPilBase', { diameterTop: 1.1, diameterBottom: 1.3, height: 3.8, tessellation: 8 }, scene));
                pilBase.parent = worldRoot; pilBase.material = coverMat; pilBase.receiveShadows = true;
                pillarPool = makeThinPool(B, pilBase, 1024, true);

                var crBase = trackMesh(B.MeshBuilder.CreateBox('ggCrateBase', { width: 1.1, height: 1.1, depth: 1.1 }, scene));
                crBase.parent = worldRoot; crBase.material = coverMat; crBase.receiveShadows = true;
                cratePool = makeThinPool(B, crBase, 1024, true);

                var craterMat = trackMat(new B.StandardMaterial('ggCraterMat', scene));
                craterMat.diffuseColor = hexColor3(B, 0x111116);
                var craterBase = trackMesh(B.MeshBuilder.CreateCylinder('ggCraterBase', { diameterTop: 1.7, diameterBottom: 2.0, height: 0.06, tessellation: 12 }, scene));
                craterBase.parent = worldRoot; craterBase.material = craterMat;
                craterPool = makeThinPool(B, craterBase, 256, false);

                var scorchMat = trackMat(new B.StandardMaterial('ggScorchMat', scene));
                scorchMat.disableLighting = true; scorchMat.emissiveColor = hexColor3(B, 0x09090b); scorchMat.alpha = 0.72;
                var scorchBase = trackMesh(B.MeshBuilder.CreateGround('ggScorchBase', { width: 1.4, height: 1.4 }, scene));
                scorchBase.parent = worldRoot; scorchBase.material = scorchMat;
                scorchPool = makeThinPool(B, scorchBase, 256, false);

                var rubbleMat = trackMat(new B.StandardMaterial('ggRubbleMat', scene));
                rubbleMat.diffuseColor = hexColor3(B, 0x52525b);
                var rubbleBase = trackMesh(B.MeshBuilder.CreatePolyhedron('ggRubbleBase', { type: 1, size: 0.32 }, scene));
                rubbleBase.parent = worldRoot; rubbleBase.material = rubbleMat;
                rubblePool = makeThinPool(B, rubbleBase, 512, false);

                var casingMat = trackMat(new B.StandardMaterial('ggCasingMat', scene));
                casingMat.diffuseColor = hexColor3(B, 0xfbbf24);
                var casingBase = trackMesh(B.MeshBuilder.CreateCylinder('ggCasingBase', { diameter: 0.08, height: 0.14, tessellation: 5 }, scene));
                casingBase.parent = worldRoot; casingBase.material = casingMat;
                casingPool = makeThinPool(B, casingBase, 512, false);

                var fi = 0, wi = 0, swi = 0, bi = 0, rmi = 0, barI = 0, pilI = 0, crI = 0;
                for (var i = 0; i < terrain.cells.length; i++) {
                    var cell = terrain.cells[i];
                    var wx = (cell.gx + 0.5) * terrain.tileSize;
                    var wz = (cell.gz + 0.5) * terrain.tileSize;
                    var topY = cell.elevation * terrain.tierHeight;
                    var key = cell.gx + ',' + cell.gz;

                    if (cell.type === 'wall') {
                        writeMatrix(wallPool.matrices, wi, wx, topY + 1.9, wz, 0, 0, 0, 1, 1, 1, B);
                        writeColor(wallPool.colors, wi, hexColor3(B, 0xffffff), 1);
                        wi++;
                    } else if (cell.type === 'secret') {
                        writeMatrix(floorPool.matrices, fi, wx, -0.25, wz, 0, 0, 0, 1, 0.5, 1, B);
                        writeColor(floorPool.colors, fi, hexColor3(B, 0xa855f7), 1);
                        fi++;
                        if (swi < 128) {
                            writeMatrix(secretWallPool.matrices, swi, wx, topY + 1.88, wz, 0, 0, 0, 1, 1, 1, B);
                            writeMatrix(secretSeamPool.matrices, swi, wx, topY + 1.5, wz, 0, 0, 0, 1, 1, 1, B);
                            secretWallMap[key] = swi;
                            swi++;
                        }
                    } else if (cell.type === 'breachable') {
                        writeMatrix(floorPool.matrices, fi, wx, -0.25, wz, 0, 0, 0, 1, 0.5, 1, B);
                        writeColor(floorPool.colors, fi, hexColor3(B, 0x9ca3af), 1);
                        fi++;
                        if (bi < 256) {
                            writeMatrix(breachWallPool.matrices, bi, wx, topY + 1.8, wz, 0, 0, 0, 1, 1, 1, B);
                            writeMatrix(breachCrackPool.matrices, bi, wx, topY + 1.4, wz, 0, 0, 0, 1, 1, 1, B);
                            breachMap[key] = bi;
                            bi++;
                        }
                    } else if (cell.type !== 'chasm') {
                        var slabH = Math.max(0.5, topY + 0.5);
                        writeMatrix(floorPool.matrices, fi, wx, topY - slabH * 0.5, wz, 0, 0, 0, 1, slabH, 1, B);
                        var surfHex = SURFACE_TINTS[cell.surface] || 0xffffff;
                        var fCol = tintHex(B, surfHex, cell.elevation > 0 ? cell.elevation * 0.04 : 0);
                        writeColor(floorPool.colors, fi, fCol, 1);
                        fi++;

                        if (cell.type === 'ramp' && rmi < 512) {
                            var yaw = 0;
                            if (cell.rampDir === 's') yaw = 0;
                            else if (cell.rampDir === 'n') yaw = Math.PI;
                            else if (cell.rampDir === 'e') yaw = Math.PI * 0.5;
                            else if (cell.rampDir === 'w') yaw = -Math.PI * 0.5;
                            writeMatrix(rampPool.matrices, rmi++, wx, topY, wz, 0, yaw, 0, 1, 1, 1, B);
                        }

                        if (cell.coverHp > 0) {
                            var rotY = (cell.cover.e !== 'none' || cell.cover.w !== 'none') ? Math.PI * 0.5 : 0;
                            if (cell.coverArchetype === 'pillar' && pilI < 1024) {
                                writeMatrix(pillarPool.matrices, pilI, wx, topY + 1.9, wz, 0, 0, 0, 1, 1, 1, B);
                                writeColor(pillarPool.colors, pilI, hexColor3(B, cell.structuralSupportId ? 0xd4a359 : 0xffffff), 1);
                                coverMap[key] = { kind: 'pillar', index: pilI, rotY: 0 };
                                pilI++;
                            } else if (cell.coverArchetype === 'crate' && crI < 1024) {
                                writeMatrix(cratePool.matrices, crI, wx, topY + 0.55, wz, 0, rotY, 0, 1, 1, 1, B);
                                writeColor(cratePool.colors, crI, hexColor3(B, 0xb48a48), 1);
                                coverMap[key] = { kind: 'crate', index: crI, rotY: rotY };
                                crI++;
                            } else if (barI < 1024) {
                                writeMatrix(barricadePool.matrices, barI, wx, topY + 0.52, wz, 0, rotY, 0, 1, 1, 1, B);
                                writeColor(barricadePool.colors, barI, hexColor3(B, 0x94a3b8), 1);
                                coverMap[key] = { kind: 'barricade', index: barI, rotY: rotY };
                                barI++;
                            }
                        }

                        if (cell.type === 'door') buildDoorGroup(cell, wx, topY, wz, key);
                        if (cell.hazard) buildHazardVisual(cell.hazard, wx, topY, wz);
                    }
                }

                commitPool(floorPool, fi);
                commitPool(wallPool, wi);
                commitPool(secretWallPool, swi);
                commitPool(secretSeamPool, swi);
                commitPool(breachWallPool, bi);
                commitPool(breachCrackPool, bi);
                commitPool(rampPool, rmi);
                commitPool(barricadePool, barI);
                commitPool(pillarPool, pilI);
                commitPool(cratePool, crI);

                buildCatwalkGroups(terrain);
                buildRoofGroups(terrain);
                buildPropMeshes(terrain);
                buildTreasureCaches(terrain);
                buildExitBeacon(terrain);
                buildRuinAtmosphere(terrain);
                buildZoneProps(terrain);
                buildFogOfWar(terrain);
                buildWeather(terrain);
                syncDebris(terrain);

                unsubMutation = terrain.onGridMutated(function (ev) {
                    if (!ev) return;
                    if (ev.cell) updateCellVisuals(ev.cell);
                    if (ev.kind === 'structural_collapse' && ev.event) {
                        var cg = catwalkGroups[ev.event.supportId];
                        if (cg && !cg.collapsed) { cg.collapsing = true; cg.timer = 0; }
                        spawnFlashLight(ev.event.epicenter, 0xf97316, 4.0, 14, 0.35);
                    }
                    if (ev.kind === 'prop_exploded' && ev.event) {
                        spawnFlashLight(ev.event, 0xef4444, 4.5, 14, 0.3);
                    }
                    syncDebris(terrain);
                    updateFogTexture(terrain);
                });
            }

            function update(dt, focusPos) {
                dt = dt || 0.016;
                animClock += dt;

                if (dirLight && focusPos) {
                    dirLight.position.set((focusPos.x || 0) + 40, 38, (focusPos.z || 0) + 32);
                }

                // Update doors
                var doorKeys = Object.keys(doorGroups);
                for (var dk = 0; dk < doorKeys.length; dk++) {
                    var dg = doorGroups[doorKeys[dk]];
                    var targetOpen = dg.cell && dg.cell.doorOpen ? 1 : 0;
                    dg.openT += (targetOpen - dg.openT) * Math.min(1, dt * 8);
                    dg.leaf.position.y = 1.5 + dg.openT * 2.55;
                }

                // Collapsing catwalks
                var cwKeys = Object.keys(catwalkGroups);
                for (var ck = 0; ck < cwKeys.length; ck++) {
                    var cg = catwalkGroups[cwKeys[ck]];
                    if (cg.collapsing && !cg.collapsed) {
                        cg.timer += dt;
                        cg.grp.position.y -= dt * 6.5;
                        cg.grp.rotation.z += dt * 0.85;
                        if (cg.timer > 1.3) {
                            cg.collapsed = true;
                            cg.grp.setEnabled(false);
                        }
                    }
                }

                // Interior roof transparency near player
                var underRoof = false;
                if (activeTerrain && focusPos) {
                    var cell = typeof activeTerrain.worldToCell === 'function' ? activeTerrain.worldToCell(focusPos.x, focusPos.z) : null;
                    underRoof = !!(cell && cell.roofGroupId);
                }
                interiorBlend += ((underRoof ? 1 : 0) - interiorBlend) * Math.min(1, dt * 7);
                var roofKeys = Object.keys(roofGroups);
                for (var rk = 0; rk < roofKeys.length; rk++) {
                    roofGroups[roofKeys[rk]].mat.alpha = 0.88 - interiorBlend * 0.72;
                }

                // Props destroyed toggle
                var pKeys = Object.keys(propMeshes);
                for (var pk = 0; pk < pKeys.length; pk++) {
                    var pe = propMeshes[pKeys[pk]];
                    if (pe.prop && pe.prop.destroyed) pe.mesh.isVisible = false;
                }

                // Hazards pulse
                for (var hz = 0; hz < hazardVisuals.length; hz++) {
                    var hv = hazardVisuals[hz];
                    hv.mat.alpha = 0.72 + Math.sin(animClock * 4.5 + hv.phase) * 0.16;
                }

                // Treasure chests
                if (activeTerrain && Array.isArray(activeTerrain.treasureCaches)) {
                    for (var tc = 0; tc < activeTerrain.treasureCaches.length; tc++) {
                        updateCacheChest(activeTerrain.treasureCaches[tc], dt, animClock);
                    }
                }

                // Exit portal animation
                if (exitBeacon) {
                    exitBeacon.ring.rotation.z = animClock * 1.4;
                    exitBeacon.innerRing.rotation.y = -animClock * 1.1;
                }

                // Point light flashes fade
                for (var fi = transientFlashes.length - 1; fi >= 0; fi--) {
                    var fl = transientFlashes[fi];
                    fl.timer -= dt;
                    var pl = pointLightPool[fl.lightIdx];
                    if (fl.timer <= 0) {
                        if (pl) { pl.intensity = 0; pl.position.y = -50; }
                        transientFlashes.splice(fi, 1);
                    } else if (pl) {
                        pl.intensity = fl.baseIntensity * (fl.timer / fl.maxTimer);
                    }
                }

                // Combat world FX fade
                for (var cx = combatFxList.length - 1; cx >= 0; cx--) {
                    var fx = combatFxList[cx];
                    fx.timer -= dt;
                    if (fx.timer <= 0) {
                        try { fx.mesh.dispose(); fx.mat.dispose(); } catch (_) {}
                        combatFxList.splice(cx, 1);
                    } else {
                        var frac = 1 - fx.timer / fx.maxTimer;
                        fx.mat.alpha = Math.max(0, 1 - frac);
                        if (fx.kind === 'ring') {
                            var sc = 1 + frac * (fx.maxScale || 2.5);
                            fx.mesh.scaling.set(sc, sc, sc);
                        }
                    }
                }

                // Weather drift around camera focus
                if (weatherPool && weatherData && focusPos) {
                    var px = focusPos.x || 0;
                    var pz = focusPos.z || 0;
                    var pos = weatherData.positions;
                    var vel = weatherData.velocities;
                    for (var wi = 0; wi < weatherData.count; wi++) {
                        var i3 = wi * 3;
                        pos[i3] += vel[i3] * dt;
                        pos[i3 + 1] += vel[i3 + 1] * dt;
                        pos[i3 + 2] += vel[i3 + 2] * dt;
                        if (pos[i3 + 1] < 0 || Math.abs(pos[i3] - px) > 26 || Math.abs(pos[i3 + 2] - pz) > 26) {
                            pos[i3] = px + (Math.random() - 0.5) * 44;
                            pos[i3 + 1] = 12 + Math.random() * 5;
                            pos[i3 + 2] = pz + (Math.random() - 0.5) * 44;
                        }
                        writeMatrix(weatherPool.matrices, wi, pos[i3], pos[i3 + 1], pos[i3 + 2], 0, 0, 0, 1, 1, 1, B);
                    }
                    weatherPool.mesh.thinInstanceBufferUpdated('matrix');
                }
            }

            return {
                buildWorld: buildWorld,
                update: update,
                spawnFlashLight: spawnFlashLight,
                spawnExecutionSlash: spawnExecutionSlash,
                spawnOverkillBurst: spawnOverkillBurst,
                spawnMeleeTrail: spawnMeleeTrail,
                syncDebris: syncDebris,
                updateFogTexture: function () { updateFogTexture(activeTerrain); },
                getStats: function () {
                    return {
                        mode: 'babylon',
                        biome: activeTerrain ? activeTerrain.biome : '',
                        lights: pointLightPool.length
                    };
                },
                disposeWorld: disposeWorld
            };
        }
    };

    renderNs.WorldRenderer = WorldRenderer;
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = WorldRenderer;
    }
})(typeof globalThis !== 'undefined' ? globalThis : window);
