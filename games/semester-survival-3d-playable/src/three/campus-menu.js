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
 campusRoot.traverse(node=>{
  if(!node.isMesh)return;
  node.castShadow=true;node.receiveShadow=true;
  node.frustumCulled=true;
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
 scene.add(campusRoot);
 const platformMat=new THREE.MeshStandardMaterial({color:0x796c55,roughness:.86});
 const platform=new THREE.Mesh(new THREE.CylinderGeometry(1.7,1.86,.28,64),platformMat);
 platform.position.set(0,.14,3.1);platform.receiveShadow=true;platform.castShadow=true;scene.add(platform);
 const rim=new THREE.Mesh(new THREE.TorusGeometry(1.72,.045,10,72),new THREE.MeshStandardMaterial({color:0xd7b477,metalness:.28,roughness:.42}));
 rim.rotation.x=Math.PI/2;rim.position.set(0,.29,3.1);scene.add(rim);
 const innerRim=new THREE.Mesh(new THREE.TorusGeometry(1.53,.018,8,72),new THREE.MeshStandardMaterial({color:0xf1dfb7,metalness:.18,roughness:.5}));
 innerRim.rotation.x=Math.PI/2;innerRim.position.set(0,.292,3.1);scene.add(innerRim);
 const campusSign=makeLabel("SEMESTER SURVIVAL  •  THE CAMPUS YEARS");scene.add(campusSign);
 jayRig=await loadJayCharacter({url:JAY_URL,scene,targetHeight:1.83,strictClips:false});
 jayRig.root.position.set(0,.23,3.1);jayRig.root.rotation.set(0,Math.PI,0);jayRig.play("idle",{fadeSeconds:.35});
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
 mount.dataset.campusModel="loaded";mount.dataset.campusMeshes=String((()=>{let n=0;campusRoot.traverse(o=>{if(o.isMesh)n++;});return n;})());
 mount.dataset.campusBounds=[size.x.toFixed(2),size.y.toFixed(2),size.z.toFixed(2)].join("x");
 mount.dataset.jayShowcaseClips=clips.join(",");
 const resize=()=>{if(disposed)return;const w=mount.clientWidth||innerWidth,h=mount.clientHeight||innerHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));};
 const observer=typeof ResizeObserver!=="undefined"?new ResizeObserver(resize):null;if(observer)observer.observe(mount);else window.addEventListener("resize",resize);
 function updateShowcase(t){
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
  jayRig.root.position.y=.23;
  jayRig.root.rotation.y=Math.PI+Math.sin(t*.24)*.035+(lookWeight*.12);
 }
 function frame(now){
  if(disposed)return;raf=requestAnimationFrame(frame);
  const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;elapsed+=dt;
  jayRig.update(dt);updateShowcase(elapsed);
  if(openingStart!==null){
   const t=Math.max(0,(now-openingStart)/1000);
   const farZ=Math.max(22,size.z*.46),highY=Math.max(9,size.y*.34);
   const shots=[
    {t:0,p:[0,highY,farZ],a:[0,Math.max(2,size.y*.10),0]},
    {t:2.35,p:[-farZ*.34,highY*.70,farZ*.68],a:[0,Math.max(2,size.y*.13),0]},
    {t:4.75,p:[farZ*.16,Math.max(4,highY*.38),12],a:[0,1.55,2.5]},
    {t:7.15,p:[0,2.75,8.65],a:[0,1.08,3.1]}
   ];
   let k=0;while(k<shots.length-2&&t>shots[k+1].t)k++;
   const from=shots[k],to=shots[k+1],u=clamp((t-from.t)/(to.t-from.t),0,1),ease=u*u*(3-2*u);
   camera.position.set(...from.p).lerp(new THREE.Vector3(...to.p),ease);
   const target=new THREE.Vector3(...from.a).lerp(new THREE.Vector3(...to.a),ease);
   camera.lookAt(target);
   if(t>=7.15){openingStart=null;mount.closest("#ss-campus-menu")?.classList.remove("is-cinematic");openingResolve?.();openingResolve=null;}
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
 function dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(raf);if(jayRig)jayRig.dispose();if(observer)observer.disconnect();else window.removeEventListener("resize",resize);const disposeObject=(root)=>root?.traverse?.(node=>{if(node.geometry)node.geometry.dispose();const materials=Array.isArray(node.material)?node.material:[node.material];materials.forEach(m=>{if(!m)return;for(const value of Object.values(m))if(value?.isTexture)value.dispose();m.dispose?.();});});disposeObject(campusRoot);disposeObject(platform);disposeObject(rim);disposeObject(innerRim);disposeObject(campusSign);renderer.dispose();renderer.domElement.remove();}
 return Object.freeze({leave,show,playOpening,dispose,get clips(){return clips;},get campusBounds(){return mount.dataset.campusBounds;}});
}
