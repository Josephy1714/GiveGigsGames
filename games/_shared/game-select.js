(() => {
  const currentScript = document.currentScript;
  const optionalFonts = document.querySelectorAll("link[data-optional-fonts]");
  if (optionalFonts.length) {
    const loadFonts = () => {
      setTimeout(() => {
        for (const link of optionalFonts) link.href = link.dataset.optionalFonts;
      }, 0);
    };
    if (document.readyState === "complete") loadFonts();
    else window.addEventListener("load", loadFonts, { once: true });
  }
  const stylesheet = document.createElement("link");
  stylesheet.rel = "stylesheet";
  stylesheet.href = new URL("game-interface.css", currentScript.src).href;
  document.head.append(stylesheet);
  const gamepadScript = document.createElement("script");
  gamepadScript.src = new URL("gamepad-adapter.js", currentScript.src).href;
  gamepadScript.defer = true;
  document.head.append(gamepadScript);

  // Shared Kokoro 82M TTS — lazy singleton for every catalog game.
  // Model downloads only on first GGG_KOKORO.ensureReady() / speak().
  if (!window.GGG_KOKORO) {
    const kokoroScript = document.createElement("script");
    kokoroScript.type = "module";
    kokoroScript.src = new URL("kokoro-tts.js", currentScript.src).href;
    document.head.append(kokoroScript);
  }
})();
