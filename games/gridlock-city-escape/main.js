import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const gridBoard = window.GGGLeaderboard?.forGame("gridlock-city-escape");
const $=s=>document.querySelector(s), root=$('#world'), toast=$('#toast');
const N=6,CELL=1.9,HALF=N*CELL/2,ROAD_EXTRA=4.8;
let scene,camera,renderer,clock,raycaster,mouse,environmentTarget=null,vehicles=[],occupancy=[],level=1,moves=0,escaped=0,audioCtx=null,sfxOn=true,musicOn=false,ambienceNode=null,ambienceTimer=null,activeAnimations=0,exitQueue=[],roadTrafficBusy=false,gamePaused=false,hapticsOn=true,ambienceVolume=.55,quality='high',settingsReturnToPause=false,restartFromPause=false;
const savedSettings=(()=>{try{return JSON.parse(localStorage.gridlockSettings||'{}')}catch{return {}}})();
sfxOn=savedSettings.sfxOn!==false;hapticsOn=savedSettings.hapticsOn!==false;ambienceVolume=Number.isFinite(savedSettings.ambienceVolume)?savedSettings.ambienceVolume:.55;quality=['low','medium','high'].includes(savedSettings.quality)?savedSettings.quality:'high';
function saveSettings(){localStorage.gridlockSettings=JSON.stringify({sfxOn,hapticsOn,ambienceVolume,quality})}
function vibrate(pattern=12){if(hapticsOn&&navigator.vibrate)navigator.vibrate(pattern)}
function setQuality(value){quality=value;if(renderer){renderer.setPixelRatio(Math.min(devicePixelRatio,quality==='high'?1.35:quality==='medium'?1:0.72));renderer.setSize(innerWidth,innerHeight)}saveSettings();say('Graphics set to '+quality.toUpperCase())}
function refreshSoundUI(){const b=$('#sound');if(b)b.textContent=sfxOn?'SFX ON':'SFX OFF';const s=$('#settingSfx');if(s)s.checked=sfxOn;const h=$('#settingHaptics');if(h)h.checked=hapticsOn;const v=$('#ambienceVolume');if(v)v.value=String(ambienceVolume);const q=$('#qualitySelect');if(q)q.value=quality}
function achievementList(){let cleared=[];try{cleared=JSON.parse(localStorage.gridlockClearedStages||'[]')}catch{}const n=cleared.length;return [{name:'FIRST ESCAPE',desc:'Clear your first stage',ok:n>=1},{name:'SIX STAGES DOWN',desc:'Clear six different stages',ok:n>=6},{name:'TRAFFIC VETERAN',desc:'Clear 15 stages',ok:n>=15},{name:'GRIDLOCK MASTER',desc:'Clear all 30 stages',ok:n>=30}]}
function updateMenuStats(){let cleared=[];try{cleared=JSON.parse(localStorage.gridlockClearedStages||'[]')}catch{}const done=cleared.length,best=+localStorage.gridlockBestStage||1;const p=$('#menuProgress');if(p)p.textContent=done+' / 30 STAGES CLEARED';const b=$('#continue');if(b)b.textContent=done?'CONTINUE — STAGE '+String(Math.min(30,best)).padStart(2,'0'):'START ENGINE';const ac=$('#achievementCount');if(ac)ac.textContent=achievementList().filter(x=>x.ok).length+' / 4';}
const carColors=[0xf02f36,0x0878e8,0xffb000,0x00a878,0x8b42e8,0xe5eaf0,0x123c70,0xf04f9a,0x91bd16,0xffeee0,0x00a9c7,0xd56a22];
const themes=[
 {name:'MIDTOWN',place:'Central Business District',sky:0x78bde8,fog:0x91c9e9,ground:0x4d9a78,lot:0x69757d,road:0x202c3c,curb:0xffd166,build:[0x4d83b5,0xf1a65a,0x9a79c8],glass:0x153d59,leaf:0x26a269,sun:0xffedb5,intensity:3.8,night:false,accent:0x21d4fd},
 {name:'COASTLINE',place:'Harbour Promenade',sky:0x49c5d8,fog:0x8ce5dc,ground:0x8bd17c,lot:0xe8d9b5,road:0x24434b,curb:0xfff0cb,build:[0xff9f68,0x3caaa5,0xf3d37a],glass:0x155b70,leaf:0x168b68,sun:0xfff1c4,intensity:3.9,night:false,accent:0x00e5c4},
 {name:'INDUSTRIAL',place:'Eastside Freight Quarter',sky:0x657b98,fog:0x8199aa,ground:0x7c8c69,lot:0x8b8275,road:0x252b38,curb:0xffbd59,build:[0xd66b4d,0x647f91,0xc28b4d],glass:0x243e54,leaf:0x6d9b52,sun:0xffc078,intensity:3.1,night:false,accent:0xff8a3d},
 {name:'OLD TOWN',place:'Heritage Market Square',sky:0xffc27a,fog:0xe8b98d,ground:0xa7b66d,lot:0xd8c29a,road:0x403a39,curb:0xffe5b4,build:[0xe59b65,0xc66b57,0xf0d29a],glass:0x31596a,leaf:0x4e965b,sun:0xffe1a3,intensity:3.5,night:false,accent:0xff795e},
 {name:'NEON DISTRICT',place:'Downtown After Dark',sky:0x10152f,fog:0x1c2450,ground:0x202c42,lot:0x343d58,road:0x101522,curb:0x42e8ff,build:[0x343d72,0x513b78,0x244e68],glass:0x102c50,leaf:0x236a62,sun:0x91b8ff,intensity:1.45,night:true,accent:0xff39c8},
 {name:'RAIN CITY',place:'West End After Rain',sky:0x314f72,fog:0x496b86,ground:0x456d69,lot:0x596c76,road:0x111e2b,curb:0x75e6e0,build:[0x486b88,0x647c94,0x4e647f],glass:0x153d59,leaf:0x3c8c69,sun:0xb5e8ff,intensity:2.0,night:true,accent:0x53f3d2}
]
const std=(c,r=.7,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const rounded=(parent,w,h,d,material,x=0,y=0,z=0,r=.12)=>{const o=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,4,r),material);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o};
const cube=(parent,w,h,d,material,x=0,y=0,z=0)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o};
const cyl=(parent,r,len,material,x,y,z,rotZ=0)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,len,20),material);o.position.set(x,y,z);o.rotation.z=rotZ;o.castShadow=true;parent.add(o);return o};
function makeCar(color,id,length){
 const g=new THREE.Group();g.userData.vehicle=id;
 const paint=new THREE.MeshPhysicalMaterial({color,roughness:.17,metalness:.72,clearcoat:1,clearcoatRoughness:.035,envMapIntensity:1.05,specularIntensity:1,specularColor:0xffffff});
 const dark=std(0x10171d,.78,.18),rubber=std(0x090d11,.88),glass=new THREE.MeshPhysicalMaterial({color:0x102b3b,roughness:.1,metalness:.48,clearcoat:1,clearcoatRoughness:.035,envMapIntensity:1.7});
 const chrome=new THREE.MeshPhysicalMaterial({color:0xd8e0e5,roughness:.075,metalness:1,clearcoat:.9,clearcoatRoughness:.025,envMapIntensity:2.2});
 const headMat=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xc8edff,emissiveIntensity:2.2,roughness:.14,metalness:.05});
 const tailMat=new THREE.MeshStandardMaterial({color:0xff172c,emissive:0xff001e,emissiveIntensity:1.9,roughness:.16,metalness:.05});
 const depth=length*CELL*.72,width=1.26,bodyY=.48,front=depth/2,rear=-depth/2;
 // Main sculpted body and separate hood/deck volumes.
 rounded(g,width,bodyY,depth,paint,0,.5,0,.17);
 rounded(g,width*.83,.105,depth*.235,paint,0,.765,front-depth*.13,.065);
 rounded(g,width*.82,.12,depth*.22,paint,0,.75,rear+depth*.12,.065);
 // A dark panoramic cabin with a clearly sloped windscreen at the FRONT (+Z).
 const cabLen=Math.min(depth*.57,1.78),cabZ=depth*.005;
 rounded(g,width*.79,.51,cabLen,paint,0,.91,cabZ,.15);
 rounded(g,width*.72,.365,cabLen*.88,glass,0,.96,cabZ,.12);
 // Front windscreen frame and rear glass divider make the cabin direction readable.
 rounded(g,width*.68,.055,cabLen*.23,glass,0,1.075,cabZ+cabLen*.34,.045);
 rounded(g,width*.68,.055,cabLen*.2,glass,0,1.075,cabZ-cabLen*.34,.045);
 rounded(g,width*.75,.075,cabLen*.12,paint,0,1.19,cabZ,.045);
 for(const x of [-width*.4,width*.4]){
  cube(g,.065,.38,cabLen*.92,paint,x,.96,cabZ);
  cube(g,.022,.022,depth*.67,chrome,x,.69,0);
  rounded(g,.026,.2,depth*.68,chrome,x*1.01,.49,0,.025);
 }
 // FRONT: prominent grille plus top-facing twin LED eyebrows, readable from the gameplay camera.
 rounded(g,width*.84,.18,.12,paint,0,.455,front-.035,.045);
 rounded(g,width*.48,.15,.045,dark,0,.49,front+.018,.025);
 for(let k=0;k<3;k++)cube(g,width*.38,.014,.02,chrome,0,.455+k*.034,front+.044);
 for(const x of [-.46,.46]){
  rounded(g,.29,.13,.07,headMat,x,.59,front-.045,.035);
  rounded(g,.28,.035,.18,headMat,x,.675,front-.19,.025);
 }
 // A bold, top-facing arrow makes the front unmistakable from the elevated puzzle camera.
 const noseMarker=new THREE.Shape();
 noseMarker.moveTo(-.22,front-.5);noseMarker.lineTo(0,front-.12);noseMarker.lineTo(.22,front-.5);
 noseMarker.lineTo(.11,front-.5);noseMarker.lineTo(0,front-.32);noseMarker.lineTo(-.11,front-.5);noseMarker.closePath();
 const noseMesh=new THREE.Mesh(new THREE.ShapeGeometry(noseMarker),new THREE.MeshStandardMaterial({color:0x8ffff4,emissive:0x27d9cf,emissiveIntensity:1.5,roughness:.24,metalness:.12,side:THREE.DoubleSide}));
 noseMesh.rotation.x=Math.PI/2;noseMesh.position.y=.79;noseMesh.castShadow=false;g.add(noseMesh);
 // Two bright hood creases reinforce the front direction in a high camera view.
 for(const x of [-.27,.27])rounded(g,.035,.018,depth*.19,chrome,x,.765,front-depth*.15,.012);
 rounded(g,width*.78,.055,.13,chrome,0,.365,front-.015,.025);
 // REAR: broad red lightbar, separate corner lamps and visible rear plate.
 rounded(g,width*.82,.16,.11,paint,0,.455,rear+.035,.045);
 rounded(g,width*.76,.085,.045,dark,0,.49,rear-.018,.02);
 rounded(g,width*.72,.065,.045,tailMat,0,.625,rear+.015,.025);
 rounded(g,.23,.14,.05,tailMat,-.48,.57,rear+.015,.03);
 rounded(g,.23,.14,.05,tailMat,.48,.57,rear+.015,.03);
 // Rear light signature also faces upward so it is distinguishable from the elevated camera.
 rounded(g,width*.68,.025,.12,tailMat,0,.775,rear+depth*.13,.018);
 rounded(g,.34,.105,.025,chrome,0,.425,rear-.045,.018);
 rounded(g,.26,.065,.018,dark,0,.428,rear-.062,.012);
 // Side mirrors, door handles and subtle side skirts.
 for(const x of [-.77,.77]){
  rounded(g,.16,.095,.19,paint,x,.86,cabZ+cabLen*.29,.04);
  cube(g,.028,.028,.5,chrome,x,.63,0);
  rounded(g,.055,.075,depth*.7,dark,x,.34,0,.025);
 }
 // Wheels: dark tyres with machined multi-spoke alloy faces.
 const wheels=[];
 for(const x of [-.75,.75])for(const z of [-depth*.34,depth*.34]){
  const wg=new THREE.Group();wg.position.set(x,.29,z);g.add(wg);
  const tire=new THREE.Mesh(new THREE.CylinderGeometry(.27,.27,.17,24),rubber);tire.rotation.z=Math.PI/2;tire.castShadow=true;wg.add(tire);
  const rim=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.18,24),chrome);rim.rotation.z=Math.PI/2;wg.add(rim);
  for(let spoke=0;spoke<5;spoke++){
   const a=spoke*Math.PI*2/5;
   const bar=rounded(wg,.035,.025,.29,chrome,0,0,0,.012);
   bar.rotation.x=a;
  }
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(.065,.065,.19,16),std(0x9eafb8,.12,1));hub.rotation.z=Math.PI/2;wg.add(hub);
  wheels.push(wg);
 }
 // Rear exhaust outlets and front/rear identity details.
 for(const x of [-.43,.43])cyl(g,.045,.1,chrome,x,.405,rear+.005);
 g.traverse(o=>{if(o.isMesh)o.userData.vehicle=id});
 return {group:g,wheels,tail:tailMat};
}
function clearScene(){scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else if(o.material)o.material.dispose()});scene.clear()}
function building(x,z,w,d,h,color,theme,style=0){
 const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
 const body=std(color,.78,.08);rounded(g,w,h,d,body,0,h/2,0,.14);
 const roof=std(theme.night?0x101b27:0x353e42,.6,.3);cube(g,w+.18,.2,d+.18,roof,0,h+.08,0);
 const floors=Math.max(2,Math.floor(h/1.8)),cols=Math.max(2,Math.floor(w/1.45));
 const glass=new THREE.MeshStandardMaterial({color:theme.glass,roughness:.2,metalness:.3,emissive:theme.night?theme.glass:0x000000,emissiveIntensity:theme.night?.18:0});
 for(let f=0;f<floors;f++)for(let i=0;i<cols;i++){
  const wx=-w/2+(i+.5)*w/cols;
  const win=rounded(g,w/cols*.57,.78,.045,glass,wx,1.05+f*1.75,d/2+.035,.035);
  if(style===1)win.rotation.y=0;
 }
 cube(g,w*.68,.32,.11,std(theme.night?0x1d3042:0x3d4546),0,1.08,d/2+.12);
 const sign=cube(g,w*.42,.09,.035,std(theme.night?0x29a6bc:0xd9b36e,.35,.25),0,1.1,d/2+.2);
 if(theme.night){sign.material.emissive.setHex(0x147e99);sign.material.emissiveIntensity=1.2}
 return g;
}
function tree(x,z,theme,variant=0){
 const trunk=std(0x604b38),leaf=std(theme.leaf,.9);
 cyl(scene,.13,1.45,trunk,x,.72,z);
 const crown=new THREE.Mesh(variant===1?new THREE.SphereGeometry(.9,12,10):new THREE.IcosahedronGeometry(1,1),leaf);
 crown.position.set(x,1.85,z);crown.scale.set(variant===1?.9:1.1,variant===1?1.25:1.05,variant===1?.9:1.05);crown.castShadow=true;scene.add(crown);
}
function buildEnvironment(themeIndex){
 clearScene();const t=themes[themeIndex];document.documentElement.style.setProperty('--district-accent','#'+t.accent.toString(16).padStart(6,'0'));scene.background=new THREE.Color(t.sky);scene.fog=new THREE.Fog(t.fog,30,75);
 scene.add(new THREE.HemisphereLight(t.night?0x8098c0:0xc9d9e4,t.ground,t.night?.55:.95));
 const sun=new THREE.DirectionalLight(t.sun,t.intensity*.72);sun.position.set(-13,28,15);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-22;sun.shadow.camera.right=22;sun.shadow.camera.top=22;sun.shadow.camera.bottom=-22;sun.shadow.bias=-.0003;scene.add(sun);
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(90,90),std(t.ground,1));ground.rotation.x=-Math.PI/2;ground.position.y=-.22;ground.receiveShadow=true;scene.add(ground);
 // A continuous city street ring surrounding the parking court
 const road=new THREE.Mesh(new THREE.PlaneGeometry(25,25),std(t.road,.94));road.rotation.x=-Math.PI/2;road.position.y=-.1;road.receiveShadow=true;scene.add(road);
 const lot=new THREE.Mesh(new THREE.PlaneGeometry(13.35,13.35),std(t.lot,.86));lot.rotation.x=-Math.PI/2;lot.position.y=-.025;lot.receiveShadow=true;scene.add(lot);
 // Concrete kerb around the parking court
 const curb=std(t.curb,.9);cube(scene,13.7,.18,.22,curb,0,.02,-6.83);cube(scene,13.7,.18,.22,curb,0,.02,6.83);cube(scene,.22,.18,13.7,curb,-6.83,.02,0);cube(scene,.22,.18,13.7,curb,6.83,.02,0);
 // Marked 6x6 bays: fine painted separators and stop lines
 const stripe=std(t.night?0x8395a5:0xe5e1d4,.8);
 for(let i=0;i<=N;i++){const p=-HALF+i*CELL;cube(scene,.035,.012,13.2,stripe,p,.012,0);cube(scene,13.2,.012,.035,stripe,0,.012,p)}
 // Four clearly marked exit roads and directional lane dashes
 const lane=std(t.night?0x8bb6c6:0xe5c979,.7);
 for(let i=0;i<5;i++){const p=-4.8+i*2.4;cube(scene,.09,.014,1.15,lane,p,.005,8.8);cube(scene,.09,.014,1.15,lane,p,.005,-8.8);cube(scene,1.15,.014,.09,lane,8.8,.005,p);cube(scene,1.15,.014,.09,lane,-8.8,.005,p)}
 // Visible dashed lane guides on the perimeter highway, giving the exits a clear road to join.
 const roadDash=std(t.night?0x9cb8d7:0xf2e7c7,.7);
 for(let i=-4;i<=4;i++){
  const p=i*2.15;
  for(const side of [-1,1]){
   cube(scene,.12,.018,.92,roadDash,p,.008,side*9.15);
   cube(scene,.92,.018,.12,roadDash,side*9.15,.008,p);
  }
 }
 // Crosswalks and road arrows at each side
 const cross=std(0xe8e8df,.8);
 for(let i=0;i<6;i++){const p=-2.7+i*1.08;cube(scene,.72,.018,.18,cross,p,.006,7.7);cube(scene,.72,.018,.18,cross,p,.006,-7.7);cube(scene,.18,.018,.72,cross,7.7,.006,p);cube(scene,.18,.018,.72,cross,-7.7,.006,p)}
 // Place-specific architecture: varied blocks on the far edges
 const b=t.build;
 if(themeIndex===0){building(-4.8,15,4.8,3.5,9,b[0],t);building(0,15.8,4.4,3.5,13,b[1],t);building(4.8,15,4.6,3.5,8,b[2],t,1)}
 else if(themeIndex===1){building(-4.6,15,4.5,3.8,5,b[0],t);building(0,15.8,4.2,3.8,7,b[1],t);building(4.7,15,4.5,3.8,5.5,b[2],t);const sea=new THREE.Mesh(new THREE.PlaneGeometry(30,8),std(0x3c9da9,.3,.2));sea.rotation.x=-Math.PI/2;sea.position.set(0, -.1,22);scene.add(sea)}
 else if(themeIndex===2){building(-4.8,15,5.5,4.4,6,b[0],t);building(0,15.7,4.5,4.5,7,b[1],t);building(4.8,15,5.5,4.4,6,b[2],t);for(let i=0;i<3;i++)cube(scene,1.7,1.6,.7,std([0x9b593a,0x53616b,0x9a794c][i]),-4+i*4,.8,12.5)}
 else if(themeIndex===3){building(-4.8,15,4.7,4.1,6,b[0],t);building(0,15.6,4.7,4.1,8,b[1],t);building(4.8,15,4.7,4.1,6,b[2],t);for(let x=-5;x<=5;x+=2.5)tree(x,-14,t,1)}
 else if(themeIndex===4){building(-4.8,15,5,4,11,b[0],t);building(0,15.8,4.6,4,15,b[1],t);building(4.8,15,5,4,10,b[2],t);for(const x of [-5,0,5]){const l=new THREE.PointLight(0x38b9ff,1.2,9);l.position.set(x,3,10);scene.add(l)}}
 else{building(-4.8,15,5,4,10,b[0],t);building(0,15.8,4.6,4,12,b[1],t);building(4.8,15,5,4,9,b[2],t);for(let x=-5;x<=5;x+=2.5)tree(x,-14,t)}
 // Every district gets its own large silhouette and ground-level landmark set, not merely a palette swap.
 if(themeIndex===0){
  // Midtown civic park, fountain and glass skyline.
  for(const x of [-10,10]){const lawn=new THREE.Mesh(new THREE.PlaneGeometry(5,9),std(0x398c60,1));lawn.rotation.x=-Math.PI/2;lawn.position.set(x, -.08,-17);scene.add(lawn)}
  const basin=new THREE.Mesh(new THREE.CylinderGeometry(2.1,2.3,.28,32),std(0x9aaeb1,.32,.3));basin.position.set(0,.12,-16);scene.add(basin);const water=new THREE.Mesh(new THREE.CylinderGeometry(1.65,1.65,.08,32),std(0x36b9d1,.18,.55));water.position.set(0,.29,-16);scene.add(water);cyl(scene,.2,2,std(0xb7d9dc),0,1.25,-16);
  for(const x of [-11,-7,7,11])building(x,-21,3,3,12+(Math.abs(x)%3)*2,b[(Math.abs(x)+1)%3],t);
 }else if(themeIndex===1){
  // A real waterfront promenade: turquoise bay, sandy beach, pier, palms and a little sailboat.
  const sand=new THREE.Mesh(new THREE.PlaneGeometry(34,9),std(0xe7c98e,.95));sand.rotation.x=-Math.PI/2;sand.position.set(0,-.075,20);scene.add(sand);
  const bay=new THREE.Mesh(new THREE.PlaneGeometry(36,16),new THREE.MeshStandardMaterial({color:0x16aabd,roughness:.2,metalness:.35,transparent:true,opacity:.94}));bay.rotation.x=-Math.PI/2;bay.position.set(0,-.04,31);scene.add(bay);
  for(const x of [-11,-8,8,11]){tree(x,18,t,1);cyl(scene,.12,5,std(0x775438),x,1.5,24)}
  const hull=rounded(scene,2.8,.65,1.1,std(0xf4f0df,.35,.25),-4,.42,28,.25);hull.rotation.y=.18;const mast=cube(scene,.09,3,.09,std(0x654d36),-4,2,28);const sail=new THREE.Mesh(new THREE.ConeGeometry(1.35,2.3,3),std(0xfff4d7));sail.position.set(-3.3,2.1,28);sail.rotation.z=.4;scene.add(sail);
  for(let x=-12;x<=12;x+=3){cube(scene,.18,.18,7,std(0x8b6849),x,.04,24)}
 }else if(themeIndex===2){
  // Freight terminal: warehouses, stacked shipping containers, gantry crane and twin chimneys.
  for(let i=0;i<4;i++){const col=[0xc65d3e,0x315e79,0xd39a45,0x477b72][i];const box=rounded(scene,3.1,1.5,1.8,std(col,.65,.18),-9+i*6,.8,-17,.12);for(let y=0;y<2;y++)cube(scene,3.05,.035,1.82,std(0x202d37),-9+i*6,.28+y*.72,-17)}
  for(const x of [-10,10]){cyl(scene,.72,8,std(0x59656a,.7,.25),x,4,-20);cyl(scene,.8,.25,std(0xb65e3c),x,8.1,-20);const smoke=new THREE.Mesh(new THREE.SphereGeometry(1.2,10,8),new THREE.MeshBasicMaterial({color:0x89959a,transparent:true,opacity:.2}));smoke.position.set(x,10,-20);scene.add(smoke)}
  cube(scene,.24,9,.24,std(0xe2a64f),-12,4.5,-14);cube(scene,12,.22,.22,std(0xe2a64f),-6,8.8,-14);cube(scene,.18,4,.18,std(0xe2a64f),-1,6.8,-14);
 }else if(themeIndex===3){
  // Heritage quarter: market stalls, striped awnings, an old clock tower and stone arch.
  for(const x of [-9,-5,5,9]){const stall=rounded(scene,3,1.8,2,std(0xd7a36d),x,.9,-17,.12);const awning=rounded(scene,3.3,.2,2.3,std(x<0?0xb94f3f:0x3d8a83),x,1.95,-17,.08);for(let k=0;k<5;k++)cube(scene,.04,.25,2.2,std(0xf1d5aa),x-1.3+k*.65,1.95,-17)}
  building(0,-20,3.5,3.5,15,0xc77b54,t);const clockFace=new THREE.Mesh(new THREE.CircleGeometry(.75,24),std(0xf4d7a1));clockFace.position.set(0,11.5,-18.15);scene.add(clockFace);
  for(const x of [-3.3,3.3])cube(scene,.5,5,.55,std(0x9e664b),x,2.5,-14);cube(scene,7,.55,.7,std(0x9e664b),0,5,-14);
 }else if(themeIndex===4){
  // Neon canyon: tall dark towers, animated-looking luminous signage and a glowing portal ring.
  for(const x of [-11,-7,7,11]){building(x,-19,3.2,3.3,17+(Math.abs(x)%2)*5,b[Math.abs(x)%3],t);for(let y=3;y<15;y+=3)cube(scene,.09,1.4,.08,std(t.accent,.2,.5),x-1.1,y,-17.28)}
  const ring=new THREE.Mesh(new THREE.TorusGeometry(2.1,.13,10,40),new THREE.MeshBasicMaterial({color:0xff39c8}));ring.position.set(0,3,-16);scene.add(ring);ring.rotation.x=.2;const holo=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.1,.05,32),new THREE.MeshBasicMaterial({color:0x23dfff,transparent:true,opacity:.45}));holo.position.set(0,.15,-16);scene.add(holo);
 }else{
  // Rain city: dark glass skyline, reflective puddles, storm cloud masses and street rain.
  for(const x of [-11,-7,7,11])building(x,-20,3.5,3.5,13+(Math.abs(x)%3)*2,b[Math.abs(x)%3],t);
  for(let i=0;i<14;i++){const puddle=new THREE.Mesh(new THREE.CircleGeometry(.45+(i%3)*.2,16),new THREE.MeshStandardMaterial({color:0x5cc4d1,roughness:.12,metalness:.65,transparent:true,opacity:.48}));puddle.rotation.x=-Math.PI/2;puddle.position.set(-11+(i%7)*3.6,.008, -8+Math.floor(i/7)*17);scene.add(puddle)}
  for(let i=0;i<5;i++){const cloud=new THREE.Mesh(new THREE.SphereGeometry(2.2,10,8),new THREE.MeshStandardMaterial({color:0x263b52,roughness:1}));cloud.scale.set(1.8,.45,1);cloud.position.set(-12+i*6,13+(i%2),-24);scene.add(cloud)}
 }
 // Sidewalk furniture, planting and lamp posts
 for(const x of [-5,0,5]){const planter=std(t.night?0x34464d:0x777d65);rounded(scene,1.35,.3,1.35,planter,x,.16,-10.6,.12);tree(x,-10.6,t,x===0?1:0)}
 for(const [x,z] of [[-8.7,8.6],[8.7,8.6],[-8.7,-8.6],[8.7,-8.6]]){
  cyl(scene,.075,3.5,std(0x303a40,.45,.6),x,1.75,z);
  const head=new THREE.MeshStandardMaterial({color:0xffe4ad,emissive:0xffc66e,emissiveIntensity:t.night?2.1:.3});
  rounded(scene,.65,.12,.22,head,x,3.5,z,.06);
  if(t.night){const light=new THREE.PointLight(0xffd69b,.85,8);light.position.set(x,3.2,z);scene.add(light)}
 }
 // District signature colour: luminous edge rails, decorative paving and landmark glow.
 const accent=std(t.accent,.32,.28);
 for(const side of [-1,1]){
  cube(scene, .12,.035,23,accent,side*12.15,.018,0);
  cube(scene,23,.035,.12,accent,0,.018,side*12.15);
 }
 for(let i=-2;i<=2;i++){
  const tile=new THREE.Mesh(new THREE.CircleGeometry(.17,16),new THREE.MeshBasicMaterial({color:t.accent}));
  tile.rotation.x=-Math.PI/2;tile.position.set(i*2.3,.025,10.15);scene.add(tile);
 }
 if(themeIndex===1){
  // Harbour-side palms and colourful promenade lights.
  for(const x of [-8,-4,4,8]){tree(x,19,t,1);const glow=new THREE.PointLight(0x00e5c4,1.5,10);glow.position.set(x,3,17);scene.add(glow)}
 }else if(themeIndex===3){
  // Warm market lanterns.
  for(const x of [-7,-3,3,7]){const lantern=new THREE.PointLight(0xff9b54,1.15,8);lantern.position.set(x,3,11);scene.add(lantern)}
 }else if(themeIndex===4||themeIndex===5){
  // Distinctive neon reflections along the outer street.
  for(const x of [-9,-3,3,9]){const glow=new THREE.PointLight(t.accent,1.6,9);glow.position.set(x,2.2,11.5);scene.add(glow)}
 }
 // Roadside benches and bollards make the space feel inhabited
 for(const x of [-5.5,5.5]){rounded(scene,1.6,.13,.45,std(0x624a37),x,.55,10.7,.05);for(const dx of [-.6,.6])cube(scene,.08,.5,.08,std(0x303b3d),x+dx,.28,10.7)}
 for(let i=-2;i<=2;i++){cyl(scene,.08,.7,std(0x303a3c),i*2.5,.35,7.15);cyl(scene,.085,.12,std(0xe1b95f),i*2.5,.68,7.15)}
 // Small contextual road details
 for(const z of [-11.9,11.9]){cube(scene,8,.22,.35,curb,0,.02,z)}
}
function cellList(orient,len,lane,start){return Array.from({length:len},(_,i)=>orient==='h'?[lane,start+i]:[start+i,lane])}
function pathList(car){const {orient,len,lane,start,dir}=car;if(orient==='h')return dir<0?Array.from({length:start},(_,i)=>[lane,i]):Array.from({length:N-start-len},(_,i)=>[lane,start+len+i]);return dir<0?Array.from({length:start},(_,i)=>[i,lane]):Array.from({length:N-start-len},(_,i)=>[start+len+i,lane])}
function candidateCars(){const out=[];for(const orient of ['h','v'])for(const len of [2,3])for(let lane=0;lane<N;lane++)for(let start=0;start<=N-len;start++)for(const dir of [-1,1])out.push({orient,len,lane,start,dir,cells:cellList(orient,len,lane,start)});return out}
const ALL_CANDIDATES=candidateCars();
const gridDaily = window.GGGDaily?.forGame('gridlock-city-escape', 'GRIDLOCK City Escape');
const dailyStage = gridDaily ? 6 + gridDaily.entry.seed % 10 : null;
let blockedDailyMoves = 0;
let gridShell;
function generatePuzzle(n){
 const random = gridDaily ? window.GGGDaily.random(gridDaily.entry.seed + n) : Math.random;
 const target=Math.min(14,8+Math.floor((n-1)/2));
 for(let attempt=0;attempt<100;attempt++){
  const occ=Array.from({length:N},()=>Array(N).fill(-1)),cars=[];
  for(let k=0;k<target;k++){
   const choices=[];
   for(const c of ALL_CANDIDATES){
    if(c.cells.some(([r,col])=>occ[r][col]!==-1))continue;
    const path=pathList(c);if(path.some(([r,col])=>occ[r][col]!==-1))continue;
    let score=0;
    for(const old of cars){const oldPath=pathList(old);if(oldPath.some(([r,col])=>c.cells.some(([cr,cc])=>cr===r&&cc===col)))score++}
    const longBonus=(c.len===3?Math.min(2,n/9):0);
    choices.push({...c,score:score+longBonus+random()*.25});
   }
   if(!choices.length)break;
   choices.sort((a,b)=>b.score-a.score);
   const pick=choices[Math.floor(random()*Math.min(3,choices.length))];
   const id=cars.length;pick.id=id;
   pick.cells.forEach(([r,col])=>occ[r][col]=id);cars.push(pick);
  }
  if(cars.length===target)return {cars,occupancy:occ};
 }
 // Conservative fallback still produces a guaranteed-solvable puzzle.
 const occ=Array.from({length:N},()=>Array(N).fill(-1)),cars=[];
 for(let lane=0;lane<N;lane++){if(cars.length>=target)break;const c={id:cars.length,orient:'h',len:2,lane,start:0,dir:-1};c.cells=cellList(c.orient,c.len,c.lane,c.start);c.cells.forEach(([r,col])=>occ[r][col]=c.id);cars.push(c)}
 return {cars,occupancy:occ};
}
function blocked(v){return pathList(v).some(([r,c])=>occupancy[r][c]!==-1&&occupancy[r][c]!==v.id)}
function worldPosition(c){if(c.orient==='h')return new THREE.Vector3((c.start+(c.len-1)/2-2.5)*CELL,.03,(c.lane-2.5)*CELL);return new THREE.Vector3((c.lane-2.5)*CELL,.03,(c.start+(c.len-1)/2-2.5)*CELL)}
function orientation(c){return c.orient==='h'?(c.dir>0?Math.PI/2:-Math.PI/2):(c.dir>0?0:Math.PI)}
function spawnLevel(n){
 vehicles.forEach(v=>scene.remove(v.group));vehicles=[];
 const puzzle=generatePuzzle(n);occupancy=puzzle.occupancy.map(r=>r.slice());
 puzzle.cars.forEach((c,i)=>{
  const model=makeCar(carColors[(i+n*2)%carColors.length],c.id,c.len);
  model.group.position.copy(worldPosition(c));model.group.rotation.y=orientation(c);
  scene.add(model.group);vehicles.push({...c,...model,exiting:false,decor:false});
 });
 $('#level').textContent=String(n).padStart(2,'0');$('#district').textContent=themes[Math.floor((n-1)/5)%themes.length].place;
 $('#left').textContent=vehicles.length;$('#moves').textContent='0';$('#escaped').textContent='0';
 const difficulty=$('#difficulty');if(difficulty)difficulty.textContent=vehicles.length+' CARS';$('#progress').style.width=((n-1)/29*100)+'%';
}
function say(s){toast.textContent=s;toast.classList.add('show');clearTimeout(say.t);say.t=setTimeout(()=>toast.classList.remove('show'),2100)}
function audio(){if(!audioCtx)audioCtx=new(window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==='suspended')audioCtx.resume();return audioCtx}
function noiseBuffer(c,duration){const b=c.createBuffer(1,Math.floor(c.sampleRate*duration),c.sampleRate),d=b.getChannelData(0);let last=0;for(let i=0;i<d.length;i++){const white=Math.random()*2-1;last=.985*last+.015*white;d[i]=last*3}return b}
function engineStart(){if(!sfxOn)return;const c=audio(),now=c.currentTime;
 const body=c.createOscillator(),harm=c.createOscillator(),filter=c.createBiquadFilter(),gain=c.createGain();
 body.type='triangle';harm.type='sine';body.frequency.setValueAtTime(54,now);body.frequency.exponentialRampToValueAtTime(92,now+.38);body.frequency.exponentialRampToValueAtTime(66,now+1.05);harm.frequency.setValueAtTime(108,now);harm.frequency.exponentialRampToValueAtTime(184,now+.38);harm.frequency.exponentialRampToValueAtTime(132,now+1.05);
 filter.type='lowpass';filter.frequency.setValueAtTime(260,now);filter.frequency.linearRampToValueAtTime(560,now+.35);filter.frequency.exponentialRampToValueAtTime(300,now+1.1);filter.Q.value=.55;
 gain.gain.setValueAtTime(.0001,now);gain.gain.linearRampToValueAtTime(.045,now+.1);gain.gain.exponentialRampToValueAtTime(.0001,now+1.15);
 body.connect(filter);harm.connect(filter);filter.connect(gain);gain.connect(c.destination);body.start(now);harm.start(now);body.stop(now+1.2);harm.stop(now+1.2)}
function driveSound(dir){if(!sfxOn)return;const c=audio(),now=c.currentTime;
 const motor=c.createOscillator(),harm=c.createOscillator(),filter=c.createBiquadFilter(),gain=c.createGain(),pan=c.createStereoPanner();
 motor.type='triangle';harm.type='sine';motor.frequency.setValueAtTime(68,now);motor.frequency.exponentialRampToValueAtTime(148,now+.9);motor.frequency.exponentialRampToValueAtTime(104,now+2.35);
 harm.frequency.setValueAtTime(136,now);harm.frequency.exponentialRampToValueAtTime(296,now+.9);harm.frequency.exponentialRampToValueAtTime(208,now+2.35);
 filter.type='lowpass';filter.frequency.setValueAtTime(360,now);filter.frequency.linearRampToValueAtTime(760,now+.9);filter.frequency.exponentialRampToValueAtTime(420,now+2.3);filter.Q.value=.6;
 gain.gain.setValueAtTime(.0001,now);gain.gain.linearRampToValueAtTime(.052,now+.24);gain.gain.setValueAtTime(.043,now+1.0);gain.gain.exponentialRampToValueAtTime(.0001,now+2.5);
 pan.pan.value=dir*.22;motor.connect(filter);harm.connect(filter);filter.connect(gain);gain.connect(pan);pan.connect(c.destination);motor.start(now);harm.start(now);motor.stop(now+2.55);harm.stop(now+2.55);
 const roll=c.createBufferSource();roll.buffer=noiseBuffer(c,2.1);const rf=c.createBiquadFilter(),rg=c.createGain();rf.type='bandpass';rf.frequency.value=720;rf.Q.value=.45;rg.gain.setValueAtTime(.0001,now);rg.gain.linearRampToValueAtTime(.009,now+.5);rg.gain.exponentialRampToValueAtTime(.0001,now+2.1);roll.connect(rf);rf.connect(rg);rg.connect(pan);roll.start(now)}
function hornSound(){if(!sfxOn)return;const c=audio(),now=c.currentTime,master=c.createGain();master.gain.setValueAtTime(.0001,now);master.gain.linearRampToValueAtTime(.16,now+.025);master.gain.setValueAtTime(.13,now+.24);master.gain.exponentialRampToValueAtTime(.0001,now+.52);master.connect(c.destination);for(const [freq,detune] of [[418,-5],[497,4]]){const o=c.createOscillator(),g=c.createGain(),filter=c.createBiquadFilter();o.type='square';o.frequency.value=freq;o.detune.value=detune;filter.type='lowpass';filter.frequency.value=1450;g.gain.value=.19;o.connect(filter);filter.connect(g);g.connect(master);o.start(now);o.stop(now+.54)}}
function blockedSound(){if(!sfxOn)return;const c=audio(),o=c.createOscillator(),g=c.createGain();o.type='triangle';o.frequency.setValueAtTime(155,c.currentTime);o.frequency.exponentialRampToValueAtTime(95,c.currentTime+.16);g.gain.setValueAtTime(.04,c.currentTime);g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+.2);o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+.22)}
function stopAmbience(){if(ambienceTimer){clearInterval(ambienceTimer);ambienceTimer=null}if(ambienceNode){try{ambienceNode.disconnect()}catch{}ambienceNode=null}}
function startAmbience(themeIndex){return}
function stopMusic(showNotice=false){musicOn=false;if(showNotice)say('No licensed soundtrack is installed yet; district ambience and SFX remain available')}
function collisionSound(){if(!sfxOn)return;const c=audio(),now=c.currentTime;
 const hit=c.createBufferSource();hit.buffer=noiseBuffer(c,.22);const low=c.createBiquadFilter(),hg=c.createGain();low.type='lowpass';low.frequency.setValueAtTime(180,now);low.frequency.exponentialRampToValueAtTime(65,now+.18);hg.gain.setValueAtTime(.0001,now);hg.gain.linearRampToValueAtTime(.12,now+.012);hg.gain.exponentialRampToValueAtTime(.0001,now+.2);hit.connect(low);low.connect(hg);hg.connect(c.destination);hit.start(now);
 const thump=c.createOscillator(),tg=c.createGain();thump.type='sine';thump.frequency.setValueAtTime(78,now);thump.frequency.exponentialRampToValueAtTime(38,now+.16);tg.gain.setValueAtTime(.09,now);tg.gain.exponentialRampToValueAtTime(.0001,now+.19);thump.connect(tg);tg.connect(c.destination);thump.start(now);thump.stop(now+.2)}
function firstBlocker(v){for(const [r,c] of pathList(v)){const id=occupancy[r][c];if(id!==-1&&id!==v.id)return vehicles.find(x=>x.id===id)}return null}
function bumpIntoBlocker(v,blocker){
 // Reject blocked moves before animation. The vehicle stays exactly in its
 // original grid cell; invalid moves must never cause visual car clipping.
 if(v.moving||v.exiting)return;
 hornSound();blockedSound();vibrate(24);
 say('NO PATH — vehicle '+(blocker.id+1)+' is blocking this lane. Move it first.');
}
let exitSequence=0;
function queueExit(v){
 if(v.moving||v.exiting)return;
 v.moving=true;v.exiting=true;v.exitOrder=exitSequence++;v.queued=false;
 moves++;escaped++;$('#moves').textContent=moves;$('#escaped').textContent=escaped;
 $('#left').textContent=vehicles.filter(x=>!x.exiting).length;
 // Free the parking cells immediately. Every selected car gets its own live road-motion
 // controller; traffic conflicts are handled by yielding, not by a global exit queue.
 v.cells.forEach(([r,c])=>{if(occupancy[r][c]===v.id)occupancy[r][c]=-1});
 animateExit(v);
}
function exitBoxesOverlap(aPos,aYaw,aLen,bPos,bYaw,bLen){
 // Separating-axis test for the actual rotated car footprints. A small
 // clearance margin prevents bodywork from touching even at frame boundaries.
 const halfA=[.63+.16,aLen*CELL*.36+.16],halfB=[.63+.16,bLen*CELL*.36+.16];
 const axes=[new THREE.Vector2(Math.sin(aYaw),Math.cos(aYaw)),new THREE.Vector2(Math.cos(aYaw),-Math.sin(aYaw)),new THREE.Vector2(Math.sin(bYaw),Math.cos(bYaw)),new THREE.Vector2(Math.cos(bYaw),-Math.sin(bYaw))];
 const delta=new THREE.Vector2(aPos.x-bPos.x,aPos.z-bPos.z);
 const axA=axes[0],sideA=axes[1],axB=axes[2],sideB=axes[3];
 const basis=[[axA,halfA[1],halfA[0]],[sideA,halfA[0],halfA[1]],[axB,halfB[1],halfB[0]],[sideB,halfB[0],halfB[1]]];
 for(const [axis,unusedA,unusedB] of basis){
  const ra=halfA[1]*Math.abs(axis.dot(axA))+halfA[0]*Math.abs(axis.dot(sideA));
  const rb=halfB[1]*Math.abs(axis.dot(axB))+halfB[0]*Math.abs(axis.dot(sideB));
  if(Math.abs(delta.dot(axis))>=ra+rb)return false;
 }
 return true;
}
function animateExit(v){
 activeAnimations++;engineStart();
 const dir=v.dir,dx=v.orient==='h'?dir:0,dz=v.orient==='v'?dir:0;
 const start=v.group.position.clone(),axis=v.orient==='h'?'x':'z',edge=(dir>0?3:-3)*CELL,coord=axis==='x'?start.x:start.z;
 const straight=Math.max(0,Math.abs(edge-coord)+ROAD_EXTRA);let lastFrame=performance.now(),elapsedClock=0;
 const sideStart=new THREE.Vector3(start.x+dx*straight,.03,start.z+dz*straight);
 const turnRadius=1.9;
 let control,end,tangent;
 if(v.orient==='h'&&dir>0){control=new THREE.Vector3(11.6,.03,sideStart.z);end=new THREE.Vector3(11.6,.03,sideStart.z+turnRadius);tangent=new THREE.Vector3(0,0,1)}
 else if(v.orient==='h'&&dir<0){control=new THREE.Vector3(-11.6,.03,sideStart.z);end=new THREE.Vector3(-11.6,.03,sideStart.z-turnRadius);tangent=new THREE.Vector3(0,0,-1)}
 else if(v.orient==='v'&&dir>0){control=new THREE.Vector3(sideStart.x,.03,11.6);end=new THREE.Vector3(sideStart.x-turnRadius,.03,11.6);tangent=new THREE.Vector3(-1,0,0)}
 else{control=new THREE.Vector3(sideStart.x,.03,-11.6);end=new THREE.Vector3(sideStart.x+turnRadius,.03,-11.6);tangent=new THREE.Vector3(1,0,0)}
 // The exit road is just beyond the board. A short run-out is enough;
 // the previous 30-unit cruise kept the level in a needless idle tail.
 const straightDuration=Math.max(.48,straight*.075),turnDuration=.78,cruise=8,cruiseDuration=cruise/4.2,total=straightDuration+turnDuration+cruiseDuration;
 driveSound(dx||dz);v.tail.emissiveIntensity=1.5;
 let horned=false,yielded=false,pausedAt=null,pausedMs=0;
 const routeAt=elapsed=>{
  if(elapsed<straightDuration){const t=Math.max(0,Math.min(1,elapsed/straightDuration)),ease=t*t*(3-2*t);return {pos:start.clone().add(new THREE.Vector3(dx,0,dz).multiplyScalar(straight*ease)),tx:dx,tz:dz}}
  if(elapsed<straightDuration+turnDuration){const t=Math.max(0,Math.min(1,(elapsed-straightDuration)/turnDuration)),u=1-t,pos=sideStart.clone().multiplyScalar(u*u).add(control.clone().multiplyScalar(2*u*t)).add(end.clone().multiplyScalar(t*t)),deriv=control.clone().sub(sideStart).multiplyScalar(2*u).add(end.clone().sub(control).multiplyScalar(2*t));return {pos,tx:deriv.x,tz:deriv.z}}
  const t=Math.max(0,Math.min(1,(elapsed-straightDuration-turnDuration)/cruiseDuration));return {pos:end.clone().add(tangent.clone().multiplyScalar(cruise*t)),tx:tangent.x,tz:tangent.z}
 };
 const animate=now=>{
  if(v.exiting!==true)return;
  if(gamePaused){lastFrame=now;requestAnimationFrame(animate);return}
  elapsedClock+=(now-lastFrame)/1000;lastFrame=now;
  // Keep route time frozen while this car yields. A leader is any earlier
  // exiting car still on the road; the follower never waits for it to leave
  // the entire scene, only until a safe following gap opens.
  let elapsed=elapsedClock-pausedMs/1000;
  if(pausedAt!==null)elapsed-=(now-pausedAt)/1000;
  let desired=routeAt(elapsed);
  const leaders=vehicles.filter(o=>o!==v&&o.exiting&&o.exitOrder<v.exitOrder&&o.group.parent===scene);
  let blockedBy=null;
  for(const lead of leaders){
   const yaw=Math.atan2(desired.tx,desired.tz);
   const distance=desired.pos.distanceTo(lead.group.position);
   const sameFlow=Math.cos(yaw-lead.group.rotation.y)>.72;
   const followingGap=(v.len+lead.len)*CELL*.36+.72;
   if(exitBoxesOverlap(desired.pos,yaw,v.len,lead.group.position,lead.group.rotation.y,lead.len)||(sameFlow&&distance<followingGap)){blockedBy=lead;break}
  }
  if(pausedAt===null&&blockedBy){
   pausedAt=now;
   if(!horned){hornSound();horned=true;say('HORN — vehicle yielding for 2 seconds');}
  }
  if(pausedAt!==null){
   const waited=now-pausedAt;
   // Give the leading vehicle a full two seconds. If it still occupies the
   // safety gap, remain stopped (without restarting the timer) until clear.
   if(waited<2000){requestAnimationFrame(animate);return}
   yielded=true;
   if(blockedBy){requestAnimationFrame(animate);return}
   pausedMs+=waited;pausedAt=null;
   elapsed=elapsedClock-pausedMs/1000;
   desired=routeAt(elapsed);
  }
  v.group.position.copy(desired.pos);v.group.rotation.y=Math.atan2(desired.tx,desired.tz);
  const speed=Math.hypot(desired.tx,desired.tz);v.wheels.forEach(w=>w.rotation.x-=speed*.16);
  if(elapsed<total)requestAnimationFrame(animate);
  else{
   scene.remove(v.group);v.moving=false;activeAnimations=Math.max(0,activeAnimations-1);
   $('#left').textContent=vehicles.filter(x=>!x.exiting).length;
   // Finish immediately after the last vehicle's short run-out completes.
   if(escaped===vehicles.length&&activeAnimations===0)winLevel();
  }
 };requestAnimationFrame(animate)
}
function winLevel(){
 if(sfxOn){const c=audio();[523.25,659.25,783.99].forEach((f,i)=>{const o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,c.currentTime+i*.14);g.gain.linearRampToValueAtTime(.045,c.currentTime+i*.14+.03);g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+i*.14+.42);o.connect(g);g.connect(c.destination);o.start(c.currentTime+i*.14);o.stop(c.currentTime+i*.14+.45)});}
 $('#winTitle').textContent='DISTRICT CLEARED';$('#winText').textContent='You freed '+vehicles.length+' vehicles in '+moves+' moves.';$('#win').classList.remove('hide');
 gridShell?.update();
 if(gridDaily){gridDaily.finish(Math.max(0,100-blockedDailyMoves*10),vehicles.length+' vehicles freed · '+blockedDailyMoves+' blocked attempts');return;}
 window.GGGProgress?.reportWeekly('gridlock-city-escape', 'stage', level, $('#win .panel'));
 gridBoard?.finish(level, $('#win .panel'));
 localStorage.gridlockProgress=Math.max(+localStorage.gridlockProgress||1,level+1);let cleared=[];try{cleared=JSON.parse(localStorage.gridlockClearedStages||'[]')}catch{}if(!cleared.includes(level))cleared.push(level);localStorage.gridlockClearedStages=JSON.stringify(cleared);localStorage.gridlockCompleted=cleared.length;localStorage.gridlockBestStage=Math.max(+localStorage.gridlockBestStage||1,Math.min(30,level+1));localStorage.gridlockTotalMoves=(+localStorage.gridlockTotalMoves||0)+moves;updateMenuStats();
}
function load(n){if(!gridDaily)gridBoard?.start();if(gridDaily){gridDaily.start();n=dailyStage;blockedDailyMoves=0;}gamePaused=false;$('#pauseModal').classList.add('hide');$('#restartConfirm').classList.add('hide');$('#win').classList.add('hide');level=n;moves=0;escaped=0;activeAnimations=0;exitQueue=[];roadTrafficBusy=false;$('#home').classList.add('hide');const themeIndex=Math.floor((n-1)/5)%themes.length;buildEnvironment(themeIndex);spawnLevel(n);stopMusic();startAmbience(themeIndex);refreshSoundUI();gridShell?.update('start');}
function resize(){
 const aspect=innerWidth/innerHeight,base=N*CELL+1.45,viewW=base*Math.max(1,aspect),viewH=viewW/aspect;
 camera.left=-viewW/2;camera.right=viewW/2;camera.top=viewH/2;camera.bottom=-viewH/2;camera.updateProjectionMatrix();
 renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.15));
}
function pick(e){
 const r=renderer.domElement.getBoundingClientRect();mouse.x=(e.clientX-r.left)/r.width*2-1;mouse.y=-(e.clientY-r.top)/r.height*2+1;raycaster.setFromCamera(mouse,camera);
 const hits=raycaster.intersectObjects(vehicles.filter(v=>!v.exiting).map(v=>v.group),true);let id=null;
 for(const hit of hits){let o=hit.object;while(o&&o.userData.vehicle===undefined)o=o.parent;if(o&&o.userData.vehicle!==undefined){id=o.userData.vehicle;break}}
 if(gamePaused||id===null)return;const v=vehicles.find(x=>x.id===id);if(!v||v.exiting||v.moving)return;
 const blocker=firstBlocker(v);
 if(blocker){if(gridDaily)blockedDailyMoves++;vibrate(18);if(v.jammed){hornSound();blockedSound();say('STILL BLOCKED — remove vehicle '+(blocker.id+1)+' first');return}bumpIntoBlocker(v,blocker);return}
 queueExit(v);
}
function makeLevelPicker(){
 const g=$('#levelGrid');g.innerHTML='';
 for(let i=1;i<=30;i++){const b=document.createElement('button');b.textContent=String(i).padStart(2,'0');b.disabled=i>(+localStorage.gridlockProgress||1);b.onclick=()=>{load(i);$('#levels').classList.add('hide')};g.append(b)}
 $('#levels').classList.remove('hide');
}
function loop(){requestAnimationFrame(loop);renderer.render(scene,camera)}
function openPause(){if(gamePaused)return;gamePaused=true;$('#pauseModal').classList.remove('hide');vibrate(18);gridShell?.update('pause')}
function closePause(){if(!gamePaused)return;gamePaused=false;$('#pauseModal').classList.add('hide');vibrate(10);gridShell?.update('resume')}
function showRestartConfirm(){restartFromPause=gamePaused;gamePaused=true;$('#pauseModal').classList.add('hide');$('#restartConfirm').classList.remove('hide')}
function showAchievements(){const list=achievementList();$('#achievementList').innerHTML=list.map(a=>'<div class="achievement '+(a.ok?'unlocked':'locked')+'"><b>'+(a.ok?'✓ ':'◇ ')+a.name+'</b><small>'+a.desc+'</small></div>').join('');$('#achievementsModal').classList.remove('hide')}
$('#continue').onclick=()=>load(Math.min(30,+localStorage.gridlockProgress||1));
$('#pauseBtn').onclick=openPause;$('#resumeBtn').onclick=closePause;$('#pauseRestart').onclick=showRestartConfirm;$('#pauseSettings').onclick=()=>{settingsReturnToPause=true;$('#pauseModal').classList.add('hide');gamePaused=true;$('#settingsModal').classList.remove('hide')};$('#pauseMenu').onclick=()=>{gamePaused=true;$('#pauseModal').classList.add('hide');stopAmbience();$('#home').classList.remove('hide')};
$('#settingsBtn').onclick=()=>{settingsReturnToPause=true;gamePaused=true;$('#pauseModal').classList.add('hide');$('#settingsModal').classList.remove('hide');refreshSoundUI()};$('#settingsBtnMenu').onclick=()=>{settingsReturnToPause=false;$('#settingsModal').classList.remove('hide');refreshSoundUI()};$('#closeSettings').onclick=()=>{$('#settingsModal').classList.add('hide');if(settingsReturnToPause){$('#pauseModal').classList.remove('hide');settingsReturnToPause=false}};
$('#settingSfx').onchange=e=>{sfxOn=e.target.checked;saveSettings();if(sfxOn){audio();startAmbience(Math.floor((level-1)/5)%themes.length)}else stopAmbience();refreshSoundUI()};$('#settingHaptics').onchange=e=>{hapticsOn=e.target.checked;saveSettings();vibrate(18)};
$('#ambienceVolume').oninput=e=>{ambienceVolume=+e.target.value;if(ambienceNode)ambienceNode.gain.value=.17*ambienceVolume;saveSettings()};$('#qualitySelect').onchange=e=>setQuality(e.target.value);
$('#resetProgress').onclick=()=>$('#resetConfirm').classList.remove('hide');$('#cancelReset').onclick=()=>$('#resetConfirm').classList.add('hide');$('#confirmReset').onclick=()=>{['gridlockProgress','gridlockCompleted','gridlockBestStage','gridlockTotalMoves','gridlockClearedStages'].forEach(k=>localStorage.removeItem(k));$('#resetConfirm').classList.add('hide');updateMenuStats();say('Progress reset')};
$('#achievementsBtn').onclick=showAchievements;$('#closeAchievements').onclick=()=>$('#achievementsModal').classList.add('hide');$('#confirmRestart').onclick=()=>{const n=level;$('#restartConfirm').classList.add('hide');load(n)};$('#cancelRestart').onclick=()=>{$('#restartConfirm').classList.add('hide');gamePaused=restartFromPause;if(restartFromPause)$('#pauseModal').classList.remove('hide');restartFromPause=false};
$('#next').onclick=()=>load(level===30?1:level+1);
if(gridDaily){$('#next').textContent='PRACTICE AGAIN';$('#levelsBtn').hidden=true;}
$('#levelsBtn').onclick=makeLevelPicker;
$('#closeLevels').onclick=()=>$('#levels').classList.add('hide');
$('#sound').onclick=()=>{sfxOn=!sfxOn;gridShell?.setting('muted',!sfxOn);saveSettings();if(sfxOn){audio();startAmbience(Math.floor((level-1)/5)%themes.length)}else stopAmbience();refreshSoundUI()};

$('#homeBtn').onclick=()=>{gamePaused=true;$('#home').classList.remove('hide');stopAmbience()};$('#restart').onclick=showRestartConfirm;
$('#how').onclick=()=>$('#howModal').classList.remove('hide');
$('#about').onclick=()=>$('#aboutModal').classList.remove('hide');
$('#closeAbout').onclick=()=>$('#aboutModal').classList.add('hide');
$('#closeHow').onclick=()=>$('#howModal').classList.add('hide');
$('#closeWin').onclick=()=>$('#win').classList.add('hide');
addEventListener('resize',resize);document.addEventListener('visibilitychange',()=>{if(document.hidden&&$('#home').classList.contains('hide')&&!gamePaused)openPause()});
scene=new THREE.Scene();camera=new THREE.OrthographicCamera(-7,7,15,-15,.1,120);camera.position.set(0,30,18);camera.lookAt(0,0,0);
renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'});renderer.shadowMap.enabled=false;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.88;root.appendChild(renderer.domElement);
  // A real studio reflection environment is essential: metalness without an environment has almost nothing to reflect.
  const pmrem=new THREE.PMREMGenerator(renderer);environmentTarget=pmrem.fromScene(new RoomEnvironment(),0.04);scene.environment=environmentTarget.texture;scene.environmentIntensity=1.65;pmrem.dispose();
clock=new THREE.Clock();raycaster=new THREE.Raycaster();mouse=new THREE.Vector2();resize();
buildEnvironment(0);spawnLevel(1);renderer.domElement.addEventListener('pointerdown',pick,{passive:true});$('#home').classList.remove('hide');setQuality(quality);refreshSoundUI();updateMenuStats();loop();
setTimeout(()=>$('#splash')?.classList.add('splash-out'),2000);setTimeout(()=>$('#splash')?.remove(),2500);
gridShell = window.GGGShellAdapter?.connect('gridlock-city-escape', {
 hint: 'Tap cars with a clear path to the road.',
 state: () => !$('#home').classList.contains('hide') || !$('#win').classList.contains('hide') ? 'start' : gamePaused ? 'paused' : 'playing',
 pause: openPause, resume: closePause, restart: () => load(level),
 getScore: () => moves, isMuted: () => !sfxOn,
 mute(muted) { sfxOn = !muted; if (muted) stopAmbience(); refreshSoundUI(); }
});
if (window.parent !== window && location.protocol !== 'file:') {
 window.parent.postMessage({ type: 'givegigsgames:game-ready' }, location.origin);
}
