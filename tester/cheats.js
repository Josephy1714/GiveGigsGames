(() => {
  const graveGain = (debug, guest) => {
    const active = () => {
      const game = guest.GraveGainGame;
      if (!game?.player) throw new Error("Start a run first.");
      return game;
    };
    return {
      heal: ["Restore HP", () => { const game = active(); debug.setHealth(game.player.maxHp); game.updateHUD?.(); }],
      gold: ["Add 1,000 gold", (amount) => {
        const game = active();
        debug.setScore(amount ?? (debug.getScore() + 1000));
        game.updateHUD?.();
        return `Gold is now ${debug.getScore()}.`;
      }],
      win: ["Win run", () => { active(); debug.win(); }],
      lose: ["Lose run", () => { active(); debug.lose(); }],
      ...(debug.addXp && { xp: ["Add 500 XP", () => { active(); debug.addXp(500); }] }),
      status: ["Run status", () => { active(); return `Gold ${debug.getScore()}, HP ${debug.getHealth()}, god mode ${debug.godMode ? "on" : "off"}.`; }]
    };
  };

  const legacy = {
    aiwhackamole: d => ({
      heal: ["Restore integrity", () => d.setHealth(100)],
      time: ["Add 30 seconds", () => d.setTimeLeft(d.getTimeLeft() + 30)]
    }),
    assassinanimals: d => ({
      dna: ["Add 100 DNA", () => d.setDNA(d.getDNA() + 100)],
      gadgets: ["Restock gadgets", () => d.giveGadgets()]
    }),
    battlesharks2: d => ({
      heal: ["Restore shark health", () => d.setHealth(d.getMaxHealth())],
      score: ["Add 5,000 score", () => d.setScore(d.getScore() + 5000)]
    }),
    demolichdom: d => ({
      win: ["Trigger victory", () => { d.win(); }]
    }),
    discoveramerica: d => ({
      complete: ["Complete all stages", () => { d.win(); }],
      score: ["Add 1,000 score", () => d.setScore(d.getScore() + 1000)]
    }),
    friendslop: d => ({
      vibe: ["Refill vibe meter", () => d.setHealth(100)],
      score: ["Add 2,500 score", () => d.setScore(d.getScore() + 2500)]
    }),
    fridgesimulator: d => ({
      money: ["Add 1,000 to food budget", () => d.setScore(d.getScore() + 1000)]
    }),
    neonbreaker: d => ({
      lives: ["Add 3 lives", () => d.setHealth(d.getHealth() + 3)],
      score: ["Add 1,000 score", () => d.setScore(d.getScore() + 1000)]
    }),
    neoninvaders: d => ({
      lives: ["Add 3 lives", () => d.setHealth(d.getHealth() + 3)],
      score: ["Add 2,000 score", () => d.setScore(d.getScore() + 2000)]
    }),
    neonracer: d => ({
      shield: ["Equip shield", () => d.setHealth(200)],
      coins: ["Add 500 garage coins", () => { d.addCoins(500); }]
    }),
    neonsnake: d => ({ score: ["Add 500 score", () => d.setScore(d.getScore() + 500)] }),
    neonvoidrunner: d => ({ distance: ["Advance distance by 500", () => d.setScore(d.getScore() + 500)] }),
    orbitaldrift: d => ({
      shield: ["Restore hull integrity", () => d.setHealth(d.snapshot().maxIntegrity)],
      gravity: ["Set maximum orbit radius", () => d.setGravity(1)]
    }),
    serversavershield: d => ({
      budget: ["Add 10,000 to balance", () => d.setHealth(d.getHealth() + 10000)],
      win: ["Trigger victory", () => { d.win(); }]
    }),
    "template-demo": d => ({ score: ["Add 1,000 score", () => d.setScore(d.getScore() + 1000)] })
  };

  for (const slug of ["gravegain2d", "gravegain2da", "gravegain2dc", "gravegain3d", "gravegain3da", "gravegain3db"]) {
    legacy[slug] = graveGain;
  }

  window.GGGTesterLegacyCheats = (slug, guest) => {
    const debug = guest.gameDebug;
    if (!debug) return {};
    if (typeof debug.isPlaying === "function") {
      return Object.fromEntries(Object.entries(legacy[slug]?.(debug, guest) ?? {}).map(([id, [label, run]]) =>
        [id, [label, () => {
          if (!debug.isPlaying()) throw new Error("Start or resume a run first.");
          return run();
        }]]
      ));
    }
    return legacy[slug]?.(debug, guest) ?? {};
  };

  window.GGGTesterLegacyCheats.maintainGodMode = (slug, guest) => {
    const debug = guest.gameDebug;
    if (!debug) return;
    if (slug === "aiwhackamole" && debug.getTimeLeft() < 30) debug.setTimeLeft(30);
    if (slug === "fridgesimulator" && debug.getScore() < 1000) debug.setScore(1000);
    if (slug === "serversavershield" && debug.getHealth() < 10000) debug.setHealth(10000);
  };
})();
