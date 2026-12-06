

// The MADI AI Universe - source/world.js (module doc)
// Role: hub-prototype world geometry + picking. setupRegions() builds the
// four hexagonal sector islands (Revenue Jungle, Temple of Lost Revenue,
// Pipeline Mountain, Speed Portal) with Phong materials and registers each
// { mesh, name, url, defaultColor }. getIntersectedRegion() raycasts pointer
// events against those meshes for hover/click. NOTE: prototype snapshot —
// the shipped game.js uses 6 sectors with per-run home-sector bonuses
// (SECTOR_MODS) and different island layout; see game.js setupRegions.
function setupRegions() {
    const regionGeo = new THREE.CylinderGeometry(0.8, 1.0, 0.4, 6);

    const data = [
        { x: -3.5, y: 1.5, color: 0x10b981, name: 'Revenue Jungle', url: '/games/the-revenue-jungle' },
        { x: 3.5, y: 1.5, color: 0xf59e0b, name: 'Temple of Lost Revenue', url: '/games/temple-of-lost-revenue' },
        { x: -3.5, y: -1.5, color: 0x38bdf8, name: 'Pipeline Mountain', url: '/games/the-pipeline-mountain' },
        { x: 3.5, y: -1.5, color: 0x06b6d4, name: 'Speed Portal', url: '/games/the-speed-portal' }
    ];

    data.forEach(d => {
        const mat = new THREE.MeshPhongMaterial({ color: d.color, shininess: 80 });
        const island = new THREE.Mesh(regionGeo, mat);
        island.position.set(d.x, d.y, 0);
        scene.add(island);
        regions.push({ mesh: island, name: d.name, url: d.url, defaultColor: d.color });
    });
}


function getIntersectedRegion(event) {
    const canvas = renderer.domElement;
    const rect = canvas.getBoundingClientRect();
    const mouse = new THREE.Vector2(
        ((event.clientX - rect.left) / canvas.clientWidth) * 2 - 1,
        -((event.clientY - rect.top) / canvas.clientHeight) * 2 + 1
    );

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, camera);

    const meshes = regions.map(r => r.mesh);
    const intersects = raycaster.intersectObjects(meshes);

    if (intersects.length > 0) {
        return regions.find(r => r.mesh === intersects[0].object);
    }
    return null;
}
