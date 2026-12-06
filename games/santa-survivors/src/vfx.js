import { MeshBuilder, StandardMaterial, Color3, Vector3, DynamicTexture } from '../vendor/babylon.js';

/** High-juice festive VFX: floating damage text, bursts, shockwaves, shake, hitstop. */
export function createVfx(scene, camera) {
  const floats = [];
  const bursts = [];
  const waves = [];
  const confettiBits = [];
  const speedLineBits = [];
  const banners = [];
  let shake = 0;
  let shakeAmp = 0;
  let freezeT = 0;
  let freezePeak = 0;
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

  function getTimeScale() {
    if (freezeT <= 0) return 1;
    const u = freezePeak > 0 ? freezeT / freezePeak : 0;
    return 0.05 + (1 - 0.05) * (1 - u);
  }

  function freeze(ms) {
    const sec = Math.max(0, ms) / 1000;
    if (sec <= 0) return;
    freezeT = Math.max(freezeT, sec);
    freezePeak = Math.max(freezePeak, freezeT);
  }

  function makeTextPlane(text, colorHex, size = 1, crit = false) {
    const plane = MeshBuilder.CreatePlane('dmgTxt', { width: size * 1.5, height: size * 0.78 }, scene);
    plane.billboardMode = 7;
    const tex = new DynamicTexture(`dt_${Math.random()}`, { width: crit ? 320 : 256, height: crit ? 160 : 128 }, scene, false);
    const ctx = tex.getContext();
    const w = crit ? 320 : 256;
    const h = crit ? 160 : 128;
    ctx.clearRect(0, 0, w, h);
    ctx.font = crit ? 'bold 88px Impact, Arial Black, sans-serif' : 'bold 68px Impact, Arial Black, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = crit ? 14 : 10;
    ctx.strokeStyle = '#1a0a10';
    ctx.strokeText(text, w / 2, h / 2);
    ctx.fillStyle = colorHex;
    ctx.fillText(text, w / 2, h / 2);
    if (crit) {
      ctx.font = 'bold 36px Impact, Arial Black, sans-serif';
      ctx.strokeText('CRIT', w / 2, h / 2 + 52);
      ctx.fillStyle = '#ff6b7a';
      ctx.fillText('CRIT', w / 2, h / 2 + 52);
    }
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
    const rounded = Math.round(amount);
    const label = crit ? `${rounded}!` : `${rounded}`;
    const mesh = makeTextPlane(label, crit ? '#ffe566' : '#ffffff', crit ? 1.65 : 0.92, crit);
    mesh.position = pos.clone();
    mesh.position.y += 1.35 + Math.random() * 0.5;
    mesh.position.x += (Math.random() - 0.5) * (crit ? 0.9 : 0.6);
    floats.push({
      mesh,
      life: crit ? 0.95 : 0.58,
      max: crit ? 0.95 : 0.58,
      vy: crit ? 3.4 + Math.random() * 1.4 : 2.7 + Math.random() * 1.1,
      vx: (Math.random() - 0.5) * (crit ? 1.2 : 0.4),
      crit,
      spin: (Math.random() - 0.5) * (crit ? 5 : 2),
    });
    if (crit) freeze(42);
  }

  function burst(pos, hex = '#e63946', count = 10) {
    const n = Math.max(count, Math.floor(count * 1.4));
    for (let i = 0; i < n; i++) {
      const useSphere = Math.random() > 0.35;
      const p = useSphere
        ? MeshBuilder.CreateSphere('bp', { diameter: 0.12 + Math.random() * 0.2, segments: 4 }, scene)
        : MeshBuilder.CreateBox('bp', { size: 0.1 + Math.random() * 0.16 }, scene);
      p.position = pos.clone();
      p.position.y += 0.7;
      p.material = getMat(hex, 1);
      const dir = new Vector3(
        (Math.random() - 0.5) * 2,
        0.55 + Math.random() * 2.1,
        (Math.random() - 0.5) * 2,
      ).normalize().scale(7 + Math.random() * 12);
      bursts.push({ mesh: p, vel: dir, life: 0.5 + Math.random() * 0.4, spin: (Math.random() - 0.5) * 16 });
    }
    // Soft core flash (unique mat so alpha fade doesn't pollute the cache)
    const core = MeshBuilder.CreateSphere('burstCore', { diameter: 0.55, segments: 6 }, scene);
    core.position = pos.clone();
    core.position.y += 0.75;
    const flashMat = new StandardMaterial(`flash_${Math.random()}`, scene);
    flashMat.diffuseColor = Color3.FromHexString('#fff6e8');
    flashMat.emissiveColor = Color3.FromHexString('#fff6e8');
    flashMat.disableLighting = true;
    core.material = flashMat;
    bursts.push({
      mesh: core,
      vel: new Vector3(0, 1.2, 0),
      life: 0.18,
      spin: 0,
      flash: true,
      disposeMat: true,
    });
  }

  function confetti(pos) {
    const colors = ['#e63946', '#f0d060', '#2ecc71', '#3a7bd5', '#ff4d6d', '#fff6e8'];
    const n = 18 + Math.floor(Math.random() * 10);
    for (let i = 0; i < n; i++) {
      const w = 0.08 + Math.random() * 0.1;
      const h = 0.14 + Math.random() * 0.12;
      const p = MeshBuilder.CreateBox('conf', { width: w, height: h, depth: 0.04 }, scene);
      p.position = pos.clone();
      p.position.y += 0.9 + Math.random() * 0.4;
      p.material = getMat(colors[i % colors.length], 0.92);
      const dir = new Vector3(
        (Math.random() - 0.5) * 2.2,
        0.8 + Math.random() * 2.4,
        (Math.random() - 0.5) * 2.2,
      ).normalize().scale(4 + Math.random() * 9);
      const life = 0.7 + Math.random() * 0.5;
      confettiBits.push({
        mesh: p,
        vel: dir,
        life,
        max: life,
        spin: new Vector3(
          (Math.random() - 0.5) * 18,
          (Math.random() - 0.5) * 18,
          (Math.random() - 0.5) * 18,
        ),
      });
    }
  }

  function speedLines(pos, dir) {
    const d = dir ? dir.clone() : new Vector3(0, 0, 1);
    d.y = 0;
    if (d.lengthSquared() < 0.001) d.set(0, 0, 1);
    d.normalize();
    const perp = new Vector3(-d.z, 0, d.x);
    for (let i = 0; i < 12; i++) {
      const line = MeshBuilder.CreateBox('spd', { width: 0.05, height: 0.05, depth: 0.35 + Math.random() * 0.45 }, scene);
      line.position = pos.clone();
      line.position.y += 0.55 + Math.random() * 0.35;
      const side = (Math.random() - 0.5) * 1.4;
      line.position.x += perp.x * side;
      line.position.z += perp.z * side;
      const lookTarget = line.position.clone().addInPlace(d);
      line.lookAt(lookTarget);
      line.material = getMat('#d4eeff', 0.75);
      const back = d.scale(-1 - Math.random() * 0.6);
      back.y += (Math.random() - 0.5) * 0.2;
      speedLineBits.push({
        mesh: line,
        vel: back.scale(14 + Math.random() * 10),
        life: 0.18 + Math.random() * 0.12,
        max: 0.3,
      });
    }
  }

  function shockwave(pos, hex = '#f0d060', maxScale = 4) {
    const mesh = MeshBuilder.CreateTorus('sw', { diameter: 1.2, thickness: 0.18, tessellation: 36 }, scene);
    mesh.position = pos.clone();
    mesh.position.y += 0.2;
    mesh.rotation.x = Math.PI / 2;
    mesh.material = getMat(hex, 1);
    waves.push({ mesh, life: 0.45, max: 0.45, maxScale });
    const inner = MeshBuilder.CreateTorus('sw_i', { diameter: 0.7, thickness: 0.1, tessellation: 28 }, scene);
    inner.position.copyFrom(mesh.position);
    inner.rotation.x = Math.PI / 2;
    inner.material = getMat('#fff6e8', 1);
    waves.push({ mesh: inner, life: 0.28, max: 0.28, maxScale: maxScale * 0.7 });
  }

  function addShake(amp = 0.25) {
    shake = Math.max(shake, 0.22);
    shakeAmp = Math.max(shakeAmp, amp);
  }

  function banner(text) {
    const node = document.createElement('div');
    node.className = 'event-banner';
    node.textContent = text;
    node.style.cssText = [
      'position:fixed',
      'left:50%',
      'top:42%',
      'transform:translate(-50%,-50%)',
      'z-index:30',
      'pointer-events:none',
      'font-family:Impact,Arial Black,sans-serif',
      'font-size:clamp(2rem,7vw,3.4rem)',
      'color:#fff6e8',
      'text-align:center',
      'text-shadow:0 6px 0 #8b1e2d,0 0 40px rgba(240,208,96,0.75)',
      'letter-spacing:0.06em',
      'animation:pop 1.1s ease forwards',
    ].join(';');
    document.body.appendChild(node);
    banners.push(node);
    setTimeout(() => {
      node.remove();
      const idx = banners.indexOf(node);
      if (idx >= 0) banners.splice(idx, 1);
    }, 1100);
  }

  function update(dt, basePos, baseTarget) {
    if (freezeT > 0) {
      freezeT = Math.max(0, freezeT - dt);
      if (freezeT <= 0) freezePeak = 0;
    }
    const sdt = dt * getTimeScale();

    shake = Math.max(0, shake - dt);
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i];
      f.life -= sdt;
      const u = 1 - f.life / f.max;
      f.mesh.position.y += f.vy * sdt;
      f.mesh.position.x += (f.vx || 0) * sdt;
      const pop = f.crit ? 0.55 + 0.25 * Math.sin(u * Math.PI) : 0.18 + 0.1 * Math.sin(u * Math.PI);
      f.mesh.scaling.setAll(1 + pop);
      f.mesh.rotation.z += (f.spin || 0) * sdt;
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
      b.life -= sdt;
      b.mesh.position.addInPlace(b.vel.scale(sdt));
      if (!b.flash) b.vel.y -= 16 * sdt;
      if (b.flash) b.mesh.scaling.setAll(Math.max(0.05, 1 + (1 - b.life / 0.18) * 2.8));
      else b.mesh.scaling.setAll(Math.max(0.04, b.life * 2.4));
      b.mesh.rotation.x += (b.spin || 8) * sdt;
      b.mesh.rotation.y += sdt * 6;
      if (b.disposeMat && b.mesh.material) {
        b.mesh.material.alpha = Math.max(0, b.life / 0.18);
      }
      if (b.life <= 0) {
        if (b.disposeMat) b.mesh.material?.dispose();
        b.mesh.dispose();
        bursts.splice(i, 1);
      }
    }
    for (let i = confettiBits.length - 1; i >= 0; i--) {
      const c = confettiBits[i];
      c.life -= sdt;
      c.mesh.position.addInPlace(c.vel.scale(sdt));
      c.vel.y -= 9 * sdt;
      c.mesh.rotation.x += c.spin.x * sdt;
      c.mesh.rotation.y += c.spin.y * sdt;
      c.mesh.rotation.z += c.spin.z * sdt;
      if (c.mesh.material) c.mesh.material.alpha = Math.max(0, c.life / c.max);
      if (c.life <= 0) {
        c.mesh.dispose();
        confettiBits.splice(i, 1);
      }
    }
    for (let i = speedLineBits.length - 1; i >= 0; i--) {
      const s = speedLineBits[i];
      s.life -= sdt;
      s.mesh.position.addInPlace(s.vel.scale(sdt));
      if (s.mesh.material) s.mesh.material.alpha = Math.max(0, s.life / (s.max || 0.25));
      if (s.life <= 0) {
        s.mesh.dispose();
        speedLineBits.splice(i, 1);
      }
    }
    for (let i = waves.length - 1; i >= 0; i--) {
      const w = waves[i];
      w.life -= sdt;
      const u = 1 - w.life / w.max;
      w.mesh.scaling.setAll(1 + u * w.maxScale);
      if (w.mesh.material) w.mesh.material.alpha = Math.max(0, 1 - u * 1.1);
      if (w.life <= 0) {
        w.mesh.dispose();
        waves.splice(i, 1);
      }
    }

    if (camera && basePos) {
      if (shake > 0) {
        const ox = (Math.random() - 0.5) * shakeAmp * (shake / 0.22);
        const oy = (Math.random() - 0.5) * shakeAmp * (shake / 0.22);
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
    floats.forEach((f) => { f.mesh.material?.diffuseTexture?.dispose(); f.mesh.material?.dispose(); f.mesh.dispose(); });
    bursts.forEach((b) => b.mesh.dispose());
    waves.forEach((w) => w.mesh.dispose());
    confettiBits.forEach((c) => c.mesh.dispose());
    speedLineBits.forEach((s) => s.mesh.dispose());
    banners.forEach((b) => b.remove());
    floats.length = 0;
    bursts.length = 0;
    waves.length = 0;
    confettiBits.length = 0;
    speedLineBits.length = 0;
    banners.length = 0;
    shake = 0;
    shakeAmp = 0;
    freezeT = 0;
    freezePeak = 0;
  }

  function toast(text) {
    const node = document.createElement('div');
    node.className = 'kill-toast';
    node.textContent = text;
    document.body.appendChild(node);
    setTimeout(() => node.remove(), 750);
  }

  return {
    damageNumber,
    burst,
    shockwave,
    addShake,
    update,
    clear,
    toast,
    confetti,
    speedLines,
    banner,
    freeze,
    getTimeScale,
    hitstop: {
      freeze: (ms) => freeze(ms),
      get active() { return freezeT > 0; },
    },
  };
}