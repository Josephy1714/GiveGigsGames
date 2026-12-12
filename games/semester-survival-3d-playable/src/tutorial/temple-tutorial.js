const LESSONS = Object.freeze([
  { id:"lane-left", action:"lane-left", title:"CHANGE LANES", instruction:"SWIPE LEFT", arrow:"←", laneDelta:-1 },
  { id:"lane-right", action:"lane-right", title:"CHANGE LANES", instruction:"SWIPE RIGHT", arrow:"→", laneDelta:1 },
  { id:"jump", action:"jump", title:"CLEAR THE HURDLE", instruction:"SWIPE UP TO JUMP", arrow:"↑" },
  { id:"slide", action:"slide", title:"SLIDE UNDER", instruction:"SWIPE DOWN TO SLIDE", arrow:"↓" },
  { id:"collect", action:"collect", title:"COLLECT CAMPUS COINS", instruction:"SWIPE RIGHT TO COLLECT COINS", arrow:"→", laneDelta:1 }
]);
const TRIAL = Object.freeze(["lane-left","lane-right","jump","slide","collect"]);
const HOLD_SECONDS = 1.05;
export function createTempleTutorial({ completed=false, onChange=()=>{}, onComplete=()=>{} }={}) {
  let state = completed ? "complete" : "guided";
  let index = 0, hold = 0, guide = null, trialIndex = 0, failures = 0;
  const snapshot = () => ({state,index,hold,guide:guide?{...guide}:null,trialIndex,failures,holdActive:hold>0});
  function publish(){onChange(snapshot());return snapshot();}
  function cue(){
    if(state==="guided"&&index<LESSONS.length)guide={...LESSONS[index],mode:"guided"};
    else if(state==="trial"&&trialIndex<TRIAL.length){const action=TRIAL[trialIndex];guide={id:"trial-"+trialIndex,action,mode:"trial",title:"SKILLS CHECK",instruction:"",arrow:"",...(action==="collect"?{laneDelta:-1}:{})};}
    else guide=null;
    hold=guide?.mode==="guided"?HOLD_SECONDS:0;
    return publish();
  }
  function start(){if(state!=="guided")return snapshot();index=0;return cue();}
  function update(dt){
    if(hold>0){hold=Math.max(0,hold-Math.max(0,Number(dt)||0));if(hold===0)publish();}
    return snapshot();
  }
  function record(action){
    if(state!=="guided"&&state!=="trial")return {accepted:false,...snapshot()};
    if(hold>0||!guide)return {accepted:false,...snapshot()};
    if(guide.action!==action){failures++;publish();return {accepted:false,reason:"wrong-action",...snapshot()};}
    if(state==="guided"){
      index++;
      if(index>=LESSONS.length){state="trial";trialIndex=0;}
      cue();
    }else{
      trialIndex++;
      if(trialIndex>=TRIAL.length){state="complete";guide=null;hold=0;onComplete();publish();}
      else cue();
    }
    return {accepted:true,...snapshot()};
  }
  function restart(){state="guided";index=0;trialIndex=0;failures=0;return cue();}
  function dispose(){guide=null;hold=0;}
  if(!completed)cue();
  return Object.freeze({start,update,record,restart,dispose,snapshot,lessons:LESSONS,trial:TRIAL});
}
export const TEMPLE_TUTORIAL_HOLD_SECONDS=HOLD_SECONDS;
