import { createClient } from "npm:@supabase/supabase-js@2.49.1";
const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false}});
const HEADERS={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"content-type,x-discovery-secret","Access-Control-Allow-Methods":"POST,OPTIONS","Content-Type":"application/json; charset=utf-8"};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:HEADERS});
const sha=async(v:string)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(v))),b=>b.toString(16).padStart(2,"0")).join("");
const RAW_TGE="https://raw.githubusercontent.com/Hidencod/tge-assets/main/";
const RAW_AUDIO="https://raw.githubusercontent.com/eturner58/game-assets/main/";
const CC0="https://creativecommons.org/publicdomain/zero/1.0/";
const slug=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const safeUrlPath=(s:string)=>s.split("/").map(encodeURIComponent).join("/");
function classify(pack:string,name:string){
 const p=pack.toLowerCase(),n=name.toLowerCase();
 if(/\bzombie\b/.test(n))return "zombies";
 if(/city kit \(roads\)/.test(p)||/\broad\b|sidewalk|asphalt|intersection|roundabout|bridge|crosswalk|traffic light/.test(n))return "roads";
 if(/car kit/.test(p)||/\bcar\b|vehicle|ambulance|firetruck|fire truck|garbage truck|truck|tractor|bus|motorcycle/.test(n))return "vehicles";
 if(/\bbuilding\b|\bhouse\b|apartment|skyscraper|office block/.test(n)||/city kit \((commercial|suburban)\)/.test(p))return "buildings";
 if(/^character\b|\bskeleton\b|\bghost\b|\bvampire\b|\borc\b/.test(n)||/character/.test(p)&&!/(cane|crutch|wheelchair|aid)/.test(n))return "characters";
 if(/nature kit|mini forest|nature/.test(p))return "environments";
 return "props";
}
function tagsFor(pack:string,name:string,category:string){
 const tokens=(pack+" "+name).toLowerCase().split(/[^a-z0-9]+/).filter(x=>x.length>2);
 return [...new Set(["kenney","cc0","3d","glb","game-asset",category,slug(pack),...tokens])].slice(0,24);
}
async function fetchJson(url:string){
 const r=await fetch(url,{headers:{"User-Agent":"GiveGigsAssetHub/1.0 (+https://github.com/Josephy1714/GiveGigsGames)","Accept":"application/json"},signal:AbortSignal.timeout(60000)});
 if(!r.ok)throw new Error("Source fetch failed: "+r.status+" "+url);
 return await r.json();
}
async function upsertChunks(rows:any[],sourceName:string){
 let done=0;
 for(let i=0;i<rows.length;i+=150){
  const chunk=rows.slice(i,i+150);
  const {error}=await db.from("asset_hub_assets").upsert(chunk,{onConflict:"source_id,source_asset_id"});
  if(error)throw new Error(sourceName+" upsert failed at "+i+": "+error.message);
  done+=chunk.length;
 }
 return done;
}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:HEADERS});
 if(req.method!=="POST")return reply({error:"POST required"},405);
 const supplied=req.headers.get("x-discovery-secret")||"";
 const {data:setting}=await db.from("asset_hub_settings").select("discovery_secret_hash").eq("id",true).single();
 if(!setting||!supplied||await sha(supplied)!==setting.discovery_secret_hash)return reply({error:"Unauthorized"},401);
 let trigger="manual";try{if((await req.json())?.trigger==="scheduled")trigger="scheduled";}catch{}
 const now=new Date().toISOString();
 const {data:sources,error:sourceError}=await db.from("asset_hub_sources").select("id,slug,enabled").in("slug",["kenney-cc0-3d","kenney-audio"]);
 if(sourceError)return reply({error:sourceError.message},500);
 const modelSource=sources?.find(s=>s.slug==="kenney-cc0-3d"),audioSource=sources?.find(s=>s.slug==="kenney-audio");
 if(!modelSource?.enabled||!audioSource?.enabled)return reply({error:"Kenney model/audio sources are not both enabled"},409);
 try{
  const catalog=await fetchJson(RAW_TGE+"catalog.json");
  if(!Array.isArray(catalog.packs))throw new Error("Kenney 3D catalogue has an unexpected shape");
  const models:any[]=[];
  for(const pack of catalog.packs){
   for(const model of pack.models||[]){
    if(!model.file||!Number.isFinite(Number(model.size)))continue;
    const category=classify(pack.name,model.name);
    const fileUrl=RAW_TGE+safeUrlPath(model.file),thumbUrl=model.thumb?RAW_TGE+safeUrlPath(model.thumb):null;
    const official="https://kenney.nl/assets/"+slug(pack.id);
    models.push({
     source_id:modelSource.id,source_asset_id:String(model.id),name:String(model.name),
     description:"Kenney CC0 3D model from the "+pack.name+" asset pack.",
     category,media_type:"3d",tags:tagsFor(pack.name,model.name,category),
     preview_url:thumbUrl,source_url:official,download_url:fileUrl,
     license_name:"CC0 1.0",license_url:CC0,attribution_required:false,
     attribution_text:"Kenney (optional credit)",redistribution_allowed:true,availability_status:"active",
     metadata:{provider:"Kenney",provider_type:"3d-model",pack_id:pack.id,pack_name:pack.name,format:"glb",formats:["glb"],engines:["engine-neutral","threejs","godot","unity","unreal"],hosting:"external-mirror-cc0",file_url:fileUrl,mirror_file_path:model.file,mirror_repository:"Hidencod/tge-assets",preview_image_url:thumbUrl,size_bytes:Number(model.size),size_status:"catalogued_bytes",license_evidence_url:official,source_catalog_updated:catalog.updated||null,category_path:pack.name+"/"+category},
     last_seen_at:now,last_verified_at:now,updated_at:now
    });
   }
  }
  if(models.length<1500)throw new Error("Kenney 3D catalogue unexpectedly small ("+models.length+"); refusing to reconcile an incomplete scan.");
  const modelCount=await upsertChunks(models,"Kenney 3D");
  const library=await fetchJson(RAW_AUDIO+"catalog/library.json");
  if(!Array.isArray(library))throw new Error("Kenney audio pack catalogue has an unexpected shape");
  const packs=library.filter((p:any)=>p.library==="kenney"&&p.section==="Audio"&&p.redistributable===true&&/cc0/i.test(p.license_name||""));
  if(!packs.length)throw new Error("No explicitly CC0, redistributable Kenney audio packs were found");
  const packByName=new Map(packs.map((p:any)=>[p.pack,p]));
  const audioPackRows=packs.filter((p:any)=>Number.isFinite(Number(p.bytes))&&Number(p.bytes)>0).map((p:any)=>{
   const official="https://kenney.nl/assets/"+slug(p.pack);
   const preview=p.preview_local?RAW_AUDIO+safeUrlPath(p.preview_local):null;
   const tags=[ "kenney","cc0","audio","sound",slug(p.pack),...(p.tags||[]),...(p.subjects||[]) ];
   if(/music|jingle|loop|ambience|ambient/i.test(p.pack+" "+(p.tags||[]).join(" ")))tags.push("music");
   return {
    source_id:audioSource.id,source_asset_id:"kenney-"+slug(p.pack),name:"Kenney — "+p.pack,
    description:String(p.description||p.best_for||("CC0 audio pack by Kenney: "+p.pack)).slice(0,1200),
    category:"audio",media_type:"audio",tags:[...new Set(tags)].slice(0,24),
    preview_url:preview,source_url:official,download_url:official,
    license_name:"CC0 1.0",license_url:CC0,attribution_required:false,
    attribution_text:"Kenney (optional credit)",redistribution_allowed:true,availability_status:"active",
    metadata:{provider:"Kenney Audio",provider_type:"external-pack",pack_name:p.pack,pack_id:slug(p.pack),pack_item_count:Number(p.files||0),format:(p.formats||[]).join(", "),formats:p.formats||[],engines:["engine-neutral","godot","unity","unreal","threejs"],hosting:"external-pack",size_bytes:Number(p.bytes),size_status:"catalogued_bytes",preview_file_url:preview,mirror_repository:"eturner58/game-assets",license_evidence_url:official,description:p.description||"",best_for:p.best_for||"",source_catalog_updated:"2026-10-07"},
    last_seen_at:now,last_verified_at:now,updated_at:now
   };
  });
  const audioPacksUpserted=await upsertChunks(audioPackRows,"Kenney audio packs");
  const filesResponse=await fetch(RAW_AUDIO+"catalog/files.jsonl",{headers:{"User-Agent":"GiveGigsAssetHub/1.0 (+https://github.com/Josephy1714/GiveGigsGames)","Accept":"text/plain"},signal:AbortSignal.timeout(90000)});
  if(!filesResponse.ok)throw new Error("Kenney audio file index fetch failed: "+filesResponse.status);
  const filesText=await filesResponse.text();
  if(filesText.length<1000000)throw new Error("Kenney file index was truncated; refusing partial audio import");
  const audioRows:any[]=[];
  for(const line of filesText.split("\n")){
   if(!line)continue;
   let f:any;try{f=JSON.parse(line)}catch{continue}
   if(f.library!=="kenney"||f.section!=="Audio"||!packByName.has(f.pack)||!["ogg","wav","mp3","flac"].includes(String(f.ext||"").toLowerCase())||f.kind==="preview")continue;
   const pack:any=packByName.get(f.pack),path=String(f.path||"");
   if(!path.startsWith("kenney/Audio/")||!Number.isFinite(Number(f.bytes))||Number(f.bytes)<=0)continue;
   const fileUrl=RAW_AUDIO+safeUrlPath(path),official="https://kenney.nl/assets/"+slug(f.pack);
   const packPreview=pack.preview_local?RAW_AUDIO+safeUrlPath(pack.preview_local):null;
   const cleanName=String(f.name||path.split("/").pop().replace(/\.[^.]+$/,"")).replace(/[_-]+/g," ").trim();
   const parts=path.split("/").slice(2,-1).filter((part:string)=>!/^audio$/i.test(part)&&slug(part)!==slug(f.pack)).map((part:string)=>part.replace(/^audio\s*/i,"").replace(/^\((.*)\)$/,"$1").trim()).filter(Boolean);
   const displayName=[f.pack,...parts,cleanName].filter(Boolean).join(" — ");
   const lower=(f.pack+" "+parts.join(" ")+" "+cleanName).toLowerCase();
   const tags=[ "kenney","cc0","audio","sound",String(f.ext).toLowerCase(),slug(f.pack),...parts.flatMap((part:string)=>part.toLowerCase().split(/[^a-z0-9]+/)),...lower.split(/[^a-z0-9]+/).filter((x:string)=>x.length>2) ];
   if(/music|jingle|loop|ambience|ambient/.test(lower))tags.push("music");
   if(/impact|explosion|hit|weapon|footstep|engine|button|interface|ui|effect/.test(lower))tags.push("sound-effects","sfx");
   const assetId=path.replace(/^kenney\//,"");
   audioRows.push({
    source_id:audioSource.id,source_asset_id:assetId,name:displayName,
    description:"CC0 audio file from Kenney's "+f.pack+" pack"+(parts.length?" · "+parts.join(" / "):"")+" ("+String(f.ext).toUpperCase()+").",
    category:"audio",media_type:"audio",tags:[...new Set(tags)].slice(0,24),
    preview_url:packPreview,source_url:official,download_url:fileUrl,
    license_name:"CC0 1.0",license_url:CC0,attribution_required:false,
    attribution_text:"Kenney (optional credit)",redistribution_allowed:true,availability_status:"active",
    metadata:{provider:"Kenney Audio File",provider_type:"audio-file",pack_name:f.pack,pack_id:slug(f.pack),format:String(f.ext).toLowerCase(),formats:[String(f.ext).toLowerCase()],engines:["engine-neutral","godot","unity","unreal","threejs"],hosting:"external-mirror-cc0",file_url:fileUrl,mirror_file_path:path,mirror_repository:"eturner58/game-assets",size_bytes:Number(f.bytes),size_status:"catalogued_bytes",license_evidence_url:official,kind:f.kind||"audio",section:"Audio"},
    last_seen_at:now,last_verified_at:now,updated_at:now
   });
  }
  if(audioRows.length<1000)throw new Error("Kenney audio file scan unexpectedly small ("+audioRows.length+"); refusing partial import.");
  const audioCount=await upsertChunks(audioRows,"Kenney audio");
  await db.from("asset_hub_sources").update({last_checked_at:now,last_success_at:now,last_error:null,config:{mirror:"eturner58/game-assets",catalog:"catalog/files.jsonl",audio_files_indexed:audioRows.length,license_gate:"Kenney Audio CC0 pack metadata",poll_interval_hours:24}}).eq("id",audioSource.id);
  await db.from("asset_hub_sources").update({last_checked_at:now,last_success_at:now,last_error:null,config:{mirror:"Hidencod/tge-assets",catalog:"catalog.json",models_indexed:models.length,license_gate:"Kenney CC0 pack catalogue",poll_interval_hours:24}}).eq("id",modelSource.id);
  return reply({ok:true,trigger,modelsDiscovered:models.length,modelsUpserted:modelCount,audioPacksDiscovered:audioPackRows.length,audioPacksUpserted,audioFilesDiscovered:audioRows.length,audioFilesUpserted:audioCount,sourceCatalogUpdated:catalog.updated||null,scannedAt:now});
 }catch(error){
  const message=String(error?.message||error);
  await db.from("asset_hub_sources").update({last_checked_at:now,last_error:message}).in("id",[modelSource.id,audioSource.id]);
  return reply({ok:false,error:message,trigger},502);
 }
});