const STORAGE_KEY="semester-survival-audio-v2";
const DEFAULTS={volumes:{master:.8,sfx:.75,ambience:.2,ui:.45},muted:{master:false,sfx:false}};
const CHANNELS=Object.keys(DEFAULTS.volumes);
const clamp=value=>Math.max(0,Math.min(1,Number(value)||0));
const ROOT="https://sfxmint.com/dl/";
const SOURCES=Object.freeze({
 jump:ROOT+"retro-game-jump-01.mp3",
 slide:ROOT+"ui-swipe-37.mp3",
 landing:ROOT+"impact-thud-65.mp3",
 collision:ROOT+"impact-thud-65.mp3",
 coin:ROOT+"retro-game-coin-52.mp3",
 powerup:ROOT+"feedback-level-up-71.mp3",
 passby:ROOT+"ui-swipe-37.mp3",
 gameover:ROOT+"feedback-buzzer-16.mp3",
 ui:ROOT+"ui-click-56.mp3",
 victory:ROOT+"feedback-level-up-71.mp3"
});
export const EXTERNAL_AUDIO_SOURCES=SOURCES;
export function createAudioManager({legacySfxEnabled=()=>true}={}){
 let settings=loadSettings(),runActive=false,runPaused=false,tabSuspended=false,runMuted=false,unlocked=false;
 const pools=new Map(),cooldowns=new Map();
 function loadSettings(){
  try{const raw=JSON.parse(globalThis.localStorage?.getItem(STORAGE_KEY)||"null");return{volumes:Object.fromEntries(CHANNELS.map(c=>[c,clamp(raw?.volumes?.[c]??DEFAULTS.volumes[c])])),muted:{master:!!raw?.muted?.master,sfx:!!raw?.muted?.sfx}}}
  catch{return{volumes:{...DEFAULTS.volumes},muted:{...DEFAULTS.muted}}}
 }
 function persist(){try{globalThis.localStorage?.setItem(STORAGE_KEY,JSON.stringify(settings))}catch{}}
 function level(channel){if(settings.muted.master||!settings.volumes.master)return 0;if(channel==="sfx"&&!legacySfxEnabled())return 0;if(settings.muted[channel])return 0;return settings.volumes.master*settings.volumes[channel]}
 function poolFor(name){
  if(!pools.has(name)){
   const src=SOURCES[name];if(!src||typeof Audio==="undefined")return [];
   const pool=Array.from({length:name==="coin"?4:2},()=>{const a=new Audio(src);a.preload="auto";a.crossOrigin="anonymous";return a;});
   pools.set(name,pool);
  }
  return pools.get(name);
 }
 function unlock(){
  unlocked=true;
  for(const name of Object.keys(SOURCES)){
   const pool=poolFor(name);
   for(const audio of pool){
    try{
     audio.load();
     audio.muted=true;
     const started=audio.play();
     if(started?.then)started.then(()=>{audio.pause();audio.currentTime=0;audio.muted=false;}).catch(()=>{audio.muted=false;});
     else audio.muted=false;
    }catch{audio.muted=false;}
   }
  }
 }
 function applyVolumes(){}
 function startAmbience(){}
 function startRun(){runActive=true;runPaused=false;tabSuspended=false;unlock()}
 function pauseRun(){runPaused=true;for(const pool of pools.values())for(const audio of pool)audio.pause()}
 function resumeRun(){runPaused=false;unlock()}
 function endRun(){runActive=false;runPaused=false;for(const pool of pools.values())for(const audio of pool){audio.pause();audio.currentTime=0}}
 function suspendForTab(){tabSuspended=true;pauseRun()}
 function resumeAfterTab(){if(runActive&&!runPaused){tabSuspended=false;unlock()}}
 function play(name,{priority=3}={}){
  if(runMuted)return false;
  if(!runActive&&name!=="ui"&&name!=="spin")return false;
  const channel=name==="ui"||name==="spin"?"ui":"sfx";
  if(level(channel)<=0||!unlocked||runPaused||tabSuspended)return false;
  const now=Date.now(),last=cooldowns.get(name)||0,minimum=name==="coin"?95:name==="ui"?90:120;
  if(now-last<minimum)return false;
  const pool=poolFor(name);if(!pool.length)return false;
  const audio=pool.find(a=>a.paused||a.ended)||pool[0];
  try{audio.pause();audio.currentTime=0;audio.volume=clamp(level(channel)*(name==="collision"?.92:name==="victory"?.78:.72));cooldowns.set(name,now);const result=audio.play();if(result?.catch)result.catch(()=>{});return true}catch{return false}
 }
 function setVolume(channel,value){if(!CHANNELS.includes(channel))return;settings.volumes[channel]=clamp(value);persist();applyVolumes()}
 function setMuted(channel,value){if(!(channel in settings.muted))return;settings.muted[channel]=!!value;persist();applyVolumes()}
 function setLegacySfxEnabled(){applyVolumes()}
 function setRunMuted(value){runMuted=!!value;if(runMuted)for(const pool of pools.values())for(const audio of pool)audio.pause();}
 function getSettings(){return{volumes:{...settings.volumes},muted:{...settings.muted}}}
 function destroy(){endRun();pools.clear()}
 return{startRun,pauseRun,resumeRun,endRun,suspendForTab,resumeAfterTab,play,setVolume,setMuted,setLegacySfxEnabled,setRunMuted,getSettings,destroy};
}
