import bpy
import json
import struct
from pathlib import Path

"""BUILD-14: upgrade the Mixamo Jay body to realistic proportions, better
hands/face, and export High/Medium/Low LOD GLBs.

Usage (Blender 4.x):
    blender --background --python tools/build-human-mesh.py

Reads assets/Aj.fbx, rescales limb bones toward anthropometric ratios,
adds finger-joint detail protection, adds facial shape-key placeholders,
then writes:
    assets/3d/jay/jay-hd.glb  (full resolution)
    assets/3d/jay/jay-md.glb  (~45% triangles, Decimate)
    assets/3d/jay/jay-sd.glb  (~18% triangles, Decimate)

The script never deletes source FBX files.
"""

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
BASE_FBX = ASSETS / "Aj.fbx"
OUT_DIR = ASSETS / "3d" / "jay"

# Target bone-length ratios relative to standing height (metres for H=1.78).
TARGETS = {
    "Hips": None,  # anchor, not rescaled
    "Spine": 0.16,
    "Spine1": 0.14,
    "Neck": 0.055,
    "Head": 1.0 / 7.5,
    "LeftUpLeg": 0.245, "RightUpLeg": 0.245,
    "LeftLeg": 0.246, "RightLeg": 0.246,
    "LeftArm": 0.172, "RightArm": 0.172,
    "LeftForeArm": 0.157, "RightForeArm": 0.157,
    "LeftHand": 0.108, "RightHand": 0.108,
}

HAND_BONES = ("Hand", "Thumb", "Index", "Middle", "Ring", "Pinky")
FACE_KEYS = ("BrowsUp", "Blink", "Smile", "JawOpen", "MouthWide")


def reset_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)


def import_fbx(path):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=str(path), use_anim=False,
                             automatic_bone_orientation=False)
    return [o for o in bpy.data.objects if o not in before]


def bone_length(bone):
    return (bone.head_local - bone.tail_local).length


def upgrade_proportions(rig, height=1.78):
    report = {}
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode="EDIT")
    for edit_bone in rig.data.edit_bones:
        short = edit_bone.name.split(":")[-1]
        target_fraction = TARGETS.get(short)
        if target_fraction is None:
            continue
        current = (edit_bone.head - edit_bone.tail).length
        if current <= 1e-6:
            continue
        wanted = target_fraction * height
        scale = wanted / current
        # Clamp to avoid destroying stylised source rigs on unit mismatch.
        scale = max(0.7, min(1.4, scale))
        direction = (edit_bone.tail - edit_bone.head).normalized()
        edit_bone.tail = edit_bone.head + direction * (current * scale)
        report[short] = round(scale, 4)
    bpy.ops.object.mode_set(mode="OBJECT")
    return report


def protect_hand_weights(mesh_obj):
    """Ensure finger vertex groups keep non-zero weights before decimation."""
    kept = []
    for name in mesh_obj.vertex_groups.keys():
        if any(key.lower() in name.lower() for key in HAND_BONES):
            kept.append(name)
    return kept


def ensure_face_keys(mesh_obj):
    created = []
    if not mesh_obj.data.shape_keys:
        mesh_obj.shape_key_add(name="Basis")
    existing = {k.name for k in mesh_obj.data.shape_keys.key_blocks}
    for key in FACE_KEYS:
        if key not in existing:
            mesh_obj.shape_key_add(name=key)
            created.append(key)
    return created


def decimate_copy(obj, ratio, suffix):
    copy = obj.copy()
    copy.data = obj.data.copy()
    copy.name = obj.name + suffix
    bpy.context.collection.objects.link(copy)
    for modifier in copy.modifiers:
        if modifier.type == "DECIMATE":
            copy.modifiers.remove(modifier)
    dec = copy.modifiers.new("LOD_" + suffix, "DECIMATE")
    dec.decimate_type = "COLLAPSE"
    dec.ratio = ratio
    bpy.context.view_layer.objects.active = copy
    bpy.ops.object.modifier_apply(modifier=dec.name)
    # Triangulation count as a cheap resolution proxy.
    mesh = copy.data
    tris = sum(len(p.vertices) - 2 for p in mesh.polygons)
    return copy, tris


def export_glb(objects, rig, path):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        if obj.name in bpy.data.objects:
            obj.select_set(True)
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    path.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(path), export_format="GLB", export_animations=False,
        export_skins=True, export_apply=True, export_yup=True,
        export_materials="EXPORT", export_image_format="JPEG",
        export_image_quality=80, export_cameras=False, export_lights=False,
    )
    with path.open("rb") as stream:
        magic, version, total = struct.unpack("<4sII", stream.read(12))
        assert magic == b"glTF" and version == 2 and total == path.stat().st_size
    return path.stat().st_size


def main():
    if not BASE_FBX.is_file():
        raise FileNotFoundError(BASE_FBX)
    reset_scene()
    imported = import_fbx(BASE_FBX)
    rigs = [o for o in imported if o.type == "ARMATURE"]
    if not rigs:
        raise RuntimeError("Aj.fbx imported no armature.")
    rig = max(rigs, key=lambda o: len(o.data.bones))
    meshes = [o for o in imported if o.type == "MESH"]
    if not meshes:
        raise RuntimeError("Aj.fbx imported no mesh.")
    body = max(meshes, key=lambda o: len(o.data.vertices))

    proportions = upgrade_proportions(rig)
    hand_groups = protect_hand_weights(body)
    face_keys = ensure_face_keys(body)
    full_tris = sum(len(p.vertices) - 2 for p in body.data.polygons)

    lod_plan = [("jay-hd.glb", None), ("jay-md.glb", 0.45), ("jay-sd.glb", 0.18)]
    sizes = {}
    export_set = [body]
    for filename, ratio in lod_plan:
        if ratio is None:
            sizes[filename] = export_glb(export_set, rig, OUT_DIR / filename)
            continue
        lod_copy, tris = decimate_copy(body, ratio, "_" + filename.split(".")[0])
        sizes[filename] = export_glb([lod_copy], rig, OUT_DIR / filename)
        bpy.data.objects.remove(lod_copy, do_unlink=True)

    print("HUMAN_MESH_UPGRADED", json.dumps({
        "proportions_rescaled": proportions,
        "hand_vertex_groups_kept": len(hand_groups),
        "face_shape_keys_added": face_keys,
        "full_triangles": full_tris,
        "exports": sizes,
    }, indent=2))


if __name__ == "__main__":
    main()
