(() => {
  const catalog = window.GIVEGIGSGAMES_CATALOG;
  const collection = catalog?.collections?.find(({ id }) => id === document.body.dataset.collection);
  if (!collection) return;

  function render() {
    let recent = [];
    try {
      const saved = JSON.parse(localStorage.getItem("arcade:recent") || "[]");
      if (Array.isArray(saved)) recent = saved;
    } catch {}
    const { done, next } = window.GGGProgress.collectionProgress(collection, recent);
    document.getElementById("collection-progress").textContent =
      `${done} of ${collection.slugs.length} games played` + (done === collection.slugs.length ? " · Stamp earned" : "");
    const action = document.getElementById("collection-next");
    action.href = `/ggg/play/${encodeURIComponent(next)}?collection=${encodeURIComponent(collection.id)}`;
    action.textContent = done === collection.slugs.length ? "Replay collection" : "Play next";
  }

  render();
  window.addEventListener("pageshow", render);
  window.addEventListener("storage", render);
})();
