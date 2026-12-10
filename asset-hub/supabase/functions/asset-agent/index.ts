import { createClient } from "npm:@supabase/supabase-js@2.49.1";
const cors = {"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-asset-hub-key","Access-Control-Allow-Methods":"GET, POST, OPTIONS","Cache-Control":"public, max-age=30, stale-while-revalidate=120","Content-Type":"application/json; charset=utf-8"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:cors});
const supabaseUrl=Deno.env.get("SUPABASE_URL")??"";
const serviceKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")??"";
const db=createClient(supabaseUrl,serviceKey,{auth:{persistSession:false,autoRefreshToken:false}});
function clean(v:unknown,max=100):string{return typeof v==="string"?v.trim().slice(0,max).replace(/[%,_(),]/g," "):"";}
function number(v:unknown,f:number,min:number,max:number):number{const n=Number(v);return Number.isFinite(n)?Math.max(min,Math.min(max,Math.floor(n))):f;}
function trimSlash(v:string):string{return v.endsWith("/")?v.slice(0,-1):v;}
function hostedFile(a:any){
 if(a.download_status!=="hosted"||!a.storage_bucket||!a.storage_path)return null;
 const {data}=db.storage.from(a.storage_bucket).getPublicUrl(a.storage_path);
 return {bucket:a.storage_bucket,path:a.storage_path,url:data.publicUrl,sizeBytes:a.file_size_bytes!=null&&Number.isFinite(Number(a.file_size_bytes))&&Number(a.file_size_bytes)>0?Number(a.file_size_bytes):null,sha256:a.sha256||null};
}
function fileRecords(a:any){
 const m=a.metadata??{},out:any[]=[],hosted=hostedFile(a);
 if(hosted)return [{path:hosted.path,url:hosted.url,format:"glb",sizeBytes:hosted.sizeBytes,source:"GiveGigs Asset Hub",hosted:true}];
 const primary=typeof m.file_url==="string"?m.file_url:"";
 if(primary)out.push({path:m.mirror_file_path||a.name,url:primary,format:m.format||m.mime||null,sizeBytes:m.size_bytes!=null&&Number.isFinite(Number(m.size_bytes))&&Number(m.size_bytes)>0?Number(m.size_bytes):null,source:m.provider||"external"});
 if(Array.isArray(m.downloads))for(const d of m.downloads)if(typeof d?.url==="string"&&d.url)out.push({path:d.attributes||d.extension||"download",url:d.url,format:d.extension||d.attributes||null,sizeBytes:d.size!=null&&Number.isFinite(Number(d.size))&&Number(d.size)>0?Number(d.size):null,source:m.provider||"external"});
 if(!out.length&&typeof a.download_url==="string"&&a.download_url.startsWith("https://")){
  const same=!!a.source_url&&trimSlash(a.download_url)===trimSlash(a.source_url);
  const packPage=m.download_policy==="open-official-pack-page-after-selection"||m.provider_type==="external-pack"||same;
  if(!packPage)out.push({path:a.name,url:a.download_url,format:m.format||m.mime||null,sizeBytes:m.size_bytes!=null&&Number.isFinite(Number(m.size_bytes))&&Number(m.size_bytes)>0?Number(m.size_bytes):null,source:m.provider||"external"});
 }
 return out;
}
function present(a:any){
 const m=a.metadata??{},files=fileRecords(a),known=Boolean(a.license_name),hosted=hostedFile(a);
 const redistribution=a.redistribution_allowed===true?"verified_allowed":a.redistribution_allowed===false?"not_allowed_or_not_verified":"unknown";
 const delivery=hosted?"hosted":files.length?"direct_files_available":(m.provider_type==="external-pack"||m.download_policy==="open-official-pack-page-after-selection"||(a.source_url&&a.download_url&&trimSlash(a.source_url)===trimSlash(a.download_url)))?"official_pack_page":a.download_url?"external_download_needs_validation":"source_page_only";
 return {id:a.id,sourceAssetId:a.source_asset_id,name:a.name,description:a.description,category:a.category,mediaType:a.media_type,tags:a.tags||[],previewUrl:a.preview_url,provider:m.provider||"External provider",sourceUrl:a.source_url,deliveryStatus:delivery,files,downloadUrl:hosted?.url||files[0]?.url||null,hostedFileUrl:hosted?.url||null,storage:hosted,
 license:{name:a.license_name||null,url:a.license_url||null,attributionRequired:a.attribution_required,attributionText:a.attribution_text,redistribution,evidenceUrl:m.license_evidence_url||a.license_url||null,checkedAt:m.license_checked_at||null,projectUse:known?"check_exact_source_terms_before_release":"manual_review_required"},
 technical:{formats:m.formats||(m.format?[m.format]:[]),engines:m.engines||["engine-neutral"],rigStatus:m.rig_status||(m.rigged===true?"source-described-rigged":"not_verified"),animationStatus:m.animation_status||(m.animation_included===true?"source-described-animated":"not_verified"),animationCount:m.animation_count??null,retargetable:m.retargetable??null,compatibilityStatus:m.compatibility_status||"not_tested",sizeBytes:m.size_bytes!=null&&Number.isFinite(Number(m.size_bytes))&&Number(m.size_bytes)>0?Number(m.size_bytes):null,itemCount:m.pack_item_count??null},
 integration:{ready:false,fileAvailable:files.length>0,status:hosted?"hosted_unintegrated":files.length?"external_file_available":"source_page_only",instruction:hosted?"Use the hosted file URL. Binary signature validation passed; still inspect model structure, materials, dependencies and target-engine compatibility.":files.length?"Download the listed file(s), inspect the actual format and dependencies, then import into the target engine.":delivery==="official_pack_page"?"Open the official pack page, obtain the pack under its licence, then select individual files for project import.":"Open the source page and verify that a usable downloadable file is available before integration.",requiresHumanLicenseReview:redistribution!=="verified_allowed"||!known,requiresRigTest:a.category==="characters"||a.category==="zombies"||a.category==="animations"},lastVerifiedAt:a.last_verified_at};
}
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(!supabaseUrl||!serviceKey)return json({error:"Asset Agent API is not configured"},503);
 let input:Record<string,unknown>={};
 if(req.method==="POST"){try{input=await req.json();}catch{return json({error:"Invalid JSON body"},400);}}
 else if(req.method!=="GET")return json({error:"Use GET or POST"},405);
 const u=new URL(req.url),param=(k:string)=>input[k]??u.searchParams.get(k);
 const action=clean(param("action")||(param("id")?"resolve":"search"),20).toLowerCase();
 if(action==="health"){
  const {count,error}=await db.from("asset_hub_assets").select("id",{count:"exact",head:true}).eq("availability_status","active");
  if(error)return json({status:"degraded",error:"Catalogue unavailable"},503);
  return json({status:"ok",service:"GiveGigs Asset Agent API",activeAssets:count??0,actions:["search","resolve","health"],version:"1.0.0"});
 }
 if(action==="resolve"){
  const id=clean(param("id"),80);
  if(!id||!/^[0-9a-f-]{36}$/i.test(id))return json({error:"A valid asset UUID is required"},400);
  const {data,error}=await db.from("asset_hub_assets").select("id,source_asset_id,name,description,category,media_type,tags,preview_url,source_url,download_url,license_name,license_url,attribution_required,attribution_text,redistribution_allowed,availability_status,metadata,last_verified_at,download_status,storage_bucket,storage_path,file_size_bytes,sha256").eq("id",id).eq("availability_status","active").maybeSingle();
  if(error)return json({error:"Asset lookup failed"},500);
  if(!data)return json({error:"Asset not found or unavailable"},404);
  const asset=present(data);
  // Reuse the provider-aware resolver so Poly Haven, Wikimedia, ambientCG and Kenney
  // can expose their current file manifests without copying provider logic here.
  try {
    const detailUrl=supabaseUrl+"/functions/v1/asset-catalog?id="+encodeURIComponent(id);
    const detailResponse=await fetch(detailUrl,{headers:{"Authorization":"Bearer "+serviceKey,"apikey":serviceKey},signal:AbortSignal.timeout(22000)});
    if(detailResponse.ok){
      const detail=await detailResponse.json();
      if(detail.hostedFileUrl){asset.hostedFileUrl=detail.hostedFileUrl;asset.storage=detail.storage||null;asset.downloadUrl=detail.hostedFileUrl;asset.deliveryStatus="hosted";}
      const candidates=Array.isArray(detail.fileRecords)?detail.fileRecords:Array.isArray(detail.files)?detail.files:[];
      const resolved=candidates.filter((f:any)=>typeof f.url==="string"&&f.url.startsWith("https://")).map((f:any)=>({
        path:f.path||f.attributes||f.extension||data.name,
        url:f.url,
        format:f.format||f.extension||(String(f.path||"").split(".").pop()||null),
        sizeBytes:Number.isFinite(Number(f.sizeBytes??f.size))?Number(f.sizeBytes??f.size):null,
        role:f.role||"file",
        source:asset.provider
      }));
      if(resolved.length){asset.files=resolved;asset.downloadUrl=resolved[0].url;asset.deliveryStatus=detail.hostedFileUrl?"hosted":"direct_files_available";asset.integration.fileAvailable=true;asset.integration.status=detail.hostedFileUrl?"hosted_unintegrated":"external_file_available";}
      asset.providerManifest=detail.delivery||null;
      asset.downloadOptions=detail.downloadOptions||[];
      asset.previewModelUrl=detail.previewModelUrl||null;
    }
  } catch (e) {
    asset.manifestResolution="provider_manifest_unavailable";
  }
  return json({asset,sourceOfTruth:"live Supabase asset catalogue",manifestResolution:asset.providerManifest?"provider_manifest_loaded":"catalogue_file_records"});
 }
 if(action==="manifest"){
  const rawIds=param("assetIds")??param("ids");
  const ids=Array.isArray(rawIds)?rawIds:(typeof rawIds==="string"?rawIds.split(","):[]);
  if(ids.length<1||ids.length>15||ids.some((v:any)=>typeof v!=="string"||!/^[0-9a-f-]{36}$/i.test(v)))return json({error:"Provide 1 to 15 valid asset UUIDs in assetIds."},400);
  const unique=[...new Set(ids as string[])];
  const {data,error}=await db.from("asset_hub_assets").select("id,source_asset_id,name,description,category,media_type,tags,preview_url,source_url,download_url,license_name,license_url,attribution_required,attribution_text,redistribution_allowed,availability_status,metadata,last_verified_at,download_status,storage_bucket,storage_path,file_size_bytes,sha256").in("id",unique).eq("availability_status","active");
  if(error)return json({error:"Manifest lookup failed"},500);
  const assets=await Promise.all((data||[]).map(async(row:any)=>{
    const asset=present(row);
    try{
      const response=await fetch(supabaseUrl+"/functions/v1/asset-catalog?id="+encodeURIComponent(row.id),{headers:{"Authorization":"Bearer "+serviceKey,"apikey":serviceKey},signal:AbortSignal.timeout(22000)});
      if(response.ok){
        const detail=await response.json();
        if(detail.hostedFileUrl){asset.hostedFileUrl=detail.hostedFileUrl;asset.storage=detail.storage||null;asset.downloadUrl=detail.hostedFileUrl;asset.deliveryStatus="hosted";}
      const candidates=Array.isArray(detail.fileRecords)?detail.fileRecords:Array.isArray(detail.files)?detail.files:[];
        const files=candidates.filter((f:any)=>typeof f.url==="string"&&f.url.startsWith("https://")).map((f:any)=>({path:f.path||f.attributes||f.extension||row.name,url:f.url,format:f.format||f.extension||(String(f.path||"").split(".").pop()||null),sizeBytes:Number.isFinite(Number(f.sizeBytes??f.size))?Number(f.sizeBytes??f.size):null,role:f.role||"file",source:asset.provider}));
        if(files.length){asset.files=files;asset.downloadUrl=files[0].url;asset.deliveryStatus=detail.hostedFileUrl?"hosted":"direct_files_available";asset.integration.fileAvailable=true;asset.integration.status=detail.hostedFileUrl?"hosted_unintegrated":"external_file_available";}
        asset.providerManifest=detail.delivery||null;
        asset.downloadOptions=detail.downloadOptions||[];
      }
    }catch{asset.manifestResolution="provider_manifest_unavailable";}
    return asset;
  }));
  return json({manifestVersion:"1.0",assets,requested:unique.length,resolved:assets.length,missing:unique.filter(id=>!assets.some((a:any)=>a.id===id)),note:"This manifest lists candidate assets and file URLs. The coding agent must still download, validate, inspect licences and test imports before shipping."});
 }
 if(action!=="search")return json({error:"Unknown action. Use search, resolve or health."},400);
 const q=clean(param("q"),100),category=clean(param("category"),60).toLowerCase(),media=clean(param("mediaType"),30).toLowerCase(),format=clean(param("format"),20).toLowerCase(),engine=clean(param("engine"),30).toLowerCase();
 const redistributable=String(param("redistributable")??"").toLowerCase()==="true",limit=number(param("limit"),20,1,50),page=number(param("page"),1,1,1000);
 let query=db.from("asset_hub_assets").select("id,source_asset_id,name,description,category,media_type,tags,preview_url,source_url,download_url,license_name,license_url,attribution_required,attribution_text,redistribution_allowed,availability_status,metadata,last_verified_at,download_status,storage_bucket,storage_path,file_size_bytes,sha256",{count:"exact"}).eq("availability_status","active");
 if(category)query=query.eq("category",category);
 if(media)query=query.eq("media_type",media==="vfx"?"hdri":media);
 if(q)query=query.or("name.ilike.%"+q+"%,description.ilike.%"+q+"%,source_asset_id.ilike.%"+q+"%");
 if(redistributable)query=query.eq("redistribution_allowed",true);
 const from=(page-1)*limit,{data,error,count}=await query.order("name",{ascending:true}).range(from,from+limit-1);
 if(error)return json({error:"Catalogue search failed"},500);
 let assets=(data||[]).map(present);
 if(format)assets=assets.filter((a:any)=>a.technical.formats.some((f:string)=>String(f).toLowerCase().includes(format))||a.files.some((f:any)=>String(f.format||"").toLowerCase().includes(format)));
 if(engine)assets=assets.filter((a:any)=>a.technical.engines.some((e:string)=>String(e).toLowerCase()===engine||String(e).toLowerCase()==="engine-neutral"));
 return json({query:{q,category:category||null,mediaType:media||null,format:format||null,engine:engine||null,redistributableOnly:redistributable,page,limit},results:assets,totalMatchingRecords:count??0,returned:assets.length,page,limit,nextPage:from+limit<(count??0)?page+1:null,note:"A catalogue record is not proof that a file has been downloaded, hosted, tested or licensed for redistribution. Check deliveryStatus, licence and technical compatibility before use.",apiVersion:"1.0.0"});
});