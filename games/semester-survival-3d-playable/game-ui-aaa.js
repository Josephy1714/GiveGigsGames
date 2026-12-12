(()=>{"use strict";
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const shell=$(".shell"),campus=$("#ss-campus-menu");
if(!shell||!campus)return;
const map={missions:"missions",achievements:"stats",records:"stats",notifications:"notifications",rewards:"rewards",settings:"settings",store:"shop",shop:"shop",upgrades:"upgrades",journey:"journey",characters:"locker",lottery:"lottery","super-lottery":"lottery"};
const titles={lottery:["SUPER LOTTERY","SUPER LOTTERY"],missions:["CAMPUS CHALLENGES","MISSIONS"],stats:["YOUR UNIVERSITY RECORD","HALL OF FAME"],notifications:["CAMPUS BULLETIN","NOTICES"],rewards:["DAILY CAMPUS BENEFITS","DAILY SCORE"],settings:["PERSONAL PREFERENCES","GAME OPTIONS"],shop:["CAMPUS MARKET","STORE"],upgrades:["PREPARATION ROOM","UPGRADES"],journey:["THE LONG ROAD","SEMESTER JOURNEY"],locker:["CHARACTER SELECT","JAY · THE FRESHER"]};
const root=document.createElement("section");root.id="ss-game-screens";root.className="ss-game-screens";root.hidden=true;root.setAttribute("aria-label","Semester Survival game screens");
root.innerHTML='<header class="ss-screen-top"><button class="ss-screen-back" type="button" data-screen-close><i></i><span>CAMPUS</span></button><div class="ss-screen-brand"><b>S/S</b><span>SEMESTER SURVIVAL<small>THE CAMPUS YEARS</small></span></div><div class="ss-screen-wallet"><span>◈ <b data-screen-coins>0</b></span><span>SEM <b data-screen-sem>01</b></span></div></header><div class="ss-screen-scroll"><div class="ss-screen-heading"><small data-screen-kicker></small><h1 data-screen-title></h1><p data-screen-subtitle></p></div><div class="ss-screen-content"></div></div>';
document.body.append(root);
const content=$(".ss-screen-content",root);
const text=(el,sel)=>el?($(sel,el)?.textContent?.trim()||""):"";
const original=(selector)=>$(selector);
const proxy=(sourceButton)=>{if(!sourceButton)return;sourceButton.click();setTimeout(()=>render(active),40);};
let active=null,closeTimer=0;
const safe=(value)=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function updateWallet(){ $("[data-screen-coins]",root).textContent=original("#coins")?.textContent||"0";$("[data-screen-sem]",root).textContent=original("#sem")?.textContent||"01"; }
function heading(id){const [k,t]=titles[id]||["CAMPUS","CAMPUS"];const h=original("#"+id+" .heading");$("[data-screen-kicker]",root).textContent=k;$("[data-screen-title]",root).textContent=t;$("[data-screen-subtitle]",root).textContent=text(h,"p")||({missions:"Complete campus milestones and earn coins for your next run.",shop:"Build your campus identity with rewards earned in the game.",upgrades:"Improve your run with permanent upgrades.",rewards:"Build your daily score streak and collect campus rewards.",locker:"Meet Jay, your runner through the campus years."}[id]||"Your campus journey, all in one place.");}
function iconSvg(name){const shapes={
runner:'<circle cx="42" cy="9" r="5"/><path d="m34 19-9 10 9 7 7-8 8 8 8 2M30 28l-8 16-10 5M43 28l-2 17 10 10M27 19l-9-3-7 6"/>',
coin:'<ellipse cx="32" cy="16" rx="19" ry="8"/><path d="M13 16v10c0 5 9 9 19 9s19-4 19-9V16M13 26v10c0 5 9 9 19 9s19-4 19-9V26M32 11v10m-5-7h8l-1 4h-7l1 4h8"/>',
book:'<path d="M8 13q12-6 24 2 12-8 24-2v35q-12-6-24 2-12-8-24-2zM32 15v35M14 22q8-3 14 1m-14 8q8-3 14 1m8-9q8-4 14-1m-14 9q8-4 14-1"/>',
magnet:'<path d="M15 10v22a17 17 0 0 0 34 0V10H37v22a5 5 0 0 1-10 0V10zM15 20h12m10 0h12"/>',
shield:'<path d="M32 7 51 15v15q-2 16-19 27Q15 46 13 30V15zM23 32l6 6 13-15"/>',
double:'<circle cx="24" cy="32" r="15"/><circle cx="40" cy="32" r="15"/><path d="M24 23v18m-5-13h9l-2 4h-7l1 4h9"/>',
helmet:'<path d="M9 38a23 23 0 0 1 46 0H9zM9 38h46v8H9zM20 28q12-9 24 0"/>',
star:'<path d="m32 5 8 18 19 2-14 13 4 20-17-10-17 10 4-20L5 25l19-2z"/>',
coffee:'<path d="M14 22h32v24a8 8 0 0 1-8 8H22a8 8 0 0 1-8-8zM46 28h5a7 7 0 0 1 0 14h-5M22 12v5m10-8v8m10-5v5"/>',
skin:'<circle cx="32" cy="17" r="10"/><path d="M13 56q2-22 19-22t19 22zM23 47l9 9 9-9"/>',
bag:'<rect x="13" y="19" width="38" height="37" rx="7"/><path d="M23 19v-5a9 9 0 0 1 18 0v5M21 34h22v12H21z"/>',
shoes:'<path d="M8 40q8 2 13-13l9 8q6 7 15 7h9v12H8zM19 43h8m2-4 5 4m2-3 5 3"/>',
trail:'<path d="M7 48q10-24 20-8t14-10q5-11 16-19M7 54h50M14 31l4-7m15 18 5-7m8-18 5-6"/>',
spark:'<path d="m32 5 6 19 19 8-19 7-6 20-7-20-19-7 19-8zM51 6v12m-6-6h12"/>',
badge:'<circle cx="32" cy="26" r="17"/><path d="m23 40-4 17 13-7 13 7-4-17M32 16l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z"/>',
title:'<path d="M11 12h42v30H11zM18 21h28M18 29h20M18 37h12M23 42v11l9-5 9 5V42"/>',
crown:'<path d="m8 19 13 11 11-20 11 20 13-11-5 31H13zM13 56h38"/>'
};return '<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">'+(shapes[name]||shapes.star)+'</svg>';}
function cardShell(label,title,desc,icon,accent,meta,action,disabled=false){return '<article class="ss-ref-card" style="--accent:'+accent+'"><div class="ss-ref-art"><span>'+icon+'</span><i></i></div><div class="ss-ref-copy"><small>'+safe(label)+'</small><h2>'+safe(title)+'</h2><p>'+safe(desc)+'</p><div class="ss-ref-meta">'+meta+'</div><button class="ss-game-action" type="button" '+(disabled?'disabled':'')+'>'+safe(action)+'</button></div></article>';}
function renderMissions(){
 const items=$$("#ss-mission-board .ss-board-card");
 const count=items.length;
 content.innerHTML='<div class="classic-mission-hero"><div class="classic-mission-emblem">'+iconSvg("badge")+'</div><div><small>CAMPUS CHALLENGES</small><h2>COMPLETE YOUR<br>MISSION BOARD</h2><p>Earn coins by reaching real milestones in your runs.</p></div><b>'+String(count).padStart(2,"0")+'<small>MISSIONS</small></b></div><div class="classic-mission-list">'+items.map((el,i)=>{const b=$("[data-claim-mission]",el),progress=$(".ss-board-progress",el),meta=$(".ss-board-meta",el),pct=progress?.querySelector("i")?.style.width||"0%";return '<article class="classic-mission-card"><div class="classic-item-art">'+[iconSvg("book"),iconSvg("coin"),iconSvg("runner")][i%3]+'</div><div class="classic-mission-copy"><small>'+safe(text(el,"small"))+'</small><h3>'+safe(text(el,"h2"))+'</h3><p>'+safe(text(el,"p"))+'</p><div class="classic-progress"><i style="width:'+safe(pct)+'"></i></div><div class="classic-mission-meta"><span>'+safe(meta?.textContent||"")+'</span><b>MISSION REWARD</b></div><button class="classic-green-button" data-action-index="'+i+'" '+(b?.disabled?"disabled":"")+'>'+safe(b?.textContent||"IN PROGRESS")+'</button></div></article>';}).join("")+'</div>';
 $$("[data-action-index]",content).forEach(b=>b.addEventListener("click",()=>proxy(items[Number(b.dataset.actionIndex)]?.querySelector("[data-claim-mission]"))));
}
function renderShop(){
 const items=$$("#shop-grid .shop-card");
 const categoryFor=el=>{const type=text(el,"small").toLowerCase();if(type.includes("character"))return"character";if(type==="bag"||type==="shoes"||type.includes("gear"))return"gear";if(type==="trail"||type.includes("effect"))return"effects";return"style";};
 content.innerHTML='<div class="classic-shop-hero"><div><small>THE CAMPUS COLLECTION</small><h2>YOUR NEXT<br><em>BIG UNLOCK.</em></h2><p>Collect campus gear and make every run your own.</p></div><div class="classic-chest-art">▣<small>LOCKER</small></div></div><div class="classic-tabs"><button class="is-active" data-filter="all">ALL ITEMS</button><button data-filter="character">CHARACTERS</button><button data-filter="gear">GEAR</button><button data-filter="effects">EFFECTS</button><button data-filter="style">STYLE</button></div><div class="classic-shop-grid">'+items.map((el,i)=>{const b=$("[data-shop-item]",el),type=text(el,"small"),cat=categoryFor(el);return '<article class="classic-shop-card" data-category="'+cat+'"><div class="classic-shop-art"><span>'+iconSvg(["skin","bag","shoes","trail","spark","badge","title","crown"][i%8])+'</span><small>'+safe(type)+'</small></div><div class="classic-shop-copy"><h3>'+safe(text(el,"h3"))+'</h3><p>'+safe(text(el,"p"))+'</p><button class="classic-green-button" data-store-index="'+i+'" '+(b?.disabled?"disabled":"")+'>'+safe(b?.textContent||"UNLOCK")+'</button></div></article>';}).join("")+'</div>';
 $$("[data-store-index]",content).forEach(b=>b.addEventListener("click",()=>proxy(items[Number(b.dataset.storeIndex)]?.querySelector("[data-shop-item]"))));
 $("[data-filter]",content)?.parentElement.querySelectorAll("[data-filter]").forEach(b=>b.addEventListener("click",()=>{$("[data-filter]",content).forEach(x=>x.classList.toggle("is-active",x===b));$(".classic-shop-card",content).forEach(x=>x.hidden=b.dataset.filter!=="all"&&x.dataset.category!==b.dataset.filter);}));
 $("[data-open-upgrades]",content)?.addEventListener("click",()=>open("upgrades"));
}
function renderUpgrades(){
 const items=$$("#upgrade-grid .upgrade-card");
 content.innerHTML='<div class="classic-upgrade-intro"><small>POWER-UP DEVELOPMENT</small><h2>UPGRADE YOUR<br><em>RUNNING KIT</em></h2><p>Permanent improvements for every campus run.</p></div><div class="classic-upgrade-list">'+items.map((el,i)=>{const b=$("[data-buy]",el),level=Number((text(el,"small").match(/LEVEL (\d+)/)||[])[1])||0,icons=["magnet","shoes","double","helmet","star","coffee"];return '<article class="classic-upgrade-card"><div class="classic-upgrade-icon">'+iconSvg(icons[i%icons.length])+'</div><div class="classic-upgrade-copy"><small>'+safe(text(el,"h3").split("　")[0])+'</small><h3>'+safe(text(el,"h3").replace(/^.*?　/,""))+'</h3><p>'+safe(text(el,"p"))+'</p><div class="classic-level-pips">'+Array.from({length:10},(_,n)=>'<i class="'+(n<level?"filled":"")+'"></i>').join("")+'</div><span>LEVEL '+level+' / 10</span></div><button class="classic-green-button" data-upgrade-index="'+i+'" '+(b?.disabled?"disabled":"")+'>'+safe(b?.textContent||"UPGRADE")+'</button></article>';}).join("")+'</div>';
 $$("[data-upgrade-index]",content).forEach(b=>b.addEventListener("click",()=>proxy(items[Number(b.dataset.upgradeIndex)]?.querySelector("[data-buy]"))));
}
function renderRecords(){const stats=$$("#stats-grid .stat"),ach=$$("#achievements .achievement");content.innerHTML='<div class="ss-record-hero"><small>YOUR CAMPUS LEGACY</small><h2>EVERY METRE<br><em>HAS A STORY.</em></h2><div class="ss-record-star">★</div></div><div class="ss-record-grid">'+stats.map((el,i)=>'<article style="--accent:'+["#e6b866","#73cfc1","#a98de0","#79a9db"][i%4]+'"><small>'+safe(text(el,"small"))+'</small><b>'+safe(text(el,"b"))+'</b></article>').join("")+'</div><div class="ss-achievement-head"><small>THE HALL OF ACHIEVEMENT</small><h2>MILESTONES</h2></div><div class="ss-achievement-grid">'+ach.map(el=>'<article class="'+(el.classList.contains("unlocked")?"is-unlocked":"")+'">'+safe(el.textContent)+'</article>').join("")+'</div>';}
function renderNotices(){const items=$$("#ss-notice-list .ss-board-card");content.innerHTML='<div class="ss-notice-banner"><span>✉</span><div><small>STUDENT AFFAIRS · CHIROMO</small><h2>YOUR CAMPUS BULLETIN</h2><p>Rewards, milestones and important updates.</p></div></div><div class="ss-notice-list">'+items.map((el,i)=>{const b=$("[data-ss-notice-target]",el);return '<article class="ss-notice-item"><div class="ss-notice-icon">'+(i===0?"🎁":"✦")+'</div><div><small>'+safe(text(el,"small"))+'</small><h2>'+safe(text(el,"h2"))+'</h2><p>'+safe(text(el,"p"))+'</p><button class="ss-inline-action" data-notice-index="'+i+'">'+safe(b?.textContent||"OPEN")+'　›</button></div></article>';}).join("")+'</div>';$$("[data-notice-index]",content).forEach(b=>b.addEventListener("click",()=>{const target=items[Number(b.dataset.noticeIndex)]?.querySelector("[data-ss-notice-target]");const key=target?.dataset.ssNoticeTarget;close();if(key)open(key); }));}
function renderRewards(){
 const daily=original("#ss-daily-reward"),card=$(".ss-daily-card",daily||document),amount=text(card,".ss-daily-amount"),streakText=text(card,".ss-daily-streak"),claim=original("#ss-claim-daily"),best=original("#stats-grid .stat:nth-child(2) b")?.textContent||"0 m",streak=Number((streakText.match(/(\d+)/)||[])[1])||1,claimed=!!claim?.disabled;
 const milestones=[{day:1,reward:50},{day:2,reward:60},{day:3,reward:70},{day:7,reward:110}],milestoneHTML=milestones.map(m=>'<article class="classic-score-milestone '+(streak>=m.day?"reached":"")+'"><span class="classic-score-node">'+(streak>=m.day?"✓":m.day)+'</span><div class="classic-score-reward"><small>'+m.day+' DAY'+(m.day===1?"":" STREAK")+'</small><b>+'+m.reward+' <i>◈</i></b><span>'+(streak>=m.day?"MILESTONE REACHED":"KEEP YOUR STREAK GOING")+'</span></div><div class="classic-reward-art">'+iconSvg("coin")+'</div></article>').join("");
 content.innerHTML='<div class="classic-daily-hero"><div class="classic-daily-copy"><small>DAILY SCORE</small><h2>YOUR CAMPUS<br><em>REWARD TRACK</em></h2><span>PERSONAL BEST · '+safe(best)+'</span></div><div class="classic-treasure-chest"><svg viewBox="0 0 100 90" aria-hidden="true"><path d="M12 34 20 17h60l8 17v42H12z" fill="#a65d2d" stroke="#70401f" stroke-width="4"/><path d="M8 32h84v13H8z" fill="#e9b45a" stroke="#8b5427" stroke-width="4"/><path d="M20 17 29 7h42l9 10z" fill="#c9853d" stroke="#7c4824" stroke-width="4"/><path d="M42 45h16v20H42z" fill="#f7d36f" stroke="#83501f" stroke-width="3"/><circle cx="50" cy="54" r="3" fill="#83501f"/><path d="M27 12 34 2h30l7 10" fill="none" stroke="#ffe6a2" stroke-width="4"/><circle cx="28" cy="29" r="5" fill="#ffdf6a"/><circle cx="43" cy="25" r="5" fill="#ffe78c"/><circle cx="58" cy="26" r="5" fill="#ffd85d"/><circle cx="73" cy="29" r="5" fill="#ffe78c"/></svg><b>◈ ◈ ◈</b></div><div class="classic-daily-claim"><strong>'+safe(amount||"+50 COINS")+'</strong><small>'+safe(streakText||"CURRENT STREAK · 1 DAY")+'</small><button class="classic-green-button" id="ss-screen-claim" '+(claimed?"disabled":"")+'>'+(claim?.textContent||"COLLECT DAILY STIPEND")+'</button></div></div><div class="classic-score-track"><div class="classic-track-title"><small>STREAK REWARDS</small><b>DAY '+String(streak).padStart(2,"0")+'</b></div>'+milestoneHTML+'</div>';
 $("#ss-screen-claim",content)?.addEventListener("click",()=>proxy(claim));
}
function renderSettings(){const src=original("#settings .settings");content.innerHTML='<div class="ss-settings-panel"></div>';const dest=$(".ss-settings-panel",content);if(!src)return;dest.innerHTML=src.innerHTML;$$("input,select",dest).forEach(input=>{const orig=original("#"+input.id);if(!orig)return;input.value=orig.value;if(input.type==="checkbox")input.checked=orig.checked;input.addEventListener("input",()=>{orig.value=input.value;if(input.type==="checkbox")orig.checked=input.checked;orig.dispatchEvent(new Event(input.type==="checkbox"?"change":"input",{bubbles:true}));orig.dispatchEvent(new Event("change",{bubbles:true}));});});const reset=$("#reset",dest);reset?.addEventListener("click",()=>showResetConfirm());const replay=$("#ss-replay-tutorial",dest);replay?.addEventListener("click",()=>{close();setTimeout(()=>original("#ss-replay-tutorial")?.click(),220);});}
function renderJourney(){const items=$$("#semester-grid .semester-card");content.innerHTML='<div class="ss-journey-hero"><small>THE ROAD TO GRADUATION</small><h2>8 SEMESTERS.<br><em>ONE LEGACY.</em></h2><p>Advance through campus life, one challenge at a time.</p></div><div class="ss-journey-track">'+items.map((el,i)=>'<article class="'+(el.className||"")+'" style="--accent:'+["#e6b866","#73cfc1","#a98de0","#79a9db"][i%4]+'"><small>'+safe(text(el,"small"))+'</small><b>'+safe(text(el,"strong"))+'</b><h3>'+safe(text(el,"h3"))+'</h3><p>'+safe(text(el,"p"))+'</p><span>'+safe(text(el,"span"))+'</span></article>').join("")+'</div>';}
function renderLocker(){
 content.innerHTML='<div class="classic-character-screen"><div class="classic-character-stage"><div class="classic-character-halo"></div><div class="classic-character-ground"></div><div class="classic-character-tag"><small>YOUR RUNNER</small><h2>JAY</h2><span>THE FRESHER · CHIROMO CAMPUS</span></div></div><div class="classic-character-panel"><small>CHARACTER PROFILE</small><h2>MEET <em>JAY.</em></h2><p>Your campus journey starts here. Complete runs, earn coins and build your legacy across eight semesters.</p><div class="classic-character-stats"><span>STATUS<b>AVAILABLE</b></span><span>SEMESTER<b>01 / 08</b></span></div><button class="classic-green-button" data-screen-close>BACK TO CAMPUS</button></div></div>';
}
const lotteryPrizes=[50,75,100,150,200,300,500,1000];
const lotteryLabels=["50 COINS","75 COINS","100 COINS","150 COINS","200 COINS","300 COINS","500 COINS","1,000 COINS"];
const lotteryOrder=[0,1,2,3,4,5,6,7];
let lotteryBusy=false,lotteryAudio=null;
function lotterySound(kind){
 try{
  if(!lotteryAudio){
   lotteryAudio={
    tick:new Audio("https://sfxmint.com/dl/ui-click-56.mp3"),
    start:new Audio("https://sfxmint.com/dl/spin-09.mp3"),
    win:new Audio("https://sfxmint.com/dl/feedback-level-up-71.mp3")
   };
   Object.values(lotteryAudio).forEach(audio=>{audio.preload="auto";audio.volume=.48;});
  }
  const audio=lotteryAudio[kind];if(!audio)return;
  audio.pause();audio.currentTime=0;audio.play().catch(error=>console.debug("Lottery audio unavailable",error));
 }catch(error){console.debug("Lottery audio unavailable",error);}
}
function lotteryWheel(){
 const values=[50,75,100,150,200,300,500,1000],colors=["#1d6178","#7c4b2d","#a47a37","#245d64","#8b5a35","#315b79","#9a7135","#6b4930"];
 const polar=(angle,r)=>{const rad=angle*Math.PI/180;return [200+Math.cos(rad)*r,200+Math.sin(rad)*r];};
 const sectors=values.map((value,i)=>{const a=-112.5+i*45,b=a+45,p1=polar(a,174),p2=polar(b,174),mid=a+22.5,[tx,ty]=polar(mid,116);
  return '<path d="M 200 200 L '+p1[0].toFixed(2)+' '+p1[1].toFixed(2)+' A 174 174 0 0 1 '+p2[0].toFixed(2)+' '+p2[1].toFixed(2)+' Z" fill="'+colors[i]+'" stroke="#f4d58f" stroke-width="2.5"/><path d="M 200 200 L '+polar(a,174)[0].toFixed(2)+' '+polar(a,174)[1].toFixed(2)+'" stroke="#fff0bd" stroke-opacity=".38" stroke-width="1"/><text x="'+tx.toFixed(2)+'" y="'+(ty-4).toFixed(2)+'" text-anchor="middle" fill="#fff0c9" font-family="Barlow Condensed,Impact,sans-serif" font-size="'+(value===1000?19:23)+'" font-weight="900" stroke="#38291e" stroke-opacity=".6" stroke-width="1" paint-order="stroke">+'+value+'</text><text x="'+tx.toFixed(2)+'" y="'+(ty+15).toFixed(2)+'" text-anchor="middle" fill="#f7dca5" font-family="Manrope,Arial,sans-serif" font-size="8" font-weight="900" letter-spacing="1">COINS</text>';
 }).join("");
 return '<div class="ss-wheel-stage"><div class="ss-wheel-shadow"></div><div class="ss-wheel-housing"><div class="ss-wheel-bezel"><div class="ss-wheel-rotor" data-wheel-rotor><svg class="ss-prize-wheel" viewBox="0 0 400 400" role="img" aria-label="Eight-segment daily prize wheel"><defs><radialGradient id="ssWheelFace" cx="35%" cy="25%"><stop offset="0" stop-color="#fff4cf"/><stop offset=".55" stop-color="#d5a65c"/><stop offset="1" stop-color="#684323"/></radialGradient><filter id="ssWheelGlow"><feGaussianBlur stdDeviation="3" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><circle cx="200" cy="200" r="190" fill="#5d3a20" stroke="#f5d99a" stroke-width="5"/><circle cx="200" cy="200" r="181" fill="#172e35" stroke="#9b6a36" stroke-width="4"/>'+sectors+'<circle cx="200" cy="200" r="176" fill="none" stroke="#ffe7a5" stroke-width="5"/><circle cx="200" cy="200" r="31" fill="url(#ssWheelFace)" stroke="#fff0bd" stroke-width="5"/><circle cx="200" cy="200" r="19" fill="#254b54" stroke="#80572f" stroke-width="3"/><text x="200" y="205" text-anchor="middle" fill="#f8dfa4" font-family="Barlow Condensed,Impact,sans-serif" font-size="17" font-weight="900">SS</text></svg></div><div class="ss-wheel-bolts">'+Array.from({length:16},(_,i)=>'<i style="--bolt-angle:'+i*22.5+'deg"></i>').join("")+'</div></div></div><div class="ss-wheel-pointer" aria-hidden="true"><span></span></div><div class="ss-wheel-plinth"><b>CHIROMO</b><small>DAILY REWARD ENGINE</small></div></div>';
}
function renderLottery(){
 const api=window.SemesterDailySpin,status=api?.status?.()||{available:true,pending:false,claimed:false,reward:0};
 const today=new Date(),tomorrow=new Date(today);tomorrow.setHours(24,0,0,0);
 const remaining=Math.max(0,tomorrow.getTime()-today.getTime());
 const hours=String(Math.floor(remaining/3600000)).padStart(2,"0"),mins=String(Math.floor(remaining%3600000/60000)).padStart(2,"0");
 content.innerHTML='<section class="ss-lottery-shell ss-lottery-wheel-layout"><div class="ss-lottery-banner"><small>CHIROMO CAMPUS PRESENTS</small><h2>SUPER <em>LOTTERY</em></h2><p>ONE DAILY CHANCE. A NEW CAMPUS REWARD.</p></div>'+lotteryWheel()+'<div class="ss-lottery-status" data-lottery-status>'+(status.pending?"YOUR PRIZE IS READY TO COLLECT":status.claimed?"TODAY’S DRAW HAS BEEN COMPLETED":"STEP UP. TAKE YOUR CHANCE.")+'</div><div class="ss-lottery-actions">'+(status.available?'<button class="ss-lottery-spin" type="button" data-lottery-spin>SPIN FREE</button>':status.pending?'<button class="ss-lottery-spin" type="button" data-lottery-claim>CLAIM YOUR PRIZE</button>':'<button class="ss-lottery-spin is-used" type="button" data-lottery-close>COME BACK TOMORROW</button>')+'</div><p class="ss-lottery-footnote">'+(status.claimed?"THANK YOU FOR PLAYING · YOUR NEXT FREE DRAW IS TOMORROW":status.pending?"YOUR WIN IS SAVED · IT WILL BE HERE WHEN YOU RETURN":"ONE FREE SPIN EVERY DAY · LOCAL DAILY RESET")+'</p><div class="ss-lottery-countdown">NEXT DAILY RESET <b>'+hours+':'+mins+'</b></div></section>';
 if(status.pending){const idx=Math.max(0,lotteryPrizes.indexOf(status.reward));content.querySelector("[data-wheel-rotor]")?.style.setProperty("--wheel-rest-angle",(-idx*45)+"deg");content.querySelector("[data-wheel-rotor]")?.classList.add("has-winner");}
 content.querySelector("[data-lottery-spin]")?.addEventListener("click",startLotterySpin);
 content.querySelector("[data-lottery-claim]")?.addEventListener("click",claimLotteryPrize);
 content.querySelector("[data-lottery-close]")?.addEventListener("click",close);
}
function startLotterySpin(){
 if(lotteryBusy)return;const result=window.SemesterDailySpin?.begin?.();if(!result)return;
 lotteryBusy=true;const status=content.querySelector("[data-lottery-status]"),button=content.querySelector("[data-lottery-spin]"),rotor=content.querySelector("[data-wheel-rotor]");
 if(button){button.disabled=true;button.textContent="THE WHEEL IS IN MOTION…";}
 if(status)status.textContent="THE CAMPUS IS WATCHING… GOOD LUCK.";
 if(!rotor){lotteryBusy=false;return;}
 const prizeIndex=Math.max(0,lotteryPrizes.indexOf(result.reward)),rotation=360*6-prizeIndex*45;
 rotor.style.setProperty("--wheel-target",rotation+"deg");rotor.classList.add("is-spinning");
 lotterySound("start");const ticks=34;let tick=0;
 const scheduleTick=()=>{if(tick>=ticks)return;const progress=tick/(ticks-1),delay=35+Math.pow(progress,2.5)*190;window.setTimeout(()=>{if(!content.isConnected)return;lotterySound("tick");tick++;scheduleTick();},delay);};
 scheduleTick();
 window.setTimeout(()=>{if(!content.isConnected){lotteryBusy=false;return;}lotteryBusy=false;rotor.classList.remove("is-spinning");rotor.classList.add("has-winner");rotor.style.setProperty("--wheel-rest-angle",rotation+"deg");lotterySound("win");if(status)status.textContent="THE WHEEL HAS SPOKEN · YOU WON";const actions=content.querySelector(".ss-lottery-actions");if(actions)actions.innerHTML='<button class="ss-lottery-spin" type="button" data-lottery-claim>CLAIM YOUR PRIZE</button>';content.querySelector("[data-lottery-claim]")?.addEventListener("click",claimLotteryPrize);},6100);
}
function lotteryChest(){return '<div class="ss-lottery-chest" aria-hidden="true"><div class="ss-chest-lid"></div><div class="ss-chest-body"><span>SS</span></div><i></i><b>✦</b></div>';}
function claimLotteryPrize(){
 if(!window.SemesterDailySpin?.claim?.())return;
 const reward=window.SemesterDailySpin.status().reward;
 lotterySound("win");
 content.innerHTML='<section class="ss-lottery-reveal"><div class="ss-lottery-reveal-rays"></div><small>DAILY REWARD UNLOCKED</small><h2>WELL <em>PLAYED!</em></h2>'+lotteryChest()+'<div class="ss-lottery-reward-value">+'+reward.toLocaleString("en-US")+' <span>COINS</span></div><p>YOUR REWARD HAS BEEN ADDED TO YOUR CAMPUS WALLET.</p><div class="ss-lottery-collected">✦ REWARD COLLECTED ✦</div><h3>THANK YOU FOR PLAYING</h3><p class="ss-lottery-return-copy">Your next free spin will be waiting tomorrow. Keep your campus journey moving!</p><button class="ss-lottery-spin" type="button" data-lottery-close>BACK TO CAMPUS</button></section>';
 content.querySelector("[data-lottery-close]")?.addEventListener("click",close);
 updateWallet();
}

function showResetConfirm(){const modal=document.createElement("div");modal.className="ss-reset-confirm";modal.innerHTML='<section><small>ACCOUNT CONTROL</small><h2>RESET YOUR JOURNEY?</h2><p>This erases your saved coins, semester progress, upgrades and records on this device. This cannot be undone.</p><div><button type="button" data-cancel>KEEP PROGRESS</button><button type="button" data-confirm>RESET GAME</button></div></section>';root.append(modal);modal.querySelector("[data-cancel]").onclick=()=>modal.remove();modal.addEventListener("click",e=>{if(e.target===modal)modal.remove();});modal.querySelector("[data-confirm]").onclick=()=>{localStorage.removeItem("semester-survival-runner-3d-v1");location.reload();};}function render(id){heading(id);updateWallet();content.innerHTML="";({missions:renderMissions,shop:renderShop,upgrades:renderUpgrades,stats:renderRecords,notifications:renderNotices,rewards:renderRewards,settings:renderSettings,journey:renderJourney,locker:renderLocker,lottery:renderLottery}[id]||renderMissions)();}
function open(key){clearTimeout(closeTimer);const id=map[key]||key;if(!titles[id])return;active=id;window.SemesterGoPage?.(id);if(id==="locker")window.SemesterCampusMenu?.focusJay?.();render(id);root.hidden=false;root.classList.remove("ss-screen-exit");root.classList.add("ss-screen-enter");root.classList.toggle("ss-character-mode",id==="locker");document.body.classList.add("ss-screen-open");campus.setAttribute("aria-hidden","false");}
function close(){if(root.hidden)return;clearTimeout(closeTimer);root.classList.remove("ss-screen-enter");root.classList.add("ss-screen-exit");closeTimer=setTimeout(()=>{root.hidden=true;root.classList.remove("ss-screen-exit");document.body.classList.remove("ss-screen-open");$("#ss-menu-return")?.click();active=null;},180);}
root.addEventListener("click",e=>{const route=e.target.closest("[data-screen-route]");if(route){open(route.dataset.screenRoute);return;}if(e.target.closest("[data-screen-close]"))close();if(e.target.closest("[data-screen-run]")){close();setTimeout(()=>$("#play")?.click(),200);}});
document.addEventListener("click",e=>{const btn=e.target.closest("[data-ss-menu-page]");if(!btn)return;const key=btn.dataset.ssMenuPage;if(map[key]){e.preventDefault();e.stopImmediatePropagation();open(key);}},true);
window.SSGameScreens={open,close,render,get active(){return active;}};
let lotteryAutoShown=false;
const openDailyLotteryIfReady=()=>{window.setTimeout(()=>{const state=window.SemesterDailySpin?.status?.();if(state?.available&&!lotteryAutoShown&&root.hidden){lotteryAutoShown=true;open("lottery");}},650);};
window.addEventListener("ss-campus-opening-complete",openDailyLotteryIfReady,{once:true});
if(window.__ssCampusOpeningComplete)openDailyLotteryIfReady();
document.documentElement.dataset.ssGameScreens="v3";
})();