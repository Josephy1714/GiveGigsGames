import { createClient } from "npm:@supabase/supabase-js@2.49.1";
const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false}});
const headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"content-type,x-discovery-secret","Access-Control-Allow-Methods":"POST,OPTIONS","Content-Type":"application/json; charset=utf-8"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers});
const sha=async(v:string)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(v))),b=>b.toString(16).padStart(2,"0")).join("");
const strip=(s:string)=>String(s||"").replace(/<[^>]*>/g," ").replace(/&nbsp;/g," ").replace(/&amp;/g,"&").replace(/\s+/g," ").trim().slice(0,4000);
function rights(meta:any){const short=strip(meta?.LicenseShortName?.value||"");const url=meta?.LicenseUrl?.value||null;const key=short.toLowerCase().replace(/\s+/g," ").trim();const excluded=/(^|[\s-])(nc|nd)(?=$|[\s-])/.test(key);const ok=!excluded&&(/^(cc0\b|public domain\b|pd(?:-|\s)|cc by(?:-sa)?(?:\s|$))/.test(key));return {short,url,ok,attribution:/^cc by(?:-sa)?(?:\s|$)/.test(key),credit:strip(meta?.Credit?.value||meta?.Artist?.value||"")};}
async function fetchCommons(url:URL){let last:Response|null=null;for(let attempt=0;attempt<4;attempt++){const response=await fetch(url,{headers:{"User-Agent":"GiveGigsAssetHub/1.0 (asset discovery; contact: josephy1714)","Accept":"application/json"},signal:AbortSignal.timeout(25000)});if(response.ok)return response;if(response.status!==429&&response.status<500)throw new Error("Wikimedia API HTTP "+response.status);last=response;const retryAfter=Number(response.headers.get("retry-after")||0);const delay=Math.min(12000,Math.max(retryAfter*1000,1500*(attempt+1)));await new Promise(resolve=>setTimeout(resolve,delay));}throw new Error("Wikimedia API remained rate-limited after retries (HTTP "+(last?.status||"unknown")+")");}
async function mapLimit<T>(items:T[],limit:number,fn:(item:T)=>Promise<void>){let i=0;await Promise.all(Array.from({length:limit},async()=>{while(i<items.length){const item=items[i++];await fn(item);}}));}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers});
 if(req.method!=="POST")return json({error:"POST required"},405);
 const supplied=req.headers.get("x-discovery-secret")||"";
 const {data:setting}=await db.from("asset_hub_settings").select("discovery_secret_hash").eq("id",true).single();
 if(!setting||!supplied||await sha(supplied)!==setting.discovery_secret_hash)return json({error:"Unauthorized"},401);
 let trigger="manual";try{if((await req.json())?.trigger==="scheduled")trigger="scheduled";}catch{}
 const {data:source}=await db.from("asset_hub_sources").select("id,enabled").eq("slug","wikimedia-commons").single();
 if(!source?.enabled)return json({error:"Wikimedia Commons connector disabled"},503);
 const {data:run,error:runError}=await db.from("asset_hub_discovery_runs").insert({source_id:source.id,trigger_type:trigger,status:"running"}).select("id").single();
 if(runError||!run)return json({error:"Could not start run"},500);
 let discovered=0,inserted=0,updated=0,removed=0,checked=0,errors=0;
 const counts:Record<string,number>={};
 try{
  for(const kind of ["bitmap","audio","video"]){
   let continuation:any=null,loops=0;
   do{
    const u=new URL("https://commons.wikimedia.org/w/api.php");
    u.searchParams.set("action","query");u.searchParams.set("format","json");u.searchParams.set("formatversion","2");
    u.searchParams.set("generator","search");u.searchParams.set("gsrsearch","filetype:"+kind);
    u.searchParams.set("gsrnamespace","6");u.searchParams.set("gsrlimit","50");
    u.searchParams.set("prop","imageinfo|categories");u.searchParams.set("iiprop","url|extmetadata");u.searchParams.set("iiurlwidth","400");
    if(continuation)for(const [k,v] of Object.entries(continuation))u.searchParams.set(k,String(v));
    const response=await fetchCommons(u);
    const payload=await response.json();if(payload?.error)throw new Error("Wikimedia API error: "+payload.error.info);
    const pages=payload?.query?.pages||[];counts[kind]=(counts[kind]||0)+pages.length;discovered+=pages.length;
    const rows=pages.map((p:any)=>{
      const info=p.imageinfo?.[0]||{},meta=info.extmetadata||{},license=rights(meta);
      const mime=String(info.mime||"").toLowerCase(),isAudio=kind==="audio"||mime.startsWith("audio/"),isVideo=kind==="video"||mime.startsWith("video/");
      const media=isAudio?"audio":isVideo?"video":"2d";
      const tags=(p.categories||[]).map((x:any)=>strip(x.title?.replace(/^Category:/,""))).filter(Boolean).slice(0,30);
      return {source_id:source.id,source_asset_id:String(p.pageid),name:strip(p.title?.replace(/^File:/,"")||"Wikimedia asset"),
       description:strip(meta.ImageDescription?.value||meta.ObjectName?.value||"")||null,category:media,media_type:media,tags,
       preview_url:info.thumburl||info.url||null,source_url:info.descriptionurl||("https://commons.wikimedia.org/?curid="+p.pageid),
       download_url:info.url||null,license_name:license.short||null,license_url:license.url,attribution_required:license.attribution,
       attribution_text:license.credit||null,redistribution_allowed:license.ok,availability_status:license.ok?"active":"license_review",
       metadata:{provider:"Wikimedia Commons",provider_type:kind,mime:info.mime||null,author:strip(meta.Artist?.value||""),date:meta.DateTimeOriginal?.value||meta.DateTime?.value||null,
        usage_terms:strip(meta.UsageTerms?.value||""),rights_checked_at:new Date().toISOString(),hosting:"external-only",provider_page_id:p.pageid},
       last_seen_at:new Date().toISOString(),last_verified_at:new Date().toISOString()};
    });
    for(let i=0;i<rows.length;i+=100){const batch=rows.slice(i,i+100);
      const {data:old}=await db.from("asset_hub_assets").select("source_asset_id").eq("source_id",source.id).in("source_asset_id",batch.map(x=>x.source_asset_id));
      const oldSet=new Set((old||[]).map(x=>x.source_asset_id));
      const {error}=await db.from("asset_hub_assets").upsert(batch,{onConflict:"source_id,source_asset_id"});
      if(error)throw new Error("Wikimedia upsert failed: "+error.message);
      inserted+=batch.filter(x=>!oldSet.has(x.source_asset_id)).length;updated+=batch.filter(x=>oldSet.has(x.source_asset_id)).length;
    }
    continuation=payload.continue||null;loops++;
   }while(continuation&&loops<4);
  }
  // Verify a rotating batch of older links. Only definitive 404/410 responses are removed.
  const {data:toCheck,error:checkError}=await db.from("asset_hub_assets").select("id,download_url").eq("source_id",source.id).eq("availability_status","active").not("download_url","is",null).order("last_verified_at",{ascending:true,nullsFirst:true}).limit(100);
  if(checkError)throw new Error("Could not load availability-check queue: "+checkError.message);
  await mapLimit(toCheck||[],5,async item=>{
    try{
      const url=new URL(item.download_url);if(url.protocol!=="https:"||!["upload.wikimedia.org","commons.wikimedia.org"].includes(url.hostname))return;
      const response=await fetch(url,{method:"HEAD",redirect:"follow",headers:{"User-Agent":"GiveGigsAssetHub/1.0"},signal:AbortSignal.timeout(12000)});
      checked++;
      if(response.status===404||response.status===410){const {error}=await db.from("asset_hub_assets").update({availability_status:"removed",unavailable_since:new Date().toISOString(),last_verified_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq("id",item.id);if(error)throw error;removed++;}
      else if(response.ok)await db.from("asset_hub_assets").update({last_verified_at:new Date().toISOString()}).eq("id",item.id);
    }catch(e){errors++;}
  });
  const now=new Date().toISOString();
  await db.from("asset_hub_sources").update({last_checked_at:now,last_success_at:now,last_error:null,updated_at:now}).eq("id",source.id);
  await db.from("asset_hub_discovery_runs").update({status:errors?"partial":"succeeded",discovered_count:discovered,inserted_count:inserted,updated_count:updated,unavailable_count:removed,error_count:errors,finished_at:now,details:{provider:"Wikimedia Commons",type_counts:counts,availability_checked:checked,hosting:"external-only",rights:"per-file licence metadata"}}).eq("id",run.id);
  return json({ok:true,runId:run.id,discovered,inserted,updated,removed,availabilityChecked:checked,errors,typeCounts:counts});
 }catch(error){
  const message=error instanceof Error?error.message:String(error),now=new Date().toISOString();
  await db.from("asset_hub_sources").update({last_checked_at:now,last_error:message,updated_at:now}).eq("id",source.id);
  await db.from("asset_hub_discovery_runs").update({status:discovered?"partial":"failed",discovered_count:discovered,inserted_count:inserted,updated_count:updated,unavailable_count:removed,error_count:errors+1,finished_at:now,details:{error:message,type_counts:counts}}).eq("id",run.id);
  return json({ok:false,error:message,discovered,inserted,updated,removed,note:"Search absence is not treated as deletion; only verified 404/410 file responses are removed."},502);
 }
});