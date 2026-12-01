(function () {
    'use strict';

const ProceduralTextures = window.GraveGainProceduralTextures;

class Projectile {
    constructor(x, y, z, vx, vy, vz, dmg, isPlayer, color = 0xa855f7, type = 'magic') {
        this.x = x;
        this.y = y;
        this.z = z;
        this.vx = vx;
        this.vy = vy;
        this.vz = vz;
        this.dmg = dmg;
        this.isPlayer = isPlayer;
        this.color = color;
        this.type = type;
        this.life = 2.5;
        this.radius = 8;
        this.dead = false;
        this.grav = 0;
        this.bounces = 0;

        this.mesh = new THREE.Mesh(
            new THREE.SphereGeometry(2.5, 8, 8),
            new THREE.MeshBasicMaterial({ color })
        );
        this.mesh.position.set(x, y, z);
    }

    update(dt, tilemap) {
        this.life -= dt;
        if (this.life <= 0) {
            this.dead = true;
            return;
        }

        if (this.grav) this.vy -= this.grav * dt;
        const px = this.x;
        const pz = this.z;
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.z += this.vz * dt;
        if (this.y < 0.5) {
            this.y = 0.5;
            this.vy = Math.abs(this.vy) * 0.4;
            this.vx *= 0.7;
            this.vz *= 0.7;
            this.bounces++;
            if (this.bounces > 2) this.dead = true;
        }
        this.mesh.position.set(this.x, this.y, this.z);

        // Tile collision: glance off once, then break up.
        const tx = Math.floor(this.x / 48);
        const tz = Math.floor(this.z / 48);
        if (tilemap && tilemap.grid && tilemap.grid[tx] && (tilemap.grid[tx][tz] === 1 || tilemap.grid[tx][tz] === 6)) {
            if (this.bounces < 1 && this.grav && tilemap.grid[tx][tz] === 1) {
                this.x = px;
                this.z = pz;
                const xSideClear = tilemap.grid[Math.floor(this.x / 48)] && tilemap.grid[Math.floor(this.x / 48)][tz] !== 1;
                if (xSideClear) this.vz = -this.vz * 0.4;
                else this.vx = -this.vx * 0.4;
                this.vy = Math.abs(this.vy) * 0.4 + 40;
                this.bounces++;
            } else {
                this.dead = true;
            }
        }
    }

    dispose() {
        if (this.mesh) {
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
        this.radius = 16;
        this.broken = false;
        this.group3d = new THREE.Group();

        if (type === 'crate') {
            const geo = new THREE.BoxGeometry(20, 20, 20);
            const mat = new THREE.MeshStandardMaterial({
                map: ProceduralTextures.createWoodCrateTexture(),
                roughness: 0.8
            });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.y = 10;
            this.group3d.add(mesh);
        } else if (type === 'chest') {
            const geo = new THREE.BoxGeometry(24, 16, 18);
            const mat = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.4, roughness: 0.4 });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.y = 8;
            this.group3d.add(mesh);

            const lock = new THREE.Mesh(new THREE.BoxGeometry(4, 6, 2), new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.9 }));
            lock.position.set(0, 8, 9.5);
            this.group3d.add(lock);
        } else if (type === 'urn') {
            const clay = new THREE.MeshStandardMaterial({ color: 0x9a6b3f, roughness: 0.85 });
            const trim = new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x1d4ed8, emissiveIntensity: 0.4, roughness: 0.5 });
            const belly = new THREE.Mesh(new THREE.SphereGeometry(9, 10, 8), clay);
            belly.position.y = 8;
            belly.scale.set(1, 1.25, 1);
            this.group3d.add(belly);
            const rim = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 5, 2.5, 10), trim);
            rim.position.y = 18;
            this.group3d.add(rim);
        } else if (type === 'barrel') {
            const wood = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.85 });
            const band = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x7f1d1d, emissiveIntensity: 0.7, roughness: 0.5 });
            const body = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 18, 10), wood);
            body.position.y = 9;
            this.group3d.add(body);
            [-5, 5].forEach(y => {
                const hoop = new THREE.Mesh(new THREE.TorusGeometry(9.2, 1, 6, 14), band);
                hoop.position.y = 9 + y;
                hoop.rotation.x = Math.PI / 2;
                this.group3d.add(hoop);
            });
            const mark = new THREE.Mesh(new THREE.SphereGeometry(2.2, 8, 8), band);
            mark.position.set(0, 9, 9.2);
            this.group3d.add(mark);
        } else if (type === 'rack') {
            const dark = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.9 });
            const steel = new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.8, roughness: 0.35 });
            [-7, 7].forEach(x => {
                const post = new THREE.Mesh(new THREE.BoxGeometry(2.5, 26, 2.5), dark);
                post.position.set(x, 13, 0);
                this.group3d.add(post);
            });
            const rail = new THREE.Mesh(new THREE.BoxGeometry(18, 2, 2), dark);
            rail.position.y = 24;
            this.group3d.add(rail);
            [-4.5, 0, 4.5].forEach((x, i) => {
                const blade = new THREE.Mesh(new THREE.BoxGeometry(1.2, 16 - i * 2, 0.5), steel);
                blade.position.set(x, 14, 0);
                blade.rotation.z = 0.15 * (i - 1);
                this.group3d.add(blade);
            });
        } else if (type === 'rubble') {
            const stone = new THREE.MeshStandardMaterial({ color: 0x44403c, roughness: 0.95 });
            [[0, 3, 0, 9], [7, 2, 3, 6], [-6, 2, -3, 5]].forEach(([x, y, z, s]) => {
                const rock = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.7, s), stone);
                rock.position.set(x, y, z);
                rock.rotation.y = x;
                this.group3d.add(rock);
            });
        }

        this.group3d.position.set(x, 0, z);
    }

    destroy() {
        if (window.GraveGainGame) window.GraveGainGame.scene.remove(this.group3d);
    }
}

    window.GraveGainProjectile = Projectile;
    window.GraveGainDungeonProp = DungeonProp;
})();
