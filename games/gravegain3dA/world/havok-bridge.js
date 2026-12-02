(function () {
    'use strict';

    /**
     * GraveGainHavok: Havok rigid-body layer for GraveGain 3DA (MIT build,
     * vendored under vendor/havok). Owns a single HP world used ONLY for
     * free-flying bodies: prop debris, rolling barrels, enemy ragdoll
     * chunks. Characters stay on the grid/kinematic controller (turn-based
     * mode needs discrete logic), so Havok can never break movement.
     *
     * Fully inert when WASM is unavailable (file://, old browsers): every
     * public method no-ops and the game plays exactly as before.
     */
    const bridge = {
        ready: false,
        failed: false,
        HP: null,
        world: null,
        bodies: [],
        statics: [],
        maxBodies: 70,
        gravity: -1200,

        // Handle extractor: HP calls return [Result, handle]. Result is an
        // embind enum object (never a number), so handles prove success.
        _h(out) {
            return (out && out[1]) || null;
        },

        init() {
            if (this.ready || this.failed || this._initStarted) return;
            this._initStarted = true;
            try {
                if (typeof window.HavokPhysics !== 'function') { this.failed = true; return; }
                window.HavokPhysics({ locateFile: () => 'vendor/havok/HavokPhysics.wasm' }).then((HP) => {
                    try {
                        const world = this._h(HP.HP_World_Create());
                        if (!world || !HP.MotionType) { this.failed = true; return; }
                        this.HP = HP;
                        this.world = world;
                        HP.HP_World_SetGravity(world, [0, this.gravity, 0]);
                        // Pixel units need a much higher cap than Havok's
                        // 200 m/s default, or everything falls in slow motion.
                        try { HP.HP_World_SetSpeedLimit(world, 3000, 60); } catch (_) {}
                        this.ready = true;
                    } catch (_) { this.failed = true; }
                }).catch(() => { this.failed = true; });
            } catch (_) { this.failed = true; }
        },

        buildLevel(dungeon) {
            if (!this.ready) return;
            try {
                // Drop old statics, then lay one slab per terrace level so
                // debris lands on stairs instead of falling through.
                for (const b of this.statics) {
                    try { this.HP.HP_World_RemoveBody ? this.HP.HP_World_RemoveBody(this.world, b) : null; } catch (_) {}
                    try { this.HP.HP_Body_Release(b); } catch (_) {}
                }
                this.statics = [];
                let maxLv = 0;
                if (dungeon && dungeon.heights) {
                    for (let i = 0; i < dungeon.heights.length; i++) {
                        if (dungeon.heights[i] > maxLv) maxLv = dungeon.heights[i];
                    }
                }
                const stepH = (dungeon && dungeon.stepH) || 24;
                const MT = this.HP.MotionType;
                for (let lv = 0; lv <= Math.min(8, maxLv); lv++) {
                    const shape = this._h(this.HP.HP_Shape_CreateBox([0, lv * stepH - 4, 0], [0, 0, 0, 1], [4000, 4, 4000]));
                    if (!shape) continue;
                    const body = this._h(this.HP.HP_Body_Create());
                    if (!body) continue;
                    this.HP.HP_Body_SetShape(body, shape);
                    this.HP.HP_Body_SetMotionType(body, MT.STATIC);
                    this.HP.HP_World_AddBody(this.world, body, true);
                    this.statics.push(body);
                }
            } catch (_) {}
        },

        clear() {
            if (!this.ready) { this.bodies = []; return; }
            try {
                for (const b of this.bodies) this._release(b, true);
            } catch (_) {}
            this.bodies = [];
        },

        _addBody(mesh, shapeKind, shapeArgs, opts) {
            opts = opts || {};
            if (!this.ready) return null;
            try {
                if (this.bodies.length >= this.maxBodies) {
                    const old = this.bodies.shift();
                    if (old) this._release(old, true);
                }
                const HP = this.HP;
                let shape = null;
                if (shapeKind === 'box') {
                    shape = this._h(HP.HP_Shape_CreateBox([0, 0, 0], [0, 0, 0, 1], shapeArgs));
                } else if (shapeKind === 'sphere') {
                    shape = this._h(HP.HP_Shape_CreateSphere([0, 0, 0], shapeArgs));
                } else if (shapeKind === 'cylinder') {
                    shape = this._h(HP.HP_Shape_CreateCylinder([0, -shapeArgs.h / 2, 0], [0, shapeArgs.h / 2, 0], shapeArgs.r));
                }
                if (!shape) return null;
                const body = this._h(HP.HP_Body_Create());
                if (!body) return null;
                HP.HP_Body_SetShape(body, shape);
                HP.HP_Body_SetMotionType(body, HP.MotionType.DYNAMIC);
                const p = mesh.position;
                HP.HP_Body_SetQTransform(body, [[p.x, p.y, p.z], [mesh.quaternion.x, mesh.quaternion.y, mesh.quaternion.z, mesh.quaternion.w]]);
                if (opts.vel) HP.HP_Body_SetLinearVelocity(body, opts.vel);
                if (opts.angVel) HP.HP_Body_SetAngularVelocity(body, opts.angVel);
                HP.HP_Body_SetLinearDamping(body, opts.linDamp !== undefined ? opts.linDamp : 0.05);
                HP.HP_Body_SetAngularDamping(body, opts.angDamp !== undefined ? opts.angDamp : 0.4);
                HP.HP_World_AddBody(this.world, body, false);
                const rec = { id: body, mesh: mesh, life: opts.life || 3, persistent: !!opts.persistent, scene: opts.scene || null, dispose: opts.dispose !== false };
                this.bodies.push(rec);
                return rec;
            } catch (_) { return null; }
        },

        _release(rec, removeMesh) {
            try {
                if (rec && rec.id) this.HP.HP_Body_Release(rec.id);
            } catch (_) {}
            try {
                if (removeMesh && rec && rec.mesh && rec.scene) rec.scene.remove(rec.mesh);
                if (removeMesh && rec && rec.dispose && rec.mesh) {
                    rec.mesh.traverse(o => {
                        if (o.isMesh) {
                            try { o.geometry.dispose(); } catch (_) {}
                            try {
                                if (Array.isArray(o.material)) o.material.forEach(m => m.dispose && m.dispose());
                                else if (o.material && o.material.dispose) o.material.dispose();
                            } catch (_) {}
                        }
                    });
                }
            } catch (_) {}
        },

        spawnBox(scene, x, y, z, size, color, opts) {
            opts = opts || {};
            if (!this.ready || !scene) return null;
            try {
                const s = size * (0.7 + Math.random() * 0.6);
                const mesh = new THREE.Mesh(
                    new THREE.BoxGeometry(s, s, s),
                    new THREE.MeshStandardMaterial({ color: color, roughness: 0.85 })
                );
                mesh.position.set(x, y, z);
                mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
                scene.add(mesh);
                const sp = opts.speed || 160;
                const rec = this._addBody(mesh, 'box', [s / 2, s / 2, s / 2], {
                    scene: scene,
                    life: opts.life || 3,
                    vel: [
                        (opts.dx || 0) + (Math.random() - 0.5) * sp * 2,
                        (opts.up !== undefined ? opts.up : 160) + Math.random() * 120,
                        (opts.dz || 0) + (Math.random() - 0.5) * sp * 2
                    ],
                    angVel: [(Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9]
                });
                if (!rec) { scene.remove(mesh); return null; }
                return rec;
            } catch (_) { return null; }
        },

        // Prop-type debris burst matching the dungeon palette.
        burstProp(scene, type, x, groundY, z, dir) {
            if (!this.ready || !scene) return 0;
            const palettes = {
                crate: [0x8a5a2b, 0x6b4226, 0xa06a35],
                urn: [0x9a6b3f, 0x3b82f6, 0x7c4a2d],
                rack: [0x292524, 0x9ca3af, 0x44403c],
                rubble: [0x44403c, 0x57534e, 0x292524],
                chest: [0xb45309, 0xfbbf24, 0x92400e],
                barrel: [0x6b4226, 0xef4444, 0x451a03]
            };
            const pal = palettes[type] || palettes.rubble;
            const n = type === 'chest' ? 7 : 5;
            let made = 0;
            for (let i = 0; i < n; i++) {
                const rec = this.spawnBox(scene,
                    x + (Math.random() - 0.5) * 14, groundY + 8 + Math.random() * 10, z + (Math.random() - 0.5) * 14,
                    4 + Math.random() * 5, pal[i % pal.length],
                    { dx: dir ? dir.x * 130 : 0, dz: dir ? dir.z * 130 : 0, speed: 150, life: 2.5 + Math.random() });
                if (rec) made++;
            }
            return made;
        },

        // Enemy ragdoll: torso + head + limbs as free rigid bodies with a
        // matched burst. Reads as a physics death; the existing voxel burst
        // + topple still play alongside.
        spawnRagdoll(scene, x, groundY, z, dir, color) {
            if (!this.ready || !scene) return 0;
            const parts = [
                { kind: 'box', size: [11, 13, 7], dy: 26 },
                { kind: 'sphere', size: 5, dy: 40 },
                { kind: 'box', size: [4, 12, 4], dy: 24, ox: -9 },
                { kind: 'box', size: [4, 12, 4], dy: 24, ox: 9 },
                { kind: 'box', size: [5, 13, 5], dy: 9 }
            ];
            let made = 0;
            for (const pt of parts) {
                try {
                    let mesh, rec;
                    const mx = x + (pt.ox || 0) + (Math.random() - 0.5) * 6;
                    const my = groundY + pt.dy;
                    const mz = z + (Math.random() - 0.5) * 6;
                    if (pt.kind === 'sphere') {
                        mesh = new THREE.Mesh(
                            new THREE.SphereGeometry(pt.size, 8, 6),
                            new THREE.MeshStandardMaterial({ color: color, roughness: 0.8 })
                        );
                        mesh.position.set(mx, my, mz);
                        scene.add(mesh);
                        rec = this._addBody(mesh, 'sphere', pt.size, {
                            scene: scene, life: 3.5,
                            vel: [(dir ? dir.x * 120 : 0) + (Math.random() - 0.5) * 160, 140 + Math.random() * 120, (dir ? dir.z * 120 : 0) + (Math.random() - 0.5) * 160],
                            angVel: [(Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8]
                        });
                    } else {
                        mesh = new THREE.Mesh(
                            new THREE.BoxGeometry(pt.size[0], pt.size[1], pt.size[2]),
                            new THREE.MeshStandardMaterial({ color: color, roughness: 0.85 })
                        );
                        mesh.position.set(mx, my, mz);
                        mesh.rotation.set(Math.random() * 3, Math.random() * 3, 0);
                        scene.add(mesh);
                        rec = this._addBody(mesh, 'box', [pt.size[0] / 2, pt.size[1] / 2, pt.size[2] / 2], {
                            scene: scene, life: 3.5,
                            vel: [(dir ? dir.x * 120 : 0) + (Math.random() - 0.5) * 160, 140 + Math.random() * 120, (dir ? dir.z * 120 : 0) + (Math.random() - 0.5) * 160],
                            angVel: [(Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8]
                        });
                    }
                    if (!rec) { try { scene.remove(mesh); } catch (_) {} } else made++;
                } catch (_) {}
            }
            return made;
        },

        // Adopt a live prop (barrel) as a persistent rollable body.
        adoptProp(scene, prop, shapeKind, shapeArgs) {
            if (!this.ready || !scene || !prop || !prop.group3d) return null;
            try {
                for (const b of this.bodies) {
                    if (b.mesh === prop.group3d) return b;
                }
                const mesh = prop.group3d;
                const body = this._h(this.HP.HP_Body_Create());
                if (!body) return null;
                let shape = null;
                if (shapeKind === 'cylinder') {
                    // Prop meshes sit base-on-floor, so span the shape
                    // upward from the origin (pivot at the contact patch).
                    const y0 = shapeArgs.y0 || 0, y1 = (shapeArgs.y1 !== undefined ? shapeArgs.y1 : 30);
                    shape = this._h(this.HP.HP_Shape_CreateCylinder([0, y0, 0], [0, y1, 0], shapeArgs.r));
                } else {
                    shape = this._h(this.HP.HP_Shape_CreateBox([0, 0, 0], [0, 0, 0, 1], shapeArgs));
                }
                if (!shape) return null;
                this.HP.HP_Body_SetShape(body, shape);
                this.HP.HP_Body_SetMotionType(body, this.HP.MotionType.DYNAMIC);
                const p = mesh.position;
                this.HP.HP_Body_SetQTransform(body, [[p.x, p.y, p.z], [0, 0, 0, 1]]);
                this.HP.HP_Body_SetLinearDamping(body, 0.6);
                this.HP.HP_Body_SetAngularDamping(body, 0.8);
                this.HP.HP_World_AddBody(this.world, body, false);
                const rec = { id: body, mesh: mesh, life: 1e9, persistent: true, scene: scene, dispose: false };
                this.bodies.push(rec);
                return rec;
            } catch (_) { return null; }
        },

        // Detach a body by mesh (prop broken/picked up). Keeps the mesh.
        releaseMesh(mesh) {
            if (!this.ready || !mesh) return;
            try {
                for (let i = this.bodies.length - 1; i >= 0; i--) {
                    if (this.bodies[i].mesh === mesh) {
                        const rec = this.bodies.splice(i, 1)[0];
                        this._release(rec, false);
                    }
                }
            } catch (_) {}
        },

        // Shove a body by mesh (player bumping barrels). Capped like a kick.
        shoveMesh(mesh, vx, vz, cap, spinR) {
            if (!this.ready || !mesh) return;
            try {
                for (const b of this.bodies) {
                    if (b.mesh === mesh && b.persistent) {
                        this.shove(b, vx, vz, cap, spinR);
                        return;
                    }
                }
            } catch (_) {}
        },

        // Shove a body (player bumping barrels). Capped like a kick.
        // spinR rolls it without slipping: omega = (up x v) / r.
        shove(rec, vx, vz, cap, spinR) {
            if (!this.ready || !rec || !rec.id) return;
            try {
                const capV = cap || 150;
                const l = Math.hypot(vx, vz) || 1;
                const k = Math.min(1, capV / l);
                this.HP.HP_Body_SetLinearVelocity(rec.id, [vx * k, 0, vz * k]);
                if (spinR > 0) {
                    this.HP.HP_Body_SetAngularVelocity(rec.id, [(vz * k) / spinR, 0, -(vx * k) / spinR]);
                }
            } catch (_) {}
        },

        step(dt) {
            if (!this.ready || !(dt > 0.0005)) return;
            try {
                if (this.bodies.length === 0) return;
                this.HP.HP_World_Step(this.world, Math.min(dt, 1 / 30));
                for (let i = this.bodies.length - 1; i >= 0; i--) {
                    const b = this.bodies[i];
                    if (!b.persistent) b.life -= dt;
                    let dead = b.life <= 0;
                    try {
                        const qt = this._h(this.HP.HP_Body_GetQTransform(b.id));
                        if (qt && qt[0][1] < -300) dead = true;
                    } catch (_) {}
                    if (dead) {
                        this.bodies.splice(i, 1);
                        this._release(b, true);
                    }
                }
            } catch (_) {}
        },

        sync() {
            if (!this.ready || this.bodies.length === 0) return;
            try {
                for (const b of this.bodies) {
                    const qt = this._h(this.HP.HP_Body_GetQTransform(b.id));
                    if (!qt || !qt[0] || !qt[1]) continue;
                    b.mesh.position.set(qt[0][0], qt[0][1], qt[0][2]);
                    b.mesh.quaternion.set(qt[1][0], qt[1][1], qt[1][2], qt[1][3]);
                }
            } catch (_) {}
        }
    };

    window.GraveGainHavok = bridge;
})();
