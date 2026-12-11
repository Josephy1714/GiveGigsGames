import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { loadJayCharacter } from "./jay-character.js";

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const CAMPUS_URL=new URL("../../assets/campus/university-campus%20(1).glb",import.meta.url).href;
const JAY_URL=new URL("../../assets/3d/jay/jay-unified.glb",import.meta.url).href;

function makeLabel(text){
 const canvas=document.createElement("canvas");canvas.width=1024;canvas.height=180;
 const ctx=canvas.getContext("2d");ctx.fillStyle="#1d3027";ctx.fillRect(0,0,1024,180);
 ctx.strokeStyle="#c9a875";ctx.lineWidth=7;ctx.strokeRect(8,8,1008,164);
 ctx.fillStyle="#f1e8d6";ctx.font="900 62px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(text,512,91,930);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 const material=new THREE.MeshBasicMaterial({map:texture,transparent:true,side:THREE.DoubleSide});
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(5.8,1.02),material);mesh.position.set(0,3.5,-1.8);return mesh;
}

export async function createCampusMenu({mount,onProgress=()=>{}}={}){
 if(!mount)throw new TypeError("Campus menu mount is required.");
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x9eafa5);scene.fog=new THREE.Fog(0x9eafa5,48,125);
 const camera=new THREE.PerspectiveCamera(34,1,.1,240);
 // Portrait lobby composition: bring Jay forward to read as the hero, while keeping
 // the loaded campus architecture visible behind his full silhouette.
 camera.position.set(0,2.75,8.65);camera.lookAt(0,1.08,3.1);
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:"high-performance"});
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.setSize(mount.clientWidth||innerWidth,mount.clientHeight||innerHeight);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;mount.appendChild(renderer.domElement);
 scene.add(new THREE.HemisphereLight(0xe7eee8,0x59614d,2.0));
 const key=new THREE.DirectionalLight(0xffdfb2,2.35);key.position.set(-24,34,18);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-42;key.shadow.camera.right=42;key.shadow.camera.top=42;key.shadow.camera.bottom=-42;key.shadow.bias=-.0003;scene.add(key);
 const fill=new THREE.DirectionalLight(0xc5d9e5,.65);fill.position.set(22,12,-18);scene.add(fill);
 const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
 let campusRoot=null,jayRig=null,raf=0,disposed=false,elapsed=0,last=0,showcaseEpoch=null,openingStart=null,openingResolve=null;
 const progress=(event,label)=>{if(event?.total)onProgress(Math.round(event.loaded/event.total*100),label);else onProgress(null,label);};
 const gltf=await new Promise((resolve,reject)=>loader.load(CAMPUS_URL,resolve,e=>progress(e,"campus"),reject));
 if(disposed)throw new Error("Campus menu was disposed while loading.");
 campusRoot=gltf.scene;
 campusRoot.name="SemesterSurvival_University_Campus";
 const campusMeshes=[];
 campusRoot.traverse(node=>{
  if(!node.isMesh)return;
  node.castShadow=true;node.receiveShadow=true;node.frustumCulled=true;
  node.userData.staticCampusCollider=true;campusMeshes.push(node);
  const mats=Array.isArray(node.material)?node.material:[node.material];
  mats.forEach(material=>{if(!material)return;material.needsUpdate=true;});
 });
 campusRoot.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(campusRoot),size=new THREE.Vector3();bounds.getSize(size);
 if(!Number.isFinite(size.x)||size.x<=0||!Number.isFinite(size.z)||size.z<=0)throw new Error("Campus GLB has invalid scene bounds.");
 const targetSpan=66,scale=targetSpan/Math.max(size.x,size.z);
 campusRoot.scale.setScalar(scale);
 campusRoot.updateMatrixWorld(true);
 const fitted=new THREE.Box3().setFromObject(campusRoot),center=new THREE.Vector3();fitted.getCenter(center);
 campusRoot.position.x-=center.x;campusRoot.position.z-=center.z;campusRoot.position.y-=fitted.min.y;
 campusRoot.updateMatrixWorld(true);
 const campusBounds=new THREE.Box3().setFromObject(campusRoot);
 scene.add(campusRoot);
 const campusRaycaster=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0),up=new THREE.Vector3(0,1,0);
 const normal=new THREE.Vector3(),normalMatrix=new THREE.Matrix3();
 // The campus GLB has a dedicated Ground mesh and a separately named Fountain_4.
 // Use the authored ground only for foot placement: this makes rooftops, ledges,
 // fountain rims and decorative horizontal surfaces impossible spawn targets.
 const groundNode=campusRoot.getObjectByName("Ground");
 const groundMeshes=[];
 groundNode?.traverse(node=>{if(node.isMesh)groundMeshes.push(node);});
 if(!groundMeshes.length)throw Error("Campus GLB is missing its authored Ground mesh.");
 const fountain=campusRoot.getObjectByName("Fountain_4");
 if(!fountain)throw Error("Campus GLB is missing Fountain_4; cannot place Jay at the fountain hero mark.");
 fountain.updateWorldMatrix(true,false);
 const fountainBounds=new THREE.Box3().setFromObject(fountain);
 const fountainCenter=fountainBounds.getCenter(new THREE.Vector3());
 const surfaceAt=(x,z)=>{
  campusRaycaster.set(new THREE.Vector3(x,campusBounds.max.y+8,z),down);
  campusRaycaster.far=campusBounds.max.y-campusBounds.min.y+24;
  for(const hit of campusRaycaster.intersectObjects(groundMeshes,false)){
   if(!hit.face)continue;
   normalMatrix.getNormalMatrix(hit.object.matrixWorld);
   normal.copy(hit.face.normal).applyMatrix3(normalMatrix).normalize();
   if(normal.y>.88)return {y:hit.point.y,n:normal.clone()};
  }
  return null;
 };
 const clearAt=(x,y,z)=>{
  const dirs=[[1,0],[-1,0],[0,1],[0,-1],[.707,.707],[-.707,.707],[.707,-.707],[-.707,-.707]];
  for(const [dx,dz] of dirs){
   campusRaycaster.set(new THREE.Vector3(x,y+1,z),new THREE.Vector3(dx,0,dz).normalize());campusRaycaster.far=1.05;
   if(campusRaycaster.intersectObjects(campusMeshes,false).some(h=>h.distance>.04))return false;
  }
  campusRaycaster.set(new THREE.Vector3(x,y+.12,z),up);campusRaycaster.far=2.2;
  return !campusRaycaster.intersectObjects(campusMeshes,false).some(h=>h.distance>.12);
 };
 const findHeroSpot=()=>{
  // The lobby camera approaches from +Z. The hero mark is therefore on the
  // +Z/front side of the fountain, with the fountain behind Jay in the shot.
  // Search a compact, deterministic fan on the actual ground immediately in
  // front of the fountain; never roam to unrelated lawns or building roofs.
  const frontZ=fountainBounds.max.z;
  const xOffsets=[0,-.65,.65,-1.25,1.25,-1.85,1.85];
  const zOffsets=[1.65,2.05,2.45,2.9,3.4];
  let best=null,bestScore=Infinity;
  for(const dz of zOffsets)for(const dx of xOffsets){
   const x=fountainCenter.x+dx,z=frontZ+dz;
   const h=surfaceAt(x,z);
   if(!h||h.n.y<.94)continue;
   // Keep Jay's full standing footprint clear of the fountain structure.
   const radius=.58;
   if(x+radius>fountainBounds.min.x&&x-radius<fountainBounds.max.x&&
      z+radius>fountainBounds.min.z&&z-radius<fountainBounds.max.z)continue;
   const near=[[.55,0],[-.55,0],[0,.55],[0,-.55]].map(([ox,oz])=>surfaceAt(x+ox,z+oz));
   if(near.some(v=>!v||Math.abs(v.y-h.y)>.12||v.n.y<.9))continue;
   if(!clearAt(x,h.y,z))continue;
   const score=Math.abs(dx)*1.25+Math.abs(dz-2.05)*.8+Math.abs(h.y-fountainBounds.min.y)*.1;
   if(score<bestScore){bestScore=score;best={x,y:h.y,z};}
  }
  if(!best)throw Error("No clear walkable ground was found directly in front of Fountain_4.");
  return best;
 };
 const heroSpot=findHeroSpot();
 const heroLookTarget=new THREE.Vector3(heroSpot.x,heroSpot.y+1.02,heroSpot.z);
 const finalCameraCandidates=[
  [heroSpot.x,heroSpot.y+2.55,heroSpot.z+6.8],
  [heroSpot.x,heroSpot.y+2.75,heroSpot.z+8.6],
  [heroSpot.x+4.2,heroSpot.y+2.8,heroSpot.z+7.2],
  [heroSpot.x-4.2,heroSpot.y+2.8,heroSpot.z+7.2]
 ];
 let finalCameraPosition=null;
 for(const candidate of finalCameraCandidates){
  const origin=new THREE.Vector3(...candidate);
  const ray=origin.clone().sub(heroLookTarget);
  campusRaycaster.set(heroLookTarget,ray.clone().normalize());campusRaycaster.far=ray.length()-.18;
  if(!campusRaycaster.intersectObjects(campusMeshes,false).length){finalCameraPosition=origin;break;}
 }
 if(!finalCameraPosition)finalCameraPosition=new THREE.Vector3(heroSpot.x,campusBounds.max.y+3,heroSpot.z+9);
 let openingComplete=false;
 const campusSign=null;
 jayRig=await loadJayCharacter({url:JAY_URL,scene,targetHeight:1.83,strictClips:false});
 jayRig.root.position.set(heroSpot.x,heroSpot.y+.025,heroSpot.z);jayRig.root.rotation.set(0,0,0);jayRig.play("idle",{fadeSeconds:.35});mount.dataset.jayFaceRig=JSON.stringify(jayRig.faceRig);mount.dataset.jayExpressions=jayRig.availableExpressions.join(",");
 const bones={};
 const aliases={hips:"hips",spine:"spine",spine1:"spine1",spine2:"spine2",neck:"neck",head:"head",leftShoulder:"leftshoulder",rightShoulder:"rightshoulder",leftArm:"leftarm",rightArm:"rightarm",leftForearm:"leftforearm",rightForearm:"rightforearm",leftHand:"lefthand",rightHand:"righthand",leftUpLeg:"leftupleg",rightUpLeg:"rightupleg",leftLeg:"leftleg",rightLeg:"rightleg"};
 const fingers=["thumb","index","middle","ring","pinky"];
 for(const side of ["left","right"])for(const f of fingers)for(let j=1;j<=3;j++)aliases[side+f+j]=side+"hand"+f+j;
 jayRig.root.traverse(node=>{if(!node.isBone)return;const name=node.name.toLowerCase().replace(/[^a-z0-9]/g,"").replace(/^mixamorig/,"");for(const [key,value] of Object.entries(aliases))if(!bones[key]&&value===name)bones[key]=node;});
 const coverage={core:["hips","spine","spine1","spine2","neck","head"].filter(k=>bones[k]).length,arms:["leftArm","rightArm","leftForearm","rightForearm","leftHand","rightHand"].filter(k=>bones[k]).length,fingerChains:fingers.filter(f=>["left","right"].every(side=>bones[side+f+1]&&bones[side+f+2]&&bones[side+f+3])).length};
 mount.dataset.jayBoneRig=JSON.stringify(coverage);
 jayRig.root.updateMatrixWorld(true);const rootBasePosition=jayRig.root.position.clone(),rootBaseQuaternion=jayRig.root.quaternion.clone();const flipPivot=bones.hips.getWorldPosition(new THREE.Vector3());const flipAxis=new THREE.Vector3(1,0,0),flipQuaternion=new THREE.Quaternion();
 const clips=jayRig.availableClips;
 mount.dataset.campusModel="loaded";mount.dataset.campusMeshes=String(campusMeshes.length);
 mount.dataset.campusCollisionMeshes=String(campusMeshes.length);
 mount.dataset.jayLobbyPosition=[heroSpot.x.toFixed(2),heroSpot.y.toFixed(2),heroSpot.z.toFixed(2)].join(",");
 mount.dataset.jayLobbyLandmark="Fountain_4_front_ground";
 mount.dataset.campusBounds=[size.x.toFixed(2),size.y.toFixed(2),size.z.toFixed(2)].join("x");
 mount.dataset.jayShowcaseClips=clips.join(",");
 const resize=()=>{if(disposed)return;const w=mount.clientWidth||innerWidth,h=mount.clientHeight||innerHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));};
 const observer=typeof ResizeObserver!=="undefined"?new ResizeObserver(resize):null;if(observer)observer.observe(mount);else window.addEventListener("resize",resize);
 const smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v);};
 const pulse=(t,a,b,e=.6)=>smooth((t-a)/e)*(1-smooth((t-b)/e));
 const fingerKeys=["thumb","index","middle","ring","pinky"];
 function aimBone(bone,child,direction,weight){
  if(!bone||!child||weight<=.001)return;
  jayRig.root.updateMatrixWorld(true);
  const from=bone.getWorldPosition(new THREE.Vector3()),to=child.getWorldPosition(new THREE.Vector3());
  const current=to.sub(from).normalize(),desired=direction.clone().normalize();
  const delta=new THREE.Quaternion().setFromUnitVectors(current,desired);
  const blend=new THREE.Quaternion().identity().slerp(delta,clamp(weight,0,1));
  const world=bone.getWorldQuaternion(new THREE.Quaternion()).premultiply(blend);
  const parent=bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
  bone.quaternion.copy(parent.multiply(world));jayRig.root.updateMatrixWorld(true);
 }
 function updateShowcase(t){
  const c=t%42,flipT=c-29.5,flipping=flipT>=0&&flipT<2.25;
  mount.dataset.jayShowcaseTime=t.toFixed(2);mount.dataset.jayShowcasePhase=flipping?"backflip":c>=31.7&&c<34.2?"celebration":c>=23&&c<29?"pre-run":c>=13&&c<17?"sleeve-adjust":"natural-idle";
  jayRig.setExpression((flipping&&flipT>1.2)||(c>31.7&&c<34.2)?"laugh":"happy");
  const d={};
  const add=(key,x=0,y=0,z=0)=>{const v=d[key]||(d[key]=[0,0,0]);v[0]+=x;v[1]+=y;v[2]+=z;};
  const glance=pulse(c,5.1,8.5,.75),loosen=pulse(c,9.4,11.8,.65);
  const sleeve=pulse(c,13.1,16.7,.55),shift=pulse(c,18.2,21.6,.8),ready=pulse(c,23,28.9,.7);
  add("spine2",Math.sin(t*1.55)*.009,0,Math.sin(t*.72)*.008);
  add("spine1",Math.sin(t*1.55)*.006,0,Math.sin(t*.52)*.006);
  add("neck",Math.sin(t*.61)*.012,Math.sin(t*.43)*.018);
  add("head",Math.sin(t*.48)*.018+glance*.045,Math.sin(t*.34)*.025+glance*Math.sin(t*1.1)*.17);
  add("leftShoulder",0,0,loosen*.12+Math.sin(t*.7)*.008);
  add("rightShoulder",0,0,-loosen*.12-Math.sin(t*.7)*.008);
  add("leftArm",0,0,loosen*.16);add("rightArm",0,0,-loosen*.16);
  // Independent finger joints give the hands a relaxed, non-mannequin pose.
  for(let i=0;i<fingerKeys.length;i++)for(let j=1;j<=3;j++){
   const f=fingerKeys[i],k=j===1?1:j===2?.72:.48,curl=.035+Math.sin(t*1.1+i*.83)*.018;
   add("left"+f+j,curl*k,0,(i===0?-.015:.008)*k);
   add("right"+f+j,curl*k*.92,0,-(i===0?-.015:.008)*k);
  }
  // Look-around, shoulder loosening and a deliberate sleeve adjustment.
  add("head",glance*.035,glance*Math.sin(t*1.35)*.14);
  add("rightArm",sleeve*.34,0,-sleeve*.48);add("rightForearm",-sleeve*.82,0,sleeve*.12);
  add("rightHand",sleeve*.08,0,sleeve*.12);add("leftArm",-sleeve*.10,0,sleeve*.12);
  add("leftForearm",-sleeve*.18,0,-sleeve*.08);
  for(const f of fingerKeys)for(let j=1;j<=3;j++)add("right"+f+j,sleeve*(f==="thumb"?.08:.14)/j);
  // Balance shift followed by a recognisable ready-to-run anticipation pose.
  add("hips",0,Math.sin(t*.36)*.012,shift*.025);
  add("leftUpLeg",shift*.035,0,shift*.025);add("rightUpLeg",-shift*.035,0,-shift*.025);
  add("leftLeg",shift*.055);add("rightLeg",shift*.055);
  add("hips",ready*.18);add("spine",ready*-.15);add("spine1",ready*-.10);add("spine2",ready*-.035);
  add("leftLeg",ready*.24);add("rightLeg",ready*.24);
  // Crouch, take-off, tuck, one complete backward rotation and controlled landing.
  if(flipping){
   const crouch=1-smooth(flipT/.32),takeoff=smooth((flipT-.20)/.32);
   const r=clamp((flipT-.30)/1.48,0,1),land=smooth((flipT-1.72)/.38),tuck=Math.sin(Math.PI*r),landingBend=Math.sin(Math.PI*smooth((flipT-1.72)/.53))*.30;
   add("hips",-crouch*.20);
   for(const side of ["left","right"]){
    add(side+"UpLeg",crouch*.28+tuck*1.05-land*.12);
    add(side+"Leg",crouch*.48+tuck*1.48+landingBend);
    add(side+"Arm",-takeoff*.85-tuck*.42+land*.48,0,(side==="left"?-1:1)*takeoff*.32);
    add(side+"Forearm",-tuck*.68+land*.18);
   }
   add("spine2",tuck*.12);
  }
  const cheer=pulse(c,31.7,34.2,.28);
  if(cheer>0){add("spine2",-cheer*.035);add("head",-cheer*.07,0,0);}
  // Apply offsets once, relative to the freshly evaluated authored idle pose.
  for(const [key,bone] of Object.entries(bones)){
   const v=d[key]||[0,0,0],r=bone.rotation;
   r.set(r.x+v[0],r.y+v[1],r.z+v[2],r.order);
  }
  if(ready>0){
   aimBone(bones.leftArm,bones.leftForearm,new THREE.Vector3(-.12,-.34,.93),ready);
   aimBone(bones.rightArm,bones.rightForearm,new THREE.Vector3(.12,-.34,.93),ready);
   aimBone(bones.leftForearm,bones.leftHand,new THREE.Vector3(.10,.58,.81),ready);
   aimBone(bones.rightForearm,bones.rightHand,new THREE.Vector3(-.10,.58,.81),ready);
  }
  if(cheer>0){
   aimBone(bones.leftArm,bones.leftForearm,new THREE.Vector3(-.65,.72,.25),cheer);
   aimBone(bones.rightArm,bones.rightForearm,new THREE.Vector3(.65,.72,.25),cheer);
   aimBone(bones.leftForearm,bones.leftHand,new THREE.Vector3(-.35,.82,.40),cheer);
   aimBone(bones.rightForearm,bones.rightHand,new THREE.Vector3(.35,.82,.40),cheer);
  }
  jayRig.root.position.copy(rootBasePosition);jayRig.root.quaternion.copy(rootBaseQuaternion);
  if(flipping){
   const r=clamp((flipT-.30)/1.48,0,1);
   flipQuaternion.setFromAxisAngle(flipAxis,-Math.PI*2*r);
   jayRig.root.position.sub(flipPivot).applyQuaternion(flipQuaternion).add(flipPivot);
   jayRig.root.position.y+=Math.sin(Math.PI*r)*.38+smooth(flipT/.30)*(1-smooth((flipT-1.78)/.42))*.10;
   jayRig.root.quaternion.premultiply(flipQuaternion);
  }else{
   const yaw=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.sin(t*.19)*.012);
   jayRig.root.quaternion.multiply(yaw);
  }
 }
 function frame(now){
  if(disposed)return;raf=requestAnimationFrame(frame);
  const rawDelta=last?Math.max(0,(now-last)/1000):0;const dt=Math.min(.05,rawDelta);last=now;if(showcaseEpoch===null)showcaseEpoch=now;elapsed=(now-showcaseEpoch)/1000;
  jayRig.update(dt);updateShowcase(elapsed);
  if(openingStart!==null){
   const t=Math.max(0,(now-openingStart)/1000);
   const sx=campusBounds.max.x-campusBounds.min.x,sz=campusBounds.max.z-campusBounds.min.z,sy=campusBounds.max.y-campusBounds.min.y;
   const roof=campusBounds.max.y+Math.max(7,sy*.08),front=campusBounds.max.z+Math.max(12,sz*.24);
   const heroX=heroSpot.x,heroY=heroSpot.y,centerZ=campusBounds.getCenter(new THREE.Vector3()).z;
   const shots=[
    {t:0,p:[heroX,roof+5,front],a:[heroX,heroY+1,heroSpot.z]},
    {t:2.35,p:[campusBounds.min.x-Math.max(8,sx*.16),roof+2,campusBounds.max.z+sz*.08],a:[0,heroY+1,centerZ]},
    {t:4.75,p:[heroX+sx*.12,roof+1,heroSpot.z+Math.max(9,sz*.14)],a:[heroX,heroY+1,heroSpot.z]},
    {t:7.15,p:finalCameraPosition.toArray(),a:heroLookTarget.toArray()}
   ];
   let k=0;while(k<shots.length-2&&t>shots[k+1].t)k++;
   const from=shots[k],to=shots[k+1],u=clamp((t-from.t)/(to.t-from.t),0,1),ease=u*u*(3-2*u);
   camera.position.set(...from.p).lerp(new THREE.Vector3(...to.p),ease);
   const target=new THREE.Vector3(...from.a).lerp(new THREE.Vector3(...to.a),ease);
   camera.lookAt(target);
   campusRaycaster.set(target,camera.position.clone().sub(target).normalize());campusRaycaster.far=target.distanceTo(camera.position);
   if(campusRaycaster.intersectObjects(campusMeshes,false).length){camera.position.y=Math.max(camera.position.y,campusBounds.max.y+2.5);camera.lookAt(target);}
   if(t>=7.15){
    openingStart=null;openingComplete=true;
    camera.position.copy(finalCameraPosition);camera.lookAt(heroLookTarget);
    mount.closest("#ss-campus-menu")?.classList.remove("is-cinematic");
    openingResolve?.();openingResolve=null;
   }
  }else if(openingComplete){
   // Hold the final hero composition. Do not reset to the old default camera.
   camera.position.copy(finalCameraPosition);camera.lookAt(heroLookTarget);
  }else{
   camera.position.x=Math.sin(elapsed*.13)*.10;
   camera.position.y=2.75+Math.sin(elapsed*.19)*.045;
   camera.lookAt(Math.sin(elapsed*.10)*.07,1.08,3.1);
  }
  renderer.render(scene,camera);
 }
 raf=requestAnimationFrame(frame);
 onProgress(100,"ready");
 window.dispatchEvent(new CustomEvent("ss-campus-menu-ready",{detail:{meshes:mount.dataset.campusMeshes,bounds:mount.dataset.campusBounds,clips}}));
 let active=true;
 function playOpening(){
  if(disposed)return Promise.reject(new Error("Campus menu is disposed."));
  const root=mount.closest("#ss-campus-menu");root?.classList.add("is-cinematic");
  openingStart=performance.now();last=openingStart;
  return new Promise(resolve=>{openingResolve=resolve;});
 }
 function leave(){if(!active)return;active=false;mount.closest("#ss-campus-menu")?.classList.add("is-leaving");dispose();mount.dataset.menuDisposed="true";}
 function show(){if(disposed||active)return;active=true;mount.closest("#ss-campus-menu")?.classList.remove("is-leaving");last=performance.now();raf=requestAnimationFrame(frame);}
 function dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(raf);if(jayRig)jayRig.dispose();if(observer)observer.disconnect();else window.removeEventListener("resize",resize);const disposeObject=(root)=>root?.traverse?.(node=>{if(node.geometry)node.geometry.dispose();const materials=Array.isArray(node.material)?node.material:[node.material];materials.forEach(m=>{if(!m)return;for(const value of Object.values(m))if(value?.isTexture)value.dispose();m.dispose?.();});});disposeObject(campusRoot);disposeObject(campusSign);renderer.dispose();renderer.domElement.remove();}
 return Object.freeze({leave,show,playOpening,dispose,get clips(){return clips;},get campusBounds(){return mount.dataset.campusBounds;}});
}
