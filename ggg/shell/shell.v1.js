(() => {
  const settingsKey = "arcade:settings";
  const scoreKey = (slug) => `arcade:${slug}:best`;
  const read = (key) => {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
  };
  const write = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  };
  const best = (slug) => {
    const value = read(scoreKey(slug));
    return Number.isSafeInteger(value) ? value : 0;
  };
  function loadSettings() {
    const raw = read(settingsKey) || {};
    const clean = {};
    for (const name of ["muted", "reduceMotion", "screenShake"]) {
      if (typeof raw[name] === "boolean") clean[name] = raw[name];
    }
    for (const name of ["musicVol", "sfxVol"]) {
      if (Number.isFinite(raw[name])) clean[name] = Math.max(0, Math.min(100, raw[name]));
    }
    return clean;
  }

  function mount({ game, frame, fullscreen, info, back }) {
    const controls = document.getElementById("player-shell-controls");
    const pauseButton = document.getElementById("shell-pause");
    const muteButton = document.getElementById("shell-mute");
    const resultDialog = document.getElementById("shell-result");
    const settingsDialog = document.getElementById("shell-settings");
    const pauseDialog = document.getElementById("shell-paused");
    const pauseSettings = document.getElementById("shell-pause-settings");
    const settingsButton = document.getElementById("shell-settings-button");
    const restart = document.getElementById("shell-restart");
    const settingsForm = document.getElementById("shell-preferences");
    const replay = document.getElementById("shell-replay");
    const share = document.getElementById("shell-share");
    const next = document.getElementById("shell-next");
    const help = document.getElementById("shell-guide");
    const shareStatus = document.getElementById("shell-share-status");
    const hint = document.getElementById("shell-hint");
    let gameApi;
    let card;
    let image;
    let shownAt = 0;
    let startedAt = 0;
    let pausedAt = 0;
    let retryPause;
    let settings = loadSettings();

    const state = () => gameApi?.state?.() || "start";
    const safeFocus = () => frame.focus({ preventScroll: true });
    const post = () => {
      if (typeof settings.muted === "boolean") {
        if (gameApi?.mute) gameApi.mute(settings.muted);
        else if (legacyMute) frame.contentWindow?.postMessage({ type: "SET_MUTED", muted: settings.muted }, location.origin);
      }
      if (gameApi?.applySettings) gameApi.applySettings(settings);
    };
    const legacyMute = ["neoninvaders", "neonracer", "neonvoidrunner", "neonsnake", "neonbreaker"].includes(game.slug);
    function sync() {
      const phase = state();
      const canPause = typeof gameApi?.pause === "function" && typeof gameApi?.resume === "function";
      pauseButton.hidden = !canPause;
      pauseButton.disabled = phase !== "playing" && phase !== "paused";
      pauseButton.textContent = phase === "paused" ? "Resume" : "Pause";
      muteButton.hidden = !(legacyMute || typeof gameApi?.mute === "function");
      const muted = settings.muted ?? gameApi?.isMuted?.() ?? false;
      muteButton.textContent = muted ? "Unmute" : "Mute";
      muteButton.setAttribute("aria-pressed", String(muted));
      settingsButton.hidden = !gameApi?.applySettings;
      pauseSettings.hidden = settingsButton.hidden;
      restart.hidden = !gameApi?.restart;
      controls.classList.toggle("shell-active", [pauseButton, muteButton, settingsButton].some((button) => !button.hidden));
    }

    function updateSetting(key, value, apply = true) {
      settings = { ...settings, [key]: value };
      write(settingsKey, settings);
      if (apply) post();
      sync();
    }

    function togglePause(resume = state() === "paused", display = true) {
      if (resume && state() === "paused") {
        if (pauseDialog.open) pauseDialog.close();
        gameApi?.resume?.();
        safeFocus();
      } else if (!resume && state() === "playing") {
        gameApi?.pause?.();
        if (display && state() === "paused") pauseDialog.showModal();
      }
      sync();
    }
    function toggleMute() {
      if (!muteButton.hidden) updateSetting("muted", !(settings.muted ?? gameApi?.isMuted?.() ?? false));
    }
    function openSettings() {
      if (settingsButton.hidden || settingsDialog.open || resultDialog.open || info.open) return;
      if (pauseDialog.open) pauseDialog.close();
      togglePause(false, false);
      const current = { ...gameApi.preferences?.(), ...settings };
      settingsForm.elements.musicVol.value = current.musicVol ?? 70;
      settingsForm.elements.sfxVol.value = current.sfxVol ?? 70;
      settingsForm.elements.reduceMotion.checked = current.reduceMotion ?? matchMedia("(prefers-reduced-motion: reduce)").matches;
      settingsForm.elements.screenShake.checked = current.screenShake ?? true;
      settingsDialog.showModal();
    }
    function openHelp() {
      if (pauseDialog.open) pauseDialog.close();
      togglePause(false, false);
      if (!info.open) info.showModal();
    }

    function key(event) {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented ||
          event.target?.closest?.("input, textarea, select, [contenteditable]")) return;
      if (resultDialog.open) {
        if (event.code === "KeyR" || event.code === "Space" && !event.target?.closest?.("button, a")) {
          event.preventDefault();
          if (performance.now() - shownAt >= 500) replay.click();
        }
        return;
      }
      if (settingsDialog.open || info.open) return;
      if (pauseDialog.open && !["Escape", "KeyP"].includes(event.code)) return;
      if (["Escape", "KeyP"].includes(event.code) && !pauseButton.hidden && !pauseButton.disabled) togglePause();
      else if (event.code === "KeyM" && !muteButton.hidden) toggleMute();
      else if (event.code === "KeyF" && !fullscreen.hidden) fullscreen.click();
      else if (event.code === "KeyH") openHelp();
      else return;
      event.preventDefault();
      event.stopImmediatePropagation();
    }

    function finished(result) {
      if (!result || !Number.isSafeInteger(result.score) || resultDialog.open) return false;
      const previous = Math.max(best(game.slug), Number.isSafeInteger(result.legacyBest) ? result.legacyBest : 0);
      const highest = Math.max(previous, result.score);
      if (!result.daily) write(scoreKey(game.slug), highest);
      if (result.daily || result.keepNative) return false;
      if (info.open) info.close();
      if (settingsDialog.open) settingsDialog.close();
      if (pauseDialog.open) pauseDialog.close();
      resultDialog.querySelector(".gg-score-offer")?.remove();
      document.getElementById("shell-result-title").textContent = result.title || (result.won ? "You win" : "Game over");
      const scoreText = result.score.toLocaleString() + " " + (result.unit || "points");
      document.getElementById("shell-score").textContent = scoreText;
      document.getElementById("shell-best").textContent =
        (result.score > previous ? "New best! " : "Best ") + highest.toLocaleString();
      document.getElementById("shell-stats").textContent = result.detail || "";
      const challenge = new URL(`/ggg/play/${encodeURIComponent(game.slug)}`, "https://games.givegigs.com");
      challenge.searchParams.set("c", String(result.score));
      card = {
        title: game.title, result: scoreText,
        detail: result.detail || "", url: challenge.href, filename: game.slug + "-score.png", accent: "#7ef0a8"
      };
      const currentCard = card;
      image = null;
      window.GGGResultShare?.createCard(currentCard).then((blob) => { if (card === currentCard) image = blob; }).catch(() => {});
      share.hidden = !window.GGGResultShare;
      replay.hidden = !gameApi.restart;
      shareStatus.textContent = "";
      shownAt = performance.now();
      resultDialog.showModal();
      return true;
    }

    pauseButton.addEventListener("pointerdown", () => { retryPause = state() === "paused"; });
    pauseButton.addEventListener("click", (event) => {
      togglePause(event.detail && retryPause !== undefined ? retryPause : state() === "paused");
      retryPause = undefined;
    });
    muteButton.addEventListener("click", toggleMute);
    settingsButton.addEventListener("click", openSettings);
    pauseSettings.addEventListener("click", openSettings);
    document.getElementById("shell-resume").addEventListener("click", () => togglePause(true));
    document.getElementById("shell-help").addEventListener("click", openHelp);
    pauseDialog.addEventListener("cancel", (event) => { event.preventDefault(); togglePause(true); });
    settingsForm.addEventListener("input", (event) => {
      const field = event.target;
      if (["musicVol", "sfxVol"].includes(field.name)) updateSetting(field.name, Number(field.value));
      if (["reduceMotion", "screenShake"].includes(field.name)) updateSetting(field.name, field.checked);
    });
    restart.addEventListener("click", () => {
      if ((pausedAt || performance.now()) - startedAt > 60_000 && gameApi.getScore?.() > 0 &&
          !window.confirm("Restart this run?")) return;
      if (pauseDialog.open) pauseDialog.close();
      gameApi.restart();
      safeFocus();
    });
    replay.addEventListener("click", () => {
      if (!gameApi?.restart) return;
      resultDialog.close();
      gameApi.restart();
      safeFocus();
    });
    share.addEventListener("click", async () => {
      const current = card;
      window.GGGArcadeEvent?.("share_click", game.slug);
      try {
        const message = await window.GGGResultShare.share(current, image);
        if (card === current) shareStatus.textContent = message;
        if (["Score card downloaded.", "Result shared."].includes(message)) window.GGGArcadeEvent?.("share_completed", game.slug);
      } catch {
        if (card === current) shareStatus.textContent = current.url;
      }
    });
    next.addEventListener("click", () => window.GGGArcadeEvent?.("next_game_click", game.slug));
    window.addEventListener("keydown", key);
    window.addEventListener("storage", (event) => {
      if (event.key !== settingsKey && event.key !== null) return;
      settings = loadSettings();
      post();
      sync();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && gameApi?.autoPause !== false) togglePause(false, false);
    });
    window.addEventListener("blur", () => {
      if (gameApi?.autoPause === false) return;
      setTimeout(() => { if (!document.hasFocus()) togglePause(false, false); }, 0);
    });
    back.addEventListener("click", () => gameApi?.flushSave?.());
    const playlistNext = document.getElementById("playlist-next");
    const related = window.GIVEGIGSGAMES_CATALOG.games.find((entry) =>
      entry.slug !== game.slug && entry.shelf === "canonical" && entry.genre === game.genre &&
      entry.inputs?.some((input) => game.inputs?.includes(input)));
    next.href = !playlistNext.hidden ? playlistNext.href : related ? `/ggg/play/${encodeURIComponent(related.slug)}` : "/ggg/#all-games";
    next.textContent = !playlistNext.hidden ? playlistNext.textContent : related ? `Next game: ${related.title}` : "Game library";
    help.href = `/ggg/guide/${encodeURIComponent(game.slug)}`;
    help.hidden = !game.guideEntrypoint;
    const target = new URLSearchParams(location.search).get("c");
    if (/^-?\d{1,9}$/.test(target || "")) {
      const label = document.getElementById("shell-target");
      label.textContent = `Score to beat: ${Number(target).toLocaleString()}`;
      label.hidden = false;
    }
    sync();

    return {
      register(source, slug, adapter) {
        if (source !== frame.contentWindow || slug !== game.slug || typeof adapter.state !== "function") return null;
        gameApi = adapter;
        post();
        sync();
        const hintKey = `arcade:${slug}:hint`;
        const entryTime = performance.now();
        if (adapter.hint && Date.now() - (read(hintKey) || 0) > 30 * 86_400_000) {
          hint.textContent = adapter.hint;
          hint.hidden = false;
          const dismiss = (event) => {
            if (event.type === "keydown" && !["Space", "Enter", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown",
              "KeyW", "KeyA", "KeyS", "KeyD"].includes(event.code)) return;
            hint.hidden = true;
            write(hintKey, Date.now());
            source.document.removeEventListener("pointerdown", dismiss, true);
            source.document.removeEventListener("keydown", dismiss, true);
            if (slug !== "neonbreaker") {
              window.GGGArcadeEvent?.("first_input", slug, { ms_since_interactive: Math.round(performance.now() - entryTime) });
            }
          };
          source.document.addEventListener("pointerdown", dismiss, true);
          source.document.addEventListener("keydown", dismiss, true);
        }
        return {
          finished,
          key,
          setting: (name, value) => updateSetting(name, value, false),
          update(phase) {
            if (phase === "start") { startedAt = performance.now(); pausedAt = 0; }
            if (phase === "pause") { pausedAt = performance.now(); window.GGGArcadeEvent?.("game_pause", slug); }
            if (phase === "resume") {
              startedAt += performance.now() - pausedAt;
              pausedAt = 0;
              window.GGGArcadeEvent?.("game_resume", slug);
            }
            sync();
          }
        };
      },
      frameReady() { post(); sync(); },
      reset() {
        gameApi = null;
        hint.hidden = true;
        for (const dialog of [pauseDialog, settingsDialog, resultDialog]) {
          if (dialog.open) dialog.close();
        }
        sync();
      }
    };
  }

  window.GGGPlayerShellV1 = { mount, best };
})();
