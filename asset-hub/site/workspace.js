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
    if(name==="characters"){const option=[...category.options].find(x=>x.value==="characters");if(option)category.value="characters";else{const search=byId("search");search.value="character";}document.querySelectorAll("input[name=media]").forEach(x=>x.checked=x.value==="3d");}
    if(name==="environments"){const option=[...category.options].find(x=>x.value==="environments");if(option)category.value="environments";}
    if(name==="props"){const option=[...category.options].find(x=>x.value==="props");if(option)category.value="props";}
    byId("search").dispatchEvent(new Event("input",{bubbles:true}));
  }));
});

const agentApi=window.GIVEGIGS_ASSET_HUB_AGENT_API_URL||"";
const originalLiveOpen=window.openDetails;
window.openDetails=async function(asset){
  originalLiveOpen(asset);
  if(!asset||!asset.id||!agentApi)return;
  const description=byId("modal-description");
  if(description)description.textContent="Loading provider manifest and interactive preview…";
  try{
    const response=await fetch(agentApi+"?action=resolve&id="+encodeURIComponent(asset.id));
    const payload=await response.json();
    if(!response.ok)throw new Error(payload.error||"Asset manifest unavailable");
    const detail=payload.asset||{};
    const preview=byId("modal-preview");
    const modelUrl=detail.previewModelUrl||detail.files?.find(file=>/\\.glb(?:$|\\?)/i.test(file.path||file.url||""))?.url;
    if(modelUrl){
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
    if(credit)credit.innerHTML='SOURCE · <a href="'+String(detail.sourceUrl||"#").replace(/"/g,"&quot;")+'" target="_blank" rel="noopener">'+String(detail.provider||"Original provider").replace(/[&<>"]/g,"")+'</a><br>Licence: <a href="'+String(detail.license?.url||"#").replace(/"/g,"&quot;")+'" target="_blank" rel="noopener">'+String(detail.license?.name||"Licence details").replace(/[&<>"]/g,"") +'</a><br>Redistribution: '+String(detail.license?.redistribution||"unknown").replace(/[&<>"]/g,"")+'<br>Compatibility: '+String(detail.technical?.compatibilityStatus||"not tested").replace(/[&<>"]/g,"");
    const files=byId("modal-files");
    if(files){
      const rows=Array.isArray(detail.files)?detail.files:[];
      files.innerHTML=rows.length?rows.map((file,index)=>'<div class="file-row"><div><span class="file-name">'+String(file.path||'Asset file').replace(/[&<>"]/g,'')+'</span><span class="file-size">'+String(file.format||'file').toUpperCase()+' · '+(file.sizeBytes?Math.round(file.sizeBytes/1024)+' KB':'size unverified')+'</span></div><a class="btn btn-ghost" href="'+String(file.url||'#').replace(/"/g,'&quot;')+'" target="_blank" rel="noopener" download>Open file ↗</a></div>').join(''):'<p class="filter-hint">No direct file is exposed for this record. Use the official source page below; this record is not a verified direct download.</p>';
      const source=detail.sourceUrl||detail.integration?.instruction||'#';
      files.insertAdjacentHTML('beforeend','<p class="filter-hint">Agent status: '+String(detail.deliveryStatus||'unknown').replace(/[&<>"]/g,'')+'. '+String(detail.integration?.instruction||'Validate the file and licence before importing.').replace(/[&<>"]/g,'')+'</p><a class="btn btn-primary" href="'+String(source).replace(/"/g,'&quot;')+'" target="_blank" rel="noopener">Open official source ↗</a>');
    }
  }catch(error){if(description)description.textContent="Live preview details unavailable: "+error.message}
};
