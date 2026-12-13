import test from "node:test";
import assert from "node:assert/strict";
import { createTempleTutorial } from "../src/tutorial/temple-tutorial.js";

test("tutorial starts with a brief cue and a live left arrow",()=>{
 const tutorial=createTempleTutorial();
 assert.equal(tutorial.snapshot().state,"guided");
 assert.equal(tutorial.snapshot().guide.action,"lane-left");
 assert.equal(tutorial.snapshot().holdActive,true);
 tutorial.update(1.1);
 assert.equal(tutorial.snapshot().holdActive,false);
 assert.equal(tutorial.snapshot().guide.instruction,"SWIPE LEFT");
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

test("collecting the tutorial coins completes the tutorial immediately",()=>{
 let completed=0,states=[];
 const tutorial=createTempleTutorial({onComplete:()=>completed++,onChange:s=>states.push(s)});
 for(const action of ["lane-left","lane-right","jump","slide"]){
  tutorial.update(1.1);
  assert.equal(tutorial.record(action).accepted,true);
 }
 assert.equal(tutorial.snapshot().guide.action,"collect");
 assert.equal(tutorial.snapshot().state,"guided");
 tutorial.update(1.1);
 const result=tutorial.record("collect");
 assert.equal(result.accepted,true);
 assert.equal(tutorial.snapshot().state,"complete");
 assert.equal(tutorial.snapshot().guide,null);
 assert.equal(tutorial.snapshot().holdActive,false);
 assert.equal(completed,1);
 tutorial.record("collect");
 assert.equal(completed,1);
});

test("the tutorial can be replayed and completion callback fires once per completion",()=>{
 let completed=0;
 const tutorial=createTempleTutorial({onComplete:()=>completed++});
 for(const action of ["lane-left","lane-right","jump","slide","collect"]){tutorial.update(1.1);tutorial.record(action);}
 assert.equal(completed,1);
 tutorial.restart();
 for(const action of ["lane-left","lane-right","jump","slide","collect"]){tutorial.update(1.1);tutorial.record(action);}
 assert.equal(completed,2);
});
