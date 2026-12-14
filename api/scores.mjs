import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { readFile } from "node:fs/promises";

const limits = JSON.parse(await readFile(new URL("../servers/leaderboard-config.json", import.meta.url), "utf8"));
const boardPeriods = new Set(["daily", "weekly", "all", "friends"]);
const friendPattern = /^GG-[A-HJ-NP-Z2-9]{8}$/;
const reserved = /^(admin(?:istrator)?|staff|moderator|mod|official|mattyjacks|valley|givegigs(?:games)?)\d*$/;
const blocked = ["fuck", "shit", "bitch", "cunt", "nigger", "nigga", "faggot", "retard", "kike", "chink", "spic"];
const ageLimit = 30 * 60_000;

function problem(status, message) {
  return Object.assign(new Error(message), { status });
}
function hash(secret, purpose, value) {
  return createHmac("sha256", secret).update(purpose + "\0" + value).digest("base64url");
}
function tokenFor(secret, slug, actor, now) {
  const body = Buffer.from(JSON.stringify({ slug, actor, now, nonce: randomBytes(16).toString("hex") })).toString("base64url");
  return body + "." + hash(secret, "token", body);
}
function checkToken(token, secret, slug, actor, now) {
  if (typeof token !== "string" || !/^[\w-]{1,400}\.[\w-]{43}$/.test(token)) throw problem(400, "Start a new run to post a score.");
  const [body, signature] = token.split(".");
  const valid = hash(secret, "token", body);
  if (!timingSafeEqual(Buffer.from(signature), Buffer.from(valid))) throw problem(400, "This run token is invalid.");
  const claims = JSON.parse(Buffer.from(body, "base64url").toString());
  if (claims.slug !== slug || claims.actor !== actor || claims.now > now || claims.now + ageLimit < now) {
    throw problem(400, "This run token has expired or belongs to another run.");
  }
  return claims;
}
function nameFor(raw) {
  if (typeof raw !== "string") throw problem(400, "Enter a display name.");
  const name = raw.trim().replace(/ {2,}/g, " ");
  const identity = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  const normalized = name.toLowerCase().replace(/[013457]/g, (digit) => ({0:"o",1:"i",3:"e",4:"a",5:"s",7:"t"})[digit])
    .replace(/[^a-z0-9]/g, "");
  if (!/^[a-zA-Z0-9 _-]{2,16}$/.test(name) || !/[a-zA-Z0-9]/.test(name) || reserved.test(identity) || reserved.test(normalized) ||
      blocked.some((word) => normalized.includes(word))) throw problem(400, "Please choose another display name.");
  return name;
}
function configured(env) {
  return env.LEADERBOARD_SUPABASE_URL && env.LEADERBOARD_SUPABASE_SERVICE_KEY && env.LEADERBOARD_SECRET?.length >= 32;
}
function store(env) {
  return async (method, payload) => {
    const base = new URL(env.LEADERBOARD_SUPABASE_URL);
    if (base.protocol !== "https:") throw new Error("Invalid leaderboard storage URL");
    const key = env.LEADERBOARD_SUPABASE_SERVICE_KEY;
    const result = await fetch(new URL("/rest/v1/rpc/" + method, base), {
      method: "POST", headers: { "Content-Type": "application/json", apikey: key, Authorization: "Bearer " + key },
      signal: AbortSignal.timeout(5000), body: JSON.stringify(payload)
    });
    if (!result.ok) throw new Error("Leaderboard storage response " + result.status);
    return result.json();
  };
}
function send(res, status, value, cached = false) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", cached ? "public, max-age=0, s-maxage=30, stale-while-revalidate=120" : "no-store");
  res.end(JSON.stringify(value));
}
export function createScoresHandler({ env = process.env, rpc = store(env), clock = Date.now } = {}) {
  return async (req, res) => {
    try {
      if (!configured(env) || env.LEADERBOARD_ENABLED === "0") throw problem(503, "The online leaderboard is temporarily unavailable.");
      const url = new URL(req.url, "https://games.givegigs.com");
      const get = req.method === "GET";
      const action = url.searchParams.get("action") || (get ? "board" : "submit");
      if ((!get && req.method !== "POST") || (get ? !["board", "token"].includes(action) : !["submit", "report"].includes(action))) {
        throw problem(405, "Unsupported leaderboard request.");
      }
      let body = {};
      if (!get) {
        if (!req.headers["content-type"]?.startsWith("application/json")) throw problem(415, "Use a JSON request.");
        if (Number(req.headers["content-length"]) > 4096) throw problem(413, "This submission is too large.");
        try { body = typeof req.body === "string" ? JSON.parse(req.body) : req.body; }
        catch { throw problem(400, "Invalid request body."); }
        if (!body || typeof body !== "object" || Array.isArray(body) || JSON.stringify(body).length > 4096) {
          throw problem(400, "Invalid request body.");
        }
      }
      const slug = get ? url.searchParams.get("slug") : body.slug;
      if (!Object.hasOwn(limits, slug)) throw problem(400, "This game has no online leaderboard.");
      const code = (get ? url.searchParams.get("code") : body.code) || null;
      if (code !== null && (typeof code !== "string" || !friendPattern.test(code))) throw problem(400, "Invalid friend code.");
      const secret = env.LEADERBOARD_SECRET;
      const ip = String(req.headers["x-vercel-forwarded-for"] || req.socket?.remoteAddress || "unknown").split(",")[0].trim();
      const actor = hash(secret, "ip", ip);
      const now = clock();

      if (action === "token") return send(res, 200, { v: 1, token: tokenFor(secret, slug, actor, now) });
      if (action === "board") {
        const period = url.searchParams.get("period") || (code ? "friends" : "daily");
        if (!boardPeriods.has(period) || (period === "friends" && !code)) throw problem(400, "Invalid board.");
        const limit = Number(url.searchParams.get("limit") || 25);
        if (!Number.isInteger(limit) || limit < 1 || limit > 25) throw problem(400, "Invalid board limit.");
        const board = await rpc("gg_scores_board", { p_slug: slug, p_period: period, p_code: code, p_limit: limit });
        return send(res, 200, board, period !== "friends");
      }
      if (action === "report") {
        if (typeof body.id !== "string" || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(body.id)) throw problem(400, "Invalid score ID.");
        const report = await rpc("gg_score_report", { p_slug: slug, p_id: body.id, p_actor: actor });
        if (report?.limited) throw problem(429, "Too many reports. Try again later.");
        return send(res, 200, { v: 1, reported: true });
      }
      const claims = checkToken(body.token, secret, slug, actor, now);
      const { score, duration } = body;
      const game = limits[slug];
      if (!Number.isSafeInteger(score) || score < game.minScore || score > game.maxScore ||
          !Number.isFinite(duration) || duration < game.minRunSeconds || duration > (now - claims.now) / 1000 + 2 ||
          now - claims.now < game.minRunSeconds * 1000 || score / duration > game.maxScorePerSecond) {
        throw problem(400, "That score or run time is outside this game's leaderboard limits.");
      }
      const result = await rpc("gg_score_submit", {
        p_slug: slug, p_score: score, p_name: nameFor(body.name), p_actor: actor,
        p_agent: hash(secret, "agent", String(req.headers["user-agent"] || "").slice(0, 1024)),
        p_nonce: claims.nonce, p_code: code, p_duration: duration,
        p_flagged: game.maxScore > 100 && score >= game.maxScore * 0.99
      });
      if (result?.limited) throw problem(429, "Too many submissions. Try again later.");
      return send(res, 200, result);
    } catch (error) {
      return send(res, error.status || 503, {
        v: 1, error: error.status ? error.message : "The leaderboard could not be loaded. Please try again."
      });
    }
  };
}

export default createScoresHandler();
