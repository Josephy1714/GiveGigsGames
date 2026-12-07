import { createClient } from "npm:@supabase/supabase-js@2.49.1";
const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false}});
const HEADERS={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"content-type, x-discovery-secret","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json; charset=utf-8"};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:HEADERS});
const CC0="https://creativecommons.org/publicdomain/zero/1.0/";
const PACKS=[
{id:"zombie-apocalypse-kit",name:"Zombie Apocalypse Kit",url:"https://quaternius.com/packs/zombieapocalypsekit.html",count:60,category:"zombies",tags:["zombie","zombies","characters","vehicles","enemies","dogs","environment","animated"],formats:["fbx","obj","blend","gltf"],description:"A game-ready apocalypse kit with playable characters, animated enemies, dogs, vehicles and environment models."},
{id:"animated-zombie-pack",name:"Animated Zombie Pack",url:"https://quaternius.com/packs/animatedzombie.html",count:2,category:"zombies",tags:["zombie","animated","character","enemy","walk","attack","death"],formats:["fbx","obj","blend"],description:"An atlas-textured zombie character with a set of animations."},
{id:"ultimate-animated-character-pack",name:"Ultimate Animated Character Pack",url:"https://quaternius.com/packs/ultimatedanimatedcharacter",count:52,category:"characters",tags:["characters","human","animated","zombie","ninja","construction","cowboy","wizard","medic","doctor","goblin","fighter","viking","chef"],formats:["fbx","obj","blend"],description:"A broad collection of textured animated characters for game projects."},
{id:"rpg-character-pack",name:"RPG Character Pack",url:"https://quaternius.com/packs/rpgcharacters.html",count:6,category:"characters",tags:["characters","rpg","fantasy","animated","wizard","knight","monk","ranger","assassin"],formats:["fbx","obj","blend","gltf"],description:"Rigged and animated fantasy characters for RPG projects."},
{id:"cars-pack",name:"Cars Pack",url:"https://quaternius.com/packs/cars.html",count:8,category:"vehicles",tags:["cars","vehicles","police","taxi","traffic","sports","transport"],formats:["fbx","obj","blend"],description:"A set of car models including traffic and service-vehicle styles."},
{id:"public-transport-pack",name:"Public Transport Pack",url:"https://quaternius.com/packs/publictransport.html",count:12,category:"vehicles",tags:["vehicles","public-transport","ambulance","school-bus","train","bus","transport"],formats:["fbx","obj","blend"],description:"Public transport vehicle models including an ambulance, school bus and train."},
{id:"universal-animation-library-2",name:"Universal Animation Library 2",url:"https://quaternius.com/packs/universalanimationlibrary2.html",count:130,category:"animation",tags:["animation","humanoid","retargetable","locomotion","combat","parkour","farming","fishing","zombie","walk","run"],formats:["fbx","glb","blend"],description:"A retargetable humanoid animation library covering locomotion, combat, parkour, farming, fishing and zombie movement.",animationCount:130,rigged:true,retargetable:true},
{id:"animated-mech-pack",name:"Animated Mech Pack",url:"https://quaternius.com/packs/animatedmech.html",count:4,category:"characters",tags:["mech","robot","sci-fi","animated","enemy","character"],formats:["fbx","obj","blend","gltf"],description:"Animated and textured sci-fi mechs with their own animation sets."}
];
const sha=async(v:string)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(v))),b=>b.toString(16).padStart(2,"0")).join("");
function meta(html:string,key:string){const tags=html.match(/<meta\b[^>]*>/gi)||[];for(const tag of tags){if(tag.toLowerCase().includes(key.toLowerCase())){const m=tag.match(/content\s*=\s*["']([^"']+)["']/i);if(m)return m[1].replace(/&amp;/g,"&");}}return null;}
async function fetchPack(pack:any){
 const r=await fetch(pack.url,{headers:{"User-Agent":"GiveGigsAssetHub/1.0 (+https://github.com/Josephy1714/GiveGigsGames)","Accept":"text/html"},signal:AbortSignal.timeout(30000)});
 if(!r.ok)throw new Error(pack.id+" page returned HTTP "+r.status);
 const html=await r.text();
 const text=html.replace(/<script[\s\S]*?<\/script>/gi," ").replace(/<style[\s\S]*?<\/style>/gi," ").replace(/<[^>]+>/g," ").replace(/&nbsp;/g," ").replace(/&amp;/g,"&").replace(/\s+/g," ");
 const cc0=/license\s*CC0|CC0\s*license/i.test(text),qal=/Quaternius Asset License|\bQAL\b/i.test(text);
 const rawPreview=meta(html,"og:image")||meta(html,"twitter:image");const preview=rawPreview?new URL(rawPreview,pack.url).toString():null;return {cc0:cc0&&!qal,preview,title:(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)||[])[1]?.replace(/<[^>]+>/g," ").replace(/\s+/g," ").trim()};
}
async function upsert(rows:any[]){let n=0;for(let i=0;i<rows.length;i+=100){const {error}=await db.from("asset_hub_assets").upsert(rows.slice(i,i+100),{onConflict:"source_id,source_asset_id"});if(error)throw new Error("Quaternius upsert failed at "+i+": "+error.message);n+=Math.min(100,rows.length-i);}return n;}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:HEADERS});
 if(req.method!=="POST")return reply({error:"POST required"},405);
 const supplied=req.headers.get("x-discovery-secret")||"";
 const {data:setting}=await db.from("asset_hub_settings").select("discovery_secret_hash").eq("id",true).single();
 if(!setting||!supplied||await sha(supplied)!==setting.discovery_secret_hash)return reply({error:"Unauthorized"},401);
 let trigger="manual";try{if((await req.json())?.trigger==="scheduled")trigger="scheduled";}catch{}
 const {data:source,error:sourceError}=await db.from("asset_hub_sources").select("id,enabled").eq("slug","quaternius-verified-packs").single();
 if(sourceError||!source?.enabled)return reply({error:"Quaternius source is not configured or enabled"},503);
 const {data:run,error:runError}=await db.from("asset_hub_discovery_runs").insert({source_id:source.id,trigger_type:trigger,status:"running"}).select("id").single();
 if(runError||!run)return reply({error:"Could not start Quaternius discovery run"},500);
 const rows:any[]=[],rejected:any[]=[];
 try{
  for(const pack of PACKS){
   try{
    const check=await fetchPack(pack);
    if(!check.cc0){rejected.push({id:pack.id,reason:"Official pack page did not confirm CC0; excluded from active catalogue."});continue;}
    rows.push({source_id:source.id,source_asset_id:pack.id,name:"Quaternius — "+pack.name,description:pack.description,category:pack.category,media_type:"3d",tags:[...new Set(["quaternius","cc0","3d","game-asset","external-pack",pack.category,...pack.tags])],preview_url:check.preview,source_url:pack.url,download_url:pack.url,license_name:"CC0 1.0",license_url:CC0,attribution_required:false,attribution_text:"Quaternius (optional credit)",redistribution_allowed:true,availability_status:"active",metadata:{provider:"Quaternius",provider_type:"external-pack",pack_item_count:pack.count,animation_count:pack.animationCount||null,rigged:!!pack.rigged,retargetable:!!pack.retargetable,formats:pack.formats,engines:["engine-neutral","godot","unity","unreal","threejs"],hosting:"external-only",download_policy:"open-official-pack-page-after-selection",license_evidence_url:pack.url,license_checked_at:new Date().toISOString(),license_status:"CC0 confirmed on official pack page",official_title:check.title},last_seen_at:new Date().toISOString(),last_verified_at:new Date().toISOString(),updated_at:new Date().toISOString()});
   }catch(error){rejected.push({id:pack.id,reason:String(error)});}
  }
  if(rows.length<6)throw new Error("Fewer than six Quaternius packs passed live CC0 verification; refusing partial scan.");
  const existingIds=new Set<string>();
  for(let i=0;i<rows.length;i+=100){const ids=rows.slice(i,i+100).map(x=>x.source_asset_id);const {data,error}=await db.from("asset_hub_assets").select("source_asset_id").eq("source_id",source.id).in("source_asset_id",ids);if(error)throw new Error("Could not check existing Quaternius pack IDs: "+error.message);for(const item of data||[])existingIds.add(item.source_asset_id);}
  const inserted=rows.filter(x=>!existingIds.has(x.source_asset_id)).length,updated=rows.length-inserted,upserted=await upsert(rows),now=new Date().toISOString();
  await db.from("asset_hub_sources").update({last_checked_at:now,last_success_at:now,last_error:null,updated_at:now,config:{official_pages_checked:PACKS.length,cc0_packs_indexed:upserted,external_only:true,license_gate:"CC0 confirmed on each official pack page",categories:["characters","vehicles","zombies","animation","enemies"]}}).eq("id",source.id);
  await db.from("asset_hub_discovery_runs").update({status:"succeeded",discovered_count:rows.length,inserted_count:inserted,updated_count:updated,finished_at:now,details:{provider:"Quaternius",verified_cc0_packs:rows.map(x=>x.source_asset_id),rejected}}).eq("id",run.id);
  return reply({ok:true,runId:run.id,discovered:rows.length,inserted,updated,rejected});
 }catch(error){
  const message=String((error as any)?.message||error),now=new Date().toISOString();
  await db.from("asset_hub_sources").update({last_checked_at:now,last_error:message,updated_at:now}).eq("id",source.id);
  await db.from("asset_hub_discovery_runs").update({status:rows.length?"partial":"failed",discovered_count:rows.length,error_count:1,finished_at:now,details:{error:message,rejected}}).eq("id",run.id);
  return reply({ok:false,error:message,discovered:rows.length,rejected},502);
 }
});
