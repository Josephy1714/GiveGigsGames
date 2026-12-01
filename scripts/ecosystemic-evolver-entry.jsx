import React from "react";
import { createRoot } from "react-dom/client";
import BiomeEcologyGame from "evolver-source/components/games/biome-ecology-game";

const saveUrl = new URL("https://givegigs.com/music?embed=mattyjacks");
const saveOrigins = new Set([saveUrl.origin, "https://www.givegigs.com"]);
const requestEvent = "mattyjacks-cloud-save-request";
const resultEvent = "mattyjacks-cloud-save-result";
const pending = new Map();
let frame;
let bridgeOrigin;

function respond(detail) {
  window.dispatchEvent(new CustomEvent(resultEvent, { detail }));
}

function send(request) {
  frame.contentWindow.postMessage({
    ...request,
    source: "mattyjacks-game-save",
    type: "request",
    game: "ecosystemic-evolver",
  }, bridgeOrigin);
}

window.addEventListener("message", ({ origin, source, data }) => {
  if (!frame || source !== frame.contentWindow || !saveOrigins.has(origin)) return;
  if (data?.source !== "givegigs-cloud-save") return;
  if (data.type === "ready") {
    if (bridgeOrigin) return;
    bridgeOrigin = origin;
    for (const { request } of pending.values()) send(request);
    return;
  }
  const entry = pending.get(data.requestId);
  if (origin !== bridgeOrigin || data.type !== "result" || !entry || entry.request.action !== data.action) return;
  clearTimeout(entry.timeout);
  pending.delete(data.requestId);
  respond(data);
});

window.addEventListener(requestEvent, ({ detail: request }) => {
  if (request?.game !== "ecosystemic-evolver" || typeof request.requestId !== "string" ||
      !["save", "load"].includes(request.action) || pending.has(request.requestId)) return;
  const { requestId, action } = request;
  if (location.hostname !== "games.givegigs.com" || location.protocol !== "https:") {
    respond({ requestId, action, ok: false, error: "Cloud saves are available on Games.GiveGigs.com. Local progress is still saved." });
    return;
  }
  const timeout = setTimeout(() => {
    pending.delete(requestId);
    if (!bridgeOrigin && !pending.size) {
      frame?.remove();
      frame = undefined;
    }
    respond({ requestId, action, ok: false, error: "GiveGigs cloud save timed out. Local progress is still saved." });
  }, 18_000);
  pending.set(requestId, { request, timeout });
  if (bridgeOrigin) {
    send(request);
  } else if (!frame) {
    frame = document.createElement("iframe");
    frame.hidden = true;
    frame.title = "GiveGigs cloud saves";
    frame.src = saveUrl.href;
    document.body.append(frame);
  }
});

createRoot(document.getElementById("game")).render(<BiomeEcologyGame />);
