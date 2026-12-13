const LESSONS = Object.freeze([
  { id:"lane-left", action:"lane-left", title:"CHANGE LANES", instruction:"SWIPE LEFT", arrow:"←", laneDelta:-1 },
  { id:"lane-right", action:"lane-right", title:"CHANGE LANES", instruction:"SWIPE RIGHT", arrow:"→", laneDelta:1 },
  { id:"jump", action:"jump", title:"CLEAR THE HURDLE", instruction:"SWIPE UP TO JUMP", arrow:"↑" },
  { id:"slide", action:"slide", title:"SLIDE UNDER", instruction:"SWIPE DOWN TO SLIDE", arrow:"↓" },
  { id:"collect", action:"collect", title:"COLLECT CAMPUS COINS", instruction:"SWIPE RIGHT TO COLLECT COINS", arrow:"→", laneDelta:1 }
]);
const HOLD_SECONDS = 1.05;
export function createTempleTutorial({ completed=false, onChange=()=>{}, onComplete=()=>{} }={}) {
  let state = completed ? "complete" : "guided";
  let index = 0, hold = 0, guide = null, failures = 0, completionNotified = completed;
  const snapshot = () => ({state,index,hold,guide:guide?{...guide}:null,failures,holdActive:hold>0});
  function publish(){onChange(snapshot());return snapshot();}
  function cue(){
    if(state==="guided"&&index<LESSONS.length)guide={...LESSONS[index],mode:"guided"};
    else guide=null;
    hold=guide?HOLD_SECONDS:0;
    return publish();
  }
  function complete(){
    if(state==="complete")return;
    state="complete";guide=null;hold=0;
    if(!completionNotified){completionNotified=true;onComplete();}
    publish();
  }
  function start(){if(state!=="guided")return snapshot();index=0;return cue();}
  function update(dt){
    if(hold>0){hold=Math.max(0,hold-Math.max(0,Number(dt)||0));if(hold===0)publish();}
    return snapshot();
  }
  function record(action){
    if(state!=="guided")return {accepted:false,...snapshot()};
    if(hold>0||!guide)return {accepted:false,...snapshot()};
    if(guide.action!==action){failures++;publish();return {accepted:false,reason:"wrong-action",...snapshot()};}
    index++;
    if(index>=LESSONS.length)complete();
    else cue();
    return {accepted:true,...snapshot()};
  }
  function restart(){state="guided";index=0;failures=0;completionNotified=false;return cue();}
  function dispose(){guide=null;hold=0;}
  if(!completed)cue();
  return Object.freeze({start,update,record,restart,dispose,snapshot,lessons:LESSONS,trial:Object.freeze([])});
}
export const TEMPLE_TUTORIAL_HOLD_SECONDS=HOLD_SECONDS;
