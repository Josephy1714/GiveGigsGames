(() => {
  const DAY = 86_400_000;
  const EPOCH = Date.UTC(2026, 11, 15) / DAY;
  const pool = ["country-generalizer", "aiwhackamole", "neonsnake", "gridlock-city-escape", "neonbreaker"];
  const pars = {
    "country-generalizer": [1, 500, 1200, 2500, 4000],
    aiwhackamole: [1, 100, 250, 500, 900],
    neonsnake: [1, 30, 70, 130, 220],
    "gridlock-city-escape": [1, 70, 80, 90, 100],
    neonbreaker: [1, 750, 1800, 3500, 6000]
  };
  const formatter = new Intl.DateTimeFormat("en", {
    timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit"
  });
  const dayNumber = (date) => Date.parse(date + "T00:00:00Z") / DAY;
  const dateAt = (number) => new Date(number * DAY).toISOString().slice(0, 10);
  function today(now = new Date()) {
    const parts = Object.fromEntries(formatter.formatToParts(now).map(({ type, value }) => [type, value]));
    return `${parts.year}-${parts.month}-${parts.day}`;
  }

  function hash(text) {
    let state = 2166136261;
    for (const character of text) state = Math.imul(state ^ character.charCodeAt(0), 16777619);
    return state >>> 0;
  }

  function challenge(date) {
    const day = dayNumber(date);
    if (!Number.isInteger(day) || dateAt(day) !== date) return null;
    const slug = pool[((day - EPOCH) % pool.length + pool.length) % pool.length];
    return { date, slug, seed: hash(`v1|${date}|${slug}`) };
  }

  function random(seed) {
    let state = seed;
    return () => {
      state = (state + 0x6D2B79F5) | 0;
      let value = Math.imul(state ^ state >>> 15, 1 | state);
      value ^= value + Math.imul(value ^ value >>> 7, 61 | value);
      return ((value ^ value >>> 14) >>> 0) / 4294967296;
    };
  }

  function read(date) {
    try {
      const result = JSON.parse(localStorage.getItem("gg:daily:" + date));
    if (result && result.slug === challenge(date)?.slug && Number.isFinite(result.score)) return result;
    } catch {}
    return null;
  }

  function streak(date = today()) {
    const end = dayNumber(date);
    let current = 0, best = 0, freezes = 0, last = null, usedFreeze = false;
    const played = [];
    try {
      for (let index = 0; index < localStorage.length; index++) {
        const key = localStorage.key(index);
        if (!key?.startsWith("gg:daily:")) continue;
        const date = key.slice(9);
        const day = dayNumber(date);
        if (day <= end && read(date)) played.push(day);
      }
    } catch {}
    played.sort((a, b) => a - b);
    for (const day of played) {
      const gap = last === null ? 0 : day - last - 1;
      usedFreeze = gap > 0 && gap <= freezes;
      if (gap > freezes) current = 0;
      freezes = Math.max(0, freezes - gap);
      current++;
      if (current % 7 === 0) freezes = Math.min(2, freezes + 1);
      best = Math.max(best, current);
      last = day;
    }
    const missed = last === null ? 0 : Math.max(0, end - last - 1);
    return {
      current: missed > freezes ? 0 : current,
      best,
      freezes: Math.max(0, freezes - missed),
      usedFreeze: last === end && usedFreeze
    };
  }

  function href(entry) {
    return `/ggg/play/${entry.slug}?daily=${entry.date}#daily-${entry.date}`;
  }

  function selected(slug, url = location.href) {
    const source = new URL(url);
    const date = source.searchParams.get("daily") || source.hash.match(/^#daily-(\d{4}-\d{2}-\d{2})$/)?.[1];
    if (!date || date > today() || source.searchParams.get("ggTester") === "1" ||
        source.searchParams.get("demo") === "1") return null;
    const entry = challenge(date);
    return entry?.slug === slug ? entry : null;
  }

  function shareText(entry, title, score, detail) {
    const tier = pars[entry.slug].filter((threshold) => score >= threshold).length;
    return `GiveGigs Daily · ${title} · ${entry.date}\n${detail}\n${"🟩".repeat(tier)}${"⬜".repeat(5 - tier)}\nhttps://games.givegigs.com${href(entry)}`;
  }

  function forGame(slug, title) {
    const entry = selected(slug);
    if (!entry) return null;
    let eligible = false;
    let rng = random(entry.seed);
    let resultCard;
    const label = document.createElement("div");
    label.style.cssText = "position:fixed;top:4px;left:50%;transform:translateX(-50%);z-index:9999;background:#0c0d10;color:#fff;padding:3px 10px;border-radius:8px;font:12px system-ui;pointer-events:none;white-space:nowrap";
    document.body.append(label);

    function start() {
      eligible = entry.date === today() && !read(entry.date);
      rng = random(entry.seed);
      label.textContent = eligible ? "Daily challenge · scored attempt" : "Daily challenge · practice";
    }
    start();

    function finish(score, detail) {
      if (!Number.isFinite(score)) return;
      let saved = false;
      if (eligible && entry.date === today() && !read(entry.date)) {
        try {
          localStorage.setItem("gg:daily:" + entry.date, JSON.stringify({
            slug, score, detail, completedAt: new Date().toISOString()
          }));
          saved = true;
        } catch {}
      }
      eligible = false;
      if (saved) window.GGGArcadeEvent?.("daily_played", slug, { score });
      if (resultCard?.open) return;
      resultCard = document.createElement("dialog");
      resultCard.style.cssText = "background:#15212e;color:#fff;border:1px solid #578494;border-radius:16px;padding:20px;max-width:min(90vw,420px);font:16px system-ui";
      const heading = document.createElement("h2");
      heading.textContent = saved ? "Daily complete" : "Practice complete";
      const summary = document.createElement("p");
      summary.textContent = detail;
      const next = document.createElement("p");
      if (saved) {
        const progress = streak();
        const prefix = progress.usedFreeze ? "Streak freeze used. " : "";
        next.textContent = `${prefix}${progress.current}-day streak. Come back tomorrow for a new Daily.`;
      } else {
        next.textContent = read(entry.date) ? "Your scored result stays as it was." : "Practice plays do not count toward a streak.";
      }
      const share = document.createElement("button");
      share.textContent = "Share result";
      const output = document.createElement("textarea");
      output.hidden = true;
      output.readOnly = true;
      output.setAttribute("aria-label", "Daily result text");
      share.onclick = async () => {
        const text = shareText(entry, title, score, detail);
        try {
          if (navigator.share) await navigator.share({ text });
          else if (navigator.clipboard) await navigator.clipboard.writeText(text);
          else throw new Error("Clipboard unavailable");
          window.GGGProgress?.recordShare();
          share.textContent = navigator.share ? "Result shared" : "Result copied";
        } catch (error) {
          if (error.name === "AbortError") return;
          output.hidden = false;
          output.value = text;
          output.select();
        }
      };
      const close = document.createElement("button");
      close.textContent = "Back to game";
      close.onclick = () => resultCard.close();
      resultCard.append(heading, summary, next, share, close, output);
      document.body.append(resultCard);
      resultCard.addEventListener("close", () => resultCard.remove(), { once: true });
      resultCard.showModal();
    }
    return { entry, start, finish, random: () => rng() };
  }

  window.GGGDaily = { today, challenge, dateAt, dayNumber, read, streak, href, selected, random, shareText, forGame };
})();
