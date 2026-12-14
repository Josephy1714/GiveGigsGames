(() => {
  const byId = id => document.getElementById(id);
  const api = window.GGGLeaderboard;
  const game = byId("board-game"), period = byId("board-period"), status = byId("board-status"), table = byId("board-scores");
  const params = new URLSearchParams(location.search);
  let code = api.friends(), version = 0, leaderScore = null;
  for (const [slug, title] of Object.entries(api.titles)) game.add(new Option(title, slug));
  if (Object.hasOwn(api.titles, params.get("game"))) game.value = params.get("game");
  if (code) {
    period.querySelector('[value="friends"]').hidden = false;
    if (params.has("friends")) period.value = "friends";
  }
  function gameUrl(friendCode, target = null) {
    const url = new URL("/ggg/play/" + game.value, location.origin);
    if (friendCode) url.searchParams.set("friends", friendCode);
    if (target !== null) url.searchParams.set("c", String(target));
    return url;
  }
  async function load() {
    const id = ++version;
    const slug = game.value;
    const group = period.value === "friends" ? code : null;
    byId("board-play").href = gameUrl(group);
    status.textContent = "Loading scores…";
    table.hidden = true;
    leaderScore = null;
    try {
      const result = await api.request({ slug, period: period.value, ...(group ? { code: group } : {}) });
      if (id !== version) return;
      leaderScore = result.entries[0]?.score ?? null;
      table.tBodies[0].replaceChildren(...result.entries.map(entry => {
        const row = document.createElement("tr");
        for (const value of [entry.rank, entry.name, entry.score.toLocaleString()]) row.insertCell().textContent = value;
        const report = document.createElement("button");
        report.type = "button";
        report.textContent = "Report";
        report.setAttribute("aria-label", "Report score by " + entry.name);
        report.onclick = async () => {
          report.disabled = true;
          try {
            await api.request({ action: "report" }, { slug, id: entry.id });
            report.textContent = "Reported";
          } catch (error) {
            status.textContent = error.message;
            report.disabled = false;
          }
        };
        row.insertCell().append(report);
        return row;
      }));
      table.hidden = !result.entries.length;
      status.textContent = table.hidden ? "No scores yet. Play to set the first one." : "";
    } catch (error) {
      if (id === version) status.textContent = error.message || "The leaderboard is unavailable.";
    }
  }
  game.addEventListener("change", load);
  period.addEventListener("change", load);
  byId("board-controls").addEventListener("submit", event => event.preventDefault());
  byId("board-share").addEventListener("click", async () => {
    code ||= api.makeCode();
    api.save("gg:friendCode", code);
    period.querySelector('[value="friends"]').hidden = false;
    const url = gameUrl(code, leaderScore).href;
    try {
      if (navigator.share) await navigator.share({ title: "GiveGigs Games challenge", url });
      else if (navigator.clipboard) { await navigator.clipboard.writeText(url); status.textContent = "Friend link copied."; }
      else throw new Error("Clipboard unavailable");
    } catch (error) {
      if (error.name === "AbortError") return;
      byId("board-link-label").hidden = false;
      byId("board-link").value = url;
      byId("board-link").select();
    }
  });
  load();
})();
