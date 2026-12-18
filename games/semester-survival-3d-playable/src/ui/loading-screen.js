/* Procedural, asset-free boot screen for Semester Survival. */
export function createLoadingScreen(){
  const style=document.createElement("style");
  style.textContent=`
  .ss-boot{--paper:#f0e7d5;--ink:#111a16;--muted:#b9b5a8;--copper:#d36d4c;--brass:#d9b779;position:fixed;inset:0;z-index:2000;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;padding:clamp(18px,4vw,54px) clamp(20px,5vw,68px);background:radial-gradient(ellipse at 72% 46%,#344d3d 0%,#1b3026 43%,#101713 82%);color:var(--paper);font-family:Manrope,Arial,sans-serif;opacity:1;visibility:visible;transition:opacity .65s ease,visibility .65s ease}
  .ss-boot:before{content:"";position:absolute;inset:0;pointer-events:none;opacity:.12;background-image:repeating-linear-gradient(0deg,#fff0 0 3px,#fff1 4px,#fff0 5px);background-size:100% 6px}
  .ss-boot.is-done{opacity:0;visibility:hidden;pointer-events:none}
  .ss-boot-head,.ss-boot-main,.ss-boot-foot{position:relative;z-index:1}
  .ss-boot-head,.ss-boot-foot{display:flex;justify-content:space-between;align-items:center;gap:14px}
  .ss-boot-head{padding-bottom:15px;border-bottom:1px solid #f0e7d52b}
  .ss-boot-brand{display:flex;align-items:center;gap:12px;font-size:10px;font-weight:900;letter-spacing:.18em}
  .ss-boot-mark{width:42px;height:42px;display:grid;place-items:center;background:var(--copper);color:#172019;font:1000 18px Barlow Condensed,Impact,sans-serif;transform:skew(-5deg);box-shadow:4px 4px 0 #633d2e}
  .ss-boot-brand small{display:block;margin-top:5px;color:var(--brass);font-size:7px;letter-spacing:.22em}
  .ss-boot-edition{color:#d4c9b5;font-size:7px;font-weight:800;letter-spacing:.18em;text-align:right}
  .ss-boot-main{width:min(1220px,100%);margin:auto;display:grid;grid-template-columns:minmax(0,.86fr) minmax(280px,1.14fr);align-items:center;gap:clamp(22px,5vw,76px);padding:24px 0}
  .ss-boot-kicker{color:var(--brass);font-size:8px;font-weight:900;letter-spacing:.24em}
  .ss-boot-title{margin:20px 0 12px;font:1000 clamp(66px,10vw,136px)/.78 'Barlow Condensed',Impact,sans-serif;letter-spacing:-.035em;text-transform:uppercase}
  .ss-boot-title em{color:var(--copper);font-style:normal}
  .ss-boot-copy{max-width:390px;color:#d4cdbf;font-size:12px;line-height:1.8}
  .ss-boot-art{position:relative;min-height:min(56vh,480px);overflow:hidden;border:1px solid #d9b77955;background:linear-gradient(180deg,#83917b 0%,#526a50 48%,#23392d 100%);box-shadow:12px 12px 0 #0a110d}
  .ss-boot-art svg{position:absolute;inset:0;width:100%;height:100%}
  .ss-boot-art-label{position:absolute;left:18px;right:18px;top:17px;display:flex;justify-content:space-between;color:#f3ead8;font-size:7px;font-weight:900;letter-spacing:.16em;text-shadow:0 2px 8px #000}
  .ss-boot-load{margin-top:32px;width:min(390px,100%)}
  .ss-boot-status{display:flex;justify-content:space-between;gap:12px;margin-bottom:11px;color:#e5d8c2;font-size:8px;font-weight:900;letter-spacing:.14em}
  .ss-boot-percent{color:var(--brass);font-variant-numeric:tabular-nums}
  .ss-boot-track{height:5px;background:#f0e7d52b;overflow:hidden}
  .ss-boot-track i{display:block;width:0;height:100%;background:linear-gradient(90deg,#b85c40,#e2c184);box-shadow:0 0 14px #e2b477;transition:width .35s ease}
  .ss-boot-detail{display:flex;justify-content:space-between;gap:10px;margin-top:10px;color:#aeb5a7;font-size:7px;font-weight:800;letter-spacing:.12em}
  .ss-boot-detail b{color:#e3bd80}
  .ss-boot-foot{padding-top:13px;border-top:1px solid #f0e7d52b;color:#b9b09f;font-size:7px;font-weight:800;letter-spacing:.15em}
  .ss-boot-foot b{color:var(--brass)}
  .ss-boot-error{display:none;margin-top:14px;padding:12px;border:1px solid #d36d4c88;background:#251e19;color:#f0d8c6;font-size:10px;line-height:1.5}
  .ss-boot.is-error .ss-boot-error{display:block}
  .ss-boot-retry{margin-top:9px;padding:10px 14px;border:1px solid var(--brass);background:var(--brass);color:#172019;font-weight:900;font-size:8px;letter-spacing:.12em}
  @media(max-width:700px){.ss-boot{padding:18px 18px max(16px,env(safe-area-inset-bottom))}.ss-boot-main{display:flex;flex-direction:column;align-items:stretch;gap:13px;padding:16px 0}.ss-boot-title{font-size:clamp(66px,17vw,96px);margin:14px 0 9px}.ss-boot-copy{font-size:10px;margin:0}.ss-boot-art{min-height:clamp(150px,25vh,220px);max-height:220px;box-shadow:7px 7px 0 #0a110d}.ss-boot-load{margin-top:19px}.ss-boot-edition{font-size:6px}.ss-boot-foot{font-size:6px}}
  @media(max-height:650px) and (max-width:700px){.ss-boot-main{gap:8px;padding:8px 0}.ss-boot-art{min-height:125px}.ss-boot-title{font-size:60px}.ss-boot-load{margin-top:12px}}
  @media(prefers-reduced-motion:reduce){.ss-boot,.ss-boot *{transition:none!important;animation:none!important}}
  `;
  document.head.append(style);
  const root=document.createElement("section");
  root.className="ss-boot";root.id="ss-boot-screen";root.setAttribute("role","status");root.setAttribute("aria-live","polite");
  root.innerHTML=`
  <header class="ss-boot-head"><div class="ss-boot-brand"><span class="ss-boot-mark">SS</span><span>SEMESTER SURVIVAL<small>THE CAMPUS YEARS · 3D EDITION</small></span></div><div class="ss-boot-edition">UNIVERSITY LIFE SIMULATION<br>CHIROMO CAMPUS · KENYA</div></header>
  <main class="ss-boot-main"><div><div class="ss-boot-kicker">YOUR UNIVERSITY STORY STARTS HERE</div><h1 class="ss-boot-title">SEMESTER<br><em>SURVIVAL.</em></h1><p class="ss-boot-copy">The campus is waking up. Preparing your world, your runner and the road ahead.</p>
  <div class="ss-boot-load"><div class="ss-boot-status"><span data-boot-status>INITIALISING GAME</span><b class="ss-boot-percent" data-boot-percent>0%</b></div><div class="ss-boot-track"><i data-boot-bar></i></div><div class="ss-boot-detail"><span data-boot-detail>CHECKING GAME SYSTEMS</span><b>PLEASE WAIT</b></div><div class="ss-boot-error" data-boot-error>Something prevented the campus from loading.<br><button class="ss-boot-retry" type="button">RETRY LOADING</button></div></div></div>
  <div class="ss-boot-art"><div class="ss-boot-art-label"><span>01 / THE FRESHER</span><b>CHIROMO CAMPUS</b></div><svg viewBox="0 0 720 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="bootRoad" x2="0" y2="1"><stop stop-color="#b9a987"/><stop offset="1" stop-color="#554f40"/></linearGradient><linearGradient id="bootBuilding" x2="0" y2="1"><stop stop-color="#d2c4a1"/><stop offset="1" stop-color="#786f59"/></linearGradient></defs><circle cx="530" cy="125" r="65" fill="#e7c88d" opacity=".8"/><path d="M0 330 120 230 245 285 370 205 510 285 640 210 720 255V520H0Z" fill="#536b4c"/><path d="M80 315V160l270-35 260 40v155Z" fill="url(#bootBuilding)" stroke="#e4d4ad" stroke-width="5"/><path d="M55 164 350 95l290 70-30 25-260-57-265 57Z" fill="#4b5545"/><g fill="#344b43"><path d="M110 190h42v62h-42zm76-10h42v72h-42zm76-10h42v72h-42zm76-1h42v72h-42zm76 7h42v72h-42zm76 9h42v62h-42z"/></g><path d="M0 382q180-65 360-20t360 5v153H0Z" fill="#314b36"/><path d="M280 520 330 355h65l70 165Z" fill="url(#bootRoad)"/><g fill="#d6c49e" opacity=".75"><path d="M348 520 357 390h10l-1 130z"/><path d="M402 520 385 390h8l29 130z"/></g><g fill="#294331"><circle cx="75" cy="300" r="67"/><circle cx="650" cy="295" r="83"/><circle cx="590" cy="345" r="48"/></g><g fill="#745b42"><path d="M66 300h18v105H66zm574-4h18v112h-18z"/></g><g transform="translate(390 300)"><ellipse cx="0" cy="190" rx="56" ry="9" fill="#17231c" opacity=".55"/><path d="m-21 87-10 73 19 3 21-67 14 66 20-2-6-83Z" fill="#202b28"/><path d="m-22 45-14 50 21 8 20-38 17 39 19-7-17-58Z" fill="#b94f36"/><path d="M-28 3q29-18 57 4l-2 42q-24 23-50 0Z" fill="#b87d55"/><path d="M-34 3q28-32 68-5l-7 15q-28-13-55 5Z" fill="#b84631"/><path d="M-29 15q28-11 52 1" fill="none" stroke="#e4b17c" stroke-width="5"/><path d="m-10 23 5 1m13-1 5-1" stroke="#211c18" stroke-width="3" stroke-linecap="round"/><path d="M-3 36q8 5 16 0" fill="none" stroke="#633b2c" stroke-width="2" stroke-linecap="round"/></g><g fill="#e4c58f" opacity=".65"><circle cx="145" cy="390" r="3"/><circle cx="175" cy="420" r="2"/><circle cx="570" cy="410" r="3"/><circle cx="535" cy="365" r="2"/></g></svg></div></main>
  <footer class="ss-boot-foot"><span>BUILT FOR THE LONG ROAD <b>·</b> EVERY RUN COUNTS</span><span>LOADING CAMPUS WORLD <b>●</b></span></footer>`;
  document.body.append(root);
  const status=root.querySelector("[data-boot-status]"),detail=root.querySelector("[data-boot-detail]"),percent=root.querySelector("[data-boot-percent]"),bar=root.querySelector("[data-boot-bar]");
  let current=0,done=false;
  const labels={systems:["INITIALISING GAME","CHECKING GAME SYSTEMS"],campus:["LOADING CAMPUS","DOWNLOADING UNIVERSITY ENVIRONMENT"],campusReady:["BUILDING CAMPUS WORLD","PREPARING CAMPUS LIGHTING & GEOMETRY"],jay:["PREPARING YOUR RUNNER","LOADING JAY · CHARACTER & ANIMATIONS"],renderer:["SETTING UP 3D ENGINE","PREPARING THE RENDERER"],ready:["CAMPUS READY","FINALISING GAME SESSION"],error:["CAMPUS LOAD FAILED","CHECK YOUR CONNECTION AND TRY AGAIN"]};
  function update(value,phase,sub){
    if(done)return;
    if(typeof value==="number"&&Number.isFinite(value))current=Math.max(current,Math.min(98,Math.round(value)));
    else if(phase==="campus")current=Math.max(current,5);
    const copy=labels[phase]||labels.systems;
    status.textContent=copy[0];detail.textContent=sub||copy[1];percent.textContent=current+"%";bar.style.width=current+"%";
  }
  function complete(){
    if(done)return;current=100;percent.textContent="100%";bar.style.width="100%";status.textContent="CAMPUS READY";detail.textContent="WELCOME TO CHIROMO CAMPUS";done=true;
    setTimeout(()=>{root.classList.add("is-done");document.querySelector(".shell")?.style.setProperty("display","block");setTimeout(()=>root.remove(),700);},420);
  }
  function fail(error){
    if(done)return;root.classList.add("is-error");status.textContent="LOAD INTERRUPTED";detail.textContent="THE CAMPUS DID NOT FINISH LOADING";percent.textContent=current+"%";
    root.querySelector("[data-boot-error]").firstChild.textContent=(error?.message||"Something prevented the campus from loading.")+" ";
  }
  root.querySelector(".ss-boot-retry").addEventListener("click",()=>location.reload());
  update(2,"systems");
  return {update,complete,fail,element:root};
}
