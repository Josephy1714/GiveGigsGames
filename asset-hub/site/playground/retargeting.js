import * as SkeletonUtils from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/utils/SkeletonUtils.js';

const PREFIXES = /^(mixamorig|armature|root|rig|bipd*|bone)[_:\- ]*/i;
const SIDE = /^(left|right|l|r)[_:\- ]*/i;
const ALIASES = new Map([
  ['pelvis','hips'], ['hip','hips'], ['hips','hips'], ['root','hips'],
  ['spine1','spine'], ['spine01','spine'], ['spine2','spine2'], ['spine02','spine2'],
  ['neck1','neck'], ['headend','head'], ['upperarm','arm'], ['lowerarm','forearm'],
  ['loarm','forearm'], ['upleg','thigh'], ['upperleg','thigh'], ['lowerleg','leg'],
  ['calf','leg'], ['foot','foot'], ['toe','toebase'], ['toes','toebase']
]);

function canonicalBoneName(name) {
  let value = String(name || '').replace(PREFIXES, '').replace(/[^a-z0-9]/gi, '').toLowerCase();
  value = value.replace(/end$/, '');
  let side = '';
  if (value.startsWith('left')) { side = 'left'; value = value.slice(4); }
  else if (value.startsWith('right')) { side = 'right'; value = value.slice(5); }
  else if (value.startsWith('l') && /^(arm|forearm|hand|thigh|leg|foot|toebase|shoulder)/.test(value.slice(1))) { side = 'left'; value = value.slice(1); }
  else if (value.startsWith('r') && /^(arm|forearm|hand|thigh|leg|foot|toebase|shoulder)/.test(value.slice(1))) { side = 'right'; value = value.slice(1); }
  value = ALIASES.get(value) || value;
  return side ? side + value : value;
}

function getSkinnedMeshes(root) {
  const meshes = [];
  root?.traverse?.(node => { if (node.isSkinnedMesh && node.skeleton) meshes.push(node); });
  return meshes;
}

export function inspectRig(root) {
  const meshes = getSkinnedMeshes(root);
  const bones = [...new Set(meshes.flatMap(mesh => mesh.skeleton.bones.map(bone => bone.name)))];
  return { skinnedMeshCount: meshes.length, bones, meshes };
}

export function buildRetargetMap(targetRoot, sourceRoot) {
  const target = inspectRig(targetRoot), source = inspectRig(sourceRoot);
  const sourceByCanonical = new Map();
  for (const name of source.bones) {
    const key = canonicalBoneName(name);
    if (!sourceByCanonical.has(key)) sourceByCanonical.set(key, name);
  }
  const names = {};
  const matched = [], missing = [];
  for (const targetName of target.bones) {
    const sourceName = sourceByCanonical.get(canonicalBoneName(targetName));
    if (sourceName) { names[targetName] = sourceName; matched.push({ target: targetName, source: sourceName }); }
    else missing.push(targetName);
  }
  const required = ['hips','spine','head','leftarm','rightarm','leftforearm','rightforearm','leftthigh','rightthigh','leftleg','rightleg'];
  const targetKeys = target.bones.map(canonicalBoneName);
  const sourceKeys = source.bones.map(canonicalBoneName);
  const requiredMissing = required.filter(key => !targetKeys.includes(key) || !sourceKeys.includes(key));
  return {
    names, matched, missing, requiredMissing,
    targetBoneCount: target.bones.length, sourceBoneCount: source.bones.length,
    targetMesh: target.meshes[0] || null, sourceMesh: source.meshes[0] || null,
    compatible: !!target.meshes.length && !!source.meshes.length && !requiredMissing.includes('hips') && matched.length >= 8
  };
}

export function retargetAnimationClip(targetRoot, sourceRoot, clip, options = {}) {
  if (!clip) throw new Error('The source file contains no animation clip.');
  const report = buildRetargetMap(targetRoot, sourceRoot);
  if (!report.targetMesh) throw new Error('Target character has no skinned mesh.');
  if (!report.sourceMesh) throw new Error('Animation file has no skinned source mesh.');
  if (!report.compatible) throw new Error('Rig compatibility is too low. Missing required bones: ' + report.requiredMissing.join(', '));
  const sourceHip = report.sourceMesh.skeleton.bones.find(b => canonicalBoneName(b.name) === 'hips');
  const targetHip = report.targetMesh.skeleton.bones.find(b => canonicalBoneName(b.name) === 'hips');
  const scale = options.scale ?? (targetHip && sourceHip ? Math.max(0.01, targetHip.position.length() / Math.max(0.01, sourceHip.position.length())) : 1);
  const retargeted = SkeletonUtils.retargetClip(
    report.targetMesh,
    report.sourceMesh,
    clip,
    { names: report.names, hip: sourceHip?.name || 'hip', scale, useFirstFramePosition: true, preserveBoneMatrix: true, preserveBonePositions: true, fps: options.fps || 30 }
  );
  return { clip: retargeted, report, target: report.targetMesh };
}
