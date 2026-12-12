import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const html=readFileSync(fileURLToPath(new URL("../index.html",import.meta.url)),"utf8");
const renderer=readFileSync(fileURLToPath(new URL("../src/three/runner-three-renderer.js",import.meta.url)),"utf8");
const screens=readFileSync(fileURLToPath(new URL("../game-ui-aaa.js",import.meta.url)),"utf8");
test("first-run onboarding uses the old road and post-tutorial gameplay selects the campus road",()=>{
 assert.match(html,/environmentId:save\.tutorialComplete\?"semester-one-campus":"tutorial-playground"/);
 assert.match(html,/ss-tutorial-enter/);
 assert.match(renderer,/CAMPUS_URL=new URL\("\.\.\/\.\.\/assets\/campus\/university-campus%20\(1\)\.glb"/);
 assert.match(renderer,/dataset\.activeEnvironment=campusMode\?"semester-one-campus":"tutorial-playground"/);
});
test("tutorial celebration holds the run and offers Semester One only after its sequence",()=>{
 assert.match(html,/g\.tutorialVictoryReady=false/);
 assert.match(html,/g\.tutorialVictoryAnimAt/);
 assert.match(html,/g\.tutorialVictoryReady=true/);
 assert.match(html,/enter\.hidden=!\(victory&&g\.tutorialVictoryReady\)/);
});

test("the visible options screen wires the replay tutorial control to the saved replay action",()=>{
 assert.match(html,/id="ss-replay-tutorial"/);
 assert.match(html,/SFXMint Small Group Crowd Applause 58.*CC0 1\.0/);
 assert.match(html,/University Campus.*CC BY 4\.0/);
 assert.match(html,/\$\("#ss-replay-tutorial"\)\.onclick=\(\)=>\{save\.tutorialComplete=false;saveNow\(\);start\(\);\}/);
 assert.match(screens,/const replay=\$\("#ss-replay-tutorial",dest\);replay\?\.addEventListener\("click",\(\)=>\{close\(\);setTimeout\(\(\)=>original\("#ss-replay-tutorial"\)\?\.click\(\),220\);\}\)/);
});

test("tutorial playground suppresses ambient traffic and vehicle collision checks",()=>{
 assert.match(renderer,/if\(g\.environmentId==="tutorial-playground"\)return false/);
 assert.match(renderer,/traffic\.forEach\(vehicle=>\{vehicle\.visible=false;\}\)/);
});

test("the independent skills check removes the always-on control legend as well as tutorial arrows",()=>{
 assert.match(html,/controlsHint\.hidden=!!\(state\.guide\?\.mode==="trial"\|\|victory\)/);
 assert.match(html,/visible=!!\(state\.guide&&state\.guide\.mode!=="trial"\)\|\|victory/);
 assert.match(html,/panel\.hidden=trial&&!victory/);
});

test("coin collection lessons seed an adjacent lane and require entering it",()=>{
 assert.match(html,/const coinLane=g\.tutorialPendingAction==="collect"\?g\.lane:Math\.max\(0,Math\.min\(2,g\.lane\+\(state\.guide\.laneDelta\|\|0\)\)\)/);
 assert.match(html,/!o\.tutorial&&Math\.abs\(o\.lane-g\.lane\)===1/);
 assert.match(renderer,/guide\.action==="collect"\?clamp\(\(g\.lane\?\?1\)\+\(guide\.laneDelta\|\|0\),0,2\)/);
});
