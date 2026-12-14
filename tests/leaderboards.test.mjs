import assert from "node:assert/strict";
import { test } from "node:test";
import { createScoresHandler } from "../api/scores.mjs";

const env = {
  LEADERBOARD_SUPABASE_URL: "https://scores.example.com",
  LEADERBOARD_SUPABASE_SERVICE_KEY: "test",
  LEADERBOARD_SECRET: "local test secret with at least 32 bytes"
};
function fixture(reply = { v: 1, entries: [], you: { rank: 1, score: 100 } }, config = env) {
  const calls = [];
  let now = 1_000_000;
  const handler = createScoresHandler({ env: config, clock: () => now,
    rpc: async (...args) => { calls.push(args); return reply; } });
  async function call(url, body, actor = "192.0.2.10") {
    const headers = {};
    const res = { setHeader: (name, value) => { headers[name] = value; },
      end: (value) => { res.data = JSON.parse(value); } };
    await handler({ url, method: body ? "POST" : "GET", headers: {
      "content-type": "application/json", "x-vercel-forwarded-for": actor, "user-agent": "test browser"
    }, body }, res);
    return { status: res.statusCode, data: res.data, headers };
  }
  return { call, calls, advance(ms) { now += ms; } };
}

test("public boards cache while friends and tokens stay uncached", async () => {
  const { call, calls } = fixture();
  const first = await call("/api/scores?slug=neonbreaker&period=weekly");
  assert.match(first.headers["Cache-Control"], /s-maxage=30/);
  assert.deepEqual(calls[0], ["gg_scores_board", { p_slug: "neonbreaker", p_period: "weekly", p_code: null, p_limit: 25 }]);
  const second = await call("/api/scores?slug=neonbreaker&code=GG-ABCDEFG2");
  assert.equal(second.headers["Cache-Control"], "no-store");
  assert.equal(calls[1][1].p_period, "friends");
  assert.equal((await call("/api/scores?slug=neonbreaker&period=friends")).status, 400);
});

test("validated runs submit only salted actor identifiers and ignore a client-supplied period", async () => {
  const { call, calls, advance } = fixture();
  const slug = "neonsnake";
  const { data: { token } } = await call("/api/scores?action=token&slug=" + slug);
  advance(2500);
  const score = { slug, token, name: "Player-19", score: 100, duration: 2, code: "GG-ABCDEFG2", period: "yesterday" };
  assert.equal((await call("/api/scores", score)).status, 200);
  const [[method, stored]] = calls;
  assert.equal(method, "gg_score_submit");
  assert.equal(stored.p_score, 100);
  assert.equal(stored.p_code, score.code);
  assert.equal(stored.p_actor.length, 43);
  assert.equal(stored.p_agent.length, 43);
  assert.doesNotMatch(JSON.stringify(stored), /192\.0\.2\.10|test browser|yesterday/);
  assert.equal((await call("/api/scores", score, "192.0.2.12")).status, 400);
  assert.equal((await call("/api/scores", { ...score, token: token.slice(0, -1) + (token.endsWith("A") ? "B" : "A") })).status, 400);
  assert.equal((await call("/api/scores", { ...score, score: 300000 })).status, 400);
  assert.equal((await call("/api/scores", { ...score, duration: 0.3 })).status, 400);
  assert.equal((await call("/api/scores", { ...score, name: "Admin123" })).status, 400);
  assert.equal((await call("/api/scores", { ...score, name: "F-u-c-k" })).status, 400);
  advance(1_800_000);
  assert.equal((await call("/api/scores", score)).status, 400);
  assert.equal(calls.length, 1);
});

test("reports use the score UUID and respect storage rate limits", async () => {
  const { call, calls } = fixture({ limited: true });
  const id = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
  const response = await call("/api/scores?action=report", { id, slug: "neonbreaker" });
  assert.equal(response.status, 429);
  assert.equal(calls[0][0], "gg_score_report");
  assert.equal(calls[0][1].p_id, id);
  assert.equal((await call("/api/scores?action=report", { id: "not-a-uuid", slug: "neonbreaker" })).status, 400);
  assert.equal((await fixture(null, {}).call("/api/scores?slug=neonbreaker")).status, 503);
});
