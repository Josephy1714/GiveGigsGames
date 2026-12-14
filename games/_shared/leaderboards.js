(() => {
  const titles = { neonsnake: "Neon Snake", aiwhackamole: "AI Whack-a-Mole", "treasure-hunters": "Treasure Hunters",
    neonbreaker: "Neon Breaker", "gridlock-city-escape": "GRIDLOCK City Escape" };
  const codePattern = /^GG-[A-HJ-NP-Z2-9]{8}$/;
  function read(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, value); } catch {}
  }
  function query() {
    try {
      if (window.frameElement?.id === "game-frame") return new URLSearchParams(window.parent.location.search);
    } catch {}
    return new URLSearchParams(location.search);
  }
  function friends() {
    const code = query().get("friends");
    if (codePattern.test(code || "")) {
      save("gg:friendCode", code);
      return code;
    }
    const saved = read("gg:friendCode");
    return codePattern.test(saved || "") ? saved : null;
  }
  function makeCode() {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    return "GG-" + Array.from(crypto.getRandomValues(new Uint8Array(8)), n => alphabet[n % alphabet.length]).join("");
  }
  function boardUrl(slug) {
    const code = friends();
    return "/leaderboards?game=" + encodeURIComponent(slug) + (code ? "&friends=" + code : "");
  }
  async function request(params, body) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6500);
    try {
      const response = await fetch("/api/scores?" + new URLSearchParams(params), {
        signal: controller.signal,
        ...(body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {})
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || data?.v !== 1) throw new Error(data?.error || "The leaderboard is unavailable.");
      return data;
    } finally { clearTimeout(timeout); }
  }
  function forGame(slug) {
    const params = query();
    if (!Object.hasOwn(titles, slug) || location.protocol === "file:" ||
        params.get("ggTester") === "1" || params.get("demo") === "1") return null;
    let run;
    return {
      start() {
        document.querySelector(".gg-score-offer")?.remove();
        const daily = window.GGGDaily?.selected(slug);
        if (daily && (daily.date !== window.GGGDaily.today() || window.GGGDaily.read(daily.date))) {
          run = null;
          return;
        }
        run = { at: performance.now(), token: request({ slug, action: "token" }).then(data => data.token).catch(() => null) };
      },
      finish(score, native, eligible = true) {
        const attempt = run;
        run = null;
        if (!attempt || !eligible || !Number.isSafeInteger(score) || score <= 0 || !native) return;
        const duration = (performance.now() - attempt.at) / 1000;
        let host = native;
        try {
          const shell = window.frameElement?.id === "game-frame" && window.parent.document.getElementById("shell-result");
          if (shell?.open) host = shell;
        } catch {}
        host.querySelector(".gg-score-offer")?.remove();
        const doc = host.ownerDocument;
        const form = doc.createElement("form");
        form.className = "gg-score-offer";
        const label = doc.createElement("label");
        label.textContent = "Name for the public board ";
        const input = doc.createElement("input");
        input.name = "displayName";
        input.value = read("gg:playerName") || "Player-" + String(crypto.getRandomValues(new Uint16Array(1))[0] % 10_000).padStart(4, "0");
        input.autocomplete = "off";
        input.minLength = 2;
        input.maxLength = 16;
        input.required = true;
        label.append(input);
        const post = doc.createElement("button");
        post.type = "submit";
        post.textContent = "Post score";
        post.className = "player-action";
        const board = doc.createElement("a");
        board.href = boardUrl(slug);
        board.target = "_top";
        board.textContent = "Leaderboard";
        const status = doc.createElement("p");
        status.setAttribute("role", "status");
        form.append(label, post, doc.createTextNode(" "), board, status);
        form.addEventListener("submit", async event => {
          event.preventDefault();
          post.disabled = true;
          status.textContent = "Posting score…";
          try {
            const token = await attempt.token;
            if (!token) throw new Error("The online leaderboard is unavailable. Start a new run to try again.");
            const name = input.value;
            const result = await request({}, { slug, score, name, token, duration, code: friends() });
            save("gg:playerName", name.trim());
            status.textContent = result.you?.rank ? "Score posted · Rank " + result.you.rank : "Score submitted.";
            input.disabled = true;
          } catch (error) {
            status.textContent = error.message;
            post.disabled = false;
          }
        });
        host.append(form);
      }
    };
  }
  window.GGGLeaderboard = { forGame, boardUrl, request, friends, makeCode, titles, save };
})();
