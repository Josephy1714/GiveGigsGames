(() => {
  "use strict";
  if (window.__semesterSurvivalLoaderInstalled) return;
  window.__semesterSurvivalLoaderInstalled = true;

  const style = document.createElement("style");
  style.textContent = `
    #ss-startup-loader{
      --ss-gold:#f2c56f;--ss-cream:#fff4dc;--ss-amber:#d58b3d;--ss-forest:#17251d;
      position:fixed;inset:0;z-index:10000;display:flex;flex-direction:column;justify-content:space-between;
      padding:max(18px,env(safe-area-inset-top)) clamp(18px,4vw,54px) max(18px,env(safe-area-inset-bottom));
      overflow:hidden;color:var(--ss-cream);font-family:Manrope,system-ui,sans-serif;
      background:linear-gradient(180deg,rgba(11,19,14,.68),rgba(11,19,14,.05) 34%,rgba(11,19,14,.08) 57%,rgba(11,19,14,.82));
      opacity:1;visibility:visible;transition:opacity .65s ease,visibility .65s ease;
    }
    #ss-startup-loader.is-done{opacity:0;visibility:hidden;pointer-events:none}
    #ss-startup-loader:before{content:"";position:absolute;inset:0;pointer-events:none;border:1px solid #f6dca533;margin:12px}
    #ss-startup-loader .ss-load-head,#ss-startup-loader .ss-load-panel{position:relative;z-index:1}
    #ss-startup-loader .ss-load-head{display:flex;align-items:center;justify-content:space-between;gap:16px}
    #ss-startup-loader .ss-load-brand{display:flex;align-items:center;gap:11px;text-shadow:0 2px 12px #000}
    #ss-startup-loader .ss-load-mark{display:grid;place-items:center;width:43px;height:43px;border:1px solid #fff0c9;border-radius:12px;background:linear-gradient(145deg,#f6dca5 0%,#bd8544 48%,#7e4a2b 100%);box-shadow:inset 0 2px 2px #fff9,0 4px 0 #633d27,0 8px 18px #0008;color:#34251b;font:1000 16px "Barlow Condensed",Impact,sans-serif}
    #ss-startup-loader .ss-load-wordmark{font:900 14px "Barlow Condensed",Impact,sans-serif;letter-spacing:.13em;text-transform:uppercase}
    #ss-startup-loader .ss-load-wordmark small{display:block;margin-top:3px;color:#f2dfbc;font:800 7px Manrope,Arial,sans-serif;letter-spacing:.2em}
    #ss-startup-loader .ss-load-edition{padding:9px 12px;border:1px solid #fff0c977;border-radius:10px;background:#18231dbb;color:#ffe5b3;font-size:8px;font-weight:900;letter-spacing:.16em;text-shadow:0 1px 5px #000}
    #ss-startup-loader .ss-load-panel{width:min(480px,100%);margin:auto 0 5vh;padding:clamp(20px,3vw,30px);border:1px solid #ffe0a477;border-radius:18px;background:linear-gradient(145deg,rgba(30,43,33,.94),rgba(12,22,16,.94));box-shadow:inset 0 2px 1px #fff2,0 8px 0 #39281c,0 22px 55px #0009;backdrop-filter:blur(12px)}
    #ss-startup-loader .ss-load-kicker{display:flex;align-items:center;gap:9px;color:#f6d99f;font-size:8px;font-weight:1000;letter-spacing:.2em}
    #ss-startup-loader .ss-load-kicker:before{content:"";width:24px;height:2px;background:#e7ae59}
    #ss-startup-loader h1{margin:13px 0 8px;color:#fff4dc;font:1000 clamp(36px,7vw,58px)/.9 "Barlow Condensed",Impact,sans-serif;letter-spacing:.015em;text-transform:uppercase;text-shadow:0 4px 18px #0008}
    #ss-startup-loader h1 em{color:#f1bd63;font-style:normal}
    #ss-startup-loader .ss-load-description{margin:0 0 21px;color:#e0d4bd;font-size:10px;line-height:1.7}
    #ss-startup-loader .ss-load-progress-head{display:flex;justify-content:space-between;gap:12px;margin-bottom:8px;color:#f6e7c9;font-size:7px;font-weight:1000;letter-spacing:.16em}
    #ss-startup-loader .ss-load-progress-head b{color:#ffda91;font-variant-numeric:tabular-nums}
    #ss-startup-loader .ss-load-track{height:7px;padding:1px;overflow:hidden;border:1px solid #f4d59a77;border-radius:20px;background:#090f0b;box-shadow:inset 0 2px 4px #000b}
    #ss-startup-loader .ss-load-track i{display:block;width:8%;height:100%;border-radius:20px;background:linear-gradient(90deg,#a75d2d,#e5a746 55%,#fff0b9);box-shadow:0 0 13px #f5c66f;transition:width .45s ease}
    #ss-startup-loader .ss-load-status{min-height:15px;margin-top:12px;color:#f5d18d;font-size:8px;font-weight:900;letter-spacing:.13em}
    #ss-startup-loader .ss-load-retry{display:none;margin-top:15px;padding:12px 17px;border:1px solid #fff0c9;border-radius:11px;background:linear-gradient(180deg,#fff1b8 0%,#f2bd57 37%,#d18432 100%);box-shadow:inset 0 3px 2px #fff, inset 0 -4px 0 #a85c22,0 4px 0 #6c3d20;color:#492b18;font:1000 11px Manrope,Arial,sans-serif;letter-spacing:.14em}
    #ss-startup-loader.is-error .ss-load-retry{display:inline-block}
    #ss-startup-loader .ss-load-footer{display:flex;justify-content:space-between;gap:12px;margin-top:17px;padding-top:12px;border-top:1px solid #fff3;color:#d7c8aa;font-size:7px;font-weight:900;letter-spacing:.15em}
    #ss-startup-loader .ss-load-footer b{color:#f6d28b}
    @media(max-width:600px){#ss-startup-loader{padding-left:17px;padding-right:17px}#ss-startup-loader:before{margin:7px}#ss-startup-loader .ss-load-panel{margin-bottom:3vh;padding:21px 18px;border-radius:15px}#ss-startup-loader .ss-load-edition{font-size:6px;padding:8px}#ss-startup-loader .ss-load-wordmark{font-size:12px}}
    @media(max-height:520px) and (orientation:landscape){#ss-startup-loader .ss-load-panel{width:min(420px,60vw);margin-bottom:0;padding:14px 18px}#ss-startup-loader h1{font-size:34px;margin:8px 0}#ss-startup-loader .ss-load-description{margin-bottom:10px}#ss-startup-loader .ss-load-footer{margin-top:9px;padding-top:7px}}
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
      <div class="ss-load-head">
        <div class="ss-load-brand"><span class="ss-load-mark">SS</span><span class="ss-load-wordmark">SEMESTER SURVIVAL<small>THE CAMPUS YEARS · NAIROBI</small></span></div>
        <span class="ss-load-edition">3D CAMPUS EDITION</span>
      </div>
      <div class="ss-load-panel">
        <div class="ss-load-kicker">WELCOME TO CHIROMO CAMPUS</div>
        <h1>YOUR STORY.<br><em>YOUR NEXT RUN.</em></h1>
        <p class="ss-load-description">Jay is getting the campus ready. Take a breath — your university years are waiting.</p>
        <div class="ss-load-progress-head"><span>PREPARING YOUR WORLD</span><b>08%</b></div>
        <div class="ss-load-track"><i></i></div>
        <div class="ss-load-status">SETTING THE SCENE…</div>
        <button class="ss-load-retry" type="button">RELOAD CAMPUS ↗</button>
        <div class="ss-load-footer"><span>CHIROMO · NAIROBI</span><span>SEMESTER <b>01 / 08</b></span></div>
      </div>`;
    document.body.append(root);
    const bar = root.querySelector(".ss-load-track i");
    const number = root.querySelector(".ss-load-progress-head b");
    const status = root.querySelector(".ss-load-status");
    root.querySelector(".ss-load-retry").addEventListener("click", () => window.location.reload());

    let campusReady = !!window.__ssCampusOpeningComplete;
    let campusMenuReady = !!window.__ssCampusMenuReady;
    let rendererReady = !!window.__ssRunnerRendererReady;
    let failed = false;
    const update = () => {
      let progress = 8;
      let message = "SETTING THE SCENE…";
      if (rendererReady) { progress = 58; message = "3D RUNNER READY · PREPARING CAMPUS"; }
      if (campusMenuReady) { progress = 82; message = "CAMPUS ASSETS READY · INTRODUCING JAY"; }
      if (campusReady) { progress = 96; message = "JAY IS IN POSITION"; }
      if (campusReady && rendererReady) {
        progress = 100; message = "ALL SYSTEMS READY";
        bar.style.width = "100%"; number.textContent = "100%"; status.textContent = message;
        window.setTimeout(() => { root.classList.add("is-done"); window.setTimeout(() => { root.remove(); style.remove(); }, 750); }, 350);
        return;
      }
      bar.style.width = progress + "%";
      number.textContent = String(progress).padStart(2, "0") + "%";
      status.textContent = message;
    };
    window.addEventListener("ss-campus-menu-ready", () => { campusMenuReady = true; update(); }, { once: true });
    window.addEventListener("ss-campus-opening-complete", () => { campusReady = true; update(); }, { once: true });
    window.addEventListener("ss-renderer-ready", () => { rendererReady = true; update(); }, { once: true });
    window.addEventListener("ss-campus-error", event => { failed = true; root.classList.add("is-error"); status.textContent = "CAMPUS LOAD FAILED: " + (event.detail?.message || "CHECK ASSETS AND RELOAD"); }, { once: true });
    window.addEventListener("ss-renderer-error", () => { failed = true; root.classList.add("is-error"); status.textContent = "THE 3D WORLD COULD NOT START — CHECK WEBGL AND RELOAD"; }, { once: true });
    window.setTimeout(() => {
      if (root.isConnected && !(campusReady && rendererReady) && !failed) {
        root.classList.add("is-error");
        status.textContent = "CAMPUS IS TAKING LONGER THAN EXPECTED — CHECK YOUR CONNECTION";
      }
    }, 35000);
    update();
  };
  if (document.body) mount();
  else document.addEventListener("DOMContentLoaded", mount, { once: true });
})();