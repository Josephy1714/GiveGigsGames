(() => {
  const byId = (id) => document.getElementById(id);
  const title = byId("game-title");
  const frame = byId("game-frame");
  const error = byId("player-error");
  const game = window.GGGGameRoute?.resolve("play", window.GIVEGIGSGAMES_CATALOG?.games);

  if (!game) {
    title.textContent = "Game unavailable";
    frame.hidden = true;
    error.hidden = false;
    error.textContent = "That game could not be opened. Return to game select and choose a title from the library.";
    return;
  }

  title.textContent = game.title;
  byId("game-icon").textContent = game.emoji || "🎮";
  document.title = `${game.title} · GiveGigsGames`;
  const slug = encodeURIComponent(game.slug);
  const playlistId = new URLSearchParams(location.search).get("collection");
  const playlist = window.GIVEGIGSGAMES_CATALOG.collections?.find(({ id }) => id === playlistId);
  const playlistIndex = playlist?.slugs.indexOf(game.slug) ?? -1;
  if (playlistIndex >= 0) {
    const next = playlist.slugs[playlistIndex + 1];
    const button = byId("playlist-next");
    button.href = next
      ? `/ggg/play/${encodeURIComponent(next)}?collection=${encodeURIComponent(playlist.id)}`
      : `/collections/${encodeURIComponent(playlist.id)}`;
    if (!next) button.textContent = "Collection";
    button.hidden = false;
  }
  const info = byId("game-info");
  const infoButton = byId("open-game-info");
  const direct = byId("direct-link");
  byId("game-info-title").textContent = game.title;
  byId("info-genre").textContent = game.genre;
  byId("info-description").textContent = game.description;
  byId("info-controls").hidden = !game.controls;
  byId("controls-copy").textContent = game.controls || "";
  byId("play-guide").href = `/ggg/guide/${slug}`;
  byId("play-roadmap").href = `/ggg/roadmap/${slug}`;
  if (window.GGGLeaderboard?.titles[game.slug]) {
    const board = byId("play-leaderboard");
    board.href = window.GGGLeaderboard.boardUrl(game.slug);
    board.hidden = false;
  }
  direct.hidden = true;
  if (typeof info.showModal === "function") {
    infoButton.hidden = false;
    infoButton.addEventListener("click", () => info.showModal());
  }

  if (game.runtimeType === "external") {
    frame.hidden = true;
    byId("hosted-title").textContent = game.title;
    byId("hosted-genre").textContent = game.genre;
    byId("hosted-description").textContent = game.description;
    byId("hosted-link").href = game.externalUrl;
    byId("hosted-link").addEventListener("click", () => window.GGGProgress.recordPlay(game.slug));
    byId("hosted-game").hidden = false;
    return;
  }
  if (!game.entrypoint) {
    title.textContent = "Game unavailable";
    frame.hidden = true;
    error.hidden = false;
    error.textContent = "This game has no launch page yet. Return to game select and choose another title.";
    return;
  }
  frame.title = game.title;
  const daily = window.GGGDaily.selected(game.slug);
  const entrypoint = `/games/${game.entrypoint.split("/").map(encodeURIComponent).join("/")}`;
  const url = daily ? `${entrypoint}#daily-${daily.date}` : entrypoint;
  const loading = byId("player-loading");
  const status = byId("loading-status");
  const retry = byId("retry-game");
  const fullscreen = byId("fullscreen-game");
  const fullscreenStatus = byId("fullscreen-status");
  let timeout;
  let recordedPlay = false;

  const isTouchDevice = window.matchMedia?.("(pointer: coarse)").matches
    || (navigator.maxTouchPoints || 0) > 0;
  if (isTouchDevice || document.fullscreenEnabled) {
    fullscreen.hidden = false;
    const updateFullscreenLabel = () => {
      const active = document.body.classList.contains("game-immersive");
      const label = active ? "Exit fullscreen" : "Enter fullscreen";
      fullscreen.setAttribute("aria-label", label);
      fullscreen.title = label;
    };
    fullscreen.addEventListener("click", async () => {
      fullscreenStatus.hidden = true;
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen();
          document.body.classList.remove("game-immersive");
        } else if (document.body.classList.contains("game-immersive")) {
          document.body.classList.remove("game-immersive");
        } else if (isTouchDevice) {
          document.body.classList.add("game-immersive");
          if (document.fullscreenEnabled && typeof document.body.requestFullscreen === "function") {
            try { await document.body.requestFullscreen(); } catch { /* CSS immersive mode still works. */ }
          }
        } else {
          await document.body.requestFullscreen();
        }
      } catch {
        if (isTouchDevice) document.body.classList.toggle("game-immersive");
      }
      updateFullscreenLabel();
    });
    document.addEventListener("fullscreenchange", () => {
      // Escape should leave immersive layout as well as native fullscreen.
      if (!document.fullscreenElement) document.body.classList.remove("game-immersive");
      updateFullscreenLabel();
    });
    updateFullscreenLabel();
  }
  const shell = window.GGGPlayerShellV1?.mount({
    game, frame, fullscreen, info, back: document.querySelector(".player-back")
  });
  window.GGGPlayerShell = shell;

  function launch() {
    shell?.reset();
    loading.hidden = false;
    retry.hidden = true;
    status.textContent = "Loading game…";
    clearTimeout(timeout);
    timeout = setTimeout(() => {
      status.textContent = "The game is taking longer than expected.";
      retry.hidden = false;
    }, 12000);
    frame.src = url;
  }

  direct.href = url;
  direct.hidden = false;
  function showGame() {
    clearTimeout(timeout);
    loading.hidden = true;
    shell?.frameReady();
    if (!recordedPlay) {
      recordedPlay = true;
      window.GGGProgress.recordPlay(game.slug);
    }
  }
  frame.addEventListener("load", showGame);
  retry.addEventListener("click", launch);
  window.addEventListener("message", (event) => {
    if (event.source !== frame.contentWindow) return;
    if (event.origin === location.origin && event.data?.type === "givegigsgames:game-ready") showGame();
    if (event.data?.type === "givegigsgames:back-to-select") {
      location.href = "/ggg/#all-games";
    }
  });
  try {
    const recent = JSON.parse(localStorage.getItem("arcade:recent") || "[]");
    localStorage.setItem("arcade:recent", JSON.stringify([game.slug, ...recent.filter((item) => item !== game.slug)].slice(0, 20)));
  } catch {}
  launch();
})();
