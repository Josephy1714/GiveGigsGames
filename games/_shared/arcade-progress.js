(() => {
  const rotation = [
    ["neonbreaker", "points", 5000], ["gridlock-city-escape", "stage", 8],
    ["neonsnake", "points", 100], ["aiwhackamole", "points", 300],
    ["country-generalizer", "points", 2500], ["neonbreaker", "points", 6000],
    ["gridlock-city-escape", "stage", 10], ["neonsnake", "points", 150]
  ];
  const fallback = rotation.slice(0, 5);
  const badges = [
    ["first-play", "First Play"], ["played-10", "Played 10 Games"],
    ["played-25", "Played 25 Games"], ["genre-explorer", "Genre Explorer"],
    ["daily-debut", "Daily Debut"], ["streak-7", "7-Day Streak"],
    ["streak-30", "30-Day Streak"], ["weekly-winner", "Weekly Winner"],
    ["business-brain", "Business Brain Graduate"], ["lab-rat", "Lab Rat"],
    ["comeback", "Comeback Kid"], ["sharer", "Sharer"]
  ];

  const read = (key) => {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
  };
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  }
  function entries(prefix) {
    const result = [];
    try {
      for (let index = 0; index < localStorage.length; index++) {
        const key = localStorage.key(index);
        if (key?.startsWith(prefix)) result.push([key.slice(prefix.length), read(key)]);
      }
    } catch {}
    return result;
  }
  function playable() {
    const query = new URLSearchParams(location.search);
    return query.get("ggTester") !== "1" && query.get("demo") !== "1";
  }
  function week(date = window.GGGDaily.today()) {
    const { dayNumber, dateAt } = window.GGGDaily;
    const epoch = dayNumber("2026-12-14");
    const index = Math.floor((dayNumber(date) - epoch) / 7);
    const [slug, unit, target] = rotation[index] || fallback[((index % fallback.length) + fallback.length) % fallback.length];
    return { start: dateAt(epoch + index * 7), end: dateAt(epoch + index * 7 + 6), slug, unit, target };
  }
  function weekly(date) {
    const challenge = week(date);
    const saved = read("gg:weekly:" + challenge.start);
    const best = saved?.slug === challenge.slug && saved.unit === challenge.unit &&
      Number.isFinite(saved.best) ? saved.best : 0;
    return { ...challenge, best, done: best >= challenge.target };
  }
  function formatWeekly(challenge) {
    return challenge.unit === "stage"
      ? `Stage cleared ${challenge.best} of ${challenge.target}`
      : `${challenge.best.toLocaleString()} of ${challenge.target.toLocaleString()} points`;
  }
  function reportWeekly(slug, unit, result, container, eligible = true) {
    if (!playable() || !eligible || !Number.isFinite(result)) return;
    const attempt = window.GGGDaily.selected(slug);
    if (attempt && attempt.date !== window.GGGDaily.today()) return;
    const challenge = weekly();
    if (challenge.slug !== slug || challenge.unit !== unit) return;
    challenge.best = Math.max(challenge.best, Math.max(0, Math.trunc(result)));
    challenge.done = challenge.best >= challenge.target;
    write("gg:weekly:" + challenge.start, challenge);
    if (container) {
      let note = container.querySelector(".weekly-result");
      if (!note) {
        note = document.createElement("p");
        note.className = "weekly-result";
        note.setAttribute("role", "status");
        container.append(note);
      }
      note.textContent = challenge.done ? "Weekly challenge complete!" : `Weekly challenge · ${formatWeekly(challenge)}`;
    }
    return challenge;
  }
  function recordPlay(slug) {
    if (!playable()) return;
    const daily = window.GGGDaily;
    const date = daily.today();
    const last = read("gg:last-play");
    if (typeof last === "string" && daily.dayNumber(date) - daily.dayNumber(last) >= 7) {
      write("gg:comeback", date);
    }
    if (typeof last !== "string" || date > last) write("gg:last-play", date);
    const key = "gg:played:" + slug;
    const previous = read(key);
    write(key, { count: (previous?.count || 0) + 1 });
  }
  function passport(games, legacyRecents = [], collections = []) {
    const savedPlays = new Map(entries("gg:played:"));
    const visited = new Set([...legacyRecents, ...savedPlays.keys()]);
    const played = games.filter(({ slug }) => visited.has(slug));
    const shelfSize = games.filter(({ shelf }) => shelf === "canonical").length;
    const explored = played.filter(({ shelf }) => shelf === "canonical").length;
    const genres = [...new Set(played.map(({ genre }) => genre).filter(Boolean))].sort();
    const today = window.GGGDaily.today();
    const completed = entries("gg:daily:").filter(([date]) => date <= today && window.GGGDaily.read(date)).length;
    const streak = window.GGGDaily.streak(today);
    const stamps = collections.filter(({ slugs }) => slugs.length && slugs.every((slug) => visited.has(slug)));
    const weeklyWinner = entries("gg:weekly:").some(([date, saved]) =>
      date <= today && window.GGGDaily.challenge(date) && typeof saved?.best === "number" && weekly(date).done);
    const rules = [
      played.length > 0, played.length >= 10, played.length >= 25, genres.length >= 5,
      completed > 0, streak.best >= 7, streak.best >= 30, weeklyWinner,
      stamps.some(({ id }) => id === "business-brain"), played.some(({ shelf }) => shelf === "lab"),
      Boolean(read("gg:comeback")), Boolean(read("gg:shared"))
    ];
    const earned = read("gg:badges");
    const previous = new Map(Array.isArray(earned) ? earned.filter((badge) => badge?.id)
      .map(({ id, earnedAt }) => [id, earnedAt]) : []);
    const unlocked = badges.filter((_, index) => rules[index] || previous.has(badges[index][0]));
    const newlyEarned = unlocked.filter(([id]) => !previous.has(id));
    if (newlyEarned.length) write("gg:badges", unlocked.map(([id]) => ({
      id, earnedAt: previous.get(id) || today
    })));
    const plays = played.reduce((total, { slug }) => total + (savedPlays.get(slug)?.count || 1), 0);
    return { explored, shelfSize, genres, completed, streak, plays, badges: unlocked, newlyEarned, visited, stamps };
  }

  window.GGGProgress = {
    weekly, reportWeekly, formatWeekly, recordPlay, passport,
    collectionProgress: (collection, legacyRecents = []) => {
      const visited = new Set([...legacyRecents, ...entries("gg:played:").map(([slug]) => slug)]);
      return {
        done: collection.slugs.filter((slug) => visited.has(slug)).length,
        next: collection.slugs.find((slug) => !visited.has(slug)) || collection.slugs[0]
      };
    },
    recordShare: () => { if (playable()) write("gg:shared", window.GGGDaily.today()); }
  };
})();
