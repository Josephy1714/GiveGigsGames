import { createClient } from "npm:@supabase/supabase-js@2.49.1";
const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false}});
const headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"content-type","Access-Control-Allow-Methods":"GET, OPTIONS","Cache-Control":"public, max-age=60, stale-while-revalidate=300","Content-Type":"application/json; charset=utf-8"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers});
const safeInt=(value:string|null,fallback:number,min:number,max:number)=>{const n=Number(value);return Number.isFinite(n)?Math.max(min,Math.min(max,Math.floor(n))):fallback;};
function pickGltf(data:any):string|null{for(const resolution of ["1k","2k","4k","8k"]){const url=data?.gltf?.[resolution]?.gltf?.url;if(typeof url==="string")return url;}return null;}
type FileRecord={path:string;url:string;sizeBytes:number|null;md5:string|null;role:"file"|"dependency"};
function flattenFiles(node:any,prefix:string[]=[],out:FileRecord[]=[]):FileRecord[]{
 if(!node||typeof node!=="object")return out;
 if(Array.isArray(node)){node.forEach((value,index)=>flattenFiles(value,[...prefix,String(index)],out));return out;}
 if(typeof node.url==="string"){
  const n=Number(node.size);
  out.push({path:prefix.join("/"),url:node.url,sizeBytes:Number.isFinite(n)&&n>=0?n:null,md5:typeof node.md5==="string"?node.md5:null,role:prefix.includes("dependencies")?"dependency":"file"});
  if(node.include&&typeof node.include==="object")for(const [name,value] of Object.entries(node.include))flattenFiles(value,[...prefix,"dependencies",name],out);
  return out;
 }
 for(const [key,value] of Object.entries(node))if(key!=="include")flattenFiles(value,[...prefix,key],out);
 return out;
}
async function resolvePackPreview(sourceUrl:string):Promise<string|null>{
 try{
  const source=new URL(sourceUrl);
  const allowed=["quaternius.com","www.quaternius.com","polyyai.itch.io","itch.io","github.com","www.github.com"];
  if(!allowed.includes(source.hostname))return null;
  const response=await fetch(source.toString(),{headers:{"User-Agent":"GiveGigsAssetHub/1.0 (preview metadata; https://github.com/Josephy1714/GiveGigsGames)","Accept":"text/html"},signal:AbortSignal.timeout(7000),redirect:"follow"});
  if(!response.ok)return null;
  const finalUrl=new URL(response.url||sourceUrl);
  if(!allowed.includes(finalUrl.hostname))return null;
  const html=(await response.text()).slice(0,1500000);
  const tags=html.match(/<meta\b[^>]*>/gi)||[];
  for(const tag of tags){
   const property=tag.match(/(?:property|name)\s*=\s*["']([^"']+)["']/i)?.[1]?.toLowerCase();
   if(property!=="og:image"&&property!=="twitter:image")continue;
   const raw=tag.match(/content\s*=\s*["']([^"']+)["']/i)?.[1];
   if(!raw)continue;
   const decoded=raw.replace(/&amp;/g,"&").replace(/&#x2F;/gi,"/").replace(/&quot;/g,'"');
   const image=new URL(decoded,finalUrl);
   if(image.protocol==="https:")return image.toString();
  }
 }catch{/* Missing provider previews must not fail catalogue requests. */}
 return null;
}
function sumKnownBytes(records:FileRecord[]):number|null{
 if(!records.length||records.some(file=>file.sizeBytes===null))return null;
 return records.reduce((sum,file)=>sum+(file.sizeBytes||0),0);
}

function hostedFile(a:any){
 if(a.download_status!=="hosted"||!a.storage_bucket||!a.storage_path)return null;
 const {data}=db.storage.from(a.storage_bucket).getPublicUrl(a.storage_path);
 return {bucket:a.storage_bucket,path:a.storage_path,url:data.publicUrl,sizeBytes:Number.isFinite(Number(a.file_size_bytes))?Number(a.file_size_bytes):null,sha256:a.sha256||null};
}

async function wikimediaFile(a:any){
 const u=new URL("https://commons.wikimedia.org/w/api.php");
 u.searchParams.set("action","query");u.searchParams.set("format","json");u.searchParams.set("formatversion","2");
 u.searchParams.set("pageids",String(a.source_asset_id));u.searchParams.set("prop","imageinfo");u.searchParams.set("iiprop","url|size|mime");
 const response=await fetch(u,{headers:{"User-Agent":"GiveGigsAssetHub/1.0 (asset catalogue; https://github.com/Josephy1714/GiveGigsGames)","Accept":"application/json"},signal:AbortSignal.timeout(12000)});
 if(!response.ok)return {fileRecords:[] as FileRecord[],totalSizeBytes:null as number|null};
 const payload=await response.json(),info=payload?.query?.pages?.[0]?.imageinfo?.[0];
 if(!info)return {fileRecords:[] as FileRecord[],totalSizeBytes:null as number|null};
 const size=Number(info.size),record:FileRecord={path:String(a.name||"Wikimedia file"),url:String(info.url||a.download_url||""),sizeBytes:Number.isFinite(size)&&size>=0?size:null,md5:null,role:"file"};
 return {fileRecords:record.url?[record]:[],totalSizeBytes:record.sizeBytes};
}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers});
 if(req.method!=="GET")return json({error:"GET required"},405);
 const u=new URL(req.url),id=u.searchParams.get("id");
 if(id){
  const {data:a,error}=await db.from("asset_hub_assets").select("id,source_asset_id,name,description,category,media_type,tags,preview_url,source_url,download_url,license_name,license_url,redistribution_allowed,attribution_required,attribution_text,availability_status,metadata,last_verified_at,download_status,storage_bucket,storage_path,file_size_bytes,sha256").eq("id",id).maybeSingle();
  if(error||!a||a.availability_status!=="active")return json({error:"Asset not found or unavailable"},404);
  const provider=String(a.metadata?.provider||"");
  const hosted=hostedFile(a);
  if(provider==="Kenney"||provider==="Kenney Audio File"){
   const size=Number(a.metadata?.size_bytes),hasSize=Number.isFinite(size)&&size>=0;
   const fileUrl=String(hosted?.url||a.metadata?.file_url||a.download_url||"");
   const record:FileRecord={path:String(a.metadata?.mirror_file_path||a.name||"model.glb"),url:fileUrl,sizeBytes:hasSize?size:null,md5:null,role:"file"};
   const records=fileUrl?[record]:[];
   return json({id:a.id,providerAssetId:a.source_asset_id,name:a.name,description:a.description,category:a.category,mediaType:a.media_type,preview:a.media_type==="audio"?(a.metadata?.provider_type==="audio-file"?fileUrl:null):a.preview_url,previewModelUrl:/\.glb(?:$|\?)/i.test(fileUrl)?fileUrl:null,downloadUrl:fileUrl,hostedFileUrl:hosted?.url||null,storage:hosted,source:{name:provider,url:a.source_url,author:"Kenney"},license:{name:a.license_name,url:a.license_url,redistributionVerified:a.redistribution_allowed===true,attributionRequired:a.attribution_required,attributionText:a.attribution_text},files:records,fileRecords:records,delivery:{type:hosted?"hosted":"external-mirror-cc0",url:hosted?.url||fileUrl,totalSizeBytes:hosted?.sizeBytes??(hasSize?size:null),sizeStatus:hasSize?"catalogued_bytes":"unverified",fileCount:records.length},metadata:a.metadata,lastVerifiedAt:a.last_verified_at});
  }
  if(provider==="ambientCG"){
   const downloads=Array.isArray(a.metadata?.downloads)?a.metadata.downloads:[];
   const size=Number(a.metadata?.size_bytes),hasSize=Number.isFinite(size)&&size>0;
   const fileRecords=downloads.map((d:any)=>({path:String(d.attributes||d.extension||"download"),url:String(d.url||""),sizeBytes:Number.isFinite(Number(d.size))?Number(d.size):null,md5:null,role:"file"})).filter((f:any)=>f.url);
   return json({id:a.id,providerAssetId:a.source_asset_id,name:a.name,description:a.description,category:a.category,mediaType:a.media_type,preview:a.preview_url,downloadUrl:hosted?.url||a.download_url,hostedFileUrl:hosted?.url||null,storage:hosted,downloadOptions:downloads,source:{name:provider,url:a.source_url,author:"ambientCG"},license:{name:a.license_name,url:a.license_url,redistributionVerified:a.redistribution_allowed===true,attributionRequired:a.attribution_required,attributionText:a.attribution_text},files:hosted?[{path:hosted.path,url:hosted.url,sizeBytes:hosted.sizeBytes,md5:null,role:"file"}]:fileRecords,fileRecords:hosted?[{path:hosted.path,url:hosted.url,sizeBytes:hosted.sizeBytes,md5:null,role:"file"}]:fileRecords,delivery:{type:hosted?"hosted":"external",url:hosted?.url||a.download_url,totalSizeBytes:hasSize?size:null,sizeStatus:hasSize?"provider-published":"provider-options-listed",recommendedVariant:downloads.find((d:any)=>/^HQ-2K-JPG$/i.test(d.attributes||""))?.attributes||downloads.find((d:any)=>/^HQ-2K-PNG$/i.test(d.attributes||""))?.attributes||downloads.find((d:any)=>/^SQ-2K-JPG$/i.test(d.attributes||""))?.attributes||downloads[0]?.attributes||null},metadata:a.metadata,lastVerifiedAt:a.last_verified_at});
  }
  if(["Kenney Audio","Quaternius","KayKit","Polyy.AI"].includes(provider)){
   const count=Number(a.metadata?.pack_item_count);
   return json({id:a.id,providerAssetId:a.source_asset_id,name:a.name,description:a.description,category:a.category,mediaType:a.media_type,preview:a.media_type==="audio"?(a.metadata?.provider_type==="audio-file"?a.download_url:null):a.preview_url,downloadUrl:hosted?.url||a.source_url,hostedFileUrl:hosted?.url||null,storage:hosted,source:{name:provider,url:a.source_url,author:a.metadata?.author||""},license:{name:a.license_name,url:a.license_url,redistributionVerified:a.redistribution_allowed===true,attributionRequired:a.attribution_required,attributionText:a.attribution_text},files:hosted?[{path:hosted.path,url:hosted.url,sizeBytes:hosted.sizeBytes,md5:null,role:"file"}]:[],fileRecords:hosted?[{path:hosted.path,url:hosted.url,sizeBytes:hosted.sizeBytes,md5:null,role:"file"}]:[],delivery:{type:hosted?"hosted":"external-pack",url:hosted?.url||a.source_url,totalSizeBytes:null,sizeStatus:"not_published_by_source",itemCount:Number.isFinite(count)?count:null},metadata:a.metadata,lastVerifiedAt:a.last_verified_at});
  }
  if (provider === "Gobkit" || provider === "KayKit Characters") {
    const rawFileUrl = String(a.metadata?.file_url || a.download_url || "");
    let approvedFileUrl = "";
    try {
      const candidate = new URL(rawFileUrl);
      const gobkitAllowed = provider === "Gobkit" && candidate.protocol === "https:" &&
        candidate.hostname === "gobkit.com" && candidate.pathname.startsWith("/freebies/") &&
        candidate.pathname.toLowerCase().endsWith(".glb");
      const kaykitAllowed = provider === "KayKit Characters" && candidate.protocol === "https:" &&
        candidate.hostname === "raw.githubusercontent.com" &&
        candidate.pathname.startsWith("/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0/") &&
        candidate.pathname.toLowerCase().endsWith(".glb");
      if (gobkitAllowed || kaykitAllowed) approvedFileUrl = candidate.toString();
    } catch { /* Invalid or unapproved provider URLs remain unavailable. */ }
    const direct = hosted?.url || approvedFileUrl;
    const record = direct ? [{
      path: String(a.metadata?.source_file_path || rawFileUrl.split("/").pop() || a.name + ".glb"),
      url: direct,
      sizeBytes: hosted?.sizeBytes ?? (a.metadata?.size_bytes != null && Number.isFinite(Number(a.metadata.size_bytes)) && Number(a.metadata.size_bytes) > 0 ? Number(a.metadata.size_bytes) : null),
      format: "glb",
      role: "file"
    }] : [];
    return json({
      id: a.id, providerAssetId: a.source_asset_id, name: a.name, description: a.description,
      category: a.category, mediaType: a.media_type, preview: a.preview_url,
      previewModelUrl: direct || null, downloadUrl: direct || a.source_url, hostedFileUrl: hosted?.url || null,
      storage: hosted, source: { name: provider, url: a.source_url, author: a.metadata?.author || "" },
      license: { name: a.license_name, url: a.license_url, redistributionVerified: a.redistribution_allowed === true,
        attributionRequired: a.attribution_required, attributionText: a.attribution_text },
      files: record, fileRecords: record,
      delivery: { type: hosted ? "hosted" : (record.length ? "external-glb" : "external-pack"),
        url: direct || a.source_url, totalSizeBytes: record[0]?.sizeBytes ?? null,
        sizeStatus: record[0]?.sizeBytes ? "provider-published" : "unverified",
        itemCount: Number(a.metadata?.pack_item_count) || null },
      metadata: a.metadata, lastVerifiedAt: a.last_verified_at
    });
  }
  if (provider === "Vuena") {
    return json({
      id: a.id, providerAssetId: a.source_asset_id, name: a.name, description: a.description,
      category: a.category, mediaType: a.media_type, preview: a.preview_url,
      previewModelUrl: null, downloadUrl: a.source_url, hostedFileUrl: null, storage: null,
      source: { name: provider, url: a.source_url, author: "Vuena" },
      license: { name: a.license_name, url: a.license_url, redistributionVerified: a.redistribution_allowed === true,
        attributionRequired: a.attribution_required, attributionText: a.attribution_text },
      files: [], fileRecords: [],
      delivery: { type: "external-pack", url: a.source_url, totalSizeBytes: null,
        sizeStatus: "archive-not-extracted", itemCount: Number(a.metadata?.pack_item_count) || null },
      metadata: a.metadata, lastVerifiedAt: a.last_verified_at
    });
  }
  if(provider==="Wikimedia Commons"){
   let measured={fileRecords:[] as FileRecord[],totalSizeBytes:null as number|null};
   try{measured=await wikimediaFile(a);}catch{/* Keep an honest unknown size when provider metadata is unavailable. */}
   return json({id:a.id,providerAssetId:a.source_asset_id,name:a.name,description:a.description,category:a.category,mediaType:a.media_type,preview:a.media_type==="audio"?(a.metadata?.provider_type==="audio-file"?a.download_url:null):a.preview_url,downloadUrl:hosted?.url||a.download_url,hostedFileUrl:hosted?.url||null,storage:hosted,source:{name:provider,url:a.source_url,author:a.metadata?.author||""},license:{name:a.license_name,url:a.license_url,redistributionVerified:a.redistribution_allowed===true,attributionRequired:a.attribution_required,attributionText:a.attribution_text},files:hosted?[{path:hosted.path,url:hosted.url,sizeBytes:hosted.sizeBytes,md5:null,role:"file"}]:measured.fileRecords,fileRecords:hosted?[{path:hosted.path,url:hosted.url,sizeBytes:hosted.sizeBytes,md5:null,role:"file"}]:measured.fileRecords,delivery:{type:hosted?"hosted":"external",url:hosted?.url||a.download_url,totalSizeBytes:measured.totalSizeBytes,sizeStatus:measured.totalSizeBytes===null?"unverified":"verified"},metadata:a.metadata,lastVerifiedAt:a.last_verified_at});
  }
  const r=await fetch("https://api.polyhaven.com/files/"+encodeURIComponent(a.source_asset_id),{headers:{"User-Agent":"GiveGigsAssetHub/1.0 (asset catalogue; https://github.com/Josephy1714/GiveGigsGames)"},signal:AbortSignal.timeout(20000)});
  if(!r.ok)return json({error:"Provider file manifest unavailable",providerStatus:r.status},502);
  const files=await r.json(),fileRecords=flattenFiles(files);
  const gltf=files?.gltf||{},resolutions=["1k","2k","4k","8k"];
  let preferred:any=null;
  for(const resolution of resolutions){if(gltf?.[resolution]?.gltf?.url){preferred=gltf[resolution].gltf;break;}}
  if(!preferred&&files?.hdri){for(const resolution of resolutions){const group=files.hdri[resolution];if(group?.hdr?.url){preferred=group.hdr;break;}if(group?.exr?.url){preferred=group.exr;break;}}}
  const preferredRecords=preferred?flattenFiles(preferred):[];
  const preferredSize=sumKnownBytes(preferredRecords);
  return json({id:a.id,providerAssetId:a.source_asset_id,name:a.name,description:a.description,category:a.category,mediaType:a.media_type==="hdri"?"vfx":a.media_type,preview:a.preview_url,previewModelUrl:hosted?.url||pickGltf(files),downloadUrl:hosted?.url||a.download_url,hostedFileUrl:hosted?.url||null,storage:hosted,source:{name:provider||"Poly Haven",url:a.source_url,author:Object.keys(a.metadata?.authors||{}).join(", ")},license:{name:a.license_name,url:a.license_url,redistributionVerified:a.redistribution_allowed===true,attributionRequired:a.attribution_required,attributionText:a.attribution_text},files:hosted?[{path:hosted.path,url:hosted.url,sizeBytes:hosted.sizeBytes,md5:null,role:"file"}]:files,fileRecords:hosted?[{path:hosted.path,url:hosted.url,sizeBytes:hosted.sizeBytes,md5:null,role:"file"}]:fileRecords,delivery:{type:hosted?"hosted":"external",url:hosted?.url||a.download_url,totalSizeBytes:preferredSize,sizeStatus:preferredSize===null?"variants-listed":"verified",recommendedVariant:preferred?"lowest available GLTF/HDRI resolution":"choose a format and resolution"},metadata:a.metadata,lastVerifiedAt:a.last_verified_at});
 }
 const q=(u.searchParams.get("q")||"").trim().replace(/[%,_(),]/g," ").slice(0,100),category=u.searchParams.get("category"),media=u.searchParams.get("mediaType");
 const page=safeInt(u.searchParams.get("page"),1,1,1000),limit=safeInt(u.searchParams.get("limit"),48,1,100);
 let query=db.from("asset_hub_assets").select("id,source_asset_id,name,description,category,media_type,tags,preview_url,source_url,download_url,license_name,license_url,attribution_required,attribution_text,redistribution_allowed,availability_status,metadata,last_seen_at,last_verified_at,download_status,storage_bucket,storage_path,file_size_bytes,sha256",{count:"exact"}).eq("availability_status","active");
 if(category)query=query.eq("category",category);
 if(media)query=query.eq("media_type",media==="vfx"?"hdri":media);
 if(q)query=query.or("name.ilike.%"+q+"%,description.ilike.%"+q+"%,source_asset_id.ilike.%"+q+"%,metadata->>category_path.ilike.%"+q+"%");
 const from=(page-1)*limit;
 const {data,error,count}=await query.order("name",{ascending:true}).range(from,from+limit-1);
 if(error)return json({error:"Catalogue query failed",detail:error.message},500);
 const missingPreviews=(data||[]).filter(a=>!a.preview_url&&["KayKit","Quaternius/Polyy.AI","Polyy.AI"].includes(String(a.metadata?.provider||""))&&a.source_url).slice(0,10);
 const previewResults=await Promise.all(missingPreviews.map(async a=>({id:a.id,url:await resolvePackPreview(String(a.source_url))})));
 for(const result of previewResults){
  if(!result.url)continue;
  const {error:previewError}=await db.from("asset_hub_assets").update({preview_url:result.url,updated_at:new Date().toISOString()}).eq("id",result.id);
  if(!previewError){const row=(data||[]).find(a=>a.id===result.id);if(row)row.preview_url=result.url;}
 }
 const rows=(data||[]).map(a=>{const hosted=hostedFile(a);return ({id:a.id,providerAssetId:a.source_asset_id,name:a.name,description:a.description,category:a.category,mediaType:a.media_type==="hdri"?"vfx":a.media_type,tags:a.tags||[],preview:a.media_type==="audio"?(a.metadata?.provider_type==="audio-file"?a.download_url:null):a.preview_url,previewAudioUrl:a.media_type==="audio"&&a.metadata?.provider_type==="audio-file"?a.download_url:null,source:{name:a.metadata?.provider||"External provider",url:a.source_url,author:a.metadata?.author||Object.keys(a.metadata?.authors||{}).join(", ")},license:{name:a.license_name||"Licence review required",url:a.license_url,redistributionVerified:a.redistribution_allowed===true,attributionRequired:a.attribution_required,attributionText:a.attribution_text},delivery:{type:hosted?"hosted":(["Kenney","Kenney Audio File"].includes(String(a.metadata?.provider||""))?"external-mirror-cc0":"external"),url:hosted?.url||a.download_url,totalSizeBytes:a.metadata?.size_bytes != null && Number.isFinite(Number(a.metadata.size_bytes)) && Number(a.metadata.size_bytes) > 0 ? Number(a.metadata.size_bytes) : null,sizeStatus:a.metadata?.size_status||(a.metadata?.pack_item_count?"not_published_by_source":"load_on_details"),itemCount:a.metadata?.pack_item_count||null},downloadUrl:hosted?.url||a.download_url,hostedFileUrl:hosted?.url||null,storage:hosted,formats:a.metadata?.formats||(a.metadata?.provider==="Poly Haven"?(a.media_type==="3d"?["gltf","blend"]:a.media_type==="texture"?["jpg","png","exr"]:["hdr","exr"]):[a.metadata?.mime||a.media_type]),files:hosted?[{path:hosted.path,sizeBytes:hosted.sizeBytes,format:"glb",url:hosted.url,hosted:true}]:a.metadata?.file_url?[{path:a.metadata.mirror_file_path,sizeBytes:a.metadata.size_bytes,format:String(a.metadata?.format||"unknown"),url:a.metadata.file_url}]:Array.isArray(a.metadata?.downloads)?a.metadata.downloads.map((d:any)=>({path:d.attributes||d.extension||"download",url:d.url,sizeBytes:d.size||null,format:d.extension||"zip"})):[],fileCount:hosted?1:(a.metadata?.file_url?1:(Array.isArray(a.metadata?.downloads)?a.metadata.downloads.length:(a.metadata?.pack_item_count||null))),engines:a.metadata?.engines||["engine-neutral"],metadata:a.metadata||{},sourceUrl:a.source_url,lastVerifiedAt:a.last_verified_at});}); 
 return json({assets:rows,total:count||0,page,limit,totalPages:Math.ceil((count||0)/limit),source:"GiveGigs Asset Intelligence",updatedAt:new Date().toISOString()});
});