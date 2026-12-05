import { MeshBuilder, StandardMaterial, Color3, Vector3, DynamicTexture } from '../vendor/babylon.js';

/** High-juice festive VFX: floating damage text, bursts, shockwaves, shake. */
export function createVfx(scene, camera) {
  const floats = [];
  const bursts = [];
  const waves = [];
  let shake = 0;
  let shakeAmp = 0;
  const mats = {};

  function getMat(hex, emissiveScale = 0.85) {
    const key = `${hex}_${emissiveScale}`;
    if (!mats[key]) {
      const m = new StandardMaterial(`vfx_${key}`, scene);
      const c = Color3.FromHexString(hex);
      m.diffuseColor = c;
      m.emissiveColor = c.scale(emissiveScale);
      m.disableLighting = true;
      mats[key] = m;
    }
    return mats[key];
  }

  function makeTextPlane(text, colorHex, size = 1) {
    const plane = MeshBuilder.CreatePlane('dmgTxt', { width: size * 1.4, height: size * 0.7 }, scene);
    plane.billboardMode = 7;
    const tex = new DynamicTexture(`dt_${Math.random()}`, { width: 256, height: 128 }, scene, false);
    const ctx = tex.getContext();
    ctx.clearRect(0, 0, 256, 128);
    ctx.font = 'bold 72px Impact, Arial Black, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#1a0a10';
    ctx.strokeText(text, 128, 64);
    ctx.fillStyle = colorHex;
    ctx.fillText(text, 128, 64);
    tex.update();
    const m = new StandardMaterial(`dtm_${Math.random()}`, scene);
    m.diffuseTexture = tex;
    m.emissiveTexture = tex;
    m.opacityTexture = tex;
    m.backFaceCulling = false;
    m.disableLighting = true;
    m.useAlphaFromDiffuseTexture = true;
    plane.material = m;
    return plane;
  }

  function damageNumber(pos, amount, crit = false) {
    const label = crit ? `${Math.round(amount)}!` : `${Math.round(amount)}`;
    const mesh = makeTextPlane(label, crit ? '#f0d060' : '#ffffff', crit ? 1.25 : 0.85);
    mesh.position = pos.clone();
    mesh.position.y += 1.3 + Math.random() * 0.4;
    mesh.position.x += (Math.random() - 0.5) * 0.6;
    floats.push({
      mesh,
      life: crit ? 0.75 : 0.55,
      max: crit ? 0.75 : 0.55,
      vy: 2.6 + Math.random() * 1.2,
      crit,
    });
  }

  function burst(pos, hex = '#e63946', count = 10) {
    for (let i = 0; i < count; i++) {
      const p = MeshBuilder.CreateBox('bp', { size: 0.1 + Math.random() * 0.14 }, scene);
      p.position = pos.clone();
      p.position.y += 0.7;
      p.material = getMat(hex);
      const dir = new Vector3(
        (Math.random() - 0.5) * 2,
        0.4 + Math.random() * 1.6,
        (Math.random() - 0.5) * 2,
      ).normalize().scale(5 + Math.random() * 8);
      bursts.push({ mesh: p, vel: dir, life: 0.4 + Math.random() * 0.3 });
    }
  }

  function shockwave(pos, hex = '#f0d060', maxScale = 4) {
    const mesh = MeshBuilder.CreateTorus('sw', { diameter: 1.2, thickness: 0.12, tessellation: 24 }, scene);
    mesh.position = pos.clone();
    mesh.position.y += 0.2;
    mesh.rotation.x = Math.PI / 2;
    mesh.material = getMat(hex, 0.9);
    waves.push({ mesh, life: 0.35, max: 0.35, maxScale });
  }

  function addShake(amp = 0.25) {
    shake = Math.max(shake, 0.2);
    shakeAmp = Math.max(shakeAmp, amp);
  }

  function update(dt, basePos, baseTarget) {
    shake = Math.max(0, shake - dt);
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i];
      f.life -= dt;
      const u = 1 - f.life / f.max;
      f.mesh.position.y += f.vy * dt;
      f.mesh.scaling.setAll(1 + (f.crit ? 0.35 : 0.12) * Math.sin(u * Math.PI));
      if (f.mesh.material) f.mesh.material.alpha = Math.max(0, f.life / f.max);
      if (f.life <= 0) {
        f.mesh.material?.diffuseTexture?.dispose();
        f.mesh.material?.dispose();
        f.mesh.dispose();
        floats.splice(i, 1);
      }
    }
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.life -= dt;
      b.mesh.position.addInPlace(b.vel.scale(dt));
      b.vel.y -= 14 * dt;
      b.mesh.scaling.setAll(Math.max(0.04, b.life * 2.2));
      b.mesh.rotation.x += dt * 8;
      if (b.life <= 0) {
        b.mesh.dispose();
        bursts.splice(i, 1);
      }
    }
    for (let i = waves.length - 1; i >= 0; i--) {
      const w = waves[i];
      w.life -= dt;
      const u = 1 - w.life / w.max;
      w.mesh.scaling.setAll(1 + u * w.maxScale);
      if (w.mesh.material) w.mesh.material.alpha = Math.max(0, 1 - u);
      if (w.life <= 0) {
        w.mesh.dispose();
        waves.splice(i, 1);
      }
    }

    if (camera && basePos) {
      if (shake > 0) {
        const ox = (Math.random() - 0.5) * shakeAmp * (shake / 0.2);
        const oy = (Math.random() - 0.5) * shakeAmp * (shake / 0.2);
        camera.position.copyFrom(basePos);
        camera.position.x += ox;
        camera.position.y += oy;
        camera.setTarget(baseTarget);
      } else {
        camera.position.copyFrom(basePos);
        camera.setTarget(baseTarget);
      }
    }
  }

  function clear() {
    floats.forEach((f) => { f.mesh.material?.dispose(); f.mesh.dispose(); });
    bursts.forEach((b) => b.mesh.dispose());
    waves.forEach((w) => w.mesh.dispose());
    floats.length = 0;
    bursts.length = 0;
    waves.length = 0;
    shake = 0;
  }

  function toast(text) {
    const node = document.createElement('div');
    node.className = 'kill-toast';
    node.textContent = text;
    document.body.appendChild(node);
    setTimeout(() => node.remove(), 750);
  }

  return { damageNumber, burst, shockwave, addShake, update, clear, toast };
}
