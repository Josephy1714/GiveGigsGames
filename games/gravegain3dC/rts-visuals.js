import {
    Color3,
    DynamicTexture,
    MeshBuilder,
    StandardMaterial,
    TransformNode,
    Vector3
} from './vendor/babylon-arena.js';

const _tmpVec = new Vector3();

/**
 * Project a 3D world position to 2D canvas-local and viewport coordinates
 * without requiring BABYLON.Matrix.Identity().
 */
export function projectToScreen(worldPos, scene, rect) {
    const cam = scene.activeCamera;
    if (cam) {
        const forward = cam.getDirection(new Vector3(0, 0, 1));
        const dx = worldPos.x - cam.position.x;
        const dy = worldPos.y - cam.position.y;
        const dz = worldPos.z - cam.position.z;
        if (dx * forward.x + dy * forward.y + dz * forward.z <= 0.1) {
            return { x: -9999, y: -9999, clientX: -9999, clientY: -9999, visible: false };
        }
    }
    Vector3.TransformCoordinatesToRef
        ? Vector3.TransformCoordinatesToRef(worldPos, scene.getTransformMatrix(), _tmpVec)
        : _tmpVec.copyFrom(Vector3.TransformCoordinates(worldPos, scene.getTransformMatrix()));
    const visible = _tmpVec.z >= -1 && _tmpVec.z <= 1;
    const x = (_tmpVec.x * 0.5 + 0.5) * rect.width;
    const y = (0.5 - _tmpVec.y * 0.5) * rect.height;
    return {
        x,
        y,
        clientX: rect.left + x,
        clientY: rect.top + y,
        visible
    };
}

/**
 * Creates a crisp tactical grid floor material for RTS mode so map scale,
 * lanes, and 2-unit build snapping read immediately.
 */
export function createRTSFloorMaterial(scene) {
    const tex = new DynamicTexture('rts-grid-tex', { width: 512, height: 512 }, scene, true);
    const ctx = tex.getContext();
    ctx.fillStyle = '#0d1522';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle steel panel quadrants
    ctx.fillStyle = '#101b2c';
    ctx.fillRect(10, 10, 236, 236);
    ctx.fillRect(266, 266, 236, 236);

    // Sub-grid lines (4 subdivisions per tile)
    ctx.strokeStyle = 'rgba(38, 104, 138, 0.28)';
    ctx.lineWidth = 2;
    for (let i = 1; i < 4; i++) {
        const p = i * 128;
        ctx.beginPath();
        ctx.moveTo(p, 0); ctx.lineTo(p, 512);
        ctx.moveTo(0, p); ctx.lineTo(512, p);
        ctx.stroke();
    }

    // Major tile border
    ctx.strokeStyle = 'rgba(0, 212, 255, 0.34)';
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 0, 512, 512);

    // Tactical intersection pips
    ctx.fillStyle = 'rgba(0, 240, 255, 0.55)';
    ctx.fillRect(0, 0, 10, 10);
    ctx.fillRect(502, 0, 10, 10);
    ctx.fillRect(0, 502, 10, 10);
    ctx.fillRect(502, 502, 10, 10);

    tex.wrapU = 1;
    tex.wrapV = 1;
    tex.anisotropicFilteringLevel = 4;
    tex.update();

    const mat = new StandardMaterial('rts-floor-mat', scene);
    mat.diffuseTexture = tex;
    mat.diffuseTexture.uScale = 16;
    mat.diffuseTexture.vScale = 16;
    mat.specularColor = new Color3(0.06, 0.1, 0.15);
    mat.specularPower = 32;
    mat.emissiveColor = new Color3(0.015, 0.03, 0.05);
    return mat;
}

function makeMat(scene, name, diff, emis, spec = [0.22, 0.28, 0.34]) {
    const mat = new StandardMaterial(name, scene);
    mat.diffuseColor = new Color3(...diff);
    mat.emissiveColor = new Color3(...emis);
    mat.specularColor = new Color3(...spec);
    mat.specularPower = 48;
    return mat;
}

/**
 * Builds distinct StarCraft / C&C style building silhouettes for command,
 * barracks, depot, and turret.
 */
export function createRTSBuildingModel(scene, kind, team) {
    const friendly = team === 'friendly';
    const uid = Math.random().toString(36).slice(2, 8);
    const root = new TransformNode(`rts_${team}_${kind}_${uid}`, scene);
    const visualRoot = new TransformNode(`rts_vis_${kind}_${uid}`, scene);
    visualRoot.parent = root;

    const bodyMat = makeMat(
        scene,
        `rts-b-${kind}-${uid}`,
        friendly ? [0.16, 0.27, 0.37] : [0.29, 0.13, 0.16],
        friendly ? [0.03, 0.11, 0.16] : [0.14, 0.03, 0.04]
    );
    const darkMat = makeMat(
        scene,
        `rts-d-${kind}-${uid}`,
        [0.09, 0.12, 0.17],
        [0.02, 0.03, 0.05]
    );
    const trimMat = new StandardMaterial(`rts-t-${kind}-${uid}`, scene);
    trimMat.diffuseColor = friendly ? new Color3(0.1, 0.9, 1) : new Color3(1, 0.28, 0.18);
    trimMat.emissiveColor = friendly ? new Color3(0.08, 0.95, 0.92) : new Color3(1, 0.22, 0.12);
    trimMat.disableLighting = true;

    const pickMeshes = [];
    const addBox = (name, mat, x, y, z, w, h, d, parent = visualRoot) => {
        const m = MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene);
        m.position.set(x, y, z);
        m.parent = parent;
        m.material = mat;
        m.isPickable = true;
        pickMeshes.push(m);
        return m;
    };
    const addCyl = (name, mat, x, y, z, dTop, dBot, h, tess = 12, parent = visualRoot) => {
        const m = MeshBuilder.CreateCylinder(name, { diameterTop: dTop, diameterBottom: dBot, height: h, tessellation: tess }, scene);
        m.position.set(x, y, z);
        m.parent = parent;
        m.material = mat;
        m.isPickable = true;
        pickMeshes.push(m);
        return m;
    };

    let turretHead = null;
    let beaconMesh = null;
    let footprintRadius = 4.2;

    if (kind === 'command') {
        footprintRadius = 5.4;
        addBox('cmd pad', darkMat, 0, 0.35, 0, 9.6, 0.7, 8.6);
        addBox('cmd hull', bodyMat, 0, 1.35, 0, 7.2, 1.4, 6.4);
        addBox('cmd bridge', bodyMat, 0, 2.55, -0.4, 4.4, 1.1, 3.8);
        const dome = MeshBuilder.CreateSphere('cmd dome', { diameter: 2.8, segments: 12 }, scene);
        dome.position.set(0, 3.1, 0.4);
        dome.scaling.set(1, 0.55, 1);
        dome.parent = visualRoot;
        dome.material = trimMat;
        dome.isPickable = true;
        pickMeshes.push(dome);

        const ring = MeshBuilder.CreateTorus('cmd ring', { diameter: 6.4, thickness: 0.16, tessellation: 24 }, scene);
        ring.position.y = 0.76;
        ring.parent = visualRoot;
        ring.material = trimMat;
        ring.isPickable = true;
        pickMeshes.push(ring);

        for (const sx of [-3.9, 3.9]) {
            for (const sz of [-3.4, 3.4]) {
                addBox('cmd pylon', bodyMat, sx, 1.4, sz, 0.9, 2.2, 0.9);
                addBox('cmd pylon cap', trimMat, sx, 2.55, sz, 0.65, 0.25, 0.65);
            }
        }

        turretHead = new TransformNode(`cmd radar ${uid}`, scene);
        turretHead.parent = visualRoot;
        turretHead.position.set(-1.3, 3.4, -0.8);
        addBox('radar mast', darkMat, 0, 0.4, 0, 0.28, 0.8, 0.28, turretHead);
        const dish = addBox('radar dish', trimMat, 0, 0.95, 0.1, 1.5, 0.7, 0.18, turretHead);
        dish.rotation.x = -0.35;
    } else if (kind === 'barracks') {
        footprintRadius = 4.4;
        const dir = friendly ? 1 : -1;
        addBox('rax pad', darkMat, 0, 0.3, 0, 7.4, 0.6, 6.6);
        addBox('rax hangar', bodyMat, 0, 1.5, -dir * 0.3, 6.0, 2.0, 4.8);
        // Structural roof ribs
        for (const ox of [-2.0, 0, 2.0]) {
            addBox('rax rib', darkMat, ox, 2.62, -dir * 0.3, 0.6, 0.35, 5.1);
        }
        // Exit bay facing the battlefront
        addBox('rax bay frame', darkMat, 0, 1.15, dir * 2.25, 3.2, 1.7, 0.9);
        addBox('rax bay glow', trimMat, 0, 0.95, dir * 2.65, 2.4, 1.1, 0.18);
        // Twin comm masts + production beacon
        addCyl('rax mast L', darkMat, -2.5, 2.8, -dir * 1.9, 0.12, 0.22, 2.0, 8);
        addCyl('rax mast R', darkMat, 2.5, 2.8, -dir * 1.9, 0.12, 0.22, 2.0, 8);
        beaconMesh = MeshBuilder.CreateSphere('rax beacon', { diameter: 0.55, segments: 8 }, scene);
        beaconMesh.position.set(0, 2.95, -dir * 1.8);
        beaconMesh.parent = visualRoot;
        beaconMesh.material = trimMat;
        beaconMesh.isPickable = true;
        pickMeshes.push(beaconMesh);
    } else if (kind === 'depot') {
        footprintRadius = 3.4;
        addBox('depot pad', darkMat, 0, 0.28, 0, 5.4, 0.56, 5.4);
        addBox('depot frame', bodyMat, 0, 0.9, 0, 4.4, 0.7, 4.4);
        for (const [ox, oz] of [[-1.15, -0.9], [1.15, -0.9], [0, 1.15]]) {
            addCyl('depot silo', bodyMat, ox, 1.65, oz, 1.35, 1.45, 1.5, 12);
            addCyl('depot cap', trimMat, ox, 2.45, oz, 0.9, 1.25, 0.22, 12);
        }
    } else {
        // Turret
        footprintRadius = 2.9;
        addBox('turret pad', darkMat, 0, 0.34, 0, 4.5, 0.68, 4.5);
        addCyl('turret base', bodyMat, 0, 1.15, 0, 2.3, 2.9, 1.1, 8);
        const collar = MeshBuilder.CreateTorus('turret collar', { diameter: 2.5, thickness: 0.16, tessellation: 18 }, scene);
        collar.position.y = 1.68;
        collar.parent = visualRoot;
        collar.material = trimMat;
        collar.isPickable = true;
        pickMeshes.push(collar);

        turretHead = new TransformNode(`turret_head_${uid}`, scene);
        turretHead.parent = visualRoot;
        turretHead.position.set(0, 2.1, 0);
        addBox('turret housing', bodyMat, 0, 0, -0.1, 1.75, 0.95, 2.1, turretHead);
        addBox('turret sensor', trimMat, 0, 0.56, 0.2, 0.65, 0.22, 0.75, turretHead);
        for (const sx of [-0.42, 0.42]) {
            const barrel = addCyl('turret barrel', darkMat, sx, 0.02, 1.45, 0.16, 0.2, 1.65, 8, turretHead);
            barrel.rotation.x = Math.PI / 2;
            const tip = addCyl('turret tip', trimMat, sx, 0.02, 2.28, 0.18, 0.18, 0.18, 8, turretHead);
            tip.rotation.x = Math.PI / 2;
        }
    }

    return {
        root,
        visualRoot,
        pickMeshes,
        turretHead,
        beaconMesh,
        bodyMat,
        trimMat,
        footprintRadius
    };
}

/**
 * Creates a pickable cluster of jagged blue-cyan mineral crystals (replaces
 * missing MeshBuilder.CreatePolyhedron).
 */
export function createRTSMineralCluster(scene, x, z) {
    const patch = new TransformNode('mineral field', scene);
    patch.position.set(x, 0, z);

    const rockMat = makeMat(scene, `min-rock-${x}-${z}`, [0.11, 0.14, 0.19], [0.01, 0.02, 0.03]);
    const crystalMat = makeMat(
        scene,
        `min-crys-${x}-${z}`,
        [0.08, 0.68, 0.95],
        [0.06, 0.55, 0.95],
        [0.6, 0.9, 1]
    );

    const base = MeshBuilder.CreateCylinder('mineral base', { diameterTop: 4.1, diameterBottom: 5.0, height: 0.45, tessellation: 8 }, scene);
    base.position.y = 0.22;
    base.parent = patch;
    base.material = rockMat;
    base.isPickable = true;

    const spires = [
        [0, 0, 2.6, 1.15, 0.08, -0.05],
        [-1.05, -0.4, 2.0, 0.95, -0.22, 0.25],
        [1.05, -0.5, 2.1, 0.9, 0.25, 0.22],
        [-0.75, 0.95, 1.85, 0.85, -0.25, -0.24],
        [0.85, 0.85, 1.9, 0.88, 0.22, -0.26],
        [0.15, -1.15, 1.55, 0.75, 0.06, 0.34],
        [-1.3, 0.35, 1.45, 0.72, -0.35, 0.08]
    ];
    const meshes = [base];
    spires.forEach(([ox, oz, h, d, rz, rx], i) => {
        const spire = MeshBuilder.CreateCylinder(`crystal_${i}`, {
            diameterTop: 0.08,
            diameterBottom: d,
            height: h,
            tessellation: 5
        }, scene);
        spire.position.set(ox, h * 0.45 + 0.18, oz);
        spire.rotation.set(rx, i * 0.8, rz);
        spire.material = crystalMat;
        spire.parent = patch;
        spire.isPickable = true;
        meshes.push(spire);
    });

    return { patch, meshes, position: patch.position };
}

/**
 * Adds a team ground ring and class-specific silhouettes (worker pack + crystal,
 * scout thrusters, heavy pauldrons + twin cannons) to an RTS unit.
 */
export function decorateRTSUnit(scene, bot) {
    const friendly = bot.team === 'friendly';
    const type = bot.rtsType || 'marine';

    const ringMat = new StandardMaterial(`rts-unit-ring-${bot.team}-${Math.random()}`, scene);
    ringMat.emissiveColor = friendly ? new Color3(0.14, 0.95, 0.56) : new Color3(1, 0.26, 0.16);
    ringMat.disableLighting = true;
    ringMat.alpha = 0.68;

    const baseDisc = MeshBuilder.CreateCylinder('unit team disc', {
        diameter: type === 'heavy' ? 2.45 : type === 'worker' ? 1.85 : 2.1,
        height: 0.05,
        tessellation: 16
    }, scene);
    baseDisc.position.y = -1.04;
    baseDisc.parent = bot.mesh;
    baseDisc.material = ringMat;
    baseDisc.isPickable = false;

    const extraMat = makeMat(
        scene,
        `rts-gear-${Math.random()}`,
        friendly ? [0.22, 0.36, 0.44] : [0.42, 0.18, 0.14],
        friendly ? [0.06, 0.18, 0.22] : [0.2, 0.06, 0.04]
    );

    if (type === 'worker') {
        bot.mesh.scaling.setAll(0.84);
        const packMat = makeMat(scene, `wrk-pack-${Math.random()}`, [0.95, 0.72, 0.16], [0.55, 0.38, 0.05]);
        const pack = MeshBuilder.CreateBox('worker pack', { width: 0.62, height: 0.68, depth: 0.36 }, scene);
        pack.position.set(0, 0.24, -0.38);
        pack.parent = bot.mesh;
        pack.material = packMat;
        pack.isPickable = false;

        for (const side of [-0.26, 0.26]) {
            const prong = MeshBuilder.CreateBox('mining prong', { width: 0.12, height: 0.12, depth: 0.62 }, scene);
            prong.position.set(side, -0.08, 0.45);
            prong.parent = bot.mesh;
            prong.material = packMat;
            prong.isPickable = false;
        }

        const cargoMat = makeMat(scene, `wrk-cargo-${Math.random()}`, [0.1, 0.85, 1], [0.2, 0.9, 1]);
        const carryCrystal = MeshBuilder.CreateCylinder('carry crystal', {
            diameterTop: 0.06, diameterBottom: 0.46, height: 0.82, tessellation: 5
        }, scene);
        carryCrystal.position.set(0, 0.36, 0.58);
        carryCrystal.rotation.x = 0.45;
        carryCrystal.parent = bot.mesh;
        carryCrystal.material = cargoMat;
        carryCrystal.isPickable = false;
        carryCrystal.isVisible = false;
        bot.rtsCarryMesh = carryCrystal;
    } else if (type === 'scout') {
        bot.mesh.scaling.set(0.92, 0.92, 1.06);
        const jetMat = makeMat(scene, `sct-jet-${Math.random()}`, [0.1, 0.9, 1], [0.15, 0.85, 0.95]);
        for (const side of [-0.34, 0.34]) {
            const pod = MeshBuilder.CreateBox('scout thruster', { width: 0.18, height: 0.56, depth: 0.38 }, scene);
            pod.position.set(side, 0.32, -0.34);
            pod.rotation.x = -0.28;
            pod.parent = bot.mesh;
            pod.material = extraMat;
            pod.isPickable = false;

            const nozzle = MeshBuilder.CreateCylinder('scout jet', { diameter: 0.14, height: 0.14, tessellation: 8 }, scene);
            nozzle.position.set(side, 0.1, -0.5);
            nozzle.rotation.x = Math.PI / 2;
            nozzle.parent = bot.mesh;
            nozzle.material = jetMat;
            nozzle.isPickable = false;
        }
    } else if (type === 'heavy') {
        bot.mesh.scaling.setAll(1.28);
        const heavyGlow = makeMat(scene, `hvy-core-${Math.random()}`, [1, 0.72, 0.2], [0.85, 0.48, 0.08]);
        for (const side of [-0.62, 0.62]) {
            const plate = MeshBuilder.CreateBox('heavy shoulder', { width: 0.34, height: 0.42, depth: 0.58 }, scene);
            plate.position.set(side, 0.46, 0);
            plate.parent = bot.mesh;
            plate.material = extraMat;
            plate.isPickable = false;
        }
        const twin = MeshBuilder.CreateBox('heavy cannon', { width: 0.22, height: 0.22, depth: 0.72 }, scene);
        twin.position.set(-0.52, -0.1, 0.36);
        twin.parent = bot.mesh;
        twin.material = heavyGlow;
        twin.isPickable = false;
    } else {
        bot.mesh.scaling.setAll(1.0);
    }
}

/**
 * Translucent placement ghost snapped to 2-unit grid + turret range ring.
 */
export function createRTSBuildGhost(scene) {
    const root = new TransformNode('rts build ghost', scene);
    const mat = new StandardMaterial('rts-ghost-mat', scene);
    mat.diffuseColor = new Color3(0.2, 1, 0.6);
    mat.emissiveColor = new Color3(0.15, 0.95, 0.55);
    mat.alpha = 0.42;
    mat.disableLighting = true;

    const box = MeshBuilder.CreateBox('ghost body', { width: 1, height: 1, depth: 1 }, scene);
    box.parent = root;
    box.material = mat;
    box.isPickable = false;

    const rangeRing = MeshBuilder.CreateTorus('ghost range', { diameter: 70, thickness: 0.35, tessellation: 48 }, scene);
    rangeRing.parent = root;
    rangeRing.position.y = 0.25;
    rangeRing.material = mat;
    rangeRing.isPickable = false;
    rangeRing.isVisible = false;

    root.setEnabled(false);

    const dims = {
        command: [9.5, 2.8, 8.5],
        barracks: [7.2, 2.6, 6.5],
        depot: [5.2, 2.2, 5.2],
        turret: [4.4, 3.0, 4.4]
    };

    return {
        update(kind, x, z, valid) {
            const [w, h, d] = dims[kind] || dims.barracks;
            root.setEnabled(true);
            root.position.set(x, 0, z);
            box.scaling.set(w, h, d);
            box.position.y = h * 0.5;
            rangeRing.isVisible = kind === 'turret';
            if (valid) {
                mat.diffuseColor.set(0.2, 1, 0.6);
                mat.emissiveColor.set(0.15, 0.95, 0.55);
            } else {
                mat.diffuseColor.set(1, 0.22, 0.22);
                mat.emissiveColor.set(1, 0.18, 0.18);
            }
        },
        hide() {
            root.setEnabled(false);
            rangeRing.isVisible = false;
        },
        dispose() {
            root.dispose(false, true);
        }
    };
}

/**
 * Manages animated 3D order rings, worker mining beams, and building selection ring.
 */
export function createRTSFeedbackEffects(scene) {
    const orderRings = [];
    const ringMats = {
        move: makeMat(scene, 'ord-move', [0.2, 1, 0.55], [0.2, 1, 0.55]),
        attack: makeMat(scene, 'ord-atk', [1, 0.25, 0.2], [1, 0.25, 0.2]),
        harvest: makeMat(scene, 'ord-hrv', [0.1, 0.9, 1], [0.1, 0.9, 1]),
        rally: makeMat(scene, 'ord-rly', [1, 0.82, 0.25], [1, 0.82, 0.25])
    };
    Object.values(ringMats).forEach(m => { m.disableLighting = true; });

    const beamMat = new StandardMaterial('rts-mining-beam', scene);
    beamMat.emissiveColor = new Color3(0.18, 0.95, 1);
    beamMat.disableLighting = true;
    beamMat.alpha = 0.78;
    const beamPool = [];

    const bSelRing = MeshBuilder.CreateTorus('building sel ring', { diameter: 9.5, thickness: 0.22, tessellation: 32 }, scene);
    bSelRing.material = ringMats.harvest;
    bSelRing.isPickable = false;
    bSelRing.isVisible = false;

    return {
        spawnOrderMarker(pos, type = 'move') {
            const mesh = MeshBuilder.CreateTorus('order ping', { diameter: 2.6, thickness: 0.16, tessellation: 24 }, scene);
            mesh.position.set(pos.x, (pos.y || 0) + 0.18, pos.z);
            mesh.material = ringMats[type] || ringMats.move;
            mesh.isPickable = false;
            const outer = MeshBuilder.CreateTorus('order ping outer', { diameter: 3.6, thickness: 0.08, tessellation: 24 }, scene);
            outer.position.copyFrom(mesh.position);
            outer.material = ringMats[type] || ringMats.move;
            outer.isPickable = false;
            orderRings.push({ mesh, outer, life: 0.7, maxLife: 0.7 });
            if (orderRings.length > 24) {
                const old = orderRings.shift();
                old.mesh.dispose();
                old.outer?.dispose();
            }
        },
        syncMiningBeams(workers, time) {
            let active = 0;
            for (const w of workers) {
                if (w.dead || w.rtsType !== 'worker' || w.rtsWorkerState !== 'mining' || !w.rtsMineralTarget) continue;
                let beam = beamPool[active];
                if (!beam) {
                    beam = MeshBuilder.CreateCylinder('mining beam', { diameter: 0.12, height: 1, tessellation: 6 }, scene);
                    beam.material = beamMat;
                    beam.isPickable = false;
                    beamPool.push(beam);
                }
                const start = w.mesh.position;
                const end = w.rtsMineralTarget.position;
                const midX = (start.x + end.x) * 0.5;
                const midY = (start.y + 1.1) * 0.5;
                const midZ = (start.z + end.z) * 0.5;
                const dx = end.x - start.x;
                const dy = 1.1 - start.y;
                const dz = end.z - start.z;
                const dist = Math.hypot(dx, dy, dz) || 1;
                beam.isVisible = true;
                beam.position.set(midX, midY, midZ);
                const pulse = 0.8 + Math.sin(time * 24 + active) * 0.35;
                beam.scaling.set(pulse, dist, pulse);
                beam.lookAt(new Vector3(end.x, 1.1, end.z));
                beam.rotate(new Vector3(1, 0, 0), Math.PI / 2);
                active++;
            }
            for (let i = active; i < beamPool.length; i++) beamPool[i].isVisible = false;
        },
        syncBuildingSelection(building) {
            if (!building || building.hp <= 0) {
                bSelRing.isVisible = false;
                return;
            }
            bSelRing.isVisible = true;
            const scale = building.kind === 'command' ? 1.1 : building.kind === 'barracks' ? 0.92 : 0.72;
            bSelRing.scaling.set(scale, 1, scale);
            bSelRing.position.set(building.root.position.x, 0.22, building.root.position.z);
        },
        update(dt) {
            for (let i = orderRings.length - 1; i >= 0; i--) {
                const item = orderRings[i];
                item.life -= dt;
                if (item.life <= 0) {
                    item.mesh.dispose();
                    item.outer?.dispose();
                    orderRings.splice(i, 1);
                    continue;
                }
                const t = 1 - item.life / item.maxLife;
                const s = 0.7 + t * 1.65;
                item.mesh.scaling.set(s, 1, s);
                if (item.outer) {
                    const os = 0.9 + t * 2.1;
                    item.outer.scaling.set(os, 1, os);
                    if (item.outer.material) item.outer.material.alpha = Math.max(0, 0.75 * (1 - t));
                }
            }
        },
        dispose() {
            while (orderRings.length) {
                const item = orderRings.pop();
                item.mesh.dispose();
                item.outer?.dispose();
            }
            while (beamPool.length) beamPool.pop().dispose();
            bSelRing.isVisible = false;
        }
    };
}

function hpColor(ratio, friendly) {
    if (!friendly) return '#ff4e42';
    if (ratio > 0.55) return '#35f289';
    if (ratio > 0.28) return '#ffd24a';
    return '#ff4e42';
}

function drawBar(ctx, x, y, w, h, ratio, fill, bg = 'rgba(7, 11, 18, 0.85)') {
    const clamped = Math.max(0, Math.min(1, ratio));
    ctx.fillStyle = bg;
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w * clamped, h);
    ctx.strokeStyle = 'rgba(220, 240, 255, 0.28)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 0.5, y - 0.5, w + 1, h + 1);
}

/**
 * Renders crisp 2D tactical bars, order lines, relay capture badges, popups,
 * and off-screen combat warnings onto #rts-overlay.
 */
export function renderRTSOverlay(ctx, overlayCanvas, scene, rect, state) {
    const w = overlayCanvas.width;
    const h = overlayCanvas.height;
    ctx.clearRect(0, 0, w, h);

    const {
        friendlies,
        enemies,
        buildings,
        relays,
        selectedUnits,
        selectedBuilding,
        popups,
        alertPoints,
        nowSec
    } = state;

    // 1. Order lines for selected units
    for (const unit of selectedUnits) {
        if (unit.dead) continue;
        const target = unit.rtsFocus?.position || unit.rtsOrderTarget;
        if (!target || unit.rtsOrder === 'hold') continue;
        const a = projectToScreen(unit.mesh.position, scene, rect);
        const b = projectToScreen(target, scene, rect);
        if (!a.visible || !b.visible) continue;
        ctx.save();
        ctx.strokeStyle = unit.rtsOrder === 'attack'
            ? 'rgba(255, 86, 74, 0.55)'
            : unit.rtsType === 'worker'
                ? 'rgba(54, 218, 255, 0.5)'
                : 'rgba(64, 245, 146, 0.5)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.restore();
    }

    // 2. Rally line for selected friendly production building
    if (selectedBuilding && selectedBuilding.team === 'friendly' && selectedBuilding.rallyPoint &&
        (selectedBuilding.kind === 'command' || selectedBuilding.kind === 'barracks')) {
        const a = projectToScreen(selectedBuilding.root.position.add(new Vector3(0, 1.5, 0)), scene, rect);
        const b = projectToScreen(selectedBuilding.rallyPoint, scene, rect);
        if (a.visible && b.visible) {
            ctx.save();
            ctx.strokeStyle = 'rgba(0, 240, 255, 0.72)';
            ctx.lineWidth = 2;
            ctx.setLineDash([6, 4]);
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
            ctx.fillStyle = '#00f0ff';
            ctx.beginPath();
            ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    // 3. Relay badges + capture ring
    ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const relay of relays) {
        const p = projectToScreen(relay.mesh.position.add(new Vector3(0, 2.2, 0)), scene, rect);
        if (!p.visible || p.x < 36 || p.x > w - 36 || p.y < 60 || p.y > h - 220) continue;
        const label = `${relay.name.toUpperCase()} RELAY`;
        const color = relay.contested
            ? '#ffd24a'
            : relay.owner === 'friendly'
                ? '#35f289'
                : relay.owner === 'enemy'
                    ? '#ff5b4d'
                    : '#9db4c4';

        // Circular capture meter
        const pct = Math.abs(relay.influence);
        if (pct > 0.02) {
            ctx.strokeStyle = relay.influence > 0 ? '#35f289' : '#ff5b4d';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(p.x, p.y - 16, 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
            ctx.stroke();
        }
        ctx.fillStyle = 'rgba(8, 13, 21, 0.78)';
        const tw = ctx.measureText(label).width + 10;
        ctx.fillRect(p.x - tw / 2, p.y - 6, tw, 15);
        ctx.fillStyle = color;
        ctx.fillText(label, p.x, p.y + 5);
    }

    // 4. Buildings: health bar + construction / training bar + subtle nameplate
    const buildingNames = { command: 'COMMAND HUB', barracks: 'BARRACKS', depot: 'SUPPLY DEPOT', turret: 'TURRET' };
    for (const b of buildings) {
        const heightOffset = b.kind === 'command' ? 4.3 : b.kind === 'turret' ? 3.5 : 3.6;
        const p = projectToScreen(b.root.position.add(new Vector3(0, heightOffset, 0)), scene, rect);
        if (!p.visible || p.x < 30 || p.x > w - 30 || p.y < 58 || p.y > h - 216) continue;
        const friendly = b.team === 'friendly';
        const bw = b.kind === 'command' ? 76 : 56;
        const bx = p.x - bw / 2;
        const by = p.y - 8;
        drawBar(ctx, bx, by, bw, 6, b.hp / b.maxHp, hpColor(b.hp / b.maxHp, friendly));

        if (b.buildProgress < 1) {
            drawBar(ctx, bx, by + 8, bw, 4, b.buildProgress, '#ffd24a');
            ctx.fillStyle = '#ffe28a';
            ctx.fillText(`BUILDING ${Math.round(b.buildProgress * 100)}%`, p.x, by - 4);
        } else if (friendly && b.queue.length) {
            const ord = b.queue[0];
            drawBar(ctx, bx, by + 8, bw, 4, b.trainProgress / ord.time, '#00f0ff');
            ctx.fillStyle = '#9beeff';
            ctx.fillText(`${ord.type.toUpperCase()} ${Math.round((b.trainProgress / ord.time) * 100)}%`, p.x, by - 4);
        } else if (b === selectedBuilding || b.kind === 'command') {
            ctx.fillStyle = friendly ? '#b5f8ff' : '#ff9f94';
            ctx.fillText(`${friendly ? '' : 'ENEMY '}${buildingNames[b.kind] || b.kind.toUpperCase()}`, p.x, by - 4);
        }
    }

    // 5. Units: health bars (selected, damaged, or enemy within view)
    for (const group of [friendlies, enemies]) {
        const friendly = group === friendlies;
        for (const u of group) {
            if (u.dead) continue;
            const isSel = selectedUnits.has(u);
            const damaged = u.hp < u.maxHp * 0.99;
            if (!isSel && !damaged && u.rtsSuppression < 0.25) continue;
            const p = projectToScreen(u.mesh.position.add(new Vector3(0, 2.05, 0)), scene, rect);
            if (!p.visible || p.x < 16 || p.x > w - 16 || p.y < 54 || p.y > h - 212) continue;
            const uw = u.rtsType === 'heavy' ? 34 : 26;
            const ux = p.x - uw / 2;
            const uy = p.y - 4;
            drawBar(ctx, ux, uy, uw, 4, u.hp / u.maxHp, hpColor(u.hp / u.maxHp, friendly));
            if (u.rtsSuppression >= 0.35) {
                drawBar(ctx, ux, uy + 5, uw, 2.5, u.rtsSuppression, '#ffb838');
            }
            if (friendly && u.rtsType === 'worker' && u.rtsCarrying > 0) {
                ctx.fillStyle = '#33e6ff';
                ctx.fillRect(ux + uw + 3, uy, 4, 4);
            }
        }
    }

    // 6. Floating world popups (+25 minerals, READY, BUILT)
    ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
    for (const pop of popups) {
        const p = projectToScreen(pop.pos, scene, rect);
        if (!p.visible) continue;
        const age = 1 - pop.life / pop.maxLife;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - age * 0.9);
        ctx.fillStyle = pop.color || '#45f0ff';
        ctx.fillText(pop.text, p.x, p.y - age * 26);
        ctx.restore();
    }

    // 7. Off-screen combat warnings
    for (const ap of alertPoints) {
        if (ap.team !== 'friendly') continue;
        const p = projectToScreen(ap.pos, scene, rect);
        const onScreen = p.visible && p.x > 20 && p.x < w - 20 && p.y > 50 && p.y < h - 180;
        if (onScreen) continue;
        const pulse = 0.45 + 0.45 * Math.sin(nowSec * 10);
        const cx = Math.max(26, Math.min(w - 26, p.visible ? p.x : w * 0.5));
        const cy = Math.max(66, Math.min(h - 190, p.visible ? p.y : h * 0.5));
        ctx.save();
        ctx.fillStyle = `rgba(255, 70, 62, ${pulse})`;
        ctx.beginPath();
        ctx.arc(cx, cy, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = '900 11px sans-serif';
        ctx.fillText('!', cx, cy + 4);
        ctx.restore();
    }
}
