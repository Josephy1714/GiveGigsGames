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
  const allowed=["quaternius.com","www.quaternius.com","polyyai.itch.io","itch.io","github.com","www.github.com","gobkit.com","vinish.dev","www.vinish.dev","models.vinish.dev","characters.vinish.dev","locations.vinish.dev","models.vinish.dev","characters.vinish.dev"];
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
 const u=new URL(req.url),fileId=u.searchParams.get("file");
 if(fileId){
  const {data:asset,error}=await db.from("asset_hub_assets").select("metadata,availability_status,storage_bucket,storage_path").eq("id",fileId).maybeSingle();
  if(error||!asset||asset.availability_status!=="active"||String(asset.metadata?.provider||"")!=="Vinish.Dev")return json({error:"Preview file not found"},404);
  const fileUrl=asset.storage_bucket&&asset.storage_path?db.storage.from(asset.storage_bucket).getPublicUrl(asset.storage_path).data.publicUrl:String(asset.metadata?.file_url||"");
  let upstream:URL;
  try{upstream=new URL(fileUrl);}catch{return json({error:"Invalid preview source"},400);}
  const allowedHosts=["locations.vinish.dev","vinish-models.pages.dev","models.vinish.dev","characters.vinish.dev"];
  if(upstream.protocol!=="https:"||!allowedHosts.includes(upstream.hostname)||!upstream.pathname.toLowerCase().endsWith(".glb"))return json({error:"Preview source is not allowed"},403);
  try{
   const response=await fetch(upstream.toString(),{headers:{"User-Agent":"GiveGigsAssetHub/1.0 (preview proxy)","Accept":"model/gltf-binary,application/octet-stream"},signal:AbortSignal.timeout(45000),redirect:"follow"});
   if(!response.ok||!response.body)return json({error:"Preview source unavailable",providerStatus:response.status},502);
   const finalUrl=new URL(response.url||upstream.toString());
   if(finalUrl.protocol!=="https:"||!allowedHosts.includes(finalUrl.hostname))return json({error:"Preview redirect left the approved provider hosts"},502);
   const responseHeaders=new Headers({"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"GET, OPTIONS","Access-Control-Allow-Headers":"content-type","Cross-Origin-Resource-Policy":"cross-origin","Cache-Control":"public, max-age=3600, stale-while-revalidate=86400","Content-Type":"model/gltf-binary","Content-Disposition":"inline"});
   const length=response.headers.get("content-length");if(length)responseHeaders.set("Content-Length",length);
   return new Response(response.body,{status:200,headers:responseHeaders});
  }catch(error){return json({error:"Preview proxy failed",detail:String((error as Error)?.message||error)},502);}
 }
 const id=u.searchParams.get("id");

 if(id){
  const {data:a,error}=await db.from("asset_hub_assets").select("id,source_asset_id,name,description,category,media_type,tags,preview_url,source_url,download_url,license_name,license_url,redistribution_allowed,attribution_required,attribution_text,availability_status,metadata,storage_bucket,storage_path,file_size_bytes,sha256,download_status,last_verified_at").eq("id",id).maybeSingle();
  if(error||!a||a.availability_status!=="active")return json({error:"Asset not found or unavailable"},404);
  const provider=String(a.metadata?.provider||"");
  if(provider==="Kenney"||provider==="Kenney Audio File"){
   const size=Number(a.file_size_bytes??a.metadata?.size_bytes),hasSize=(a.file_size_bytes!==null&&a.file_size_bytes!==undefined)|| (a.metadata?.size_bytes!==null&&a.metadata?.size_bytes!==undefined&&Number.isFinite(size)&&size>=0);
   const fileUrl=String(a.metadata?.file_url||a.download_url||"");
   const record:FileRecord={path:String(a.metadata?.mirror_file_path||a.name||"model.glb"),url:fileUrl,sizeBytes:hasSize?size:null,md5:null,role:"file"};
   const records=fileUrl?[record]:[];
   return json({id:a.id,providerAssetId:a.source_asset_id,name:a.name,description:a.description,category:a.category,mediaType:a.media_type,preview:a.preview_url,previewModelUrl:/\\.glb(?:$|\\?)/i.test(fileUrl)?fileUrl:null,downloadUrl:fileUrl,source:{name:provider,url:a.source_url,author:"Kenney"},license:{name:a.license_name,url:a.license_url,redistributionVerified:a.redistribution_allowed===true,attributionRequired:a.attribution_required,attributionText:a.attribution_text},files:records,fileRecords:records,delivery:{type:"external-mirror-cc0",totalSizeBytes:hasSize?size:null,sizeStatus:hasSize?"catalogued_bytes":"unverified",fileCount:records.length},metadata:a.metadata,lastVerifiedAt:a.last_verified_at});
  }
  if(["Kenney Audio","Quaternius","Quaternius/Polyy.AI","KayKit","Polyy.AI","KinemIQ"].includes(provider)){
   const count=Number(a.metadata?.pack_item_count);
   return json({id:a.id,providerAssetId:a.source_asset_id,name:a.name,description:a.description,category:a.category,mediaType:a.media_type,preview:a.preview_url,downloadUrl:a.source_url,source:{name:provider,url:a.source_url,author:a.metadata?.author||""},license:{name:a.license_name,url:a.license_url,redistributionVerified:a.redistribution_allowed===true,attributionRequired:a.attribution_required,attributionText:a.attribution_text},files:[],fileRecords:[],delivery:{type:"external-pack",totalSizeBytes:null,sizeStatus:"not_published_by_source",itemCount:Number.isFinite(count)?count:null},metadata:a.metadata,lastVerifiedAt:a.last_verified_at});
  }
  const directFileUrl=a.storage_bucket&&a.storage_path?db.storage.from(a.storage_bucket).getPublicUrl(a.storage_path).data.publicUrl:String(a.metadata?.file_url||"");
  if(directFileUrl && /^https:\/\//i.test(directFileUrl)){
   const directPath=String(a.metadata?.mirror_file_path||a.metadata?.filename||a.name||"asset");
   const size=Number(a.file_size_bytes??a.metadata?.size_bytes),hasSize=(a.file_size_bytes!==null&&a.file_size_bytes!==undefined)|| (a.metadata?.size_bytes!==null&&a.metadata?.size_bytes!==undefined&&Number.isFinite(size)&&size>=0);
   const record:FileRecord={path:directPath,url:directFileUrl,sizeBytes:hasSize?size:null,md5:null,role:"file"};
   const ext=(directFileUrl.split(/[?#]/)[0].match(/\.([a-z0-9]+)$/i)?.[1]||String(a.metadata?.format||"")).toLowerCase();
   const model=/^(glb|gltf)$/.test(ext);
   const video=/^(mp4|webm|mov|m4v)$/.test(ext);
   const audio=/^(mp3|wav|ogg|m4a|aac|flac)$/.test(ext);
   const animationNames=Array.isArray(a.metadata?.embedded_animation_names)?a.metadata.embedded_animation_names:Array.isArray(a.metadata?.animations)?a.metadata.animations.map((v:any)=>typeof v==="string"?v:String(v?.name||"")).filter(Boolean):[];
   const modelPreviewUrl=model?(a.storage_path?directFileUrl:provider==="Vinish.Dev"?Deno.env.get("SUPABASE_URL")!+"/functions/v1/asset-catalog?file="+encodeURIComponent(a.id):directFileUrl):null;
   return json({id:a.id,providerAssetId:a.source_asset_id,name:a.name,description:a.description,category:a.category,mediaType:a.media_type,preview:a.preview_url,previewModelUrl:modelPreviewUrl,previewVideoUrl:video?directFileUrl:null,previewAudioUrl:audio?directFileUrl:null,animationNames,downloadUrl:directFileUrl,source:{name:provider||"External provider",url:a.source_url,author:a.metadata?.author||""},license:{name:a.license_name,url:a.license_url,redistributionVerified:a.redistribution_allowed===true,attributionRequired:a.attribution_required,attributionText:a.attribution_text},files:[record],fileRecords:[record],delivery:{type:a.storage_path?"hosted":a.metadata?.hosting||"external-direct-file",totalSizeBytes:hasSize?size:null,sizeStatus:hasSize?"verified":"unverified",fileCount:1},metadata:a.metadata,lastVerifiedAt:a.last_verified_at});
  }
  if(provider==="Wikimedia Commons"){
   let measured={fileRecords:[] as FileRecord[],totalSizeBytes:null as number|null};
   try{measured=await wikimediaFile(a);}catch{/* Keep an honest unknown size when provider metadata is unavailable. */}
   return json({id:a.id,providerAssetId:a.source_asset_id,name:a.name,description:a.description,category:a.category,mediaType:a.media_type,preview:a.preview_url,downloadUrl:a.download_url,source:{name:provider,url:a.source_url,author:a.metadata?.author||""},license:{name:a.license_name,url:a.license_url,redistributionVerified:a.redistribution_allowed===true,attributionRequired:a.attribution_required,attributionText:a.attribution_text},files:measured.fileRecords,fileRecords:measured.fileRecords,delivery:{type:"external",totalSizeBytes:measured.totalSizeBytes,sizeStatus:measured.totalSizeBytes===null?"unverified":"verified"},metadata:a.metadata,lastVerifiedAt:a.last_verified_at});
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
  return json({id:a.id,providerAssetId:a.source_asset_id,name:a.name,description:a.description,category:a.category,mediaType:a.media_type==="hdri"?"vfx":a.media_type,preview:a.preview_url,previewModelUrl:pickGltf(files),downloadUrl:a.download_url,source:{name:provider||"Poly Haven",url:a.source_url,author:Object.keys(a.metadata?.authors||{}).join(", ")},license:{name:a.license_name,url:a.license_url,redistributionVerified:a.redistribution_allowed===true,attributionRequired:a.attribution_required,attributionText:a.attribution_text},files,fileRecords,delivery:{type:"external",totalSizeBytes:preferredSize,sizeStatus:preferredSize===null?"variants-listed":"verified",recommendedVariant:preferred?"lowest available GLTF/HDRI resolution":"choose a format and resolution"},metadata:a.metadata,lastVerifiedAt:a.last_verified_at});
 }
 const q=(u.searchParams.get("q")||"").trim().replace(/[%,_(),]/g," ").slice(0,100),category=u.searchParams.get("category"),media=u.searchParams.get("mediaType");
 const page=safeInt(u.searchParams.get("page"),1,1,1000),limit=safeInt(u.searchParams.get("limit"),48,1,100);
 let query=db.from("asset_hub_assets").select("id,source_asset_id,name,description,category,media_type,tags,preview_url,source_url,download_url,license_name,license_url,attribution_required,attribution_text,redistribution_allowed,availability_status,metadata,storage_bucket,storage_path,file_size_bytes,sha256,download_status,last_seen_at,last_verified_at",{count:"exact"}).eq("availability_status","active");
 if(category)query=query.eq("category",category==="architecture"?"buildings":category);
 if(media)query=query.eq("media_type",media==="vfx"?"hdri":media);
 if(q)query=query.or("name.ilike.%"+q+"%,description.ilike.%"+q+"%,source_asset_id.ilike.%"+q+"%,metadata->>category_path.ilike.%"+q+"%");
 const from=(page-1)*limit;
 const {data,error,count}=await query.order("name",{ascending:true}).range(from,from+limit-1);
 if(error)return json({error:"Catalogue query failed",detail:error.message},500);
 const missingPreviews=(data||[]).filter(a=>!a.preview_url&&["KayKit","Quaternius/Polyy.AI","Polyy.AI","Gobkit","Vinish.Dev"].includes(String(a.metadata?.provider||""))&&a.source_url).slice(0,10);
 const previewResults=await Promise.all(missingPreviews.map(async a=>({id:a.id,url:await resolvePackPreview(String(a.source_url))})));
 for(const result of previewResults){
  if(!result.url)continue;
  const {error:previewError}=await db.from("asset_hub_assets").update({preview_url:result.url,updated_at:new Date().toISOString()}).eq("id",result.id);
  if(!previewError){const row=(data||[]).find(a=>a.id===result.id);if(row)row.preview_url=result.url;}
 }
 const rows=(data||[]).map(a=>({id:a.id,providerAssetId:a.source_asset_id,name:a.name,description:a.description,category:a.category,mediaType:a.media_type==="hdri"?"vfx":a.media_type,tags:a.tags||[],preview:a.preview_url,source:{name:a.metadata?.provider||"External provider",url:a.source_url,author:a.metadata?.author||Object.keys(a.metadata?.authors||{}).join(", ")},license:{name:a.license_name||"Licence review required",url:a.license_url,redistributionVerified:a.redistribution_allowed===true,attributionRequired:a.attribution_required,attributionText:a.attribution_text},delivery:{type:a.storage_path?"hosted":a.metadata?.provider==="Kenney"?"external-mirror-cc0":"external",url:a.storage_path?db.storage.from(a.storage_bucket||"givegigs-assets").getPublicUrl(a.storage_path).data.publicUrl:a.download_url,totalSizeBytes:a.file_size_bytes??(Number.isFinite(Number(a.metadata?.size_bytes))?Number(a.metadata.size_bytes):null),sizeStatus:a.storage_path?"verified":a.metadata?.size_status||(a.metadata?.pack_item_count?"not_published_by_source":"load_on_details"),itemCount:a.metadata?.pack_item_count||null},downloadUrl:a.storage_path?db.storage.from(a.storage_bucket||"givegigs-assets").getPublicUrl(a.storage_path).data.publicUrl:a.download_url,previewModelUrl:a.media_type==="3d"&&String(a.metadata?.format||"").toLowerCase()==="glb"?(a.storage_path?db.storage.from(a.storage_bucket||"givegigs-assets").getPublicUrl(a.storage_path).data.publicUrl:a.metadata?.provider==="Vinish.Dev"?Deno.env.get("SUPABASE_URL")!+"/functions/v1/asset-catalog?file="+encodeURIComponent(a.id):a.download_url):null,animationNames:Array.isArray(a.metadata?.embedded_animation_names)?a.metadata.embedded_animation_names:Array.isArray(a.metadata?.animations)?a.metadata.animations:[],formats:a.metadata?.formats||(a.metadata?.provider==="Poly Haven"?(a.media_type==="3d"?["gltf","blend"]:a.media_type==="texture"?["jpg","png","exr"]:["hdr","exr"]):[a.metadata?.mime||a.media_type]),files:a.storage_path?[{path:String(a.storage_path),url:db.storage.from(a.storage_bucket||"givegigs-assets").getPublicUrl(a.storage_path).data.publicUrl,sizeBytes:a.file_size_bytes??null,format:"glb"}]:a.metadata?.file_url?[{path:String(a.metadata?.mirror_file_path||a.metadata?.filename||String(a.metadata.file_url).split(/[?#]/)[0].split("/").pop()||a.name),url:String(a.metadata.file_url),sizeBytes:a.metadata?.size_bytes??null,format:String(a.metadata?.format||"unknown")}]:[],fileCount:a.metadata?.file_url?1:(a.metadata?.pack_item_count||null),engines:a.metadata?.engines||["engine-neutral"],metadata:a.metadata||{},sourceUrl:a.source_url,lastVerifiedAt:a.last_verified_at})); 
 const totalRecords=count||0;
 return json({assets:rows,total:count||0,totalRecords,page,limit,totalPages:Math.ceil((count||0)/limit),source:"GiveGigs Asset Intelligence",updatedAt:new Date().toISOString()});
});