(() => {
  if (!("serviceWorker" in navigator)) return;
  const install = document.getElementById("arcade-install");
  const installButton = document.getElementById("arcade-install-button");
  const dismiss = document.getElementById("arcade-install-dismiss");
  const update = document.getElementById("arcade-update");
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  let prompt;
  let eligible = false;
  try {
    const lastSeen = Number(localStorage.getItem("arcade:pwa-last-visit")) || 0;
    const now = Date.now();
    let visits = Number(localStorage.getItem("arcade:pwa-visits")) || 0;
    if (now - lastSeen >= 30 * 60_000) {
      localStorage.setItem("arcade:pwa-visits", String(++visits));
    }
    localStorage.setItem("arcade:pwa-last-visit", String(now));
    const dismissed = Number(localStorage.getItem("arcade:pwa-dismissed")) || 0;
    eligible = visits >= 2 && localStorage.getItem("arcade:completed-game") === "yes" &&
      now - dismissed >= 30 * 24 * 60 * 60_000 &&
      !matchMedia("(display-mode: standalone)").matches && !navigator.standalone;
  } catch {}

  function showInstall() {
    install.hidden = !eligible || (!prompt && !ios);
    installButton.hidden = !prompt;
    document.getElementById("arcade-install-ios").hidden = Boolean(prompt) || !ios;
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    prompt = event;
    showInstall();
  });
  function closeInstall() {
    eligible = false;
    install.hidden = true;
    try { localStorage.setItem("arcade:pwa-dismissed", String(Date.now())); } catch {}
  }
  dismiss.addEventListener("click", closeInstall);
  installButton.addEventListener("click", async () => {
    if (!prompt) return;
    try { await prompt.prompt(); } finally {
      prompt = null;
      closeInstall();
    }
  });
  window.addEventListener("appinstalled", closeInstall);
  showInstall();

  navigator.serviceWorker.register("/sw.js").then((registration) => {
    function showUpdate() {
      update.hidden = !(registration.waiting && navigator.serviceWorker.controller);
    }
    showUpdate();
    registration.addEventListener("updatefound", () => {
      registration.installing?.addEventListener("statechange", showUpdate);
    });
    update.addEventListener("click", () => {
      if (!registration.waiting) return;
      navigator.serviceWorker.addEventListener("controllerchange", () => location.reload(), { once: true });
      registration.waiting.postMessage({ type: "update-arcade" });
    });
  }).catch(() => {});
})();
