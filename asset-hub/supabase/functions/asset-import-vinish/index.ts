import { createClient } from "npm:@supabase/supabase-js@2.49.1";
const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false}});
const allowed=new Set(["locations.vinish.dev","models.vinish.dev","characters.vinish.dev","vinish-models.pages.dev"]);
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
const hex=(b:ArrayBuffer)=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("");
function parseGlb(bytes:Uint8Array){if(bytes.length<20||bytes.length>52428800)throw new Error("Invalid or oversized GLB");const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==bytes.length)throw new Error("GLB header/length validation failed");const n=v.getUint32(12,true);if(v.getUint32(16,true)!==0x4e4f534a||n<2||20+n>bytes.length)throw new Error("GLB JSON chunk invalid");return JSON.parse(new TextDecoder().decode(bytes.slice(20,20+n)).replace(/\u0000+$/g,"").trim());}
function metrics(g:any){return{embedded_animation_names:Array.isArray(g.animations)?g.animations.map((a:any)=>String(a.name||"Unnamed animation")):[],embedded_animation_count:Array.isArray(g.animations)?g.animations.length:0,skin_count:Array.isArray(g.skins)?g.skins.length:0,node_count:Array.isArray(g.nodes)?g.nodes.length:0,mesh_count:Array.isArray(g.meshes)?g.meshes.length:0,material_count:Array.isArray(g.materials)?g.materials.length:0,gltf_validated:true};}
Deno.serve(async req=>{
 if(req.method!=="POST")return reply({error:"POST required"},405);
 const supplied=req.headers.get("x-asset-import-key")||"",suppliedHash=hex(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(supplied)));
 const {data:credential}=await db.from("asset_hub_import_credentials").select("token_sha256").eq("id",true).maybeSingle();
 if(!credential?.token_sha256||suppliedHash!==credential.token_sha256)return reply({error:"Unauthorized"},401);
 let body:any={};try{body=await req.json()}catch{return reply({error:"Invalid JSON"},400)}
 const limit=Math.max(1,Math.min(12,Number(body.limit)||8)),inspect=body.mode==="inspect";
 const {data:allRows,error}=await db.from("asset_hub_assets").select("id,name,metadata,source_url,storage_bucket,storage_path,download_status").eq("download_status",inspect?"hosted":"external").contains("metadata",{provider:"Vinish.Dev"}).order("category").limit(1000);
 if(error)return reply({error:error.message},500);
 const rows=inspect?(allRows||[]).filter((a:any)=>a.metadata?.embedded_animation_count===undefined).slice(0,limit):(allRows||[]).slice(0,limit);
 const results=[];
 for(const a of rows||[]){
  try{
   let bytes:Uint8Array,g:any;
   if(inspect){
    if(!a.storage_bucket||!a.storage_path)throw new Error("Hosted row has no storage path");
    const {data:blob,error}=await db.storage.from(a.storage_bucket).download(a.storage_path);if(error||!blob)throw new Error("Storage read failed: "+(error?.message||"missing blob"));
    bytes=new Uint8Array(await blob.arrayBuffer());g=parseGlb(bytes);
    const m=metrics(g),metadata={...a.metadata,...m,inspected_at:new Date().toISOString()};
    const {error:updateError}=await db.from("asset_hub_assets").update({metadata,updated_at:new Date().toISOString()}).eq("id",a.id);
    if(updateError)throw new Error(updateError.message);
    results.push({id:a.id,name:a.name,status:"inspected",...m});continue;
   }
   const fileUrl=String(a.metadata?.file_url||"");let url:URL;try{url=new URL(fileUrl)}catch{throw new Error("Invalid source URL")}
   if(url.protocol!=="https:"||!allowed.has(url.hostname)||!url.pathname.toLowerCase().endsWith(".glb"))throw new Error("Source host blocked");
   const upstream=await fetch(url.toString(),{headers:{"User-Agent":"GiveGigsAssetHub/1.0 (CC BY 4.0 asset mirror)","Accept":"model/gltf-binary,application/octet-stream"},signal:AbortSignal.timeout(50000),redirect:"follow"});
   if(!upstream.ok)throw new Error("Provider HTTP "+upstream.status);const finalUrl=new URL(upstream.url||url.toString());if(finalUrl.protocol!=="https:"||!allowed.has(finalUrl.hostname))throw new Error("Redirect host blocked");
   const declared=Number(upstream.headers.get("content-length")||0);if(declared>52428800)throw new Error("File exceeds 50 MB limit");
   bytes=new Uint8Array(await upstream.arrayBuffer());g=parseGlb(bytes);
   const copyright=String(g.asset?.copyright||"");if(!/vinish\.dev/i.test(copyright))throw new Error("Embedded creator credit missing");
   const digest=hex(await crypto.subtle.digest("SHA-256",bytes)),slug=String(a.name||a.id).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,70),path="vinish-dev/"+a.id+"/"+slug+".glb";
   const {error:uploadError}=await db.storage.from("givegigs-assets").upload(path,bytes,{contentType:"model/gltf-binary",upsert:true,cacheControl:"31536000"});if(uploadError)throw new Error("Storage upload failed: "+uploadError.message);
   const m=metrics(g),metadata={...a.metadata,provider:"Vinish.Dev",original_file_url:fileUrl,storage_verified:true,embedded_copyright:copyright,glb_version:2,sha256:digest,imported_at:new Date().toISOString(),import_status:"hosted",...m};
   const {error:updateError}=await db.from("asset_hub_assets").update({storage_bucket:"givegigs-assets",storage_path:path,file_size_bytes:bytes.length,sha256:digest,download_status:"hosted",metadata,updated_at:new Date().toISOString()}).eq("id",a.id);if(updateError)throw new Error("Catalogue update failed: "+updateError.message);
   results.push({id:a.id,name:a.name,status:"hosted",bytes:bytes.length,sha256:digest,...m});
  }catch(e){results.push({id:a.id,name:a.name,status:"error",error:String((e as Error).message||e)});}
 }
 return reply({provider:"Vinish.Dev",mode:inspect?"inspect":"import",requested:limit,processed:results.length,successful:results.filter(x=>inspect?x.status==="inspected":x.status==="hosted").length,results});
});