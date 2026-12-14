(() => {
  "use strict";
  if (window.__semesterSurvivalLoaderInstalled) return;
  window.__semesterSurvivalLoaderInstalled = true;

  const style = document.createElement("style");
  style.textContent = `
    #ss-startup-loader{--ink:#111916;--paper:#f2eadb;--copper:#d66a4b;--brass:#dfbd83;position:fixed;inset:0;z-index:10000;display:grid;place-items:center;overflow:hidden;padding:26px;background:radial-gradient(ellipse at 72% 42%,#34483a 0%,#202f27 35%,#111916 76%);color:var(--paper);font-family:Manrope,Arial,sans-serif;opacity:1;visibility:visible;transition:opacity .65s ease,visibility .65s ease}
    #ss-startup-loader:before{content:"";position:absolute;inset:0;pointer-events:none;opacity:.18;background:linear-gradient(115deg,transparent 30%,#d7b47718 30.2%,transparent 30.6%,transparent 67%,#d7b47712 67.2%,transparent 67.6%),repeating-linear-gradient(0deg,transparent 0 47px,#f2eadb08 48px 49px)}
    #ss-startup-loader.is-done{opacity:0;visibility:hidden;pointer-events:none}
    #ss-startup-loader .ss-load-inner{position:relative;width:min(560px,100%);padding:clamp(28px,6vw,58px);border:1px solid #e0bd8740;background:linear-gradient(145deg,#1d2a23eF,#101713f5);box-shadow:16px 16px 0 #0a110d}
    #ss-startup-loader .ss-load-top{display:flex;align-items:center;gap:13px;padding-bottom:24px;border-bottom:1px solid #f2eadb2c}
    #ss-startup-loader .ss-load-mark{display:grid;place-items:center;width:46px;height:46px;background:linear-gradient(145deg,#e3bd7f,#b56a48);color:#172019;font:1000 20px Impact,Arial,sans-serif;letter-spacing:-.08em;transform:skew(-5deg);box-shadow:inset 0 2px 2px #fff8,0 4px 0 #633c2b}
    #ss-startup-loader .ss-load-brand{font-size:10px;font-weight:900;letter-spacing:.18em;line-height:1.5}
    #ss-startup-loader .ss-load-brand small{display:block;color:#c9bda8;font-size:7px;letter-spacing:.22em}
    #ss-startup-loader .ss-load-edition{margin-left:auto;color:#d9b97f;font-size:7px;font-weight:800;letter-spacing:.16em;text-align:right}
    #ss-startup-loader .ss-load-copy{padding:clamp(34px,7vw,58px) 0 32px}
    #ss-startup-loader .ss-load-kicker{color:#dfbd83;font-size:8px;font-weight:900;letter-spacing:.24em}
    #ss-startup-loader h1{margin:17px 0 12px;font-family:"Barlow Condensed",Impact,sans-serif;font-size:clamp(54px,12vw,88px);font-weight:900;line-height:.84;letter-spacing:-.025em;text-transform:uppercase}
    #ss-startup-loader h1 em{color:var(--copper);font-style:normal}
    #ss-startup-loader .ss-load-description{margin:0;color:#c9c1b2;font-size:11px;line-height:1.8}
    #ss-startup-loader .ss-load-track{height:4px;overflow:hidden;background:#f2eadb26;box-shadow:0 1px #0008}
    #ss-startup-loader .ss-load-track i{display:block;width:8%;height:100%;background:linear-gradient(90deg,#b85e42,#e3c18a);box-shadow:0 0 14px #e2b477;transition:width .5s ease}
    #ss-startup-loader .ss-load-meta{display:flex;justify-content:space-between;gap:12px;margin-top:12px;color:#c8bdab;font-size:7px;font-weight:900;letter-spacing:.17em}
    #ss-startup-loader .ss-load-meta b{color:#e2c18d;font-variant-numeric:tabular-nums}
    #ss-startup-loader .ss-load-status{min-height:16px;margin-top:19px;color:#e1bd82;font-size:8px;font-weight:800;letter-spacing:.15em}
    #ss-startup-loader .ss-load-retry{display:none;margin-top:18px;padding:11px 15px;border:1px solid #dfbd83;background:#d66a4b;color:#171a17;font:900 8px Manrope,Arial,sans-serif;letter-spacing:.16em}
    #ss-startup-loader.is-error .ss-load-retry{display:inline-block}
    #ss-startup-loader .ss-load-footer{display:flex;justify-content:space-between;gap:12px;padding-top:16px;border-top:1px solid #f2eadb26;color:#a9a391;font-size:7px;font-weight:800;letter-spacing:.14em}
    #ss-startup-loader .ss-load-footer b{color:#dfbd83}
    @media(max-width:480px){#ss-startup-loader{padding:18px}#ss-startup-loader .ss-load-inner{padding:26px 22px;box-shadow:8px 8px 0 #0a110d}#ss-startup-loader .ss-load-copy{padding:39px 0 27px}#ss-startup-loader .ss-load-edition{max-width:95px;font-size:6px}}
    @media(prefers-reduced-motion:reduce){#ss-startup-loader,#ss-startup-loader *{transition:none!important}}
  `;
  document.head.append(style);

  const mount = () => {
    if (!document.body || document.getElementById("ss-startup-loader")) return;
    const root = document.createElement("section");
    root.id = "ss-startup-loader";
    root.setAttribute("role", "status");
    root.setAttribute("aria-live", "polite");
    root.innerHTML = `
      <div class="ss-load-inner">
        <div class="ss-load-top">
          <span class="ss-load-mark">S/S</span>
          <span class="ss-load-brand">SEMESTER SURVIVAL<small>THE CAMPUS YEARS · NAIROBI</small></span>
          <span class="ss-load-edition">3D CAMPUS<br>EDITION</span>
        </div>
        <div class="ss-load-copy">
          <div class="ss-load-kicker">YOUR NEXT CHAPTER STARTS HERE</div>
          <h1>THE CAMPUS<br><em>IS CALLING.</em></h1>
          <p class="ss-load-description">Preparing the campus, Jay and your running world.<br>This should only take a moment.</p>
        </div>
        <div class="ss-load-track"><i></i></div>
        <div class="ss-load-meta"><span>LOADING GAME WORLD</span><b>08%</b></div>
        <div class="ss-load-status">INITIALIZING CAMPUS SYSTEMS</div>
        <button class="ss-load-retry" type="button">RELOAD GAME ↗</button>
        <div class="ss-load-footer"><span>CHIROMO CAMPUS</span><span>SEMESTER <b>01 / 08</b></span></div>
      </div>`;
    document.body.append(root);
    const bar = root.querySelector(".ss-load-track i");
    const number = root.querySelector(".ss-load-meta b");
    const status = root.querySelector(".ss-load-status");
    const retry = root.querySelector(".ss-load-retry");
    retry.addEventListener("click", () => window.location.reload());

    let campusReady = !!window.__ssCampusOpeningComplete;
    let rendererReady = !!window.__ssRunnerRendererReady;
    let loadReady = document.readyState === "complete";
    let failed = false;
    const update = () => {
      let progress = 8;
      let message = "INITIALIZING CAMPUS SYSTEMS";
      if (loadReady) { progress = 28; message = "LOADING CAMPUS ASSETS"; }
      if (campusReady) { progress = 66; message = "CAMPUS ENVIRONMENT READY"; }
      if (rendererReady) { progress = Math.max(progress, 88); message = "PREPARING JAY'S RUN"; }
      if (campusReady && rendererReady) {
        progress = 100;
        message = "ALL SYSTEMS READY";
        bar.style.width = progress + "%";
        number.textContent = String(progress).padStart(2, "0") + "%";
        status.textContent = message;
        window.setTimeout(() => {
          root.classList.add("is-done");
          window.setTimeout(() => { root.remove(); style.remove(); }, 750);
        }, 280);
        return;
      }
      bar.style.width = progress + "%";
      number.textContent = String(progress).padStart(2, "0") + "%";
      status.textContent = message;
    };
    window.addEventListener("load", () => { loadReady = true; update(); }, { once: true });
    window.addEventListener("ss-campus-opening-complete", () => { campusReady = true; update(); }, { once: true });
    window.addEventListener("ss-renderer-ready", () => { rendererReady = true; window.__ssRunnerRendererReady = true; update(); }, { once: true });
    window.addEventListener("ss-renderer-error", () => {
      failed = true;
      root.classList.add("is-error");
      status.textContent = "THE 3D WORLD COULD NOT START — CHECK WEBGL AND RELOAD";
    }, { once: true });
    window.setTimeout(() => {
      if (root.isConnected && !(campusReady && rendererReady) && !failed) {
        root.classList.add("is-error");
        status.textContent = "TAKING LONGER THAN EXPECTED — CHECK YOUR CONNECTION";
      }
    }, 35000);
    update();
  };

  if (document.body) mount();
  else document.addEventListener("DOMContentLoaded", mount, { once: true });
})();