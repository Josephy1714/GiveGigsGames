import { Vector3 } from '../vendor/babylon.js';

/**
 * MegaBonk-inspired third-person movement:
 * - Independent axis acceleration (diagonals are faster)
 * - Buildable overspeed via bhop, air-strafe, and hill slides
 * - Hold slide (Q) — low friction, slope amplify, slide-jumps
 * - Tap dash (E/F) for a short burst
 */
export function createMovementController(opts = {}) {
  const state = {
    pos: new Vector3(0, 0, 0),
    vel: new Vector3(0, 0, 0),
    yaw: 0,
    pitch: 0.38,
    grounded: true,
    sliding: false,
    airborne: false,
    moving: false,
    speed: 0,
    hopGrace: 0,
    coyote: 0,
    jumpBuffer: 0,
    dashCd: 0,
    dashTime: 0,
    dashing: false,
    slideHold: 0,
    wishSpeed: opts.baseSpeed || 8,
    jumpForce: opts.jumpForce || 11.2,
    radius: 0.45,
    height: 1.7,
    slope: 0,
  };

  const GRAVITY = -30;
  const ACCEL = 58;
  const AIR_ACCEL = 22;
  const FRICTION = 9.5;
  const SLIDE_FRICTION = 0.55;
  const SLIDE_UPHILL_FRICTION = 1.8;
  const MAX_PITCH = 1.15;
  const MIN_PITCH = 0.15;
  const SLOPE_PROBE = 1.35;

  function configure(stats) {
    state.wishSpeed = stats.speed;
    state.jumpForce = stats.jump;
  }

  function applyLook(input, sens = 0.0028) {
    state.yaw -= input.lookX * sens;
    state.pitch += input.lookY * sens * 0.65;
    state.pitch = Math.max(MIN_PITCH, Math.min(MAX_PITCH, state.pitch));
  }

  function forwardFlat() {
    return new Vector3(Math.sin(state.yaw), 0, Math.cos(state.yaw));
  }
  function rightFlat() {
    return new Vector3(Math.cos(state.yaw), 0, -Math.sin(state.yaw));
  }

  function sampleSlope(sampleGroundY, dirX, dirZ) {
    const len = Math.hypot(dirX, dirZ) || 1;
    const nx = dirX / len;
    const nz = dirZ / len;
    const y0 = sampleGroundY(state.pos.x, state.pos.z, state.pos.y + 0.8);
    const y1 = sampleGroundY(
      state.pos.x + nx * SLOPE_PROBE,
      state.pos.z + nz * SLOPE_PROBE,
      state.pos.y + 1.2,
    );
    return (y1 - y0) / SLOPE_PROBE; // +uphill, -downhill
  }

  function update(dt, input, sampleGroundY) {
    applyLook(input);

    if (input.jump) state.jumpBuffer = 0.16;
    else state.jumpBuffer = Math.max(0, state.jumpBuffer - dt);

    const wantSlide = !!(input.slide);
    const groundY = sampleGroundY(state.pos.x, state.pos.z, state.pos.y);
    const feet = state.pos.y;
    const wasGrounded = state.grounded;
    const wasSliding = state.sliding;
    const STEP_UP = 1.25;

    if (state.vel.y <= 0.08 && feet <= groundY + 0.14) {
      state.pos.y = groundY;
      state.grounded = true;
      state.airborne = false;
      if (!wasGrounded) {
        // Landing grace — longer after slide so speed sticks for bhop / re-slide
        state.hopGrace = wasSliding || wantSlide ? 0.18 : 0.12;
      }
      if (state.vel.y < 0) state.vel.y = 0;
      state.coyote = 0.14;
    } else if (state.grounded && groundY > feet && groundY - feet < STEP_UP) {
      state.pos.y = groundY;
      state.vel.y = Math.max(state.vel.y, 0);
      state.grounded = true;
      state.airborne = false;
      state.coyote = 0.14;
    } else {
      state.grounded = false;
      state.airborne = true;
      state.coyote = Math.max(0, state.coyote - dt);
    }

    const f = forwardFlat();
    const r = rightFlat();
    const wish = f.scale(input.y).addInPlace(r.scale(input.x));
    const wishLen = wish.length();
    state.moving = wishLen > 0.05;

    let flatSpd = Math.hypot(state.vel.x, state.vel.z);
    const moveDirX = flatSpd > 0.4 ? state.vel.x : (state.moving ? wish.x : Math.sin(state.yaw));
    const moveDirZ = flatSpd > 0.4 ? state.vel.z : (state.moving ? wish.z : Math.cos(state.yaw));
    const slope = state.grounded ? sampleSlope(sampleGroundY, moveDirX, moveDirZ) : 0;
    state.slope = slope;

    // Hold-slide: enter at modest speed, keep while held (or briefly in air for slide-jump chaining)
    const slideEnterSpd = state.wishSpeed * 0.35;
    if (wantSlide && (state.grounded || state.coyote > 0)) {
      if (flatSpd >= slideEnterSpd || state.sliding || state.moving) {
        state.sliding = true;
        state.slideHold = 0.22;
      }
    } else if (state.slideHold > 0 && !state.grounded) {
      // Keep slide flag briefly airborne so landing re-enters cleanly
      state.sliding = wantSlide;
      state.slideHold = Math.max(0, state.slideHold - dt);
    } else {
      state.sliding = false;
      state.slideHold = Math.max(0, state.slideHold - dt);
    }

    // Soft cruise vs overspeed room — sprint / slide / air allow higher peaks
    const sprinting = !!(input.sprint || input.dash) && !state.sliding;
    const sprintMul = sprinting ? 1.38 : 1;
    const cruise = state.wishSpeed * sprintMul * (wishLen > 1 ? 1.14 : 1) * (state.sliding ? 1.2 : 1);
    const softCap = cruise * (state.sliding ? 2.4 : state.grounded ? (sprinting ? 1.55 : 1.35) : 2.8);
    const hardCap = state.wishSpeed * (state.sliding ? 4.2 : state.grounded ? (sprinting ? 3.1 : 2.6) : 3.6);
    const accel = state.grounded
      ? (state.sliding ? ACCEL * 0.55 : ACCEL * (sprinting ? 1.2 : 1))
      : AIR_ACCEL;

    if (state.moving) {
      const wx = wish.x / Math.max(wishLen, 0.001);
      const wz = wish.z / Math.max(wishLen, 0.001);
      const boost = Math.min(wishLen, 1.3);
      flatSpd = Math.hypot(state.vel.x, state.vel.z);
      // Soft roll-off past softCap — still allows building past it via slopes / strafe
      const over = Math.max(0, flatSpd - softCap);
      const accelScale = over > 0
        ? Math.max(state.sliding || !state.grounded ? 0.22 : 0.08, 1 - over / (softCap * 1.4))
        : 1;
      state.vel.x += wx * accel * dt * boost * accelScale;
      state.vel.z += wz * accel * dt * boost * accelScale;

      // Air-strafe: cut angles to keep stacking speed
      if (!state.grounded && wishLen > 0.35) {
        const spd = Math.hypot(state.vel.x, state.vel.z);
        if (spd > 1 && spd < hardCap) {
          const fx = state.vel.x / spd;
          const fz = state.vel.z / spd;
          const gain = fx * wx + fz * wz;
          if (gain > 0.15 && gain < 0.95) {
            const strafeGain = AIR_ACCEL * (0.35 + (1 - gain) * 0.55) * dt;
            state.vel.x += wx * strafeGain;
            state.vel.z += wz * strafeGain;
          }
        }
      }
    }

    // Slope drive while sliding (and a lighter version while grounded running)
    flatSpd = Math.hypot(state.vel.x, state.vel.z);
    if (state.grounded && flatSpd > 0.2) {
      const fx = state.vel.x / flatSpd;
      const fz = state.vel.z / flatSpd;
      if (state.sliding) {
        if (slope < -0.04) {
          // Downhill — convert drop into speed
          const pull = Math.min(26, (-slope) * 38);
          state.vel.x += fx * pull * dt * state.wishSpeed * 0.22;
          state.vel.z += fz * pull * dt * state.wishSpeed * 0.22;
          // Mild gravity assist along slope
          state.vel.x += fx * (-slope) * 55 * dt;
          state.vel.z += fz * (-slope) * 55 * dt;
        } else if (slope > 0.06) {
          // Uphill — bleed if slow, carry if fast (Megabonk hill climb)
          const carry = Math.min(1, flatSpd / (state.wishSpeed * 1.8));
          const drag = slope * (14 - carry * 11);
          const ns = Math.max(0, flatSpd - drag * dt * state.wishSpeed * 0.15);
          state.vel.x *= ns / flatSpd;
          state.vel.z *= ns / flatSpd;
          // Extra wish accel into the hill while held
          if (state.moving) {
            const wx = wish.x / Math.max(wishLen, 0.001);
            const wz = wish.z / Math.max(wishLen, 0.001);
            state.vel.x += wx * ACCEL * 0.7 * dt * carry;
            state.vel.z += wz * ACCEL * 0.7 * dt * carry;
          }
        }
      } else if (Math.abs(slope) > 0.08) {
        // Light slope influence when not sliding
        state.vel.x += fx * (-slope) * 12 * dt;
        state.vel.z += fz * (-slope) * 12 * dt;
      }
    }

    // Friction
    state.hopGrace = Math.max(0, state.hopGrace - dt);
    flatSpd = Math.hypot(state.vel.x, state.vel.z);

    if (state.grounded && state.hopGrace <= 0) {
      let fric = FRICTION;
      let target = state.moving ? cruise : 0;
      if (state.sliding) {
        fric = slope > 0.08 ? SLIDE_UPHILL_FRICTION : SLIDE_FRICTION;
        // Sliding does not clamp down to cruise — only gently bleed absurd peaks
        target = Math.max(flatSpd * 0.998, cruise * 1.1);
        if (slope < -0.05) target = Math.max(target, flatSpd); // downhill: don't cap via friction
      }
      if (flatSpd > target) {
        const excess = flatSpd - target;
        const drop = Math.min(flatSpd, (fric + excess * (state.sliding ? 0.35 : 2.2)) * dt);
        const ns = Math.max(target, flatSpd - drop);
        if (flatSpd > 0.001) {
          state.vel.x *= ns / flatSpd;
          state.vel.z *= ns / flatSpd;
        }
      } else if (!state.moving && !state.sliding && flatSpd > 0.01) {
        const ns = Math.max(0, flatSpd - FRICTION * 1.4 * dt);
        state.vel.x *= ns / flatSpd;
        state.vel.z *= ns / flatSpd;
      }
    } else if (!state.grounded) {
      flatSpd = Math.hypot(state.vel.x, state.vel.z);
      const airMax = hardCap;
      if (flatSpd > airMax) {
        const ns = airMax + (flatSpd - airMax) * Math.pow(0.35, dt);
        state.vel.x *= ns / flatSpd;
        state.vel.z *= ns / flatSpd;
      }
    }

    // Hard safety cap (high enough to feel buildable)
    flatSpd = Math.hypot(state.vel.x, state.vel.z);
    if (flatSpd > hardCap) {
      state.vel.x *= hardCap / flatSpd;
      state.vel.z *= hardCap / flatSpd;
    }

    // Jump — slide-jumps keep / add horizontal speed
    if (state.jumpBuffer > 0 && (state.grounded || state.coyote > 0)) {
      const fromSlide = state.sliding || wasSliding;
      const jumpMul = fromSlide ? 1.08 : 1;
      state.vel.y = state.jumpForce * jumpMul;
      state.grounded = false;
      state.airborne = true;
      state.coyote = 0;
      state.jumpBuffer = 0;
      state.hopGrace = 0;

      flatSpd = Math.hypot(state.vel.x, state.vel.z);
      if (fromSlide) {
        // Pop out of slide with a speed kick in move / wish direction
        const dx = state.moving ? wish.x / Math.max(wishLen, 0.001) : (flatSpd > 0.2 ? state.vel.x / flatSpd : Math.sin(state.yaw));
        const dz = state.moving ? wish.z / Math.max(wishLen, 0.001) : (flatSpd > 0.2 ? state.vel.z / flatSpd : Math.cos(state.yaw));
        const kick = state.wishSpeed * (0.55 + Math.min(1.2, flatSpd / state.wishSpeed) * 0.35);
        state.vel.x += dx * kick;
        state.vel.z += dz * kick;
        state.slideHold = 0.2;
        state.sliding = wantSlide;
      } else if (state.moving) {
        state.vel.x += wish.x * 0.9;
        state.vel.z += wish.z * 0.9;
      }
    }

    // Dash (Shift / E / F) — burst; Shift also keeps sprint while held
    state.dashCd = Math.max(0, state.dashCd - dt);
    state.dashTime = Math.max(0, state.dashTime - dt);
    state.dashing = state.dashTime > 0;
    if (input.dash && state.dashCd <= 0) {
      const dx = state.moving ? wish.x / Math.max(wishLen, 0.001) : Math.sin(state.yaw);
      const dz = state.moving ? wish.z / Math.max(wishLen, 0.001) : Math.cos(state.yaw);
      state.vel.x += dx * state.wishSpeed * 2.15;
      state.vel.z += dz * state.wishSpeed * 2.15;
      state.dashTime = 0.18;
      state.dashCd = 0.95;
      state.hopGrace = 0.14;
    }

    // Gravity
    if (!state.grounded) {
      state.vel.y += GRAVITY * dt;
      if (state.vel.y < -36) state.vel.y = -36;
    }

    // Integrate
    state.pos.x += state.vel.x * dt;
    state.pos.y += state.vel.y * dt;
    state.pos.z += state.vel.z * dt;

    const bound = opts.bound || 92;
    state.pos.x = Math.max(-bound, Math.min(bound, state.pos.x));
    state.pos.z = Math.max(-bound, Math.min(bound, state.pos.z));

    // Snap / slope stick — longer stick while sliding so hills feel continuous
    const gy = sampleGroundY(state.pos.x, state.pos.z, state.pos.y + 0.6);
    const stickDist = state.sliding ? 2.8 : 1.7;
    if (state.pos.y < gy) {
      state.pos.y = gy;
      state.vel.y = Math.max(0, state.vel.y);
      state.grounded = true;
      state.airborne = false;
    } else if (state.grounded || state.sliding) {
      const drop = state.pos.y - gy;
      if (drop > 0 && drop < stickDist && state.vel.y <= 0.15) {
        state.pos.y = gy;
        state.grounded = true;
        state.airborne = false;
      }
    }

    state.speed = Math.hypot(state.vel.x, state.vel.z);
    flatSpd = state.speed;

    let faceYaw = state.yaw;
    if ((state.moving || state.sliding) && flatSpd > 0.45) {
      faceYaw = Math.atan2(state.vel.x, state.vel.z);
    }

    return {
      position: state.pos,
      velocity: state.vel,
      yaw: state.yaw,
      pitch: state.pitch,
      faceYaw,
      grounded: state.grounded,
      airborne: state.airborne,
      sliding: state.sliding,
      sprinting: !!(input.sprint || input.dash) && !state.sliding,
      moving: state.moving,
      dashing: state.dashing,
      dashCd: state.dashCd,
      speed: state.speed,
      slope: state.slope,
    };
  }

  function cameraTarget(rig) {
    const spd = Math.hypot(state.vel.x, state.vel.z);
    const speedPull = Math.min(2.4, spd / Math.max(8, state.wishSpeed) * 1.1);
    const dist = 8.4 + speedPull;
    const height = 4.0 + speedPull * 0.25;
    const f = forwardFlat();
    return {
      cam: new Vector3(
        state.pos.x - f.x * dist * Math.cos(state.pitch - 0.12),
        state.pos.y + height + Math.sin(state.pitch) * 3.4,
        state.pos.z - f.z * dist * Math.cos(state.pitch - 0.12),
      ),
      look: new Vector3(state.pos.x, state.pos.y + 1.25, state.pos.z),
    };
  }

  return { state, configure, update, cameraTarget, forwardFlat, rightFlat };
}
