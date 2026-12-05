/* GraveGain2DA Babylon.js Isometric/Tactical Follow Camera Rig
 * Features: smooth spring follow, velocity + twin-stick aim lead, overdrive FOV kick,
 * directional trauma/shake & recoil punch, micro hit-stop, mouse-wheel zoom,
 * middle-drag yaw orbit, pause zoom, and iterative screenToGround unprojection.
 */
(function (root) {
    'use strict';
    var renderNs = (root.GraveGainRender = root.GraveGainRender || {});

    function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
    function damp(cur, target, lambda, dt) {
        return cur + (target - cur) * (1 - Math.exp(-lambda * Math.max(0, dt)));
    }

    var DEFAULT_PITCH = 0.88; // ~50.4 deg downward pitch
    var DEFAULT_YAW = 0.78539816339; // pi/4
    var DEFAULT_DISTANCE = 20.5;
    var MIN_DISTANCE = 10.5;
    var MAX_DISTANCE = 34.0;
    var MIN_PITCH = 0.48;
    var MAX_PITCH = 1.24;
    var BASE_FOV_DEG = 44;

    function createNoopCameraRig(opts) {
        opts = opts || {};
        var width = Math.max(1, opts.width || 960);
        var height = Math.max(1, opts.height || 540);
        var state = {
            pitch: DEFAULT_PITCH,
            yaw: DEFAULT_YAW,
            distance: DEFAULT_DISTANCE,
            focus: { x: 0, y: 0, z: 0 },
            paused: false,
            hitStop: 0
        };
        return {
            camera: null,
            getState: function () { return state; },
            isHitStopped: function () { return false; },
            setZoom: function (d) { state.distance = clamp(d, MIN_DISTANCE, MAX_DISTANCE); },
            zoomBy: function (delta) { state.distance = clamp(state.distance + delta, MIN_DISTANCE, MAX_DISTANCE); },
            setAngles: function (pitch, yaw) {
                if (typeof pitch === 'number') state.pitch = clamp(pitch, MIN_PITCH, MAX_PITCH);
                if (typeof yaw === 'number') state.yaw = yaw;
            },
            setPaused: function (paused) { state.paused = !!paused; },
            setFocus: function (x, y, z) { state.focus = { x: x || 0, y: y || 0, z: z || 0 }; },
            setOptions: function () {},
            applyShake: function () {},
            applyPunch: function () {},
            triggerHitStop: function (sec) { state.hitStop = Math.max(state.hitStop, sec || 0); },
            update: function (dt, playerPos) {
                if (playerPos) {
                    state.focus.x = playerPos.x || 0;
                    state.focus.y = playerPos.y || 0;
                    state.focus.z = playerPos.z || 0;
                }
            },
            screenToGround: function (clientX, clientY, planeY) {
                var cx = width * 0.5;
                var cy = height * 0.5;
                return {
                    x: state.focus.x + (clientX - cx) / 14,
                    y: typeof planeY === 'number' ? planeY : state.focus.y,
                    z: state.focus.z + (clientY - cy) / 14
                };
            },
            dispose: function () {}
        };
    }

    var CameraRig = {
        create: function (opts) {
            opts = opts || {};
            var B = root.BABYLON;
            var scene = opts.scene || null;
            var container = opts.container || null;
            var bus = opts.bus || null;

            if (!B || !B.FreeCamera || !scene) {
                return createNoopCameraRig(opts);
            }

            var camera = new B.FreeCamera('ggMainCamera', new B.Vector3(14, 18, 14), scene);
            camera.fov = (BASE_FOV_DEG * Math.PI) / 180;
            camera.minZ = 0.2;
            camera.maxZ = 260;
            camera.setTarget(new B.Vector3(0, 0.8, 0));
            scene.activeCamera = camera;

            var state = {
                pitch: DEFAULT_PITCH,
                yaw: DEFAULT_YAW,
                distance: DEFAULT_DISTANCE,
                targetDistance: DEFAULT_DISTANCE,
                targetPitch: DEFAULT_PITCH,
                targetYaw: DEFAULT_YAW,
                focus: { x: 0, y: 0, z: 0 },
                lead: { x: 0, z: 0 },
                aimLeadWeight: typeof opts.aimLeadWeight === 'number' ? opts.aimLeadWeight : 2.1,
                shakeTrauma: 0,
                shakeDir: { x: 0, z: 0 },
                punchOffset: { x: 0, y: 0, z: 0 },
                hitStop: 0,
                paused: false,
                pauseMode: 'soft',
                baseFovRad: (BASE_FOV_DEG * Math.PI) / 180,
                fovKick: 0,
                smoothFollow: true,
                screenShakeEnabled: true,
                shakeTime: 0
            };

            var viewW = Math.max(1, (container && container.clientWidth) || opts.width || 960);
            var viewH = Math.max(1, (container && container.clientHeight) || opts.height || 540);
            function refreshViewportSize() {
                if (container) {
                    if (container.clientWidth > 0) viewW = container.clientWidth;
                    if (container.clientHeight > 0) viewH = container.clientHeight;
                }
            }

            var offResize = null;
            if (bus && typeof bus.on === 'function') {
                offResize = bus.on('render:resize', function (d) {
                    if (d && d.width > 0 && d.height > 0) {
                        viewW = d.width;
                        viewH = d.height;
                    }
                });
            }

            var wheelTarget = container;
            var middleDragging = false;
            var dragLastX = 0;
            var dragLastY = 0;

            function onWheel(e) {
                if (state.paused) return;
                if (e && e.cancelable && typeof e.preventDefault === 'function') e.preventDefault();
                var delta = clamp(e.deltaY || 0, -180, 180) * 0.015;
                state.targetDistance = clamp(state.targetDistance + delta, MIN_DISTANCE, MAX_DISTANCE);
            }
            function onMouseDown(e) {
                if (e && e.button === 1) {
                    middleDragging = true;
                    dragLastX = e.clientX;
                    dragLastY = e.clientY;
                    if (typeof e.preventDefault === 'function') e.preventDefault();
                }
            }
            function onMouseMove(e) {
                if (!middleDragging) return;
                var dx = e.clientX - dragLastX;
                var dy = e.clientY - dragLastY;
                dragLastX = e.clientX;
                dragLastY = e.clientY;
                state.targetYaw -= dx * 0.0065;
                state.targetPitch = clamp(state.targetPitch + dy * 0.0045, MIN_PITCH, MAX_PITCH);
            }
            function onMouseUp(e) {
                if (!e || e.button === 1) middleDragging = false;
            }

            if (wheelTarget && typeof wheelTarget.addEventListener === 'function') {
                wheelTarget.addEventListener('wheel', onWheel, { passive: false });
                wheelTarget.addEventListener('mousedown', onMouseDown);
            }
            if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
                window.addEventListener('mousemove', onMouseMove);
                window.addEventListener('mouseup', onMouseUp);
            }

            function syncCameraTransform(shakeX, shakeY, shakeZ) {
                var pausedExtra = state.paused ? 2.2 : 0;
                var dist = state.distance + pausedExtra;
                var horiz = Math.cos(state.pitch) * dist;
                var vert = Math.sin(state.pitch) * dist;

                var fx = state.focus.x + state.lead.x + state.punchOffset.x;
                var fy = state.focus.y + state.punchOffset.y;
                var fz = state.focus.z + state.lead.z + state.punchOffset.z;

                var cx = fx + Math.sin(state.yaw) * horiz + shakeX;
                var cy = fy + vert + shakeY;
                var cz = fz + Math.cos(state.yaw) * horiz + shakeZ;

                camera.position.set(cx, cy, cz);
                camera.setTarget(new B.Vector3(fx + shakeX * 0.35, fy + 0.8 + shakeY * 0.25, fz + shakeZ * 0.35));
                camera.fov = state.baseFovRad + state.fovKick;
            }

            syncCameraTransform(0, 0, 0);

            return {
                camera: camera,
                getState: function () {
                    return {
                        pitch: state.pitch,
                        yaw: state.yaw,
                        distance: state.distance,
                        targetDistance: state.targetDistance,
                        focus: { x: state.focus.x, y: state.focus.y, z: state.focus.z },
                        paused: state.paused,
                        hitStop: state.hitStop
                    };
                },
                isHitStopped: function () { return state.hitStop > 0.001; },
                setZoom: function (dist) {
                    state.targetDistance = clamp(dist, MIN_DISTANCE, MAX_DISTANCE);
                    state.distance = state.targetDistance;
                },
                zoomBy: function (delta) {
                    state.targetDistance = clamp(state.targetDistance + (delta || 0), MIN_DISTANCE, MAX_DISTANCE);
                },
                setAngles: function (pitch, yaw) {
                    if (typeof pitch === 'number' && !isNaN(pitch)) {
                        state.targetPitch = clamp(pitch, MIN_PITCH, MAX_PITCH);
                        state.pitch = state.targetPitch;
                    }
                    if (typeof yaw === 'number' && !isNaN(yaw)) {
                        state.targetYaw = yaw;
                        state.yaw = yaw;
                    }
                    syncCameraTransform(0, 0, 0);
                },
                setPaused: function (paused, mode) {
                    state.paused = !!paused;
                    state.pauseMode = mode || 'soft';
                },
                setFocus: function (x, y, z) {
                    state.focus.x = x || 0;
                    state.focus.y = y || 0;
                    state.focus.z = z || 0;
                    state.lead.x = 0;
                    state.lead.z = 0;
                    syncCameraTransform(0, 0, 0);
                },
                setOptions: function (o) {
                    o = o || {};
                    if (typeof o.smoothFollow === 'boolean') state.smoothFollow = o.smoothFollow;
                    if (typeof o.screenShake === 'boolean') state.screenShakeEnabled = o.screenShake;
                    if (typeof o.aimLeadWeight === 'number') state.aimLeadWeight = clamp(o.aimLeadWeight, 0, 5);
                },
                applyShake: function (amount, dir) {
                    if (!state.screenShakeEnabled) return;
                    var a = Math.max(0, Number(amount) || 0);
                    state.shakeTrauma = clamp(state.shakeTrauma + a * 0.14, 0, 1.5);
                    if (dir && (dir.x || dir.z)) {
                        var len = Math.hypot(dir.x || 0, dir.z || 0) || 1;
                        state.shakeDir.x = (dir.x || 0) / len;
                        state.shakeDir.z = (dir.z || 0) / len;
                    }
                },
                applyPunch: function (vec, force) {
                    if (!vec || !state.screenShakeEnabled) return;
                    var f = typeof force === 'number' ? force : 0.18;
                    state.punchOffset.x = clamp(state.punchOffset.x + (vec.x || 0) * f, -0.7, 0.7);
                    state.punchOffset.z = clamp(state.punchOffset.z + (vec.z || 0) * f, -0.7, 0.7);
                },
                triggerHitStop: function (sec) {
                    state.hitStop = Math.max(state.hitStop, Math.min(0.25, sec || 0));
                },
                update: function (dt, playerPos, playerVel, keys, aimData) {
                    dt = clamp(dt || 0.016, 0.001, 0.08);
                    if (state.hitStop > 0) {
                        state.hitStop = Math.max(0, state.hitStop - dt);
                    }

                    var followLambda = state.smoothFollow ? 10.5 : 42;
                    state.distance = damp(state.distance, state.targetDistance, 9, dt);
                    state.pitch = damp(state.pitch, state.targetPitch, 11, dt);
                    state.yaw = damp(state.yaw, state.targetYaw, 11, dt);

                    if (playerPos) {
                        state.focus.x = damp(state.focus.x, playerPos.x || 0, followLambda, dt);
                        state.focus.y = damp(state.focus.y, playerPos.y || 0, 8.5, dt);
                        state.focus.z = damp(state.focus.z, playerPos.z || 0, followLambda, dt);
                    }

                    // Smooth twin-stick aim lead + velocity lead
                    var desiredLeadX = 0;
                    var desiredLeadZ = 0;
                    if (playerVel) {
                        desiredLeadX += clamp((playerVel.x || 0) * 0.16, -2.4, 2.4);
                        desiredLeadZ += clamp((playerVel.z || 0) * 0.16, -2.4, 2.4);
                    }
                    if (aimData && typeof aimData.aimDirX === 'number' && typeof aimData.aimDirZ === 'number') {
                        desiredLeadX += aimData.aimDirX * state.aimLeadWeight;
                        desiredLeadZ += aimData.aimDirZ * state.aimLeadWeight;
                    }
                    state.lead.x = damp(state.lead.x, clamp(desiredLeadX, -4.4, 4.4), 6.5, dt);
                    state.lead.z = damp(state.lead.z, clamp(desiredLeadZ, -4.4, 4.4), 6.5, dt);

                    // Overdrive subtle FOV kick
                    var targetFovKick = (aimData && aimData.overdriveActive) ? (4.5 * Math.PI / 180) : 0;
                    state.fovKick = damp(state.fovKick, targetFovKick, 7, dt);

                    // Punch spring back
                    state.punchOffset.x = damp(state.punchOffset.x, 0, 18, dt);
                    state.punchOffset.y = damp(state.punchOffset.y, 0, 18, dt);
                    state.punchOffset.z = damp(state.punchOffset.z, 0, 18, dt);

                    // Trauma decay
                    var sx = 0, sy = 0, sz = 0;
                    if (state.shakeTrauma > 0.002 && state.screenShakeEnabled) {
                        state.shakeTime += dt * 42;
                        var amp = Math.min(0.85, state.shakeTrauma * state.shakeTrauma * 0.42);
                        sx = Math.sin(state.shakeTime * 1.3) * amp + state.shakeDir.x * amp * 0.45;
                        sy = Math.cos(state.shakeTime * 1.9) * amp * 0.45;
                        sz = Math.sin(state.shakeTime * 1.6 + 1.1) * amp + state.shakeDir.z * amp * 0.45;
                        state.shakeTrauma = Math.max(0, state.shakeTrauma - dt * 2.4);
                    } else {
                        state.shakeTrauma = 0;
                    }

                    // Optional keyboard turn hints if user holds bracket keys
                    if (keys && !state.paused) {
                        if (keys['BracketLeft']) state.targetYaw += dt * 1.4;
                        if (keys['BracketRight']) state.targetYaw -= dt * 1.4;
                    }

                    syncCameraTransform(sx, sy, sz);
                },
                screenToGround: function (clientX, clientY, planeY, terrain) {
                    refreshViewportSize();
                    var rect = container && container.getBoundingClientRect
                        ? container.getBoundingClientRect()
                        : { left: 0, top: 0, width: viewW, height: viewH };
                    var w = Math.max(1, rect.width || viewW);
                    var h = Math.max(1, rect.height || viewH);
                    var sx = clientX - rect.left;
                    var sy = clientY - rect.top;

                    try {
                        scene.activeCamera = camera;
                        var viewM = camera.getViewMatrix();
                        var projM = camera.getProjectionMatrix();
                        var worldM = B.Matrix.Identity();
                        var nearPt = B.Vector3.Unproject(new B.Vector3(sx, sy, 0), w, h, worldM, viewM, projM);
                        var farPt = B.Vector3.Unproject(new B.Vector3(sx, sy, 1), w, h, worldM, viewM, projM);
                        var dir = farPt.subtract(nearPt);
                        if (Math.abs(dir.y) < 1e-5) return null;

                        var yLevel = typeof planeY === 'number' ? planeY : state.focus.y;
                        var t = (yLevel - nearPt.y) / dir.y;
                        if (t <= 0) return null;

                        var hx = nearPt.x + dir.x * t;
                        var hz = nearPt.z + dir.z * t;
                        var hy = yLevel;

                        if (terrain && typeof terrain.getHeightAt === 'function') {
                            for (var iter = 0; iter < 3; iter++) {
                                var sampledY = terrain.getHeightAt(hx, hz);
                                if (typeof sampledY !== 'number' || isNaN(sampledY)) break;
                                var t2 = (sampledY - nearPt.y) / dir.y;
                                if (t2 <= 0) break;
                                hx = nearPt.x + dir.x * t2;
                                hz = nearPt.z + dir.z * t2;
                                hy = sampledY;
                            }
                        }

                        return { x: hx, y: hy, z: hz };
                    } catch (_) {
                        return null;
                    }
                },
                dispose: function () {
                    if (offResize) { try { offResize(); } catch (_) {} }
                    if (wheelTarget && typeof wheelTarget.removeEventListener === 'function') {
                        wheelTarget.removeEventListener('wheel', onWheel);
                        wheelTarget.removeEventListener('mousedown', onMouseDown);
                    }
                    if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
                        window.removeEventListener('mousemove', onMouseMove);
                        window.removeEventListener('mouseup', onMouseUp);
                    }
                    if (camera && typeof camera.dispose === 'function') {
                        try { camera.dispose(); } catch (_) {}
                    }
                }
            };
        }
    };

    renderNs.CameraRig = CameraRig;
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = CameraRig;
    }
})(typeof globalThis !== 'undefined' ? globalThis : window);
