(() => {
  const doNotTrack = navigator.globalPrivacyControl || navigator.doNotTrack === "1" || window.doNotTrack === "1";
  const query = new URLSearchParams(location.search);
  const tester = query.get("ggTester") === "1";
  if (document.currentScript?.dataset.analytics === "vercel" && location.protocol === "https:" &&
      !doNotTrack && !tester && !window.va) {
    window.va = (...args) => (window.vaq ||= []).push(args);
    const script = document.createElement("script");
    script.src = "/_vercel/insights/script.js";
    script.async = true;
    document.head.append(script);
  }

  window.GGGArcadeEvent = (name, slug, detail = {}) => {
    if (doNotTrack || tester || typeof window.va !== "function") return;
    window.va("event", { name, data: { slug, ...detail } });
  };
})();
