import {createClient} from "npm:@supabase/supabase-js@2.49.1";
const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false}});
const reply=(x:unknown,s=200)=>new Response(JSON.stringify(x),{status:s,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
const hex=(b:ArrayBuffer)=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("");
const decode=(s:string)=>s.replace(/&quot;/g,'"').replace(/&#0*39;/g,"'").replace(/&#x27;/gi,"'").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">");
function category(slug:string,title:string){const x=(slug+" "+title).toLowerCase();if(/animation|locomotion|base-bod/.test(x))return x.includes("base-bod")?"characters":"animation";if(/animal|creature|wildlife|dinosaur|dragon|monster|beast/.test(x))return"creatures";if(/character|human|people|mannequin|robot|npc/.test(x))return"characters";if(/material/.test(x))return"materials";if(/texture/.test(x))return"textures";if(/decal/.test(x))return"decals";if(/building|architecture/.test(x))return"buildings";if(/road|street|highway|path/.test(x))return"roads";if(/vehicle|transport|aircraft|boat|ship|car/.test(x))return"vehicles";if(/scene|world|city|town|suburb|landscape|nature|environment|campus|interior/.test(x))return"environments";if(/audio|sound/.test(x))return"audio";return"props";}
function parseCards(html:string,pageUrl:string,slug:string,title:string,count:number,description:string,sourceId:string){
 const re=/<article class="fm-card" id="([^"]+)">([\s\S]*?)<\/article>/g,rows:any[]=[];let m,hostSeen="";
 while((m=re.exec(html))!==null){
  const id=m[1],card=m[2],km=card.match(/data-key="([^"]+)"/),im=card.match(/data-src="(https:\/\/[^"]+)"/),cm=card.match(/data-credit="([^"]+)"/),nm=card.match(/<h3[^>]*>([\s\S]*?)<\/h3>/);
  if(!km||!im)continue;
  const modelKey=decode(km[1]),preview=decode(im[1]),previewHost=new URL(preview).hostname,host=previewHost.endsWith(".pages.dev")?previewHost.replace(/^vinish-/,"").replace(/\.pages\.dev$/,".vinish.dev"):previewHost;
  hostSeen=host;if(!["characters.vinish.dev","locations.vinish.dev","models.vinish.dev"].includes(host))continue;
  const fileUrl="https://"+host+"/"+modelKey+".glb",name=decode((nm?.[1]||id).replace(/<[^>]+>/g,"").trim()),credit=decode(cm?.[1]||('"'+name+'" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0'));
  rows.push({source_id:sourceId,source_asset_id:"vinish-dev:"+modelKey,name,description:String(description||""),category:category(slug,title),media_type:"3d",tags:[title,"Vinish.Dev","CC BY 4.0"],preview_url:preview,source_url:pageUrl,download_url:fileUrl,license_name:"CC BY 4.0",license_url:"https://creativecommons.org/licenses/by/4.0/",attribution_required:true,attribution_text:credit,redistribution_allowed:true,availability_status:"active",download_status:"external",metadata:{provider:"Vinish.Dev",provider_type:"3d-model",format:"glb",file_url:fileUrl,source_page:pageUrl,category_slug:slug,category_title:title,category_model_count:count,preview_image_url:preview,author:"vinish.dev",attribution_text:credit,license_status:"CC BY 4.0 stated on official library",url_status:"pattern_derived_from_category_card",storage_status:"external_not_mirrored"},updated_at:new Date().toISOString()});
 }
 return {rows,host:hostSeen};
}
Deno.serve(async req=>{
 if(req.method!=="POST")return reply({error:"POST required"},405);
 const key=req.headers.get("x-asset-import-key")||"",hash=hex(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(key)));
 const {data:cred}=await db.from("asset_hub_import_credentials").select("token_sha256").eq("id",true).maybeSingle();
 if(!cred?.token_sha256||hash!==cred.token_sha256)return reply({error:"Unauthorized"},401);
 let body:any={};try{body=await req.json()}catch{return reply({error:"Invalid JSON"},400)}
 const offset=Math.max(0,Number(body.offset)||0),limit=Math.max(1,Math.min(12,Number(body.limit)||8));
 const [manifest,search]=await Promise.all([fetch("https://models.vinish.dev/list/cats.json"),fetch("https://models.vinish.dev/list/search.json")]);
 if(!manifest.ok||!search.ok)return reply({error:"Vinish public manifests unavailable"},502);
 const cats=(await manifest.json()).cats||[],packs=(await search.json()).packs||[],packMap=new Map(packs.map((p:any)=>[p[0],p[1]])),slice=cats.slice(offset,offset+limit);
 const {data:source}=await db.from("asset_hub_assets").select("source_id").eq("source_asset_id","vinish-dev:university-campus/university-quad").maybeSingle();
 if(!source?.source_id)return reply({error:"Vinish source record not found"},500);
 const results=[];
 for(let i=0;i<slice.length;i+=4){
  const batch=await Promise.all(slice.slice(i,i+4).map(async (c:any)=>{
   const [path,title,count,kind,description,slug]=c;
   try{
    const pageUrl="https://vinish.dev"+path,resp=await fetch(pageUrl,{headers:{"User-Agent":"GiveGigsAssetHub/1.0 (asset discovery)"},signal:AbortSignal.timeout(25000)});
    if(!resp.ok)throw new Error("Category page HTTP "+resp.status);
    let parsed=parseCards(await resp.text(),pageUrl,String(slug),String(title),Number(count),String(description),source.source_id),rows=parsed.rows,host=parsed.host,subpages=0;
    const items=packMap.get(slug)||[];
    if(!rows.length&&!["base-bodies","animation-library"].includes(String(slug))&&items.length){
     for(let j=0;j<items.length;j+=4){
      const sub=await Promise.all(items.slice(j,j+4).map(async (item:any)=>{
       const subUrl=pageUrl+"/"+item[0];
       try{const rr=await fetch(subUrl,{headers:{"User-Agent":"GiveGigsAssetHub/1.0 (asset discovery)"},signal:AbortSignal.timeout(25000)});if(!rr.ok)return{rows:[],host:""};const p=parseCards(await rr.text(),subUrl,String(slug),String(title),Number(count),String(item[2]||description),source.source_id);return p;}catch{return{rows:[],host:""}}
      }));
      for(const p of sub){rows.push(...p.rows);if(!host&&p.host)host=p.host;subpages++;}
     }
    }
    if(!rows.length)throw new Error("No model cards parsed");
    const first=rows[0],head=await fetch(first.download_url,{method:"HEAD",redirect:"follow",headers:{"User-Agent":"GiveGigsAssetHub/1.0"},signal:AbortSignal.timeout(12000)});
    if(!head.ok||!String(head.headers.get("content-type")||"").includes("model/gltf-binary"))throw new Error("Category GLB pattern verification failed: "+head.status);
    for(const r of rows)r.metadata={...r.metadata,category_url_pattern_verified:true,category_sample_url:first.download_url};
    const {error}=await db.from("asset_hub_assets").upsert(rows,{onConflict:"source_id,source_asset_id",ignoreDuplicates:true});if(error)throw new Error(error.message);
    return {slug,title,expected:count,parsed:rows.length,subpages,host,verifiedSample:first.download_url,status:"catalogued"};
   }catch(e){return {slug,title,expected:count,status:"skipped",error:String((e as Error).message||e)}}
  }));
  results.push(...batch);
 }
 return reply({provider:"Vinish.Dev",offset,requestedCategories:slice.length,processed:results.length,catalogued:results.filter(x=>x.status==="catalogued").length,assetsParsed:results.reduce((n,x)=>n+(x.parsed||0),0),results});
});