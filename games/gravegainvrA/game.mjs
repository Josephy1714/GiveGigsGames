import { Engine, Scene, FreeCamera, HemisphericLight, PointLight, TransformNode, Vector3, Color3, Color4, StandardMaterial, MeshBuilder, DynamicTexture, Ray, WebXRDefaultExperience, WebXRState } from "./vendor/engine.mjs";
import { shieldContact, reflectShot, sphereEntryFraction } from "./combat.mjs";
import { modifiers, runRules } from "./modifiers.mjs";
import { GUNS, SHIELDS, WEAPONS, HANDS, defaultLoadout, isGun, isShield, sanitizeLoadout } from "./arsenal.mjs";
import { beat, scheduleBeat } from "./soundtrack.mjs";

const element = id => document.getElementById(id);
const canvas = element("view");
const menu = element("menu");
const vrButton = element("vr");
const desktopButton = element("desktop");
const status = element("xr-status");
const hud = element("hud");
const cursor = element("reticle");
const touchControls = element("touch-controls");
const touchShield = element("touch-shield");
const shieldPointers = new Set();
let touchMode = window.matchMedia("(any-pointer: coarse)").matches;
let aimTouch;
let touchFirePointer;
let touchFireTimer;
let mouseGuard = false, keyboardGuard = false;
const stationaryOption = element("stationary");
const musicOption = element("music-enabled");
const timingOffset = element("timing-offset");
const practiceOption = element("practice-mode");
const chamberSelect = element("chamber-select");
const resumeCheckpoint = element("resume-checkpoint");
const checkpointKey = "gravegain-vra-checkpoint-v1";
const historyKey = "gravegain-vra-run-history-v1";
const historyLimit = 8;
const preferenceKey = "gravegain-vra-preferences";
const damage = element("damage");
const vignette = element("vignette");
const perf = element("perf");
const showPerf = (() => { try { return new URLSearchParams(location.search).has("stats"); } catch { return false; } })();
if (showPerf) perf.hidden = false;
// Desktop snap-turn yaw (XR orientation stays physical-head by design).
let deskYaw = 0;
const reducedMotion = (() => { try { return !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches; } catch { return false; } })();
if (reducedMotion) stationaryOption.checked = true;
const v = (x, y, z) => new Vector3(x, y, z);
const wardenLife = 11;
const practiceGoal = 3;
let practicing = false, practiceDeflects = 0, practiceSpawnAt = 0, practiceCue = false;
let rehearsing = false;
const rooms = [
  { name: "The Cinder Gate", track:0, color:"#ff894b", fog:"#140907", density:.052, cues:[[1,-2],[3,1.9],[5,0],[7,-3,1],[9,2.7,1],[11,-1],[13,1,1],[15,0,1]] },
  { name: "The Tithe Vault", track:1, color:"#e0a458", fog:"#100b05", density:.046, cues:[[1,2.6,1],[2,-2.6,1],[4,0,1],[5,3],[6,-3],[8,-1.5,1],[9,1.5,1],[12,0,2]] },
  { name: "The Ossuary Crossing", track:3, color:"#98dfbd", fog:"#061812", density:.053, cues:[[1,-2.8,1],[3,2.8,1],[5,0,2],[7,-1.3],[7,1.3],[9,3,1],[11,-3,1],[13,0,2],[16,-1.9,1],[16,1.9,1]] },
  { name: "The Ashen Choir", track:4, color:"#d39cff", fog:"#140b1f", density:.051, cues:[[1,-2.8,2],[2,2.8,2],[4,0,1],[6,-1.85,1],[7,1.85,1],[9,0,2],[11,-3,1],[11,3,1],[13,-1.7,2],[14,1.7,2],[18,0,1]] },
  { name: "The Warden Below", track:2, color:"#ff5072", fog:"#150509", density:.06, cues:[[1,-2.5,1],[2,2.5,1],[5,0,3],[8,-3,1],[10,3,1],[13,-1,2],[15,1,2]] }
];

let engine;
try { engine = new Engine(canvas, true, { stencil: false, antialias: true, adaptToDeviceRatio: false }); }
catch (error) {
  status.textContent = "WebGL could not start on this device.";
  desktopButton.disabled = true;
  throw error;
}
const scene = new Scene(engine);
scene.clearColor = new Color4(.026,.022,.044,1);
scene.fogMode = Scene.FOGMODE_EXP2;
scene.fogColor = new Color3(.051,.037,.072);
scene.fogDensity = .052;
const camera = new FreeCamera("desktop", v(0,1.65,0), scene);
camera.setTarget(v(0,1.65,12));
camera.minZ = .06;
camera.maxZ = 70;
const fill = new HemisphericLight("violet ambient", v(0,1,0), scene);
fill.diffuse = new Color3(.65,.68,.98);
fill.intensity = .82;
const key = new PointLight("crypt fire", v(0,4,10), scene);
key.diffuse = Color3.FromHexString(rooms[0].color);
key.intensity = 1.9;
key.range = 26;
// Second dim static fill so the corridor keeps depth when the key recolors.
// No shadowmaps anywhere: both lights stay cheap for 72fps stereo.
const emberFill = new PointLight("crypt fill", v(0,2.2,40), scene);
emberFill.diffuse = Color3.FromHexString("#7a5a44");
emberFill.intensity = .5;
emberFill.range = 20;
// Muzzle-flash kick and shield-sigil ripple decay back to zero each frame.
let flashKick = 0, sigilPulse = 0;

function material(name, hex, emission = 0) {
  const result = new StandardMaterial(name, scene);
  result.diffuseColor = Color3.FromHexString(hex);
  result.emissiveColor = result.diffuseColor.scale(emission);
  result.specularColor = new Color3(.25,.22,.31);
  return result;
}
const stone = material("basalt", "#242131");
const trim = material("bronze", "#845b42");
const iron = material("blue steel", "#39465e");
const armor = material("bone armor", "#b58d72");
const shieldGlass = material("shield glass", "#489da2", .35);
shieldGlass.alpha = .34;
const ember = material("ember", "#ff8050", .95);
const teal = material("shield runes", "#62f6ef", .85);
const red = material("enemy fire", "#ff3644", 1);
const gold = material("pistol fire", "#ffe09c", 1);

function part(kind, name, options, mat, position, parent = null) {
  const mesh = MeshBuilder[kind](name, options, scene);
  mesh.material = mat;
  mesh.parent = parent;
  mesh.position.copyFrom(position);
  mesh.isPickable = false;
  return mesh;
}
const box = (name, w, h, d, mat, p, parent) => part("CreateBox", name, { width:w, height:h, depth:d }, mat, p, parent);
const sphere = (name, diameter, mat, p, parent) => part("CreateSphere", name, { diameter, segments:8 }, mat, p, parent);
// Static crypt pieces never deform: skip per-frame bounding recompute. Moving
// architecture children keep live matrices (parent scrolls) but skip sync cost.
function markStatic(mesh, freezeMatrix = false) {
  mesh.doNotSynchronizeBoundingInfo = true;
  if (freezeMatrix) mesh.freezeWorldMatrix();
  return mesh;
}

markStatic(box("crypt floor", 18,.3,58,stone,v(0,-.16,21)), true);
markStatic(box("crypt ceiling", 18,.35,58,stone,v(0,7,21)), true);
const architecture = new TransformNode("passing architecture", scene);
for (const side of [-1,1]) {
  markStatic(box("crypt outer wall", .4,7,58,stone,v(side*9,3.5,21)), true);
  for (let z = -3; z < 67; z += 5) {
    markStatic(box("buttress", .85,7,.85,iron,v(side*7.6,3.5,z),architecture));
    markStatic(box("column capital", 1.4,.35,1.4,trim,v(side*7.6,5.7,z),architecture));
    markStatic(box("sconce", .38,.22,.6,trim,v(side*6.9,2.65,z),architecture));
    markStatic(sphere("crypt flame", .22,ember,v(side*6.9,2.89,z),architecture));
    markStatic(box("inlaid floor strip", .065,.022,3.8,ember,v(side*5.1,.01,z),architecture));
  }
}
for (let z = -4; z < 68; z += 4) markStatic(box("floor seam", 10,.018,.035,trim,v(0,.008,z),architecture));
// Vault bands ride the existing buttress rhythm (every other bay): crypt
// silhouette from instanced-scale boxes, all reusing trim/ember materials.
for (let z = -3; z < 67; z += 10) {
  markStatic(box("vault band", 15.6,.3,.55,trim,v(0,6.25,z),architecture));
  for (const side of [-1,1]) {
    const rib = markStatic(box("arch rib", .34,3.4,.5,trim,v(side*6.9,4.6,z),architecture));
    rib.rotation.z = side*.5;
  }
}
// Glowing far portal door + floor medallion: destination + center focus.
markStatic(box("far wall", 18,7,.5,stone,v(0,3.5,48)), true);
markStatic(box("crypt door", 2.6,4.4,.2,trim,v(0,2.2,47.6)), true);
markStatic(box("door seam", .18,4,.06,ember,v(0,2.2,47.45)), true);
for (let i = -2; i <= 2; i++) markStatic(box("altar fin", .25,3.8,.4,trim,v(i*.9,2,46)), true);
const medallion = part("CreateTorus","floor medallion",{diameter:3.4,thickness:.05,tessellation:32},trim,v(0,.02,12),architecture);
markStatic(medallion);
const medallionCore = part("CreateDisc","medallion core",{radius:.55,tessellation:24},ember,v(0,.02,12),architecture);
medallionCore.rotation.x = Math.PI/2;
markStatic(medallionCore);

const chamberLandmarks = rooms.map(({ name })=>new TransformNode(name+" landmark",scene));
const [cinderGate,titheVault,ossuaryCrossing,ashenChoir,wardenCourt] = chamberLandmarks;
const blueOre = material("vault azurite","#79b9da",.65);
const wardenSigil = material("warden sigil","#f75f9a",.75);
for (const side of [-1,1]) {
  const x = side*5.7;
  box("furnace casing",1.15,2.8,1.4,iron,v(x,1.4,17),cinderGate);
  for (let row=0;row<3;row++) {
    box("furnace grate",.78,.115,.1,ember,v(x,.96+row*.48,16.25),cinderGate);
  }
  box("vault pedestal",1.6,.38,1.45,trim,v(x,.19,17),titheVault);
  const crystal = box("vault crystal",.66,1.18,.66,blueOre,v(x,1.55,17),titheVault);
  crystal.rotation.set(.45,.32,side*.4);
  box("ossuary column",.75,4.3,.9,stone,v(x,2.15,18),ossuaryCrossing);
  for (let shelf=0;shelf<3;shelf++) {
    box("ossuary niche",.96,.15,.55,trim,v(x,.85+shelf*.94,17.5),ossuaryCrossing);
    sphere("ossuary lamp",.32,teal,v(x,1.08+shelf*.94,17.34),ossuaryCrossing);
  }
  for (let pipe=0;pipe<4;pipe++) {
    const height = 1.7+pipe*.48;
    const offset = x+side*(pipe-1.5)*.36;
    part("CreateCylinder","choir pipe",{height,diameter:.28,tessellation:10},iron,v(offset,height/2,17),ashenChoir);
    sphere("choir ember",.15,wardenSigil,v(offset,height+.1,17),ashenChoir);
  }
  box("court obelisk",.81,3.55,.85,iron,v(x,1.77,18),wardenCourt);
  box("court light",.18,2.6,.1,wardenSigil,v(x,1.94,17.53),wardenCourt);
}
box("gate lintel",7.4,.38,.65,trim,v(0,4.7,20),cinderGate);
box("gate furnace slit",4.2,.07,.1,ember,v(0,4.68,19.62),cinderGate);
for (const [root,name,ink,size] of [
  [titheVault,"vault seal",blueOre,1.8],
  [wardenCourt,"court halo",wardenSigil,2.75]
]) {
  const ring = part("CreateTorus",name,{diameter:size,thickness:.065,tessellation:32},ink,v(0,4.65,20),root);
  ring.rotation.x = Math.PI/2;
  const emblem = box(name+" diamond",size*.35,size*.35,.15,ink,v(0,4.65,19.92),root);
  emblem.rotation.z = Math.PI/4;
}
for (const [index, landmark] of chamberLandmarks.entries()) {
  for (const mesh of landmark.getChildMeshes()) markStatic(mesh,true);
  landmark.setEnabled(index===0);
}

function buildPistol(name) {
  const node = new TransformNode(name, scene);
  box("receiver", .095,.12,.3,iron,v(0,0,.08),node);
  box("slide", .098,.045,.37,trim,v(0,.07,.11),node);
  box("grip", .082,.17,.12,iron,v(0,-.1,-.025),node).rotation.x = -.22;
  box("front sight", .025,.024,.025,teal,v(0,.102,.27),node);
  node.setEnabled(false);
  return node;
}
function buildRevolver(name) {
  const node = new TransformNode(name, scene);
  box("revolver barrel", .08,.09,.48,iron,v(0,.01,.17),node);
  box("revolver top strap", .07,.03,.42,trim,v(0,.065,.15),node);
  box("revolver cylinder", .11,.11,.14,trim,v(0,-.01,.1),node);
  box("revolver grip", .085,.18,.12,iron,v(0,-.11,-.03),node).rotation.x = -.3;
  box("revolver sight", .025,.024,.025,teal,v(0,.085,.4),node);
  node.setEnabled(false);
  return node;
}
function buildShield(name, w, h) {
  const node = new TransformNode(name, scene);
  part("CreateDisc","shield face",{radius:1,tessellation:24,sideOrientation:2},shieldGlass,v(0,0,0),node).scaling.set(w,h,1);
  const edge = part("CreateTorus","shield rim",{diameter:1,thickness:.036,tessellation:32},trim,v(0,0,.011),node);
  edge.rotation.x = Math.PI/2;
  edge.scaling.set(w*2,1,h*2);
  const sigil = part("CreateTorus","shield sigil",{diameter:.53,thickness:.018,tessellation:24},teal,v(0,0,.024),node);
  sigil.rotation.x = Math.PI/2;
  const boss = sphere("shield boss", .12,teal,v(0,0,.04),node);
  const base = (w+h)/.92;
  sigil.scaling.setAll(base);
  boss.scaling.setAll(base);
  node.setEnabled(false);
  return { node, sigil, base };
}
// Per-hand rigs so both hands can hold the same weapon (two kite shields,
// two pistols, …) without sharing one scene node.
const rigs = {};
for (const hand of HANDS) {
  rigs[hand] = {
    guns: { pistol: buildPistol(hand + " pistol"), revolver: buildRevolver(hand + " revolver") },
    shields: {
      kite: { id: "kite", def: SHIELDS.kite, ...buildShield(hand + " kite shield", SHIELDS.kite.w, SHIELDS.kite.h) },
      buckler: { id: "buckler", def: SHIELDS.buckler, ...buildShield(hand + " buckler", SHIELDS.buckler.w, SHIELDS.buckler.h) },
    },
  };
}
function allWeaponNodes() {
  const nodes = [];
  for (const hand of HANDS) {
    nodes.push(...Object.values(rigs[hand].guns), ...Object.values(rigs[hand].shields).map(s => s.node));
  }
  return nodes;
}

const hudTexture = new DynamicTexture("world HUD",{width:768,height:192},scene,false);
const worldHudMat = material("world HUD","#ffffff",1);
worldHudMat.diffuseTexture = hudTexture;
worldHudMat.emissiveTexture = hudTexture;
worldHudMat.opacityTexture = hudTexture;
worldHudMat.disableLighting = true;
worldHudMat.backFaceCulling = false;
const worldHud = part("CreatePlane","crypt display",{width:3.85,height:.96,sideOrientation:2},worldHudMat,v(0,2.88,5.4));

let audio, startTime, nextBeat;
let loadout = defaultLoadout();
let gunState = {};
const guarding = { right: false, left: false };
let guardSince = { right: -Infinity, left: -Infinity };
let active = false, inXR = false, xr, roomIndex, roomStart, cue, score, health, charge, combo, best = 0;
const chamberBreakBeats = 4;
let recoveredVitality = null;
let paused = false, resuming = false;
const pauseScreen = element("pause-screen");
const pauseButton = element("pause-run");
const resumeButton = element("resume-run");
let stationary = false;
let message = "", messageUntil = 0, oldHud = "", elapsed = 0, result = "", damageFlash = 0, overdriveAnnounced = false;
const enemies = [], bolts = [], effects = [];
const hands = new Map();
const aim = { x: window.innerWidth/2, y: window.innerHeight/2 };
const deskAim = new Ray(v(0,0,0),v(0,0,1));
const selectedModifiers = loadPreferences();
let rules = runRules(selectedModifiers);
function resetGunState() {
  gunState = {};
  for (const hand of HANDS) {
    if (isGun(loadout[hand])) gunState[hand] = { ammo: GUNS[loadout[hand]].mag, reloadAt: Infinity, lastFire: -Infinity };
  }
}
resetGunState();
function equippedShields() {
  return HANDS.filter(hand => isShield(loadout[hand])).map(hand => ({ hand, ...rigs[hand].shields[loadout[hand]] }));
}
const clock = () => audio.currentTime - startTime;

let master = null;
function ensureMasterChain() {
  if (!audio || master) return master;
  master = audio.createGain();
  master.gain.value = .9;
  const compressor = audio.createDynamicsCompressor();
  compressor.threshold.value = -18;
  compressor.ratio.value = 6;
  master.connect(compressor).connect(audio.destination);
  return master;
}
// pan: -1 (left) .. 1 (right). Uses StereoPanner when available so enemy/bolt
// cues carry direction without the cost of per-source HRTF nodes.
function tone(at, frequency, end, length, volume, type = "sine", pan = 0) {
  const oscillator = audio.createOscillator();
  const level = audio.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency,at);
  oscillator.frequency.exponentialRampToValueAtTime(end,at+length);
  level.gain.setValueAtTime(volume,at);
  level.gain.exponentialRampToValueAtTime(.001,at+length);
  const bus = ensureMasterChain() || audio.destination;
  let tail = level;
  if (pan && audio.createStereoPanner) {
    const panner = audio.createStereoPanner();
    panner.pan.setValueAtTime(Math.max(-.85, Math.min(.85, pan)), at);
    level.connect(panner).connect(bus);
    tail = null;
  } else level.connect(bus);
  void tail;
  oscillator.connect(level);
  oscillator.start(at);
  oscillator.stop(at+length);
  return oscillator;
}
function sound(frequency, end, length=.14, volume=.11, type="triangle", pan=0) {
  if (audio?.state === "running") tone(audio.currentTime,frequency,end,length,volume,type,pan);
}
// Win/lose stingers through the same tone() -> master chain. Mono (no pan)
// so the result reads the same on speakers and stereo headphones.
function stinger(won) {
  if (audio?.state !== "running") return;
  const at = audio.currentTime;
  if (won) {
    tone(at,523,523,.16,.1,"triangle");
    tone(at+.13,659,659,.16,.1,"triangle");
    tone(at+.26,784,784,.22,.11,"triangle");
    tone(at+.39,1047,1047,.42,.12,"triangle");
  } else {
    tone(at,220,110,.5,.12,"sawtooth");
    tone(at+.18,147,73,.62,.11,"triangle");
  }
}
// Direction + distance cue derived from a world x/z: pan by lateral offset,
// quieter with distance. Cheap, no per-source node graph to GC.
function cuePan(x, z = 11) {
  return { pan: Math.max(-.85, Math.min(.85, x / 3.5)), gain: Math.max(.35, 1 - Math.abs(z - 2) / 22) };
}
function haptic(hand, intensity, duration) {
  const actuator = hands.get(hand)?.inputSource.gamepad?.hapticActuators?.[0];
  actuator?.pulse?.(intensity,duration)?.catch(() => {});
}
function callout(text, duration = 1.2) {
  message = text;
  messageUntil = elapsed + duration;
}
function shotPhase(time) {
  const adjusted = time - timingOffset.valueAsNumber/1000;
  return adjusted - Math.round(adjusted/beat)*beat;
}
let runStats;
let chamberSplits = [];
let chamberEntry;
function recordSplit(cleared) {
  chamberSplits.push({
    room:roomIndex, cleared,
    score:score-chamberEntry.score,
    damage:chamberEntry.health-health,
    returns:runStats.returns-chamberEntry.returns
  });
}
function reward(points, meter, weapon) {
  if (practicing) return;
  combo++;
  const earned = Math.round(points * Math.min(4,1+Math.floor((combo-1)/5)) * rules.multiplier);
  score += earned;
  runStats.points[weapon] = (runStats.points[weapon] ?? 0) + earned;
  runStats.streak = Math.max(runStats.streak,combo);
  if (!rules.selected.has("noOverdrive")) charge = Math.min(100,charge+meter);
}

const enemyPool = [], boltMeshPool = [], burstPool = [], impactRingPool = [];
function buildGuard(root) {
  box("cuirass", .56,.63,.28,armor,v(0,0,0),root);
  box("helm", .37,.38,.33,iron,v(0,.47,0),root);
  box("visor", .29,.065,.025,red,v(0,.47,-.18),root);
  for (const side of [-1,1]) {
    box("pauldron", .23,.26,.29,trim,v(side*.37,.18,0),root);
    box("greave", .18,.53,.18,iron,v(side*.15,-.55,0),root);
  }
  return sphere("exposed soul", .2,ember,v(0,.08,-.21),root);
}
function buildWardenArmor(root) {
  const mantle = new TransformNode("warden mantle",scene);
  mantle.parent = root;
  const halo = part("CreateTorus","tithe crown",{diameter:1.22,thickness:.042,tessellation:24},ember,v(0,.52,.2),mantle);
  halo.rotation.x = Math.PI/2;
  for (const side of [-1,1]) {
    const horn = box("crown horn",.09,.58,.14,trim,v(side*.27,.67,-.05),mantle);
    horn.rotation.z = -side*.32;
    const plate = box("mantle blade",.17,.53,.28,iron,v(side*.49,.2,0),mantle);
    plate.rotation.z = -side*.42;
  }
  return mantle;
}
function buildEliteTrim(root) {
  const elite = new TransformNode("elite trim", scene);
  elite.parent = root;
  for (const side of [-1,1]) {
    const spike = box("elite spike",.09,.42,.12,trim,v(side*.42,.42,0),elite);
    spike.rotation.z = -side*.5;
    box("elite pauldron cap",.26,.09,.32,ember,v(side*.37,.34,0),elite);
  }
  const band = part("CreateTorus","elite band",{diameter:.5,thickness:.03,tessellation:16},ember,v(0,.47,0),elite);
  band.rotation.x = Math.PI/2;
  return elite;
}
function buildBulwarkTrim(root) {
  const plating = new TransformNode("bulwark plating",scene);
  plating.parent = root;
  for (const side of [-1,1]) {
    box("bulwark breastplate",.23,.62,.12,iron,v(side*.27,.03,-.18),plating);
    box("bulwark array",.075,.34,.045,teal,v(side*.27,.03,-.25),plating);
    box("bulwark shoulder",.36,.28,.4,trim,v(side*.44,.25,0),plating);
  }
  return plating;
}
function spawn(x, tier = 0) {
  const boss = tier === 3;
  const distance = boss ? 14.2 : 10.8 + Math.abs(x)*.55;
  const scaleValue = boss ? 1.65 : tier===2 ? 1.16 : 1;
  const entry = enemyPool.pop();
  let root, core, mantle, elite, plating;
  if (entry) {
    ({ root, core, mantle, elite, plating } = entry);
    root.setEnabled(true);
  } else {
    root = new TransformNode("crypt guard", scene);
    core = buildGuard(root);
  }
  root.position.set(x,1.25,distance);
  root.rotation.z = 0;
  root.scaling.setAll(scaleValue);
  core.material = ember;
  core.scaling.setAll(1);
  if (boss) mantle ??= buildWardenArmor(root);
  mantle?.setEnabled(boss);
  if (tier===1) elite ??= buildEliteTrim(root);
  if (tier===2) plating ??= buildBulwarkTrim(root);
  elite?.setEnabled(tier===1);
  plating?.setEnabled(tier===2);
  const life = [1,2,3,wardenLife][tier];
  enemies.push({root,core,mantle,elite,plating,tier,life,scale:scaleValue,x, born:elapsed, attack:elapsed+beat*(tier===1?2:tier===2&&!practicing?4:3), exposed:0, volley:0, warned:false});
  // Spawn ring from the pooled burst stock: no new allocs.
  burst(v(x,1.25,distance), tier >= 2 ? teal : gold, .5);
  if (boss) callout("THE WARDEN AWAKENS",1.5);
}
function acquireBurstMesh(mat, size) {
  const pooled = burstPool.pop();
  if (pooled) {
    pooled.material = mat;
    pooled.scaling.setAll(size / .3);
    pooled.setEnabled(true);
    return pooled;
  }
  const mesh = sphere("impact",.3,mat,v(0,-99,0));
  mesh.scaling.setAll(size / .3);
  return mesh;
}
function burst(position, mat, size=.3) {
  const mesh = acquireBurstMesh(mat, size);
  mesh.position.copyFrom(position);
  mesh.doNotSynchronizeBoundingInfo = true;
  effects.push({mesh, until:elapsed+.13, pooled:true});
}
function impactRing(position, material, radius, duration) {
  let mesh = impactRingPool.pop();
  if (!mesh) {
    mesh = part("CreateTorus","impact ring",{diameter:2,thickness:.06,tessellation:20},material,position);
    mesh.rotation.x = Math.PI/2;
    mesh.doNotSynchronizeBoundingInfo = true;
  }
  mesh.position.copyFrom(position);
  mesh.material = material;
  mesh.scaling.setAll(radius*(reducedMotion?.72:.38));
  mesh.visibility = 1;
  mesh.setEnabled(true);
  effects.push({mesh, until:elapsed+duration, ring:{radius,duration}});
}
function releaseEffect(entry) {
  const pool = entry.ring ? impactRingPool : entry.pooled ? burstPool : null;
  if (pool && pool.length < (entry.ring ? 12 : 24)) {
    entry.mesh.setEnabled(false);
    pool.push(entry.mesh);
  } else entry.mesh.dispose();
}
function kill(enemy) {
  const position = enemy.root.position.clone();
  burst(position,teal,enemy.scale*.85);
  enemy.root.setEnabled(false);
  if (enemyPool.length < 12) enemyPool.push({ root: enemy.root, core: enemy.core, mantle: enemy.mantle, elite: enemy.elite, plating: enemy.plating });
  else enemy.root.dispose();
  enemies.splice(enemies.indexOf(enemy),1);
}
function mark(enemy, damage, kind, weapon, shotTime = elapsed) {
  const phaseTransition = enemy.tier===3 && enemy.life>wardenLife/2;
  if (rules.selected.has("lethal")) damage = enemy.life;
  enemy.life -= damage;
  if (kind === "return") {
    enemy.exposed = elapsed + beat*2;
    if (!practicing) runStats.returns++;
    reward(220,22,weapon ?? "shield");
    sound(1320,1980,.12,.1,"triangle");
    callout("RETURN HIT");
  } else {
    const phase = shotPhase(shotTime);
    const onBeat = Math.abs(phase) < (rules.selected.has("precision") ? .075 : .125);
    if (!practicing) {
      runStats.hits++;
      if (onBeat) runStats.onBeat++;
    }
    reward(onBeat?120:75,onBeat?10:4,kind);
    if (onBeat) callout("ON BEAT");
    else if (!practicing) callout(phase<0 ? "EARLY" : "LATE",.6);
  }
  if (enemy.life <= 0) {
    kill(enemy);
    if (enemy.tier===3) callout("WARDEN DEFEATED");
  } else if (phaseTransition && enemy.life<=wardenLife/2) {
    enemy.volley = 0;
    callout("WARDEN ENRAGED",1.5);
    sound(145,53,.4,.12,"triangle");
  }
}
function closestEnemyContact(from, to, padding = 0) {
  let nearest;
  let first = Infinity;
  for (const enemy of enemies) {
    const center = enemy.root.position.add(v(0,.13,0));
    const fraction = sphereEntryFraction(from,to,center,.64*enemy.scale+padding);
    if (fraction===null || fraction>=first) continue;
    first = fraction;
    nearest = enemy;
  }
  return { enemy:nearest, fraction:first };
}
const tracerPool = [];
let tracerCursor = 0;
function tracer(from, to) {
  // Round-robin pool of 4 line meshes updated by instance: no per-shot alloc,
  // and rapid successive shots each stay visible for their .046s life.
  let line = tracerPool[tracerCursor];
  tracerCursor = (tracerCursor + 1) % 4;
  line = MeshBuilder.CreateLines("muzzle trace",{points:[from,to], instance:line},scene);
  tracerPool[(tracerCursor + 3) % 4] = line;
  line.color = gold.diffuseColor;
  line.isPickable = false;
  line.setEnabled(true);
  effects.push({mesh:line,until:elapsed+.046, pooled:false, tracer:true});
}
function acquireBoltMesh() {
  const pooled = boltMeshPool.pop();
  if (pooled) {
    pooled.material = red;
    pooled.scaling.setAll(1);
    pooled.setEnabled(true);
    return pooled;
  }
  const mesh = sphere("grave bolt", .22, red, v(0,-99,0));
  mesh.doNotSynchronizeBoundingInfo = true;
  return mesh;
}
function releaseBolt(mesh) {
  if (boltMeshPool.length < 16) {
    mesh.setEnabled(false);
    boltMeshPool.push(mesh);
  } else mesh.dispose();
}
function shoot(ray, hand) {
  const id = loadout[hand];
  if (!isGun(id)) return;
  const gun = GUNS[id];
  const state = gunState[hand];
  if (!active || paused || state.ammo === 0) return;
  const shotTime = clock();
  if (shotTime<0 || (recoveredVitality!==null && shotTime<roomStart) || shotTime-state.lastFire < gun.interval) return;
  state.lastFire = shotTime;
  if (!practicing) runStats.shots++;
  if (!practicing && !rules.selected.has("infinite") && --state.ammo === 0) {
    state.reloadAt = shotTime + gun.reload;
    callout("RELOADING",gun.reload);
  }
  const boosted = charge >= 100;
  const pan = inXR ? (hand === "right" ? .3 : -.3) : 0;
  sound(gun.sound[0],gun.sound[1],id === "revolver" ? .2 : .16,id === "revolver" ? .17 : .15,"sawtooth",pan);
  // Muzzle flash without new materials: brief key-light kick + a pooled
  // gold sprite at the muzzle that recycles through the burst stock.
  flashKick = 1;
  burst(rigs[hand].guns[id].getAbsolutePosition(), gold, .18);
  // Overdrive shot gets a longer confirm buzz so the spend is felt.
  if (boosted) haptic(hand,.7,90);
  else haptic(hand,.45,35);
  const range = Math.min(35,ray.length);
  const end = ray.origin.add(ray.direction.scale(range));
  const { enemy, fraction } = closestEnemyContact(ray.origin,end);
  const impact = enemy ? Vector3.Lerp(ray.origin,end,fraction) : end;
  tracer(ray.origin,impact);
  if (!enemy) { combo = 0; return; }
  burst(enemy.root.position, gold, .24);
  impactRing(impact,gold,boosted?.74:.34,boosted?.24:.16);
  if (boosted) charge = 0;
  mark(enemy, (boosted?gun.overdrive:gun.dmg)+(enemy.exposed>elapsed?1:0), id, undefined, shotTime);
  if (boosted) callout("OVERDRIVE SHOT");
}
function playerPoint() {
  const head = inXR ? xr.baseExperience.camera.globalPosition : camera.position;
  return head.add(v(0,-.26,.03));
}
function launch(enemy) {
  const origin = enemy.root.position.add(v(0,.1,-.32));
  const target = playerPoint();
  const dir = target.subtract(origin).normalize();
  const travel = Vector3.Distance(origin,target);
  const beatsUntilImpact = !practicing && (enemy.tier===1 || enemy.tier===3) ? 2 : 3;
  const impact = (Math.round(elapsed/beat)+beatsUntilImpact)*beat;
  const speed = travel / Math.max(beat,impact-elapsed);
  const mesh = acquireBoltMesh();
  mesh.position.copyFrom(origin);
  bolts.push({mesh,dir, friendly:false, speed});
  // Telegraph beam from the pooled tracer stock: a brief gold line along
  // the incoming path so the launch reads before the cue pan lands.
  tracer(origin, target);
  const direction = cuePan(enemy.x, enemy.root.position.z);
  sound(630,165,.26,.065*direction.gain,"triangle",direction.pan);
}
function updateBolts(dt) {
  const frames = equippedShields().map(({ hand, def, node }) => {
    const world = node.computeWorldMatrix(true);
    return {
      hand, def, node,
      center: node.getAbsolutePosition(),
      normal: Vector3.TransformNormal(v(0,0,1),world).normalize(),
      right: Vector3.TransformNormal(v(1,0,0),world).normalize(),
      up: Vector3.TransformNormal(v(0,1,0),world).normalize(),
    };
  });
  const player = playerPoint();
  for (let i = bolts.length-1; i >= 0; i--) {
    const bolt = bolts[i];
    const from = bolt.mesh.position;
    const length = bolt.speed * dt;
    const to = from.add(bolt.dir.scale(length));
    if (!bolt.friendly) {
      const nearImpact = Vector3.DistanceSquared(from,player) < (bolt.speed*.28)**2;
      bolt.mesh.scaling.setAll(nearImpact ? 1.3 : 1);
    }
    if (bolt.friendly) {
      const { enemy:hit, fraction } = closestEnemyContact(from,to,.11);
      if (hit) {
        impactRing(Vector3.Lerp(from,to,fraction),teal,.95*hit.scale,.29);
        mark(hit,bolt.returnDmg ?? 3,"return",bolt.returnId);
        releaseBolt(bolt.mesh);
        bolts.splice(i,1);
        continue;
      }
    } else {
      const bodyEntry = sphereEntryFraction(from,to,player,.35);
      let contact = null, frame = null;
      if (inXR || guarding.right || guarding.left) {
        for (const candidate of frames) {
          if (!candidate.node.isEnabled()) continue;
          if (!inXR && !guarding[candidate.hand]) continue;
          const hit = shieldContact(from,to,candidate.center,candidate.normal,candidate.right,candidate.up,candidate.def.w,candidate.def.h);
          if (!hit || (contact && hit.fraction>=contact.fraction)) continue;
          if (bodyEntry!==null && hit.fraction>bodyEntry) continue;
          contact = hit;
          frame = candidate;
        }
      }
      if (contact) {
        const blockPan = Math.max(-.85, Math.min(.85, contact.point.x / 3.5));
        const timed = guarding[frame.hand] && elapsed - guardSince[frame.hand] <= .28;
        const square = Vector3.Dot(bolt.dir,frame.normal) < -.5;
        const perfect = timed && square;
        const point = v(contact.point.x,contact.point.y,contact.point.z);
        burst(point,perfect?teal:blueOre,perfect?.32:.18);
        impactRing(point,perfect?teal:blueOre,perfect?.5:.31,perfect?.23:.15);
        if (perfect) {
          const target = enemies.map(enemy => enemy.root.position.add(v(0,.13,0)));
          const direction = reflectShot(bolt.dir,frame.normal,contact.point,target);
          bolt.dir.set(direction.x,direction.y,direction.z);
          bolt.mesh.position.set(contact.point.x,contact.point.y,contact.point.z);
          bolt.mesh.material = teal;
          bolt.friendly = true;
          bolt.speed = 19;
          bolt.returnDmg = frame.def.returnDmg;
          bolt.returnId = frame.id;
          if (!practicing) runStats.deflects++;
          reward(80,10,frame.id);
          if (practicing) practiceDeflects = Math.min(practiceGoal,practiceDeflects+1);
          // Perfect deflect confirm: sharper double-tap feel vs a plain block.
          haptic(frame.hand,.95,60);
          sound(1180,520,.16,.12,"triangle",blockPan);
          sigilPulse = 1;
          callout("PERFECT DEFLECT");
        } else {
          reward(25,3,frame.id);
          haptic(frame.hand,.8,75);
          sound(950,390,.19,.13,"triangle",blockPan);
          callout(practicing ? "BLOCKED • TRY RAISING THE SHIELD LATER" : "BLOCK");
          releaseBolt(bolt.mesh);
          bolts.splice(i,1);
        }
        continue;
      }
      if (bodyEntry!==null) {
        releaseBolt(bolt.mesh);
        bolts.splice(i,1);
        if (practicing) {
          callout("MISSED • AIM THE SHIELD INTO THE BOLT");
          continue;
        }
        if (rules.selected.has("god")) continue;
        health = rules.selected.has("fragile") ? 0 : Math.max(0,health-17);
        combo = 0;
        charge = Math.max(0,charge-12);
        damageFlash = 1;
        haptic("left",1,70);
        haptic("right",1,70);
        callout("HIT");
        sound(104,49,.22,.13);
        continue;
      }
    }
    from.copyFrom(to);
    if (to.z < -3 || to.z > 46 || Math.abs(to.x)>24 || Math.abs(to.y)>16) {
      releaseBolt(bolt.mesh);
      bolts.splice(i,1);
    }
  }
}

function drawStatus() {
  const current = rooms[roomIndex];
  let note = practiceCue && !result ? "DEFLECT NOW" : elapsed < messageUntil ? message : "";
  if (recoveredVitality!==null && elapsed<roomStart && !result) {
    const remaining = Math.min(chamberBreakBeats,Math.ceil((roomStart-elapsed)/beat));
    const recovery = recoveredVitality ? " · +" + recoveredVitality + " VITALITY" : "";
    note = "CHAMBER SECURED" + recovery + " · " + remaining;
  }
  const ammoParts = practicing ? [] : HANDS.filter(hand => gunState[hand]).map(hand => {
    const state = gunState[hand];
    const gun = GUNS[loadout[hand]];
    return state.ammo > 0 ? state.ammo + "/" + gun.mag : "…";
  });
  const ammoLabel = practicing || rules.selected.has("infinite") ? "∞" : ammoParts.length ? ammoParts.join(" · ") : "—";
  const chapter = practicing ? "Shield Practice" : current.name;
  const scoreLabel = practicing ? practiceDeflects + " / " + practiceGoal + " DEFLECTS" : score.toLocaleString() + "  ×" + Math.min(4,1+Math.floor(Math.max(0,combo-1)/5));
  const warden = !result && enemies.find(enemy=>enemy.tier===3);
  const phase = warden && (warden.life<=wardenLife/2 ? "ENRAGED" : "AWAKENED");
  const text = [paused,result || chapter,health,charge,ammoLabel,scoreLabel,note,warden?.life,Math.ceil(damageFlash*4)].join("|");
  if (text === oldHud) return;
  oldHud = text;
  element("chapter").textContent = chapter;
  element("room-progress").textContent = practicing ? "" : rehearsing ? "PRACTICE" : (roomIndex+1) + " / " + rooms.length;
  element("health").textContent = "VITALITY  " + health;
  element("charge").textContent = "OVERDRIVE  " + charge + "%";
  element("ammo").textContent = "AMMO  " + ammoLabel;
  element("score").textContent = scoreLabel;
  element("callout").textContent = note;
  element("boss-status").hidden = !warden;
  if (warden) {
    element("boss-phase").textContent = "THE WARDEN · " + phase;
    element("boss-health").max = wardenLife;
    element("boss-health").value = warden.life;
  }
  const context = hudTexture.getContext();
  context.clearRect(0,0,768,192);
  if (damageFlash > 0) {
    context.fillStyle = "rgba(255,45,64," + (.42*damageFlash+.08).toFixed(3) + ")";
    context.fillRect(0,0,768,192);
  }
  context.textAlign = "center";
  context.fillStyle = "#edd2ae";
  context.font = "bold 42px system-ui";
  context.fillText(paused ? "RUN PAUSED" : result || chapter,384,56);
  context.fillStyle = "#e7dcce";
  context.font = "bold 28px system-ui";
  context.fillText(practicing ? scoreLabel : "VITALITY " + health + "    AMMO " + ammoLabel + "    OD " + charge + "%    " + score.toLocaleString(),384,105,744);
  context.fillStyle = "#92ffff";
  if (paused) {
    context.fillText("Right trigger to resume",384,154);
  } else if (result && !practicing) {
    context.fillText(accuracyLabel() + " accuracy  ·  " + runStats.onBeat + " on beat  ·  " + runStats.returns + " returns",384,145,744);
    context.font = "20px system-ui";
    context.fillText(rehearsing ? "PRACTICE SCORE   ·   RIGHT TRIGGER TO RESTART" : "BEST " + best.toLocaleString() + "   ·   RIGHT TRIGGER TO RESTART",384,176);
  } else {
    context.fillText(result ? "Right trigger to restart" : (note || "RT FIRE • LEFT GRIP DEFLECT"),384,154,744);
  }
  if (warden) {
    context.fillStyle = "#452936";
    context.fillRect(192,174,384,6);
    context.fillStyle = "#ff6174";
    context.fillRect(192,174,384*warden.life/wardenLife,6);
  }
  hudTexture.update();
}
function enterRoom(index, recovered = null) {
  roomIndex = index;
  chamberEntry = {score,health,returns:runStats.returns};
  recoveredVitality = recovered;
  const breakBeats = recovered===null ? 0 : chamberBreakBeats;
  roomStart = (Math.max(nextBeat,Math.ceil(elapsed/beat))+breakBeats)*beat;
  cue = 0;
  chamberLandmarks.forEach((landmark,room)=>landmark.setEnabled(room===index));
  key.diffuse = Color3.FromHexString(rooms[index].color);
  scene.fogColor = Color3.FromHexString(rooms[index].fog);
  scene.fogDensity = rooms[index].density;
  emberFill.diffuse = Color3.FromHexString(rooms[index].color);
  element("chapter").style.color = rooms[index].color;
  callout(index===0 ? (inXR ? "RAISE SHIELD • TIME YOUR GRIP" : "TIME YOUR SHIELD JUST BEFORE IMPACT") : rooms[index].name.toUpperCase(),2);
}
function begin() {
  cancelCalibration();
  const checkpoint = resumeCheckpoint.checked && !resumeCheckpoint.disabled ? readCheckpoint() : null;
  if (checkpoint) {
    loadout = sanitizeLoadout(checkpoint.loadout);
    selectedModifiers.clear();
    for (const id of checkpoint.modifiers) selectedModifiers.add(id);
    for (const modifier of modifiers) {
      const input = modifierInputs.get(modifier.id);
      input.checked = selectedModifiers.has(modifier.id);
      input.disabled = selectedModifiers.has(modifier.conflicts);
    }
    refreshLoadoutUI();
    savePreferences();
  }
  // Recycle pooled actors instead of disposing: keeps combat hitch-free on restart.
  for (const item of enemies) {
    item.root.setEnabled(false);
    if (enemyPool.length < 12) enemyPool.push({ root: item.root, core: item.core, mantle: item.mantle, elite: item.elite, plating: item.plating });
    else item.root.dispose();
  }
  for (const item of bolts) releaseBolt(item.mesh);
  for (const item of effects) {
    if (item.tracer) item.mesh.setEnabled(false);
    else releaseEffect(item);
  }
  enemies.length = bolts.length = effects.length = 0;
  score = charge = combo = 0;
  chamberSplits = [];
  runStats = { shots:0,hits:0,onBeat:0,deflects:0,returns:0,streak:0,points:{pistol:0,revolver:0,buckler:0,kite:0} };
  practicing = practiceOption.checked;
  rehearsing = !practicing && chamberSelect.value !== "";
  practiceDeflects = 0;
  practiceSpawnAt = beat;
  practiceCue = false;
  resetGunState();
  rules = runRules(practicing ? new Set() : selectedModifiers);
  health = 100;
  result = oldHud = "";
  damageFlash = 0;
  overdriveAnnounced = false;
  elapsed = 0;
  startTime = audio.currentTime+.16;
  nextBeat = 0;
  guardSince = { right: -Infinity, left: -Infinity };
  guarding.right = guarding.left = false;
  clearScreenInput();
  active = true;
  paused = false;
  stationary = practicing || stationaryOption.checked;
  if (checkpoint) {
    ({health,score,charge,combo,runStats} = checkpoint);
    if (Array.isArray(checkpoint.splits)) chamberSplits = checkpoint.splits;
    for (const hand of HANDS) {
      if (!gunState[hand]) continue;
      const ammo = checkpoint.ammo[hand];
      if (Number.isInteger(ammo) && ammo>0 && ammo<=GUNS[loadout[hand]].mag) gunState[hand].ammo = ammo;
      const reload = checkpoint.reload?.[hand];
      if (ammo===0 && Number.isFinite(reload) && reload>0) {
        gunState[hand].ammo = 0;
        gunState[hand].reloadAt = Math.min(reload,GUNS[loadout[hand]].reload);
      }
    }
  } else if (!practicing && !rehearsing) {
    clearCheckpoint();
  }
  cursor.style.left = aim.x+"px";
  cursor.style.top = aim.y+"px";
  menu.hidden = true;
  hud.hidden = cursor.hidden = inXR;
  showPauseControls();
  element("leave-practice").hidden = inXR || (!practicing && !rehearsing);
  showTouchControls();
  enterRoom(checkpoint?.room ?? (rehearsing ? Number(chamberSelect.value) : 0));
  if (practicing) callout(inXR ? "CENTER THE SHIELD • SQUEEZE ON THE CUE" : "AIM AT THE GUARD • RAISE SHIELD ON THE CUE",3);
  drawStatus();
}
function finish(won) {
  active = false;
  if (!practicing) recordSplit(won);
  showPauseControls();
  damageFlash = 0;
  damage.style.opacity = "0";
  vignette.style.opacity = "0";
  if (practicing) result = "PRACTICE COMPLETE";
  else if (rehearsing) result = won ? "CHAMBER CLEARED" : "CHAMBER PRACTICE ENDED";
  else result = won ? "DUNGEON CLEARED" : "DESCENT FAILED";
  stinger(won);
  best = score;
  if (!practicing && !rehearsing) clearCheckpoint();
  if (!practicing && !rehearsing) try {
    best = Math.max(Number(localStorage.getItem(rules.recordKey)) || 0,score);
    localStorage.setItem(rules.recordKey,String(best));
  } catch {}
  if (!practicing && !rehearsing) saveRunHistory(won);
  drawStatus();
  if (!inXR) showMenu();
}
function showMenu() {
  menu.hidden = false;
  paused = false;
  hud.hidden = cursor.hidden = true;
  showPauseControls();
  clearScreenInput();
  showTouchControls();
  refreshLoadout();
  renderRunHistory();
  const debrief = element("run-debrief");
  debrief.hidden = !result || practicing;
  const breakdown = element("chamber-breakdown");
  breakdown.hidden = debrief.hidden || !chamberSplits.length;
  breakdown.open = false;
  if (!result) return;
  element("brief").textContent = practicing
    ? "Shield practice complete. Clear Shield practice to start a scored descent."
    : result + " · Score " + score.toLocaleString() + (rehearsing ? "" : " · Best " + best.toLocaleString());
  if (!debrief.hidden) {
    element("run-accuracy").textContent = accuracyLabel() + " · " + runStats.hits + "/" + runStats.shots;
    element("run-rhythm").textContent = runStats.onBeat + "/" + runStats.hits;
    element("run-shield").textContent = runStats.returns + "/" + runStats.deflects + " deflections hit";
    element("run-points").textContent = HANDS.map(hand => WEAPONS[loadout[hand]])
      .map(weapon => (runStats.points[weapon.id] ?? 0).toLocaleString() + " " + weapon.name.toLowerCase())
      .join(" · ");
    element("run-streak").textContent = runStats.streak.toLocaleString();
    element("run-multiplier").textContent = "×" + multiplierText.format(rules.multiplier);
    const rows = chamberSplits.filter(split=>rooms[split?.room]).map(split=>{
      const row = document.createElement("tr");
      const name = document.createElement("th");
      name.scope = "row";
      name.textContent = rooms[split.room].name + (split.cleared ? "" : " (incomplete)");
      row.append(name);
      for (const value of [split.score,split.damage,split.returns]) {
        const cell = document.createElement("td");
        cell.textContent = Number.isFinite(value) ? value.toLocaleString() : "—";
        row.append(cell);
      }
      return row;
    });
    element("chamber-split-rows").replaceChildren(...rows);
  }
  desktopButton.textContent = "Retry on screen";
}
function accuracyLabel() {
  return runStats.shots ? Math.round(100*runStats.hits/runStats.shots) + "%" : "—";
}
function readRunHistory() {
  try {
    const entries = JSON.parse(localStorage.getItem(historyKey));
    if (Array.isArray(entries)) return entries.filter(entry=>entry && Number.isFinite(entry.score) &&
      Number.isInteger(entry.chambers) && Array.isArray(entry.modifiers)).slice(0,historyLimit);
  } catch {}
  return [];
}
function saveRunHistory(won) {
  const entry = {
    won, score, chambers:won ? rooms.length : roomIndex,
    loadout, modifiers:[...rules.selected], accuracy:accuracyLabel(), returns:runStats.returns
  };
  try {
    const history = [entry,...readRunHistory()].slice(0,historyLimit);
    localStorage.setItem(historyKey,JSON.stringify(history));
  } catch {}
}
function renderRunHistory() {
  const history = readRunHistory();
  element("run-history").hidden = history.length===0;
  const rows = history.map(entry=>{
    const row = document.createElement("li");
    const outcome = document.createElement("strong");
    outcome.textContent = (entry.won ? "Dungeon cleared" : "Descent failed") + " · " + entry.score.toLocaleString();
    const stats = document.createElement("span");
    stats.textContent = entry.chambers+"/"+rooms.length+" cleared · "+entry.accuracy+" accuracy · "+entry.returns+" returns";
    const gear = document.createElement("span");
    const equipped = sanitizeLoadout(entry.loadout);
    const labels = modifiers.filter(modifier=>entry.modifiers.includes(modifier.id)).map(modifier=>modifier.name);
    gear.textContent = HANDS.map(hand=>WEAPONS[equipped[hand]].name).join(" + ") + " · " + (labels.join(", ") || "Standard rules");
    row.append(outcome,stats,gear);
    return row;
  });
  element("run-history-list").replaceChildren(...rows);
}

function placeHand(hand, parent, position, enabled) {
  const id = loadout[hand];
  const gun = isGun(id) ? rigs[hand].guns[id] : null;
  const shield = isShield(id) ? rigs[hand].shields[id].node : null;
  if (gun) {
    gun.parent = parent;
    gun.position.copyFrom(position.gun);
    gun.setEnabled(enabled);
  }
  if (shield) {
    shield.parent = parent;
    shield.position.copyFrom(position.shield);
    shield.rotation.set(0,0,0);
    shield.setEnabled(enabled);
  }
  return { gun, shield };
}
function equip() {
  // Park everything, then place what each hand holds. Cheap: eight small nodes.
  for (const model of allWeaponNodes()) {
    model.parent = null;
    model.setEnabled(false);
  }
  if (inXR) {
    for (const hand of HANDS) {
      const controller = hands.get(hand);
      const placed = placeHand(hand, controller?.pointer ?? null, { gun: v(0,-.025,.07), shield: v(0,0,.09) }, Boolean(controller));
      if (placed.shield && controller?.grip) {
        placed.shield.parent = controller.grip;
        placed.shield.position.set(0,0,.09);
      }
    }
  } else {
    camera.setTarget(v(Math.sin(deskYaw)*12,1.65,Math.cos(deskYaw)*12));
    scene.createPickingRayToRef(aim.x,aim.y,null,deskAim,camera);
    const yaw = Math.atan2(deskAim.direction.x,deskAim.direction.z);
    const pitch = -Math.asin(deskAim.direction.y);
    for (const hand of HANDS) {
      const side = hand === "right" ? 1 : -1;
      const id = loadout[hand];
      if (isGun(id)) {
        const gun = rigs[hand].guns[id];
        gun.parent = null;
        gun.position.set(side*.28,1.35,.51);
        gun.rotation.set(0,0,0);
        gun.setEnabled(true);
      } else {
        const node = rigs[hand].shields[id].node;
        node.parent = null;
        const up = guarding[hand];
        node.position.set(up ? side*.18 : side*.56, up ? 1.4 : .84, .43);
        node.rotation.y = yaw;
        node.rotation.x = pitch;
        node.setEnabled(true);
      }
    }
  }
  for (const model of allWeaponNodes()) {
    if (model.isEnabled()) model.computeWorldMatrix(true);
  }
}
function setGuard(pressed, hand = "both") {
  for (const target of hand === "both" ? HANDS : [hand]) {
    if (pressed && !guarding[target]) guardSince[target] = elapsed;
    guarding[target] = pressed;
  }
}
function music() {
  const firstBeat = Math.round(roomStart/beat);
  nextBeat = Math.max(nextBeat,Math.ceil(clock()/beat));
  const track = rooms[roomIndex].track;
  const enraged = track===2 && enemies.some(enemy=>enemy.tier===3 && enemy.life<=wardenLife/2);
  while (nextBeat*beat < elapsed+.11) {
    const at = startTime+nextBeat*beat;
    if (musicOption.checked && at >= audio.currentTime) {
      if (nextBeat<firstBeat) tone(at,152,81,.12,.068,"sine");
      else scheduleBeat(tone,at,track,nextBeat-firstBeat,enraged,practicing);
    }
    nextBeat++;
  }
}
function update(dt) {
  equip();
  worldHud.setEnabled(inXR);
  if (!active || paused) return;
  elapsed = clock();
  music();
  if (elapsed < 0) return;
  if (recoveredVitality!==null && elapsed>=roomStart) {
    recoveredVitality = null;
    callout("READY",beat);
  }
  for (const hand of HANDS) {
    const state = gunState[hand];
    if (state && elapsed >= state.reloadAt) {
      state.ammo = GUNS[loadout[hand]].mag;
      state.reloadAt = Infinity;
      sound(360,540,.09,.056);
    }
  }
  damageFlash = Math.max(0,damageFlash-dt*2.4);
  damage.style.opacity = damageFlash > 0 ? String(damageFlash*(reducedMotion ? .3 : .75)) : "0";
  // Comfort vignette while the crypt scrolls past (vection). Stationary mode
  // freezes the scroll, so the vignette rests at zero there.
  const vection = active && !stationary && !result && elapsed >= 0;
  vignette.hidden = false;
  vignette.style.opacity = vection ? (reducedMotion ? .45 : (inXR ? .85 : .6)) : "0";
  architecture.position.z = stationary ? 0 : -(elapsed*.84)%20;
  // Beat-pulsed key plus decaying muzzle-flash kick; sigil ripple decays too.
  flashKick = Math.max(0,flashKick-dt*7);
  sigilPulse = Math.max(0,sigilPulse-dt*4);
  key.intensity = 1.65 + .32*Math.exp(-((elapsed%beat)*13)) + flashKick*.9;
  const sigilScale = reducedMotion ? 1 : 1+sigilPulse*.35;
  for (const hand of HANDS) for (const { sigil, base } of Object.values(rigs[hand].shields)) sigil.scaling.setAll(base*sigilScale);
  const chart = practicing ? [] : rooms[roomIndex].cues;
  if (practicing && !enemies.length && elapsed >= practiceSpawnAt) {
    spawn(0,2);
    practiceSpawnAt = elapsed+beat*2;
  }
  while (cue < chart.length && elapsed >= roomStart+chart[cue][0]*beat) {
    spawn(chart[cue][1],chart[cue][2]);
    cue++;
  }
  for (const enemy of enemies) {
    const age = elapsed-enemy.born;
    const boss = enemy.tier===3;
    const flanker = !practicing && enemy.tier===1;
    const bulwark = !practicing && enemy.tier===2;
    const enraged = boss && enemy.life<=wardenLife/2;
    const distance = boss ? 14.2 : 10.8+Math.abs(enemy.x)*.55;
    enemy.root.position.z = stationary ? distance : distance-Math.min(3,age*.84);
    const stride = Math.sin(age*(flanker?2.6:1.6));
    enemy.root.position.x = practicing ? 0 : enemy.x + stride*(enraged?1.15:flanker?.7:bulwark?.08:.23);
    enemy.root.rotation.z = flanker ? -.12*stride : 0;
    enemy.root.position.y = 1.27 + Math.sin(age*4)*.06 + (boss?.23:0);
    const warning = enemy.attack-elapsed < beat*(bulwark?1.45:.78);
    if (bulwark && warning && !enemy.warned) {
      enemy.warned = true;
      const direction = cuePan(enemy.root.position.x,enemy.root.position.z);
      sound(91,184,.3,.07*direction.gain,"triangle",direction.pan);
    }
    // Enrage ramp reads through a bigger, faster core pulse (shared red
    // material is never mutated, so no per-enemy clones are needed).
    enemy.core.scaling.setAll(warning ? (enraged ? 1.5+.45*Math.sin(age*38) : 1.35+.32*Math.sin(age*30)) : 1);
    enemy.core.material = enemy.exposed>elapsed ? teal : warning || enraged ? red : ember;
    if (elapsed >= enemy.attack) {
      launch(enemy);
      enemy.warned = false;
      const interval = enraged ? [1,3][enemy.volley++%2] : boss ? 3 : flanker ? 4 : bulwark ? 6 : 5;
      enemy.attack += beat*interval;
    }
  }
  updateBolts(dt);
  if (practicing) {
    const player = playerPoint();
    practiceCue = bolts.some(bolt=>!bolt.friendly && Vector3.DistanceSquared(bolt.mesh.position,player) < (bolt.speed*.24)**2);
  }
  if (charge >= 100 && !overdriveAnnounced) {
    overdriveAnnounced = true;
    callout("OVERDRIVE READY");
    sound(880,1320,.2,.12);
    haptic("right",.6,50);
  } else if (charge < 100) overdriveAnnounced = false;
  for (let i=effects.length-1;i>=0;i--) {
    const effect = effects[i];
    if (effect.until > elapsed) {
      if (effect.ring) {
        const { radius, duration } = effect.ring;
        const remaining = Math.min(1,(effect.until-elapsed)/duration);
        effect.mesh.visibility = remaining;
        if (!reducedMotion) effect.mesh.scaling.setAll(radius*(1-.62*remaining));
      }
      continue;
    }
    const [expired] = effects.splice(i,1);
    if (expired.tracer) expired.mesh.setEnabled(false);
    else releaseEffect(expired);
  }
  if (practicing) {
    if (practiceDeflects === practiceGoal) finish(true);
  } else if (!health) finish(false);
  else if (cue===chart.length && !enemies.length && !bolts.some(bolt=>!bolt.friendly)) {
    if (rehearsing || roomIndex===rooms.length-1) finish(true);
    else {
      recordSplit(true);
      const recovered = Math.min(25,100-health);
      health += recovered;
      enterRoom(roomIndex+1,recovered);
      saveCheckpoint();
    }
  }
  drawStatus();
}

async function unlockAudio() {
  audio ??= new AudioContext({ latencyHint:"interactive" });
  await audio.resume();
  ensureMasterChain();
}
const modifierInputs = new Map();
const multiplierText = new Intl.NumberFormat(undefined, { maximumSignificantDigits: 3 });
function loadPreferences() {
  try {
    const saved = JSON.parse(localStorage.getItem(preferenceKey));
    if (!saved || typeof saved !== "object") return new Set();
    if (typeof saved.stationary === "boolean") stationaryOption.checked = saved.stationary;
    if (typeof saved.music === "boolean") musicOption.checked = saved.music;
    if (Number.isFinite(saved.timingOffset)) timingOffset.valueAsNumber = saved.timingOffset;
    if (saved.loadout) loadout = sanitizeLoadout(saved.loadout);
    return runRules(new Set(Array.isArray(saved.modifiers) ? saved.modifiers : [])).selected;
  } catch {
    return new Set();
  }
}
function savePreferences() {
  try {
    localStorage.setItem(preferenceKey,JSON.stringify({
      stationary:stationaryOption.checked,
      music:musicOption.checked,
      timingOffset:timingOffset.valueAsNumber,
      loadout,
      modifiers:[...selectedModifiers]
    }));
  } catch {}
}
function refreshLoadout() {
  chamberSelect.disabled = practiceOption.checked;
  const checkpoint = readCheckpoint();
  element("checkpoint-setting").hidden = !checkpoint;
  resumeCheckpoint.disabled = !checkpoint || practiceOption.checked || chamberSelect.value !== "";
  if (checkpoint) element("checkpoint-label").textContent = "Continue at " + rooms[checkpoint.room].name + " with saved equipment";
  const { multiplier, recordKey } = runRules(selectedModifiers);
  element("modifier-multiplier").textContent = "×" + multiplierText.format(multiplier) + " score";
  let record;
  try { record = Number(localStorage.getItem(recordKey)); } catch {}
  element("loadout-best").textContent = practiceOption.checked || chamberSelect.value !== "" ? "Practice does not record scores." :
    record>0 ? "Best with these modifiers · " + record.toLocaleString() : "No record with these modifiers yet.";
}
function readCheckpoint() {
  try {
    const saved = JSON.parse(localStorage.getItem(checkpointKey));
    if (!saved || !Number.isInteger(saved.room) || saved.room<1 || saved.room>=rooms.length ||
        !Array.isArray(saved.modifiers) || !saved.ammo || !saved.runStats?.points ||
        ![saved.health,saved.score,saved.charge,saved.combo].every(Number.isFinite)) return null;
    saved.modifiers = [...runRules(new Set(saved.modifiers)).selected];
    return saved;
  } catch { return null; }
}
function saveCheckpoint() {
  try {
    localStorage.setItem(checkpointKey,JSON.stringify({
      room:roomIndex, health, score, charge, combo, runStats, loadout,
      splits:chamberSplits,
      modifiers:[...rules.selected],
      ammo:Object.fromEntries(HANDS.filter(hand=>gunState[hand]).map(hand=>[hand,gunState[hand].ammo])),
      reload:Object.fromEntries(HANDS.filter(hand=>gunState[hand]?.ammo===0)
        .map(hand=>[hand,Math.max(0,gunState[hand].reloadAt-elapsed)]))
    }));
  } catch {}
}
function clearCheckpoint() {
  resumeCheckpoint.checked = false;
  try { localStorage.removeItem(checkpointKey); } catch {}
}
for (const modifier of modifiers) {
  const label = document.createElement("label");
  const input = document.createElement("input");
  const description = document.createElement("span");
  input.type = "checkbox";
  input.checked = selectedModifiers.has(modifier.id);
  input.disabled = selectedModifiers.has(modifier.conflicts);
  description.textContent = modifier.name + " · ×" + modifier.multiplier + " — " + modifier.detail;
  label.append(input,description);
  element("modifier-options").append(label);
  modifierInputs.set(modifier.id,input);
  input.addEventListener("change",()=>{
    if (input.checked) selectedModifiers.add(modifier.id);
    else selectedModifiers.delete(modifier.id);
    if (modifier.conflicts) modifierInputs.get(modifier.conflicts).disabled = input.checked;
    savePreferences();
    refreshLoadout();
renderRunHistory();
  });
}
stationaryOption.addEventListener("change",savePreferences);
musicOption.addEventListener("change",savePreferences);
function showTimingOffset() {
  const value = timingOffset.valueAsNumber;
  element("timing-value").textContent = (value>0 ? "+" : "") + value + " ms";
}
timingOffset.addEventListener("input",showTimingOffset);
timingOffset.addEventListener("change",savePreferences);
showTimingOffset();
const startCalibrationButton = element("start-calibration");
const tapCalibrationButton = element("tap-calibration");
const calibrationStatus = element("calibration-status");
const calibrationBeats = 14;
const calibrationSamples = 7;
let calibration;
function cancelCalibration(message = "") {
  if (calibration) {
    clearTimeout(calibration.timeout);
    for (const click of calibration.clicks) click.stop();
    calibration = undefined;
  }
  startCalibrationButton.disabled = false;
  tapCalibrationButton.disabled = true;
  calibrationStatus.textContent = message;
}
startCalibrationButton.addEventListener("click",async ()=>{
  startCalibrationButton.disabled = true;
  try {
    await unlockAudio();
    if (menu.hidden || document.hidden) {
      cancelCalibration();
      return;
    }
    const first = audio.currentTime+.4;
    const clicks = Array.from({length:calibrationBeats},(_,index)=>
      tone(first+index*beat,index<2?570:1020,390,.06,.14,"triangle"));
    calibration = {first,clicks,taps:new Map(),timeout:setTimeout(()=>{
      cancelCalibration("Too few matching taps. Start again and tap once per click.");
    },(calibrationBeats*beat+.5)*1000)};
    tapCalibrationButton.disabled = false;
    tapCalibrationButton.focus();
    calibrationStatus.textContent = "Listen to two low clicks, then tap with each high click.";
  } catch {
    cancelCalibration("Audio could not start. Try again.");
  }
});
tapCalibrationButton.addEventListener("click",()=>{
  if (!calibration) return;
  const time = audio.currentTime-calibration.first;
  const nearest = Math.round(time/beat);
  const offset = time-nearest*beat;
  if (nearest<2 || nearest>=calibrationBeats || Math.abs(offset)>.22 || calibration.taps.has(nearest)) return;
  calibration.taps.set(nearest,offset);
  if (calibration.taps.size<calibrationSamples) {
    calibrationStatus.textContent = calibration.taps.size+" / "+calibrationSamples+" taps";
    return;
  }
  const sorted = [...calibration.taps.values()].sort((a,b)=>a-b);
  timingOffset.valueAsNumber = Math.round(sorted[Math.floor(sorted.length/2)]*200)*5;
  showTimingOffset();
  savePreferences();
  cancelCalibration("Timing saved at "+element("timing-value").textContent+".");
  startCalibrationButton.focus();
});
document.addEventListener("visibilitychange",()=>{
  if (document.hidden && calibration) cancelCalibration();
});
practiceOption.addEventListener("change",refreshLoadout);
for (const [index,room] of rooms.entries()) {
  const option = document.createElement("option");
  option.value = String(index);
  option.textContent = "Practice " + room.name;
  chamberSelect.append(option);
}
chamberSelect.addEventListener("change",refreshLoadout);
const handSelects = { right: element("hand-right"), left: element("hand-left") };
for (const hand of HANDS) {
  for (const weapon of Object.values(WEAPONS)) {
    const option = document.createElement("option");
    option.value = weapon.id;
    option.textContent = weapon.name + " — " + weapon.detail;
    handSelects[hand].append(option);
  }
}
function refreshLoadoutUI() {
  for (const hand of HANDS) handSelects[hand].value = loadout[hand];
  const guns = HANDS.filter(hand => isGun(loadout[hand])).length;
  const shieldsOut = HANDS.filter(hand => isShield(loadout[hand])).length;
  element("loadout-hint").textContent =
    guns === 0 ? "No gun: bolts can only be sent back, never shot." :
    shieldsOut === 0 ? "No shield: nothing blocks bolts — glass cannon run." :
    "Buckler returns hit harder · kite shield blocks a wider arc.";
  practiceOption.disabled = shieldsOut === 0;
  if (practiceOption.disabled) practiceOption.checked = false;
  refreshLoadout();
}
for (const hand of HANDS) {
  handSelects[hand].addEventListener("change",() => {
    loadout = sanitizeLoadout({ ...loadout, [hand]: handSelects[hand].value });
    resetGunState();
    savePreferences();
    refreshLoadoutUI();
  });
}
refreshLoadoutUI();

function showTouchControls() {
  touchControls.hidden = !touchMode || !active || paused || inXR;
}
function showPauseControls() {
  pauseScreen.hidden = inXR || !active || !paused;
  pauseButton.hidden = inXR || !active || paused;
}
function pauseRun() {
  if (!active || paused) return;
  paused = true;
  element("pause-message").textContent = "Resume when you’re ready.";
  clearScreenInput();
  setGuard(false);
  showPauseControls();
  showTouchControls();
  drawStatus();
  audio.suspend().catch(()=>{});
  if (!inXR && !document.hidden) resumeButton.focus();
}
async function resumeRun() {
  const session = inXR ? xr.baseExperience.sessionManager.session : null;
  if (!paused || !active || resuming || (session ? session.visibilityState !== "visible" : document.hidden)) return;
  resuming = true;
  resumeButton.disabled = true;
  try {
    await audio.resume();
    if (!active || !paused) return;
    if (session ? session.visibilityState !== "visible" : document.hidden) {
      await audio.suspend();
      return;
    }
    paused = false;
    showPauseControls();
    showTouchControls();
    drawStatus();
    if (!inXR) pauseButton.focus();
  } catch {
    element("pause-message").textContent = "Audio could not resume. Try again.";
  } finally {
    resumeButton.disabled = false;
    resuming = false;
  }
}
pauseButton.addEventListener("click",pauseRun);
resumeButton.addEventListener("click",resumeRun);
document.addEventListener("visibilitychange",()=>{
  if (!inXR && document.hidden) pauseRun();
});
function enableTouch() {
  touchMode = true;
  element("control-guide").textContent = "Touch: Drag across the arena to aim. Hold Fire to keep shooting at the reticle, or tap the arena to aim and fire once. Hold Shield with your other thumb; release just after a bolt is deflected.";
  showTouchControls();
}
if (touchMode) enableTouch();

function positionAim(x,y) {
  aim.x = x;
  aim.y = y;
  cursor.style.left = x+"px";
  cursor.style.top = y+"px";
}
function fireAtAim() {
  const bounds = canvas.getBoundingClientRect();
  const ray = scene.createPickingRay(aim.x-bounds.left,aim.y-bounds.top,null,camera);
  for (const hand of HANDS) if (gunState[hand]) shoot(ray, hand);
}
function syncScreenGuard() {
  if (inXR) return;
  setGuard(mouseGuard || keyboardGuard || shieldPointers.size > 0);
  touchShield.setAttribute("aria-pressed",String(shieldPointers.size > 0));
}
function clearScreenInput() {
  aimTouch = undefined;
  stopTouchFire();
  shieldPointers.clear();
  mouseGuard = keyboardGuard = false;
  syncScreenGuard();
}
desktopButton.addEventListener("click",async () => {
  try {
    await unlockAudio();
    begin();
  } catch {
    status.textContent = "Audio could not start. Tap Play on screen to retry.";
  }
});
element("leave-practice").addEventListener("click",()=>{
  active = false;
  result = "";
  showMenu();
});
canvas.addEventListener("pointerdown",event=>{
  if (inXR || !active || paused) return;
  if (event.pointerType === "touch") {
    if (aimTouch) return;
    enableTouch();
    aimTouch = { id:event.pointerId, x:event.clientX, y:event.clientY, moved:false };
    canvas.setPointerCapture(event.pointerId);
    positionAim(event.clientX,event.clientY);
    return;
  }
  positionAim(event.clientX,event.clientY);
  if (event.button === 0) fireAtAim();
  if (event.button === 2) {
    mouseGuard = true;
    syncScreenGuard();
  }
});
canvas.addEventListener("pointermove",event=>{
  if (event.pointerType === "touch") {
    if (aimTouch?.id !== event.pointerId) return;
    aimTouch.moved ||= Math.hypot(event.clientX-aimTouch.x,event.clientY-aimTouch.y) > 12;
  }
  positionAim(event.clientX,event.clientY);
});
canvas.addEventListener("pointerup",event=>{
  if (aimTouch?.id !== event.pointerId) return;
  if (!aimTouch.moved && Math.hypot(event.clientX-aimTouch.x,event.clientY-aimTouch.y) <= 12) {
    positionAim(event.clientX,event.clientY);
    fireAtAim();
  }
  aimTouch = undefined;
});
for (const type of ["pointercancel","lostpointercapture"]) {
  canvas.addEventListener(type,event=>{
    if (aimTouch?.id === event.pointerId) aimTouch = undefined;
  });
}
touchShield.addEventListener("pointerdown",event=>{
  if (inXR || !active || paused || event.button !== 0) return;
  event.preventDefault();
  touchShield.setPointerCapture(event.pointerId);
  shieldPointers.add(event.pointerId);
  syncScreenGuard();
});
for (const type of ["pointerup","pointercancel","lostpointercapture"]) {
  touchShield.addEventListener(type,event=>{
    shieldPointers.delete(event.pointerId);
    syncScreenGuard();
  });
}
const touchFire = element("touch-fire");
function stopTouchFire() {
  if (touchFireTimer !== undefined) clearInterval(touchFireTimer);
  touchFireTimer = undefined;
  touchFirePointer = undefined;
}
touchFire.addEventListener("pointerdown",event=>{
  if (!touchMode || inXR || !active || paused || event.button !== 0) return;
  event.preventDefault();
  touchFire.setPointerCapture(event.pointerId);
  touchFirePointer = event.pointerId;
  fireAtAim();
  touchFireTimer = setInterval(fireAtAim,60);
});
for (const type of ["pointerup","pointercancel","lostpointercapture"])
  touchFire.addEventListener(type,event=>{
    if (touchFirePointer === event.pointerId) stopTouchFire();
  });
touchFire.addEventListener("click",event=>{
  // Preserve keyboard activation; pointer activation already fired on press.
  if (event.detail === 0) fireAtAim();
});
window.addEventListener("pointerup",event=>{
  if (event.button !== 2) return;
  mouseGuard = false;
  syncScreenGuard();
});
document.addEventListener("contextmenu",event=>{
  if (event.target === canvas || touchControls.contains(event.target)) event.preventDefault();
});
window.addEventListener("keydown",event=>{
  if (!inXR && active && (event.code==="Escape" || event.code==="KeyP")) {
    if (!event.repeat) {
      event.preventDefault();
      if (paused) void resumeRun();
      else pauseRun();
    }
    return;
  }
  if (paused) return;
  if (!inXR && active && event.code === "Space" && event.target !== element("touch-fire")) {
    event.preventDefault();
    keyboardGuard = true;
    syncScreenGuard();
  }
  // Desktop snap-turn: 30° steps, mirrors the XR comfort intent on screen.
  if (!inXR && active && (event.code==="KeyQ" || event.code==="KeyE")) {
    deskYaw += event.code==="KeyQ" ? Math.PI/6 : -Math.PI/6;
  }
});
window.addEventListener("keyup",event=>{
  if (event.code !== "Space") return;
  keyboardGuard = false;
  syncScreenGuard();
});
window.addEventListener("blur",clearScreenInput);

async function prepareXR() {
  if (!await navigator.xr?.isSessionSupported("immersive-vr")) {
    status.textContent = "Open this HTTPS page in Meta Quest Browser to enter immersive VR.";
    return;
  }
  xr = await WebXRDefaultExperience.CreateAsync(scene,{
    disableDefaultUI:true, disableTeleportation:true, disablePointerSelection:true,
    inputOptions:{ doNotLoadControllerMeshes:true, disableOnlineControllerRepository:true }
  });
  if (!xr.baseExperience || !xr.input) throw new Error("XR input did not initialize");
  xr.baseExperience.camera.minZ = .06;
  xr.baseExperience.camera.maxZ = 70;
  // Fixed foveation on Quest-class browsers: full-res center, cheaper edges.
  // Guarded — a no-op anywhere the extension is unavailable.
  try { xr.baseExperience.featuresManager.enableFeature?.("fixed-foveation", "stable", { fixedFoveation: 2 }); } catch {}
  xr.input.onControllerAddedObservable.add(controller=>{
    const hand = controller.inputSource.handedness;
    if (hand==="right" || hand==="left") hands.set(hand,controller);
  });
  xr.input.onControllerRemovedObservable.add(controller=>{
    const hand = controller.inputSource.handedness;
    if (hands.get(hand)===controller) hands.delete(hand);
  });
  xr.baseExperience.sessionManager.onXRSessionInit.add(session=>{
    session.addEventListener("visibilitychange",()=>{
      if (inXR && session.visibilityState !== "visible") pauseRun();
    });
  });
  xr.baseExperience.onStateChangedObservable.add(state=>{
    if (state===WebXRState.IN_XR) {
      inXR=true;
      begin();
      if (xr.baseExperience.sessionManager.session.visibilityState !== "visible") pauseRun();
    }
    if (state===WebXRState.NOT_IN_XR) {
      inXR=active=false;
      hands.clear();
      showMenu();
    }
  });
  vrButton.disabled=false;
  status.textContent="Immersive VR is available.";
  vrButton.addEventListener("click",async ()=>{
    try {
      cancelCalibration();
      const unlock = unlockAudio();
      await xr.baseExperience.enterXRAsync("immersive-vr","local-floor",xr.renderTarget);
      await unlock;
    } catch (error) {
      status.textContent="Could not enter VR. " + error.message;
    }
  });
}
prepareXR().catch(()=>{ status.textContent = "Immersive VR could not initialize."; });

const triggerHeld = { right: false, left: false };
// Adaptive resolution: hold 72/90fps stereo by stepping the render scale down
// under sustained load, then easing back up when headroom returns.
let frameEMA = 1/60, scaleLevel = 0, lastScaleCheck = 0;
const scaleSteps = [1, 1.18, 1.35, 1.5];
function adaptResolution(now) {
  if (typeof engine.setHardwareScalingLevel !== "function") return;
  if (now - lastScaleCheck < 2500) return;
  lastScaleCheck = now;
  const fps = 1 / Math.max(1e-3, frameEMA);
  const target = inXR ? 68 : 55;
  if (fps < target && scaleLevel < scaleSteps.length - 1) {
    scaleLevel++;
    engine.setHardwareScalingLevel(scaleSteps[scaleLevel]);
  } else if (fps > target + 12 && scaleLevel > 0) {
    scaleLevel--;
    engine.setHardwareScalingLevel(scaleSteps[scaleLevel]);
  }
  if (showPerf) perf.textContent = Math.round(fps) + " fps · render 1/" + scaleSteps[scaleLevel].toFixed(2);
}
engine.runRenderLoop(()=>{
  if (inXR) {
    for (const hand of HANDS) {
      const controller = hands.get(hand);
      const pad = controller?.inputSource.gamepad;
      const trigger = Boolean(pad?.buttons[0]?.pressed);
      const squeeze = Boolean(pad?.buttons[1]?.pressed);
      if (!paused && isShield(loadout[hand])) setGuard(squeeze, hand);
      if (trigger && !triggerHeld[hand]) {
        if (paused) void resumeRun();
        else if (result) begin();
        else if (active && isGun(loadout[hand]) && controller) {
          const ray = new Ray(v(0,0,0),v(0,0,1),35);
          controller.getWorldPointerRayToRef(ray);
          shoot(ray, hand);
        }
      }
      triggerHeld[hand] = trigger;
    }
  } else triggerHeld.right = triggerHeld.left = false;
  const rawDt = engine.getDeltaTime()/1000;
  frameEMA += (Math.min(rawDt,.25)-frameEMA)*.05;
  adaptResolution(performance.now());
  update(Math.min(.05,rawDt));
  scene.render();
});
function resizeScreen() {
  engine.resize();
  const bounds = canvas.getBoundingClientRect();
  const aspect = bounds.width / Math.max(1,bounds.height);
  camera.fov = Math.min(1.62,2*Math.atan(Math.tan(.4)/Math.min(1,aspect)));
  aimTouch = undefined;
  positionAim(bounds.left+bounds.width/2,bounds.top+bounds.height/2);
}
window.addEventListener("resize",resizeScreen);
resizeScreen();
