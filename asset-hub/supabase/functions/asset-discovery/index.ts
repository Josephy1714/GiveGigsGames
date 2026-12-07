import { createClient } from "npm:@supabase/supabase-js@2.49.1";

const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const headers = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, x-discovery-secret", "Access-Control-Allow-Methods": "POST, OPTIONS", "Content-Type": "application/json; charset=utf-8" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });
const sha256 = async (v: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v))), b => b.toString(16).padStart(2,"0")).join("");

type ProviderAsset = { name?: string; description?: string; category?: string; tags?: string[]; thumbnail_url?: string; authors?: Record<string,string>; max_resolution?: number[]; dimensions?: number[]; polycount?: number; download_count?: number; files_hash?: string; date_published?: number; attributes?: Record<string,unknown> };

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return json({ error: "POST required" },405);
  const secret = req.headers.get("x-discovery-secret") || "";
  const { data: setting } = await supabase.from("asset_hub_settings").select("discovery_secret_hash").eq("id",true).single();
  if (!setting || !secret || await sha256(secret) !== setting.discovery_secret_hash) return json({ error:"Unauthorized" },401);
  let trigger = "manual"; try { if ((await req.json())?.trigger === "scheduled") trigger = "scheduled"; } catch {}
  const { data: source } = await supabase.from("asset_hub_sources").select("id,enabled").eq("slug","poly-haven").single();
  if (!source?.enabled) return json({ error:"Source disabled" },503);
  const { data: run, error: runError } = await supabase.from("asset_hub_discovery_runs").insert({source_id:source.id,trigger_type:trigger,status:"running"}).select("id").single();
  if (runError || !run) return json({error:"Could not start run"},500);
  let discovered=0, inserted=0, updated=0; const ids:string[]=[]; const counts:Record<string,number>={};
  try {
    for (const type of ["hdris","textures","models"]) {
      const response = await fetch("https://api.polyhaven.com/assets?type="+type,{headers:{"User-Agent":"GiveGigsAssetHub/1.0 (https://givegigs-asset-hub-six.vercel.app)"},signal:AbortSignal.timeout(25000)});
      if (!response.ok) throw new Error(type+" inventory HTTP "+response.status);
      const payload = await response.json() as Record<string,ProviderAsset>;
      if (!payload || typeof payload !== "object" || Array.isArray(payload)) throw new Error("Invalid "+type+" inventory");
      const entries=Object.entries(payload); counts[type]=entries.length; discovered+=entries.length;
      const rows=entries.map(([id,item])=>{
        ids.push(id);
        return {source_id:source.id,source_asset_id:id,name:item.name||id.replaceAll("_"," "),description:item.description||null,
          category:type==="hdris"?"environments":type==="textures"?"textures":"models",media_type:type==="hdris"?"hdri":type==="textures"?"texture":"3d",
          tags:Array.isArray(item.tags)?item.tags.filter((v):v is string=>typeof v==="string").slice(0,80):[],preview_url:item.thumbnail_url||null,
          source_url:"https://polyhaven.com/a/"+encodeURIComponent(id),download_url:"https://api.polyhaven.com/files/"+encodeURIComponent(id),
          license_name:"CC0 1.0",license_url:"https://creativecommons.org/publicdomain/zero/1.0/",attribution_required:false,
          attribution_text:null,redistribution_allowed:true,availability_status:"active",
          metadata:{provider:"Poly Haven",provider_type:type,authors:item.authors||{},category_path:item.category||null,max_resolution:item.max_resolution||null,
            dimensions:item.dimensions||null,polycount:item.polycount||null,download_count:item.download_count||0,files_hash:item.files_hash||null,
            date_published:item.date_published||null,attributes:item.attributes||{},provider_api_credit:"Powered by Poly Haven"},
          last_seen_at:new Date().toISOString(),last_verified_at:new Date().toISOString(),unavailable_since:null};
      });
      for(let i=0;i<rows.length;i+=150){
        const batch=rows.slice(i,i+150);
        const {data:old}=await supabase.from("asset_hub_assets").select("source_asset_id").eq("source_id",source.id).in("source_asset_id",batch.map(x=>x.source_asset_id));
        const oldIds=new Set((old||[]).map(x=>x.source_asset_id));
        const {error}=await supabase.from("asset_hub_assets").upsert(batch,{onConflict:"source_id,source_asset_id"});
        if(error) throw new Error("Upsert failed: "+error.message);
        inserted+=batch.filter(x=>!oldIds.has(x.source_asset_id)).length; updated+=batch.filter(x=>oldIds.has(x.source_asset_id)).length;
      }
    }
    const {data:existing,error:existingError}=await supabase.from("asset_hub_assets").select("id,source_asset_id").eq("source_id",source.id).eq("availability_status","active");
    if(existingError) throw new Error("Reconciliation failed: "+existingError.message);
    const found=new Set(ids), missing=(existing||[]).filter(x=>!found.has(x.source_asset_id));
    for(let i=0;i<missing.length;i+=150){
      const {error}=await supabase.from("asset_hub_assets").update({availability_status:"removed",unavailable_since:new Date().toISOString(),last_verified_at:new Date().toISOString(),updated_at:new Date().toISOString()}).in("id",missing.slice(i,i+150).map(x=>x.id));
      if(error) throw new Error("Removal reconciliation failed: "+error.message);
    }
    const now=new Date().toISOString();
    await supabase.from("asset_hub_sources").update({last_checked_at:now,last_success_at:now,last_error:null,updated_at:now}).eq("id",source.id);
    await supabase.from("asset_hub_discovery_runs").update({status:"succeeded",discovered_count:discovered,inserted_count:inserted,updated_count:updated,unavailable_count:missing.length,finished_at:now,details:{provider:"Poly Haven",type_counts:counts}}).eq("id",run.id);
    return json({ok:true,runId:run.id,discovered,inserted,updated,removed:missing.length,typeCounts:counts});
  } catch(error) {
    const message=error instanceof Error?error.message:String(error), now=new Date().toISOString();
    await supabase.from("asset_hub_sources").update({last_checked_at:now,last_error:message,updated_at:now}).eq("id",source.id);
    await supabase.from("asset_hub_discovery_runs").update({status:discovered?"partial":"failed",discovered_count:discovered,inserted_count:inserted,updated_count:updated,error_count:1,finished_at:now,details:{error:message,type_counts:counts}}).eq("id",run.id);
    return json({ok:false,runId:run.id,error:message,discovered,inserted,updated,warning:"No bulk removal is performed after an incomplete inventory scan."},502);
  }
});