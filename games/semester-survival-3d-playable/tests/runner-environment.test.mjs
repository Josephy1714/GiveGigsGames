import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const html=readFileSync(fileURLToPath(new URL("../index.html",import.meta.url)),"utf8");
const renderer=readFileSync(fileURLToPath(new URL("../src/three/runner-three-renderer.js",import.meta.url)),"utf8");
const screens=readFileSync(fileURLToPath(new URL("../game-ui-aaa.js",import.meta.url)),"utf8");
test("Tutorial and Semester One share the original road while Semester One keeps campus scenery",()=>{
 assert.match(html,/environmentId:save\.tutorialComplete\?"semester-one-campus":"tutorial-playground"/);
 assert.match(html,/ss-tutorial-enter/);
 assert.match(renderer,/CAMPUS_URL=new URL\("\.\.\/\.\.\/assets\/campus\/university-campus%20\(1\)\.glb"/);
 assert.match(renderer,/campusGround\.visible=false/);
 assert.match(renderer,/campusRoadSource="legacy-procedural-road"/);
 assert.match(renderer,/let laneX=\[\.\.\.PLAYGROUND_LANE_X\]/);\n assert.match(renderer,/laneX=\[\.\.\.PLAYGROUND_LANE_X\]/);
 assert.match(renderer,/CAMPUS_DECORATION_TO_REMOVE=\/\(tree\|palm\|plant\|shrub\|vegetation\|foliage\|car\|vehicle\|bus\|truck\|van\|motorcycle\)\/i/);
 assert.match(renderer,/if\(node\.name&&CAMPUS_DECORATION_TO_REMOVE\.test\(node\.name\)\)node\.visible=false/);
 assert.match(renderer,/for\(let i=0;i<16;i\+\+\)\{tree\(world,-10\.8/);
 assert.match(renderer,/const trafficSpecs=\[/);
 assert.doesNotMatch(renderer,/outwardShift|roadBoundsOverlap/);
 assert.match(renderer,/world\.visible=true;repeatWorld\.visible=true/);
 assert.match(renderer,/dataset\.activeEnvironment=campusMode\?"semester-one-campus":"tutorial-playground"/);
});
test("tutorial completion stops the run and unlocks the Semester One entry control",()=>{
 assert.match(html,/g\.tutorialVictory=true;g\.tutorialVictoryReady=true;g\.tutorialHold=true;g\.on=false;cancelAnimationFrame\(raf\)/);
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
 assert.match(html,/visible=!!\(state\.guide&&state\.guide\.mode!=="trial"\)\|\|victory|visible=!!\(\(state\.guide&&state\.guide\.mode!=="trial"\)\|\|victory\)/);
});


test("a failed tutorial move stops the run and exposes a restart instead of dragging the obstacle along",()=>{
 assert.match(html,/g\.pendingFinish="TUTORIAL FAILED"/);
 assert.match(html,/g\.speed=0;g\.inv=999/);
 assert.match(html,/o\.hitHold=Infinity/);
 assert.match(html,/\$\("#retry"\)\.textContent="RESTART TUTORIAL →"/);
 assert.match(html,/tutorialAwareFinish\(false,why\)/);
});

test("the independent skills check records lane, jump and slide actions immediately without spawning more hurdles",()=>{
 assert.match(html,/if\(state\.guide\.mode==="trial"\)\{g\.tutorialPendingAction=null;tutorial\.record\(action\);\}/);
 assert.match(html,/trialAction=state\.guide\.mode==="trial";if\(trialAction\)\{g\.jump=0;g\.slide=0;g\.slidePhase=null;\}/);
 assert.match(html,/if\(trialAction\)tutorial\.record\(k\)/);
 assert.match(html,/state\.guide\.mode!=="trial"&&\(a==="jump"/);
});
