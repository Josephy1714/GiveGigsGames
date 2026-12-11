/* Semester Survival premium destination-screen controller. Preserves existing game state and purchase logic. */
(()=>{"use strict";
const $=(s,r=document)=>r.querySelector(s);
const shell=$(".shell"),header=shell?.querySelector(":scope > header"),campus=$("#ss-campus-menu");
if(!shell||!header||!campus)return;
const pageNames={missions:"Campus Missions",stats:"Player Records",notifications:"Campus Notices",rewards:"Daily Stipend",settings:"Game Options",shop:"Campus Store",upgrades:"Run Upgrades",journey:"Semester Journey",locker:"Jay's Locker"};
const back=document.createElement("button");back.type="button";back.className="ss-ui-back";back.textContent="CAMPUS";back.setAttribute("aria-label","Return to campus main menu");
const brand=header.querySelector(".brand");brand?.after(back);
const goCampus=()=>$("#ss-menu-return")?.click();
back.addEventListener("click",goCampus);
const wallet=header.querySelector(".wallet");if(wallet){wallet.setAttribute("aria-label","Campus coin balance and quick settings");}
const titlebar=document.createElement("div");titlebar.className="ss-ui-screen-context";titlebar.setAttribute("aria-live","polite");
const main=shell.querySelector(":scope > main");main?.prepend(titlebar);
const sync=()=>{
 const active=$(".page.active",shell);if(!active)return;
 const title=pageNames[active.id]||"Campus";
 titlebar.textContent=title.toUpperCase();
 active.dataset.ssScreen=active.id;
 shell.dataset.ssActiveScreen=active.id;
};
const observer=new MutationObserver(sync);
shell.querySelectorAll(".page").forEach(p=>observer.observe(p,{attributes:true,attributeFilter:["class"]}));
sync();
document.querySelectorAll("[data-ss-menu-page]").forEach(btn=>btn.addEventListener("click",()=>{if(btn.dataset.ssMenuPage==="characters"){setTimeout(sync,50);return;}setTimeout(sync,60);}));
document.querySelectorAll("[data-page]").forEach(btn=>btn.addEventListener("click",()=>setTimeout(sync,50)));
document.addEventListener("click",e=>{
 const target=e.target.closest("[data-ss-notice-target]");if(target)setTimeout(sync,50);
});
/* Replace the legacy browser confirmation with a game-styled confirmation panel. */
const reset=$("#reset");
if(reset){
 const modal=document.createElement("div");modal.className="ss-ui-confirm";modal.hidden=true;modal.innerHTML='<section class="ss-ui-confirm-card" role="dialog" aria-modal="true" aria-labelledby="ss-ui-confirm-title"><small>ACCOUNT CONTROL</small><h2 id="ss-ui-confirm-title">Reset your journey?</h2><p>This erases your saved semester progress, coins, upgrades and records on this device. This cannot be undone.</p><div class="ss-ui-confirm-actions"><button type="button" data-cancel>KEEP PROGRESS</button><button type="button" data-confirm>RESET GAME</button></div></section>';
 document.body.append(modal);
 const close=()=>{modal.hidden=true;reset.focus();};
 modal.querySelector("[data-cancel]").addEventListener("click",close);
 modal.addEventListener("click",e=>{if(e.target===modal)close();});
 modal.querySelector("[data-confirm]").addEventListener("click",()=>{modal.hidden=true;reset.dataset.ssConfirmed="true";reset.click();delete reset.dataset.ssConfirmed;});
 reset.addEventListener("click",e=>{if(reset.dataset.ssConfirmed==="true")return;e.preventDefault();e.stopImmediatePropagation();modal.hidden=false;modal.querySelector("[data-cancel]").focus();},true);
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!modal.hidden)close();});
}
/* Make the page title bar contextual without changing the campus-menu composition. */
const contextStyle=document.createElement("style");contextStyle.textContent='body.ss-menu-browsing .ss-ui-screen-context{display:block;position:absolute;right:clamp(18px,4vw,58px);top:calc(76px + 19px);z-index:2;color:#c1b59e;font:900 8px var(--b);letter-spacing:.2em;pointer-events:none}body.ss-menu-browsing .ss-ui-screen-context:before{content:"";display:inline-block;width:7px;height:7px;margin-right:8px;background:#d66a4b;transform:rotate(45deg)}@media(max-width:680px){body.ss-menu-browsing .ss-ui-screen-context{top:calc(66px + 13px);font-size:7px}}';document.head.append(contextStyle);
document.documentElement.dataset.ssAaaScreens="v1";
window.addEventListener("ss-ui-screen-sync",sync);
})();