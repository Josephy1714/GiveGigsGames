import test from "node:test";
import assert from "node:assert/strict";
import { createTempleTutorial } from "../src/tutorial/temple-tutorial.js";

test("tutorial starts with a brief statue cue and a live left arrow",()=>{
 const states=[];const tutorial=createTempleTutorial({onChange:s=>states.push(s)});
 let state=tutorial.snapshot();
 assert.equal(state.state,"guided");
 assert.equal(state.guide.action,"lane-left");
 assert.equal(state.holdActive,true);
 tutorial.update(1.1);
 state=tutorial.snapshot();
 assert.equal(state.holdActive,false);
 assert.equal(state.guide.instruction,"SWIPE LEFT");
});

test("wrong inputs do not advance the lesson; correct actions advance in order",()=>{
 const tutorial=createTempleTutorial();
 tutorial.update(1.1);
 assert.equal(tutorial.record("jump").accepted,false);
 assert.equal(tutorial.snapshot().index,0);
 assert.equal(tutorial.record("lane-left").accepted,true);
 assert.equal(tutorial.snapshot().guide.action,"lane-right");
 assert.equal(tutorial.snapshot().holdActive,true);
});

test("the independent trial hides arrows and completes after four core moves",()=>{
 let completed=0;
 const tutorial=createTempleTutorial({onComplete:()=>completed++});
 for(const action of ["lane-left","lane-right","jump","slide","collect"]){
  tutorial.update(1.1);
  assert.equal(tutorial.record(action).accepted,true);
 }
 assert.equal(tutorial.snapshot().state,"trial");
 for(const action of ["lane-left","lane-right","jump","slide"]){
  const state=tutorial.snapshot();
  assert.equal(state.guide.mode,"trial");
  assert.equal(state.guide.arrow,"");
  assert.equal(state.holdActive,false,"independent trial must not pause the run");
  tutorial.update(1.1);
  assert.equal(tutorial.record(action).accepted,true);
 }
 assert.equal(tutorial.snapshot().state,"complete");
 assert.equal(completed,1);
});

test("an incorrect independent-trial action can be retried without resetting progress",()=>{
 const tutorial=createTempleTutorial();
 for(const action of ["lane-left","lane-right","jump","slide","collect"]){tutorial.update(1.1);tutorial.record(action);}
 tutorial.update(1.1);
 assert.equal(tutorial.record("slide").accepted,false);
 assert.equal(tutorial.snapshot().trialIndex,0);
 assert.equal(tutorial.record("lane-left").accepted,true);
 assert.equal(tutorial.snapshot().trialIndex,1);
});

test("tutorial completion callback fires once after the final trial action",()=>{
 let completed=0;
 const tutorial=createTempleTutorial({onComplete:()=>completed++});
 for(const action of ["lane-left","lane-right","jump","slide","collect"]){tutorial.update(1.1);tutorial.record(action);}
 for(const action of ["lane-left","lane-right","jump","slide"]){tutorial.update(1.1);tutorial.record(action);}
 assert.equal(tutorial.snapshot().state,"complete");
 assert.equal(tutorial.snapshot().guide,null);
 assert.equal(completed,1);
 tutorial.record("jump");
 assert.equal(completed,1);
});
