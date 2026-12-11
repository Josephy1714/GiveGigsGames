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
 let campusRoot=null,jayRig=null,raf=0,disposed=false,elapsed=0,last=0,openingStart=null,openingResolve=null;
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
 const bones={head:null,spine:null,leftArm:null,rightArm:null,leftForearm:null,rightForearm:null};
 jayRig.root.traverse(node=>{
  if(!node.isBone)return;
  const name=node.name.toLowerCase().replace(/[^a-z0-9]/g,"");
  if(!bones.head&&/(head|mixamorighead)$/.test(name))bones.head=node;
  if(!bones.spine&&/(spine2|upperchest|chest)$/.test(name))bones.spine=node;
  if(!bones.leftArm&&/(leftarm|leftshoulder|mixamorigleftarm)$/.test(name))bones.leftArm=node;
  if(!bones.rightArm&&/(rightarm|rightshoulder|mixamorigrightarm)$/.test(name))bones.rightArm=node;
  if(!bones.leftForearm&&/leftforearm$/.test(name))bones.leftForearm=node;
  if(!bones.rightForearm&&/rightforearm$/.test(name))bones.rightForearm=node;
 });
 const base={head:bones.head?.rotation.clone(),spine:bones.spine?.rotation.clone(),leftArm:bones.leftArm?.rotation.clone(),rightArm:bones.rightArm?.rotation.clone()};
 const clips=jayRig.availableClips;
 mount.dataset.campusModel="loaded";mount.dataset.campusMeshes=String(campusMeshes.length);
 mount.dataset.campusCollisionMeshes=String(campusMeshes.length);
 mount.dataset.jayLobbyPosition=[heroSpot.x.toFixed(2),heroSpot.y.toFixed(2),heroSpot.z.toFixed(2)].join(",");
 mount.dataset.jayLobbyLandmark="Fountain_4_front_ground";
 mount.dataset.campusBounds=[size.x.toFixed(2),size.y.toFixed(2),size.z.toFixed(2)].join("x");
 mount.dataset.jayShowcaseClips=clips.join(",");
 const resize=()=>{if(disposed)return;const w=mount.clientWidth||innerWidth,h=mount.clientHeight||innerHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));};
 const observer=typeof ResizeObserver!=="undefined"?new ResizeObserver(resize):null;if(observer)observer.observe(mount);else window.addEventListener("resize",resize);
 function updateShowcase(t){
  const expressionCycle=t%24;
  jayRig.setExpression(expressionCycle>20&&expressionCycle<22?"laugh":"happy");
  // Keep Jay planted. Secondary motion is applied only to bones that exist in the authored rig.
  const cycle=t%24,look=cycle>5&&cycle<9,stretch=cycle>11&&cycle<14,gear=cycle>17&&cycle<20;
  const fade=(start,end)=>clamp(Math.min((cycle-start)/.65,(end-cycle)/.65),0,1);
  const lookWeight=look?Math.sin(Math.PI*fade(5,9)):0;
  const stretchWeight=stretch?Math.sin(Math.PI*fade(11,14)):0;
  const gearWeight=gear?Math.sin(Math.PI*fade(17,20)):0;
  // Capture the freshly evaluated authored idle pose, then layer small secondary gestures on top.
  const pose={head:bones.head?.rotation.clone(),spine:bones.spine?.rotation.clone(),leftArm:bones.leftArm?.rotation.clone(),rightArm:bones.rightArm?.rotation.clone(),leftForearm:bones.leftForearm?.rotation.clone(),rightForearm:bones.rightForearm?.rotation.clone()};
  if(bones.head&&pose.head){bones.head.rotation.copy(pose.head);bones.head.rotation.y+=Math.sin(t*.55)*.045+lookWeight*Math.sin(t*1.1)*.28;bones.head.rotation.x+=lookWeight*.055;}
  if(bones.spine&&pose.spine){bones.spine.rotation.copy(pose.spine);bones.spine.rotation.z+=Math.sin(t*.7)*.018+stretchWeight*.12;bones.spine.rotation.x+=Math.sin(t*1.35)*.012+stretchWeight*.06;}
  if(bones.leftArm&&pose.leftArm){bones.leftArm.rotation.copy(pose.leftArm);bones.leftArm.rotation.z+=stretchWeight*.48+gearWeight*.3;}
  if(bones.rightArm&&pose.rightArm){bones.rightArm.rotation.copy(pose.rightArm);bones.rightArm.rotation.z-=stretchWeight*.42+gearWeight*.24;}
  if(bones.leftForearm&&pose.leftForearm){bones.leftForearm.rotation.copy(pose.leftForearm);bones.leftForearm.rotation.x+=gearWeight*.55+stretchWeight*.12;}
  if(bones.rightForearm&&pose.rightForearm){bones.rightForearm.rotation.copy(pose.rightForearm);bones.rightForearm.rotation.x-=gearWeight*.5+stretchWeight*.12;}
  jayRig.root.position.y=heroSpot.y+.025;
  // Keep the character oriented toward the lobby camera; only allow a restrained idle sway.
  jayRig.root.rotation.y=Math.sin(t*.24)*.018;
 }
 function frame(now){
  if(disposed)return;raf=requestAnimationFrame(frame);
  const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;elapsed+=dt;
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
