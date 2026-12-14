(function () {
  'use strict';

  function isObj(v) { try { return v !== null && typeof v === 'object'; } catch (_) { return false; } }
  function isFn(v) { try { return typeof v === 'function'; } catch (_) { return false; } }
  function isNum(v) { try { return typeof v === 'number' && isFinite(v); } catch (_) { return false; } }
  function num(v, dflt) {
    try {
      var n = Number(v);
      if (!isFinite(n)) return dflt;
      return n;
    } catch (_) { return dflt; }
  }
  function clamp(v, lo, hi) {
    try {
      v = num(v, lo); lo = num(lo, 0); hi = num(hi, 1);
      if (v < lo) return lo;
      if (v > hi) return hi;
      return v;
    } catch (_) { return 0; }
  }
  function now() { try { return Date.now(); } catch (_) { return 0; } }
  function $(id) {
    try {
      if (typeof document === 'undefined' || !document) return null;
      return document.getElementById(id);
    } catch (_) { return null; }
  }
  function getGame() {
    try {
      if (typeof window === 'undefined' || !window) return null;
      var g = window.GraveGainGame;
      return isObj(g) ? g : null;
    } catch (_) { return null; }
  }
  function getPlayer(g) {
    try {
      if (!isObj(g)) g = getGame();
      if (!isObj(g)) return null;
      return isObj(g.player) ? g.player : null;
    } catch (_) { return null; }
  }

  var CFG = {
    STREAK_WINDOW_MS: 6000,      // max gap between kills to keep the chain
    BANK_KEY: 'KeyT',            // manual bank hotkey (KeyT). Also potion/floor auto-bank.
    STREAK_CAP: 40,              // hard cap; hitting it force-banks (jackpot)
    BASE_BONUS_GOLD: 2,         // pending gold per kill at streak 1
    GOLD_PER_STREAK: 0.65,       // extra pending gold per streak level
    XP_PER_STREAK: 1.5,          // pending xp per streak level
    FORFEIT_ON_HIT: 0.5,         // fraction of pending bonus lost when hit (rest auto-banks small consolation)
    CONSOLATION_ON_HIT: 0.25,    // fraction still paid out when broken by damage
    POLL_MS: 400,                // state poll cadence
    TOAST_MS: 5200,
    STORE_KEY: 'gg3da_mech_stats_v1',
    SESSION_TOAST_KEY: 'gg3da_mech_toasted'
  };

  function tierOf(streak) {
    try {
      streak = Math.floor(num(streak, 0));
      if (streak >= 30) return { name: 'MYTHIC', mult: 4.0, color: '#ff4d6d' };
      if (streak >= 20) return { name: 'RUTHLESS', mult: 3.0, color: '#ffa726' };
      if (streak >= 10) return { name: 'FRENZY', mult: 2.0, color: '#ffd54f' };
      if (streak >= 5) return { name: 'HEATING', mult: 1.5, color: '#aed581' };
      if (streak >= 2) return { name: 'WARM', mult: 1.2, color: '#80deea' };
      return { name: 'EMBER', mult: 1.0, color: '#b0bec5' };
    } catch (_) { return { name: 'EMBER', mult: 1.0, color: '#b0bec5' }; }
  }

  function blankStats() {
    return {
      version: 1,
      runsStarted: 0,
      runsCompleted: 0,
      careerKills: 0,
      careerBonusGold: 0,
      careerBonusXp: 0,
      careerBanks: 0,
      careerForfeits: 0,
      bestStreak: 0,
      bestBank: 0,
      deepestFloor: 0,
      bossesWithStreak: 0,
      unlocked: {}
    };
  }
  function loadStats() {
    try {
      var s = blankStats();
      if (typeof localStorage === 'undefined') return s;
      var raw = null;
      try { raw = localStorage.getItem(CFG.STORE_KEY); } catch (_) { return s; }
      if (!raw) return s;
      var p = null;
      try { p = JSON.parse(raw); } catch (_) { return s; }
      if (!isObj(p)) return s;
      var out = blankStats();
      var keys = ['runsStarted', 'runsCompleted', 'careerKills', 'careerBonusGold',
        'careerBonusXp', 'careerBanks', 'careerForfeits', 'bestStreak', 'bestBank',
        'deepestFloor', 'bossesWithStreak'];
      for (var i = 0; i < keys.length; i++) {
        try { out[keys[i]] = Math.max(0, Math.floor(num(p[keys[i]], 0))); } catch (_) {}
      }
      try { out.unlocked = isObj(p.unlocked) ? p.unlocked : {}; } catch (_) { out.unlocked = {}; }
      return out;
    } catch (_) { return blankStats(); }
  }
  var STATS = loadStats();
  function saveStats() {
    try {
      if (typeof localStorage === 'undefined') return;
      try { localStorage.setItem(CFG.STORE_KEY, JSON.stringify(STATS)); } catch (_) {}
    } catch (_) {}
  }

  var ACH = [
    { id: 'first-streak', name: 'First Streak', desc: 'Bank your first streak bonus in a run.',
      check: function (r) { try { return r.runBanks >= 1; } catch (_) { return false; } },
      prog: function (r) { try { return Math.min(1, r.runBanks) + '/1'; } catch (_) { return '0/1'; } } },
    { id: 'streak-5', name: 'Kindling', desc: 'Reach a 5-kill streak.',
      check: function (r) { try { return r.bestStreakRun >= 5; } catch (_) { return false; } },
      prog: function (r) { try { return Math.min(5, r.bestStreakRun) + '/5'; } catch (_) { return '0/5'; } } },
    { id: 'streak-10', name: 'Frenzy', desc: 'Reach a 10-kill streak.',
      check: function (r) { try { return r.bestStreakRun >= 10; } catch (_) { return false; } },
      prog: function (r) { try { return Math.min(10, r.bestStreakRun) + '/10'; } catch (_) { return '0/10'; } } },
    { id: 'streak-20', name: 'Ruthless', desc: 'Reach a 20-kill streak.',
      check: function (r) { try { return r.bestStreakRun >= 20; } catch (_) { return false; } },
      prog: function (r) { try { return Math.min(20, r.bestStreakRun) + '/20'; } catch (_) { return '0/20'; } } },
    { id: 'streak-30', name: 'Grave Legend', desc: 'Reach a 30-kill streak.',
      check: function (r) { try { return r.bestStreakRun >= 30; } catch (_) { return false; } },
      prog: function (r) { try { return Math.min(30, r.bestStreakRun) + '/30'; } catch (_) { return '0/30'; } } },
    { id: 'bank-100', name: 'Tithe Collector', desc: 'Bank 100 bonus gold in one run.',
      check: function (r) { try { return r.runBankedGold >= 100; } catch (_) { return false; } },
      prog: function (r) { try { return Math.min(100, r.runBankedGold) + '/100'; } catch (_) { return '0/100'; } } },
    { id: 'bank-500', name: 'Vault of Souls', desc: 'Bank 500 bonus gold across your career.',
      check: function (r) { try { return (STATS.careerBonusGold || 0) >= 500; } catch (_) { return false; } },
      prog: function (r) { try { return Math.min(500, STATS.careerBonusGold || 0) + '/500'; } catch (_) { return '0/500'; } } },
    { id: 'floor-3-clean', name: 'Unbroken Descent', desc: 'Reach floor 3 with your streak still alive.',
      check: function (r) { try { return r.floor3Clean === true; } catch (_) { return false; } },
      prog: function (r) { try { return (r.floor3Clean ? '1' : '0') + '/1'; } catch (_) { return '0/1'; } } },
    { id: 'boss-streak', name: 'Giantslayer Rhythm', desc: 'Defeat a boss while holding a 10+ streak.',
      check: function (r) { try { return r.bossStreakKill === true; } catch (_) { return false; } },
      prog: function (r) { try { return (r.bossStreakKill ? '1' : '0') + '/1'; } catch (_) { return '0/1'; } } },
    { id: 'untouchable', name: 'Untouchable', desc: 'Bank a 10+ streak without taking a hit since the streak began.',
      check: function (r) { try { return r.untouchableBank === true; } catch (_) { return false; } },
      prog: function (r) { try { return (r.untouchableBank ? '1' : '0') + '/1'; } catch (_) { return '0/1'; } } }
  ];

  function unlock(id, label) {
    try {
      if (!id) return false;
      if (STATS.unlocked && STATS.unlocked[id]) return false;
      STATS.unlocked[id] = now();
      saveStats();
      // Single channel only — dual toast+banner stacked the same message twice.
      try {
        var g = getGame();
        if (g && g.combatText && isFn(g.combatText.showBanner) && g.player && !g.player.isDead) {
          g.combatText.showBanner('ACHIEVEMENT: ' + String(label || id));
        } else {
          toast('ACHIEVEMENT: ' + String(label || id), '#ffd54f');
        }
      } catch (_) {
        try { toast('ACHIEVEMENT: ' + String(label || id), '#ffd54f'); } catch (_) {}
      }
      return true;
    } catch (_) { return false; }
  }
  function evalAchievements(run) {
    try {
      if (!run) return;
      for (var i = 0; i < ACH.length; i++) {
        try {
          var a = ACH[i];
          if (!a || STATS.unlocked[a.id]) continue;
          var hit = false;
          try { hit = !!a.check(run); } catch (_) { hit = false; }
          if (hit) unlock(a.id, a.name);
        } catch (_) {}
      }
    } catch (_) {}
  }

  function blankRun() {
    return {
      active: false,
      streak: 0,
      bestStreakRun: 0,
      lastKillAt: 0,
      lastKillsSeen: -1,
      lastHpSeen: -1,
      lastFloorSeen: -1,
      lastBossSeen: null,
      pendingGold: 0,
      pendingXp: 0,
      runKills: 0,
      runBankedGold: 0,
      runBankedXp: 0,
      runForfeited: 0,
      runBanks: 0,
      hitSinceStreak: false,
      floor3Clean: false,
      bossStreakKill: false,
      untouchableBank: false,
      streakStartHp: -1,
      runStartAt: 0
    };
  }
  var RUN = blankRun();

  function resetRun(snapshotKills, snapshotHp, snapshotFloor) {
    try {
      var fresh = blankRun();
      fresh.active = true;
      fresh.runStartAt = now();
      try {
        fresh.lastKillsSeen = Math.max(0, Math.floor(num(snapshotKills, 0)));
        fresh.runKills = 0;
      } catch (_) { fresh.lastKillsSeen = 0; }
      try { fresh.lastHpSeen = num(snapshotHp, -1); } catch (_) { fresh.lastHpSeen = -1; }
      try { fresh.lastFloorSeen = Math.floor(num(snapshotFloor, 1)); } catch (_) { fresh.lastFloorSeen = 1; }
      RUN = fresh;
      try {
        STATS.runsStarted = num(STATS.runsStarted, 0) + 1;
        saveStats();
      } catch (_) {}
    } catch (_) { try { RUN = blankRun(); RUN.active = true; } catch (_) {} }
  }

  var TOAST_ID = 'gg3daMechToast';
  var PILL_ID = 'gg3daStreakPill';
  var REPORT_ID = 'gg3daMechReport';

  function toast(msg, color) {
    try {
      if (typeof document === 'undefined' || !document) return;
      var host = document.body || document.documentElement;
      if (!host) return;
      var el = null;
      try { el = document.getElementById(TOAST_ID); } catch (_) { el = null; }
      if (!el) {
        try {
          el = document.createElement('div');
          el.id = TOAST_ID;
          el.setAttribute('role', 'status');
          // Top-center keeps toasts clear of menu CTAs (LuckyStarShip / Deploy)
          // and the in-run coach + AI Spectator controls along the bottom.
          el.style.cssText = 'position:fixed;left:50%;top:18px;transform:translateX(-50%);' +
            'z-index:99999;pointer-events:none;max-width:min(92vw,560px);text-align:center;' +
            'font:600 14px/1.5 system-ui,sans-serif;color:#fff;background:rgba(10,10,18,.92);' +
            'border:1px solid #555;border-radius:10px;padding:10px 14px;display:none;' +
            'box-shadow:0 8px 24px rgba(0,0,0,.45);';
          host.appendChild(el);
        } catch (_) { return; }
      }
      try {
        el.textContent = String(msg);
        el.style.display = 'block';
        el.style.borderColor = color || '#555';
      } catch (_) {}
      try {
        if (el._ggTimer) clearTimeout(el._ggTimer);
      } catch (_) {}
      try {
        el._ggTimer = setTimeout(function () {
          try { el.style.display = 'none'; } catch (_) {}
        }, CFG.TOAST_MS);
      } catch (_) {}
    } catch (_) {}
  }

  function maybeTutorialToast() {
    try {
      if (typeof sessionStorage !== 'undefined') {
        try { if (sessionStorage.getItem(CFG.SESSION_TOAST_KEY)) return; } catch (_) {}
        try { sessionStorage.setItem(CFG.SESSION_TOAST_KEY, '1'); } catch (_) {}
      }
      toast('GRAVESTREAK: chain kills within 6s to raise your streak. Bank with T, potion, or stairs — taking a hit forfeits half the pending bonus!', '#80deea');
    } catch (_) {}
  }

  function ensurePill() {
    try {
      if (typeof document === 'undefined' || !document) return null;
      var el = null;
      try { el = document.getElementById(PILL_ID); } catch (_) { el = null; }
      if (el) return el;
      var anchor = $('hudGoldText') || $('hudFloorText') || $('gameMain') || document.body;
      if (!anchor) return null;
      try {
        el = document.createElement('div');
        el.id = PILL_ID;
        el.style.cssText = 'display:inline-block;margin-left:8px;font:700 12px/1.6 system-ui,sans-serif;' +
          'color:#fff;background:rgba(20,20,30,.72);border:1px solid #555;border-radius:8px;' +
          'padding:1px 8px;vertical-align:middle;';
        el.textContent = '';
        el.style.display = 'none';
        var parent = anchor.parentNode || anchor;
        try {
          if (parent === document.body) {
            el.style.cssText += 'position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:99998;';
            parent.appendChild(el);
          } else {
            parent.insertBefore(el, anchor.nextSibling);
          }
        } catch (_) { try { (document.body || parent).appendChild(el); } catch (_) { return null; } }
        return el;
      } catch (_) { return null; }
    } catch (_) { return null; }
  }

  function renderPill() {
    try {
      var el = ensurePill();
      if (!el) return;
      if (!RUN.active || RUN.streak < 2) {
        try { el.style.display = 'none'; } catch (_) {}
        return;
      }
      var t = tierOf(RUN.streak);
      var txt = '';
      try { txt = 'STREAK x' + RUN.streak + ' ' + t.name + ' +' + Math.floor(RUN.pendingGold) + 'g bankable'; } catch (_) { return; }
      try {
        el.textContent = txt;
        el.style.display = 'inline-block';
        el.style.borderColor = t.color || '#555';
      } catch (_) {}
    } catch (_) {}
  }

  function writeRunReport(victory) {
    try {
      if (typeof document === 'undefined' || !document) return;
      var sub = $('gameOverSub');
      if (!sub) return;
      var old = null;
      try { old = document.getElementById(REPORT_ID); } catch (_) { old = null; }
      if (old && old.parentNode) {
        try { old.parentNode.removeChild(old); } catch (_) {}
      }
      var line = '';
      try {
        line = 'GraveStreak report: best x' + RUN.bestStreakRun + ', banked ' +
          Math.floor(RUN.runBankedGold) + 'g/' + Math.floor(RUN.runBankedXp) + 'xp in ' +
          RUN.runBanks + ' banks' + (RUN.runForfeited > 0 ? ', forfeited ' + Math.floor(RUN.runForfeited) + 'g' : '') +
          (victory ? ' — extracted.' : ' — flatlined.');
      } catch (_) { line = 'GraveStreak report unavailable.'; }
      try {
        var div = document.createElement('div');
        div.id = REPORT_ID;
        div.textContent = line;
        div.style.cssText = 'margin-top:8px;font-size:13px;opacity:.9;';
        sub.appendChild(div);
      } catch (_) {
        try { sub.textContent = String(sub.textContent || '') + ' | ' + line; } catch (_) {}
      }
    } catch (_) {}
  }

  function accrueOneKill() {
    try {
      RUN.streak = Math.floor(num(RUN.streak, 0)) + 1;
      if (RUN.streak === 1) {
        try {
          var p0 = getPlayer();
          RUN.streakStartHp = p0 ? num(p0.hp, -1) : -1;
          RUN.hitSinceStreak = false;
        } catch (_) {}
      }
      RUN.lastKillAt = now();
      RUN.runKills = num(RUN.runKills, 0) + 1;
      if (RUN.streak > num(RUN.bestStreakRun, 0)) RUN.bestStreakRun = RUN.streak;
      if (RUN.streak > num(STATS.bestStreak, 0)) {
        try { STATS.bestStreak = RUN.streak; } catch (_) {}
      }
      try { STATS.careerKills = num(STATS.careerKills, 0) + 1; } catch (_) {}
      var t = tierOf(RUN.streak);
      var g = 0; var x = 0;
      try {
        g = (CFG.BASE_BONUS_GOLD + CFG.GOLD_PER_STREAK * RUN.streak) * t.mult;
        x = (1 + CFG.XP_PER_STREAK * RUN.streak) * t.mult;
        RUN.pendingGold = num(RUN.pendingGold, 0) + g;
        RUN.pendingXp = num(RUN.pendingXp, 0) + x;
      } catch (_) {}
      try { saveStats(); } catch (_) {}
      try {
        if (RUN.streak === 5 || RUN.streak === 10 || RUN.streak === 20 || RUN.streak === 30) {
          toast(t.name + ' STREAK x' + RUN.streak + '! Bank soon (T) or risk it for x' + (RUN.streak + 1) + '.', t.color);
          var gg = getGame();
          if (gg && gg.combatText && isFn(gg.combatText.showBanner)) {
            try { gg.combatText.showBanner(t.name + ' STREAK x' + RUN.streak); } catch (_) {}
          }
        }
      } catch (_) {}
      try { evalAchievements(RUN); } catch (_) {}
      try { renderPill(); } catch (_) {}
      try {
        if (RUN.streak >= CFG.STREAK_CAP) bankStreak('jackpot');
      } catch (_) {}
    } catch (_) {}
  }

  function payOut(gold, xp, reason) {
    try {
      gold = Math.max(0, Math.floor(num(gold, 0)));
      xp = Math.max(0, Math.floor(num(xp, 0)));
      if (gold <= 0 && xp <= 0) return { gold: 0, xp: 0 };
      var g = getGame();
      if (!g) return { gold: 0, xp: 0 };
      if (gold > 0) {
        try { g.gold = Math.max(0, Math.floor(num(g.gold, 0)) + gold); } catch (_) {}
      }
      if (xp > 0) {
        try {
          var p = getPlayer(g);
          if (p && isFn(p.addXp)) p.addXp(xp);
        } catch (_) {}
      }
      try {
        var n = $('hudNotification');
        if (n && reason) {
          n.textContent = reason + ' +' + gold + 'g';
          if (n._ggT) { try { clearTimeout(n._ggT); } catch (_) {} }
          n._ggT = setTimeout(function () { try { n.textContent = ''; } catch (_) {} }, 2500);
        }
      } catch (_) {}
      return { gold: gold, xp: xp };
    } catch (_) { return { gold: 0, xp: 0 }; }
  }

  function bankStreak(reason) {
    try {
      if (!RUN.active) return;
      var g = Math.floor(num(RUN.pendingGold, 0));
      var x = Math.floor(num(RUN.pendingXp, 0));
      if (g <= 0 && x <= 0) {
        try { RUN.streak = 0; RUN.hitSinceStreak = false; renderPill(); } catch (_) {}
        return;
      }
      var wasUntouched = false;
      try { wasUntouched = RUN.streak >= 10 && RUN.hitSinceStreak === false; } catch (_) {}
      var paid = payOut(g, x, 'STREAK BANKED');
      try {
        RUN.runBankedGold = num(RUN.runBankedGold, 0) + paid.gold;
        RUN.runBankedXp = num(RUN.runBankedXp, 0) + paid.xp;
        RUN.runBanks = num(RUN.runBanks, 0) + 1;
        STATS.careerBonusGold = num(STATS.careerBonusGold, 0) + paid.gold;
        STATS.careerBonusXp = num(STATS.careerBonusXp, 0) + paid.xp;
        STATS.careerBanks = num(STATS.careerBanks, 0) + 1;
        if (paid.gold > num(STATS.bestBank, 0)) STATS.bestBank = paid.gold;
        if (wasUntouched) RUN.untouchableBank = true;
        saveStats();
      } catch (_) {}
      try {
        toast('Banked streak x' + RUN.streak + ': +' + paid.gold + 'g +' + paid.xp + 'xp' +
          (reason ? ' (' + reason + ')' : ''), '#ffd54f');
      } catch (_) {}
      try { RUN.streak = 0; RUN.pendingGold = 0; RUN.pendingXp = 0; RUN.hitSinceStreak = false; } catch (_) {}
      try { evalAchievements(RUN); } catch (_) {}
      try { renderPill(); } catch (_) {}
    } catch (_) {
      try { RUN.streak = 0; RUN.pendingGold = 0; RUN.pendingXp = 0; } catch (_) {}
    }
  }

  function breakStreakOnHit() {
    try {
      if (!RUN.active || RUN.streak <= 0) return;
      var pending = Math.floor(num(RUN.pendingGold, 0));
      var con = Math.floor(pending * CFG.CONSOLATION_ON_HIT);
      try {
        RUN.runForfeited = num(RUN.runForfeited, 0) + (pending - con);
        STATS.careerForfeits = num(STATS.careerForfeits, 0) + 1;
        saveStats();
      } catch (_) {}
      if (con > 0) {
        try { payOut(con, 0, 'STREAK BROKEN'); } catch (_) {}
        try {
          RUN.runBankedGold = num(RUN.runBankedGold, 0) + con;
          STATS.careerBonusGold = num(STATS.careerBonusGold, 0) + con;
          saveStats();
        } catch (_) {}
      }
      try { toast('Hit! Streak x' + RUN.streak + ' broken — forfeited ' + (pending - con) + 'g.', '#ef5350'); } catch (_) {}
      try { RUN.streak = 0; RUN.pendingGold = 0; RUN.pendingXp = 0; RUN.hitSinceStreak = false; } catch (_) {}
      try { renderPill(); } catch (_) {}
    } catch (_) {}
  }

  function readKills(g) {
    try {
      if (!isObj(g)) return -1;
      var k = Math.floor(num(g.kills, -1));
      return k >= 0 ? k : -1;
    } catch (_) { return -1; }
  }
  function readHp(g) {
    try {
      var p = getPlayer(g);
      if (!p) return -1;
      var h = num(p.hp, -1);
      return h >= 0 ? h : -1;
    } catch (_) { return -1; }
  }
  function readFloor(g) {
    try {
      if (!isObj(g)) return -1;
      var f = Math.floor(num(g.floorIndex, -1));
      return f >= 0 ? f : -1;
    } catch (_) { return -1; }
  }

  function pollTick() {
    try {
      var g = getGame();
      if (!g) return; // game not booted yet; keep polling silently
      if (!RUN.active) {
        try {
          var k0 = readKills(g);
          if (k0 >= 0 && RUN.lastKillsSeen < 0) {
            RUN.active = true;
            RUN.runStartAt = now();
            RUN.lastKillsSeen = k0;
            RUN.lastHpSeen = readHp(g);
            RUN.lastFloorSeen = readFloor(g);
            try { maybeTutorialToast(); } catch (_) {}
          } else { return; }
        } catch (_) { return; }
      }
      var kills = readKills(g);
      var hp = readHp(g);
      var floor = readFloor(g);
      var t = now();

      try {
        if (kills >= 0 && RUN.lastKillsSeen >= 0 && kills > RUN.lastKillsSeen) {
          var delta = Math.min(kills - RUN.lastKillsSeen, 25); // sanity bound
          for (var i = 0; i < delta; i++) {
            try {
              if (RUN.streak > 0 && (t - RUN.lastKillAt) > CFG.STREAK_WINDOW_MS) {
                try { bankStreak('chain'); } catch (_) {}
              }
              accrueOneKill();
            } catch (_) {}
          }
        }
        if (kills >= 0) RUN.lastKillsSeen = kills;
      } catch (_) {}

      try {
        if (hp >= 0 && RUN.lastHpSeen >= 0 && hp < RUN.lastHpSeen) {
          var drop = RUN.lastHpSeen - hp;
          RUN.hitSinceStreak = true;
          var maxHp = 100;
          try { var pp = getPlayer(g); if (pp) maxHp = Math.max(1, num(pp.maxHp, 100)); } catch (_) {}
          if (RUN.streak > 0 && drop >= maxHp * 0.08) {
            try { breakStreakOnHit(); } catch (_) {}
          } else {
            try { renderPill(); } catch (_) {}
          }
        }
        if (hp >= 0) RUN.lastHpSeen = hp;
      } catch (_) {}

      try {
        if (floor >= 0 && RUN.lastFloorSeen >= 0 && floor !== RUN.lastFloorSeen) {
          var held = RUN.streak;
          if (held > 0) {
            try { bankStreak('descent'); } catch (_) {}
          }
          try {
            if (floor >= 3 && held >= 3) RUN.floor3Clean = true;
            if (floor > num(STATS.deepestFloor, 0)) {
              STATS.deepestFloor = floor;
              saveStats();
            }
          } catch (_) {}
          try { evalAchievements(RUN); } catch (_) {}
        }
        if (floor >= 0) RUN.lastFloorSeen = floor;
      } catch (_) {}

      try {
        if (RUN.streak > 0 && (t - RUN.lastKillAt) > CFG.STREAK_WINDOW_MS) {
          bankStreak('cooldown');
        }
      } catch (_) {}

      try {
        var ab = null;
        try { ab = g.activeBoss || null; } catch (_) { ab = null; }
        var wasBoss = !!RUN.lastBossSeen;
        var isBoss = !!(ab && (num(ab.hp, 1) > 0));
        if (wasBoss && !isBoss && RUN.bestStreakRun >= 10) {
          var recent = false;
          try { recent = (t - RUN.lastKillAt) < CFG.STREAK_WINDOW_MS * 2; } catch (_) {}
          if (recent || RUN.streak >= 10) {
            RUN.bossStreakKill = true;
            try { STATS.bossesWithStreak = num(STATS.bossesWithStreak, 0) + 1; saveStats(); } catch (_) {}
            try { toast('Boss down with a 10+ streak! Giantslayer Rhythm.', '#ff4d6d'); } catch (_) {}
            try { evalAchievements(RUN); } catch (_) {}
          }
        }
        RUN.lastBossSeen = isBoss ? true : null;
      } catch (_) {}

      try { renderPill(); } catch (_) {}
    } catch (_) {}
  }

  function wrapMethod(obj, name, before, after) {
    try {
      if (!isObj(obj) || !name) return false;
      var orig = null;
      try { orig = obj[name]; } catch (_) { return false; }
      if (!isFn(orig)) return false;
      try { if (orig._ggMechWrapped) return true; } catch (_) {}
      var fn = function () {
        var r;
        try { if (isFn(before)) before.apply(null, arguments); } catch (_) {}
        try { r = orig.apply(this, arguments); } catch (e) { throw e; }
        try { if (isFn(after)) after.call(this, r, arguments); } catch (_) {}
        return r;
      };
      try { fn._ggMechWrapped = true; } catch (_) {}
      try { fn._ggMechOrig = orig; } catch (_) {}
      try { obj[name] = fn; } catch (_) { return false; }
      return true;
    } catch (_) { return false; }
  }

  function hookInstance(g) {
    try {
      if (!isObj(g)) return;
      try { if (g._ggMechHooked) return; } catch (_) {}
      try { g._ggMechHooked = true; } catch (_) {}

      wrapMethod(g, 'initRun', function () {
        try {
          RUN = blankRun();
          RUN.active = true;
          RUN.runStartAt = now();
          RUN.lastKillsSeen = -1;
          RUN.lastHpSeen = -1;
          RUN.lastFloorSeen = -1;
          STATS.runsStarted = num(STATS.runsStarted, 0) + 1;
          saveStats();
          maybeTutorialToast();
        } catch (_) {}
      }, function () {
        try {
          var gg = getGame() || g;
          RUN.lastKillsSeen = readKills(gg);
          RUN.lastHpSeen = readHp(gg);
          RUN.lastFloorSeen = readFloor(gg);
          renderPill();
        } catch (_) {}
      });

      wrapMethod(g, 'usePotion', null, function () {
        try {
          if (RUN.active && RUN.streak >= 3) bankStreak('potion');
        } catch (_) {}
      });

      wrapMethod(g, 'gameOver', function () {
        try {
          if (RUN.active && (num(RUN.pendingGold, 0) > 0 || num(RUN.pendingXp, 0) > 0)) {
            bankStreak('final');
          }
        } catch (_) {}
      }, function (ret, args) {
        try {
          var victory = false;
          try { victory = !!(args && args[0] === true); } catch (_) {}
          STATS.runsCompleted = num(STATS.runsCompleted, 0) + 1;
          saveStats();
          writeRunReport(victory);
          RUN.active = false;
          renderPill();
        } catch (_) {}
      });
    } catch (_) {}
  }

  function onKeyDown(ev) {
    try {
      if (!ev) return;
      var code = '';
      try { code = ev.code || ''; } catch (_) {}
      if (code !== CFG.BANK_KEY) return;
      try {
        var t = ev.target;
        if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      } catch (_) {}
      try {
        if (RUN.active && RUN.streak >= 2) {
          bankStreak('manual');
          try { if (isFn(ev.preventDefault)) ev.preventDefault(); } catch (_) {}
        } else {
          toast('No bankable streak yet — chain 2+ kills first.', '#b0bec5');
        }
      } catch (_) {}
    } catch (_) {}
  }

  function statusSnapshot() {
    try {
      var ach = [];
      try {
        for (var i = 0; i < ACH.length; i++) {
          ach.push({
            id: ACH[i].id,
            name: ACH[i].name,
            desc: ACH[i].desc,
            unlocked: !!(STATS.unlocked && STATS.unlocked[ACH[i].id]),
            progress: (function (a) { try { return a.prog(RUN); } catch (_) { return ''; } })(ACH[i])
          });
        }
      } catch (_) {}
      return {
        active: !!RUN.active,
        streak: Math.floor(num(RUN.streak, 0)),
        tier: (function () { try { return tierOf(RUN.streak).name; } catch (_) { return 'EMBER'; } })(),
        pendingGold: Math.floor(num(RUN.pendingGold, 0)),
        pendingXp: Math.floor(num(RUN.pendingXp, 0)),
        bestStreakRun: Math.floor(num(RUN.bestStreakRun, 0)),
        runBankedGold: Math.floor(num(RUN.runBankedGold, 0)),
        stats: {
          runsStarted: num(STATS.runsStarted, 0),
          runsCompleted: num(STATS.runsCompleted, 0),
          careerKills: num(STATS.careerKills, 0),
          careerBonusGold: num(STATS.careerBonusGold, 0),
          bestStreak: num(STATS.bestStreak, 0),
          bestBank: num(STATS.bestBank, 0),
          deepestFloor: num(STATS.deepestFloor, 0)
        },
        achievements: ach
      };
    } catch (_) { return { active: false }; }
  }

  var BOOTED = false;
  function boot() {
    try {
      if (BOOTED) return;
      try {
        if (window._gg3daMechBooted) return;
        window._gg3daMechBooted = true;
      } catch (_) {}
      BOOTED = true;
      try {
        var g = getGame();
        if (g) hookInstance(g);
      } catch (_) {}
      try {
        var tries = 0;
        var timer = setInterval(function () {
          try {
            tries++;
            var gg = getGame();
            if (gg) {
              try { hookInstance(gg); } catch (_) {}
            }
            if (gg || tries >= 20) {
              try { clearInterval(timer); } catch (_) {}
            }
          } catch (_) {}
        }, 500);
      } catch (_) {}
      try {
        setInterval(function () { try { pollTick(); } catch (_) {} }, CFG.POLL_MS);
      } catch (_) {}
      try {
        if (typeof document !== 'undefined' && document && isFn(document.addEventListener)) {
          document.addEventListener('keydown', onKeyDown, false);
        }
      } catch (_) {}
      try {
        window.GG3daMech = {
          status: function () { try { return statusSnapshot(); } catch (_) { return {}; } },
          bank: function () { try { bankStreak('manual'); return true; } catch (_) { return false; } }
        };
      } catch (_) {}
    } catch (_) {}
  }

  try {
    if (typeof document !== 'undefined' && document) {
      try {
        if (document.readyState === 'loading') {
          document.addEventListener('DOMContentLoaded', boot, false);
          try { setTimeout(boot, 1500); } catch (_) {}
        } else {
          boot();
        }
      } catch (_) { try { boot(); } catch (_) {} }
    } else {
      try { boot(); } catch (_) {}
    }
  } catch (_) {}
})();