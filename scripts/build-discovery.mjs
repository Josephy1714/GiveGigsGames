import { mkdir, readFile, writeFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const origin = "https://games.givegigs.com";
const library = `${origin}/ggg/`;
const route = (view, game) => `/ggg/${view}/${game.slug}`;
const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escape = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => entities[character]);
const oneLine = (value) => String(value ?? "").replace(/\s+/g, " ").trim();
const markdown = (value) => oneLine(value).replace(/[\\\[\]<>]/g, "\\$&");

function metadata(view, game) {
  const isGuide = view === "guide";
  const isPlay = view === "play";
  const title = isGuide
    ? `${game.title} Guide: Controls & Tips | GiveGigs Games`
    : isPlay ? `Play ${game.title} | GiveGigs Games`
    : game.metaTitle || `${game.title} — Play Online | GiveGigs Games`;
  const summary = isGuide
    ? `Learn the controls and how to play ${game.title}. ${game.controls || game.description || ""}`
    : isPlay ? `Play ${game.title} in your browser. ${game.description || ""}`
    : game.metaDescription || game.description || `Play ${game.title} on GiveGigs Games.`;
  const characters = Array.from(oneLine(summary));
  const description = characters.length > 160
    ? `${characters.slice(0, 157).join("").replace(/\s+\S*$/, "")}…`
    : characters.join("");
  const url = origin + route(view, game);
  const image = game.capsule && `${origin}/games/${game.capsule}`;
  const breadcrumb = [
    { name: "GiveGigs Games", item: library },
    { name: game.title, item: origin + route("info", game) }
  ];
  if (isGuide) breadcrumb.push({ name: "Guide", item: url });
  const structured = [{
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: breadcrumb.map((entry, index) => ({
      "@type": "ListItem", position: index + 1, ...entry
    }))
  }];
  if (view === "info") {
    const modes = (game.modes || []).map((mode) => mode === "solo" ? "SinglePlayer" : "MultiPlayer");
    structured.push({
      "@context": "https://schema.org",
      "@type": "VideoGame",
      name: game.title,
      url,
      description: game.description || description,
      genre: game.genre,
      image: image || undefined,
      gamePlatform: "Web Browser",
      playMode: modes.length ? modes : undefined,
      publisher: { "@type": "Organization", name: "GiveGigs", url: "https://givegigs.com/" }
    });
  }
  const openGraph = { title, description, url, type: isGuide ? "article" : "website", image };
  const twitter = { card: image ? "summary_large_image" : "summary", title, description, image };
  const tags = [
    `<title>${escape(title)}</title>`,
    `<meta name="ggg-game" content="${escape(game.slug)}">`,
    `<meta name="description" content="${escape(description)}">`,
    `<link rel="canonical" href="${escape(isPlay ? origin + route("info", game) : url)}">`
  ];
  for (const [prefix, attribute, properties] of [["og", "property", openGraph], ["twitter", "name", twitter]]) {
    for (const [key, value] of Object.entries(properties)) {
      if (value) tags.push(`<meta ${attribute}="${prefix}:${key}" content="${escape(value)}">`);
    }
  }
  tags.push(`<script type="application/ld+json">${JSON.stringify(structured).replace(/</g, "\\u003c")}</script>`);
  return { title, url, html: tags.join("\n    ") };
}

function renderInfo(template, game, games) {
  const related = games.filter((entry) =>
    entry !== game && entry.shelf === "canonical" && entry.genre === game.genre
  ).slice(0, 3);
  const links = related.map((entry) => `<li><a href="${route("info", entry)}">${escape(entry.title)}</a></li>`);
  const relatedSection = links.length
    ? `<section class="details-card"><h2>Related games</h2><ul>${links.join("")}</ul></section>`
    : "";
  return template
    .replace('id="actions" hidden', 'id="actions"')
    .replace('id="title">Game details', () => `id="title">${escape(game.title)}`)
    .replace('id="description" role="status"></p>', () => `id="description" role="status">${escape(game.description)}</p>`)
    .replace('id="controls"></p>', () => `id="controls">${escape(game.controls)}</p>`)
    .replace('id="play" class=', `id="play" href="${route("play", game)}" class=`)
    .replace('id="guide" class=', `id="guide" href="${route("guide", game)}" class=`)
    .replace('<div id="tags"', () => `${game.shelf === "lab" ? '<p><a href="/ggg/?shelf=lab#all-games">The Lab</a> · Prototype, variant, or work in progress</p>' : ""}<div id="tags"`)
    .replace("</main>", () => `${relatedSection}</main>`);
}

function renderGuide(template, game) {
  let html = template
    .replace('id="guide-title">Loading game guide…', () => `id="guide-title">${escape(game.title)} walkthrough`)
    .replace('id="guide-description" class="lede"></p>', () => `id="guide-description" class="lede">${escape(game.description)}</p>`)
    .replace('id="info-link">Info', () => `id="info-link" href="${route("info", game)}">${escape(game.title)} details`)
    .replace('id="play-action" class=', `id="play-action" href="${route("play", game)}" class=`);
  if (game.guideEntrypoint) {
    const source = `/games/${game.guideEntrypoint}`;
    html = html.replace('<div id="authored-guide" hidden></div>', () => [
      '<div id="authored-guide">',
      `<noscript><p><a href="${source}">Open the ${escape(game.title.replace(/^The\s+/i, ""))} walkthrough</a></p></noscript>`,
      `<iframe class="guide-frame" title="${escape(game.title)} detailed walkthrough" src="${source}"></iframe>`,
      "</div>"
    ].join("\n"));
  }
  return html;
}

function collectionPage(collection, entries) {
  const { id, title, description } = collection;
  const label = title + " — Free Browser Games | GiveGigs Games";
  const url = origin + "/collections/" + id;
  const capsule = entries.find(({ capsule }) => capsule)?.capsule;
  const image = capsule ? origin + "/games/" + capsule : "";
  const link = (game) => route("play", game) + "?collection=" + id;
  const sponsor = id === "business-brain"
    ? '<p>The dragon is delay. <a href="https://mattyjacks.com/">Meet the staffing team at MattyJacks</a>.</p>'
    : "";
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${escape(label)}</title>
  <meta name="description" content="${escape(description)}">
  <link rel="canonical" href="${escape(url)}">
  <meta property="og:title" content="${escape(label)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:url" content="${escape(url)}">
  <meta property="og:type" content="website">
  ${image ? `<meta property="og:image" content="${escape(image)}">` : ""}
  <link rel="stylesheet" href="/index.css">
  <link rel="stylesheet" href="/ggg-guide.css">
  <script src="/games/catalog-data.js" defer></script>
  <script src="/games/_shared/daily-game.js" defer></script>
  <script src="/games/_shared/arcade-progress.js" defer></script>
  <script src="/collection.js" defer></script>
</head>
<body data-collection="${escape(id)}">
  <header class="topbar"><a href="/ggg/">← Game library</a></header>
  <main class="guide-page">
    <h1>${escape(title)}</h1>
    <p class="lede">${escape(description)}</p>
    <p id="collection-progress" role="status"></p>
    <a class="button primary" id="collection-next" href="${link(entries[0])}">Start collection</a>
    <ol class="guide-sections">
      ${entries.map((game) => `<li>
        <h2><a href="${route("info", game)}">${escape(game.title)}</a></h2>
        <p>${escape(game.description)}</p>
        <a class="button secondary" href="${link(game)}">Play ${escape(game.title)}</a>
      </li>`).join("\n")}
    </ol>
    ${sponsor}
  </main>
</body>
</html>
`;
}

export async function buildDiscovery(games, collections = []) {
  const [infoTemplate, guideTemplate, playTemplate] = await Promise.all(
    ["game.html", "ggg-guide.html", "play.html"].map((file) => readFile(new URL(file, root), "utf8"))
  );
  const views = [
    { name: "info", template: infoTemplate, render: renderInfo },
    { name: "guide", template: guideTemplate, render: renderGuide },
    { name: "play", template: playTemplate, render: (template, game) =>
      template.replace('id="game-title">Loading game…', () => `id="game-title">${escape(game.title)}`) }
  ];
  const sitemap = [{ url: library }];
  const titles = new Set();
  for (const view of views) {
    const folder = new URL(`_discovery/${view.name}/`, root);
    await mkdir(folder, { recursive: true });
    for (const game of games) {
      const meta = metadata(view.name, game);
      const indexable = view.name === "info" ||
        (view.name === "guide" && game.shelf !== "hidden" && Boolean(game.guideEntrypoint));
      const titleKey = meta.title.toLowerCase();
      if (titles.has(titleKey)) throw new Error(`Duplicate discovery page title: ${meta.title}`);
      titles.add(titleKey);
      const chips = collections.filter(({ slugs }) => slugs.includes(game.slug))
        .map(({ id, title }) => `<a href="/collections/${id}">${escape(title)}</a>`);
      const html = view.render(view.template, game, games)
        .replace(/<title>[^<]*<\/title>/, () => meta.html)
        .replace('content="noindex,follow"', `content="${indexable ? "index,follow" : "noindex,follow"}"`)
        .replace("</main>", () => view.name === "info" && chips.length
          ? `<p>Part of ${chips.join(" · ")}</p></main>` : "</main>");
      await writeFile(new URL(`${game.slug}.html`, folder), html, "utf8");
      if (game.slug !== game.slug.toLowerCase()) {
        await writeFile(new URL(`${game.slug.toLowerCase()}.html`, folder), html, "utf8");
      }
      if (indexable) sitemap.push({ url: meta.url, date: view.name === "info" && game.updatedAt?.slice(0, 10) });
    }
  }

  const collectionFolder = new URL("_discovery/collections/", root);
  await mkdir(collectionFolder, { recursive: true });
  for (const collection of collections) {
    const lineup = collection.slugs.map((slug) => games.find((game) => game.slug === slug));
    await writeFile(new URL(collection.id + ".html", collectionFolder), collectionPage(collection, lineup), "utf8");
    sitemap.push({ url: origin + "/collections/" + collection.id });
  }

  const xml = sitemap.map(({ url, date }) =>
    `  <url><loc>${escape(url)}</loc>${date ? `<lastmod>${date}</lastmod>` : ""}</url>`
  );
  await writeFile(new URL("sitemap.xml", root), [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...xml, "</urlset>", ""
  ].join("\n"), "utf8");

  const listedGames = games.filter((game) => game.shelf !== "hidden");
  const entry = (game) => {
    const facets = [game.genre, game.status, game.modes?.join(", "), game.inputs?.join(", "), game.description];
    return `- [${markdown(game.title)}](${origin + route("info", game)}): ${facets.filter(Boolean).map(markdown).join(" · ")}`;
  };
  const guides = listedGames.filter((game) => game.guideEntrypoint).map((game) =>
    `- [${markdown(game.title)} guide](${origin + route("guide", game)})`
  );
  await writeFile(new URL("llms.txt", root), [
    "# GiveGigs Games", "",
    "> Browser games with keyboard, touch, and gamepad support varying by title.", "",
    "## Library", "",
    `- [Game library](${library})`,
    `- [The Lab](${library}?shelf=lab#all-games)`,
    ...collections.map(({ id, title, description }) => `- [${markdown(title)}](${origin}/collections/${id}): ${markdown(description)}`),
    `- [Daily Game](${library}#daily-game): One seeded game per date in America/New_York. From December 15, 2026 the five-day rotation is CountryGeneralizer, AI Whack-a-Mole, Neon Snake, GRIDLOCK City Escape, then Neon Breaker.`,
    "- [GiveGigs](https://givegigs.com/)",
    "- [MattyJacks](https://mattyjacks.com/)",
    `- [Catalog JSON](${origin}/games/catalog.json)`,
    `- [Catalog usage guide](${origin}/skill.md)`, "",
    "## Games", "", ...listedGames.filter((game) => game.shelf === "canonical").map(entry), "",
    "## Lab", "", ...listedGames.filter((game) => game.shelf === "lab").map(entry), "",
    "## Guides", "", ...guides, ""
  ].join("\n"), "utf8");
}
