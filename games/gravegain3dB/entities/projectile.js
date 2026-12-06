(function () {
    'use strict';

const ProceduralTextures = window.GraveGainProceduralTextures;

function surfaceContactTime(start, delta, surface, padding) {
    let enter = 0;
    let exit = 1;
    const bounds = [[surface.minX, surface.maxX], [surface.bottom, surface.top], [surface.minZ, surface.maxZ]];
    for (let axis = 0; axis < 3; axis++) {
        const min = bounds[axis][0] - padding;
        const max = bounds[axis][1] + padding;
        if (Math.abs(delta[axis]) < 1e-8) {
            if (start[axis] < min || start[axis] > max) return null;
            continue;
        }
        const a = (min - start[axis]) / delta[axis];
        const b = (max - start[axis]) / delta[axis];
        enter = Math.max(enter, Math.min(a, b));
        exit = Math.min(exit, Math.max(a, b));
        if (enter > exit) return null;
    }
    return enter;
}

class Projectile {
    constructor(x, y, z, vx, vy, vz, dmg, isPlayer, color = 0xa855f7, type = 'magic') {
        this.x = x;
        this.y = y;
        this.z = z;
        this.previousX = x;
        this.previousY = y;
        this.previousZ = z;
        this.vx = vx;
        this.vy = vy;
        this.vz = vz;
        this.dmg = dmg;
        this.isPlayer = isPlayer;
        this.color = color;
        this.type = type;
        this.life = 2.5;
        this.radius = type === 'grenade' ? 12 : (type === 'launcher' ? 10 : 8);
        this.dead = false;
        this.collisionImpact = false;
        this.fuse = type === 'grenade' ? 1.35 : (type === 'launcher' ? 2.4 : 0);

        this.mesh = new THREE.Mesh(
            new THREE.SphereGeometry(type === 'grenade' ? 5 : (type === 'launcher' ? 4 : 2.5), 10, 8),
            new THREE.MeshBasicMaterial({ color })
        );
        this.mesh.position.set(x, y, z);
        // Visual-only dressing: hot white core + additive halo shell so bolts
        // read at distance. Gameplay fields (dmg/radius/fuse) are untouched.
        try {
            const coreGeo = new THREE.SphereGeometry(type === 'grenade' ? 2.2 : 1.2, 8, 6);
            this.coreMesh = new THREE.Mesh(coreGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
            this.mesh.add(this.coreMesh);
            const haloGeo = new THREE.SphereGeometry(type === 'grenade' ? 8 : (type === 'launcher' ? 6.5 : 4.6), 10, 8);
            this.haloMesh = new THREE.Mesh(haloGeo, new THREE.MeshBasicMaterial({
                color, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false
            }));
            this.mesh.add(this.haloMesh);
            // Grenades get a blinking-pair beacon so the fuse reads visually.
            if (type === 'grenade' || type === 'launcher') {
                this.beaconMesh = new THREE.Mesh(
                    new THREE.SphereGeometry(1.4, 6, 6),
                    new THREE.MeshBasicMaterial({ color: 0xff2222 })
                );
                this.beaconMesh.position.set(0, 5.5, 0);
                this.mesh.add(this.beaconMesh);
            } else {
                this.beaconMesh = null;
            }
            // Motion-streak the shell along the travel axis (visual only).
            const speed = Math.hypot(vx, vy, vz) || 1;
            this.haloMesh.scale.set(0.8, 0.8, 1 + Math.min(1.6, speed / 500));
        } catch (_) {
            this.coreMesh = null;
            this.haloMesh = null;
            this.beaconMesh = null;
        }
    }

    update(dt, tilemap) {
        this.collisionImpact = false;
        if (this.type === 'grenade' || this.type === 'launcher') {
            this.fuse -= dt;
            this.vy -= (this.type === 'grenade' ? 420 : 220) * dt;
        }
        this.life -= dt;
        if (this.life <= 0 || ((this.type === 'grenade' || this.type === 'launcher') && this.fuse <= 0)) {
            this.dead = true;
            return;
        }

        const startX = this.x;
        const startY = this.y;
        const startZ = this.z;
        this.previousX = startX;
        this.previousY = startY;
        this.previousZ = startZ;
        let dx = this.vx * dt;
        let dy = this.vy * dt;
        let dz = this.vz * dt;
        this.x += dx;
        this.y += dy;
        this.z += dz;
        if ((this.type === 'grenade' || this.type === 'launcher') && this.y <= this.radius * 0.5) {
            const groundY = this.radius * 0.5;
            const impactT = dy < 0 ? THREE.MathUtils.clamp((startY - groundY) / -dy, 0, 1) : 1;
            dx *= impactT;
            dy *= impactT;
            dz *= impactT;
            this.x = startX + dx;
            this.y = groundY;
            this.z = startZ + dz;
            this.dead = true;
            this.collisionImpact = true;
        }

        // Sweep the full frame movement in short steps, so a fast projectile
        // cannot skip a wall tile during a long or low-frame-rate update.
        const grid = tilemap?.grid;
        if (grid) {
            const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 12));
            const isExplosive = this.type === 'grenade' || this.type === 'launcher';
            for (let i = 1; i <= steps; i++) {
                const t = i / steps;
                const sampleX = startX + dx * t;
                const sampleY = startY + dy * t;
                const sampleZ = startZ + dz * t;
                const tx = Math.floor(sampleX / 48);
                const tz = Math.floor(sampleZ / 48);
                const outOfBounds = tx < 0 || tx >= tilemap.gridSize || tz < 0 || tz >= tilemap.gridSize;
                const cell = outOfBounds ? 1 : grid[tx]?.[tz];
                if (outOfBounds || ((cell === 1 || cell === 6) && (!isExplosive || sampleY <= (tilemap.arena?.ceiling || tilemap.ceiling || 124)))) {
                    this.x = sampleX;
                    this.y = sampleY;
                    this.z = sampleZ;
                    this.dead = true;
                    this.collisionImpact = true;
                    break;
                }
            }
        }
        if (tilemap?.arena) {
            const start = [startX, startY, startZ];
            const delta = [this.x - startX, this.y - startY, this.z - startZ];
            const padding = this.type === 'grenade' ? 5 : this.type === 'launcher' ? 4 : 2.5;
            let contact = Infinity;
            for (const surface of tilemap.arena.surfaces) {
                const time = surfaceContactTime(start, delta, surface, padding);
                if (time !== null) contact = Math.min(contact, time);
            }
            if (Number.isFinite(contact)) {
                this.x = startX + delta[0] * contact;
                this.y = startY + delta[1] * contact;
                this.z = startZ + delta[2] * contact;
                this.dead = true;
                this.collisionImpact = true;
            }
        }
        this.mesh.position.set(this.x, this.y, this.z);
        // Visual-only pulse: halo breathes, grenade beacon blinks faster as
        // the fuse runs down. Positions/velocities are untouched.
        try {
            if (this.haloMesh) {
                const t = (typeof performance !== 'undefined' ? performance.now() : 0) * 0.012;
                const pulse = 1 + Math.sin(t) * 0.12;
                this.haloMesh.scale.x = 0.8 * pulse;
                this.haloMesh.scale.y = 0.8 * pulse;
            }
            if (this.beaconMesh) {
                const urgency = this.fuse > 0 ? Math.max(4, 14 - this.fuse * 8) : 10;
                const t = (typeof performance !== 'undefined' ? performance.now() : 0) * 0.001 * urgency;
                this.beaconMesh.visible = Math.sin(t) > -0.2;
            }
        } catch (_) {}
    }

    dispose() {
        if (this.mesh) {
            try {
                if (this.coreMesh) {
                    if (this.coreMesh.geometry) this.coreMesh.geometry.dispose();
                    if (this.coreMesh.material) this.coreMesh.material.dispose();
                }
                if (this.haloMesh) {
                    if (this.haloMesh.geometry) this.haloMesh.geometry.dispose();
                    if (this.haloMesh.material) this.haloMesh.material.dispose();
                }
                if (this.beaconMesh) {
                    if (this.beaconMesh.geometry) this.beaconMesh.geometry.dispose();
                    if (this.beaconMesh.material) this.beaconMesh.material.dispose();
                }
            } catch (_) {}
            if (this.mesh.geometry) this.mesh.geometry.dispose();
            if (this.mesh.material) this.mesh.material.dispose();
            this.mesh = null;
        }
    }
}

class DungeonProp {
    constructor(x, z, type = 'crate') {
        this.x = x;
        this.z = z;
        this.type = type;
        this.hp = type === 'chest' ? 1 : 15;
        this.radius = type === 'pillar' ? 14 : 16;
        this.broken = false;
        this.group3d = new THREE.Group();

        if (type === 'pillar') {
            // Grand-hall colonnade column: stone shaft + base + capital.
            // Solid (radius set above) so runs route around, not through.
            const stone = new THREE.MeshStandardMaterial({ color: 0x3f4450, metalness: 0, roughness: 0.95 });
            const trim = new THREE.MeshStandardMaterial({ color: 0x2c2f38, metalness: 0.1, roughness: 0.9 });
            const shaft = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 8, 88, 10), stone);
            shaft.position.y = 44 + 6;
            this.group3d.add(shaft);
            const base = new THREE.Mesh(new THREE.BoxGeometry(20, 12, 20), trim);
            base.position.y = 6;
            this.group3d.add(base);
            const cap = new THREE.Mesh(new THREE.BoxGeometry(18, 10, 18), trim);
            cap.position.y = 88 + 11;
            this.group3d.add(cap);
            const band = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 7.5, 2.6, 10),
                new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x67e8f9, emissiveIntensity: 0.85 }));
            band.position.y = 64;
            this.group3d.add(band);
        } else if (type === 'crate') {
            const geo = new THREE.BoxGeometry(20, 20, 20);
            const mat = new THREE.MeshStandardMaterial({
                map: ProceduralTextures.createWoodCrateTexture(),
                roughness: 0.8
            });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.y = 10;
            this.group3d.add(mesh);
            // Visual-only dressing: iron corner battens + nail heads.
            const battenMat = new THREE.MeshStandardMaterial({ color: 0x3a3a3f, metalness: 0.7, roughness: 0.45 });
            [-9.4, 9.4].forEach(px => [-9.4, 9.4].forEach(pz => {
                const batten = new THREE.Mesh(new THREE.BoxGeometry(1.6, 20.4, 1.6), battenMat);
                batten.position.set(px, 10, pz);
                this.group3d.add(batten);
            }));
            const nailMat = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, metalness: 0.85, roughness: 0.3 });
            [-6, 6].forEach(py => {
                const nail = new THREE.Mesh(new THREE.SphereGeometry(0.7, 6, 6), nailMat);
                nail.position.set(0, 10 + py, 10.2);
                this.group3d.add(nail);
            });
        } else if (type === 'chest') {
            const geo = new THREE.BoxGeometry(24, 16, 18);
            const mat = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.4, roughness: 0.4 });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.y = 8;
            this.group3d.add(mesh);
            // Visual-only dressing: lid slab, iron bands, lock plate + seam glow.
            const lid = new THREE.Mesh(new THREE.BoxGeometry(25, 3.5, 19),
                new THREE.MeshStandardMaterial({ color: 0x92400e, metalness: 0.35, roughness: 0.45 }));
            lid.position.y = 17.5;
            this.group3d.add(lid);
            const bandMat = new THREE.MeshStandardMaterial({ color: 0x44403c, metalness: 0.8, roughness: 0.35 });
            [-7, 7].forEach(px => {
                const band = new THREE.Mesh(new THREE.BoxGeometry(1.6, 19.5, 18.6), bandMat);
                band.position.set(px, 8.5, 0);
                this.group3d.add(band);
            });
            const lock = new THREE.Mesh(new THREE.BoxGeometry(4, 6, 2), new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.9 }));
            lock.position.set(0, 8, 9.5);
            this.group3d.add(lock);
            const seam = new THREE.Mesh(new THREE.BoxGeometry(20, 0.7, 0.7),
                new THREE.MeshBasicMaterial({ color: 0xfde68a }));
            seam.position.set(0, 15.6, 9.2);
            this.group3d.add(seam);
        }

        // Terrace ground offset (3dA prop pattern): rest the prop on the
        // dungeon floor height. The runtime may overwrite position.y with
        // the room's floor height afterwards; both resolve to the same value
        // on room tiles. Falls back to 0 when no heights exist yet.
        this.gy = 0;
        try {
            const game = window.GraveGainGame;
            const PC = window.GraveGainPhysicsController;
            if (game?.dungeon && PC?.groundHeightAt) {
                this.gy = PC.groundHeightAt(game.dungeon, x, z) || 0;
            }
        } catch (_) { this.gy = 0; }
        this.group3d.position.set(x, this.gy, z);
    }

    destroy() {
        if (window.GraveGainGame) window.GraveGainGame.scene.remove(this.group3d);
    }
}

    window.GraveGainProjectile = Projectile;
    window.GraveGainDungeonProp = DungeonProp;
})();
