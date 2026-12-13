import {
  Color3,
  DynamicTexture,
  MeshBuilder,
  StandardMaterial,
  Vector3,
} from "../../last-days-apocalypse/vendor/babylon-lda.js";
import { RADIO, WEAPONS, ZOMBIES, rollOffers, xpToNext, DIFFICULTY, activeSynergies } from "./content.js";
import { makeCreep, makeGun } from "./view.js";
import {
  AIR,
  BLOCKS,
  SLUDGE,
  URANIUM,
  WOOD,
  chunkKey,
  mulberry32,
  raycast,
} from "./voxels.js";
import { disposeAggregate } from "./physics.js";

const TAU = Math.PI * 2;
const MAX_GEMS = 42;
const MAX_FLOATERS = 14;
const MAX_VFX = 42;

function raySphere(ox, oy, oz, dx, dy, dz, cx, cy, cz, radius) {
  const lx = ox - cx;
  const ly = oy - cy;
  const lz = oz - cz;
  const b = lx * dx + ly * dy + lz * dz;
  const c = lx * lx + ly * ly + lz * lz - radius * radius;
  const h = b * b - c;
  if (h < 0) return null;
  const s = Math.sqrt(h);
  let t = -b - s;
  if (t < 0) t = -b + s;
  if (t < 0) return null;
  return t;
}

export function createRun(opts) {
  return new Shift(opts);
}

class Shift {
  constructor(opts) {
    this.scene = opts.scene;
    this.camera = opts.camera;
    this.view = opts.view;
    this.world = opts.world;
    this.phys = opts.phys;
    this.mission = opts.mission;
    this.character = opts.character;
    this.save = opts.save;
    this.audio = opts.audio;
    this.mobile = !!opts.mobile;
    this.reduce = !!opts.reduce;
    this.onHurt = opts.onHurt;
    this.onThreat = opts.onThreat;
    this.onHit = opts.onHit;
    this.onToast = opts.onToast;
    const seed = opts.world.seed >>> 0;
    this.rng = mulberry32((seed ^ 0x9e3779b9) >>> 0);
    // Cosmetic jitter must not consume the gameplay stream: otherwise FPS,
    // camera shake, and spark timing change later loot and combat outcomes.
    this.fxRng = mulberry32((seed ^ 0x85ebca6b) >>> 0);
    this.elapsed = 0;
    this.left = opts.mission.time || 0;
    this.kills = 0;
    this.level = 1;
    this.xp = 0;
    this.nextXp = xpToNext(1);
    this.pendingPicks = 0;
    this.offers = null;
    this.weaponId = opts.character.weapon;
    this.equipped = new Set([this.weaponId]);
    this.weaponCooldowns = new Map();
    this.weaponModels = new Map();
    this.spells = { orbit: 0, lightning: 0, satchel: 0, frost: 0 };
    this.passives = {};
    this.fireCd = 0;
    this.fireHeld = false;
    this.mineCd = 0;
    this.placeCd = 0;
    this.bombCd = 0;
    this.lightningCd = 1.1;
    this.satchelCd = 5;
    this.grace = 7;
    this.iframe = 0;
    this.coyote = 0;
    this.jumpBuf = 0;
    this.stamina = 100;
    this.shake = 0;
    this.kick = 0;
    this.scrap = (opts.save.shop.scrap || 0) * 6;
    this.bonusTokens = 0;
    this.secretsGot = 0;
    this.baseHp = opts.character.hp + (opts.save.shop.hp || 0) * 12;
    this.hp = this.baseHp;
    this.maxHp = this.baseHp;
    this.diffKey = (opts.save.settings && opts.save.settings.difficulty) || "regular";
    this.diff = { spawn: 1, hp: 1, dmg: 1, reward: 1, ...(DIFFICULTY[this.diffKey] || {}) };
    this.hpScale = (1 + opts.mission.index * 0.12) * (this.diff.hp || 1);
    this.dmgScale = (1 + opts.mission.index * 0.08) * (this.diff.dmg || 1);
    this.cap = (opts.mobile ? 11 : 18) + (opts.mission.boss ? 1 : 0);
    this.spawnAcc = 0;
    this.surgeT = 40;
    this.uraniumToastT = 0;
    this.hitstop = 0;
    this.frenzyT = 0;
    this.frenzyBoost = 1;
    this.secondWindUsed = false;
    this.headshots = 0;
    this.killStreak = 0;
    this.bestStreak = 0;
    this.streakTimer = 0;
    this.streakTier = 0;
    this.overdrive = 0;
    this.synergies = new Set();
    this.barricades = new Set();
    this.tracerMats = new Map();
    this.bossRing = null;
    this.bossRingMat = null;
    this.bossSpawned = false;
    this.over = false;
    this.won = false;
    this.result = null;
    this.disposed = false;
    this.dirty = new Set();
    this.zombies = [];
    this.gems = [];
    this.floaters = [];
    this.pickups = [];
    this.projectiles = [];
    this.vfx = [];
    this.corpses = [];
    this.dynamics = [];
    this.secrets = opts.world.secrets.map((secret) => ({ ...secret, taken: false }));
    this.time = 0;
    this.radioAt = 12;
    this.growlAt = 3;
    this._aim = new Vector3();
    this._magDir = new Vector3();
    this._flat = new Vector3();
    this._right = new Vector3();
    this._axis = new Vector3();
    this._zero = new Vector3(0, 0, 0);
    this.lookingAtBlock = false;
    this.recompute();
    this.player = this.makeBody("player", opts.world.spawn.x, opts.world.spawn.y, opts.world.spawn.z, 1.7, 0.32, 72, true);
    this.player._arm = 2;
    this.poseGun();
    this.secretMeshes = this.secrets.map((secret) => {
      const size = secret.kind === "walkman"
        ? { width: 0.46, height: 0.2, depth: 0.1 }
        : secret.kind === "vhs"
          ? { width: 0.16, height: 0.32, depth: 0.07 }
          : { size: 0.3 };
      const mesh = MeshBuilder.CreateBox(`secret-${secret.kind}`, size, opts.scene);
      const mat = new StandardMaterial(`secret-mat-${secret.kind}`, opts.scene);
      mat.emissiveColor = secret.kind === "cube" ? new Color3(0.9, 0.25, 0.3) : secret.kind === "vhs" ? new Color3(0.2, 0.75, 0.95) : new Color3(0.95, 0.55, 0.2);
      mat.diffuseColor = mat.emissiveColor.clone().scale(0.4);
      mat.disableLighting = true;
      mesh.material = mat;
      mesh.position.set(secret.x, secret.y, secret.z);
      mesh.isPickable = false;
      if (this.view.glow) this.view.glow.addExcludedMesh(mesh);
      secret.mesh = mesh;
      secret.mat = mat;
      return mesh;
    });
    this.syncCamera(0);
    this.toast(`${opts.mission.name}. ${opts.mission.boss ? `Wake it, then kill the ${opts.mission.bossName || "Warden"}.` : "Survive the shift."}`);
  }

  recompute() {
    const shop = this.save.shop || {};
    this.maxHp = this.baseHp + (this.passives.hp || 0) * 18;
    this.hp = Math.min(this.hp, this.maxHp);
    this.dmgMul = 1 + (this.passives.damage || 0) * 0.16;
    this.rateMul = 1 + (this.passives.firerate || 0) * 0.12;
    this.extraPierce = this.passives.pierce || 0;
    this.magnet = 4.2 + (shop.magnet || 0) * 0.8 + (this.passives.magnet || 0) * 0.55;
    this.mineMul = this.character.mine * (1 + (this.passives.mining || 0) * 0.45);
    this.xpMul = 1 + (this.passives.xp || 0) * 0.18;
    this.speedStat = this.character.speed * (1 + (shop.speed || 0) * 0.06 + (this.passives.speed || 0) * 0.08);
    this.lifesteal = this.character.lifesteal + (this.passives.lifesteal || 0) * 0.03;
    const prevSynCount = this.synergies ? this.synergies.size : 0;
    const activeSyn = activeSynergies(this);
    if (this.synergies) {
      for (const syn of activeSyn) {
        if (!this.synergies.has(syn.id)) {
          this.synergies.add(syn.id);
          if (prevSynCount >= 0 && this.elapsed > 0) {
            this.toast(`⚡ SYNERGY: ${syn.name} — ${syn.text}`);
            this.audio.powerup();
          }
        }
      }
    }
    this.blast = (this.character.blast || 1) * (this.synergies?.has("demo") ? 1.25 : 1);
    this.scrapCap = 40 + (shop.pockets || 0) * 10;
    this.staminaMax = 100 + (shop.stims || 0) * 25;
    this.toughness = 1 - Math.min(0.5, (this.passives.helmet || 0) * 0.06 + (shop.vest || 0) * 0.04);
  }

  toast(text) {
    this.onToast?.(text);
  }

  releaseMesh(mesh) {
    if (!mesh) return;
    this.view?.forgetGlow?.(mesh);
    try { if (mesh.isDisposed?.() !== true) mesh.dispose(); } catch { /* already released */ }
  }

  releaseTree(node) {
    if (!node) return;
    this.view?.forgetGlowTree?.(node);
    try { if (node.isDisposed?.() !== true) node.dispose(); } catch { /* already released */ }
  }

  makeBody(name, x, y, z, height, radius, mass, hidden) {
    const mesh = MeshBuilder.CreateCapsule(name, { height, radius, tessellation: 8 }, this.scene);
    mesh.layerMask = hidden ? 0 : 0x0fffffff;
    mesh.isPickable = false;
    mesh.position.set(x, y, z);
    const agg = new this.phys.PhysicsAggregate(mesh, this.phys.PhysicsShapeType.CAPSULE, {
      mass,
      friction: 0.08,
      restitution: 0,
    }, this.scene);
    agg._arm = 1;
    if (agg.body) agg.body.disablePreStep = false;
    this.dynamics.push(agg);
    return { mesh, agg, _vel: new Vector3(), radius, height };
  }

  lockArms() {
    for (const agg of this.dynamics) {
      if (!agg?._arm || !agg.body) continue;
      agg._arm -= 1;
      if (agg._arm <= 0) agg.body.disablePreStep = true;
    }
  }

  still(body) {
    if (!body || this._noSpin) return;
    try { body.setAngularVelocity(this._zero); } catch { this._noSpin = true; }
  }

  playerPos() {
    const p = this.player.mesh.position;
    return p;
  }

  aim() {
    this._axis.set(0, 0, 1);
    this.camera.getDirectionToRef(this._axis, this._aim);
    if (this._aim.lengthSquared() < 1e-6) this._aim.set(0, 0, 1);
    this._aim.normalize();
    return this._aim;
  }

  flatBasis() {
    const aim = this.aim();
    this._flat.set(aim.x, 0, aim.z);
    if (this._flat.lengthSquared() < 1e-5) this._flat.set(0, 0, 1);
    this._flat.normalize();
    this._right.set(this._flat.z, 0, -this._flat.x);
    return { forward: this._flat, right: this._right };
  }

  mark(x, y, z) {
    // Smooth cave triangles use the eight voxel samples around each lattice
    // cube. A boundary edit can therefore alter edge and corner neighbor
    // chunks as well as the six face neighbors.
    for (let dz = -1; dz <= 1; dz++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) this.dirty.add(chunkKey(x + dx, y + dy, z + dz));
      }
    }
  }

  flush() {
    if (!this.dirty.size) return;
    for (const key of this.dirty) this.view.rebuild(this.world, key, this.phys);
    this.dirty.clear();
  }

  breakBlock(x, y, z, amount) {
    const hit = this.world.hurt(x, y, z, amount);
    if (!hit) return null;
    if (hit.broken) {
      this.barricades?.delete(`${x},${y},${z}`);
      this.scrap = Math.min(this.scrapCap || 40, this.scrap + (hit.scrap || 0));
      this.mark(x, y, z);
      if (hit.loot) this.spawnLoot(x + 0.5, y + 0.6, z + 0.5);
      if (hit.id === URANIUM && this.rng() < 0.14) {
        this.explode(x + 0.5, y + 0.5, z + 0.5, 2.6 * this.blast, 14 * this.dmgMul, 3.2, 0.35);
        if (this.uraniumToastT <= 0) {
          this.toast("That vein was hot. It still is.");
          this.uraniumToastT = 3;
        }
      }
    }
    return hit;
  }

  spawnLoot(x, y, z) {
    const roll = this.rng();
    const kind = roll < 0.42 ? "med" : roll < 0.68 ? "xp" : roll < 0.84 ? "token" : roll < 0.93 ? "overdrive" : "magnet";
    const mesh = kind === "token"
      ? MeshBuilder.CreateBox(`loot-${kind}`, { width: 0.42, height: 0.1, depth: 0.42 }, this.scene)
      : kind === "overdrive"
        ? MeshBuilder.CreateBox(`loot-${kind}`, { width: 0.34, height: 0.34, depth: 0.34 }, this.scene)
        : MeshBuilder.CreateSphere(`loot-${kind}`, { diameter: kind === "med" ? 0.42 : 0.36, segments: 6 }, this.scene);
    const mat = new StandardMaterial(`loot-mat-${this.pickups.length}`, this.scene);
    mat.disableLighting = true;
    mat.emissiveColor = kind === "med" ? new Color3(0.25, 1, 0.42)
      : kind === "xp" ? new Color3(1, 0.82, 0.18)
        : kind === "token" ? new Color3(1, 0.42, 0.12)
          : kind === "overdrive" ? new Color3(1, 0.32, 0.86)
            : new Color3(0.2, 0.9, 1);
    mesh.material = mat;
    mesh.position.set(x, y, z);
    mesh.isPickable = false;
    try { this.view.glow.addExcludedMesh(mesh); } catch { /* glow optional */ }
    this.pickups.push({ kind, x, y, z, mesh, mat, age: 0, vx: 0, vy: 0, vz: 0 });
  }

  ensureOffers() {
    if (this.pendingPicks > 0 && !this.offers && !this.over) {
      this.offers = rollOffers(this, this.rng);
      this.audio.level();
    }
  }

  choose(index) {
    const offer = this.offers?.[index];
    if (!offer || this.over) return false;
    if (offer.kind === "weapon") {
      this.equipped.add(offer.id);
      this.weaponId = offer.id;
      this.poseGun();
      this.swing = 1;
    } else if (offer.kind === "spell") {
      this.spells[offer.id] = (this.spells[offer.id] || 0) + 1;
    } else if (offer.kind === "passive") {
      this.passives[offer.id] = (this.passives[offer.id] || 0) + 1;
      if (offer.id === "hp") this.hp += 18;
    } else if (offer.kind === "heal") {
      this.hp += 40;
    } else if (offer.kind === "scrap") {
      this.scrap = Math.min(this.scrapCap || 40, this.scrap + 8);
    } else if (offer.kind === "cash") {
      this.bonusTokens += 6;
    }
    this.recompute();
    this.hp = Math.min(this.maxHp, this.hp);
    this.offers = null;
    this.pendingPicks = Math.max(0, this.pendingPicks - 1);
    return true;
  }

  addXp(amount) {
    if (this.over || !Number.isFinite(amount) || amount <= 0) return;
    const streakXp = this.streakTier >= 3 ? 1.4 : this.streakTier >= 2 ? 1.25 : this.streakTier >= 1 ? 1.15 : 1;
    this.xp += amount * this.xpMul * streakXp;
    while (this.xp >= this.nextXp) {
      this.xp -= this.nextXp;
      this.level += 1;
      this.pendingPicks += 1;
      this.nextXp = xpToNext(this.level);
    }
  }

  damagePlayer(amount, shake = 0.45, bypass = false, from = null) {
    if (this.over || !Number.isFinite(amount) || amount <= 0) return;
    if (!bypass && (this.grace > 0 || this.iframe > 0)) return;
    const applied = amount * (Number.isFinite(this.toughness) ? this.toughness : 1);
    if (!Number.isFinite(applied) || applied <= 0) return;
    this.hp -= applied;
    if (!bypass) this.iframe = 0.42;
    this.shake = Math.min(1.3, this.shake + shake);
    this.audio.hurt();
    this.onHurt?.(!bypass);
    if (from) this.onThreat?.(from);
    if (this.hp <= 0) {
      if ((this.passives.secondwind || 0) > 0 && !this.secondWindUsed) {
        this.secondWindUsed = true;
        this.hp = Math.round(this.maxHp * (0.5 + 0.25 * (Math.min(2, this.passives.secondwind) - 1)));
        this.iframe = 2;
        this.toast("Second wind! Back on your feet — half health, full spite.");
        this.audio.level();
        return;
      }
      this.hp = 0;
      this.finish(false);
    }
  }

  poseGun() {
    for (const { mesh } of this.weaponModels.values()) this.releaseTree(mesh);
    this.weaponModels.clear();
    const visible = [this.weaponId, ...[...this.equipped].reverse().filter((id) => id !== this.weaponId)].slice(0, 3);
    visible.forEach((id, index) => {
      const mesh = makeGun(this.scene, this.camera, this.view.gunMat, this.view.glow, id);
      if (index) {
        mesh.scaling.set(0.72, 0.72, 0.72);
        mesh.position.set(index === 1 ? -0.27 : -0.04, -0.29, 0.57);
      }
      this.weaponModels.set(id, { mesh, y: mesh.position.y, z: mesh.position.z, recoil: 0 });
    });
  }

  syncCamera(dt) {
    const p = this.player.mesh.position;
    const mag = this.reduce ? 0 : this.shake * 0.08;
    this.camera.position.set(
      p.x + (this.fxRng() - 0.5) * mag,
      p.y + 0.62 + (this.fxRng() - 0.5) * mag * 0.5,
      p.z + (this.fxRng() - 0.5) * mag,
    );
    const aim = this.aim();
    for (let step = 0; step < 4; step++) {
      const c = this.camera.position;
      if (!this.world.solid(c.x, c.y, c.z)) break;
      c.x -= aim.x * 0.35;
      c.y -= 0.22;
      c.z -= aim.z * 0.35;
    }
    this.shake = Math.max(0, this.shake - dt * 6);
    this.kick = Math.max(0, this.kick - dt * 9);
    const stride = this.reduce ? 0 : (this.stepDip || 0);
    this.swing = Math.max(0, (this.swing || 0) - dt * 4.5);
    const dig = Math.sin(this.swing * Math.PI) * 0.7;
    for (const model of this.weaponModels.values()) {
      const { mesh, y, z } = model;
      model.recoil = Math.max(0, model.recoil - dt * 9);
      const recoil = this.reduce ? 0 : model.recoil;
      mesh.position.y = y - stride * 0.04;
      mesh.position.z = Math.max(0.44, z) - recoil * 0.16;
      mesh.rotation.x = this.reduce ? 0 : recoil * 0.22 - dig;
      mesh.muzzle.setEnabled(recoil > 0.18);
    }
    this.audio.aim(p.x, p.z, this.camera.rotation.y);
  }

  isGrounded(vy) {
    const p = this.player.mesh.position;
    const hit = raycast(this.world, p.x, p.y, p.z, 0, -1, 0, 1.25);
    return !!(hit && hit.dist < 1.02 && vy < 3 && vy > -6);
  }

  update(dt, input, simulate) {
    if (this.disposed) return;
    dt = Math.min(0.05, Math.max(0, dt));
    if (this.hitstop > 0) {
      this.hitstop = Math.max(0, this.hitstop - dt);
      if (this.hitstop > 0) dt *= 0.08;
    }
    this.time += dt;
    this.lockArms();
    this.ensureOffers();
    this.view.pulse(this.time);
    if (!simulate || this.offers || this.over) {
      this.aimed = false;
      this.assist = false;
      this.aimName = "";
      for (const floater of this.floaters) floater.mesh.setEnabled(!this.offers);
      this.syncCamera(dt);
      return;
    }
    for (const floater of this.floaters) if (!floater.mesh.isEnabled()) floater.mesh.setEnabled(true);
    this.elapsed += dt;
    this.grace = Math.max(0, this.grace - dt);
    this.iframe = Math.max(0, this.iframe - dt);
    this.uraniumToastT = Math.max(0, (this.uraniumToastT || 0) - dt);
    this.overdrive = Math.max(0, (this.overdrive || 0) - dt);
    if (this.streakTimer > 0) {
      this.streakTimer = Math.max(0, this.streakTimer - dt);
      if (this.streakTimer <= 0) {
        this.killStreak = 0;
        this.streakTier = 0;
      }
    }
    if (!this.mission.boss) {
      this.left -= dt;
      if (this.left <= 0) {
        this.left = 0;
        this.finish(true);
        this.syncCamera(dt);
        return;
      }
    }
    this.movePlayer(dt, input);
    if (this.over) {
      this.syncCamera(dt);
      return;
    }
    this.tickCombat(dt, input);
    this.tickProjectiles(dt);
    this.tickZombies(dt);
    this.tickGems(dt);
    this.tickFloaters(dt);
    this.tickPickups(dt);
    this.tickSecrets(dt);
    this.tickDirector(dt);
    this.tickAmbience(dt);
    this.tickVfx(dt);
    this.flush();
    this.syncCamera(dt);
    this.audio.tick(dt, this.zombies.some((z) => z.def.boss));
    this.radioAt -= dt;
    if (this.radioAt <= 0) {
      this.radioAt = 24;
      this.toast(RADIO[Math.floor(this.fxRng() * RADIO.length)]);
    }
    if (this.mission.boss && this.bossSpawned && !this.zombies.some((z) => z.def.boss)) {
      if (this.mission.bossWinToast) this.toast(this.mission.bossWinToast);
      this.finish(true);
    }
  }

  movePlayer(dt, input) {
    const body = this.player.agg.body;
    if (!body) return;
    const v = body.getLinearVelocity();
    const vy0 = v.y;
    const { forward, right } = this.flatBasis();
    let wishX = forward.x * (input.forward || 0) + right.x * (input.strafe || 0);
    let wishZ = forward.z * (input.forward || 0) + right.z * (input.strafe || 0);
    const wish = Math.hypot(wishX, wishZ);
    if (wish > 1) { wishX /= wish; wishZ /= wish; }
    const moving = wish > 0.2;
    const dirX = wish > 0.01 ? wishX / Math.min(1, wish) : 0;
    const dirZ = wish > 0.01 ? wishZ / Math.min(1, wish) : 0;
    let speed = this.speedStat * (this.streakTier >= 1 ? 1.1 : 1);
    if ((this.passives.adrenaline || 0) > 0 && this.hp < this.maxHp * 0.4) {
      speed *= 1 + (this.passives.adrenaline || 0) * 0.08;
    }
    const staminaMax = this.staminaMax || 100;
    const stimRegen = 1 + (this.save.shop.stims || 0) * 0.35;
    if (input.sprint && moving && (this.stamina > 1 || this.overdrive > 0)) {
      speed *= 1.42;
      if (this.overdrive <= 0) this.stamina = Math.max(0, this.stamina - dt * 34);
    } else {
      this.stamina = Math.min(staminaMax, this.stamina + dt * 20 * stimRegen);
    }
    const p = this.player.mesh.position;
    const foot = this.world.get(p.x, p.y - 0.75, p.z);
    if (foot === SLUDGE) {
      speed *= 0.52;
      this.damagePlayer(8 * dt, 0.05, true);
      if (!this.sludgeTold) {
        this.sludgeTold = true;
        this.toast("Sludge. It slows you. It does not slow them.");
      }
    }
    if (this.world.biome === "foundry" && this.world.get(p.x, p.y - 1.6, p.z) === URANIUM) {
      this.damagePlayer(7 * dt, 0.04, true);
      if (!this.hotTold) {
        this.hotTold = true;
        this.toast("The channel is hot. Stay on the asphalt.");
      }
    }
    const grounded = this.isGrounded(vy0);
    if (grounded && (this.fallVy || 0) < -4.2 && (this.airTime || 0) > 0.16) {
      const punch = Math.min(0.55, (-this.fallVy - 4) * 0.05);
      this.shake = Math.min(1.1, this.shake + punch);
      this.audio.land();
    }
    if (!grounded && vy0 < 0) this.fallVy = Math.min(this.fallVy || 0, vy0);
    else if (grounded) this.fallVy = 0;
    this.airTime = grounded ? 0 : (this.airTime || 0) + dt;
    if (grounded && moving) {
      this.stepT = (this.stepT || 0) - dt;
      if (this.stepT <= 0) {
        this.stepT = input.sprint && this.stamina > 1 ? 0.28 : 0.42;
        this.audio.step();
        this.stepDip = 1;
      }
    } else this.stepT = 0.16;
    if (grounded && vy0 <= 1) this.jumped = false;
    if (grounded) this.coyote = 0.14;
    else this.coyote = Math.max(0, this.coyote - dt);
    if (input.jump) this.jumpBuf = 0.14;
    else this.jumpBuf = Math.max(0, this.jumpBuf - dt);
    let vy = vy0;
    if (this.jumpBuf > 0 && this.coyote > 0) {
      vy = 8.35;
      this.jumpBuf = 0;
      this.coyote = 0;
      if (!this.jumped) this.audio.jump();
      this.jumped = true;
    } else if (grounded && moving) {
      const tx = Math.floor(p.x + dirX * 0.52);
      const tz = Math.floor(p.z + dirZ * 0.52);
      const fy = Math.floor(p.y - 0.75);
      if (this.world.solid(tx, fy, tz) && !this.world.solid(tx, fy + 1, tz) && !this.world.solid(tx, fy + 2, tz)) vy = 6.6;
    }
    vy = Math.max(-30, Math.min(12, vy));
    const scale = wish > 1 ? 1 : wish;
    this.player._vel.set(dirX * speed * scale, vy, dirZ * speed * scale);
    body.setLinearVelocity(this.player._vel);
    this.still(body);
    if (this.world.solid(p.x, p.y, p.z)) {
      this.stuck = (this.stuck || 0) + dt;
      if (this.stuck > 0.35) {
        p.y += 1.1;
        this.player.agg._arm = 1;
        body.disablePreStep = false;
        this.stuck = 0;
      }
    } else this.stuck = 0;
    if (p.y < 0.6) {
      p.set(this.world.spawn.x, this.world.spawn.y, this.world.spawn.z);
      this.player.agg._arm = 1;
      body.disablePreStep = false;
      this.damagePlayer(12, 0.4, true);
    }
  }

  weapon() {
    return WEAPONS[this.weaponId] || WEAPONS.pistol;
  }

  get fireCd() {
    return this.weaponCooldowns.get(this.weaponId) || 0;
  }

  set fireCd(value) {
    this.weaponCooldowns.set(this.weaponId, value);
  }

  tickCombat(dt, input) {
    for (const [id, cooldown] of this.weaponCooldowns) {
      this.weaponCooldowns.set(id, Math.max(0, cooldown - dt));
    }
    this.mineCd = Math.max(0, this.mineCd - dt);
    this.placeCd = Math.max(0, this.placeCd - dt);
    this.scrapTold = Math.max(0, (this.scrapTold || 0) - dt);
    this.bombCd = Math.max(0, this.bombCd - dt);
    const origin = this.camera.position;
    const dir = this.aim();
    const look = raycast(this.world, origin.x, origin.y, origin.z, dir.x, dir.y, dir.z, 7.4);
    if (look && look.dist > 0 && look.dist < 7.2) {
      this.view.highlight.position.set(look.x + 0.5, look.y + 0.5, look.z + 0.5);
      this.view.highlight.setEnabled(true);
      const hard = BLOCKS[look.id]?.hard;
      const worn = this.world.damage.get(`${look.x},${look.y},${look.z}`) || 0;
      const t = hard && Number.isFinite(hard) && hard > 0 ? Math.min(1, worn / hard) : 0;
      const edge = this.view.highlight.getChildMeshes()[0];
      if (edge?.material) {
        if (look.id === URANIUM) edge.material.emissiveColor.set(0.45, 1, 0.2);
        else edge.material.emissiveColor.set(1, 0.78 - t * 0.55, 0.22 + t * 0.55);
      }
    } else this.view.highlight.setEnabled(false);

    this.lookingAtBlock = !!(look && look.dist > 0 && look.dist < 7.2 && Number.isFinite(BLOCKS[look.id]?.hard));
    const seen = this.enemyInSights(dir);
    const lock = this.mobile ? 0.93 : 0.965;
    this.assist = !!seen;
    this.aimed = !!(seen && seen.dot >= lock);
    const prev = look?.prev;
    const sludge = !!(prev && look.dist < 7.2 && this.world.get(prev.x, prev.y, prev.z) === SLUDGE);
    this.aimName = this.aimed ? this.targetLabel(seen.zombie) : (sludge ? "Sludge · burns" : (look && look.dist < 7.2 ? this.blockLabel(look.id, this.world.damage.get(`${look.x},${look.y},${look.z}`) || 0) : ""));
    const triggerHeld = !!input.fire;
    const freshTrigger = !!input.firePressed || (triggerHeld && !this.fireHeld);
    this.fireHeld = triggerHeld;
    const assistedFire = !!input.auto && this.assist;
    let fireDir = dir;
    if (seen && (this.mobile || assistedFire) && seen.dot >= 0.91) {
      const zp = seen.zombie.mesh.position;
      const mx = zp.x - origin.x;
      const my = zp.y + seen.zombie.def.height * 0.15 - origin.y;
      const mz = zp.z - origin.z;
      const mlen = Math.hypot(mx, my, mz) || 1;
      const pull = seen.dot >= 0.94 ? 0.78 : 0.48;
      this._magDir.set(
        dir.x * (1 - pull) + (mx / mlen) * pull,
        dir.y * (1 - pull) + (my / mlen) * pull,
        dir.z * (1 - pull) + (mz / mlen) * pull,
      );
      this._magDir.normalize();
      fireDir = this._magDir;
    }
    for (const id of this.equipped) {
      const weapon = WEAPONS[id];
      if (assistedFire || freshTrigger || (weapon.auto && triggerHeld)) this.shoot(origin, fireDir, weapon);
    }
    if (input.mine && this.mineCd <= 0) this.shovel(origin, dir);
    if (input.place && this.placeCd <= 0) this.place(look);
    if (input.bomb && this.bombCd <= 0) this.throwGrenade(origin, dir);
    this.tickSpells(dt);
  }

  blockLabel(id, worn = 0) {
    const info = BLOCKS[id];
    if (!info) return "";
    if (!Number.isFinite(info.hard)) return "Bedrock";
    const swing = 3.2 * this.mineMul;
    const swings = Math.ceil(info.hard / swing);
    const left = Math.max(1, Math.ceil((info.hard - worn) / swing));
    const count = swings > 1 ? ` · ${left}` : "";
    if (info.glow === "green") return `Uranium · hot${count}`;
    if (info.loot) return "Crate · scrap";
    if ((info.scrap || 0) >= 2 || info.hard > swing) return `${info.name}${count}`;
    return "";
  }

  targetLabel(zombie) {
    const def = zombie.def;
    const tag = def.boss ? "boss" : def.explode ? "blast" : def.spit ? "acid" : def.charge ? "rush" : def.aura ? "burn" : def.sludge ? "sludge" : def.scream ? "calls" : "";
    return `${zombie.elite ? "Elite " : ""}${def.name}${tag ? ` · ${tag}` : ""}`;
  }

  enemyInSights(dir) {
    const o = this.camera.position;
    let best = null;
    let bestDot = 0.88;
    for (const zombie of this.zombies) {
      if (zombie.dead || zombie.hp <= 0) continue;
      const p = zombie.mesh.position;
      const dx = p.x - o.x;
      const dy = p.y - o.y;
      const dz = p.z - o.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist < 0.4 || dist > 34) continue;
      const dot = (dx * dir.x + dy * dir.y + dz * dir.z) / dist;
      if (dot <= bestDot) continue;
      const block = raycast(this.world, o.x, o.y, o.z, dir.x, dir.y, dir.z, dist);
      if (block && block.dist < dist - 0.5) continue;
      best = zombie;
      bestDot = dot;
    }
    return best ? { zombie: best, dot: bestDot } : null;
  }

  shoot(origin, dir, weapon = this.weapon()) {
    if (this.weaponCooldowns.get(weapon.id) > 0) return;
    const rateBoost = this.rateMul * (this.frenzyBoost || 1) * (this.streakTier >= 2 ? 1.18 : 1) * (this.overdrive > 0 ? 1.45 : 1);
    this.weaponCooldowns.set(weapon.id, weapon.rate / rateBoost);
    const recoil = weapon.pellets > 3 ? 1.45 : weapon.rate >= 0.45 ? 1.2 : weapon.rate <= 0.1 ? 0.42 : 0.8;
    this.kick = Math.max(this.kick, recoil);
    const model = this.weaponModels.get(weapon.id);
    if (model) model.recoil = recoil;
    this.audio.shoot(weapon.id);
    const dmgBoost = this.dmgMul * (this.streakTier >= 3 ? 1.25 : 1);
    if (weapon.launcher) {
      this.launchRocket(origin, dir, weapon.dmg * (this.streakTier >= 3 ? 1.25 : 1));
      return;
    }
    const pierce = (weapon.pierce || 0) + this.extraPierce;
    const chill = weapon.chill ? 1.4 : 0;
    const tone = weapon.id === "tesla" ? "cyan" : weapon.id === "frostbite" ? "ice" : weapon.id === "rifle" || weapon.id === "crossbow" ? "gold" : weapon.id === "flamer" ? "fire" : "orange";
    const chainJumps = (weapon.chain || 0) + (weapon.id === "tesla" && this.synergies?.has("voltage") ? 2 : 0);
    for (let pellet = 0; pellet < weapon.pellets; pellet++) {
      const shot = new Vector3(
        dir.x + (this.rng() - 0.5) * weapon.spread,
        dir.y + (this.rng() - 0.5) * weapon.spread,
        dir.z + (this.rng() - 0.5) * weapon.spread,
      );
      shot.normalize();
      const firstHit = this.fireRay(origin.x, origin.y, origin.z, shot, weapon.range, weapon.dmg * dmgBoost, weapon.block * this.mineMul, pierce, !!weapon.burn, chill, model?.mesh.muzzle, tone);
      if (firstHit && chainJumps > 0) this.chainLightning(firstHit, chainJumps, weapon.dmg * dmgBoost);
    }
  }

  chainLightning(from, jumps, damage) {
    let px = from.mesh.position.x;
    let py = from.mesh.position.y;
    let pz = from.mesh.position.z;
    const hitSet = new Set([from]);
    const chillChain = this.synergies?.has("voltage");
    for (let j = 0; j < jumps; j++) {
      let best = null;
      let bestD = 13;
      for (const zombie of this.zombies) {
        if (zombie.dead || zombie.hp <= 0 || hitSet.has(zombie)) continue;
        const q = zombie.mesh.position;
        const d = Math.hypot(q.x - px, q.y - py, q.z - pz);
        if (d < bestD) { bestD = d; best = zombie; }
      }
      if (!best) break;
      hitSet.add(best);
      const q = best.mesh.position;
      this.tracer(px, py, pz, q.x, q.y, q.z, "cyan");
      this.spark(q.x, q.y, q.z, new Color3(0.55, 0.85, 1));
      this.audio.zap();
      if (chillChain) best.slow = Math.max(best.slow, 1.2);
      this.hurtZombie(best, damage * (1 - j * 0.18), { x: 0, y: 0.4, z: 0 });
      px = q.x; py = q.y; pz = q.z;
    }
  }

  fireRay(ox, oy, oz, dir, range, damage, blockDmg, pierce, burn, chill = 0, muzzleMesh, tone = "orange") {
    let x = ox;
    let y = oy;
    let z = oz;
    let left = range;
    let guards = pierce + 1;
    let firstHit = null;
    let moved = false;
    while (guards > 0 && left > 0.2) {
      const block = raycast(this.world, x, y, z, dir.x, dir.y, dir.z, left);
      let best = null;
      for (const zombie of this.zombies) {
        if (zombie.dead || zombie.hp <= 0) continue;
        const p = zombie.mesh.position;
        const t = raySphere(x, y, z, dir.x, dir.y, dir.z, p.x, p.y, p.z, zombie.radius + 0.18);
        if (t == null || t > left) continue;
        if (!best || t < best.t) best = { zombie, t };
      }
      if (best && (!block || best.t < block.dist)) {
        if (!firstHit) firstHit = best.zombie;
        const hy = y + dir.y * best.t;
        const crit = hy >= best.zombie.mesh.position.y + best.zombie.def.height * 0.22;
        if (chill > 0) best.zombie.slow = Math.max(best.zombie.slow, chill);
        this.hurtZombie(best.zombie, crit ? damage * 1.5 : damage, dir, burn, crit);
        const step = best.t + 0.35;
        x += dir.x * step;
        y += dir.y * step;
        z += dir.z * step;
        moved = true;
        left -= step;
        guards -= 1;
        this.spark(x, y, z, crit ? new Color3(1, 0.9, 0.35) : new Color3(1, 0.82, 0.45));
        continue;
      }
      if (block && block.dist > 0 && block.dist <= left) {
        this.breakBlock(block.x, block.y, block.z, blockDmg);
        x += dir.x * block.dist;
        y += dir.y * block.dist;
        z += dir.z * block.dist;
        moved = true;
        this.spark(x, y, z, new Color3(0.9, 0.75, 0.5));
      }
      break;
    }
    if (!moved) {
      const reach = Math.min(range, 22);
      x = ox + dir.x * reach;
      y = oy + dir.y * reach;
      z = oz + dir.z * reach;
    }
    const muzzle = muzzleMesh?.getAbsolutePosition?.();
    const sx = muzzle ? muzzle.x : ox + dir.x * 0.4;
    const sy = muzzle ? muzzle.y : oy + dir.y * 0.4;
    const sz = muzzle ? muzzle.z : oz + dir.z * 0.4;
    this.tracer(sx, sy, sz, x, y, z, tone);
    return firstHit;
  }

  shovel(origin, dir) {
    this.mineCd = Math.max(0.15, 0.32 / Math.max(0.4, this.mineMul));
    this.kick = 0.6;
    this.swing = 1;
    const hit = raycast(this.world, origin.x, origin.y, origin.z, dir.x, dir.y, dir.z, 7.2);
    let kind = "miss";
    if (hit && hit.dist > 0) {
      const info = BLOCKS[hit.id];
      if (!info || !Number.isFinite(info.hard)) kind = "rock";
      else {
        const broke = this.breakBlock(hit.x, hit.y, hit.z, 3.2 * this.mineMul);
        kind = broke?.broken ? "break" : info.hard > 3.2 ? "hard" : "soft";
        this.chips(hit.x + 0.5, hit.y + 0.55, hit.z + 0.5, broke?.broken ? 7 : 4, info.color);
      }
    }
    const o = this.player.mesh.position;
    let connected = false;
    for (const zombie of this.zombies) {
      if (zombie.dead || zombie.hp <= 0) continue;
      const p = zombie.mesh.position;
      const dx = p.x - o.x;
      const dy = (p.y - o.y) * 0.45;
      const dz = p.z - o.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist > 2.35) continue;
      const dot = (dx * dir.x + dz * dir.z) / (Math.hypot(dx, dz) || 1);
      if (dot < 0.25) continue;
      this.hurtZombie(zombie, 15 * this.mineMul, dir, false);
      connected = true;
    }
    if (connected && (kind === "miss" || kind === "soft")) kind = "flesh";
    if (connected) this.hitstop = Math.max(this.hitstop || 0, 0.04);
    this.audio.shovel(kind);
  }

  place(look) {
    this.placeCd = 0.22;
    if (this.scrap < 1) {
      if ((this.scrapTold || 0) <= 0) {
        this.scrapTold = 1.6;
        this.toast("No scrap. Break a crate or a wall.");
      }
      return;
    }
    if (!look?.prev) return;
    const cell = look.prev;
    if (!this.world.inBounds(cell.x, cell.y, cell.z)) return;
    const id = this.world.get(cell.x, cell.y, cell.z);
    if (id !== AIR && id !== SLUDGE) return;
    const p = this.player.mesh.position;
    if (Math.abs(p.x - (cell.x + 0.5)) < 0.8 && Math.abs(p.z - (cell.z + 0.5)) < 0.8 && Math.abs(p.y - (cell.y + 0.5)) < 1.25) return;
    this.world.set(cell.x, cell.y, cell.z, WOOD);
    this.barricades?.add(`${cell.x},${cell.y},${cell.z}`);
    const above = cell.y + 1;
    const headroom = this.world.inBounds(cell.x, above, cell.z) && (this.world.get(cell.x, above, cell.z) === AIR || this.world.get(cell.x, above, cell.z) === SLUDGE);
    const clearOfYou = !(Math.abs(p.y - (above + 0.5)) < 1.25 && Math.abs(p.x - (cell.x + 0.5)) < 0.8 && Math.abs(p.z - (cell.z + 0.5)) < 0.8);
    if (headroom && clearOfYou) {
      this.world.set(cell.x, above, cell.z, WOOD);
      this.barricades?.add(`${cell.x},${above},${cell.z}`);
    }
    this.scrap -= 1;
    this.mark(cell.x, cell.y, cell.z);
    this.audio.shovel();
    this.kick = 0.4;
    this.chips(cell.x + 0.5, cell.y + 0.55, cell.z + 0.5, 5);
  }

  throwGrenade(origin, dir) {
    this.bombCd = 7.2;
    const mesh = MeshBuilder.CreateSphere("nade", { diameter: 0.28, segments: 6 }, this.scene);
    const mat = new StandardMaterial("nade-mat", this.scene);
    mat.diffuseColor = new Color3(0.35, 0.16, 0.1);
    mat.emissiveColor = new Color3(1, 0.42, 0.08);
    mesh.material = mat;
    mesh.isPickable = false;
    mesh.position.set(origin.x + dir.x * 0.7, origin.y + dir.y * 0.4 - 0.1, origin.z + dir.z * 0.7);
    const agg = new this.phys.PhysicsAggregate(mesh, this.phys.PhysicsShapeType.SPHERE, { mass: 1.2, friction: 0.5, restitution: 0.15 }, this.scene);
    agg._arm = 1;
    if (agg.body) {
      agg.body.disablePreStep = false;
      const vel = new Vector3(dir.x * 12, dir.y * 12 + 3.2, dir.z * 12);
      agg.body.setLinearVelocity(vel);
    }
    this.dynamics.push(agg);
    this.projectiles.push({ kind: "grenade", mesh, mat, agg, life: 1.35, radius: 3.15 * this.blast, damage: 54, power: 7.2, self: 0.45 });
    this.audio.shoot("launcher");
  }

  launchRocket(origin, dir, damage = this.weapon().dmg) {
    const mesh = MeshBuilder.CreateSphere("rocket", { diameter: 0.22, segments: 6 }, this.scene);
    const mat = new StandardMaterial("rocket-mat", this.scene);
    mat.emissiveColor = new Color3(1, 0.55, 0.2);
    mesh.material = mat;
    mesh.isPickable = false;
    const speed = 22;
    mesh.position.set(origin.x + dir.x * 0.8, origin.y + dir.y * 0.8, origin.z + dir.z * 0.8);
    this.projectiles.push({
      kind: "rocket",
      mesh,
      mat,
      x: mesh.position.x,
      y: mesh.position.y,
      z: mesh.position.z,
      vx: dir.x * speed,
      vy: dir.y * speed,
      vz: dir.z * speed,
      life: 1.15,
      radius: 2.7 * this.blast,
      damage: damage * this.dmgMul,
      power: 6.4,
      self: 0.32,
    });
  }

  launchBlob(zombie) {
    const origin = zombie.mesh.position;
    const p = this.player.mesh.position;
    const dx = p.x - origin.x;
    const dy = (p.y + 0.2) - origin.y;
    const dz = p.z - origin.z;
    const len = Math.hypot(dx, dy, dz) || 1;
    const speed = 9;
    const mesh = MeshBuilder.CreateSphere("blob", { diameter: 0.52, segments: 6 }, this.scene);
    const mat = new StandardMaterial("blob-mat", this.scene);
    mat.emissiveColor = new Color3(0.55, 1, 0.12);
    mat.disableLighting = true;
    mesh.material = mat;
    mesh.isPickable = false;
    try { this.view.glow.addExcludedMesh(mesh); } catch { /* glow optional */ }
    mesh.position.copyFrom(origin);
    this.projectiles.push({
      kind: "blob",
      mesh,
      mat,
      x: origin.x,
      y: origin.y,
      z: origin.z,
      vx: (dx / len) * speed,
      vy: (dy / len) * speed,
      vz: (dz / len) * speed,
      life: 2.4,
      radius: 1.35,
      damage: 14 * this.dmgScale * (zombie.dmgMul || 1),
      power: 2.2,
      self: 1,
      sludge: true,
    });
  }

  floatHit(x, y, z, amount, crit = false) {
    const n = Math.round(amount);
    if (n < 1 || !this.scene) return;
    if (this.floaters.length >= MAX_FLOATERS) {
      const old = this.floaters.shift();
      this.releaseMesh(old.mesh);
      old.mat.dispose();
      old.tex.dispose();
    }
    const plane = MeshBuilder.CreatePlane("hitn", { width: 1.35, height: 0.62 }, this.scene);
    const tex = new DynamicTexture("hitn-tex", { width: 128, height: 64 }, this.scene, false, undefined, undefined, true);
    tex.hasAlpha = false;
    const ctx = tex.getContext();
    ctx.fillStyle = crit ? "#4a2408" : "#24160f";
    ctx.fillRect(0, 0, 128, 64);
    ctx.font = "700 42px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = crit ? "#ffe26a" : n >= 40 ? "#ffd15a" : "#fff6e4";
    ctx.fillText(crit ? `${n}!` : String(n), 64, 32);
    tex.update();
    const mat = new StandardMaterial("hitn-mat", this.scene);
    mat.diffuseTexture = tex;
    mat.emissiveTexture = tex;
    mat.emissiveColor = new Color3(1, 1, 1);
    mat.disableLighting = true;
    mat.backFaceCulling = false;
    plane.material = mat;
    plane.isPickable = false;
    plane.billboardMode = 0;
    plane.renderingGroupId = 2;
    plane.position.set(x + (this.fxRng() - 0.5) * 0.35, y, z);
    const scale = crit ? 1.48 : n >= 40 ? 1.45 : n >= 20 ? 1.15 : 0.92;
    plane.scaling.setAll(scale);
    plane.lookAt(this.camera.position);
    plane.rotation.y += Math.PI;
    this.view?.glow?.addExcludedMesh(plane);
    this.floaters.push({ mesh: plane, mat, tex, life: 0.85 });
  }

  tickFloaters(dt) {
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const floater = this.floaters[i];
      floater.life -= dt;
      floater.mesh.position.y += 0.55 * dt;
      floater.mesh.lookAt(this.camera.position);
      floater.mesh.rotation.y += Math.PI;
      if (floater.life <= 0) {
        this.releaseMesh(floater.mesh);
        floater.mat.dispose();
        floater.tex.dispose();
        this.floaters.splice(i, 1);
      }
    }
  }

  hurtZombie(zombie, damage, dir, burn, crit = false) {
    if (!zombie || zombie.dead || zombie.hp <= 0) return;
    if (this.synergies?.has("shatter") && zombie.slow > 0) damage *= 1.35;
    const dealt = Math.min(zombie.hp, Math.max(0, Number.isFinite(damage) ? damage : 0));
    if (dealt <= 0) return;
    zombie.hp -= dealt;
    zombie.hit = 0.12;
    if (crit) this.headshots += 1;
    this.onHit?.(crit);
    const mark = zombie.mesh.position;
    this.floatHit(mark.x, mark.y + zombie.def.height * 0.45, mark.z, dealt, crit);
    if (burn) zombie.burn = Math.max(zombie.burn, 2.2);
    if (this.lifesteal > 0) this.hp = Math.min(this.maxHp, this.hp + dealt * this.lifesteal);
    if (crit) this.audio.crit();
    else this.audio.hit();
    const body = zombie.agg.body;
    if (body && dir) {
      const v = body.getLinearVelocity();
      const kick = 4.2 * (40 / zombie.def.mass);
      zombie._vel.set(v.x + dir.x * kick, v.y + 1.4, v.z + dir.z * kick);
      body.setLinearVelocity(zombie._vel);
      zombie.stun = Math.max(zombie.stun, 0.08);
    }
    if (zombie.hp <= 0) zombie.dead = true;
  }

  tickSpells(dt) {
    const rankOrbit = this.spells.orbit || 0;
    if (rankOrbit > 0) this.tickOrbit(dt, rankOrbit);
    const lightning = this.spells.lightning || 0;
    if (lightning > 0) {
      this.lightningCd -= dt;
      if (this.lightningCd <= 0) {
        this.lightningCd = 1.28 / (1 + lightning * 0.18);
        const targets = this.nearestZombies(Math.min(1 + lightning, 4), 18);
        const p = this.player.mesh.position;
        for (const zombie of targets) {
          const q = zombie.mesh.position;
          this.tracer(p.x, p.y + 0.4, p.z, q.x, q.y + 0.2, q.z, "cyan");
          this.hurtZombie(zombie, (18 + lightning * 8) * this.dmgMul, this._flat, false);
          this.spark(q.x, q.y, q.z, new Color3(0.55, 0.85, 1));
        }
        if (targets.length) this.audio.zap();
      }
    }
    const satchel = this.spells.satchel || 0;
    if (satchel > 0) {
      this.satchelCd -= dt;
      if (this.satchelCd <= 0 && this.zombies.length) {
        this.satchelCd = Math.max(2.5, 6.3 - satchel);
        const target = this.nearestZombies(1, 28)[0];
        if (target) {
          const p = target.mesh.position;
          this.explode(p.x, p.y, p.z, (2.15 + satchel * 0.28) * this.blast, 24 + satchel * 8, 5.2, 0.22);
        }
      }
    }
    const frost = this.spells.frost || 0;
    if (frost > 0) {
      const p = this.player.mesh.position;
      const radius = 4.1 + frost * 0.55;
      for (const zombie of this.zombies) {
        if (zombie.dead || zombie.hp <= 0) continue;
        const q = zombie.mesh.position;
        if (Math.hypot(q.x - p.x, q.z - p.z) < radius) {
          zombie.slow = Math.max(zombie.slow, 0.25);
          if (this.fxRng() < dt * 2.5) this.spark(q.x, q.y + 0.4, q.z, new Color3(0.55, 0.9, 1));
        }
      }
    }
    const firewall = this.spells.firewall || 0;
    if (firewall > 0) {
      const p = this.player.mesh.position;
      const radius = 2.6 + firewall * 0.5;
      this.fireSparkCd = Math.max(0, (this.fireSparkCd || 0) - dt);
      if (this.fireSparkCd <= 0) {
        this.fireSparkCd = 0.22;
        const a = this.fxRng() * TAU;
        this.spark(p.x + Math.cos(a) * radius, p.y - 0.1, p.z + Math.sin(a) * radius, new Color3(1, 0.48, 0.12));
      }
      this.firewallCd = Math.max(0, (this.firewallCd || 0) - dt);
      if (this.firewallCd <= 0) {
        this.firewallCd = Math.max(0.5, 1.5 - firewall * 0.16);
        let burned = 0;
        for (const zombie of this.zombies) {
          if (zombie.dead || zombie.hp <= 0) continue;
          const q = zombie.mesh.position;
          if (Math.hypot(q.x - p.x, q.z - p.z) < radius && Math.abs(q.y - p.y) < 2.2) {
            this.hurtZombie(zombie, (9 + firewall * 4) * this.dmgMul, this._flat, false);
            zombie.burn = Math.max(zombie.burn, 1.6);
            burned++;
          }
        }
        if (burned) {
          for (let i = 0; i < 6; i++) {
            const a = this.fxRng() * TAU;
            this.spark(p.x + Math.cos(a) * radius, p.y + 0.3, p.z + Math.sin(a) * radius, new Color3(1, 0.5, 0.15));
          }
          this.audio.hit();
        }
      }
    }
    const smite = this.spells.smite || 0;
    if (smite > 0) {
      this.smiteCd = Math.max(0, (this.smiteCd || 3) - dt);
      if (this.smiteCd <= 0 && this.zombies.length) {
        this.smiteCd = Math.max(2.2, 6.4 - smite * 0.9);
        let biggest = null;
        for (const zombie of this.zombies) {
          if (zombie.dead || zombie.hp <= 0) continue;
          if (!biggest || zombie.hp > biggest.hp) biggest = zombie;
        }
        if (biggest) {
          const q = biggest.mesh.position;
          this.tracer(q.x, q.y + 6, q.z, q.x, q.y, q.z, "cyan");
          this.spark(q.x, q.y + 1, q.z, new Color3(0.7, 0.9, 1));
          this.hurtZombie(biggest, (60 + smite * 45) * this.dmgMul, this._flat, false);
          this.audio.zap();
          this.audio.boom();
          this.shake = Math.min(1.2, this.shake + 0.3);
        }
      }
    }
    const frenzy = this.spells.frenzy || 0;
    if (this.frenzyT > 0) this.frenzyT = Math.max(0, this.frenzyT - dt);
    this.frenzyBoost = this.frenzyT > 0 ? 1 + frenzy * 0.12 : 1;
  }

  tickOrbit(dt, count) {
    if (!this.wrenches || this.wrenches.length !== count) {
      this.wrenches?.forEach((mesh) => this.releaseMesh(mesh));
      this.wrenches = [];
      const mat = this.view.creepMat("#c0c4cc", 0.15);
      for (let i = 0; i < count; i++) {
        const mesh = MeshBuilder.CreateBox(`wrench-${i}`, { width: 0.18, height: 0.12, depth: 0.42 }, this.scene);
        mesh.material = mat;
        mesh.isPickable = false;
        this.wrenches.push(mesh);
      }
    }
    const p = this.player.mesh.position;
    const tunnelRat = this.synergies?.has("tunnelrat");
    this.orbitChipCd = Math.max(0, (this.orbitChipCd || 0) - dt);
    for (let i = 0; i < count; i++) {
      const angle = this.time * 2.5 + (i * TAU) / count;
      const x = p.x + Math.cos(angle) * 1.6;
      const z = p.z + Math.sin(angle) * 1.6;
      const y = p.y + 0.1;
      this.wrenches[i].position.set(x, y, z);
      this.wrenches[i].rotation.y = -angle;
      this.wrenches[i].rotation.z = this.time * 8;
      if (tunnelRat && this.orbitChipCd <= 0 && i === 0) {
        const bx = Math.floor(x), by = Math.floor(y), bz = Math.floor(z);
        const bid = this.world.get(bx, by, bz);
        if (bid && BLOCKS[bid]?.hard <= 2.5) {
          this.orbitChipCd = 0.25;
          this.breakBlock(bx, by, bz, 1.8 * this.mineMul);
        }
      }
      for (const zombie of this.zombies) {
        if (zombie.dead || zombie.hp <= 0) continue;
        const q = zombie.mesh.position;
        const dist = Math.hypot(q.x - x, q.y - y, q.z - z);
        if (dist < 0.8 && zombie.orbitCd <= 0) {
          zombie.orbitCd = 0.32;
          const prevHp = zombie.hp;
          this.hurtZombie(zombie, (7 + count * 2) * this.dmgMul, this._flat, false);
          if (tunnelRat && prevHp > 0 && zombie.hp <= 0) {
            this.scrap = Math.min(this.scrapCap || 40, this.scrap + 1);
          }
        }
      }
    }
  }

  nearestZombies(count, maxDist) {
    const p = this.player.mesh.position;
    return this.zombies
      .filter((zombie) => !zombie.dead && zombie.hp > 0)
      .map((zombie) => ({ zombie, d: Math.hypot(zombie.mesh.position.x - p.x, zombie.mesh.position.z - p.z) }))
      .filter((item) => item.d < maxDist)
      .sort((a, b) => a.d - b.d)
      .slice(0, count)
      .map((item) => item.zombie);
  }

  explode(x, y, z, radius, damage, power, selfMul, ignore = null) {
    const carved = this.world.carveExplosion(x, y, z, radius, power);
    for (const cell of carved.broken) {
      this.scrap = Math.min(this.scrapCap || 40, this.scrap + Math.min(2, cell.scrap || 0));
      if (cell.loot) this.spawnLoot(cell.x + 0.5, cell.y + 0.6, cell.z + 0.5);
      this.mark(cell.x, cell.y, cell.z);
    }
    for (const zombie of this.zombies) {
      if (zombie === ignore || zombie.dead || zombie.hp <= 0) continue;
      const p = zombie.mesh.position;
      const dx = p.x - x;
      const dy = p.y - y;
      const dz = p.z - z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist > radius + zombie.radius) continue;
      const fall = 1 - dist / (radius + zombie.radius);
      this.hurtZombie(zombie, damage * Math.max(0.25, fall), { x: dx, y: 0.4, z: dz }, false);
      const body = zombie.agg.body;
      if (body) {
        const kick = (8 + damage * 0.08) * fall * (50 / zombie.def.mass);
        const v = body.getLinearVelocity();
        zombie._vel.set(v.x + (dx / (dist || 1)) * kick, Math.max(v.y, 0) + kick * 0.65, v.z + (dz / (dist || 1)) * kick);
        body.setLinearVelocity(zombie._vel);
        zombie.stun = Math.max(zombie.stun, 0.38);
      }
    }
    const p = this.player.mesh.position;
    const pdx = p.x - x;
    const pdy = p.y - y;
    const pdz = p.z - z;
    const pd = Math.hypot(pdx, pdy, pdz);
    if (pd < radius + 0.6 && selfMul > 0) {
      const fall = 1 - pd / (radius + 0.6);
      const selfDmg = selfMul * (this.synergies?.has("demo") ? 0.5 : 1);
      this.damagePlayer(damage * selfDmg * fall, 0.9, false, { x, z });
      const body = this.player.agg.body;
      if (body) {
        const v = body.getLinearVelocity();
        const kick = 7.5 * fall;
        this.player._vel.set(v.x + (pdx / (pd || 1)) * kick, Math.max(v.y, 0) + kick * 0.85, v.z + (pdz / (pd || 1)) * kick);
        body.setLinearVelocity(this.player._vel);
      }
    }
    this.boomMesh(x, y, z, radius);
    this.audio.boom();
    this.shake = Math.min(1.4, this.shake + 0.55);
  }

  boomMesh(x, y, z, radius) {
    if (this.vfx.length >= MAX_VFX) return;
    const mesh = MeshBuilder.CreateSphere("boom", { diameter: 0.6, segments: 8 }, this.scene);
    const mat = new StandardMaterial("boom-mat", this.scene);
    mat.emissiveColor = new Color3(1, 0.55, 0.18);
    mat.diffuseColor = new Color3(0.2, 0.08, 0.02);
    mesh.material = mat;
    mesh.position.set(x, y, z);
    mesh.isPickable = false;
    this.vfx.push({ mesh, mat, life: 0.22, grow: radius * 2.1 });
  }

  tracer(x0, y0, z0, x1, y1, z1, tone = "orange") {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dy, dz);
    if (len < 0.2 || this.vfx.length >= 36) return;
    let mat = this.tracerMats?.get(tone);
    if (!mat) {
      mat = new StandardMaterial(`zcc-tracer-${tone}`, this.scene);
      mat.emissiveColor = tone === "cyan" ? new Color3(0.35, 0.88, 1)
        : tone === "ice" ? new Color3(0.65, 0.95, 1)
          : tone === "gold" ? new Color3(1, 0.88, 0.42)
            : tone === "fire" ? new Color3(1, 0.55, 0.08)
              : new Color3(1, 0.42, 0.12);
      mat.disableLighting = true;
      this.tracerMats?.set(tone, mat);
    }
    const beads = len > 8 ? 4 : 3;
    for (let i = 1; i <= beads; i++) {
      if (this.vfx.length >= 34) break;
      const t = i === 1 ? 0.12 : i / (beads + 1);
      const mesh = MeshBuilder.CreateBox("tracer", { size: i === 1 ? 0.16 : 0.11 }, this.scene);
      mesh.material = mat;
      mesh.isPickable = false;
      mesh.position.set(x0 + dx * t, y0 + dy * t, z0 + dz * t);
      try { this.view.glow.addExcludedMesh(mesh); } catch { /* glow optional */ }
      this.vfx.push({ mesh, mat, life: 0.14, grow: 0, tracer: true, keepMat: true, fade: 0.14 });
    }
  }

  chips(x, y, z, n, rgb = null) {
    const cr = rgb ? Math.min(1, rgb[0] / 255) : 0.9;
    const cg = rgb ? Math.min(1, rgb[1] / 255) : 0.62;
    const cb = rgb ? Math.min(1, rgb[2] / 255) : 0.28;
    for (let i = 0; i < n; i++) {
      if (this.vfx.length >= MAX_VFX) return;
      const mesh = MeshBuilder.CreateBox("chip", { size: 0.12 }, this.scene);
      const mat = new StandardMaterial("chip-mat", this.scene);
      mat.emissiveColor = new Color3(cr * 0.85, cg * 0.85, cb * 0.85);
      mat.diffuseColor = new Color3(cr * 0.5, cg * 0.5, cb * 0.5);
      mesh.material = mat;
      mesh.position.set(x, y, z);
      mesh.isPickable = false;
      try { this.view.glow.addExcludedMesh(mesh); } catch { /* glow optional */ }
      this.vfx.push({
        mesh, mat, life: 0.34, grow: 0, chip: true,
        vx: (this.fxRng() - 0.5) * 3.4,
        vy: 1.4 + this.fxRng() * 2.4,
        vz: (this.fxRng() - 0.5) * 3.4,
      });
    }
  }

  spark(x, y, z, color) {
    if (this.vfx.length >= 24) return;
    const mesh = MeshBuilder.CreateSphere("spark", { diameter: 0.16, segments: 4 }, this.scene);
    const mat = new StandardMaterial("spark-mat", this.scene);
    mat.emissiveColor = color;
    mesh.material = mat;
    mesh.position.set(x, y, z);
    mesh.isPickable = false;
    this.vfx.push({ mesh, mat, life: 0.08, grow: 0.4 });
  }

  tickProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const shot = this.projectiles[i];
      const stepTime = Math.min(dt, Math.max(0, shot.life));
      shot.life -= dt;
      if (shot.kind === "grenade") {
        const pulse = 0.55 + Math.abs(Math.sin(shot.life * 16)) * 0.7;
        shot.mat?.emissiveColor?.set(1, 0.22 + pulse * 0.35, 0.05);
        shot.mesh.scaling.setAll(0.8 + pulse * 0.45);
        if (shot.life <= 0) {
          const p = shot.mesh.position;
          this.explode(p.x, p.y, p.z, shot.radius, shot.damage, shot.power, shot.self);
          this.removeProjectile(i);
        }
        continue;
      }
      const speed = Math.hypot(shot.vx, shot.vy, shot.vz);
      const segmentDist = speed * stepTime;
      const nx = shot.x + shot.vx * stepTime;
      const ny = shot.y + shot.vy * stepTime;
      const nz = shot.z + shot.vz * stepTime;
      const block = raycast(this.world, shot.x, shot.y, shot.z, shot.vx, shot.vy, shot.vz, segmentDist + 0.05);
      let zombieHit = null;
      let zombieHitDist = Infinity;
      for (const zombie of this.zombies) {
        if (zombie.dead || zombie.hp <= 0) continue;
        const p = zombie.mesh.position;
        const directionSpeed = speed || 1;
        const t = raySphere(shot.x, shot.y, shot.z, shot.vx / directionSpeed, shot.vy / directionSpeed, shot.vz / directionSpeed, p.x, p.y, p.z, zombie.radius + 0.2);
        if (t != null && t <= segmentDist + 0.25 && t < zombieHitDist) {
          zombieHit = zombie;
          zombieHitDist = t;
        }
      }
      const blockHit = block && block.dist < segmentDist + 0.08;
      const zombieHitFirst = zombieHit && (!blockHit || zombieHitDist < block.dist);
      if (zombieHitFirst || blockHit || shot.life <= 0) {
        const hitDist = zombieHitFirst ? zombieHitDist : blockHit ? block.dist : segmentDist;
        const travelTime = speed > 0 ? Math.min(stepTime, Math.max(0, hitDist) / speed) : 0;
        const hx = shot.x + shot.vx * travelTime;
        const hy = shot.y + shot.vy * travelTime;
        const hz = shot.z + shot.vz * travelTime;
        if (shot.sludge && blockHit && !zombieHitFirst && block?.prev) {
          const cell = block.prev;
          if (this.world.get(cell.x, cell.y, cell.z) === AIR && this.world.solid(cell.x, cell.y - 1, cell.z)) {
            this.world.set(cell.x, cell.y, cell.z, SLUDGE);
            this.mark(cell.x, cell.y, cell.z);
          }
        }
        this.explode(hx, hy, hz, shot.radius, shot.damage, shot.power, shot.self);
        this.removeProjectile(i);
        continue;
      }
      shot.x = nx;
      shot.y = ny;
      shot.z = nz;
      shot.mesh.position.set(nx, ny, nz);
    }
  }

  removeProjectile(index) {
    const shot = this.projectiles[index];
    if (shot.agg) {
      const at = this.dynamics.indexOf(shot.agg);
      if (at >= 0) this.dynamics.splice(at, 1);
      try { shot.agg.dispose(); } catch { /* gone */ }
    }
    this.releaseMesh(shot.mesh);
    shot.mat?.dispose();
    this.projectiles.splice(index, 1);
  }

  spawnZombie(id, force, guaranteed = false) {
    if (this.zombies.length >= this.cap && !force) return false;
    const def = ZOMBIES[id];
    if (!def) return false;
    let spot = null;
    let fallback = null;
    const p = this.player.mesh.position;
    const aim = this.aim();
    for (let attempt = 0; attempt < 24; attempt++) {
      const candidate = this.world.randomSurface(this.rng, p.y);
      const dist = Math.hypot(candidate.x - p.x, candidate.z - p.z);
      const min = def.boss ? 10 : 12;
      const max = def.boss ? 18 : 18;
      if (dist < min || dist > max) continue;
      let open = true;
      const need = Math.ceil(def.height);
      for (let h = 0; h < need; h++) {
        if (this.world.solid(candidate.x, candidate.y + h, candidate.z)) open = false;
      }
      if (!open) continue;
      const dx = candidate.x - p.x;
      const dz = candidate.z - p.z;
      const ahead = (dx * aim.x + dz * aim.z) / dist;
      const wall = raycast(this.world, p.x, p.y + 0.4, p.z, dx, 0, dz, dist);
      const clear = !wall || wall.dist > dist - 0.75;
      if (!fallback) fallback = candidate;
      if (!def.boss && this.elapsed < 22 && (ahead < 0.35 || !clear)) continue;
      spot = candidate;
      break;
    }
    if (!spot) spot = fallback;
    if (!spot && def.boss) {
      const angle = this.rng() * TAU;
      const x = p.x + Math.cos(angle) * 9;
      const z = p.z + Math.sin(angle) * 9;
      this.world.carveSphere(x, p.y, z, 4);
      for (let dz = -5; dz <= 5; dz++) {
        for (let dy = -4; dy <= 4; dy++) {
          for (let dx = -5; dx <= 5; dx++) this.dirty.add(chunkKey(x + dx, p.y + dy, z + dz));
        }
      }
      this.flush();
      spot = this.world.findSurfaceNear(x, z, p.y);
    }
    if (!spot) return false;
    const isBoss = !!def.boss;
    const elite = !isBoss && !guaranteed && this.elapsed > 75 && this.rng() < Math.min(0.16, 0.04 + this.elapsed / 2400);
    const body = this.makeBody(`z-${id}`, spot.x, spot.y + def.height * 0.5, spot.z, def.height, def.radius, def.mass, true);
    const visual = makeCreep(this.scene, this.view.creepMat(def.color, def.aura || isBoss ? 0.55 : 0.34), def, this.view.glow);
    const sizeMul = elite ? 1.3 : 1;
    if (elite) {
      visual.scaling.setAll(sizeMul);
      if (!this.eliteMat) {
        this.eliteMat = new StandardMaterial("zcc-elite", this.scene);
        this.eliteMat.emissiveColor = new Color3(1, 0.72, 0.15);
        this.eliteMat.disableLighting = true;
      }
      const band = MeshBuilder.CreateBox("elite-band", {
        width: def.radius * 2.4,
        height: 0.09,
        depth: def.radius * 1.6,
      }, this.scene);
      band.material = this.eliteMat;
      band.parent = visual;
      band.position.y = def.height * 0.46;
      band.isPickable = false;
      try { this.view.glow.addExcludedMesh(band); } catch { /* glow optional */ }
    }
    try { this.view.shadowAdd?.(visual); } catch { /* shadows optional */ }
    this.zombies.push({
      def,
      mesh: body.mesh,
      agg: body.agg,
      _vel: body._vel,
      radius: def.radius * sizeMul,
      visual,
      hp: Math.round(def.hp * this.hpScale * (elite ? 2.4 : 1)),
      maxHp: Math.round(def.hp * this.hpScale * (elite ? 2.4 : 1)),
      dmgMul: (def.dmgMul || 1) * (elite ? 1.35 : 1),
      sizeMul,
      elite: !!elite,
      bodyMat: visual.getChildMeshes()[0]?.material || null,
      baseEm: visual.getChildMeshes()[0]?.material
        ? [
          visual.getChildMeshes()[0].material.emissiveColor.r,
          visual.getChildMeshes()[0].material.emissiveColor.g,
          visual.getChildMeshes()[0].material.emissiveColor.b,
        ]
        : null,
      spawnProt: 0.6,
      stun: 0,
      attack: def.spit ? 0.8 : 0.4,
      scream: 2.5,
      charge: 0,
      chargeCd: 1.4,
      burn: 0,
      slow: 0,
      orbitCd: 0,
      hit: 0,
      dead: false,
      yaw: 0,
    });
    const np = this.zombies[this.zombies.length - 1].mesh.position;
    for (let i = 0; i < 3; i++) {
      this.spark(np.x + (this.fxRng() - 0.5) * 0.9, np.y + this.fxRng() * 1.4, np.z + (this.fxRng() - 0.5) * 0.9, new Color3(0.45, 0.4, 0.5));
    }
    if (this.fxRng() < 0.12) this.audio.growl();
    return true;
  }

  tickAmbience(dt) {
    const p = this.player.mesh.position;
    const biome = this.mission.biome;
    if (biome === "foundry") {
      if (this.fxRng() < dt * 7) {
        this.spark(p.x + (this.fxRng() - 0.5) * 26, p.y - 0.5 + this.fxRng() * 2, p.z + (this.fxRng() - 0.5) * 26, new Color3(1, 0.45 + this.fxRng() * 0.2, 0.12));
      }
    } else if (this.fxRng() < dt * 2.2) {
      this.spark(p.x + (this.fxRng() - 0.5) * 24, p.y + 0.5 + this.fxRng() * 3, p.z + (this.fxRng() - 0.5) * 24, new Color3(0.45, 0.5, 0.55));
    }
    this.ambT = (this.ambT === undefined ? 6 : this.ambT) - dt;
    if (this.ambT <= 0) {
      this.ambT = 8 + this.fxRng() * 7;
      if (this.fxRng() < 0.4) this.audio.growl();
    }
  }

  tickDirector(dt) {
    if (this.mission.boss && !this.bossSpawned && this.elapsed > (this.mission.bossAt || 50)) {
      this.bossSpawned = this.spawnZombie(this.mission.bossDef || "warden", true) || this.bossSpawned;
      const boss = this.zombies.find((z) => z.def.boss);
      if (boss) {
        this.kick = 1;
        this.toast(this.mission.bossToast || "The Brood Warden climbs out of the rock.");
        const bp = boss.mesh.position;
        for (let i = 0; i < 10; i++) {
          this.spark(bp.x + (this.fxRng() - 0.5) * 3, bp.y + this.fxRng() * 2.5, bp.z + (this.fxRng() - 0.5) * 3, new Color3(1, 0.35, 0.15));
        }
        this.shake = Math.min(1.4, this.shake + 0.7);
        this.audio.boom();
        this.audio.roar();
      }
    }
    this.spawnAcc += dt;
    this.surgeT = Math.max(0, (this.surgeT ?? 40) - dt);
    if (this.surgeT <= 0 && !this.over) {
      this.surgeT = 38 + this.rng() * 14;
      const pool = Object.values(ZOMBIES).filter((def) => !def.boss && this.elapsed >= (def.intro || 0));
      const pack = pool.length ? pool[Math.floor(this.rng() * pool.length) % pool.length] : ZOMBIES.jogger;
      let n = 0;
      for (let i = 0; i < 6 && this.zombies.length < this.cap + 8; i++) {
        if (this.spawnZombie(pack.id, true)) n++;
      }
      if (n > 0) {
        this.toast("The horde smells blood. Hold the line!");
        this.audio.growl();
        this.shake = Math.min(1.2, this.shake + 0.25);
      }
    }
    const pace = (this.mission.spawn || 1) * (this.mobile ? 0.82 : 1) * (this.diff.spawn || 1);
    const interval = Math.max(0.4, (1.52 - this.elapsed * 0.01) / pace);
    if (this.elapsed < 5 || this.spawnAcc < interval || this.zombies.length >= this.cap) return;
    this.spawnAcc = 0;
    const pool = Object.values(ZOMBIES).filter((def) => !def.boss && this.elapsed >= def.intro);
    const def = pool[Math.floor(this.rng() * pool.length)] || ZOMBIES.shambler;
    const pack = Math.min(def.pack || 1, this.cap - this.zombies.length);
    for (let i = 0; i < pack; i++) this.spawnZombie(def.id);
  }

  tickZombies(dt) {
    const p = this.player.mesh.position;
    this.growlAt -= dt;
    let growled = false;
    for (const zombie of this.zombies) {
      if (zombie.dead || zombie.hp <= 0) {
        this.dropBar(zombie);
        continue;
      }
      const body = zombie.agg.body;
      const q = zombie.mesh.position;
      if (!body) continue;
      if (q.y < 1.2) { zombie.dead = true; continue; }
      zombie.stun = Math.max(0, zombie.stun - dt);
      zombie.attack = Math.max(0, zombie.attack - dt);
      zombie.burn = Math.max(0, zombie.burn - dt);
      zombie.slow = Math.max(0, zombie.slow - dt);
      zombie.orbitCd = Math.max(0, zombie.orbitCd - dt);
      zombie.hit = Math.max(0, zombie.hit - dt);
      zombie.charge = Math.max(0, zombie.charge - dt);
      zombie.chargeCd = Math.max(0, zombie.chargeCd - dt);
      if (zombie.burn > 0) zombie.hp -= (this.synergies?.has("pyro") ? 10 : 5) * dt;
      const dx = p.x - q.x;
      const dz = p.z - q.z;
      const dist = Math.hypot(dx, dz);
      const dy = p.y - q.y;
      const dist3 = Math.hypot(dist, dy);
      if (!growled && dist < 11 && this.growlAt <= 0) {
        this.audio.growl();
        this.growlAt = 2.4;
        growled = true;
      }
      if (zombie.def.aura && dist3 < 2.35) this.damagePlayer(11 * dt * this.dmgScale, 0.02, true);
      if (zombie.def.scream && dist < 16 && zombie.scream <= 0 && this.zombies.length < this.cap) {
        zombie.scream = 8;
        this.toast("A Screamer calls the platform.");
        this.spawnZombie("shambler");
        this.spawnZombie("jogger");
      } else zombie.scream = Math.max(0, zombie.scream - dt);
      if (zombie.def.boss && zombie.attack <= 0 && !zombie.telegraph) {
        zombie.telegraph = 0.7;
        this.toast(`The ${this.mission.bossName || "Warden"} rears up — MOVE.`);
      }
      if (zombie.def.boss && zombie.telegraph > 0) {
        zombie.telegraph = Math.max(0, zombie.telegraph - dt);
        const enraged = zombie.hp < zombie.maxHp * 0.3;
        const slamRadius = (enraged ? 4.1 : 3.3) * this.blast;
        if (!this.bossRing && this.scene) {
          this.bossRingMat = new StandardMaterial("boss-ring-mat", this.scene);
          this.bossRingMat.emissiveColor = new Color3(1, 0.2, 0.12);
          this.bossRingMat.disableLighting = true;
          this.bossRing = MeshBuilder.CreateTorus("boss-ring", { diameter: 1, thickness: 0.08, tessellation: 16 }, this.scene);
          this.bossRing.material = this.bossRingMat;
          this.bossRing.isPickable = false;
        }
        if (this.bossRing) {
          const pulse = 1 + Math.sin(this.time * 24) * 0.06;
          this.bossRing.setEnabled(true);
          this.bossRing.position.set(q.x, q.y - zombie.def.height * 0.42, q.z);
          this.bossRing.scaling.set(slamRadius * 2 * pulse, 1, slamRadius * 2 * pulse);
        }
        if (this.fxRng() < 0.5) {
          this.spark(q.x + (this.fxRng() - 0.5) * 2.4, q.y + 0.3, q.z + (this.fxRng() - 0.5) * 2.4, new Color3(1, 0.25, 0.2));
        }
        if (zombie.telegraph <= 0) {
          if (this.bossRing) this.bossRing.setEnabled(false);
          zombie.attack = enraged ? 3.1 : 4.6;
          this.explode(q.x, q.y, q.z, slamRadius, (enraged ? 34 : 26) * this.dmgScale, 5.5, 1, zombie);
          if (enraged && !zombie.enraged) {
            zombie.enraged = true;
            this.toast(`${zombie.def.name} is enraged. Run.`);
          this.audio.roar();
          }
        }
      } else if (zombie.def.boss && this.bossRing) {
        this.bossRing.setEnabled(false);
      }
      if (zombie.spawnProt > 0) zombie.spawnProt = Math.max(0, zombie.spawnProt - dt);
      const rising = zombie.spawnProt > 0;
      if (zombie.def.spit && zombie.spitWind > 0) {
        zombie.spitWind = Math.max(0, zombie.spitWind - dt);
        if (zombie.spitWind <= 0) {
          zombie.attack = 1.7;
          this.launchBlob(zombie);
        }
      } else if (zombie.def.spit && dist > 4.5 && dist < 16 && zombie.attack <= 0 && !rising) {
        zombie.spitWind = 0.34;
        this.audio.spit(q.x, q.z);
        this.onThreat?.({ x: q.x, z: q.z });
      } else if (zombie.windup > 0) {
        zombie.windup = Math.max(0, zombie.windup - dt);
        if (zombie.windup <= 0) {
          zombie.attack = zombie.def.boss ? 0.75 : 0.8;
          if (dist3 < zombie.radius + 0.82) {
            this.damagePlayer(zombie.def.dmg * this.dmgScale * (zombie.dmgMul || 1), zombie.def.boss ? 1 : 0.65, false, { x: q.x, z: q.z });
          }
        }
      } else if (dist3 < zombie.radius + 0.72 && zombie.attack <= 0 && !zombie.def.spit && !rising) {
        zombie.windup = zombie.def.boss ? 0.42 : 0.28;
        this.audio.snarl(q.x, q.z);
        this.onThreat?.({ x: q.x, z: q.z });
      }
      zombie.visual.position.copyFrom(q);
      const riseK = rising ? Math.max(0.25, 1 - zombie.spawnProt / 0.6) : 1;
      const wind = zombie.windup > 0 || zombie.spitWind > 0 || zombie.chargeWind > 0 ? 1.12 : 1;
      zombie.visual.scaling.setAll((zombie.hit > 0 ? 1.08 : 1) * (zombie.sizeMul || 1) * riseK * wind);
      if (zombie.bodyMat) {
        if (zombie.hit > 0) zombie.bodyMat.emissiveColor.set(1, 0.9, 0.72);
        else if (zombie.burn > 0) zombie.bodyMat.emissiveColor.set(1, 0.38, 0.06);
        else if (zombie.slow > 0) zombie.bodyMat.emissiveColor.set(0.35, 0.72, 1);
        else if (zombie.baseEm) zombie.bodyMat.emissiveColor.set(zombie.baseEm[0], zombie.baseEm[1], zombie.baseEm[2]);
      }
      if (!zombie.def.boss && zombie.hp < zombie.maxHp - 0.5) {
        this.ensureBar(zombie);
        zombie.bar.position.set(q.x, q.y + zombie.def.height * 0.5, q.z);
        const fill = zombie.bar.getChildMeshes().find((mesh) => mesh.name === "zbar");
        if (fill) {
          const k = Math.max(0.05, zombie.hp / zombie.maxHp);
          fill.scaling.x = k;
          fill.position.x = zombie.bar.metadata.width * (k - 1) / 2;
        }
      } else this.dropBar(zombie);
      if (zombie.elite && this.fxRng() < dt * 5) {
        this.spark(q.x + (this.fxRng() - 0.5) * 0.8, q.y + this.fxRng() * zombie.def.height, q.z + (this.fxRng() - 0.5) * 0.8, new Color3(1, 0.84, 0.25));
      }
      if (dist > 0.15) zombie.yaw = Math.atan2(dx, dz);
      zombie.visual.rotation.y = zombie.yaw;
      zombie.visual.rotation.x = zombie.stun > 0 ? 0.55 : zombie.chargeWind > 0 ? -0.4 : zombie.charge > 0 ? 0.22 : 0;
      zombie.visual.rotation.z = zombie.stun > 0 ? Math.sin(this.time * 22) * 0.12 : 0;
      // Procedural shamble: legs pump, arms counter-swing, bosses stomp harder.
      const anim = zombie.visual.metadata;
      if (anim && anim.armL) {
        zombie.phase = (zombie.phase ?? this.fxRng() * TAU) + dt * (2.2 + zombie.def.speed * 0.45);
        const sw = Math.sin(zombie.phase) * (zombie.def.boss ? 0.62 : 0.45);
        if (anim.legL) anim.legL.rotation.x = sw * 0.7;
        if (anim.legR) anim.legR.rotation.x = -sw * 0.7;
        anim.armL.rotation.x = anim.baseArmX - sw * 0.35;
        anim.armR.rotation.x = anim.baseArmX + sw * 0.35;
        if (zombie.windup > 0 || zombie.spitWind > 0) {
          anim.armL.rotation.x = anim.baseArmX - 1.2;
          anim.armR.rotation.x = anim.baseArmX - 1.2;
        }
        if (zombie.stun > 0) {
          anim.armL.rotation.x = anim.baseArmX + 1.35;
          anim.armR.rotation.x = anim.baseArmX + 1.35;
        }
      }
      if (zombie.stun > 0) {
        this.still(body);
        continue;
      }
      if (zombie.def.charge && zombie.chargeWind > 0) {
        zombie.chargeWind = Math.max(0, zombie.chargeWind - dt);
        if (zombie.chargeWind <= 0) {
          zombie.charge = 0.55;
          zombie.chargeCd = zombie.def.boss ? 3.4 : 2.6;
        }
      } else if (zombie.def.charge && zombie.charge <= 0 && zombie.chargeCd <= 0 && dist < 9 && dist > 2.2 && !rising) {
        zombie.chargeWind = 0.28;
        this.audio.rush(q.x, q.z);
        this.onThreat?.({ x: q.x, z: q.z });
      }
      let speed = zombie.def.speed * (zombie.charge > 0 ? 2.35 : 1) * (zombie.slow > 0 ? 0.58 : 1) * (zombie.chargeWind > 0 ? 0.12 : 1);
      let mx = dx / (dist || 1);
      let mz = dz / (dist || 1);
      const swayAmp = zombie.def.zig ? 0.85 : zombie.def.flank ? 0.55 : 0;
      if (swayAmp > 0 && dist > 1.2) {
        const swayFreq = zombie.def.zig ? 3.1 : 0.9;
        const weave = Math.sin(this.time * swayFreq + q.x * 1.7 + q.z * 2.3) * swayAmp;
        const nx = -mz;
        const nz = mx;
        mx += nx * weave;
        mz += nz * weave;
        const mlen = Math.hypot(mx, mz) || 1;
        mx /= mlen;
        mz /= mlen;
      }
      let sepX = 0;
      let sepZ = 0;
      for (const other of this.zombies) {
        if (other === zombie || other.dead) continue;
        const ox = q.x - other.mesh.position.x;
        const oz = q.z - other.mesh.position.z;
        const od = Math.hypot(ox, oz);
        const need = (zombie.radius || 0.34) + (other.radius || 0.34) + 0.4;
        if (od > 0.04 && od < need) {
          const push = (need - od) / need;
          sepX += (ox / od) * push;
          sepZ += (oz / od) * push;
        }
      }
      if (sepX || sepZ) {
        mx += sepX * 1.6;
        mz += sepZ * 1.6;
        const mlen = Math.hypot(mx, mz) || 1;
        mx /= mlen;
        mz /= mlen;
      }
      if (zombie.def.sludge) {
        zombie.sludgeT = (zombie.sludgeT || 0) - dt;
        if (zombie.sludgeT <= 0) {
          zombie.sludgeT = 0.5;
          const fx = Math.floor(q.x);
          const fy = Math.floor(q.y - zombie.def.height * 0.4);
          const fz = Math.floor(q.z);
          if (!this.world.solid(fx, fy, fz) && this.world.get(fx, fy, fz) !== SLUDGE && this.rng() < 0.6) {
            this.world.set(fx, fy, fz, SLUDGE);
            this.mark(fx, fy, fz);
          }
        }
      }
      if (dist < 1.15) {
        const side = (this.zombies.indexOf(zombie) & 1) ? 1 : -1;
        const px = -mz * side;
        const pz = mx * side;
        mx = mx * 0.3 + px;
        mz = mz * 0.3 + pz;
        const mag = Math.hypot(mx, mz) || 1;
        mx /= mag;
        mz /= mag;
      }
      const v = body.getLinearVelocity();
      v.y = Math.max(-14, Math.min(7.2, v.y));
      const aheadX = Math.floor(q.x + mx * 0.7);
      const aheadZ = Math.floor(q.z + mz * 0.7);
      const feet = Math.floor(q.y - zombie.def.height * 0.45);
      if (this.world.solid(aheadX, feet, aheadZ) && !this.world.solid(aheadX, feet + 1, aheadZ) && !this.world.solid(aheadX, feet + 2, aheadZ) && v.y < 2) {
        v.y = 6.4;
      } else if (this.world.solid(aheadX, feet, aheadZ) && this.world.solid(aheadX, feet + 1, aheadZ)) {
        const keyLow = `${aheadX},${feet},${aheadZ}`;
        const keyHigh = `${aheadX},${feet + 1},${aheadZ}`;
        if (this.barricades && (this.barricades.has(keyLow) || this.barricades.has(keyHigh))) {
          zombie.chewCd = Math.max(0, (zombie.chewCd || 0) - dt);
          if (zombie.chewCd <= 0) {
            zombie.chewCd = 0.7;
            const cy = this.barricades.has(keyHigh) ? feet + 1 : feet;
            this.breakBlock(aheadX, cy, aheadZ, 0.85);
            this.chips(aheadX + 0.5, cy + 0.5, aheadZ + 0.5, 3, BLOCKS[WOOD]?.color);
            this.audio.shovel("soft");
          }
        }
        const lx = -mz;
        const lz = mx;
        const leftOpen = !this.world.solid(Math.floor(q.x + lx), feet, Math.floor(q.z + lz));
        const rightOpen = !this.world.solid(Math.floor(q.x - lx), feet, Math.floor(q.z - lz));
        const toward = dx * lx + dz * lz;
        if (leftOpen && (!rightOpen || toward >= 0)) {
          mx = lx;
          mz = lz;
        } else if (rightOpen) {
          mx = -lx;
          mz = -lz;
        }
      }
      zombie._vel.set(mx * speed, v.y, mz * speed);
      body.setLinearVelocity(zombie._vel);
      this.still(body);
      if (zombie.hp <= 0) zombie.dead = true;
    }
    for (let i = this.zombies.length - 1; i >= 0; i--) {
      if (this.zombies[i].dead || this.zombies[i].hp <= 0) this.killZombie(i);
    }
  }

  ensureBar(zombie) {
    if (zombie.bar) return;
    if (!this.barMat) {
      this.barMat = new StandardMaterial("zcc-zbar", this.scene);
      this.barMat.emissiveColor = new Color3(0.96, 0.2, 0.12);
      this.barMat.disableLighting = true;
      this.barBackMat = new StandardMaterial("zcc-zbar-back", this.scene);
      this.barBackMat.emissiveColor = new Color3(0.07, 0.04, 0.04);
      this.barBackMat.disableLighting = true;
    }
    const width = zombie.def.radius * 2.6;
    const back = MeshBuilder.CreatePlane("zbar-back", { width, height: 0.1 }, this.scene);
    const front = MeshBuilder.CreatePlane("zbar", { width, height: 0.055 }, this.scene);
    back.material = this.barBackMat;
    front.material = this.barMat;
    back.billboardMode = 7;
    back.isPickable = false;
    back.metadata = { width };
    front.isPickable = false;
    front.parent = back;
    front.position.z = -0.01;
    this.view.glow?.addExcludedMesh(back);
    this.view.glow?.addExcludedMesh(front);
    zombie.bar = back;
  }

  dropBar(zombie) {
    if (!zombie?.bar) return;
    this.releaseTree(zombie.bar);
    zombie.bar = null;
  }

  killZombie(index) {
    const zombie = this.zombies[index];
    if (!zombie || zombie._gone) return;
    zombie._gone = true;
    const p = zombie.mesh.position;
    const burstColor = zombie.def.boss ? new Color3(1, 0.3, 0.15) : new Color3(0.75, 0.15, 0.12);
    for (let i = 0; i < (zombie.def.boss ? 6 : 3); i++) {
      this.spark(
        p.x + (this.fxRng() - 0.5) * 0.8,
        p.y + this.fxRng() * zombie.def.height,
        p.z + (this.fxRng() - 0.5) * 0.8,
        burstColor,
      );
    }
    this.shake = Math.min(1.2, this.shake + (zombie.def.boss ? 0.8 : 0.12));
    if (zombie.def.boss) this.hitstop = 0.16;
    else if (zombie.elite) this.hitstop = Math.max(this.hitstop || 0, 0.09);
    else this.hitstop = Math.max(this.hitstop || 0, zombie.def.explode ? 0.07 : 0.055);
    if (zombie.def.boss && this.bossRing) this.bossRing.setEnabled(false);
    if (!zombie.def.explode) this.audio.down();
    if (zombie.def.explode) this.explode(p.x, p.y, p.z, 3.05, 22 * this.dmgScale, 4.8, 0.7);
    else if (this.synergies?.has("pyro") && zombie.burn > 0) {
      this.explode(p.x, p.y, p.z, 2.2, 18 * this.dmgMul, 0, 0, zombie);
    }
    this.kills += 1;
    this.killStreak += 1;
    this.bestStreak = Math.max(this.bestStreak || 0, this.killStreak);
    this.streakTimer = 3.6;
    const nextTier = this.killStreak >= 30 ? 3 : this.killStreak >= 15 ? 2 : this.killStreak >= 5 ? 1 : 0;
    if (nextTier > (this.streakTier || 0)) {
      this.streakTier = nextTier;
      this.audio.streak();
      if (nextTier === 1) this.toast("HOT STREAK (x5) — +10% speed, +15% XP!");
      else if (nextTier === 2) this.toast("ON FIRE (x15) — +18% fire rate, +25% XP!");
      else this.toast("UNSTOPPABLE (x30) — +25% damage, +40% XP!");
    }
    if (this.kills === 25) this.toast("25 dead. The shift notices you.");
    else if (this.kills === 75) this.toast("75 dead. The dark is thinning.");
    else if (this.kills === 150) this.toast("150 dead. Legend of the tunnels.");
    else if (this.kills === 300) this.toast("300 dead. The city owes you hazard pay in full.");
    if ((this.spells.frenzy || 0) > 0) this.frenzyT = 2.5;
    if ((this.passives.scavenger || 0) > 0 && this.rng() < 0.09 * this.passives.scavenger) {
      this.scrap = Math.min(this.scrapCap || 40, this.scrap + 1);
    }
    this.dropGem(p.x, p.y + 0.4, p.z, zombie.def.xp * (zombie.elite ? 2 : 1));
    if (zombie.elite) {
      this.toast("ELITE DOWN — fat payout.");
      this.audio.pickup();
      for (let i = 0; i < 2; i++) {
        this.spawnLoot(p.x + (this.rng() - 0.5) * 1.5, p.y + 0.6, p.z + (this.rng() - 0.5) * 1.5);
      }
    }
    try { this.view.shadowDrop?.(zombie.visual); } catch { /* gone */ }
    this.dropBar(zombie);
    if (zombie.visual) {
      zombie.visual.rotation.x = 0.35;
      const mats = [];
      for (const mesh of zombie.visual.getChildMeshes()) {
        if (mesh.material && mesh.material !== this.eliteMat && mesh.material.metadata?.own) mats.push(mesh.material);
      }
      this.corpses.push({ node: zombie.visual, life: 0.45, mats: [...new Set(mats)] });
      zombie.visual = null;
    }
    const at = this.dynamics.indexOf(zombie.agg);
    if (at >= 0) this.dynamics.splice(at, 1);
    // Release the capsule mesh too: agg.dispose() only drops the Havok body.
    disposeAggregate(zombie.agg);
    this.zombies.splice(index, 1);
  }

  dropGem(x, y, z, value) {
    if (this.gems.length >= MAX_GEMS) {
      this.addXp(value);
      return;
    }
    const mesh = MeshBuilder.CreateSphere("gem", { diameter: 0.46, segments: 6 }, this.scene);
    const mat = new StandardMaterial(`gem-mat-${this.gems.length}`, this.scene);
    mat.emissiveColor = new Color3(1, 0.78, 0.2);
    mat.diffuseColor = new Color3(1, 0.85, 0.3);
    mat.disableLighting = true;
    mesh.material = mat;
    mesh.isPickable = false;
    mesh.position.set(x, y, z);
    try { this.view.glow.addExcludedMesh(mesh); } catch { /* glow optional */ }
    this.gems.push({
      mesh,
      mat,
      x,
      y,
      z,
      vx: (this.rng() - 0.5) * 2,
      vy: 2.5 + this.rng(),
      vz: (this.rng() - 0.5) * 2,
      value,
    });
  }

  tickGems(dt) {
    const p = this.player.mesh.position;
    for (let i = this.gems.length - 1; i >= 0; i--) {
      const gem = this.gems[i];
      const dx = p.x - gem.x;
      const dy = p.y - gem.y;
      const dz = p.z - gem.z;
      const dist = Math.hypot(dx, dy, dz);
      if (gem.magnetized) {
        gem.vx = (dx / (dist || 1)) * 18;
        gem.vy = (dy / (dist || 1)) * 18;
        gem.vz = (dz / (dist || 1)) * 18;
      } else if (dist < this.magnet) {
        const pull = 7 + (this.magnet - dist) * 3;
        gem.vx = (dx / (dist || 1)) * pull;
        gem.vy = (dy / (dist || 1)) * pull;
        gem.vz = (dz / (dist || 1)) * pull;
      } else gem.vy -= 9 * dt;
      gem.x += gem.vx * dt;
      gem.y += gem.vy * dt;
      gem.z += gem.vz * dt;
      if (this.world.solid(gem.x, gem.y, gem.z)) {
        gem.y += 0.2;
        gem.vy = Math.abs(gem.vy) * 0.3;
      }
      gem.mesh.position.set(gem.x, gem.y + Math.sin(this.time * 6 + i) * 0.08, gem.z);
      gem.mesh.rotation.y += dt * 4;
      if (dist < 1.05) {
        this.addXp(gem.value);
        this.audio.xp();
        this.releaseMesh(gem.mesh);
        gem.mat.dispose();
        this.gems.splice(i, 1);
      }
    }
  }

  tickPickups(dt) {
    const p = this.player.mesh.position;
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const item = this.pickups[i];
      item.age += dt;
      const dx = p.x - item.x;
      const dy = p.y - item.y;
      const dz = p.z - item.z;
      const dist = Math.hypot(dx, dy, dz);
      const useful = item.kind !== "med" || this.hp < this.maxHp;
      const reach = item.kind === "med" && this.hp < this.maxHp * 0.6 ? this.magnet + 2.2 : this.magnet;
      if (useful && dist < reach) {
        const pull = 7 + (reach - dist) * 3;
        item.vx = (dx / (dist || 1)) * pull;
        item.vy = (dy / (dist || 1)) * pull;
        item.vz = (dz / (dist || 1)) * pull;
      }
      item.x += item.vx * dt;
      item.y += item.vy * dt;
      item.z += item.vz * dt;
      if (this.world.solid(item.x, item.y, item.z)) {
        item.y += 0.2;
        item.vy = Math.abs(item.vy) * 0.3;
      }
      item.mesh.position.set(item.x, item.y + Math.sin(this.time * 3 + i) * 0.08, item.z);
      item.mesh.rotation.y += dt * 2.2;
      if (useful && dist < 1.15) {
        if (item.kind === "med") this.hp = Math.min(this.maxHp, this.hp + 40);
        else if (item.kind === "xp") this.addXp(18);
        else if (item.kind === "overdrive") {
          this.overdrive = 8;
          this.stamina = this.staminaMax || 100;
          this.audio.powerup();
          this.toast("⚡ OVERDRIVE — +45% fire rate & infinite sprint (8s)!");
        } else if (item.kind === "magnet") {
          for (const g of this.gems) g.magnetized = true;
          this.audio.powerup();
          this.toast("🧲 MAGNET SURGE — pulling all XP gems!");
        } else this.bonusTokens += 3;
        if (item.kind !== "overdrive" && item.kind !== "magnet") this.audio.pickup(item.kind);
        this.releaseMesh(item.mesh);
        item.mat.dispose();
        this.pickups.splice(i, 1);
      } else if (item.age > 45) {
        this.releaseMesh(item.mesh);
        item.mat.dispose();
        this.pickups.splice(i, 1);
      }
    }
  }

  tickSecrets(dt) {
    const p = this.player.mesh.position;
    for (const secret of this.secrets) {
      if (secret.taken) continue;
      secret.mesh.rotation.y += dt * 1.6;
      secret.mesh.position.y = secret.y + Math.sin(this.time * 2) * 0.1;
      if (Math.hypot(p.x - secret.x, p.y - secret.y, p.z - secret.z) < 1.35) {
        secret.taken = true;
        this.secretsGot += 1;
        this.bonusTokens += 8;
        this.audio.pickup();
        this.toast(secret.kind === "walkman" ? "Walkman. Still has batteries." : secret.kind === "vhs" ? "Unlabeled VHS. The city will pay for it." : "Rubik's cube, one side solved.");
        this.releaseMesh(secret.mesh);
        secret.mat.dispose();
      }
    }
  }

  tickVfx(dt) {
    for (let i = this.vfx.length - 1; i >= 0; i--) {
      const fx = this.vfx[i];
      fx.life -= dt;
      if (fx.chip) {
        fx.vy -= 16 * dt;
        fx.mesh.position.x += fx.vx * dt;
        fx.mesh.position.y += fx.vy * dt;
        fx.mesh.position.z += fx.vz * dt;
        if (fx.mat) fx.mat.alpha = Math.max(0, fx.life / 0.34);
      } else if (fx.tracer) fx.mesh.visibility = Math.max(0, fx.life / (fx.fade || 0.12));
      else {
        fx.mesh.scaling.setAll(0.4 + (1 - fx.life / 0.22) * fx.grow);
        if (fx.mat?.emissiveColor && !fx.keepMat) fx.mat.alpha = Math.max(0, fx.life * 4);
      }
      if (fx.life <= 0) {
        this.releaseMesh(fx.mesh);
        if (!fx.keepMat) fx.mat.dispose();
        this.vfx.splice(i, 1);
      }
    }
    for (let i = this.corpses.length - 1; i >= 0; i--) {
      const corpse = this.corpses[i];
      corpse.life -= dt;
      corpse.node.rotation.x = Math.min(1.35, corpse.node.rotation.x + dt * 3.4);
      corpse.node.position.y -= dt * 1.8;
      if (corpse.life <= 0) {
        this.releaseTree(corpse.node);
        for (const mat of corpse.mats || []) mat.dispose();
        this.corpses.splice(i, 1);
      }
    }
  }

  finish(won) {
    if (this.over) return;
    this.over = true;
    this.won = won;
    const raw = this.kills * 0.45 + this.level * 1.15 + (won ? this.mission.reward : 5);
    const mul = (1 + (this.save.shop.greed || 0) * 0.12) * (this.diff.reward || 1);
    const tokens = Math.max(0, Math.round(raw * mul * (won ? 1 : 0.5)) + this.bonusTokens);
    this.result = {
      won,
      kills: this.kills,
      level: this.level,
      time: this.elapsed,
      tokens,
      secrets: this.secretsGot,
      headshots: this.headshots || 0,
      bestStreak: this.bestStreak || 0,
      synergies: [...(this.synergies || [])],
      mission: this.mission.id,
    };
    this.toast(won ? "Shift clear. The street is still closed." : "The shift ends in the dark.");
  }

  hud() {
    const boss = this.zombies.find((zombie) => zombie.def.boss);
    let clock = "";
    if (this.mission.boss) clock = this.bossSpawned ? (this.mission.bossName || "WARDEN").toUpperCase() : `WAKE ${Math.max(0, Math.ceil((this.mission.bossAt || 50) - this.elapsed))}`;
    else clock = formatClock(this.left);
    return {
      hp: Math.max(0, this.hp),
      maxHp: this.maxHp,
      xp: this.xp,
      nextXp: this.nextXp,
      level: this.level,
      clock,
      left: this.left,
      bossClock: !!this.mission.boss,
      kills: this.kills,
      weapon: this.weapon().name,
      weapons: [...this.equipped].map((id) => WEAPONS[id].name),
      scrap: this.scrap,
      stamina: this.stamina,
      zombies: this.zombies.length,
      boss: boss ? boss.hp / boss.maxHp : 0,
      bossName: boss ? boss.def.name : "",
      spells: { ...this.spells },
      bomb: this.bombCd,
      secrets: this.secretsGot,
      killStreak: this.killStreak || 0,
      streakTier: this.streakTier || 0,
      overdrive: this.overdrive || 0,
      headshots: this.headshots || 0,
      synergies: [...(this.synergies || [])],
      pendingPicks: this.pendingPicks || 0,
      over: this.over,
      won: this.won,
      result: this.result,
      offers: this.offers,
    };
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    disposeAggregate(this.player?.agg);
    try { this.tracerMat?.dispose(); } catch { /* gone */ }
    for (const mat of this.tracerMats?.values() || []) { try { mat.dispose(); } catch { /* gone */ } }
    this.tracerMats?.clear();
    if (this.bossRing) { this.releaseMesh(this.bossRing); this.bossRing = null; }
    try { this.bossRingMat?.dispose(); } catch { /* gone */ }
    this.bossRingMat = null;
    try { this.eliteMat?.dispose(); } catch { /* gone */ }
    try { this.barMat?.dispose(); } catch { /* gone */ }
    try { this.barBackMat?.dispose(); } catch { /* gone */ }
    for (const { mesh } of this.weaponModels.values()) this.releaseTree(mesh);
    this.weaponModels.clear();
    for (const zombie of this.zombies) {
      disposeAggregate(zombie.agg);
      try { this.view.shadowDrop?.(zombie.visual); } catch { /* gone */ }
      const owned = new Set();
      for (const mesh of zombie.visual?.getChildMeshes?.() || []) {
        if (mesh.material?.metadata?.own) owned.add(mesh.material);
      }
      this.releaseTree(zombie.visual);
      for (const material of owned) material.dispose();
    }
    for (const shot of this.projectiles) {
      try { shot.agg?.dispose(); } catch { /* gone */ }
      this.releaseMesh(shot.mesh);
      shot.mat?.dispose();
    }
    for (const gem of this.gems) {
      this.releaseMesh(gem.mesh);
      gem.mat.dispose();
    }
    for (const floater of this.floaters || []) {
      this.releaseMesh(floater.mesh);
      floater.mat.dispose();
      floater.tex.dispose();
    }
    for (const item of this.pickups) {
      this.releaseMesh(item.mesh);
      item.mat.dispose();
    }
    for (const secret of this.secrets) {
      if (!secret.taken) {
        this.releaseMesh(secret.mesh);
        secret.mat?.dispose();
      }
    }
    for (const fx of this.vfx) {
      this.releaseMesh(fx.mesh);
      if (!fx.keepMat) fx.mat?.dispose();
    }
    for (const corpse of this.corpses || []) {
      this.releaseTree(corpse.node);
      for (const mat of corpse.mats || []) mat.dispose();
    }
    this.wrenches?.forEach((mesh) => this.releaseMesh(mesh));
    this.zombies = [];
    this.dynamics = [];
  }
}

function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
