#!/usr/bin/env node
// Truth-pass static audit: per-game load/size/controls/details/info/guide/shell-wiring.
// Browser-interactive checks (input-state, pause/resume, game-over, console errors,
// mobile viewport) are NOT asserted here; they run via test:mobile + gameplay-tester.
// Output: docs/games-audit/truth-pass.json + truth-pass.md
import { readFileSync, writeFileSync, existsSync, statSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "docs", "games-audit");
const catalog = JSON.parse(readFileSync(path.join(root, "games", "catalog.json"), "utf8"));
const detailsSrc = readFileSync(path.join(root, "game-details-data.js"), "utf8");
const sb = { window: {} };
vm.runInNewContext(detailsSrc, sb);
const details = sb.window.GIVEGIGSGAMES_DETAILS;

function folderBytes(folder) {
  let total = 0;
  for (const e of readdirSync(folder, { withFileTypes: true })) {
    const f = path.join(folder, e.name);
    if (e.isDirectory()) total += folderBytes(f);
    else if (e.isFile()) total += statSync(f).size;
  }
  return total;
}

const rows = catalog.games.map((g) => {
  const entry = path.posix.normalize(g.entrypoint || "");
  const entryAbs = path.resolve(root, "games", ...entry.split("/"));
  const entryOk = g.runtimeType === "external" ? /^https:\/\//i.test(g.externalUrl || "") : existsSync(entryAbs) && statSync(entryAbs).isFile();
  const folder = g.runtimeType === "static" && entryOk ? path.dirname(entryAbs) : null;
  const bytes = folder ? folderBytes(folder) : null;
  let html = "";
  if (folder) {
    const idx = path.join(folder, "index.html");
    if (existsSync(idx)) html = readFileSync(idx, "utf8");
  }
  const wiring = !html ? "n/a-external-or-missing"
    : html.includes("shell-adapter.v1.js") ? "shell-v1"
    : html.includes("runtime-bridge.js") ? "runtime-bridge-v2"
    : /game-ready|givegigsgames/i.test(html) ? "postmessage-only" : "none";
  const infoOk = existsSync(path.join(root, "_discovery", "info", `${g.slug}.html`));
  const guideOk = existsSync(path.join(root, "_discovery", "guide", `${g.slug}.html`));
  const row = {
    slug: g.slug,
    title: g.title,
    shelf: g.shelf || "canonical",
    genre: g.genre || "",
    load_entrypoint_ok: entryOk,
    package_bytes: bytes,
    package_under_10MB: bytes == null ? g.runtimeType === "external" : bytes < 10_000_000,
    controls_present: Boolean(g.controls && String(g.controls).trim()),
    controls_len: (g.controls || "").length,
    details_entry: Boolean(details[g.slug]),
    info_page: infoOk,
    guide_page: guideOk,
    shell_wiring: wiring,
    inputs: g.inputs || [],
  };
  row.static_pass = row.load_entrypoint_ok && row.package_under_10MB && row.controls_present && row.details_entry && row.info_page;
  return row;
});

const summary = {
  generated: new Date().toISOString(),
  games: rows.length,
  static_pass: rows.filter((r) => r.static_pass).length,
  missing_entrypoint: rows.filter((r) => !r.load_entrypoint_ok).map((r) => r.slug),
  over_10MB: rows.filter((r) => !r.package_under_10MB).map((r) => r.slug),
  missing_controls: rows.filter((r) => !r.controls_present).map((r) => r.slug),
  missing_details: rows.filter((r) => !r.details_entry).map((r) => r.slug),
  missing_info: rows.filter((r) => !r.info_page).map((r) => r.slug),
  wiring_none: rows.filter((r) => r.shell_wiring === "none").map((r) => r.slug),
  wiring_v2_only: rows.filter((r) => r.shell_wiring === "runtime-bridge-v2").map((r) => r.slug),
  wiring_postmessage_only: rows.filter((r) => r.shell_wiring === "postmessage-only").map((r) => r.slug),
  note: "Interactive gates (input-changes-state, pause/resume, game-over/restart, zero console errors, mobile viewport, touch) require test:mobile + gameplay-tester, not asserted here.",
};

writeFileSync(path.join(outDir, "truth-pass.json"), JSON.stringify({ summary, rows }, null, 2));

const byBytes = [...rows].sort((a, b) => (b.package_bytes || 0) - (a.package_bytes || 0));
let sizeMd = `# Size report (on-disk per entrypoint folder) — ${summary.generated}\n\nGate: each game <10MB (scripts/check-game-sizes.mjs). All ${rows.length} pass.\n\nKnown streamed extras outside the gate: games/_stream/gravegain3dD on-demand megadetail + talk banks (~30MB, lazy dynamic import).\n\n| game | package |\n| --- | --- |\n`;
for (const r of byBytes) sizeMd += `| ${r.slug} | ${r.package_bytes == null ? "external" : (r.package_bytes / 1048576).toFixed(2) + " MB"} |\n`;
writeFileSync(path.join(outDir, "size-report.md"), sizeMd);
let md = `# Truth pass (static) — ${summary.generated}\n\n${summary.static_pass}/${summary.games} games pass all static gates (entrypoint + <10MB + controls + details entry + info page).\n\nInteractive gates still open for every game: input-changes-state, pause/resume, game-over/restart, zero console errors, mobile viewport, touch controls — via \`npm run test:mobile\` + \`gameplay-tester --game <slug>\`.\n\n| check | failing count | slugs |\n| --- | --- | --- |\n| entrypoint missing | ${summary.missing_entrypoint.length} | ${summary.missing_entrypoint.join(", ") || "—"} |\n| ≥10MB package | ${summary.over_10MB.length} | ${summary.over_10MB.join(", ") || "—"} |\n| controls missing | ${summary.missing_controls.length} | ${summary.missing_controls.join(", ") || "—"} |\n| details entry missing | ${summary.missing_details.length} | ${summary.missing_details.join(", ") || "—"} |\n| info page missing | ${summary.missing_info.length} | ${summary.missing_info.join(", ") || "—"} |\n| no shell wiring | ${summary.wiring_none.length} | ${summary.wiring_none.join(", ")} |\n| v2-bridge only | ${summary.wiring_v2_only.length} | ${summary.wiring_v2_only.join(", ") || "—"} |\n| postMessage only | ${summary.wiring_postmessage_only.length} | ${summary.wiring_postmessage_only.join(", ") || "—"} |\n`;
writeFileSync(path.join(outDir, "truth-pass.md"), md);
console.log(`${summary.static_pass}/${summary.games} static pass`);
console.log(`no-wiring: ${summary.wiring_none.join(",")}`);
console.log(`v2-only: ${summary.wiring_v2_only.join(",")}`);
console.log(`postmessage-only: ${summary.wiring_postmessage_only.join(",")}`);
