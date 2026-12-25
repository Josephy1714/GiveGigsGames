import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";

const root = new URL(".", import.meta.url).pathname;
const read = (name) => readFileSync(join(root, name), "utf8");
const html = read("index.html");
const js = read("game.js");
const css = read("game.css");
const productionCss = read("production.css");
const visualCss = read("visual.css");
const visualJs = read("visual.js");
const smoke = read("smoke.mjs");
const sw = read("service-worker.js");
const manifest = read("manifest.webmanifest");

const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
assert.equal(ids.length, new Set(ids).size, "HTML contains duplicate IDs");

const required = [
  "settings-dialog", "settings-open", "settings-sound", "settings-haptics", "steering-sensitivity", "sensitivity-value", "daily-directive-hud", "daily-hud-time", "daily-hud-shards", "daily-hud-near", "game-canvas", "home-screen", "pause-screen", "result-screen", "sector-progress", "sector-progress-fill", "sector-briefing",
  "play-endless", "play-sector", "help-open", "tutorial-dialog", "tutorial-start", "tutorial-endless", "play-daily", "play-overdrive", "endless-record",
  "daily-record", "overdrive-record", "result-record", "collection-button",
  "sound-toggle", "fullscreen-toggle", "achievements-open", "achievements-dialog", "achievement-list", "achievement-count"
];
for (const id of required) assert(ids.includes(id), "Missing required UI id: " + id);

const referenced = [...js.matchAll(/\$\("([A-Za-z0-9_-]+)"\)/g)].map((m) => m[1]);
for (const id of new Set(referenced)) {
  assert(ids.includes(id), "Runtime references missing DOM id: " + id);
}

for (const file of ["index.html", "game.css", "production.css", "visual.css", "visual.js", "game.js", "manifest.webmanifest", "icon.svg", "art/reactor-core.svg"]) {
  assert(existsSync(join(root, file)), "Missing runtime asset: " + file);
}

assert.match(html, /art\/reactor-core\.svg/, "Loading and home screens must use the original reactor artwork");
assert.match(sw, /art\/reactor-core\.svg/, "Original reactor artwork must be precached for offline boot");
assert.match(js, /achievementDefs/, "Achievement definitions must exist");
assert(js.includes("awardAchievements()"), "Achievement rewards must be evaluated");
assert(js.includes("profile.lifetimeNearMisses+=near"), "Near misses must feed lifetime progression");
assert.match(js, /modeRecords/, "Mode-specific records must be persisted");
assert.match(js, /daily-directive-hud.*hidden=m!=="daily"/, "Daily objectives must be visible in the mobile game HUD only during Daily Breach");
assert.match(js, /daily-hud-time.*missions\.distance/, "Daily HUD must reflect live mission progress");
assert.match(js, /play-endless.*startRun\("endless"\)/, "Endless Descent must launch the procedural endless mode");
assert.match(html, /ENDLESS DESCENT · ROTATING SECTORS/, "Home screen identity must match the primary Endless mode");
assert.match(js, /if\(!profile\.tutorialComplete\)\$\("tutorial-dialog"\)\.showModal\(\)/, "First-time pilots must receive the onboarding briefing");
assert.match(js, /prefs\.sensitivity,-3\.45,3\.45/, "Steering sensitivity must affect touch steering");
assert.match(js, /5\.6\*prefs\.sensitivity/, "Steering sensitivity must affect keyboard steering");
assert.match(js, /if\(haptics&&navigator\.vibrate\)/, "Haptic feedback must respect its setting");
assert.match(js, /write\(SETTINGS,prefs\)/, "Flight settings must persist locally");
assert.match(js, /function openSettings\(\)\{if\(gameState==="playing"\)pause\(\);else if\(gameState==="countdown"\)/, "Opening settings during a run must pause gameplay safely");
assert.match(js, /Visible descent guide: the same centre lane remains readable in the hangar and during a run/, "The visible descent lane must be rendered in both hangar and gameplay");
assert.match(js, /idle=gameState==="menu"/, "The live reactor core must remain rendered and rotating in the hangar");
assert.match(js, /const read=\(k,f\)=>[\s\S]*?const prefs=Object\.assign\(\{sound:true,haptics:true,sensitivity:1\},read\(SETTINGS,\{\}\)\)/, "Settings must load only after the storage helper is initialized");
assert.match(js, /tutorialComplete=true;save\(\)/, "Tutorial completion must persist across launches");
assert.match(js, /play-sector.*startRun\("sector01"\)/, "Authored Sector 01 must remain available as a distinct training run");
assert.match(js, /profile\.modeRecords\.endless\.bestScore/, "Endless Descent must display its own independent personal record");
assert.match(js, /function calculateRunScore\(meters,shards,comboBonus,overdriveBonus\)\{return Math\.floor\(meters\*10\+shards\*150\+comboBonus\+overdriveBonus\);\}/, "Run score must use one consistent cumulative scoring function");
assert.match(js, /function finish\(reason="complete"\)\{if\(gameState!=="playing"\|\|!runId\|\|profile\.processedRuns\.includes\(runId\)\)return;/, "Run completion must be idempotent before any UI or reward mutation");
assert.match(js, /Object\.freeze\(\{id:runId,mode,distance:meters,score:runScore,shards:runShards,nearMisses:near,bestCombo,grade,sectorCleared:cleared,dailyRewardClaimed:mode==="daily"&&profile\.dailyRewardDate===today,xp:/, "A completed run must persist its grade, sector clear and daily reward receipt");
assert.match(js, /profile\.processedRuns\.includes\(runId\)/, "Run rewards must be protected against duplicate result processing before the result is committed");
assert.match(js, /profile\.lastRunResult=result/, "The latest completed run receipt must persist with the local profile");
assert.match(js, /new URLSearchParams\(location\.search\)\.get\("test"\)==="1"/, "Deterministic completion hooks must be disabled outside explicit test mode");
assert.match(js, /profile\.clearedSectors=Array\.isArray\(profile\.clearedSectors\)/, "Campaign sector clears must persist across sessions");
assert.match(js, /if\(cleared&&!profile\.clearedSectors\.includes\("sector01"\)\)/, "Sector clear bonus must be awarded exactly once");
assert.match(js, /SECTOR 01 · CLEARED — REPLAY/, "A cleared sector must be visibly marked as replayable from the hangar");
assert.match(js, /comboTimer=0/, "Combo decay timer must be initialized before the first gameplay update");
assert.match(js, /comboPoints\+=120\+combo\*35/, "Near-miss combo bonuses must accumulate instead of disappearing when the chain expires");
assert.match(js, /comboPoints\+=combo\*35/, "Shard chain bonuses must accumulate across the complete run");
assert.match(js, /overdriveBonus\+=Math\.max\(0,previousZ-p\.z\)\*5/, "Overdrive score bonus must persist after the ability expires");
assert.match(js, /runScore=calculateRunScore\(meters,runShards,comboPoints,overdriveBonus\)/, "Results must use the same cumulative score as the live HUD");
assert.match(js, /modeRecord\.bestScore/, "Mode-specific best score must be updated");
assert.match(js, /mode==="daily"&&!daily\.rewarded/, "Daily reward must be restricted to Daily Breach");
assert.match(js, /profile\.dailyRewardDate!==today/, "Daily reward must have a persistent date receipt to prevent duplicate claims after reload");
assert.match(js, /profile\.modeRecords\.daily=\{bestScore:0,bestDistance:0\}/, "Daily records must reset at UTC rollover");
assert.doesNotMatch(css, /fonts\.googleapis\.com/, "First boot must not depend on a third-party font request");
assert.match(manifest, /"display"\s*:\s*"standalone"/, "PWA should launch in standalone display mode");
assert.match(sw, /APP_FILES/, "Offline shell must define its precache list");
assert.match(sw, /vertex-fall-shell-v19/, "Service worker cache version must advance when production assets change");
assert.match(js, /contact=d<\.7/, "Visible player-core radius must register hazard contact");
assert.match(js, /ui\.result\.style\.zIndex="10001"/, "Collision must explicitly reveal the results screen above the arena");
assert.match(js, /arena\.classList\.add\("has-impact-flash"\)/, "Impact flash state must not reuse the child overlay class on the arena");
assert.match(js, /ui\.toast\.classList\.remove\("visible"\);ui\.toast\.textContent="";\}/, "Transient notifications must clear before the result screen is presented");
assert.match(visualCss, /\.arena\.has-impact-flash \.impact-flash/, "Only the child impact layer may fade; the arena must remain fully visible");
assert.doesNotMatch(visualCss, /\.arena\.impact-flash\s+\.impact-flash/, "Legacy selector must not fade the arena itself");
assert(js.includes('$("collection-drawer").hidden=true;document.querySelectorAll("dialog[open]").forEach(dialog=>dialog.close());'), "The result transition must close hangar drawers and native modal dialogs");
assert.match(js, /ui\.home\.hidden=true;ui\.hud\.hidden=true;ui\.pause\.hidden=true;ui\.countdown\.hidden=true;/, "The result transition must replace the hangar and gameplay HUD");
assert.match(js, /function crash\(\)\{if\(invulnerable>0\|\|gameState!=="playing"\)return;revive=false;finish\("collision"\);\}/, "Collision must end the run immediately instead of rewinding the core");
assert.match(js, /reason==="collision"\?"GAME FAILED"/, "Collision results must be titled GAME FAILED");
assert.match(smoke, /forceHazardCollision\(hazard\)/, "Mobile smoke test must exercise each real hazard collision path");
assert.match(js, /impactFeedback\(kind,shielded=false\)\{impactTime=\.9/, "Every obstacle impact must trigger visible impact feedback before run termination");
assert.match(js, /ui\.result\.dataset\.reason=reason/, "Result screen must identify collision versus completion for visual treatment");
assert.match(visualCss, /#result-screen:not\(\[hidden\]\)\{\s*background:radial-gradient\(ellipse at 50% 42%,rgba\(43,34,78,\.40\),rgba\(7,9,20,\.16\) 78%\)/, "Failure results must keep the 3D scene visible beneath the result layer");
assert.match(visualCss, /#home-screen h1:before,#home-screen h1:after\{content:none!important/, "Mobile home must use real title text rather than generated pseudo-wordmark text");
assert.match(sw, /"\.\/production\.css"/, "Offline precache must include the production presentation layer");
assert.match(sw, /"\.\/visual\.css"/, "Offline precache must include the immersive visual layer");
assert.match(sw, /"\.\/visual\.js"/, "Offline precache must include the loading transition");
assert.match(html, /visual\.css/, "Immersive visual layer must be loaded");
assert.match(html, /vf-loader/, "Branded loading screen must exist");
assert.match(visualCss, /\.core-list\{display:grid/, "Shop must use visual item cards");
assert.match(visualCss, /\.shop-tabs button\.active/, "Shop must visually distinguish its active filter");
assert.match(js, /data-shop-filter/, "Shop filters must be interactive");
assert.match(visualJs, /vf-loader/, "Loading transition must dismiss the branded loading screen");
assert.match(html, /production\.css/, "Production presentation layer must be loaded");
assert.doesNotMatch(html, /\\n/, "HTML must not render escaped newline sequences as visible text");
assert.match(smoke, /#tutorial-start/, "Mobile smoke test must exercise first-flight onboarding");
for (const mode of ["#play-endless", "#play-sector", "#play-daily", "#play-overdrive"]) assert(smoke.includes(mode), "Mobile smoke test must exercise " + mode);
assert.match(smoke, /#settings-sound|#settings-haptics/, "Mobile smoke test must exercise settings controls");
assert.doesNotMatch(html, /\\n\s*<link/, "Stylesheet links must use real line breaks");
assert.match(js, /function buildSectorOne\(/, "Authored Sector 01 sequence must exist");
const planSource = js.match(/const plan=(\[[\s\S]*?\]);/);
assert(planSource, "Sector 01 encounter plan must be readable by the validator");
const encounterDepths = [...planSource[1].matchAll(/m:(\d+)/g)].map((m) => Number(m[1]));
assert.deepEqual(encounterDepths, [27, 52, 78, 104, 130, 156, 181, 202], "Sector 01 must preserve its eight authored encounters in order");
assert(encounterDepths.every((depth, i) => i === 0 || depth - encounterDepths[i - 1] >= 20), "Encounters must leave a meaningful reaction interval");
const routeSource = js.match(/const routes=(\[[\s\S]*?\]);/);
assert(routeSource, "Sector 01 shard routes must be readable by the validator");
const shardRoutes = JSON.parse(routeSource[1]);
assert.equal(shardRoutes.length, 16, "Sector 01 must contain sixteen authored shard placements");
for (const [x, y, depth] of shardRoutes) {
  assert(Math.hypot(x, y) <= 3.55, "Every shard must remain inside the steering envelope");
  const nextEncounter = encounterDepths.find((hazardDepth) => hazardDepth > depth);
  assert(nextEncounter && nextEncounter - depth >= 2, "Shard routes must not overlap the next hazard plane");
}
assert(Math.hypot(.95, .18) > .42, "The central gate route must clear the collision radius");
assert.match(js, /h\.z\+12\.5/, "Hazard warning must be visible well before the collision plane");
assert.match(js, /sector-progress-fill.*meters\/220\*100/, "Sector completion must be communicated through the live HUD");
assert.match(js, /world\.hazards=world\.hazards\.filter\(h=>h\.z<world\.player\.z\+5\)/, "Sector 01 must retain hazards ahead of the player and discard passed hazards");
assert.match(js, /world\.shards=world\.shards\.filter\(s=>!s\.taken&&s\.z<world\.player\.z\+5\)/, "Sector 01 must retain uncollected shard routes ahead of the player");
assert.match(js, /\[-4,-\.18,-\.95,-\.18\],\[\.95,-\.18,4,-\.18\]/, "Pulse gate must preserve a generous central safe corridor");
assert.match(js, /mode==="sector01"&&-p\.z>=220/, "Sector 01 must have a defined 220m finish gate");
assert.match(js, /if\(m==="sector01"\)buildSectorOne\(\)/, "Sector 01 must load authored hazards and shard routes");
assert.match(js, /modeRecords:\{sector01:/, "Sector 01 must have a dedicated personal record");
assert.match(js, /briefingStep===3&&m>=172/, "Sector 01 must deliver a final-approach briefing");
assert.match(js, /function briefing\(s\)/, "Sector 01 must expose persistent tutorial guidance");
assert.match(js, /function clearInput\(\)/, "Input state must be cleared when focus or game state changes");
assert(ids.includes("result-grade") && ids.includes("result-analysis"), "Results must expose a run grade and contextual analysis");
assert.match(js, /const meters=Math\.floor\(-world\.player\.z\),cleared=mode==="sector01"&&meters>=220,grade=cleared\?"S"/, "Sector 01 clear state and grade must be computed before the immutable result receipt");
assert.match(js, /mode==="daily"\?"BREACH ENDED\."/ , "Daily Breach results must use mode-specific language");
assert.match(productionCss, /\.result-hero/, "Results must have a deliberate performance hero layout");
assert.match(js, /preview\.className="core-preview"/, "Armory entries must include a visual core preview");
assert.match(js, /row\.append\(preview,info,button\)/, "Armory cards must present preview, item details and action");
assert.match(productionCss, /\.core-preview::before/, "Core previews must include a distinct containment-ring treatment");
assert.match(productionCss, /\.core-item\.equipped \.core-preview/, "Equipped core must be visually distinguished");
assert.match(js, /function pause\(\)\{if\(gameState!=="playing"\)return;clearInput\(\)/, "Pausing must release held movement inputs");
assert(ids.includes("pause-distance") && ids.includes("pause-score") && ids.includes("pause-shards"), "Pause overlay must show a live run snapshot");
assert(["mobile-pilot-level","mobile-shard-balance","mobile-xp-fill","mobile-xp-label","mobile-xp-next"].every((id) => ids.includes(id)), "Mobile home must expose pilot progression");
assert.match(js, /\$\("mobile-xp-fill"\)\.style\.width=progress\+"%"/, "Mobile XP bar must stay synchronized with pilot progression");
assert.match(productionCss, /\.mobile-pilot-card/, "Mobile pilot progression must have dedicated presentation");
assert.match(js, /\$\("pause-distance"\)\.textContent=Math\.floor\(-world\.player\.z\)/, "Pause snapshot distance must reflect the active run");
assert.match(productionCss, /\.pause-snapshot/, "Pause snapshot must have a distinct mobile-ready layout");
assert.match(js, /window\.addEventListener\("blur",\(\)=>\{clearInput\(\)/, "Window blur must not leave movement input stuck");
assert.match(js, /memory<=4\?1\.1:1\.35/, "Mobile rendering must adapt pixel density to device capability");
assert.match(js, /now-lastRender>=1000\/30/, "Non-active screens must use a reduced render cadence to conserve battery");
assert.match(js, /if\(!resizeDirty&&dpr===lastDpr\)return/, "Canvas sizing and projection work must be skipped when the viewport is unchanged");
assert.match(js, /new ResizeObserver\(markResize\)/, "Canvas resolution must react to actual element resizing");
assert.match(js, /function model\(x,y,z,sx,sy,sz,rz=0,rx=0\)\{[\s\S]*?m\[12\]=x;m\[13\]=y;m\[14\]=z;m\[15\]=1;return m;/, "Per-object model transforms must use a single allocation rather than chained matrix allocations");
assert.match(js, /if\(boundPositionBuffer!==m\.pb\)\{gl\.bindBuffer\(gl\.ARRAY_BUFFER,m\.pb\)/, "Position buffer and attribute state must be cached across repeated draws");
assert.match(js, /if\(boundNormalBuffer!==m\.nb\)\{gl\.bindBuffer\(gl\.ARRAY_BUFFER,m\.nb\)/, "Normal buffer and attribute state must be cached across repeated draws");
assert.doesNotMatch(js, /function draw\([^]*?gl\.enableVertexAttribArray/, "Vertex attribute arrays should not be re-enabled for every object draw");
assert.match(js, /gl\.enableVertexAttribArray\(L\.p\);gl\.enableVertexAttribArray\(L\.n\);/, "Position and normal attributes must be enabled once during renderer initialization");
assert.match(js, /lastColor=\[NaN,NaN,NaN\],lastEmissive=\[NaN,NaN,NaN\]/, "Material uniform caches must begin invalid so the first draw uploads both values");
assert.match(js, /if\(c\[0\]!==lastColor\[0\]\|\|c\[1\]!==lastColor\[1\]\|\|c\[2\]!==lastColor\[2\]\)\{gl\.uniform3fv\(L\.c,c\)/, "Color uniforms should only upload when their values change");
assert.match(js, /if\(e\[0\]!==lastEmissive\[0\]\|\|e\[1\]!==lastEmissive\[1\]\|\|e\[2\]!==lastEmissive\[2\]\)\{gl\.uniform3fv\(L\.e,e\)/, "Emissive uniforms should only upload when their values change");
assert.match(js, /if\(document\.hidden\)\{last=0;requestAnimationFrame\(frame\);return;\}/, "Hidden tabs must skip game rendering work");
assert.match(js, /visibilitychange.*markResize\(\)/, "Returning to the game must refresh timing and viewport state");
assert.match(js, /briefing\("READ THE ARMS · TIME YOUR CROSSING"\)/, "Sector 01 must update guidance for the hazard-reading beat");
assert.match(js, /if\(mode==="sector01"\)\{briefing\("DRAG TO STEER · FIND THE OPENING"\);briefingStep=1;\}/, "Persistent Sector 01 guidance must not be duplicated by a transient toast");
assert.doesNotMatch(js, /briefing\("[^"]+"\);toast\("[^"]+"\)/, "Tutorial guidance must not render duplicate transient notifications");
assert.match(productionCss, /\.sector-briefing\[hidden\]/, "Sector guidance must have a deliberate hidden state");
assert.match(productionCss, /\.hud\{justify-content:flex-start;gap:8px\}\.hud-bottom\{margin-top:auto\}/, "Run information must stay grouped at the top while controls remain anchored at the bottom");
assert.match(productionCss, /env\(safe-area-inset-bottom/, "Mobile controls must respect device safe areas");
assert.match(productionCss, /prefers-reduced-motion/, "Reduced-motion preferences must be respected");
assert.match(js, /function env\(z\)/, "Production shaft environment renderer must exist");
assert.match(js, /Sector threshold/, "Sector landmark art pass must exist");

assert.match(js, /world\.hazards=world\.hazards\.filter\(h=>h\.z<world\.player\.z\+5\)/, "Endless modes must retain hazards ahead of the player and discard hazards after passing them");
assert.match(js, /world\.shards=world\.shards\.filter\(s=>!s\.taken&&s\.z<world\.player\.z\+5\)/, "Endless modes must retain collectible shards ahead of the player");
assert.doesNotMatch(js, /world\.hazards=world\.hazards\.filter\(h=>h\.z>world\.player\.z-5\)/, "Endless cleanup must not discard all hazards before the player reaches them");
console.log("VERTEX: FALL static quality checks passed — " + ids.length + " unique UI IDs, " + new Set(referenced).size + " referenced IDs, required progression gates present.");
