"""
Подготовка меша Barbie для Mixamo: один объект, масштаб ~170 см, стопы на «полу».
Запуск:
  blender --background --python prepare_mixamo_mesh.py -- <input.glb> <output_dir>
"""
import sys
from pathlib import Path

import bpy
from mathutils import Vector


def ensure_op_context():
    """В --background у Blender нет окна; создаём для операторов join/apply."""
    if not bpy.context.window_manager.windows:
        bpy.ops.wm.window_new()


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ensure_op_context()


def import_glb(path: str):
    bpy.ops.import_scene.gltf(filepath=path)


def remove_armatures():
    for obj in list(bpy.data.objects):
        if obj.type == "ARMATURE":
            bpy.data.objects.remove(obj, do_unlink=True)


def join_meshes():
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    if not meshes:
        raise RuntimeError("В файле нет mesh-объектов")
    if len(meshes) == 1:
        obj = meshes[0]
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        return obj

    bpy.ops.object.select_all(action="DESELECT")
    for obj in meshes:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.join()
    obj = bpy.context.view_layer.objects.active
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    return obj


def normalize_for_mixamo(obj, target_height_m=1.7):
    select_object(obj)
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    height = max(obj.dimensions.z, 1e-6)
    factor = target_height_m / height
    obj.scale = (factor, factor, factor)
    bpy.ops.object.transform_apply(scale=True)

    corners = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
    min_z = min(c.z for c in corners)
    obj.location.z -= min_z
    bpy.ops.object.transform_apply(location=True)
    select_object(obj)


def select_object(obj):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def export_files(obj, output_dir: Path, stem: str):
    select_object(obj)

    fbx_path = str(output_dir / f"{stem}_mixamo.fbx")
    bpy.ops.export_scene.fbx(
        filepath=fbx_path,
        use_selection=True,
        object_types={"MESH"},
        add_leaf_bones=False,
        bake_anim=False,
        path_mode="COPY",
        embed_textures=True,
        axis_forward="-Z",
        axis_up="Y",
    )
    print(f"OK FBX: {fbx_path}")

    select_object(obj)
    obj_path = str(output_dir / f"{stem}_mixamo.obj")
    bpy.ops.wm.obj_export(
        filepath=obj_path,
        export_selected_objects=True,
        export_uv=True,
        export_normals=True,
        export_materials=True,
    )
    print(f"OK OBJ: {obj_path}")


def main():
    argv = sys.argv
    if "--" not in argv:
        raise SystemExit("Аргументы: input.glb output_dir")
    args = argv[argv.index("--") + 1 :]
    input_glb = str(Path(args[0]).resolve())
    output_dir = Path(args[1]).resolve()
    output_dir.mkdir(parents=True, exist_ok=True)
    stem = Path(input_glb).stem

    clear_scene()
    import_glb(input_glb)
    remove_armatures()
    obj = join_meshes()
    normalize_for_mixamo(obj)
    export_files(obj, output_dir, stem)


if __name__ == "__main__":
    main()
