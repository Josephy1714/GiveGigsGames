(() => {
  function connect(slug, adapter) {
    if (window.parent === window) return null;
    try {
      const session = window.parent.GGGPlayerShell?.register(window, slug, adapter);
      if (session) window.addEventListener("keydown", session.key, true);
      return session || null;
    } catch {
      // Standalone and externally embedded games keep their own controls.
      return null;
    }
  }
  window.GGGShellAdapter = { connect };
})();
