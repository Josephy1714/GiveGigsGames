import { FACTION_IDS, FIXED_DT, ROLE_IDS } from '../contracts.js';
import { EVENT_TYPES } from '../core/events.js';
import { clamp } from '../core/math.js';

export const HEAVY_RAM_SPEED_THRESHOLD = 18;

function getRamModifier(state, explicitMod) {
  if (typeof explicitMod === 'number') return explicitMod;
  if (typeof state?.ramPower === 'number') return state.ramPower;
  const isYeti = Boolean(
    state?.isYeti || state?.factionId === FACTION_IDS.YETIS || state?.faction === FACTION_IDS.YETIS
  );
  const isBruiser = Boolean(
    state?.isBruiser || state?.roleId === ROLE_IDS.BRUISER || state?.role === ROLE_IDS.BRUISER
  );
  return (isYeti ? 1.22 : 1.0) * (isBruiser ? 1.15 : 1.0);
}

function getKnockbackResist(state, explicitResist) {
  if (typeof explicitResist === 'number') return explicitResist;
  if (typeof state?.knockbackResist === 'number') return state.knockbackResist;
  const isYeti = Boolean(
    state?.isYeti || state?.factionId === FACTION_IDS.YETIS || state?.faction === FACTION_IDS.YETIS
  );
  const isBruiser = Boolean(
    state?.isBruiser || state?.roleId === ROLE_IDS.BRUISER || state?.role === ROLE_IDS.BRUISER
  );
  const armorScale = 1 / clamp(state?.armorRating ?? 1.0, 0.75, 2.2);
  return (isYeti ? 0.85 : 1.0) * (isBruiser ? 0.85 : 1.0) * armorScale;
}

/**
 * Pure car-to-car collision impulse and Heavy Ram resolver.
 * Computes closing velocity, mass ratio, Heavy Ram (> 18 m/s) detection,
 * and radial knockback impulses scaled by Yeti/Bruiser modifiers.
 *
 * @param {object} aState
 * @param {object} bState
 * @param {{x:number,y:number,z:number}} normal - collision normal pointing A -> B
 * @param {number} [relSpeed] - closing speed along normal in m/s
 * @param {object} [modifiers]
 */
export function resolveCarCollisionImpulse(
  aState = {},
  bState = {},
  normal = { x: 1, y: 0, z: 0 },
  relSpeed,
  modifiers = {}
) {
  const nLen = Math.hypot(normal.x || 0, normal.y || 0, normal.z || 0);
  let nx = nLen > 1e-6 ? normal.x / nLen : 1;
  let ny = nLen > 1e-6 ? normal.y / nLen : 0;
  let nz = nLen > 1e-6 ? normal.z / nLen : 0;

  if (aState?.position && bState?.position) {
    const dx = bState.position.x - aState.position.x;
    const dy = bState.position.y - aState.position.y;
    const dz = bState.position.z - aState.position.z;
    if (dx * dx + dy * dy + dz * dz > 1e-4 && dx * nx + dy * ny + dz * nz < 0) {
      nx = -nx;
      ny = -ny;
      nz = -nz;
    }
  }

  let closingSpeed = relSpeed;
  if (typeof closingSpeed !== 'number' || !Number.isFinite(closingSpeed)) {
    const vA = aState?.velocity ?? { x: 0, y: 0, z: 0 };
    const vB = bState?.velocity ?? { x: 0, y: 0, z: 0 };
    closingSpeed = (vA.x - vB.x) * nx + (vA.y - vB.y) * ny + (vA.z - vB.z) * nz;
  }
  closingSpeed = Math.max(0, closingSpeed);

  const mA = Math.max(1, aState?.mass ?? 650);
  const mB = Math.max(1, bState?.mass ?? 650);
  const totalMass = mA + mB;
  const massRatio = mA / mB;

  const heavyRamThreshold = modifiers?.heavyRamThreshold ?? HEAVY_RAM_SPEED_THRESHOLD;
  const isHeavyRam = closingSpeed > heavyRamThreshold;

  if (closingSpeed <= 1e-4) {
    return {
      isHeavyRam: false,
      relSpeed: 0,
      normal: { x: nx, y: ny, z: nz },
      massRatio,
      impulseOnA: { x: 0, y: 0, z: 0 },
      impulseOnB: { x: 0, y: 0, z: 0 },
      impulseMagnitudeA: 0,
      impulseMagnitudeB: 0,
      damageToA: 0,
      damageToB: 0,
    };
  }

  const aRamMod = getRamModifier(aState, modifiers?.aRamMod);
  const bRamMod = getRamModifier(bState, modifiers?.bRamMod);
  const aResist = getKnockbackResist(aState, modifiers?.aResist);
  const bResist = getKnockbackResist(bState, modifiers?.bResist);
  const baseKnockback = modifiers?.baseKnockback ?? 1.0;

  const reducedMass = (mA * mB) / totalMass;
  const severityScale = isHeavyRam ? 1.55 : 0.85;
  const jBase = clamp(closingSpeed, 0, 90) * reducedMass * severityScale * baseKnockback;

  const vA = aState?.velocity ?? { x: 0, y: 0, z: 0 };
  const vB = bState?.velocity ?? { x: 0, y: 0, z: 0 };
  const aAlongN = Math.max(0, vA.x * nx + vA.y * ny + vA.z * nz);
  const bAlongN = Math.max(0, -(vB.x * nx + vB.y * ny + vB.z * nz));
  const aIsPrimary = aAlongN * aRamMod * mA >= bAlongN * bRamMod * mB;

  const aRecoilRetention = isHeavyRam ? (aIsPrimary ? 0.65 : 1.12) : 1.0;
  const bRecoilRetention = isHeavyRam ? (aIsPrimary ? 1.12 : 0.65) : 1.0;

  const impulseMagnitudeB = jBase * aRamMod * bResist * (0.7 + 0.6 * (mA / totalMass)) * bRecoilRetention;
  const impulseMagnitudeA = jBase * bRamMod * aResist * (0.7 + 0.6 * (mB / totalMass)) * aRecoilRetention;

  const liftRatio = isHeavyRam ? (modifiers?.radialLift ?? 0.22) : 0.05;

  const impulseOnB = {
    x: nx * impulseMagnitudeB,
    y: (ny + liftRatio) * impulseMagnitudeB,
    z: nz * impulseMagnitudeB,
  };
  const impulseOnA = {
    x: -nx * impulseMagnitudeA,
    y: (-ny + liftRatio) * impulseMagnitudeA,
    z: -nz * impulseMagnitudeA,
  };

  const baseDamage = isHeavyRam ? 18 + (closingSpeed - heavyRamThreshold) * 0.65 : closingSpeed * 0.35;
  const damageToB = Math.round(baseDamage * aRamMod * bResist * clamp(mA / mB, 0.6, 1.8));
  const damageToA = Math.round(baseDamage * bRamMod * aResist * clamp(mB / mA, 0.6, 1.8));

  return {
    isHeavyRam,
    relSpeed: closingSpeed,
    attackerSide: aIsPrimary ? 'A' : 'B',
    normal: { x: nx, y: ny, z: nz },
    massRatio,
    impulseOnA,
    impulseOnB,
    impulseMagnitudeA,
    impulseMagnitudeB,
    damageToA,
    damageToB,
  };
}

/**
 * Compute gentle glancing wall-scrape deflection impulse so cars slide smoothly
 * along candy-cane barriers instead of dead-stopping on grazing contact.
 *
 * @param {{x:number,y:number,z:number}} velocity
 * @param {{x:number,y:number,z:number}} normal
 * @param {number} [mass=650]
 * @returns {{ deflected: boolean, scrapeSpeed: number, normalImpact: number, tangentDir: {x:number,y:number,z:number}, impulse: {x:number,y:number,z:number} }}
 */
export function computeWallGlanceDeflection(velocity = {}, normal = { x: 0, y: 0, z: 1 }, mass = 650) {
  const vx = velocity.x || 0;
  const vy = velocity.y || 0;
  const vz = velocity.z || 0;
  const nLen = Math.hypot(normal.x || 0, normal.y || 0, normal.z || 0) || 1;
  const nx = (normal.x || 0) / nLen;
  const ny = (normal.y || 0) / nLen;
  const nz = (normal.z || 0) / nLen;

  const vn = vx * nx + vy * ny + vz * nz;
  const tx = vx - vn * nx;
  const ty = vy - vn * ny;
  const tz = vz - vn * nz;
  const scrapeSpeed = Math.hypot(tx, ty, tz);
  const normalImpact = Math.abs(vn);

  if (scrapeSpeed < 3.5 || scrapeSpeed < normalImpact * 0.65) {
    return {
      deflected: false,
      scrapeSpeed,
      normalImpact,
      tangentDir: { x: 0, y: 0, z: 0 },
      impulse: { x: 0, y: 0, z: 0 },
    };
  }

  const tDir = { x: tx / scrapeSpeed, y: ty / scrapeSpeed, z: tz / scrapeSpeed };
  const safeMass = Math.max(1, mass);
  const slidePreserve = clamp(scrapeSpeed, 3.5, 28) * safeMass * 0.14;
  const cushionMag = clamp(normalImpact, 0, 14) * safeMass * 0.25;
  const vnSign = vn >= 0 ? 1 : -1;

  return {
    deflected: true,
    scrapeSpeed,
    normalImpact,
    tangentDir: tDir,
    impulse: {
      x: tDir.x * slidePreserve - nx * vnSign * cushionMag,
      y: 0,
      z: tDir.z * slidePreserve - nz * vnSign * cushionMag,
    },
  };
}

/**
 * Hooks Havok collision observables (plus optional pairwise fallback) to handle
 * vehicle-vs-vehicle Heavy Rams, radial knockback, and wall-scrape spark detection.
 */
export class CollisionSystem {
  /**
   * @param {any} sceneOrPlugin - Babylon Scene or HavokPlugin
   * @param {import('../core/events.js').EventBus} [eventBus]
   * @param {object} [options]
   */
  constructor(sceneOrPlugin, eventBus = null, options = {}) {
    this.events = eventBus;
    this.options = {
      hitCooldown: 0.28,
      wallScrapeMinSpeed: 5.0,
      wallScrapeCooldown: 0.08,
      heavyRamThreshold: HEAVY_RAM_SPEED_THRESHOLD,
      ...options,
    };

    this._plugin = sceneOrPlugin?.getPhysicsEngine?.()?.getPhysicsPlugin?.() ?? sceneOrPlugin ?? null;
    this._bodyToVehicle = new Map();
    this._vehicles = new Set();
    this._pairCooldowns = new Map();
    this._scrapeCooldowns = new Map();
    this._wallScrapes = [];
    this._observer = null;

    if (this._plugin?.onCollisionObservable?.add) {
      this._observer = this._plugin.onCollisionObservable.add((evt) => {
        this._handleHavokCollision(evt);
      });
    }
  }

  /**
   * Register a VehicleController (or vehicle wrapper) for collision tracking.
   *
   * @param {any} vehicle
   */
  registerVehicle(vehicle) {
    if (!vehicle) return;
    this._vehicles.add(vehicle);
    const body = vehicle.aggregate?.body ?? vehicle.body;
    if (body) {
      body.setCollisionCallbackEnabled?.(true);
      this._bodyToVehicle.set(body, vehicle);
    }
  }

  /**
   * @param {any} vehicle
   */
  unregisterVehicle(vehicle) {
    if (!vehicle) return;
    this._vehicles.delete(vehicle);
    const body = vehicle.aggregate?.body ?? vehicle.body;
    if (body) {
      this._bodyToVehicle.delete(body);
    }
  }

  /**
   * Advance cooldowns and clear expired wall-scrape spark events.
   *
   * @param {number} [dt=FIXED_DT]
   */
  step(dt = FIXED_DT) {
    for (const [key, t] of this._pairCooldowns.entries()) {
      const next = t - dt;
      if (next <= 0) this._pairCooldowns.delete(key);
      else this._pairCooldowns.set(key, next);
    }
    for (const [key, t] of this._scrapeCooldowns.entries()) {
      const next = t - dt;
      if (next <= 0) this._scrapeCooldowns.delete(key);
      else this._scrapeCooldowns.set(key, next);
    }
  }

  /**
   * Drain detected wall-scrape spark events for particle/audio systems.
   *
   * @returns {Array<{ vehicleId: string, point: {x:number,y:number,z:number}, normal: {x:number,y:number,z:number}, scrapeSpeed: number, intensity: number }>}
   */
  consumeWallScrapes() {
    if (this._wallScrapes.length === 0) return [];
    const copy = this._wallScrapes.slice();
    this._wallScrapes.length = 0;
    return copy;
  }

  _handleHavokCollision(evt) {
    if (!evt || evt.type === 'COLLISION_FINISHED') return;

    const vehA = this._bodyToVehicle.get(evt.collider);
    const vehB = this._bodyToVehicle.get(evt.collidedAgainst);

    if (vehA && vehB) {
      this._resolveVehiclePair(vehA, vehB, evt);
    } else if (vehA || vehB) {
      const veh = vehA || vehB;
      const normal = evt.normal ?? { x: 0, y: 1, z: 0 };
      const orientedNormal = vehA
        ? { x: normal.x, y: normal.y, z: normal.z }
        : { x: -normal.x, y: -normal.y, z: -normal.z };
      this._resolveWallContact(veh, orientedNormal, evt.point, evt.impulse ?? 0);
    }
  }

  _resolveVehiclePair(vehA, vehB, evt) {
    const aState = vehA.getState ? vehA.getState() : vehA.state ?? vehA;
    const bState = vehB.getState ? vehB.getState() : vehB.state ?? vehB;
    const idA = String(aState.id ?? vehA.id ?? 'a');
    const idB = String(bState.id ?? vehB.id ?? 'b');
    const pairKey = idA < idB ? `${idA}|${idB}` : `${idB}|${idA}`;

    if (this._pairCooldowns.has(pairKey)) return;

    const normal = evt.normal ?? { x: 1, y: 0, z: 0 };
    const vA = aState.velocity ?? { x: 0, y: 0, z: 0 };
    const vB = bState.velocity ?? { x: 0, y: 0, z: 0 };
    const velClosing = Math.abs(
      (vA.x - vB.x) * normal.x + (vA.y - vB.y) * normal.y + (vA.z - vB.z) * normal.z
    );

    const minMass = Math.min(aState.mass ?? 650, bState.mass ?? 650);
    const impulseSpeedEst = Math.abs(evt.impulse ?? 0) / Math.max(1, minMass * 0.65);
    const relSpeed = Math.max(velClosing, impulseSpeedEst);

    if (relSpeed < 2.0) return;

    this._pairCooldowns.set(pairKey, this.options.hitCooldown);

    const resolution = resolveCarCollisionImpulse(aState, bState, normal, relSpeed, {
      heavyRamThreshold: this.options.heavyRamThreshold,
    });

    const aSpeed = Math.hypot(vA.x, vA.y, vA.z) * getRamModifier(aState);
    const bSpeed = Math.hypot(vB.x, vB.y, vB.z) * getRamModifier(bState);
    const attackerIsA = aSpeed >= bSpeed;
    const attackerId = attackerIsA ? idA : idB;
    const targetId = attackerIsA ? idB : idA;
    const attackerVeh = attackerIsA ? vehA : vehB;
    const victimVeh = attackerIsA ? vehB : vehA;
    const victimState = attackerIsA ? bState : aState;

    const point = evt.point
      ? { x: evt.point.x, y: evt.point.y, z: evt.point.z }
      : {
          x: ((aState.position?.x ?? 0) + (bState.position?.x ?? 0)) * 0.5,
          y: ((aState.position?.y ?? 0) + (bState.position?.y ?? 0)) * 0.5,
          z: ((aState.position?.z ?? 0) + (bState.position?.z ?? 0)) * 0.5,
        };

    // Respect shields, trailing bumper items, and invulnerability frames on Heavy Rams
    if (resolution.isHeavyRam) {
      const victimInvuln =
        (victimState.invulnTimer || 0) > 0 ||
        (victimState.northStarTimer || 0) > 0 ||
        (victimState.hyperShuntTimer || 0) > 0 ||
        victimState.hyperShuntActive;
      const victimShielded = (victimState.shieldTimer || 0) > 0 || Boolean(victimState.trailingItem);

      if (victimShielded || victimInvuln) {
        let absorbedBy = null;
        if (victimShielded) {
          if (victimState.trailingItem) {
            absorbedBy = victimState.trailingItem;
            victimState.trailingItem = null;
            victimState.heldItem = null;
          } else {
            absorbedBy = 'ornament_shield';
            victimState.shieldTimer = 0;
          }
          victimState.invulnTimer = Math.max(victimState.invulnTimer || 0, 0.65);
          this.events?.emit?.(EVENT_TYPES.ITEM_BLOCKED, {
            targetId,
            attackerId,
            absorbedBy,
          });
        }
        // Gentle separation impulse; push attacker back slightly if absorbed
        const atkScale = victimShielded ? 0.55 : 0.25;
        const vicScale = 0.2;
        vehA.applyImpulse?.({
          x: resolution.impulseOnA.x * (attackerIsA ? atkScale : vicScale),
          y: resolution.impulseOnA.y * 0.15,
          z: resolution.impulseOnA.z * (attackerIsA ? atkScale : vicScale),
        });
        vehB.applyImpulse?.({
          x: resolution.impulseOnB.x * (attackerIsA ? vicScale : atkScale),
          y: resolution.impulseOnB.y * 0.15,
          z: resolution.impulseOnB.z * (attackerIsA ? vicScale : atkScale),
        });
        this.events?.emit?.(EVENT_TYPES.VEHICLE_HIT, {
          attackerId,
          targetId,
          victimId: targetId,
          source: 'ram',
          relSpeed: resolution.relSpeed,
          impactSpeed: resolution.relSpeed,
          isHeavyRam: false,
          absorbed: true,
          invulnerable: victimInvuln && !victimShielded,
          absorbedBy,
          point,
          contactPos: { ...point },
        });
        return;
      }
    }

    // Apply extra radial knockback pulse with attacker momentum retention on Heavy Rams
    const scaleA = resolution.isHeavyRam ? (attackerIsA ? 0.38 : 0.68) : 0.25;
    const scaleB = resolution.isHeavyRam ? (attackerIsA ? 0.68 : 0.38) : 0.25;

    const atkVel = attackerIsA ? vA : vB;
    const atkSpd = Math.hypot(atkVel.x, atkVel.y, atkVel.z);
    const atkMass = Math.max(1, (attackerIsA ? aState.mass : bState.mass) ?? 650);
    const retentionMag = resolution.isHeavyRam && atkSpd > 4 ? clamp(resolution.relSpeed, 18, 55) * atkMass * 0.08 : 0;
    const retainX = atkSpd > 1e-4 ? (atkVel.x / atkSpd) * retentionMag : 0;
    const retainZ = atkSpd > 1e-4 ? (atkVel.z / atkSpd) * retentionMag : 0;

    attackerVeh.applyImpulse?.({
      x: (attackerIsA ? resolution.impulseOnA.x : resolution.impulseOnB.x) * (attackerIsA ? scaleA : scaleB) + retainX,
      y: (attackerIsA ? resolution.impulseOnA.y : resolution.impulseOnB.y) * (attackerIsA ? scaleA : scaleB),
      z: (attackerIsA ? resolution.impulseOnA.z : resolution.impulseOnB.z) * (attackerIsA ? scaleA : scaleB) + retainZ,
    });
    victimVeh.applyImpulse?.({
      x: (attackerIsA ? resolution.impulseOnB.x : resolution.impulseOnA.x) * (attackerIsA ? scaleB : scaleA),
      y: (attackerIsA ? resolution.impulseOnB.y : resolution.impulseOnA.y) * (attackerIsA ? scaleB : scaleA),
      z: (attackerIsA ? resolution.impulseOnB.z : resolution.impulseOnA.z) * (attackerIsA ? scaleB : scaleA),
    });

    const impactSpeed = resolution.relSpeed;
    const contactPos = { ...point };
    const strength = clamp(impactSpeed / 30, 0.7, 1.85);
    const shakeIntensity = resolution.isHeavyRam
      ? clamp(0.28 + (impactSpeed - this.options.heavyRamThreshold) * 0.018, 0.28, 0.65)
      : clamp(impactSpeed * 0.01, 0.05, 0.2);
    const shakeDuration = resolution.isHeavyRam ? 0.28 : 0.12;
    const sparkCount = resolution.isHeavyRam
      ? Math.round(clamp(16 + (impactSpeed - this.options.heavyRamThreshold) * 1.25, 16, 36))
      : 6;

    const payload = {
      attackerId,
      targetId,
      victimId: targetId,
      source: resolution.isHeavyRam ? 'ram' : 'bump',
      aId: idA,
      bId: idB,
      relSpeed: impactSpeed,
      impactSpeed,
      isHeavyRam: resolution.isHeavyRam,
      massRatio: resolution.massRatio,
      point,
      contactPos,
      normal: resolution.normal,
      impulse: resolution,
      strength,
      shakeIntensity,
      shakeDuration,
      sparkCount,
    };

    this.events?.emit?.(EVENT_TYPES.VEHICLE_HIT, payload);
    if (resolution.isHeavyRam) {
      this.events?.emit?.(EVENT_TYPES.HEAVY_RAM, payload);
    }
  }

  _resolveWallContact(vehicle, normal, point, impulseMag) {
    // Only treat steep/side surfaces (walls, barriers, pillars) as wall scrapes
    if (Math.abs(normal.y) >= 0.55) return;

    const state = vehicle.getState ? vehicle.getState() : vehicle.state ?? vehicle;
    vehicle._wallContactTimer = 0.18;
    if (state) state.wallContactTimer = 0.18;

    const body = vehicle.aggregate?.body ?? vehicle.body;
    if (body?.getLinearVelocity && body?.setLinearVelocity) {
      const lv = body.getLinearVelocity();
      if (lv && lv.y > 0.45 && !state.isStunting) {
        lv.y = 0.45;
        body.setLinearVelocity(lv);
      }
    }
    if (body?.getAngularVelocity && body?.setAngularVelocity) {
      const av = body.getAngularVelocity();
      if (av) {
        av.x = 0;
        av.y = clamp(av.y || 0, -3.6, 3.6);
        av.z = 0;
        body.setAngularVelocity(av);
      }
    }

    const vehicleId = String(state.id ?? vehicle.id ?? 'veh');
    if (this._scrapeCooldowns.has(vehicleId)) return;

    const v = state.velocity ?? { x: 0, y: 0, z: 0 };
    const vn = v.x * normal.x + v.y * normal.y + v.z * normal.z;
    const tx = v.x - vn * normal.x;
    const ty = v.y - vn * normal.y;
    const tz = v.z - vn * normal.z;
    const scrapeSpeed = Math.hypot(tx, ty, tz);
    const impactSpeed = Math.max(Math.abs(vn), Math.abs(impulseMag) / Math.max(1, state.mass ?? 650));

    if (scrapeSpeed < this.options.wallScrapeMinSpeed && impactSpeed < 8.0) return;

    this._scrapeCooldowns.set(vehicleId, this.options.wallScrapeCooldown);

    const deflection = computeWallGlanceDeflection(v, normal, state.mass ?? 650);
    if (deflection.deflected) {
      vehicle.applyImpulse?.(deflection.impulse);
    }

    const spark = {
      vehicleId,
      point: point
        ? { x: point.x, y: point.y, z: point.z }
        : { ...(state.position ?? { x: 0, y: 0, z: 0 }) },
      normal: { x: normal.x, y: normal.y, z: normal.z },
      scrapeSpeed,
      impactSpeed,
      deflected: deflection.deflected,
      tangentDir: deflection.tangentDir,
      intensity: clamp(Math.max(scrapeSpeed / 30, impactSpeed / 25), 0.15, 1.0),
    };

    this._wallScrapes.push(spark);
    this.options.onWallScrape?.(spark);
  }

  dispose() {
    if (this._observer && this._plugin?.onCollisionObservable?.remove) {
      this._plugin.onCollisionObservable.remove(this._observer);
      this._observer = null;
    }
    this._bodyToVehicle.clear();
    this._vehicles.clear();
    this._pairCooldowns.clear();
    this._scrapeCooldowns.clear();
    this._wallScrapes.length = 0;
  }
}
