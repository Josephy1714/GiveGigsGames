const assetRoot=new URL("./",window.location.href).href;
const assetFile=p=>assetRoot+p.split("/").map(encodeURIComponent).join("/");
const byId=id=>document.getElementById(id);
let localObjectUrl=null;
let viewer=null;
const originalOpen=window.openDetails;
function closePreview(){
  if(viewer){viewer.pause();viewer=null;}
  byId("modal-backdrop").classList.remove("open");
  document.body.style.overflow="";
}
function addViewerControls(){
  const bar=document.createElement("div");
  bar.className="viewer-tools";
  bar.id="viewer-tools";
  bar.innerHTML='<button class="play-control" id="viewer-play">Play</button><select id="viewer-animation" aria-label="Animation"><option>Loading animations…</option></select><button id="viewer-pause">Pause</button><button id="viewer-reset">Reset view</button><label><input id="viewer-spin" type="checkbox" checked> Auto rotate</label><span id="viewer-info" class="viewer-hint">Drag to orbit · scroll to zoom</span>';
  const preview=byId("modal-preview");
  preview.insertAdjacentElement("afterend",bar);
  viewer=byId("asset-live-viewer");
  viewer.addEventListener("load",()=>{
    const names=viewer.availableAnimations||[];
    const select=byId("viewer-animation");
    select.innerHTML=names.length?names.map((name,index)=>'<option value="'+index+'">'+name.replace(/[&<>"]/g,"")+'</option>').join(""):'<option value="">No embedded animations</option>';
    byId("viewer-info").textContent=names.length?names.length+" embedded animations":"Static model · no embedded animations";
    if(names.length){viewer.animationName=names[0];viewer.play({repetitions:Infinity});}
  });
  viewer.addEventListener("error",()=>{byId("viewer-info").textContent="Preview could not load. Please retry or check the asset file.";byId("modal-description").textContent="The 3D model failed to load. The preview file may be unavailable or unsupported."});
  byId("viewer-play").onclick=()=>{if(viewer&&viewer.availableAnimations.length){viewer.animationName=viewer.availableAnimations[Number(byId("viewer-animation").value||0)];viewer.play({repetitions:Infinity});}};
  byId("viewer-pause").onclick=()=>viewer&&viewer.pause();
  byId("viewer-animation").onchange=()=>{if(viewer&&viewer.availableAnimations.length){viewer.animationName=viewer.availableAnimations[Number(byId("viewer-animation").value)];viewer.play({repetitions:Infinity});}};
  byId("viewer-reset").onclick=()=>viewer&&viewer.resetTurntableRotation();
  byId("viewer-spin").onchange=e=>{if(viewer)viewer.autoRotate=e.target.checked;};
}
function showGlbPreview(asset){
  const file=asset.localUrl||assetFile(asset.files.find(f=>/\.glb$/i.test(f.path)).path);
  const preview=byId("modal-preview");
  preview.innerHTML='<div class="model-stage"><model-viewer id="asset-live-viewer" src="'+file+'" camera-controls auto-rotate shadow-intensity="1" exposure="1" environment-image="neutral" alt="'+asset.name+' interactive 3D preview"></model-viewer></div><button class="modal-close" id="modal-close" aria-label="Close">×</button>';
  const old=byId("viewer-tools");if(old)old.remove();
  byId("modal-title").textContent=asset.name;
  byId("modal-description").textContent=asset.localUrl?"Local preview only. Your model stays in this browser and is not uploaded.":"Rotate, zoom and inspect this model. Select an embedded animation to preview it.";
  byId("modal-license").textContent=asset.localUrl?"LOCAL FILE":asset.license?.name||"Licence pending";
  if(asset.localUrl){
    byId("modal-meta").innerHTML='<div class="meta-card"><small>FILE</small><strong>'+asset.name+'</strong></div><div class="meta-card"><small>SIZE</small><strong>'+asset.localSize+'</strong></div>';
    byId("modal-files").innerHTML='<p class="filter-hint">Temporary browser preview. Nothing has been uploaded or saved.</p>';
    byId("modal-credit").textContent="Local file preview · GLB format.";
  }
  byId("modal-backdrop").classList.add("open");
  document.body.style.overflow="hidden";
  byId("modal-close").onclick=closePreview;
  addViewerControls();
}
window.openDetails=function(asset){
  if(!asset)return;
  const glb=asset.files&&asset.files.find(f=>/\.glb$/i.test(f.path));
  if(glb||asset.localUrl){showGlbPreview(asset);if(!asset.localUrl){const src=asset.source||{},lic=asset.license||{};const source=src.url?'<a href="'+src.url+'" target="_blank" rel="noopener">'+(src.name||"Creator")+'</a>':(src.name||"Creator details pending");const license=lic.url?'<a href="'+lic.url+'" target="_blank" rel="noopener">'+(lic.name||"Licence")+'</a>':(lic.name||"Licence details pending");byId("modal-meta").innerHTML='<div class="meta-card"><small>FORMAT</small><strong>GLB</strong></div><div class="meta-card"><small>PACKAGE SIZE</small><strong>'+Math.round((glb.sizeBytes||0)/1024)+' KB</strong></div><div class="meta-card"><small>COMPATIBILITY</small><strong>'+(asset.engines||[]).join(", ")+'</strong></div><div class="meta-card"><small>FILES</small><strong>'+asset.files.length+' file(s)</strong></div>';byId("modal-files").innerHTML=asset.files.map(f=>'<div class="file-row"><div><span class="file-name">'+f.path.split("/").pop()+'</span><span class="file-size">'+Math.round((f.sizeBytes||0)/1024)+' KB · agent-accessible</span></div></div>').join("");const prior=byId("modal-select-asset");if(prior)prior.remove();if(!asset.localUrl&&asset.id){const chosen=window.isAssetSelected&&window.isAssetSelected(asset.id);byId("modal-files").insertAdjacentHTML("beforebegin",'<button type="button" class="select-asset modal-select" id="modal-select-asset">'+(chosen?"Selected ✓":"Add to project +")+"</button>");byId("modal-select-asset").onclick=()=>{const active=window.toggleAssetSelection?window.toggleAssetSelection(asset.id):false;byId("modal-select-asset").textContent=active?"Selected ✓":"Add to project +";byId("modal-select-asset").classList.toggle("selected",active)}}byId("modal-credit").innerHTML="CREATOR & LICENCE · "+source+"<br>Licence: "+license+(lic.notes?"<br>"+lic.notes:"");}return;}
  originalOpen(asset);
};
document.addEventListener("click",event=>{
  const card=event.target.closest(".asset-preview");
  if(card){const article=card.closest(".asset-card");const button=article&&article.querySelector(".details");if(button)button.click();}
});
byId("modal-backdrop").addEventListener("click",event=>{if(event.target===byId("modal-backdrop"))closePreview();});
document.addEventListener("keydown",event=>{if(event.key==="Escape")closePreview();});
document.addEventListener("DOMContentLoaded",()=>{
  const input=byId("local-model-file");
  if(!input)return;
  byId("choose-local-model").addEventListener("click",()=>input.click());
  input.addEventListener("change",event=>{
    const file=event.target.files&&event.target.files[0];if(!file)return;
    if(!/\.glb$/i.test(file.name)){byId("local-model-status").textContent="Please choose a .GLB file.";return;}
    if(localObjectUrl)URL.revokeObjectURL(localObjectUrl);
    localObjectUrl=URL.createObjectURL(file);
    const pseudo={name:file.name,localUrl:localObjectUrl,localSize:(file.size/1048576).toFixed(2)+" MB",files:[],license:{name:"Local file"}};
    window.openDetails(pseudo);
    byId("local-model-status").textContent=file.name+" · loaded locally";
  });
  document.querySelectorAll(".workspace-tab").forEach(tab=>tab.addEventListener("click",()=>{
    document.querySelectorAll(".workspace-tab").forEach(x=>x.classList.toggle("active",x===tab));
    const name=tab.dataset.workspace;
    const category=byId("category-filter");
    const media=document.querySelectorAll('input[name="media"]');
    category.value="";
    media.forEach(x=>x.checked=x.value==="");
    if(name==="characters"){const option=[...category.options].find(x=>x.value==="characters");if(option)category.value="characters";else{const search=byId("search");search.value="character";}}
    if(name==="environments"){const option=[...category.options].find(x=>x.value==="environments");if(option)category.value="environments";}
    if(name==="props"){const option=[...category.options].find(x=>x.value==="props");if(option)category.value="props";}if(["vehicles","buildings","roads","zombies","audio","animation"].includes(name)){const option=[...category.options].find(x=>x.value===name);if(option)category.value=name;else if(name==="audio")media.forEach(x=>x.checked=x.value==="audio");}
    byId("search").dispatchEvent(new Event("input",{bubbles:true}));
  }));
});

const catalogApi=window.GIVEGIGS_ASSET_HUB_CATALOG_API_URL||"";
const originalLiveOpen=window.openDetails;
window.openDetails=async function(asset){
  originalLiveOpen(asset);
  if(!asset||!asset.id||!catalogApi)return;
  const description=byId("modal-description");
  if(description)description.textContent="Loading provider manifest and interactive preview…";
  try{
    const response=await fetch(catalogApi+"?id="+encodeURIComponent(asset.id));
    const detail=await response.json();
    if(!response.ok)throw new Error(detail.error||"Preview manifest unavailable");
    const preview=byId("modal-preview");
    const modelUrl=detail.previewModelUrl;
    const audioUrl=detail.mediaType==="audio"?(detail.fileRecords||[]).find(f=>/^https:\/\//i.test(f.url||""))?.url:null;
    if(audioUrl){
      const safeAudio=audioUrl.replace(/&/g,"&amp;").replace(/"/g,"&quot;");
      preview.innerHTML='<div style="display:grid;place-items:center;min-height:190px;padding:28px;background:#24231f;color:#f2efe8"><div style="width:min(100%,520px)"><div style="font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#d6a43b;margin-bottom:14px">Audio preview</div><audio controls preload="metadata" style="width:100%" src="'+safeAudio+'"></audio></div></div><button class="modal-close" id="modal-close" aria-label="Close">×</button>';
      byId("modal-close").onclick=closePreview;
      if(description)description.textContent="Listen to the provider-hosted sound preview. Use the source and licence details before integrating it.";
    }else if(modelUrl){
      const oldTools=byId("viewer-tools");if(oldTools)oldTools.remove();
      preview.innerHTML='<div class="model-stage"><model-viewer id="asset-live-viewer" src="'+modelUrl.replace(/&/g,"&amp;").replace(/"/g,"&quot;")+'" camera-controls auto-rotate shadow-intensity="1" exposure="1" environment-image="neutral" alt="'+String(asset.name).replace(/[&<>"']/g,"")+' interactive 3D preview"></model-viewer></div><button class="modal-close" id="modal-close" aria-label="Close">×</button>';
      byId("modal-close").onclick=closePreview;
      addViewerControls();
      const viewer=byId("asset-live-viewer");
      viewer.addEventListener("error",()=>{if(description)description.textContent="The provider model preview failed to load. The source thumbnail and original asset link remain available."});
      if(description)description.textContent="Interactive 3D preview · drag to orbit, scroll to zoom. This preview is streamed from the original provider.";
    }else if(description){
      description.textContent=detail.mediaType==="hdri"?"Environment HDRI · inspect the source thumbnail and retrieve the original HDR/EXR files from Poly Haven.":"Provider preview loaded. This asset does not expose a browser-compatible 3D preview file.";
    }
    const credit=byId("modal-credit");
    if(credit&&detail.source?.url)credit.innerHTML='SOURCE · <a href="'+detail.source.url+'" target="_blank" rel="noopener">Poly Haven original asset</a><br>Licence: <a href="'+(detail.license?.url||"#")+'" target="_blank" rel="noopener">'+(detail.license?.name||"Licence details")+'</a>';
    const files=byId("modal-files");
    const fmtBytes=value=>value===null||value===undefined||!Number.isFinite(Number(value))?"Size unverified":Number(value)===0?"0 B":Number(value)<1024?Number(value)+" B":Number(value)<1048576?(Number(value)/1024).toFixed(Number(value)<10240?1:0)+" KB":(Number(value)/1048576).toFixed(2)+" MB";
    const records=Array.isArray(detail.fileRecords)?detail.fileRecords:[];
    const known=records.length>0&&records.every(f=>f.sizeBytes!==null&&f.sizeBytes!==undefined&&Number.isFinite(Number(f.sizeBytes)));
    const total=detail.delivery?.totalSizeBytes;
    const meta=byId("modal-meta");
    if(meta){
      const existing=meta.innerHTML;
      meta.innerHTML=existing+'<div class="meta-card"><small>PACKAGE SIZE</small><strong>'+(detail.delivery?.sizeStatus==="not_published_by_source"?"Not published by source":fmtBytes(total))+'</strong></div><div class="meta-card"><small>'+(detail.delivery?.itemCount?"PACK CONTENTS":"PROVIDER FILES")+'</small><strong>'+(detail.delivery?.itemCount?detail.delivery.itemCount+" items":records.length+(records.length===1?' file':' files'))+'</strong></div>';
    }
    if(files){
      files.innerHTML=records.length?records.map(f=>{
        const label=String(f.path||"Provider file").split("/").filter(Boolean).slice(-2).join("/");
        const href=String(f.url||"");
        const safeHref=/^https:\/\//i.test(href)?href:"";
        return '<div class="file-row"><div><span class="file-name">'+label.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))+'</span><span class="file-size">'+fmtBytes(f.sizeBytes)+' · '+(f.role==="dependency"?"dependency":"provider file")+(f.md5?' · MD5 '+f.md5:'')+'</span></div>'+(safeHref?'<a href="'+safeHref+'" target="_blank" rel="noopener">Source file ↗</a>':'')+'</div>';
      }).join(""):(detail.delivery?.itemCount?'<p class="filter-hint">'+detail.delivery.itemCount+' items are listed in this external pack. '+(total!==null&&total!==undefined?'The total package size is indexed from the pack manifest; individual files are also searchable separately where available.':'The provider has not published a reliable package size, so it is marked unverified rather than 0 KB.')+' <a href="'+String(detail.source?.url||detail.downloadUrl||"#")+'" target="_blank" rel="noopener">Open original source ↗</a></p>':'<p class="filter-hint">The provider did not return individual file sizes for this item. Size is unverified, not 0 KB. Open the source page to inspect available formats and downloads.</p>');
      files.insertAdjacentHTML("beforeend",'<p class="filter-hint">'+(known?'All '+records.length+' listed files have provider-reported byte sizes.':'Some file sizes or variants are unavailable from the provider. Unknown values are not counted as zero.')+' GiveGigs agent retrieval remains available through the connected MCP tools.</p>');
    }
  }catch(error){if(description)description.textContent="Live preview details unavailable: "+error.message}
};
