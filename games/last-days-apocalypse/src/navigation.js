/**
 * Lightweight crowd steering toward RecastJS goals (GDD §9.2).
 * Dynamic obstacle boxes from barricades / vehicles; simple avoidance + seek.
 * Full RecastJS WASM navmesh remains a Phase-4 follow-up under the 10MB package cap.
 */

export function steerToward(agent, tx, tz, speed, dt, obstacles = []) {
  let dx = tx - agent.x;
  let dz = tz - agent.z;
  const dist = Math.hypot(dx, dz) || 1;
  let vx = (dx / dist) * speed;
  let vz = (dz / dist) * speed;

  for (const ob of obstacles) {
    const ox = agent.x - ob.x;
    const oz = agent.z - ob.z;
    const d = Math.hypot(ox, oz);
    const radius = ob.radius || 1.2;
    if (d < radius + 0.8 && d > 0.01) {
      // Push sideways away from obstacle
      const push = (radius + 0.8 - d) * 2.5;
      vx += (ox / d) * push;
      vz += (oz / d) * push;
    }
  }

  const mag = Math.hypot(vx, vz) || 1;
  agent.x += (vx / mag) * speed * dt;
  agent.z += (vz / mag) * speed * dt;
  agent.yaw = Math.atan2(vx, vz);
  return dist;
}

export function obstaclesFromWorld(placedBuilds, vehicles = []) {
  const list = [];
  for (const b of placedBuilds) {
    if (b.hp > 0) list.push({ x: b.x, z: b.z, radius: 1.1 });
  }
  for (const v of vehicles) {
    list.push({ x: v.x, z: v.z, radius: 2.2 });
  }
  return list;
}
