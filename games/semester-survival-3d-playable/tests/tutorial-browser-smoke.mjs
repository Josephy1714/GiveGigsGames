import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";

const baseUrl=process.env.SS_BASE_URL||"http://127.0.0.1:4173/games/semester-survival-3d-playable/index.html?qa=1";
const out=resolve("games/semester-survival-3d-playable/artifacts/tutorial-qa");
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:["--no-sandbox","--enable-webgl","--ignore-gpu-blocklist","--use-gl=angle","--use-angle=swiftshader"]});
const page=await browser.newPage({viewport:{width:430,height:900},deviceScaleFactor:1,isMobile:true,hasTouch:true});
const pageErrors=[];
page.on("pageerror",error=>pageErrors.push(error.message));
async function waitForGuide(action){await page.waitForFunction(expected=>window.SemesterSurvivalQA?.getState()?.tutorial?.guide?.action===expected,action,{timeout:15000});}
async function waitForHold(){await page.waitForFunction(()=>window.SemesterSurvivalQA&&!window.SemesterSurvivalQA.getState().tutorialHold,undefined,{timeout:10000});}
async function swipe(direction){const points={left:[320,450,80,450],right:[80,450,320,450],up:[215,650,215,350],down:[215,350,215,650]}[direction];await page.evaluate(([x1,y1,x2,y2])=>{const target=document.querySelector("#game"),start=new Touch({identifier:7,target,clientX:x1,clientY:y1}),end=new Touch({identifier:7,target,clientX:x2,clientY:y2});target.dispatchEvent(new TouchEvent("touchstart",{bubbles:true,cancelable:true,touches:[start],changedTouches:[start]}));target.dispatchEvent(new TouchEvent("touchend",{bubbles:true,cancelable:true,touches:[],changedTouches:[end]}));},points);}
async function performLane(action,direction,next){await waitForGuide(action);await waitForHold();await page.waitForFunction(expected=>{const s=window.SemesterSurvivalQA?.getState();return s?.obstacle?.action===expected&&s.obstacle.z>=.68;},action,{timeout:12000});await swipe(direction);await waitForGuide(next);}
async function performTimedAction(action,direction,next){await waitForGuide(action);await waitForHold();await page.waitForFunction(expected=>{const s=window.SemesterSurvivalQA?.getState();return s?.obstacle?.action===expected&&s.obstacle.z>=.7&&s.obstacle.z<=.82;},action,{timeout:15000});await swipe(direction);await waitForGuide(next);}
async function performCollect(direction,next){await waitForGuide("collect");await waitForHold();await page.waitForFunction(()=>window.SemesterSurvivalQA.getState().pickups>0,undefined,{timeout:5000});await swipe(direction);if(next==="complete")await page.waitForFunction(()=>window.SemesterSurvivalQA.getState().tutorial?.state==="complete",undefined,{timeout:15000});else await waitForGuide(next);}
try{
 await page.addInitScript(()=>{if(sessionStorage.getItem("__ssTutorialQAReset")!=="1"){localStorage.clear();sessionStorage.setItem("__ssTutorialQAReset","1");}});
 await page.goto(baseUrl,{waitUntil:"domcontentloaded",timeout:60000});
 await page.waitForFunction(()=>window.SemesterSurvivalQA&&window.__ssCampusOpeningComplete===true,undefined,{timeout:90000});
 await page.waitForFunction(()=>document.querySelector("#ss-game-screens")?.hidden===false,undefined,{timeout:5000}).catch(()=>{});
 const screens=page.locator("#ss-game-screens");
 if(await screens.count()&&await screens.isVisible()){
  await page.screenshot({path:resolve(out,"01-daily-spin-screen.png"),fullPage:false});
  await screens.locator("[data-screen-close]").click({timeout:10000});
  await page.waitForFunction(()=>document.querySelector("#ss-game-screens")?.hidden===true,undefined,{timeout:5000});
 }
 await page.screenshot({path:resolve(out,"02-campus-menu.png"),fullPage:false});
 await page.locator("#ss-menu-play-button").click({timeout:15000});
 await page.waitForFunction(()=>document.querySelector("#game")?.classList.contains("open")&&window.SemesterSurvivalQA.getState().tutorial?.guide?.action==="lane-left",undefined,{timeout:15000});
 await page.waitForFunction(()=>window.SemesterSurvivalQA.getState().trafficActiveCount===0,undefined,{timeout:5000});
 const initialTraffic=await page.evaluate(()=>window.SemesterSurvivalQA.getState().trafficActiveCount);if(initialTraffic!==0)throw new Error("Tutorial playground must suppress ambient traffic; got "+initialTraffic+" vehicles.");
 await page.screenshot({path:resolve(out,"03-first-statue-cue.png"),fullPage:false});
 await performLane("lane-left","left","lane-right");
 await page.screenshot({path:resolve(out,"04-lane-switch.png"),fullPage:false});
 await performLane("lane-right","right","jump");
 await performTimedAction("jump","up","slide");
 await performTimedAction("slide","down","collect");
 await performCollect("right","lane-left");
 await page.waitForFunction(()=>window.SemesterSurvivalQA.getState().tutorial?.state==="trial"&&window.SemesterSurvivalQA.getState().tutorial?.guide?.action==="lane-left",undefined,{timeout:15000});
 const trialUi=await page.evaluate(()=>({panelVisible:document.querySelector("#ss-tutorial-guide")?.classList.contains("is-visible"),panelHidden:document.querySelector("#ss-tutorial-guide")?.hidden,controlsHidden:document.querySelector(".hint")?.hidden,held:window.SemesterSurvivalQA.getState().tutorialHold}));
 if(trialUi.panelVisible||!trialUi.panelHidden||!trialUi.controlsHidden||trialUi.held)throw new Error("Independent trial must have no tutorial panel, no control legend and no pause: "+JSON.stringify(trialUi));
 await page.screenshot({path:resolve(out,"05-independent-skills-check.png"),fullPage:false});
 await performLane("lane-left","left","lane-right");
 await performLane("lane-right","right","jump");
 await performTimedAction("jump","up","slide");
 await performTimedAction("slide","down","collect");
 await performCollect("left","complete");
 await page.waitForFunction(()=>window.SemesterSurvivalQA.getState().tutorial?.state==="complete"&&window.SemesterSurvivalQA.getState().tutorialVictory,undefined,{timeout:15000});
 await page.waitForFunction(()=>{const state=window.SemesterSurvivalQA.getState();return state.tutorialVictoryElapsed>=.7&&state.tutorialVictoryElapsed<2.2;},undefined,{timeout:5000});
 await page.screenshot({path:resolve(out,"06-tutorial-fireworks.png"),fullPage:false});
 await page.waitForFunction(()=>window.SemesterSurvivalQA.getState().tutorialVictoryReady,undefined,{timeout:10000});
 await page.screenshot({path:resolve(out,"07-tutorial-complete-cta.png"),fullPage:false});
 await page.locator("#ss-tutorial-enter").click({timeout:10000});
 await page.waitForFunction(()=>window.SemesterSurvivalQA.getState().environmentId==="semester-one-campus"&&window.SemesterSurvivalQA.getState().rendererEnvironment==="semester-one-campus"&&window.SemesterSurvivalQA.getState().campusRoadLoaded&&window.SemesterSurvivalQA.getState().trafficActiveCount>0,undefined,{timeout:20000});
 await page.screenshot({path:resolve(out,"08-semester-one-campus-road.png"),fullPage:false});
 await page.reload({waitUntil:"domcontentloaded"});
 await page.waitForFunction(()=>window.SemesterSurvivalQA&&window.__ssCampusOpeningComplete===true,undefined,{timeout:90000});
 await page.waitForFunction(()=>document.querySelector("#ss-game-screens")?.hidden===false,undefined,{timeout:5000}).catch(()=>{});
 const reloadScreens=page.locator("#ss-game-screens");
 if(await reloadScreens.count()&&await reloadScreens.isVisible()){
  await reloadScreens.locator("[data-screen-close]").click({timeout:10000});
  await page.waitForFunction(()=>document.querySelector("#ss-game-screens")?.hidden===true,undefined,{timeout:5000});
 }
 await page.locator("#ss-menu-play-button").click({timeout:15000});
 await page.waitForFunction(()=>{const state=window.SemesterSurvivalQA.getState();return state.environmentId==="semester-one-campus"&&state.tutorial===null&&state.campusRoadLoaded;},undefined,{timeout:20000});
 await page.screenshot({path:resolve(out,"09-reload-skips-tutorial.png"),fullPage:false});
 await page.reload({waitUntil:"domcontentloaded"});
 await page.waitForFunction(()=>window.SemesterSurvivalQA&&window.__ssCampusOpeningComplete===true,undefined,{timeout:90000});
 await page.waitForFunction(()=>document.querySelector("#ss-game-screens")?.hidden===false,undefined,{timeout:5000}).catch(()=>{});
 const replayScreens=page.locator("#ss-game-screens");
 if(await replayScreens.count()&&await replayScreens.isVisible()){
  await replayScreens.locator("[data-screen-close]").click({timeout:10000});
  await page.waitForFunction(()=>document.querySelector("#ss-game-screens")?.hidden===true,undefined,{timeout:5000});
 }
 await page.locator('[data-ss-menu-page="settings"]').click({timeout:10000});
 await page.waitForFunction(()=>document.querySelector("#ss-game-screens")?.hidden===false,undefined,{timeout:10000});
 await page.screenshot({path:resolve(out,"10-settings-replay-option.png"),fullPage:false});
 await page.locator("#ss-game-screens #ss-replay-tutorial").click({timeout:10000});
 await page.waitForFunction(()=>{const state=window.SemesterSurvivalQA.getState();return state.environmentId==="tutorial-playground"&&state.tutorial?.guide?.action==="lane-left";},undefined,{timeout:15000});
 await page.screenshot({path:resolve(out,"11-settings-replay-starts-tutorial.png"),fullPage:false});
 if(pageErrors.length)throw new Error("Browser page errors: "+pageErrors.join(" | "));
 console.log(JSON.stringify({status:"passed",pageErrors,screenshots:["01-daily-spin-screen.png","02-campus-menu.png","03-first-statue-cue.png","04-lane-switch.png","05-independent-skills-check.png","06-tutorial-fireworks.png","07-tutorial-complete-cta.png","08-semester-one-campus-road.png","09-reload-skips-tutorial.png","10-settings-replay-option.png","11-settings-replay-starts-tutorial.png"],finalState:await page.evaluate(()=>window.SemesterSurvivalQA.getState())},null,2));
}catch(error){
 await page.screenshot({path:resolve(out,"failure.png"),fullPage:false}).catch(()=>{});
 console.error("Tutorial browser smoke failed:",error);
 console.error("Current state:",await page.evaluate(()=>window.SemesterSurvivalQA?.getState?.()).catch(()=>null));
 throw error;
}finally{await browser.close();}
