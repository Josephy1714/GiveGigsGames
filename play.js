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
  const url = `/games/${game.entrypoint.split("/").map(encodeURIComponent).join("/")}`;
  const loading = byId("player-loading");
  const status = byId("loading-status");
  const retry = byId("retry-game");
  const fullscreen = byId("fullscreen-game");
  const fullscreenStatus = byId("fullscreen-status");
  let timeout;

  const isTouchDevice = window.matchMedia?.("(pointer: coarse)").matches
    || (navigator.maxTouchPoints || 0) > 0;
  if (isTouchDevice) {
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
        } else {
          document.body.classList.add("game-immersive");
          if (document.fullscreenEnabled && typeof document.body.requestFullscreen === "function") {
            try { await document.body.requestFullscreen(); } catch { /* CSS immersive mode still works. */ }
          }
        }
      } catch {
        document.body.classList.toggle("game-immersive");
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

  function launch() {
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
