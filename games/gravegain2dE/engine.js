/* GraveGain2DE: Smash Slash Bash Mash — Platform Fighter Physics, Combat & AI Engine */
(function () {
  'use strict';

  const TEAM_COLORS = ['#38bdf8', '#f43f5e', '#facc15', '#a855f7'];
  const FIGHTER_HURT_RADIUS = 18;
  const FIGHTER_HURT_OFFSET = 24;
  const GRAVITY = 1550;
  const FAST_FALL_MULT = 1.48;
  const MAX_FALL = 880;

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  function createMatch(config) {
    const stage = window.GG2DE_STAGES.get(config.stageId);
    const slots = config.slots || [];
    const stocks = config.stocks || 3;
    const mode = config.mode || 'stock'; // 'stock' | 'timed' | 'training'
    const timeLimit = mode === 'timed' ? (config.timeLimit || 120) : 0;

    const fighters = slots.map((slot, idx) => {
      const def = window.GG2DE_ROSTER.get(slot.charId);
      const sp = stage.spawns[idx % stage.spawns.length];
      return {
        index: idx,
        tag: slot.isCpu ? `CPU${idx + 1}` : `P${slot.playerNum || (idx + 1)}`,
        isCpu: !!slot.isCpu,
        cpuLevel: slot.cpuLevel || 'veteran',
        playerNum: slot.playerNum || (idx + 1),
        team: slot.team !== undefined ? slot.team : idx,
        color: TEAM_COLORS[(config.teamBattle ? slot.team : idx) % TEAM_COLORS.length],
        def,
        x: sp[0],
        y: sp[1],
        vx: 0,
        vy: 0,
        face: sp[0] >= 0 ? -1 : 1,
        pct: 0,
        stocks: mode === 'training' ? 99 : stocks,
        kos: 0,
        falls: 0,
        damageDealt: 0,
        eliminated: false,
        onGround: false,
        standingPlat: null,
        crouching: false,
        dropTimer: 0,
        jumpsLeft: 2,
        upBUsed: false,
        airDodgeUsed: false,
        onLedge: null,
        ledgeCooldown: 0,
        ledgeHangTime: 0,
        invuln: 1.0,
        respawnTimer: 0,
        shielding: false,
        shieldHp: 100,
        dizzyTimer: 0,
        dodgeTimer: 0,
        hitstun: 0,
        tumbleAngle: 0,
        attackTimer: 0,
        attackDur: 0,
        specialPose: null,
        landTimer: 0,
        activeHitbox: null,
        hitTargets: new Set(),
        chargeTime: 0,
        chargeDir: 0,
        dashAttackTimer: 0,
        dashAttackMove: null,
        counterTimer: 0,
        counterMove: null,
        reflectTimer: 0,
        superArmor: false,
        specialCd: 0,
        healCd: 0,
        hasUltimate: false,
        ultTimer: 0,
        lastHitBy: -1,
        lastHitAt: 0,
        prevJump: false,
        prevAttack: false,
        prevSpecial: false,
        prevSmash: false,
        prevShield: false,
        aiTimer: 0,
        aiInput: { x: 0, y: 0, jump: false, attack: false, special: false, shield: false, smash: false },
        buffArmor: 0,
        buffPower: 0,
        buffTimer: 0,
        buffReflect: false,
        landArmorTimer: 0,
        poisonTimer: 0,
        poisonDmg: 0,
        fearTimer: 0,
        hoverTimer: 0,
        shieldReflectTimer: 0,
        slamPending: null,
        heldItem: null,
        heldTimer: 0,
        heldCd: 0
      };
    });

    return {
      stage,
      mode,
      itemsEnabled: config.itemsEnabled !== false,
      time: 0,
      teamBattle: !!config.teamBattle,
      countdown: mode === 'training' ? 0 : 2.1,
      lastCountNum: 4,
      matchTimeLeft: timeLimit,
      suddenDeath: false,
      over: false,
      winner: null,
      fighters,
      platforms: window.GG2DE_STAGES.getPlatformsAt(stage, 0),
      projectiles: [],
      turrets: [],
      traps: [],
      walls: [],
      orbits: [],
      puddles: [],
      companions: [],
      items: [],
      leyCore: null,
      leyCoreTimer: 16,
      itemTimer: 8,
      particles: [],
      popups: [],
      koBeams: [],
      hitStop: 0,
      shake: 0,
      flash: 0,
      slowMo: 0,
      camPunch: 0,
      camZoomBoost: 0,
      vignette: 0,
      bannerStyle: 'normal',
      bannerText: mode === 'training' ? 'TRAINING ARENA' : 'READY...',
      bannerTimer: mode === 'training' ? 1.4 : 2.1,
      dramaLines: [],
      cam: { x: 0, y: 10, scale: 1.0 }
    };
  }

  function spawnParticles(m, x, y, color, count, speed, life, opts) {
    const o = opts || {};
    for (let i = 0; i < count; i++) {
      const a = o.angle != null
        ? o.angle + (Math.random() - 0.5) * (o.spread || 0.8)
        : Math.random() * Math.PI * 2;
      const sp = (0.3 + Math.random() * 0.7) * (speed || 180);
      const kindRoll = Math.random();
      const kind = o.kind || (kindRoll < 0.25 ? 'spark' : kindRoll < 0.45 ? 'streak' : kindRoll < 0.55 ? 'ring' : 'dot');
      m.particles.push({
        x: x + (Math.random() - 0.5) * (o.jitter || 6),
        y: y + (Math.random() - 0.5) * (o.jitter || 6),
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - (o.lift != null ? o.lift : 40),
        r: (o.r || 2) + Math.random() * (o.rVar || 3.5),
        color,
        kind,
        rot: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 12,
        drag: o.drag || 0.15,
        gravity: o.gravity != null ? o.gravity : 180,
        life: (life || 0.35) * (0.55 + Math.random() * 0.7),
        maxLife: life || 0.35
      });
    }
  }

  function spawnHitBurst(m, x, y, color, heavy) {
    spawnParticles(m, x, y, heavy ? '#fde047' : '#ffffff', heavy ? 10 : 5, heavy ? 340 : 200, 0.28, { kind: 'spark', spread: 2.2 });
    spawnParticles(m, x, y, color, heavy ? 12 : 6, heavy ? 260 : 160, 0.4, { kind: 'dot' });
    if (heavy) {
      spawnParticles(m, x, y, color, 2, 40, 0.35, { kind: 'ring', r: 8, rVar: 4, drag: 0.8, gravity: 0 });
      spawnParticles(m, x, y, '#fff7ed', 6, 380, 0.22, { kind: 'streak', angle: -Math.PI / 2, spread: 1.4, lift: 120 });
    }
  }

  function addPopup(m, text, x, y, color) {
    m.popups.push({ text, x, y, color: color || '#fef08a', life: 0.9 });
  }

  function applyHit(m, attacker, target, hit, hitX, hitY) {
    if (target.eliminated || target.respawnTimer > 0) return false;
    if (target.invuln > 0 || (target.playerNum === 1 && typeof window !== "undefined" && (window.frameElement?.id === "game-frame" && window.parent.GGGTestCheats?.isGodMode(window)))) return false;

    // Counter check!
    if (target.counterTimer > 0 && target.counterMove) {
      target.counterTimer = 0;
      target.invuln = 0.35;
      window.GG2DE_AUDIO?.play('counter');
      addPopup(m, 'COUNTER!', target.x, target.y - 68, '#fde047');
      spawnParticles(m, target.x, target.y - 24, '#fde047', 16, 260, 0.4);
      target.face = attacker.x >= target.x ? 1 : -1;
      target.specialPose = 'attack_heavy';
      target.attackDur = 0.24;
      target.attackTimer = 0.24;
      target.hitTargets.clear();
      target.activeHitbox = {
        ox: target.face * 34, oy: -24, r: 48,
        dmg: Math.max(target.counterMove.dmg, Math.round(hit.dmg * 1.35)),
        kb: target.counterMove.kb,
        kbg: target.counterMove.kbg,
        angle: 38,
        smash: true
      };
      return true;
    }

    // Shield block check
    if (target.shielding) {
      const soak = target.def.cls === 'tank' ? (1 - (target.def.classPassive?.shieldDmgReduce || 0.45)) : 1;
      target.shieldHp = Math.max(0, target.shieldHp - hit.dmg * 2.1 * soak);
      window.GG2DE_AUDIO?.play('shield');
      spawnParticles(m, hitX, hitY, target.color, 8, 150, 0.25);
      target.vx += Math.sign(target.x - (attacker ? attacker.x : hitX)) * 120;
      // Human Shield-Wall: brief reflect window when raising / holding shield
      if (target.shieldReflectTimer > 0 && attacker && !hit.reflected) {
        applyHit(m, target, attacker, {
          dmg: Math.max(6, hit.dmg * 0.7), kb: hit.kb * 0.85, kbg: hit.kbg || 1,
          angle: 40, dir: Math.sign(attacker.x - target.x) || target.face, smash: false, reflected: true
        }, hitX, hitY);
        addPopup(m, 'SHIELD-WALL!', target.x, target.y - 68, '#38bdf8');
      }
      if (target.shieldHp <= 0) {
        target.shielding = false;
        target.dizzyTimer = 2.6;
        target.vy = -520;
        window.GG2DE_AUDIO?.play('shieldbreak');
        addPopup(m, 'SHIELD BREAK!', target.x, target.y - 72, '#f87171');
      }
      return true;
    }

    // Buff reflect aura (Paladin Aegis / Witch Gravity Hex)
    if ((target.buffReflect || target.reflectTimer > 0) && attacker && !hit.reflected) {
      applyHit(m, target, attacker, {
        dmg: Math.max(5, Math.round(hit.dmg * 0.85)), kb: hit.kb * 0.9, kbg: hit.kbg || 1,
        angle: hit.angle || 40, dir: Math.sign(attacker.x - target.x) || target.face,
        smash: !!hit.smash, reflected: true
      }, hitX, hitY);
      addPopup(m, 'REFLECT!', target.x, target.y - 64, '#fde047');
      return true;
    }

    // Race / class offensive passives
    let rageMult = 1;
    if (attacker && attacker.def.race === 'orc') {
      const rp = attacker.def.racePassive || {};
      rageMult = 1 + Math.min(rp.rageCap || 0.4, attacker.pct / (rp.rageDiv || 300));
    }
    if (attacker && attacker.def.cls === 'warrior' && hit.fromDash) {
      rageMult *= attacker.def.classPassive?.dashPower || 1.18;
    }
    if (attacker && attacker.def.cls === 'tank' && hit.smash) {
      rageMult *= attacker.def.classPassive?.smashKb || 1.15;
    }
    if (attacker && attacker.buffPower) rageMult *= attacker.buffPower;

    // Defensive passives on target
    let dmgTakenMult = 1;
    let kbTakenMult = 1;
    if (target.buffArmor) dmgTakenMult *= (1 - target.buffArmor);
    if (target.def.race === 'dwarf') {
      const dp = target.def.racePassive || {};
      if (target.pct < (dp.poiseUnder || 70)) kbTakenMult *= (dp.poiseKb || 0.72);
    }
    if (target.superArmor || target.landArmorTimer > 0) {
      dmgTakenMult *= 0.55;
      kbTakenMult *= 0.35;
    }
    if (target.shielding && target.def.cls === 'tank') {
      // Extra tank shield soak handled in shield branch above; keep here for non-shield hits
    }

    const dmg = Math.round(hit.dmg * rageMult * dmgTakenMult * 10) / 10;
    target.pct = Math.min(999, target.pct + dmg);
    target.damageDealt = target.damageDealt || 0;
    if (attacker) {
      attacker.damageDealt += dmg;
      target.lastHitBy = attacker.index;
      target.lastHitAt = m.time;
    }

    // Heal-on-hit specials (e.g., Bat Swarm / Soul Tether)
    if (attacker && hit.healOnHit) {
      attacker.pct = Math.max(0, attacker.pct - hit.healOnHit);
      addPopup(m, `-${hit.healOnHit}%`, attacker.x, attacker.y - 60, '#4ade80');
    }
    // Orc smash lifesteal at high %
    if (attacker && hit.smash && attacker.def.race === 'orc') {
      const rp = attacker.def.racePassive || {};
      if (attacker.pct >= (rp.smashLifestealAt || 80)) {
        const steal = rp.smashLifesteal || 4;
        attacker.pct = Math.max(0, attacker.pct - steal);
        addPopup(m, `-${steal}% RAGE`, attacker.x, attacker.y - 70, '#f87171');
      }
    }

    // Poison / fear status from specials
    if (hit.poison) {
      target.poisonTimer = Math.max(target.poisonTimer || 0, hit.poisonTicks || 3);
      target.poisonDmg = hit.poison;
    }
    if (hit.fear) {
      target.fearTimer = Math.max(target.fearTimer || 0, hit.fear);
    }

    // Knockback calculation
    const weightFactor = 100 / target.def.stats.weight;
    const rawKb = (hit.kb + target.pct * 3.15 * (hit.kbg || 1.0)) * weightFactor * rageMult * kbTakenMult;

    if (!target.superArmor && target.landArmorTimer <= 0) {
      let deg = hit.angle !== undefined ? hit.angle : 36;
      const dir = hit.dir !== undefined ? hit.dir : (attacker ? Math.sign(target.x - attacker.x) || attacker.face : 1);
      const rad = (deg * Math.PI) / 180;
      target.vx = Math.cos(rad) * rawKb * dir;
      target.vy = -Math.sin(rad) * rawKb;
      // Meteor spike downward if angle is negative or > 180? Wait: use negative deg for spikes!
      if (deg < 0) {
        target.vy = Math.sin((-deg * Math.PI) / 180) * rawKb;
      }
      target.onGround = false;
      target.onLedge = null;
      target.chargeTime = 0;
      target.dashAttackTimer = 0;
      target.hitstun = clamp(rawKb / 1050, 0.14, 0.92);
    }

    const heavy = rawKb > 390 || hit.smash;
    m.hitStop = Math.max(m.hitStop, heavy ? (target.pct >= 120 ? 0.16 : 0.11) : 0.038);
    m.shake = Math.max(m.shake, heavy ? 14 : 5);
    m.flash = Math.max(m.flash || 0, heavy ? 0.12 : 0.05);
    // Cinematic punch on huge launches / smashes at high %
    if (heavy && target.pct >= 100) {
      triggerDrama(m, {
        punch: 0.22, zoom: 0.28, vignette: 0.25, flash: 0.14, shake: 18,
        slowMo: target.pct >= 140 ? 0.35 : 0.18
      });
      if (target.pct >= 160) {
        addDramaLine(m, 'LAUNCHED!', target.color || '#fb923c', 1.0);
        window.GG2DE_AUDIO?.play('announce');
      }
    } else if (heavy) {
      triggerDrama(m, { punch: 0.1, zoom: 0.08, flash: 0.06 });
    }
    window.GG2DE_AUDIO?.play(heavy ? 'smash' : 'hit', clamp(rawKb / 400, 0.8, 1.5));
    spawnHitBurst(m, hitX, hitY, attacker?.def?.palette?.glow || (heavy ? '#fde047' : '#ffffff'), heavy);
    addPopup(m, `${Math.round(dmg)}%`, target.x, target.y - 52, heavy ? '#fb923c' : '#f8fafc');
    return true;
  }

  function triggerDrama(m, opts) {
    const o = opts || {};
    m.slowMo = Math.max(m.slowMo || 0, o.slowMo || 0);
    m.camPunch = Math.max(m.camPunch || 0, o.punch || 0);
    m.camZoomBoost = Math.max(m.camZoomBoost || 0, o.zoom || 0);
    m.vignette = Math.max(m.vignette || 0, o.vignette || 0);
    m.flash = Math.max(m.flash || 0, o.flash || 0);
    m.shake = Math.max(m.shake || 0, o.shake || 0);
    if (o.banner) {
      m.bannerText = o.banner;
      m.bannerTimer = o.bannerTime || 1.35;
      m.bannerStyle = o.style || 'epic';
    }
  }

  function addDramaLine(m, text, color, life) {
    m.dramaLines = m.dramaLines || [];
    m.dramaLines.push({
      text, color: color || '#fde047',
      life: life || 1.2, maxLife: life || 1.2,
      x: (Math.random() - 0.5) * 80, y: -40 - Math.random() * 60
    });
  }

  function useHeldWeapon(m, f, inp) {
    const h = f.heldItem;
    if (!h || f.heldCd > 0 || f.attackTimer > 0) return false;
    f.heldCd = h.cd || 0.35;
    f.attackDur = 0.22;
    f.attackTimer = 0.22;
    f.specialPose = h.type === 'melee' ? 'attack_heavy' : 'attack_ranged';
    if (h.type === 'melee') {
      const slow = h.slow || 1;
      f.vx *= slow;
      f.hitTargets.clear();
      f.activeHitbox = {
        ox: f.face * (h.reach || 44), oy: -24, r: h.reach || 44,
        dmg: h.dmg, kb: h.kb, kbg: h.kbg, angle: isFinite(inp.y) && inp.y < -0.4 ? 80 : 38,
        smash: !!h.smash
      };
      window.GG2DE_AUDIO?.play(h.smash ? 'smash' : 'swing');
    } else if (h.type === 'shotgun') {
      const n = h.pellets || 4;
      for (let i = 0; i < n; i++) {
        const ang = ((i - (n - 1) / 2) * (h.spread || 10)) * Math.PI / 180;
        pushProj(m, f, {
          kind: h.proj || 'pulse',
          x: f.x + f.face * 22, y: f.y - 26,
          vx: f.face * Math.cos(ang) * (h.speed || 700),
          vy: Math.sin(ang) * (h.speed || 700) * 0.4,
          r: 7, dmg: h.dmg, kb: h.kb, kbg: h.kbg, life: 0.55
        });
      }
      window.GG2DE_AUDIO?.play('proj');
    } else {
      pushProj(m, f, {
        kind: h.proj || 'pulse',
        x: f.x + f.face * 24, y: f.y - 26,
        vx: f.face * (h.speed || 700), vy: h.type === 'rocket' ? -40 : 0,
        r: h.type === 'rocket' ? 14 : 8,
        dmg: h.dmg, kb: h.kb, kbg: h.kbg,
        pierce: h.pierce || 0, homing: !!h.homing, explode: !!h.explode,
        poison: h.poison || 0, poisonTicks: h.poisonTicks || 0,
        life: h.type === 'rocket' ? 2.2 : 1.3
      });
      window.GG2DE_AUDIO?.play('proj');
      if (h.ammo != null) {
        h.ammo -= 1;
        if (h.ammo <= 0) { f.heldItem = null; f.heldTimer = 0; addPopup(m, 'EMPTY!', f.x, f.y - 50, '#f87171'); }
      }
    }
    return true;
  }

  function applyItemPickup(m, f, itemId) {
    const def = window.GG2DE_ITEMS?.get(itemId);
    if (!def) return;
    const fx = def.onPickup || {};
    if (fx.heal) {
      f.pct = Math.max(0, f.pct - fx.heal);
    }
    if (fx.ultimate) f.hasUltimate = true;
    if (fx.invuln) f.invuln = Math.max(f.invuln, fx.invuln);
    if (fx.buffPower) {
      f.buffPower = fx.buffPower;
      f.buffTimer = Math.max(f.buffTimer, fx.buffTime || 5);
    }
    if (fx.puddleHeal) {
      m.puddles.push({
        x: f.x, y: f.y, team: f.team, owner: f.index,
        life: fx.puddleLife || 5, r: 58, heal: fx.puddleHeal, color: def.color
      });
    }
    if (fx.explode) {
      applyHit(m, null, f, { ...fx.explode, dir: 1, smash: true }, f.x, f.y);
      spawnParticles(m, f.x, f.y - 20, def.color, 20, 300, 0.4);
    }
    if (fx.throwProj) {
      const tp = fx.throwProj;
      if (tp.toss) {
        pushProj(m, f, {
          kind: tp.kind, x: f.x + f.face * 20, y: f.y - 32,
          vx: f.face * 420, vy: -340, gravity: 1050, r: 11,
          dmg: tp.dmg, kb: tp.kb, kbg: tp.kbg, explode: true,
          poison: tp.poison, poisonTicks: tp.poisonTicks, life: 1.6, color: def.color
        });
      } else {
        pushProj(m, f, {
          kind: tp.kind, x: f.x + f.face * 24, y: f.y - 26,
          vx: f.face * (tp.speed || 600), vy: -40, r: 12,
          dmg: tp.dmg, kb: tp.kb, kbg: tp.kbg, homing: !!tp.homing,
          explode: !!tp.explode, life: tp.life || 2, color: def.color
        });
      }
    }
    if (fx.plantTrap) {
      const t = fx.plantTrap;
      m.traps.push({
        owner: f.index, team: f.team, x: f.x + f.face * 36, y: f.y,
        life: t.dur || 5, r: t.range || 70, cd: 0.5,
        dmg: t.dmg, kb: t.kb, kbg: t.kbg, color: t.color || def.color
      });
    }
    if (fx.held) {
      f.heldItem = { ...fx.held, name: def.name, icon: def.icon, color: def.color };
      f.heldTimer = fx.held.dur || 8;
      f.heldCd = 0.15;
    }
    if (fx.companion) {
      const c = fx.companion;
      m.companions = m.companions.filter((x) => x.owner !== f.index);
      m.companions.push({
        ...c, owner: f.index, team: f.team,
        x: f.x - f.face * 40, y: f.y - (c.fly ? 40 : 0),
        vx: 0, vy: 0, cd: 0.3, attackCd: c.cd || 0.7,
        color: def.color, name: def.name, icon: def.icon
      });
      addPopup(m, def.name.toUpperCase() + '!', f.x, f.y - 70, def.color);
    }
    if (fx.popup && !fx.explode) addPopup(m, fx.popup, f.x, f.y - 60, def.color);
    if (fx.sound) window.GG2DE_AUDIO?.play(fx.sound);
    else window.GG2DE_AUDIO?.play('select');
  }

  function startAttack(m, f, inp, isSmashBtn) {
    if (f.attackTimer > 0 || f.dizzyTimer > 0 || f.hitstun > 0 || f.dodgeTimer > 0) return;

    if (f.heldItem && useHeldWeapon(m, f, inp)) return;

    // Ledge-getup attack
    if (f.onLedge) {
      const plat = f.onLedge.plat;
      f.x = f.onLedge.side < 0 ? plat.x + 22 : plat.x + plat.w - 22;
      f.y = plat.y;
      f.onLedge = null;
      f.onGround = true;
      f.invuln = 0.25;
      f.attackDur = 0.28;
      f.attackTimer = 0.28;
      f.hitTargets.clear();
      f.activeHitbox = { ox: f.face * 30, oy: -20, r: 40, dmg: 8, kb: 260, kbg: 0.9, angle: 35 };
      window.GG2DE_AUDIO?.play('swing');
      return;
    }

    const pwr = f.def.stats.power;
    const rch = f.def.stats.reach;

    if (!f.onGround) {
      // Aerials
      f.attackDur = 0.26;
      f.attackTimer = 0.26;
      f.hitTargets.clear();
      window.GG2DE_AUDIO?.play('swing');
      if (inp.y > 0.45) {
        // Down Air (Meteor Spike!)
        f.activeHitbox = { ox: 0, oy: 6, r: 34 * rch, dmg: 13 * pwr, kb: 290, kbg: 1.05, angle: -75, smash: true };
      } else if (inp.y < -0.45) {
        // Up Air
        f.activeHitbox = { ox: 0, oy: -52, r: 36 * rch, dmg: 11 * pwr, kb: 290, kbg: 1.0, angle: 82 };
      } else if (inp.x * f.face < -0.35) {
        // Back Air
        f.activeHitbox = { ox: -f.face * 28, oy: -24, r: 35 * rch, dmg: 13 * pwr, kb: 330, kbg: 1.06, angle: 34, dir: -f.face };
      } else if (Math.abs(inp.x) > 0.35) {
        // Forward Air
        f.activeHitbox = { ox: f.face * 30, oy: -24, r: 35 * rch, dmg: 12 * pwr, kb: 300, kbg: 1.02, angle: 36 };
      } else {
        // Neutral Air
        f.activeHitbox = { ox: 0, oy: -24, r: 38 * rch, dmg: 9 * pwr, kb: 240, kbg: 0.9, angle: 42 };
      }
      return;
    }

    // Grounded attacks
    if (isSmashBtn) {
      f.chargeTime = 0.01;
      f.chargeDir = inp.y < -0.45 ? 'up' : inp.y > 0.45 ? 'down' : 'side';
      if (Math.abs(inp.x) > 0.25) f.face = Math.sign(inp.x);
      return;
    }

    if (inp.y < -0.45) {
      // Up Strike
      f.attackDur = 0.3;
      f.attackTimer = 0.3;
      f.hitTargets.clear();
      f.activeHitbox = { ox: f.face * 10, oy: -50, r: 38 * rch, dmg: 13 * pwr, kb: 320, kbg: 1.08, angle: 85, smash: true };
      window.GG2DE_AUDIO?.play('swing');
    } else if (inp.y > 0.45) {
      // Down Sweep
      f.attackDur = 0.28;
      f.attackTimer = 0.28;
      f.hitTargets.clear();
      f.activeHitbox = { ox: 0, oy: -12, r: 44 * rch, dmg: 11 * pwr, kb: 290, kbg: 1.0, angle: 28, smash: true };
      window.GG2DE_AUDIO?.play('swing');
    } else if (Math.abs(inp.x) > 0.45) {
      // Forward Strike
      f.face = Math.sign(inp.x);
      f.attackDur = 0.28;
      f.attackTimer = 0.28;
      f.hitTargets.clear();
      f.activeHitbox = { ox: f.face * 34, oy: -24, r: 38 * rch, dmg: 13 * pwr, kb: 330, kbg: 1.06, angle: 36, smash: true };
      window.GG2DE_AUDIO?.play('swing');
    } else {
      // Quick Jab
      f.attackDur = 0.18;
      f.attackTimer = 0.18;
      f.hitTargets.clear();
      f.activeHitbox = { ox: f.face * 26, oy: -24, r: 30 * rch, dmg: 5.5 * pwr, kb: 165, kbg: 0.68, angle: 45 };
      window.GG2DE_AUDIO?.play('swing');
    }
  }

  function releaseSmash(m, f) {
    if (f.chargeTime <= 0) return;
    const mult = 1 + Math.min(0.48, f.chargeTime * 0.6);
    const pwr = f.def.stats.power * mult;
    const rch = f.def.stats.reach;
    f.chargeTime = 0;
    f.attackDur = 0.34;
    f.attackTimer = 0.34;
    f.hitTargets.clear();
    window.GG2DE_AUDIO?.play('swing');
    if (f.chargeDir === 'up') {
      f.activeHitbox = { ox: 0, oy: -52, r: 44 * rch, dmg: 16 * pwr, kb: 370 * mult, kbg: 1.18, angle: 86, smash: true };
    } else if (f.chargeDir === 'down') {
      f.activeHitbox = { ox: 0, oy: -12, r: 52 * rch, dmg: 14 * pwr, kb: 340 * mult, kbg: 1.12, angle: 25, smash: true };
    } else {
      f.activeHitbox = { ox: f.face * 38, oy: -25, r: 44 * rch, dmg: 17 * pwr, kb: 385 * mult, kbg: 1.2, angle: 36, smash: true };
    }
  }

  function triggerUltimate(m, f) {
    f.hasUltimate = false;
    f.ultTimer = 0.85;
    f.invuln = 1.05;
    m.hitStop = 0.28;
    triggerDrama(m, {
      slowMo: 0.55, punch: 0.4, zoom: 0.55, vignette: 0.65, flash: 0.28, shake: 26,
      banner: f.def.ultimateName.toUpperCase() + '!',
      bannerTime: 1.45,
      style: 'ultimate'
    });
    window.GG2DE_AUDIO?.play('ultimate');
    window.GG2DE_AUDIO?.play('announce');
    addPopup(m, f.def.ultimateName.toUpperCase() + '!', f.x, f.y - 82, '#fde047');
    addDramaLine(m, 'ULTIMATE!', f.def.palette?.glow || '#fde047', 1.4);
    spawnParticles(m, f.x, f.y - 30, '#ffffff', 8, 80, 0.55, { kind: 'ring', r: 18, rVar: 10, drag: 0.5, gravity: 0 });
    spawnParticles(m, f.x, f.y - 30, f.def.palette?.glow || '#fde047', 28, 420, 0.55);

    const race = f.def.race;
    if (race === 'human') {
      // Orbital SafeSpace Strike: huge forward + vertical plasma beam projectiles
      for (let i = 0; i < 7; i++) {
        m.projectiles.push({
          owner: f.index, team: f.team, kind: 'lance',
          x: f.x + f.face * (36 + i * 44), y: f.y - 26 - (i % 2) * 18,
          vx: f.face * 920, vy: (i % 2 === 0 ? -40 : 40), r: 24,
          dmg: 24, kb: 560, kbg: 1.42, angle: 34, smash: true,
          life: 1.05, color: '#38bdf8'
        });
      }
      // Vertical orbital pillars
      for (let i = 0; i < 3; i++) {
        m.projectiles.push({
          owner: f.index, team: f.team, kind: 'lance',
          x: f.x + f.face * (80 + i * 70), y: f.y - 180,
          vx: 0, vy: 780, r: 28,
          dmg: 18, kb: 480, kbg: 1.3, angle: 80, smash: true,
          life: 0.7, color: '#7dd3fc'
        });
      }
      spawnParticles(m, f.x + f.face * 40, f.y - 26, '#38bdf8', 48, 420, 0.6);
    } else if (race === 'elf') {
      // Mother Tree Tempest: homing Light Spirits + AoE burst
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        m.projectiles.push({
          owner: f.index, team: f.team, kind: 'homing',
          x: f.x + Math.cos(a) * 36, y: f.y - 28 + Math.sin(a) * 36,
          vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, r: 16,
          dmg: 16, kb: 480, kbg: 1.34, angle: 58, smash: true,
          life: 2.4, color: '#34d399', homing: true
        });
      }
      f.attackDur = 0.28;
      f.attackTimer = 0.28;
      f.hitTargets.clear();
      f.activeHitbox = { ox: 0, oy: -24, r: 120, dmg: 18, kb: 420, kbg: 1.2, angle: 70, smash: true };
      spawnParticles(m, f.x, f.y - 26, '#34d399', 52, 400, 0.65);
    } else if (race === 'dwarf') {
      // Sparkite Magma Eruption: massive AoE + erupting magma boulders
      for (let i = -3; i <= 3; i++) {
        if (i === 0) continue;
        m.projectiles.push({
          owner: f.index, team: f.team, kind: 'fireball',
          x: f.x + i * 28, y: f.y - 24,
          vx: i * 150, vy: -560 - Math.abs(i) * 40, r: 22, gravity: 980,
          dmg: 26, kb: 540, kbg: 1.38, angle: 65, smash: true,
          life: 1.55, color: '#fbbf24'
        });
      }
      f.attackDur = 0.42;
      f.attackTimer = 0.42;
      f.hitTargets.clear();
      f.activeHitbox = { ox: 0, oy: -24, r: 165, dmg: 30, kb: 580, kbg: 1.42, angle: 68, smash: true };
      spawnParticles(m, f.x, f.y - 16, '#f97316', 56, 480, 0.7);
    } else {
      // First Orc Cataclysm: colossal crimson shockwave + follow-up rings
      f.attackDur = 0.48;
      f.attackTimer = 0.48;
      f.hitTargets.clear();
      f.activeHitbox = { ox: 0, oy: -28, r: 190, dmg: 34, kb: 640, kbg: 1.48, angle: 44, smash: true };
      for (let i = 0; i < 4; i++) {
        m.projectiles.push({
          owner: f.index, team: f.team, kind: 'pulse',
          x: f.x, y: f.y - 28,
          vx: Math.cos(i * Math.PI / 2) * 420, vy: Math.sin(i * Math.PI / 2) * 420 - 80, r: 26,
          dmg: 16, kb: 440, kbg: 1.25, angle: 40, smash: true,
          life: 0.85, color: '#ef4444'
        });
      }
      spawnParticles(m, f.x, f.y - 26, '#ef4444', 60, 520, 0.7);
    }
  }

  function pushProj(m, f, opts) {
    const cp = f.def.classPassive || {};
    const speedMult = cp.projSpeed || 1;
    m.projectiles.push({
      owner: f.index, team: f.team,
      kind: opts.kind || 'pulse',
      x: opts.x, y: opts.y,
      vx: (opts.vx || 0) * speedMult, vy: opts.vy || 0,
      gravity: opts.gravity || 0,
      r: opts.r || 9,
      dmg: opts.dmg, kb: opts.kb, kbg: opts.kbg, angle: opts.angle || 40,
      life: opts.life || 1.5, color: opts.color || f.def.palette.glow,
      homing: !!opts.homing,
      explode: !!opts.explode,
      pierce: opts.pierce || 0,
      bounce: opts.bounce || 0,
      poison: opts.poison || 0,
      poisonTicks: opts.poisonTicks || 0,
      smash: !!opts.smash
    });
  }

  function startSpecial(m, f, inp) {
    if (f.dizzyTimer > 0 || f.hitstun > 0 || f.dodgeTimer > 0 || f.attackTimer > 0) return;

    const moves = f.def.moves;
    let dirKey = 'neutral';
    if (inp.y < -0.5) dirKey = 'up';
    else if (inp.y > 0.5) dirKey = 'down';
    else if (Math.abs(inp.x) > 0.45) {
      dirKey = 'side';
      f.face = Math.sign(inp.x);
    }

    if (dirKey === 'neutral' && f.hasUltimate) {
      triggerUltimate(m, f);
      return;
    }

    const mv = moves[dirKey];
    if (!mv) return;

    if (dirKey === 'up' && f.upBUsed && mv.kind !== 'teleport') return;
    const cdKinds = ['proj', 'toss', 'multishot', 'orbit', 'rain', 'trap', 'wall', 'buff', 'pull', 'tether', 'teleport'];
    if (cdKinds.includes(mv.kind) && f.specialCd > 0 && mv.kind !== 'teleport') return;
    if ((mv.kind === 'heal' || mv.kind === 'turret' || mv.kind === 'buff' || mv.kind === 'trap' || mv.kind === 'wall' || mv.kind === 'orbit' || mv.kind === 'rain') && f.healCd > 0) return;
    if (mv.groundOnly && !f.onGround) return;

    const poses = {
      recover: 'special_rise', dash: 'special_dash', proj: 'attack_ranged', multishot: 'attack_ranged',
      toss: 'attack_up', burst: 'attack_heavy', counter: 'block', reflect: 'block',
      heal: 'cast_spell', turret: 'cast_spell', teleport: 'special_dash', slam: 'special_rise',
      trap: 'cast_spell', wall: 'block', buff: 'cast_spell', pull: 'cast_spell',
      orbit: 'cast_spell', rain: 'cast_spell', tether: 'attack_ranged'
    };
    f.specialPose = poses[mv.kind] || 'cast_spell';
    if ((mv.kind === 'proj' || mv.kind === 'multishot' || mv.kind === 'orbit') && f.def.cls === 'mage') f.specialPose = 'cast_spell';
    f.onLedge = null;
    const pwr = f.def.stats.power;
    const cp = f.def.classPassive || {};
    const rp = f.def.racePassive || {};
    const magePierce = cp.projPierce || 0;

    if (mv.kind === 'recover') {
      f.upBUsed = true;
      f.onGround = false;
      f.vy = mv.vy || -750;
      f.vx = f.face * (mv.vxBoost || 220) + inp.x * 130;
      if (mv.hover) f.hoverTimer = mv.hover;
      f.attackDur = 0.34;
      f.attackTimer = 0.34;
      f.hitTargets.clear();
      f.activeHitbox = { ox: 0, oy: -28, r: 42, dmg: mv.dmg * pwr, kb: mv.kb, kbg: mv.kbg, angle: 72 };
      window.GG2DE_AUDIO?.play('doublejump');
      spawnParticles(m, f.x, f.y - 12, f.def.palette.glow, 14, 210, 0.35);
    } else if (mv.kind === 'slam') {
      f.upBUsed = true;
      f.onGround = false;
      f.vy = mv.vy || -640;
      f.vx = f.face * 120 + inp.x * 100;
      f.slamPending = { dmg: (mv.slamDmg || mv.dmg) * pwr, kb: mv.slamKb || mv.kb, kbg: mv.kbg, r: 95 };
      f.attackDur = 0.4;
      f.attackTimer = 0.4;
      f.hitTargets.clear();
      f.activeHitbox = { ox: 0, oy: -28, r: 40, dmg: mv.dmg * pwr, kb: mv.kb, kbg: mv.kbg, angle: 70 };
      window.GG2DE_AUDIO?.play('doublejump');
    } else if (mv.kind === 'dash') {
      const dashSpd = (mv.dashVx || 620) * (f.def.cls === 'warrior' ? (cp.dashSpeed || 1.12) : 1);
      f.dashAttackTimer = mv.dur || 0.24;
      f.dashAttackMove = mv;
      f.superArmor = !!(mv.armor || (f.def.cls === 'tank' && cp.armorOnDash));
      f.vy = Math.min(f.vy, -40);
      f.vx = f.face * dashSpd;
      f.attackDur = mv.dur || 0.24;
      f.attackTimer = mv.dur || 0.24;
      f.hitTargets.clear();
      f.activeHitbox = {
        ox: f.face * 22, oy: -24, r: 36,
        dmg: mv.dmg * pwr, kb: mv.kb, kbg: mv.kbg, angle: 38,
        healOnHit: mv.healOnHit || 0, smash: true, fromDash: true
      };
      if (mv.trail) {
        m.puddles.push({
          x: f.x, y: f.y, team: f.team, owner: f.index, life: 2.2, r: 36,
          dmg: 4, kb: 120, kbg: 0.5, hurt: true, color: '#f97316'
        });
      }
      window.GG2DE_AUDIO?.play('dash');
      spawnParticles(m, f.x, f.y - 20, f.def.palette.glow, 10, 180, 0.3);
    } else if (mv.kind === 'teleport') {
      f.specialCd = mv.cd || 0.55;
      if (mv.up) {
        f.upBUsed = true;
        f.onGround = false;
        f.y += mv.vy || -200;
        f.vy = -520;
        f.x += inp.x * 40;
      } else {
        const dist = mv.dist || 200;
        spawnParticles(m, f.x, f.y - 24, f.def.palette.glow, 18, 260, 0.35);
        f.x += f.face * dist;
        f.vx = f.face * 200;
        f.vy = Math.min(f.vy, -80);
        f.onGround = false;
      }
      f.invuln = Math.max(f.invuln, 0.18);
      f.attackDur = mv.dur || 0.2;
      f.attackTimer = mv.dur || 0.2;
      f.hitTargets.clear();
      f.activeHitbox = {
        ox: f.face * 18, oy: -24, r: 42,
        dmg: mv.dmg * pwr, kb: mv.kb, kbg: mv.kbg, angle: 42, smash: true, fromDash: true
      };
      window.GG2DE_AUDIO?.play('dash');
      spawnParticles(m, f.x, f.y - 24, f.def.palette.accent, 16, 240, 0.35);
    } else if (mv.kind === 'proj') {
      f.specialCd = mv.cd || 0.38;
      f.attackDur = 0.2;
      f.attackTimer = 0.2;
      pushProj(m, f, {
        kind: mv.projType || 'pulse',
        x: f.x + f.face * 24, y: f.y - 26,
        vx: f.face * (mv.speed || 700),
        vy: mv.projType === 'hatchet' ? -130 : 0,
        gravity: mv.projType === 'hatchet' ? 540 : 0,
        r: mv.projType === 'fireball' || mv.projType === 'wave' ? 14 : 9,
        dmg: mv.dmg * pwr, kb: mv.kb, kbg: mv.kbg,
        homing: mv.homing || mv.projType === 'homing' || mv.projType === 'hawk',
        explode: !!mv.explode,
        pierce: (mv.pierce || 0) + magePierce,
        bounce: mv.bounce || 0,
        poison: mv.poison || 0,
        poisonTicks: mv.poisonTicks || 0
      });
      window.GG2DE_AUDIO?.play('proj');
    } else if (mv.kind === 'multishot') {
      f.specialCd = mv.cd || 0.4;
      f.attackDur = 0.22;
      f.attackTimer = 0.22;
      const n = mv.count || 3;
      const spread = mv.spread || 12;
      for (let i = 0; i < n; i++) {
        const ang = ((i - (n - 1) / 2) * spread) * Math.PI / 180;
        const spd = mv.speed || 800;
        pushProj(m, f, {
          kind: mv.projType || 'pulse',
          x: f.x + f.face * 22, y: f.y - 26,
          vx: f.face * Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd * 0.35,
          r: 7, dmg: mv.dmg * pwr, kb: mv.kb, kbg: mv.kbg,
          pierce: magePierce, life: 1.2,
          poison: mv.poison || 0, poisonTicks: mv.poisonTicks || 0
        });
      }
      window.GG2DE_AUDIO?.play('proj');
    } else if (mv.kind === 'toss') {
      f.specialCd = mv.cd || 0.5;
      f.attackDur = 0.22;
      f.attackTimer = 0.22;
      pushProj(m, f, {
        kind: mv.projType || 'grenade',
        x: f.x + f.face * 20, y: f.y - 32,
        vx: f.face * 420, vy: -340, gravity: 1050,
        r: mv.projType === 'boulder' ? 16 : 11,
        dmg: mv.dmg * pwr, kb: mv.kb, kbg: mv.kbg, angle: 45,
        life: 1.6, explode: true,
        poison: mv.poison || 0, poisonTicks: mv.poisonTicks || 0
      });
      window.GG2DE_AUDIO?.play('proj');
    } else if (mv.kind === 'burst') {
      f.attackDur = 0.32;
      f.attackTimer = 0.32;
      f.hitTargets.clear();
      f.activeHitbox = {
        ox: 0, oy: -22, r: (mv.range || 88) * (cp.specialReach || 1),
        dmg: mv.dmg * pwr, kb: mv.kb, kbg: mv.kbg, angle: 50, smash: true,
        fear: mv.fear || 0
      };
      window.GG2DE_AUDIO?.play('smash');
      spawnParticles(m, f.x, f.y - 20, f.def.palette.glow, 20, 280, 0.38);
    } else if (mv.kind === 'pull' || mv.kind === 'tether') {
      f.specialCd = mv.cd || 0.7;
      f.healCd = Math.max(f.healCd, 0.4);
      f.attackDur = mv.dur || 0.5;
      f.attackTimer = mv.dur || 0.5;
      if (mv.reflect) f.reflectTimer = mv.dur || 0.48;
      const range = (mv.range || 140) * (cp.specialReach || 1);
      for (const t of m.fighters) {
        if (t.team === f.team || t.eliminated || t.respawnTimer > 0) continue;
        const d = Math.hypot(t.x - f.x, (t.y - 24) - (f.y - 24));
        if (d < range && d > 8) {
          const pull = mv.pull || 400;
          t.vx += Math.sign(f.x - t.x) * pull * (1 - d / range);
          t.vy += Math.sign((f.y - 24) - (t.y - 24)) * pull * 0.35 * (1 - d / range);
          t.onGround = false;
          applyHit(m, f, t, {
            dmg: mv.dmg * pwr, kb: mv.kb, kbg: mv.kbg, angle: 55,
            healOnHit: mv.healOnHit || 0, smash: true
          }, t.x, t.y - 24);
        }
      }
      window.GG2DE_AUDIO?.play('smash');
      spawnParticles(m, f.x, f.y - 24, f.def.palette.glow, 22, 300, 0.4);
    } else if (mv.kind === 'counter') {
      f.counterTimer = mv.dur || 0.45;
      f.counterMove = mv;
      f.attackDur = mv.dur || 0.45;
      f.attackTimer = mv.dur || 0.45;
      window.GG2DE_AUDIO?.play('shield');
    } else if (mv.kind === 'reflect') {
      f.reflectTimer = mv.dur || 0.46;
      f.attackDur = 0.3;
      f.attackTimer = 0.3;
      f.hitTargets.clear();
      f.activeHitbox = { ox: 0, oy: -24, r: 58, dmg: mv.dmg * pwr, kb: mv.kb, kbg: mv.kbg, angle: 45 };
      window.GG2DE_AUDIO?.play('shield');
    } else if (mv.kind === 'buff') {
      f.healCd = (mv.cd || 4.0) * (f.def.cls === 'support' ? (cp.healCdMult || 1) : 1);
      f.buffTimer = mv.dur || 2.5;
      f.buffArmor = mv.armor || 0;
      f.buffPower = mv.power || 0;
      f.buffReflect = !!mv.reflect;
      if (mv.poise) f.landArmorTimer = mv.dur || 2.2;
      f.attackDur = 0.28;
      f.attackTimer = 0.28;
      f.hitTargets.clear();
      f.activeHitbox = { ox: 0, oy: -22, r: 60, dmg: mv.dmg * pwr, kb: mv.kb, kbg: mv.kbg, angle: 48, smash: true };
      window.GG2DE_AUDIO?.play('orb');
      addPopup(m, (mv.buff || 'BUFF').toUpperCase() + '!', f.x, f.y - 64, f.def.palette.glow);
      spawnParticles(m, f.x, f.y - 24, f.def.palette.glow, 18, 220, 0.4);
    } else if (mv.kind === 'heal') {
      const healAmt = Math.round((mv.heal || 12) * (f.def.cls === 'support' ? (cp.healMult || 1.35) : 1));
      f.healCd = (mv.cd || 3.6) * (f.def.cls === 'support' ? (cp.healCdMult || 0.82) : 1);
      f.pct = Math.max(0, f.pct - healAmt);
      if (mv.team || cp.teamHealPulse) {
        const pulse = cp.teamHealPulse || 6;
        for (const ally of m.fighters) {
          if (ally.index === f.index || ally.eliminated) continue;
          if (ally.team === f.team && Math.hypot(ally.x - f.x, ally.y - f.y) < 220) {
            ally.pct = Math.max(0, ally.pct - pulse);
            addPopup(m, `-${pulse}%`, ally.x, ally.y - 58, '#86efac');
          }
        }
      }
      if (mv.puddle) {
        m.puddles.push({
          x: f.x, y: f.y, team: f.team, owner: f.index, life: 4.5, r: 55,
          heal: mv.puddleHeal || 8, color: '#4ade80'
        });
      }
      f.attackDur = 0.28;
      f.attackTimer = 0.28;
      f.hitTargets.clear();
      f.activeHitbox = { ox: 0, oy: -22, r: 64, dmg: mv.dmg * pwr, kb: mv.kb, kbg: mv.kbg, angle: 48 };
      window.GG2DE_AUDIO?.play('heal');
      addPopup(m, `-${healAmt}%`, f.x, f.y - 62, '#4ade80');
      spawnParticles(m, f.x, f.y - 24, '#4ade80', 16, 200, 0.4);
    } else if (mv.kind === 'turret') {
      f.healCd = mv.cd || 4.0;
      f.attackDur = 0.25;
      f.attackTimer = 0.25;
      m.turrets = m.turrets.filter((tr) => tr.owner !== f.index);
      m.turrets.push({
        owner: f.index, team: f.team, x: f.x + f.face * 24, y: f.y,
        face: f.face, cd: 0.5, life: mv.life || 9.0, color: f.def.palette.glow
      });
      window.GG2DE_AUDIO?.play('select');
      addPopup(m, 'TURRET DEPLOYED', f.x, f.y - 56, '#fde047');
    } else if (mv.kind === 'trap') {
      f.healCd = mv.cd || 3.8;
      f.attackDur = 0.24;
      f.attackTimer = 0.24;
      m.traps.push({
        owner: f.index, team: f.team, x: f.x + f.face * 30, y: f.y,
        life: mv.dur || 5, r: mv.range || 70, cd: 0.55,
        dmg: mv.dmg * pwr, kb: mv.kb, kbg: mv.kbg,
        healAura: mv.healAura || 0, poison: mv.poison || 0,
        color: f.def.palette.glow
      });
      window.GG2DE_AUDIO?.play('select');
      addPopup(m, 'TOTEM!', f.x, f.y - 56, f.def.palette.glow);
    } else if (mv.kind === 'wall') {
      f.healCd = mv.cd || 4.2;
      f.attackDur = 0.25;
      f.attackTimer = 0.25;
      m.walls.push({
        owner: f.index, team: f.team,
        x: f.x + f.face * 55, y: f.y - 40,
        w: 18, h: 80, life: mv.dur || 3.2, hp: mv.hp || 28,
        face: f.face, color: f.def.palette.glow,
        dmg: mv.dmg * pwr, kb: mv.kb, kbg: mv.kbg
      });
      window.GG2DE_AUDIO?.play('shield');
      addPopup(m, 'HEX WALL!', f.x, f.y - 56, '#67e8f9');
    } else if (mv.kind === 'orbit') {
      f.healCd = mv.cd || 3.6;
      f.attackDur = 0.25;
      f.attackTimer = 0.25;
      m.orbits = m.orbits.filter((o) => o.owner !== f.index);
      const n = mv.count || 3;
      for (let i = 0; i < n; i++) {
        m.orbits.push({
          owner: f.index, team: f.team, angle: (i / n) * Math.PI * 2,
          radius: 58, life: mv.dur || 4.5, r: 10,
          dmg: mv.dmg * pwr, kb: mv.kb, kbg: mv.kbg,
          color: f.def.palette.glow, hitCd: {}
        });
      }
      window.GG2DE_AUDIO?.play('orb');
      addPopup(m, 'LIGHT SPIRITS!', f.x, f.y - 56, '#67e8f9');
    } else if (mv.kind === 'rain') {
      f.healCd = mv.cd || 3.6;
      f.attackDur = 0.28;
      f.attackTimer = 0.28;
      const n = mv.count || 5;
      for (let i = 0; i < n; i++) {
        const ox = f.x + (i - (n - 1) / 2) * 48 + f.face * 40;
        pushProj(m, f, {
          kind: 'fireball', x: ox, y: f.y - 220,
          vx: f.face * 30, vy: 220, gravity: 600,
          r: 10, dmg: mv.dmg * pwr, kb: mv.kb, kbg: mv.kbg,
          life: 2.2, explode: true, color: '#f43f5e'
        });
      }
      window.GG2DE_AUDIO?.play('smash');
      addPopup(m, 'CURSED RAIN!', f.x, f.y - 60, '#f43f5e');
    }
    void rp;
  }

  function isOffstageOf(m, fighter, mainPlat) {
    if (!mainPlat) return fighter.y > 160;
    const margin = 28;
    return fighter.x < mainPlat.x - margin ||
      fighter.x > mainPlat.x + mainPlat.w + margin ||
      fighter.y > mainPlat.y + 48;
  }

  function nearestLedgeEdgeX(m, f) {
    let best = null;
    let bestDist = Infinity;
    for (const p of m.platforms) {
      if (!p.ledges && !p.solid) continue;
      const left = p.x;
      const right = p.x + p.w;
      const dl = Math.abs(f.x - left);
      const dr = Math.abs(f.x - right);
      if (dl < bestDist) { bestDist = dl; best = left; }
      if (dr < bestDist) { bestDist = dr; best = right; }
    }
    return { x: best, dist: bestDist };
  }

  function updateAI(m, f, dt) {
    f.aiTimer -= dt;
    if (f.aiTimer > 0) return f.aiInput;

    const diff = f.cpuLevel;
    f.aiTimer = diff === 'legend' ? 0.06 : diff === 'veteran' ? 0.11 : 0.2;

    const inp = { x: 0, y: 0, jump: false, attack: false, special: false, shield: false, smash: false };
    const mainPlat = m.platforms.find((p) => p.solid) || m.platforms[0];
    const stageCenterX = mainPlat ? mainPlat.x + mainPlat.w * 0.5 : 0;
    const stageTopY = mainPlat ? mainPlat.y : 120;

    // 0. Never camp a ledge for invuln — climb / jump / getup-attack immediately
    if (f.onLedge) {
      const hang = f.ledgeHangTime || 0;
      // Rare getup attack only if a foe is already in face range; otherwise leave the ledge ASAP
      let foeNear = false;
      for (const o of m.fighters) {
        if (o.index === f.index || o.team === f.team || o.eliminated || o.respawnTimer > 0) continue;
        if (Math.hypot(o.x - f.x, o.y - f.y) < 70) { foeNear = true; break; }
      }
      if (foeNear && hang > 0.08 && hang < 0.22 && Math.random() < 0.35) {
        inp.attack = true;
      } else if (hang > 0.55 || Math.random() < 0.55) {
        inp.jump = true;
      } else {
        inp.x = f.face; // climb onto stage
      }
      f.aiInput = inp;
      return inp;
    }

    // 1. Recovery logic if offstage or near lava/void
    const overVoid = !m.platforms.some((p) => f.x >= p.x - 10 && f.x <= p.x + p.w + 10 && f.y <= p.y + 40);
    if (overVoid || f.y > stageTopY + 36) {
      inp.x = f.x < stageCenterX ? 1 : -1;
      if (f.vy > 30 && f.jumpsLeft > 0) {
        inp.jump = true;
      } else if (f.vy > 60 && !f.upBUsed && f.y > stageTopY - 20) {
        inp.y = -1;
        inp.special = true;
      }
      f.aiInput = inp;
      return inp;
    }

    // 2. Target selection (Ley Core if close & high-skill, or nearest opponent)
    let target = null;
    let bestDist = Infinity;
    for (const o of m.fighters) {
      if (o.index === f.index || o.team === f.team || o.eliminated || o.respawnTimer > 0) continue;
      const d = Math.hypot(o.x - f.x, o.y - f.y);
      if (d < bestDist) { bestDist = d; target = o; }
    }

    if (m.leyCore && diff !== 'rookie') {
      const ld = Math.hypot(m.leyCore.x - f.x, m.leyCore.y - f.y);
      if (ld < 260) target = { x: m.leyCore.x, y: m.leyCore.y + 24, pct: 0, isOrb: true };
    }

    if (!target) { f.aiInput = inp; return inp; }

    const dx = target.x - f.x;
    const dy = target.y - f.y;
    const targetOffstage = !target.isOrb && isOffstageOf(m, target, mainPlat);
    const edge = nearestLedgeEdgeX(m, f);
    const nearOwnEdge = edge.x != null && edge.dist < 78 && f.onGround;

    // 2b. Anti edge-guard hang: when foe is recovering, hold stage center instead of camping the lip
    if (targetOffstage && nearOwnEdge) {
      const retreatBias = diff === 'rookie' ? 0.92 : diff === 'veteran' ? 0.78 : 0.62;
      if (Math.random() < retreatBias) {
        inp.x = Math.sign(stageCenterX - f.x) || (f.x < stageCenterX ? 1 : -1);
        // Occasional grounded projectile from safe stage depth instead of ledge camp
        if (Math.abs(dx) < 320 && Math.random() < 0.22) {
          inp.x = 0;
          inp.y = 0;
          if (Math.sign(dx)) f.face = Math.sign(dx);
          inp.special = true;
        }
        f.aiInput = inp;
        return inp;
      }
    }

    // Stay off the very lip while healthy so we don't accidental-ledge for invuln frames
    if (nearOwnEdge && !targetOffstage && f.pct < 90 && edge.dist < 36 && Math.random() < 0.7) {
      inp.x = Math.sign(stageCenterX - f.x) || 1;
      f.aiInput = inp;
      return inp;
    }

    // Use Ultimate immediately when facing an enemy!
    if (f.hasUltimate && Math.abs(dx) < 280 && Math.abs(dy) < 120) {
      inp.x = 0; inp.y = 0; inp.special = true;
      f.aiInput = inp;
      return inp;
    }

    // Heal if Support and hurt
    if (f.def.moves.down?.kind === 'heal' && f.healCd <= 0 && f.pct > 45 && bestDist > 130) {
      inp.y = 1; inp.special = true;
      f.aiInput = inp;
      return inp;
    }

    // Move toward target — but clip pursuit so we don't walk off to re-grab the ledge
    if (Math.abs(dx) > 42) inp.x = Math.sign(dx);
    if (f.onGround && mainPlat && inp.x) {
      const nextX = f.x + inp.x * 28;
      const lipPad = 42;
      if (nextX < mainPlat.x + lipPad || nextX > mainPlat.x + mainPlat.w - lipPad) {
        // Only chase past the lip if the foe is still on-stage nearby
        if (targetOffstage || Math.abs(dy) > 40) inp.x = Math.sign(stageCenterX - f.x);
      }
    }
    if (dy < -70 && f.onGround) inp.jump = true;
    if (dy < -110 && !f.onGround && f.vy > 0 && f.jumpsLeft > 0) inp.jump = true;

    // Combat actions
    if (Math.abs(dx) < 62 && Math.abs(dy) < 55) {
      const roll = Math.random();
      if (diff !== 'rookie' && target.attackTimer > 0.1 && roll < 0.25) {
        inp.shield = true;
      } else if (!f.onGround && dy > 22) {
        inp.y = 1; inp.attack = true; // Meteor spike!
      } else if ((target.pct || 0) > 80 && f.onGround && roll < 0.45) {
        inp.x = Math.sign(dx) || f.face;
        inp.smash = true;
      } else if (roll < 0.72) {
        inp.attack = true;
      } else {
        inp.x = Math.sign(dx) || f.face;
        inp.special = true;
      }
    } else if (Math.abs(dx) < 260 && Math.abs(dy) < 60 && Math.random() < (diff === 'legend' ? 0.32 : 0.16)) {
      inp.x = 0; inp.y = 0;
      if (Math.sign(dx)) f.face = Math.sign(dx);
      inp.special = true;
    }

    f.aiInput = inp;
    return inp;
  }

  function handleKO(m, f) {
    const b = m.stage.bounds;
    let koDir = null;
    if (f.x < b.left) koDir = { x: b.left + 20, y: clamp(f.y, b.top + 60, b.bottom - 60), ang: 0 };
    else if (f.x > b.right) koDir = { x: b.right - 20, y: clamp(f.y, b.top + 60, b.bottom - 60), ang: Math.PI };
    else if (f.y < b.top) koDir = { x: clamp(f.x, b.left + 60, b.right - 60), y: b.top + 20, ang: Math.PI * 0.5 };
    else if (f.y > b.bottom) koDir = { x: clamp(f.x, b.left + 60, b.right - 60), y: b.bottom - 20, ang: -Math.PI * 0.5 };

    if (!koDir) return;

    const speed = Math.hypot(f.vx, f.vy);
    const wasLastStock = m.mode === 'stock' && f.stocks === 1;
    const starKo = f.pct >= 120 || speed > 880 || wasLastStock;
    const beamLife = starKo ? 1.15 : 0.65;
    const beamPower = starKo ? (wasLastStock ? 2.4 : 1.85) : 1;

    m.koBeams.push({
      x: koDir.x, y: koDir.y, ang: koDir.ang, color: f.color,
      life: beamLife, maxLife: beamLife, power: beamPower, star: starKo
    });
    // Secondary cross-flash for star / finisher KOs
    if (starKo) {
      m.koBeams.push({
        x: koDir.x, y: koDir.y, ang: koDir.ang + Math.PI * 0.5,
        color: '#ffffff', life: beamLife * 0.7, maxLife: beamLife * 0.7,
        power: beamPower * 0.7, star: true
      });
      spawnParticles(m, koDir.x, koDir.y, '#ffffff', 6, 60, 0.7, { kind: 'ring', r: 22, rVar: 14, drag: 0.4, gravity: 0 });
      spawnParticles(m, koDir.x, koDir.y, '#fde047', 48, 560, 0.7);
    }
    spawnParticles(m, koDir.x, koDir.y, f.color, starKo ? 52 : 34, starKo ? 520 : 420, starKo ? 0.7 : 0.55);

    if (wasLastStock) {
      triggerDrama(m, {
        slowMo: 0.85, punch: 0.5, zoom: 0.7, vignette: 0.8, flash: 0.35, shake: 36,
        banner: 'FINISHING BLOW!', bannerTime: 1.6, style: 'finisher'
      });
      addDramaLine(m, 'ELIMINATION!', f.color, 1.5);
      window.GG2DE_AUDIO?.play('finisher');
    } else if (starKo) {
      triggerDrama(m, {
        slowMo: 0.6, punch: 0.38, zoom: 0.5, vignette: 0.55, flash: 0.24, shake: 28,
        banner: 'STAR KO!', bannerTime: 1.25, style: 'starko'
      });
      addDramaLine(m, 'STAR KO!', '#fde047', 1.2);
      window.GG2DE_AUDIO?.play('starKo');
    } else {
      triggerDrama(m, {
        slowMo: 0.28, punch: 0.2, zoom: 0.22, vignette: 0.32, flash: 0.14, shake: 20
      });
      window.GG2DE_AUDIO?.play('ko');
    }

    f.falls += 1;
    if (f.lastHitBy >= 0 && m.time - f.lastHitAt < 6.0 && m.fighters[f.lastHitBy]) {
      m.fighters[f.lastHitBy].kos += 1;
    }

    if (m.mode === 'stock') {
      if (!(f === m.fighters[0] && typeof window !== "undefined" && (window.frameElement?.id === "game-frame" && window.parent.GGGTestCheats?.isGodMode(window)))) {
        f.stocks = Math.max(0, f.stocks - 1);
      }
      if (f.stocks <= 0) {
        f.eliminated = true;
        addPopup(m, `${f.tag} ELIMINATED!`, 0, -40, f.color);
        if (!wasLastStock) {
          triggerDrama(m, {
            slowMo: 0.45, punch: 0.3, zoom: 0.4, vignette: 0.5, flash: 0.2, shake: 24,
            banner: `${f.tag} ELIMINATED!`, bannerTime: 1.4, style: 'elim'
          });
        }
        checkMatchEnd(m);
        return;
      }
      if (f.stocks === 1) {
        triggerDrama(m, {
          punch: 0.15, vignette: 0.35, flash: 0.1,
          banner: `${f.tag} — LAST STOCK!`, bannerTime: 1.3, style: 'warning'
        });
        addDramaLine(m, 'LAST STOCK!', '#fb7185', 1.3);
        window.GG2DE_AUDIO?.play('lastStock');
      }
    }

    // Respawn
    f.pct = m.suddenDeath ? 300 : 0;
    f.vx = 0; f.vy = 0;
    f.hitstun = 0;
    f.dizzyTimer = 0;
    f.shieldHp = 100;
    f.hasUltimate = false;
    f.onLedge = null;
    f.lastHitBy = -1;
    f.respawnTimer = starKo ? 1.15 : 0.85;
    const sp = m.stage.spawns[f.index % m.stage.spawns.length];
    f.x = sp[0];
    f.y = sp[1] - 110;
    f.invuln = 2.0;
  }

  function checkMatchEnd(m) {
    if (m.over || m.mode === 'training') return;
    if (m.mode === 'stock') {
      const aliveTeams = new Set(m.fighters.filter((f) => !f.eliminated).map((f) => f.team));
      if (aliveTeams.size <= 1) {
        m.over = true;
        const alive = m.fighters.filter((f) => !f.eliminated);
        m.winner = alive[0] || m.fighters[0];
        m.bannerText = m.teamBattle ? `TEAM ${m.winner.team + 1} WINS!` : `${m.winner.tag} WINS!`;
        m.bannerTimer = 4.0;
        m.bannerStyle = 'victory';
        triggerDrama(m, {
          slowMo: 0.4, punch: 0.25, zoom: 0.35, vignette: 0.45, flash: 0.2, shake: 18
        });
        window.GG2DE_AUDIO?.play('win');
      }
    }
  }

  function stepFighter(m, f, inp, dt) {
    if (f.eliminated) return;
    if (f.respawnTimer > 0) {
      f.respawnTimer -= dt;
      return;
    }

    f.invuln = Math.max(0, f.invuln - dt);
    f.ledgeCooldown = Math.max(0, f.ledgeCooldown - dt);
    f.dropTimer = Math.max(0, f.dropTimer - dt);
    f.specialCd = Math.max(0, f.specialCd - dt);
    f.healCd = Math.max(0, f.healCd - dt);
    f.counterTimer = Math.max(0, f.counterTimer - dt);
    f.reflectTimer = Math.max(0, f.reflectTimer - dt);
    f.ultTimer = Math.max(0, f.ultTimer - dt);
    f.landTimer = Math.max(0, f.landTimer - dt);

    if (f.dizzyTimer > 0) {
      f.dizzyTimer -= dt;
      f.vx *= Math.pow(0.08, dt);
      f.vy = Math.min(MAX_FALL, f.vy + GRAVITY * dt);
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      resolvePlatforms(m, f, false);
      handleKO(m, f);
      return;
    }

    const jumpPressed = inp.jump && !f.prevJump;
    const attackPressed = inp.attack && !f.prevAttack;
    const specialPressed = inp.special && !f.prevSpecial;
    const smashPressed = inp.smash && !f.prevSmash;
    const shieldPressed = inp.shield && !f.prevShield;
    f.prevJump = !!inp.jump;
    f.prevAttack = !!inp.attack;
    f.prevSpecial = !!inp.special;
    f.prevSmash = !!inp.smash;
    f.prevShield = !!inp.shield;

    if (f.dodgeTimer > 0) {
      f.dodgeTimer -= dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      if (!f.onGround) f.vy = Math.min(MAX_FALL, f.vy + GRAVITY * 0.55 * dt);
      resolvePlatforms(m, f, false);
      handleKO(m, f);
      return;
    }

    // Attack / Dash-special active window
    if (f.attackTimer > 0) {
      f.attackTimer = Math.max(0, f.attackTimer - dt);
      if (f.attackTimer <= 0) {
        f.activeHitbox = null;
        f.specialPose = null;
        f.superArmor = false;
      }
    }

    if (f.dashAttackTimer > 0) {
      f.dashAttackTimer -= dt;
      if (f.dashAttackTimer <= 0) f.superArmor = false;
    }

    // Charging smash release
    if (f.chargeTime > 0) {
      if (inp.smash && f.chargeTime < 0.85) {
        f.chargeTime += dt;
        f.vx *= 0.8;
        return;
      } else {
        releaseSmash(m, f);
      }
    }

    if (f.hitstun > 0) {
      f.hitstun -= dt;
      f.tumbleAngle += dt * 14 * Math.sign(f.vx || 1);
      // Directional Influence (DI)
      f.vx += inp.x * 160 * dt;
      f.vy = Math.min(MAX_FALL, f.vy + GRAVITY * dt);
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      if (m.time % 0.08 < dt) spawnParticles(m, f.x, f.y - 20, 'rgba(226,232,240,0.6)', 1, 20, 0.25);
      resolvePlatforms(m, f, false);
      handleKO(m, f);
      return;
    }

    // Ledge Hang State
    if (f.onLedge) {
      const plat = f.onLedge.plat;
      f.ledgeHangTime = (f.ledgeHangTime || 0) + dt;
      f.x = f.onLedge.side < 0 ? plat.x - 10 : plat.x + plat.w + 10;
      f.y = plat.y + 26;
      f.vx = 0; f.vy = 0;
      f.face = f.onLedge.side < 0 ? 1 : -1;
      // CPUs cannot camp invuln frames on the lip — force a get-up
      if (f.isCpu && f.ledgeHangTime > 0.7 && !jumpPressed && !attackPressed) {
        f.x = f.onLedge.side < 0 ? plat.x + 22 : plat.x + plat.w - 22;
        f.y = plat.y;
        f.onLedge = null;
        f.onGround = true;
        f.ledgeHangTime = 0;
        f.ledgeCooldown = 0.85;
        return;
      }
      if (jumpPressed) {
        f.onLedge = null;
        f.ledgeHangTime = 0;
        f.vy = -f.def.stats.jump;
        f.vx = f.face * 170;
        f.ledgeCooldown = f.isCpu ? 0.75 : 0.35;
        window.GG2DE_AUDIO?.play('jump');
      } else if (attackPressed) {
        f.ledgeHangTime = 0;
        startAttack(m, f, inp, false);
      } else if (inp.y > 0.5) {
        f.onLedge = null;
        f.ledgeHangTime = 0;
        f.ledgeCooldown = f.isCpu ? 0.7 : 0.4;
      } else if (inp.x * f.face > 0.5) {
        f.x = f.onLedge.side < 0 ? plat.x + 22 : plat.x + plat.w - 22;
        f.y = plat.y;
        f.onLedge = null;
        f.ledgeHangTime = 0;
        f.onGround = true;
        if (f.isCpu) f.ledgeCooldown = 0.65;
      }
      return;
    }

    // Status / buff tick
    const rp = f.def.racePassive || {};
    const cp = f.def.classPassive || {};
    f.buffTimer = Math.max(0, f.buffTimer - dt);
    if (f.buffTimer <= 0) { f.buffArmor = 0; f.buffPower = 0; f.buffReflect = false; }
    f.landArmorTimer = Math.max(0, f.landArmorTimer - dt);
    f.fearTimer = Math.max(0, f.fearTimer - dt);
    f.hoverTimer = Math.max(0, f.hoverTimer - dt);
    f.shieldReflectTimer = Math.max(0, f.shieldReflectTimer - dt);
    if (f.poisonTimer > 0) {
      f.poisonTimer = Math.max(0, f.poisonTimer - dt);
      if (Math.floor(f.poisonTimer * 2) !== Math.floor((f.poisonTimer + dt) * 2)) {
        f.pct = Math.min(999, f.pct + (f.poisonDmg || 2));
        spawnParticles(m, f.x, f.y - 28, '#86efac', 3, 60, 0.2);
      }
    }

    // Shielding / Dodge
    if (f.onGround && inp.shield && f.attackTimer <= 0) {
      if (shieldPressed && rp.shieldReflect) {
        f.shieldReflectTimer = rp.shieldReflect;
      }
      f.shielding = true;
      f.shieldHp = Math.max(0, f.shieldHp - 18 * dt);
      f.vx *= 0.8;
      const dodgeInv = 0.22 * (rp.dodgeInvuln || 1);
      if (Math.abs(inp.x) > 0.55) {
        f.shielding = false;
        f.dodgeTimer = 0.22;
        f.invuln = dodgeInv;
        f.vx = Math.sign(inp.x) * 520;
        f.face = -Math.sign(inp.x);
        window.GG2DE_AUDIO?.play('dash');
        return;
      } else if (inp.y > 0.55) {
        f.shielding = false;
        f.dodgeTimer = 0.2;
        f.invuln = dodgeInv;
        return;
      }
      if (f.shieldHp <= 0) {
        f.shielding = false;
        f.dizzyTimer = 2.6;
        f.vy = -520;
        window.GG2DE_AUDIO?.play('shieldbreak');
      }
      return;
    } else {
      f.shielding = false;
      const regen = 16 * (rp.shieldRegen || 1);
      f.shieldHp = Math.min(100, f.shieldHp + regen * dt);
    }

    // Air Dodge
    if (!f.onGround && shieldPressed && !f.airDodgeUsed && f.attackTimer <= 0) {
      f.airDodgeUsed = true;
      f.dodgeTimer = 0.24;
      f.invuln = 0.22 * (rp.dodgeInvuln || 1);
      f.vx = inp.x * 360;
      f.vy = inp.y * 280 - 60;
      window.GG2DE_AUDIO?.play('dash');
      spawnParticles(m, f.x, f.y - 20, '#e2e8f0', 6, 120, 0.22);
      return;
    }

    // Specials & Attacks
    if (specialPressed) {
      startSpecial(m, f, inp);
    } else if (attackPressed || smashPressed) {
      startAttack(m, f, inp, smashPressed);
    }

    // Horizontal Movement (race air accel + fear slow)
    const st = f.def.stats;
    if (f.dashAttackTimer <= 0) {
      const fearSlow = f.fearTimer > 0 ? 0.55 : 1;
      const airMult = rp.airAccel || 1;
      const targetVx = inp.x * (f.onGround ? st.speed : st.airSpeed * airMult) * fearSlow;
      const accel = (f.onGround ? 2400 : 1450 * airMult) * fearSlow;
      const diff = targetVx - f.vx;
      const step = clamp(diff, -accel * dt, accel * dt);
      if (f.onGround && f.attackTimer > 0) {
        f.vx *= Math.pow(0.05, dt);
      } else {
        f.vx += step;
      }
      if (f.onGround && Math.abs(inp.x) > 0.2 && f.attackTimer <= 0) {
        f.face = Math.sign(inp.x);
      }
    }

    // Crouch / Drop through semi-solid platform
    f.crouching = f.onGround && inp.y > 0.55;
    if (f.crouching && f.standingPlat && !f.standingPlat.solid) {
      f.dropTimer = 0.22;
      f.onGround = false;
      f.standingPlat = null;
      f.y += 4;
    }

    // Jumping & Double Jump (+ Human thruster boost)
    if (jumpPressed) {
      if (f.onGround) {
        f.vy = -st.jump;
        f.onGround = false;
        f.jumpsLeft = 1;
        window.GG2DE_AUDIO?.play('jump');
        spawnParticles(m, f.x, f.y, '#cbd5e1', 5, 90, 0.22);
      } else if (f.jumpsLeft > 0) {
        f.vy = -st.jump * 0.94 - (rp.doubleJumpBoost || 0);
        f.vx += inp.x * (rp.doubleJumpBoost ? 80 : 0);
        f.jumpsLeft -= 1;
        if (rp.spiritHover) f.hoverTimer = Math.max(f.hoverTimer, 0.35);
        window.GG2DE_AUDIO?.play('doublejump');
        spawnParticles(m, f.x, f.y, f.def.palette.glow, 8, 120, 0.25);
      }
    }

    // Variable jump height (short hop!)
    if (!inp.jump && f.vy < -220 && f.dashAttackTimer <= 0 && !f.upBUsed) {
      f.vy += GRAVITY * 1.4 * dt;
    }

    // Gravity + Fast-Fall (+ Elf spirit hover / Witch hover)
    const fastFall = !f.onGround && inp.y > 0.6 && f.vy > 0;
    let grav = GRAVITY * (fastFall ? FAST_FALL_MULT : 1);
    if (f.hoverTimer > 0 && f.vy > 0 && !fastFall) {
      grav *= rp.hoverFall != null ? rp.hoverFall : 0.35;
    }
    f.vy = Math.min(MAX_FALL * (fastFall ? 1.2 : 1), f.vy + grav * dt);

    const prevY = f.y;
    f.x += f.vx * dt;
    f.y += f.vy * dt;

    resolvePlatforms(m, f, inp.y > 0.5, prevY);

    // Forge lava hazard check
    if (m.stage.lavaY !== undefined && f.y >= m.stage.lavaY) {
      applyHit(m, null, f, { dmg: 14, kb: 440, kbg: 1.05, angle: 82, dir: 1, smash: true }, f.x, m.stage.lavaY);
    }

    handleKO(m, f);
  }

  function resolvePlatforms(m, f, holdingDown, prevY) {
    const pyBefore = prevY !== undefined ? prevY : f.y;
    f.onGround = false;
    f.standingPlat = null;

    for (const p of m.platforms) {
      const withinX = f.x >= p.x - 8 && f.x <= p.x + p.w + 8;
      if (!p.solid && (f.dropTimer > 0 || holdingDown)) continue;

      if (withinX && f.vy >= 0 && pyBefore <= p.y + 8 && f.y >= p.y) {
        if (f.vy > 245) f.landTimer = 0.15;
        // Slam special impact
        if (f.slamPending) {
          const sl = f.slamPending;
          f.slamPending = null;
          f.attackDur = 0.28;
          f.attackTimer = 0.28;
          f.hitTargets.clear();
          f.activeHitbox = { ox: 0, oy: -12, r: sl.r || 95, dmg: sl.dmg, kb: sl.kb, kbg: sl.kbg || 1.1, angle: 70, smash: true };
          window.GG2DE_AUDIO?.play('smash');
          spawnParticles(m, f.x, f.y, f.def.palette.glow, 24, 320, 0.4);
          m.shake = Math.max(m.shake, 10);
        }
        if (f.def.race === 'dwarf' && f.def.racePassive?.landArmor) {
          f.landArmorTimer = Math.max(f.landArmorTimer, f.def.racePassive.landArmor);
        }
        f.y = p.y;
        f.vy = 0;
        f.onGround = true;
        f.standingPlat = p;
        f.jumpsLeft = 2;
        f.upBUsed = false;
        f.airDodgeUsed = false;
        break;
      }

      // Ledge grab detection
      if (p.ledges && f.ledgeCooldown <= 0 && !holdingDown && !f.onGround && f.vy > -60 && f.hitstun <= 0) {
        // CPUs only grab when truly recovering from below the deck — not for edge-guard invuln
        const cpuNeedsLedge = !f.isCpu || f.y > p.y + 8 || Math.abs(f.vx) > 180;
        if (cpuNeedsLedge && Math.abs(f.x - p.x) < 22 && Math.abs(f.y - (p.y + 18)) < 26) {
          f.onLedge = { plat: p, side: -1 };
          f.ledgeHangTime = 0;
          f.jumpsLeft = 1;
          f.upBUsed = false;
          f.airDodgeUsed = false;
          f.invuln = Math.max(f.invuln, f.isCpu ? 0.35 : 0.85);
          window.GG2DE_AUDIO?.play('ledge');
          return;
        }
        if (cpuNeedsLedge && Math.abs(f.x - (p.x + p.w)) < 22 && Math.abs(f.y - (p.y + 18)) < 26) {
          f.onLedge = { plat: p, side: 1 };
          f.ledgeHangTime = 0;
          f.jumpsLeft = 1;
          f.upBUsed = false;
          f.airDodgeUsed = false;
          f.invuln = Math.max(f.invuln, f.isCpu ? 0.35 : 0.85);
          window.GG2DE_AUDIO?.play('ledge');
          return;
        }
      }
    }
  }

  function stepMatch(m, inputsByPlayer, dt) {
    if (m.over) {
      m.bannerTimer = Math.max(0, m.bannerTimer - dt);
      m.vignette = Math.max(0, (m.vignette || 0) - dt * 0.4);
      m.camPunch = Math.max(0, (m.camPunch || 0) - dt);
      m.camZoomBoost = Math.max(0, (m.camZoomBoost || 0) - dt * 0.7);
      decayDramaLines(m, dt);
      return;
    }

    if (m.hitStop > 0) {
      m.hitStop = Math.max(0, m.hitStop - dt);
      m.shake = Math.max(0, m.shake - dt * 40);
      m.camPunch = Math.max(0, (m.camPunch || 0) - dt);
      return;
    }

    // Real-time presentation clocks; simDt slows gameplay during drama
    let simDt = dt;
    if (m.slowMo > 0) {
      m.slowMo = Math.max(0, m.slowMo - dt);
      simDt = dt * 0.26;
    }
    m.camPunch = Math.max(0, (m.camPunch || 0) - dt);
    m.camZoomBoost = Math.max(0, (m.camZoomBoost || 0) - dt * 0.85);
    m.vignette = Math.max(0, (m.vignette || 0) - dt * 0.55);
    decayDramaLines(m, dt);

    m.time += simDt;
    m.shake = Math.max(0, m.shake - dt * 32);
    m.platforms = window.GG2DE_STAGES.getPlatformsAt(m.stage, m.time);

    if (m.countdown > 0) {
      m.countdown -= dt;
      const n = Math.ceil(m.countdown);
      if (n !== m.lastCountNum && n >= 1 && n <= 3) {
        m.lastCountNum = n;
        m.bannerText = String(n);
        m.bannerStyle = 'countdown';
        m.bannerTimer = 0.95;
        triggerDrama(m, { punch: 0.08, flash: 0.06, shake: 6 });
        window.GG2DE_AUDIO?.play('tick');
      }
      if (m.countdown <= 0) {
        m.bannerText = 'MASH!';
        m.bannerTimer = 1.05;
        m.bannerStyle = 'mash';
        triggerDrama(m, { punch: 0.22, zoom: 0.2, flash: 0.14, shake: 14, vignette: 0.2 });
        window.GG2DE_AUDIO?.play('go');
      }
      updateCamera(m, dt);
      return;
    }

    if (m.bannerTimer > 0) {
      m.bannerTimer = Math.max(0, m.bannerTimer - dt);
      if (m.bannerTimer <= 0) m.bannerStyle = 'normal';
    }

    // Timed mode clock & Sudden Death
    if (m.mode === 'timed' && !m.suddenDeath) {
      m.matchTimeLeft -= dt;
      if (m.matchTimeLeft <= 0) {
        m.matchTimeLeft = 0;
        const scores = new Map();
        for (const fighter of m.fighters) {
          scores.set(fighter.team, (scores.get(fighter.team) || 0) + fighter.kos - fighter.falls);
        }
        const ranked = [...scores].sort((a, b) => b[1] - a[1]);
        const tied = ranked.filter(([, score]) => score === ranked[0][1]).map(([team]) => team);
        if (tied.length > 1) {
          m.suddenDeath = true;
          m.bannerText = 'SUDDEN DEATH! 300%';
          m.bannerTimer = 2.4;
          m.bannerStyle = 'finisher';
          triggerDrama(m, {
            slowMo: 0.5, punch: 0.35, zoom: 0.4, vignette: 0.7, flash: 0.25, shake: 22
          });
          window.GG2DE_AUDIO?.play('ultimate');
          window.GG2DE_AUDIO?.play('announce');
          for (const f of m.fighters) {
            if (tied.includes(f.team)) {
              f.pct = 300;
              f.stocks = 1;
              const sp = m.stage.spawns[f.index % m.stage.spawns.length];
              f.x = sp[0]; f.y = sp[1]; f.vx = 0; f.vy = 0;
            } else {
              f.eliminated = true;
            }
          }
          m.mode = 'stock';
        } else {
          m.over = true;
          m.winner = m.fighters.find(fighter => fighter.team === ranked[0][0]);
          m.bannerText = m.teamBattle ? `TEAM ${m.winner.team + 1} WINS!` : `${m.winner.tag} WINS!`;
          m.bannerTimer = 4.0;
          m.bannerStyle = 'victory';
          triggerDrama(m, { punch: 0.25, zoom: 0.3, vignette: 0.4, flash: 0.18, shake: 16 });
          window.GG2DE_AUDIO?.play('win');
        }
      }
    }

    // From here, simulation runs on slow-mo time while presentation used real dt above
    dt = simDt;

    // Step Fighters
    for (const f of m.fighters) {
      const inp = f.isCpu ? updateAI(m, f, dt) : (inputsByPlayer[f.playerNum] || { x: 0, y: 0 });
      stepFighter(m, f, inp, dt);
    }

    // Active Melee Hitboxes vs Fighters / Ley Core / Crates
    for (const f of m.fighters) {
      if (!f.activeHitbox || f.eliminated || f.respawnTimer > 0) continue;
      const hb = f.activeHitbox;
      const hx = f.x + hb.ox;
      const hy = f.y + hb.oy;

      for (const t of m.fighters) {
        if (t.index === f.index || t.team === f.team || f.hitTargets.has(t.index)) continue;
        if (t.eliminated || t.respawnTimer > 0) continue;
        if (Math.hypot(t.x - hx, (t.y - FIGHTER_HURT_OFFSET) - hy) <= hb.r + FIGHTER_HURT_RADIUS) {
          f.hitTargets.add(t.index);
          applyHit(m, f, t, hb, hx, hy);
        }
      }

      if (m.leyCore && Math.hypot(m.leyCore.x - hx, m.leyCore.y - hy) <= hb.r + 22) {
        damageLeyCore(m, f, hb.dmg);
      }

      for (let i = m.items.length - 1; i >= 0; i--) {
        const it = m.items[i];
        if (it.kind === 'crate' && Math.hypot(it.x - hx, (it.y - 16) - hy) <= hb.r + 20) {
          breakCrate(m, i);
        }
      }
    }

    // Step Projectiles
    for (let i = m.projectiles.length - 1; i >= 0; i--) {
      const p = m.projectiles[i];
      p.life -= dt;
      if (p.gravity) p.vy += p.gravity * dt;

      if (p.homing) {
        const tgt = m.fighters.find((x) => x.team !== p.team && !x.eliminated && x.respawnTimer <= 0);
        if (tgt) {
          const ang = Math.atan2((tgt.y - 24) - p.y, tgt.x - p.x);
          p.vx += Math.cos(ang) * 480 * dt;
          p.vy += Math.sin(ang) * 480 * dt;
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      let hit = false;
      for (const t of m.fighters) {
        if (t.team === p.team || t.eliminated || t.respawnTimer > 0) continue;
        if (Math.hypot(t.x - p.x, (t.y - FIGHTER_HURT_OFFSET) - p.y) <= p.r + FIGHTER_HURT_RADIUS) {
          if (t.reflectTimer > 0 || t.buffReflect) {
            p.team = t.team;
            p.owner = t.index;
            p.vx = -p.vx * 1.3;
            p.vy = -p.vy * 1.3;
            p.dmg *= 1.35;
            window.GG2DE_AUDIO?.play('counter');
            addPopup(m, 'REFLECT!', t.x, t.y - 60, '#38bdf8');
          } else {
            const owner = m.fighters[p.owner] || null;
            applyHit(m, owner, t, {
              dmg: p.dmg, kb: p.kb, kbg: p.kbg, angle: p.angle,
              dir: Math.sign(p.vx) || 1, smash: p.smash,
              poison: p.poison, poisonTicks: p.poisonTicks
            }, p.x, p.y);
            if (p.pierce > 0) {
              p.pierce -= 1;
              p.dmg *= 0.85;
            } else {
              hit = true;
            }
          }
          break;
        }
      }

      // Bounce off solid stage decks
      if (!hit && p.bounce > 0) {
        for (const plat of m.platforms) {
          if (!plat.solid) continue;
          if (p.x >= plat.x && p.x <= plat.x + plat.w && p.y >= plat.y - 8 && p.y <= plat.y + plat.h + 8) {
            p.vy = -Math.abs(p.vy || 220);
            p.vx *= -1;
            p.bounce -= 1;
            break;
          }
        }
      }

      // Hex walls block / reflect projectiles
      for (let wi = m.walls.length - 1; wi >= 0; wi--) {
        const w = m.walls[wi];
        if (p.x > w.x - w.w && p.x < w.x + w.w && p.y > w.y - w.h * 0.5 && p.y < w.y + w.h * 0.5) {
          if (p.team !== w.team) {
            p.team = w.team;
            p.owner = w.owner;
            p.vx = -p.vx * 1.25;
            p.vy = -p.vy * 1.1;
            w.hp -= p.dmg;
          }
        }
      }

      if (!hit && m.leyCore && Math.hypot(m.leyCore.x - p.x, m.leyCore.y - p.y) <= p.r + 22) {
        damageLeyCore(m, m.fighters[p.owner], p.dmg);
        hit = true;
      }

      if (hit || p.life <= 0) {
        if (p.explode) spawnParticles(m, p.x, p.y, p.color, 14, 240, 0.35);
        m.projectiles.splice(i, 1);
      }
    }

    // Step Engineer Turrets
    for (let i = m.turrets.length - 1; i >= 0; i--) {
      const tr = m.turrets[i];
      tr.life -= dt;
      tr.cd -= dt;
      if (tr.cd <= 0) {
        const tgt = m.fighters.find((x) => x.team !== tr.team && !x.eliminated && x.respawnTimer <= 0 && Math.hypot(x.x - tr.x, x.y - tr.y) < 340);
        if (tgt) {
          tr.face = tgt.x >= tr.x ? 1 : -1;
          tr.cd = 1.05;
          m.projectiles.push({
            owner: tr.owner, team: tr.team, kind: 'pulse',
            x: tr.x + tr.face * 16, y: tr.y - 10,
            vx: tr.face * 620, vy: 0, r: 6,
            dmg: 4.5, kb: 140, kbg: 0.65, angle: 35, life: 0.8, color: tr.color
          });
          window.GG2DE_AUDIO?.play('proj');
        }
      }
      if (tr.life <= 0) m.turrets.splice(i, 1);
    }

    // Step traps (totems / spore blooms)
    for (let i = m.traps.length - 1; i >= 0; i--) {
      const tr = m.traps[i];
      tr.life -= dt;
      tr.cd -= dt;
      if (tr.cd <= 0) {
        tr.cd = 0.55;
        for (const t of m.fighters) {
          if (t.eliminated || t.respawnTimer > 0) continue;
          if (Math.hypot(t.x - tr.x, t.y - tr.y) > tr.r) continue;
          if (t.team !== tr.team) {
            const owner = m.fighters[tr.owner];
            applyHit(m, owner, t, {
              dmg: tr.dmg, kb: tr.kb, kbg: tr.kbg, angle: 55,
              poison: tr.poison, poisonTicks: tr.poison ? 3 : 0
            }, tr.x, tr.y - 20);
          } else if (tr.healAura) {
            t.pct = Math.max(0, t.pct - tr.healAura);
          }
        }
      }
      if (tr.life <= 0) m.traps.splice(i, 1);
    }

    // Step hex walls
    for (let i = m.walls.length - 1; i >= 0; i--) {
      const w = m.walls[i];
      w.life -= dt;
      for (const t of m.fighters) {
        if (t.team === w.team || t.eliminated || t.respawnTimer > 0) continue;
        if (Math.abs(t.x - w.x) < w.w + 14 && Math.abs((t.y - 24) - w.y) < w.h * 0.5) {
          const owner = m.fighters[w.owner];
          applyHit(m, owner, t, { dmg: w.dmg, kb: w.kb, kbg: w.kbg, angle: 40, dir: w.face, smash: true }, w.x, w.y);
          w.hp -= 8;
          t.x += w.face * 18;
        }
      }
      if (w.life <= 0 || w.hp <= 0) {
        spawnParticles(m, w.x, w.y, w.color, 12, 180, 0.3);
        m.walls.splice(i, 1);
      }
    }

    // Step orbiting spirits
    for (let i = m.orbits.length - 1; i >= 0; i--) {
      const o = m.orbits[i];
      const owner = m.fighters[o.owner];
      o.life -= dt;
      if (!owner || owner.eliminated) { m.orbits.splice(i, 1); continue; }
      o.angle += 3.4 * dt;
      o.x = owner.x + Math.cos(o.angle) * o.radius;
      o.y = owner.y - 24 + Math.sin(o.angle) * o.radius * 0.65;
      for (const t of m.fighters) {
        if (t.team === o.team || t.eliminated || t.respawnTimer > 0) continue;
        const key = String(t.index);
        if ((o.hitCd[key] || 0) > 0) { o.hitCd[key] -= dt; continue; }
        if (Math.hypot(t.x - o.x, (t.y - 24) - o.y) < o.r + FIGHTER_HURT_RADIUS) {
          o.hitCd[key] = 0.45;
          applyHit(m, owner, t, { dmg: o.dmg, kb: o.kb, kbg: o.kbg, angle: 50, smash: false }, o.x, o.y);
        }
      }
      if (o.life <= 0) m.orbits.splice(i, 1);
    }

    // Step puddles (heal / fire trail)
    for (let i = m.puddles.length - 1; i >= 0; i--) {
      const pud = m.puddles[i];
      pud.life -= dt;
      pud.tick = (pud.tick || 0) - dt;
      for (const t of m.fighters) {
        if (t.eliminated || t.respawnTimer > 0) continue;
        if (Math.hypot(t.x - pud.x, t.y - pud.y) > pud.r) continue;
        if (pud.heal && t.team === pud.team) {
          t.pct = Math.max(0, t.pct - pud.heal * dt * 0.35);
        }
        if (pud.hurt && t.team !== pud.team && pud.tick <= 0) {
          pud.tick = 0.35;
          applyHit(m, m.fighters[pud.owner], t, { dmg: pud.dmg, kb: pud.kb, kbg: pud.kbg, angle: 60 }, pud.x, pud.y);
        }
      }
      if (pud.life <= 0) m.puddles.splice(i, 1);
    }

    // Items & Ley Core spawning
    if (m.itemsEnabled && m.mode !== 'training') {
      m.leyCoreTimer -= dt;
      if (!m.leyCore && m.leyCoreTimer <= 0) {
        m.leyCoreTimer = 24;
        m.leyCore = { x: -340, y: -70, vx: 110, hp: 28, hitCd: 0 };
        addPopup(m, 'LEY CORE APPEARED!', 0, -140, '#fde047');
      }

      m.itemTimer -= dt;
      if (m.itemTimer <= 0 && m.items.length < 4) {
        m.itemTimer = 8 + Math.random() * 5;
        const kind = Math.random() < 0.28
          ? 'crate'
          : (window.GG2DE_ITEMS?.pick() || 'forge_ale');
        m.items.push({ kind, x: (Math.random() - 0.5) * 360, y: -180, vy: 0 });
      }
    }

    if (m.leyCore) {
      const o = m.leyCore;
      o.hitCd = Math.max(0, o.hitCd - dt);
      o.x += o.vx * dt;
      o.y = -65 + Math.sin(m.time * 2.4) * 42;
      if (o.x > 340 || o.x < -340) o.vx = -o.vx;
    }

    // Step Items
    for (let i = m.items.length - 1; i >= 0; i--) {
      const it = m.items[i];
      it.vy = Math.min(500, it.vy + 900 * dt);
      const py = it.y;
      it.y += it.vy * dt;
      for (const p of m.platforms) {
        if (it.x >= p.x && it.x <= p.x + p.w && it.vy >= 0 && py <= p.y + 6 && it.y >= p.y) {
          it.y = p.y;
          it.vy = 0;
          break;
        }
      }
      if (it.kind !== 'crate') {
        for (const f of m.fighters) {
          if (f.eliminated || f.respawnTimer > 0) continue;
          if (Math.hypot(f.x - it.x, (f.y - 20) - it.y) < 30) {
            // Legacy aliases
            const id = it.kind === 'ale' ? 'forge_ale' : it.kind === 'bomb' ? 'sparkite_bomb' : it.kind === 'surge' ? 'ley_surge' : it.kind;
            applyItemPickup(m, f, id);
            m.items.splice(i, 1);
            break;
          }
        }
      }
      if (it && it.y > m.stage.bounds.bottom) m.items.splice(i, 1);
    }

    // Held item timers
    for (const f of m.fighters) {
      if (f.heldTimer > 0) {
        f.heldTimer -= dt;
        f.heldCd = Math.max(0, f.heldCd - dt);
        if (f.heldTimer <= 0) {
          f.heldItem = null;
          addPopup(m, 'ITEM GONE', f.x, f.y - 50, '#94a3b8');
        }
      }
    }

    // Step companions (Assist-style)
    for (let i = m.companions.length - 1; i >= 0; i--) {
      const c = m.companions[i];
      c.life -= dt;
      c.cd = Math.max(0, c.cd - dt);
      const owner = m.fighters[c.owner];
      if (!owner || owner.eliminated || c.life <= 0) {
        spawnParticles(m, c.x, c.y - 20, c.color, 12, 180, 0.3);
        m.companions.splice(i, 1);
        continue;
      }
      let target = null;
      let best = Infinity;
      for (const t of m.fighters) {
        if (t.team === c.team || t.eliminated || t.respawnTimer > 0) continue;
        const d = Math.hypot(t.x - c.x, t.y - c.y);
        if (d < best) { best = d; target = t; }
      }
      if (target) {
        const dx = target.x - c.x;
        const dy = (target.y - (c.fly ? 40 : 0)) - c.y;
        const dist = Math.hypot(dx, dy) || 1;
        c.vx = (dx / dist) * c.speed;
        c.vy = (dy / dist) * c.speed * (c.fly ? 1 : 0.35);
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        if (!c.fly) {
          // Simple ground stick
          for (const p of m.platforms) {
            if (c.x >= p.x && c.x <= p.x + p.w && c.y >= p.y - 6 && c.y <= p.y + 12 && c.vy >= 0) {
              c.y = p.y; c.vy = 0; break;
            }
          }
        }
        if (c.cd <= 0 && dist < (c.range || 40) + 10) {
          c.cd = c.attackCd || 0.7;
          if (c.breath) {
            pushProj(m, owner, {
              kind: 'fireball', x: c.x, y: c.y - 10,
              vx: Math.sign(dx) * 420, vy: -20, r: 12,
              dmg: c.dmg, kb: c.kb, kbg: c.kbg, explode: true, life: 1.1, color: c.color
            });
          } else {
            applyHit(m, owner, target, {
              dmg: c.dmg, kb: c.kb, kbg: c.kbg, angle: 40,
              healOnHit: c.healOnHit || 0, fear: c.fear || 0, smash: false
            }, c.x, c.y - 10);
          }
          window.GG2DE_AUDIO?.play('hit');
        }
      } else {
        // Orbit near owner
        c.x += ((owner.x - owner.face * 50) - c.x) * Math.min(1, 4 * dt);
        c.y += ((owner.y - (c.fly ? 50 : 0)) - c.y) * Math.min(1, 4 * dt);
      }
    }

    // Step Particles / Popups / KO Beams
    for (let i = m.particles.length - 1; i >= 0; i--) {
      const p = m.particles[i];
      p.life -= dt;
      const drag = Math.exp(-(p.drag || 0.15) * dt * 60);
      p.vx *= drag;
      p.vy *= drag;
      p.vy += (p.gravity != null ? p.gravity : 180) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot = (p.rot || 0) + (p.spin || 0) * dt;
      if (p.kind === 'ring') p.r += 28 * dt;
      if (p.life <= 0) m.particles.splice(i, 1);
    }
    for (let i = m.popups.length - 1; i >= 0; i--) {
      m.popups[i].life -= dt;
      m.popups[i].y -= 36 * dt;
      if (m.popups[i].life <= 0) m.popups.splice(i, 1);
    }
    for (let i = m.koBeams.length - 1; i >= 0; i--) {
      m.koBeams[i].life -= dt;
      if (m.koBeams[i].life <= 0) m.koBeams.splice(i, 1);
    }
    m.flash = Math.max(0, (m.flash || 0) - dt);

    // Footstep / dash dust
    for (const f of m.fighters) {
      if (f.eliminated || f.respawnTimer > 0) continue;
      if (f.onGround && Math.abs(f.vx) > 160 && m.time % 0.09 < dt) {
        spawnParticles(m, f.x - f.face * 8, f.y - 2, 'rgba(226,232,240,0.55)', 2, 60, 0.25, {
          kind: 'dot', angle: Math.PI / 2, spread: 0.8, lift: -20, gravity: 40
        });
      }
      if (f.landTimer > 0.12 && m.time % 0.05 < dt) {
        spawnParticles(m, f.x, f.y, 'rgba(148,163,184,0.7)', 4, 120, 0.3, {
          kind: 'dot', angle: -Math.PI / 2, spread: 1.6, lift: 30
        });
      }
      if (f.dashAttackTimer > 0 && m.time % 0.04 < dt) {
        spawnParticles(m, f.x - f.face * 12, f.y - 22, f.def.palette.glow, 2, 40, 0.2, {
          kind: 'streak', angle: Math.atan2(0, -f.face), spread: 0.3, gravity: 0, drag: 0.4
        });
      }
    }

    updateCamera(m, dt);
  }

  function decayDramaLines(m, dt) {
    if (!m.dramaLines || !m.dramaLines.length) return;
    for (let i = m.dramaLines.length - 1; i >= 0; i--) {
      m.dramaLines[i].life -= dt;
      m.dramaLines[i].y -= 28 * dt;
      if (m.dramaLines[i].life <= 0) m.dramaLines.splice(i, 1);
    }
  }

  function damageLeyCore(m, attacker, dmg) {
    if (!m.leyCore || m.leyCore.hitCd > 0) return;
    m.leyCore.hitCd = 0.12;
    m.leyCore.hp -= dmg;
    spawnParticles(m, m.leyCore.x, m.leyCore.y, '#fde047', 10, 220, 0.3);
    m.flash = Math.max(m.flash || 0, 0.06);
    if (m.leyCore.hp <= 0 && attacker) {
      attacker.hasUltimate = true;
      triggerDrama(m, {
        slowMo: 0.4, punch: 0.32, zoom: 0.45, vignette: 0.5, flash: 0.22, shake: 20,
        banner: 'LEY CORE CLAIMED!', bannerTime: 1.35, style: 'ultimate'
      });
      addDramaLine(m, 'ULTIMATE READY!', '#a855f7', 1.4);
      window.GG2DE_AUDIO?.play('orb');
      window.GG2DE_AUDIO?.play('announce');
      addPopup(m, 'ULTIMATE READY! (PRESS SPECIAL)', attacker.x, attacker.y - 74, '#fde047');
      spawnParticles(m, m.leyCore.x, m.leyCore.y, '#a855f7', 40, 420, 0.65);
      spawnParticles(m, m.leyCore.x, m.leyCore.y, '#ffffff', 5, 50, 0.6, { kind: 'ring', r: 16, rVar: 12, drag: 0.5, gravity: 0 });
      m.leyCore = null;
    }
  }

  function breakCrate(m, idx) {
    const c = m.items[idx];
    m.items.splice(idx, 1);
    window.GG2DE_AUDIO?.play('hit');
    spawnParticles(m, c.x, c.y - 16, '#d97706', 14, 220, 0.35);
    const drop = window.GG2DE_ITEMS?.pick() || 'forge_ale';
    m.items.push({ kind: drop, x: c.x, y: c.y - 16, vy: -180 });
  }

  function updateCamera(m, dt) {
    const active = m.fighters.filter((f) => !f.eliminated && f.respawnTimer <= 0);
    if (!active.length) return;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const f of active) {
      minX = Math.min(minX, f.x);
      maxX = Math.max(maxX, f.x);
      minY = Math.min(minY, f.y - 30);
      maxY = Math.max(maxY, f.y - 30);
    }
    const tx = clamp((minX + maxX) * 0.5, -240, 240);
    const ty = clamp((minY + maxY) * 0.5 - 10, -140, 80);
    const span = Math.max(maxX - minX + 260, (maxY - minY + 200) * 1.78, 520);
    let ts = clamp(960 / span, 0.74, 1.32);

    // Camera punch / zoom boost for cinematic moments
    const punch = m.camPunch || 0;
    const zoomBoost = m.camZoomBoost || 0;
    if (punch > 0) {
      const kick = Math.sin(punch * Math.PI * 6) * punch * 14;
      m.cam.x += kick * 0.35;
      m.cam.y += kick * 0.2;
    }
    if (zoomBoost > 0) {
      ts = clamp(ts + zoomBoost * 0.55, 0.74, 1.85);
    }

    const k = 1 - Math.exp(-(punch > 0 ? 12 : 6) * dt);
    m.cam.x += (tx - m.cam.x) * k;
    m.cam.y += (ty - m.cam.y) * k;
    m.cam.scale += (ts - m.cam.scale) * k;
  }

  window.GG2DE_ENGINE = {
    createMatch,
    stepMatch,
    TEAM_COLORS,
    FIGHTER_HURT_RADIUS,
    FIGHTER_HURT_OFFSET
  };
})();
