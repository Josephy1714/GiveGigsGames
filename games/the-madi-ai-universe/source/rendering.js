

// The MADI AI Universe - source/rendering.js (module doc)
// Role: hub-prototype frame loop. animate() re-queues via
// requestAnimationFrame, spins the core globe, bobs/rotates the sector
// islands on a sine hover, and renders. No allocation per frame; the shipped
// game.js loop adds delta-time movement, particles, pools, and reduced-motion
// handling (prefersReducedMotion skips screen shake) on top of this shape.
function animate() {
    requestAnimationFrame(animate);

    // Spin core globe
    coreGlobe.rotation.y += 0.005;

    // Hover effect on islands
    regions.forEach((r, idx) => {
        r.mesh.rotation.y += 0.01;
        r.mesh.position.y = (idx < 2 ? 1.5 : -1.5) + Math.sin(Date.now() * 0.002 + idx) * 0.1;
    });

    renderer.render(scene, camera);
}
